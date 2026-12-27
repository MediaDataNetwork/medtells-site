import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium, devices, request} from '@playwright/test';

// Release acceptance is deliberately read-only. Public navigation and synthetic
// browser-local demos are tested; no emails, quotes, invoices or enrollments
// are submitted and no private workspace is accessed.
const base='https://medtells.com';
const results=[];
const record=(name,ok,detail='')=>{
  results.push({name,ok,detail});
  console.log((ok?'PASS ':'FAIL ')+name+(detail?' — '+detail:''));
};
const verify=async(name,fn)=>{
  try{await fn();record(name,true);}
  catch(e){record(name,false,String(e.message||e).replace(/\s+/g,' ').slice(0,250));}
};
const pages=[
 ['/','Orchestrated Healthcare'],['/get-started/','Get Started'],['/commercial-packages/','Commercial Packages'],
 ['/services/directory/','Services | MEDTells'],['/demo/','Demonstration Center'],['/support/','MEDTells Support'],
 ['/healthcare/','Healthcare Orchestrator'],['/practice360/','Practice360'],['/healthcare-websites/','Healthcare AI Websites'],
 ['/autism-360/','Autism 360'],['/autism-hub/','Caregiver Hub'],['/autism-360/learn/','Learning Library'],
 ['/autism-360/classroom/','Classroom practice'],['/autism-family-support/','Autism Family Support Fund'],
 ['/impact-tv/','Impact TV'],['/tv/','MEDTells TV'],['/tv/partners/','MEDTells OTT'],['/autism-tv/','Autism TV Training'],
 ['/marketing-orchestrator/','Marketing Orchestrator'],['/mobile-solutions/','MEDTells Mobile Solutions'],
 ['/mobile-apps/','Mobile APPS'],['/app/','MEDTells App'],['/greenbridge/','GreenBridge Mobile'],
 ['/giganzo/','GIGANZO'],['/workflow/','Workflow Administration Platform'],['/training/','MEDTells Training Center'],
 ['/security/','Security & Facility Protection'],['/financial-solutions/','MEDTells Financial Solutions'],['/payroll/','Payroll & Workforce Payments'],
 ['/shop/','Shop products'],['/partners/','Vendors and partners'],['/pay-invoice/','Pay Your Invoice'],
 ['/privacy/','Privacy & data controls'],['/terms/','Public service terms']
];
const http=await request.newContext({userAgent:'MEDTells-Commercial-Acceptance/1.0',extraHTTPHeaders:{'Cache-Control':'no-cache'}});
try{
 for(let i=0;i<pages.length;i+=6){
   await Promise.all(pages.slice(i,i+6).map(([path,title])=>verify('Live public page '+path,async()=>{
     const r=await http.get(base+path,{timeout:25000,maxRedirects:0});
     assert.equal(r.status(),200,'HTTP status');
     assert.match(r.headers()['content-type']||'',/text\/html/i);
     const body=await r.text();
     const current=body.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replaceAll('&amp;','&').replace(/\s+/g,' ').trim()||'';
     assert.ok(current.includes(title),'Expected page title is missing');
   })));
 }
 for(const [name,url,title] of [
    ['Quote storefront','https://medtells-api-preview8c73.scoryell.workers.dev/store/?qty_MED-ENTERPRISE=1','Products & services'],
    ['Staff sign-in entry','https://medtells-api-preview8c73.scoryell.workers.dev/secure-controller/home/','Master Controller sign-in'],
    ['Marketing company sign-in','https://medtells-marketing-protected.scoryell.workers.dev/customer/','Business workspace'],
    ['Perch mobile plan handoff','https://perchmobile.app/plans?ref=GB1','Perch Mobile Plans'],
    ['GreenBridge activation guide','https://greenbridgemobile.com/guide/','Activation Guide']
 ]) await verify(name+' reachable (no submission)',async()=>{
   const r=await http.get(url,{timeout:25000,maxRedirects:2});
   assert.equal(r.status(),200,'Handoff HTTP status');
   assert.equal(new URL(r.url()).hostname,new URL(url).hostname,'Unexpected destination host');
   assert.ok((await r.text()).replaceAll('&amp;','&').includes(title),'Expected destination marker is missing');
 });
}finally{await http.dispose();}

const offerings=[
 ['healthcare','Healthcare & Practice360','/healthcare/'],['autism','Autism 360','/autism-360/'],
 ['nonprofit','Impact TV · Nonprofit','/impact-tv/'],['broadcast','OTT Broadcasting','/tv/partners/'],
 ['marketing','Marketing Orchestrator','/marketing-orchestrator/'],['digital','Digital & Mobile Services','/shop/'],
 ['workflow','Enterprise workflow','/workflow/'],['education','Education & training','/training/'],
 ['integration','Security & governed integrations','/security/'],['workforce','Workforce & financial solutions','/financial-solutions/']
];
const browser=await chromium.launch({headless:true});
async function scenario(name,options,fn){
 await verify(name,async()=>{
   const context=await browser.newContext({...options,serviceWorkers:'block'});
   const forbidden=[];
   await context.route('**/*',async route=>{
     const method=route.request().method();
     if(!['GET','HEAD','OPTIONS'].includes(method)){forbidden.push(method);return route.abort();}
     return route.continue();
   });
   const p=await context.newPage();
   p.setDefaultTimeout(12000);
   try{
     await fn(p);
     assert.deepEqual(forbidden,[],'Unexpected non-read network request was blocked');
   }finally{await context.close();}
 });
}
async function go(p,path){
 const r=await p.goto(base+path,{waitUntil:'domcontentloaded',timeout:30000});
 assert.equal(r.status(),200,'Page HTTP status');
 const consent=p.locator('#mt-cookie').getByRole('button',{name:'Necessary only',exact:true});
 if(await consent.isVisible())await consent.click();
}
try{
 for(const [label,options] of [['Desktop',devices['Desktop Chrome']],['Mobile',devices['Pixel 7']]]){
   await scenario(label+' combined proposal: all ten offerings',options,async p=>{
     await go(p,'/commercial-packages/#combined-proposal');
     const proposal=p.locator('#combined-proposal');
     assert.equal(await proposal.locator('input[data-offering]').count(),offerings.length);
     for(const [id,name,href] of offerings){
       await proposal.getByRole('checkbox',{name,exact:true}).check();
       assert.equal(await p.locator('#'+id).getByRole('link',{name:'Explore offering'}).getAttribute('href'),href);
     }
     assert.match(await proposal.locator('#proposal-selection').innerText(),/10 services selected/);
     const draft=new URL(await proposal.locator('#combined-email').getAttribute('href'));
     assert.equal(draft.protocol,'mailto:');assert.equal(draft.pathname,'team@medtells.com');
     for(const [,name] of offerings)assert.ok(draft.searchParams.get('body').includes(name));
     assert.equal(await proposal.getByRole('link',{name:'Request written quote in storefront'}).getAttribute('href'),'https://medtells-api-preview8c73.scoryell.workers.dev/store/?qty_MED-ENTERPRISE=1');
     assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Proposal horizontal overflow');
     await go(p,'/get-started/#customer-access');
     const access=p.locator('#customer-access');
     await access.getByRole('heading',{name:'Access your MEDTells services'}).waitFor();
     assert.equal(await access.getByRole('link',{name:'Sign in to Marketing Orchestrator'}).getAttribute('href'),'https://medtells-marketing-protected.scoryell.workers.dev/customer/');
     await access.getByRole('link',{name:'Pay your existing invoice'}).click();
     await p.getByRole('heading',{name:'Pay your invoice.'}).waitFor();
   });
 }
 await scenario('Practice360 synthetic appointment and role-switch demo',devices['Desktop Chrome'],async p=>{
  await go(p,'/practice360/');
  await p.getByRole('heading',{name:'Set up your practice'}).waitFor();
  await p.locator('#practice-name').fill('Synthetic clinic');await p.locator('#practice-staff').fill('Synthetic provider | Dentist');
  await p.locator('#practice-services').fill('Synthetic consultation');await p.locator('#setup-confirm').check();await p.locator('#configure').click();
  await p.locator('#portal-name').getByText('Synthetic clinic',{exact:true}).waitFor();
  await p.locator('[data-tab="schedule"]').click();await p.getByRole('button',{name:'Send appointment request'}).click();
  await p.getByText('Requested',{exact:true}).waitFor();
  await p.locator('#role').selectOption('clinic');await p.locator('[data-tab="schedule"]').click();
  await p.getByRole('button',{name:'Confirm',exact:true}).click();await p.getByText('Confirmed',{exact:true}).waitFor();
  await p.reload();await p.getByRole('heading',{name:'Set up your practice'}).waitFor();
 });
 await scenario('Autism 360 local AAC and routine, remote link not enabled',devices['Pixel 7'],async p=>{
  await go(p,'/autism-hub/everyday/');
  await p.getByRole('button',{name:'I need a break',exact:true}).click();
  assert.equal(await p.locator('#communication-output').textContent(),'I need a break');
  await p.locator('#communication-clear').click();
  await p.locator('[data-routine]').first().check();await p.reload();
  assert.equal(await p.locator('[data-routine]').first().isChecked(),true);
  await p.locator('#routine-reset').click();assert.equal(await p.locator('[data-routine]').first().isChecked(),false);
  await go(p,'/autism-hub/link/');await p.getByText(/Not connected. Secure invitation codes/).waitFor();
 });
 await scenario('MEDTells mobile app directory, search and favorites',devices['Pixel 7'],async p=>{
  await go(p,'/app/');
  await p.getByRole('heading',{name:'Healthcare for the whole family.'}).waitFor();
  assert.equal(await p.locator('.service').count(),57);
  await p.locator('#service-search').fill('GreenBridge');
  assert.ok(await p.locator('.service:visible').count()>0);
  assert.ok(await p.locator('.service:visible').count()<57);
  await p.locator('#service-search').clear();await p.locator('[data-favorite="healthcare"]').click();
  await p.locator('#favorite-list').getByRole('link',{name:'Healthcare Orchestrator'}).waitFor();
 });
 await scenario('Impact TV collection and search controls',devices['Desktop Chrome'],async p=>{
  await go(p,'/impact-tv/');
  await p.waitForFunction(()=>document.querySelectorAll('#collection .program').length===12);
  await p.locator('[data-filter="mission"]').click();assert.equal(await p.locator('#collection .program').count(),1);
  await p.locator('#collection .program').first().click();
  assert.equal(await p.locator('#playing-title').textContent(),'Autism Family Support Fund');
  await p.locator('[data-filter="all"]').click();await p.locator('#search').fill('Quiet Table');
  assert.equal(await p.locator('#collection .program').count(),1);
 });
 await scenario('Education demonstration (local simulated result)',devices['Desktop Chrome'],async p=>{
  await go(p,'/training/master-demo/');
  await p.locator('#lessons button').first().waitFor();
  assert.equal(await p.locator('#lessons button').count(),14);
  await p.locator('#fill').click();await p.locator('#save').click();
  assert.match(await p.locator('#outcome').innerText(),/SIMULATED RESULT/);
 });
 await scenario('Invoice rejects non-Stripe website without opening it',devices['Desktop Chrome'],async p=>{
  await go(p,'/pay-invoice/');
  await p.locator('#invoice-link').fill('https://example.invalid/i/not-a-real-invoice');
  await p.locator('#open-invoice').click();
  assert.match(await p.locator('#link-status').innerText(),/Please use the complete secure Stripe invoice link/);
  assert.equal(new URL(p.url()).pathname,'/pay-invoice/');
 });
}finally{await browser.close();}
const pass=results.filter(r=>r.ok).length;
const summary='## MEDTells public commercial acceptance\n\n'+pass+'/'+results.length+' technical checks passed.\n\n'+results.map(r=>'- '+(r.ok?'PASS':'FAIL')+' — '+r.name+(r.detail?' — '+r.detail:'')).join('\n')+'\n\nThese tests do not certify actual payment, partner provisioning, customer account activation, clinical data access, physical VR hardware, content rights, accessible operation on real devices or receipt of support email. No real customer, payment or social content was submitted.\n';
if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary);
console.log(pass+'/'+results.length+' technical checks passed');
if(pass!==results.length)process.exitCode=1;
