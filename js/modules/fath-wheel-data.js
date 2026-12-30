// Колесо Фатх: отдельные шансы бесплатной и платной игры, квитанции по профилям.
(function(){
'use strict';
const colors=['#c04bff','#43ff6a','#ff8a2a','#c04bff','#43ff6a','#2fe6ff','#ff8a2a','#7a3cff'];
const make=(amounts,weights,prefix)=>Object.freeze(amounts.map((amount,i)=>Object.freeze({
 id:prefix+'_'+i,label:i===3?'Сундук':i===5?'Карта':i===7?'Пусто':amount+' ★',
 type:i===3?'chest':i===5?'card':i===7?'nothing':'stars',amount:i===3||i===5?1:amount,weight:weights[i],neon:colors[i]
})));
const FREE=make([1,2,3,0,2,0,5,0],[27,20,10,8,20,8,2,5],'free');
const PAID=make([10,25,50,0,25,0,100,0],[15,14,27,5,14,5,12,8],'paid');
window.FATH_WHEEL_FREE_PRIZES=FREE;window.FATH_WHEEL_PAID_PRIZES=PAID;
window.FATH_WHEEL_PRIZES=PAID; // compatibility only: all production calls pass explicit mode
window.FATH_WHEEL_COST=40;window.FATH_PAID_PER_DAY=3;window.FATH_FREE_STARS_PER_DAY=5;
const day=(ts)=>{if(window.kunLocalDay)return window.kunLocalDay(ts);const d=new Date(ts===undefined?Date.now():ts);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const isDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d);
const rolledBack=s=>isDay(s?.day)&&day()<s.day;
window.fathOwner=function(){
 if(window.kunWalletLegacyMutationAllowed?.()===false)return window.kunWalletManagedEconomy?.owner()||null;
 const u=window._currentUser;
 if(window.__kunEntryReady!==true||window.__kunEntryUid!==u?.uid||!window.userData)return null;
 return u?.uid?'uid:'+u.uid:'guest:offline';
};
const read=(k)=>{try{return localStorage.getItem(k);}catch(e){return null;}};
const erase=(k)=>{try{localStorage.removeItem(k);}catch(e){}};
function legacyLimits(s,owner){
 // Existing day limits are carried over, never restarted during migration.
 const free=Number(read('fath_last_free_spin'));if(free>0&&day(free)===day()){s.freeUsed=true;s.freeStars=window.FATH_FREE_STARS_PER_DAY;}
 try{const paid=JSON.parse(read('fath_paid_v1')||'{}');if(paid.day===day())s.paid=Math.min(window.FATH_PAID_PER_DAY,Math.max(0,Number(paid.n)||0));}catch(e){}
 // Old bonus credits/pending spins had no owner. Keep them intact for review;
 // migrate bonus only when a legacy UID explicitly matches this verified owner.
 const oldOwner=read('muslim_tracker_owner');
 if(oldOwner&&owner==='uid:'+oldOwner){
  s.bonus=Math.max(0,parseInt(read('fath_bonus_spins')||'0',10)||0);
  return true;
 }
 return false;
}
window.fathState=function(){
 if(window.kunWalletLegacyMutationAllowed?.()===false)return window.kunWalletManagedEconomy?.wheelState()||null;
 const owner=window.fathOwner();if(!owner)return null;
 const u=window.userData;
 if(!u.fathWheel||u.fathWheel.owner!==owner){
  const fresh={owner,day:day(),freeUsed:false,paid:0,bonus:0,freeStars:0,pending:null,claims:{}};
  const migrated=legacyLimits(fresh,owner);u.fathWheel=fresh;
  if(migrated){window.saveData?.();erase('fath_bonus_spins');}
 }
 const s=u.fathWheel;
 // Retain the newest recorded local day through rollback. On a real timezone
 // change this conservatively delays new spins until that date is reached.
 if(s.day!==day()&&!rolledBack(s)){s.day=day();s.freeUsed=false;s.paid=0;s.freeStars=0;}
 s.claims ||= {};return s;
};
window.fathClockBlocked=()=>window.kunWalletLegacyMutationAllowed?.()!==false&&rolledBack(window.fathState());
window.fathFreeStarsRemaining=function(){const s=window.fathState();return s?Math.max(0,window.FATH_FREE_STARS_PER_DAY-(Number(s.freeStars)||0)):0;};
window.fathPrizes=function(mode){
 if(mode==='paid'||mode==='poor'||mode==='limit')return PAID;
 const left=window.fathFreeStarsRemaining();
 return FREE.map(p=>{if(p.type!=='stars')return p;const amount=Math.min(left,p.amount);
  return {...p,type:amount?'stars':'nothing',amount,label:amount?amount+' ★':'Пусто'};});
};
window.rollFathWheel=function(mode,random=Math.random){
 const prizes=window.fathPrizes(mode);
 let roll=random()*100;
 for(let i=0;i<prizes.length;i++){roll-=prizes[i].weight;if(roll<0)return {prize:prizes[i],index:i};}
 return {prize:prizes.at(-1),index:prizes.length-1};
};
window.canSpinFathFree=()=>{const s=window.fathState();return !!s&&!s.freeUsed;};
window.markFathFreeSpinUsed=()=>{const s=window.fathState();if(!s||s.freeUsed)return false;s.freeUsed=true;return true;};
window.fathBonusSpins=()=>Math.max(0,Number(window.fathState()?.bonus)||0);
window.fathUseBonusSpin=()=>{const s=window.fathState();if(!s||!(s.bonus>0))return false;s.bonus--;return true;};
window.fathAddBonusSpins=(amount)=>{const s=window.fathState();const n=Math.max(0,Math.floor(Number(amount)||0));if(!s||!n)return false;s.bonus=(Number(s.bonus)||0)+n;return true;};
window.fathPaidToday=()=>Math.max(0,Number(window.fathState()?.paid)||0);
window.fathMarkPaid=()=>{const s=window.fathState();if(!s||s.paid>=window.FATH_PAID_PER_DAY)return false;s.paid++;return true;};
// Prepare a deterministic complete receipt before animation. Server ledger
// integration remains separate; local profile receipt prevents repeated display/credit.
window.fathPrepareSpin=function(mode){
 if(window.kunWalletLegacyMutationAllowed?.()===false)return null;
 const s=window.fathState(),u=window.userData;
 if(!s||rolledBack(s)||s.pending||!['free','bonus','paid'].includes(mode))return null;
 const balance=Number(u.stars?.totalStars)||0;
 if(mode==='free'&&!window.canSpinFathFree()||mode==='bonus'&&(window.canSpinFathFree()||window.fathBonusSpins()<1)||
    mode==='paid'&&(window.canSpinFathFree()||window.fathBonusSpins()>0||s.paid>=window.FATH_PAID_PER_DAY||balance<window.FATH_WHEEL_COST))return null;
 const {index,prize}=window.rollFathWheel(mode);
 let cardId=null;
 if(prize.type==='chest')cardId=window.rollChestCard('wooden')?.id;
 if(prize.type==='card'){const pool=(window.kunChestDropPool?.()||window.CHEST_CARDS||[]).filter(c=>c.rarity==='common'||c.rarity==='rare');cardId=pool[Math.floor(Math.random()*pool.length)]?.id;}
 if((prize.type==='card'||prize.type==='chest')&&!cardId)return null;
 const id=typeof crypto!=='undefined'&&typeof crypto.randomUUID==='function'?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2);
 const record={id,owner:s.owner,day:s.day,mode,index,prize:{id:prize.id,type:prize.type,amount:prize.amount,label:prize.label},cardId};
 if(mode==='free')window.markFathFreeSpinUsed();else if(mode==='bonus')window.fathUseBonusSpin();
 else {window.fathMarkPaid();u.stars ||= {};u.stars.totalStars=balance-window.FATH_WHEEL_COST;}
 s.pending=record;
 window.saveData?.();return record;
};
window.fathTakePending=function(owner,id){
 if(window.kunWalletLegacyMutationAllowed?.()===false)return null;
 const s=window.fathState();if(!s||s.owner!==owner)return null;
 const p=s.pending;if(!p||p.owner!==owner||p.id!==id)return null;
 if(s.claims[id]){s.pending=null;return null;}
 const base=(p.mode==='paid'?PAID:FREE)[p.index];
 const modeValid=['free','bonus','paid'].includes(p.mode), kind=p.prize?.type;
 const amountValid=kind==='stars'?base?.type==='stars'&&Number.isInteger(p.prize.amount)&&p.prize.amount>0&&
  (p.mode==='paid'?p.prize.amount===base.amount:p.prize.amount<=base.amount):
  kind==='nothing'?base?.type==='nothing'||(p.mode!=='paid'&&base?.type==='stars'&&p.prize.amount===0):kind===base?.type;
 const c=(window.CHEST_CARDS||[]).find(c=>c.id===p.cardId);
 const cardValid=kind==='card'?['common','rare'].includes(c?.rarity):kind==='chest'?['common','rare','epic'].includes(c?.rarity):!p.cardId;
 if(!modeValid||!base||p.prize?.id!==base.id||!amountValid||!cardValid){s.invalidPending=p;s.pending=null;window.saveData?.();return null;}
 // Keep the payout amount that was disclosed and drawn, even after midnight.
 s.claims[id]=true;s.pending=null;
 if(p.mode!=='paid'&&p.prize.type==='stars'&&p.day===s.day)s.freeStars=Math.min(window.FATH_FREE_STARS_PER_DAY,(Number(s.freeStars)||0)+p.prize.amount);
 return p;
};
})();
