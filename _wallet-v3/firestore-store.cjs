'use strict';
// Admin-only transaction adapter. Reads precede all writes; Firebase retries
// conflicts. No external callbacks, network sends or notifications inside a txn.
// Direct Firestore constructor uses this exact SDK version; sentinel/FieldPath types must come from it.
const G=require('./group-state.cjs'),{advanceAudit}=require('./gold-transition-audit.cjs'),{createHash}=require('node:crypto'),{FieldPath}=require('@google-cloud/firestore');
const {evidenceFromTransition,ID:P24_RECEIPT_ID}=require('./p24-nr-transition-evidence.cjs');
const fail=code=>{throw Object.assign(Error(code),{code});};
function makeStore(db,{migrationGate=null,runtimeGate=false}={}){
 if(!db?.runTransaction||!db?.collection)throw new TypeError('Expected Admin Firestore');
 const ref=uid=>db.collection('reward_wallets_v3').doc(uid),profile=uid=>db.collection('users').doc(uid),gifts=uid=>db.collection('admin_reward_wallets').doc(uid),migration=uid=>db.collection('reward_migrations_v3').doc(uid);
 const data=d=>d?.exists?d.data():null;
 // A production write rechecks approval in the very transaction that commits the
 // wallet. Route-level checks alone cannot stop an in-flight transition.
 const productionRefs=uid=>runtimeGate===true?[db.collection('reward_runtime_v3').doc('wallet-production'),db.collection('reward_runtime_accounts_v3').doc(uid)]:[];
 function assertRuntime(uid,docs){if(runtimeGate!==true)return;const [r,a]=docs.map(data);if(r?.enabled!==true||r.revision!==1||a?.uid!==uid||a.approved!==true||a.revision!==1)fail('wallet-not-enabled');}
 const pinRef=(uid,day)=>{if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))fail('fasting-schedule-required');return db.collection('reward_fasting_pins_v3').doc(uid).collection('days').doc(day);};
 function groupRefs(g){
  if(!g||!['khatm_rooms','khatm_groups'].includes(g.collection)||typeof g.code!=='string'||!/^\d{6}$/.test(g.code))fail('invalid-operation');
  return [db.collection(g.collection).doc(g.code),db.collection(g.collection==='khatm_rooms'?'khatm_groups':'khatm_rooms').doc(g.code),db.collection('reward_group_completions_v3').doc(g.code),db.collection('reward_group_migrations_v3').doc(g.code)];
 }
 return Object.freeze({
  async read(uid){return data(await ref(uid).get());},
  async readFastingPin(uid,day){return data(await pinRef(uid,day).get());},
  async publishRanking(uid,hidden,build){
   const publicRef=db.collection('leaderboard').doc(uid),{unchanged}=require('./ranking-projection.cjs'),{FieldValue}=require('@google-cloud/firestore');
   return db.runTransaction(async tx=>{const [w,p,l,...gate]=await tx.getAll(ref(uid),profile(uid),publicRef,...productionRefs(uid));assertRuntime(uid,gate);if(!w.exists||!p.exists)fail('ranking-review-required');const current=data(w),pr=data(p),summary=build(current,pr);const changed=!unchanged(data(l),summary);if(hidden!==undefined&&pr.hideFromLeaderboard!==hidden)tx.update(profile(uid),{hideFromLeaderboard:hidden});if(changed)tx.set(publicRef,{...summary,ts:FieldValue.serverTimestamp()});return {wallet:current,ranking:summary,changed,hidden:summary.hidden};});
  },
  async rewardHistory(uid,w,cursor){
   const max=w.revision,limit=30;if(cursor!==null&&(!Number.isSafeInteger(cursor)||cursor<1||cursor>max))fail('invalid-operation');
   let q=ref(uid).collection('receipts').orderBy('revision','desc').limit(limit+1);q=cursor===null?q.startAt(max):q.startAfter(cursor);
   const rows=(await q.get()).docs.map(d=>d.data());return require('./reward-history.cjs').presentPage(rows,{limit,hasMore:rows.length>limit,upper:cursor===null?max:cursor-1});
  },
  async pendingGroups(uid,w,cursor,now){
   // Paged private discovery, never exposes another participant. The claim transaction
   // remains authoritative on any race with this read-only list.
   let q=db.collection('reward_group_completions_v3').where('eligible','array-contains',uid).orderBy(FieldPath.documentId()).limit(20);
   if(cursor)q=q.startAfter(cursor);
   const docs=(await q.get()).docs,eligible=docs.filter(d=>{const x=d.data();return /^\d{6}$/.test(d.id)&&x.code===d.id&&['khatm_rooms','khatm_groups'].includes(x.collection)&&x.total===604&&Number.isSafeInteger(x.completedAt)&&x.completedAt>=w.cutoverAt&&x.completedAt<=now;});
   const keys=eligible.map(d=>createHash('sha256').update('group:done:'+d.id).digest('hex'));
   const reads=keys.length?await db.getAll(...keys.map(k=>ref(uid).collection('receipts').doc(k))):[];
   const groupRewards=eligible.filter((d,i)=>!reads[i].exists&&!w.legacyClaims.includes(keys[i])).map(d=>({code:d.id,collection:d.data().collection,completedAt:d.data().completedAt}));
   return {groupRewards,nextCursor:docs.length===20?docs.at(-1).id:null};
  },
  migrate(uid,fn){return db.runTransaction(async tx=>{const publicRef=db.collection('leaderboard').doc(uid),gateRefs=migrationGate?[db.collection('reward_runtime_v3').doc('wallet-production'),db.collection('reward_runtime_accounts_v3').doc(uid)]:[],[w,p,m,g,l,runtime,approval]=await tx.getAll(ref(uid),profile(uid),migration(uid),gifts(uid),publicRef,...gateRefs);
   let source=data(p),seed=migrationGate?.ownerSeed,loginIntent=null;
   if(migrationGate?.loginBackup===true){
    const approved=data(approval),archiveId=approved?.migrationBackup?.archiveSha256;if(typeof archiveId!=='string'||!/^[a-f0-9]{64}$/.test(archiveId))fail('migration-backup-invalid');
    const backupRef=db.collection('reward_migration_backups_v3').doc(uid).collection('archives').doc(archiveId),intentRef=db.collection('reward_migration_intent_v3').doc(uid),roleRef=db.collection('admin_roles').doc(uid),originRef=db.collection('reward_fresh_origins_v3').doc(uid),lineageRef=db.collection('reward_fresh_lineage_v3').doc(uid),legacyWalletRef=db.collection('reward_wallets_v2').doc(uid),deletionRef=db.collection('reward_account_deletions_v3').doc(uid),lockRef=db.collection('reward_account_deletion_locks_v3').doc(createHash('sha256').update(uid).digest('hex'));
    const [backup,intent,role,origin,lineage,legacyWallet,deletion,lock]=await tx.getAll(backupRef,intentRef,roleRef,originRef,lineageRef,legacyWalletRef,deletionRef,lockRef);
    const already=w.exists&&m.exists,policy=data(runtime)?.migration;
    if(seed||policy?.loginEnabled!==true||!backup.exists||!intent.exists||!require('./production-candidate/existing-login-migration.cjs').validIntent(intent.data(),uid)||(!already&&intent.data().ready!==true)||!approved?.migrationBackup||approved.migrationApprovedAt<approved.migrationBackup.verifiedAt||origin.exists||lineage.exists||legacyWallet.exists||deletion.exists||lock.exists||(!already&&(w.exists||m.exists||!p.exists||![0,undefined].includes(source.walletVersion))))fail('migration-scope-review-required');
    require('./production-candidate/existing-login-backup.cjs').assertBackupForCutover({archive:data(backup),approval:approved,uid,review:migrationGate.review,authCreatedAt:migrationGate.authCreatedAt,source:{profile:data(p),gift:data(g),leaderboard:data(l),role:data(role)},now:migrationGate.now,alreadyManaged:already});
    if(!already){
      const queries=[db.collection('khatm_rooms').where('memberOrder','array-contains',uid).limit(1),db.collection('khatm_groups').where('memberOrder','array-contains',uid).limit(1),db.collection('reward_group_completions_v3').where('eligible','array-contains',uid).limit(1),ref(uid).collection('receipts').limit(1),ref(uid).collection('proofs').limit(1),lineageRef.collection('events').limit(1)];
      for(const q of queries)if(!(await tx.get(q)).empty)fail('migration-scope-review-required');
      loginIntent=intentRef;
    }
   }
   if(migrationGate){
    if(seed){
      const cutover=require('./production-candidate/owner-cutover.cjs'),role=await tx.get(db.collection('admin_roles').doc(uid));
      cutover.assertSeed({uid,seed,source:{profile:data(p),gift:data(g),leaderboard:data(l),role:data(role)},exists:[w,m,runtime,approval].map(x=>x.exists)});
      await cutover.ensureNoGroups(db,uid,tx);
    }
    const approved=seed?seed.approval:data(approval);require('./production-candidate/migration-policy.cjs').assertReviewedMigration({uid,review:migrationGate.review,now:migrationGate.now,authCreatedAt:migrationGate.authCreatedAt,runtime:seed?seed.runtime:data(runtime),approval:approved});
    if(!w.exists&&!m.exists&&approved.migrationLegacyProgressReview!==undefined){
     if(approved.migrationLegacyProgressReview?.reviewedAt!==migrationGate.review.reviewedAt)fail('review-conflict');
     try{source=require('./production-candidate/legacy-progress-review.cjs').applyLegacyProgressReview(source,approved.migrationLegacyProgressReview);}catch{fail('review-conflict');}
    }
    if(!w.exists&&!m.exists&&approved.migrationTreasuryReview!==undefined){
     if(approved.migrationTreasuryReview?.reviewedAt!==migrationGate.review.reviewedAt)fail('review-conflict');
     try{source=require('./production-candidate/treasury-opening-review.cjs').applyTreasuryReview(source,approved.migrationTreasuryReview);}catch{fail('review-conflict');}
    }
   }
   const plan=fn({wallet:data(w),profile:source,migration:data(m),gift:data(g)});if(migrationGate&&plan.next&&!plan.next.treasury)fail('treasury-review-required');if(seed&&!plan.next)fail('owner-cutover-already-or-blocked');if(plan.next){if(!p.exists)throw Error('missing-profile');if(seed){tx.create(gateRefs[0],seed.runtime);tx.create(gateRefs[1],seed.approval);}tx.create(ref(uid),plan.next);tx.create(migration(uid),plan.migration);tx.update(profile(uid),plan.mirror);if(loginIntent)tx.update(loginIntent,{ready:false});if(l.exists){const summary=require('./ranking-projection.cjs').projectRanking(uid,plan.next,{...data(p),...plan.mirror});tx.set(publicRef,{...summary,ts:require('@google-cloud/firestore').FieldValue.serverTimestamp()});}}return plan.result;});},
  run(uid,id,proofId,fn,groupSpec=null,fastingSpec=null,operation=null){
   const receipt=ref(uid).collection('receipts').doc(id),proof=ref(uid).collection('proofs').doc(proofId||'unused'),groupReads=groupSpec?groupRefs(groupSpec):[];
   return db.runTransaction(async tx=>{
    const originRef=db.collection('reward_fresh_origins_v3').doc(uid),lineageRef=db.collection('reward_fresh_lineage_v3').doc(uid);
    // Read P24 evidence in the same initial read set, before a competing
    // transaction can acquire an independent document lock. No extra reads
    // for other reward commands and no evidence write outside this transaction.
    const nrRef=id===P24_RECEIPT_ID?db.collection('kun_limited_nr_p24_evidence_v1').doc(uid):null;
    const fastingRef=fastingSpec?pinRef(uid,fastingSpec.day):null;
    // A strict parsed command supplies its internal kind. Only gift sync ever
    // consumes the gift document and only a proof-bearing command uses a proof.
    // Preserve fixture/unknown-call behavior; no untrusted parameter selects reads.
    const giftRef=runtimeGate!==true||!operation||operation.kind==='syncGift'?gifts(uid):null;
    const proofRef=runtimeGate!==true||!operation||proofId?proof:null;
    const main=[ref(uid),profile(uid),receipt,originRef,lineageRef];
    const gateRefs=productionRefs(uid),allRefs=[...main,...(giftRef?[giftRef]:[]),...(proofRef?[proofRef]:[]),...groupReads,...(fastingRef?[fastingRef]:[]),...(nrRef?[nrRef]:[]),...gateRefs];
    const docs=await tx.getAll(...allRefs),byPath=new Map(docs.map(d=>[d.ref.path,d])),get=ref=>ref?byPath.get(ref.path):null;
    if(gateRefs.length)assertRuntime(uid,gateRefs.map(get));
    const [w,p,r,origin,head]=main.map(get),g=get(giftRef),e=get(proofRef),[room,other,completed,groupMigration]=groupReads.map(get);
    const nrExisting=nrRef?data(get(nrRef)):null;
    // All reads occur before the accepted reward and pin are written. A race
    // choosing a different city is rejected; an existing same-city pin remains
    // immutable even if a provider later corrects its calendar.
    const fastingDoc=get(fastingRef);
    const fastingPin=fastingRef?(data(fastingDoc)??fastingSpec.evidence):null;
    if(fastingPin){if(fastingPin.city!==fastingSpec.city)fail('fasting-city-conflict');require('./fasting-clock.cjs').afterMaghrib(fastingPin,fastingSpec.now,fastingSpec.city,fastingSpec.day);}
    const plan=fn({wallet:data(w),profile:data(p),receipt:data(r),gift:data(g),proof:data(e),fastingPin,...(groupSpec?{group:data(room),otherGroup:data(other),groupCompletion:data(completed),groupMigration:data(groupMigration)}:{})});
    if(plan.next){
     if(!p.exists)throw Error('missing-profile');
     // Fresh test accounts have a private immutable anchor. Audit in the SAME
     // transaction, before writes; a missing/tampered chain rejects progression.
     const previousEvent=origin.exists&&head.exists&&Number.isSafeInteger(w.data()?.revision)&&w.data().revision>0
       ?data(await tx.get(lineageRef.collection('events').doc(String(w.data().revision)))):null;
     let giftEvidence=null;
     if(origin.exists&&plan.receipt?.kind==='syncGift'){
      const grantRows=(await tx.get(db.collection('admin_reward_log').where('uid','==',uid).limit(201))).docs.map(d=>({id:d.id,data:d.data()}));
      giftEvidence=require('./gift-provenance.cjs').verifyGiftAggregate(uid,data(g),grantRows);
     }
     const groupEvidence=origin.exists&&groupSpec?{group:data(room),otherGroup:data(other),completion:data(completed),migration:data(groupMigration),nextGroup:plan.groupNext??null,nextCompletion:plan.completionNext??null}:null;
     const audit=advanceAudit({uid,origin:data(origin),head:data(head),previousEvent,prior:data(w),next:plan.next,receipt:plan.receipt,giftEvidence,groupEvidence,fastingEvidence:fastingPin});
     const progressRef=origin.exists&&origin.data().kind==='fresh-server-v1'?db.collection('reward_gold_progress_v3').doc(uid):null;
     const progressDoc=progressRef?await tx.get(progressRef):null;
     const goldProgress=progressRef?require('./gold-server-progress.cjs').advanceGoldProgress({uid,origin:data(origin),prior:data(w),next:plan.next,priorHead:data(head),existing:data(progressDoc),audit}):null;
     // New P24 qualification is written atomically with the accepted wallet
     // receipt. No new NR claim or prior legacy entitlement is touched here.
     if(plan.receipt?.kind==='claimSecretRitual'&&!nrRef)fail('invalid-operation');
     const nrProof=nrRef?evidenceFromTransition({uid,prior:data(w),next:plan.next,receipt:plan.receipt,existing:nrExisting}):null;
     const art=require('./secret-art-entitlement.cjs'),artRows=art.entitlementsFromTransition({uid,prior:data(w),next:plan.next,receipt:plan.receipt});
     const artRefs=artRows.map(row=>db.collection('reward_secret_art_entitlements_v3').doc(uid).collection('cards').doc(row.cardId));
     const artDocs=artRefs.length?await tx.getAll(...artRefs):[];
     for(let i=0;i<artDocs.length;i++)if(artDocs[i].exists&&!art.validEntitlement(artDocs[i].data(),uid,artRows[i].cardId))fail('secret-art-evidence-invalid');

     tx.set(ref(uid),plan.next);tx.create(receipt,plan.receipt);tx.update(profile(uid),plan.mirror);
     if(nrProof)tx.create(nrRef,nrProof);
     for(let i=0;i<artRows.length;i++)if(!artDocs[i].exists)tx.create(artRefs[i],artRows[i]);
     if(fastingRef&&!fastingDoc.exists){if(!fastingPin||plan.receipt?.kind!=='fastingCommand')fail('fasting-schedule-required');tx.create(fastingRef,fastingPin);}
     if(goldProgress){if(progressDoc.exists)tx.set(progressRef,goldProgress);else tx.create(progressRef,goldProgress);}
     if(audit){if(head.exists)tx.set(lineageRef,audit.head);else tx.create(lineageRef,audit.head);tx.create(lineageRef.collection('events').doc(String(audit.event.revision)),audit.event);}
     if(plan.groupNext){if(!groupSpec)fail('invalid-operation');if(room.exists)tx.set(groupReads[0],plan.groupNext);else tx.create(groupReads[0],plan.groupNext);}
     if(plan.completionNext){if(!groupSpec||!plan.groupNext)fail('invalid-operation');tx.create(groupReads[2],plan.completionNext);}
    }return plan.result;
   });
  },
  async reviewGroup(groupSpec,reviewId,now){
   const [r,o,c,m]=await Promise.all(groupRefs(groupSpec).map(x=>x.get()));
   if(!r.exists||o.exists||c.exists||m.exists)fail('group-review-required');
   if(typeof reviewId!=='string'||!/^review-[A-Za-z0-9_-]{1,60}$/.test(reviewId))fail('invalid-review');
   const {fingerprint}=G.reviewOpening(r.data(),now);return {...groupSpec,reviewId,reviewedAt:now,fingerprint};
  },
  migrateGroup(approved,now){
   if(!approved||Object.keys(approved).sort().join(',')!==['collection','code','reviewId','reviewedAt','fingerprint'].sort().join(',')||typeof approved.reviewId!=='string'||!/^review-[A-Za-z0-9_-]{1,60}$/.test(approved.reviewId)||typeof approved.fingerprint!=='string'||!/^[a-f0-9]{64}$/.test(approved.fingerprint))fail('invalid-review');
   if(!Number.isSafeInteger(approved.reviewedAt)||approved.reviewedAt>now||now-approved.reviewedAt>86400000)fail('review-expired');
   const refs=groupRefs(approved);
   return db.runTransaction(async tx=>{
    const [r,o,c,m]=await tx.getAll(...refs);
    if(m.exists){const old=m.data().review;if(r.exists&&r.data().managedVersion===3&&old.fingerprint===approved.fingerprint&&old.reviewId===approved.reviewId&&old.reviewedAt===approved.reviewedAt&&old.collection===approved.collection&&old.code===approved.code)return {status:'already-migrated',groupVersion:r.data().groupVersion};fail('group-review-required');}
    if(!r.exists||o.exists||c.exists)fail('group-review-required');
    const next=G.reviewOpening(r.data(),now);if(next.fingerprint!==approved.fingerprint)fail('review-conflict');
    tx.set(refs[0],next.group);tx.create(refs[3],{review:approved,at:now,openingStatus:next.group.status,openingTotal:G.total(next.group)});
    // Legacy completed groups never automatically mint a fresh award: old claims may be pruned.
    return {status:'migrated',groupVersion:0};
   });
  }
 });
}
module.exports={makeStore};
