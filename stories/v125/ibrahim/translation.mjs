const BASES=['https://api.alquran.cloud/v1','https://alquran.api.alislam.ru/v1'];
export const TRANSLATORS=Object.freeze({'ru.kuliev':'Эльмир Кулиев','ru.osmanov':'Магомед-Нури Османов','ru.abuadel':'Абу Адель','ru.krachkovsky':'Игнатий Крачковский','ru.porokhova':'Валерия Порохова','ru.sablukov':'Гордий Саблуков'});
export async function loadIbrahimTranslations(edition='ru.kuliev',{signal}={}){
 if(!Object.hasOwn(TRANSLATORS,edition))throw new Error('Неизвестный перевод');
 async function read(ayah){
  for(const base of BASES){
   if(signal?.aborted)throw new DOMException('Aborted','AbortError');
   const ctrl=new AbortController(),abort=()=>ctrl.abort();signal?.addEventListener('abort',abort,{once:true});const timer=setTimeout(abort,7500);
   try{
    const r=await fetch(base+'/ayah/6:'+ayah+'/'+edition,{signal:ctrl.signal});if(!r.ok)throw Error('http');
    const j=await r.json(),d=j?.data;
    if(j.code!==200||d?.surah?.number!==6||d?.numberInSurah!==ayah||d?.edition?.identifier!==edition||typeof d.text!=='string'||!d.text.trim())throw Error('mismatch');
    return [ayah,d.text];
   }catch(e){if(signal?.aborted)throw e}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
  }
  throw Error('Точный перевод аята 6:'+ayah+' недоступен');
 }
 const rows=await Promise.all([75,76,77,78,79].map(read));
 return {edition,translator:TRANSLATORS[edition],texts:Object.fromEntries(rows)};
}
