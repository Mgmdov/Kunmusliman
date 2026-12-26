'use strict';
// Protected fresh-origin transaction audit (fixture or server-created opening). It records server-accepted app events,
// not proof of worship or Gold eligibility. Never mint an entitlement here.
const {createHash}=require('node:crypto'),{validateOpeningAnchor,validOriginMetadata,validOrdinaryOriginMetadata,validateOrdinaryOpeningAnchor}=require('./fresh-origin-core.cjs');
const {REQUIRED,DIGEST,REVISION}=require('../_limited-pilot/catalog.cjs'),QC=require('./quran-coverage.cjs'),KH=require('./khatm-state.cjs');
const {reviewExtras,PROPHET,KHATM,filter}=require('./gold-quran-extras-audit.cjs'),{reviewChestArmy,CHEST,ARMY}=require('./gold-chest-army-audit.cjs');
const {reviewEducation,EDUCATION}=require('./gold-education-audit.cjs');
const {reviewAchievement,ACHIEVE}=require('./gold-achievement-audit.cjs');
const {reviewDhikrFasting,PRACTICE}=require('./gold-dhikr-fasting-audit.cjs');
const allowedSurahs=new Set(REQUIRED.filter(x=>/^su\d+$/.test(x))),HASH=/^[a-f0-9]{64}$/;
const fail=()=>{throw Object.assign(Error('origin-audit-invalid'),{code:'origin-audit-invalid'});};
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x),uint=n=>Number.isSafeInteger(n)&&n>=0;
const canonical=x=>Array.isArray(x)?'['+x.map(canonical).join(',')+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);
const hash=x=>createHash('sha256').update(canonical(x)).digest('hex'),hashText=x=>createHash('sha256').update(x).digest('hex');
const eq=(a,b)=>canonical(a)===canonical(b),sameKeys=(a,k)=>obj(a)&&Object.keys(a).sort().join(',')===k.slice().sort().join(',');
const co=(w)=>{const a=w?.quranCoverage;if(!obj(a)||!obj(a.surahReadCoverage)||!Array.isArray(a.surahPendingPages)||!Array.isArray(a.unlockedSurahs)||!Array.isArray(a.unlockedProphets))fail();return {surahReadCoverage:a.surahReadCoverage,surahPendingPages:a.surahPendingPages,unlockedSurahs:a.unlockedSurahs};};
// XP can unlock prophets via another source; never confuse those with direct
// surah evidence. Only accepted new ordinary surah IDs are reviewed here.
function surahIds(xs){if(!Array.isArray(xs)||xs.some(x=>typeof x!=='string'))fail();return [...new Set(xs.filter(x=>allowedSurahs.has(x)))].sort();}
const fresh=(w,uid)=>obj(w)&&w.uid===uid&&w.version===3&&w.enabled===true&&uint(w.revision)&&uint(w.cutoverAt)&&uint(w.serverTime)&&uint(w.balance)&&Array.isArray(w.unlockedCards)&&Array.isArray(w.legacyClaims)&&w.legacyClaims.length===0;
function eventHash(e){const {chainHash,...rest}=e;return hash(rest);}
// Ordinary signup records the same immutable accepted-event continuity, but
// the separate Gold review below still demands a certified fresh origin.
const auditOrigin=(o,uid,at)=>validOriginMetadata(o,uid,at)||validOrdinaryOriginMetadata(o,uid,at);
function verifyHead(uid,origin,head,previousEvent,prior){
 if(!auditOrigin(origin,uid,prior.cutoverAt))fail();
 if(prior.revision===0){if(head||previousEvent||!(validateOpeningAnchor(origin,prior)||validateOrdinaryOpeningAnchor(origin,prior)))fail();return {previous:origin.openingHash,count:0};}
 if(!sameKeys(head,['uid','openingHash','catalogRevision','catalogDigest','revision','chainHash','stateHash','reviewedSurahsCount','certifiedCount'])||head.uid!==uid||head.openingHash!==origin.openingHash||head.catalogRevision!==REVISION||head.catalogDigest!==DIGEST||head.revision!==prior.revision||head.stateHash!==hash(prior)||!HASH.test(head.chainHash)||!uint(head.reviewedSurahsCount)||head.reviewedSurahsCount>114||head.certifiedCount!==0)fail();
 if(!obj(previousEvent)||previousEvent.uid!==uid||previousEvent.revision!==head.revision||previousEvent.catalogDigest!==DIGEST||previousEvent.catalogRevision!==REVISION||previousEvent.chainHash!==head.chainHash||previousEvent.postHash!==head.stateHash||previousEvent.reviewedSurahsCount!==head.reviewedSurahsCount||eventHash(previousEvent)!==head.chainHash)fail();
 return {previous:head.chainHash,count:head.reviewedSurahsCount};
}
function reviewQuran(prior,next,r,cmd,giftEvidence,groupEvidence,fastingEvidence){
 let expected=null,kind=r.kind,khResult=null,day=null;
 const owned=surahIds(prior.unlockedCards),newOwned=surahIds(next.unlockedCards);
 if(owned.some(id=>!newOwned.includes(id)))fail();
 const grants=newOwned.filter(id=>!owned.includes(id));
 if(kind==='attestQuranCoverage'){
  if(!sameKeys(cmd,['kind','pages']))fail();
  const pages=QC.validatePages(cmd.pages);if(!eq(pages,cmd.pages)||r.id!==hashText('quran-coverage:'+canonical(cmd)))fail();
  expected=QC.attest(prior.quranCoverage,pages,prior.unlockedCards);
  if(!eq(r.newCards,expected.newCards)||!eq(r.newSurahs,expected.newSurahs)||r.added!==expected.added||r.xpAward!==expected.xpAward||r.amount!==0||r.attested!==true)fail();
 }else if(kind==='khatmCommand'){
  if(!sameKeys(cmd,['kind','command']))fail();
  const spec=KH.validateCommand(cmd.command);
  if(r.id!==hashText(spec.key))fail();
  day=new Intl.DateTimeFormat('sv-SE',{timeZone:prior.zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(r.recordedAt));
  const result=KH.apply(prior.khatmState,spec.command,day,r.recordedAt,prior.legacyClaims);khResult=result;
  if(!eq(result.state,next.khatmState)||r.attested!==result.attested||r.pageXP!==result.pageXP||r.surahXP!==result.surahXP||r.completionXP!==result.completionXP||r.completed!==result.completed)fail();
  if(result.attestedPages.length||result.attestedSurah){
   try{expected=result.attestedSurah?QC.attestFullSurah(prior.quranCoverage,result.attestedSurah,prior.unlockedCards):QC.attest(prior.quranCoverage,result.attestedPages,prior.unlockedCards);}catch(e){if(e.code!=='unverified-event')throw e;}
  }
  if(r.coverageXP!==(expected?.xpAward??0))fail();
 }else{
  // Preserve continuity of coverage only. Unsupported accepted earning commands
  // (e.g. admin gift) never become evidence of an ordinary surah earning event.
  if(!eq(co(prior),co(next)))fail();
  const practice=reviewDhikrFasting({prior,next,receipt:r,cmd,giftEvidence,groupEvidence,fastingEvidence});if(practice)return {source:r.kind==='attestAzkarItems'?'azkar-app-event':r.kind==='claimTreasury'?'treasury-app-event':['observeActivity','settleActivity'].includes(r.kind)?'activity-app-event':['checkHidden','claimSecretRitual'].includes(r.kind)?'hidden-app-event':['startQuizRound','answerQuizRound','completeQuizRound','abandonQuizRound'].includes(r.kind)?'quiz-app-event':['sellDuplicate','buyAvatar'].includes(r.kind)?'economy-app-event':r.kind==='syncGift'?'gift-app-event':['groupCommand','claimGroup'].includes(r.kind)?'group-app-event':'dhikr-fasting-app-event',reviewedSurahs:[],reviewedKhatmCards:[],reviewedChestCards:[],reviewedArmyCards:[],...practice};
  const achievement=reviewAchievement({prior,next,receipt:r,cmd});if(achievement)return {source:'derived-achievement-app-event',reviewedSurahs:[],reviewedKhatmCards:[],reviewedChestCards:[],reviewedArmyCards:[],...achievement};
  const education=reviewEducation({prior,next,receipt:r,cmd});if(education)return {source:'education-app-event',reviewedSurahs:[],reviewedKhatmCards:[],reviewedChestCards:[],reviewedArmyCards:[],...education};
  const extra=reviewChestArmy({prior,next,receipt:r,cmd});if(extra)return {source:'chest-army-app-event',reviewedSurahs:[],reviewedKhatmCards:[],...extra};
  return {source:'unreviewed-app-event',reviewedSurahs:[],reviewedProphetCards:[],reviewedKhatmCards:[],reviewedChestCards:[],reviewedArmyCards:[]};
 }
 const expectedIds=surahIds(expected?.newCards??[]);
 const expectedCoverage=expected?co({quranCoverage:expected.state}):co(prior);
 if(!eq(expectedCoverage,co(next))||!eq(expectedIds,grants)||!eq(expectedIds,surahIds(r.newCards))||surahIds(r.xpNewCards??[]).length)fail();
 return {source:'quran-app-attestation',reviewedSurahs:expectedIds,reviewedChestCards:[],reviewedArmyCards:[],...reviewExtras({prior,next,receipt:r,coverage:expected,khResult,day})};
}
function advanceAudit({uid,origin,head,previousEvent,prior,next,receipt:r,giftEvidence=null,groupEvidence=null,fastingEvidence=null}){
 if(!origin){if(head||previousEvent)fail();return null;} // Existing migration never upgraded.
 try{
  if(!auditOrigin(origin,uid,prior.cutoverAt)||!fresh(prior,uid)||!fresh(next,uid)||next.cutoverAt!==prior.cutoverAt||next.revision!==prior.revision+1||next.serverTime<prior.serverTime||!obj(r)||!HASH.test(r.id)||!uint(r.recordedAt)||r.recordedAt!==next.serverTime||r.revision!==next.revision||r.balance!==next.balance||r.delta!==next.balance-prior.balance||typeof r.signature!=='string'||Buffer.byteLength(r.signature,'utf8')>require('./http.cjs').MAX_WALLET_BODY)fail();
  const command=JSON.parse(r.signature);if(!obj(command)||command.kind!==r.kind||canonical(command)!==r.signature)fail();
  const continuity=verifyHead(uid,origin,head,previousEvent,prior),review=reviewQuran(prior,next,r,command,giftEvidence,groupEvidence,fastingEvidence);
  const event={uid,catalogRevision:REVISION,catalogDigest:DIGEST,revision:next.revision,kind:r.kind,receiptId:r.id,receiptHash:hash(r),recordedAt:r.recordedAt,preHash:hash(prior),postHash:hash(next),previousChainHash:continuity.previous,...review,reviewedSurahsCount:continuity.count+review.reviewedSurahs.length,certifiedCount:0};
  if(event.reviewedSurahsCount>114)fail();event.chainHash=eventHash(event);
  return {event,head:{uid,openingHash:origin.openingHash,catalogRevision:REVISION,catalogDigest:DIGEST,revision:next.revision,chainHash:event.chainHash,stateHash:event.postHash,reviewedSurahsCount:event.reviewedSurahsCount,certifiedCount:0}};
 }catch(e){if(e.code==='origin-audit-invalid')throw e;fail();}
}
// Read-only bounded lineage review. It authenticates hashes/links against the
// protected fresh origin and accepted server receipts. It is not a replay of
// unsupported events or an eligibility writer. Missing history fails closed.
function reviewFreshLineage({uid,origin,head,wallet,records}){
 if(!origin){if(head||records?.length)fail();return null;}
 try{
  if(!validOriginMetadata(origin,uid,wallet.cutoverAt)||!fresh(wallet,uid)||!Array.isArray(records)||records.length!==wallet.revision||records.length>50000)fail();
  const last=records.at(-1)?.event??null;verifyHead(uid,origin,head,last,wallet);
  let link=origin.openingHash,state=origin.openingHash,count=0,recorded=origin.createdAt;const seen=new Set(),prophets=new Set(),khatm=new Set(),chests=new Set(),army=new Set(),education=new Set(),achievement=new Set(),practice=new Set(),receiptIds=new Set(),unreviewedSources=new Map();
  for(let i=0;i<records.length;i++){
   const {event:e,receipt:r}=records[i]||{};
   if(!obj(e)||!obj(r)||e.uid!==uid||e.catalogDigest!==DIGEST||e.catalogRevision!==REVISION||e.revision!==i+1||r.revision!==e.revision||r.kind!==e.kind||r.id!==e.receiptId||!HASH.test(r.id)||receiptIds.has(r.id)||r.recordedAt!==e.recordedAt||!uint(e.recordedAt)||e.recordedAt<recorded||e.previousChainHash!==link||e.preHash!==state||!HASH.test(e.postHash)||e.receiptHash!==hash(r)||e.chainHash!==eventHash(e)||e.certifiedCount!==0||!Array.isArray(e.reviewedSurahs)||e.reviewedSurahs.some(id=>!allowedSurahs.has(id)||seen.has(id))||new Set(e.reviewedSurahs).size!==e.reviewedSurahs.length)fail();
   if(e.source==='quran-app-attestation'){
    if(!['attestQuranCoverage','khatmCommand'].includes(e.kind)||!eq(surahIds(r.newCards),e.reviewedSurahs)||!eq(filter([...r.newCards,...r.xpNewCards],PROPHET),e.reviewedProphetCards)||!eq(filter(r.newCards,KHATM),e.reviewedKhatmCards))fail();
   }else if(e.source==='chest-army-app-event'){
    if(!['openChest','completeArmy','spin'].includes(e.kind)||e.reviewedSurahs.length||e.reviewedKhatmCards.length||!eq(filter(r.xpNewCards,PROPHET),e.reviewedProphetCards)||e.reviewedChestCards?.some(id=>id!==r.cardId&&id!==r.inventoryCard&&id!==r.prize?.cardId)||e.reviewedArmyCards?.some(id=>id!==r.cardId))fail();
   }else if(e.source==='derived-achievement-app-event'){
    if(!['checkAchievements','educationAchievement','collectionMilestone'].includes(e.kind)||e.reviewedSurahs.length||e.reviewedKhatmCards.length||e.reviewedChestCards.length||e.reviewedArmyCards.length||!eq(filter(r.xpNewCards,PROPHET),e.reviewedProphetCards)||e.reviewedAchievementCards?.some(id=>!((r.newCards??[]).includes(id)||id===r.card)))fail();
   }else if(e.source==='group-app-event'){
    if(!['groupCommand','claimGroup'].includes(e.kind)||!HASH.test(e.groupDigest)||e.reviewedSurahs.length||e.reviewedKhatmCards.length||e.reviewedChestCards.length||e.reviewedArmyCards.length||e.reviewedPracticeCards?.length||!eq(filter(r.xpNewCards,PROPHET),e.reviewedProphetCards))fail();
   }else if(e.source==='gift-app-event'){
    if(e.kind!=='syncGift'||!HASH.test(e.giftDigest)||e.reviewedSurahs.length||e.reviewedKhatmCards.length||e.reviewedChestCards.length||e.reviewedArmyCards.length||e.reviewedPracticeCards?.length||!eq(filter(r.xpNewCards,PROPHET),e.reviewedProphetCards))fail();
   }else if(e.source==='economy-app-event'){
    if(!['sellDuplicate','buyAvatar'].includes(e.kind)||e.reviewedSurahs.length||e.reviewedKhatmCards.length||e.reviewedChestCards.length||e.reviewedArmyCards.length||e.reviewedPracticeCards?.length||!eq(filter(r.xpNewCards,PROPHET),e.reviewedProphetCards))fail();
   }else if(e.source==='quiz-app-event'){
    if(!['startQuizRound','answerQuizRound','completeQuizRound','abandonQuizRound'].includes(e.kind)||e.reviewedSurahs.length||e.reviewedKhatmCards.length||e.reviewedChestCards.length||e.reviewedArmyCards.length||e.reviewedPracticeCards?.length||!eq(filter(r.xpNewCards,PROPHET),e.reviewedProphetCards))fail();
   }else if(e.source==='hidden-app-event'){
    if(!['checkHidden','claimSecretRitual'].includes(e.kind)||e.reviewedSurahs.length||e.reviewedKhatmCards.length||e.reviewedChestCards.length||e.reviewedArmyCards.length||e.reviewedPracticeCards?.length||!eq(filter(r.xpNewCards,PROPHET),e.reviewedProphetCards))fail();
   }else if(e.source==='activity-app-event'){
    if(!['observeActivity','settleActivity'].includes(e.kind)||e.reviewedSurahs.length||e.reviewedKhatmCards.length||e.reviewedArmyCards.length||e.reviewedPracticeCards?.length||e.reviewedChestCards.some(id=>id!==r.cardId)||!eq(filter(r.xpNewCards,PROPHET),e.reviewedProphetCards))fail();
   }else if(e.source==='azkar-app-event'||e.source==='treasury-app-event'){
    if(e.kind!==(e.source==='azkar-app-event'?'attestAzkarItems':'claimTreasury')||e.reviewedSurahs.length||e.reviewedKhatmCards.length||e.reviewedChestCards.length||e.reviewedArmyCards.length||e.reviewedPracticeCards?.length||!eq(filter(r.xpNewCards,PROPHET),e.reviewedProphetCards))fail();
   }else if(e.source==='dhikr-fasting-app-event'){
    if((r.fastingClock?e.kind!=='fastingCommand'||e.fastingDigest!==hash(r.fastingClock):Object.hasOwn(e,'fastingDigest'))||!['dhikrCommand','fastingCommand'].includes(e.kind)||e.reviewedSurahs.length||e.reviewedKhatmCards.length||e.reviewedChestCards.length||e.reviewedArmyCards.length||!eq(filter(r.xpNewCards,PROPHET),e.reviewedProphetCards)||!eq(filter(r.newCards,PRACTICE),e.reviewedPracticeCards))fail();
   }else if(e.source==='education-app-event'){
    if(!['attestName','setName','attestStory','attestKhutba','claimJuma'].includes(e.kind)||e.reviewedSurahs.length||e.reviewedKhatmCards.length||e.reviewedChestCards.length||e.reviewedArmyCards.length||!eq(filter(r.xpNewCards,PROPHET),e.reviewedProphetCards)||e.reviewedEducationCards?.some(id=>!((r.newCards??[]).includes(id)||id===r.cardId)))fail();
   }else if(e.source!=='unreviewed-app-event'||e.reviewedSurahs.length||e.reviewedProphetCards?.length||e.reviewedKhatmCards?.length||e.reviewedChestCards?.length||e.reviewedArmyCards?.length||e.reviewedEducationCards?.length||e.reviewedAchievementCards?.length||e.reviewedPracticeCards?.length)fail();
   if(e.source==='unreviewed-app-event')unreviewedSources.set(e.kind,(unreviewedSources.get(e.kind)||0)+1);
   for(const [ids,set,valid] of [[e.reviewedProphetCards,prophets,PROPHET],[e.reviewedKhatmCards,khatm,KHATM],[e.reviewedChestCards,chests,CHEST],[e.reviewedArmyCards,army,ARMY]]){if(!Array.isArray(ids)||ids.some(id=>!valid.has(id)||set.has(id))||new Set(ids).size!==ids.length)fail();for(const id of ids)set.add(id);}
   if(e.source==='education-app-event'){if(!Array.isArray(e.reviewedEducationCards)||e.reviewedEducationCards.some(id=>!EDUCATION.has(id)||education.has(id))||new Set(e.reviewedEducationCards).size!==e.reviewedEducationCards.length)fail();for(const id of e.reviewedEducationCards)education.add(id);}else if(e.reviewedEducationCards?.length)fail();
   if(e.source==='derived-achievement-app-event'){if(!Array.isArray(e.reviewedAchievementCards)||e.reviewedAchievementCards.some(id=>!ACHIEVE.has(id)||achievement.has(id))||new Set(e.reviewedAchievementCards).size!==e.reviewedAchievementCards.length)fail();for(const id of e.reviewedAchievementCards)achievement.add(id);}else if(e.reviewedAchievementCards?.length)fail();
   if(e.source==='dhikr-fasting-app-event'){if(!Array.isArray(e.reviewedPracticeCards)||e.reviewedPracticeCards.some(id=>!PRACTICE.has(id)||practice.has(id))||new Set(e.reviewedPracticeCards).size!==e.reviewedPracticeCards.length)fail();for(const id of e.reviewedPracticeCards)practice.add(id);}else if(e.reviewedPracticeCards?.length)fail();
   for(const id of e.reviewedSurahs)seen.add(id);
   count+=e.reviewedSurahs.length;if(e.reviewedSurahsCount!==count)fail();
   recorded=e.recordedAt;link=e.chainHash;state=e.postHash;receiptIds.add(r.id);
  }
  if(state!==hash(wallet)||count!==(head?.reviewedSurahsCount??0)||[...seen,...prophets,...khatm,...army,...education,...achievement,...practice].some(id=>!wallet.unlockedCards.includes(id))||[...chests].some(id=>!(wallet.inventory[id]?.count>0)))fail();
  return {status:'fresh-lineage-reviewed',allEventsReplayReviewed:unreviewedSources.size===0,unreviewedSources:Object.fromEntries([...unreviewedSources.entries()].sort()),reviewedCount:count,reviewedSurahs:[...seen].sort(),reviewedProphetCards:[...prophets].sort(),reviewedKhatmCards:[...khatm].sort(),reviewedChestCards:[...chests].sort(),reviewedArmyCards:[...army].sort(),...(education.size?{reviewedEducationCards:[...education].sort()}:{}),...(achievement.size?{reviewedAchievementCards:[...achievement].sort()}:{}),...(practice.size?{reviewedPracticeCards:[...practice].sort()}:{}),certifiedCount:0};
 }catch(e){if(e.code==='origin-audit-invalid')throw e;fail();}
}
module.exports={advanceAudit,reviewFreshLineage,hash};
