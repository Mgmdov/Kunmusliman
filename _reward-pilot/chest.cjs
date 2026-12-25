'use strict';

const {randomInt}=require('node:crypto');
const MAX_BALANCE=9007199254740991;
const COOLDOWN_MS=1000;
const chestPolicies=Object.freeze({
 wooden:Object.freeze({cost:50,chances:Object.freeze({common:75,rare:20,epic:5,legendary:0,mythic:0})}),
 silver:Object.freeze({cost:200,chances:Object.freeze({common:0,rare:55,epic:35,legendary:9,mythic:1})}),
 gold:Object.freeze({cost:500,chances:Object.freeze({common:0,rare:0,epic:60,legendary:35,mythic:5})}),
 emerald:Object.freeze({cost:1200,chances:Object.freeze({common:0,rare:0,epic:0,legendary:85,mythic:15})})
});
const uidPattern=/^[A-Za-z0-9_-]{1,128}$/;
const receiptPattern=/^[a-f0-9]{32}$/;
const armyOnly=new Set(['ch36','ch38','ch39','ch43']);
const dropPattern=/^ch(?:0[1-9]|[1-5][0-9]|6[0-5])$/;
const error=code=>Object.assign(new Error(code),{code});
const count=n=>Number.isSafeInteger(n)&&n>=0&&n<=MAX_BALANCE;
function makeChestAction({store,catalog,clock=Date.now,random=randomInt}){
 if(!store||!Array.isArray(catalog))throw error('missing-pilot-configuration');
 const drops=new Map();
 const seen=new Set();
 const acceptedRarities=new Set(Object.keys(chestPolicies.wooden.chances));
 for(const item of catalog){
  if(!dropPattern.test(item.id)||!acceptedRarities.has(item.rarity)||seen.has(item.id))
   throw error('invalid-catalog');
  seen.add(item.id);
  if(armyOnly.has(item.id))continue;
  if(!drops.has(item.rarity))drops.set(item.rarity,[]);
  drops.get(item.rarity).push(item.id);
 }
 for(const kind of acceptedRarities)if(!drops.has(kind))throw error('incomplete-catalog');
 function draw(policy){
  let r=random(100);
  if(!Number.isInteger(r)||r<0||r>=100)throw error('invalid-random-result');
  for(const [rarity,weight] of Object.entries(policy.chances)){
   if(r<weight){
    const pool=drops.get(rarity);
    const index=random(pool.length);
    if(!Number.isInteger(index)||index<0||index>=pool.length)throw error('invalid-random-result');
    return pool[index];
   }
   r-=weight;
  }
  throw error('invalid-chest-policy');
 }
 return async function open(verified,input){
  const uid=verified?.uid;
  if(typeof uid!=='string'||!uidPattern.test(uid)||!verified?.firebase?.sign_in_provider||verified.firebase.sign_in_provider==='anonymous')
   throw error('registered-account-required');
  const op=input?.operation, chest=input?.chest;
  if(!input||typeof op!=='string'||!receiptPattern.test(op)||typeof chest!=='string'||!Object.hasOwn(chestPolicies,chest)||
     Object.keys(input).some(k=>k!=='operation'&&k!=='chest'))throw error('invalid-operation');
  const policy=chestPolicies[chest];
  return store.runAtomic(uid,op,(wallet,receipt)=>{
   if(!wallet||wallet.enabled!==true)throw error('pilot-not-enabled');
   if(receipt){
    if(receipt.chest!==chest)throw error('operation-mismatch');
    return {receipt};
   }
   const now=clock();
   if(!count(now)||!count(wallet.balance)||!count(wallet.nextOpenAt)||!wallet.cards||Array.isArray(wallet.cards)||typeof wallet.cards!=='object')
    throw error('invalid-wallet-state');
   if(wallet.nextOpenAt>now)throw error('wait-before-next');
   if(wallet.balance<policy.cost)throw error('insufficient-balance');
   const cardId=draw(policy);
   const owned=Object.hasOwn(wallet.cards,cardId)?wallet.cards[cardId]:0;
   if(!count(owned)||owned>=MAX_BALANCE)throw error('invalid-wallet-state');
   const balance=wallet.balance-policy.cost;
   return {
    next:{...wallet,balance,cards:{...wallet.cards,[cardId]:owned+1},nextOpenAt:now+COOLDOWN_MS},
    receipt:{operation:op,chest,cardId,paid:policy.cost,balance,count:owned+1,recordedAt:now}
   };
  });
 };
}
module.exports={makeChestAction,chestPolicies};
