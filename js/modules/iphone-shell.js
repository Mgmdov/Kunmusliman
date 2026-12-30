/* The native pages, scheduler, collection controls and reading state remain the owners of their data. */
(()=>{
'use strict';
const doc=document, html=doc.documentElement;
const $=(s,p=doc)=>p.querySelector(s), $$=(s,p=doc)=>Array.from(p.querySelectorAll(s));
const el=(tag,c,inside='')=>{let n=doc.createElement(tag);n.className=c;n.innerHTML=inside;return n};
const icon=(name,size=22)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+(window.ks?.[name]||'')+'</svg>';
const read=(k,def)=>{try{return localStorage.getItem('km_shell_'+k)||def}catch{return def}};
const save=(k,v)=>{try{localStorage.setItem('km_shell_'+k,v)}catch{}};
html.classList.add('km-phone');
const light=matchMedia('(prefers-color-scheme:light)'), reduce=matchMedia('(prefers-reduced-motion:reduce)');
function mount(){
 const body=doc.body,home=$('#homeScreen'),hero=$('.em-home-hero',home); if(!hero||$('.km-top'))return;
 const mark=el('header','km-top','<div class="km-brand" data-no-i18n><img src="images/iphone/mark.svg" alt="" width="31">KunMusliman</div><div class="km-tools"><button type="button" class="km-round" aria-label="Уведомления" data-kun-haptic="light">'+icon('Bell',21)+'</button><button type="button" class="km-round" aria-label="Оформление главной" data-kun-haptic="light">'+icon('SlidersHorizontal',21)+'</button></div>');
 const [bell,sliders]=$$('button',mark);
 bell.onclick=()=>window.openNotifSettings();sliders.onclick=()=>window.openGlassSettings();
 home.prepend(mark);
 const prayer=$('#prayerWidget'),box=$('.em-next',prayer);
 const city=el('div','km-city',icon('MapPin',14)+'<span></span>'+icon('ChevronDown',13));box.prepend(city);
 const ticker=el('div','km-timeleft','<span>До намаза</span> <b data-no-i18n></b>');box.append(ticker);
 const strip=$$('.prayer-item',prayer);
 strip.forEach((v,i)=>v.prepend(el('span','km-sun',icon(['Sunrise','SunMedium','CloudSun','Sunset','MoonStar'][i],23))));
 const grid=$('.home-hub-grid',home),section=$('.section-title',home);
 const today=el('div','km-today','<span>Сегодня</span><time></time>');section.before(today);
 const quick=el('div','km-quick');
 const books=$$('.icon-item',grid).slice(0,2);
 for(const [i,tile] of books.entries()){
    quick.appendChild(tile);
    tile.prepend(el('div','km-quick-text','<b>'+(i?'Зикр':'Коран')+'</b><small>'+(i?'Чётки и салават':'Чтение и хатм')+'</small>'));
    tile.append(el('span','km-quick-arrow',icon('ChevronRight',16)));
    tile.append(el('img','km-art'));const pic=$('.km-art',tile);pic.alt='';pic.src='images/iphone/'+(i?'beads':'book')+'.webp';
 }
 today.after(quick);
 function placeWidget(){
   const w=$('#v47Widgets');if(!w)return;
   if(quick.nextElementSibling!==w)quick.after(w);
 }
 placeWidget();new MutationObserver(placeWidget).observe(home,{childList:true});
 let previous='',previousDay='',lastMinute,zone,fmt;
 function tick(){
    if(doc.hidden||home.classList.contains('hidden'))return;
    const time=Date.now(),next=window.nextPrayerAt?.(time);
    let place={};try{place=JSON.parse(localStorage.getItem('prayerLocation')||'{}')}catch{}
    const v=window.kunPrayerVisualContext?.(),tz=v?.tz;
    if(!fmt||zone!==tz){zone=tz;fmt=new Intl.DateTimeFormat('ru-RU',{weekday:'short',day:'numeric',month:'long',timeZone:tz});lastMinute=undefined} const minute=Math.floor(time/60000);const day=minute===lastMinute?previousDay:fmt.format(time);lastMinute=minute;
    if(day!==previousDay){$('time',today).textContent=day.charAt(0).toUpperCase()+day.slice(1);previousDay=day}
    const loc=place?.city||'Выбрать город';
    if($('span',city).textContent!==loc)$('span',city).textContent=loc;
    const stamp=next?.key+':'+next?.at;
    if(stamp!==previous){
      previous=stamp;strip.forEach(r=>r.classList.toggle('km-next-up',$('.prayer-time',r).id==='home'+next?.key));
      ticker.hidden=!next;
    }
    if(!next)return;
    const s=Math.max(0,Math.ceil((next.at-time)/1000));
    const text=[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':');
    if($('b',ticker).textContent!==text)$('b',ticker).textContent=text;
 }
 tick();setInterval(tick,1000);doc.addEventListener('visibilitychange',tick);doc.addEventListener('kunmusliman:prayer-times',tick);
 const nav=$('.tab-bar'),tabs=$$('.tab-item',nav);
 tabs.forEach((tab,i)=>{tab.prepend(el('span','km-tab-icon',icon(['House','BookOpen','SunMoon','SquareStack','Settings'][i],23)))});
 function tabMotion(){
  const slot=tabs.findIndex(t=>t.classList.contains('active'));
  if(slot<0)return;
  nav.style.setProperty('--km-slot',String(slot));
  tabs.forEach((t,i)=>{if(i===slot)t.setAttribute('aria-current','page');else t.removeAttribute('aria-current')});
 }
 const boundary=new MutationObserver(tabMotion);tabs.forEach(t=>boundary.observe(t,{attributes:true,attributeFilter:['class']}));tabMotion();
 const ui=el('section','km-appearance');
 ui.id='km-appearance';
 const filters=[['system','Системная'],['light','Светлая'],['dark','Чёрная']];
 const items=[['glass','Blend','Liquid Glass'],['motion','Waves','Плавные переходы'],['haptic','Vibrate','Виброотклик'],['splash','Sparkles','Заставка при запуске']];
 ui.innerHTML='<h3>Оформление</h3><div class="km-modes">'+filters.map(([k,n])=>'<button data-kun-haptic="selection" type="button" data-km-theme="'+k+'"><i><em></em><em></em></i>'+n+'<span>'+icon('Check',14)+'</span></button>').join('')+'</div><div class="km-options">'+items.map(([k,g,n])=>'<label class="km-switch-row"><span>'+icon(g,21)+n+'</span><span class="toggle"><input role="switch" aria-label="'+n+'" type="checkbox" data-km-option="'+k+'"><span class="toggle-icon"></span></span></label>').join('')+'</div>';
 $('.kun-profile-card').after(ui);
 const sand=el('button','sand-choice');
 sand.type='button';sand.textContent='Золотой песок';
 sand.style.cssText='display:block;width:100%;padding:16px;margin:12px auto;border:1px solid #efd5b0;border-radius:20px;background:linear-gradient(115deg,#152233 40%,#865435);color:#fff7e2;font:600 16px system-ui';
 sand.onclick=()=>window.openSettingsThemes();
 $('.km-modes',ui).after(sand);
 const settings=$('#module-settings');
 const def=()=>body.classList.contains('theme-light')?'light':'dark';
 let mode=read('mode',def());
 function sync(){
    if(mode!=='system')mode=def();
    const isLight=def()==='light';
    html.classList.toggle('km-day',isLight);
    $('meta[name="theme-color"]')?.setAttribute('content',isLight?'#f4f4f8':'#000000');
    $$('[data-km-theme]',ui).forEach(b=>b.setAttribute('aria-pressed',String(!body.hasAttribute('data-sand')&&mode===b.dataset.kmTheme)));
    const state={glass:window.kunLiquidGlassEnabled?.()??true,motion:read('motion','on')==='on'&&!reduce.matches,haptic:window.kunHaptics98Enabled?.()??true,splash:read('splash','on')==='on'};
    html.classList.toggle('km-still',!state.motion);
    $$('input',ui).forEach(c=>{
       const checked=state[c.dataset.kmOption];if(c.checked!==checked)c.checked=checked;
       if(c.dataset.kmOption==='motion')c.disabled=reduce.matches;
    });
 }
 const original=window.applyTheme;
 function apply(){save('mode',mode);original(mode==='system'?(light.matches?'light':'dark'):mode);sync()}
 window.applyTheme=(value)=>{mode=value==='light'?'light':'dark';apply()};
 window.addEventListener('km-sand-active',()=>{mode='light';save('mode',mode);sync()});
 function sandSync(){
   const on=body.hasAttribute('data-sand'),modes=$('.km-modes',ui);
   sand.setAttribute('aria-pressed',String(on));
   if(on){
     modes.append(sand);
     sand.innerHTML='<i aria-hidden="true"></i>Золотой песок';
   }else{modes.after(sand);sand.textContent='Золотой песок'}
   sync();
 }
 new MutationObserver(sandSync).observe(body,{attributes:true,attributeFilter:['data-sand']});
 sandSync();
 if(mode==='system'&&!localStorage.getItem('km.sand.enabled'))apply();else sync();
 light.addEventListener?.('change',()=>{if(mode==='system')apply()});reduce.addEventListener?.('change',sync);
 ui.addEventListener('click',e=>{const b=e.target.closest('[data-km-theme]');if(!b)return;mode=b.dataset.kmTheme;apply()});
 ui.addEventListener('change',e=>{
    const c=e.target;if(!c.dataset.kmOption)return;
    if(c.dataset.kmOption==='glass')window.kunSetLiquidGlass(c.checked);
    if(c.dataset.kmOption==='motion')save('motion',c.checked?'on':'off');
    if(c.dataset.kmOption==='haptic')window.kunSetHaptics98?.(c.checked);
    if(c.dataset.kmOption==='splash')save('splash',c.checked?'on':'off');
    sync();window.kunHaptic98?.('selection');
 });
 try{
    const f7=new window.KMPhoneFramework({el:ui,theme:'ios',name:'KunMusliman',darkMode:false,touch:{fastClicks:false},clicks:{externalLinks:'a'}});
    $$('.toggle',ui).forEach(toggle=>f7.toggle.create({el:toggle}));
 }catch{} // Native checkboxes also work independently.
 new MutationObserver(sync).observe(settings,{attributes:true,attributeFilter:['class']});
 doc.addEventListener('change',e=>{if(!ui.contains(e.target))queueMicrotask(sync)});
}
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',mount);else mount();
})();

