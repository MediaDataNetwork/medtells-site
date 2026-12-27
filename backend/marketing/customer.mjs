import {generateRegistrationOptions,generateAuthenticationOptions,verifyRegistrationResponse,verifyAuthenticationResponse} from '@simplewebauthn/server';
import {Buffer} from 'node:buffer';
import {origin} from './auth.mjs';
import {isOperationsPath,operations} from './customer-operations.mjs';
import {commercialReady,marketingAllowed,isCommercialPath,commercialCustomer,commercialAdmin} from './customer-commercial.mjs';

const rpID=new URL(origin).hostname, sessionAge=14400, inviteAge=86400;
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'};
const reply=(status,data={},cookie)=>Response.json(data,{status,headers:{...headers,...(cookie?{'Set-Cookie':cookie}:{})}});
const deny=()=>reply(403,{error:'Not authorized'});
const missing=()=>reply(404,{error:'Not found'});
const random=()=>Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url');
const hash=async value=>Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))).toString('hex');
const validToken=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{43}$/.test(x);
const validId=x=>typeof x==='string'&&/^[0-9a-f-]{36}$/.test(x);
const cookie=(name,value,age)=>'__Host-mc_'+name+'='+value+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age='+age;
const cookieDigest=async(req,name)=>{
  const value=(req.headers.get('Cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('__Host-mc_'+name+'='))?.split('=')[1];
  return validToken(value)?hash(value):'';
};
const bounded=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
const roles=['owner','editor','viewer'];
const channels=['Facebook','Instagram','LinkedIn','YouTube','TikTok','X','Email','Website'];
const sql=(db,query,...params)=>db.prepare(query).bind(...params);
const changes=x=>Number(x?.meta?.changes)===1;
const dateOK=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const id=()=>crypto.randomUUID();
async function body(req,max=65536){
  if(req.headers.get('Origin')!==origin||req.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json')throw new Http(403);
  if(Number(req.headers.get('Content-Length')||0)>max)throw new Http(413);
  const reader=req.body?.getReader(); if(!reader)throw new Http(400);
  const chunks=[];let size=0;
  try{
    while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();throw new Http(413)}chunks.push(value)}
    const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}
    const value=JSON.parse(new TextDecoder().decode(bytes));
    if(!value||typeof value!=='object'||Array.isArray(value))throw new Http(400);
    return value;
  }catch(e){if(e instanceof Http)throw e;throw new Http(400)}
}
class Http extends Error{constructor(status){super('Request rejected');this.status=status}}
const activeMember=`SELECT m.id member_id,m.tenant_id,m.name,m.role,t.name tenant_name FROM customer_members m
JOIN customer_tenants t ON t.id=m.tenant_id WHERE m.status='active' AND t.status='active'`;
async function identity(req,db){
  const digest=await cookieDigest(req,'session');if(!digest)return null;
  return sql(db,activeMember+` AND EXISTS (SELECT 1 FROM customer_sessions s WHERE s.member_id=m.id AND s.digest=? AND s.expires>unixepoch())`,digest).first();
}
async function throttle(req,env,key){
  if(!env.LIMIT||!(await env.LIMIT.limit({key:'customer:'+key+':'+(req.headers.get('CF-Connecting-IP')||'unknown')})).success)throw new Http(429);
}
async function available(db){return !!await sql(db,'SELECT version FROM customer_schema_version WHERE version=1').first()}
function audit(db,tenant,actor,action,target){return sql(db,'INSERT INTO customer_audit(tenant_id,actor,action,target) VALUES(?,?,?,?)',tenant,actor,action,target)}
async function invitation(db,tenant,role,actor){
  if(!roles.includes(role))throw new Http(400);
  const token=random(),digest=await hash(token);
  const [result]=await db.batch([
    sql(db,"INSERT INTO customer_invites(digest,tenant_id,role,expires) SELECT ?,id,?,unixepoch()+? FROM customer_tenants WHERE id=? AND status='active'",digest,role,inviteAge,tenant),
    sql(db,"INSERT INTO customer_audit(tenant_id,actor,action,target) SELECT ?,?,'invite-issued',? WHERE changes()=1",tenant,actor,role)
  ]);
  if(!changes(result))throw new Http(404);
  return {invite:token,expiresIn:inviteAge,role};
}
async function authenticate(req,env,path){
  if(req.method!=='POST')return deny();
  const data=await body(req);
  const db=env.DB;
  if(path==='logout'){
    const digest=await cookieDigest(req,'session');
    if(digest)await sql(db,'DELETE FROM customer_sessions WHERE digest=?',digest).run();
    return reply(200,{},cookie('session','',0));
  }
  await throttle(req,env,'auth');
  const match=/^(register|login)\/(begin|finish)$/.exec(path);
  if(!match)return missing();
  const [,purpose,stage]=match,register=purpose==='register';
  if(stage==='begin'){
    let inviteDigest=null;
    if(register){
      if(!validToken(data.invite)||!bounded(data.name,100))return deny();
      inviteDigest=await hash(data.invite);
      if(!await sql(db,"SELECT i.digest FROM customer_invites i JOIN customer_tenants t ON t.id=i.tenant_id WHERE i.digest=? AND i.expires>unixepoch() AND i.consumed_member IS NULL AND t.status='active'",inviteDigest).first())return deny();
    }
    const nonce=random(),opts=register?await generateRegistrationOptions({rpName:'MEDTells Marketing',rpID,userName:data.name.trim(),userDisplayName:data.name.trim(),attestationType:'none',authenticatorSelection:{residentKey:'required',userVerification:'required'}}):await generateAuthenticationOptions({rpID,userVerification:'required'});
    await db.batch([
      sql(db,'DELETE FROM customer_challenges WHERE expires<=unixepoch()'),
      sql(db,'DELETE FROM customer_sessions WHERE expires<=unixepoch()'),
      sql(db,'INSERT INTO customer_challenges(digest,challenge,purpose,invite_digest,expires) VALUES(?,?,?,?,unixepoch()+180)',await hash(nonce),opts.challenge,purpose,inviteDigest)
    ]);
    return reply(200,opts,cookie('challenge',nonce,180));
  }
  const digest=await cookieDigest(req,'challenge');if(!digest)return deny();
  const row=await sql(db,'DELETE FROM customer_challenges WHERE digest=? AND purpose=? AND expires>unixepoch() RETURNING challenge,invite_digest',digest,purpose).first();
  if(!row||!data.response||typeof data.response!=='object')return deny();
  const opts={response:data.response,expectedChallenge:row.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true};
  if(register){
    if(!bounded(data.name,100)||!validToken(data.invite)||await hash(data.invite)!==row.invite_digest)return deny();
    let result;try{result=await verifyRegistrationResponse(opts)}catch{return deny()}
    if(!result.verified)return deny();
    const {id:cid,publicKey,counter}=result.registrationInfo.credential;
    const member=id(),token=random(),tokenHash=await hash(token),key=Buffer.from(publicKey).toString('base64url');
    const invite=await sql(db,"SELECT i.tenant_id,i.role FROM customer_invites i JOIN customer_tenants t ON t.id=i.tenant_id WHERE i.digest=? AND i.expires>unixepoch() AND i.consumed_member IS NULL AND t.status='active'",row.invite_digest).first();
    if(!invite)return deny();
    const results=await db.batch([
      sql(db,"UPDATE customer_invites SET consumed_member=? WHERE digest=? AND expires>unixepoch() AND consumed_member IS NULL AND EXISTS(SELECT 1 FROM customer_tenants t WHERE t.id=tenant_id AND t.status='active')",member,row.invite_digest),
      sql(db,'INSERT INTO customer_members(id,tenant_id,name,role) SELECT ?,tenant_id,?,role FROM customer_invites WHERE digest=? AND consumed_member=?',member,data.name.trim(),row.invite_digest,member),
      sql(db,'INSERT INTO customer_keys(id,member_id,public_key,counter) SELECT ?,id,?,? FROM customer_members WHERE id=?',cid,key,counter,member),
      sql(db,'INSERT INTO customer_sessions(digest,member_id,expires) SELECT ?,id,unixepoch()+? FROM customer_members WHERE id=?',tokenHash,sessionAge,member),
      sql(db,"INSERT INTO customer_audit(tenant_id,actor,action,target) SELECT tenant_id,id,'member-enrolled',id FROM customer_members WHERE id=?",member)
    ]);
    if(!results.every(changes))return deny();
    return reply(201,{ok:true},cookie('session',token,sessionAge));
  }
  const key=await sql(db,`SELECT k.id,k.public_key,k.counter,m.id member_id,m.tenant_id FROM customer_keys k
JOIN customer_members m ON m.id=k.member_id JOIN customer_tenants t ON t.id=m.tenant_id
WHERE k.id=? AND m.status='active' AND t.status='active'`,String(data.response.id||'')).first();
  if(!key)return deny();
  let result;try{result=await verifyAuthenticationResponse({...opts,credential:{id:key.id,publicKey:Buffer.from(key.public_key,'base64url'),counter:key.counter}})}catch{return deny()}
  if(!result.verified)return deny();
  const token=random(),tokenHash=await hash(token);
  const [advance,session]=await db.batch([
    sql(db,"UPDATE customer_keys SET counter=? WHERE id=? AND counter=? AND EXISTS(SELECT 1 FROM customer_members m JOIN customer_tenants t ON t.id=m.tenant_id WHERE m.id=member_id AND m.status='active' AND t.status='active')",result.authenticationInfo.newCounter,key.id,key.counter),
    sql(db,'INSERT INTO customer_sessions(digest,member_id,expires) SELECT ?,?,unixepoch()+? WHERE changes()=1',tokenHash,key.member_id,sessionAge),
    sql(db,"INSERT INTO customer_audit(tenant_id,actor,action,target) SELECT ?,?,'login',? WHERE changes()=1",key.tenant_id,key.member_id,key.member_id)
  ]);
  if(!changes(advance)||!changes(session))return deny();
  return reply(200,{ok:true},cookie('session',token,sessionAge));
}
function campaignData(data){
  if(!bounded(data.title,160)||!bounded(data.content,12000)||!channels.includes(data.channel)||!dateOK(data.planned_date))throw new Http(400);
  return [data.title.trim(),data.content.trim(),data.channel,data.planned_date];
}
async function customerApi(req,env,path){
  const db=env.DB,user=await identity(req,db);
  if(!user)return deny();
  if(isCommercialPath(path)){
    if(!['GET','POST'].includes(req.method))return deny();
    let data;if(req.method==='POST'){await throttle(req,env,'commercial');data=await body(req)}
    const r=await commercialCustomer(db,path,req.method,user,data);return reply(r.status,r.data);
  }
  if((isOperationsPath(path)&&path!=='audit')||path==='campaigns'||path.startsWith('campaigns/')){
    if(!await commercialReady(db))return reply(503,{error:'Commercial workspace migration required'});
    if(!await marketingAllowed(db,user.tenant_id))return deny();
  }
  if(isOperationsPath(path)){
    if(!['GET','POST'].includes(req.method))return deny();
    let data;
    if(req.method==='POST'){await throttle(req,env,'operations');data=await body(req)}
    const result=await operations(db,path,req.method,user,data);
    return reply(result.status,result.data);
  }
  const tenant=user.tenant_id,actor=user.member_id,owner=user.role==='owner',write=user.role!=='viewer';
  if(req.method==='GET'){
    if(path==='session')return reply(200,{name:user.name,tenant:user.tenant_name,role:user.role});
    if(path==='campaigns'){
      const results=await sql(db,"SELECT id,title,content,channel,planned_date,state,revision,updated FROM customer_campaigns WHERE tenant_id=? AND state!='archived' ORDER BY planned_date,id LIMIT 251",tenant).all();
      return reply(200,{campaigns:results.results.slice(0,250),more:results.results.length>250});
    }
    if(path==='members'&&owner){
      const results=await sql(db,'SELECT id,name,role,status,created FROM customer_members WHERE tenant_id=? ORDER BY created DESC LIMIT 250',tenant).all();
      return reply(200,{members:results.results});
    }
    return missing();
  }
  if(req.method!=='POST')return deny();
  await throttle(req,env,'write');
  const data=await body(req);
  if(path==='invite'&&owner&&['editor','viewer'].includes(data.role))return reply(201,await invitation(db,tenant,data.role,actor));
  if(path==='members/suspend'&&owner){
    if(!validId(data.id))return reply(400);
    const [result]=await db.batch([
      sql(db,"UPDATE customer_members SET status='suspended' WHERE tenant_id=? AND id=? AND role!='owner' AND status='active'",tenant,data.id),
      sql(db,"INSERT INTO customer_audit(tenant_id,actor,action,target) SELECT ?,?,'member-suspended',? WHERE changes()=1",tenant,actor,data.id),
      sql(db,'DELETE FROM customer_sessions WHERE member_id IN (SELECT id FROM customer_members WHERE tenant_id=? AND id=? AND status=?)',tenant,data.id,'suspended')
    ]);
    return changes(result)?reply(200,{ok:true}):missing();
  }
  if(path==='campaigns'&&write){
    const values=campaignData(data),cid=id();
    const [result]=await db.batch([
      sql(db,'INSERT INTO customer_campaigns(tenant_id,id,title,content,channel,planned_date) SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM customer_campaigns WHERE tenant_id=? AND state!=?)<250',tenant,cid,...values,tenant,'archived'),
      sql(db,"INSERT INTO customer_audit(tenant_id,actor,action,target) SELECT ?,?,'campaign-created',? WHERE changes()=1",tenant,actor,cid)
    ]);
    return changes(result)?reply(201,{id:cid,revision:1}):reply(409,{error:'Active campaign limit reached'});
  }
  const match=/^campaigns\/([0-9a-f-]{36})\/(edit|state)$/.exec(path);
  if(match&&write){
    const [,cid,action]=match;
    if(!Number.isSafeInteger(data.revision)||data.revision<1)return reply(400);
    let statement;
    if(action==='edit'){
      const values=campaignData(data);
      statement=sql(db,"UPDATE customer_campaigns SET title=?,content=?,channel=?,planned_date=?,state='draft',revision=revision+1,updated=unixepoch() WHERE tenant_id=? AND id=? AND revision=? AND (state='draft' OR (state='ready' AND ?=1))",...values,tenant,cid,data.revision,owner?1:0);
    }else{
      if(!owner||!['draft','ready','archived'].includes(data.state))return deny();
      statement=sql(db,"UPDATE customer_campaigns SET state=?,revision=revision+1,updated=unixepoch() WHERE tenant_id=? AND id=? AND revision=? AND state!='archived'",data.state,tenant,cid,data.revision);
    }
    const [result]=await db.batch([statement,sql(db,'INSERT INTO customer_audit(tenant_id,actor,action,target) SELECT ?,?,?,? WHERE changes()=1',tenant,actor,'campaign-'+action,cid)]);
    if(changes(result))return reply(200,{revision:data.revision+1});
    const exists=await sql(db,'SELECT id FROM customer_campaigns WHERE tenant_id=? AND id=?',tenant,cid).first();
    return exists?reply(409,{error:'Campaign changed or is not editable'}):missing();
  }
  return deny();
}
async function adminApi(req,env,path,owner){
  if(owner?.kind!=='master-owner-v1')return deny();
  const db=env.DB,actor='platform-owner';
  if(isCommercialPath(path)){
    if(!['GET','POST'].includes(req.method))return deny();
    let data;if(req.method==='POST'){await throttle(req,env,'commercial-admin');data=await body(req)}
    const r=await commercialAdmin(db,path,req.method,data);return reply(r.status,r.data);
  }
  if(req.method==='GET'&&path==='tenants'){
    const data=await sql(db,'SELECT t.id,t.name,t.status,t.created,(SELECT COUNT(*) FROM customer_members m WHERE m.tenant_id=t.id AND m.status=?) members FROM customer_tenants t ORDER BY t.created DESC LIMIT 250','active').all();
    return reply(200,{tenants:data.results});
  }
  if(req.method!=='POST')return missing();
  await throttle(req,env,'admin');
  const data=await body(req);
  if(path==='tenants'){
    if(!bounded(data.name,150))return reply(400);
    if(!await commercialReady(db))return reply(503,{error:'Commercial workspace migration required'});
    const tenant=id(),token=random(),digest=await hash(token);
    await db.batch([
      sql(db,'INSERT INTO customer_tenants(id,name) VALUES(?,?)',tenant,data.name.trim()),
      sql(db,'INSERT INTO customer_commercial_tenants(tenant_id) VALUES(?)',tenant),
      sql(db,'INSERT INTO customer_invites(digest,tenant_id,role,expires) VALUES(?,?,?,unixepoch()+?)',digest,tenant,'owner',inviteAge),
      audit(db,tenant,actor,'tenant-created',tenant)
    ]);
    return reply(201,{tenant,invite:token,expiresIn:inviteAge,role:'owner'});
  }
  if(path==='invite'&&validId(data.tenant)&&roles.includes(data.role))return reply(201,await invitation(db,data.tenant,data.role,actor));
  if(path==='status'&&validId(data.tenant)&&['active','suspended'].includes(data.status)){
    const [result]=await db.batch([
      sql(db,'UPDATE customer_tenants SET status=? WHERE id=? AND status!=?',data.status,data.tenant,data.status),
      sql(db,'INSERT INTO customer_audit(tenant_id,actor,action,target) SELECT ?,?,?,? WHERE changes()=1',data.tenant,actor,'tenant-'+data.status,data.tenant),
      sql(db,"DELETE FROM customer_sessions WHERE member_id IN (SELECT m.id FROM customer_members m JOIN customer_tenants t ON t.id=m.tenant_id WHERE t.id=? AND t.status='suspended')",data.tenant)
    ]);
    return changes(result)?reply(200,{ok:true}):reply(409,{error:'Tenant missing or already in this state'});
  }
  return reply(400);
}
async function asset(env,path,admin=false){
  const r=await env.ASSETS.fetch(new Request(origin+path));
  if(!r.ok)return missing();
  const h=new Headers(r.headers);for(const [k,v] of Object.entries(headers))h.set(k,v);
  h.set('Content-Security-Policy',"default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'none'; connect-src 'self'");
  if(path==='/customer.html'){h.delete('Content-Length');h.delete('ETag');h.delete('Content-Encoding');h.set('Content-Type','text/html; charset=utf-8');return new Response((await r.text()).replace('data-mode="portal"',admin?'data-mode="admin"':'data-mode="portal"'),{headers:h})}
  if(path.endsWith('.js'))h.set('Content-Type','text/javascript; charset=utf-8');
  if(path.endsWith('.css'))h.set('Content-Type','text/css; charset=utf-8');
  return new Response(r.body,{headers:h});
}
// Customer credentials NEVER pass the executive auth boundary; all customer APIs derive tenant from a live membership.
export async function customerRoute(req,env,platformOwner=null){
  const path=new URL(req.url).pathname,admin=path==='/customer-admin/'||path.startsWith('/customer-admin/api/');
  try{
    if(new URL(req.url).origin!==origin)return deny();
    if(admin&&platformOwner?.kind!=='master-owner-v1')return deny();
    if(req.method==='GET'&&(path==='/customer/'||path==='/customer-admin/')){
      // Fail closed if the separate, owner-applied migration is absent. The
      // public live smoke test verifies readiness without exposing any records.
      if(!await commercialReady(env.DB))return reply(503,{error:'Customer workspace unavailable'});
      return await asset(env,'/customer.html',admin);
    }
    if(req.method==='GET'&&['/customer/client.js','/customer/style.css'].includes(path))return await asset(env,path.endsWith('.js')?'/customer.js':'/customer.css');
    if(!await available(env.DB))return reply(503,{error:'Customer workspace unavailable'});
    if(admin)return await adminApi(req,env,path.slice('/customer-admin/api/'.length),platformOwner);
    if(path.startsWith('/customer/auth/'))return await authenticate(req,env,path.slice('/customer/auth/'.length));
    if(path.startsWith('/customer/api/'))return await customerApi(req,env,path.slice('/customer/api/'.length));
    return missing();
  }catch(e){if(e instanceof Http)return reply(e.status,{error:'Request rejected'});return reply(503,{error:'Customer workspace unavailable'})}
}

