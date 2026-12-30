/* Private iPhone review: an original cassette interface around the shared Quran
 * Audio engine. Selection and insertion have mechanical clicks; only explicit Play starts
 * recitation. No synthetic recitation, extra player, or progress awards. */
(function(){
'use strict';
var root=null,engine=null,catalog=null,loaded=null,phase='empty',selectedSurah=1,token=0,timers=[],wasHistory=false,afterClose=null,clickEnabled=true,context=null,returnFocus=null,initialized=false;
var COLORS=['emerald','brass','oxblood','slate','olive','navy','plum'];
var ABBR=['Альфасы','аль-Хусари','ас-Судайс','аль-Миншави','Абдуль-Басит','ад-Досари','аль-Люхайдан'];
function esc(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]});}
function q(s){return root&&root.querySelector(s);}
function all(s){return root?Array.from(root.querySelectorAll(s)):[];}
function rec(id){return catalog&&catalog.reciters.find(function(x){return x.id===id;});}
function info(s){return catalog.surahs[Number(s)-1]||catalog.surahs[0];}
function recIndex(id){return catalog.reciters.findIndex(function(x){return x.id===id;});}
function skin(id){var i=recIndex(id);return COLORS[(i<0?0:i)%COLORS.length];}
function smallName(id){return ABBR[recIndex(id)]||rec(id)?.name||'';}
function svg(name){
 var paths={gear:'<path d="M10.4 3.4h3.2l.6 2.4 1.8 1 2.4-.7 1.6 2.8-1.8 1.8v2.1l1.8 1.7-1.6 2.8-2.4-.7-1.8 1-.6 2.4h-3.2l-.6-2.4-1.8-1-2.4.7L4 14.5l1.8-1.7v-2.1L4 8.9l1.6-2.8 2.4.7 1.8-1z"/><circle cx="12" cy="12" r="3.1"/>',check:'<path d="m5 12 4 4 10-10"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',back:'<path d="M15 5l-7 7 7 7"/>',eject:'<path d="m5 14 7-9 7 9z"/><path d="M5 18h14"/>',play:'<path d="M8 5l12 7-12 7z" fill="currentColor" stroke="none"/>',pause:'<path d="M8 5v14M16 5v14" stroke-width="3.5"/>',stop:'<rect x="6" y="6" width="12" height="12" rx="1" fill="currentColor" stroke="none"/>',previous:'<path d="M6 5v14"/><path d="m18 5-11 7 11 7z" fill="currentColor" stroke="none"/>',next:'<path d="M18 5v14"/><path d="m6 5 11 7-11 7z" fill="currentColor" stroke="none"/>',book:'<path d="M12 6c-3-3-6-3-9-2v15c3-1 6-1 9 2 3-3 6-3 9-2V4c-3-1-6-1-9 2zm0 0v15"/>',disc:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M12 4v3M20 12h-3M12 20v-3M4 12h3"/>',chevron:'<path d="m9 6 6 6-6 6"/>'};
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>';
}
function tape(id,slot){var label=smallName(id);return '<div aria-hidden="true" class="qd-tape skin-'+skin(id)+(slot?' qd-tape-slot':'')+'"><div class="qd-tape-screw tl"></div><div class="qd-tape-screw tr"></div><div class="qd-tape-label"><span>KUN MUSLIMAN <em>·  القرآن</em></span><b>'+esc(label)+'</b></div><div class="qd-tape-window"><div class="qd-tape-reel"><i></i></div><div class="qd-tape-strip"></div><div class="qd-tape-reel"><i></i></div></div><div class="qd-tape-base"></div><div class="qd-tape-screw bl"></div><div class="qd-tape-screw br"></div></div>';}
// Exact three photographic cassettes on the table; the complete cassette library
// is present in «Чтецы». Every key is a crop of the owner's photograph.
var PHOTO_IDS=['ar.yasseraldossari','ar.husary','ar.abdurrahmaansudais'];
function shelf(){return PHOTO_IDS.map(function(id,i){return '<button type="button" class="qd-photo-shelf-hit qd-photo-shelf-'+i+(loaded===id?' chosen':'')+'" data-qd="select" data-id="'+esc(id)+'" aria-label="Вставить кассету: '+esc(rec(id).name)+'" aria-pressed="'+(loaded===id)+'"><span class="qd-sr">'+esc(rec(id).name)+'</span></button>';}).join('');}
function crop(x,y,w,h){return 'left:'+(100*x/864)+'%;top:'+(100*y/1536)+'%;width:'+(100*w/864)+'%;height:'+(100*h/1536)+'%;background-size:'+(100*864/w)+'% '+(100*1536/h)+'%;background-position:'+(100*x/(864-w))+'% '+(100*y/(1536-h))+'%;';}
function photoKey(action,label,x,y,w,h){return '<button type="button" data-qd="'+action+'" class="qd-photo-key" aria-label="'+label+'" style="'+crop(x,y,w,h)+'"><span class="qd-sr">'+label+'</span></button>';}
function photoTape(id){return '<div class="qd-photo-tape skin-'+skin(id)+'" aria-hidden="true"><div class="qd-photo-tape-body"></div><div class="qd-photo-label-paper"></div><div class="qd-photo-reciter-label" lang="ru" dir="ltr">'+esc(rec(id)?.name||smallName(id))+'</div><div class="qd-tape-reel qd-photo-reel left"><i></i></div><div class="qd-tape-reel qd-photo-reel right"><i></i></div></div>';}
// Each light is aligned to an existing engraved mark on the original 864×1536 plate.
var PHOTO_VOLUME_MARKS=["M698.33 987.00L693.33 995.33", "M685.33 974.67L678.33 982.33", "M675.33 963.00L670.00 968.00", "M666.00 892.67L671.67 894.67", "M671.33 879.67L677.67 884.67", "M679.67 866.33L686.67 873.00", "M694.33 853.33L699.33 863.00", "M712.33 848.33L715.33 857.67", "M730.33 842.67L730.33 854.33", "M748.33 848.00L746.33 856.67", "M765.67 854.00L760.67 863.00", "M779.67 866.67L773.33 873.33", "M789.00 877.67L782.33 884.67", "M792.00 892.67L786.67 895.00", "M789.00 964.33L784.00 960.33", "M782.00 978.67L777.00 973.33", "M765.67 991.00L761.33 984.33"];
function volumeMarks(){return '<svg class="qd-photo-volume-marks" viewBox="0 0 864 1536" preserveAspectRatio="none" aria-hidden="true">'+PHOTO_VOLUME_MARKS.map(function(d){return '<path d="'+d+'"/>';}).join('')+'</svg>';}
function markup(){
 return '<header class="qd-header"><button type="button" data-qd="back" class="qd-back" aria-label="Назад">'+svg('back')+'</button><div><b>Магнитофон</b><small>Коллекция чтецов Корана</small></div><button type="button" class="qd-rec-open" data-qd="reciters">Чтецы</button></header>'+
 '<div class="qd-scroll"><section class="qd-table qd-photo-table" aria-label="Магнитофон на ореховом столе"><img class="qd-photo-base" src="images/quran-cassette-reference.jpg" alt="Магнитофон KunMusliman на деревянном столе, три кассеты и чётки" draggable="false"><div class="qd-shelf qd-photo-shelf" aria-label="Три кассеты на столе"></div><div class="qd-photo-flight" aria-hidden="true"></div>'+
 '<div class="qd-display qd-photo-display"><div class="qd-photo-meter left" aria-hidden="true"><span>L</span><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="qd-photo-meter right" aria-hidden="true"><span>R</span><i></i><i></i><i></i><i></i><i></i><i></i></div><span class="qd-display-status qd-sr">NO TAPE</span><span class="qd-status-dot qd-sr"></span><b class="qd-display-surah">Кассета не вставлена</b><span class="qd-display-reciter">Выберите одну из кассет</span><div class="qd-photo-progress"><span class="qd-track-current">0:00</span><input type="range" class="qd-seek" min="0" max="1" value="0" step="0.1" aria-label="Позиция полной суры" disabled><span class="qd-track-total">—:—</span></div><span class="qd-display-ayah qd-sr">—</span><span class="qd-clock qd-sr">0:00 / —:—</span></div>'+
 '<div class="qd-deck-mechanism qd-photo-mechanism" data-phase="empty"><div class="qd-bay qd-photo-bay"><div class="qd-photo-bay-well"></div><div class="qd-bay-empty"><small>ВСТАВЬТЕ КАССЕТУ</small></div><div class="qd-slot-tape qd-photo-slot"></div><div class="qd-lid qd-photo-lid"><div class="qd-lid-window"></div></div></div></div>'+
 volumeMarks()+
 '<label class="qd-photo-dial" aria-label="Громкость"><i class="qd-dial-pointer" aria-hidden="true"></i><span class="qd-volume-percent" aria-hidden="true">100%</span><input id="qdVolume" type="range" min="0" max="1" step="0.05" value="1" aria-label="Громкость"><span class="qd-volume-note qd-sr" aria-live="polite"></span></label>'+
 '<div class="qd-photo-keys" aria-label="Механические клавиши">'+photoKey('previous','Предыдущая сура',96,1126,112,139)+photoKey('play','Play',209,1126,116,139)+photoKey('pause','Пауза',326,1126,108,139)+photoKey('stop','Стоп',436,1126,110,139)+photoKey('next','Следующая сура',547,1126,110,139)+photoKey('eject','Извлечь',658,1126,112,139)+'</div>'+
 '<p class="qd-status-text qd-photo-status" role="status" aria-live="polite">Вставьте кассету, затем нажмите Play.</p>'+
 '</section></div><button type="button" class="qd-settings-open" data-qd="settings-open" aria-controls="qdSettings" aria-expanded="false" aria-label="Настройки магнитофона">'+svg('gear')+'</button><section class="qd-settings-sheet" id="qdSettings" hidden><button type="button" class="qd-settings-dimmer" data-qd="settings-close" tabindex="-1" aria-label="Закрыть настройки"></button><div class="qd-settings-panel" role="dialog" aria-modal="true" aria-label="Настройки магнитофона"><header class="qd-settings-header"><span class="qd-sheet-handle" aria-hidden="true"></span><b>Настройки магнитофона</b><button type="button" data-qd="settings-close" class="qd-settings-done" aria-label="Закрыть настройки">'+svg('close')+'</button></header><div class="qd-settings-scroll"><section class="qd-config" aria-label="Настройки магнитофона"><div class="qd-config-row"><label for="qdSurah">Сура</label><select id="qdSurah" aria-label="Выбрать суру">'+catalog.surahs.map(function(s){return '<option value="'+s.number+'">'+s.number+'. '+esc(s.name)+' · '+esc(s.arabic)+'</option>';}).join('')+'</select></div><div class="qd-config-row"><label for="qdClick">Щелчок клавиш</label><input id="qdClick" type="checkbox" role="switch"'+(clickEnabled?' checked':'')+'></div><button type="button" class="qd-reading" data-qd="read">'+svg('book')+' <span>Открыть чтение</span>'+svg('chevron')+'</button></section><section class="qd-ambience" aria-label="Звуки природы"></section><p class="qd-footer">Только чтение Корана. Прослушивание в магнитофоне не отмечает страницы хатма. Источники записей: AlFurqan Quran API, MP3Quran, QuranicAudio и EveryAyah.</p></div></div></section>'+
 '<section class="qd-rec-screen" hidden aria-label="Чтецы Корана"><header class="qd-rec-header"><button type="button" class="qd-back" data-qd="rec-back" aria-label="Назад к магнитофону">'+svg('back')+'</button><b>Чтецы</b><span></span></header><div class="qd-rec-scroll"><p>'+catalog.reciters.length+' кассеты · по 114 полных сур. Выберите чтеца, затем нажмите Play.</p><div class="qd-rec-list">'+catalog.reciters.map(function(r){return '<button type="button" data-qd="select" data-id="'+esc(r.id)+'" class="qd-rec-item" aria-label="Вставить кассету: '+esc(r.name)+'">'+tape(r.id,false)+'<span><b>'+esc(r.name)+'</b><small>Все 114 сур · целиком</small><span class="qd-rec-chosen">Выбран</span></span><i class="qd-rec-sign" aria-hidden="true">'+svg('check')+'</i>'+svg('chevron')+'</button>';}).join('')+'</div>'+
 (window.KunChechenReciters?'<div class="qd-external"><h3>Чеченские чтецы</h3><p>Неполные записи доступны у источников; в магнитофоне не воспроизводятся.</p>'+window.KunChechenReciters.entries.map(function(r){return '<article><b>'+esc(r.name)+'</b><span class="qd-external-badge">Неполная запись</span>'+r.recordings.map(function(v){return '<a href="'+esc(v.url)+'" target="_blank" rel="noopener noreferrer"><strong>'+esc(v.title)+'</strong><small>'+esc(v.publisher)+'</small></a>';}).join('')+'</article>';}).join('')+'</div>':'')+'</div></section>';
}
function time(v){return Number.isFinite(v)?Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0'):'—:—';}
function text(s,v){var e=q(s);if(e&&e.textContent!==v)e.textContent=v;}
function disabled(act,val){var e=q('[data-qd="'+act+'"]');if(e)e.disabled=!!val;}
// Drag only the handle/header, never scrollable controls or native sliders.
var sheetDrag=null,sheetMotionTimer=null;
function resetSheetMotion(){
 clearTimeout(sheetMotionTimer);sheetMotionTimer=null;
 var old=sheetDrag;sheetDrag=null;
 var sheet=q('.qd-settings-sheet'),header=q('.qd-settings-header');
 if(header&&old&&header.hasPointerCapture?.(old.id))try{header.releasePointerCapture(old.id)}catch(_){}
 if(sheet){sheet.classList.remove('qd-sheet-dragging','qd-sheet-settling','qd-sheet-gestured');sheet.style.removeProperty('--qd-sheet-offset');sheet.style.removeProperty('--qd-sheet-dim');sheet.style.removeProperty('--qd-sheet-duration');sheet.style.removeProperty('--qd-sheet-ease');}
}
function paintSheetMotion(sheet,height,offset){
 offset=Math.min(height+18,Math.max(0,offset));
 sheet.style.setProperty('--qd-sheet-offset',offset+'px');
 sheet.style.setProperty('--qd-sheet-dim',String(Math.max(0,1-offset/Math.max(1,height))));
}
function currentSheetOffset(sheet,panel){
 return Math.max(0,panel.getBoundingClientRect().bottom-sheet.getBoundingClientRect().bottom);
}
function settleSheetMotion(sheet,panel,dismiss,offset,velocity){
 var height=panel.getBoundingClientRect().height||1;
 var duration=dismiss?Math.max(190,Math.min(340,Math.round((height+18-offset)/Math.max(1.25,velocity||0)))):320;
 var complete=function(){
  sheetMotionTimer=null;
  if(!root||sheet.hidden||!sheet.isConnected)return;
  if(dismiss){setSurface('main');q('.qd-settings-open').focus({preventScroll:true});}
  else{sheet.classList.remove('qd-sheet-settling','qd-sheet-dragging');sheet.style.removeProperty('--qd-sheet-offset');sheet.style.removeProperty('--qd-sheet-dim');sheet.style.removeProperty('--qd-sheet-duration');sheet.style.removeProperty('--qd-sheet-ease');}
 };
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement?.classList?.contains('km-still')){complete();return;}
 // Flush the actual finger position before animating, even for an immediate tap.
 sheet.classList.add('qd-sheet-gestured','qd-sheet-dragging');
 paintSheetMotion(sheet,height,offset);void panel.offsetHeight;
 sheet.style.setProperty('--qd-sheet-duration',duration+'ms');sheet.style.setProperty('--qd-sheet-ease',dismiss?'var(--kun-motion-dismiss,cubic-bezier(.2,.78,.2,1))':'var(--kun-motion-rebound,cubic-bezier(.2,.78,.2,1))');
 sheet.classList.remove('qd-sheet-dragging');sheet.classList.add('qd-sheet-settling');
 paintSheetMotion(sheet,height,dismiss?height+18:0);
 sheetMotionTimer=setTimeout(complete,duration+24);
}
function closeSettingsSheet(){
 var sheet=q('.qd-settings-sheet'),panel=q('.qd-settings-panel');
 if(!sheet||sheet.hidden||sheetMotionTimer)return;
 var offset=currentSheetOffset(sheet,panel);
 // Cancel capture without allowing a lost-capture rebound to override dismissal.
 var old=sheetDrag,header=q('.qd-settings-header');sheetDrag=null;
 if(old&&header.hasPointerCapture?.(old.id))try{header.releasePointerCapture(old.id)}catch(_){}
 settleSheetMotion(sheet,panel,true,offset,0);
}
function bindSheetDrag(){
 var header=q('.qd-settings-header'),sheet=q('.qd-settings-sheet'),panel=q('.qd-settings-panel');
 function finish(e,cancelled){
  if(!sheetDrag||e.pointerId!==sheetDrag.id)return;
  var drag=sheetDrag,dy=Math.max(0,drag.offset),recent=e.timeStamp-drag.lastTime<115;
  var dismiss=!cancelled&&drag.active&&(dy>=Math.min(138,Math.max(88,drag.height*.26))||(dy>=48&&recent&&drag.velocity>.65));
  sheetDrag=null;
  if(header.hasPointerCapture?.(drag.id))try{header.releasePointerCapture(drag.id)}catch(_){}
  if(!drag.active)return;
  settleSheetMotion(sheet,panel,dismiss,dy,recent?drag.velocity:0);
 }
 header.addEventListener('pointerdown',function(e){
  if(sheet.hidden||sheetDrag||sheetMotionTimer||!e.isPrimary||e.button!==0||e.target.closest('button,input,select,a,textarea'))return;
  sheetDrag={id:e.pointerId,x:e.clientX,y:e.clientY,lastY:e.clientY,lastTime:e.timeStamp,velocity:0,height:panel.getBoundingClientRect().height,active:false,base:0,offset:0};
  try{header.setPointerCapture(e.pointerId)}catch(_){}
 });
 header.addEventListener('pointermove',function(e){
  if(!sheetDrag||e.pointerId!==sheetDrag.id)return;
  var dy=e.clientY-sheetDrag.y,dx=e.clientX-sheetDrag.x;
  if(!sheetDrag.active){
   if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)){finish(e,true);return;}
   if(dy<7||Math.abs(dx)>dy)return;
   sheetDrag.active=true;sheetDrag.base=currentSheetOffset(sheet,panel);
   sheet.classList.add('qd-sheet-gestured','qd-sheet-dragging');
  }
  var elapsed=e.timeStamp-sheetDrag.lastTime;
  if(elapsed>0){var instant=(e.clientY-sheetDrag.lastY)/elapsed;sheetDrag.velocity=elapsed>100?instant:sheetDrag.velocity*.25+instant*.75;sheetDrag.lastY=e.clientY;sheetDrag.lastTime=e.timeStamp;}
  sheetDrag.offset=Math.min(sheetDrag.height+18,Math.max(0,sheetDrag.base+dy));
  paintSheetMotion(sheet,sheetDrag.height,sheetDrag.offset);if(e.cancelable)e.preventDefault();
 });
 header.addEventListener('pointerup',function(e){finish(e,false)});
 header.addEventListener('pointercancel',function(e){finish(e,true)});
 header.addEventListener('lostpointercapture',function(e){finish(e,true)});
}
function setSurface(view){
 resetSheetMotion();
 var main=view==='main',settings=view==='settings',reciters=view==='reciters';
 q('.qd-settings-sheet').hidden=!settings;q('.qd-rec-screen').hidden=!reciters;
 q('.qd-settings-open').setAttribute('aria-expanded',String(settings));
 ['.qd-header','.qd-scroll','.qd-settings-open'].forEach(function(sel){q(sel).inert=!main;});
}
function rememberReciter(id){try{localStorage.setItem('kun_deck_reciter',id||'');}catch(e){}}
function busy(){return ['opening','inserting','closing','ejecting'].includes(phase);}
function updateShelf(){if(root)q('.qd-shelf').innerHTML=shelf();}
function setPhase(value){phase=value;if(root){q('.qd-deck-mechanism').dataset.phase=value;root.dataset.phase=value;sync();}}
function later(fn,ms,t){var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;timers.push(setTimeout(function(){if(t===token&&root)fn();},reduce?16:ms));}
function cancelAnimation(){token++;timers.forEach(clearTimeout);timers=[];}
function setSlot(id){if(root)q('.qd-slot-tape').innerHTML=id?photoTape(id):'';}
function setFlight(id){
 if(!root)return;
 var index=PHOTO_IDS.indexOf(id),flight=q('.qd-photo-flight');
 root.classList.toggle('qd-photo-travel',index>=0);
 if(index<0){flight.innerHTML='';return;}
 var box=[[23,202,280,204],[303,203,270,200],[576,219,268,203]][index],
     targetX=391,targetY=923,
     tx=100*(targetX-box[0]-box[2]/2)/box[2],
     ty=100*(targetY-box[1]-box[3]/2)/box[3],
     rotation=[10,7,-10][index],
     zoom=480/box[2];
 flight.innerHTML='<div class="qd-photo-moving qd-photo-moving-'+index+'" style="'+crop(...box)+'--qd-move-x:'+tx+'%;--qd-move-y:'+ty+'%;--qd-move-rotate:'+rotation+'deg;--qd-move-scale:'+zoom+'"></div>';
}

function selectCassette(id){
 if(!rec(id)||busy())return;
 // Stop the previous recitation. Mechanical clicks do not start Quran playback.
 engine.choose(id);cancelAnimation();var t=token;
 loaded=id;rememberReciter(id);setSlot(id);setFlight(id);updateShelf();setSurface('main');
 setPhase('opening');makeClick('open');
 later(function(){setPhase('inserting');later(function(){makeClick('insert');setPhase('closing');later(function(){makeClick('close');setFlight(null);setPhase('ready');q('[data-qd="play"]').focus({preventScroll:true});},300,t);},590,t);},300,t);
}
function eject(){
 if(!loaded||busy())return;makeClick('eject');engine.stop();cancelAnimation();setFlight(null);var t=token;
 setPhase('ejecting');
 later(function(){loaded=null;rememberReciter(null);setSlot(null);updateShelf();setPhase('empty');},550,t);
}
function makeClick(kind){
 if(!clickEnabled)return;
 try{
  var A=window.AudioContext||window.webkitAudioContext;if(!A)return;
  context=window.KunDeckAmbience?.context()||context||new A();if(context.state!=='running')context.resume().catch(function(){});
  // Three tactile, short mechanical sounds. Gains do not touch either mixer channel.
  var profile=({open:[.036,800,.13],insert:[.052,430,.22],close:[.064,300,.24],eject:[.040,520,.19],detent:[.017,1100,.085]})[kind]||[.032,650,.19];
  var len=Math.max(1,Math.floor(context.sampleRate*profile[0])),buffer=context.createBuffer(1,len,context.sampleRate),samples=buffer.getChannelData(0);
  for(var i=0;i<len;i++){var u=i/len;samples[i]=(Math.random()*2-1)*Math.exp(-u*12);}
  var noise=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();noise.buffer=buffer;filter.type='highpass';filter.frequency.value=profile[1];gain.gain.value=profile[2];noise.connect(filter).connect(gain).connect(context.destination);noise.start();
  noise.onended=function(){try{noise.disconnect();filter.disconnect();gain.disconnect();}catch(e){}};
 }catch(e){}
}
// Original detented rotary volume control; no new audio source or playback state.
var volumeDrag=null,lastVolumeFeedback=-Infinity,volumeUpdating=false;
function detentValue(n){return Math.round(Math.max(0,Math.min(1,Number(n)||0))*20)/20;}
function angleDelta(next,previous){return ((next-previous+540)%360)-180;}
function paintVolume(value){
 var actual=Math.max(0,Math.min(1,Number(value)||0)),pct=Math.round(actual*100),dial=q('.qd-photo-dial'),vol=q('#qdVolume');
 if(!dial||!vol)return;
 vol.value=String(actual);vol.setAttribute('aria-valuetext',pct+'%');
 dial.style.setProperty('--qd-volume-angle',(actual*240-120)+'deg');
 dial.style.setProperty('--qd-volume-sweep',(actual*240)+'deg');
 var label=q('.qd-volume-percent');if(label)label.textContent=pct+'%';
 var marks=all('.qd-photo-volume-marks path'),count=Math.round(actual*marks.length);marks.forEach(function(mark,i){mark.classList.toggle('lit',i<count);});
}
function commitVolume(value,feedback){
 var desired=detentValue(value),previous=Number(engine.state().volume),actual=previous;
 volumeUpdating=true;
 try{if(Math.abs(desired-previous)>.0001){var result=engine.volume(desired);actual=Number.isFinite(result)?result:Number(engine.state().volume);}}
 finally{volumeUpdating=false;}
 if(!Number.isFinite(actual))actual=Number.isFinite(previous)?previous:1;
 paintVolume(actual);
 var device=Math.abs(actual-desired)>.04;
 q('.qd-photo-dial')?.classList?.toggle('qd-volume-device',device);
 text('.qd-volume-note',device?'Громкость регулируется на устройстве':'Громкость '+Math.round(actual*100)+'%');
 var now=performance.now();
 if(feedback&&Math.abs(actual-previous)>.005&&now-lastVolumeFeedback>=45){
   lastVolumeFeedback=now;if(clickEnabled)makeClick('detent');
   // Use Android's native haptic feedback; honor the user's global vibration setting.
   try{
     if(!document.hidden&&window.kunHaptics98Enabled?.()!==false&&localStorage.getItem('kun_haptics_v98')!=='off'){
       if(window.kunAndroid?.postMessage)window.kunAndroid.postMessage(JSON.stringify({kind:'volumeHaptic'}));
       else navigator.vibrate?.(8);
     }
   }catch(_){}
 }
 return actual;
}
function dialPoint(dial,e){
 var r=dial.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
 return {angle:Math.atan2(x,-y)*180/Math.PI,radius:Math.hypot(x,y),size:Math.min(r.width,r.height)};
}
function resetVolumeDrag(){
 var old=volumeDrag;volumeDrag=null;
 if(old){old.dial.classList.remove('qd-dial-dragging');if(old.dial.hasPointerCapture?.(old.id))try{old.dial.releasePointerCapture(old.id)}catch(_){}}
}
function bindVolumeDial(){
 var dial=q('.qd-photo-dial'),range=q('#qdVolume');if(!dial||!range)return;
 range.addEventListener('input',function(){commitVolume(Number(range.value),true);});
 range.addEventListener('keydown',function(){delete dial.dataset.pointerFocus;});
 range.addEventListener('blur',function(){delete dial.dataset.pointerFocus;});
 dial.addEventListener('click',function(e){if(e.target!==range)e.preventDefault();});
 dial.addEventListener('pointerdown',function(e){
   if(volumeDrag||!e.isPrimary||e.button!==0)return;
   e.preventDefault();dial.dataset.pointerFocus='1';range.focus({preventScroll:true});
   var p=dialPoint(dial,e),value=Number(engine.state().volume)||0;
   // Drag from any point; retain the current detent until actual rotation.
   volumeDrag={id:e.pointerId,dial,angle:p.radius>p.size*.12?p.angle:null,value,detent:detentValue(value)};
   dial.classList.add('qd-dial-dragging');
   try{dial.setPointerCapture(e.pointerId)}catch(_){}
 });
 dial.addEventListener('pointermove',function(e){
   var d=volumeDrag;if(!d||e.pointerId!==d.id)return;
   e.preventDefault();var p=dialPoint(dial,e);if(p.radius<p.size*.12){d.angle=null;return;}
   if(d.angle===null){d.angle=p.angle;return;}
   var delta=angleDelta(p.angle,d.angle);d.angle=p.angle;
   d.value=Math.max(0,Math.min(1,d.value+delta/240));
   var next=detentValue(d.value);if(next!==d.detent){d.detent=next;commitVolume(next,true);}
 });
 ['pointerup','pointercancel','lostpointercapture'].forEach(function(type){dial.addEventListener(type,function(e){if(volumeDrag&&volumeDrag.id===e.pointerId)resetVolumeDrag();});});
}
function sync(){
 if(!root)return;
 var st=engine.state(),working=!!(loaded&&st.active&&st.deck&&st.reciter===loaded),busyNow=busy(),ready=phase==='ready'&&!!loaded;
 var sound=working&&st.playing&&ready;
 root.classList.toggle('qd-playing',sound);
 root.classList.toggle('qd-photo-original-cassette',ready&&loaded==='ar.alafasy');
 q('.qd-status-dot').classList.toggle('lit',sound);
 q('.qd-status-dot').classList.toggle('waiting',working&&st.pending);
 var status=phase==='opening'?'LID OPEN':phase==='inserting'?'INSERTING':phase==='closing'?'LID CLOSE':phase==='ejecting'?'EJECT':!loaded?'NO TAPE':working&&st.failed?'ERROR':working&&st.pending?'LOADING':sound?'PLAY':working&&st.paused?'PAUSE':'READY';
 text('.qd-display-status',status);
 var surah=info(working&&st.surah?st.surah:selectedSurah);
 if(working&&st.surah&&selectedSurah!==st.surah){selectedSurah=st.surah;q('#qdSurah').value=String(selectedSurah);}
 text('.qd-display-surah',loaded?surah.name:'Кассета не вставлена');
 text('.qd-display-reciter',loaded?rec(loaded).name:'Выберите одну из кассет');
 var label=q('.qd-photo-reciter-label');if(label)label.textContent=rec(loaded)?.name||'';
 text('.qd-display-ayah',loaded?'СУРА '+surah.number+' · ЦЕЛИКОМ':'—');
 var saved=loaded&&engine.bookmark?.(loaded,selectedSurah),elapsed=working?st.elapsed:saved?.elapsed||0,duration=working?st.duration:saved?.duration||0;
 text('.qd-clock',time(elapsed)+' / '+(duration?time(duration):'—:—'));text('.qd-track-current',time(elapsed));text('.qd-track-total',duration?time(duration):'—:—');
 var seek=q('.qd-seek');seek.disabled=!working||!duration||busyNow||st.failed;if(!seek.matches(':active')){seek.max=duration||1;seek.value=elapsed;}seek.style.setProperty('--qd-seek-pct',duration?100*elapsed/duration+'%':'0%');
 if(!volumeUpdating)paintVolume(st.volume);
 var message=phase==='opening'?'Крышка открывается…':phase==='inserting'?'Кассета вставляется…':phase==='closing'?'Крышка закрывается…':phase==='ejecting'?'Кассета извлекается…':!loaded?'Вставьте кассету, затем нажмите Play.':working&&st.failed?'Запись недоступна. Нажмите Play для повторной попытки.':working&&st.pending?'Загрузка записи… катушки пока неподвижны.':sound?'Воспроизведение Корана':working&&st.paused?'Пауза · нажмите Play для продолжения.':'Кассета готова. Нажмите Play.';
 text('.qd-status-text',message);
 disabled('play',!ready||sound||(working&&st.pending));disabled('pause',!ready||!working||(!sound&&!st.pending));disabled('stop',!ready||!working);disabled('eject',!ready);
 disabled('previous',!ready||!working||st.failed||st.surah<=1);disabled('next',!ready||!working||st.failed||st.surah>=114);
 all('[data-qd="select"]').forEach(function(e){e.disabled=busyNow;e.setAttribute('aria-pressed',String(e.dataset.id===loaded));});
 q('#qdSurah').disabled=busyNow;
}
function click(e){
 var b=e.target.closest('[data-qd]');if(!b||b.disabled)return;
 var a=b.dataset.qd,st=engine.state();
 if(a==='back'){closeDeck();return;}
 if(a==='settings-open'){setSurface('settings');q('.qd-settings-done').focus({preventScroll:true});return;}
 if(a==='settings-close'){closeSettingsSheet();return;}
 if(a==='reciters'){setSurface('reciters');q('.qd-rec-header button').focus({preventScroll:true});q('.qd-rec-item[aria-pressed=true]')?.scrollIntoView({block:'center'});return;}
 if(a==='rec-back'){setSurface('main');q('.qd-rec-open').focus({preventScroll:true});return;}
 if(a==='select'){selectCassette(b.dataset.id);return;}
 if(a==='read'){window.KunDeckAmbience?.clear();var s=selectedSurah;closeDeck(function(){engine.openReading(s);});return;}
 if(a==='eject'){eject();return;}
 if(!loaded||phase!=='ready')return;
 makeClick();
 if(a==='play'){window.KunDeckAmbience?.prime();if(st.active&&st.deck&&st.reciter===loaded&&st.surah===selectedSurah&&(st.paused||st.failed))engine.resume();else engine.start(loaded,selectedSurah);}
 else if(a==='pause')engine.pause();
 else if(a==='stop')engine.stop();
 else if(a==='previous')engine.previous();
 else if(a==='next')engine.next();
 sync();
}
function changed(e){
 if(e.target.id==='qdSurah'){var s=Number(e.target.value);if(!Number.isInteger(s)||s<1||s>114)return;engine.stop();selectedSurah=s;try{localStorage.setItem('kun_deck_last_track_v1',JSON.stringify({id:loaded,surah:s}));}catch(e){}sync();}
 else if(e.target.id==='qdClick'){clickEnabled=e.target.checked;try{localStorage.setItem('kun_deck_click',clickEnabled?'1':'0');}catch(x){}}
 else if(e.target.classList.contains('qd-seek')){engine.seek(Number(e.target.value));sync();}
 else if(e.target.id==='qdVolume'&&Math.abs(Number(e.target.value)-Number(engine.state().volume))>.025){commitVolume(Number(e.target.value),true);}
}
function closeDeck(cb,fromPop){
 if(!root){if(cb)cb();return;}
 cancelAnimation();resetSheetMotion();resetVolumeDrag();
 if(busy())phase=loaded?'ready':'empty';
 window.KunDeckAmbience?.detach();root.remove();root=null;document.body.classList.remove('qr-deck-open');if(!cb&&returnFocus&&returnFocus.isConnected)returnFocus.focus({preventScroll:true});returnFocus=null;
 if(wasHistory&&!fromPop){wasHistory=false;afterClose=cb||null;try{history.back();return;}catch(e){afterClose=null;}}
 wasHistory=false;if(cb)cb();
}
function openDeck(){
 if(root)return;
 engine=window.KunQuranDeckAudio;if(!engine)return;
 catalog=engine.catalog();
 try{clickEnabled=localStorage.getItem('kun_deck_click')!=='0';}catch(e){}
 var st=engine.state();
 if(st.active&&rec(st.reciter)){loaded=st.reciter;selectedSurah=st.surah||1;phase='ready';}
 else if(!initialized){var saved=null;try{saved=localStorage.getItem('kun_deck_reciter');}catch(e){}loaded=saved===''?null:rec(saved)?saved:'ar.alafasy';selectedSurah=1;try{var last=JSON.parse(localStorage.getItem('kun_deck_last_track_v1')||'null');if(last&&last.id===loaded&&Number.isInteger(last.surah)&&last.surah>=1&&last.surah<=114)selectedSurah=last.surah;}catch(e){}phase=loaded?'ready':'empty';}
 else if(loaded){phase='ready';}
 initialized=true;
 returnFocus=document.activeElement;
 root=document.createElement('main');root.id='kunCassetteDeck';root.className='qd-root';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Магнитофон Корана');
 root.innerHTML=markup();document.body.classList.add('qr-deck-open');document.body.appendChild(root);
 root.addEventListener('click',click);root.addEventListener('change',changed);window.KunDeckAmbience?.mount(root);bindSheetDrag();bindVolumeDial();
 q('#qdSurah').value=String(selectedSurah);updateShelf();setSlot(loaded);setPhase(phase);q('.qd-back').focus({preventScroll:true});
 try{history.pushState({kmDeck:true},'');wasHistory=true;}catch(e){wasHistory=false;}
}
window.addEventListener('kun-quran-deck-state',sync);
window.addEventListener('popstate',function(){if(afterClose){var cb=afterClose;afterClose=null;cb();return;}if(root)closeDeck(null,true);});
document.addEventListener('keydown',function(e){
 if(!root)return;
 if(e.key==='Escape'){e.preventDefault();if(!q('.qd-settings-sheet').hidden){closeSettingsSheet();}else if(!q('.qd-rec-screen').hidden){setSurface('main');q('.qd-rec-open').focus();}else closeDeck();return;}
 if(e.key==='Tab'){
  var area=!q('.qd-settings-sheet').hidden?q('.qd-settings-panel'):!q('.qd-rec-screen').hidden?q('.qd-rec-screen'):root;
  var controls=Array.from(area.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled)')).filter(function(x){return x.getClientRects().length&&!x.closest('[inert]')&&(!x.closest('.qd-rec-screen')||!q('.qd-rec-screen').hidden);});
  if(!controls.length)return;
  var first=controls[0],last=controls[controls.length-1],active=document.activeElement;
  if(e.shiftKey&&(active===first||!controls.includes(active))){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&(active===last||!controls.includes(active))){e.preventDefault();first.focus();}
 }
});
window.openQuranCassetteDeck=openDeck;
})();
