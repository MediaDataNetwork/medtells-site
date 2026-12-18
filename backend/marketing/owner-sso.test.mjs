import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {masterOwner} from './master-owner.mjs';
import {ownerSSO} from './owner-sso.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
const owner='sample-owner',subject=hash('marketing-owner:'+owner),sid='e'.repeat(64);
const db=new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
db.exec("CREATE TABLE master_password_accounts(username,role,active,must_change);CREATE TABLE master_password_sessions(username,session_hash,expires_at)");
db.prepare("INSERT INTO master_password_accounts VALUES(?,'owner',1,0)").run(owner);
db.prepare('INSERT INTO master_password_sessions VALUES(?,?,200)').run(owner,hash(sid));
const DB={prepare(sql){let q=db.prepare(sql),params=[];return {bind(...args){params=args;return this},first:()=>q.get(...params),run:()=>({meta:q.run(...params)})}},batch:qs=>qs.map(q=>q.run())};
const env={MARKETING_OWNER_SUBJECT:subject,DB,MEDTELLS_DB:DB},site='https://medtells-marketing-protected.scoryell.workers.dev';
let current={id:owner,role:'owner',sid},now=100;
const staff=req=>masterOwner(req,env,owner,async()=>current,hash,()=>now);
const old=globalThis.fetch;
globalThis.fetch=async(url,o)=>staff(new Request(url,o));
const loc=r=>r.headers.get('location');
async function start(){
 const r=await ownerSSO(new Request(site+'/sso/start'),env);
 const url=loc(await staff(new Request(loc(r))));
 return new Request(url,{headers:{cookie:r.headers.get('set-cookie').split(';')[0]}});
}
const deny=async req=>assert.equal(loc(await ownerSSO(req,env)),site+'/?access=separate');
try{
 for(const i of [null,{id:owner,role:'staff',sid},{id:'other',role:'owner',sid},{id:owner,role:'owner',sid,mustChange:true}]){
   current=i;assert.equal((await start()).url,site+'/?access=separate');
 }
 current={id:owner,role:'owner',sid};
 await deny(await start());
 assert.equal(db.prepare("SELECT role FROM marketing_keys").get().role,'pending');
 db.exec("UPDATE marketing_keys SET role='executive'");
 const r=await start();await deny(new Request(r.url));await deny(new Request(r.url,{headers:(await start()).headers}));
 const success=await ownerSSO(r,env);assert.equal(success.status,200);assert.match(await success.text(),/url=\//);
 assert.match(success.headers.get('set-cookie'),/__Host-mt_session=/);
 await deny(r);
 let e=await start();now=201;await deny(e);now=100;
 e=await start();db.exec('UPDATE marketing_owner_codes SET expires=0');await deny(e);
 e=await start();db.exec("UPDATE master_password_accounts SET active=0");await deny(e);db.exec("UPDATE master_password_accounts SET active=1");
 e=await start();env.MARKETING_OWNER_SUBJECT='c'.repeat(64);await deny(e);env.MARKETING_OWNER_SUBJECT=subject;
 db.exec("UPDATE marketing_keys SET role='revoked'");await deny(await start());
 assert.equal(db.prepare('SELECT count(*) n FROM marketing_sessions').get().n,0);
 console.log('PASS owner-only, role, enrollment, verifier binding, replay, expiry, disabled account, wrong subject, revocation');
}finally{globalThis.fetch=old}
