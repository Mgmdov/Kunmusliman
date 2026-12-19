import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handler} from '../lib/api.mjs';
import {MemoryStore} from '../lib/state.mjs';
const a='a'.repeat(40), now=Date.parse('2026-12-19T02:00:00Z'), origin='https://mgmdov.github.io';
const sub={endpoint:'https://web.push.apple.com/some/id',keys:{p256dh:'A'.repeat(87),auth:'B'.repeat(22)}};
const settings={installation:a,city:'grozny',lead:5,subscription:sub};
function req(method,body,options={}){
 return new Request('https://isolated.vercel.app/api/prayer-subscription',{method,headers:{Origin:origin,Authorization:'Bearer owner','Content-Type':'application/json',...options},...(body===undefined?{}:{body:JSON.stringify(body)})});
}
function fixture(overrides={}){
 const store=new MemoryStore(),runs=[];
 const app=handler({origin,enabled:true,key:'public',store,clock:()=>now,authenticate:async h=>h==='Bearer owner',seal:()=> 'sealed',begin:async x=>runs.push(x),events:async c=>[{key:'Fajr',at:now+3600000,cityKey:c}],...overrides});
 return {app,store,runs};
}
test('access and cors are owner-gated; route actions expose no endpoints',async()=>{
 const {app,store,runs}=fixture();
 assert.equal((await app(req('GET',undefined,{Origin:'https://example.org'}))).status,403);
 assert.equal((await app(req('GET',undefined,{Authorization:'Bearer stranger'}))).status,401);
 const bad=await app(req('PUT',{...settings,subscription:{...sub,endpoint:'https://127.0.0.1/secret'}}));
 assert.equal(bad.status,400);
 const saved=await app(req('PUT',settings));assert.equal(saved.status,200);
 const ans=await saved.json();
 assert.deepEqual(Object.keys(ans).sort(),['active','next','revision','until']);
 assert.equal(ans.next,now+55*60000);
 assert.deepEqual(runs,[1]);assert.equal((await store.read()).subscription,'sealed');
 const off=await app(req('DELETE',{installation:a}));assert.equal(off.status,200);
 assert.equal((await store.read()).subscription,null);
});
test('failed start is reported and leaves no active subscription',async()=>{
 const {app,store}=fixture({begin:async()=>{throw Error('offline')}});
 assert.equal((await app(req('PUT',settings))).status,503);
 assert.equal((await store.read()).enabled,false);
});
test('only actual JSON requests below limit',async()=>{
 const {app}=fixture();
 assert.equal((await app(req('PUT',{...settings,noise:'x'.repeat(5000)}))).status,400);
 assert.equal((await app(req('PUT',settings,{'Content-Type':'text/plain'}))).status,400);
});
