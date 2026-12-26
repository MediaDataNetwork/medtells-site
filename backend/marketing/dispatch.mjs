import {channels,account,valid,deliver} from './networks.mjs';
import {origin} from './auth.mjs';
const response=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const invalid=()=>response({error:'Check your saved campaign, channel, approved account, time and media, then refresh the queue.'},409);
const pacific=new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
export function slots(date,time){
  if(!/^\d{4}-\d\d-\d\d$/.test(date)||!/^([01]\d|2[0-3]):[0-5][05]$/.test(time))return null;
  for(const offset of ['-08:00','-07:00']){
    const ts=Date.parse(date+'T'+time+offset);
    const p=Object.fromEntries(pacific.formatToParts(ts).map(x=>[x.type,x.value]));
    if(date===p.year+'-'+p.month+'-'+p.day&&time===p.hour+':'+p.minute)return ts/1000;
  }
  return null;
}
export async function manage(req,env,user){
  const db=env.DB;
  if(req.method==='GET'){
    const targets=Array.from({length:5},(_,i)=>Object.fromEntries(channels.map(ch=>{
      const a=account(env,i,ch);
      return [ch,a?{id:a.id,mediaHost:['Instagram','YouTube'].includes(ch)?a.mediaHost:null}:null];
    })));
    const rows=await db.prepare("SELECT id,campaign,brand,channel,target,due,media,state,receipt,json_extract(snapshot,'$.title') title FROM deliveries WHERE state IN ('Scheduled','Manual','Sending','Review','Accepted') OR id IN (SELECT id FROM deliveries ORDER BY updated DESC LIMIT 500) ORDER BY state IN ('Scheduled','Manual','Sending','Review') DESC,due DESC").all();
    return response({targets,rows:rows.results,enabled:env.DELIVERY_ENABLED==='yes'});
  }
  if(req.method!=='POST'||req.headers.get('Origin')!==origin||req.headers.get('Content-Type')!=='application/json')return response({},403);
  const len=Number(req.headers.get('Content-Length'));
  if(!len||len>20000)return invalid();
  const b=await req.json().catch(()=>null);
  if(b?.action==='checkFacebook'&&user){
    if(!env.LIMIT||!(await env.LIMIT.limit({key:'check-medtells-facebook'})).success)return response({},429);
    const a=account(env,0,'Facebook');
    if(!a||a.token==='PASTE_TOKEN_HERE')return response({facebook:'missing'});
    try{
      const r=await fetch('https://graph.facebook.com/v24.0/me?fields=id',{
        headers:{Authorization:'Bearer '+a.token},redirect:'error',signal:AbortSignal.timeout(8000)
      });
      if(!r.ok)return response({facebook:[400,401,403].includes(r.status)?'rejected':'unavailable'});
      const page=await r.json();
      return response({facebook:page.id===a.id?'verified':'mismatch'});
    }catch{return response({facebook:'unavailable'})}
  }
  if(!b||typeof b.id!=='string'||!b.id||b.id.length>180)return invalid();
  if(['cancel','complete'].includes(b.action)){
    const cond=b.action==='cancel'?"state IN ('Scheduled','Manual')":"state='Manual'";
    const r=await db.prepare("UPDATE deliveries SET state=?,updated=unixepoch() WHERE id=? AND "+cond).bind(b.action==='cancel'?'Cancelled':'Completed',b.id).run();
    return r.meta.changes===1?response({ok:true}):invalid();
  }
  // Manual tasks never enter Scheduled, even when the account is later connected.
  if(b.action==='remind'){
    if(b.confirm!==true||typeof b.time!=='string')return invalid();
    const current=await db.prepare('SELECT revision,body FROM planner WHERE id=1').first();
    if(!current||current.revision!==b.revision)return invalid();
    const c=JSON.parse(current.body).campaigns.find(x=>x.id===b.id);
    if(!c||c.status!=='Approved'||![...channels,'Email','X'].includes(c.channel))return invalid();
    const due=slots(c.date,b.time),now=Date.now()/1000;
    if(!due||due<now+60||due>now+90*86400)return invalid();
    const id=crypto.randomUUID();
    const r=await db.prepare(`INSERT OR IGNORE INTO deliveries
      (id,campaign,brand,channel,target,snapshot,media,due,owner,state)
      SELECT ?,?,?,?,?,?,'',?,?,'Manual' FROM planner WHERE id=1 AND revision=?
      AND EXISTS(SELECT 1 FROM marketing_keys WHERE fingerprint=? AND role='executive')`)
      .bind(id,c.id,c.brand,c.channel,'Manual • '+c.channel,JSON.stringify(c),due,user.fingerprint,b.revision,user.fingerprint).run();
    return r.meta.changes===1?response({id},201):invalid();
  }
  // Record a schedule already confirmed by the network. Accepted rows are
  // protected by dispatch_one and are never picked up by the sender.
  if(b.action==='recordExternal'){
    if(b.confirm!==true||typeof b.time!=='string'||typeof b.target!=='string'||
       !b.target.trim()||b.target.length>100||/[\r\n]/.test(b.target))return invalid();
    const current=await db.prepare('SELECT revision,body FROM planner WHERE id=1').first();
    if(!current||current.revision!==b.revision)return invalid();
    const c=JSON.parse(current.body).campaigns.find(x=>x.id===b.id);
    if(!c||c.status!=='Approved'||!channels.includes(c.channel))return invalid();
    const due=slots(c.date,b.time);
    if(!due||due<=Date.now()/1000)return invalid();
    const id=crypto.randomUUID();
    const r=await db.prepare(`INSERT OR IGNORE INTO deliveries
      (id,campaign,brand,channel,target,snapshot,media,due,owner,state,receipt)
      SELECT ?,?,?,?,?,?,'',?,?,'Accepted','external-schedule'
      FROM planner WHERE id=1 AND revision=? AND EXISTS
      (SELECT 1 FROM marketing_keys WHERE fingerprint=? AND role='executive')`)
      .bind(id,c.id,c.brand,c.channel,b.target.trim(),JSON.stringify(c),due,user.fingerprint,b.revision,user.fingerprint).run();
    return r.meta.changes===1?response({id},201):invalid();
  }
  if(['externalPublished','externalCancelled'].includes(b.action)){
    if(b.confirm!==true)return invalid();
    const published=b.action==='externalPublished';
    const r=await db.prepare(`UPDATE deliveries SET state=?,updated=unixepoch()
      WHERE id=? AND state='Accepted' AND receipt='external-schedule'
      AND (?='Cancelled' OR due<=unixepoch()) AND EXISTS
      (SELECT 1 FROM marketing_keys WHERE fingerprint=? AND role='executive')`)
      .bind(published?'Completed':'Cancelled',b.id,published?'Completed':'Cancelled',user.fingerprint).run();
    return r.meta.changes===1?response({ok:true}):invalid();
  }
  if(b.action!=='authorize'||b.confirm!==true||typeof b.time!=='string')return invalid();
  const current=await db.prepare('SELECT revision,body FROM planner WHERE id=1').first();
  if(current.revision!==b.revision)return invalid();
  const c=JSON.parse(current.body).campaigns.find(x=>x.id===b.id);
  if(!c)return invalid();
  const a=account(env,c.brand,c.channel),due=slots(c.date,b.time);
  if(!valid(c,a,b.media)||a.id!==b.target||(!a.manual&&env.DELIVERY_ENABLED!=='yes')||!due||due<Date.now()/1000+60||due>Date.now()/1000+90*86400)return invalid();
  // Only authorizations created under the live publishing policy can send.
  const id='live-v1-'+crypto.randomUUID();
  const inserted=await db.prepare(`INSERT OR IGNORE INTO deliveries(id,campaign,brand,channel,target,snapshot,media,due,owner,state)
    SELECT ?,?,?,?,?,?,?,?,?, 'Scheduled' FROM planner WHERE id=1 AND revision=? AND EXISTS(SELECT 1 FROM marketing_keys WHERE fingerprint=? AND role='executive')`)
    .bind(id,c.id,c.brand,c.channel,a.id,JSON.stringify(c),b.media,due,user.fingerprint,b.revision,user.fingerprint).run();
  return inserted.meta.changes===1?response({id},201):invalid();
}
export async function dispatch(env){
  const db=env.DB;
  await db.batch([
   db.prepare("UPDATE deliveries SET state='Review',updated=unixepoch() WHERE state='Sending' AND updated<unixepoch()-900"),
   db.prepare("UPDATE deliveries SET state='Expired',updated=unixepoch() WHERE state='Scheduled' AND due<unixepoch()-1800"),
   db.prepare("UPDATE deliveries SET state='Manual',updated=unixepoch() WHERE state='Scheduled' AND due<=unixepoch() AND channel='TikTok'")
  ]);
  const due=await db.prepare("SELECT * FROM deliveries WHERE state='Scheduled' AND channel!='TikTok' AND due<=unixepoch() ORDER BY due LIMIT 10").all();
  for(const j of due.results){
    const a=account(env,j.brand,j.channel),c=JSON.parse(j.snapshot);
    if(!j.id.startsWith('live-v1-')||env.DELIVERY_ENABLED!=='yes'||!a||a.id!==j.target||!valid(c,a,j.media)){
      await db.prepare("UPDATE deliveries SET state='Blocked',updated=unixepoch() WHERE id=? AND state='Scheduled'").bind(j.id).run();continue;
    }
    const claimed=await db.prepare(`UPDATE deliveries SET state='Sending',updated=unixepoch()
      WHERE id=? AND state='Scheduled' AND due BETWEEN unixepoch()-1800 AND unixepoch()
      AND EXISTS(SELECT 1 FROM marketing_keys WHERE fingerprint=owner AND role='executive')
      AND EXISTS(SELECT 1 FROM planner,json_each(planner.body,'$.campaigns') c WHERE planner.id=1 AND c.value=deliveries.snapshot)`).bind(j.id).run();
    if(claimed.meta.changes!==1)continue;
    let outcome;
    try{outcome=await deliver(c,a,j.media)}catch{outcome={state:'Review',receipt:null}}
    await db.prepare("UPDATE deliveries SET state=?,receipt=?,updated=unixepoch() WHERE id=? AND state='Sending'").bind(outcome.state,outcome.receipt,j.id).run();
  }
}
