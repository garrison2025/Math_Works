import test from 'node:test';
import assert from 'node:assert/strict';
import {robotsAllows,globalHeaderBlocked,headerRestricted,metaRestricted} from '../scripts/r115-crawler-rules.mjs';
test('specific search crawler group overrides wildcard',()=>{
 assert.equal(robotsAllows('User-agent: *\nDisallow: /\nUser-agent: OAI-SearchBot\nAllow: /','OAI-SearchBot','/'),true);
 assert.equal(robotsAllows('User-agent: *\nDisallow: /\nUser-agent: GPTBot\nAllow: /','OAI-SearchBot','/'),false);
});
test('allow ties, wildcard, end anchor and empty disallow',()=>{
 const r='User-agent: *\nDisallow: /private*\nAllow: /private/public$';
 assert.equal(robotsAllows(r,'Googlebot','/private/public'),true);
 assert.equal(robotsAllows(r,'Googlebot','/private/public/'),false);
 assert.equal(robotsAllows('User-agent: *\nDisallow: /\nAllow: /','bingbot','/'),true);
 assert.equal(robotsAllows('User-agent: *\nDisallow:','bingbot','/'),true);
 assert.equal(robotsAllows('User-agent: *\nDisallow: /a.b$','bingbot','/axb'),true);
});
test('generic restrictions are distinct from training bot rules',()=>{
 for(const h of ['noindex','index, nosnippet','max-snippet: 0','none'])assert.equal(globalHeaderBlocked(h),true,h);
 for(const h of ['','index, follow','max-snippet: -1','GPTBot: noindex, nofollow'])assert.equal(globalHeaderBlocked(h),false,h);
});

test('combined header boundaries cannot hide a generic restriction',()=>{
 assert.equal(globalHeaderBlocked('GPTBot: noindex, noindex'),true);
 assert.equal(globalHeaderBlocked('GPTBot: noindex, max-snippet: 0'),true);
 assert.equal(globalHeaderBlocked('GPTBot: noindex'),false);
 assert.equal(headerRestricted('GPTBot: noindex','OAI-SearchBot'),false);
 assert.equal(headerRestricted('OAI-SearchBot: noindex','OAI-SearchBot'),true);
});
test('generic crawler response meta and injected duplicate tags are checked',()=>{
 assert.equal(metaRestricted('<meta name="robots" content="noindex">','OAI-SearchBot'),true);
 assert.equal(metaRestricted('<meta name="robots" content="index,follow"><meta content="nosnippet" name="robots">','Googlebot'),true);
 assert.equal(metaRestricted('<meta name="GPTBot" content="noindex">','OAI-SearchBot'),false);
 assert.equal(metaRestricted('<meta content="noindex" name="OAI-SearchBot">','OAI-SearchBot'),true);
});
