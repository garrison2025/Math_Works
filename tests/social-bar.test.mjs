import test from 'node:test';
import assert from 'node:assert/strict';
import {socialBarEligible,SOCIAL_BAR_URL} from '../src/lib/social-bar.mjs';
test('advertising is disabled by default and on non-main builds',()=>{
 for(const v of [undefined,'','false','1','TRUE'])assert.equal(socialBarEligible('main','/',v),false);
 for(const b of ['preview','local-preview','feat/adsterra-social-bar',''])assert.equal(socialBarEligible(b,'/','true'),false);
});
test('approved advertising is restricted to directory and homepage',()=>{
 for(const p of ['/','/worksheets/'])assert.equal(socialBarEligible('main',p,'true'),true);
 for(const p of ['/privacy/','/terms/','/contact/','/about/','/fractions/','/worksheets-by-grade/','/word-problems-worksheets/','/two-step-equations-worksheets/','/printable-protractor/'])assert.equal(socialBarEligible('main',p,'true'),false);
 assert.equal(SOCIAL_BAR_URL,'https://bauval.org/14/aa794104620efa1d402f5206e0ab3ac7');
});
