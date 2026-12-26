/* First Gold Edition — never infer eligibility from mutable local/profile card counters. */
export const SERIES='first', LIMIT=10, WORD='اقرأ';
export const LETTERS=Object.freeze(['ا','ق','ر','أ']); // only alphabet, no universal card mapping
const col=(db,name,id)=>db.collection('kun_limited_'+name+'_v1').doc(id);
export const claimRef=(db,uid)=>col(db,'claims',uid);
export const configRef=db=>col(db,'config',SERIES);
export const counterRef=db=>col(db,'counter',SERIES);
export const eligibilityRef=(db,uid)=>col(db,'eligibility',uid);
export const artRef=(db,id)=>col(db,'art',id);
export const serialText=n=>String(n).padStart(2,'0');
export const serialId=n=>'GE-'+String(n).padStart(3,'0');
export function wordFrom(a){return Array.isArray(a)&&a.length===4&&a.every(x=>typeof x==='string'&&Object.values(LETTERS).includes(x))?a.join(''):''}
export function validEngraving(s){if(typeof s!=='string')return null;const t=s.normalize('NFKC').trim();return t.length>0&&[...t].length<=24&&t.length<=24&&!/[@＠\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(t)?t:null}
const die=code=>{throw Error(code)};
const asData=s=>s?.exists?s.data():null;
export function isClaim(c){return c?.series===SERIES&&Number.isInteger(c.serial)&&c.serial>=1&&c.serial<=LIMIT&&typeof c.unpacked==='boolean'&&typeof c.engraving==='string'}
export async function claimLimited({db,uid,word,timestamp,alive}){
 if(!db?.runTransaction||!uid||typeof alive!=='function'||typeof timestamp!=='function')die('auth-required');
 if(word!==WORD)die('invalid-word');
 if(!alive())die('account-changed');
 for(let attempts=0;attempts<5;attempts++){
 let seen=null;try{return await db.runTransaction(async tx=>{
  if(!alive())die('account-changed');
  const ref=claimRef(db,uid),prev=asData(await tx.get(ref));
  if(!alive())die('account-changed');
  if(prev){if(!isClaim(prev))die('invalid-claim');return prev}
  const cfg=asData(await tx.get(configRef(db))),eligible=asData(await tx.get(eligibilityRef(db,uid))),counter=asData(await tx.get(counterRef(db)));
  if(!alive())die('account-changed');
  if(cfg?.enabled!==true||cfg?.artReady!==true||!Number.isInteger(cfg.revision))die('not-open');
  if(eligible?.qualified!==true||eligible.revision!==cfg.revision)die('not-qualified');
  if(!Number.isInteger(counter?.issued)||counter.issued<0||counter.issued>LIMIT)die('counter-unavailable');
  if(counter.issued===LIMIT)die('sold-out');
  seen=counter.issued;
  const receipt={series:SERIES,serial:counter.issued+1,word:WORD,claimedAt:timestamp(),unpacked:false,engraving:''};
  tx.set(ref,receipt);tx.update(counterRef(db),{issued:receipt.serial});return receipt;
 });}catch(e){
  // Concurrent writes may be rejected by the atomic rules before the SDK retries.
  // Retry only after a confirmed counter advance or a prior committed receipt.
  if(!alive()||attempts===4||!['permission-denied','aborted'].includes(e?.code)||!Number.isInteger(seen))throw e;
  const [next,prior]=await Promise.all([counterRef(db).get({source:'server'}),claimRef(db,uid).get({source:'server'})]);
  if(!alive())die('account-changed');if(prior.exists&&isClaim(prior.data()))return prior.data();
  if(!next.exists||!Number.isInteger(next.data().issued)||next.data().issued<=seen)throw e;
 }
 }die('counter-unavailable');
}
