'use strict';
// Closed candidate; no migration or administrative operations reachable.
const {makeHttp}=require('../http.cjs');
const {createHash}=require('node:crypto');
const ORIGIN='https://mgmdov.github.io',PATH='/api/wallet';
// Explicit reviewed command surface; never accept generic proofs, legacy raw
// quiz answers, migration, grants, certificate issuance, or destructive admin
// operations. Fasting requires server-fetched, transaction-pinned Maghrib.
const KINDS=new Set([
 'snapshot','listWalletHistory','publishRanking','dhikrCommand','claimSecretRitual',
 'startQuizRound','answerQuizRound','completeQuizRound','abandonQuizRound',
 'attestQuranCoverage','khatmCommand','attestAzkarItems','setName','fastingCommand',
 'openChest','sellDuplicate','buyAvatar','spin','syncGift',
 'attestKhutba','claimJuma','attestStory','educationAchievement',
 'claimTreasury','completeArmy','observeActivity','settleActivity',
 'checkAchievements','checkHidden','collectionMilestone',
 'groupCommand','claimGroup','listGroupRewards'
]);
const headers={'access-control-allow-origin':ORIGIN,'access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'Authorization, Content-Type','vary':'Origin','cache-control':'no-store','x-content-type-options':'nosniff'};
const reply=(status,error)=>Response.json({error},{status,headers});
const fail=code=>{throw Object.assign(Error(code),{code});};
const DELETION_KEYS=Object.freeze({deletionStatus:'kind',deletionReview:'kind',deletionFreeze:'confirmation,fingerprint,kind,operation',deletionCancel:'kind,operation',deletionAuthorize:'confirmation,kind,operation'});
function makeProductionRoute({openSession,makeEngine,makeFreshProvisioner,makeGoldService,makeDeletionService,enabled=false,pilotIdentityAllowed,automaticFreshEnabled=false,makeExistingMigration,existingLoginEnabled=false}){
 if(typeof openSession!=='function'||typeof makeEngine!=='function')throw Error('invalid-production-dependencies');
 return async req=>{
  const u=new URL(req.url);
  if(u.protocol!=='https:'||u.pathname!==PATH||u.search||req.headers.get('origin')!==ORIGIN)return reply(403,'origin-denied');
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method!=='POST')return reply(405,'method-not-allowed');
  if(!enabled)return reply(503,'wallet-unavailable');
  // Validate request shape/rate boundary before creating the external identity.
  const key=req.headers.get('authorization')||'';
  if(!/^Bearer [\w.-]{60,8192}$/.test(key))return reply(401,'authentication-required');
  let session;
  const handler=makeHttp({async execute(token,command){
   const initialize=command?.kind==='initializeFresh',disposition=command?.kind==='bootstrapDisposition',existingLogin=command?.kind==='migrateOnLogin',goldKeys={goldProgress:'kind',goldInspect:'card,kind',goldCollect:'card,kind',goldClaim:'kind,word'}[command?.kind],goldOperation=typeof goldKeys==='string',deletionKeys=Object.hasOwn(DELETION_KEYS,command?.kind)?DELETION_KEYS[command.kind]:null;
   if(deletionKeys&&(typeof makeDeletionService!=='function'||Object.keys(command).sort().join(',')!==deletionKeys||('operation'in command&&(typeof command.operation!=='string'||!/^[a-f0-9]{32}$/.test(command.operation)))||('fingerprint'in command&&(typeof command.fingerprint!=='string'||!/^[a-f0-9]{64}$/.test(command.fingerprint)))||(command.kind==='deletionFreeze'&&command.confirmation!=='DELETE_ACCOUNT_AND_DATA')||(command.kind==='deletionAuthorize'&&command.confirmation!=='DELETE_AUTH_NOW')))fail('invalid-operation');
   if(existingLogin?(existingLoginEnabled!==true||typeof makeExistingMigration!=='function'||Object.keys(command).sort().join(',')!=='kind'):initialize||disposition?(typeof makeFreshProvisioner!=='function'||Object.keys(command).sort().join(',')!=='kind'):goldOperation?(typeof makeGoldService!=='function'||Object.keys(command).sort().join(',')!==goldKeys):!deletionKeys&&!KINDS.has(command?.kind))fail('invalid-operation');
   session=await openSession();let identity;try{identity=await session.auth.verifyIdToken(token,true)}catch{fail('authentication-required')}
   if(!identity?.uid||identity.firebase?.sign_in_provider==='anonymous')fail('registered-account-required');
   if(pilotIdentityAllowed&&!pilotIdentityAllowed(identity,command))fail('wallet-not-enabled');
   // The deletion service alone checks its owner policy and locked records.
   // Ordinary wallet operations still reject a frozen account; this narrowly
   // shaped branch permits status/recovery without reviving the wallet.
   if(deletionKeys){const service=makeDeletionService(session.db,session.auth);switch(command.kind){case 'deletionStatus':return service.status(identity);case 'deletionReview':return service.review(identity);case 'deletionFreeze':return service.prepare(identity,{operation:command.operation,fingerprint:command.fingerprint,confirmation:command.confirmation});case 'deletionCancel':return service.cancel(identity,{operation:command.operation});case 'deletionAuthorize':return service.authorize(identity,{operation:command.operation,confirmation:command.confirmation});default:fail('invalid-operation');}}
   if(existingLogin)return {uid:identity.uid,...await makeExistingMigration(session.db,session.auth).execute(identity)};
   if(disposition)return makeFreshProvisioner(session.db,session.auth).disposition(identity);
   // Only the fresh initializer may allocate approved new UIDs. It atomically
   // rechecks protected rollout, identity, capacity and absence of legacy state.
   if(initialize&&automaticFreshEnabled===true){const initialization=await makeFreshProvisioner(session.db,session.auth).initialize(identity);return {initialization,...await makeEngine(session.db).execute(identity,{kind:'snapshot'})};}
   // Ordinary operations still require the global and per-account approvals.
   // No client-controlled UID or automatic migration.
   const global=await session.db.collection('reward_runtime_v3').doc('wallet-production').get();
   if(!global.exists||global.data()?.enabled!==true||global.data()?.revision!==1)fail('wallet-not-enabled');
   const approval=await session.db.collection('reward_runtime_accounts_v3').doc(identity.uid).get();
   if(!approval.exists||approval.data()?.uid!==identity.uid||approval.data()?.approved!==true||approval.data()?.revision!==1)fail('wallet-not-enabled');
   if(goldOperation)return makeGoldService(session.db,session.auth).execute(identity,command);
   if(initialize){const initialization=await makeFreshProvisioner(session.db,session.auth).initialize(identity);return {initialization,...await makeEngine(session.db).execute(identity,{kind:'snapshot'})};}
   return makeEngine(session.db).execute(identity,command);
  }});
  try{const response=await handler(req);return new Response(response.body,{status:response.status,headers:{...Object.fromEntries(response.headers),...headers}})}
  finally{if(session)await session.close();}
 };
}
// Separate existing-owner route, never accepts fresh/deletion/Gold services even
// if supplied accidentally. Nothing depends on the token's email verification.
function makeOwnerPilotRoute({openSession,makeEngine,enabled=false,pilotUidHash}={}){
 if(typeof pilotUidHash!=='string'||!/^[a-f0-9]{64}$/.test(pilotUidHash))throw Error('invalid-owner-pilot');
 const pilotIdentityAllowed=(identity,command)=>typeof identity?.uid==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(identity.uid)&&
  identity.firebase?.sign_in_provider==='password'&&
  !['groupCommand','claimGroup'].includes(command?.kind)&&
  createHash('sha256').update(identity.uid,'utf8').digest('hex')===pilotUidHash;
 return makeProductionRoute({openSession,makeEngine,enabled,pilotIdentityAllowed});
}
module.exports={makeProductionRoute,makeOwnerPilotRoute};
