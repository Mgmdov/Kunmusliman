const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
function fixture(module){
  let day='2026-12-25';const storage=new Map(),rewards=[],weekly=[],xp=[],army=[];let saves=0;
  const c={console,Date,JSON,Math,encodeURIComponent,setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,clearInterval(){},
    document:{getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}},
    localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v))},
    userData:{azkarChecks:{morning:{},evening:{},morningDate:day,eveningDate:day},quizStats:{correct:0,wrong:0,totalXP:0}},
    _currentUser:{uid:'test-one'},__kunEntryReady:true,__kunEntryUid:'test-one',addEventListener(){},
    kunLocalDay:()=>day,awardStars:(...a)=>rewards.push(a),kunRecordWeeklyAzkar:(...a)=>weekly.push(a),kunRecordWeeklyQuiz:(...a)=>weekly.push(a),
    addXP:n=>xp.push(n),addArmyMerit:k=>army.push(k),saveUserData(){saves++},saveLocalBackup(){},checkAllAchievements(){},showNotification(){},checkDailyTasks(){},
    kunXPBudget:(_,n)=>Math.min(n,70)
  };c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync('js/modules/'+module+'.js','utf8'),c);return {c,v:(s)=>vm.runInContext(s,c),storage,rewards,weekly,xp,army,get saves(){return saves},setDay:x=>day=x};
}
test('azkar: exact target completion, one XP event, full set reward once; partials do not touch completion',()=>{
  const f=fixture('azkar'),{c,v,rewards,weekly,xp,army}=f;
  assert.equal(v('MORNING_AZKAR_FULL.length'),29);assert.equal(v('EVENING_AZKAR_FULL.length'),26);
  const mark=(i,all=false)=>v(`azkarRecordRepeat('morning',${i},azkarOwner(),kunLocalDay(),${all})`);
  assert.equal(mark(1).complete,false);assert.equal(mark(1).complete,false);assert.equal(c.userData.azkarChecks.morning[1],undefined);assert.equal(xp.length,0);
  assert.equal(mark(1).complete,true);assert.equal(mark(1).changed,false);assert.equal(c.userData.azkarChecks.morning[1],true);assert.deepEqual(xp,[5]);assert.deepEqual(army,['azkar']);
  for(let i=0;i<29;i++)mark(i,true);
  assert.equal(rewards.length,1);assert.equal(rewards[0][0],3);assert.equal(rewards[0][2],'azkar:complete:morning:2026-12-25');assert.equal(weekly.length,1);assert.equal(c.userData.azkarChecks.morningCount,1);assert.equal(xp.length,29);
  assert.equal(mark(28,true).changed,false);assert.equal(rewards.length,1);
});
test('azkar: partials isolated per owner/day; old owner and old-day callbacks cannot reward',()=>{
  const f=fixture('azkar'),{c,v,xp}=f;
  assert.equal(v("azkarRecordRepeat('morning',1,azkarOwner(),kunLocalDay()).changed"),true);
  assert.equal(v("azkarRepetitions('morning',1,MORNING_AZKAR_FULL[1])"),1);
  c._currentUser={uid:'test-two'};c.__kunEntryUid='test-two';
  c.userData.azkarChecks={morning:{},evening:{},morningDate:'2026-12-25',eveningDate:'2026-12-25'};
  assert.equal(v("azkarRecordRepeat('morning',1,'uid:test-one',kunLocalDay(),true).changed"),false);
  v('azkarLoadPartial()');assert.equal(v("azkarRepetitions('morning',1,MORNING_AZKAR_FULL[1])"),0);
  c._currentUser={uid:'test-one'};c.__kunEntryUid='test-one';
  v('azkarLoadPartial()');assert.equal(v("azkarRepetitions('morning',1,MORNING_AZKAR_FULL[1])"),1);
  f.setDay('2026-12-26');assert.equal(v("azkarRecordRepeat('morning',1,azkarOwner(),'2026-12-25',true).changed"),false);v('azkarLoadPartial()');assert.equal(v("azkarRepetitions('morning',1,MORNING_AZKAR_FULL[1])"),0);assert.equal(xp.length,0);
});
test('quiz: retains all four current categories, daily key/weekly reward once per normal answer, budget once; retry practice cannot reward',()=>{
  const f=fixture('quiz'),{c,v,rewards,weekly,xp}=f;
  assert.ok(v('Object.keys(QUIZ_QUESTIONS).length===4&&quizPoolV95("mixed").length===Object.values(QUIZ_QUESTIONS).flat().length'));
  v('quizBeginV95()');assert.equal(v('currentQuestions.length'),12);
  for(let i=0;i<12;i++){
    const correct=v('currentQuestions[currentQuestion].correct');assert.equal(v('quizAnswerV95('+correct+')'),true);
    assert.equal(v('quizAnswerV95('+correct+')'),false);v('quizNextV95()');
  }
  v('quizSummaryV95()');v('quizSummaryV95()');
  assert.equal(rewards.length,12);assert.equal(weekly.length,12);assert.equal(xp.length,1);assert.equal(xp[0],70);assert.equal(c.userData.quizStats.correct,12);
  assert.ok(rewards.every(a=>a[0]===1&&a[2].startsWith('quiz:correct:2026-12-25:')));
  const stats=JSON.stringify(c.userData);
  v('quizBeginV95([QUIZ_QUESTIONS.quran[0]])');assert.equal(v('quizPractice'),true);
  assert.equal(v('quizAnswerV95(currentQuestions[currentQuestion].correct)'),true);
  v('quizNextV95();quizSummaryV95()');
  assert.equal(JSON.stringify(c.userData),stats);assert.equal(rewards.length,12);assert.equal(xp.length,1);assert.equal(weekly.length,12);
});
test('quiz: stale owner cannot answer, skipped item resets streak but brings no reward',()=>{
  const f=fixture('quiz'),{c,v,rewards}=f;
  v('quizBeginV95()');c.userData.quizStreak=4;assert.equal(v('quizAnswerV95(null)'),true);assert.equal(c.userData.quizStreak,0);assert.equal(rewards.length,0);v('quizNextV95()');
  c._currentUser={uid:'test-two'};c.__kunEntryUid='test-two';
  assert.equal(v('quizAnswerV95(currentQuestions[currentQuestion].correct)'),false);assert.equal(rewards.length,0);
});
