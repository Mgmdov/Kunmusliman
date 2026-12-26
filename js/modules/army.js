/* Kunmusliman v21 — исторические кампании и коллекционные награды.
   Клиентские ограничения не являются серверным античитом. */
(() => {
 const KEY='kun_army_v3';
 const events=[
  {id:'badr',card:'battle_badr',name:'Битва при Бадре',date:'2 г. х.',icon:'⚔️',rarity:'Легендарная',required:313,desc:'Первая крупная битва мусульманской общины. Игровой порог отсылает к традиционно приводимой численности участников.'},
  {id:'uhud',card:'battle_uhud',name:'Битва при Ухуде',date:'3 г. х.',icon:'🏹',rarity:'Эпическая',required:500,desc:'Изучите ход событий и урок о дисциплине лучников.'},
  {id:'khandaq',card:'battle_khandaq',name:'Битва у Рва',date:'5 г. х.',icon:'🛡️',rarity:'Эпическая',required:700,desc:'Оборона Медины и стратегия рва, предложенная Салманом аль-Фариси.'},
  {id:'khaybar',card:'battle_khaybar',name:'Хайбар',date:'7 г. х.',icon:'🏰',rarity:'Эпическая',required:900,desc:'История похода к укреплениям Хайбара.'},
  {id:'mutah',card:'battle_mutah',name:'Битва при Муте',date:'8 г. х.',icon:'🐎',rarity:'Легендарная',required:1100,desc:'История трёх назначенных командиров и действий Халида ибн аль-Валида.'},
  {id:'fath',card:'battle_fath',name:'Завоевание Мекки',date:'8 г. х.',icon:'🕋',rarity:'Мифическая',required:1300,desc:'Историческое событие, известное проявлением прощения и всеобщей амнистии.'},
  {id:'hunain',card:'battle_hunain',name:'Битва при Хунайне',date:'8 г. х.',icon:'🏜️',rarity:'Эпическая',required:1500,desc:'Сражение, упомянутое в суре Ат-Тауба (9:25–26).'},
  {id:'tabuk',card:'battle_tabuk',name:'Поход на Табук',date:'9 г. х.',icon:'🌄',rarity:'Редкая',required:1700,desc:'Поход, известный как испытание трудности; крупного сражения не произошло.'},
  {id:'yarmouk',card:'battle_yarmouk',name:'Битва при Ярмуке',date:'15 г. х.',icon:'🏞️',rarity:'Легендарная',required:2000,desc:'Крупное сражение эпохи Праведных халифов.'},
  {id:'qadisiyyah',card:'battle_qadisiyyah',name:'Битва при Кадисии',date:'15 г. х.',icon:'🐘',rarity:'Легендарная',required:2300,desc:'Сражение между войсками халифата и Сасанидской державы.'},
  {id:'hattin',card:'battle_hattin',name:'Битва при Хаттине',date:'583 г. х.',icon:'🛡️',rarity:'Легендарная',required:2600,desc:'Победа войска Салахуддина аль-Аюби в 1187 году.'},
  {id:'aynjalut',card:'battle_aynjalut',name:'Битва при Айн-Джалуте',date:'658 г. х.',icon:'⚔️',rarity:'Мифическая',required:3000,desc:'Сражение 1260 года, остановившее продвижение монгольских войск в регион.'}
 ];
 const day=()=>{const d=new Date();return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;};
 const read=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{};}catch(_){return {};}};
 let st={units:0,merit:0,completed:[],lastAward:0,day:'',daily:0,...read()};
 st.completed=Array.isArray(st.completed)?st.completed:[];
 function save(){try{localStorage.setItem(KEY,JSON.stringify(st));}catch(e){console.warn('Не удалось сохранить прогресс армии',e);}}
 const TASK_UNITS=Object.freeze({quran:5,azkar:3,zikr:3,salawat:3,daily:4});
 const CHEST_UNITS=Object.freeze({gold:5,emerald:10,sapphire:50});
 st.units=Math.max(0,Number(st.units)||0);st.merit=Math.max(0,Number(st.merit)||0);
 st.unitReceipts=st.unitReceipts&&typeof st.unitReceipts==='object'?st.unitReceipts:{};
 function profileReady(){return !!window.__kunEntryReady&&window.__kunEntryUid===window._currentUser?.uid&&!!window.userData;}
 function credit(key,gain,notify=false){if(window.kunWalletLegacyMutationAllowed?.()===false)return false;if(!profileReady()||!key||!gain||st.unitReceipts[key])return false;st.unitReceipts[key]=gain;st.units+=gain;st.merit+=1;save();render();if(notify)window.armyPop('+'+gain+' воинов');return true;}
 window.armyPop=function(t){try{if(typeof window.kunNotify==='function')window.kunNotify(t);else{const d=document.createElement('div');d.className='army-unit-pop';d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),1700);}}catch(e){}};
 // Legacy per-tap call sites remain harmless; only completed vault goals can credit units.
 window.addArmyMerit=()=>false;
 window.kunArmyAwardTask=function(task,date){if(!Object.hasOwn(TASK_UNITS,task)||date!==window.kunLocalDay?.())return false;return credit('task:'+date+':'+task,TASK_UNITS[task]);};
 window.addArmyUnits=function(n,key){const m=String(key||'').match(/^treasure-chest:(gold|emerald|sapphire):(.+)$/);if(!m||Number(n)!==CHEST_UNITS[m[1]])return false;return credit(key,Number(n),true);};
 let view='path',priorOverflow='';
 // The transient grant window is opened only by a completed stage in this module.
 let armyGrantCard=null;
 window.kunArmyGrantAllowed=id=>armyGrantCard===id;
 function grantArmyCards(e){
  if(window.kunWalletLegacyMutationAllowed?.()===false)return false;
  if(!profileReady()||!e||!st.completed.includes(e.id)||st.units<e.required)return false;
  armyGrantCard=e.card;
  try{if(typeof unlockCardIfNotHave==='function')unlockCardIfNotHave(e.card);}finally{armyGrantCard=null;}
  const bonus=window.KUN_ARMY_BONUS_CARDS?.[e.id];if(!bonus)return false;
  const u=window.userData,cc=window.getUserChestCards?.()||(u.chestCards||={});
  if(cc[bonus]&&Number(cc[bonus].count??1)>0)return false;
  cc[bonus]={count:1,firstOpened:Date.now()};
  window.saveData?.();window.kunNotify?.('Новая карточка · '+((window.CHEST_CARDS||[]).find(c=>c.id===bonus)?.name||'Армия'));
  window.kunMythicGrant?.(bonus);window.checkChestAchievements?.();window.renderCollection?.();return true;
 }
 function complete(id){if(window.kunWalletLegacyMutationAllowed?.()===false){const m=window.kunWalletManagedPractice;return m?.ready()?m.army(id).then(r=>!!r):false;}const i=events.findIndex(e=>e.id===id),e=events[i];if(!profileReady()||!e||st.completed.includes(id)||st.units<e.required||(i>0&&!st.completed.includes(events[i-1].id)))return false;st.completed.push(id);save();grantArmyCards(e);if(typeof window.awardStars==='function')window.awardStars(3,'Изучение исторической кампании: '+e.name,'army:campaign:'+id);else if(typeof userData!=='undefined'){if(!userData.stars)userData.stars={totalStars:0};userData.stars.totalStars=(userData.stars.totalStars||0)+3;if(typeof saveUserData==='function')saveUserData();}if(typeof addXP==='function')addXP(75);if(typeof showNotification==='function')showNotification(`Кампания пройдена: «${e.name}». История и карточка битвы открыты · +3 звезды`);document.dispatchEvent(new CustomEvent('army:battle-unlocked',{detail:{id}}));if(typeof showFirework==='function')showFirework(`${e.icon} ${e.name}`);render();return true;}
 const $=id=>document.getElementById('armyV2'+id[0].toUpperCase()+id.slice(1)),fmt=n=>n.toLocaleString('ru-RU');
 const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const activeState=()=>{if(window.kunWalletLegacyMutationAllowed?.()===false){const t=window.kunWalletManagedPractice?.treasury();return {units:t?.units||0,completed:t?.stages||[]};}return st;};
 const stateOf=(e,i)=>{const a=activeState();return a.completed.includes(e.id)?'done':(i===0||a.completed.includes(events[i-1].id))?(a.units>=e.required?'ready':'next'):'locked';};
 const labelOf=s=>({done:'Изучено',ready:'Доступно',next:'Цель',locked:'Закрыто'}[s]);
 const lock='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="6" y="10" width="12" height="11" rx="2"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/></svg>';
 const check='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m5 12 4 4 10-10"/></svg>';
 const target='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>';
 const nextIndex=()=>events.findIndex(e=>!activeState().completed.includes(e.id));
 const asset=e=>'images/collection-illustrations/visible/'+e.card+'.webp';
 const mapNames=['Бадр','Ухуд','Ров','Хайбар','Мута','Мекка','Хунайн','Табук','Ярмук','Кадисия','Хаттин','Айн-Джалут'];
 function plural(n){const x=n%100,y=n%10;return x>=11&&x<=14?'воинов':y===1?'воин':y>=2&&y<=4?'воина':'воинов'}
 function render(){
 if(!$('units'))return;const a=activeState();
  const ni=nextIndex(),e=events[ni],p=e?Math.min(100,a.units/e.required*100):100,remain=e?Math.max(0,e.required-a.units):0;
  $('units').textContent=fmt(a.units);$('completedCount').textContent=a.completed.length+'/12';$('goalLabel').textContent=e?'Следующий этап':'Все этапы изучены';$('goalNumbers').textContent=e?fmt(a.units)+' / '+fmt(e.required):'12 / 12';
  $('remaining').textContent=e?(remain?'Осталось '+fmt(remain)+' '+plural(remain):'Можно открыть событие'):'Кампания завершена';$('percent').textContent=Math.round(p)+'%';$('progressBar').setAttribute('aria-valuenow',String(Math.round(p)));$('progressFill').style.width=p+'%';$('nextStep').textContent=e?(ni+1)+' из 12':'12 из 12';
  $('nextEvent').innerHTML=e?'<button type="button" class="next-event" data-event="'+e.id+'"><img class="art" src="'+asset(e)+'" alt=""><span class="next-copy"><small>'+esc(e.date)+' · '+fmt(e.required)+' воинов</small><strong>'+esc(e.name)+'</strong><span class="next-bottom"><span class="status-pill '+(remain?'':'ready')+'">'+(remain?'До открытия '+fmt(remain):'Доступно')+'</span><span class="arrow" aria-hidden="true">›</span></span></span></button>':'<div class="complete-all">✓ Все исторические события изучены</div>';
  $('pathList').innerHTML=events.map((e,i)=>{const s=stateOf(e,i);return '<li><button type="button" class="path-row" data-event="'+e.id+'" data-state="'+s+'"><span class="number">'+String(i+1).padStart(2,'0')+'</span><img src="'+asset(e)+'" alt="" loading="lazy"><span class="row-copy"><strong>'+esc(e.name)+'</strong><small>'+esc(e.date)+' · '+fmt(e.required)+' воинов</small></span><span class="row-state">'+(s==='done'?check:s==='locked'?lock:target)+'<span>'+labelOf(s)+'</span></span></button></li>'}).join('');
  const grid=$('mapGrid');grid.querySelectorAll('.map-pin').forEach(n=>n.remove());events.forEach((e,i)=>{const s=stateOf(e,i),row=Math.floor(i/3)+1,col=row%2?i%3+1:3-i%3;const b=document.createElement('button');b.type='button';b.className='map-pin';b.dataset.event=e.id;b.dataset.state=s;b.style.gridColumn=col;b.style.gridRow=row;b.setAttribute('aria-label',e.name+', '+fmt(e.required)+' воинов, '+labelOf(s));b.innerHTML='<span class="pin"><img src="'+asset(e)+'" alt="" loading="lazy"><i>'+(s==='done'?'✓':i+1)+'</i></span><b>'+esc(mapNames[i])+'</b><small>'+fmt(e.required)+' · '+labelOf(s)+'</small>';grid.append(b)});
 }
 function switchView(v){view=v;$('pathTab').setAttribute('aria-selected',String(v==='path'));$('mapTab').setAttribute('aria-selected',String(v==='map'));$('pathTab').tabIndex=v==='path'?0:-1;$('mapTab').tabIndex=v==='map'?0:-1;$('pathPanel').hidden=v!=='path';$('mapPanel').hidden=v!=='map'}
 function openDetail(id){const i=events.findIndex(e=>e.id===id);if(i<0)return;const e=events[i],s=stateOf(e,i),remaining=Math.max(0,e.required-activeState().units),detail=$('details');const stateText=s==='done'?'Изучено':s==='ready'?'Этап доступен. Можно отметить историю изученной.':s==='next'?'До открытия осталось '+fmt(remaining)+' '+plural(remaining)+'.':'Сначала изучите предыдущий этап. '+(remaining?'Необходимо ещё '+fmt(remaining)+' '+plural(remaining)+'.':'Число воинов уже достигнуто.');
  $('detailContent').innerHTML='<div class="detail-art"><img src="'+asset(e)+'" alt=""><button type="button" class="detail-close" aria-label="Закрыть">×</button></div><div class="detail-body"><span class="eyebrow">Этап '+(i+1)+' из 12 · '+esc(e.date)+'</span><h2 id="armyV2DetailTitle">'+esc(e.name)+'</h2><p>'+esc(e.desc)+'</p><div class="detail-state">'+esc(stateText)+'</div><button type="button" class="detail-action" data-complete="'+e.id+'" '+(s==='ready'||s==='done'?'':'disabled')+'>'+(s==='done'?'Открыть историю':s==='ready'?'Изучить и получить карточку':'Недоступно')+'</button><p class="detail-demo">'+esc(e.rarity)+' карточка · только в Армии'+(window.KUN_ARMY_BONUS_CARDS?.[e.id]?' · ещё одна коллекционная карточка за этот этап':'')+'</p></div>';
  if(!detail.open)detail.showModal();priorOverflow=document.body.style.overflow;document.body.style.overflow='hidden';
 }
 $('details')?.addEventListener('close',()=>{document.body.style.overflow=priorOverflow});
 $('details')?.addEventListener('click',e=>{if(e.target===$('details')||e.target.closest('.detail-close'))$('details').close();const b=e.target.closest('[data-complete]');if(b){const i=events.findIndex(x=>x.id===b.dataset.complete);if(i>=0){const status=stateOf(events[i],i);if(status==='ready'){if(window.kunWalletLegacyMutationAllowed?.()===false){b.disabled=true;Promise.resolve(complete(events[i].id)).then(ok=>{if(ok){$('details').close();render();}}).finally(()=>{if(b.isConnected)b.disabled=false;});}else if(complete(events[i].id)){ $('details').close();render(); }}else if(status==='done'){grantArmyCards(events[i]);$('details').close();window.openBattleHistoryFromArmy?.(events[i].id);}}}});
 document.getElementById('module-army')?.addEventListener('click',e=>{const b=e.target.closest('[data-event]');if(b)openDetail(b.dataset.event)});
 $('pathTab')?.addEventListener('click',()=>switchView('path'));$('mapTab')?.addEventListener('click',()=>switchView('map'));
 for(const id of ['pathTab','mapTab'])$(id)?.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();switchView(e.key==='Home'?'path':e.key==='End'?'map':view==='path'?'map':'path');$(view==='path'?'pathTab':'mapTab').focus()}});

 window.kunRenderArmy=render;document.addEventListener('DOMContentLoaded',render);render();
})();
