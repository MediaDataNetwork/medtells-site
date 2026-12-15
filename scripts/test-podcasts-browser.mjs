import {chromium} from '@playwright/test';import assert from 'node:assert/strict';
const base=process.env.TV_TEST_BASE||'http://127.0.0.1:8765';const browser=await chromium.launch({channel:'chrome',headless:true});try{
 const p=await browser.newPage({viewport:{width:1440,height:900}});const open=async path=>{const r=await p.goto(base+path,{waitUntil:'domcontentloaded'});assert.ok(r?.ok(),path);};
 await open('/tv/podcasts/');await p.locator('.episode').first().waitFor();assert.equal(await p.locator('.series-card').count(),6);
 const widths=await p.locator('.series-art img').evaluateAll(async imgs=>{for(const i of imgs)i.loading='eager';await Promise.all(imgs.map(i=>i.decode()));return imgs.map(i=>i.naturalWidth)});assert.equal(widths.length,6);assert.ok(widths.every(x=>x>0));
 assert.equal(await p.locator('#player video,#player iframe,#player audio').count(),0);
 await p.locator('[data-episode="autism-voices-welcome"] button').click();await p.locator('#player video').waitFor();assert.ok((await p.locator('#transcript').innerText()).includes('This opening segment uses synthetic narration.'));
 await p.locator('#speed').selectOption('1.25');assert.equal(await p.locator('#player video').evaluate(v=>v.playbackRate),1.25);
 await p.locator('#close-player').click();assert.equal(await p.locator('#player video').count(),0);
 await p.locator('#search').fill('not-a-real-episode-123');assert.equal(await p.locator('.episode').count(),0);await p.locator('#search').fill('');
 await p.locator('[data-series="senior"]').click();assert.equal(await p.locator('.episode').count(),0);
 await p.setViewportSize({width:390,height:844});await open('/tv/podcasts/?network=senior');await p.locator('.series-card').first().waitFor();assert.equal(await p.locator('.series-card').count(),3);assert.equal(await p.locator('.episode').count(),0);assert.ok(await p.locator('#episode-grid').innerText().then(s=>s.includes('No published episodes')));assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 await p.screenshot({path:'/tmp/podcast-mobile.png'});console.log('PASS podcast browser: six illustrated channels, senior filter, transcript, player controls, no autoplay, search, empty state, mobile');
 await open('/tv/');assert.ok(await p.locator('a.station-podcast-link[href="/tv/podcasts/"]').count());
 // Actual media check, distinct from UI validation.
 await open('/tv/podcasts/');await p.locator('[data-episode="autism-voices-welcome"] button').click();
 const v=p.locator('#player video');await v.evaluate(v=>{v.muted=true;v.play().catch(()=>{});});
 await p.waitForFunction(()=>{const v=document.querySelector('#player video');return v&&v.currentTime>.25&&v.videoWidth>0},{},{timeout:25000});console.log('PASS existing original Autism Voices video playback');
}finally{await browser.close();}
