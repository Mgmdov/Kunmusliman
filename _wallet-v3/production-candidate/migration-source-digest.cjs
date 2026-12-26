'use strict';
// Pure source canonicalization only; no owner-specific operator or database access.
const {createHash}=require('node:crypto'),fail=code=>{throw Object.assign(Error(code),{code});},sha=x=>createHash('sha256').update(x).digest('hex');
function pack(v){if(v===null||typeof v==='string'||typeof v==='boolean')return v;if(typeof v==='number'){if(!Number.isFinite(v))fail('migration-backup-invalid');return v;}if(Array.isArray(v))return v.map(pack);if(Buffer.isBuffer(v))return {$type:'bytes',base64:v.toString('base64')};if(v?.constructor?.name==='Timestamp')return {$type:'timestamp',seconds:v.seconds,nanoseconds:v.nanoseconds};if(v?.constructor?.name==='GeoPoint')return {$type:'geopoint',latitude:v.latitude,longitude:v.longitude};if(v?.constructor?.name==='DocumentReference')return {$type:'reference',path:v.path};if(v&&Object.getPrototypeOf(v)===Object.prototype)return Object.fromEntries(Object.keys(v).sort().map(k=>[k,pack(v[k])]));fail('migration-backup-invalid');}
const rawDigest=s=>sha(JSON.stringify(pack(s)));
module.exports={pack,rawDigest};
