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
test('gold: ten qualified accounts win one unique number; retry returns number; no eleven',async()=>{
 const {claimLimited,claimRef}=await load(),{db,values}=model();
 for(let i=1;i<=11;i++)values.set('kun_limited_eligibility_v1/u'+i,{qualified:true,revision:1});
 const issue=uid=>claimLimited({db,uid,word:'اقرأ',timestamp:()=>42,alive:()=>true});
 const results=await Promise.allSettled(Array.from({length:11},(_,i)=>issue('u'+(i+1))));
 assert.deepEqual(results.filter(x=>x.status==='fulfilled').map(x=>x.value.serial).sort((a,b)=>a-b),[1,2,3,4,5,6,7,8,9,10]);
 assert.equal(results.filter(x=>x.status==='rejected')[0].reason.message,'sold-out');
 assert.equal((await issue('u1')).serial,1);assert.equal(values.get('kun_limited_counter_v1/first').issued,10);
 assert.equal(claimRef(db,'u1'),'kun_limited_claims_v1/u1');
});
test('gold: wrong puzzle, forged ownership, stale activation, and account change denied',async()=>{
 const {claimLimited,validEngraving,wordFrom}=await load(),{db,values}=model();
 const base={db,uid:'u',word:'اقرأ',timestamp:()=>42,alive:()=>true};
 await assert.rejects(claimLimited({...base,word:'رأاق'}),/word/);
 await assert.rejects(claimLimited(base),/not-qualified/);
 values.set('kun_limited_eligibility_v1/u',{qualified:true,revision:2});
 await assert.rejects(claimLimited(base),/not-qualified/);
 values.set('kun_limited_eligibility_v1/u',{qualified:true,revision:1});
 await assert.rejects(claimLimited({...base,alive:()=>false}),/account-changed/);
 values.set('kun_limited_config_v1/first',{enabled:false,artReady:true,revision:1});
 await assert.rejects(claimLimited(base),/not-open/);
 assert.equal(values.get('kun_limited_counter_v1/first').issued,0);
 assert.equal(wordFrom(['ا','ق','ر','أ']),'اقرأ');assert.equal(validEngraving('  Ислам  '),'Ислам');assert.equal(validEngraving('foo@example.com'),null);assert.equal(validEngraving('x'.repeat(25)),null);
});
test('certification uses exact 489 active ordinary cards, no fake count or incomplete ledger',()=>{
 const {REQUIRED,qualifiedFromVerifiedCards}=require('../_limited-pilot/qualify.cjs');assert.equal(REQUIRED.length,489);assert.equal(new Set(REQUIRED).size,489);
 const cards=Object.fromEntries(REQUIRED.map(id=>[id,true]));assert.equal(qualifiedFromVerifiedCards(cards),true);delete cards[REQUIRED[7]];cards['fake-card']=true;assert.equal(qualifiedFromVerifiedCards(cards),false);assert.equal(qualifiedFromVerifiedCards({count:489}),false);assert.equal(qualifiedFromVerifiedCards(REQUIRED),false);
});
