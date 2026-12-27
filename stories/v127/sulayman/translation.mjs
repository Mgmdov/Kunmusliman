const BASES=['https://api.alquran.cloud/v1','https://alquran.api.alislam.ru/v1'];
export const TRANSLATORS=Object.freeze({'ru.kuliev':'Эльмир Кулиев','ru.osmanov':'Магомед-Нури Османов','ru.abuadel':'Абу Адель','ru.krachkovsky':'Игнатий Крачковский','ru.porokhova':'Валерия Порохова','ru.sablukov':'Гордий Саблуков'});
export async function loadSulaymanTranslations(edition='ru.kuliev',{signal}={}){
 if(!Object.hasOwn(TRANSLATORS,edition))throw new Error('Неизвестный перевод');
 // One request, validate all 30 ayahs, their identifiers and selected edition.
 for(const base of BASES){
  if(signal?.aborted)throw new DOMException('Aborted','AbortError');
  const ctrl=new AbortController(),abort=()=>ctrl.abort();signal?.addEventListener('abort',abort,{once:true});const timer=setTimeout(abort,12000);
  try{
   const r=await fetch(base+'/surah/27/'+edition,{signal:ctrl.signal});if(!r.ok)throw Error('http');
   const j=await r.json(),d=j?.data;if(j.code!==200||d?.number!==27||d?.edition?.identifier!==edition||!Array.isArray(d?.ayahs))throw Error('mismatch');
   const texts={};for(let ayah=15;ayah<=44;ayah++){
    const rows=d.ayahs.filter(a=>a.numberInSurah===ayah);if(rows.length!==1||rows[0].number!==3159+ayah||typeof rows[0].text!=='string'||!rows[0].text.trim())throw Error('ayah mismatch');
    texts[ayah]=rows[0].text.trim();
   }
   return {edition,translator:TRANSLATORS[edition],texts};
  }catch(e){if(signal?.aborted)throw e}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
 }
 throw Error('Точный перевод аятов 27:15–44 недоступен');
}
