const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.MARKETPLACE_BASE || 'http://127.0.0.1:8765';
(async () => {
 const launch = {headless:true};
 if(process.env.CHROMIUM_PATH) launch.executablePath=process.env.CHROMIUM_PATH;
 const browser = await chromium.launch(launch);
 try {
  for (const [width,height,columns] of [[1440,960,3],[820,900,2],[390,844,1],[320,800,1]]) {
   const context = await browser.newContext({viewport:{width,height}});
   await context.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
   const page=await context.newPage();
   assert.equal((await page.goto(base+'/')).status(),200);
   // Use the same consent control a first-time visitor sees. No consent bypass.
   await page.locator('#mt-cookie').getByRole('button',{name:'Necessary only',exact:true}).click();
   assert.equal(await page.locator('#mt-cookie').isVisible(),false);
   const entry=page.locator('a[aria-label="Marketplace"]');
   assert.equal(await entry.count(),1);
   assert.equal(await entry.getAttribute('href'),'/marketplace/');
   assert.equal(await entry.innerText(),'Marketplace');
   await entry.click();
   await page.waitForURL(base+'/marketplace/');
   await page.getByRole('heading',{name:'Explore our products & services',exact:true}).waitFor();
   const divisions=page.locator('#divisions article'), products=page.locator('#products article');
   assert.equal(await divisions.count(),12);
   const donateCard=divisions.filter({has:page.getByRole('heading',{name:'Autism 360',exact:true})}).getByRole('link',{name:'Donate for Autism',exact:true});
   assert.ok(await donateCard.isVisible());
   assert.equal(await donateCard.getAttribute('href'),'/autism-family-support/');
   assert.equal(await donateCard.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(23, 102, 77)');
   assert.equal(await products.count(),22);
   assert.equal(await page.locator('#divisions').isVisible(),true);
   assert.equal(await page.locator('#products').isVisible(),false);
   assert.equal(await page.locator('#divisions').evaluate(x=>getComputedStyle(x).gridTemplateColumns.split(' ').length),columns);
   assert.equal(await page.locator('#divisions h2').filter({hasText:'Enterprise Solutions'}).count(),0);
   assert.equal(await divisions.filter({hasText:'GreenBridge Mobile'}).locator('a.primary').getAttribute('href'),'/marketplace/products/greenbridge-mobile/');
   assert.match(await divisions.filter({hasText:'Web & App Development'}).innerText(),/\$2,000/);
   assert.equal(await divisions.filter({hasText:'Web & App Development'}).locator('a.primary').getAttribute('href'),'/marketplace/products/web-app-development/');
   const detailLinks=[];
   for(const panel of ['#divisions','#products']){
    if(panel==='#products') await page.getByRole('tab',{name:'22 individual products'}).click();
    const cards=page.locator(panel+' article');
    assert.equal(await page.locator(panel).isVisible(),true);
    for(const card of await cards.all()){
     const primary=card.locator('a.primary'), href=await primary.getAttribute('href');
     assert.equal(await primary.innerText(),'Explore Product');
     assert.match(href,/^\/marketplace\/products\/[a-z0-9-]+\/$/);
     assert.equal(await card.locator('a.website-preview').getAttribute('href'),href);
     detailLinks.push({href,title:await card.locator('h2').innerText()});
     const img=card.locator('img');await img.scrollIntoViewIfNeeded();
     await img.evaluate(el=>el.decode());
     const [a,b]=await Promise.all([card.boundingBox(),img.boundingBox()]);
     assert.ok(a&&b&&Math.abs(b.width/a.width-.5)<.025&&Math.abs(b.height/a.height-.5)<.025,'artwork must occupy top-right quarter');
     assert.ok(await card.locator('.mini-content').evaluate(el=>el.scrollHeight<=el.clientHeight+2),'card overflows: '+await card.locator('h2').innerText());
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),'page overflows');
   }
   const web=products.filter({hasText:'Website Design & Web Development'});
   assert.match(await web.innerText(),/\$2,000 one-time/);
   assert.equal(await web.locator('a.primary').getAttribute('href'),'/marketplace/products/website-design-development/');
   assert.equal(await page.getByRole('link',{name:'Pay invoice',exact:true}).getAttribute('href'),'/pay-invoice/');
   await page.getByRole('tab',{name:'Business divisions'}).click();
   assert.equal(await page.locator('#products').isVisible(),false);
   // Verify every listing has a unique, matching, accessible information page.
   assert.equal(new Set(detailLinks.map(x=>x.href)).size,34);
   await divisions.first().getByRole('link',{name:'Explore Product',exact:true}).click();
   await page.waitForURL(base+detailLinks[0].href);
   for(const item of detailLinks){
    if(page.url()!==base+item.href) assert.equal((await page.goto(base+item.href)).status(),200);
    await page.getByRole('heading',{level:1,name:item.title,exact:true}).waitFor();
    const primary=page.locator('.detail-primary');
    assert.ok(await primary.isVisible());
    const orderHref=await primary.getAttribute('href');
    assert.ok(orderHref.startsWith('mailto:team@medtells.com?')||orderHref.startsWith('https://medtells-api-preview8c73.scoryell.workers.dev/store/?qty_MED-')||['/greenbridge/#plans','/commercial-packages/#digital'].includes(orderHref));
    const contact=page.getByRole('link',{name:'Contact MEDTells',exact:true});
    const contactHref=await contact.getAttribute('href');
    assert.ok(contactHref.startsWith('mailto:team@medtells.com?'));
    assert.ok(decodeURIComponent(contactHref).includes(item.title),'inquiry identifies selected product');
    assert.equal(await page.getByRole('link',{name:'Call 1-833-263-3835',exact:true}).getAttribute('href'),'tel:+18332633835');
    assert.equal(await page.getByRole('link',{name:'Already have an invoice?',exact:true}).getAttribute('href'),'/pay-invoice/');
    assert.ok(await page.locator('.detail-photo').evaluate(el=>el.complete&&el.naturalWidth>0),'missing product artwork');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),'detail page overflow: '+item.title);
    if(item.title==='Autism 360'){
     const donate=page.locator('.order-card').getByRole('link',{name:'Donate for Autism',exact:true});
     assert.ok(await donate.isVisible());
     assert.equal(await donate.getAttribute('href'),'/autism-family-support/');
     assert.equal(await donate.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(23, 102, 77)');
     assert.ok((await donate.boundingBox()).y < (await page.locator('.detail-price').boundingBox()).y,'donation must appear above request a quote');
     await donate.click();
     await page.waitForURL(base+'/autism-family-support/');
     await page.getByRole('heading',{name:'Help an Autism Family Thrive',exact:true}).waitFor();
     // The existing giving calculator adds amount and goal query parameters.
     const handoff=page.locator('#donate-link');
     await handoff.waitFor({state:'visible'});
     const destination=new URL(await handoff.getAttribute('href'),base);
     assert.equal(destination.origin,base);
     assert.equal(destination.pathname,'/autism-family-support/donate/');
     assert.equal((await page.goto(base+item.href)).status(),200);
    }
    if(item.title==='GreenBridge Mobile'){
     assert.equal(orderHref,'/greenbridge/#plans');
     assert.equal(await page.getByRole('link',{name:'Continue to Perch Mobile'}).getAttribute('href'),'https://perchmobile.app/plans?ref=GB1');
    }
    if(['Website Design & Web Development','Web & App Development'].includes(item.title)){
     assert.match(await page.locator('.detail-price').innerText(),/\$2,000/);
     assert.equal(orderHref,'/commercial-packages/#digital');
    }
   }
   await page.getByRole('link',{name:'All products & services',exact:true}).click();
   await page.waitForURL(base+'/marketplace/');
   await page.locator('header a.brand').click();await page.waitForURL(base+'/');
   await context.close();
   console.log('PASS marketplace homepage navigation, 34 images, 34 product details, purchase/contact links and layout at '+width+'px');
  }
 } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1});
