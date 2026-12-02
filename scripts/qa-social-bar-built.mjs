import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {SOCIAL_BAR_URL} from '../src/lib/social-bar.mjs';
const approved=process.argv.includes('--approved');
function scan(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?scan(join(dir,e.name)):e.name==='index.html'?[join(dir,e.name)]:[]);}
let count=0;
for(const file of scan('dist')){
 const html=readFileSync(file,'utf8');
 const intended=approved&&['dist/index.html','dist/worksheets/index.html'].includes(file);
 assert.equal(html.includes(SOCIAL_BAR_URL),intended,'Ad URL exposure: '+file);
 assert.equal(html.includes('id="social-bar-loader"'),intended,'Ad loader: '+file);
 assert.ok(!/<script\b[^>]*\ssrc\s*=\s*["']https:\/\/bauval\.org/i.test(html),'No unguarded static ad request: '+file);
 if(intended){count++;assert.ok(html.includes('data-cfasync'));assert.ok(html.includes('document.body.appendChild(ad)'));assert.ok(html.includes('navigator.globalPrivacyControl'));assert.ok(!html.includes('social-bar-choice'));}
}
assert.equal(count,approved?2:0);
console.log('Adsterra static release audit PASS: '+count+' automatic entry pages; no unguarded script tag or preview exposure.');
