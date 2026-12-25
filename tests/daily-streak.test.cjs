const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const src = (name) => fs.readFileSync(path.join(__dirname,'../js/modules', name+'.js'),'utf8');
function app(zone='Europe/Moscow') {
  let now, starts=[], events={}, timers=[], storage=new Map(), rewards=new Map();
  class LocalDate extends Date {
    constructor(...args){ super(...(args.length?args:[now])); }
    static now(){return now;}
    getFullYear(){return part(this,'year');}
    getMonth(){return part(this,'month')-1;}
    getDate(){return part(this,'day');}
  }
  function part(d,k){ return Number(new Intl.DateTimeFormat('en',{timeZone:zone,[k]:'numeric'}).format(d)); }
  const u={};
  const d={getElementById:()=>null, createElement:()=>({style:{}}), head:{appendChild(){}},
    body:{appendChild(el){starts.push(el.innerHTML);}},addEventListener(){},dispatchEvent(){}};
  const ctx=vm.createContext({document:d, userData:u, Date:LocalDate, CustomEvent:class{},
    console:{log(){}}, setTimeout:(f,n)=>{timers.push([n,f]);}, setInterval(){},
    localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}, 
    addEventListener:(k,fn)=>{(events[k]||=[]).push(fn);}, saveData(){},
    awardStars:(n,l,k)=>{if(rewards.has(k))return false; rewards.set(k,n);return true;},
    CHEST_CARDS:['rare','legendary','mythic'].map(r=>({rarity:r,id:r})),
    getUserChestCards:()=>u.chestCards??={},fathAddBonusSpins:n=>storage.set('fath_bonus_spins',String(Number(storage.get('fath_bonus_spins')||0)+n))});
  ctx.window=ctx;
  vm.runInContext(src('daily-tasks'),ctx);
  const on=(v)=>{now=Date.parse(v);}, signal=()=>{for(const f of events['kun:entry-ready']||[]) f();};
  const ready=uid=>{ctx._currentUser=uid?{uid}:undefined;ctx.__kunEntryUid=uid;ctx.__kunEntryReady=true;signal();};
  return {ctx,u,on,ready,signal,rewards,starts,storage,timers};
}
test('initialized only after profile ready; same day never increments and local DST rollover is a calendar date',()=>{
  const {ctx,u,on,ready,timers}=app('Europe/Berlin');
  on('2027-03-28T12:00Z');
  timers.find(([ms])=>ms===2000)[1]();
  assert.equal(u.streakData,undefined);
  ready('account');
  assert.equal(u.streakData.streak,1);
  assert.equal(ctx.checkAndUpdateStreak(),false);
  on('2027-03-28T22:15Z');
  assert.equal(ctx.checkAndUpdateStreak(),true);
  assert.equal(u.streakData.streak,2);
  on('2027-04-01T22:15Z');
  ctx.checkAndUpdateStreak();
  assert.equal(u.streakData.streak,1);
});
test('day 3 gives one chest credit instead of converting it to stars, after activity only',()=>{
  const {ctx,u,on,ready,rewards,storage}=app();
  for(let n=1;n<=10;n++){
    on('2027-01-'+String(n).padStart(2,'0')+'T10:00Z');
    if(n===1)ready('account'); else ctx.checkAndUpdateStreak();
    if(n===3)assert.equal(u.streakWoodenChests,undefined);
    ctx.kunMarkActivity(); ctx.kunMarkActivity();
  }
  assert.equal(u.streakWoodenChests['2027-01-03'],'ready');
  assert.equal(Object.keys(u.streakWoodenChests).length,1);
  assert.equal(rewards.has('streak:chest:3:2027-01-03'),false);
  assert.equal(rewards.get('streak:base:2027-01-03'),3);
  assert.equal(rewards.get('streak:bonus:3:2027-01-03'),5);
  assert.equal(u.streakData.rewardClaims['2027-01-03'],3);
  assert.equal(u.chestCards.rare.count,1);
  assert.equal(storage.get('fath_bonus_spins'),'3');
});
test('legacy paid rewards and missed prior rewards do not pay retroactively',()=>{
  const {ctx,u,on,ready,rewards}=app();
  u.streakData={streak:3,lastDate:'2027-01-03',rewardPaid:true};
  on('2027-01-03T10:00Z'); ready();
  ctx.kunMarkActivity();
  assert.equal(u.streakWoodenChests,undefined);
  on('2027-01-04T10:00Z'); ctx.kunMarkActivity();
  assert.equal(u.streakWoodenChests,undefined);
  assert.equal(rewards.has('streak:base:2027-01-03'),false);
});
test('the free wooden chest appears in the selector, opens for zero stars and is saved as consumed',()=>{
  const uid='2027-01-03', u={stars:{totalStars:8},streakWoodenChests:{[uid]:'ready'}}, byId=new Map(), rendered=[], rolls=[], history=[];
  const data = Object.fromEntries(['wooden','silver','gold','emerald'].map(id=>[id,{id,cost:50,name:id,chances:{common:100}}]));
  const doc={getElementById:id=>byId.get(id)??null,
    createElement:()=>({remove(){byId.delete(this.id);},style:{}}),
    body:{style:{},appendChild(el){byId.set(el.id,el); rendered.push(el.innerHTML);}}};
  const ctx=vm.createContext({document:doc,userData:u,CHEST_TYPES:data,
    rollChestCard:id=>{rolls.push(id);return {id:'card',name:'Card',rarity:'common'};},
    renderRewardsHistoryHTML:()=>'',addRewardToHistory:e=>history.push(e),requestAnimationFrame(){},setTimeout(){},setInterval(){},saveData(){}});
  ctx.window=ctx;
  vm.runInContext(src('chest'),ctx);
  ctx.openChestRoll();
  assert.match(rendered[0],/Бесплатно · 1/);
  ctx.openChestOfType('wooden');
  ctx.openChestOfType('wooden');
  assert.equal(u.streakWoodenChests[uid],'opened');
  assert.equal(u.stars.totalStars,8);
  assert.deepEqual(rolls,['wooden']);
  assert.equal(history.length,1);
  assert.equal(u.chestCards.card.count,1);
});
test('a same-day reward retry never resurrects a consumed wooden chest',()=>{
  const {ctx,u,on,ready}=app();
  u.streakData={streak:3,lastDate:'2027-01-03',rewardPaid:false};
  u.streakWoodenChests={'2027-01-03':'opened'};
  on('2027-01-03T10:00Z');ready();ctx.kunMarkActivity();
  assert.equal(u.streakWoodenChests['2027-01-03'],'opened');
});
test('automatic secret cards do not claim login reward; ordinary reading does',()=>{
  const {ctx,u,on,ready,rewards}=app();
  on('2027-01-03T10:00Z');ready();
  vm.runInContext(src('anti-farm'),ctx);
  ctx.awardStars(500,'Secret card','easter-egg:ee_streak7');
  assert.equal(u.streakData.rewardPaid,false);
  ctx.awardStars(1,'Reading','quran:page-read:1');
  assert.equal(u.streakData.rewardPaid,true);
  assert.equal(rewards.get('streak:base:2027-01-03'),2);
});
test('rechecking visits and completed daily tasks cannot inflate weekly progress',()=>{
  const {ctx,on,ready}=app();
  on('2027-01-03T10:00Z');
  vm.runInContext(src('weekly-tasks'),ctx);
  const increments=[];
  ctx.updateWeeklyProgress=(...args)=>{increments.push(args);};
  ready();
  ctx.checkAndUpdateStreak();ctx.checkAndUpdateStreak();
  assert.deepEqual(increments,[]);
  ctx.kunMarkActivity();ctx.kunMarkActivity();
  ctx.kunRecordWeeklyQuran(0,1,1);ctx.kunRecordWeeklyQuran(0,1,1);
  ctx.kunRecordWeeklyQuiz('q');ctx.kunRecordWeeklyQuiz('q');
  assert.deepEqual(increments,[['w_login_7',1],['w_quran_5',1],['w_quiz_10',1]]);
});
