import test from 'node:test';
import assert from 'node:assert/strict';
import {robotsAllows,globalHeaderBlocked} from '../scripts/r115-crawler-rules.mjs';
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
