const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=n=>fs.readFileSync('js/modules/'+n+'.js','utf8');
function app(){
 let now=Date.parse('2026-12-25T10:00:00Z');class FakeDate extends Date{constructor(...a){super(...(a.length?a:[now]));}static now(){return now;}getFullYear(){return this.getUTCFullYear();}getMonth(){return this.getUTCMonth();}getDate(){return this.getUTCDate();}}
 const domEvents={},winEvents={},rewards=[],units=[],weekly=[],xp=[];let saved=0;
 const today='2026-12-25',u={azkarChecks:{morning:{},evening:{},morningDate:today,eveningDate:today},streakData:{streak:1,lastDate:today,tasksCompleted:{},rewardPaid:true},stars:{totalStars:100},treasureVault:{day:today,stars:0,done:{},claimed:{},dailyZikr:0,weekDays:0,weekStart:'',lastActiveDay:'',weeklyClaimed:false,fragments:{}}};
 const doc={getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({style:{}}),head:{appendChild(){}},body:{appendChild(){}},addEventListener:(k,f)=>(domEvents[k]||=[]).push(f),dispatchEvent:e=>{for(const f of domEvents[e.type]||[])f(e)}};
 const c=vm.createContext({document:doc,userData:u,Date:FakeDate,CustomEvent:class{constructor(type,options={}){this.type=type;this.detail=options.detail;}},console:{log(){}},setTimeout:()=>0,setInterval:()=>0,clearTimeout(){},localStorage:{getItem:()=>null,setItem(){}},_currentUser:{uid:'one'},__kunEntryUid:'one',__kunEntryReady:true,addEventListener:(k,f)=>(winEvents[k]||=[]).push(f),awardStars:(n,l,key)=>rewards.push([n,key]),kunArmyAwardTask:(id,d)=>units.push([id,d]),kunRecordWeeklyAzkar:(...a)=>weekly.push(a),addXP:n=>xp.push(n),addArmyMerit(){},saveData:()=>saved++,saveUserData:()=>saved++,saveLocalBackup(){},kunNotify(){},checkAllAchievements(){}});
 c.window=c;for(const m of ['daily-tasks','treasure-vault','azkar'])vm.runInContext(src(m),c);
 return {c,u,rewards,weekly,xp,units,v:s=>vm.runInContext(s,c),ready:()=>{for(const f of winEvents['kun:entry-ready']||[])f({})},shift:()=>{now+=86400000;},saved:()=>saved};
}
test('real v95 carousel, day stamps and treasury bridge: all morning entries trigger exactly one separate daily 3-star task and army task',()=>{
 const a=app();for(let i=0;i<28;i++)a.v("azkarRecordRepeat('morning',"+i+",azkarOwner(),kunLocalDay(),true)");
 assert.equal(a.u.streakData.tasksCompleted.read_azkar,undefined);assert.equal(a.rewards.length,0);
 a.v("azkarRecordRepeat('morning',28,azkarOwner(),kunLocalDay(),true)");
 assert.deepEqual(a.rewards,[[3,'azkar:complete:morning:2026-12-25'],[3,'daily-task:read_azkar:2026-12-25']]);
 assert.equal(a.u.treasureVault.done.azkar,true);assert.equal(a.u.treasureVault.stars,3);assert.deepEqual(a.units,[['azkar','2026-12-25']]);assert.equal(a.weekly.length,1);assert.equal(a.xp.length,29);
 a.c.checkDailyTasks();a.ready();a.v("azkarRecordRepeat('morning',28,azkarOwner(),kunLocalDay(),true)");assert.equal(a.rewards.length,2);assert.equal(a.units.length,1);
});
test('recover a same-day completed pack from persisted v95 marks without re-awarding pack XP, and do not award on another day or wrong owner',()=>{
 const a=app();for(let i=0;i<29;i++)a.u.azkarChecks.morning[i]=true;a.u.azkarChecks.morningCompletedOn='2026-12-25';a.u.azkarChecks.morningCount=1;
 a.ready();a.ready();assert.deepEqual(a.rewards,[[3,'daily-task:read_azkar:2026-12-25']]);assert.equal(a.xp.length,0);assert.equal(a.weekly.length,0);assert.deepEqual(a.units,[['azkar','2026-12-25']]);
 a.shift();a.ready();assert.equal(a.rewards.length,1);assert.equal(a.units.length,1);
 const b=app();for(let i=0;i<29;i++)b.u.azkarChecks.morning[i]=true;b.c.__kunEntryUid='other';b.c.checkDailyTasks();assert.equal(b.rewards.length,0);
});
test('evening only, malformed or missing morning marks do not satisfy the existing morning daily task',()=>{
 const a=app();for(let i=0;i<26;i++)a.v("azkarRecordRepeat('evening',"+i+",azkarOwner(),kunLocalDay(),true)");
 assert.deepEqual(a.rewards,[[3,'azkar:complete:evening:2026-12-25']]);assert.deepEqual(a.units,[]);assert.equal(a.u.streakData.tasksCompleted.read_azkar,undefined);
 for(let i=0;i<29;i++)if(i!==17)a.u.azkarChecks.morning[i]=true;a.u.azkarChecks.morning[29]=true;a.c.checkDailyTasks();assert.equal(a.rewards.length,1);
});
