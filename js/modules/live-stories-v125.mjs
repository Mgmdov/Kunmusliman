// The story renderer, translations and audio are loaded only after opening.
const STORIES=Object.freeze({
 ibrahim:Object.freeze({title:'Знамения для Ибрахима',reference:'сура Аль-Анам, 6:75–79',surah:6,first:75,last:79,factory:'createIbrahimStoryPlayer',translations:'loadIbrahimTranslations'}),
 yunus:Object.freeze({title:'Юнус — мольба из мрака',reference:'сура Аль-Анбия, 21:87–88',surah:21,first:87,last:88,factory:'createYunusStoryPlayer',translations:'loadYunusTranslations'})
});
let active=null,pendingBack=false;
function closeStory({fromPop=false}={}){
 const a=active;if(!a)return;active=null;a.abort.abort();clearTimeout(a.timer);
 a.player?.destroy();
 a.frame.remove();a.dialog.close();a.dialog.remove();
 document.body.style.overflow=a.prevOverflow;
 if(!fromPop&&history.state?.kunLiveStory===a.token){pendingBack=true;history.back();setTimeout(()=>{pendingBack=false},500)};
 a.opener?.focus({preventScroll:true});
}
async function openStory(button){
 if(active||pendingBack)return;
 const key=button.dataset.liveStory,story=STORIES[key];if(!story)return;
 const STORY_ROOT=new URL('../../stories/v125/'+key+'/',import.meta.url);
 const source=window.KunQuranStorySource?.get(story.surah,story.first,story.last);
 if(!source){window.showToast?.('Не удалось получить настройки Корана');return;}
 // Pause the one shared recitation engine and its accompanying ambience.
 window.KunQuranDeckAudio?.pause();window.KunDeckAmbience?.sync();
 const dialog=document.createElement('dialog');dialog.className='kun-live-story-dialog';dialog.setAttribute('aria-label',story.title);
 dialog.innerHTML='<button class="kun-live-story-close" type="button" aria-label="Закрыть историю"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg></button><div class="kun-story-gate"><div class="kun-story-gate-panel"><h2></h2><p data-story-status role="status">Подготавливаю историю и перевод…</p><button data-story-start type="button" disabled>Начать историю</button><button data-story-retry class="secondary" type="button" hidden>Повторить загрузку</button><button data-story-silent class="secondary" type="button" hidden>Без звука</button></div></div>';
 dialog.querySelector('h2').textContent=story.title;
 const frame=document.createElement('iframe');frame.title=story.title;frame.allow='autoplay';dialog.prepend(frame);
 const gate=dialog.querySelector('.kun-story-gate'),status=dialog.querySelector('[data-story-status]'),start=dialog.querySelector('[data-story-start]'),retry=dialog.querySelector('[data-story-retry]'),silent=dialog.querySelector('[data-story-silent]');
 const token=Date.now().toString(36)+Math.random().toString(36).slice(2);
 const a={dialog,frame,token,opener:button,abort:new AbortController(),player:null,timer:0,prevOverflow:document.body.style.overflow,attempted:false};
 active=a;document.body.append(dialog);dialog.showModal();document.body.style.overflow='hidden';history.pushState({...history.state,kunLiveStory:token},'');
 dialog.querySelector('.kun-live-story-close').onclick=()=>closeStory();
 dialog.addEventListener('cancel',e=>{e.preventDefault();closeStory()});
 dialog.addEventListener('close',()=>{if(active===a)closeStory()});
 function isCurrent(){return active===a&&!a.abort.signal.aborted}
 function showState(s){
  if(!isCurrent())return;
  if(s.frameReady)clearTimeout(a.timer);
  if(s.phase==='ready'){
   gate.hidden=false;start.hidden=false;start.disabled=!s.frameReady||s.translationStatus!=='ready';
   retry.hidden=s.translationStatus!=='error';silent.hidden=true;
   status.textContent=s.translationStatus==='error'?'Не удалось получить выбранный перевод. Повтори загрузку.':!s.frameReady||s.translationStatus==='loading'?'Подготавливаю историю и перевод…':s.reciter+' · '+story.reference;
   // If the original tap still grants activation, begin without an extra tap.
   // Otherwise the same explicit start gesture as the approved iPhone preview.
   if(!start.disabled&&!a.attempted&&navigator.userActivation?.isActive){a.attempted=true;queueMicrotask(()=>{if(isCurrent())a.player?.start()});}
   return;
  }
  if(s.phase==='error'||s.phase==='paused'&&s.message?.includes('Включить чтение')){
   gate.hidden=false;start.hidden=false;start.disabled=s.translationStatus!=='ready';start.textContent='Включить чтение';
   status.textContent=s.message||'Запись недоступна';silent.hidden=s.translationStatus!=='ready';retry.hidden=s.translationStatus!=='error';return;
  }
  gate.hidden=true;
 }
 let reloadTranslation;
 try{
  const [playerModule,translationModule]=await Promise.all([import(new URL('player.mjs',STORY_ROOT)),import(new URL('translation.mjs',STORY_ROOT))]);
  if(!isCurrent())return;
  a.player=playerModule[story.factory]({frame,recitation:source.recitation,onState:showState});
  start.onclick=()=>{a.attempted=true;window.KunQuranDeckAudio?.pause();a.player.start()};
  silent.onclick=()=>a.player.silent();
  reloadTranslation=()=>{
   if(!isCurrent())return;
   retry.hidden=true;start.disabled=true;status.textContent='Загружаю точный перевод…';
   translationModule[story.translations](source.edition,{signal:a.abort.signal}).then(d=>{if(isCurrent())a.player.setTranslations(d)}).catch(e=>{if(isCurrent()&&e.name!=='AbortError')a.player.setTranslationError(e.message)});
  };
  retry.onclick=reloadTranslation;
  a.timer=setTimeout(()=>{if(isCurrent()&&!a.player.state().frameReady){gate.hidden=false;status.textContent='Не удалось загрузить сцену. Закрой историю и попробуй снова при подключении к интернету.'}},18000);
  frame.src=new URL('index.html?sync=1',STORY_ROOT).href;
  reloadTranslation();
 }catch(e){if(isCurrent()){status.textContent='История недоступна. Закрой её и попробуй снова при подключении к интернету.';start.disabled=true;}}
}
document.querySelectorAll('[data-live-story]').forEach(button=>button.addEventListener('click',()=>openStory(button)));
window.addEventListener('popstate',e=>{pendingBack=false;if(active&&e.state?.kunLiveStory!==active.token)closeStory({fromPop:true})});
window.addEventListener('pagehide',()=>{if(active)closeStory({fromPop:true})});
