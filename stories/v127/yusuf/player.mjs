/* User gesture, one HTMLAudioElement, selected exact per-ayah source snapshot.
 * Does not touch the main reader, profile, rewards or hatm. */
import {yusufEpisode} from './episodes.mjs';
const SILENT_SECONDS=11,TRANSITION_SECONDS=1.25,pad=n=>String(n).padStart(3,'0');
export const YUSUF_RECITER='Мишари Альфасы';
export function yusufAudioUrls(ayah){
 if(!Number.isInteger(ayah)||ayah<1||ayah>111)return [];
 // Surah 12 starts at global ayah ID 1597, verified against AlQuran Cloud.
 return ['https://everyayah.com/data/Alafasy_128kbps/012'+pad(ayah)+'.mp3','https://cdn.islamic.network/quran/audio/128/ar.alafasy/'+(1596+ayah)+'.mp3'];
}
function validateRecitation(value,ep){
 const count=ep.last-ep.first+1;
 if(value===undefined)return {id:'ar.alafasy',name:YUSUF_RECITER,verses:Array.from({length:count},(_,i)=>({surah:12,ayah:ep.first+i,urls:yusufAudioUrls(ep.first+i)}))};
 if(!value||typeof value.id!=='string'||typeof value.name!=='string'||!value.name.trim()||!Array.isArray(value.verses)||value.verses.length!==count)return null;
 const verses=[];for(let i=0;i<count;i++){const rows=value.verses.filter(v=>v?.surah===12&&v?.ayah===ep.first+i);const ayah=rows[0];if(rows.length!==1||!Array.isArray(ayah.urls))return null;
  const urls=[...new Set(ayah.urls.filter(url=>typeof url==='string'&&url.startsWith('https://')))];if(!urls.length)return null;
  verses.push({surah:12,ayah:ep.first+i,urls});
 }
 return {id:value.id,name:value.name.trim(),verses};
}
export function createYusufStoryPlayer({episode,frame,onState=()=>{},recitation}={}){
 const ep=yusufEpisode(episode);if(!ep)throw Error('Unknown Yusuf episode');
 const FIRST=ep.first,LAST=ep.last,COUNT=LAST-FIRST+1;
 const chosen=validateRecitation(recitation,ep);
 const urlsAt=i=>chosen?.verses[i]?.urls||[];
 if(!frame)throw Error('Yusuf story requires an iframe');
 const audio=new Audio();audio.preload='auto';
 let index=0,mode='recitation',phase='ready',message='',sourceIndex=0,source='',generation=0,disposed=false,frameReady=false;
 let position=0,duration=0,elapsed=0,complete=false,transitionElapsed=0,motionTime=0,tailTime=0,raf=0,last=null,loadTimer=0,pausedFrom='ready',translation=null,translationFailure='';
 const safeSeconds=n=>Number.isFinite(n)&&n>=0?n:0;
 const readTime=()=>Math.max(SILENT_SECONDS,(translation?.texts[FIRST+index]||'').trim().split(/\s+/).filter(Boolean).length/2.5+2);
 const running=()=>['loading','playing','holding','transitioning'].includes(phase);
 const state=()=>({index,ayah:FIRST+index,verse:'12:'+(FIRST+index),episode:ep.id,episodeTitle:ep.title,surah:12,first:FIRST,last:LAST,reciter:chosen?.name??String(recitation?.name||'Выбранный чтец'),reciterId:chosen?.id??String(recitation?.id||''),phase,mode,ended:phase==='ended',running:running(),position,duration,elapsed,motionTime,tailTime,minReadSeconds:readTime(),message,frameReady,transition:Math.min(1,transitionElapsed/TRANSITION_SECONDS),transitioning:phase==='transitioning'||phase==='paused'&&pausedFrom==='transitioning',nextIndex:index<COUNT-1?index+1:null,translation:translation?.texts[FIRST+index]??null,translator:translation?.translator??null,edition:translation?.edition??null,translationStatus:translation?'ready':translationFailure?'error':'loading',translationError:translationFailure});
 function timeline(){try{const t=frame.contentWindow?.KunYusufStoryTimeline;return t?.episode===ep.id?t:null}catch(_){return null}}
 function emit(){
  if(disposed)return;const t=timeline();frameReady=!!t;
  const s=state();try{t?.update(s)}catch(_){}try{onState(s)}catch(_){}
 }
 function syncPosition(){
  if(mode==='recitation'&&(phase==='playing'||phase==='loading'||phase==='paused')&&source&&audio.readyState>0&&(!audio.currentSrc||audio.currentSrc===source)){
   position=safeSeconds(audio.currentTime);
   duration=safeSeconds(audio.duration)||duration;
  }
 }
 function cancelLoadTimer(){clearTimeout(loadTimer);loadTimer=0;}
 function stopSource(){
  generation++;cancelLoadTimer();source='';
  try{audio.pause();audio.removeAttribute('src');audio.load();}catch(_){}
 }
 function clearLoop(){cancelAnimationFrame(raf);raf=0;last=null;}
 function schedule(){if(!raf&&running()&&!disposed&&!document.hidden)raf=requestAnimationFrame(tick);}
 function finishScene(){
  if(disposed)return;
  // No verse is skipped: recited audio must emit ended before this condition.
  if(mode==='recitation'&&!complete)return;
  if(elapsed+0.001<readTime())return;
  if(index===COUNT-1){if(tailTime<1.8)return;phase='ended';message='История завершилась';clearLoop();emit();return;}
  // Let the next visual unfold entirely in the natural silence between
  // ayahs. Keep the current exact translation visible during the morph.
  transitionElapsed=0;phase='transitioning';message='Следующий аят';last=null;emit();schedule();
 }
 function completeTransition(){
  if(phase!=='transitioning'||transitionElapsed<TRANSITION_SECONDS)return;
  index++;elapsed=position=duration=transitionElapsed=tailTime=0;complete=false;
  if(mode==='silent'){phase='playing';message='Чтение без звука';duration=readTime();emit();schedule();return;}
  loadVerse(0);
 }
 function tick(ts){
  raf=0;if(!running()||disposed||document.hidden){last=null;return;}
  const dt=last===null?0:Math.min(.25,Math.max(0,(ts-last)/1000));last=ts;
  if(phase==='playing'||phase==='holding'){elapsed+=dt;if(mode==='silent'){duration=readTime();position=Math.min(duration,elapsed);}}
  const finalTail=index===COUNT-1&&(mode==='silent'||complete)&&elapsed>=readTime();
  if(finalTail){tailTime=Math.min(1.8,tailTime+dt);const u=tailTime/1.8;motionTime+=dt*(1-u*u*(3-2*u));}
  else if(phase!=='loading'||index>0||elapsed>0)motionTime+=dt;
  if(mode==='recitation')syncPosition();
  if(phase==='transitioning'){transitionElapsed=Math.min(TRANSITION_SECONDS,transitionElapsed+dt);completeTransition();}
  else if(mode==='silent'&&elapsed>=readTime())finishScene();
  else if(mode==='recitation'&&complete&&elapsed>=readTime())finishScene();
  emit();schedule();
 }
 function fail(detail){
  if(disposed)return;
  stopSource();phase='error';message=detail||'Запись недоступна. Повторите попытку или откройте историю без звука.';clearLoop();emit();
 }
 function loadFailed(){
  if(disposed||mode!=='recitation'||!source||!running())return;
  syncPosition();
  // Switch equivalent recording only before any syllable has played. A
  // mid-ayah interruption cannot silently restart or skip the verse.
  if(position<.1&&sourceIndex+1<urlsAt(index).length){loadVerse(sourceIndex+1);return;}
  fail('Чтение прервано. Повторите текущий аят или продолжите без звука.');
 }
 function armLoadTimeout(){
  cancelLoadTimer();const token=generation;
  loadTimer=setTimeout(()=>{if(token===generation&&phase==='loading')loadFailed()},18000);
 }
 function requestPlay(token){
  let p;try{p=audio.play()}catch(_){loadFailed();return;}
  if(p&&typeof p.catch==='function')p.catch(e=>{
   if(disposed||token!==generation||phase!=='loading')return;
   if(e?.name==='NotAllowedError'){cancelLoadTimer();pausedFrom='loading';phase='paused';message='Нажмите «Включить чтение», чтобы разрешить звук.';clearLoop();emit();return;}
   if(e?.name==='AbortError')return;
   loadFailed();
  });
 }
 function loadVerse(nextSource){
  if(disposed)return;
  stopSource();mode='recitation';complete=false;position=duration=0;sourceIndex=nextSource;source=urlsAt(index)[sourceIndex];
  if(!source){fail('Для выбранного чтеца запись этого аята недоступна. Выберите чтение без звука.');return;}
  phase='loading';message='Загрузка чтения';last=null;const token=generation;
  // The actual user click invokes the first play synchronously; subsequent
  // ayahs reuse the very same unlocked element and preserve natural endings.
  audio.src=source;emit();armLoadTimeout();requestPlay(token);schedule();
 }
 function start(){
  if(disposed)return false;
  frameReady=!!timeline();if(!frameReady){message='История загружается. Нажмите «Включить чтение», когда она откроется.';emit();return false;}
  if(running())return true;
  if(!translation){message=translationFailure?'Точный перевод недоступен. Повторите загрузку.':'Загружается выбранный перевод Корана. Нажмите «Включить чтение», когда он откроется.';emit();return false;}
  if(phase==='ended'){return replay();}
  if(phase==='paused'){
   if(pausedFrom==='transitioning'){phase='transitioning';message='Следующий аят';last=null;emit();schedule();return true;}
   if(mode==='silent'){phase='playing';message='Чтение без звука';last=null;emit();schedule();return true;}
   if(complete||pausedFrom==='holding'){phase='holding';message='Перевод на экране';last=null;emit();schedule();return true;}
   if(source){phase='loading';message='Загрузка чтения';last=null;emit();armLoadTimeout();requestPlay(generation);schedule();return true;}
  }
  if(phase==='error'){elapsed=0;complete=false;position=duration=0;}
  mode='recitation';message='';loadVerse(0);return true;
 }
 function pause(){
  if(disposed||!running())return false;
  pausedFrom=phase;phase='paused';message='Пауза';cancelLoadTimer();clearLoop();
  if(mode==='recitation'&&!complete){try{audio.pause()}catch(_){}syncPosition();}
  emit();return true;
 }
 function toggle(){return running()?pause():start();}
 function replay(){const wasSilent=mode==='silent';stop();return wasSilent?silent():start();}
 function silent(){
  if(disposed||!timeline()||!translation){emit();return false;}
  stopSource();mode='silent';if(phase==='ended')index=0;
  elapsed=position=transitionElapsed=tailTime=0;duration=readTime();complete=true;phase='playing';message='Чтение без звука';last=null;emit();schedule();return true;
 }
 function stop(){
  if(disposed)return;
  phase='ready';mode='recitation';message='';stopSource();clearLoop();
  index=position=duration=elapsed=transitionElapsed=motionTime=tailTime=0;complete=false;pausedFrom='ready';emit();
 }
 function setTranslations(data){
  if(disposed||!data||typeof data.edition!=='string'||typeof data.translator!=='string'||!data.translator.trim()||!data.texts)return false;
  const texts={};for(let ayah=FIRST;ayah<=LAST;ayah++){
   const text=data.texts[ayah];if(typeof text!=='string'||!text.trim()||text.length>5000)return false;texts[ayah]=text.trim();
  }
  translation={edition:data.edition,translator:data.translator.trim(),texts};translationFailure='';if(phase==='ready')message='';emit();return true;
 }
 function setTranslationError(reason){if(disposed||translation)return;translationFailure=String(reason||'Точный перевод недоступен');emit();}
 const handlers={
  playing(){if(disposed||mode!=='recitation'||phase!=='loading'||!source)return;cancelLoadTimer();phase='playing';syncPosition();message='';last=null;emit();schedule();},
  waiting(){if(disposed||mode!=='recitation'||phase!=='playing'||!source)return;syncPosition();phase='loading';message='Чтение загружается…';armLoadTimeout();emit();schedule();},
  durationchange(){if(disposed||mode!=='recitation'||!source||complete)return;duration=safeSeconds(audio.duration)||duration;emit();},
  timeupdate(){if(disposed||mode!=='recitation'||!source||complete||phase==='paused')return;syncPosition();},
  ended(){if(disposed||mode!=='recitation'||!source||!audio.ended||!running()||complete)return;cancelLoadTimer();position=safeSeconds(audio.currentTime);duration=safeSeconds(audio.duration)||position;complete=true;phase='holding';message='Перевод на экране';last=null;emit();finishScene();schedule();},
  error(){if(!disposed&&source&&audio.error)loadFailed();},
  pause(){if(disposed||mode!=='recitation'||!source||audio.ended||!audio.paused||phase!=='playing')return;pause();},
 };
 for(const [name,handler] of Object.entries(handlers))audio.addEventListener(name,handler);
 function visibility(){if(document.hidden&&running())pause();}
 function onLoad(){if(!disposed){emit();}}
 document.addEventListener('visibilitychange',visibility);frame.addEventListener('load',onLoad);
 const bridge=Object.freeze({
  toggleFromFrame(sender){if(!disposed&&sender===frame.contentWindow&&timeline())return toggle();return false;},
  readyFromFrame(sender){if(!disposed&&sender===frame.contentWindow&&timeline()){emit();return true;}return false;}
 });
 window.KunYusufStoryAudio=bridge;
 function destroy(){
  if(disposed)return;
  stop();disposed=true;clearLoop();stopSource();
  for(const [name,handler] of Object.entries(handlers))audio.removeEventListener(name,handler);
  document.removeEventListener('visibilitychange',visibility);frame.removeEventListener('load',onLoad);
  if(window.KunYusufStoryAudio===bridge)delete window.KunYusufStoryAudio;
 }
 emit();
 return Object.freeze({start,pause,toggle,replay,silent,stop,destroy,state,setTranslations,setTranslationError});
}
