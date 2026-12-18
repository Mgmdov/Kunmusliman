const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require.resolve('../js/app.js'),'utf8');
function start(data){
 const c=vm.createContext({userData:data,window:{},ensureFullDataStructure(){}});
 vm.runInContext(src.slice(src.indexOf('    function compareKhatm('),src.indexOf('    async function loadUserData(')),c);
 return c;
}
test('administrator gift is applied once, and old balance does not undo a spend',()=>{
 const state={stars:{totalStars:5200},unlockedCards:[]};const c=start(state);
 c.applyAdminGiftWallet(state,{stars:200,cards:{ch01:true}});
 assert.equal(state.stars.totalStars,5400);
 c.applyAdminGiftWallet(state,{stars:200,cards:{ch01:true}});
 assert.equal(state.stars.totalStars,5400);
 assert.ok(state.unlockedCards.includes('ch01'));
 c.mergeProgress({stars:{totalStars:400},adminGiftStarsApplied:200,avatarPurchases:{'kun-avatar-sapphire':true}});
 assert.equal(state.stars.totalStars,400);
});
test('cloud-side credit raises stale local balance once and is not reset when a stale backup reloads',()=>{
 const state={stars:{totalStars:90},unlockedCards:[]};const c=start(state);
 c.mergeProgress({stars:{totalStars:290},adminGiftStarsApplied:200});
 assert.equal(state.stars.totalStars,290);
 c.applyAdminGiftWallet(state,{stars:200,cards:{}});
 assert.equal(state.stars.totalStars,290);
});
