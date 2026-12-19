import {test} from 'node:test';
import assert from 'node:assert/strict';
import {enroll, disable, take, MemoryStore, nextJob, matches, badResult} from '../lib/state.mjs';
const a='a'.repeat(40), b='b'.repeat(40), c='grozny', d='shali';
const now=Date.parse('2026-12-19T02:00:00Z');
const at=now+3600000;
const e=[{key:'Fajr',at,cityKey:c,eventDay:'2026-12-19'}];
const p=(installation=a,cityKey=c,lead=5)=>({installation,cityKey,lead,subscription:{endpoint:'fixture'}});
const enrollA=(s,options=p())=>enroll(s,options,now,()=>[e[0]]);
test('a later time replaces old revision; same occurrence can only be sent once',async()=>{
 const s=new MemoryStore(), x=await enrollA(s);
 let old=nextJob(x,e,now), y=await enrollA(s,p(a,c,10));let job=nextJob(y,e,now);
 assert.equal(old.id,job.id);
 assert.equal(matches(await s.read(),x.revision,old,old.sendAt),false);
 assert.equal((await take(s,y.revision,job,job.sendAt)),true);
 let z=await enrollA(s,p(a,c,0)); assert.equal(nextJob(z,e,now),null);
 assert.equal((await take(s,y.revision,job,job.sendAt)),false);
});
test('simultaneous arrivals can claim only once; expired or early jobs cannot claim',async()=>{
 const s=new MemoryStore(), x=await enrollA(s), j=nextJob(x,e,now);
 assert.equal(await take(s,x.revision,j,j.sendAt-1),false);
 assert.equal(await take(s,x.revision,j,j.sendAt+121000),false);
 assert.deepEqual((await Promise.all(Array.from({length:8},()=>take(s,x.revision,j,j.sendAt)))).sort(),[false,false,false,false,false,false,false,true]);
});
test('disable, city change and another device fail closed',async()=>{
 const s=new MemoryStore(), x=await enrollA(s), j=nextJob(x,e,now);
 await assert.rejects(enrollA(s,p(b)), {message:'other-device'});
 assert.equal(await disable(s,b),false);
 const y=await enroll(s,p(a,d),now,()=>[{...e[0],cityKey:d}]);
 assert.equal(await take(s,x.revision,j,j.sendAt),false);
 assert.equal(await disable(s,a),true);
 assert.equal((await s.read()).subscription,null);
 assert.equal(nextJob(y,[],now),null);
});
test('no official time or unsupported city is never scheduled',async()=>{
 const s=new MemoryStore(); await assert.rejects(enroll(s,p(),now,()=>[]),{message:'schedule-unavailable'});
 await assert.rejects(enrollA(s,p(a,'unknown')), {message:'bad-settings'});
 assert.equal(await s.read(),null);
});
test('broken subscription deactivates only its matching old revision',async()=>{
 const s=new MemoryStore(), x=await enrollA(s), y=await enrollA(s,p(a,c,10));
 assert.equal(await badResult(s,x.revision),false);
 assert.equal(await badResult(s,y.revision),true);
});
