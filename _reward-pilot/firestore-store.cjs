'use strict';
const walletCollection='reward_wallets_v2';
function makeWalletStore(db){
 if(!db?.runTransaction||!db?.collection)throw new TypeError('Expected server Firestore client');
 return Object.freeze({runAtomic(uid,operation,apply){
  const wallet=db.collection(walletCollection).doc(uid);
  const receipt=wallet.collection('receipts').doc(operation);
  return db.runTransaction(async tx=>{
   const w=await tx.get(wallet);
   const r=await tx.get(receipt);
   const result=await apply(w.exists?w.data():null,r.exists?r.data():null);
   if(result.next){
    tx.set(wallet,result.next);
    tx.create(receipt,result.receipt);
   }
   return result.receipt;
  });
 }});
}
module.exports={makeWalletStore};
