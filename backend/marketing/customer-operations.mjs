// This module has no public endpoints. The caller must establish a live customer
// session, enforce same-origin JSON and rate-limit mutations first.
const q=(db,sql,...p)=>db.prepare(sql).bind(...p);
const ok=(r)=>Number(r?.meta?.changes)===1;
const idOK=x=>typeof x==='string'&&/^[0-9a-f-]{36}$/.test(x);
const bounded=(x,n)=>typeof x==='string'&&x.trim().length>0&&x.length<=n;
const resp=(status,data={})=>({status,data});
const conflict=error=>resp(409,{error});
const denied=()=>resp(403,{error:'Not authorized'});
const invalid=()=>resp(400,{error:'Invalid request'});
const missing=()=>resp(404,{error:'Not found'});
export function driveFileID(value){
  if(typeof value!=='string'||value.length>500)return null;
  try{
    const url=new URL(value.trim());
    if(url.origin!=='https://drive.google.com'||url.username||url.password||url.hash)return null;
    // Only file references. Never store arbitrary URLs, access tokens, sharing keys, or folder links.
    if([...url.searchParams.keys()].some(k=>!['id','usp'].includes(k)))return null;
    const match=/^\/file\/d\/([A-Za-z0-9_-]{10,150})(?:\/view)?\/?$/.exec(url.pathname);
    const file=match&& !url.searchParams.has('id')?match[1]:url.pathname==='/open'&&url.searchParams.getAll('id').length===1?url.searchParams.get('id'):null;
    return file&&/^[A-Za-z0-9_-]{10,150}$/.test(file)?file:null;
  }catch{return null}
}
const routes=/^(operations|drive-assets|deliveries|audit|campaigns\/[0-9a-f-]{36}\/media|deliveries\/[0-9a-f-]{36}\/(cancel|report))$/;
export const isOperationsPath=path=>routes.test(path);
const activeOwner="EXISTS(SELECT 1 FROM customer_members m JOIN customer_tenants t ON t.id=m.tenant_id WHERE m.tenant_id=? AND m.id=? AND m.role='owner' AND m.status='active' AND t.status='active')";
const activeWriter="EXISTS(SELECT 1 FROM customer_members m JOIN customer_tenants t ON t.id=m.tenant_id WHERE m.tenant_id=? AND m.id=? AND m.role IN ('owner','editor') AND m.status='active' AND t.status='active')";
function audit(db,tenant,actor,action,target){return q(db,'INSERT INTO customer_audit(tenant_id,actor,action,target) SELECT ?,?,?,? WHERE changes()=1',tenant,actor,action,target)}
export async function operations(db,path,method,user,data){
  const tenant=user.tenant_id,actor=user.member_id,owner=user.role==='owner',write=owner||user.role==='editor';
  if(!await q(db,'SELECT version FROM customer_schema_version WHERE version=2').first())return resp(503,{error:'Customer operations migration required'});
  if(method==='GET'){
    if(path==='operations')return resp(200,{drive:'references-only',uploads:false,automaticPublishing:false,billing:false,deliveryMode:'manual',mediaAccess:'Google Drive permissions remain unchanged'});
    if(path==='drive-assets'){
      const a=await q(db,'SELECT id,drive_id,name,kind,created FROM customer_drive_assets WHERE tenant_id=? ORDER BY created DESC,id LIMIT 250',tenant).all();
      const b=await q(db,'SELECT m.campaign_id,m.asset_id FROM customer_campaign_media m JOIN customer_campaigns c ON c.tenant_id=m.tenant_id AND c.id=m.campaign_id WHERE m.tenant_id=? AND c.state!=?',tenant,'archived').all();
      return resp(200,{assets:a.results,attachments:b.results});
    }
    if(path==='deliveries'){
      const rows=await q(db,`SELECT d.id,d.campaign_id,d.campaign_revision,d.scheduled,d.reported,d.receipt,d.title,d.channel,
      CASE WHEN d.state!='planned' THEN d.state WHEN c.revision!=d.campaign_revision OR c.state!='ready' THEN 'invalidated'
      WHEN d.scheduled<=unixepoch() THEN 'due' ELSE 'planned' END state
      FROM customer_manual_deliveries d JOIN customer_campaigns c ON c.tenant_id=d.tenant_id AND c.id=d.campaign_id
      WHERE d.tenant_id=? ORDER BY d.scheduled DESC,d.id LIMIT 250`,tenant).all();
      return resp(200,{deliveries:rows.results});
    }
    if(path==='audit'&&owner){
      const a=await q(db,'SELECT action,target,created FROM customer_audit WHERE tenant_id=? ORDER BY event_id DESC LIMIT 100',tenant).all();
      return resp(200,{events:a.results});
    }
    return missing();
  }
  if(method!=='POST'||!write)return denied();
  if(path==='drive-assets'){
    const drive=driveFileID(data.url);
    if(!drive||!bounded(data.name,150)||!['video','image','document','other'].includes(data.kind))return resp(400,{error:'Enter a Google Drive file link without sharing keys and a valid label.'});
    const id=crypto.randomUUID();
    const [r]=await db.batch([
      q(db,`INSERT INTO customer_drive_assets(tenant_id,id,drive_id,name,kind,actor) SELECT ?,?,?,?,?,? WHERE ${activeWriter} AND (SELECT COUNT(*) FROM customer_drive_assets WHERE tenant_id=?)<250 AND NOT EXISTS(SELECT 1 FROM customer_drive_assets WHERE tenant_id=? AND drive_id=?)`,tenant,id,drive,data.name.trim(),data.kind,actor,tenant,actor,tenant,tenant,drive),
      audit(db,tenant,actor,'drive-reference-added',id)
    ]);
    return ok(r)?resp(201,{id}):conflict('File is already registered or the workspace library limit was reached.');
  }
  const attachment=/^campaigns\/([0-9a-f-]{36})\/media$/.exec(path);
  if(attachment){
    const cid=attachment[1],aid=data.asset;
    if(!Number.isSafeInteger(data.revision)||data.revision<1||(aid!==null&&!idOK(aid)))return invalid();
    if(aid!==null&&!await q(db,'SELECT id FROM customer_drive_assets WHERE tenant_id=? AND id=?',tenant,aid).first())return missing();
    const update=q(db,`UPDATE customer_campaigns SET state='draft',revision=revision+1,updated=unixepoch() WHERE tenant_id=? AND id=? AND revision=? AND (state='draft' OR (state='ready' AND ?=1)) AND ${activeWriter}`,tenant,cid,data.revision,owner?1:0,tenant,actor);
    // The batch is transactional; a changed campaign invalidates every earlier approval/delivery.
    const attach=aid===null?q(db,'DELETE FROM customer_campaign_media WHERE tenant_id=? AND campaign_id=? AND changes()=1',tenant,cid):q(db,'INSERT INTO customer_campaign_media(tenant_id,campaign_id,asset_id) SELECT ?,?,? WHERE changes()=1 ON CONFLICT(tenant_id,campaign_id) DO UPDATE SET asset_id=excluded.asset_id',tenant,cid,aid);
    const [r]=await db.batch([update,audit(db,tenant,actor,'campaign-media-changed',cid),attach]);
    return ok(r)?resp(200,{revision:data.revision+1}):conflict('Campaign changed or is not editable.');
  }
  if(!owner)return denied();
  if(path==='deliveries'){
    const now=Math.floor(Date.now()/1000),due=data.scheduled;
    if(!idOK(data.campaign)||!Number.isSafeInteger(data.revision)||data.revision<1||!Number.isSafeInteger(due)||due<now+60||due>now+366*86400||data.confirm!==true)return invalid();
    const id=crypto.randomUUID();
    const [r]=await db.batch([
      q(db,`INSERT INTO customer_manual_deliveries(tenant_id,id,campaign_id,campaign_revision,title,channel,scheduled,actor)
      SELECT tenant_id,?,id,revision,title,channel,?,? FROM customer_campaigns c WHERE tenant_id=? AND id=? AND state='ready' AND revision=? AND ${activeOwner}
      AND (SELECT COUNT(*) FROM customer_manual_deliveries d WHERE d.tenant_id=c.tenant_id AND d.state='planned')<250
      AND NOT EXISTS(SELECT 1 FROM customer_manual_deliveries d WHERE d.tenant_id=c.tenant_id AND d.campaign_id=c.id AND d.campaign_revision=c.revision AND d.state!='cancelled')`,id,due,actor,tenant,data.campaign,data.revision,tenant,actor),
      audit(db,tenant,actor,'manual-delivery-scheduled',id)
    ]);
    return ok(r)?resp(201,{id}):conflict('Requires the current approved campaign, with no existing delivery and fewer than 250 open records.');
  }
  const match=/^deliveries\/([0-9a-f-]{36})\/(cancel|report)$/.exec(path);
  if(match){
    const [,id,action]=match;
    if(action==='report'&&(data.confirm!==true||!bounded(data.receipt,300)))return invalid();
    const statement=action==='cancel'?q(db,`UPDATE customer_manual_deliveries SET state='cancelled' WHERE tenant_id=? AND id=? AND state='planned' AND ${activeOwner}`,tenant,id,tenant,actor):q(db,`UPDATE customer_manual_deliveries SET state='reported',reported=unixepoch(),receipt=? WHERE tenant_id=? AND id=? AND state='planned' AND scheduled<=unixepoch() AND ${activeOwner} AND EXISTS(SELECT 1 FROM customer_campaigns c WHERE c.tenant_id=customer_manual_deliveries.tenant_id AND c.id=campaign_id AND c.revision=campaign_revision AND c.state='ready')`,data.receipt.trim(),tenant,id,tenant,actor);
    const [r]=await db.batch([statement,audit(db,tenant,actor,'manual-delivery-'+action,id)]);
    return ok(r)?resp(200,{ok:true}):conflict('Delivery no longer eligible for this action.');
  }
  return missing();
}
