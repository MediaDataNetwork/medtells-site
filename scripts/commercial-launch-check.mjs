import {chromium,webkit,devices} from '@playwright/test';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:8765';
for(const [engine,options] of [[chromium,devices['Desktop Chrome']],[chromium,devices['Pixel 7']],[webkit,devices['iPhone 13']]]){
 const browser=await engine.launch({headless:true});
 try{
  const context=await browser.newContext(options), page=await context.newPage();
  for(const [path,heading] of [['/get-started/','How can MEDTells help you?'],['/demo/','See MEDTells in action.'],['/commercial-packages/','Choose the solution for your organization.'],['/support/','How can we help you?'],['/marketing-orchestrator/','Marketing Orchestrator']]){
   const res=await page.goto(base+path);assert.equal(res.status(),200);
   await page.getByRole('heading',{name:heading,exact:true}).waitFor();
   assert.equal(await page.locator('header a.brand').getAttribute('href'),'/');
   assert.ok(await page.locator('a[href="tel:+18332633835"]').count());
   assert.ok(await page.locator('a[href^="mailto:team@medtells.com"]').count());
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),path+' overflows viewport');
  }
  await page.goto(base+'/services/directory/');
  await page.getByRole('link',{name:/Marketing Orchestrator/}).click();
  await page.waitForURL(base+'/marketing-orchestrator/');
  await page.goto(base+'/commercial-packages/#combined-proposal');
  const proposal=page.locator('#combined-proposal');
  await proposal.getByRole('checkbox',{name:'Marketing Orchestrator',exact:true}).check();
  await proposal.getByRole('checkbox',{name:'Healthcare & Practice360',exact:true}).check();
  const selection=await proposal.locator('#proposal-selection').innerText();
  assert.match(selection,/2 services selected/);
  const email=await proposal.locator('#combined-email').getAttribute('href');
  const draft=new URL(email);
  assert.equal(draft.protocol,'mailto:');
  assert.equal(draft.pathname,'team@medtells.com');
  assert.match(draft.searchParams.get('body'),/Healthcare & Practice360/);
  assert.match(draft.searchParams.get('body'),/Marketing Orchestrator/);
  assert.equal(await proposal.getByRole('link',{name:'Request written quote in storefront'}).getAttribute('href'),'https://medtells-api-preview8c73.scoryell.workers.dev/store/?qty_MED-ENTERPRISE=1');
  await page.goto(base+'/get-started/#customer-access');
  const section=page.locator('#customer-access');
  await section.getByRole('heading',{name:'Access your MEDTells services'}).waitFor();
  assert.equal(await section.getByRole('link',{name:'Sign in to Marketing Orchestrator'}).getAttribute('href'),'https://medtells-marketing-protected.scoryell.workers.dev/customer/');
  await section.getByRole('link',{name:'Pay your existing invoice'}).click();
  await page.waitForURL(base+'/pay-invoice/');
  await page.goto(base+'/commercial-packages/');
  await page.locator('#marketing').getByRole('link',{name:'Explore offering'}).click();
  await page.waitForURL(base+'/marketing-orchestrator/');
  assert.ok((await page.getByRole('link',{name:'Request a proposal',exact:true}).first().getAttribute('href')).startsWith('mailto:team@medtells.com?subject='));
  assert.equal(await page.getByRole('link',{name:'Existing customer sign-in',exact:true}).getAttribute('href'),'https://medtells-marketing-protected.scoryell.workers.dev/customer/');
  await page.goto(base+'/get-started/');
  await page.getByRole('link',{name:'Try Practice360',exact:true}).click();
  await page.waitForURL(base+'/practice360/');
  assert.equal(await page.locator('header a.brand').getAttribute('href'),'/');
  await page.goto(base+'/demo/');
  await page.getByRole('link',{name:'Open training demo',exact:true}).click();
  await page.waitForURL(base+'/training/master-demo/');
  await page.getByRole('heading',{name:'Learn by doing: from product to delivery'}).waitFor();
  await page.goto(base+'/support/');
  await page.getByText('How do I pay an invoice safely?',{exact:true}).click();
  const answer=page.locator('details[open]').filter({hasText:'How do I pay an invoice safely?'});
  assert.equal(await answer.count(),1);
  const invoice=answer.getByRole('link',{name:'Pay Your Invoice',exact:true});
  assert.equal(await invoice.getAttribute('href'),'/pay-invoice/');
  await invoice.click();
  await page.waitForURL(base+'/pay-invoice/');
  await page.getByRole('heading',{name:'Pay your invoice.',exact:true}).waitFor();
  await context.close();
  console.log('PASS',engine.name(),options.viewport);
 }finally{await browser.close()}
}
