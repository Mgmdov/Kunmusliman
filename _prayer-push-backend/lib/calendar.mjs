import regional from './regional.cjs';
import policy from './worker-policy.cjs';
export async function fetchOfficialEvents(city,now,fetcher=fetch){
  if(!policy.supportedCity(city)||!Number.isSafeInteger(now))return [];
  const days=[0,1,2].map(n=>regional.moscowDay(now+n*86400000));const months=new Map();
  const byDay=await Promise.all(days.map(async day=>{
    const [year,month]=day.split('-').map(Number);
    const key=`${year}-${month}`;
    if(!months.has(key))months.set(key,(async()=>{
      const u=new URL(`https://assolat.ru/api/namaz/${year}/${month}`);u.searchParams.set('city',city);
      try{const r=await fetcher(u,{redirect:'error',signal:AbortSignal.timeout(6000)});if(r.ok){const s=await r.text();if(s.length<50000)return JSON.parse(s);}}catch{}
      return null;
    })());
    return regional.regionalPrayerEvents(await months.get(key),city,day)??[];
  }));
  return byDay.flat();
}
