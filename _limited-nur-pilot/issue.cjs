'use strict';
// Server-side ONLY. Do not copy into a browser module or expose as an unauthenticated route.
// The future earning criterion is deliberately undefined. Only a separate, trusted service may certify eligibility.
const SERIES='second', LIMIT=10;
const ref=(db,name,id)=>db.collection('kun_limited_nr_'+name+'_v1').doc(id);
const read=s=>s?.exists?s.data():null;
const validClaim=x=>x?.series===SERIES&&Number.isInteger(x.serial)&&x.serial>=1&&x.serial<=LIMIT&&typeof x.unpacked==='boolean'&&typeof x.engraving==='string'&&x.claimedAt!=null;
const fail=code=>{throw Error(code)};
const DEFAULT_CONFIG=Object.freeze({enabled:false,artReady:false,revision:1});
async function issueNr({db,uid,timestamp}){
 if(!db?.runTransaction||typeof uid!=='string'||!uid||uid.includes('/')||typeof timestamp!=='function')fail('invalid-server-request');
 // The caller MUST bind uid to a verified registered, nonanonymous identity. This is a private SDK helper, not a public endpoint.
 return db.runTransaction(async tx=>{
  const claim=ref(db,'claims',uid),prior=read(await tx.get(claim));
  if(prior){if(!validClaim(prior))fail('invalid-claim');return prior}
  const cfg=read(await tx.get(ref(db,'config',SERIES)));
  if(cfg?.enabled!==true||cfg?.artReady!==true||!Number.isInteger(cfg.revision)||cfg.revision<1)fail('not-open');
  const eligibility=read(await tx.get(ref(db,'eligibility',uid)));
  if(eligibility?.qualified!==true||eligibility.revision!==cfg.revision)fail('not-qualified');
  const count=ref(db,'counter',SERIES),counter=read(await tx.get(count));
  if(!Number.isInteger(counter?.issued)||counter.issued<0||counter.issued>LIMIT)fail('counter-unavailable');
  if(counter.issued===LIMIT)fail('sold-out');
  const receipt={series:SERIES,serial:counter.issued+1,claimedAt:timestamp(),unpacked:false,engraving:''};
  tx.create(claim,receipt);tx.update(count,{issued:receipt.serial});return receipt;
 });
}
module.exports={issueNr,DEFAULT_CONFIG};
