import policy from './worker-policy.cjs';
import schedule from './schedule.cjs';
import regional from './regional.cjs';
const DAY=86400000, WINDOW=2*60000, NAME=/^[0-9a-f]{40}$/;
const cityOK=p=>policy.supportedCity(p?.cityKey)&&policy.eligibleLead(p?.lead);
export const validInstallation=x=>typeof x==='string'&&NAME.test(x);
function plan(p,events,now){
 const accepted=events.filter(e=>!e.cityKey||e.cityKey===p.cityKey);
 return schedule.planReminders(p,accepted,{now,spanMs:36*3600000})
  .map(j=>({...j,id:j.key+':'+regional.moscowDay(j.eventAt)}))
  .find(j=>j.sendAt<p.until&&!p.sent?.[j.id])??null;
}
export function nextJob(p,events,now){return p?.enabled&&p.until>now?plan(p,events,now):null;}
export function matches(s,rev,job,now){
 return s?.enabled===true && s.until>now && s.revision===rev && schedule.shouldDeliver(job,s,now);
}
export async function enroll(store,p,now,fetchEvents){
 if(!cityOK(p)||!validInstallation(p?.installation)||!p?.subscription||!Number.isSafeInteger(now))throw Error('bad-settings');
 const events=await fetchEvents(p.cityKey,now);
 const eligible={enabled:true,revision:0,cityKey:p.cityKey,lead:p.lead,until:now+7*DAY};
 if(!nextJob(eligible,events,now+90000))throw Error('schedule-unavailable');
 return store.update(s=>{
  if(s?.enabled&&s.until>now&&s.installation!==p.installation)throw Error('other-device');
  const sent=Object.fromEntries(Object.entries(s?.sent??{}).filter(([,at])=>at>now-8*DAY));
  return {value:{...eligible,revision:(s?.revision??0)+1,installation:p.installation,subscription:p.subscription,sent},result:'state'};
 });
}
export async function disable(store,installation){
 if(!validInstallation(installation))return false;
 return store.update(s=>{
  if(!s||s.installation!==installation)return {result:false};
  if(!s.enabled&&!s.subscription)return {result:true};
  return {value:{...s,revision:s.revision+1,enabled:false,subscription:null},result:true};
 });
}
export async function take(store,rev,job,now){
 return store.update(s=>matches(s,rev,job,now)&&!s.sent?.[job.id]&&job.id===job.key+':'+regional.moscowDay(job.eventAt)
  ?{value:{...s,sent:{...s.sent,[job.id]:now}},result:true}:{result:false});
}
export async function badResult(store,rev){
 return store.update(s=>s?.enabled&&s.revision===rev?
  {value:{...s,revision:s.revision+1,enabled:false,subscription:null},result:true}:{result:false});
}
export class MemoryStore{
 #state=null;
 async read(){return structuredClone(this.#state);}
 async update(fn){const {value,result}=fn(structuredClone(this.#state));if(value!==undefined)this.#state=structuredClone(value);return result==='state'?this.read():result;}
}
