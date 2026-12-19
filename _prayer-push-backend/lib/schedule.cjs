'use strict';
const allowed=new Set(['Fajr','Dhuhr','Asr','Maghrib','Isha']);
const offsets=new Set([0,5,10,15,30]);
const minute=60000, maximumWindow=8*86400000;
function validPref(p) {
  return p?.enabled===true && offsets.has(p.lead) &&
     typeof p.cityKey==='string' && p.cityKey.length>0 && p.cityKey.length<=128 &&
     Number.isSafeInteger(p.revision) && p.revision>=0;
}
function planReminders(pref,events,params){
  if(!validPref(pref)||!Array.isArray(events)||!Number.isSafeInteger(params?.now) ||
     !Number.isSafeInteger(params.spanMs)||params.spanMs<=0||params.spanMs>maximumWindow) return [];
  const jobs=new Map();
  for(const e of events) {
    if(!allowed.has(e?.key)||!Number.isSafeInteger(e.at)||e.at<=0)continue;
    const sendAt=e.at-pref.lead*minute;
    if(sendAt<params.now||sendAt>=params.now+params.spanMs)continue;
    const id=JSON.stringify([pref.cityKey,pref.revision,e.key,e.at]);
    jobs.set(id,{id,key:e.key,eventAt:e.at,sendAt,cityKey:pref.cityKey,lead:pref.lead,revision:pref.revision});
  }
  return [...jobs.values()].sort((a,b)=>a.sendAt-b.sendAt);
}
function shouldDeliver(job,pref,now) {
  return validPref(pref) && Number.isSafeInteger(now) && allowed.has(job?.key) &&
    Number.isSafeInteger(job.eventAt) && Number.isSafeInteger(job.sendAt) &&
    pref.revision===job.revision && pref.cityKey===job.cityKey && pref.lead===job.lead &&
    job.sendAt===job.eventAt-pref.lead*minute &&
    now>=job.sendAt && now<=job.sendAt+2*minute &&
    (pref.lead===0 || now<job.eventAt);
}
module.exports={planReminders,shouldDeliver};
