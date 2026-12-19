const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {makeChestAction, chestPolicies}=require('../_reward-pilot/chest.cjs');
const {makeWalletStore}=require('../_reward-pilot/firestore-store.cjs');

const account={uid:'registered-sample',firebase:{sign_in_provider:'password'}};
function setup(balance=1200){
  let current=balance==null?null:{enabled:true,balance,cards:{},nextOpenAt:0};
  const receipts=new Map();
  let q=Promise.resolve(), writes=0, draws=0, time=10000;
  const store={runAtomic(uid,id,work){
    assert.equal(uid,account.uid);
    const scheduled=q.then(async()=>{
      const output=await work(structuredClone(current),structuredClone(receipts.get(id)||null));
      if(output.next){
        current=structuredClone(output.next);
        receipts.set(id,structuredClone(output.receipt));
        writes++;
      }
      return output.receipt;
    });
    q=scheduled.catch(()=>{});
    return scheduled;
  }};
  const action=makeChestAction({store, catalog:[{id:'ch01',rarity:'common'},{id:'ch22',rarity:'rare'},{id:'ch44',rarity:'epic'},{id:'ch52',rarity:'legendary'},{id:'ch65',rarity:'mythic'}],clock:()=>time,random:(n)=>{draws++;return n-1;}});
  return {action,snapshot:()=>({current,writes,draws}),advance:()=>{time+=2000}};
}
const first='00112233445566778899aabbccddeeff';
const second='112233445566778899aabbccddeeff00';
test('the independent server policy matches the existing four chest prices and odds',()=>{
  const window={}; vm.runInNewContext(fs.readFileSync('js/modules/chest-cards-data.js','utf8'),{window,console:{log(){}}});
  for(const [id,p] of Object.entries(chestPolicies)){
    assert.equal(p.cost,window.CHEST_TYPES[id].cost);
    assert.deepEqual(p.chances,JSON.parse(JSON.stringify(window.CHEST_TYPES[id].chances)));
  }
});
test('a registered pilot member opens a chest once even with two simultaneous confirmations',async()=>{
 const x=setup();
 const input={operation:first,chest:'gold'};
 const [a,b]=await Promise.all([x.action(account,input),x.action(account,input)]);
 assert.deepEqual(a,b);
 assert.equal(a.cardId,'ch65');assert.equal(a.paid,500);assert.equal(a.balance,700);
 assert.deepEqual(x.snapshot().current.cards,{ch65:1});
 assert.equal(x.snapshot().writes,1);
});
test('replays return the original result, invalid requests do not change balances',async()=>{
 const x=setup(600);
 await x.action(account,{operation:first,chest:'gold'});
 await assert.rejects(x.action(account,{operation:first,chest:'silver'}),{code:'operation-mismatch'});
 await assert.rejects(x.action(account,{operation:second,chest:'wooden'}),{code:'wait-before-next'});
 x.advance();
 await assert.rejects(x.action(account,{operation:second,chest:'silver'}),{code:'insufficient-balance'});
 const y=await x.action(account,{operation:second,chest:'wooden'});
 assert.equal(y.balance,50);
 assert.equal(x.snapshot().writes,2);
});
test('guest and unprovisioned accounts cannot open a pilot chest',async()=>{
 const x=setup(null);
 await assert.rejects(x.action({uid:'guest',firebase:{sign_in_provider:'anonymous'}},{operation:first,chest:'gold'}),{code:'registered-account-required'});
 await assert.rejects(x.action(account,{operation:first,chest:'gold'}),{code:'pilot-not-enabled'});
 assert.equal(x.snapshot().writes,0);
});
test('Firestore adapter writes only the wallet and one receipt in the same transaction',async()=>{
 const actions=[];
 const ref=id=>({id,collection:n=>({doc:d=>ref(id+'/'+n+'/'+d)})});
 const tx={get:async(r)=>({exists:r.id==='reward_wallets_v2/registered-sample',data:()=>({enabled:true,balance:60,cards:{},nextOpenAt:0})}),
   set:(r,v)=>actions.push(['set',r.id,v]),create:(r,v)=>actions.push(['create',r.id,v])};
 const db={collection:c=>({doc:d=>ref(c+'/'+d)}),runTransaction:fn=>fn(tx)};
 const store=makeWalletStore(db);
 const z=await store.runAtomic('registered-sample',first,(wallet,receipt)=>{
   assert.equal(wallet.balance,60);assert.equal(receipt,null);
   return {next:{...wallet,balance:10},receipt:{paid:50}};
 });
 assert.deepEqual(z,{paid:50});
 assert.deepEqual(actions.map(v=>v.slice(0,2)),[
  ['set','reward_wallets_v2/registered-sample'],['create','reward_wallets_v2/registered-sample/receipts/'+first]]);
});

test('service validates the token with revocation checking before touching the wallet',async()=>{
 const {makeChestService}=require('../_reward-pilot/service.cjs');
 const calls=[];
 const auth={async verifyIdToken(token,revocations){
  calls.push([token,revocations]);
  throw new Error('test invalid token');
 }};
 const service=makeChestService({auth,db:{collection(){throw new Error('wallet must not be accessed');},runTransaction(){}},
  catalog:[{id:'ch01',rarity:'common'},{id:'ch22',rarity:'rare'},{id:'ch44',rarity:'epic'},{id:'ch52',rarity:'legendary'},{id:'ch65',rarity:'mythic'}]});
 await assert.rejects(service('synthetic-token',{operation:first,chest:'gold'}),{code:'authentication-required'});
 assert.deepEqual(calls,[['synthetic-token',true]]);
});

test('demo provisioning rejects anything other than the configured emulator and synthetic profiles',async()=>{
 const {provisionDemoWallet}=require('../_reward-pilot/provision-demo.cjs');
 const original=process.env.FIRESTORE_EMULATOR_HOST;
 const fake={getFirestore(){assert.fail('Must not contact Firestore');},uid:'server-pilot-fixture'};
 try {
  delete process.env.FIRESTORE_EMULATOR_HOST;
  await assert.rejects(provisionDemoWallet({...fake,app:{options:{projectId:'demo-kun-privacy'}}}),/local test project/);
  process.env.FIRESTORE_EMULATOR_HOST='127.0.0.1:8183';
  await assert.rejects(provisionDemoWallet({...fake,app:{options:{projectId:'production-example'}}}),/local test project/);
  await assert.rejects(provisionDemoWallet({...fake,uid:'regular-profile',app:{options:{projectId:'demo-kun-privacy'}}}),/synthetic test account/);
 } finally {
  if(original===undefined)delete process.env.FIRESTORE_EMULATOR_HOST;
  else process.env.FIRESTORE_EMULATOR_HOST=original;
 }
});
