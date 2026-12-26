'use strict';
// Trusted-server integration only. Never copy user-editable profile or localStorage into verifiedCards.
const {isComplete}=require('./puzzle.cjs');
const {REQUIRED,REVISION,DIGEST,RETIRED}=require('./catalog.cjs');
function qualifiedFromVerifiedCards(cards){
 return !!cards&&typeof cards==='object'&&!Array.isArray(cards)&&REQUIRED.every(id=>Object.hasOwn(cards,id)&&cards[id]===true);
}
async function certifyFromVerifiedLedger(db,uid){
 if(!db?.runTransaction||typeof uid!=='string'||!uid||uid.includes('/'))throw Error('invalid account');
 const ledger=db.collection('kun_limited_verified_cards_v1').doc(uid),config=db.collection('kun_limited_config_v1').doc('first'),proof=db.collection('kun_limited_eligibility_v1').doc(uid),puzzle=db.collection('kun_limited_puzzle_private_v1').doc(uid);
 return db.runTransaction(async tx=>{
  const [rec,cfg,challenge]=await Promise.all([tx.get(ledger),tx.get(config),tx.get(puzzle)]);
  if(!rec.exists||!cfg.exists||!challenge.exists||cfg.data().revision!==REVISION||cfg.data().catalogDigest!==DIGEST||challenge.data().uid!==uid||!isComplete(challenge.data(),REQUIRED))return false;
  const r=rec.data();if(r.source!=='server-earned-cards-v2'||r.uid!==uid||r.revision!==REVISION||r.catalogDigest!==DIGEST||!qualifiedFromVerifiedCards(r.cards))return false;
  tx.set(proof,{qualified:true,revision:REVISION,catalogDigest:DIGEST});return true;
 });
}
module.exports={REQUIRED,REVISION,DIGEST,RETIRED,qualifiedFromVerifiedCards,certifyFromVerifiedLedger};
