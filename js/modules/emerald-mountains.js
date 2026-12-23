/* Presentation-only adaptation of the approved Emerald Mountains design.
 * Prayer state is read from the existing scheduler. No new location or storage access. */
(function(root){
'use strict';
const moduleArt={
 'hub-quran':'quran','hub-worship':'x-zikr-hero','hub-knowledge':'x-knowledge-hero','hub-progress':'x-achievements-hero','hub-rewards':'x-treasury-hero','treasure-vault':'x-treasury-hero','hub-more':'x-settings-hero',
 khatm:'quran',tauba:'x-journal-hero',names:'x-knowledge-hero',azkar:'azkar',zikr:'x-zikr-hero',tasbih:'x-zikr-hero',fasting:'x-fast-hero',prayer:'x-juma-hero',juma:'x-juma-hero',achievements:'x-achievements-hero',stars:'x-stars-hero','pillars-iman':'x-knowledge-hero','pillars-islam':'x-knowledge-hero','prophet-story':'x-knowledge-hero',battles:'x-campaigns-hero',army:'x-campaigns-hero',collection:'collection',quiz:'x-knowledge-hero',dictionary:'x-knowledge-hero',quran:'quran',settings:'x-settings-hero'
};
const actionArt={
 'hub-quran':'quran-stand','hub-worship':'beads',juma:'x-mosque-juma','hub-knowledge':'scroll','hub-progress':'progress','hub-more':'tiles',prayer:'mosque',zikr:'beads',tasbih:'x-tasbih',azkar:'x-sunrise',fasting:'x-ramadan','pillars-islam':'x-kaaba','pillars-iman':'x-pillars',names:'x-names-book','prophet-story':'x-sira-mosque',battles:'swords',army:'flag',quiz:'x-quiz',dictionary:'x-dictionary',collection:'cards',achievements:'x-medal','hub-rewards':'x-emerald-chest',khatm:'paper',settings:'x-appearance',quran:'openbook',stars:'x-gold-star',tauba:'x-journal-book'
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
if(typeof module!=='undefined'&&module.exports){module.exports={phaseForPrayerTimes,moduleArt};return;}
const d=root.document;if(!d)return;
const q=(s,p=d)=>p.querySelector(s);
function make(tag,cls){const e=d.createElement(tag);e.className=cls;return e;}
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
 const sync=()=>{const text=position.textContent.trim();if(value.textContent!==text)value.textContent=text;};sync();new MutationObserver(sync).observe(position,{childList:true,characterData:true,subtree:true});
}
function boot(){
 if(q('.em-home-hero'))return;
 const home=d.getElementById('homeScreen'),prayer=d.getElementById('prayerWidget');if(!home||!prayer)return;
 d.body.classList.add('em-design');
 const hero=make('section','em-home-hero');hero.dataset.phase='isha';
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
  const screen=d.getElementById('module-'+id);if(!screen)continue;
  const intro=q('.hub-intro',screen),special=id==='collection'?q('.collection-premium-head',screen):null;
  if(intro){intro.classList.add('em-photo-hero');intro.dataset.emHero=art;}
  else if(special){special.classList.add('em-photo-hero');special.dataset.emHero=art;}
  else{const panel=make('div','em-module-hero em-photo-hero');panel.dataset.emHero=art;panel.setAttribute('aria-hidden','true');screen.insertBefore(panel,screen.firstChild);}
 }
 // Preserve the original interactive collection filter nodes; artwork is decorative.
 const settingIcons={openSettingsThemes:'x-theme',openSettingsData:'x-cloud',openQA:'x-questions',reportBug:'x-bug',openGlassSettings:'x-appearance',openNotifSettings:'x-bell',openKunLang:'x-globe'};
 for(const el of d.querySelectorAll('.kun-settings-group>button')){
  const cmd=el.getAttribute('onclick')||'';const key=Object.keys(settingIcons).find(k=>cmd.includes(k));if(key)el.dataset.emArt=settingIcons[key];
 }
 const azkar=d.getElementById('azkarContent');if(azkar){decorateAzkar(azkar);new MutationObserver(()=>decorateAzkar(azkar)).observe(azkar,{childList:true});}
 decorateJuma();decorateKhatm();
 const battleArt={badr:'x-badr',uhud:'x-uhud',khandaq:'x-khandaq',khaybar:'x-khaybar',mutah:'x-muta',hunain:'x-hunain',tabuk:'x-tabuk'};for(const btn of d.querySelectorAll('.battle-tab[data-battle]'))if(battleArt[btn.dataset.battle])btn.dataset.emArt=battleArt[btn.dataset.battle];
 const category={all:'cards',sahabi:'flag',surah:'openbook',prophet:'ark',names:'x-names-book',battle:'swords',miracle:'moon',juma:'x-mosque-juma',ramadan:'lantern',achievement:'x-medal',rare:'x-sapphire-chest',mythic:'x-emerald-chest',recent:'x-gold-star',dupes:'cards'};
 for(const el of d.querySelectorAll('.collection-tab'))if(category[el.dataset.collection])el.dataset.emArt=category[el.dataset.collection];
 d.addEventListener('kunmusliman:prayer-times',update);
 try{update({detail:{timings:typeof latestPrayerTimings!=='undefined'?latestPrayerTimings:null,tz:typeof prayerState!=='undefined'?prayerState?.tz:null}});}catch(_){update();}
}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})(typeof window!=='undefined'?window:globalThis);
