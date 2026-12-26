'use strict';
// Closed-by-default login-triggered cutover for a separately reviewed existing
// account. No client input may select a UID, review, balance or backup.
const {createWalletEngine}=require('../engine.cjs'),{makeStore}=require('../firestore-store.cjs');
const fail=code=>{throw Object.assign(Error(code),{code});},uidOK=u=>typeof u==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(u),uint=n=>Number.isSafeInteger(n)&&n>=0;
const deferred=new Set(['migration-disabled','migration-review-required','migration-backup-invalid','migration-backup-source-changed','migration-scope-review-required','review-conflict','review-expired','treasury-review-required','migration-conflict']);
const validIntent=(intent,uid)=>intent&&Object.keys(intent).sort().join(',')==='ready,revision,uid'&&intent.uid===uid&&intent.revision===1&&typeof intent.ready==='boolean';
function makeExistingLoginMigration({db,auth,catalog,clock=Date.now,enabled=false}={}){
 if(!db?.getAll||!db?.runTransaction||!auth?.getUser||!Array.isArray(catalog)||typeof clock!=='function')throw TypeError('invalid-existing-login-migration');
 return Object.freeze({async execute(identity){
  if(enabled!==true)fail('migration-disabled');const uid=identity?.uid,provider=identity?.firebase?.sign_in_provider;if(!uidOK(uid)||!['password','google.com'].includes(provider))fail('registered-account-required');
  const r=c=>db.collection(c).doc(uid),runtime=db.collection('reward_runtime_v3').doc('wallet-production');
  async function current(){const [p,w,m,intent,approval,rt]=await db.getAll(r('users'),r('reward_wallets_v3'),r('reward_migrations_v3'),r('reward_migration_intent_v3'),r('reward_runtime_accounts_v3'),runtime);const profile=p.data(),wallet=w.data();if(!p.exists)fail('migration-review-required');
   if(w.exists||m.exists||profile.walletVersion===3){if(!w.exists||!m.exists||wallet.uid!==uid||wallet.version!==3||wallet.enabled!==true||!uint(wallet.revision)||profile.walletVersion!==3||profile.walletRevision!==wallet.revision||m.data()?.review?.uid!==uid)fail('migration-scope-review-required');return {status:'managed',walletRevision:wallet.revision};}
   if(![0,undefined].includes(profile.walletVersion))fail('migration-scope-review-required');
   if(!intent.exists)return {status:'legacy'};const it=intent.data(),policy=rt.data()?.migration;
   if(!validIntent(it,uid)||it.ready!==true||rt.data()?.enabled!==true||rt.data()?.revision!==1||policy?.enabled!==true||policy?.loginEnabled!==true||!approval.exists)return {status:'legacy-review-required'};
   return {status:'ready',approval:approval.data()};
  }
  const first=await current();if(first.status!=='ready')return first;
  let account;try{account=await auth.getUser(uid);}catch{fail('authentication-required');}
  const authCreatedAt=Date.parse(account?.metadata?.creationTime??''),now=clock();if(account?.uid!==uid||account.disabled!==false||!uint(authCreatedAt)||authCreatedAt>now||!account.providerData?.some(p=>p.providerId===provider))fail('authentication-required');
  const review=first.approval?.migrationReview;
  try{const store=makeStore(db,{migrationGate:{review,now,authCreatedAt,loginBackup:true}});const result=await createWalletEngine({store,catalog,clock:()=>now}).migrateReviewed(uid,review);return {status:'managed',walletRevision:result.snapshot.revision};}
  catch(e){if(!deferred.has(e?.code)&&e?.code!=='invalid-review')throw e;
   // Only a new authoritative read permits a legacy continuation. A racing
   // successful cutover instead returns managed and never restores a balance.
   const check=await current();return check.status==='managed'?check:{status:'legacy-review-required'};
  }
 }});
}
module.exports={makeExistingLoginMigration,validIntent};
