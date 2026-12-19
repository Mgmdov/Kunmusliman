import policy from './worker-policy.cjs';
import {validInstallation,enroll,disable,nextJob,badResult} from './state.mjs';
const cities=['grozny','achkhoy','gudermes','shali','urus_martan'];
const limit=4096;
async function bodyJSON(req){
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))throw Error('bad-settings');
 const reader=req.body?.getReader();
 if(!reader)throw Error('bad-settings');
 let n=0,s='';const decoder=new TextDecoder('utf-8',{fatal:true});
 try {
  for(;;){const {value,done}=await reader.read();if(done)break;n+=value.length;
   if(n>limit){void reader.cancel().catch(()=>{});throw Error('bad-settings');}
   s+=decoder.decode(value,{stream:true});
  }
  return JSON.parse(s+decoder.decode());
 }catch{throw Error('bad-settings');}
}
export function handler(deps){
 return async req=>{
  const allowed=req.headers.get('origin')===deps.origin;
  const h=new Headers({'Cache-Control':'no-store','Vary':'Origin'});
  const send=(b,status=200)=>Response.json(b,{status,headers:h});
  if(!allowed)return send({error:'origin'},403);
  h.set('Access-Control-Allow-Origin',deps.origin);
  h.set('Access-Control-Allow-Methods','GET, PUT, DELETE, OPTIONS');
  h.set('Access-Control-Allow-Headers','Authorization, Content-Type, X-Installation-Id');
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:h});
  try{
   if(!deps.enabled||!deps.key)return send({error:'unavailable'},404);
   if(!await deps.authenticate(req.headers.get('authorization')))return send({error:'unauthorized'},401);
   const now=deps.clock();
   if(req.method==='GET'){
    const s=await deps.store.read(), id=req.headers.get('x-installation-id');
    const active=s?.enabled===true&&s.until>now&&s.installation===id;
    return send({key:deps.key,cities,active,until:active?s.until:null,revision:active?s.revision:null});
   }
   const b=await bodyJSON(req);
   if(!validInstallation(b?.installation))throw Error('bad-settings');
   if(req.method==='DELETE'){
    const disabled=await disable(deps.store,b.installation);
    return send({active:false},disabled?200:404);
   }
   if(req.method!=='PUT')return send({error:'method'},405);
   let sub;try{sub=policy.normalizeRequestSub(b.subscription);}catch{throw Error('bad-settings');}
   let events;
   const s=await enroll(deps.store,{installation:b.installation,cityKey:b.city,lead:b.lead,subscription:deps.seal(sub,b.installation)},now,
    async (c,t)=>events=await deps.events(c,t));
   try{await deps.begin(s.revision);}
   catch{await badResult(deps.store,s.revision);return send({error:'schedule-unavailable'},503);}
   const live=await deps.store.read();
   if(live?.revision!==s.revision||!live.enabled)return send({error:'settings-changed'},409);
   return send({active:true,next:nextJob(s,events,now+90000)?.sendAt??null,revision:s.revision,until:s.until});
  }catch(e){
   if(e?.message==='bad-settings')return send({error:'bad-settings'},400);
   if(e?.message==='other-device')return send({error:'other-device'},409);
   return send({error:'schedule-unavailable'},503);
  }
 };
}
