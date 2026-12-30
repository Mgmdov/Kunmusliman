const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const mod = file => fs.readFileSync(path.join(__dirname,'../js/modules',file+'.js'),'utf8');
const readApp = () => fs.readFileSync(path.join(__dirname,'../js/app.js'),'utf8');

function fakeRanking() {
  const who = {uid:'synthetic',email:'private@example.test',displayName:'private@example.test'};
  const writes=[], queries=[], appended=[];
  const collection={
    doc:()=>({set:(...args)=>{writes.push(args);return Promise.resolve();},
      get:()=>Promise.resolve({exists:true,data:()=>({name:'legacy@example.test',avatar:'avatar@example.test'})})}),
    where:(...args)=>{queries.push(args);return {limit:()=>({get:()=>Promise.resolve({forEach(){}})})};}
  };
  const ctx=vm.createContext({_currentUser:who,__kunEntryReady:true,__kunEntryUid:who.uid,userData:{xp:0},_db:{collection:()=>collection},localStorage:{},
    firebase:{firestore:{FieldValue:{serverTimestamp:()=>0,delete:()=>Symbol.for('deleted')}}},
    document:{getElementById:id=>id==='lbSearch'?{value:'legacy@example.test'}:{},
      createElement:()=>({innerHTML:''}),body:{appendChild:el=>appended.push(el)}},setTimeout(){},clearTimeout(){}
  });
  ctx.window=ctx;
  vm.runInContext(mod('nickname'),ctx);
  vm.runInContext(mod('stars').split('// ========== БАЗОВЫЕ ДОСТИЖЕНИЯ')[0],ctx);
  vm.runInContext(mod('leaderboard'),ctx);
  return {ctx,writes,queries,appended};
}

test('no account email or email-like nickname in ranking writes, even for an old profile', () => {
  const {ctx,writes}=fakeRanking();
  ctx._updLB(true);
  assert.equal(writes[0][0].name,'Мусульманин');
  assert.equal(writes[0][0].email,Symbol.for('deleted'));
  ctx.userData.nickname='Nickname user＠example.test';
  ctx._updLB(true);
  assert.equal(writes[1][0].name,'Мусульманин');
  ctx.userData.nickname='Ислам';
  ctx._updLB(true);
  assert.equal(writes[2][0].name,'Ислам');
});

test('ranking does not query by email or render an old email as a name or avatar', async () => {
  const {ctx,queries,appended}=fakeRanking();
  assert.equal(typeof ctx._lbSrch,'undefined');
  assert.equal(queries.length,0);
  ctx._lbProfile('synthetic');
  await Promise.resolve();
  assert.equal(appended.length,1);
  assert.doesNotMatch(appended[0].innerHTML,/@example\.test/);
  assert.match(appended[0].innerHTML,/Мусульманин/);
});

test('account creation does not duplicate login email into Firestore progress', async () => {
  const src=readApp(), start=src.indexOf('    async function createNewUserInFirestore(');
  const end=src.indexOf('    // Объединяем многократные',start), writes=[];
  const ctx=vm.createContext({window:{},currentUser:{uid:'fake',email:'private@example.test',isAnonymous:false},auth:{currentUser:{uid:'fake',email:'private@example.test',isAnonymous:false}},userData:{xp:42,email:'old@example.test'},
    firebase:{firestore:{FieldValue:{serverTimestamp:()=>0}}},
    db:{collection:name=>{assert.equal(name,'users');return {doc:uid=>{assert.equal(uid,'fake');return {set:data=>{writes.push(data);}}}}}}});
  vm.runInContext(src.slice(start,end),ctx);
  await ctx.createNewUserInFirestore();
  assert.equal(writes[0].xp,42);
  assert.ok(!Object.hasOwn(writes[0],'email'));
});

test('saving an existing profile deletes only the old email field and retains progress',async()=>{
  const src=readApp(), start=src.indexOf('    let saving = null;');
  const end=src.indexOf('    function unlockCardIfNotHave(',start), writes=[];
  const helpers=src.slice(src.indexOf('    function compareKhatm('),src.indexOf('    async function loadUserData('));
  const ctx=vm.createContext({window:{},currentUser:{uid:'fake',email:'private@example.test',isAnonymous:false},auth:{currentUser:{uid:'fake',email:'private@example.test',isAnonymous:false}},
    userData:{xp:42,email:'old@example.test',khatm:{readPages:1}},
    saveLocalBackup(){}, ensureFullDataStructure(){},
    firebase:{firestore:{FieldValue:{serverTimestamp:()=>0,delete:()=>Symbol.for('deleted')}}},
    db:{collection:name=>{assert.equal(name,'users');return {doc:uid=>{assert.equal(uid,'fake');return {uid};}}},runTransaction:fn=>fn({
      get:async ref=>{assert.equal(ref.uid,'fake');return {data:()=>({email:'legacy@example.test',xp:40})}},
      set:(ref,data,options)=>{assert.equal(ref.uid,'fake');writes.push({data,options});}})}
  });
  vm.runInContext(helpers+src.slice(start,end),ctx);
  assert.equal(await ctx.saveUserData(),true);
  assert.equal(writes[0].data.email,Symbol.for('deleted'));
  assert.equal(writes[0].data.xp,42);
  assert.equal(writes[0].data.khatm.readPages,1);
  assert.equal(writes[0].options.merge,true);
});

test('profile creation never writes when app and SDK account disagree or deletion is pending',async()=>{
 const src=readApp(),start=src.indexOf('    async function createNewUserInFirestore('),end=src.indexOf('    // Объединяем многократные',start);
 const owner={uid:'fake',isAnonymous:false,email:'private@example.test'};
 const cases=[{sdk:null},{sdk:{uid:'other',isAnonymous:false}},{sdk:{uid:'fake',isAnonymous:true}},{sdk:owner,deleting:true}];
 for(const c of cases){
  let reads=0,writes=0;
  const ctx=vm.createContext({window:{kunDeletingAccount:!!c.deleting},currentUser:owner,auth:{currentUser:c.sdk},userData:{xp:42,email:'old@example.test'},
   firebase:{firestore:{FieldValue:{serverTimestamp:()=>0}}},db:{collection(){reads++;return {doc:()=>({set:()=>writes++})};}}});
  vm.runInContext(src.slice(start,end),ctx);
  await ctx.createNewUserInFirestore();
  assert.equal(reads,0);assert.equal(writes,0);assert.equal(ctx.userData.email,'old@example.test');
 }
});
function guardedSave(sdk,{deleting=false,afterRead=false}={}){
 const src=readApp(),start=src.indexOf('    let saving = null;'),end=src.indexOf('    function unlockCardIfNotHave(',start);
 const helpers=src.slice(src.indexOf('    function compareKhatm('),src.indexOf('    async function loadUserData('));
 const owner={uid:'fake',isAnonymous:false},local={xp:42,khatm:{readPages:1}};
 let refs=0,transactions=0,writes=0,backups=0,ctx;
 ctx=vm.createContext({window:{kunDeletingAccount:deleting},currentUser:owner,auth:{currentUser:sdk},userData:structuredClone(local),
  saveLocalBackup(){backups++;},ensureFullDataStructure(){},
  firebase:{firestore:{FieldValue:{serverTimestamp:()=>0,delete:()=>Symbol.for('deleted')}}},
  db:{collection(){refs++;return {doc:uid=>({uid})};},runTransaction:fn=>{transactions++;return fn({
   get:async()=>{if(afterRead)ctx.auth.currentUser={uid:'other',isAnonymous:false};return {data:()=>({xp:100,khatm:{readPages:2}})};},
   set(){writes++;}
  });}}
 });
 vm.runInContext(helpers+src.slice(start,end),ctx);
 return {ctx,counts:()=>({refs,transactions,writes,backups}),local};
}
test('ordinary save fails closed without a matching Firebase account before accessing profile data',async()=>{
 const owner={uid:'fake',isAnonymous:false};
 for(const c of [{sdk:null},{sdk:{uid:'other',isAnonymous:false}},{sdk:{uid:'fake',isAnonymous:true}},{sdk:owner,deleting:true}]){
  const f=guardedSave(c.sdk,c);assert.equal(await f.ctx.saveUserData(),false);
  assert.deepEqual(f.counts(),{refs:0,transactions:0,writes:0,backups:0});assert.deepEqual(f.ctx.userData,f.local);
 }
});
test('account change during transaction read prevents stale cloud write or application of fetched progress',async()=>{
 const f=guardedSave({uid:'fake',isAnonymous:false},{afterRead:true});
 assert.equal(await f.ctx.saveUserData(),false);
 assert.deepEqual(f.counts(),{refs:1,transactions:1,writes:0,backups:1});
 assert.deepEqual(f.ctx.userData,f.local);
});
