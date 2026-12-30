'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const core=fs.readFileSync('js/modules/rewards-core.js','utf8'),caps=fs.readFileSync('js/modules/anti-farm.js','utf8');
function fixture(balance=17){const u={stars:{totalStars:balance}},ctx={window:null,userData:u,document:{getElementById(){return null},addEventListener(){},dispatchEvent(){}},console:{log(){}},setInterval(){},kunLocalDay:()=> '2026-12-29',saveUserData(){},showNotification(){}};ctx.window=ctx;vm.createContext(ctx);vm.runInContext(core,ctx);vm.runInContext(caps,ctx);return {ctx,u};}
test('legacy reward rejects nonfinite/unsafe amounts and wallet overflow before claiming',()=>{
 for(const val of [Infinity,-Infinity,NaN,Number.MAX_SAFE_INTEGER+1,'bogus',0,-1]){const {ctx,u}=fixture();a.equal(ctx.awardStars(val,'fixture','achievement:invalid',{quiet:true}),false);a.equal(u.stars.totalStars,17);a.equal(u.starRewardClaims?.length||0,0);}
 const {ctx,u}=fixture(Number.MAX_SAFE_INTEGER);a.equal(ctx.awardStars(1,'fixture','achievement:overflow',{quiet:true}),false);a.equal(u.stars.totalStars,Number.MAX_SAFE_INTEGER);a.equal(u.starRewardClaims?.length||0,0);
});
test('daily limits cannot convert nonfinite amounts into valid star/XP grants',()=>{
 const {ctx,u}=fixture();for(const key of ['zikr:milestone','salawat:milestone','quran:page-read','quiz:correct','azkar:morning'])a.equal(ctx.awardStars(Infinity,'fixture',key+':invalid',{quiet:true}),false);
 for(const cat of ['zikr','salawat','quran','quiz'])a.equal(ctx.kunXPBudget(cat,Infinity),0);a.equal(u.stars.totalStars,17);a.equal(u.starRewardClaims?.length||0,0);
});
test('nonfinite or unsafe milestone input cannot advance a receipt, corrupt balance or poison progress',()=>{
 for(const args of [[Infinity,100,1],[100,100,Infinity],[100,Infinity,1],[Number.MAX_SAFE_INTEGER,1,2]]){const {ctx,u}=fixture();a.equal(ctx.awardMilestoneStars('fixture',...args),0);a.equal(u.stars.totalStars,17);a.equal(u.starMilestones?.fixture,undefined);}
});
test('ordinary legal awards retain dedup, default milestones and caps',()=>{const {ctx,u}=fixture();a.equal(ctx.awardStars(2.9,'fixture','achievement:valid',{quiet:true}),true);a.equal(ctx.awardStars(2.9,'fixture','achievement:valid',{quiet:true}),false);a.equal(u.stars.totalStars,19);a.equal(ctx.awardMilestoneStars('fixture',300),3);a.equal(ctx.awardMilestoneStars('fixture',300),0);a.equal(u.stars.totalStars,22);a.equal(ctx.awardStars(99,'fixture','zikr:milestone:ok',{quiet:true}),true);a.equal(ctx.awardStars(1,'fixture','zikr:milestone:extra',{quiet:true}),false);a.equal(u.stars.totalStars,25);a.equal(ctx.kunXPBudget('zikr',350),300);a.equal(ctx.kunXPBudget('zikr',1),0);});
