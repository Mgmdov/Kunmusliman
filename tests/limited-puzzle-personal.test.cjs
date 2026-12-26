const {test}=require('node:test'), a=require('node:assert/strict');
const {REQUIRED,REVISION,DIGEST,RETIRED}=require('../_limited-pilot/qualify.cjs');
const p=require('../_limited-pilot/puzzle.cjs');
function model(){
 const values=new Map;let tail=Promise.resolve();
 const db={collection:c=>({doc:id=>c+'/'+id}),runTransaction:fn=>{
  const q=tail.then(async()=>{let writes=[];const tx={get:async k=>({exists:values.has(k),data:()=>values.get(k)}),set:(k,v)=>writes.push([k,v]),update:(k,v)=>writes.push([k,{...values.get(k),...v}])};const out=await fn(tx);for(const [k,v] of writes)values.set(k,v);return out});tail=q.catch(()=>{});return q;
 }};
 return {db,values};
}
test('exact four unique letters and four of 489 public cards, secure RNG path',()=>{
 for(let i=0;i<100;i++){const layout=p.sample(REQUIRED);a.equal(Object.keys(layout).length,4);a.equal(p.validateLayout(layout,REQUIRED),true)}
 a.throws(()=>p.sample(REQUIRED.slice(1)),/catalog/);a.throws(()=>p.sample([...REQUIRED.slice(1),RETIRED[0]]),/catalog/);for(const id of RETIRED)a.equal(REQUIRED.includes(id),false);
});
test('independent per-account random placement never rerolls on repeat or racing requests',async()=>{
 const {db,values}=model();const first=()=>0,last=n=>n-1;
 await Promise.all([p.ensurePuzzle(db,'alice',REQUIRED,first),p.ensurePuzzle(db,'alice',REQUIRED,last)]);
 const rec=values.get('kun_limited_puzzle_private_v1/alice');
 await p.ensurePuzzle(db,'alice',REQUIRED,last);
 await p.ensurePuzzle(db,'bob',REQUIRED,last);
 a.deepEqual(values.get('kun_limited_puzzle_private_v1/alice'),rec);
 a.notDeepEqual(rec.layout,values.get('kun_limited_puzzle_private_v1/bob').layout);
});
test('no full layout returned; owned verified exact card required for marked letter; collect idempotent and sync',async()=>{
 const {db,values}=model(),uid='alice';
 a.deepEqual(await p.ensurePuzzle(db,uid,REQUIRED,()=>0),{initialized:true});
 const rec=values.get('kun_limited_puzzle_private_v1/alice'),ids=Object.keys(rec.layout);
 a.deepEqual(await p.inspectCard(db,uid,REQUIRED,ids[0],true),{letter:null,found:false});
 values.set('kun_limited_verified_cards_v1/alice',{source:'client',cards:{[ids[0]]:true}});
 a.deepEqual(await p.inspectCard(db,uid,REQUIRED,ids[0],true),{letter:null,found:false});
 values.set('kun_limited_verified_cards_v1/alice',{uid:'alice',source:'server-earned-cards-v2',revision:REVISION,catalogDigest:DIGEST,cards:Object.fromEntries(ids.map(id=>[id,true]))});
 for(let i=0;i<4;i++){a.deepEqual(await p.inspectCard(db,uid,REQUIRED,ids[i]),{letter:rec.layout[ids[i]],found:false});await p.inspectCard(db,uid,REQUIRED,ids[i],true);await p.inspectCard(db,uid,REQUIRED,ids[i],true);}
 const stored=values.get('kun_limited_puzzle_private_v1/alice');a.equal(p.isComplete(stored,REQUIRED),true);a.deepEqual(await p.progress(db,uid,REQUIRED),{letters:Object.values(rec.layout),complete:true});a.equal(Object.keys(stored.found).length,4);
 a.deepEqual(await p.inspectCard(db,'bob',REQUIRED,ids[0],true),{letter:null,found:false});
});

test('no universal card positions or local editable discovery remain in public UI',()=>{const fs=require('node:fs');const x=fs.readFileSync('js/modules/limited-collection-v100.mjs','utf8');const y=fs.readFileSync('js/modules/limited-series-v100.mjs','utf8');a.doesNotMatch(x,/localStorage|LETTERS\[id\]/);a.doesNotMatch(y,/j1:/);a.match(x,/puzzleApi\(\)/);a.match(x,/api.inspectCard\(id,true\)/);a.match(x,/puzzleApi\(\).progress\(\)/);});
test('trusted full collection alone is insufficient until all four assigned marks are found',async()=>{
 const {certifyFromVerifiedLedger}=require('../_limited-pilot/qualify.cjs'),{db,values}=model(),uid='alice';
 values.set('kun_limited_config_v1/first',{enabled:false,artReady:true,revision:REVISION,catalogDigest:DIGEST});
 values.set('kun_limited_verified_cards_v1/alice',{uid:'alice',source:'server-earned-cards-v2',revision:REVISION,catalogDigest:DIGEST,cards:Object.fromEntries(REQUIRED.map(id=>[id,true]))});
 a.equal(await certifyFromVerifiedLedger(db,uid),false);
 await p.ensurePuzzle(db,uid,REQUIRED,()=>0);a.equal(await certifyFromVerifiedLedger(db,uid),false);
 const ids=Object.keys(values.get('kun_limited_puzzle_private_v1/alice').layout);
 for(const id of ids)await p.inspectCard(db,uid,REQUIRED,id,true);
 a.equal(await certifyFromVerifiedLedger(db,uid),true);
 a.deepEqual(values.get('kun_limited_eligibility_v1/alice'),{qualified:true,revision:REVISION,catalogDigest:DIGEST});
});
