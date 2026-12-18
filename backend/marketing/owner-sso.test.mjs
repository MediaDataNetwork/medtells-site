import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import worker from './worker.mjs';
import {masterOwner} from './master-owner.mjs';
import {ownerSSO,ownerActive} from './owner-sso.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
const owner='sample-owner',subject=hash('marketing-owner:'+owner),sid='e'.repeat(64);
const db=new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
const staffDB=new DatabaseSync(':memory:');
staffDB.exec("CREATE TABLE master_password_accounts(username,role,active,must_change);CREATE TABLE master_password_sessions(username,session_hash,expires_at)");
staffDB.prepare("INSERT INTO master_password_accounts VALUES(?,'owner',1,0)").run(owner);
staffDB.prepare('INSERT INTO master_password_sessions VALUES(?,?,200)').run(owner,hash(sid));
const wrap=database=>({prepare(sql){let q=database.prepare(sql),params=[];return {bind(...args){params=args;return this},first:()=>q.get(...params),run:()=>({meta:q.run(...params)})}},batch:qs=>qs.map(q=>q.run())});
const env={MARKETING_OWNER_SUBJECT:subject,DB:wrap(db),MEDTELLS_DB:wrap(staffDB),ASSETS:{fetch:r=>new Response(new URL(r.url).pathname==="/index.html"?"<head></head><body><main>private planner</main></body>":"Sign in",{headers:{"Content-Type":"text/html"}})}},site='https://medtells-marketing-protected.scoryell.workers.dev';
let current={id:owner,role:'owner',sid},now=100;
const staff=req=>masterOwner(req,env,owner,async()=>current,hash,()=>now);
const old=globalThis.fetch;
globalThis.fetch=async()=>{throw Error('Public network must not be used for owner sign-in')};
env.MASTER_AUTH={};
env.MASTER_AUTH.fetch=async(url,o)=>{
 assert.equal(new URL(url).origin,'https://medtells-api-preview8c73.scoryell.workers.dev');
 assert.equal(o.redirect,'manual');
 assert(!o.body.includes(sid));
 return staff(new Request(url,{...o,headers:{...o.headers,'Content-Length':String(o.body.length)}}));
};
const loc=r=>r.headers.get('location');
async function start(){
 const r=await worker.fetch(new Request(site+'/sso/start'),env);
 const landing=await staff(new Request(loc(r)));
 const href=(await landing.text()).match(/href="([^"]+)"/)[1].replace('&amp;','&');
 const url=loc(await staff(new Request(new URL(href,loc(r)))));
 return new Request(url,{headers:{cookie:r.headers.get('set-cookie').split(';')[0]}});
}
const deny=async req=>assert.equal(loc(await ownerSSO(req,env)).split('#')[0],site+'/?access=separate');
try{
 for(const i of [null,{id:owner,role:'staff',sid},{id:'other',role:'owner',sid},{id:owner,role:'owner',sid,mustChange:true}]){
   current=i;assert.equal((await start()).url,site+'/?access=separate');
 }
 current={id:owner,role:'owner',sid};
 await deny(await start());
 assert.equal(db.prepare("SELECT role FROM marketing_keys").get().role,'pending');
 db.exec("UPDATE marketing_keys SET role='executive'");
 const r=await start();await deny(new Request(r.url));await deny(new Request(r.url,{headers:(await start()).headers}));
 const success=await worker.fetch(r,env);assert.equal(success.status,200);assert.match(await success.text(),/url=\//);
 assert.match(success.headers.get('set-cookie'),/__Host-mt_session=/);
 const token=success.headers.getSetCookie().find(c=>c.startsWith('__Host-mt_session=')).split(';')[0];
 const authReq=new Request(site+'/',{headers:{cookie:token}});
 const user={kind:'master-owner-v1',key_id:'master:'+subject};
 assert(await ownerActive(authReq,env,user));
 assert(!await ownerActive(authReq,env,{...user,key_id:'master:other'}));
 assert(!await ownerActive(new Request(site+'/'),env,user));
 const get=(path,cookie=token)=>worker.fetch(new Request(site+path,{headers:{cookie}}),env);
 assert.equal((await get('/api/planner')).status,200);
 assert.match(await (await get('/')).text(),/private planner/);
 assert.equal((await get('/api/planner','')).status,403);
 const prev=env.MARKETING_OWNER_SUBJECT;
 delete env.MARKETING_OWNER_SUBJECT;
 assert.equal((await get('/api/planner')).status,403);
 assert.equal(loc(await get('/sso/start')),site+'/?access=separate');
 env.MARKETING_OWNER_SUBJECT=prev;
 await deny(r);
 now=201;assert(!await ownerActive(authReq,env,user));now=100;
 for(const field of ["role='staff'","must_change=1","active=0"]){
   staffDB.exec('UPDATE master_password_accounts SET '+field);
   assert(!await ownerActive(authReq,env,user));
   staffDB.exec("UPDATE master_password_accounts SET role='owner',must_change=0,active=1");
 }
 const real=env.MASTER_AUTH.fetch;
 env.MASTER_AUTH.fetch=async()=>new Response(null,{status:302,headers:{Location:site}});
 assert(!await ownerActive(authReq,env,user));
 env.MASTER_AUTH.fetch=async()=>{throw Error('offline')};
 assert(!await ownerActive(authReq,env,user));
 assert(await ownerActive(authReq,env,{kind:'direct'}));
 // A direct executive session must remain usable during a staff Worker outage.
 db.prepare("INSERT INTO marketing_keys VALUES(?, 'password-v1',0,?,'executive',unixepoch())").run('fixture','fixture');
 db.prepare("INSERT INTO marketing_sessions VALUES(?, ?,unixepoch()+300)").run(hash('sample-direct'),'fixture');
 assert.equal((await get('/api/planner','__Host-mt_session=sample-direct')).status,200);
 db.prepare("UPDATE marketing_keys SET role='revoked' WHERE id=?").run('fixture');
 assert.equal((await get('/api/planner','__Host-mt_session=sample-direct')).status,403);
 env.MASTER_AUTH.fetch=real;
 staffDB.exec('DELETE FROM master_password_sessions');
 assert.equal((await get('/api/planner')).status,403);
 assert(!await ownerActive(authReq,env,user));
 staffDB.prepare('INSERT INTO master_password_sessions VALUES(?,?,200)').run(owner,hash(sid));
 let e=await start();now=201;await deny(e);now=100;
 e=await start();staffDB.exec('UPDATE marketing_owner_codes SET expires=0');await deny(e);
 e=await start();staffDB.exec("UPDATE master_password_accounts SET active=0");await deny(e);staffDB.exec("UPDATE master_password_accounts SET active=1");
 e=await start();env.MARKETING_OWNER_SUBJECT='c'.repeat(64);await deny(e);env.MARKETING_OWNER_SUBJECT=subject;
 assert.equal((await get('/api/planner')).status,403);
 const signIn=await worker.fetch(await start(),env);
 const second=signIn.headers.getSetCookie().find(c=>c.startsWith('__Host-mt_session=')).split(';')[0];
 assert.equal((await get('/api/planner',second)).status,200);
 const logout=origin=>worker.fetch(new Request(site+'/auth/logout',{method:'POST',headers:{cookie:second,Origin:origin,'Content-Type':'application/json'},body:'{}'}),env);
 assert.equal((await logout('https://unrelated.invalid')).status,403);
 assert.equal((await logout(site)).status,200);
 assert.equal((await get('/api/planner',second)).status,403);
 const third=await worker.fetch(await start(),env);
 const live=third.headers.getSetCookie().find(c=>c.startsWith('__Host-mt_session=')).split(';')[0];
 assert.equal((await get('/api/planner',live)).status,200);
 db.exec("UPDATE marketing_keys SET role='revoked' WHERE public_key='master-owner-v1'");
 assert.equal((await get('/api/planner',live)).status,403);
 await deny(await start());
 assert.equal(db.prepare('SELECT count(*) n FROM marketing_sessions').get().n,0);
 console.log('PASS independent staff and marketing databases, planner access, master and marketing logout, owner-only, role, enrollment, verifier binding, replay, expiry, disabled account, wrong subject, revocation');
}finally{globalThis.fetch=old}

