import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import worker from './worker.mjs';
import {origin} from './auth.mjs';
import {manage,dispatch,slots} from './dispatch.mjs';
import {channels,account} from './networks.mjs';
const db=new DatabaseSync(':memory:');
for(const f of ['schema.sql','publishing.sql'])db.exec(readFileSync(new URL(f,import.meta.url),'utf8'));
const DB={prepare(sql){const s=db.prepare(sql);let args=[];return {bind(...a){args=a;return this},first:()=>s.get(...args),run:()=>({meta:s.run(...args)}),all:()=>({results:s.all(...args)})}},batch:qs=>qs.map(q=>q.run())};
const user={fingerprint:'test'};
db.exec("INSERT INTO marketing_keys VALUES ('key','dummy',0,'test','executive',unixepoch())");
const env={DB,DELIVERY_ENABLED:'yes'};
assert.equal((await worker.fetch(new Request(origin+'/api/deliveries'),env)).status,403);
assert.equal(slots('2026-12-18','08:00'),Date.parse('2026-12-18T16:00Z')/1000);
assert.equal(slots('2026-07-01','08:00'),Date.parse('2026-07-01T15:00Z')/1000);
assert.equal(slots('2026-12-19','08:00'),Date.parse('2026-12-19T16:00Z')/1000);
assert.equal(slots('2026-12-20','08:00'),Date.parse('2026-12-20T16:00Z')/1000);
const date=new Date(Date.now()+3*86400000);
while(date.getUTCDay()!==1)date.setUTCDate(date.getUTCDate()+1);
const bytes='synthetic';const hash=createHash('sha256').update(bytes).digest('hex');
const yt='UC'+'a'.repeat(22);
assert.equal(account({SOCIAL_0_FACEBOOK:JSON.stringify({id:'111',token:'mock'})},0,'Facebook'),null);
assert.equal(account({SOCIAL_4_FACEBOOK:JSON.stringify({id:'1533072333220260',token:'mock'})},4,'Facebook'),null);
const targets=['1533072333220260','222','urn:li:organization:333',yt,'Manual • TikTok'];
let campaigns=channels.map((channel,brand)=>({id:'c'+brand,title:'Test',content:'Testing '+brand,brand,channel,date:date.toISOString().slice(0,10),status:'Approved'}));
const save=()=>db.prepare('UPDATE planner SET body=?').run(JSON.stringify({campaigns}));
save();
const post=(b,source=origin)=>{
 const body=JSON.stringify(b);
 return manage(new Request(origin+'/api/deliveries',{method:'POST',body,headers:{Origin:source,'Content-Type':'application/json','Content-Length':String(body.length)}}),env,user);
};
const plan=i=>({action:'authorize',id:'c'+i,confirm:true,revision:0,target:targets[i],time:'08:00',media:[1,3].includes(i)?'https://media.example.org/'+hash+(i===1?'.jpg':'.mp4'):''});
assert.equal((await post(plan(0))).status,409);
for(let i=0;i<4;i++)env['SOCIAL_'+i+'_'+channels[i].toUpperCase()]=JSON.stringify({id:targets[i],token:'fake-'+i,mediaHost:[1,3].includes(i)?'media.example.org':undefined});
assert.equal((await post(plan(0),'https://example.org')).status,403);
for(const b of [{confirm:false},{revision:1},{target:'222'},{time:'08:03'}])assert.equal((await post({...plan(0),...b})).status,409);
assert.equal((await post({...plan(1),media:'https://other.example.org/image.jpg'})).status,409);
const state=i=>db.prepare('SELECT state FROM deliveries WHERE campaign=? ORDER BY rowid DESC').get('c'+i).state;
const scheduled=async i=>{let r=await post(plan(i));assert.equal(r.status,201);return (await r.json()).id};
const original=await scheduled(0);assert.equal((await post(plan(0))).status,409);
assert.equal((await post({action:'cancel',id:original})).status,200);
await scheduled(0);campaigns[0].status='Draft';save();assert.equal(state(0),'Cancelled');
assert.equal((await post(plan(0))).status,409);
campaigns[0].status='Approved';save();
await scheduled(0);db.exec("UPDATE marketing_keys SET role='revoked'");assert.equal(state(0),'Cancelled');
db.exec("UPDATE marketing_keys SET role='executive'");
for(let i=0;i<5;i++)await scheduled(i);
// Earlier queued posts must never become eligible when delivery is switched on.
db.exec("INSERT INTO deliveries SELECT 'legacy-id','legacy-campaign',brand,channel,target,snapshot,media,unixepoch(),owner,state,receipt,updated FROM deliveries WHERE campaign='c0' AND state='Scheduled'");
await dispatch(env);
assert.equal(db.prepare("SELECT state FROM deliveries WHERE id='legacy-id'").get().state,'Blocked');
const calls=[];
globalThis.fetch=async(url,o)=>{
 const u=new URL(url);calls.push(u.pathname);
 if(u.hostname==='media.example.org'){
   assert.equal(o.headers,undefined);
   return new Response(bytes,{headers:{'Content-Length':String(bytes.length),'Content-Type':u.pathname.endsWith('.jpg')?'image/jpeg':'video/mp4'}});
 }
 assert.ok(o.headers.Authorization.startsWith('Bearer fake-'));
 if(u.pathname.endsWith('/feed'))return Response.json({id:'111_1'});
 if(u.pathname.endsWith('/media'))return Response.json({id:'999'});
 if(u.pathname.endsWith('/999'))return Response.json({status_code:'FINISHED'});
 if(u.pathname.endsWith('/media_publish'))return Response.json({id:'333'});
 if(u.pathname==='/rest/posts')return new Response(null,{status:201,headers:{'x-restli-id':'urn:li:share:456'}});
 if(u.pathname.endsWith('/channels'))return Response.json({items:[{id:yt}]});
 if(o.method==='POST')return new Response(null,{headers:{Location:'https://www.googleapis.com/upload/youtube/v3/videos?upload_id=test'}});
 return Response.json({id:'abc123'});
};
await dispatch(env);assert.equal(calls.length,0);
db.exec("UPDATE deliveries SET due=unixepoch() WHERE state='Scheduled'");
await Promise.all([dispatch(env),dispatch(env)]);
assert.deepEqual(channels.map((_,i)=>state(i)),['Posted','Posted','Posted','Accepted','Manual']);
assert.equal(calls.length,10);await dispatch(env);assert.equal(calls.length,10);
campaigns[0].id='retry';save();
assert.equal((await post({...plan(0),id:'retry'})).status,201);
db.exec("UPDATE deliveries SET due=unixepoch() WHERE state='Scheduled'");
let attempts=0;
globalThis.fetch=async()=>{attempts++;throw Error('timeout')};
await dispatch(env);await dispatch(env);
assert.equal(attempts,1);
assert.equal(db.prepare("SELECT state FROM deliveries WHERE campaign='retry'").get().state,'Review');
console.log('Five-brand schedule, authorization, cancellation, risk controls and simulated delivery passed');

const external={...plan(0),id:'ext',action:'recordExternal',target:'Sample page'};
campaigns.push({...campaigns[0],id:'ext',brand:2,status:'Draft'});
save();
assert.equal((await post(external)).status,409);
campaigns.at(-1).status='Approved';save();
for(const bad of [{confirm:false},{target:' '},{revision:7},{time:'27:15'}])
  assert.equal((await post({...external,...bad})).status,409);
const recorded=await post(external);
assert.equal(recorded.status,201);
const ref=(await recorded.json()).id;
assert.equal((await post(external)).status,409);
assert.equal((await post({action:'externalPublished',id:ref,confirm:true})).status,409);
assert.equal((await post({action:'cancel',id:ref})).status,409);
assert.equal((await post({action:'externalCancelled',id:ref,confirm:true})).status,200);
assert.equal((await post(external)).status,201);
db.exec("UPDATE deliveries SET due=unixepoch()-60 WHERE campaign='ext'");
await dispatch(env);
assert.equal(attempts,1);
const item=db.prepare("SELECT * FROM deliveries WHERE campaign='ext' AND state='Accepted'").get();
assert.equal(item.brand,2);
assert.equal(item.receipt,'external-schedule');
assert.equal((await post({action:'externalPublished',id:item.id,confirm:true})).status,200);
assert.equal((await post(external)).status,409);
console.log('External schedule tracking, duplicate prevention and no-send tests passed');

for(const channel of [...channels,'Email','X']){
  const c={...campaigns[0],channel,brand:0,id:'manual-'+channel,status:'Draft'};
  campaigns.push(c);save();
  const task={action:'remind',id:c.id,time:'12:30',revision:0,confirm:true};
  assert.equal((await post(task)).status,409);
  c.status='Approved';save();
  for(const changes of [{revision:5},{time:'09:03'},{confirm:false}])
    assert.equal((await post({...task,...changes})).status,409);
  const saved=await post(task);
  assert.equal(saved.status,201);
  const id=(await saved.json()).id;
  assert.equal((await post(task)).status,409);
  db.prepare('UPDATE deliveries SET due=unixepoch()-30 WHERE id=?').run(id);
  await dispatch(env);
  assert.equal(db.prepare("SELECT state FROM deliveries WHERE id=?").get(id).state,"Manual");
  assert.equal(attempts,1);
  c.content+=' revised';save();
  assert.equal(db.prepare('SELECT state FROM deliveries WHERE id=?').get(id).state,'Cancelled');
}
console.log('Seven-channel manual reminders, approvals, duplicate protection and edits passed');

{
  const original=globalThis.fetch;
  const checkEnv={LIMIT:{limit:async()=>({success:true})}};
  const check=()=>manage(new Request(origin+'/api/deliveries',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','Content-Length':'26'},body:JSON.stringify({action:'checkFacebook'})}),checkEnv,{kind:'executive'}).then(r=>r.json());
  try{
    assert.deepEqual(await check(),{facebook:'missing'});
    const id='1533072333220260';
    checkEnv.SOCIAL_0_FACEBOOK=JSON.stringify({id,token:'sample-only'});
    for(const [status,page,expected] of [[200,id,'verified'],[200,'123','mismatch'],[401,null,'rejected'],[503,null,'unavailable']]){
      let calls=0;
      globalThis.fetch=async(url,opts)=>{
        calls++;
        assert.equal(url,'https://graph.facebook.com/v24.0/me?fields=id');
        assert.equal(opts.method||'GET','GET');
        assert.equal(opts.headers.Authorization,'Bearer sample-only');
        assert.equal(opts.redirect,'error');
        return Response.json({id:page},{status});
      };
      assert.deepEqual(await check(),{facebook:expected});
      assert.equal(calls,1);
    }
  }finally{globalThis.fetch=original}
}

{
  const placeholder=JSON.stringify({id:'1533072333220260',token:'PASTE_TOKEN_HERE'});
  assert.equal(account({SOCIAL_0_FACEBOOK:placeholder},0,'Facebook'),null);
  const fake='EAA'+'x'.repeat(64);
  const a=account({SOCIAL_0_FACEBOOK:fake},0,'Facebook');
  assert.equal(a.id,'1533072333220260');
  assert.equal(account({SOCIAL_1_FACEBOOK:fake},1,'Facebook'),null);
  const {deliver}=await import('./networks.mjs');
  const original=globalThis.fetch;
  let reads=0,posts=0;
  try{
    globalThis.fetch=async(url,opts)=>{
      if(opts.method==='POST')posts++;else reads++;
      return Response.json({id:'999'});
    };
    await assert.rejects(deliver({channel:'Facebook',status:'Approved',content:'test'},a,''),/Page mismatch/);
    assert.equal(reads,1);assert.equal(posts,0);
  }finally{globalThis.fetch=original}
}
