import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1600,height:900},deviceScaleFactor:1});
 const errors=[],writes=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.method()!=='GET')writes.push(r.url())});
 await page.goto('http://127.0.0.1:8765/training/master-demo/?capture=1');
 await page.waitForFunction(()=>!!window.trainingDemo);
 const data=await page.evaluate(()=>trainingDemo.data);
 assert.equal(data.length,14);
 mkdirSync('training-frames',{recursive:true});let frames=[],count=0;
 async function shot(seconds){await page.waitForTimeout(380);const name='frame-'+String(count++).padStart(3,'0')+'.png';await page.screenshot({path:'training-frames/'+name});frames.push({name,seconds});}
 for(let i=0;i<data.length;i++){
  const l=data[i];await page.evaluate(i=>{window.scrollTo(0,0);trainingDemo.render(i)},i);await shot(5);
  const editable=l.fields.map((f,n)=>({f,n})).filter(x=>!x.f[3]);
  for(const {f,n} of editable){
   await page.locator('#field-'+n).focus();
   await page.evaluate(n=>trainingDemo.enter(n),n);
   assert.equal(await page.locator('#field-'+n).inputValue(),f[1]);
   await shot(16/editable.length);
  }
  await page.evaluate(()=>trainingDemo.pointSave());await shot(4);
  await page.locator('#save').click();
  await page.locator('#outcome').waitFor({state:'visible'});
  assert.match(await page.locator('#outcome').innerText(),/SIMULATED RESULT/);
  const box=await page.locator('#outcome').boundingBox();const cap=await page.locator('#caption').boundingBox();
  assert.ok(box.y>=0&&box.y+box.height<=cap.y+1,'Outcome obscured in lesson '+(i+1));
  const next=await page.locator('#next-step').boundingBox();assert.ok(next.y>=0&&next.y+next.height<=cap.y+1,'Next action obscured in lesson '+(i+1));
  await shot(7);await page.evaluate(()=>trainingDemo.nextCaption());await shot(6);
  console.log('PASS lesson',i+1,l.title);
 }
 assert.equal(writes.length,0);assert.deepEqual(errors,[]);
 writeFileSync('training-frames/frames.txt',frames.map(f=>"file '"+f.name+"'\nduration "+f.seconds.toFixed(6)+"\n").join('')+"file '"+frames.at(-1).name+"'\n");
 const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await mobile.goto('http://127.0.0.1:8765/training/master-demo/');
 await mobile.waitForFunction(()=>!!window.trainingDemo);
 await mobile.locator('#fill').click();await mobile.locator('#save').click();
 assert.match(await mobile.locator('#outcome').innerText(),/SIMULATED RESULT/);
 assert.ok(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 console.log('PASS mobile practice and no network writes');
}finally{await browser.close()}
