import {chromium,webkit,devices} from '@playwright/test';
import {createServer,get} from 'node:http';
import {once} from 'node:events';
import assert from 'node:assert/strict';
for(const [engine,options] of [[chromium,devices['Desktop Chrome']],[chromium,devices['Pixel 7']],[webkit,devices['iPhone 13']]]){
 const browser=await engine.launch({headless:true});
 // In WebKit, Playwright offline emulation fails before the fetch event.
 // Give it a dedicated loopback origin that we can shut down completely.
 let origin='http://127.0.0.1:8765',server;
 const disconnect=async()=>{
  const closed=once(server,'close');
  server.close();
  server.closeAllConnections();
  await closed;
 };
 try{
  if(engine===webkit){
   server=createServer((req,res)=>{
    get('http://127.0.0.1:8765'+req.url,up=>{
     res.writeHead(up.statusCode,{...up.headers,'cache-control':'no-store'});
     up.pipe(res);
    }).on('error',()=>res.destroy());
   });
   server.listen(0,'127.0.0.1');
   await once(server,'listening');
   origin='http://127.0.0.1:'+server.address().port;
  }
  const context=await browser.newContext(options),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/app/');
  const cookie=page.locator('#mt-cookie');
  await cookie.waitFor({state:'attached'});
  await cookie.getByRole('button',{name:'Necessary only',exact:true}).click();
  await cookie.waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('medtells-choice-v1'))?.allow),false);
  await page.getByRole('heading',{name:'Healthcare for the whole family.'}).waitFor();
  assert.equal(await page.locator('.service').count(),57);
  await page.getByRole('link',{name:'Clinic assessment',exact:true}).click();
  await page.getByRole('heading',{name:'Workflow Readiness Assessment'}).waitFor();
  const inquiry = page.getByRole('link',{name:'Email about the assessment'});
  assert.match(await inquiry.getAttribute('href'), /^mailto:team@medtells\.com\?subject=/);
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
  if(server){
   await disconnect();
   await assert.rejects(fetch(origin+'/app/'));
  }else{
   await context.setOffline(true);
   await page.waitForFunction(()=>navigator.onLine===false,{},{timeout:10000});
  }
  const offline=await page.goto(origin+'/app/?offline-check='+Date.now());
  assert.equal(offline.status(),200);
  if(!server)assert.equal(offline.fromServiceWorker(),true);
  await page.getByRole('heading',{name:'Healthcare for the whole family.'}).waitFor();
  await page.locator('#tasks').getByText('Read a book',{exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('MEDTells app PASS',engine.name(),options.viewport);
  await context.close();
 }finally{if(server?.listening)await disconnect();await browser.close()}
}