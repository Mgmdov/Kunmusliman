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
test('legacy backup with a settled gift cannot re-credit it on repeated sign-in',()=>{
 const cloud={stars:{totalStars:72743},adminGiftStarsApplied:10000};
 const trueBalance=cloud.stars.totalStars;
 for(let login=0;login<5;login++){
  const local={stars:{totalStars:cloud.stars.totalStars}};
  const c=start(local);
  c.mergeProgress(cloud);
  assert.equal(local.stars.totalStars,trueBalance);
  c.applyAdminGiftWallet(local,{stars:10000});
  assert.equal(local.stars.totalStars,trueBalance);
  cloud.stars.totalStars=local.stars.totalStars;
 }
});
test('a known receipt allows a real new gift while an ordinary profile is unchanged',()=>{
 const ordinary={stars:{totalStars:625}};
 start(ordinary).mergeProgress({stars:{totalStars:625}});
 assert.equal(ordinary.stars.totalStars,625);
 const profile={stars:{totalStars:900},adminGiftStarsApplied:100};
 const c=start(profile);
 c.mergeProgress({stars:{totalStars:1000},adminGiftStarsApplied:200});
 assert.equal(profile.stars.totalStars,1000);
 assert.equal(profile.adminGiftStarsApplied,200);
 c.applyAdminGiftWallet(profile,{stars:250});
 c.applyAdminGiftWallet(profile,{stars:250});
 assert.equal(profile.stars.totalStars,1050);
});
test('same-profile backup keeps a gift receipt with its balance',()=>{
 const records=new Map();
 const data={stars:{totalStars:72743},adminGiftStarsApplied:10000,adminGiftSyncAt:'server-only'};
 const c=vm.createContext({window:{},userData:data,localStorage:{setItem:(k,v)=>records.set(k,v)}, profileBackupKey:p=>p.uid});
 vm.runInContext(src.slice(src.indexOf('    function saveProfileBackup('),src.indexOf('    function normalizeBattleProgress(')),c);
 c.saveProfileBackup({uid:'fixture-member'});
 const saved=JSON.parse(records.get('fixture-member'));
 assert.equal(saved.stars.totalStars,72743);
 assert.equal(saved.adminGiftStarsApplied,10000);
 assert.equal(saved.adminGiftSyncAt,undefined);
});
test('ordinary save agrees with signed-in merge when the local receipt was missing',()=>{
 const local={stars:{totalStars:72743}},cloud={stars:{totalStars:72743},adminGiftStarsApplied:10000};
 const c=start(local);
 assert.equal(c.adjustedStarBalance(local,{},10000,10000),72743);
 c.syncAvatarWallet(local,cloud,false);
 assert.equal(local.stars.totalStars,72743);
 assert.equal(local.adminGiftStarsApplied,10000);
});
test('a recipient keeps one 2000-star gift across several device sessions',()=>{
 let balance={stars:{totalStars:500},adminGiftStarsApplied:0};
 for(let login=0;login<5;login++){
  const local=JSON.parse(JSON.stringify(balance));
  const c=start(local);
  c.mergeProgress(balance);
  c.applyAdminGiftWallet(local,{stars:2000});
  assert.equal(local.stars.totalStars,2500);
  assert.equal(local.adminGiftStarsApplied,2000);
  balance=JSON.parse(JSON.stringify(local));
 }
});
test('a stale device defers unknown receipts until the real profile loads',async()=>{
 const state={stars:{totalStars:72743}},c=start(state);
 c.currentUser={uid:'recipient',isAnonymous:false};
 let online=false,saves=0;
 c.window.__kunEntryReady=true;c.window.__kunEntryUid='recipient';c.window.saveData=()=>saves++;
 c.db={collection:()=>({doc:()=>({get:async()=>{
  if(!online)throw Error('offline');
  return {exists:true,data:()=>({stars:{totalStars:72743},adminGiftStarsApplied:10000})};
 }})})};
 vm.runInContext(src.slice(src.indexOf('    window.kunApplyAdminGiftWallet'),src.indexOf('    window.kunAvatarPrices')),c);
 await c.window.kunApplyAdminGiftWallet('recipient',{stars:10000});
 assert.equal(state.stars.totalStars,72743);
 online=true;
 await c.window.kunApplyAdminGiftWallet('recipient',{stars:10000});
 assert.equal(state.stars.totalStars,72743);
 assert.equal(state.adminGiftStarsApplied,10000);
 await c.window.kunApplyAdminGiftWallet('recipient',{stars:12000});
 await c.window.kunApplyAdminGiftWallet('recipient',{stars:12000});
 assert.equal(state.stars.totalStars,74743);
 assert.equal(saves,1);
});
