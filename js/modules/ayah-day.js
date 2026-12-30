const AYAT_FALLBACK = [
 {arabic:'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ',translation:'Хвала Аллаху, Господу миров',source:'Аль-Фатиха, 1:2'},
 {arabic:'إِنَّ ٱللَّهَ مَعَ ٱلصَّـٰبِرِينَ',translation:'Поистине, Аллах — с терпеливыми',source:'Аль-Бакара, 2:153'},
 {arabic:'فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا',translation:'Поистине, за каждой тягостью наступает облегчение',source:'Аш-Шарх, 94:5'},
 {arabic:'قُلْ هُوَ ٱللَّهُ أَحَدٌ ٱللَّهُ ٱلصَّمَدُ',translation:'Скажи: Он — Аллах Единый, Аллах Самодостаточный',source:'Аль-Ихляс, 112:1–2'}
];
// 100 разных аятов: диапазон 2:1–2:100 (глобальные номера 8–107 в стандартной нумерации).
const AYAH_POOL = Array.from({length:100},(_,i)=>8+i);
let activeAyah=AYAT_FALLBACK[0],dailyChoice=null,ayahRequest=0;
const ayahPoolNumber=n=>Number.isSafeInteger(n)&&n>=8&&n<=107;
const validAyahText=v=>typeof v==='string'&&v.trim().length>0&&v.length<=12000;
function renderAyah(a){activeAyah=a;const put=(id,v)=>{const el=document.getElementById(id);if(el)el.textContent=v;};put('fullAyahArabic',a.arabic);put('fullAyahTranslation',a.translation);put('fullAyahSource',a.source);put('homeAyahArabic',a.arabic);put('homeAyahTranslation',a.translation);const widget=document.getElementById('ayahWidget');if(widget)widget.style.display='';}
function ayahFallback(n){return AYAT_FALLBACK[(ayahPoolNumber(n)?n:0)%AYAT_FALLBACK.length];}
function validDailyCache(a,n){return a?.number===n&&a.surah===2&&a.numberInSurah===n-7&&a.editions==='quran-uthmani,ru.kuliev'&&validAyahText(a.arabic)&&validAyahText(a.translation)&&a.source==='Аль-Бакара, 2:'+(n-7);}
async function loadAyahNumber(n){
 if(!ayahPoolNumber(n))return ayahFallback(n);
 const cacheKey='ayah_cache_v3_'+n;
 // Old unvalidated entries stay on disk but cannot be used as trusted text.
 try{const a=JSON.parse(localStorage.getItem(cacheKey)||'null');if(validDailyCache(a,n))return a;}catch(_){}
 try{
  const r=await fetch(`https://api.alquran.cloud/v1/ayah/${n}/editions/quran-uthmani,ru.kuliev`);
  if(!r.ok)throw Error('network');const j=await r.json();if(j.code!==200||!Array.isArray(j.data)||j.data.length!==2)throw Error('bad response');
  const ar=j.data.find(x=>x?.edition?.identifier==='quran-uthmani'),ru=j.data.find(x=>x?.edition?.identifier==='ru.kuliev');
  const valid=x=>x?.number===n&&x?.surah?.number===2&&x?.numberInSurah===n-7&&validAyahText(x.text);
  if(!valid(ar)||!valid(ru))throw Error('verse/edition mismatch');
  const a={number:n,surah:2,numberInSurah:n-7,editions:'quran-uthmani,ru.kuliev',arabic:ar.text,translation:ru.text,source:'Аль-Бакара, 2:'+(n-7)};
  try{localStorage.setItem(cacheKey,JSON.stringify(a));}catch(_){}
  return a;
 }catch(_){return ayahFallback(n);}
}
function ayahLocalDay(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function saveDailyChoice(day,number){dailyChoice={date:day,number};try{localStorage.setItem('daily_ayah_v2',JSON.stringify(dailyChoice));}catch(_){}return number;}
function getDailyIndex(){
 const day=ayahLocalDay();if(dailyChoice?.date===day&&ayahPoolNumber(dailyChoice.number))return dailyChoice.number;
 let saved;try{saved=JSON.parse(localStorage.getItem('daily_ayah_v2')||'null');}catch(_){}
 if(saved?.date===day&&ayahPoolNumber(saved.number)){dailyChoice=saved;return saved.number;}
 return saveDailyChoice(day,AYAH_POOL[Math.floor(Math.random()*AYAH_POOL.length)]);
}
async function renderDailyRequest(n){const request=++ayahRequest;const a=await loadAyahNumber(n);if(request===ayahRequest)renderAyah(a);}
async function displayDailyAyah(){return renderDailyRequest(getDailyIndex());}
async function refreshAyah(){
 const current=getDailyIndex(),remaining=AYAH_POOL.filter(n=>n!==current),next=remaining[Math.floor(Math.random()*remaining.length)];
 return renderDailyRequest(saveDailyChoice(ayahLocalDay(),next));
}
document.getElementById('refreshAyahBtn')?.addEventListener('click',refreshAyah);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&dailyChoice&&dailyChoice.date!==ayahLocalDay())displayDailyAyah();});
setTimeout(displayDailyAyah,350);
