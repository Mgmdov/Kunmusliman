/* One source of adjusted prayer times for view, countdown and local alerts.
 * Offsets are scoped to public city/method/timezone, not precise coordinates. */
(function(root){'use strict';
 const KEYS=['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'],MINUTE=60000;
 function emptyOffsets(){return Object.fromEntries(KEYS.map(k=>[k,0]));}
 function normalizeOffsets(value){if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==KEYS.length||!KEYS.every(k=>Object.hasOwn(value,k)&&Number.isInteger(value[k])&&Math.abs(value[k])<=30))return null;return Object.fromEntries(KEYS.map(k=>[k,value[k]]));}
 function parts(at,tz){const x={};for(const p of new Intl.DateTimeFormat('en-GB',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(at)))x[p.type]=p.value;return {date:x.year+'-'+x.month+'-'+x.day,time:x.hour+':'+x.minute};}
 function adjustDay(timings,values,tz){const offsets=normalizeOffsets(values);if(!offsets||!timings||!tz)return null;try{const out={};let previous=-Infinity,date=null;for(const key of KEYS){const original=Date.parse(timings[key]);if(!Number.isFinite(original))return null;const p=parts(original,tz),adjusted=original+offsets[key]*MINUTE,q=parts(adjusted,tz);if((date&&date!==p.date)||p.date!==q.date||adjusted<=previous)return null;date=p.date;previous=adjusted;out[key]={at:adjusted,time:q.time,date:q.date,baseAt:original,baseTime:p.time};}return out;}catch(_){return null;}}
 function nightThird(maghrib,nextFajr){if(!Number.isFinite(maghrib)||!Number.isFinite(nextFajr)||nextFajr<=maghrib||nextFajr-maghrib>86400000)return null;return Math.ceil((nextFajr-(nextFajr-maghrib)/3)/MINUTE)*MINUTE;}
 function nextNight(events,now){if(!Array.isArray(events)||!Number.isFinite(now))return null;for(const m of events.filter(e=>e.key==='Maghrib'&&Number.isFinite(e.at)).sort((a,b)=>a.at-b.at)){const f=events.filter(e=>e.key==='Fajr'&&e.at>m.at).sort((a,b)=>a.at-b.at)[0];if(!f||f.at<=now)continue;const at=nightThird(m.at,f.at);if(at!==null)return {at,maghrib:m.at,fajr:f.at};}return null;}
 function scope(place,tz){const clean=x=>String(x??'').trim().normalize('NFKC').toLowerCase().slice(0,120);return JSON.stringify([clean(place?.country),clean(place?.regionCode),clean(place?.city),clean(place?.district),clean(place?.method),clean(place?.school),clean(tz)]);}
 const STORE='kunPrayerCorrectionsV120',NIGHT='kunPrayerTahajjudV120';
 function records(storage){try{const x=JSON.parse(storage?.getItem(STORE)||'{}');return x&&typeof x==='object'&&!Array.isArray(x)?x:{}}catch(_){return {}}}
 function loadCorrections(storage,place,tz){return normalizeOffsets(records(storage)[scope(place,tz)])||emptyOffsets();}
 function saveCorrections(storage,place,tz,values){const v=normalizeOffsets(values);if(!v)return false;try{const r=records(storage),key=scope(place,tz);delete r[key];if(KEYS.some(k=>v[k]!==0))r[key]=v;const entries=Object.entries(r).slice(-30);storage.setItem(STORE,JSON.stringify(Object.fromEntries(entries)));return true;}catch(_){return false;}}
 function readNight(storage){try{return storage?.getItem(NIGHT)==='1'}catch(_){return false;}}
 function saveNight(storage,value){try{storage.setItem(NIGHT,value?'1':'0');return true}catch(_){return false;}}
 const api={KEYS,emptyOffsets,normalizeOffsets,adjustDay,nightThird,nextNight,scope,loadCorrections,saveCorrections,readNight,saveNight};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.KunPrayerAdjustments=api;
})(typeof window!=='undefined'?window:globalThis);
