'use strict';
// Trusted-server integration only. Never copy user-editable profile or localStorage into verifiedCards.
const fs=require('node:fs'),path=require('node:path');
const {isComplete}=require('./puzzle.cjs');
const text=fs.readFileSync(path.join(__dirname,'../js/modules/collection-illustrations.js'),'utf8');
const map=JSON.parse(text.match(/Object\.freeze\((\{[^\n]*\})\);/)[1]);
const REQUIRED=Object.freeze(Object.keys(map).filter(id=>!/^ee_/.test(id)&&!['p24','muhammad','prophet_story'].includes(id)).sort());
if(REQUIRED.length!==493||new Set(REQUIRED).size!==493)throw Error('catalog revision requires review');
function qualifiedFromVerifiedCards(cards){
 return !!cards&&typeof cards==='object'&&!Array.isArray(cards)&&REQUIRED.every(id=>Object.hasOwn(cards,id)&&cards[id]===true);
}
async function certifyFromVerifiedLedger(db,uid){
 if(!db?.runTransaction||typeof uid!=='string'||!uid||uid.includes('/'))throw Error('invalid account');
 const ledger=db.collection('kun_limited_verified_cards_v1').doc(uid),config=db.collection('kun_limited_config_v1').doc('first'),proof=db.collection('kun_limited_eligibility_v1').doc(uid),puzzle=db.collection('kun_limited_puzzle_private_v1').doc(uid);
 return db.runTransaction(async tx=>{
  const [rec,cfg,challenge]=await Promise.all([tx.get(ledger),tx.get(config),tx.get(puzzle)]);
  if(!rec.exists||!cfg.exists||!challenge.exists||!Number.isInteger(cfg.data().revision)||!isComplete(challenge.data(),REQUIRED))return false;
  const r=rec.data();if(r.source!=='server-earned-cards-v1'||!qualifiedFromVerifiedCards(r.cards))return false;
  tx.set(proof,{qualified:true,revision:cfg.data().revision});return true;
 });
}
module.exports={REQUIRED,qualifiedFromVerifiedCards,certifyFromVerifiedLedger};
