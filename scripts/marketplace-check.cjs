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
   assert.equal(await products.count(),22);
   assert.equal(await page.locator('#divisions').isVisible(),true);
   assert.equal(await page.locator('#products').isVisible(),false);
   assert.equal(await page.locator('#divisions').evaluate(x=>getComputedStyle(x).gridTemplateColumns.split(' ').length),columns);
   assert.equal(await page.locator('#divisions h2').filter({hasText:'Enterprise Solutions'}).count(),0);
   assert.equal(await divisions.filter({hasText:'GreenBridge Mobile'}).locator('a.primary').getAttribute('href'),'/greenbridge/');
   assert.match(await divisions.filter({hasText:'Web & App Development'}).innerText(),/\$2,000/);
   assert.equal(await divisions.filter({hasText:'Web & App Development'}).locator('a.primary').getAttribute('href'),'/commercial-packages/#digital');
   for(const panel of ['#divisions','#products']){
    if(panel==='#products') await page.getByRole('tab',{name:'22 individual products'}).click();
    const cards=page.locator(panel+' article');
    assert.equal(await page.locator(panel).isVisible(),true);
    for(const card of await cards.all()){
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
   assert.equal(await web.locator('a.primary').getAttribute('href'),'/commercial-packages/#digital');
   assert.equal(await page.getByRole('link',{name:'Pay invoice',exact:true}).getAttribute('href'),'/pay-invoice/');
   await page.getByRole('tab',{name:'Business divisions'}).click();
   assert.equal(await page.locator('#products').isVisible(),false);
   await page.locator('header a.brand').click();await page.waitForURL(base+'/');
   await context.close();
   console.log('PASS marketplace homepage navigation, 34 images, product tabs and layout at '+width+'px');
  }
 } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1});
