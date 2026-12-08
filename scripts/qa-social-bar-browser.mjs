/** All browser requests are intercepted; no real vendor requests/impressions. */
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {chromium} from 'playwright-core';
import {SOCIAL_BAR_URL} from '../src/lib/social-bar.mjs';
const home=readFileSync('dist/index.html','utf8');
const directory=readFileSync('dist/worksheets/index.html','utf8');
const tool=readFileSync('dist/two-step-equations-worksheets/index.html','utf8');
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].filter(Boolean).find(existsSync);
assert.ok(chrome,'Chrome executable required');
const browser=await chromium.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const mode of ['home','directory','print','query','hash','main-anchor','shared-hash','gpc','preview','tool']){
  const context=await browser.newContext({viewport:{width:390,height:844}});
  let adRequests=0;
  const base='https://mathworksheetstudio.com';
  const url=mode==='preview'?'https://preview.math-works.pages.dev/':mode==='query'?base+'/?ads=off':mode==='hash'?base+'/#how-it-works':mode==='main-anchor'?base+'/#main-content':mode==='shared-hash'?base+'/#shared-data':mode==='directory'?base+'/worksheets/':mode==='tool'?base+'/two-step-equations-worksheets/':base+'/';
  const html=mode==='directory'?directory:mode==='tool'?tool:home;
  await context.route('**/*',async route=>{
   if(route.request().url()===SOCIAL_BAR_URL){
    adRequests++;
    await route.fulfill({contentType:'application/javascript',body:'window.__mockSocialBarLoaded=true;'});
   }else if(route.request().isNavigationRequest())await route.fulfill({contentType:'text/html',body:html});
   else await route.abort();
  });
  const page=await context.newPage();
  if(mode==='print')await page.emulateMedia({media:'print'});
  if(mode==='gpc')await page.addInitScript(()=>Object.defineProperty(navigator,'globalPrivacyControl',{value:true,configurable:true}));
  await page.goto(url,{waitUntil:'load'});
  if(['home','directory','hash','main-anchor'].includes(mode)){
   await page.waitForFunction(()=>window.__mockSocialBarLoaded===true);
   assert.equal(adRequests,1,'Exactly one automatic ad request: '+mode);
   assert.equal(await page.locator('body > script#adsterra-social-bar').getAttribute('src'),SOCIAL_BAR_URL);
   assert.equal(await page.locator('body > script#adsterra-social-bar').getAttribute('data-cfasync'),'false');
   assert.equal(await page.locator('#social-bar-choice').count(),0,'No consent-click UI');
  }else{
   assert.equal(adRequests,0,'Ad-free case: '+mode);
   assert.equal(await page.locator('#adsterra-social-bar').count(),0);
  }
  await context.close();
 }
 console.log('Adsterra automatic-load mocked browser checks PASS; no real ad requests were made.');
}finally{await browser.close();}
