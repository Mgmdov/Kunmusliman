/* Explicitly dated public schedules; never send coordinates to a new endpoint. */
(function(root){'use strict';
 const keys=['fajr','sunrise','dhuhr','asr','maghrib','isha'], labels={
 'assolat-regional':['ДУМ ЧР через Assolat · региональный календарь','https://namaz.islam95.ru/'],
 'dagestan-mosque':['Центральная Джума-мечеть Махачкалы','https://masdjid.ru/prayer-time/mahachkala/'],
 'moscow-council':['Совет муфтиев России · Москва','https://www.muslim.ru/hayat/'],
 'moscow-umma':['Местное расписание Umma.ru · Москва','https://umma.ru/raspisanie-namaza/moscow']};
 const chechen={'грозный':'grozny',grozny:'grozny',groznyy:'grozny',groznyj:'grozny','ачхой-мартан':'achkhoy','achkhoy-martan':'achkhoy','гудермес':'gudermes',gudermes:'gudermes','наурская':'naursky',naurskaya:'naursky','шали':'shali',shali:'shali','урус-мартан':'urus_martan','urus-martan':'urus_martan'};
 const normalize=s=>String(s||'').trim().toLowerCase().replace(/[‐-–]/g,'-');
 const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
 function id(p){if(!p||p.sourceMode==='calculated'||p.method!=='14'||p.school!=='0')return null;const n=normalize(p.city);
  if(p.regionCode==='RU-CE')return chechen[n]||null;
  if(p.regionCode==='RU-MOW'&&['москва','moscow','moskva'].includes(n))return 'moscow';
  if((p.regionCode==='RU-DA'||p.regionCode==='OTHER')&&['махачкала','makhachkala','анжи'].includes(n)&&Math.abs(Number(p.lat)-42.97782)<0.02&&Math.abs(Number(p.lng)-47.50027)<0.02)return 'makhachkala';
  return null;}
 function resolve(data,p,day){const city=id(p);if(!city||!/^\d\d-\d\d-\d{4}$/.test(day))return null;const date=day.split('-').reverse().join('-');if(!validDate(date)||data?.version!==1||!Array.isArray(data.datasets))return null;
  for(const d of data.datasets){if(!labels[d.source]||d.timezone!=='Europe/Moscow'||d.method!=='local'||d.school!=='standard'||!validDate(d.verifiedOn)||!Array.isArray(d.scope)||!d.scope.includes(city)||!Array.isArray(d.rows))continue;
   if(d.source==='moscow-council'&&(city!=='moscow'||date!==d.verifiedOn)||d.source==='moscow-umma'&&(city!=='moscow'||date.slice(0,7)!==d.verifiedOn.slice(0,7)||date<d.verifiedOn)||d.source==='dagestan-mosque'&&city!=='makhachkala'||d.source==='assolat-regional'&&!Object.values(chechen).includes(city))continue;
   const matches=d.rows.filter(r=>r.date===date);if(matches.length!==1)continue;const row=matches[0];let prev='',timings={};for(const k of keys){const t=row.times?.[k];if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t||'')||t<=prev||d.source==='assolat-regional'&&k==='dhuhr'&&t!=='12:30'){timings=null;break;}prev=t;timings[k[0].toUpperCase()+k.slice(1)]=date+'T'+t+':00+03:00';}
   if(timings)return {timings,date:{gregorian:{date:day}},meta:{timezone:'Europe/Moscow',regionalSnapshot:d.source,officialCity:city,verifiedOn:d.verifiedOn}};
  }return null;
 }
 let pending=null,until=0;const key='kunRegionalPrayerMonthSnapshotsV1';
 async function load(){if(pending&&Date.now()<until)return pending;until=Date.now()+5*60000;pending=(async()=>{try{const r=await fetch('./data/prayer-geo/regional-official.json',{cache:'no-store'});if(r.ok){const data=await r.json();if(data?.version===1&&Array.isArray(data.datasets)){try{localStorage.setItem(key,JSON.stringify(data));}catch(_){}return data;}}}catch(_){}try{return JSON.parse(localStorage.getItem(key)||'null');}catch(_){return null;}})();return pending;}
 async function day(p,day){return id(p)?resolve(await load(),p,day):null;}
 function cacheAllowed(p,day,record){return record?.meta?.officialCity===id(p)&&!!labels[record?.meta?.regionalSnapshot]&&record.date?.gregorian?.date===day;}
 root.KunRegionalPrayerSnapshots=Object.freeze({id,resolve,day,cacheAllowed,labels});
})(globalThis);
