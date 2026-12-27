/* Natural CC0 field recordings, a separate local gain channel. Never starts
 * without an explicit user choice and active cassette recitation. No music. */
(function(){
'use strict';
const catalog=Object.freeze({rain:'Дождь',fire:'Костёр',wind:'Ветер',night:'Тихая ночь'});
let choice='',volume=30,ctx=null,buffer=null,bufferKey='',playing=null,pending=null,generation=0,panel=null,status='',heard=false,failedKey='';
try{const n=Number(localStorage.getItem('kun_deck_ambience_volume'));if(localStorage.getItem('kun_deck_ambience_volume')!==null&&Number.isFinite(n))volume=Math.max(0,Math.min(100,n));}catch(_){}
const state=()=>window.KunQuranDeckAudio?.state()||{};
const desired=()=>{const s=state();return !!(choice&&volume>0&&s.active&&s.deck&&!s.failed&&!s.paused&&(s.playing||s.pending&&heard));};
function render(){if(!panel)return;panel.querySelectorAll('[data-ambience]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.ambience===choice)));const output=panel.querySelector('output');if(output)output.textContent=volume+'%';const info=panel.querySelector('.qd-ambience-status');if(info)info.textContent=status||(choice?(playing?'Фон включён':'Фон начнётся вместе с чтением'):'Фон выключен');}
function prime(){try{const A=window.AudioContext||window.webkitAudioContext;if(!A){status='На этом устройстве фон недоступен';render();return false;}if(!ctx||ctx.state==='closed'){ctx=new A();buffer=null;bufferKey='';}if(ctx.state!=='running')ctx.resume().catch(()=>{status='Нажмите на звук ещё раз';render()});return true;}catch(_){status='Не удалось включить фон';render();return false;}}
function level(){return volume/100*.5;}
function stop(){status='';generation++;if(pending){pending.controller.abort();pending=null;}if(playing){let r=playing;playing=null;try{const t=ctx.currentTime;r.gain.gain.cancelScheduledValues(t);r.gain.gain.setTargetAtTime(0,t,.035);r.node.stop(t+.12);}catch(_){try{r.node.stop()}catch(__){}}}render();}
function seamless(b){const n=Math.min(Math.floor(b.sampleRate*.65),Math.floor(b.length/4));if(n<2)return b;const out=ctx.createBuffer(b.numberOfChannels,b.length-n,b.sampleRate);for(let c=0;c<b.numberOfChannels;c++){const a=b.getChannelData(c),d=out.getChannelData(c);d.set(a.subarray(0,d.length));for(let i=0;i<n;i++){const f=i/(n-1);d[i]=a[d.length+i]*(1-f)+a[i]*f;}}return out;}
function start(b,key,id){if(id!==generation||choice!==key||!desired()||ctx?.state==='closed')return;try{const node=ctx.createBufferSource(),gain=ctx.createGain(),t=ctx.currentTime;node.buffer=b;node.loop=true;gain.gain.value=0;node.connect(gain);gain.connect(ctx.destination);node.onended=()=>{try{node.disconnect();gain.disconnect()}catch(_){}};node.start(0,Math.random()*Math.max(0,b.duration-1));gain.gain.setTargetAtTime(level(),t,.08);playing={node,gain,key};status='';render();}catch(_){status='Фоновая запись недоступна';render();}}
function sync(){const st=state();if(st.playing&&st.deck)heard=true;if(!st.active||!st.deck||st.paused||st.failed)heard=false;if(!desired()){if(playing||pending)stop();else render();return;}
 if(!ctx||ctx.state==='closed'){status='Выберите звук или нажмите Play';render();return;}
 if(playing?.key===choice){playing.gain.gain.setTargetAtTime(level(),ctx.currentTime,.05);render();return;}
 if(pending?.key===choice||failedKey===choice)return;stop();const key=choice,id=generation;
 if(bufferKey===key&&buffer){start(buffer,key,id);return;}
 const controller=new AbortController();pending={key,controller};status='Загрузка звука…';render();
 fetch('sounds/ambience/'+key+'.mp3',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error('audio');return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).then(b=>{if(id!==generation)return;pending=null;buffer=seamless(b);bufferKey=key;start(buffer,key,id);}).catch(e=>{if(id===generation){pending=null;if(e.name!=='AbortError')failedKey=key;status=e.name==='AbortError'?'':'Фон недоступен · выберите другой звук';render();}});
}
function choose(key){if(key&&!Object.hasOwn(catalog,key))return;if(key===choice){failedKey='';if(key)prime();sync();return;}stop();choice=key;status='';failedKey='';buffer=null;bufferKey='';if(key)prime();render();sync();}
function mount(root){panel=root?.querySelector('.qd-ambience');if(!panel)return;panel.innerHTML='<header><b>Атмосфера</b><small>Без музыки · отдельный фон</small></header><div class="qd-ambience-options"><button type="button" data-ambience="" aria-pressed="true">Выключено</button>'+Object.entries(catalog).map(([id,label])=>'<button type="button" data-ambience="'+id+'" aria-pressed="false">'+label+'</button>').join('')+'</div><label class="qd-ambience-level">Громкость фона <output></output><input type="range" min="0" max="100" step="1" value="'+volume+'" aria-label="Громкость звуков природы"></label><p class="qd-ambience-status" role="status" aria-live="polite"></p>';
 panel.addEventListener('click',e=>{const b=e.target.closest('button[data-ambience]');if(b)choose(b.dataset.ambience);});
 panel.addEventListener('input',e=>{if(e.target.type!=='range')return;volume=Math.max(0,Math.min(100,Number(e.target.value)||0));try{localStorage.setItem('kun_deck_ambience_volume',String(volume))}catch(_){}if(choice&&volume>0)prime();sync();});render();}
window.addEventListener('kun-quran-deck-state',sync);window.addEventListener('pagehide',()=>{stop();choice='';buffer=null;bufferKey='';try{ctx?.close()}catch(_){}ctx=null;});
window.KunDeckAmbience=Object.freeze({mount,detach(){panel=null;},prime(){if(choice)prime();},clear(){choose('');},sync,inspect(){return {choice,volume,playing:!!playing,pending:!!pending,level:level()}}});
})();
