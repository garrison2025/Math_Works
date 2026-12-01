/** No live advertising requests, clicks or impressions: all requests are intercepted. */
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {chromium} from 'playwright-core';
import {SOCIAL_BAR_URL} from '../src/lib/social-bar.mjs';
const html=readFileSync('dist/index.html','utf8');
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].filter(Boolean).find(existsSync);
assert.ok(chrome,'Chrome executable required');
const browser=await chromium.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const mode of ['underage','deny','allow','print','query','preview']){
  const context=await browser.newContext({viewport:{width:390,height:844}});
  let adRequests=0;
  await context.route('**/*',async route=>{
   const url=route.request().url();
   if(url===SOCIAL_BAR_URL){adRequests++;await route.fulfill({contentType:'application/javascript',body:'window.__mockSocialBarLoaded=true;'});}
   else if(route.request().isNavigationRequest())await route.fulfill({contentType:'text/html',body:html});
   else await route.abort();
  });
  const page=await context.newPage();
  
  await page.goto(mode==='preview'?'https://preview.math-works.pages.dev/':mode==='query'?'https://mathworksheetstudio.com/?test=1':'https://mathworksheetstudio.com/');
  assert.equal(adRequests,0,'No request before choice');
  if(mode==='preview'||mode==='query'){
   // Printing hides the panel; preview/query URLs never enable it.
   assert.ok(await page.locator('#social-bar-choice').isHidden(),mode);
  }else{
   await page.locator('[data-age="'+(mode==='underage'?'other':'adult')+'"]').click();
   assert.equal(adRequests,0,'Age choice must not request ads');
   if(mode==='print'){
    await page.emulateMedia({media:'print'});
    await page.locator('[data-consent="allow"]').evaluate(button=>button.click());
   }else if(mode!=='underage')await page.locator('[data-consent="'+(mode==='allow'?'allow':'deny')+'"]').click();
   if(mode==='allow'){
    await page.waitForFunction(()=>window.__mockSocialBarLoaded===true);
    assert.equal(adRequests,1);
    assert.equal(await page.locator('body > script[data-cfasync="false"]').getAttribute('src'),SOCIAL_BAR_URL);
    assert.equal(await page.locator('body > script[data-cfasync="false"]').getAttribute('data-cfasync'),'false');
    await page.locator('#social-bar-stop').click();
    await page.locator('[data-age="adult"]').waitFor({state:'visible'});
    assert.equal(adRequests,1,'Reload must not automatically re-enable advertising');
   }else assert.equal(adRequests,0,'Declining must never request ads');
  }
  await context.close();
 }
 console.log('Adsterra mocked browser consent checks PASS; no real ad requests were made.');
}finally{await browser.close();}
