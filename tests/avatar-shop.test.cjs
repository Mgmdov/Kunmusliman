const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../js/app.js'),'utf8');
const item='kun-avatar-sapphire', second='kun-avatar-obsidian';
function fixture(stars,{anonymous=false}={}){
 let cloud={stars:{totalStars:stars},xp:5}, calls=0, queue=Promise.resolve();
 const ref={},window={updateStarsDisplay(){},__kunEntryReady:true};
 const db={collection:()=>({doc:()=>ref}),runTransaction(fn){
   const work=queue.then(()=>fn({get:async()=>({exists:true,data:()=>structuredClone(cloud)}),
     set:(_ref,d)=>{cloud={...cloud,...structuredClone(d)};calls++;},
     update:(_ref,d)=>{cloud={...cloud,...structuredClone(d)};calls++;}
   }));queue=work.catch(()=>{});return work;
 }};
 const ctx={window,db,currentUser:{uid:'player',isAnonymous:anonymous},userData:structuredClone(cloud),
   console,saveLocalBackup(){},ensureFullDataStructure(){},
   firebase:{firestore:{FieldValue:{serverTimestamp:()=>777,delete:()=>null}}}};
 const progress=source.slice(source.indexOf('    function compareKhatm('),source.indexOf('    async function loadUserData('));
 const writes=source.slice(source.indexOf('    let saving = null;'),source.indexOf('    function unlockCardIfNotHave('));
 vm.runInNewContext(progress+writes,vm.createContext(ctx));
 return {ctx, cloud:()=>cloud, calls:()=>calls};
}
test('repeat and concurrent purchases charge once and retain ownership',async()=>{
 const {ctx,cloud,calls}=fixture(8000);
 const results=await Promise.all([ctx.purchaseAvatar(item),ctx.purchaseAvatar(item)]);
 assert.equal(calls(),1);
 assert.equal(cloud().stars.totalStars,3000);
 assert.equal(cloud().avatarPurchases[item],true);
 assert.equal(ctx.userData.stars.totalStars,3000);
 assert.deepEqual(results.map(x=>x.status).sort(),['owned','purchased']);
});
test('insufficient balance and guest make neither a purchase nor a write',async()=>{
 const a=fixture(7499),b=fixture(99999,{anonymous:true});
 assert.equal((await a.ctx.purchaseAvatar(second)).status,'insufficient');
 assert.equal(a.calls(),0);
 assert.equal((await b.ctx.purchaseAvatar(item)).status,'signin');
 assert.equal(b.calls(),0);
});
test('a stale device cannot restore stars already spent on an avatar',()=>{
 const {ctx}=fixture(10000);
 ctx.mergeProgress({xp:5,stars:{totalStars:5000},avatarPurchases:{[item]:true}});
 assert.equal(ctx.userData.stars.totalStars,5000);
 assert.equal(ctx.userData.avatarPurchases[item],true);
 ctx.mergeProgress({xp:5,stars:{totalStars:5000},avatarPurchases:{[item]:true}});
 assert.equal(ctx.userData.stars.totalStars,5000);
});
