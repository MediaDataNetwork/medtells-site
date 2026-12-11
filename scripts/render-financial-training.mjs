import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const b=await chromium.launch({channel:'chrome',headless:true});
try{const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
const errors=[],writes=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!['GET','HEAD'].includes(r.method()))writes.push(r.url())});
await p.goto('http://127.0.0.1:8765/training/financial/?render=1');
await p.locator('body.render #lesson-list button').nth(7).waitFor({state:'visible'});
assert.equal(await p.locator('#lesson-list button').count(),8);
fs.mkdirSync('/tmp/finance-frames',{recursive:true});let lines=[];
for(let i=0;i<8;i++){await p.locator('#lesson-list button').nth(i).click();
for(let phase=0;phase<3;phase++){if(phase===1)await p.locator('#fill').click();if(phase===2){await p.locator('#review').click();assert.match(await p.locator('#result').innerText(),/SIMULATED RESULT/)}
const box=await p.locator('#practice').boundingBox();assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=1920&&box.y+box.height<=1080,'Training worksheet clipped at lesson '+(i+1)+' phase '+phase+': '+JSON.stringify(box));
const outcome=await p.locator('#outcome').boundingBox();assert.ok(outcome&&outcome.y+outcome.height<=1080,'Outcome clipped');
const name='/tmp/finance-frames/'+i+'-'+phase+'.png';await p.screenshot({path:name});lines.push("file '"+name+"'",'duration '+[8,10,12][phase]);}
console.log('PASS lesson '+(i+1));}
lines.push("file '/tmp/finance-frames/7-2.png'");fs.writeFileSync('/tmp/finance-frames/concat.txt',lines.join('\n')+'\n');
assert.match(await p.locator('#progress').innerText(),/8 \/ 8/);
await p.setViewportSize({width:390,height:844});await p.goto('http://127.0.0.1:8765/training/financial/');await p.locator('#fill').click();await p.locator('#review').click();const x=await p.locator('.lesson').boundingBox();assert.ok(x.x>=0&&x.x+x.width<=391);assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);console.log('PASS mobile practice and zero transaction requests');}finally{await b.close()}
