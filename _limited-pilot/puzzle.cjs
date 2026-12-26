'use strict';
// Trusted-server only. Generate stable account-specific placements once.
// Never ship the four placements to an unauthenticated or ordinary client.
const {randomInt}=require('node:crypto');
const {REVISION,DIGEST,REQUIRED,exactCatalog}=require('./catalog.cjs');
const LETTERS=Object.freeze(['ا','ق','ر','أ']);
const WORD=LETTERS.join('');
function validateCatalog(catalog){if(!exactCatalog(catalog))throw Error('catalog');}
function sample(catalog,choose=randomInt){
 validateCatalog(catalog); const pool=[...catalog],layout={};
 for(const letter of LETTERS){
  const n=choose(pool.length);
  if(!Number.isInteger(n)||n<0||n>=pool.length)throw Error('random');
  layout[pool.splice(n,1)[0]]=letter;
 }
 return layout;
}
function validateLayout(layout,catalog){
 if(!exactCatalog(catalog)||!layout||typeof layout!=='object'||Array.isArray(layout))return false;
 const ids=Object.keys(layout);
 return ids.length===4&&ids.every(id=>catalog.includes(id))&&LETTERS.every(c=>Object.values(layout).filter(x=>x===c).length===1);
}
function validatedUID(uid){if(typeof uid!=='string'||!uid||uid.includes('/'))throw Error('account');return uid}
function bound(p,uid){return p?.uid===uid&&p.series==='first'&&p.revision===REVISION&&p.catalogDigest===DIGEST;}
function ownVerified(ledger,id,uid){return ledger?.uid===uid&&ledger.source==='server-earned-cards-v2'&&ledger.revision===REVISION&&ledger.catalogDigest===DIGEST&&Object.hasOwn(ledger.cards??{},id)&&ledger.cards[id]===true}
function ref(db,c,uid){return db.collection(c).doc(uid)}
function asData(s){return s?.exists?s.data():null}
function checks(db,catalog,uid){if(!db?.runTransaction)throw Error('db');validateCatalog(catalog);validatedUID(uid)}
async function ensurePuzzle(db,uid,catalog,choose=randomInt){
 checks(db,catalog,uid);
 const p=ref(db,'kun_limited_puzzle_private_v1',uid);
 return db.runTransaction(async tx=>{
  const prior=asData(await tx.get(p));
  if(prior){if(!bound(prior,uid)||!validateLayout(prior.layout,catalog))throw Error('invalid stored layout');return {initialized:true}}
  tx.set(p,{uid,series:'first',revision:REVISION,catalogDigest:DIGEST,layout:sample(catalog,choose),found:{}});return {initialized:true};
 });
}
// Server API must derive the UID from a verified registered Firebase ID token, not request.body.
// "inspect" only returns the mark for the specific verified owned card; no other positions.
async function inspectCard(db,uid,catalog,id,collect=false){
 checks(db,catalog,uid);
 if(!catalog.includes(id))return {letter:null,found:false};
 const p=ref(db,'kun_limited_puzzle_private_v1',uid), l=ref(db,'kun_limited_verified_cards_v1',uid);
 return db.runTransaction(async tx=>{
  const [rec,ledger]=await Promise.all([tx.get(p),tx.get(l)]);
  const puzzle=asData(rec);
  if(!bound(puzzle,uid)||!validateLayout(puzzle.layout,catalog)||!ownVerified(asData(ledger),id,uid))return {letter:null,found:false};
  const letter=Object.hasOwn(puzzle.layout,id)?puzzle.layout[id]:null;
  if(!letter)return {letter:null,found:false};
  let found=Object.hasOwn(puzzle.found??{},id)&&puzzle.found[id]===true;
  if(collect&&!found){tx.update(p,{found:{...puzzle.found,[id]:true}});found=true}
  return {letter,found};
 });
}
async function progress(db,uid,catalog){
 checks(db,catalog,uid);
 return db.runTransaction(async tx=>{
  const p=asData(await tx.get(ref(db,'kun_limited_puzzle_private_v1',uid)));
  if(!bound(p,uid)||!validateLayout(p.layout,catalog))return {letters:[],complete:false};
  const letters=Object.keys(p.layout).filter(id=>p.found?.[id]===true).map(id=>p.layout[id]);
  return {letters,complete:letters.length===4};
 })
}
function isComplete(p,catalog){return !!p&&p.revision===REVISION&&p.catalogDigest===DIGEST&&validateLayout(p.layout,catalog)&&Object.keys(p.layout).every(id=>p.found?.[id]===true)}
module.exports={LETTERS,WORD,sample,validateLayout,ensurePuzzle,inspectCard,progress,isComplete};
