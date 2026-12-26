const test=require('node:test'),assert=require('node:assert/strict');
const load=()=>import('../js/modules/limited-series-v100.mjs');
function model(){
 const values=new Map([['kun_limited_counter_v1/first',{issued:0}],['kun_limited_config_v1/first',{enabled:true,artReady:true,revision:1}]]);
 const ref=(c,id)=>c+'/'+id;let tail=Promise.resolve();
 const read=path=>({exists:values.has(path),data:()=>values.get(path)});
 const db={collection:c=>({doc:id=>ref(c,id)}),runTransaction:fn=>{
  const task=tail.then(async()=>{let writes=[];const tx={get:async k=>read(k),set:(k,v)=>writes.push([k,v]),update:(k,v)=>writes.push([k,{...values.get(k),...v}])};const out=await fn(tx);writes.forEach(([k,v])=>values.set(k,v));return out});
  tail=task.catch(()=>{});return task;
 }};
 return {db,values};
}
test('Gold obsolete client allocator is closed, presentation validates protected receipts and word',async()=>{
 const {claimLimited,claimRef,validEngraving,wordFrom,isClaim}=await load(),{db,values}=model();
 values.set('kun_limited_eligibility_v1/u',{qualified:true,revision:1});
 await assert.rejects(claimLimited({db,uid:'u',word:'اقرأ',timestamp:()=>42,alive:()=>true}),/server-claim-required/);
 assert.equal(values.get('kun_limited_counter_v1/first').issued,0);assert.equal(values.has('kun_limited_claims_v1/u'),false);assert.equal(claimRef(db,'u'),'kun_limited_claims_v1/u');
 assert.equal(wordFrom(['ا','ق','ر','أ']),'اقرأ');assert.equal(validEngraving('  Ислам  '),'Ислам');assert.equal(validEngraving('foo@example.com'),null);assert.equal(validEngraving('x'.repeat(25)),null);
 assert.equal(isClaim({series:'first',serial:1,unpacked:false,engraving:''}),false);assert.equal(isClaim({series:'first',word:'اقرأ',serial:1,claimedAt:42,unpacked:false,engraving:''}),true);
});
test('certification uses exact 489 active ordinary cards, no fake count or incomplete ledger',()=>{
 const {REQUIRED,qualifiedFromVerifiedCards}=require('../_limited-pilot/qualify.cjs');assert.equal(REQUIRED.length,489);assert.equal(new Set(REQUIRED).size,489);
 const cards=Object.fromEntries(REQUIRED.map(id=>[id,true]));assert.equal(qualifiedFromVerifiedCards(cards),true);delete cards[REQUIRED[7]];cards['fake-card']=true;assert.equal(qualifiedFromVerifiedCards(cards),false);assert.equal(qualifiedFromVerifiedCards({count:489}),false);assert.equal(qualifiedFromVerifiedCards(REQUIRED),false);
});
