// Единая система оформления: только светлая и тёмная темы.
window.applyTheme=function(theme){
  theme = theme === 'light' ? 'light' : 'dark';
  document.body.classList.remove('theme-light','theme-dark','theme-ramadan','theme-mosque','theme-ocean','theme-gold','theme-sakura','theme-sunset');
  document.body.classList.add('theme-'+theme);
  localStorage.setItem('muslim_tracker_theme',theme);
  var meta=document.querySelector('meta[name="theme-color"]');
  if(meta)meta.setAttribute('content',theme==='dark'?'#090d0c':'#f4f5f2');
  var btn=document.getElementById('premiumThemeToggle');
  if(btn)btn.innerHTML=theme==='dark'?'<i class="fas fa-sun"></i><span>Светлая</span>':'<i class="fas fa-moon"></i><span>Тёмная</span>';
};
window.togglePremiumTheme=function(){
  var current=document.body.classList.contains('theme-dark')?'dark':'light';
  window.applyTheme(current==='dark'?'light':'dark');
};
(function(){
  var saved=localStorage.getItem('muslim_tracker_theme')||'dark';
  window.applyTheme(saved);
})();
window.openSettingsThemes=function(){
  var old=document.getElementById('settingsThemesOverlay');if(old)old.remove();
  var saved=document.body.classList.contains('theme-dark')?'dark':'light';
  var o=document.createElement('div');o.id='settingsThemesOverlay';o.className='fullscreen-overlay premium-theme-overlay';
  o.innerHTML='<div class="overlay-header"><button class="overlay-back-btn" onclick="document.getElementById(\'settingsThemesOverlay\').remove()">← Назад</button><span class="overlay-title">Оформление</span><span></span></div><div class="overlay-body"><p class="premium-theme-note">Выбери оформление приложения</p><div class="premium-theme-choices"><button class="premium-theme-choice light-choice" data-theme="light"><span class="theme-preview light-preview">☀️</span><b>Светлая тема</b><small>Чистый светлый интерфейс</small></button><button class="premium-theme-choice dark-choice" data-theme="dark"><span class="theme-preview dark-preview">🌙</span><b>Тёмная тема</b><small>Чёрный фон и золото</small></button></div></div>';
  document.body.appendChild(o);
  o.querySelectorAll('[data-theme]').forEach(function(b){if(b.dataset.theme===saved)b.classList.add('selected');b.addEventListener('click',function(){window.applyTheme(b.dataset.theme);o.querySelectorAll('[data-theme]').forEach(x=>x.classList.toggle('selected',x===b));});});
};
(()=>{
function cinematic(gate,urls){
 if(!gate)return ()=>{};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const film=src=>{
  const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';v.src=src;
  v.setAttribute('aria-hidden','true');return v;
 };
 const orbit=film(urls[1]),flight=film(urls[2]);
 orbit.id='sandWind';orbit.style.objectFit='cover';gate.prepend(orbit);
 const title=gate.querySelector('#kunEntryTitle'),originalTitle=title?.textContent;
 if(title)title.textContent='KunMusliman';
 const replay=document.createElement('button');replay.className='sand-replay';replay.type='button';
 replay.setAttribute('aria-label','Повторить заставку');replay.textContent='↻';gate.append(replay);
 const volume=document.createElement('button');volume.type='button';volume.className='sand-volume';
 const windPref='km.sand.wind';
 function volumeLabel(){
   const on=localStorage.getItem(windPref)==='1';
   volume.setAttribute('aria-pressed',String(on));volume.textContent=on?'Ветер включён':'Звук ветра';
 }
 volume.onclick=()=>{localStorage.setItem(windPref,localStorage.getItem(windPref)==='1'?'0':'1');volumeLabel()};
 volumeLabel();gate.append(volume);
 const still=()=>reduced.matches||document.documentElement.classList.contains('km-still');
 function play(){
   if(still()||document.hidden){orbit.pause();orbit.hidden=true;return}
   orbit.hidden=false;orbit.currentTime=0;orbit.play().catch(()=>{orbit.hidden=true});
 }
 replay.onclick=play;orbit.onended=()=>{orbit.hidden=true};
 const motionChange=()=>{volume.hidden=replay.hidden=still();if(still()){orbit.pause();orbit.hidden=true;finish()}};
 reduced.addEventListener?.('change',motionChange);
 let timer,armed=false,playing=false,deadline=0;
 const observer=new IntersectionObserver(([e])=>{
   if(!e.isIntersecting){orbit.pause();return}
   // The app already supports dismissing its stock intro with one tap.
   const splash=document.getElementById('splashScreen');
   if(splash&&!splash.classList.contains('hidden'))splash.click();
   motionChange();
   if(localStorage.getItem('km_shell_splash')==='off'){orbit.hidden=true;return}
   play();
 });
 observer.observe(gate);
 function clicked(e){
  const b=e.target.closest('button');if(!b)return;
  if(['kunGuestContinue','kunEntryGoogle','kunModalGoogle','loginBtn'].includes(b.id)){
   armed=true;deadline=Date.now()+180000;
  }else if(['kunEntryEmail','kunEntryGuest','kunGuestAccount','registerBtn'].includes(b.id))armed=false;
 }
 function finish(){
  clearTimeout(timer);playing=false;flight.pause();flight.remove();
 }
 function ready(){
  if(!armed||playing||Date.now()>deadline)return;
  armed=false;if(reduced.matches||document.hidden||document.documentElement?.classList.contains("km-still"))return;
  playing=true;
  flight.style.cssText='position:fixed;inset:0;width:100%;height:100%;object-fit:cover;background:#050914;z-index:2147483646;opacity:1;transition:opacity .42s';
  document.body.append(flight);
  timer=setTimeout(finish,3500);
  flight.currentTime=0;
  flight.muted=localStorage.getItem(windPref)!=='1';flight.play().catch(()=>{if(playing){flight.muted=true;flight.play().catch(finish)}});
 }
 flight.onended=()=>{flight.style.opacity='0';clearTimeout(timer);timer=setTimeout(finish,440)};
 flight.onerror=finish;
 function hidden(){if(document.hidden&&playing)finish()}
 document.addEventListener('visibilitychange',hidden);
 document.addEventListener('click',clicked,true);
 const events=['kun:entry-ready','kun:managed-read-ready'];
 events.forEach(name=>window.addEventListener(name,ready));
 return ()=>{finish();observer.disconnect();orbit.pause();orbit.remove();replay.remove();volume.remove();
  if(title)title.textContent=originalTitle;
  reduced.removeEventListener?.('change',motionChange);
  events.forEach(name=>window.removeEventListener(name,ready));
  document.removeEventListener('click',clicked,true);document.removeEventListener('visibilitychange',hidden);
};
}
function sandRemembrance(){
 const root=document.querySelector('#module-azkar .azkar-tabs');
 if(!root)return ()=>{};
 const titles=['После намаза','Перед сном'];
 const phrases=[['سُبْحَانَ اللَّهِ','Субханаллах'],['الْحَمْدُ لِلَّهِ','Альхамдулиллях'],['اللَّهُ أَكْبَرُ','Аллаху Акбар']];
 const refs=[['Муслим, 596а','muslim:596a'],['Аль-Бухари, 5362','bukhari:5362']];
 const dialog=document.createElement('dialog');
 dialog.className='sand-practice';dialog.setAttribute('aria-labelledby','sandPracticeTitle');
 dialog.innerHTML='<header><button type="button" aria-label="Назад">‹</button><h2 id="sandPracticeTitle"></h2></header><p lang="ar" dir="rtl"></p><strong></strong><output aria-live="polite"></output><progress max="100"></progress><button type="button" class="sand-plus" aria-label="Засчитать повторение">+</button><button type="button" class="sand-reset">Начать заново</button><a target="_blank" rel="noopener noreferrer"></a>';
 document.body.append(dialog);
 const field=s=>dialog.querySelector(s),plus=field('.sand-plus'),stats=[0,0];let index=0;
 function paint(){
   const n=stats[index],step=n<33?0:n<66?1:2;
   field('h2').textContent=titles[index];field('p').textContent=phrases[step][0];
   field('strong').textContent=n===100?'Завершено':phrases[step][1];
   field('output').textContent=n===100?'100 из 100':(n-step*33)+' из '+(step===2?34:33);
   field('progress').value=n;plus.disabled=n===100;
   field('a').textContent=refs[index][0];field('a').href='https://sunnah.com/'+refs[index][1];
 }
 field('header button').onclick=()=>dialog.close();
 plus.onclick=()=>{if(stats[index]<100){stats[index]++;paint();window.kunHaptic98?.('selection')}};
 field('.sand-reset').onclick=()=>{stats[index]=0;paint()};
 const buttons=titles.map((title,i)=>{
   const b=document.createElement('button');b.type='button';b.className='sand-practice-link';b.textContent=title;
   b.dataset.period=i?'sleep':'after';b.onclick=()=>{index=i;paint();dialog.showModal()};
   root.append(b);return b;
 });
 const clear=()=>{dialog.close();stats.fill(0)};
 window.addEventListener('kun:entry-ready',clear);
 return ()=>{window.removeEventListener('kun:entry-ready',clear);clear();dialog.remove();buttons.forEach(b=>b.remove())};
}
function sandLinks(){
 const host=document.querySelector('#homeScreen .em-home-hero');
 if(!host||!document.querySelector(".km-quick .icon-item")||document.getElementById('sand-links'))return ()=>{};
 const group=document.createElement('div');group.className='sand-links';group.id='sand-links';
 function link(title,path,act){
  const button=document.createElement('button');button.type='button';
  button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg><span>'+title+'</span>';
  button.onclick=act;group.append(button);return button;
 }
 const current=link('Открыть Коран','M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20M5 8L9 9M15 9L19 8',()=>{
  const page=position();if(page&&window.openQuranPage)window.openQuranPage(page);else window.openQuranReader?.();
 });
 function position(){
  try{
   if(window.kunWalletLegacyMutationAllowed?.()===false)return null;
   const page=JSON.parse(localStorage.getItem('qr_last'))?.p;
   return Number.isInteger(page)&&page>=1&&page<=604?page:null;
  }catch{return null}
 }
 function update(){
  const p=position(),label=current.querySelector('span');
  label.textContent=p?'Продолжить чтение':'Открыть Коран';
  if(p){const note=document.createElement('small');note.textContent='Страница '+p;label.append(note)}
 }
 link('Азкары','M2 12L4 5Q6 3 6 6L5 12L9 7Q11 6 10 9L7 15L11 20L8 22L2 16ZM22 12L20 5Q18 3 18 6L19 12L15 7Q13 6 14 9L17 15L13 20L16 22L22 16Z',()=>document.querySelector('.tab-item[data-tab=azkar]')?.click());
 link('Истории','M3 8Q3 6 5 6H19Q21 6 21 8V18Q21 20 19 20H5Q3 20 3 18ZM6 3H18M10 10L15 13L10 16Z',()=>document.querySelector('#homeScreen .kun-live-stories-row')?.click());
 link('Коран','M2 5H22V19H2Z',()=>document.querySelector('#homeScreen .km-quick .icon-item:first-child')?.click()||undefined);
 link('Чётки','M12 3A9 9 0 1 1 11 3',()=>document.querySelector('#homeScreen .km-quick .icon-item:nth-child(2)')?.click());
 host.after(group);update();
 const times=host.querySelector('#homePrayerTimes'),widget=host.querySelector('#prayerWidget');
 let slot,full;
 if(times&&widget){
   slot=document.createComment('prayer times');times.before(slot);
   full=document.createElement('button');full.type='button';full.className='sand-times';
   full.setAttribute('aria-label','Расписание намазов');full.onclick=()=>widget.click();
   group.after(full);full.append(times);
 }
 const obs=new MutationObserver(update);obs.observe(host.parentElement,{attributes:true,attributeFilter:['class','style']});
 window.addEventListener('kun:entry-ready',update);
 return ()=>{if(slot){slot.replaceWith(times);full.remove()}group.remove();obs.disconnect();window.removeEventListener('kun:entry-ready',update)};
}
function sandCompass(){
 const row=document.querySelector('#module-prayer .kun-prayer-calendar');
 if(!row||!window.adhan?.Qibla||document.getElementById('sandQibla'))return ()=>{};
 const button=document.createElement('button');button.type='button';button.className='hub-action';button.id='sandQibla';
 button.innerHTML='<span class="hub-action-icon" aria-hidden="true">✦</span><span class="hub-action-text"><b>Кибла</b><small>Направление от выбранного города</small></span>';
 row.after(button);
 const popup=document.createElement('dialog');popup.className='sand-needle';popup.setAttribute('aria-label','Кибла');
 popup.innerHTML='<button class="sand-close" aria-label="Закрыть">×</button><h2>Кибла</h2><strong></strong><div class="sand-face"><b>С</b><i></i></div><p></p><small></small>';
 document.body.append(popup);
 const dial=popup.querySelector('.sand-face'),hand=dial.querySelector('i'),label=popup.querySelector('p'),note=popup.querySelector('small');
 button.onclick=()=>{
  let place;try{place=JSON.parse(localStorage.getItem('prayerLocation'))}catch{}
  const valid=Number.isFinite(place?.lat)&&Number.isFinite(place?.lng)&&Math.abs(place.lat)<=90&&Math.abs(place.lng)<=180;
  const bearing=valid?window.adhan.Qibla(new window.adhan.Coordinates(place.lat,place.lng)):NaN;
  dial.hidden=!Number.isFinite(bearing);
  popup.querySelector('strong').textContent=place?.city||'';
  if(dial.hidden){label.textContent='Выберите город в настройках намаза';note.textContent=''}
  else{hand.style.transform='rotate('+bearing+'deg)';label.textContent=(Math.round(bearing*10)/10%360).toLocaleString('ru')+'° от севера';note.textContent='Совместите «С» с истинным севером. Схема не поворачивается вместе с телефоном.'}
  popup.showModal();
 };
 popup.querySelector('button').onclick=()=>popup.close();
 return ()=>{popup.close();popup.remove();button.remove()};
}
function sandRipple(event){
 const b=event.target.closest?.('#kunEntryGate button,.sand-links button,.hub-action,.ios-button,.km-round');
 if(!b||b.disabled||b.closest('#module-collection,.collection-ios-shell,.card-overlay')||matchMedia('(prefers-reduced-motion: reduce)').matches||!b.animate)return;
 const box=b.getBoundingClientRect(),size=2*Math.hypot(box.width,box.height);
 const layer=document.createElement('span'),wave=document.createElement('span');
 layer.setAttribute('aria-hidden','true');
 layer.style.cssText='position:fixed;pointer-events:none;overflow:hidden;z-index:2147483645;left:'+box.left+'px;top:'+box.top+'px;width:'+box.width+'px;height:'+box.height+'px;border-radius:'+getComputedStyle(b).borderRadius;
 wave.style.cssText='position:absolute;border-radius:50%;background:#ffdf91;left:'+(event.clientX-box.left-size/2)+'px;top:'+(event.clientY-box.top-size/2)+'px;width:'+size+'px;height:'+size+'px';
 layer.append(wave);document.body.append(layer);
 wave.animate([{transform:'scale(0)',opacity:.54},{transform:'scale(1)',opacity:0}],{duration:480,easing:'cubic-bezier(.15,.65,.25,1)'}).finished.then(()=>layer.remove(),()=>layer.remove());
}
const pref="km.sand.enabled",manifest=[{"file": "sand.css", "size": 132335, "hash": "551a2c76876842a60d5dd1f2d5b5241aa653d12e2275f72cb091b3e4898921c7"}, {"file": "orbit.mp4", "size": 4561968, "hash": "bb1915dd2b2c28cc99a36f4f2f8bd407c2f3f1239a517260f7f4a9c8742f5387"}, {"file": "flight.mp4", "size": 1932498, "hash": "913f2eb8cf4ac637e5d6d506adacb58fea7c8eb1f46f135df2e47a8c79b26cfe"}, {"file": "sunrise.webp", "size": 191782, "hash": "801615d9597fd1c9d4744acdba02f14da94c9ebeed9999989ac7d6df94a8cbd1"}, {"file": "sunset.webp", "size": 289252, "hash": "fd6225c9d95a581dfcb24b6faad2711f391c342b1c9a39770b8dda0dce789fdf"}, {"file": "dawn.webp", "size": 251448, "hash": "352f9f5fd3cb432ad02f5a765d1ffd2f78aef8be1753499526776b966a468cd8"}, {"file": "ark.webp", "size": 375982, "hash": "eff319dd2ac712e69c54cb597c3c5c1309d332d68f898501bd07c280471838b0"}, {"file": "city.webp", "size": 287876, "hash": "51ddc1aa11a1c96088ba6665ac9872bb784ef2a820c1e67bb835581de55898c2"}, {"file": "book.webp", "size": 202276, "hash": "98b39f8f69f25ff0631854c192ed1350b3ffc983bb586d28140faea6435c8daf"}, {"file": "medal.webp", "size": 246530, "hash": "fc8724719e9993be9ab0f8ad4297ffeb6a099bb152268f5de0aecea614def0c9"}, {"file": "landing.webp", "size": 277144, "hash": "ec02208a54db506f2720c2f95d19eb3c005bbb6f397883bbed67295d5ca21dc2"}, {"file": "range.webp", "size": 405542, "hash": "b1a8459edd17cdc266773722a40324125cb65ee661c965a865405e9f962a8829"}, {"file": "profile.webp", "size": 237498, "hash": "e7e1f06b4fb7be71f3ec53fc727893b6e8c39a49f5bea4be8ebb9165c89e80a3"}, {"file": "vault.webp", "size": 324296, "hash": "5b761f45fa25964db1b7061af22affd84153a7879dc7c618aefe3982a66c3eb8"}, {"file": "calendar.webp", "size": 217424, "hash": "041a25ca3366fb122c874f8992457c4dd3fea6626b4c4f5e5b3089c271203697"}, {"file": "horizon.webp", "size": 304998, "hash": "50a0e91d14f696c242a0e255367b049338a518dad65e880354dbfdd23f2685ea"}, {"file": "podium.webp", "size": 255998, "hash": "958141aa495fb944689b303fef5ad3e93799bc521d011d99180f994225f17458"}, {"file": "tasbih.webp", "size": 227180, "hash": "63f10993462438e0d4b432144fea4978a803716c7d552d33667350d0a4d06540"}, {"file": "cover.webp", "size": 271346, "hash": "d5a6531e12b4432d8c88babab6bd0e551369e3527d8a87763412a1da88140e44"}];
const base=window.applyTheme,open=window.openSettingsThemes;
let stop=()=>{},task,epoch=0,status='';
function refresh(){
 document.getElementById('kunEntryGate')?.updateSand?.();
 const menu=document.querySelector('#settingsThemesOverlay');
 if(!menu)return;
 const on=document.body.hasAttribute('data-sand');
 menu.querySelectorAll('[data-theme]').forEach(b=>b.classList.toggle('selected',b.dataset.theme===(on?'sand':localStorage.muslim_tracker_theme)));
 const msg=menu.querySelector('[data-sand-msg]');
 if(msg)msg.textContent=status||(on?'Тема включена':'Загрузить · 11.0 МБ');
}
function clear(){
 stop();stop=()=>{};document.getElementById('sandStyle')?.remove();delete document.body.dataset.sand;
}
window.applyTheme=function(name){
 ++epoch;task?.abort();status='';clear();localStorage.removeItem(pref);base(name);refresh()
};
function storage(write){
 return new Promise((resolve,reject)=>{
  const db=indexedDB.open('km-sand',1);
  db.onupgradeneeded=()=>db.result.createObjectStore('packs');
  db.onerror=()=>reject(db.error);
  db.onblocked=()=>reject(Error('blocked'));
  db.onsuccess=()=>{
   const tx=db.result.transaction('packs',write?'readwrite':'readonly');
   const table=tx.objectStore('packs');
   const op=write?table.put(write,'active'):table.get('active');
   tx.oncomplete=()=>resolve(op.result);tx.onabort=()=>reject(tx.error);db.result.close();
  };
 });
}
async function matchesFile(b,m){
 if(!b||b.byteLength!==m.size)return false;
 const h=await crypto.subtle.digest('SHA-256',b);
 return Array.from(new Uint8Array(h),v=>v.toString(16).padStart(2,'0')).join('')===m.hash;
}
async function install(restore=false){
 const id=++epoch;task?.abort();const ctrl=task=new AbortController();
 const timeout=setTimeout(()=>ctrl.abort(),90000);
 try{
  const previous=await storage(),pack=[],missing=[];
  for(const [i,m] of manifest.entries()){
   if(id!==epoch)return;
   if(await matchesFile(previous?.[i],m))pack[i]=previous[i];else missing.push(i)
  }
  if(missing.length){
   if(restore&&navigator.onLine===false)throw Error();
   let done=0,next=0;
   async function load(){
    while(next<missing.length&&id===epoch){
     const i=missing[next++],m=manifest[i];
     status='Загрузка '+(done+1)+' из '+missing.length;refresh();
     const res=await fetch('./themes/'+m.file+'?v='+m.hash,{cache:'no-store',signal:ctrl.signal});
     if(!res.ok)throw Error();
     const bytes=await res.arrayBuffer();
     if(!await matchesFile(bytes,m))throw Error();
     pack[i]=bytes;done++;
    }
   }
   await Promise.all([load(),load(),load()]);
   if(id!==epoch)return;
   status='Сохранение…';refresh();
   await storage(pack);
  }
  if(id!==epoch)return;
  let css=new TextDecoder().decode(pack[0]);
  const urls=pack.map((v,i)=>URL.createObjectURL(new Blob([v],{type:i>2?'image/webp':i?'video/mp4':'text/css'})));
  manifest.forEach((m,i)=>{if(i>2)css=css.replaceAll('asset:'+m.file,urls[i])});
  localStorage.setItem(pref,'1');clear();base('light');
  const style=document.createElement('style');style.id='sandStyle';style.textContent=css;document.head.append(style);
  document.body.dataset.sand='';const closeFilm=cinematic(document.getElementById('kunEntryGate'),urls),removeLinks=sandLinks(),removeCompass=sandCompass(),removePractice=sandRemembrance();document.addEventListener('pointerdown',sandRipple);stop=()=>{document.removeEventListener('pointerdown',sandRipple);removePractice();removeCompass();removeLinks();closeFilm();urls.forEach(url=>URL.revokeObjectURL(url))};
  window.dispatchEvent(new Event('km-sand-active'));status='';
 }catch(err){
  ctrl.abort();
  if(id===epoch)status=err.name==='QuotaExceededError'?'Недостаточно места':'Не удалось загрузить. Повторить';
 }finally{clearTimeout(timeout);if(id===epoch)refresh()}
}
window.openSettingsThemes=function(){
 open();const box=document.querySelector('#settingsThemesOverlay .premium-theme-choices');
 const b=document.createElement('button');b.type='button';b.dataset.theme='sand';b.className='premium-theme-choice';
 b.style.gridColumn='1/-1';b.innerHTML='<span class="theme-preview" style="background:linear-gradient(155deg,#f6e8d6,#c17858,#152233);color:white">✦</span><b>Золотой песок</b><small data-sand-msg aria-live="polite"></small>';
 b.onclick=()=>{if(!document.body.hasAttribute("data-sand")&&!status.startsWith("Загрузка")&&status!=="Сохранение…")install()};box.append(b);refresh()
};
const restoreChoice=()=>{if(localStorage.getItem(pref)==='1'&&!epoch)install(true)};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',restoreChoice,{once:true});else restoreChoice();
const gate=document.getElementById('kunEntryGate');
if(gate){
 const choice=document.createElement('button');
 choice.type='button';choice.className='sand-picker';choice.setAttribute('aria-live','polite');
 choice.style.cssText='position:absolute;z-index:20;right:14px;top:calc(12px + env(safe-area-inset-top));padding:11px 15px;border-radius:28px;border:1px solid #e6c59888;background:#131821ed;color:#ffe4b9;font:500 14px system-ui;cursor:pointer';
 choice.onclick=()=>{if(document.body.hasAttribute('data-sand'))window.applyTheme('dark');else if(!busy())install()};
 gate.append(choice);
 function busy(){return status.startsWith('Загрузка')||status==='Сохранение…'}
 function label(){choice.textContent=status||(document.body.hasAttribute('data-sand')?'Вернуть тёмную тему':'✦ Золотой песок · 11,0 МБ');choice.disabled=busy()}
 gate.updateSand=label;label()
}
})();
window.openSettingsData=function(){
  if(window.kunWalletLegacyMutationAllowed?.()===false){
    var old=document.getElementById('kunManagedDataOverlay');if(old)old.remove();var panel=document.createElement('div');panel.id='kunManagedDataOverlay';panel.className='fullscreen-overlay';panel.innerHTML='<div class="overlay-header"><button class="overlay-back-btn" id="kunManagedDataBack">← Назад</button><span class="overlay-title">Защищённые данные</span></div><div class="overlay-body"><p>Прогресс и награды синхронизируются с сервером. Восстановление из старой копии не может изменить баланс.</p><button id="kunManagedRefresh" class="ios-button">Синхронизировать профиль</button></div>';document.body.appendChild(panel);document.getElementById('kunManagedDataBack').onclick=()=>panel.remove();document.getElementById('kunManagedRefresh').onclick=async e=>{e.currentTarget.disabled=true;const ok=await window.kunRefreshManagedProfile?.();if(ok)panel.remove();else e.currentTarget.disabled=false;};return;
  }
  var ex=document.getElementById('settingsDataOverlay');if(ex)ex.remove();
  var content=document.getElementById('settingsDataContent');if(!content)return;
  var home=content.parentNode;
  var o=document.createElement('div');o.id='settingsDataOverlay';o.className='fullscreen-overlay';
  o.innerHTML='<div class="overlay-header"><button class="overlay-back-btn" onclick="document.getElementById(\'settingsDataOverlay\').remove()">← Назад</button><span class="overlay-title">Данные</span><span></span></div><div class="overlay-body" id="sdoBody"></div>';
  document.body.appendChild(o);
  // переносим живой блок (а не копию), чтобы кнопки сохраняли обработчики
  o.querySelector('#sdoBody').appendChild(content);
  var mo=new MutationObserver(function(){if(!document.body.contains(o)){home.appendChild(content);mo.disconnect();}});
  mo.observe(document.body,{childList:true});
};

