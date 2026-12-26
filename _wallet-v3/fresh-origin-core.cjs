'use strict';
// Pure server-created opening construction and validation. No database or Auth I/O.
// A blank migrated profile is NOT an independent origin.
const {createHash}=require('node:crypto');
const {createWalletEngine,openingReview}=require('./engine.cjs');
const {DIGEST,REVISION}=require('../_limited-pilot/catalog.cjs');
const fail=code=>{throw Object.assign(Error(code),{code});};
const UID=/^wallet-fixture-fresh-[a-f0-9]{6,32}$/;
const canonical=x=>Array.isArray(x)?'['+x.map(canonical).join(',')+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);
const hash=x=>createHash('sha256').update(canonical(x)).digest('hex');
const REAL_UID=/^[A-Za-z0-9_-]{1,128}$/,REVIEW=/^review-[A-Za-z0-9_-]{1,60}$/,HASH=/^[a-f0-9]{64}$/,uint=n=>Number.isSafeInteger(n)&&n>=0,realUid=uid=>typeof uid==='string'&&REAL_UID.test(uid)&&!uid.startsWith('wallet-fixture-');
const baseKeys=['catalogDigest','catalogRevision','createdAt','kind','openingHash','uid','verifiedCount'];
function validOriginMetadata(o,uid,cutoverAt){
 if(!o||o.uid!==uid||!uint(o.createdAt)||o.createdAt!==cutoverAt||!HASH.test(o.openingHash)||o.catalogDigest!==DIGEST||o.catalogRevision!==REVISION||o.verifiedCount!==0)return false;
 const keys=Object.keys(o).sort().join(',');
 if(o.kind==='fresh-fixture')return UID.test(uid)&&keys===baseKeys.slice().sort().join(',');
 return o.kind==='fresh-server-v1'&&realUid(uid)&&keys===baseKeys.concat(['authCreatedAt','cutoffAt','rolloutReview']).sort().join(',')&&uint(o.authCreatedAt)&&uint(o.cutoffAt)&&o.cutoffAt<=o.authCreatedAt&&o.authCreatedAt<=o.createdAt&&REVIEW.test(o.rolloutReview);
}
// Validates the server-authored opening anchor only, not religious practice,
// eligibility or any client-imported legacy data.
function zeroOpeningMatches(o,w){
 return !!(w&&w.revision===0&&w.balance===0&&Array.isArray(w.unlockedCards)&&!w.unlockedCards.length&&w.inventory&&Object.keys(w.inventory).length===0&&Array.isArray(w.legacyClaims)&&!w.legacyClaims.length&&o.openingHash===hash(w));
}
function validateOpeningAnchor(o,w){return !!(w&&validOriginMetadata(o,w.uid,w.cutoverAt)&&zeroOpeningMatches(o,w));}
function validOrdinaryOriginMetadata(o,uid,cutoverAt){
 return o?.kind==='fresh-ordinary-v1'&&validOriginMetadata({...o,kind:'fresh-server-v1'},uid,cutoverAt);
}
function validateOrdinaryOpeningAnchor(o,w){return !!(w&&validOrdinaryOriginMetadata(o,w.uid,w.cutoverAt)&&zeroOpeningMatches(o,w));}
async function buildEmptyPlan(input){
 if(!input||Object.keys(input).sort().join(',')!=='catalog,now,uid'||!UID.test(input.uid)||!uint(input.now)||!Array.isArray(input.catalog))fail('invalid-fresh-opening');
 return buildPlan(input,{kind:'fresh-fixture'},'review-fresh-fixture');
}
async function buildServerFreshPlan(input){return buildRegisteredFreshPlan(input,'fresh-server-v1');}
async function buildOrdinaryFreshPlan(input){return buildRegisteredFreshPlan(input,'fresh-ordinary-v1');}
async function buildRegisteredFreshPlan(input,kind){
 if(!input||Object.keys(input).sort().join(',')!=='authCreatedAt,catalog,cutoffAt,now,rolloutReview,uid'||!realUid(input.uid)||!uint(input.now)||!uint(input.authCreatedAt)||!uint(input.cutoffAt)||input.cutoffAt>input.authCreatedAt||input.authCreatedAt>input.now||!REVIEW.test(input.rolloutReview)||!Array.isArray(input.catalog))fail('invalid-fresh-opening');
 const {uid,catalog,now,authCreatedAt,cutoffAt,rolloutReview}=input;
 return buildPlan({uid,catalog,now},{kind,authCreatedAt,cutoffAt,rolloutReview},rolloutReview);
}
async function buildPlan({uid,catalog,now},metadata,reviewId){
 const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(now));
 // Entire source is authored by the server, not read from a legacy document.
 const profile={stars:{totalStars:0},xp:0,level:1,chestCards:{},unlockedCards:[],walletTreasuryOpening:{},fathWheel:{owner:'uid:'+uid,day,freeUsed:false,paid:0,bonus:0,freeStars:0}};
 let p;
 const store={read(){fail('invalid-fresh-opening');},run(){fail('invalid-fresh-opening');},
 async migrate(id,fn){if(id!==uid||p)fail('invalid-fresh-opening');p=fn({profile,wallet:null,migration:null,gift:null});return p.result;}};
 const engine=createWalletEngine({store,catalog,clock:()=>now});
 await engine.migrateReviewed(uid,openingReview(uid,profile,reviewId,now));
 if(!p?.next||p.next.balance!==0||p.next.revision!==0||p.next.unlockedCards.length||Object.keys(p.next.inventory).length||p.next.legacyClaims.length)fail('invalid-fresh-opening');
 const wallet=p.next;
 return {wallet,profile:{...profile,...p.mirror},migration:p.migration,origin:{uid,...metadata,createdAt:now,openingHash:hash(wallet),catalogDigest:DIGEST,catalogRevision:REVISION,verifiedCount:0}};
}
module.exports={buildEmptyPlan,buildServerFreshPlan,buildOrdinaryFreshPlan,validOriginMetadata,validateOpeningAnchor,validOrdinaryOriginMetadata,validateOrdinaryOpeningAnchor,realUid};
