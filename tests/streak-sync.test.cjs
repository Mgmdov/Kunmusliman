const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require.resolve('../js/app.js'),'utf8');
const read=()=>src.slice(src.indexOf('    function compareKhatm('),src.indexOf('    async function loadUserData('));
const write=()=>src.slice(src.indexOf('    let saving = null;'),src.indexOf('    function unlockCardIfNotHave('));
function start(local,cloud){
  const writes=[];
  const ctx=vm.createContext({window:{},currentUser:{uid:'player',isAnonymous:false},auth:{currentUser:{uid:'player',isAnonymous:false}},userData:structuredClone(local),
    saveLocalBackup(){},ensureFullDataStructure(){},
    firebase:{firestore:{FieldValue:{serverTimestamp:()=>777,delete:()=>Symbol.for('deleted')}}},
    db:{collection:()=>({doc:()=>({})}),runTransaction:fn=>fn({
      get:async()=>({data:()=>structuredClone(cloud)}),set:(_ref,d)=>writes.push(d)})}
  });
  vm.runInContext(read()+write(),ctx);
  return {ctx,writes};
}
const old={lastDate:'2026-12-17',streak:18,rewardPaid:true,claimedToday:true,tasksCompleted:{read_quran:true},rewardClaims:{'2026-12-17':18}};
const fresh={lastDate:'2026-12-20',streak:1,rewardPaid:false,claimedToday:false,tasksCompleted:{do_zikr:true},rewardClaims:{}};
const plain=v=>JSON.parse(JSON.stringify(v));
test('sync keeps later calendar day even if a stale device had a longer streak',()=>{
  const {ctx}=start({streakData:fresh},{});
  ctx.mergeProgress({streakData:old});
  let s=ctx.userData.streakData;
  assert.equal(s.lastDate,'2026-12-20');
  assert.equal(s.streak,1);
  assert.equal(s.rewardPaid,false);
  assert.deepEqual(plain(s.tasksCompleted),{do_zikr:true});
  assert.deepEqual(plain(s.rewardClaims),{'2026-12-17':18});
});
test('same-day sync keeps a paid reward, finished tasks and the consumed chest',()=>{
  let day='2026-12-20';
  const {ctx}=start({streakData:{...fresh,streak:6},streakWoodenChests:{'2026-12-19':'opened'}},{});
  ctx.mergeProgress({streakData:{...fresh,streak:7,rewardPaid:true,tasksCompleted:{read_quran:true},rewardClaims:{[day]:7}},streakWoodenChests:{'2026-12-19':'ready'}});
  let s=ctx.userData.streakData;
  assert.equal(s.streak,7);
  assert.equal(s.rewardPaid,true);
  assert.deepEqual(plain(s.tasksCompleted),{do_zikr:true,read_quran:true});
  assert.equal(s.rewardClaims[day],7);
  assert.equal(ctx.userData.streakWoodenChests['2026-12-19'],'opened');
});
test('a late ordinary cloud save cannot overwrite a newer calendar day or reopen a consumed chest',async()=>{
  const {ctx,writes}=start({streakData:old,khatm:{readPages:0},streakWoodenChests:{'2026-12-19':'ready'}},
    {streakData:fresh,khatm:{readPages:0},streakWoodenChests:{'2026-12-19':'opened'}});
  assert.equal(await ctx.saveUserData(),true);
  assert.equal(writes[0].streakData.lastDate,'2026-12-20');
  assert.equal(writes[0].streakData.streak,1);
  assert.equal(writes[0].streakWoodenChests['2026-12-19'],'opened');
  assert.equal(ctx.userData.streakData.lastDate,'2026-12-20');
});

test('same-day duplicate task timestamps stay marked after syncing',()=>{
  const {ctx}=start({streakData:{...fresh,tasksCompleted:{read_quran:800}}},{});
  ctx.mergeProgress({streakData:{...fresh,tasksCompleted:{read_quran:900,do_zikr:700}}});
  assert.deepEqual(plain(ctx.userData.streakData.tasksCompleted),{read_quran:900,do_zikr:700});
});
