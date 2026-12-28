(() => {
 'use strict';
 if(window.top!==window||location.origin!=='https://mgmdov.github.io'||!location.pathname.startsWith('/Kunmusliman/')||window.KunAlerts||!window.kunAndroid)return;
 const send=(kind,data={})=>window.kunAndroid.postMessage(JSON.stringify({kind,...data}));
 const get=id=>document.getElementById(id);
 const box=get('azanBox'), sel=get('azanSelect');
 if(!box||!sel)return;
 let revision=0,last='',stamp='',restore=null;
 get('azanTestBtn').textContent='Прослушать азан';
 get('azanStopBtn').textContent='Остановить';
 const card=document.createElement('section');
 card.id='kmAlarm';
 card.innerHTML='<style>'+
 '#kmAlarm{--ink:#131315;--sub:#626268;--paper:#fff;--line:#dfdfe5;--action:#151517;color:var(--ink);background:var(--paper);border:1px solid var(--line);border-radius:20px;margin-top:14px;padding:5px 15px 14px;font:14px/1.35 -apple-system,BlinkMacSystemFont,Arial,sans-serif;text-align:left}'+
 'html:not(.km-day) #kmAlarm{--ink:#f7f7fa;--sub:#b9b9c3;--paper:#161618;--line:#343439;--action:#fff}'+
 '#kmAlarm label{display:flex;align-items:center;justify-content:space-between;font-size:15px;min-height:53px;gap:8px;font-weight:600;cursor:pointer}#kmAlarm label+label{border-top:1px solid var(--line)}'+
 '#kmAlarm input{appearance:none;flex:none;border:none;width:46px;height:28px;padding:3px;margin:0;background:#85858b66;border-radius:20px;transition:background .18s}#kmAlarm input:after{content:"";display:block;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0003;transition:transform .18s}#kmAlarm input:checked{background:#269967}#kmAlarm input:checked:after{transform:translateX(18px)}'+
 '#kmAlarm button{width:100%;margin-top:9px;min-height:44px;background:transparent;color:var(--ink);border:1px solid var(--line);border-radius:13px;font:inherit;font-weight:600;padding:9px 10px;cursor:pointer}#kmAlarm button.primary{background:var(--action);color:var(--paper)}#kmAlarm [hidden]{display:none!important}#kmAlarm p{margin:4px 0 7px;font-size:13px;color:var(--sub);white-space:pre-line}#kmAlarm strong{display:block;font-size:15px;margin-top:8px}#kmAlarm .warn{color:var(--ink);font-weight:500;line-height:1.45}'+
 'html body #emPrayerSettings #kmAlarm input[type=checkbox]{display:block!important;box-sizing:border-box!important;appearance:none!important;width:46px!important;min-width:46px!important;max-width:46px!important;height:28px!important;min-height:28px!important;max-height:28px!important;border:none!important;border-radius:20px!important;background:#89899066!important;padding:3px!important;margin:0!important;box-shadow:none!important;position:relative!important}'+
 'html body #emPrayerSettings #kmAlarm input[type=checkbox]:checked{background:#228854!important}html body #kmAlarm input[type=checkbox]:after{position:absolute!important;top:3px!important;left:3px!important}'+
 'html body #emPrayerSettings #azanBox #azanTestBtn,html body #emPrayerSettings #azanBox #azanStopBtn{min-height:43px!important;border-radius:13px!important;font-weight:600!important;font-size:14px!important;background:#83838a21!important;color:var(--em-ink,#fff)!important;border-color:transparent!important}'+
 'html body #emPrayerSettings #azanBox #azanStopBtn[hidden]{display:none!important}html body #emPrayerSettings #kmAlarm .warn{font-size:13px!important}'+
 '</style><label>Уведомления о намазах<input id="kaOn" type="checkbox" role="switch"></label>'+
 '<label id="kaPreLabel">Тихо за 5 минут<input id="kaPre" type="checkbox" role="switch"></label>'+
 '<p id="kaDesc">Выбранный азан прозвучит в начале намаза. Звук уведомления регулируется в Android.</p>'+
 '<strong id="kaNext"></strong><p id="kaUntil"></p><p id="kaWarn" class="warn" role="status"></p>'+
 '<button id="kaAllow" type="button" hidden>Разрешить уведомления</button>'+
 '<button id="kaExact" type="button" hidden>Настроить точное время</button>'+
 '<button id="kaTry" type="button" class="primary">Проверить через 15 секунд</button>'+
 '<button id="kaSettings" type="button">Звук в настройках Android</button>'+
 '<p id="kaDemo" aria-live="polite"></p>';
 box.append(card);
 function render(x){

   get('kaOn').checked=!!x.enabled; get('kaPre').checked=!!x.pre;
   get('kaPreLabel').hidden=!x.enabled;
   get('kaNext').textContent=x.enabled?(x.next||'Откройте расписание и выберите город'):'Уведомления выключены';
   get('kaUntil').textContent=x.enabled&&x.until?'Расписание до '+x.until+'.'+(x.backup?' На будущие дни доступен локальный расчёт.':'')+' Откройте приложение до этой даты, чтобы обновить его.':'';
   get('kaDesc').textContent=sel.value==='none'?'В начале намаза придёт уведомление без звука.':'В начале намаза прозвучит '+sel.options[sel.selectedIndex].text+'. Длительность и громкость зависят от Android.';
   const labels=[];
   if(!x.allowed)labels.push('Разрешите показ уведомлений в Android.');
   else if(x.blocked)labels.push('Android заблокировал этот канал уведомлений.');
   else if(x.muted)labels.push('В настройках канала выключен звук.');
   else if(x.changed)labels.push('В Android изменён звук этого канала.');
   if(x.quiet&&sel.value!=='none')labels.push('Проверьте громкость уведомлений и беззвучный режим.');
   if(!x.exact)labels.push('Без доступа к точным будильникам уведомление может прийти позже.');
   get('kaWarn').textContent=labels.join('\n');
   get('kaAllow').hidden=!!x.allowed;
   get('kaExact').hidden=!!x.exact;
   const pending=x.demo>Date.now();
   get('kaTry').textContent=pending?'Отменить проверку':'Проверить через 15 секунд';
   get('kaDemo').textContent=pending?'Можно заблокировать экран. Проверьте звук уведомления.':'';
   clearTimeout(restore);
   if(pending)restore=setTimeout(()=>send('alertStatus'),Math.min(x.demo-Date.now()+1200,17000));
 }
 const save=()=>send('alertChoice',{sound:sel.value});
 sel.addEventListener('change',()=>{save();get('azanHint').textContent='';});
 get('kaOn').onchange=e=>{if(e.isTrusted)send('alertEnable',{enabled:e.target.checked,sound:sel.value});};
 get('kaPre').onchange=e=>{if(e.isTrusted)send('alertPre',{enabled:e.target.checked});};
 for(const [id,kind] of [['kaAllow','alertPermission'],['kaExact','alertExact'],['kaSettings','alertChannel'],['kaTry','alertTest']]){
  get(id).onclick=e=>{if(!e.isTrusted)return; get('azanStopBtn')?.click();send(kind,{sound:sel.value});};
 }
 const payload=e=>({key:e.key,name:e.name,at:e.at,time:e.time});
 function nowState(){return typeof prayerState==='undefined'?null:prayerState;}
 // Existing timings always win. Use only the app's regional schedule or its own supported local calculation for subsequent days.
 async function extend(snapshot,source,rev){
  const events=snapshot.events.slice(), place=source.place, tz=source.tz;
  const slug=place.sourceMode==='calculated'?null:regionalPrayerCity(place);
  const published=place.sourceMode!=='calculated'&&window.KunRegionalPrayerSnapshots?.id(place);
  const localOK=String(place.method)==='14'&&!snapshot.official&&snapshot.sourceKind!=='local';
  if(!slug&&!published&&!localOK)return;
  const point=fastingCalendarCity(place)==='beno_yurt'?BENO_FASTING_POINT:place;
  const offsets=source.appliedCorrections||KunPrayerAdjustments.emptyOffsets();
  const max=150;let day=prayerDate(tz,events.at(-1).at);
  let missMonth='';
  while(events.length+5<=max&&rev===revision){
    day=followingDay(day);let data=null,local=false;
    if(slug&&missMonth!==day.slice(3)){
      try{data=await regionalPrayerDay(slug,day);}catch{}
      if(!data)missMonth=day.slice(3);
    }
    if(!data&&published){try{data=await window.KunRegionalPrayerSnapshots.day(place,day);}catch{}}
    if(!data&&localOK){data=window.KunAdhanOffline?.calculate({...place,lat:point.lat,lng:point.lng},day,tz);local=true;}
    if(!validPrayerDay(data,day,tz))break;
    const adjusted=KunPrayerAdjustments.adjustDay(prayerBaseTimes(source,data),offsets,tz);
    if(!adjusted)break;
    for(const [key,name] of Object.entries(PRAYER_NAMES)){
      const {at,time}=adjusted[key];events.push({key,name,at,time,local});
    }
    if(events.length%25===0)await new Promise(r=>setTimeout(r,2));
  }
  if(rev===revision&&events.length>snapshot.events.length)send('prayer',{snapshot:{...snapshot,events}});
 }
 function publish(){
   const x=window.KunPrayerScheduleUI?.snapshot?.(),source=nowState();
   if(!x||!source)return;
   const p=source.place||{};
   const who=JSON.stringify([x.place?.city,x.place?.district,p.school,p.method,p.sourceMode]);
   if(!x.events?.length){
     if(who!==stamp){revision++;last='';stamp=who;send('prayerPending',{city:x.place?.city||'',district:x.place?.district||''});}
     return;
   }
   stamp=who;
   const snapshot={city:x.place?.city||'',district:x.place?.district||'',source:x.source?.name||'',official:x.source?.kind==='official',sourceKind:x.source?.kind||'unavailable',timezone:x.timezone||'',events:x.events.map(payload)};
   const sig=JSON.stringify([snapshot,who,x.corrections]);
   if(sig===last)return;
   last=sig;const rev=++revision;
   send('prayer',{snapshot});
   setTimeout(()=>{if(rev===revision)extend(snapshot,source,rev).catch(()=>{});},30);
 }
 function open(){
   window.openModule?.('prayer');
   setTimeout(()=>{if(get('emPrayerSettings')?.hidden!==false)get('kunPrayerSettingsEntry')?.click();document.querySelector('[data-prayer-row="azan"]')?.click();send('alertStatus');},200);
 }
 window.openNotifSettings=open;
 document.addEventListener('click',e=>{
   if(e.target.closest?.('[data-prayer-row="azan"]'))send('alertStatus');
 },true);
 window.KunAlerts=Object.freeze({render,open,publish});
 document.addEventListener('kunmusliman:prayer-times',publish);document.addEventListener('kunmusliman:prayer-settings',publish);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){publish();send('alertStatus');}});
 save();publish();send('alertStatus');
})();

