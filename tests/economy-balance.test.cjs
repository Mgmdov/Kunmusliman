const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');
const src=n=>fs.readFileSync(require.resolve('../js/modules/'+n+'.js'),'utf8');
function farm(){const u={stars:{totalStars:900}},paid=[];let now=Date.parse('2026-12-25T12:00Z');class FakeDate extends Date{static now(){return now}constructor(...args){super(...(args.length?args:[now]))}};const c=vm.createContext({userData:u,Date:FakeDate,document:{addEventListener(){}},console:{log(){}},setInterval(){},kunLocalDay:()=>new Date(now).toISOString().slice(0,10),awardStars:(n,s,k,opts)=>{if(paid.some(x=>x.k===k))return false;paid.push({n,k,opts});u.stars.totalStars+=n;return true}});c.window=c;vm.runInContext(src('anti-farm'),c);return {c,u,paid,step:n=>now+=n};}
test('new repeatable practice has total 20 stars per day, respects elapsed time, and forwards quiet',()=>{const {c,u,step,paid}=farm();for(let i=0;i<10;i++){c.awardStars(1,'page','quran:page-read:'+i,{quiet:true});step(26000);}for(const [cat,claim] of [['zikr','zikr:milestone:'],['salawat','salawat:milestone:'],['quiz','quiz:correct:']])for(let i=0;i<10;i++)c.awardStars(1,cat,claim+i);c.awardStars(3,'morning','azkar:complete:morning:2026-12-25');c.awardStars(3,'evening','azkar:complete:evening:2026-12-25');c.awardStars(3,'morning','azkar:complete:morning:2026-12-25');assert.equal(u.stars.totalStars,920);assert.equal(paid[0].opts.quiet,true);step(86400000);assert.equal(c.awardStars(1,'page','quran:page-read:99'),true);assert.equal(u.stars.totalStars,921)});
test('bulk zikr grants cannot exceed per-source cap; 25 second Quran gap is preserved',()=>{const {c,u,step}=farm();c.awardStars(10,'zikr','zikr:milestone:10');assert.equal(u.stars.totalStars,903);assert.equal(c.awardStars(1,'page','quran:page-read:1'),true);assert.equal(c.awardStars(1,'page','quran:page-read:2'),false);step(25001);assert.equal(c.awardStars(1,'page','quran:page-read:2'),true);assert.equal(u.stars.totalStars,905)});
test('asset wager configuration and limits are clearly separated from recurring economy',()=>{assert.match(src('anti-farm'),/cap: 5, minGapMs: 25000/);assert.match(src('daily-tasks'),/reward: 3/);assert.doesNotMatch(src('daily-tasks'),/reward: 7/);assert.match(src('treasure-vault'),/stars:\[5,5\]/);assert.match(src('treasure-vault'),/stars:\[10,10\]/);assert.match(src('treasure-vault'),/stars:\[25,25\]/)});
test('stars achievements stop minting more stars; surah achievement is moderated without changing its rarity or past grants',()=>{const s=src('stars');const raw=s.slice(s.indexOf('const ACHIEVEMENT_STAR_REWARDS ='),s.indexOf('// ========== ВЫДАЧА КАРТОЧЕК'));const c=vm.createContext({});vm.runInContext(raw,c);assert.equal(c.achievementStars({category:'stars',id:'stars5000'}),0);assert.equal(c.achievementStars({category:'surah',id:'surah_1'}),10);assert.equal(c.achievementStars({category:'khatm',id:'firstPage'}),15);assert.equal(c.achievementStars({category:'khatm',id:'khatm1'}),700);assert.match(s,/const reward = ACHIEVEMENT_STAR_REWARDS\[ach.id\] \|\| 45/);});

test('last ayah alone cannot grant a surah; every distinct ayah is required, old owned cards unchanged',()=>{const s=src('khatm');const c=vm.createContext({});vm.runInContext(s.slice(s.indexOf('function mergeKhatmPageCoverage('),s.indexOf('async function trackKhatmCompletedSurahs(')),c);const u={unlockedCards:['su2']};let result=c.mergeKhatmPageCoverage(u,[{surah:18,ayah:110,total:110}]);assert.deepEqual(Array.from(result),[]);result=c.mergeKhatmPageCoverage(u,Array.from({length:109},(_,i)=>({surah:18,ayah:i+1,total:110})));assert.deepEqual(Array.from(result),[18]);assert.deepEqual(u.unlockedCards,['su2']);});

test('one-time achievements reward difficult milestones without compounding easy rewards',()=>{
 const s=src('stars'), c=vm.createContext({});
 vm.runInContext(s.slice(s.indexOf('const ACHIEVEMENT_STAR_REWARDS ='),s.indexOf('// ========== ВЫДАЧА КАРТОЧЕК')),c);
 const r=(id,category)=>c.achievementStars({id,category});
 assert.equal(r('zikr1000','zikr'),40);
 assert.equal(r('quiz100streak','quiz'),100);
 assert.equal(r('level30','level'),80);
 assert.equal(r('collection50','collection'),50);
 assert.equal(r('names99','names'),150);
 assert.equal(r('khatm1','khatm'),700);
 assert.equal(r('khatm100','khatm'),4000);
 assert.equal(r('ramadanComplete','fasting'),300);
 assert.equal(r('firstQuiz','quiz'),10);
});
