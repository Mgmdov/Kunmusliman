import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
import policy from './worker-policy.cjs';
function keyBytes(s){const k=Buffer.from(s??'','base64url');if(k.length!==32)throw Error('missing pilot encryption key');return k;}
export function seal(subscription,secret,jobId){
  const entry=policy.normalizeRequestSub(subscription);const iv=randomBytes(12);const c=createCipheriv('aes-256-gcm',keyBytes(secret),iv);c.setAAD(Buffer.from(jobId));
  return Buffer.concat([iv,c.update(JSON.stringify(entry),'utf8'),c.final(),c.getAuthTag()]).toString('base64url');
}
export function open(envelope,secret,jobId){
  if(typeof envelope!=='string'||envelope.length>5000)throw Error('invalid envelope');
  const data=Buffer.from(envelope,'base64url');if(data.length<29)throw Error('invalid envelope');
  const d=createDecipheriv('aes-256-gcm',keyBytes(secret),data.subarray(0,12));d.setAAD(Buffer.from(jobId));d.setAuthTag(data.subarray(-16));
  return policy.normalizeRequestSub(JSON.parse(Buffer.concat([d.update(data.subarray(12,-16)),d.final()]).toString('utf8')));
}
