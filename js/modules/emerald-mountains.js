/* Presentation-only adaptation of the approved Emerald Mountains design.
 * Prayer state is read from the existing scheduler; only the local artwork choice is stored. */
(function(root){
'use strict';
const moduleArt={
 'hub-quran':'quran','hub-worship':'x-zikr-hero','hub-knowledge':'x-knowledge-hero','hub-progress':'x-achievements-hero','hub-rewards':'x-treasury-hero','treasure-vault':'x-treasury-hero','hub-more':'x-settings-hero',
 khatm:'quran',tauba:'x-journal-hero',names:'x-knowledge-hero',azkar:'azkar',zikr:'x-zikr-hero',tasbih:'x-zikr-hero',fasting:'x-fast-hero',prayer:'x-juma-hero',juma:'x-juma-hero',achievements:'x-achievements-hero',stars:'x-stars-hero',faith:'x-knowledge-hero','prophet-story':'x-knowledge-hero',battles:'x-campaigns-hero',army:'x-campaigns-hero',collection:'collection',quiz:'x-knowledge-hero',dictionary:'x-knowledge-hero',quran:'quran',settings:'x-settings-hero'
};
const actionArt={
 'hub-quran':'quran-stand','hub-worship':'beads',juma:'x-mosque-juma','hub-knowledge':'scroll','hub-progress':'progress','hub-more':'tiles',prayer:'mosque',zikr:'beads',tasbih:'x-tasbih',azkar:'x-sunrise',fasting:'x-ramadan',faith:'x-kaaba',names:'x-names-book','prophet-story':'x-sira-mosque',battles:'swords',army:'flag',quiz:'x-quiz',dictionary:'x-dictionary',collection:'cards',achievements:'x-medal','hub-rewards':'x-emerald-chest',khatm:'paper',settings:'x-appearance',quran:'openbook',stars:'x-gold-star',tauba:'x-journal-book'
};
function phaseForPrayerTimes(timings,tz,now=Date.now()){
 try{
  if(!timings||!tz)return 'isha';
  const times=['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'].map(k=>{
   const m=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(timings[k]);return m?Number(m[1])*60+Number(m[2]):NaN;
  });
  if(times.some((v,i)=>!Number.isFinite(v)||(i>0&&v<=times[i-1])))return 'isha';
  const parts=new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(now));
  const n=Number(parts.find(p=>p.type==='hour').value)*60+Number(parts.find(p=>p.type==='minute').value);
  if(n<times[0]||n>=times[5])return 'isha';
  if(n<times[1])return 'fajr';if(n<times[3])return 'sunrise';if(n<times[4])return 'asr';return 'maghrib';
 }catch(_){return 'isha';}
}
// Personal artwork only: no location, prayer schedule or theme data is changed.
const PRAYER_SCENE_KEY='kunPrayerHomeScene';
function normalizePrayerScene(value){return ['constellation','mosque-night','live-gradient'].includes(value)?value:'auto';}
function readPrayerScene(storage){try{return normalizePrayerScene(storage?.getItem(PRAYER_SCENE_KEY));}catch(_){return 'auto';}}
function applyPrayerScene(hero,value,storage){
 const scene=normalizePrayerScene(value);if(hero)hero.dataset.scene=scene;
 try{storage?.setItem(PRAYER_SCENE_KEY,scene);}catch(_){}
 return scene;
}
function canPrayerSheetScroll(top,height,visible,delta){
 return delta>0?top+visible<height-1:delta<0&&top>1;
}
if(typeof module!=='undefined'&&module.exports){module.exports={phaseForPrayerTimes,moduleArt,normalizePrayerScene,readPrayerScene,applyPrayerScene,canPrayerSheetScroll};return;}
const d=root.document;if(!d)return;
const q=(s,p=d)=>p.querySelector(s);
function make(tag,cls){const e=d.createElement(tag);e.className=cls;return e;}
function sceneStorage(){try{return root.localStorage;}catch(_){return null;}}
function focusWithoutScroll(el){if(!el||!el.isConnected)return;try{el.focus({preventScroll:true});}catch(_){el.focus();}}
function createPrayerBackgroundGroup(){
 const group=make('div','em-prayer-setting-group em-prayer-backgrounds');
 group.id='emPrayerBackgrounds';
 const title=make('h3','em-prayer-setting-label');title.textContent='Фон главного экрана';group.append(title);
 const info=make('p','em-prayer-background-note');info.textContent='Оригинальные фотографии сохраняются. Можно выбрать постоянную картину или отдельный живой градиент по положению солнца.';group.append(info);
 const options=make('div','em-prayer-scene-options');
 const scenes=[['auto','Автоматически','Оригинальные картины · по времени намаза','home-day.webp'],['live-gradient','Живой градиент','SunCalc · положение солнца','sun-gradient-v95.svg'],['constellation','Золотое созвездие','Постоянный фон','user-constellation.jpeg'],['mosque-night','Ночь над мечетью','Постоянный фон','user-mosque-night.jpeg']];
 const refresh=()=>{
  const value=normalizePrayerScene(q('.em-home-hero')?.dataset.scene);
  for(const btn of options.querySelectorAll('button[data-prayer-scene]'))btn.setAttribute('aria-pressed',String(btn.dataset.prayerScene===value));
 };
 for(const [id,name,description,picture] of scenes){
  const button=make('button','em-prayer-scene-option');button.type='button';button.dataset.prayerScene=id;button.setAttribute('aria-pressed','false');
  const preview=make('img','em-prayer-scene-preview');preview.src='images/emerald/'+picture;preview.alt='';preview.decoding='async';
  const copy=make('span','em-prayer-scene-copy'),label=make('strong','em-prayer-scene-name'),sub=make('small','em-prayer-scene-description');
  label.textContent=name;sub.textContent=description;copy.append(label,sub);
  const check=make('span','em-prayer-scene-check');check.textContent='✓';check.setAttribute('aria-hidden','true');
  button.append(preview,copy,check);options.append(button);
  button.addEventListener('click',()=>{applyPrayerScene(q('.em-home-hero'),id,sceneStorage());refresh();d.dispatchEvent(new CustomEvent('kunmusliman:prayer-scene',{detail:{scene:id}}));});
 }
 group.append(options);refresh();return group;
}
function createPrayerModalScrollLock(overlay,sheet){
 let position=null,touch=null,background=[];
 const html=d.documentElement;
 function lock(){
  if(position)return;
  position={x:root.scrollX||0,y:root.scrollY||0};
  html.style.setProperty('--em-prayer-lock-top',(-position.y)+'px');
  html.style.setProperty('--em-prayer-lock-left',(-position.x)+'px');
  html.style.setProperty('--em-prayer-lock-width',html.clientWidth+'px');
  html.classList.add('em-prayer-modal-open');
  background=Array.from(d.querySelectorAll('.app-container')).filter(el=>!el.contains(overlay)).map(el=>[el,el.inert]);
  for(const [el] of background)el.inert=true;
 }
 function unlock(){
  if(!position)return;
  // Body-fixed lock stops Safari scroll chaining; drop it before restoring the original viewport.
  html.classList.remove('em-prayer-modal-open');
  for(const name of ['--em-prayer-lock-top','--em-prayer-lock-left','--em-prayer-lock-width'])html.style.removeProperty(name);
  for(const [el,prior] of background)el.inert=prior;
  background=[];touch=null;
  root.scrollTo({top:position.y,left:position.x,behavior:'instant'});
  position=null;
 }
 function isScrollable(target,delta){
  if(!sheet.contains(target))return false;
  for(let el=target;el&&sheet.contains(el);el=el.parentElement){
   if((el===sheet||['auto','scroll'].includes(root.getComputedStyle(el).overflowY))&&canPrayerSheetScroll(el.scrollTop,el.scrollHeight,el.clientHeight,delta))return true;
   if(el===sheet)break;
  }
  return false;
 }
 // Retain native vertical scroll inside the sheet and nested city results;
 // at either end cancel only vertical dragging, leaving horizontal edge Back to swipe-back.js.
 overlay.addEventListener('touchstart',e=>{const p=e.touches[0];touch=e.touches.length===1?{x:p.clientX,y:p.clientY}:null;},{passive:true});
 overlay.addEventListener('touchmove',e=>{
  if(overlay.hidden||!touch||e.touches.length!==1)return;
  const p=e.touches[0],dx=p.clientX-touch.x,dy=touch.y-p.clientY;touch={x:p.clientX,y:p.clientY};
  if(Math.abs(dy)>Math.abs(dx)&&e.cancelable&&!isScrollable(e.target,dy))e.preventDefault();
 },{passive:false});
 for(const event of ['touchend','touchcancel'])overlay.addEventListener(event,()=>{touch=null;},{passive:true});
 overlay.addEventListener('wheel',e=>{if(!overlay.hidden&&e.cancelable&&!isScrollable(e.target,e.deltaY))e.preventDefault();},{passive:false});
 return {lock,unlock};
}
function update(event){
 const hero=q('.em-home-hero');if(!hero)return;
 const detail=event&&event.detail||{};
 const phase=phaseForPrayerTimes(detail.timings,detail.tz);
 if(hero.dataset.phase!==phase)hero.dataset.phase=phase;
 const pairs=[['em-next-name','nextPrayerName'],['em-next-time','nextPrayerTime'],['em-next-count','nextPrayerCountdown']];
 for(const [cls,id] of pairs){const a=q('.'+cls),b=d.getElementById(id);if(a&&b&&a.textContent!==b.textContent)a.textContent=b.textContent;}
}
function artFor(el){
 const cmd=el.getAttribute('onclick')||'';
 const m=/openModule\(['"]([^'"]+)/.exec(cmd);
 return m?actionArt[m[1]]:cmd.includes('openQuranReader')?'openbook':cmd.includes('quranListen')?'headphones':cmd.includes('openGroupKhatm')?'group':cmd.includes('CompanionStories')?'x-history-scroll':cmd.includes('Leaderboard')||cmd.includes('Progress')?'progress':cmd.includes('Wheel')?'x-gold-star':cmd.includes('Chest')?'x-gold-chest':cmd.includes('Vault')?'x-emerald-chest':cmd.includes('Calendar')?'x-calendar':cmd.includes('Tutorial')?'x-questions':null;
}
function decorateAzkar(container){
 const cards=Array.from(container.children).filter(el=>q('.azkar-check',el));
 if(!cards.length)return;
 let progress=q('.em-azkar-progress',container);
 if(!progress){progress=make('div','em-azkar-progress');const label=make('div','em-azkar-progress-label'),meter=make('progress','em-azkar-meter');progress.append(label,meter);container.prepend(progress);}
 const done=cards.filter(el=>q('.azkar-check',el).checked).length;
 const active=q('#module-azkar .azkar-tab.active');if(active&&['morning','evening'].includes(active.dataset.tab)){for(const node of active.childNodes)if(node.nodeType===3&&/\(\d+\)/.test(node.textContent)){const value=node.textContent.replace(/\(\d+\)/,'('+cards.length+')');if(value!==node.textContent)node.textContent=value;}}
 const label=q('.em-azkar-progress-label',progress),meter=q('progress',progress);
 label.textContent=done+' / '+cards.length;meter.max=cards.length;meter.value=done;meter.setAttribute('aria-label','Прочитано азкаров');
 for(const card of cards){
  if(card.classList.contains('em-azkar-card'))continue;
  const input=q('.azkar-check',card),lab=input.closest('label'),header=lab&&lab.parentElement,title=lab&&q('span',lab);
  if(!lab||!header||!title)continue;
  card.classList.add('em-azkar-card');header.classList.add('em-azkar-card-header');title.classList.add('em-azkar-title');header.insertBefore(title,lab);
  lab.classList.add('em-azkar-check');const text=make('span','em-azkar-mark-text');text.textContent=input.checked?'Прочитано':'Отметить прочитанным';lab.append(text);card.append(lab);
 }
}
function decorateJuma(){
 const screen=d.getElementById('module-juma'),card=screen&&q('.ios-card',screen);if(!card)return;
 const items=Array.from(card.children),intro=items[1],khutba=items.find(x=>q('#khutbaLink',x)),tasks=items.find(x=>x.textContent.includes('Что делать в пятницу'));
 if(intro)intro.classList.add('em-juma-intro');
 if(tasks&&khutba&&tasks!==khutba){card.insertBefore(tasks,khutba);tasks.classList.add('em-juma-tasks');khutba.classList.add('em-juma-khutba');const arts=['openbook','x-rose'];for(const [i,row] of Array.from(tasks.querySelectorAll('div[style*="align-items: center"]')).entries()){const icon=row.firstElementChild;if(icon&&icon.tagName==='SPAN'&&arts[i]){icon.dataset.emArt=arts[i];icon.classList.add('em-juma-art');}}}
}
function decorateKhatm(){
 const position=d.getElementById('currentPositionDisplay');if(!position)return;
 const next=make('button','em-khatm-continue');next.type='button';next.textContent='Продолжить чтение →';
 next.addEventListener('click',()=>{const p=Math.trunc(Number(root.userData?.khatm?.currentPage)||1);if(typeof root.openQuranPage==='function')root.openQuranPage(Math.max(1,Math.min(604,p)));});
 position.insertAdjacentElement('afterend',next);
 const intro=q('#module-hub-quran .hub-intro');if(!intro)return;
 const resume=make('div','em-quran-resume'),label=make('small','em-quran-resume-label'),value=make('strong','em-quran-resume-value'),cta=make('button','em-quran-resume-button');
 label.textContent='Текущая позиция хатма';cta.type='button';cta.textContent='Продолжить →';cta.addEventListener('click',()=>next.click());resume.append(label,value,cta);intro.append(resume);
 const sync=()=>{const text=position.textContent.trim().replace(/^Сура:\s*\d+\.\s*/,'').replace(/\s*\|\s*/g,' · ');if(value.textContent!==text)value.textContent=text;};sync();new MutationObserver(sync).observe(position,{childList:true,characterData:true,subtree:true});
}
function refineReferenceInteractiveRows(){
 const filter=d.getElementById('achievementFilter');
 if(filter){const grid=make('div','em-achievement-categories');grid.setAttribute('role','group');grid.setAttribute('aria-label','Разделы достижений');
  const artwork={all:'x-achievement-cards',khatm:'x-achievement-hatm',surah:'x-achievement-book',zikr:'x-achievement-beads',azkar:'x-sunrise',salawat:'x-achievement-rose',tasbih:'x-tasbih',names:'x-names-book',prophet:'x-sira-mosque',stars:'x-gold-star',battles:'swords',collection:'cards',fasting:'x-achievement-moon',quiz:'x-quiz',level:'progress',juma:'x-mosque-juma'};
  const refresh=()=>{for(const tile of grid.children)tile.setAttribute('aria-pressed',String(tile.dataset.achievementCategory===filter.value));};
  for(const opt of filter.options){const b=make('button','em-achievement-category');b.type='button';b.dataset.achievementCategory=opt.value;if(artwork[opt.value])b.dataset.emArt=artwork[opt.value];const name=make('span','em-achievement-category-label');name.textContent=opt.textContent.replace(/^[^\p{L}\p{N}]+/u,'');b.append(name);b.addEventListener('click',()=>{filter.value=opt.value;filter.dispatchEvent(new Event('change',{bubbles:true}));refresh();});grid.append(b);}
  filter.classList.add('em-reference-native-filter');filter.setAttribute('aria-hidden','true');filter.tabIndex=-1;filter.insertAdjacentElement('afterend',grid);filter.addEventListener('change',refresh);refresh();
 }
 const vault=d.getElementById('treasureVaultContent');
 if(vault){const decorate=()=>{const panel=q('.tv-panel',vault),chests=panel&&q('.tv-chests',panel),quests=panel&&q('.tv-quests',panel);if(!panel||!chests||!quests||panel.classList.contains('em-vault-layout'))return;panel.classList.add('em-vault-layout');const title=make('h3','em-vault-chest-title');title.textContent='Сундуки';quests.insertAdjacentElement('afterend',title);title.insertAdjacentElement('afterend',chests);
   const arts=['x-treasury-book','x-azkar-bowl','x-treasury-beads','x-treasury-rose','x-achievement-moon'];for(const [i,row] of Array.from(quests.querySelectorAll('.tv-quest')).entries()){const icon=q('.tv-quest-icon',row);if(icon&&arts[i])icon.dataset.emArt=arts[i];}
   for(const [i,row] of Array.from(chests.querySelectorAll('.tv-chest')).entries()){const icon=q('.tv-chest-art',row),art=['x-gold-chest','x-emerald-chest','x-sapphire-chest'][i];if(icon&&art)icon.dataset.emArt=art;}
  };decorate();new MutationObserver(decorate).observe(vault,{childList:true});
 }
 const regular=d.getElementById('fastingRegularContent');
 if(regular){const today=d.getElementById('toggleFastTodayBtn')?.parentElement,stats=d.getElementById('fastingTotalDays')?.parentElement?.parentElement?.parentElement;
  if(today&&stats&&today.parentElement===regular&&stats.parentElement===regular){today.insertAdjacentElement('afterend',stats);today.classList.add('em-fast-today');stats.classList.add('em-fast-stats');}
  const icons={fastingMonday:'x-calendar',fastingThursday:'x-calendar',fastingWhiteDays:'x-white-moon'};
  for(const [id,icon] of Object.entries(icons)){const lab=d.getElementById(id)?.closest('label');if(lab)lab.dataset.emArt=icon;}
 }
 const tasks=d.getElementById('dailyTasksGrid');if(tasks){const decorate=()=>{for(const node of tasks.querySelectorAll('.daily-task-icon')){const t=node.textContent;const art=t.includes('📖')?'x-stars-book':t.includes('📿')?'x-stars-beads':t.includes('🌅')?'x-stars-sun':t.includes('🌹')?'x-rose':null;if(art)node.dataset.emArt=art;}};decorate();new MutationObserver(decorate).observe(tasks,{childList:true,subtree:true});}

}
function refinePersonalKhatm(){
 const screen=d.getElementById('module-khatm'),card=screen&&q('.ios-card',screen),ring=d.getElementById('khatmRingSvg'),position=d.getElementById('currentPositionDisplay');
 if(!card||!ring||!position)return;
 const ringWrap=ring.parentElement,positionWrap=position.parentElement,stats=d.getElementById('completedKhatmsDisplay')?.parentElement?.parentElement,goal=d.getElementById('dailyGoalText'),remaining=d.getElementById('remainingText');
 ringWrap.classList.add('em-khatm-ring-wrap');ring.setAttribute('role','img');ring.setAttribute('aria-label','Прогресс чтения Корана');
 positionWrap.classList.add('em-khatm-position');ringWrap.insertAdjacentElement('afterend',positionWrap);
 const oldTitle=card.firstElementChild;if(oldTitle&&oldTitle!==ringWrap)oldTitle.classList.add('em-khatm-duplicate-heading');
 if(stats){stats.classList.add('em-khatm-metrics');positionWrap.insertAdjacentElement('afterend',stats);if(remaining){const block=make('div','em-khatm-remaining');block.append(remaining);stats.append(block);}}
 const cooldown=d.getElementById('khatmCooldownMsg');if(cooldown)positionWrap.insertAdjacentElement('afterend',cooldown);
 if(goal){goal.parentElement.classList.add('em-khatm-goal');if(stats)stats.insertAdjacentElement('afterend',goal.parentElement);}
 const manual=make('details','em-khatm-disclosure'),manualHead=make('summary','em-khatm-disclosure-title');manualHead.textContent='Ручной учёт чтения';manual.append(manualHead);
 const add=d.getElementById('addPageBtn')?.parentElement,complete=d.getElementById('completeSurahBtn')?.parentElement,remove=d.getElementById('removePageBtn')?.parentElement,sura=d.getElementById('suraSelect')?.parentElement,page=d.getElementById('pageInput')?.parentElement?.parentElement;
 for(const node of [add,complete,sura,page,remove])if(node)manual.append(node);
 const plan=make('details','em-khatm-disclosure'),planHead=make('summary','em-khatm-disclosure-title');planHead.textContent='План чтения';plan.append(planHead);const period=d.getElementById('khatmPeriod')?.parentElement;if(period)plan.append(period);
 card.append(plan,manual);
}
function refinePrayerAndFriday(){
 const prayer=d.getElementById('module-prayer'),hero=prayer&&q('.em-module-hero',prayer),card=prayer&&q('.prayer-unified-card',prayer),next=d.getElementById('nextPrayerInfo');
 if(prayer&&hero&&card&&next){
  hero.removeAttribute('aria-hidden');hero.append(next);hero.classList.add('em-prayer-hero');
  const overlay=make('div','em-prayer-settings-overlay');overlay.id='emPrayerSettings';overlay.hidden=true;overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','emPrayerSettingsTitle');
  const sheet=make('section','em-prayer-settings-sheet'),header=make('header','em-prayer-settings-header'),title=make('h2','em-prayer-settings-title'),close=make('button','em-prayer-settings-back');
  title.id='emPrayerSettingsTitle';title.textContent='Настройки намаза';close.type='button';close.setAttribute('aria-label','Закрыть настройки намаза');close.textContent='‹';header.append(close,title);sheet.append(header);
  for(const [id,label] of [['cityInput','Город и геопозиция'],['mazhabSelect','Метод расчёта'],['asrSchoolSelect','Мазхаб для Асра'],['azanBox','Звук азана']]){
   const el=d.getElementById(id);if(!el)continue;const node=id==='cityInput'?el.closest('.pl-box'):el,group=make('div','em-prayer-setting-group'),h=make('h3','em-prayer-setting-label');h.textContent=label;group.append(h,node);sheet.append(group);
  }
  const backgrounds=createPrayerBackgroundGroup();sheet.append(backgrounds);
  const notif=make('button','em-prayer-notifications');notif.type='button';notif.textContent='Уведомления о намазе ›';notif.addEventListener('click',()=>{dismiss();if(typeof root.openNotifSettings==='function')root.openNotifSettings();});sheet.append(notif);
  overlay.append(sheet);d.body.append(overlay);const gear=d.getElementById('kunPrayerSettingsEntry');if(!gear)return;
  gear.setAttribute('aria-controls',overlay.id);gear.setAttribute('aria-expanded','false');
  const scrollLock=createPrayerModalScrollLock(overlay,sheet);let returnFocus=null;
  const dismiss=()=>{if(overlay.hidden)return;overlay.hidden=true;gear.setAttribute('aria-expanded','false');scrollLock.unlock();focusWithoutScroll(returnFocus);returnFocus=null;};
  const show=(trigger,toBackground=false)=>{
   if(overlay.hidden){returnFocus=trigger;scrollLock.lock();overlay.hidden=false;gear.setAttribute('aria-expanded','true');sheet.scrollTop=0;focusWithoutScroll(close);}
   if(toBackground)sheet.scrollTop=Math.max(0,backgrounds.offsetTop-header.offsetHeight-8);
  };
  gear.addEventListener('click',()=>show(gear));
  // Stale installed shells can still use the old shortcut; settings live only inside the prayer module.
  root.openPrayerBackgroundSettings=()=>{if(!prayer.classList.contains('active'))root.openModule?.('prayer');show(gear,true);};
  close.addEventListener('click',dismiss);overlay.addEventListener('click',e=>{if(e.target===overlay)dismiss();});
  overlay.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();dismiss();}});
  // Ensure navigating away or restoring from bfcache can never leave the document body locked.
  root.addEventListener('pagehide',dismiss);
  const first=card.firstElementChild;if(first&&first!==next&&!first.id)first.classList.add('em-prayer-duplicate-title');
  const rowIds=['fajrTime','sunriseTime','dhuhrTime','asrTime','maghribTime','ishaTime'],art=['x-sunrise','x-journal-sun','x-stars-sun','x-sunrise','x-ramadan','x-journal-moon'];
  for(const [i,id] of rowIds.entries()){const value=d.getElementById(id),row=value?.parentElement,icon=row?.firstElementChild;if(row)row.classList.add('em-prayer-row');if(icon){icon.dataset.emArt=art[i];icon.classList.add('em-prayer-row-icon');}}
  const sync=()=>{const n=d.getElementById('nextPrayerName')?.textContent?.trim().toLowerCase();for(const id of rowIds){const row=d.getElementById(id)?.parentElement,label=row?.children[1]?.firstElementChild?.textContent?.trim().toLowerCase();if(row)row.classList.toggle('em-prayer-upcoming',!!n&&n===label);}};sync();d.addEventListener('kunmusliman:prayer-times',sync);
 }
 const juma=q('#module-juma .ios-card'),kahf=d.getElementById('jumaKahfCheck'),khutba=d.getElementById('jumaKhutbaCheck');
 if(juma&&kahf&&khutba){
  const block=kahf.closest('label')?.parentElement,heading=q('.ios-card-title',juma);if(block&&heading){block.classList.add('em-juma-checklist');heading.insertAdjacentElement('afterend',block);
   const h=block.firstElementChild;if(h){h.classList.add('em-juma-checklist-heading');const left=h.firstElementChild;if(left)left.textContent='Дела на пятницу';const count=make('span','em-juma-task-count');h.append(count);const meter=make('progress','em-juma-task-meter');meter.max=2;meter.setAttribute('aria-label','Выполнено условий пятницы');h.insertAdjacentElement('afterend',meter);
    const refresh=()=>{const n=Number(kahf.checked)+Number(khutba.checked);if(meter.value!==n)meter.value=n;if(count.textContent!==n+' / 2')count.textContent=n+' / 2';};refresh();block.addEventListener('change',refresh);d.addEventListener('click',()=>{if(d.getElementById('module-juma')?.classList.contains('active'))root.requestAnimationFrame(refresh);},{passive:true});}
   for(const [input,art] of [[kahf,'openbook'],[khutba,'x-microphone']]){const label=input.closest('label');label.dataset.emArt=art;label.classList.add('em-juma-check-row');}
   const khutbaPanel=q('.em-juma-khutba',juma);if(khutbaPanel)block.insertAdjacentElement('afterend',khutbaPanel);
   const guidance=make('details','em-juma-guidance'),summary=make('summary','em-juma-guidance-title');summary.textContent='Сунны и рекомендации пятницы';guidance.append(summary);
   for(const node of Array.from(juma.children)){if(node===block||node===heading||node===khutbaPanel||node.id==='claimJumaCardBtn')continue;if(node.classList.contains('em-juma-intro')||node.classList.contains('em-juma-tasks')||node.textContent.includes('Сунны пятницы'))guidance.append(node);}
   if(guidance.children.length>1)juma.append(guidance);
  }
 }
 for(const id of ['fastingMonday','fastingThursday','fastingWhiteDays']){const input=d.getElementById(id);if(input){input.hidden=true;input.disabled=true;input.tabIndex=-1;input.setAttribute('aria-hidden','true');input.closest('label')?.classList.add('em-fast-info-row');}}
}
function refineSettingsPresentation(){
 const report=root.reportBug;
 if(typeof report==='function'){
  root.reportBug=function(){
   if(d.getElementById('em-bug-sheet'))return;
   const overlay=make('div','em-bug-overlay');overlay.id='em-bug-sheet';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','em-bug-title');
   const sheet=make('section','em-bug-card'),title=make('h2','em-bug-title');title.id='em-bug-title';title.textContent='Сообщить об ошибке';
   const art=make('span','em-bug-art');art.dataset.emArt='x-bug';art.setAttribute('aria-hidden','true');const copy=make('p','em-bug-copy');copy.textContent='Опишите, где возникла ошибка, что произошло и что вы ожидали.';
   const go=make('button','em-bug-continue');go.type='button';go.textContent='Продолжить в WhatsApp';const close=make('button','em-bug-close');close.type='button';close.textContent='Отмена';
   const previous=d.activeElement;const dismiss=()=>{overlay.remove();previous?.focus();};close.addEventListener('click',dismiss);overlay.addEventListener('click',e=>{if(e.target===overlay)dismiss();});overlay.addEventListener('keydown',e=>{if(e.key==='Escape')dismiss();});go.addEventListener('click',()=>{dismiss();report();});sheet.append(art,title,copy,go,close);overlay.append(sheet);d.body.append(overlay);close.focus();
  };
 }
}
function refineReferenceComposition(){
 const nav=d.getElementById('navBar'),back=d.getElementById('backButton');
 if(nav)nav.classList.add('em-reference-nav');if(back)back.setAttribute('aria-label','Назад');
 const scroll=()=>d.body.classList.toggle('em-reference-scrolled',root.scrollY>85);root.addEventListener('scroll',scroll,{passive:true});scroll();
 // Move only the existing collection header (same IDs/handlers) onto its scenic hero.
 const collection=d.getElementById('module-collection'),head=collection&&q('.collection-premium-head',collection);
 if(head&&!collection.querySelector('.collection-ios-shell')){head.classList.add('em-reference-collection');collection.prepend(head);}
 const ring=d.getElementById('collectionProgressRing');if(ring&&!collection?.querySelector('.collection-ios-shell'))ring.classList.add('em-reference-progress');
 const own=collection&&q('.collection-ownership-tabs',collection);if(own&&!collection.querySelector('.collection-ios-shell')){const all=q('[data-ownership="all"]',own);if(all){own.prepend(all);const count=make('span','em-collection-all-count');all.textContent='Все карточки ';all.append(count);const opened=d.getElementById('collectionOpenCount'),closed=d.getElementById('collectionClosedCount');const sync=()=>{const n=(Number(opened?.textContent)||0)+(Number(closed?.textContent)||0);if(count.textContent!==String(n))count.textContent=String(n);};sync();const mo=new MutationObserver(sync);for(const el of [opened,closed])if(el)mo.observe(el,{childList:true,subtree:true,characterData:true});}}
 for(const screen of d.querySelectorAll('.module-screen')){
  const hero=q(':scope > .em-photo-hero',screen),sheet=hero&&hero.nextElementSibling;
  if(sheet&&!['module-azkar','module-zikr','module-tasbih'].includes(screen.id))sheet.classList.add('em-reference-sheet');
 }
 // The profile row stays compact; original email/ID/copy and statistics remain available
 // in the native details disclosure, never copied or written to another profile.
 const profile=q('#module-settings .kun-profile-card'),profileHead=profile&&q('.kun-profile-head',profile);
 if(profile&&profileHead){
  const details=make('details','em-profile-details'),summary=make('summary','em-profile-summary');summary.textContent='Данные профиля и прогресс';details.append(summary);
  const fields=[d.getElementById('settingsEmail')?.closest('.kun-profile-detail'),d.getElementById('settingsIdDisplay')?.closest('.kun-profile-detail'),q('.kun-profile-stats',profile)];
  for(const field of fields)if(field)details.append(field);
  profile.append(details);
  const login=d.getElementById('loginBtnSettings');if(login){const row=make('div','em-profile-login');row.append(login);profileHead.insertAdjacentElement('afterend',row);}
  const avatar=d.getElementById('settingsAvatarDisplay');if(avatar){const set=()=>{const isDefault=avatar.textContent.trim()==='👤';avatar.classList.toggle('em-default-avatar',isDefault);if(isDefault)avatar.dataset.emArt='x-guest';else delete avatar.dataset.emArt;};set();new MutationObserver(set).observe(avatar,{childList:true,subtree:true,characterData:true});}
 }
 const settings=q('#module-settings .kun-settings-group');if(settings){
  const order=['openSettingsThemes','openGlassSettings','openNotifSettings','openKunLang','openSettingsData','openKunmuslimanTutorial','openQA','reportBug'];
  for(const id of order){const b=Array.from(settings.children).find(e=>(e.getAttribute('onclick')||'').includes(id));if(b)settings.append(b);}
 }
 // Preserve each actual task input and its existing handler. Decorative row icons only.
 const goals=d.getElementById('dailyGoalsList'),goalArt={morningAdhkar:'x-journal-sun',eveningAdhkar:'x-journal-moon',fivePrayers:'x-prayer-rug',quranPage:'x-journal-book',noAnger:'x-rose',dua:'x-journal-rose',tahajjud:'x-journal-moon',fast:'x-ramadan',sadaqa:'x-charity'};
 if(goals){const group=goals.parentElement;group.classList.add('em-reference-goals');for(const lab of goals.querySelectorAll('label')){const input=q('.goal-check',lab);if(input&&goalArt[input.dataset.goal])lab.dataset.emArt=goalArt[input.dataset.goal];}
  const header=group.firstElementChild,progress=make('progress','em-reference-task-progress'),count=make('span','em-reference-task-count');if(header){header.append(count);header.insertAdjacentElement('afterend',progress);}
  const refresh=()=>{const boxes=Array.from(goals.querySelectorAll('.goal-check'));const done=boxes.filter(b=>b.checked).length;progress.max=boxes.length||1;progress.value=done;count.textContent=done+' / '+boxes.length;};refresh();goals.addEventListener('change',refresh);d.addEventListener('click',()=>{if(d.getElementById('module-tauba')?.classList.contains('active'))root.requestAnimationFrame(refresh);},{passive:true});
 }
 // Stars: keep rank and gold-card controls, place task rows before rank as in the original reference.
 const stars=d.getElementById('module-stars'),rank=d.getElementById('rankCard'),tasks=d.getElementById('dailyTasksGrid');if(stars&&rank&&tasks){const taskPanel=tasks.parentElement;if(taskPanel&&taskPanel.parentElement===rank.parentElement)rank.parentElement.insertBefore(taskPanel,rank);}
 // Juma task guidance and real eligible checkbox controls are retained; place guidance at top.
 const juma=q('#module-juma .ios-card'),jTasks=juma&&q('.em-juma-tasks',juma);if(juma&&jTasks){const title=q('.ios-card-title',juma);if(title)title.insertAdjacentElement('afterend',jTasks);}
}
function boot(){
 if(q('.em-home-hero'))return;
 const home=d.getElementById('homeScreen'),prayer=d.getElementById('prayerWidget');if(!home||!prayer)return;
 d.body.classList.add('em-design');
 const hero=make('section','em-home-hero');hero.dataset.phase='isha';hero.dataset.scene=readPrayerScene(sceneStorage());
 home.insertBefore(hero,home.firstChild);
 for(const selector of ['.premium-theme-toggle','.premium-home-intro','.rainbow-header','#prayerWidget']){const el=q(selector,home);if(el)hero.appendChild(el);}
 const header=q('.rainbow-header',hero);if(header){const title=q('.title-main',header);if(title)title.textContent='Kunmusliman';}
 const summary=make('div','em-next');summary.setAttribute('aria-label','Следующий намаз');
 for(const [cls,txt] of [['em-next-label','Следующий намаз'],['em-next-name','—'],['em-next-time','--:--'],['em-next-count','']]){const e=make('div',cls);e.textContent=txt;summary.appendChild(e);}
 prayer.insertBefore(summary,prayer.firstChild);
 prayer.tabIndex=0;prayer.setAttribute('role','button');prayer.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();prayer.click();}});
 const widgetHost=d.getElementById('v47Widgets');if(widgetHost){const widgetAnchor=q('.home-hub-grid',home)||hero;widgetAnchor.insertAdjacentElement('afterend',widgetHost);}
 const grid=q('.home-hub-grid',home),xp=q('.xp-bar',home),streak=d.getElementById('homeStreakBadge'),day=q('.premium-day-chip',home);
 if(grid){for(const node of [day,xp,streak&&streak.parentElement])if(node)home.appendChild(node);}
 for(const el of d.querySelectorAll('.home-hub-grid .icon-item,.hub-action')){
  const name=artFor(el),icon=q('.icon-circle,.hub-action-icon',el);if(name&&icon)icon.dataset.emArt=name;
 }
 for(const [id,art] of Object.entries(moduleArt)){
  if(id==='zikr')continue;
  if(id==='tasbih'||id==='battles')continue; // controls and history overview are immediately available
  const screen=d.getElementById('module-'+id);if(!screen)continue;
  if(id==='collection'&&q('.collection-ios-shell',screen))continue;
  const intro=q('.hub-intro',screen),special=id==='collection'?q('.collection-premium-head',screen):null;
  if(intro){intro.classList.add('em-photo-hero');intro.dataset.emHero=art;}
  else if(special){special.classList.add('em-photo-hero');special.dataset.emHero=art;}
  else{const panel=make('div','em-module-hero em-photo-hero');panel.dataset.emHero=art;panel.setAttribute('aria-hidden','true');screen.insertBefore(panel,screen.firstChild);}
 }
 // Preserve the original interactive collection filter nodes; artwork is decorative.
 const settingIcons={openSettingsThemes:'x-theme',openSettingsData:'x-cloud',openQA:'x-questions',reportBug:'x-bug',openGlassSettings:'x-appearance',openKunmuslimanTutorial:'x-questions',openNotifSettings:'x-bell',openKunLang:'x-globe'};
 for(const el of d.querySelectorAll('.kun-settings-group>button')){
  const cmd=el.getAttribute('onclick')||'';const key=Object.keys(settingIcons).find(k=>cmd.includes(k));if(key)el.dataset.emArt=settingIcons[key];
 }
 const azkar=d.getElementById('azkarContent');if(azkar){decorateAzkar(azkar);new MutationObserver(()=>decorateAzkar(azkar)).observe(azkar,{childList:true});}
 decorateJuma();decorateKhatm();
 // History now assigns its own decorative mini illustrations for every event.
 const category={all:'cards',sahabi:'flag',surah:'openbook',prophet:'ark',names:'x-names-book',battle:'swords',miracle:'moon',juma:'x-mosque-juma',ramadan:'lantern',achievement:'x-medal',rare:'x-sapphire-chest',mythic:'x-emerald-chest',recent:'x-gold-star',dupes:'cards'};
 for(const el of d.querySelectorAll('.collection-tab'))if(category[el.dataset.collection])el.dataset.emArt=category[el.dataset.collection];
 refineReferenceComposition();refineSettingsPresentation();refineReferenceInteractiveRows();refinePrayerAndFriday();refinePersonalKhatm();
 d.addEventListener('kunmusliman:prayer-times',update);
 try{update({detail:{timings:typeof latestPrayerTimings!=='undefined'?latestPrayerTimings:null,tz:typeof prayerState!=='undefined'?prayerState?.tz:null}});}catch(_){update();}
}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})(typeof window!=='undefined'?window:globalThis);

// Friday shortcut uses the existing module/history and existing exact Salawat counter.
if(typeof window!=='undefined')window.openFridaySalawat=function(){
 window.openModule('zikr');
 window.kunSelectZikr?.('salawat');
 requestAnimationFrame(()=>{const card=document.getElementById('salawatLiveCount')?.closest('.salawat-counter-card');if(!card||!document.getElementById('module-zikr')?.classList.contains('active'))return;card.scrollIntoView({block:'start',behavior:'instant'});});
};
