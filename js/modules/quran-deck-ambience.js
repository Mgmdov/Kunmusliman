/* Natural CC0 field recordings, a shared cassette mixer with two independent
 * gain channels. No music, no background without explicit user choice. */
(function(){
'use strict';
const catalog=Object.freeze({rain:'Дождь',fire:'Костёр',wind:'Ветер',night:'Тихая ночь'});
const clamp=(n,max=100)=>Math.max(0,Math.min(max,n));
let choice='',volume=30,ctx=null,buffer=null,bufferKey='',playing=null,pending=null,generation=0,panel=null,status='',heard=false,failedKey='',recitation=null,normalization=1;
try{const n=Number(localStorage.getItem('kun_deck_ambience_volume'));if(localStorage.getItem('kun_deck_ambience_volume')!==null&&Number.isFinite(n))volume=clamp(n);}catch(_){}
const state=()=>window.KunQuranDeckAudio?.state()||{};
const desired=()=>{const s=state();return !!(choice&&volume>0&&s.active&&s.deck&&!s.failed&&!s.paused&&(s.playing||s.pending&&heard));};
function render(){
 if(!panel)return;
 const s=state(),qLevel=Number.isFinite(s.volume)?s.volume:1,qRange=panel.querySelector('#qdQuranVolume'),qOut=panel.querySelector('#qdQuranVolumeOutput');
 if(qRange&&document.activeElement!==qRange)qRange.value=String(Math.round(qLevel*100));if(qOut)qOut.textContent=Math.round(qLevel*100)+'%';
 panel.querySelectorAll('[data-ambience]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.ambience===choice)));
 const output=panel.querySelector('#qdNatureVolumeOutput');if(output)output.textContent=volume+'%';
 const info=panel.querySelector('.qd-ambience-status');if(info)info.textContent=status||(choice?(volume===0?'Фон выключен громкостью':playing&&ctx?.state==='running'?'Фон включён':desired()?'Фон подготавливается':'Фон начнётся вместе с чтением'):'Фон выключен');
 const qInfo=panel.querySelector('.qd-quran-volume-status');if(qInfo)qInfo.textContent=s.volumeOnDevice?'На этом устройстве громкость Корана регулируется системными кнопками.':'';
}
function context(){
 try{
  const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;
  if(!ctx||ctx.state==='closed'){
   ctx=new A();buffer=null;bufferKey='';
   ctx.addEventListener('statechange',()=>{if(ctx?.state==='running'){status='';sync();}else if(desired()){status='Фон приостановлен. Нажмите на звук или Play.';render();}});
  }
  return ctx;
 }catch(_){return null;}
}
function prime(){
 try{if(navigator.audioSession)try{navigator.audioSession.type='playback';}catch(_){}const audio=context();if(!audio){status='На этом устройстве фон недоступен';render();return false;}
 if(audio.state!=='running')audio.resume().then(()=>{status='';sync();}).catch(()=>{status='Нажмите на звук ещё раз';render();});
 return true;}catch(_){status='Не удалось включить фон';render();return false;}
}
function attachRecitation(audio,quranVolume){
 const c=context();if(!c)return false;
 try{
  const source=c.createMediaElementSource(audio),gain=c.createGain();gain.gain.value=clamp(quranVolume,1);
  source.connect(gain);gain.connect(c.destination);recitation={audio,source,gain};return true;
 }catch(_){return false;}
}
function detachRecitation(audio){if(recitation?.audio!==audio)return;try{recitation.source.disconnect();recitation.gain.disconnect();}catch(_){}recitation=null;}
function setRecitationVolume(audio,value){if(recitation?.audio!==audio)return false;recitation.gain.gain.setTargetAtTime(clamp(value,1),ctx.currentTime,.025);return true;}
function level(){return volume/100;}
function stop(){
 status='';generation++;
 if(pending){pending.controller.abort();pending=null;}
 if(playing){let r=playing;playing=null;try{const t=ctx.currentTime;r.gain.gain.cancelScheduledValues(t);r.gain.gain.setTargetAtTime(0,t,.035);r.node.stop(t+.12);}catch(_){try{r.node.stop()}catch(__){}}}render();
}
function seamless(b){
 const n=Math.min(Math.floor(b.sampleRate*.65),Math.floor(b.length/4));if(n<2)return b;
 const out=ctx.createBuffer(b.numberOfChannels,b.length-n,b.sampleRate);
 let sum=0,samples=0;
 for(let c=0;c<b.numberOfChannels;c++){const a=b.getChannelData(c),d=out.getChannelData(c);d.set(a.subarray(0,d.length));for(let i=0;i<n;i++){const f=i/(n-1);d[i]=a[d.length+i]*(1-f)+a[i]*f;}for(let i=0;i<d.length;i+=8){sum+=d[i]*d[i];samples++;}}
 // The CC0 recordings are quiet (−24…−29 dB RMS). Normalize their relative
 // level before the user's slider; preserve quiet detail and limit peaks.
 const rms=Math.sqrt(sum/Math.max(1,samples));normalization=Math.min(3.2,Math.max(1,.112/Math.max(.001,rms)));return out;
}
function start(b,key,id){
 if(id!==generation||choice!==key||!desired()||ctx?.state==='closed')return;
 if(ctx?.state!=='running'){status='Нажмите на звук ещё раз';render();return;}
 try{
  const node=ctx.createBufferSource(),normal=ctx.createGain(),limiter=ctx.createDynamicsCompressor(),gain=ctx.createGain(),t=ctx.currentTime;
  node.buffer=b;node.loop=true;normal.gain.value=normalization;limiter.threshold.value=-12;limiter.knee.value=8;limiter.ratio.value=5;limiter.attack.value=.005;limiter.release.value=.15;gain.gain.value=0;
  node.connect(normal);normal.connect(limiter);limiter.connect(gain);gain.connect(ctx.destination);
  node.onended=()=>{try{node.disconnect();normal.disconnect();limiter.disconnect();gain.disconnect()}catch(_){}};
  node.start(0,Math.random()*Math.max(0,b.duration-1));gain.gain.setTargetAtTime(level(),t,.08);playing={node,gain,key};status='';render();
 }catch(_){status='Фоновая запись недоступна';render();}
}
function sync(){
 const st=state();if(st.playing&&st.deck)heard=true;if(!st.active||!st.deck||st.paused||st.failed)heard=false;
 if(!desired()){if(playing||pending)stop();else render();return;}
 if(!ctx||ctx.state==='closed'){status='Выберите звук или нажмите Play';render();return;}
 if(playing?.key===choice){playing.gain.gain.setTargetAtTime(level(),ctx.currentTime,.05);render();return;}
 if(pending?.key===choice||failedKey===choice)return;
 if(bufferKey===choice&&buffer){if(ctx.state==='running'){start(buffer,choice,generation);}else{status='Нажмите на звук ещё раз';render();}return;}
 stop();const key=choice,id=generation,c=ctx,controller=new AbortController();pending={key,controller};status='Загрузка звука…';render();
 fetch('sounds/ambience/'+key+'.mp3',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error('audio');return r.arrayBuffer()}).then(b=>c.decodeAudioData(b)).then(b=>{if(id!==generation||ctx!==c)return;pending=null;buffer=seamless(b);bufferKey=key;start(buffer,key,id);}).catch(e=>{if(id===generation){pending=null;if(e.name!=='AbortError')failedKey=key;status=e.name==='AbortError'?'':'Фон недоступен · выберите другой звук';render();}});
}
function choose(key){if(key&&!Object.hasOwn(catalog,key))return;if(key===choice){failedKey='';if(key)prime();sync();return;}stop();choice=key;status='';failedKey='';buffer=null;bufferKey='';if(key)prime();render();sync();}
function mount(root){
 panel=root?.querySelector('.qd-ambience');if(!panel)return;
 panel.innerHTML='<header><b>Громкость и атмосфера</b><small>Без музыки · два независимых звука</small></header><label class="qd-quran-level" for="qdQuranVolume">Громкость Корана <output id="qdQuranVolumeOutput"></output><input id="qdQuranVolume" type="range" min="0" max="100" step="1" value="'+Math.round((state().volume??1)*100)+'" aria-label="Громкость Корана"></label><p class="qd-quran-volume-status" role="status"></p><div class="qd-ambience-options"><button type="button" data-ambience="" aria-pressed="true">Выключено</button>'+Object.entries(catalog).map(([id,label])=>'<button type="button" data-ambience="'+id+'" aria-pressed="false">'+label+'</button>').join('')+'</div><label class="qd-ambience-level" for="qdNatureVolume">Громкость фона <output id="qdNatureVolumeOutput"></output><input id="qdNatureVolume" type="range" min="0" max="100" step="1" value="'+volume+'" aria-label="Громкость звуков природы"></label><p class="qd-ambience-status" role="status" aria-live="polite"></p>';
 panel.addEventListener('click',e=>{const b=e.target.closest('button[data-ambience]');if(b)choose(b.dataset.ambience);});
 panel.addEventListener('input',e=>{
  if(e.target.id==='qdQuranVolume'){const requested=clamp(Number(e.target.value)||0)/100;const actual=window.KunQuranDeckAudio?.volume(requested);if(Number.isFinite(actual)&&Math.abs(actual-requested)>.04)e.target.value=String(Math.round(actual*100));render();return;}
  if(e.target.id!=='qdNatureVolume')return;volume=clamp(Number(e.target.value)||0);try{localStorage.setItem('kun_deck_ambience_volume',String(volume))}catch(_){}if(choice&&volume>0)prime();sync();
 });
 render();
}
window.addEventListener('kun-quran-deck-state',sync);window.addEventListener('pagehide',e=>{stop();if(!e.persisted){choice='';buffer=null;bufferKey='';}});window.addEventListener('pageshow',sync);
window.KunDeckAmbience=Object.freeze({mount,detach(){panel=null;},prime,context,attachRecitation,detachRecitation,setRecitationVolume,clear(){choose('');},sync,inspect(){return {choice,volume,playing:!!playing&&ctx?.state==='running',pending:!!pending,level:level(),contextState:ctx?.state||'uninitialized',normalization,quranMixed:!!recitation,quranGain:recitation?.gain.gain.value??null,backgroundGain:playing?.gain.gain.value??null}}});
})();
