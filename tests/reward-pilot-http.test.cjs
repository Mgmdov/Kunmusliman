'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {makeChestHttp}=require('../_reward-pilot/http.cjs');
const token='a'.repeat(65);
function request(body,opts={}) {
  const {method='POST',auth=token,type='application/json'}=opts;
  return new Request('http://127.0.0.1/chests',{method,headers:{
    ...(auth?{authorization:'Bearer '+auth}:{}),'content-type':type
  },...(method==='POST'?{body}:{})});
}
test('reward endpoint accepts only bounded authenticated JSON and disables caching',async()=>{
  const calls=[];
  const endpoint=makeChestHttp(async (t,body)=>{
    calls.push([t,body]);return {balance:100,cardId:'ch44'};
  });
  assert.equal((await endpoint(request(null,{method:'GET'}))).status,405);
  assert.equal((await endpoint(request('{}',{auth:null}))).status,401);
  assert.equal((await endpoint(request('{}',{type:'text/plain'}))).status,415);
  assert.equal((await endpoint(request(JSON.stringify({junk:'a'.repeat(1024)})))).status,400);
  assert.equal((await endpoint(request('[]'))).status,400);
  const input={operation:'aa112233445566778899aabbccddeeff',chest:'gold'};
  const ok=await endpoint(request(JSON.stringify(input)));
  assert.equal(ok.status,200);
  assert.equal(ok.headers.get('cache-control'),'no-store');
  assert.deepEqual(await ok.json(),{receipt:{balance:100,cardId:'ch44'}});
  assert.deepEqual(calls,[[token,input]]);
});
test('reward endpoint never returns unexpected backend error details',async()=>{
  const endpoint=makeChestHttp(async()=>{throw new Error('test internal detail');});
  const failed=await endpoint(request('{}'));
  assert.equal(failed.status,500);
  assert.deepEqual(await failed.json(),{error:'reward-unavailable'});
});
