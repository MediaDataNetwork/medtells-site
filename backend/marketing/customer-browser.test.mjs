// Real Chromium WebAuthn ceremony against the same customer route and schema,
// isolated in-memory. No production requests, customer secrets or social posts.
import {chromium,expect} from '@playwright/test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {customerRoute} from './customer.mjs';
import {origin} from './auth.mjs';
const db=new DatabaseSync(':memory:');
for(const name of ['schema.sql','customer-schema.sql','customer-operations-schema.sql','customer-commercial-schema.sql']){
  db.exec(readFileSync(new URL('./'+name,import.meta.url),'utf8'));
}
const DB={prepare(query){
  const statement=db.prepare(query);let params=[];
  return {bind(...p){params=p;return this},first:()=>statement.get(...params),all:()=>({results:statement.all(...params)}),run:()=>({meta:statement.run(...params)})};
},batch(statements){db.exec('BEGIN');try{const result=statements.map(s=>s.run());db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}}};
const env={DB,LIMIT:{limit:async()=>({success:true})},ASSETS:{fetch:async r=>{
  const path=new URL(r.url).pathname;
  assert.ok(['/customer.html','/customer.js','/customer.css'].includes(path));
  return new Response(readFileSync(new URL('../../marketing-controller'+path,import.meta.url)),{headers:{'Content-Type':'text/html'}});
}}};
const executive={kind:'master-owner-v1'};
const browser=await chromium.launch({headless:true});
async function openBrowser({admin=false,compatibility=false}={}){
  const context=await browser.newContext({timezoneId:'UTC',serviceWorkers:'block'});
  // Never allow outside requests, even accidentally. The HTTPS origin is intercepted
  // locally so secure-cookie and RP-ID checks remain the real browser behavior.
  await context.route('**/*',async route=>{
    const incoming=route.request(), u=new URL(incoming.url());
    if(u.origin!==origin||!(/^\/customer(?:-admin)?\//.test(u.pathname)))return route.abort();
    const request=new Request(incoming.url(),{method:incoming.method(),headers:await incoming.allHeaders(),...(incoming.postDataBuffer()?{body:incoming.postDataBuffer()}:{} )});
    const response=await customerRoute(request,env,admin?executive:null);
    await route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});
  });
  if(compatibility)await context.addInitScript(()=>{
    for(const method of ['parseCreationOptionsFromJSON','parseRequestOptionsFromJSON'])Object.defineProperty(PublicKeyCredential,method,{value:undefined,configurable:true});
    Object.defineProperty(PublicKeyCredential.prototype,'toJSON',{value:undefined,configurable:true});
  });
  const page=await context.newPage();
  const client=await context.newCDPSession(page);
  await client.send('WebAuthn.enable');
  await client.send('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',transport:'internal',hasResidentKey:true,hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true}});
  page.on('dialog',dialog=>dialog.accept());
  return {context,page,client};
}
async function createCompany(name){
  const response=await customerRoute(new Request(origin+'/customer-admin/api/tenants',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({name})}),env,executive);
  assert.equal(response.status,201);
  return response.json();
}
async function enroll(page,company,name,invite){
  await page.goto(origin+'/customer/');
  await expect(page.getByRole('heading',{name:'Business workspace'})).toBeVisible();
  await page.locator('#invite-details summary').click();
  await page.locator('#member-name').fill(name);
  await page.locator('#invite-code').fill(invite);
  await page.getByRole('button',{name:'Join company and create passkey'}).click();
  await expect(page.getByRole('heading',{name:company,exact:true})).toBeVisible({timeout:15000});
}
async function logoutAndLogin(page,company){
  await page.getByRole('button',{name:'Sign out'}).click();
  await expect(page.getByRole('heading',{name:'Business workspace'})).toBeVisible();
  await page.getByRole('button',{name:'Sign in with a passkey'}).click();
  await expect(page.getByRole('heading',{name:company,exact:true})).toBeVisible({timeout:15000});
}
try{
  // Existing admin one-click enrollment (synthetic owner privilege only).
  const a=await openBrowser({admin:true});
  const p=a.page;
  await p.goto(origin+'/customer-admin/');
  await p.locator('#tenant-name').fill('Synthetic Browser A');
  await p.getByRole('button',{name:'Create workspace & owner invitation'}).click();
  await expect(p.locator('#invitation')).toBeVisible();
  await p.getByRole('button',{name:'Open customer enrollment'}).click();
  await p.waitForURL(origin+'/customer/');
  await expect(p.locator('#invite-details')).toHaveAttribute('open','');
  assert.equal((await p.locator('#invite-code').inputValue()).length,43);
  await p.locator('#member-name').fill('Synthetic Owner A');
  await p.getByRole('button',{name:'Join company and create passkey'}).click();
  await expect(p.getByRole('heading',{name:'Synthetic Browser A',exact:true})).toBeVisible({timeout:15000});
  await expect(p.locator('#commercial')).toBeVisible();
  await expect(p.locator('#editor')).toBeHidden();
  await p.getByLabel('Marketing Orchestrator',{exact:true}).check();
  await p.getByLabel('Enterprise workflow',{exact:true}).check();
  await p.getByRole('button',{name:'Request selected services'}).click();
  const order=p.locator('#service-orders article').filter({has:p.getByRole('heading',{name:'Marketing Orchestrator',exact:true})});
  await expect(order.getByText('Requested',{exact:true})).toBeVisible();
  // Separate platform-owner UI records an illustrative issued invoice, approval,
  // activation and fulfillment. The fake hosted link is never opened.
  const adminBrowser=await openBrowser({admin:true});
  const ap=adminBrowser.page;
  await ap.goto(origin+'/customer-admin/');
  const companyCard=ap.locator('#tenants > article').filter({has:ap.getByRole('heading',{name:'Synthetic Browser A',exact:true})});
  await companyCard.getByText('Service orders & fulfillment',{exact:true}).click();
  const adminOrder=companyCard.locator('article').filter({has:ap.getByRole('heading',{name:'Marketing Orchestrator',exact:true})});
  const step=async(action,state,reference)=>{
    await expect(adminOrder).toBeVisible();
    await adminOrder.locator('form select').selectOption(action);
    await adminOrder.getByLabel('Reference (no credentials or patient data)').fill(reference);
    if(action==='invoice')await adminOrder.getByLabel('Hosted Stripe invoice link').fill('https://invoice.stripe.com/i/SyntheticBrowserOnly');
    await adminOrder.locator('form button').click();
    await expect(adminOrder.getByText(state,{exact:true})).toBeVisible();
  };
  await step('invoice','Invoice available','QA invoice 001');
  await p.getByRole('button',{name:'Refresh services'}).click();
  await expect(order.getByRole('link',{name:'Open secure Stripe invoice'})).toBeVisible();
  await expect(p.locator('#editor')).toBeHidden();
  await step('approve','Approved for activation','QA approval 001');
  await step('activate','Active','QA activation 001');
  await p.getByRole('button',{name:'Refresh services'}).click();
  await expect(p.locator('#editor')).toBeVisible();
  await p.locator('#title').fill('Synthetic campaign');
  await p.locator('#channel').selectOption('Facebook');
  const future=new Date(Date.now()+48*3600*1000);
  await p.locator('#planned-date').fill(future.toISOString().slice(0,10));
  await p.locator('#content').fill('Synthetic marketing content; no publication.');
  await p.getByRole('button',{name:'Save draft',exact:true}).click();
  await expect(p.getByRole('heading',{name:'Synthetic campaign',exact:true})).toBeVisible();
  await expect(p.locator('#operations')).toBeVisible();
  await p.locator('#drive-name').fill('Synthetic media');
  await p.locator('#drive-url').fill('https://drive.google.com/file/d/SyntheticBrowser12345/view');
  await p.getByRole('button',{name:'Add file reference'}).click();
  await expect(p.locator('#drive-assets').getByText('Synthetic media',{exact:true})).toBeVisible();
  const card=p.locator('#campaigns article').filter({hasText:'Synthetic campaign'});
  await card.locator('select').selectOption({label:'Synthetic media'});
  await card.getByRole('button',{name:'Save media attachment'}).click();
  await expect(card.getByRole('link',{name:'Open in Google Drive: Synthetic media'})).toBeVisible();
  await card.getByRole('button',{name:'Approve draft'}).click();
  await expect(card.getByText('Approved',{exact:true})).toBeVisible();
  await p.locator('#delivery-campaign').selectOption({label:'Synthetic campaign · Facebook'});
  await p.locator('#delivery-time').fill(future.toISOString().slice(0,16));
  await p.getByRole('button',{name:'Schedule manual delivery'}).click();
  await expect(p.locator('#deliveries').getByText('Scheduled — manual',{exact:false})).toBeVisible();
  await step('deliver','Delivery confirmed','QA fulfillment 001');
  await logoutAndLogin(p,'Synthetic Browser A');
  await expect(p.getByRole('heading',{name:'Synthetic campaign',exact:true})).toBeVisible();
  await expect(p.locator('#deliveries').getByText('Scheduled — manual',{exact:false})).toBeVisible();
  await expect(order.getByText('Delivery confirmed',{exact:true})).toBeVisible();
  await step('suspend','Suspended','QA suspension 001');
  await p.getByRole('button',{name:'Refresh services'}).click();
  await expect(p.locator('#editor')).toBeHidden();
  assert.equal(await p.evaluate(async()=> (await fetch('/customer/api/campaigns')).status),403);
  await adminBrowser.context.close();
  // A second independent tenant uses WebAuthn without the 2025 JSON helper APIs.
  const company=await createCompany('Synthetic Browser B');
  const b=await openBrowser({compatibility:true});
  await enroll(b.page,'Synthetic Browser B','Synthetic Owner B',company.invite);
  await expect(b.page.getByText('No service orders yet.',{exact:true})).toBeVisible();
  await expect(b.page.locator('#editor')).toBeHidden();
  assert.equal(await b.page.evaluate(async()=> (await fetch('/customer/api/campaigns')).status),403);
  await logoutAndLogin(b.page,'Synthetic Browser B');
  assert.equal(await b.page.evaluate(async()=> (await fetch('/customer-admin/api/tenants')).status),403);
  await b.context.close();
  await a.context.close();
  assert.equal(db.prepare('SELECT COUNT(*) n FROM customer_members').get().n,2);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM marketing_keys').get().n,0);
  console.log('PASS actual Chromium WebAuthn: admin handoff, enrollment, re-login, legacy JSON compatibility, commercial lifecycle, invoice approval, activation, campaign, Drive reference, manual schedule, delivery, suspension and tenant isolation. Synthetic local data only; no publication.');
}finally{await browser.close();db.close()}

