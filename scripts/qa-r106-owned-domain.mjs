/** R109 actual owned-domain read-only release gate; checks 64 canonical URLs and legacy 301s. */
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
const sha=process.env.GITHUB_SHA;
assert.match(sha,/^[0-9a-f]{40}$/,'Pin the expected main commit SHA');
const base='https://mathworksheetstudio.com';
const out='qa-artifacts/r106-owned-domain';mkdirSync(out,{recursive:true});
const result={domain:base,sha,verified:[],warnings:[],status:'NOT_RUN'};
const delay=ms=>new Promise(ok=>setTimeout(ok,ms));
async function get(url){
 const r=await fetch(url,{redirect:'follow',signal:AbortSignal.timeout(20000),headers:{'Cache-Control':'no-cache'}});
 return {status:r.status,text:await r.text(),url:r.url,contentType:r.headers.get('content-type')||'',xRobots:r.headers.get('x-robots-tag')||'',mitigated:r.headers.get('cf-mitigated')||''};
}
const meta=(html,name)=>{
 const tag=html.match(new RegExp('<meta\\s+name="'+name+'"[^>]*>','i'))?.[0]||'';
 return tag.match(/\bcontent="([^"]*)"/i)?.[1]||'';
};
// Cloudflare Scrape Shield may intentionally rewrite mailto links on the owned
// domain. Its data-cfemail hex payload is first-byte XOR encoded; validate the
// decoded public contact value instead of requiring unprotected raw HTML.
function hasContactAddress(html){
 const expected='contact@mathworksheetstudio.com';
 if(html.includes('mailto:'+expected))return true;
 for(const [,encoded] of html.matchAll(/data-cfemail="([a-f0-9]+)"/gi)){
  if(encoded.length<4||encoded.length%2!==0)continue;
  const bytes=encoded.match(/.{2}/g)?.map(hex=>parseInt(hex,16))||[];
  const decoded=bytes.slice(1).map(byte=>String.fromCharCode(byte^bytes[0])).join('');
  if(decoded===expected)return true;
 }
 return false;
}
assert.ok(hasContactAddress('<span data-cfemail="51323e3f25303225113c302539263e233a223934342522252435383e7f323e3c">'),'Cloudflare email decode fixture');
async function verify(){
 let observed='unavailable';
 for(let i=0;i<60;i++){
  try{const r=await get(base+'/?build='+sha.slice(0,12));observed=r.status===200?meta(r.text,'math-works-build-sha'):'HTTP '+r.status;if(observed===sha)break;}
  catch(error){observed=String(error);}
  await delay(10000);
 }
 assert.equal(observed,sha,'Domain does not yet serve the expected main SHA');
 result.verified.push('Cloudflare purchased-domain HTTPS returns the exact built main SHA');
 const routes=JSON.parse(readFileSync(new URL('../src/data/routes.json',import.meta.url),'utf8'));
 assert.equal(routes.length,55);
 let i=0;
 await Promise.all(Array.from({length:5},async()=>{while(i<routes.length){
  const route=routes[i++],r=await get(base+'/'+route.slug+'/');
  const legacyTarget={'algebra-general-worksheets':'/algebra/','geometry-general-worksheets':'/geometry/'}[route.slug];
  assert.equal(r.status,200,'Missing path '+route.slug);
  assert.equal(meta(r.text,'math-works-build-sha'),sha,'Wrong SHA '+route.slug);
  if(legacyTarget){assert.equal(r.url,base+legacyTarget,'Legacy URL must resolve to canonical hub '+route.slug);assert.equal(meta(r.text,'robots'),'index,follow,max-image-preview:large','Canonical subject indexability '+legacyTarget);assert.ok(r.text.includes('href="https://mathworksheetstudio.com'+legacyTarget+'"'),'Canonical subject '+legacyTarget);continue;}
  const isIndexed=route.type!=='HOLD'||['word-problems-worksheets','worksheets-by-grade'].includes(route.slug);
  assert.equal(meta(r.text,'robots'),isIndexed?'index,follow,max-image-preview:large':'noindex,follow','Published index status '+route.slug);
  if(!isIndexed)assert.ok(!/<link[^>]*rel="canonical"/i.test(r.text),'HOLD canonical leak '+route.slug);
  else assert.ok(r.text.includes('href="https://mathworksheetstudio.com/'+route.slug+'/"'),'Canonical '+route.slug);
 }}));
 result.verified.push('51 core tools, 2 promoted generators and 2 legacy subject 301s; SHA verified');
 const [home,contact,privacy,robots,sitemap,llms]=await Promise.all([
  get(base+'/'),get(base+'/contact/'),get(base+'/privacy/'),
  get(base+'/robots.txt'),get(base+'/sitemap.xml'),get(base+'/llms.txt')
 ]);
 for(const [name,r] of Object.entries({home,contact,privacy})){
  assert.equal(r.status,200,name+' HTTP');
  assert.equal(meta(r.text,'math-works-build-sha'),sha,name+' SHA mismatch');
  assert.equal(meta(r.text,'robots'),'index,follow,max-image-preview:large',name+' public SEO');
  const path=name==='home'?'/':name==='contact'?'/contact/':'/privacy/';
  assert.ok(r.text.includes('href="https://mathworksheetstudio.com'+path+'"'),name+' owned canonical');
 }
 assert.ok(hasContactAddress(contact.text),'Live Contact email absent or wrongly Cloudflare-obfuscated');
 assert.ok(hasContactAddress(privacy.text),'Live Privacy email absent or wrongly Cloudflare-obfuscated');
 assert.equal(robots.status,200);assert.match(robots.text,/User-agent: \*/);
 assert.equal(sitemap.status,200);
 const sitemapUrls=[...sitemap.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
 assert.equal(sitemapUrls.length,64,'Sitemap must have 64 owner-approved URLs');
 assert.equal(new Set(sitemapUrls).size,64,'Duplicate sitemap URLs');
 assert.ok(sitemapUrls.every(url=>url.startsWith(base+'/')),'Noncanonical sitemap URL');
 assert.ok(sitemapUrls.includes(base+'/worksheets/'),'Missing worksheet directory');
 for(const slug of ['algebra-general-worksheets','geometry-general-worksheets'])
  assert.ok(!sitemapUrls.includes(base+'/'+slug+'/'),'HOLD sitemap leak '+slug);
 assert.match(robots.text,/Sitemap: https:\/\/mathworksheetstudio\.com\/sitemap\.xml/);
 // R115: inspect the served files, not just their repository copies.
 const expectedPaths=['/','/about/','/contact/','/privacy/','/terms/','/worksheets/',
  '/arithmetic/','/fractions/','/algebra/','/geometry/','/data-statistics/',
  '/word-problems-worksheets/','/worksheets-by-grade/',
  ...routes.filter(r=>r.type!=='HOLD').map(r=>'/'+r.slug+'/')];
 assert.equal(expectedPaths.length,64);
 assert.deepEqual(new Set(sitemapUrls),new Set(expectedPaths.map(p=>base+p)),'Live sitemap membership must match the 64 approved pages');
 assert.equal(llms.status,200,'Live llms.txt HTTP');
 assert.match(llms.contentType,/^text\/plain\b/i,'llms.txt must be served as plain text');
 assert.equal(llms.text.replace(/\r\n/g,'\n').trim(),readFileSync(new URL('../public/llms.txt',import.meta.url),'utf8').replace(/\r\n/g,'\n').trim(),'Live llms.txt must match the deployed main file');
 const llmsLinks=[...llms.text.matchAll(/^\s*-\s+\[[^\]]+\]\((https:\/\/[^)\s]+)\)/gm)].map(m=>m[1]);
 assert.equal(llmsLinks.length,65);
 assert.equal(new Set(llmsLinks).size,65);
 assert.deepEqual(new Set(llmsLinks.filter(u=>u.startsWith(base+'/'))),new Set(sitemapUrls),'Live llms.txt and sitemap coverage');
 result.verified.push('Live plain-text llms.txt: 64 canonical site links plus the source repository');
 const blocking=/\b(?:noindex|nosnippet|none)\b|max-snippet\s*:\s*0\b/i;
 // Generic HTTP directives are checked independently of any agent-specific directives.
 const globalHeaderBlocked=value=>value.split(',').some(part=>!part.includes(':')?blocking.test(part):/^\s*max-snippet\s*:\s*0\b/i.test(part));
 let k=0;
 result.httpIndexability=[];
 await Promise.all(Array.from({length:4},async()=>{while(k<expectedPaths.length){
  const path=expectedPaths[k++],r=await get(base+path);
  assert.equal(r.status,200,'Canonical URL HTTP '+path);
  assert.equal(r.url,base+path,'Unexpected canonical redirect '+path);
  assert.equal(meta(r.text,'math-works-build-sha'),sha,'Canonical build SHA '+path);
  assert.equal(meta(r.text,'robots'),'index,follow,max-image-preview:large','Canonical robots '+path);
  assert.ok(r.text.includes('<link rel="canonical" href="'+base+path+'"'),'Canonical link '+path);
  assert.match(r.contentType,/^text\/html\b/i,'Canonical HTML MIME '+path);
  assert.ok(!r.mitigated,'Cloudflare challenge for canonical '+path);
  assert.ok(!globalHeaderBlocked(r.xRobots),'Potential restrictive X-Robots-Tag '+path+': '+r.xRobots);
  result.httpIndexability.push({path,status:r.status,xRobots:r.xRobots,contentType:r.contentType});
 }}));
 result.verified.push('All 64 canonical pages verified over HTTPS for expected SHA, robots metadata, MIME type and generic HTTP index/snippet restrictions');
 // The public robots file may be changed by Cloudflare independently of the build.
 // This site uses ASCII paths. Support grouped agents, wildcard paths and longest-rule
 // precedence (Allow wins ties); do not infer verified crawler IP access from a UA probe.
 function robotsAllows(body,agent,path){
  const groups=[];let g=null;
  for(const raw of body.split(/\r?\n/)){
   const line=raw.split('#')[0].trim(),m=line.match(/^([^:]+):\s*(.*)$/);
   if(!m)continue;
   const key=m[1].trim().toLowerCase(),value=m[2].trim();
   if(key==='user-agent'){
    if(!g||g.rules.length){g={agents:[],rules:[]};groups.push(g);}
    g.agents.push(value.toLowerCase());
   }else if(g&&(key==='allow'||key==='disallow'))g.rules.push({allow:key==='allow',pattern:value});
  }
  const token=agent.toLowerCase();
  const exact=groups.filter(g=>g.agents.includes(token));
  const selected=exact.length?exact:groups.filter(g=>g.agents.includes('*'));
  const matches=selected.flatMap(g=>g.rules).filter(r=>r.pattern&&new RegExp('^'+r.pattern.split('*').map((p,i,arr)=>p.replace(/[.+?^{}()|[\]\\]/g,'\\ assert.match(robots.text,/Sitemap: https:\/\/mathworksheetstudio\.com\/sitemap\.xml/);').replace(/\$/,i===arr.length-1?'
 for(const [source,target] of [['/algebra-general-worksheets','/algebra/'],['/algebra-general-worksheets/','/algebra/'],['/geometry-general-worksheets','/geometry/'],['/geometry-general-worksheets/','/geometry/']]){
  const rr=await fetch(base+source,{redirect:'manual',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(20000)});
  assert.equal(rr.status,301,'Legacy redirect '+source);
  assert.equal(new URL(rr.headers.get('location')||'',base).pathname,target,'Redirect destination '+source);
 }
 result.verified.push('Contact email, 64 canonical sitemap URLs, four 301 subject URL variants and category/grade publication');
 try{const www=await get('https://www.mathworksheetstudio.com/');
  if(www.url!==base+'/')result.warnings.push('www apex 301 not independently verified: '+www.url);
 }catch(e){result.warnings.push('www is not yet verified or routable: '+String(e).slice(0,120));}
 result.status='PASS';console.log('R109 LIVE SEO SUCCESS: 64 canonical URLs, 2 legacy subject 301s, 51 core topics and 5 enriched subject directories');
}
try{await verify()}catch(error){result.status='FAIL';result.errors=[String(error?.stack||error)];console.error(error);process.exitCode=1;}
finally{writeFileSync(out+'/evidence.json',JSON.stringify(result,null,2)+'\n');}
:'\\
 for(const [source,target] of [['/algebra-general-worksheets','/algebra/'],['/algebra-general-worksheets/','/algebra/'],['/geometry-general-worksheets','/geometry/'],['/geometry-general-worksheets/','/geometry/']]){
  const rr=await fetch(base+source,{redirect:'manual',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(20000)});
  assert.equal(rr.status,301,'Legacy redirect '+source);
  assert.equal(new URL(rr.headers.get('location')||'',base).pathname,target,'Redirect destination '+source);
 }
 result.verified.push('Contact email, 64 canonical sitemap URLs, four 301 subject URL variants and category/grade publication');
 try{const www=await get('https://www.mathworksheetstudio.com/');
  if(www.url!==base+'/')result.warnings.push('www apex 301 not independently verified: '+www.url);
 }catch(e){result.warnings.push('www is not yet verified or routable: '+String(e).slice(0,120));}
 result.status='PASS';console.log('R109 LIVE SEO SUCCESS: 64 canonical URLs, 2 legacy subject 301s, 51 core topics and 5 enriched subject directories');
}
try{await verify()}catch(error){result.status='FAIL';result.errors=[String(error?.stack||error)];console.error(error);process.exitCode=1;}
finally{writeFileSync(out+'/evidence.json',JSON.stringify(result,null,2)+'\n');}
)).join('.*')).test(path));
  matches.sort((a,b)=>b.pattern.replace(/[*$]/g,'').length-a.pattern.replace(/[*$]/g,'').length||Number(b.allow)-Number(a.allow));
  return matches[0]?.allow??true;
 }
 const agents=['Googlebot','bingbot','OAI-SearchBot','Claude-SearchBot','PerplexityBot'];
 assert.equal(robotsAllows('User-agent: *\nDisallow: /\nUser-agent: OAI-SearchBot\nAllow: /','OAI-SearchBot','/'),true);
 assert.equal(robotsAllows('User-agent: *\nDisallow: /private*\nAllow: /private/public
 for(const [source,target] of [['/algebra-general-worksheets','/algebra/'],['/algebra-general-worksheets/','/algebra/'],['/geometry-general-worksheets','/geometry/'],['/geometry-general-worksheets/','/geometry/']]){
  const rr=await fetch(base+source,{redirect:'manual',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(20000)});
  assert.equal(rr.status,301,'Legacy redirect '+source);
  assert.equal(new URL(rr.headers.get('location')||'',base).pathname,target,'Redirect destination '+source);
 }
 result.verified.push('Contact email, 64 canonical sitemap URLs, four 301 subject URL variants and category/grade publication');
 try{const www=await get('https://www.mathworksheetstudio.com/');
  if(www.url!==base+'/')result.warnings.push('www apex 301 not independently verified: '+www.url);
 }catch(e){result.warnings.push('www is not yet verified or routable: '+String(e).slice(0,120));}
 result.status='PASS';console.log('R109 LIVE SEO SUCCESS: 64 canonical URLs, 2 legacy subject 301s, 51 core topics and 5 enriched subject directories');
}
try{await verify()}catch(error){result.status='FAIL';result.errors=[String(error?.stack||error)];console.error(error);process.exitCode=1;}
finally{writeFileSync(out+'/evidence.json',JSON.stringify(result,null,2)+'\n');}
,'Googlebot','/private/public'),true);
 assert.equal(robotsAllows('User-agent: *\nDisallow: /private*\nAllow: /private/public
 for(const [source,target] of [['/algebra-general-worksheets','/algebra/'],['/algebra-general-worksheets/','/algebra/'],['/geometry-general-worksheets','/geometry/'],['/geometry-general-worksheets/','/geometry/']]){
  const rr=await fetch(base+source,{redirect:'manual',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(20000)});
  assert.equal(rr.status,301,'Legacy redirect '+source);
  assert.equal(new URL(rr.headers.get('location')||'',base).pathname,target,'Redirect destination '+source);
 }
 result.verified.push('Contact email, 64 canonical sitemap URLs, four 301 subject URL variants and category/grade publication');
 try{const www=await get('https://www.mathworksheetstudio.com/');
  if(www.url!==base+'/')result.warnings.push('www apex 301 not independently verified: '+www.url);
 }catch(e){result.warnings.push('www is not yet verified or routable: '+String(e).slice(0,120));}
 result.status='PASS';console.log('R109 LIVE SEO SUCCESS: 64 canonical URLs, 2 legacy subject 301s, 51 core topics and 5 enriched subject directories');
}
try{await verify()}catch(error){result.status='FAIL';result.errors=[String(error?.stack||error)];console.error(error);process.exitCode=1;}
finally{writeFileSync(out+'/evidence.json',JSON.stringify(result,null,2)+'\n');}
,'Googlebot','/private/public/'),false);
 result.crawlerDiagnostics=[];
 for(const agent of agents){
  const denied=expectedPaths.filter(path=>!robotsAllows(robots.text,agent,path));
  const evidence={agent,robotsDeniedPaths:denied,probeType:'Unverified user-agent probe, not the crawler network',probes:[]};
  result.crawlerDiagnostics.push(evidence);
  if(denied.length)result.warnings.push(agent+' robots.txt denies '+denied.length+' canonical pages; check Cloudflare search access policy');
  for(const path of ['/','/two-step-equations-worksheets/','/llms.txt']){
   try{
    const r=await fetch(base+path,{redirect:'follow',signal:AbortSignal.timeout(15000),headers:{'User-Agent':agent+' (Math Worksheet Studio owner diagnostic)','Cache-Control':'no-cache'}});
    const content=await r.text();
    const ok=r.status===200&&!r.headers.get('cf-mitigated')&&(path==='/llms.txt'?content.startsWith('# Math Worksheet Studio'):meta(content,'math-works-build-sha')===sha);
    evidence.probes.push({path,status:r.status,ok,cfMitigated:r.headers.get('cf-mitigated'),xRobots:r.headers.get('x-robots-tag')});
    if(!ok)result.warnings.push(agent+' diagnostic UA probe did not return expected content for '+path+' (HTTP '+r.status+'); not proof of verified bot blocking');
    if(blocking.test(r.headers.get('x-robots-tag')||'')||blocking.test(meta(content,agent.toLowerCase())))result.warnings.push(agent+' diagnostic response contains potential index/snippet restriction for '+path);
   }catch(error){evidence.probes.push({path,error:String(error)});result.warnings.push(agent+' diagnostic UA probe unavailable for '+path);}
  }
 }
 if(/content-signal\s*:[^\r\n]*\bsearch\s*=\s*no\b/i.test(robots.text))result.warnings.push('robots.txt contains search=no Content-Signal; inspect Cloudflare managed settings and scope');
 result.verified.push('Observed public robots rules and diagnostic HTTP responses for five search crawler user agents; see warnings (not verified bot IP traffic)');
 try{
  const alias=await get('https://math-works.pages.dev/');
  if(alias.url!==base+'/'&&alias.status===200){
   if(meta(alias.text,'robots').includes('noindex'))result.verified.push('Pages alias is noindex');
   else if(alias.text.includes('<link rel="canonical" href="'+base+'/"'))result.warnings.push('Pages alias remains reachable; main-domain canonical present, permanent redirect not verified');
   else result.warnings.push('Pages alias lacks a verified canonical or noindex');
  }else if(alias.url===base+'/')result.verified.push('Pages alias resolves to custom domain (redirect permanence not checked)');
  else result.warnings.push('Pages alias response HTTP '+alias.status);
 }catch(error){result.warnings.push('Pages alias unavailable: '+String(error));}
 console.log('R115 discovery audit: '+result.httpIndexability.length+' canonical HTTP checks, 65 Markdown links and '+result.crawlerDiagnostics.length+' crawler diagnostics; warnings='+result.warnings.length);
 for(const warning of result.warnings)console.warn(warning);

 for(const [source,target] of [['/algebra-general-worksheets','/algebra/'],['/algebra-general-worksheets/','/algebra/'],['/geometry-general-worksheets','/geometry/'],['/geometry-general-worksheets/','/geometry/']]){
  const rr=await fetch(base+source,{redirect:'manual',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(20000)});
  assert.equal(rr.status,301,'Legacy redirect '+source);
  assert.equal(new URL(rr.headers.get('location')||'',base).pathname,target,'Redirect destination '+source);
 }
 result.verified.push('Contact email, 64 canonical sitemap URLs, four 301 subject URL variants and category/grade publication');
 try{const www=await get('https://www.mathworksheetstudio.com/');
  if(www.url!==base+'/')result.warnings.push('www apex 301 not independently verified: '+www.url);
 }catch(e){result.warnings.push('www is not yet verified or routable: '+String(e).slice(0,120));}
 result.status='PASS';console.log('R109 LIVE SEO SUCCESS: 64 canonical URLs, 2 legacy subject 301s, 51 core topics and 5 enriched subject directories');
}
try{await verify()}catch(error){result.status='FAIL';result.errors=[String(error?.stack||error)];console.error(error);process.exitCode=1;}
finally{writeFileSync(out+'/evidence.json',JSON.stringify(result,null,2)+'\n');}
