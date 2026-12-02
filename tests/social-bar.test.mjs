import test from 'node:test';
import assert from 'node:assert/strict';
import {socialBarEligible,SOCIAL_BAR_URL,SOCIAL_BAR_ENABLED} from '../src/lib/social-bar.mjs';
test('production automatic advertising needs no custom environment variable',()=>{
 assert.equal(SOCIAL_BAR_ENABLED,true);
 for(const p of ['/','/worksheets/'])assert.equal(socialBarEligible('main',p),true);
 for(const b of ['preview','local-preview','feat/adsterra-social-bar',''])assert.equal(socialBarEligible(b,'/'),false);
});
test('advertising is excluded from generators and policy pages',()=>{
 for(const p of ['/privacy/','/terms/','/contact/','/about/','/fractions/','/worksheets-by-grade/','/word-problems-worksheets/','/two-step-equations-worksheets/','/printable-protractor/'])assert.equal(socialBarEligible('main',p),false);
 assert.equal(SOCIAL_BAR_URL,'https://bauval.org/14/aa794104620efa1d402f5206e0ab3ac7');
});
