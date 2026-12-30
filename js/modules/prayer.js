/* Время намаза по координатам. Расписание, виджет, уведомления и азан
   используют одни и те же моменты времени с часовым поясом места. */
let latestPrayerTimings = null;
let prayerState = null;
let locationRequest = 0;
const PRAYER_NAMES = { Fajr: 'Фаджр', Dhuhr: 'Зухр', Asr: 'Аср', Maghrib: 'Магриб', Isha: 'Иша' };
const PRAYER_ROWS = [...Object.keys(PRAYER_NAMES), 'Sunrise'];
const PL = {
  $: id => document.getElementById(id),
  lang() { try { return (localStorage.getItem('kun_lang_v1') || 'ru').slice(0, 2); } catch (e) { return 'ru'; } },
  setText(t) { const el = PL.$('locationText'); if (el) el.textContent = t; }
};

const PRAYER_SOURCE_MODE_KEY='kunPrayerSourceModeV133', LEGACY_PRAYER_SOURCE_MODE_KEY='kunPrayerSourceModeV120';
let prayerSourceSessionOverride=null;
function rememberPrayerSourceMode(mode){
  prayerSourceSessionOverride=mode;
  try{localStorage.setItem(PRAYER_SOURCE_MODE_KEY,mode);localStorage.setItem(LEGACY_PRAYER_SOURCE_MODE_KEY,mode);prayerSourceSessionOverride=null;return true;}catch(_){return false;}
}
function prayerSourceMode(){
  if(prayerSourceSessionOverride)return prayerSourceSessionOverride;
  try{
    const current=localStorage.getItem(PRAYER_SOURCE_MODE_KEY);
    if(current==='auto'||current==='calculated')return current;
    // One-time migration: a location chosen using GPS must default to the
    // available local timetable. A deliberately chosen manual city keeps its
    // legacy calculation choice; subsequent explicit selections are preserved.
    let saved=null;try{saved=JSON.parse(localStorage.getItem('prayerLocation')||'null');}catch(_){}
    const mode=saved?.auto===true?'auto':localStorage.getItem(LEGACY_PRAYER_SOURCE_MODE_KEY)==='calculated'?'calculated':'auto';
    rememberPrayerSourceMode(mode);return mode;
  }catch(_){return 'auto';}
}
async function selectPrayerSource(mode){
  if(!['auto','calculated'].includes(mode))return {ok:false};
  rememberPrayerSourceMode(mode);
  const p=prayerState?.place;if(!p)return {ok:true};
  const ok=await fetchPrayerByCoords(p.lat,p.lng,p.city,p.country,p.auto,p.regionCode,{id:p.geoId,district:p.district,geoPolicy:p.geoPolicy});return {ok:ok===true};
}
function currentSettings() {
  return { method: PL.$('mazhabSelect')?.value || '14', school: PL.$('asrSchoolSelect')?.value || '0' };
}

// Календарная дата для API. Завтра в городе не всегда наступает через 24 часа.
function prayerDate(tz, now = Date.now()) {
  const values = {};
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit'
  });
  for (const p of fmt.formatToParts(now)) values[p.type] = p.value;
  return [values.day, values.month, values.year].join('-');
}

function followingDay(day) {
  const [d, m, y] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10).split('-').reverse().join('-');
}

function validPrayerDay(data, day, tz) {
  const zone = data?.meta?.timezone;
  if (typeof zone !== 'string' || (tz && zone !== tz) || data.date?.gregorian?.date !== day || !/^\d{2}-\d{2}-\d{4}$/.test(day)) return false;
  if (data.meta.regionalCity && data.timings?.Dhuhr?.slice(11, 16) !== '12:30') return false;
  // The API label alone is insufficient: each instant must belong to this
  // local calendar day, its encoded wall time must agree with the IANA zone,
  // and the six events must be ordered. Otherwise do not cache or schedule it.
  const expected=day.split('-').reverse().join('-');
  try {
    const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
    let previous=-Infinity;
    for (const key of ['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha']) {
      const time=data.timings?.[key];
      if (typeof time !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:Z|[+-]\d\d:\d\d)$/.test(time) || time.slice(0,10)!==expected) return false;
      const at=Date.parse(time);
      if(!Number.isFinite(at)||at<=previous)return false;
      const values={};for(const part of fmt.formatToParts(at))values[part.type]=part.value;
      if(`${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}:${values.second}`!==time.slice(0,19))return false;
      previous=at;
    }
    return true;
  } catch(e) {return false;}
}

function prayerEvents() {
  return prayerState?.events || [];
}

function nextPrayerAt(now = Date.now()) {
  const next = prayerEvents().find(event => event.at > now);
  if (!next) return null;
  const minutes = Math.ceil((next.at - now) / 60000);
  const hours = Math.floor(minutes / 60);
  return { ...next, remaining: (hours ? hours + ' ч ' : '') + (minutes % 60) + ' мин' };
}

// One presentation date for both tables. Keep current-day timing data for fasting,
// the sky, notifications and azan; showing tomorrow never rewrites those clocks.
function prayerDisplaySchedule(state, now = Date.now()) {
  const today=state?.tz?prayerDate(state.tz,now):null;
  if(!today)return {day:null,date:null,tomorrow:false,timings:null,source:prayerSource(state||{},null,null)};
  const isha=state.events.find(e=>e.key==='Isha'&&prayerDate(state.tz,e.at)===today);
  const tomorrow=!!isha&&now>=isha.at;
  const day=tomorrow?followingDay(today):today;
  const data=state.days[day],source=prayerSource(state,data,day);
  if(state.appliedCorrections&&Object.values(state.appliedCorrections).some(x=>x!==0))source.adjusted=true;
  return {day,date:day.split('-').reverse().join('-'),tomorrow,timings:state.displayDays?.[day]||null,source};
}
function renderPrayerTables(state, now = Date.now()) {
  const view=prayerDisplaySchedule(state,now);
  for(const key of PRAYER_ROWS){const time=view.timings?.[key]||'--:--';const row=PL.$(key.toLowerCase()+'Time');if(row)row.textContent=time;const home=PL.$('home'+key);if(home)home.textContent=time;}
  const badge=PL.$('homePrayerDate');if(badge)badge.textContent=view.day?(view.tomorrow?'Завтра':'Сегодня')+' · '+view.day.replace(/-/g,'.').slice(0,5):'';
  const label=[state.place.city,state.place.district,state.place.country].filter(Boolean).join(', ');
  if(view.timings){
    const today=view.tomorrow?null:view.day;
    const nextDay=today&&state.days[followingDay(today)];
    const status=!view.tomorrow&&!nextDay&&state.failed?' · нет данных на завтра':'';
    const nextKind=nextDay&&prayerSource(state,nextDay,followingDay(today)).kind;
    const nextSource=nextKind==='local'?' · завтра — местное расписание Umma.ru':nextKind==='calculated'&&['official','local'].includes(view.source.kind)?' · завтра — расчётное расписание':'';
    PL.setText([label,view.tomorrow?'Завтра':null,view.day.replace(/-/g,'.'),view.source.name].filter(Boolean).join(' · ')+status+nextSource+(view.source.adjusted?' · ручные поправки':'')+(state.correctionWarning?' · '+state.correctionWarning:''));
  }else if(view.tomorrow){PL.setText([label,'Завтра',view.day.replace(/-/g,'.'),'Нет расписания на завтра.'].filter(Boolean).join(' · '));}
  else PL.setText((label?label+' · ':'')+(state.failed?'Нет расписания на сегодня. Проверьте подключение к интернету.':'Загрузка…'));
  return view;
}
function updateNextPrayer() {
  const state=prayerState;if(!state)return;
  const now=Date.now(),next=nextPrayerAt(now),today=state.tz&&prayerDate(state.tz,now),nextDay=next&&state.tz?prayerDate(state.tz,next.at):null;
  const tomorrow=!!(nextDay&&today&&nextDay!==today);
  PL.$('nextPrayerName').textContent=next?next.name+(tomorrow?' · завтра':''):'—';
  renderPrayerTables(state,now);
  PL.$('nextPrayerTime').textContent=next?.time||'--:--';
  const countdown=PL.$('nextPrayerCountdown');if(countdown)countdown.textContent=next?'через '+next.remaining:'';
  const snapshot=prayerScheduleSnapshot();
  document.dispatchEvent(new CustomEvent('kunmusliman:prayer-times',{detail:{timings:latestPrayerTimings,tz:state.tz,place:snapshot?.place,source:snapshot?.source,display:snapshot?.display}}));
}

// Региональное расписание: https://namaz.islam95.ru/
function prayerRegionCode(address) {
  const code = address['ISO3166-2-lvl4'];
  if (typeof code === 'string' && code) return code.toUpperCase();
  const region = address.state || address.region || '';
  if (/^(чеченская республика|чечня|chechen republic|chechnya)$/i.test(region.trim())) return 'RU-CE';
  return region ? 'OTHER' : undefined;
}

function usesChechnyaDhuhr(state) {
  const { lat, lng, city, method, regionCode } = state.place;
  if (state.tz !== 'Europe/Moscow' || method !== '14' || state.place.sourceMode==='calculated' || state.place.school!=='0') return false;
  if (regionCode) return regionCode === 'RU-CE';
  // Пока уточняем регион старого сохранённого адреса, узнаём только сам Грозный.
  return /^(грозный|grozny|groznyy|groznyj)$/i.test(city.trim())
    && Math.abs(Number(lat) - 43.318) <= 0.12
    && Math.abs(Number(lng) - 45.698) <= 0.16;
}

const regionalPrayerMonths = new Map();
const regionalPrayerCities = new Map([
  ['грозный', 'grozny'], ['grozny', 'grozny'], ['groznyy', 'grozny'], ['groznyj', 'grozny'],
  ['ачхой-мартан', 'achkhoy'], ['achkhoy-martan', 'achkhoy'],
  ['гудермес', 'gudermes'], ['gudermes', 'gudermes'],
  ['шали', 'shali'], ['shali', 'shali'],
  ['урус-мартан', 'urus_martan'], ['urus-martan', 'urus_martan']
]);

function regionalPrayerCity(place) {
  if (place.method !== '14' || place.school !== '0') return null;
  const slug = regionalPrayerCities.get(place.city.trim().toLowerCase().replace(/[‐-–]/g, '-'));
  if (!slug) return null;
  if (place.regionCode === 'RU-CE') return slug;
  if (!place.regionCode && slug === 'grozny' && usesChechnyaDhuhr({ place, tz: 'Europe/Moscow' })) return slug;
  return null;
}

window.kunPrayerPushCity = () => prayerState?.place && prayerState.place.sourceMode!=='calculated' && !Object.values(prayerState.appliedCorrections||{}).some(v=>v!==0) ? (prayerState.days[prayerDate(prayerState.tz)]?.meta.regionalSnapshot ? null : regionalPrayerCity(prayerState.place)) : null;
// Separate fasting source: public village centroid from the regional
// territorial scheme, not a user's private GPS position. Keep the existing
// five-city official push mapping unchanged.
const BENO_FASTING_POINT=Object.freeze({lat:43.688387,lng:45.051949});
function fastingCalendarCity(place){
  if(!place||place.method!=='14'||place.school!=='0')return null;
  const regional=regionalPrayerCity(place);if(regional)return regional;
  const name=String(place.city||'').trim().toLowerCase().replace(/[‐-–]/g,'-');
  if(!['бено-юрт','beno-yurt','беной-юрт','benoy-yurt'].includes(name))return null;
  const regionOK=place.regionCode==='RU-CE'||!place.regionCode&&Math.abs(Number(place.lat)-BENO_FASTING_POINT.lat)<0.10&&Math.abs(Number(place.lng)-BENO_FASTING_POINT.lng)<0.10;
  return regionOK?'beno_yurt':null;
}
window.kunFastingCalendarCity=()=>prayerState?.place?fastingCalendarCity(prayerState.place):null;
// Read-only visual context. Never changes the selected location or the scheduler.
window.kunPrayerVisualContext = () => {
  const state = prayerState;
  if (!state?.place || !state.tz) return null;
  const { lat: rawLat, lng: rawLng } = state.place;
  if (![rawLat, rawLng].every(value => (typeof value === 'number' || typeof value === 'string') && String(value).trim() !== '')) return null;
  const lat = Number(rawLat), lng = Number(rawLng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng, tz: state.tz };
};


function regionalPrayerMonth(slug, year, month) {
  const key = slug + ':' + year + '-' + month;
  const cached = regionalPrayerMonths.get(key);
  if (cached && cached.until > Date.now()) return cached.promise;
  if (regionalPrayerMonths.size >= 24) regionalPrayerMonths.delete(regionalPrayerMonths.keys().next().value);
  const entry = { until: Date.now() + 5 * 60000 };
  entry.promise = (async () => {
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 4500);
    try {
      const r = await fetch('https://assolat.ru/api/namaz/' + year + '/' + month + '?city=' + slug, { signal: ctrl.signal });
      if (!r.ok) return null;
      const data = await r.json();
      return data.city === slug && data.year === Number(year) && data.month === Number(month)
        && Array.isArray(data.data) && data.data.length <= 31 ? data.data : null;
    } catch (e) { return null; }
    finally { clearTimeout(timeout); }
  })();
  regionalPrayerMonths.set(key, entry);
  return entry.promise;
}

async function regionalPrayerDay(slug, day) {
  const [d, m, y] = day.split('-');
  const iso = [y, m, d].join('-');
  const rows = await regionalPrayerMonth(slug, y, String(Number(m)));
  const matches = rows?.filter(row => row?.date === iso);
  if (matches?.length !== 1) return null;
  const timings = {};
  let prev = '';
  for (const key of ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']) {
    const time = matches[0][key.toLowerCase()];
    if (key === 'Dhuhr' && time !== '12:30') return null;
    if (typeof time !== 'string' || !/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(time) || time <= prev) return null;
    timings[key] = iso + 'T' + time + ':00+03:00';
    prev = time;
  }
  return { timings, date: { gregorian: { date: day } }, meta: { timezone: 'Europe/Moscow', regionalCity: slug } };
}

function isMoscow(place) {
  return place?.method === '14' && place?.school === '0' && place.regionCode === 'RU-MOW'
    && /^(москва|moscow|moskva)$/i.test(place.city);
}
let moscowSnapshotPromise = null, moscowSnapshotUntil=0, moscowSnapshotDate='';
async function moscowPrayerDay(day, place) {
  if (!isMoscow(place) || !globalThis.KunPrayerGeo) return null;
  try {
    const localDate=prayerDate('Europe/Moscow');
    if (!moscowSnapshotPromise||Date.now()>=moscowSnapshotUntil||moscowSnapshotDate!==localDate){moscowSnapshotUntil=Date.now()+5*60000;moscowSnapshotDate=localDate;moscowSnapshotPromise = fetch('./data/prayer-geo/moscow-official.json',{cache:'no-store'}).then(r => r.ok ? r.json() : null).catch(() => null);}
    const file = await moscowSnapshotPromise;
    const iso = day.split('-').reverse().join('-');
    const rows = file?.dateVerified === iso && file.source === 'https://www.mihrab.ru/' ? file.rows?.filter(r => r.date === iso) : null;
    return rows?.length === 1 ? globalThis.KunPrayerGeo.officialDay(rows[0], iso, 'moscow', 'moscow-cathedral', place) : null;
  } catch (e) { return null; }
}
function prayerSource(state, data, day) {
  const date = day?.split('-').reverse().join('-') || null;
  if (!data) return {kind:'unavailable', name:'Нет расписания', url:null, date, timezone:state.tz || null};
  const timezone=state.tz || data.meta.timezone;
  if (data.meta.regionalCity) return {kind:'official',name:'Расписание ДУМ ЧР · Assolat · региональный календарь',url:'https://namaz.islam95.ru/',date,timezone};
  if (data.meta.regionalSnapshot) {const labels=globalThis.KunRegionalPrayerSnapshots?.labels[data.meta.regionalSnapshot];if(labels)return {kind:data.meta.regionalSnapshot==='moscow-umma'?'local':'official',name:labels[0]+' · снимок от '+data.meta.verifiedOn,url:labels[1],date,timezone,backgroundUnavailable:true};}
  if (data.meta.officialSource === 'moscow-cathedral') return {kind:'official',name:'Московская соборная мечеть · снимок',url:'https://www.mihrab.ru/',date,timezone};
  if (usesChechnyaDhuhr(state)) return {kind:'mixed',name:'Зухр по ДУМ ЧР, остальные по '+(data.meta.calculationSource==='adhan-local'?'локальному расчёту Adhan':'расчёту ДУМ РФ'),url:'https://namaz.islam95.ru/',date,timezone};
  return {kind:'calculated',name:data.meta.calculationSource==='adhan-local'?'Локальный расчёт Adhan · ДУМ РФ, не официальное расписание':'Расчётное расписание (AlAdhan), не официальное местное',url:data.meta.calculationSource==='adhan-local'?'https://github.com/batoulapps/adhan-js':'https://aladhan.com/prayer-times-api',date,timezone};
}
function prayerStoredOffsets(state) {
  const a=globalThis.KunPrayerAdjustments;
  return a&&state?.tz?a.loadCorrections(localStorage,state.place,state.tz):null;
}
function prayerBaseTimes(state,record){
  const mix=usesChechnyaDhuhr(state)&&!record.meta.regionalSnapshot;
  return Object.fromEntries(PRAYER_ROWS.map(k=>[k,mix&&!record.meta.regionalCity&&k==='Dhuhr'?record.timings[k].slice(0,11)+'12:30:00+03:00':record.timings[k]]));
}
function prayerLocalNight(state){
  const a=globalThis.KunPrayerAdjustments;
  if(!a||!state?.tz)return null;
  const n=a.nextNight(state.events,Date.now());if(!n)return null;
  const f=new Intl.DateTimeFormat('ru-RU',{timeZone:state.tz,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  return {...n,label:f.format(n.at)+' — '+f.format(n.fajr)+' · последняя треть ночи'};
}
function backgroundPrayerActive(){
  if(window.kunPrayerPush?.enabled?.())return true;
  try{const p=JSON.parse(localStorage.getItem('__kun_prayer_push_v2')||'null');return p?.until>Date.now()&&(p.active===true||p.deliveryMayContinue===true||(p.active===false&&p.deliveryMayContinue===undefined&&p.installation&&Number.isSafeInteger(p.revision)));}catch(_){return false;}
}
function prayerScheduleSnapshot() {
  const state=prayerState;
  if (!state) return null;
  const day=state.tz?prayerDate(state.tz):null;
  const data=day?state.days[day]:null;
  const next=nextPrayerAt(),adj=globalThis.KunPrayerAdjustments,corrections=state.appliedCorrections||adj?.emptyOffsets?.()||null;
  const source=prayerSource(state,data,day);if(corrections&&Object.values(corrections).some(x=>x!==0))source.adjusted=true;
  return {place:{city:state.place.city,district:state.place.district||'',country:state.place.country,regionCode:state.place.regionCode||null},source,display:prayerDisplaySchedule(state),availableSources:[{id:'auto',name:'Автоматически · местный источник',selected:state.place.sourceMode!=='calculated'},{id:'calculated',name:'По выбранному методу расчёта',selected:state.place.sourceMode==='calculated'}],timings:latestPrayerTimings?{...latestPrayerTimings}:null,events:state.events.map(e=>({...e})),next:next?{...next}:null,method:state.place.method,school:state.place.school,timezone:state.tz||null,corrections,correctionWarning:state.correctionWarning||'',tahajjud:adj?.readNight?.(localStorage)===true,night:prayerLocalNight(state)};
}
function updatePrayerCorrections(values){
  const state=prayerState,a=globalThis.KunPrayerAdjustments,v=a?.normalizeOffsets(values);
  if(!state?.tz||!v)return {ok:false,message:'Сначала выберите город и дождитесь расписания.'};
  if(Object.values(v).some(x=>x!==0)&&backgroundPrayerActive())return {ok:false,message:'Сначала выключите фоновые напоминания. Они пока используют исходное расписание; поправки действуют на экран, азан и локальные уведомления.'};
  const day=prayerDate(state.tz),records=[state.days[day],state.days[followingDay(day)]];
  if(!records[0]||records.some(r=>r&&!a.adjustDay(prayerBaseTimes(state,r),v,state.tz)))return {ok:false,message:'Такие поправки нарушают порядок намазов или календарную дату.'};
  if(!a.saveCorrections(localStorage,state.place,state.tz,v))return {ok:false,message:'Не удалось сохранить поправки на устройстве.'};
  displayPrayerSchedule(state);document.dispatchEvent(new CustomEvent('kunmusliman:prayer-settings'));return {ok:true};
}
function updateTahajjudRow(state){
  const a=globalThis.KunPrayerAdjustments,isha=PL.$('ishaTime')?.parentElement;if(!a||!isha)return;
  let row=PL.$('prayerTahajjudRow');if(!row){row=document.createElement('div');row.id='prayerTahajjudRow';row.className='em-prayer-row em-tahajjud-row';row.setAttribute('role','status');row.innerHTML='<span class="em-tahajjud-symbol" aria-hidden="true">☾</span><span class="em-tahajjud-copy"><strong>Тахаджуд</strong><small>Последняя треть ночи</small></span><strong id="prayerTahajjudTime">—</strong>';isha.insertAdjacentElement('afterend',row);}
  const enabled=a.readNight(localStorage),night=prayerLocalNight(state);row.hidden=!enabled;const out=PL.$('prayerTahajjudTime');if(out)out.textContent=night?night.label.split(' · ')[0]:'Нет данных на ночь';
}
function setPrayerTahajjud(value){const a=globalThis.KunPrayerAdjustments;if(!a||typeof value!=='boolean'||!a.saveNight(localStorage,value))return {ok:false};if(prayerState)updateTahajjudRow(prayerState);document.dispatchEvent(new CustomEvent('kunmusliman:prayer-settings'));return {ok:true};}
window.KunPrayerScheduleUI = Object.freeze({snapshot:prayerScheduleSnapshot,updateCorrections:updatePrayerCorrections,setTahajjud:setPrayerTahajjud,selectSource:selectPrayerSource});
function displayPrayerSchedule(state) {
  const today = state.tz && prayerDate(state.tz);
  const data = state.days[today];
  const tomorrow = today && state.days[followingDay(today)];
  const districtLabel=PL.$('prayerSelectedDistrict'); if(districtLabel) districtLabel.textContent=state.place.district || 'Район не определён';
  const a=globalThis.KunPrayerAdjustments;
  let offsets=prayerStoredOffsets(state),records=[data,tomorrow].filter(Boolean);
  let calculated=null;state.appliedCorrections=null;state.correctionWarning='';
  if(globalThis.KunRegionalPrayerSnapshots?.id(state.place)&&backgroundPrayerActive()&&!regionalPrayerCity(state.place))state.correctionWarning='Местный снимок недоступен при активных фоновых напоминаниях. Выключите их для местного расписания.';
  if(a&&offsets&&data){
    const zero=a.emptyOffsets();
    if(Object.values(offsets).some(v=>v!==0)&&backgroundPrayerActive()){offsets=zero;state.correctionWarning='Ручные поправки не применены, пока включены фоновые напоминания.';}
    calculated=records.map(record=>a.adjustDay(prayerBaseTimes(state,record),offsets,state.tz));
    if(calculated.some(x=>!x)){offsets=zero;calculated=records.map(record=>a.adjustDay(prayerBaseTimes(state,record),zero,state.tz));state.correctionWarning='Ручные поправки не применены: проверьте порядок намазов.';}
    state.appliedCorrections=offsets;
  }
  latestPrayerTimings=null;state.events=[];state.displayDays={};
  if(data){
    records.forEach((record,index)=>{
      const times=prayerBaseTimes(state,record),day=record.date.gregorian.date;
      state.displayDays[day]=Object.fromEntries(PRAYER_ROWS.map(key=>[key,calculated?.[index]?.[key]?.time||times[key].slice(11,16)]));
      for(const [key,name] of Object.entries(PRAYER_NAMES)){const adjusted=calculated?.[index]?.[key],iso=times[key];state.events.push({key,name,at:adjusted?adjusted.at:Date.parse(iso),time:adjusted?adjusted.time:iso.slice(11,16)});}
    });
    latestPrayerTimings=state.displayDays[today];state.events.sort((a,b)=>a.at-b.at);
  }
  updateTahajjudRow(state);updateNextPrayer();
}

function savePrayerLocation(state) {
  try { localStorage.setItem('prayerLocation', JSON.stringify(state.place)); } catch (e) {}
}

async function requestPrayerDay(state, day) {
  const slug = state.place.sourceMode==='calculated'?null:regionalPrayerCity(state.place);
  if (state.days[day]?.meta.regionalCity) return;
  if (slug) {
    const regional = await regionalPrayerDay(slug, day);
    if (regional && validPrayerDay(regional, day, state.tz)) {
      state.tz = regional.meta.timezone;
      state.days[day] = regional;
      return;
    }
  }
  // These snapshots are frontend/local-only. Never enable them while a previously
  // active server push grant can still deliver a different schedule.
  const snapshot = !backgroundPrayerActive() && globalThis.KunRegionalPrayerSnapshots?.id(state.place) ? await globalThis.KunRegionalPrayerSnapshots.day(state.place,day) : null;
  if (snapshot && snapshot.meta.regionalSnapshot!=='moscow-umma' && !backgroundPrayerActive() && validPrayerDay(snapshot,day,state.tz)) {state.tz=snapshot.meta.timezone;state.days[day]=snapshot;return;}
  const moscow = !backgroundPrayerActive()&&state.place.sourceMode!=='calculated'&&isMoscow(state.place) ? await moscowPrayerDay(day, state.place) : null;
  if (moscow && !backgroundPrayerActive() && validPrayerDay(moscow,day,state.tz)) {state.tz=moscow.meta.timezone;state.days[day]=moscow;return;}
  if(snapshot?.meta.regionalSnapshot==='moscow-umma'&&!backgroundPrayerActive()&&validPrayerDay(snapshot,day,state.tz)){state.tz=snapshot.meta.timezone;state.days[day]=snapshot;return;}
  if((state.days[day]?.meta.regionalSnapshot||state.days[day]?.meta.officialSource==='moscow-cathedral')&&backgroundPrayerActive())delete state.days[day];
  if (state.days[day] && state.days[day].meta.calculationSource!=='adhan-local') return;
  const { lat, lng, method, school } = state.place;
  const beno=fastingCalendarCity(state.place)==='beno_yurt',point=beno?BENO_FASTING_POINT:{lat,lng};
  const params = new URLSearchParams({ latitude: point.lat, longitude: point.lng, method, school, iso8601: 'true', ...(beno?{timezonestring:'Europe/Moscow'}:{}) });
  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 12000);
  try {
    const r = await fetch('https://api.aladhan.com/v1/timings/' + day + '?' + params, { cache: 'no-store', signal: ctrl.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const { code, data } = await r.json();
    if (code !== 200 || !validPrayerDay(data, day, state.tz)) throw new Error('Invalid prayer times');
    prayerDate(data.meta.timezone); // Проверяем поддержку часового пояса до записи в кеш.
    state.tz = data.meta.timezone;
    state.days[day] = { timings:Object.fromEntries(PRAYER_ROWS.map(k=>[k,data.timings[k]])), date:{gregorian:{date:day}}, meta:{timezone:state.tz} };
  } catch(error) {
    const known=state.tz||(['RU-CE','RU-MOW'].includes(state.place.regionCode)?'Europe/Moscow':null);
    const fallback=globalThis.KunAdhanOffline?.calculate({...state.place,lat:point.lat,lng:point.lng},day,known);
    if(!fallback||!validPrayerDay(fallback,day,known))throw error;
    state.tz=known;state.days[day]=fallback;state.localRetry=Date.now()+5*60000;
  } finally { clearTimeout(timeout); }
}

// Загружаем недостающие дни. Запоздалый ответ для прежнего города или
// способа расчёта не должен менять экран и сохранённые данные.
async function refreshPrayerSchedule(state, force = false) {
  if (!state || state !== prayerState || state.loading) return;
  let today = prayerDate(state.tz);
  const slug = state.place.sourceMode==='calculated'?null:regionalPrayerCity(state.place);
  const tryRegional = slug && (!state.days[today]?.meta.regionalCity || !state.days[followingDay(today)]?.meta.regionalCity)
    && Date.now() >= (state.regionalRetry || 0);
  const tryMoscow = state.place.sourceMode!=='calculated'&&isMoscow(state.place) && state.days[today]?.meta.officialSource!=='moscow-cathedral' && Date.now()>=(state.moscowRetry||0);
  const trySnapshot=globalThis.KunRegionalPrayerSnapshots?.id(state.place)&&!backgroundPrayerActive()&&(force||Date.now()>=(state.snapshotRetry||0));
  if(trySnapshot)state.snapshotRetry=Date.now()+5*60000;
  const tryOnline=[state.days[today],state.days[followingDay(today)]].some(r=>r?.meta.calculationSource==='adhan-local')&&(force||Date.now()>=(state.localRetry||0));
  if(tryOnline)state.localRetry=Date.now()+5*60000;
  if(tryMoscow)state.moscowRetry=Date.now()+5*60000;
  if (tryRegional) state.regionalRetry = Date.now() + 5 * 60000;
  if (state.current === today && !force && !tryRegional && !tryMoscow && !trySnapshot && !tryOnline && (!state.failed || Date.now() < state.retryAt)) {
    updateNextPrayer();
    return;
  }
  state.loading = true;
  state.failed = false;
  try {
    if (!state.tz) {
      // При первом запросе часовой пояс ещё неизвестен. Сверяем дату
      // с ответом и при необходимости запрашиваем местный день отдельно.
      displayPrayerSchedule(state);
      await requestPrayerDay(state, today);
      if (state !== prayerState) return;
      today = prayerDate(state.tz);
    }
    const tomorrow = followingDay(today);
    for (const day of Object.keys(state.days)) {
      if (day !== today && day !== tomorrow) delete state.days[day];
    }
    if (!state.days[today] || (tryRegional && !state.days[today]?.meta.regionalCity) || tryMoscow || trySnapshot || (tryOnline&&state.days[today]?.meta.calculationSource==='adhan-local')) {
      displayPrayerSchedule(state);
      await requestPrayerDay(state, today);
      if (state !== prayerState) return;
    }
    if (!state.days[tomorrow] || (tryRegional && !state.days[tomorrow]?.meta.regionalCity) || trySnapshot || (tryOnline&&state.days[tomorrow]?.meta.calculationSource==='adhan-local')) {
      displayPrayerSchedule(state);
      await requestPrayerDay(state, tomorrow);
    }
  } catch (e) {
    state.failed = true;
    state.retryAt = Date.now() + 5 * 60000;
  } finally {
    state.loading = false;
    if (state === prayerState) {
      state.current = today;
      if (state.days[today]) {
        try {
          localStorage.setItem('prayer_last_response', JSON.stringify({ key: state.key, days: state.days }));
        } catch (e) {}
      }
      displayPrayerSchedule(state);
      if (state.tz && prayerDate(state.tz) !== today) refreshPrayerSchedule(state);
    }
  }
}

async function fetchPrayerByCoords(lat, lng, name, country, auto = false, regionCode, geoOptions = {}) {
  const request=++locationRequest;
  if(auto||geoOptions.geoPolicy==='public-centroid-v1'){
    const features=await publicDistricts();if(request!==locationRequest)return false;
    const verified=geoOptions.geoPolicy==='public-centroid-v1'&&features.find(f=>f.properties?.id===geoOptions.id&&f.properties.center.lat===Number(lat)&&f.properties.center.lng===Number(lng)&&f.properties.regionCode===regionCode&&f.properties.city===name&&f.properties.district===geoOptions.district);
    if(!verified){PL.setText('Район не определён. Выберите город вручную.');return false;}
  }
  const place = { lat, lng, city: name || '', country: country || '', auto, regionCode, district:geoOptions.district||'', geoPolicy:auto||geoOptions.geoPolicy==='public-centroid-v1'?'public-centroid-v1':undefined, geoId:auto||geoOptions.geoPolicy==='public-centroid-v1'?geoOptions.id:undefined,sourceMode:prayerSourceMode(), ...currentSettings() };
  const key = JSON.stringify([Number(lat), Number(lng), place.method, place.school,...(fastingCalendarCity(place)==='beno_yurt'?['beno-centroid-v1']:[]),'schedule-source-v120',place.sourceMode]);
  const state = prayerState = { place, key, days: {}, events: [] };
  savePrayerLocation(state);
  try {
    const cached = JSON.parse(localStorage.getItem('prayer_last_response'));
    if (cached?.key === key) {
      for (const [day, data] of Object.entries(cached.days)) {
        if (((data.meta?.regionalSnapshot||data.meta?.officialSource==='moscow-cathedral')&&backgroundPrayerActive()) || (data.meta?.regionalSnapshot && !globalThis.KunRegionalPrayerSnapshots?.cacheAllowed(place,day,data)) || !validPrayerDay(data, day, state.tz) || (data.meta.regionalCity && data.meta.regionalCity !== regionalPrayerCity(place)) || (data.meta.officialSource && (data.meta.officialSource!=='moscow-cathedral' || !isMoscow(place)))) continue;
        prayerDate(data.meta.timezone);
        state.tz = data.meta.timezone;
        state.days[day] = data;
      }
    }
  } catch (e) {}
  await refreshPrayerSchedule(state);
  return state === prayerState && !!latestPrayerTimings;
}

// Совместимость с сохранённым городом без координат.
async function fetchPrayerTimes(city, country) {
  const request = ++locationRequest;
  try {
    const [place] = await searchPlaces(city, countryCodeForName(country), 1);
    if (request !== locationRequest) return false;
    if (place) return fetchPrayerByCoords(place.lat,place.lng,place.name,place.country,false,place.regionCode,{id:place.id,district:place.district,geoPolicy:place.geoPolicy});
  } catch (e) {}
  if (request === locationRequest) PL.setText('Не удалось найти город. Проверьте подключение и повторите поиск.');
  return false;
}

// ---------- Поиск мест ----------
function normCity(s) {return String(s||'').normalize('NFKC').toLowerCase().replace(/ё/g,'е').trim();}
function countryName(code) {try{return new Intl.DisplayNames([PL.lang()],{type:'region'}).of(code)||code;}catch(e){return code==='RU'?'Россия':code;}}
function countryCodeForName(country) {
  const names={'россия':'RU','russia':'RU','российская федерация':'RU','russian federation':'RU'};
  const n=normCity(country);if(!n)return '';
  if(/^[a-z]{2}$/.test(n))return n.toUpperCase();
  if(names[n])return names[n];
  try {const options=PL.$('countryFilter')?.options||[];for(const opt of options)if(normCity(opt.textContent)===n)return String(opt.value).toUpperCase();}catch(e){}
  return '';
}
const cityShardCache=new Map();
const canonicalCities=new Map([['524901','Москва'],['551487','Казань'],['558418','Грозный'],['584298','Ачхой-Мартан'],['558118','Гудермес'],['495957','Шали'],['478581','Урус-Мартан'],['577485','Бено-Юрт'],['523206','Наурская']]);
function publicCityName(row,query='') {
  if(canonicalCities.has(row[0]))return canonicalCities.get(row[0]);
  const exact=row[7].find(v=>normCity(v)===query);
  return exact||row[7][0]||row[1];
}
async function searchPlaces(q, cc, limit=8) {
  const query=normCity(q.split(',')[0]);
  if(query.length<2)return [];
  const exactCountry=String(cc||'').toUpperCase();
  if(!exactCountry||exactCountry==='RU'){const pieces=String(q).split(',').map(normCity).filter(Boolean);const districtMatches=(await publicDistricts()).filter(f=>{const p=f.properties,d=normCity(p?.district),c=normCity(p?.city);return !!d&&(pieces.length===1?pieces[0]===d:pieces.includes(d)&&pieces.includes(c));});if(districtMatches.length)return districtMatches.slice(0,limit).map(f=>{const p=f.properties;return {...p,lat:p.center.lat,lng:p.center.lng,name:p.city,region:p.district,geoPolicy:'public-centroid-v1',id:p.id,type:'district'};});}
  const near=new Set(['AZ','AM','BY','GE','KZ','KG','TJ','TM','UZ','UA']);
  const worldBuckets={'world-ab':'AB','world-cd':'CD','world-eh':'EFGH','world-i':'I','world-jo':'JKLMNO','world-pt':'PQRST','world-uz':'UVWXYZ'};
  const worldGroup=Object.keys(worldBuckets).find(k=>worldBuckets[k].includes(exactCountry[0]||'~'));
  const groups=exactCountry?[exactCountry==='RU'?'ru':near.has(exactCountry)?'near':worldGroup].filter(Boolean):['ru','near',...Object.keys(worldBuckets)];
  const list=await Promise.all(groups.map(async key=>{
    if(cityShardCache.has(key))return cityShardCache.get(key);
    const r=await fetch('./data/prayer-cities-compact/'+key+'.json');
    if(!r.ok)throw Error('Local city index unavailable');
    const rows=await r.json();if(!Array.isArray(rows))throw Error('Invalid local city index');
    cityShardCache.set(key,rows);return rows;
  }));
  const rows=list.flat();
  const matches=[];
  for(const row of rows){
    if(!Array.isArray(row)||!Array.isArray(row[7])||row.length<9||exactCountry&&row[2]!==exactCountry)continue;
    const aliases=row[7].map(normCity),rank=aliases.includes(query)?0:aliases.some(s=>s.startsWith(query))?1:2;
    if(rank===2)continue;
    matches.push({row,rank});
  }
  matches.sort((a,b)=>a.rank-b.rank||b.row[6]-a.row[6]);
  return matches.slice(0,limit).map(({row})=>({lat:row[3],lng:row[4],name:publicCityName(row,query),region:row[5]==='RU-CE'?'Чеченская Республика':row[5]==='RU-MOW'?'Москва':'',regionCode:row[5]||'OTHER',country:countryName(row[2]),type:'locality',id:row[0]}));
}

let searchSeq = 0, searchTimer = null;
async function runSearch() {
  const my = ++searchSeq;
  const q = (PL.$('cityInput')?.value || '').trim();
  const box = PL.$('placeResults'); if (!box) return;
  if (q.length < 2) { box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false; box.innerHTML = '<div class="pl-empty">Поиск…</div>';
  try {
    const list = await searchPlaces(q, PL.$('countryFilter')?.value || '', 8);
    if (my !== searchSeq) return;
    if (!list.length) { box.innerHTML = '<div class="pl-empty">Город не найден в локальном каталоге. Уточните название или выберите ближайший населённый пункт.</div>'; return; }
    box.innerHTML = '';
    list.forEach(p => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'pl-item';
      b.innerHTML = '<b></b><small></small>';
      b.firstChild.textContent = p.district?p.name+', '+p.district:p.name;
      b.lastChild.textContent = [p.region && p.region !== p.name ? p.region : '', p.country].filter(Boolean).join(', ');
      b.addEventListener('click', async () => {
        box.hidden = true; PL.$('cityInput').value = p.name; PL.$('countryInput').value = p.country;
        await fetchPrayerByCoords(p.lat,p.lng,p.name,p.country,false,p.regionCode,{id:p.id,district:p.district,geoPolicy:p.geoPolicy});
      });
      box.appendChild(b);
    });
  } catch (e) {
    if (my !== searchSeq) return;
    box.innerHTML = '<div class="pl-empty">Не удалось выполнить поиск. Проверьте интернет.</div>';
  }
}

// ---------- Геопозиция ----------
let boundaryPromise=null, boundaryComplete=false, deferredSavedDistrict=0;
async function publicDistricts() {
  if(!globalThis.KunPrayerGeo)return [];
  try{
    if(!boundaryPromise){
      const pending=Promise.all(['moscow-pilot.geojson','chechnya-pilot.geojson'].map(name=>fetch('./data/prayer-geo/'+name).then(r=>r.ok?r.json():null).catch(()=>null))).then(files=>{
        const valid=files.filter(file=>file?.license==='https://opendatacommons.org/licenses/odbl/1-0/'&&Array.isArray(file.features)&&file.features.length>0);
        boundaryComplete=valid.length===files.length;
        // Retry a failed or incomplete local download. Never permanently pin an
        // empty boundary result after starting the application offline.
        if(!boundaryComplete&&boundaryPromise===pending)boundaryPromise=null;
        return valid.flatMap(file=>file.features);
      });
      boundaryPromise=pending;
    }
    return await boundaryPromise;
  }catch(e){boundaryPromise=null;boundaryComplete=false;return [];}
}

async function matchedPublicDistrict(coords){
  const features=await publicDistricts();
  return globalThis.KunPrayerGeo?.matchLocation(coords,features)||null;
}
function setPlaceInputs(name,country) {
  const ci=PL.$('cityInput'),co=PL.$('countryInput');
  if(ci)ci.value=name;if(co)co.value=country;
}
async function resolvePrayerRegion(state) {
  if(!state||state.resolvingRegion||state.place.regionCode||state.place.auto)return;
  state.resolvingRegion=true;
  try {
    // Older manually chosen public city: use the local catalogue, never reverse-GPS.
    const options=await searchPlaces(state.place.city,countryCodeForName(state.place.country),8);
    const city=normCity(state.place.city);
    const matches=options.filter(p=>normCity(p.name)===city&&Math.abs(Number(p.lat)-Number(state.place.lat))<0.15&&Math.abs(Number(p.lng)-Number(state.place.lng))<0.15);
    if(state!==prayerState||matches.length!==1)return;
    const p=matches[0];
    state.place.regionCode=p.regionCode;
    if(fastingCalendarCity(state.place)==='beno_yurt') {
      return fetchPrayerByCoords(BENO_FASTING_POINT.lat,BENO_FASTING_POINT.lng,state.place.city,state.place.country,false,p.regionCode);
    }
    savePrayerLocation(state);displayPrayerSchedule(state);
    if(regionalPrayerCity(state.place))refreshPrayerSchedule(state,true);
  }catch(e){}finally{state.resolvingRegion=false;}
}
function autoLocate() {
  const request=++locationRequest;
  const geo=typeof navigator!=='undefined'&&navigator.geolocation;
  if(!geo){PL.setText('Геопозиция недоступна — выберите город вручную.');PL.$('cityInput')?.focus();return;}
  PL.setText('Определение геопозиции на устройстве…');
  const btn=PL.$('autoLocateBtn');if(btn)btn.disabled=true;
  geo.getCurrentPosition(async pos=>{
    try {
      const match=await matchedPublicDistrict(pos.coords);
      if(request!==locationRequest)return;
      if(!match){PL.setText('Район не определён. Выберите город вручную.');return;}
      // A successful explicit location request selects the local source; a
      // failed or superseded GPS request never changes the saved preference.
      rememberPrayerSourceMode('auto');
      setPlaceInputs(match.city,match.country);
      await fetchPrayerByCoords(match.lat,match.lng,match.city,match.country,true,match.regionCode,match);
    }finally{if(btn)btn.disabled=false;}
  },err=>{
    if(btn)btn.disabled=false;
    if(request!==locationRequest)return;
    PL.setText(err?.code===1?'Геопозиция отключена. Выберите город вручную.':'Не удалось определить район. Выберите город вручную.');
  },{enableHighAccuracy:false,timeout:15000,maximumAge:600000});
}

async function loadSavedLocation() {
  if (prayerState) return refreshPrayerSchedule(prayerState, prayerState.failed);
  if (PL.$('autoLocateBtn')?.disabled) return;
  try {
    const saved = JSON.parse(localStorage.getItem('prayerLocation') || 'null');
    if (saved) {
      if (saved.school !== undefined && PL.$('asrSchoolSelect')) PL.$('asrSchoolSelect').value = String(saved.school);
      if (saved.method === '16') saved.method = '14'; // раньше «ДУМ РФ» ошибочно был методом 16 (Дубай)
      if (saved.method && PL.$('mazhabSelect')) PL.$('mazhabSelect').value = saved.method;
      if (PL.$('cityInput') && saved.city && saved.city !== 'Моё местоположение') PL.$('cityInput').value = saved.city;
      if(saved.auto||saved.geoPolicy==='public-centroid-v1'){
        const request=++locationRequest;
        const features=await publicDistricts();if(request!==locationRequest)return false;
        const stored=saved.geoPolicy==='public-centroid-v1'&&features.find(f=>f.properties?.id===saved.geoId&&f.properties.center.lat===Number(saved.lat)&&f.properties.center.lng===Number(saved.lng));
        const match=stored?{...stored.properties,id:stored.properties.id,lat:stored.properties.center.lat,lng:stored.properties.center.lng,geoPolicy:'public-centroid-v1'}:null;
        // A temporary local boundary failure is not proof that a saved public
        // district is invalid. Keep the unverified preference but do not use or
        // transmit its coordinates; retry verification when connectivity returns.
        if(!match&&saved.geoPolicy==='public-centroid-v1'&&!boundaryComplete){deferredSavedDistrict=request;PL.setText('Район не удалось подтвердить без локальной карты. Повторим после подключения или выберите город вручную.');return false;}
        // Legacy auto cache contained precise coordinate values. Drop, do not re-use or export.
        if(!match){try{localStorage.removeItem('prayerLocation');localStorage.removeItem('prayer_last_response');}catch(e){}PL.setText('Район не определён. Выберите город вручную или определите геопозицию снова.');return false;}
        setPlaceInputs(match.city,match.country);return fetchPrayerByCoords(match.lat,match.lng,match.city,match.country,!!saved.auto,match.regionCode,match);
      }
      if (saved.lat != null && saved.lng != null) {
        const ready = fetchPrayerByCoords(saved.lat, saved.lng, saved.city, saved.country, false, saved.regionCode);
        return Promise.all([ready, resolvePrayerRegion(prayerState)]);
      }
      if (saved.city) { fetchPrayerTimes(saved.city, saved.country); return; }
    }
  } catch (e) { try { localStorage.removeItem('prayerLocation'); } catch (x) {} }
  PL.setText('Выберите город или разрешите определить геопозицию.');
}

function reloadPrayerSettings() {
  const p = prayerState?.place;
  if (p) {
    fetchPrayerByCoords(p.lat, p.lng, p.city, p.country, p.auto, p.regionCode,{id:p.geoId,district:p.district,geoPolicy:p.geoPolicy});
    resolvePrayerRegion(prayerState);
  }
}
PL.$('searchCityBtn')?.addEventListener('click', () => { clearTimeout(searchTimer); runSearch(); });
PL.$('cityInput')?.addEventListener('input', () => { ++searchSeq;const box=PL.$('placeResults');if(box)box.hidden=true; });
PL.$('cityInput')?.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(searchTimer); runSearch(); } });
PL.$('countryFilter')?.addEventListener('change', () => { ++searchSeq;const box=PL.$('placeResults');if(box)box.hidden=true; });
PL.$('autoLocateBtn')?.addEventListener('click', autoLocate);
PL.$('asrSchoolSelect')?.addEventListener('change', reloadPrayerSettings);
PL.$('mazhabSelect')?.addEventListener('change', reloadPrayerSettings);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refreshPrayerSchedule(prayerState);
});
document.addEventListener('kunmusliman:prayer-push-state',()=>{if(!prayerState)return;const state=prayerState;if(backgroundPrayerActive()){for(const day of Object.keys(state.days))if(state.days[day]?.meta.regionalSnapshot||state.days[day]?.meta.officialSource==='moscow-cathedral')delete state.days[day];}displayPrayerSchedule(state);state.snapshotRetry=0;void refreshPrayerSchedule(state,true);});
window.addEventListener('online', async () => {
  if(!prayerState&&deferredSavedDistrict&&deferredSavedDistrict===locationRequest)return loadSavedLocation();
  await refreshPrayerSchedule(prayerState, true);
  await resolvePrayerRegion(prayerState);
});
window.addEventListener('pageshow', () => refreshPrayerSchedule(prayerState));
setTimeout(loadSavedLocation, 500);
function prayerClockTick() {
  refreshPrayerSchedule(prayerState);
  setTimeout(prayerClockTick, 60000 - Date.now() % 60000 + 20);
}
prayerClockTick();
