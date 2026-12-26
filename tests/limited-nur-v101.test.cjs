'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
function store(){
 const values=new Map([['kun_limited_nr_counter_v1/second',{issued:0}]]);
 const ref=(c,id)=>c+'/'+id;let tail=Promise.resolve();
 const db={collection:name=>({doc:id=>ref(name,id)}),runTransaction:fn=>{
  const task=tail.then(async()=>{const writes=[];const tx={get:async k=>({exists:values.has(k),data:()=>values.get(k)}),create:(k,v)=>{writes.push([k,v])},update:(k,v)=>writes.push([k,{...values.get(k),...v}])};const out=await fn(tx);writes.forEach(([k,v])=>values.set(k,v));return out});
  tail=task.catch(()=>{});return task
 }};
 return {db,values};
}
test('NR default is closed and mutable client data cannot establish qualification',async()=>{
 const {issueNr}=require('../_limited-nur-pilot/issue.cjs'),{db,values}=store(),issue=()=>issueNr({db,uid:'alice',timestamp:()=>42});
 await a.rejects(issue(),/not-open/);
 values.set('kun_limited_nr_config_v1/second',{enabled:false,artReady:true,revision:1});await a.rejects(issue(),/not-open/);
 values.set('kun_limited_nr_config_v1/second',{enabled:true,artReady:false,revision:1});await a.rejects(issue(),/not-open/);
 values.set('kun_limited_nr_config_v1/second',{enabled:true,artReady:true,revision:1});
 values.set('users/alice',{qualified:true,earnedCards:Array(999).fill('foo')});await a.rejects(issue(),/not-qualified/);
 values.set('kun_limited_nr_eligibility_v1/alice',{qualified:true,revision:2});await a.rejects(issue(),/not-qualified/);
 a.equal(values.get('kun_limited_nr_counter_v1/second').issued,0);
});
test('NR server transaction reserves 01–10 once, independent from Gold, and refuses eleventh',async()=>{
 const {issueNr}=require('../_limited-nur-pilot/issue.cjs'),{db,values}=store();
 values.set('kun_limited_nr_config_v1/second',{enabled:true,artReady:true,revision:1});
 values.set('kun_limited_counter_v1/first',{issued:10});
 for(let i=1;i<=11;i++)values.set('kun_limited_nr_eligibility_v1/u'+i,{qualified:true,revision:1});
 const issue=uid=>issueNr({db,uid,timestamp:()=>42});
 const results=await Promise.allSettled(Array.from({length:11},(_,i)=>issue('u'+(i+1))));
 a.deepEqual(results.filter(x=>x.status==='fulfilled').map(x=>x.value.serial).sort((a,b)=>a-b),[1,2,3,4,5,6,7,8,9,10]);
 a.equal(results.find(x=>x.status==='rejected').reason.message,'sold-out');
 a.equal((await issue('u1')).serial,1);a.equal(values.get('kun_limited_nr_counter_v1/second').issued,10);a.equal(values.get('kun_limited_counter_v1/first').issued,10);
});
test('owner receipt and every display serial are strict, two-sided and consistent',async()=>{
 const {isNrClaim,nrSerial,nrCount,drawNrFace,faceFields}=await import('../js/modules/limited-nur-v101.mjs');
 for(let n=1;n<=10;n++){
  const receipt={series:'second',serial:n,claimedAt:42,unpacked:false,engraving:''};a.equal(isNrClaim(receipt),true);
  a.equal(nrSerial(n),'NR-'+String(n).padStart(3,'0'));a.equal(nrCount(n),String(n).padStart(2,'0')+' / 10');
  const front=faceFields('front',n),back=faceFields('back',n);a.deepEqual(front.map(x=>x.text),[nrCount(n),nrCount(n),nrSerial(n)]);a.deepEqual(back.map(x=>x.text),[nrCount(n),nrSerial(n)]);
  for(const [side,fields] of [['front',front],['back',back]]){
   const drawn=[];let clear=0;const ctx={clearRect(){clear++},drawImage(){},save(){},restore(){},measureText:()=>({width:1}),fillText:(s)=>drawn.push(s),strokeText(){},createLinearGradient:()=>({addColorStop(){}})};
   const canvas={width:1024,height:1536,getContext:()=>ctx};drawNrFace(canvas,side,n,{});
   a.equal(clear,1);a.deepEqual([...new Set(drawn)], [...new Set(fields.map(x=>x.text))]);
  }
 }
 for(const v of [0,11,-1,1.1,'1']){a.equal(isNrClaim({series:'second',serial:v,claimedAt:42,unpacked:false,engraving:''}),false);a.throws(()=>nrSerial(v),/serial/)}
 a.equal(isNrClaim({series:'first',serial:2,claimedAt:42,unpacked:false,engraving:''}),false);
});
test('limited tab exposes two locked cards without protected art or client issuance',()=>{
 const html=fs.readFileSync('index.html','utf8'),mod=fs.readFileSync('js/modules/limited-collection-v100.mjs','utf8'),rules=fs.readFileSync('firestore.rules','utf8'),nr=fs.readFileSync('js/modules/limited-nur-v101.mjs','utf8');
 a.match(html,/data-ownership="limited">Лимитированные/);
 a.match(mod,/renderSeriesCabinet/);a.match(mod,/Золотая серия/);a.match(mod,/Свет веры/);a.match(mod,/if\(!u\|\|!isNrClaim\(c\)\)return/);
 a.doesNotMatch(nr,/runTransaction|collection\('users'\)|\.set\(/);
 for(const p of ['config','eligibility','counter','claims','art'])a.match(rules,new RegExp("'kun_limited_nr_"+p+"_v1'"));
 a.match(rules,/match \/kun_limited_nr_claims_v1\/\{uid\}[\s\S]*?allow list, create, delete: if false/);
 a.match(rules,/match \/kun_limited_nr_art_v1\/\{part\}[\s\S]*?nrClaimShape\(get/);
});
