import assert from 'node:assert/strict';
import {growth} from './growth.mjs';
const origin='https://test.invalid',owner={kind:'master-owner-v1'};
const env={LIMIT:{limit:async()=>({success:true})}};
const calls=[];
async function send(url,options){
  calls.push({url,options});
  return Response.json({id:'123456',output:[{content:[{type:'output_text',text:'Draft',annotations:[{type:'url_citation',url:'https://example.org/'}]}]}]});
}
const run=(action,extra={},user=owner,from=origin)=>growth(new Request(origin+'/api/growth',{
  method:'POST',headers:{Origin:from,'Content-Type':'application/json'},
  body:JSON.stringify({sector:0,channel:0,action,...extra})
}),env,user,origin,send);
assert.equal((await run('copy',{},null)).status,403);
assert.equal((await run('research',{},owner,'https://other.invalid')).status,403);
assert.equal((await run('copy')).status,400);
assert.equal((await run('copy',{confirm:'API_USAGE'})).status,503);
assert.equal((await run('paused',{confirm:'PAUSED'})).status,403);
Object.assign(env,{GROWTH_META:'enabled',GROWTH_META_TOKEN:'test',GROWTH_META_ACCOUNT:'123456',GROWTH_AI:'enabled',OPENAI_API_KEY:'test'});
assert.equal((await run('paused')).status,403);
assert.equal((await run('paused',{confirm:'PAUSED',channel:2})).status,403);
assert.equal((await run('copy',{sector:'patient'})).status,400);
assert.equal((await run('publish')).status,400);
assert.equal(calls.length,0);
assert.equal((await run('paused',{confirm:'PAUSED',status:'ACTIVE',daily_budget:25})).status,200);
const body=calls[0].options.body;
assert.equal(body.get('status'),'PAUSED');
assert.equal(body.has('daily_budget'),false);
assert.equal((await run('copy',{confirm:'API_USAGE',note:'private sample'})).status,200);
assert(!calls[1].options.body.includes('private sample'));
assert.equal(JSON.parse(calls[1].options.body).store,false);
assert.deepEqual((await (await run('research',{confirm:'API_USAGE'})).json()).sources,['https://example.org/']);
env.LIMIT.limit=async()=>({success:false});
assert.equal((await run('copy')).status,429);
console.log('Growth Studio access, provider boundaries, rate limits and paused-only creation passed');
