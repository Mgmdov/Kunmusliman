'use strict';
// Local candidate: immutable sealed archive for reviewed existing-account migration.
// A separately verified protected approval is mandatory; no private key in runtime.
const {createHash,randomBytes,publicEncrypt,privateDecrypt,createCipheriv,createDecipheriv,constants}=require('node:crypto');
const {pack,rawDigest}=require('./migration-source-digest.cjs');
const sha=x=>createHash('sha256').update(x).digest('hex'),hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x),uidOK=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x),uint=n=>Number.isSafeInteger(n)&&n>=0,fail=(code='migration-backup-invalid')=>{throw Object.assign(Error(code),{code});};
const metaKeys=['version','uid','reviewId','reviewedAt','reviewFingerprint','authCreatedAt','sourceDigest','plaintextSha256'];const fields=[...metaKeys,'wrapped','iv','tag','ciphertext'];
const json=(obj,keys)=>JSON.stringify(Object.fromEntries(keys.map(k=>[k,obj[k]]))),exact=(x,k)=>x&&typeof x==='object'&&Object.keys(x).sort().join(',')===k.slice().sort().join(','),rsa={oaepHash:'sha256',padding:constants.RSA_PKCS1_OAEP_PADDING};
function validSource(s){return exact(s,['profile','gift','leaderboard','role'])&&s.profile&&typeof s.profile==='object'&&!Array.isArray(s.profile);}
function validReview(uid,review,authCreatedAt){return uidOK(uid)&&exact(review,['uid','reviewId','reviewedAt','fingerprint'])&&review.uid===uid&&typeof review.reviewId==='string'&&/^review-[A-Za-z0-9_-]{1,60}$/.test(review.reviewId)&&hash(review.fingerprint)&&uint(review.reviewedAt)&&uint(authCreatedAt)&&authCreatedAt<=review.reviewedAt;}
function backupReceipt(archive,{uid,review,authCreatedAt}={}){
 if(!validReview(uid,review,authCreatedAt)||!exact(archive,[...fields,'archiveSha256'])||archive.version!==1||archive.uid!==uid||archive.reviewId!==review.reviewId||archive.reviewedAt!==review.reviewedAt||archive.reviewFingerprint!==review.fingerprint||archive.authCreatedAt!==authCreatedAt||!hash(archive.sourceDigest)||!hash(archive.plaintextSha256)||!hash(archive.archiveSha256)||sha(json(archive,fields))!==archive.archiveSha256)fail();
 for(const field of ['wrapped','iv','tag','ciphertext'])if(typeof archive[field]!=='string'||archive[field].length===0||archive[field].length>410000||!/^[-A-Za-z0-9+/]+={0,2}$/.test(archive[field]))fail();
 return {version:1,uid,reviewId:review.reviewId,reviewedAt:review.reviewedAt,reviewFingerprint:review.fingerprint,authCreatedAt,sourceDigest:archive.sourceDigest,archiveSha256:archive.archiveSha256};
}
function sealExistingBackup({uid,source,review,authCreatedAt,publicKey}={}){try{
 if(!validReview(uid,review,authCreatedAt)||!validSource(source))fail();const raw=Buffer.from(JSON.stringify(pack(source)));if(raw.length>300000)fail();
 const m={version:1,uid,reviewId:review.reviewId,reviewedAt:review.reviewedAt,reviewFingerprint:review.fingerprint,authCreatedAt,sourceDigest:rawDigest(source),plaintextSha256:sha(raw)};
 const key=randomBytes(32),iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);cipher.setAAD(Buffer.from(json(m,metaKeys)));const ciphertext=Buffer.concat([cipher.update(raw),cipher.final()]);
 const record={...m,wrapped:publicEncrypt({key:publicKey,...rsa},key).toString('base64'),iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),ciphertext:ciphertext.toString('base64')};return Object.freeze({...record,archiveSha256:sha(json(record,fields))});
 }catch{fail();}}
function openExistingBackup({archive,uid,review,authCreatedAt,privateKey}={}){try{
 backupReceipt(archive,{uid,review,authCreatedAt});const key=privateDecrypt({key:privateKey,...rsa},Buffer.from(archive.wrapped,'base64')),iv=Buffer.from(archive.iv,'base64'),tag=Buffer.from(archive.tag,'base64');if(key.length!==32||iv.length!==12||tag.length!==16)fail();
 const d=createDecipheriv('aes-256-gcm',key,iv);d.setAAD(Buffer.from(json(archive,metaKeys)));d.setAuthTag(tag);const raw=Buffer.concat([d.update(Buffer.from(archive.ciphertext,'base64')),d.final()]);if(sha(raw)!==archive.plaintextSha256)fail();const s=JSON.parse(raw.toString('utf8'));if(!validSource(s)||rawDigest(s)!==archive.sourceDigest)fail();return s;
 }catch{fail();}}
function assertBackupForCutover({archive,approval,uid,review,authCreatedAt,source,now,alreadyManaged=false}){
 const receipt=backupReceipt(archive,{uid,review,authCreatedAt}),approved=approval?.migrationBackup;
 if(!exact(approved,[...Object.keys(receipt),'verifiedAt'])||!uint(now)||!uint(approved.verifiedAt)||approved.verifiedAt<review.reviewedAt||approved.verifiedAt>now||json(approved,Object.keys(receipt))!==json(receipt,Object.keys(receipt)))fail();
 if(!alreadyManaged&&(!validSource(source)||rawDigest(source)!==receipt.sourceDigest))fail('migration-backup-source-changed');return true;
}
module.exports={sealExistingBackup,openExistingBackup,backupReceipt,assertBackupForCutover};
