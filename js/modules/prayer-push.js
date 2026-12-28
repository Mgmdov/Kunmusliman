(function(){
 'use strict';
 // Isolated pilot: the server accepts only the approved Firebase account.
 const API='https://kunmusliman-prayer-owner-pilot.vercel.app/api/prayer-subscription';
 const KEY='__kun_prayer_push_v2', CACHE='kun-prayer-consent-v1';
 const scope=new URL('../../',document.currentScript.src).href;
 const consent=new URL('__kun_prayer_opt_in__',scope).href;
 const leads=new Set([0,5,10,15,30]);
 let data=null, reg=null, panel=null, flight=null, running=false, queue=Promise.resolve(), lastUid=null;
 const me=()=>window._auth?.currentUser;
 const candidateCity=()=>window.kunPrayerPushCity?.()||null;
 const snapshot=()=>window.KunPrayerScheduleUI?.snapshot?.()||null;
 const city=()=>{const s=snapshot();return s&&s.source?.kind!=='official'?null:candidateCity();};
 const compatible=()=>('PushManager' in window)&&('Notification' in window)&&'serviceWorker' in navigator&&'caches' in window&&
  (!/iP(hone|ad|od)/i.test(navigator.userAgent)||navigator.standalone===true||matchMedia('(display-mode: standalone)').matches);
 const get=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'null');}catch{return null;}};
 const put=x=>{if(x)localStorage.setItem(KEY,JSON.stringify(x));else localStorage.removeItem(KEY);if(typeof CustomEvent==='function')document.dispatchEvent?.(new CustomEvent('kunmusliman:prayer-push-state'));};
 const active=()=>{const p=get();return compatible()&&p?.uid===me()?.uid&&p?.active===true&&p.until>Date.now()&&Notification.permission==='granted';};
 // A failed legacy stop retained an inactive record with no delivery-safety flag.
 const unresolved=p=>!!(p?.installation&&Number.isSafeInteger(p.until)&&p.until>Date.now()&&(p.deliveryMayContinue===true||(p.active===false&&p.deliveryMayContinue===undefined&&Number.isSafeInteger(p.revision))));
 const asBytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),x=>x.charCodeAt(0));
 const installation=()=>Array.from(crypto.getRandomValues(new Uint8Array(20)),b=>b.toString(16).padStart(2,'0')).join('');
 const pop=(msg)=>{const s=panel?.querySelector('#kpStatus');if(s)s.textContent=msg;};
 function serial(fn){const p=queue.then(fn,fn); queue=p.catch(()=>{});return p;}
 async function postConsent(record){
  const c=await caches.open(CACHE);
  if(!record){await c.delete(consent);return;}
  await c.put(consent,new Response(JSON.stringify({i:record.installation,r:record.revision,until:record.until}),{headers:{'Content-Type':'application/json'}}));
 }
 async function request(u,method,body){
  if(!u||me()?.uid!==u.uid)throw Error('account-changed');
  const token=await u.getIdToken();
  if(me()?.uid!==u.uid)throw Error('account-changed');
  const id=get()?.installation;
  const r=await fetch(API,{method,headers:{Authorization:'Bearer '+token,...(id?{'X-Installation-Id':id}:{}),...(body?{'Content-Type':'application/json'}:{})},
   body:body?JSON.stringify(body):undefined,cache:'no-store',signal:AbortSignal.timeout(10500)});
  if(!r.ok)throw Error('unable-to-schedule');
  return r.json();
 }
 function render(){
  const row=panel?.querySelector('#kpRow'), btn=panel?.querySelector('#kpToggle');
  if(!panel?.isConnected||!row||!btn)return;
  const pending=unresolved(get());
  row.hidden=!active()&&!pending&&(!data||data.uid!==me()?.uid||!reg);
  btn.textContent=pending?'Повторить выключение фоновых напоминаний':active()?'Выключить фоновые напоминания':'Включить фоновые напоминания';
  btn.disabled=running||(!active()&&!pending&&(!data?.cities?.includes(city())||!reg));
  if(pending)pop('Выключение прежних напоминаний пока не подтверждено. Повторите попытку.');
  else if(!row.hidden&&!active()&&!data?.cities?.includes(city()))pop('Этот город пока не поддерживается в фоновой пробе.');
 }
 async function refresh(){
  if(!compatible()||!me())return;
  if(flight)return flight;
  const u=me();
  flight=(async()=>{
   try{
    const x=await request(u,'GET');
    if(u.uid!==me()?.uid)return;
    data={...x,uid:u.uid};
    const r=await navigator.serviceWorker.getRegistration(scope);
    reg=r?.scope===scope&&r.active?r:null;
    const local=get();
    if(local?.uid===u.uid&&local.active&&(!x.active||x.revision!==local.revision||local.until<=Date.now())){
     await postConsent(null);put(null);
    }
   }catch{data=null;}
   finally{flight=null;render();}
  })();
  return flight;
 }
 async function stop(u){
  const local=get(); let consentCleared=true, serverRevoked=true, unsub=true;
  // The worker checks this cache before displaying any queued push. If both
  // cache clearing fails, keep an explicit delivery-risk flag; a queued
  // push may already be in flight even after unsubscribe succeeds.
  try{await postConsent(null);}catch{consentCleared=false;}
  if(local?.installation){
   try{
    const r=reg||await navigator.serviceWorker.getRegistration(scope);
    if(r?.scope!==scope)unsub=false;
    else {const sub=await r.pushManager.getSubscription();if(sub)unsub=(await sub.unsubscribe())===true;}
   }catch{unsub=false;}
   try{if(u?.uid===local.uid)await request(u,'DELETE',{installation:local.installation});else serverRevoked=false;}catch{serverRevoked=false;}
  }
  const done=consentCleared&&unsub&&serverRevoked;
  put(local&&!done?{...local,active:false,deliveryMayContinue:!consentCleared}:null);
  return done;
 }
 async function save(u,lead,sub,id){
  const selected=city();
  if(!data?.cities?.includes(selected)||!leads.has(lead)||!sub)throw Error('bad-settings');
  const reply=await request(u,'PUT',{installation:id,city:selected,lead,subscription:sub.toJSON()});
  if(me()?.uid!==u.uid||reply.active!==true||!Number.isSafeInteger(reply.revision)||!Number.isSafeInteger(reply.until))throw Error('account-changed');
  const p={active:true,uid:u.uid,installation:id,city:selected,lead,revision:reply.revision,until:reply.until};
  put(p);await postConsent(p);
  return reply;
 }
 async function change(lead){
  if(!active())return true;
  return serial(async()=>{
   if(!active())return true;
   const u=me(), p=get();
   try{
    await postConsent(null);
    await save(u,lead,await reg?.pushManager.getSubscription(),p.installation);
    pop('Время отправки обновлено.');return true;
   }catch{
    await stop(u);pop('Фон отключён: новое время не подтвердилось. Настройку можно включить заново.');return false;
   }finally{render();}
  });
 }
 function bind(el,lead){
  panel=el;render();void refresh();
  el.querySelector('#kpToggle')?.addEventListener('click',()=>{
   if(running)return;
   const u=me(), was=active()||unresolved(get());
   if(!was&&(!u||!reg||!data?.cities?.includes(city())))return;
   // Permission request stays directly inside the tap, as required by iOS.
   let subscribed=null;
   if(!was){
    try{subscribed=reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:asBytes(data.key)});}
    catch{pop('Не удалось запросить разрешение.');return;}
   }
   running=true;render();
   void serial(async()=>{
    if(was){pop(await stop(u)?'Фоновые напоминания выключены.':'На этом устройстве приём отключён; сервер не подтвердил выключение.');return;}
    const sub=await subscribed;
    const previous=get(),id=previous?.uid===u.uid?previous.installation:installation();
    try{
     put({active:false,uid:u.uid,installation:id});
     const ans=await save(u,lead(),sub,id);
     const f=new Intl.DateTimeFormat('ru',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Moscow'});
     pop(ans.next?'Фон включён на 7 дней. Следующее: '+f.format(ans.next)+'.':'Фон включён на 7 дней.');
    }catch{await stop(u);pop('Не получилось включить. Проверь разрешение и связь.');}
   }).catch(()=>pop('Уведомления не разрешены или недоступны.')).finally(()=>{running=false;render();});
  });
 }
 async function beforeSignOut(){if(get())return serial(()=>stop(me())).catch(()=>false);}
 window.kunPrayerPush={bind,change,enabled:active,refresh,beforeSignOut};
 window.addEventListener('kun:entry-ready',()=>{
  const uid=me()?.uid, local=get();
  if(local&&uid!==local.uid){void serial(()=>stop(null));data=null;}
  if(lastUid!==uid){lastUid=uid;if(panel?.isConnected)void refresh();}
 });
 document.addEventListener('kunmusliman:prayer-times',()=>{
  render();
  const p=get(), next=city();
  if(!active()||!p||next===p.city||running)return;
  const s=snapshot();
  if(!next&&candidateCity()&&s?.source?.kind==='unavailable')return; // temporary load: retain existing consent until source resolves
  if(data?.cities?.includes(next)){void change(p.lead);return;}
  void serial(async()=>{await stop(me());pop('Фон отключён: для нового города пока нет фонового расписания.');render();});
 });
})();
