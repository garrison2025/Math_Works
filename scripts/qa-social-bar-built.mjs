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
 assert.equal(html.includes('id="social-bar-choice"'),intended,'Ad panel: '+file);
 assert.ok(!/<script\b[^>]*\bsrc=["']https:\/\/bauval\.org/i.test(html),'No automatic ad request: '+file);
 if(intended){count++;assert.ok(html.includes('data-cfasync'));assert.ok(html.includes('18 or older'));assert.ok(html.includes('Continue without advertising'));}
}
assert.equal(count,approved?2:0);
console.log('Adsterra static release audit PASS: '+count+' optional entry pages, no automatic third-party script request.');
