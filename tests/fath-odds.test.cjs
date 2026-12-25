const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=n=>fs.readFileSync('js/modules/'+n+'.js','utf8');
function harness(opts={}){
 const storage=new Map(Object.entries(opts.storage||{}));let day='2026-12-25',seq=0,r=.01;
 const math=Object.create(Math);math.random=()=>r;
 const userData={stars:{totalStars:500},chestCards:{}};
 const window={__kunEntryReady:true,__kunEntryUid:'A',_currentUser:{uid:'A'},userData,kunLocalDay:()=>day,saveData(){},getUserChestCards(){return this.userData.chestCards},showChestCardDetail(){},addRewardToHistory(){},awardStars(n,source,key){const u=this.userData;if((u.claims||=[]).includes(key))return false;u.claims.push(key);u.stars.totalStars+=n;return true;}};
 const context=vm.createContext({window,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)},console:{log(){}},Math:math,Date,crypto:{randomUUID:()=>String(++seq)},document:{getElementById(){return null}},setTimeout(){}});
 for(const n of ['chest-cards-data','fath-wheel-data','fath-wheel'])vm.runInContext(src(n),context);
 function switchUser(id){window._currentUser={uid:id};window.__kunEntryUid=id;window.userData={stars:{totalStars:500},chestCards:{}};}
 return {window,storage,context,random(v){r=v},switchUser,setDay(v){day=v}};
}
const prices={common:5,rare:15,epic:40,legendary:100,mythic:250};
test('all four displayed chest odds sum to 100 and exact return under duplicate resale is below cost',()=>{
 const h=harness(),types=h.window.CHEST_TYPES;
 const expected={wooden:[50,75,20,5,0,0],silver:[200,0,55,35,9,1],gold:[500,0,0,60,35,5],emerald:[1200,0,0,0,85,15]};
 for(const [id,t] of Object.entries(types)){assert.deepEqual([t.cost,...Object.values(t.chances)],expected[id]);assert.equal(Object.values(t.chances).reduce((a,b)=>a+b),100);
  let edge=0;for(const [rarity,w] of Object.entries(t.chances)){if(w){h.random((edge+w/2)/100);assert.equal(h.window.rollChestCard(id).rarity,rarity);}edge+=w;}
  const ev=Object.entries(t.chances).reduce((s,[r,w])=>s+prices[r]*w/100,0);assert.ok(ev<t.cost);
 }
 assert.equal(types.gold.cost/(types.gold.chances.mythic/100),10000);
 assert.equal(types.emerald.cost/(types.emerald.chances.mythic/100),8000);
});
test('paid and free table probabilities, draw boundaries, price and expected cash returns',()=>{
 const {window:w}=harness();
 for(const [mode,expected] of [['free',[27,20,10,8,20,8,2,5]],['paid',[15,14,27,5,14,5,12,8]]]){
  const t=w.fathPrizes(mode);assert.deepEqual(Array.from(t,p=>p.weight),expected);assert.equal(t.reduce((sum,p)=>sum+p.weight,0),100);
  let edge=0;for(let i=0;i<t.length;i++){assert.equal(w.rollFathWheel(mode,()=> (edge+t[i].weight/2)/100).index,i);edge+=t[i].weight;}
 }
 const paid=w.fathPrizes('paid'),free=w.fathPrizes('free');
 const cash=t=>t.reduce((s,p)=>s+(p.type==='stars'?p.amount*p.weight/100:0),0);
 assert.ok(Math.abs(cash(free)-1.47)<1e-8);assert.ok(Math.abs(cash(paid)-34)<1e-8);
 const wood=w.CHEST_TYPES.wooden,woodEv=Object.entries(wood.chances).reduce((s,[r,p])=>s+p*prices[r]/100,0),pool=w.CHEST_CARDS.filter(c=>['common','rare'].includes(c.rarity));
 const directEv=pool.reduce((a,c)=>a+prices[c.rarity],0)/pool.length;
 const maxReturn=cash(paid)+.05*woodEv+.05*directEv;
 assert.ok(maxReturn<35.1&&maxReturn<w.FATH_WHEEL_COST);
 assert.equal(w.FATH_PAID_PER_DAY,3);assert.equal(w.FATH_WHEEL_COST,60);
});
test('shared daily free and bonus cash limit, paid order and daily count',()=>{
 const h=harness(),w=h.window;h.random(.94); // free index 6: exact 5 stars
 const first=w.fathPrepareSpin('free');assert.equal(first.prize.amount,5);assert.equal(w.fathPrepareSpin('free'),null);
 assert.equal(w.fathClaimPending(),true);assert.equal(w.userData.stars.totalStars,505);assert.equal(w.fathFreeStarsRemaining(),0);
 assert.equal(w.fathClaimPending(),false);
 w.fathAddBonusSpins(2);h.random(.2);
 assert.equal(w.fathPrepareSpin('paid'),null);
 let rec=w.fathPrepareSpin('bonus');assert.equal(rec.prize.amount,0);assert.equal(rec.prize.type,'nothing');assert.equal(w.fathClaimPending(),true);
 assert.equal(w.fathBonusSpins(),1);w.fathPrepareSpin('bonus');w.fathClaimPending();
 assert.equal(w.userData.stars.totalStars,505);
 for(let i=0;i<3;i++){h.random(.01);rec=w.fathPrepareSpin('paid');assert.equal(rec.prize.amount,10);assert.equal(w.fathClaimPending(),true);}
 assert.equal(w.fathPrepareSpin('paid'),null);assert.equal(w.userData.stars.totalStars,355);assert.equal(w.fathPaidToday(),3);
 h.setDay('2026-12-26');assert.equal(w.fathPaidToday(),0);assert.equal(w.fathFreeStarsRemaining(),5);assert.equal(w.canSpinFathFree(),true);
});
test('pending card stored before animation is exact and one-time; receipt survives repeated pending record',()=>{
 const h=harness(),w=h.window;h.random(.60);const rec=w.fathPrepareSpin('free'); // chest sector 57..65
 assert.equal(rec.prize.type,'chest');assert.ok(rec.cardId);
 h.random(.99);assert.equal(w.fathClaimPending(),true);assert.equal(w.userData.chestCards[rec.cardId].count,1);
 w.fathState().pending=rec;assert.equal(w.fathClaimPending(),false);assert.equal(w.userData.chestCards[rec.cardId].count,1);
 assert.equal(Object.keys(w.userData.chestCards).length,1);
});
test('profile boundaries, unattributed legacy state and unknown pending remain unassigned',()=>{
 const h=harness({storage:{fath_bonus_spins:'4',fath_pending_v1:'{"idx":6,"ts":1234}'}}),w=h.window;assert.equal(w.fathBonusSpins(),0);
 const rec=w.fathPrepareSpin('free');const oldUser=w.userData;
 h.switchUser('B');assert.equal(w.canSpinFathFree(),true);assert.equal(w.fathTakePending(rec.owner,rec.id),null);
 assert.equal(w.userData.stars.totalStars,500);assert.equal(h.storage.get('fath_bonus_spins'),'4');assert.ok(h.storage.has('fath_pending_v1'));
 w._currentUser={uid:'A'};w.__kunEntryUid='A';w.userData=oldUser;assert.equal(w.fathClaimPending(),true);assert.equal(w.fathClaimPending(),false);
 w.__kunEntryReady=false;assert.equal(w.fathState(),null);assert.equal(w.fathPrepareSpin('free'),null);
});
test('explicit matching legacy UID migrates bonus once; legacy pending never automatically granted',()=>{
 const h=harness({storage:{muslim_tracker_owner:'A',fath_bonus_spins:'4',fath_pending_v1:'{"idx":6}'}}),w=h.window;
 assert.equal(w.fathBonusSpins(),4);assert.equal(h.storage.has('fath_bonus_spins'),false);
 assert.equal(w.fathBonusSpins(),4);assert.equal(w.fathClaimPending(),false);assert.ok(h.storage.has('fath_pending_v1'));
});
test('migration carries old daily limits conservatively and does not erase unknown legacy pending',()=>{
 const h=harness({storage:{fath_last_free_spin:'123456789',fath_paid_v1:'{"day":"2026-12-25","n":3}',fath_pending_v1:'{"idx":1}'}}),w=h.window;
 assert.equal(w.canSpinFathFree(),false);assert.equal(w.fathPaidToday(),3);assert.equal(w.fathFreeStarsRemaining(),0);assert.equal(w.fathPrepareSpin('paid'),null);assert.ok(h.storage.has('fath_pending_v1'));
});
