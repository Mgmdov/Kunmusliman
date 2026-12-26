'use strict';
// Local-only server candidate. Default off; protected global policy, explicit
// release wiring, and exact per-UID approval inside the transaction. Optional
// bounded automatic approval is allocated only with a clean verified new origin.
// Never imports or overwrites a legacy user.
const {createHash}=require('node:crypto');
const {buildServerFreshPlan,buildOrdinaryFreshPlan,validOriginMetadata,validateOpeningAnchor,validOrdinaryOriginMetadata,validateOrdinaryOpeningAnchor,realUid}=require('../fresh-origin-core.cjs');
const fail=code=>{throw Object.assign(Error(code),{code});},uint=n=>Number.isSafeInteger(n)&&n>=0,reviewId=s=>typeof s==='string'&&/^review-[A-Za-z0-9_-]{1,60}$/.test(s);
const allowedProviders=new Set(['password','google.com']);
function reviewFreshAccount({identity,account,runtime,approval,now}){
 const uid=identity?.uid,provider=identity?.firebase?.sign_in_provider,policy=runtime?.freshAccounts;
 if(!uint(now)||runtime?.enabled!==true||runtime.revision!==1||policy?.enabled!==true||!uint(policy.afterAt)||policy.afterAt>now||!reviewId(policy.reviewId))fail('fresh-provisioning-disabled');
 const authCreatedAt=Date.parse(account?.metadata?.creationTime??'');
 const ordinary=approval?.originKind==='fresh-ordinary-v1';
 if((ordinary&&(provider!=='password'||policy.allowUnverifiedOrdinary!==true))||(!ordinary&&approval?.originKind!==undefined))fail('fresh-account-review-required');
 if(!realUid(uid)||!allowedProviders.has(provider)||account?.uid!==uid||account.disabled!==false||(!ordinary&&account.emailVerified!==true)||!Array.isArray(account.providerData)||!account.providerData.some(p=>p?.providerId===provider)||!uint(authCreatedAt)||authCreatedAt<policy.afterAt||authCreatedAt>now)fail('fresh-account-review-required');
 if(approval?.uid!==uid||approval.approved!==true||approval.revision!==1||approval.fresh!==true||approval.reviewId!==policy.reviewId||approval.authCreatedAt!==authCreatedAt||!uint(approval.approvedAt)||approval.approvedAt<authCreatedAt||approval.approvedAt>now)fail('fresh-account-review-required');
 return {uid,authCreatedAt,cutoffAt:policy.afterAt,rolloutReview:policy.reviewId,...(ordinary?{ordinary:true}:{})};
}
// A protected rollout may allocate a bounded fresh account approval. Existing
// approval documents (including explicit denials) are never replaced.
function resolveFreshApproval({identity,account,runtime,approval,now}){
 if(approval!==undefined){reviewFreshAccount({identity,account,runtime,approval,now});return {approval,create:false};}
 const policy=runtime?.freshAccounts;
 if(runtime?.enabled!==true||runtime.revision!==1||policy?.enabled!==true)fail('fresh-provisioning-disabled');
 if(policy.automatic!==true)fail('fresh-account-review-required');
 const uid=identity?.uid,authCreatedAt=Date.parse(account?.metadata?.creationTime??'');
 const derived={uid,approved:true,revision:1,fresh:true,reviewId:policy.reviewId,authCreatedAt,approvedAt:now};
 if(account?.emailVerified!==true&&policy.allowUnverifiedOrdinary===true&&identity?.firebase?.sign_in_provider==='password')derived.originKind='fresh-ordinary-v1';
 reviewFreshAccount({identity,account,runtime,approval:derived,now});
 if(!uint(policy.autoLimit)||!uint(policy.autoAllocated)||policy.autoLimit===0||policy.autoAllocated>=policy.autoLimit)fail('fresh-capacity');
 return {approval:derived,create:true};
}
function compatibilityLegacyDecision({identity,account,policy,now,error}){
 if(policy?.compatibilityPilot!==true||policy.allowLegacyAfterCapacity!==true)return false;
 const uid=identity?.uid,provider=identity?.firebase?.sign_in_provider,created=Date.parse(account?.metadata?.creationTime??'');
 if(!realUid(uid)||!allowedProviders.has(provider)||account?.uid!==uid||account.disabled!==false||!account.providerData?.some(p=>p.providerId===provider)||!uint(created)||!uint(now)||created>now||!uint(policy.afterAt)||policy.afterAt>now)return false;
 return (error?.code==='fresh-capacity'&&uint(policy.autoLimit)&&policy.autoLimit>0&&uint(policy.autoAllocated)&&policy.autoAllocated>=policy.autoLimit)||(error?.code==='fresh-account-review-required'&&created<policy.afterAt);
}
const records=['users','reward_wallets_v3','reward_migrations_v3','reward_fresh_origins_v3','reward_fresh_lineage_v3','reward_wallets_v2','reward_migration_rehearsal','leaderboard','admin_roles','admin_directory','admin_reward_wallets','kun_secret_art_access_v1','kun_limited_verified_cards_v1','kun_limited_puzzle_private_v1','kun_limited_claims_v1','kun_limited_eligibility_v1','kun_limited_nr_claims_v1','kun_limited_nr_medallion_v1','kun_limited_nr_p24_evidence_v1','kun_limited_nr_eligibility_v1','reward_gold_progress_v3','reward_account_deletions_v3'];
function makeServerFreshProvisioner({db,auth,catalog,clock=Date.now,enabled=false,automaticEnabled=false,automaticAccountCap=null}={}){
 if(!db?.runTransaction||!auth?.getUser||!Array.isArray(catalog)||typeof clock!=='function'||automaticAccountCap!==null&&(!uint(automaticAccountCap)||automaticAccountCap===0))throw TypeError('invalid-fresh-provisioner');
 const capPolicy=policy=>{if(automaticAccountCap!==null&&policy?.automatic===true&&(!uint(policy.autoLimit)||!uint(policy.autoAllocated)||policy.autoLimit>automaticAccountCap||policy.autoAllocated>automaticAccountCap))fail('fresh-provisioning-disabled');};
 return Object.freeze({async disposition(identity){
  if(enabled!==true)fail('fresh-provisioning-disabled');const uid=identity?.uid;if(!realUid(uid)||!allowedProviders.has(identity?.firebase?.sign_in_provider))fail('fresh-account-review-required');
  const ref=(c,id)=>db.collection(c).doc(id),lock=ref('reward_account_deletion_locks_v3',createHash('sha256').update(uid).digest('hex'));
  const [runtime,approval,p,w,m,o,j,l,legacy]=await db.getAll(ref('reward_runtime_v3','wallet-production'),ref('reward_runtime_accounts_v3',uid),ref('users',uid),ref('reward_wallets_v3',uid),ref('reward_migrations_v3',uid),ref('reward_fresh_origins_v3',uid),ref('reward_account_deletions_v3',uid),lock,ref('reward_wallets_v2',uid));
  if(j.exists||l.exists)fail('fresh-origin-conflict');const r=runtime.data(),policy=r?.freshAccounts;if(r?.enabled!==true||r.revision!==1||policy?.enabled!==true||!reviewId(policy.reviewId))fail('fresh-provisioning-disabled');
  capPolicy(policy);if(p.exists)return {status:'profile-exists',uid};if(w.exists||m.exists||o.exists||legacy.exists)fail('fresh-origin-conflict');
  if(approval.exists){const a=approval.data();if(a.uid!==uid||a.revision!==1||a.approved!==true||a.fresh!==true||a.reviewId!==policy.reviewId)fail('fresh-account-review-required');return {status:'managed',uid};}
  if(policy.automatic===true){if(automaticEnabled!==true)fail('fresh-account-review-required');let account;try{account=await auth.getUser(uid);}catch{fail('fresh-account-review-required');}const now=clock();try{resolveFreshApproval({identity,account,runtime:r,approval:undefined,now});}catch(error){if(compatibilityLegacyDecision({identity,account,policy,now,error}))return {status:'legacy',uid};throw error;}return {status:'managed',uid};}
  // During a narrowly authorized pilot, unapproved new registrants still get
  // the existing ordinary profile. This is not a managed/certified origin.
  // Never infer permission on API error or on any existing approval document.
  if(policy.allowLegacyUnapproved!==true)fail('fresh-account-review-required');return {status:'legacy',uid};
 },async initialize(identity){
  if(enabled!==true)fail('fresh-provisioning-disabled');
  const uid=identity?.uid;if(!realUid(uid)||!allowedProviders.has(identity?.firebase?.sign_in_provider))fail('fresh-account-review-required');
  let account;try{account=await auth.getUser(uid);}catch{fail('fresh-account-review-required');}
  // Only the existing admin-only SHA-256 index is written; never store the
  // raw email or expose the address in the public profile or response.
  if(typeof account?.email!=='string'||account.email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account.email))fail('fresh-account-review-required');
  const emailHash=createHash('sha256').update(account.email.toLowerCase(),'utf8').digest('hex');
  const now=clock(),ref=(col,id)=>db.collection(col).doc(id),runtime=ref('reward_runtime_v3','wallet-production'),approval=ref('reward_runtime_accounts_v3',uid),refs=records.map(c=>ref(c,uid)),emailIndex=ref('admin_email_index',emailHash),deletionLock=ref('reward_account_deletion_locks_v3',createHash('sha256').update(uid).digest('hex'));
  return db.runTransaction(async tx=>{
   // Re-check the rollout and exact per-account approval in every retry.
   const [runtimeDoc,approvalDoc,indexDoc,lockDoc,...docs]=await tx.getAll(runtime,approval,emailIndex,deletionLock,...refs);if(lockDoc.exists)fail('fresh-origin-conflict');
   if(!approvalDoc.exists&&automaticEnabled!==true)fail('fresh-account-review-required');
   const current=runtimeDoc.data();capPolicy(current?.freshAccounts);const resolved=resolveFreshApproval({identity,account,runtime:current,approval:approvalDoc.exists?approvalDoc.data():undefined,now});
   const reviewed=reviewFreshAccount({identity,account,runtime:current,approval:resolved.approval,now});
   const [profile,wallet,migration,origin]=docs;
   if([profile,wallet,migration,origin].every(d=>d.exists)){
    if(resolved.create)fail('fresh-origin-conflict');
    const w=wallet.data(),o=origin.data(),m=migration.data(),p=profile.data();
    if(o.kind===(reviewed.ordinary?'fresh-ordinary-v1':'fresh-server-v1')&&o.authCreatedAt===reviewed.authCreatedAt&&o.cutoffAt===reviewed.cutoffAt&&o.rolloutReview===reviewed.rolloutReview&&(reviewed.ordinary?validOrdinaryOriginMetadata:validOriginMetadata)(o,uid,w.cutoverAt)&&w.uid===uid&&w.version===3&&w.enabled===true&&uint(w.revision)&&p.walletVersion===3&&p.walletRevision===w.revision&&m.review?.uid===uid&&m.review?.reviewId===reviewed.rolloutReview&&m.openingBalance===0&&m.openingRevision===0&&m.at===o.createdAt&&(w.revision!==0||(reviewed.ordinary?validateOrdinaryOpeningAnchor:validateOpeningAnchor)(o,w)))return {status:'already-initialized',walletRevision:w.revision};
    fail('fresh-origin-conflict');
   }
   if(indexDoc.exists||docs.some(d=>d.exists))fail('fresh-origin-conflict');
   // Detect orphan histories even when their parent document was deleted and
   // directly linked historical data. These are bounded existence checks.
   const queries=[
    refs[0].collection('friends').limit(1),refs[0].collection('friend_requests').limit(1),
    refs[1].collection('receipts').limit(1),refs[1].collection('proofs').limit(1),
    refs[4].collection('events').limit(1),refs[5].collection('receipts').limit(1),
    db.collection('admin_reward_log').where('uid','==',uid).limit(1),
    db.collection('khatm_rooms').where('memberOrder','array-contains',uid).limit(1),
    db.collection('khatm_groups').where('memberOrder','array-contains',uid).limit(1),
    db.collection('reward_group_completions_v3').where('eligible','array-contains',uid).limit(1),
    ref('reward_fasting_pins_v3',uid).collection('days').limit(1),ref('reward_secret_art_entitlements_v3',uid).collection('cards').limit(1)
   ];
   for(const q of queries)if(!(await tx.get(q)).empty)fail('fresh-origin-conflict');
   const {ordinary,...opening}=reviewed;
   const p=await (ordinary?buildOrdinaryFreshPlan:buildServerFreshPlan)({...opening,catalog,now});
   if(resolved.create){tx.create(approval,resolved.approval);tx.update(runtime,{'freshAccounts.autoAllocated':current.freshAccounts.autoAllocated+1});}
   tx.create(refs[0],p.profile);tx.create(refs[1],p.wallet);tx.create(refs[2],p.migration);tx.create(refs[3],p.origin);
   // An unverified password signup must not reserve someone else's email index.
   if(!ordinary){const stamp=require('@google-cloud/firestore').FieldValue.serverTimestamp();
    tx.create(ref('admin_directory',uid),{name:'Пользователь',hash:emailHash,updatedAt:stamp});tx.create(emailIndex,{uid,updatedAt:stamp});}
   return {status:'initialized',walletRevision:0};
  });
 }});
}
module.exports={makeServerFreshProvisioner,reviewFreshAccount,resolveFreshApproval};
