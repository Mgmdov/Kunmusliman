import {SURAH,FIRST,LAST,GLOBAL_FIRST} from './story-data.mjs';
const BASES=['https://api.alquran.cloud/v1','https://alquran.api.alislam.ru/v1'];
export const TRANSLATORS=Object.freeze({'ru.kuliev':'Эльмир Кулиев','ru.osmanov':'Магомед-Нури Османов','ru.abuadel':'Абу Адель','ru.krachkovsky':'Игнатий Крачковский','ru.porokhova':'Валерия Порохова','ru.sablukov':'Гордий Саблуков'});
const abortError=()=>new DOMException('Aborted','AbortError');
function validateRange(j,edition){
 const data=j?.data;if(j?.code!==200||data?.number!==SURAH||data?.edition?.identifier!==edition||!Array.isArray(data.ayahs))throw Error('mismatch');
 const rows=data.ayahs.filter(a=>Number.isInteger(a?.numberInSurah)&&a.numberInSurah>=FIRST&&a.numberInSurah<=LAST);
 if(rows.length!==LAST-FIRST+1)throw Error('range');
 const texts={};for(const row of rows){const a=row.numberInSurah;if(Object.hasOwn(texts,a)||row.number!==GLOBAL_FIRST+a-FIRST||typeof row.text!=='string'||!row.text.trim()||row.text.length>5000)throw Error('verse');texts[a]=row.text}
 for(let a=FIRST;a<=LAST;a++)if(!Object.hasOwn(texts,a))throw Error('missing');
 return texts;
}
async function request(url,signal){
 if(signal?.aborted)throw abortError();
 const ctrl=new AbortController(),abort=()=>ctrl.abort();signal?.addEventListener('abort',abort,{once:true});const timer=setTimeout(abort,9000);
 try{const response=await fetch(url,{signal:ctrl.signal});if(!response.ok)throw Error('http');return await response.json()}
 finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
}
export async function loadNuhTranslations(edition='ru.kuliev',{signal}={}){
 if(!Object.hasOwn(TRANSLATORS,edition))throw Error('Неизвестный перевод');
 // A single range request, rather than 25 simultaneous requests, avoids
 // exhausting the phone or the translation API. Validate every selected ayah.
 for(const base of BASES){
  try{const j=await request(base+'/surah/11/'+edition+'?offset=24&limit=25',signal);const texts=validateRange(j,edition);return {edition,translator:TRANSLATORS[edition],texts}}
  catch(e){if(signal?.aborted)throw abortError()}
 }
 // Some mirrors ignore the ranged-surah endpoint: fall back to individual
 // exact ayahs, with four workers and strict surah, local/global ID, edition checks.
 const texts={};let cursor=FIRST,failed=false;
 async function worker(){
  while(cursor<=LAST&&!failed){const a=cursor++;let found=false;
   for(const base of BASES){try{
    const j=await request(base+'/ayah/11:'+a+'/'+edition,signal),d=j?.data;
    if(j?.code!==200||d?.surah?.number!==SURAH||d?.numberInSurah!==a||d?.number!==GLOBAL_FIRST+a-FIRST||d?.edition?.identifier!==edition||typeof d.text!=='string'||!d.text.trim()||d.text.length>5000)throw Error('mismatch');
    texts[a]=d.text;found=true;break;
   }catch(e){if(signal?.aborted)throw abortError()}}
   if(!found){failed=true;throw Error('Точный перевод аята 11:'+a+' недоступен')}
  }
 }
 await Promise.all(Array.from({length:4},worker));for(let a=FIRST;a<=LAST;a++)if(!Object.hasOwn(texts,a))throw Error('Неполный перевод');
 return {edition,translator:TRANSLATORS[edition],texts};
}
