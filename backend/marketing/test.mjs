import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import worker from './worker.mjs';
import {origin} from './auth.mjs';
import {createHash,generateKeyPairSync,sign,randomBytes} from 'node:crypto';
const db=new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
const DB={prepare(sql){const s=db.prepare(sql);let a=[];return {first:()=>s.get(...a),bind(...params){a=params;return this},run:()=>({meta:s.run(...a)})}},batch:q=>q.map(s=>s.run())};
const env={DB,ASSETS:{fetch:r=>new Response(readFileSync(new URL('../../marketing-controller'+new URL(r.url).pathname,import.meta.url)),{headers:{'Content-Type':'text/html'}})}};
let cookie='';
const call=(path,data,method=data?'POST':'GET',source=origin)=>{
 const body=data?JSON.stringify(data):undefined;
 return worker.fetch(new Request(origin+path,{method,body,headers:{Cookie:cookie,Origin:source,'Content-Type':'application/json','Content-Length':String(body?.length||0),'If-Match':'0'}}),env);
};
const grab=r=>cookie=r.headers.get('set-cookie').split(';')[0];
assert.match(await (await call('/')).text(),/Sign in with a passkey/);
assert.equal((await call('/api/planner')).status,403);
assert.equal((await call('/auth/register/begin',{},'POST','https://example.org')).status,403);
const h=b=>createHash('sha256').update(b).digest(), B=Buffer.from.bind(Buffer), enc=b=>B(b).toString('base64url');
const {privateKey,publicKey}=generateKeyPairSync('ec',{namedCurve:'P-256'});
const {x,y}=publicKey.export({format:'jwk'});
const pk=Buffer.concat([B('a5010203262001215820','hex'),B(x,'base64url'),B('225820','hex'),B(y,'base64url')]);
const id=randomBytes(32),rp=h(new URL(origin).hostname);
async function attempt(reg=false){
 const path='/auth/'+(reg?'register':'login');
 const r=await call(path+'/begin',{});grab(r);
 const {challenge}=await r.json();
 const client=B(JSON.stringify({type:reg?'webauthn.create':'webauthn.get',origin,challenge}));
 const ad=Buffer.concat([rp,B([reg?69:5,0,0,0,0])]);
 const response={clientDataJSON:enc(client)};
 if(reg){
   const bytes=Buffer.concat([ad,Buffer.alloc(16),B([0,32]),id,pk]);
   response.attestationObject=enc(Buffer.concat([B('a363666d74646e6f6e656761747453746d74a068617574684461746158','hex'),B([bytes.length]),bytes]));
 }else{
   response.authenticatorData=enc(ad);
   response.signature=enc(sign('sha256',Buffer.concat([ad,h(client)]),privateKey));
 }
 const req={id:enc(id),rawId:enc(id),type:'public-key',response,clientExtensionResults:{}};
 const res=await call(path+'/finish',req);
 assert.equal((await call(path+'/finish',req)).status,403);
 return res;
}
const registration=await attempt(true);assert.equal(registration.status,200);
const {fingerprint}=await registration.json();
assert.equal((await attempt()).status,403);
db.prepare("UPDATE marketing_keys SET role='executive' WHERE fingerprint=?").run(fingerprint);
const login=await attempt();assert.equal(login.status,200);grab(login);
assert.match(await (await call('/')).text(),/data-storage="d1"/);
const data=(await (await call('/api/planner')).json()).data;
data.audience=[{id:'test-org',brand:2,name:'Sample Organization',platform:'Website',profile:'https://example.org/',industry:'Connectivity',productId:'',status:'Identified',consent:'Unknown',evidence:'',last:'',notes:''}];
assert.equal((await call('/api/planner',{...data,audience:[{...data.audience[0],consent:'Opted in'}]},'PUT')).status,400);
data.performance[1]={leads:5,visits:8,sales:2,revenue:8};
assert.equal((await call('/api/planner',data,'PUT','https://other.example.org')).status,403);
assert.equal((await call('/api/planner',data,'PUT')).status,200);
assert.equal((await call('/api/planner',data,'PUT')).status,409);
assert.deepEqual((await (await call('/api/planner')).json()).data,data);
assert.equal((await call('/auth/logout',{})).status,200);
assert.equal((await call('/api/planner')).status,403);
grab(await attempt());
db.exec("UPDATE marketing_keys SET role='revoked'");
assert.equal((await call('/api/planner')).status,403);
console.log('Passkey and D1 tests passed');
assert.equal((await call('/api/planner',data,'PUT')).status,403);
assert.equal((await call('/planner.js')).status,403);
assert.equal((await call('/index.html')).status,403);
assert.equal((await worker.fetch(new Request('https://example.org/'),env)).status,403);
assert.equal(db.prepare("SELECT COUNT(*) n FROM marketing_events WHERE action='save'").get().n,1);
assert.equal(db.prepare("SELECT COUNT(*) n FROM marketing_sessions").get().n,0);
assert.equal((await call('/auth/login/finish',{})).status,403);
console.log('Access boundary and audit tests passed');
await import('./publishing.test.mjs');

await import('./owner-sso.test.mjs');
