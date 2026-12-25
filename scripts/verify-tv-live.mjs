import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const base='https://medtells.com';
const expected=JSON.parse(fs.readFileSync('tv/cloud-media/catalog.json','utf8'));
const b=await chromium.launch({channel:'chrome',headless:true});
try{
 const p=await b.newPage({viewport:{width:1440,height:1000}});
 async function open(path){const res=await p.goto(base+path+(path.includes('?')?'&':'?')+'verify='+Date.now(),{waitUntil:'domcontentloaded',timeout:30000});assert.ok(res?.ok(),path+' HTTP failure');}
 const errors=[];
 for(const [path,selector] of [['/tv/','a[href="/tv/cloud-media/"]'],['/autism-tv/','a[href="/tv/cloud-media/?network=autism"]'],['/master-admin/','a[href="/master-admin/tv-media/"]'],['/master-admin/','a[href="https://drive.google.com/drive/my-drive"]']]){
  await open(path);await p.locator(selector).first().waitFor({state:'attached',timeout:15000});console.log('PASS route/link '+path+' '+selector);
 }
 const response=await p.request.get(base+'/tv/cloud-media/catalog.json?verify='+Date.now(),{timeout:20000});assert.ok(response.ok());assert.deepEqual(await response.json(),expected,'Live catalog differs from source');console.log('PASS exact catalog data');
 const active=expected.programs.filter(x=>!x.publishAt||Date.parse(x.publishAt)<=Date.now());
 await open('/tv/cloud-media/');
 await p.waitForFunction(n=>document.querySelectorAll('#cards article').length===n,active.length,{timeout:20000});
 // Fail fast if the public playback controls have changed, rather than waiting 30 seconds per program.
 const watchName=/^(?:▶\s*)?Watch(?: now)?$/i;
 const cards=p.locator('#cards article');
 assert.equal(await cards.getByRole('button',{name:watchName}).count(),active.length,'Cloud catalog playback controls missing or renamed');
 for(const [i,program] of active.entries()){
  if(!program.mediaPath){console.log('MANUAL YouTube playback review required: '+program.id);continue;}
  try{
   const card=cards.nth(i);
   assert.equal(await card.locator('h2').innerText(),program.title,'Unexpected program order');
   await card.getByRole('button',{name:watchName}).click({timeout:5000});
   const video=p.locator('#player video');await video.waitFor({state:'attached',timeout:5000});
   assert.equal(await video.getAttribute('src'),program.mediaPath);
   await video.evaluate(v=>{v.muted=true;v.play().catch(()=>{});});
   await p.waitForFunction(()=>{const v=document.querySelector('#player video');return v&&v.videoWidth>0&&v.currentTime>0.25&&!v.error},null,{timeout:25000});
   await video.evaluate(v=>v.pause());console.log('PASS browser playback '+program.id);
  }catch(e){errors.push(program.id+': '+e.message);console.log('FAIL playback '+program.id);}
 }
 // Verify continuous playback advances and wraps within an approved local channel.
 const local=active.filter(x=>x.mediaPath);
 const group=local.filter(x=>x.channel===local.find(y=>local.filter(z=>z.channel===y.channel).length>=2)?.channel);
 assert.ok(group.length>=2,'Continuous playback requires two approved local videos in a channel');
 await open('/tv/cloud-media/');
 await p.locator('#continuous-playback').check();
 await p.locator('#cards article').filter({has:p.getByRole('heading',{name:group[group.length-1].title,exact:true})}).getByRole('button',{name:watchName}).click();
 for(const next of [group[0],group[1]]){
  await p.locator('#player video').evaluate(v=>v.dispatchEvent(new Event('ended')));
  await p.waitForFunction(src=>document.querySelector('#player video')?.getAttribute('src')===src,next.mediaPath);
  await p.locator('#player video').evaluate(v=>{v.muted=true;v.play().catch(()=>{});});
  await p.waitForFunction(()=>{const v=document.querySelector('#player video');return v&&v.videoWidth>0&&v.currentTime>0.25&&!v.error},null,{timeout:25000});
  console.log('PASS continuous transition '+next.id);
 }
 await p.setViewportSize({width:390,height:844});
 for(const [network,channels] of [['autism',['Autism 360','Autism Family Support','Children']],['senior',['Senior 360']]]){
  await open('/tv/cloud-media/?network='+network);
  await p.waitForFunction(n=>document.querySelectorAll('#cards article').length===n,active.filter(x=>channels.includes(x.channel)).length,{timeout:20000});
  assert.deepEqual(await p.locator('#channel option').allTextContents(),['All channels',...channels]);console.log('PASS mobile '+network+' filter');
 }
 await open('/master-admin/tv-media/');await p.waitForFunction(n=>document.querySelectorAll('#entries article').length===n,expected.programs.length,{timeout:20000});console.log('PASS live media manager loads catalog');
 if(errors.length)throw Error(errors.join('\n'));
}finally{await b.close();}
