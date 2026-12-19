'use strict';
const knownCities=new Set(['grozny','achkhoy','gudermes','shali','urus_martan']);
const allowedLead=new Set([0,5,10,15,30]);
function normalizeRequestSub(value){
  const valid=(s,n)=>typeof s==='string' && s.length===n && /^[A-Za-z0-9_-]+$/.test(s);
  if(!value||typeof value.endpoint!=='string'||value.endpoint.length>2300||
     !valid(value.keys?.p256dh,87)||!valid(value.keys?.auth,22))throw Error('invalid subscription');
  const u=new URL(value.endpoint);
  const known=u.hostname==='web.push.apple.com'||u.hostname.endsWith('.push.apple.com')||
    u.hostname==='fcm.googleapis.com'||u.hostname==='updates.push.services.mozilla.com';
  if(!known||u.protocol!=='https:'||u.port||u.username||u.password||u.hash||u.pathname==='/')throw Error('invalid subscription');
  return {endpoint:u.href,expirationTime:null,keys:{p256dh:value.keys.p256dh,auth:value.keys.auth}};
}
module.exports={normalizeRequestSub,supportedCity:s=>knownCities.has(s),eligibleLead:l=>allowedLead.has(l),occurrenceKey:j=>j.key+':'+j.eventAt};
