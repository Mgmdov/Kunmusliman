import {sleep} from 'workflow';
import webpush from 'web-push';
import {privateStore} from './blob-store.mjs';
import {fetchOfficialEvents} from './calendar.mjs';
import {nextJob, matches, take, badResult} from './state.mjs';
import {open} from './envelope.mjs';
const names={Fajr:'Фаджр',Dhuhr:'Зухр',Asr:'Аср',Maghrib:'Магриб',Isha:'Иша'};
const enabled=()=>process.env.PRAYER_PUSH_ENABLED==='1'&&Date.now()<Number(process.env.PRAYER_PUSH_PILOT_UNTIL);
export async function due(revision){
 'use step';
 if(!enabled())return null;
 const s=await privateStore().read(), now=Date.now();
 if(!s?.enabled||s.revision!==revision||s.until<=now)return null;
 const events=await fetchOfficialEvents(s.cityKey,now);
 const next=nextJob(s,events,now+3000);
 return next?{next}:{retryAt:Math.min(now+3*3600000,s.until)};
}
export async function dispatch(revision,job){
 'use step';
 if(!enabled())return 'skipped';
 const store=privateStore();
 if(!await take(store,revision,job,Date.now()))return 'skipped';
 const s=await store.read();
 if(!enabled()||!matches(s,revision,job,Date.now())||!s.subscription)return 'skipped';
 try{
  const sub=open(s.subscription,process.env.PRAYER_PUSH_WRAP,s.installation);
  const title='Кун Муслиман · Намаз';
  const body=job.lead?`${names[job.key]} через ${job.lead} мин.`:`Наступило время намаза ${names[job.key]}.`;
  const msg={kind:'kun-prayer-reminder-v1',title,body,i:s.installation,r:s.revision,k:job.id,until:job.sendAt+120000};
  const req=webpush.generateRequestDetails(sub,JSON.stringify(msg),{vapidDetails:{
    subject:process.env.PRAYER_PUSH_SUBJECT,publicKey:process.env.PRAYER_PUSH_PUBLIC,privateKey:process.env.PRAYER_PUSH_PRIVATE},
    TTL:60,urgency:'normal',topic:'kun-'+job.key});
  if(req.endpoint!==sub.endpoint)return 'not-accepted';
  const resp=await fetch(req.endpoint,{method:'POST',headers:req.headers,body:req.body,redirect:'error',signal:AbortSignal.timeout(10000)});
  if(resp.status===404||resp.status===410){await badResult(store,revision);return 'expired';}
  return resp.ok?'accepted':'not-accepted';
 }catch{return 'not-accepted';}
}
dispatch.maxRetries=0;
export async function finish(revision){
 'use step';
 if(enabled())await badResult(privateStore(),revision);
}
export async function personalPrayerReminders(revision){
 'use workflow';
 for(let i=0;i<120;i++){
  const plan=await due(revision);
  if(!plan){await finish(revision);return 'stopped';}
  if(!plan.next){await sleep(new Date(plan.retryAt));continue;}
  await sleep(new Date(plan.next.sendAt));
  await dispatch(revision,plan.next);
 }
 await finish(revision);
 return 'ended';
}
