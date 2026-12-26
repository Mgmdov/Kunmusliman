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
  const ctx=vm.createContext({currentUser:{uid:'fake',email:'private@example.test'},userData:{xp:42,email:'old@example.test'},
    firebase:{firestore:{FieldValue:{serverTimestamp:()=>0}}},
    db:{collection:()=>({doc:()=>({set:data=>{writes.push(data);}})})}});
  vm.runInContext(src.slice(start,end),ctx);
  await ctx.createNewUserInFirestore();
  assert.equal(writes[0].xp,42);
  assert.ok(!Object.hasOwn(writes[0],'email'));
});

test('saving an existing profile deletes only the old email field and retains progress',async()=>{
  const src=readApp(), start=src.indexOf('    let saving = null;');
  const end=src.indexOf('    function unlockCardIfNotHave(',start), writes=[];
  const helpers=src.slice(src.indexOf('    function compareKhatm('),src.indexOf('    async function loadUserData('));
  const ctx=vm.createContext({window:{},currentUser:{uid:'fake',email:'private@example.test'},
    userData:{xp:42,email:'old@example.test',khatm:{readPages:1}},
    saveLocalBackup(){}, ensureFullDataStructure(){},
    firebase:{firestore:{FieldValue:{serverTimestamp:()=>0,delete:()=>Symbol.for('deleted')}}},
    db:{collection:()=>({doc:()=>({})}),runTransaction:fn=>fn({
      get:async()=>({data:()=>({email:'legacy@example.test',xp:40})}),
      set:(_ref,data,options)=>writes.push({data,options})})}
  });
  vm.runInContext(helpers+src.slice(start,end),ctx);
  assert.equal(await ctx.saveUserData(),true);
  assert.equal(writes[0].data.email,Symbol.for('deleted'));
  assert.equal(writes[0].data.xp,42);
  assert.equal(writes[0].data.khatm.readPages,1);
  assert.equal(writes[0].options.merge,true);
});
