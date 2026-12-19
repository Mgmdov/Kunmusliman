'use strict';
const {makeChestAction}=require('./chest.cjs');
const {makeWalletStore}=require('./firestore-store.cjs');
/** Receives initialized Firebase Admin services for the intended project, never public browser clients. */
function makeChestService({auth,db,catalog}){
 if(!auth?.verifyIdToken)throw new TypeError('Expected Firebase Admin Auth');
 const open=makeChestAction({store:makeWalletStore(db),catalog});
 return async (token,input)=>{
  if(typeof token!=='string'||!token)throw Object.assign(new Error('authentication-required'),{code:'authentication-required'});
  let verified;
  try {verified=await auth.verifyIdToken(token,true);}
  catch{throw Object.assign(new Error('authentication-required'),{code:'authentication-required'});}
  return open(verified,input);
 };
}
module.exports={makeChestService};
