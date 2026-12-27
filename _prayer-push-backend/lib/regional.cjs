'use strict';
const cities=new Set(['grozny','achkhoy','gudermes','shali','urus_martan']);
const timeRE=/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/;
const sequence=['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'];
function moscowDay(instant) { return new Date(instant+3*3600000).toISOString().slice(0,10); }
function regionalPrayerEvents(payload,city,day){
 if(!cities.has(city)||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(day)||payload?.city!==city||
    payload.year!==Number(day.slice(0,4))||payload.month!==Number(day.slice(5,7))||
    !Array.isArray(payload.data)||payload.data.length>31)return null;
 const matches=payload.data.filter(r=>r?.date===day);
 if(matches.length!==1)return null;
 const out=[];let previous='';
 for(const key of sequence){
   const t=matches[0][key.toLowerCase()];if(typeof t!=='string'||!timeRE.test(t)||t<=previous||key==='Dhuhr'&&t!=='12:30')return null;
   previous=t;
   if(key!=='Sunrise'){const at=Date.parse(day+'T'+t+':00+03:00');if(!Number.isSafeInteger(at))return null;out.push({key,at});}
 }
 return out;
}
module.exports={regionalPrayerEvents,moscowDay};
