import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage();
 for(const n of [1,2]){
  await page.goto('https://medtells.com/training/?verify='+Date.now()+'#show-'+n);
  const v=page.locator('#support-video-'+n);
  await v.waitFor({state:'attached'});
  await page.locator('[data-play-show="'+n+'"]').click();
  await page.waitForFunction(n=>{const v=document.getElementById('support-video-'+n);return !v.paused&&v.currentTime>1&&!v.error;},n,{timeout:30000});
  const info=await v.evaluate(v=>({duration:v.duration,width:v.videoWidth,muted:v.muted,paused:v.paused,time:v.currentTime}));
  assert.ok(Math.abs(info.duration-(n===1?270:285))<1);assert.ok(info.width>0&&info.muted&&!info.paused);
  console.log('Show '+n+' playback verified',info);
 }
}finally{await browser.close()}
