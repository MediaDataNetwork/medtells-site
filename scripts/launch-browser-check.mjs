import {chromium,webkit,devices} from '@playwright/test';
import assert from 'node:assert/strict';
for (const [engine,options] of [[chromium,devices['Desktop Chrome']],[chromium,devices['Pixel 7']],[webkit,devices['iPhone 13']]]) {
 const browser=await engine.launch({headless:true});
 try {
 const context=await browser.newContext(options);
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8765/autism-hub/');
 await page.getByRole('heading',{name:'Welcome to your Caregiver Hub'}).waitFor();
 await page.locator('#workspaceEntry').fill('Synthetic test task');
 await page.locator('#workspaceForm button[type=submit]').click();
 await page.getByText('Synthetic test task',{exact:true}).waitFor();
 await page.reload();
 await page.getByText('Synthetic test task',{exact:true}).waitFor();
 await page.goto('http://127.0.0.1:8765/autism-hub/parents/');
 await page.locator('#parent-create input[name=pin]').fill('724681');
 await page.locator('#parent-create button').click();
 await page.locator('#parent-settings').waitFor();
 await page.locator('#parent-settings input[name=games]').uncheck();
 await page.locator('#parent-settings button').click();
 await page.locator('#parent-unlock').waitFor();
 await page.goto('http://127.0.0.1:8765/autism-hub/child/games/');
 await page.locator('[data-play]').first().click();
 await page.getByText('Games are unavailable under the current parent settings.').waitFor();
 await page.goto('http://127.0.0.1:8765/autism-hub/link/');
 await page.getByText(/Not connected. Secure invitation codes/).waitFor();
 assert.deepEqual(errors,[]);
 console.log('PASS',engine.name(),options.viewport);
 await context.close();
 } finally {await browser.close()}
}
