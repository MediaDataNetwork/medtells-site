import {chromium,webkit,devices} from '@playwright/test';
import assert from 'node:assert/strict';
for(const [engine,options] of [[chromium,devices['Desktop Chrome']],[chromium,devices['Pixel 7']],[webkit,devices['iPhone 13']]]){
 const browser=await engine.launch({headless:true});
 try{
  const context=await browser.newContext(options),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8765/app/');
  await page.getByRole('heading',{name:'Healthcare for the whole family.'}).waitFor();
  assert.equal(await page.locator('.service').count(),57);
  await page.getByRole('link',{name:'Clinic assessment',exact:true}).click();
  await page.getByRole('heading',{name:'Workflow Readiness Assessment'}).waitFor();
  const inquiry = page.getByRole('link',{name:'Email about the assessment'});
  assert.match(await inquiry.getAttribute('href'), /^mailto:contact@medtells\.com\?subject=/);
  await page.locator('#service-search').fill('readiness assessment');
  await page.locator('.service:visible').getByRole('heading',{name:'Clinic workflow assessment'}).waitFor();
  await page.locator('#service-search').fill('GreenBridge');
  assert.ok(await page.locator('.service:visible').count()>0);
  assert.ok(await page.locator('.service:visible').count()<57);
  await page.locator('#service-search').clear();
  await page.locator('[data-favorite="healthcare"]').click();
  await page.locator('#favorite-list').getByRole('link',{name:'Healthcare Orchestrator'}).waitFor();
  await page.locator('#task-input').fill('Read a book');
  await page.locator('#task-form button').click();
  await page.locator('#tasks').getByText('Read a book',{exact:true}).waitFor();
  await page.locator('#tasks input[type=checkbox]').check();
  await page.locator('#task-count').getByText('1 of 1 completed').waitFor();
  await page.reload();
  await page.locator('#favorite-list').getByRole('link',{name:'Healthcare Orchestrator'}).waitFor();
  assert.equal(await page.locator('#tasks input[type=checkbox]').isChecked(),true);
  await page.locator('[data-pref="large"]').check();
  assert.equal(await page.locator('html').evaluate(x=>x.classList.contains('large')),true);
  await page.locator('#offline-status').getByText('Offline shell ready').waitFor({timeout:20000});
  await page.reload();
  // A ready registration is not sufficient: the current page must be controlled.
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),{},{timeout:20000});
  assert.ok(await page.evaluate(async()=>{
   const registration=await navigator.serviceWorker.ready;
   return registration.active?.state==='activated' && Boolean(await caches.match('/app/'));
  }),'Offline app shell must be cached before network loss');
  await context.setOffline(true);
  await page.waitForFunction(()=>navigator.onLine===false,{},{timeout:10000});
  // WebKit's forced reload can bypass the service worker in offline emulation.
  // Navigate to a fresh URL so the HTTP cache cannot satisfy this offline test.
  const offline = await page.goto('http://127.0.0.1:8765/app/?offline-check='+Date.now());
  assert.equal(offline.status(),200);
  assert.equal(offline.fromServiceWorker(),true);
  await page.getByRole('heading',{name:'Healthcare for the whole family.'}).waitFor();
  await page.locator('#tasks').getByText('Read a book',{exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('MEDTells app PASS',engine.name(),options.viewport);
  await context.close();
 }finally{await browser.close()}
}