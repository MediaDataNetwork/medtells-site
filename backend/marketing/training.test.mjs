import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {training} from './training.mjs';
const db=new DatabaseSync(':memory:');
for(let i=0;i<2;i++)db.exec(readFileSync(new URL('training.sql',import.meta.url),'utf8'));
const env={DB:{prepare:q=>({bind:(...v)=>({run:()=>db.prepare(q).run(...v)}),all:()=>({results:db.prepare(q).all()})})}};
const origin='https://medtells-marketing-protected.scoryell.workers.dev',owner={kind:'master-owner-v1'};
function send(body,user=owner,site=origin){
 return training(new Request(origin+'/executive/training',body?{method:'POST',body,headers:{Origin:site,'Content-Length':String(body.length),'Content-Type':'application/x-www-form-urlencoded'}}:{}),env,user)}
const good='day=2025-03-01&mode=screen&started=5&finished=4';
for(const user of [null,{kind:'other'}])for(const b of [null,good])assert.equal((await send(b,user)).status,403);
assert.equal((await send(good,owner,'https://example.org')).status,403);
for(let b of [good+'&name=test',good+'9',good.replace('screen','invalid'),good.replace('03-01','02-31')])assert.equal((await send(b)).status,400);
for(let b of [good,good,good.replace('screen','quest')])assert.equal((await send(b)).status,303);
assert.equal(db.prepare('SELECT count(*) AS n FROM autism360_pilot_days').get().n,2);
assert.match(await (await send()).text(),/2025-03-01/);
console.log('Passed schema, repeat writes, owner gating, validation, origin and report tests');
