// ========== КОЛЕСО ФАТХ — UI И ЛОГИКА (ИСПРАВЛЕНО) ==========

window.openFathWheel = function() {
  if(window.kunWalletLegacyMutationAllowed?.()===false&&!window.kunWalletManagedEconomy?.active()){window.kunWalletManagedNavigation?.entry('wheel');return;}
  if(!window.fathState())return;
  document.body.style.overflow = 'hidden';
  const existing = document.getElementById('fathWheelOverlay');
  if (existing) existing.remove();
  if (typeof window.fathClaimPending === 'function') window.fathClaimPending();

  const overlay = document.createElement('div');
  overlay.id = 'fathWheelOverlay';
  overlay.className = 'fath-overlay emerald-wheel';
  overlay.setAttribute('role','dialog');
  overlay.setAttribute('aria-modal','true');
  overlay.setAttribute('aria-labelledby','fathTitle');

  overlay.innerHTML = `
    <div class="fath-bg"></div>
    <div class="fath-content">
      <div class="overlay-header fath-overlay-header"><button type="button" class="overlay-back-btn" aria-label="Назад" onclick="window.fathBack()"><svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><span id="fathTitle" class="overlay-title">Колесо Фатх</span><button type="button" id="fathHistoryControl" class="fath-history-control" aria-expanded="false" aria-controls="fathHistoryPanel" onclick="window.switchFathHistory(document.getElementById('fathHistoryPanel').hidden)">История</button></div>
      <div id="fathMainPanel">
      <div class="fath-intro">
        <div class="nw-stars"><span class="fath-balance-label">Ваш баланс</span><span class="fath-balance-value"><span aria-hidden="true">★</span> <span id="fathStars">0</span></span></div>
        <div class="fath-message" id="fathMessage" role="status" aria-live="polite"></div>
      </div>
      <div class="nw-stage">
        <svg class="nw-pointer" viewBox="0 0 32 36" aria-hidden="true"><path d="M3 3h26L16 32Z" fill="#d6b775" stroke="#7b5c28" stroke-width="1.8" stroke-linejoin="round"/><path d="M6 6h20L16 14Z" fill="#fff0c7" opacity=".66"/></svg>
        <div class="nw-rotator" id="fathWheelRotator">${renderFathWheel(currentSpin?.prizes || window.fathPrizes(fathMode().mode))}</div>
        <div class="nw-center"><span>فتح</span><small>ФАТХ</small></div>
      </div>
      <details class="fath-odds-fold">
        <summary class="fath-odds-trigger"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"><circle cx="12" cy="12" r="9.25"/><path d="M12 11v5M12 7.5h.01"/></svg><span>Шансы выпадения</span><svg class="fath-odds-chevron" width="13" height="13" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></summary>
        <div id="fathOdds" class="fath-odds" aria-live="polite"></div>
      </details>
      <div class="fath-actions" id="fathActions"></div>
      </div>
      <section id="fathHistoryPanel" class="fath-history-section" aria-labelledby="fathHistoryTitle" hidden>
        <div class="fath-history-title" id="fathHistoryTitle">История вращений</div>
        <div class="fath-history-list" id="fathHistoryList">${window.renderRewardsHistoryHTML('wheel')}</div>
      </section>
    </div>`;
  document.body.appendChild(overlay);
  refreshFathUI();
  requestAnimationFrame(() => overlay.classList.add('active'));
};

// Separate view only; no spend or eligibility logic is attached to the history control.
window.switchFathHistory = function(show) {
  const main=document.getElementById('fathMainPanel'),history=document.getElementById('fathHistoryPanel'),button=document.getElementById('fathHistoryControl');
  if(!main||!history||!button)return;
  main.hidden=!!show;history.hidden=!show;
  button.setAttribute('aria-expanded',String(!!show));button.textContent=show?'Колесо':'История';
  if(show){const list=document.getElementById('fathHistoryList');if(list)list.innerHTML=window.renderRewardsHistoryHTML('wheel');if(window.kunWalletLegacyMutationAllowed?.()===false)window.kunLoadManagedRewardHistory?.();}
  const overlay=document.getElementById('fathWheelOverlay');if(overlay)overlay.scrollTop=0;
};
window.fathBack=function(){
  const history=document.getElementById('fathHistoryPanel');
  if(history&&!history.hidden)window.switchFathHistory(false);
  else window.closeFathWheel();
};

// Состояние кнопки: бесплатный → бонусный → платный (с дневным лимитом)
function fathMode() {
  const stars = parseInt(((window.userData && window.userData.stars) || {}).totalStars || 0);
  if (!window.fathState()) return {mode:'loading',stars};
  if (window.fathClockBlocked?.()) return {mode:'clock',stars};
  if (window.canSpinFathFree()) return { mode: 'free', stars };
  if (window.fathBonusSpins() > 0) return { mode: 'bonus', stars };
  if (window.fathPaidToday() >= window.FATH_PAID_PER_DAY) return { mode: 'limit', stars };
  if (stars >= window.FATH_WHEEL_COST) return { mode: 'paid', stars };
  return { mode: 'poor', stars };
}
function refreshFathUI() {
  const m = fathMode();
  const st = document.getElementById('fathStars'); if (st) st.textContent = m.stars;
  const msg = document.getElementById('fathMessage');
  const act = document.getElementById('fathActions');
  if (!act) return;
  if (isSpinning) { act.innerHTML='<button class="fath-btn-disabled" disabled>Крутится…</button>';return; }
  let btn = '';
  let hint = '';
  const bonus = window.fathBonusSpins();
  if (m.mode === 'loading') {hint='Профиль загружается';btn='<button class="fath-btn-disabled" disabled>Подождите</button>'; }
  else if (m.mode === 'clock') { hint='Дата устройства раньше последнего учтённого дня. Проверьте часы.'; btn='<button class="fath-btn-disabled" disabled>Проверьте дату</button>'; }
  else if (m.mode === 'free') { hint = 'Бесплатная попытка сегодня'; btn = '<button class="fath-btn-primary" id="fathSpinBtn" onclick="spinFathWheel()">Крутить · бесплатно</button>'; }
  else if (m.mode === 'bonus') { hint = 'Бонусных попыток: ' + bonus; btn = '<button class="fath-btn-primary" id="fathSpinBtn" onclick="spinFathWheel()">Крутить · бонусный</button>'; }
  else if (m.mode === 'paid') { hint = 'Платных попыток сегодня: ' + window.fathPaidToday() + ' / ' + window.FATH_PAID_PER_DAY; btn = `<button class="fath-btn-primary" id="fathSpinBtn" onclick="spinFathWheel()">Крутить · ${window.FATH_WHEEL_COST} ★</button>`; }
  else if (m.mode === 'limit') { hint = 'Лимит платных прокрутов на сегодня исчерпан. Бесплатный — завтра после 00:00.'; btn = '<button class="fath-btn-disabled" disabled>Завтра снова</button>'; }
  else { hint = 'Бесплатный прокрут — завтра'; btn = `<button class="fath-btn-disabled" disabled>Нужно ${window.FATH_WHEEL_COST} ★ (у вас ${m.stars})</button>`; }
  act.innerHTML = btn;
  const prizes=window.fathPrizes(m.mode), odds=document.getElementById('fathOdds');
  if(odds)odds.innerHTML=renderFathOdds(m.mode,prizes);
  const rotator=document.getElementById('fathWheelRotator');
  if(rotator){rotator.style.transition='none';rotator.style.transform='rotate(0deg)';currentRotation=0;rotator.innerHTML=renderFathWheel(prizes);}
  if (msg && !isSpinning && !msg.dataset.lock) { msg.textContent = hint; delete msg.dataset.result; }
}
window.refreshFathUI = refreshFathUI;

window.closeFathWheel = function() {
  document.body.style.overflow = '';
  const overlay = document.getElementById('fathWheelOverlay');
  if (overlay) {
    overlay.classList.add('closing');
    setTimeout(() => overlay.remove(), 300);
  }
};

// Колесо Фатх: одинаковый угол секторов, реальные вероятности показаны отдельно.
function renderFathOdds(mode,prizes){
  const cash=mode==='paid'||mode==='poor'||mode==='limit';
  const grouped=new Map();
  for(const prize of prizes){
    const name=prize.type==='chest'?'Деревянный сундук':prize.type==='card'?'Обычная или редкая карта':prize.label;
    grouped.set(name,(grouped.get(name)||0)+prize.weight);
  }
  return `<header class="fath-odds-heading"><div class="fath-odds-kicker">ВЕРОЯТНОСТИ НАГРАД</div><strong>${cash?'Платный прокрут · '+window.FATH_WHEEL_COST+' ★':'Бесплатный / бонусный прокрут'}</strong></header>
    <div class="fath-odds-note">${cash?'До 3 платных прокрутов в день. Возможен проигрыш звёзд.':'Осталось звёзд с бесплатных прокрутов сегодня: '+window.fathFreeStarsRemaining()+' / 5.'}</div>
    <ul>${[...grouped].sort(([a],[b])=>Number(b.endsWith(' ★'))-Number(a.endsWith(' ★'))).map(([label,pct])=>`<li class="${label.endsWith(' ★')?'is-stars':'is-item'}"><span>${label}</span><b>${pct}%</b></li>`).join('')}</ul>
    <small>Размеры секторов декоративные. Вероятности указаны выше.</small>`;
}
function renderFathWheel(prizes) {
  const n = prizes.length, A = 360 / n;
  const R = 150, r0 = 55;
  const pt = (ang, rad) => { const t = (ang - 90) * Math.PI / 180; return [(Math.cos(t) * rad), (Math.sin(t) * rad)]; };
  let svg = `<svg viewBox="-170 -170 340 340" width="100%" height="100%" aria-hidden="true">
  <defs>
    <linearGradient id="fathEmerald" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#1c7158"/><stop offset="100%" stop-color="#073f33"/></linearGradient>
    <linearGradient id="fathGold" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#f6e8bd"/><stop offset="100%" stop-color="#cfb073"/></linearGradient>
    <linearGradient id="fathRim" x1="0%" y1="0%" x2="75%" y2="100%"><stop offset="0%" stop-color="#ead9a5"/><stop offset="45%" stop-color="#b49653"/><stop offset="100%" stop-color="#f0dbac"/></linearGradient>
  </defs>
  <circle r="166" fill="#1c493d" stroke="#af9258" stroke-width="1.5"/>
  <circle r="161" fill="url(#fathRim)" stroke="#775d31" stroke-width="1.5"/>
  <circle r="155" fill="#123e33" stroke="#fff0c7" stroke-opacity=".7" stroke-width="1"/>`;
  for (let i = 0; i < n; i++) {
    const p = prizes[i], gold = (i % 2 !== 0);
    const a0 = i * A - A / 2 + .35, a1 = i * A + A / 2 - .35;
    const [x1, y1] = pt(a0, R), [x2, y2] = pt(a1, R), [x3, y3] = pt(a1, r0), [x4, y4] = pt(a0, r0);
    const d = `M${x1.toFixed(2)},${y1.toFixed(2)} A${R},${R} 0 0,1 ${x2.toFixed(2)},${y2.toFixed(2)} L${x3.toFixed(2)},${y3.toFixed(2)} A${r0},${r0} 0 0,0 ${x4.toFixed(2)},${y4.toFixed(2)} Z`;
    const ink = gold ? '#163d30' : '#fff2d0';
    svg += `<path data-sector="${i}" d="${d}" fill="url(#${gold?'fathGold':'fathEmerald'})" stroke="#bda267" stroke-width=".8"/>`;
    const [tx, ty] = pt(i*A, 111);
    const isStar=p.type==='stars';
    const label=isStar?`${p.amount} ★`:p.label;
    const textRotation=(i*A>90&&i*A<270)?i*A+180:i*A;
    svg += `<g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) rotate(${textRotation.toFixed(2)})">
      <text text-anchor="middle" dominant-baseline="middle" font-family="system-ui,sans-serif" font-weight="${isStar?750:650}" font-size="${isStar?21:16}" fill="${ink}">${label}</text></g>`;
  }
  for (let k=0;k<32;k++) {
    const [ax,ay]=pt(k*11.25,164), [bx,by]=pt(k*11.25,k%2?161:159);
    svg += `<line x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="#72572c" stroke-opacity=".75" stroke-width="1"/>`;
  }
  svg += `<circle r="${r0}" fill="#0d4738" stroke="#ebd7a0" stroke-width="2.5"/><circle r="${r0-5}" fill="none" stroke="#ad9259" stroke-width="1"/></svg>`;
  return svg;
}

let isSpinning = false;
let currentRotation = 0;
let currentSpin = null;

window.spinFathWheel = function() {
  if(window.kunWalletLegacyMutationAllowed?.()===false){const managed=window.kunWalletManagedEconomy,m=fathMode();if(!managed||isSpinning||!['free','bonus','paid'].includes(m.mode))return;
    const prizes=window.fathPrizes(m.mode);isSpinning=true;const act=document.getElementById('fathActions');if(act)act.innerHTML='<button class="fath-btn-disabled" disabled>Проверяем сервер…</button>';
    return managed.spin(m.mode).then(r=>{if(!r||!managed.active()){isSpinning=false;currentSpin=null;refreshFathUI();return;}
      if(!document.getElementById('fathWheelOverlay')){isSpinning=false;return;}
      const p=r.prize,rot=document.getElementById('fathWheelRotator'),msg=document.getElementById('fathMessage'),duration=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?0.18:5.6;
      currentSpin={prizes,index:r.index};currentRotation=2160+(360-r.index*360/prizes.length)%360;if(rot){rot.style.transition=`transform ${duration}s cubic-bezier(0.12,0.62,0.12,1)`;rot.style.transform=`rotate(${currentRotation}deg)`;}
      setTimeout(()=>{isSpinning=false;currentSpin=null;if(!managed.active())return;refreshFathUI();const text=document.getElementById('fathMessage');if(text&&text===msg){const card=(window.CHEST_CARDS||[]).find(c=>c.id===p.cardId);text.textContent=p.type==='stars'?`Получено: ${p.amount} ★`:p.type==='nothing'?'Пусто.':card?`Получена карта: ${card.name}`:'Награда подтверждена';text.dataset.result='1';}window.refreshStarBalances?.();},duration*1000+100);
    });
  }
  if(isSpinning)return;
  const m=fathMode();
  if(!['free','bonus','paid'].includes(m.mode))return;
  const prizes=window.fathPrizes(m.mode);
  const record=window.fathPrepareSpin(m.mode);
  if(!record)return;
  isSpinning=true;currentSpin={...record,prizes};
  const msg0=document.getElementById('fathMessage');
  if(msg0){msg0.dataset.lock='1';msg0.textContent='Колесо вращается…';delete msg0.dataset.result;}
  const act=document.getElementById('fathActions');if(act)act.innerHTML='<button class="fath-btn-disabled" disabled>Крутится…</button>';
  const st=document.getElementById('fathStars');if(st)st.textContent=Number(window.userData.stars?.totalStars)||0;
  window.updateStarsDisplay?.();window.refreshStarBalances?.();
  const sectorAngle=360/prizes.length,targetAngle=(360-record.index*sectorAngle)%360;
  currentRotation=currentRotation+6*360+(targetAngle-(currentRotation%360)+360)%360;
  const stageEl=document.querySelector('#fathWheelOverlay .nw-stage');
  if(stageEl)stageEl.classList.add('spinning');
  const rotator=document.getElementById('fathWheelRotator');
  const duration=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?0.18:5.6;
  const layer=document.getElementById('fathWheelOverlay');
  if(stageEl&&layer&&typeof stageEl.getBoundingClientRect==='function'&&typeof layer.scrollTo==='function'){
    const wheelRect=stageEl.getBoundingClientRect(), layerRect=layer.getBoundingClientRect();
    const header=layer.querySelector('.fath-overlay-header')?.offsetHeight||0;
    if(wheelRect.top<layerRect.top+header||wheelRect.bottom>layerRect.bottom){
      layer.scrollTo({top:Math.max(0,layer.scrollTop+wheelRect.top-layerRect.top-header-14),behavior:duration<1?'auto':'smooth'});
    }
  }
  if(rotator){rotator.style.transition=`transform ${duration}s cubic-bezier(0.12,0.62,0.12,1)`;rotator.style.transform=`rotate(${currentRotation}deg)`;}
  setTimeout(()=>{
    stageEl?.classList.remove('spinning');
    const claimed=window.fathTakePending(record.owner,record.id);
    // A profile may have changed while the animation was running.
    if(claimed){handleFathPrize(claimed);window.saveData?.();}
    isSpinning=false;currentSpin=null;
    const msg=document.getElementById('fathMessage');if(msg)delete msg.dataset.lock;
    setTimeout(()=>{if(!isSpinning){const mm=document.getElementById('fathMessage');if(mm){mm.dataset.lock='1';setTimeout(()=>{delete mm.dataset.lock;},2500);}refreshFathUI();}},1200);
  },duration*1000+100);
};

// Выдать приз, который не был получен (приложение закрыли во время прокрута)
window.fathClaimPending = function () {
  if(window.kunWalletLegacyMutationAllowed?.()===false)return false;
  if(isSpinning)return false;
  const s=window.fathState(),p=s?.pending;
  if(!p)return false;
  const claimed=window.fathTakePending(s.owner,p.id);
  if(!claimed)return false;
  handleFathPrize(claimed);window.saveData?.();return true;
};

function handleFathPrize(record) {
  const prize=record.prize;
  let msg='',historyLabel='';
  const owner=record.owner;
  if(prize.type==='stars'){
    const earned=window.awardStars?.(prize.amount,'Награда колеса Фатх','fath-wheel:'+record.id);
    msg=earned===false?'Награда уже учтена':`🎉 Получено: ${prize.amount} ★`;
    historyLabel=prize.amount+' ★';
    window.updateStarsDisplay?.();window.refreshStarBalances?.();
    const fEl=document.getElementById('fathStars');if(fEl)fEl.textContent=Number(window.userData.stars?.totalStars)||0;
  } else if(prize.type==='chest'||prize.type==='card'){
    const card=(window.CHEST_CARDS||[]).find(c=>c.id===record.cardId);
    if(!card)return;
    const userChest=window.getUserChestCards();
    if(!userChest[card.id])userChest[card.id]={firstOpened:Date.now(),count:1};else userChest[card.id].count++;
    msg=prize.type==='chest'?'🎁 Бесплатный сундук!':`🎴 Карта: ${card.name}`;
    historyLabel=card.name;
    // Grant synchronously; only the visual reveal waits.
    window.addRewardToHistory?.({source:'wheel',type:'card',label:card.name,rarity:card.rarity,...(prize.type==='chest'?{chestType:'Бесплатный'}:{})});
    window.saveData?.();
    setTimeout(()=>{if(window.fathOwner()!==owner)return;closeFathWheel();setTimeout(()=>{if(window.fathOwner()===owner)window.showChestCardDetail?.(card.id);},400);},1500);
  } else {
    msg='🌙 Пусто.';historyLabel='Пусто';
  }
  if(prize.type==='stars'||prize.type==='nothing')window.addRewardToHistory?.({source:'wheel',type:prize.type,label:historyLabel});
  const list=document.getElementById('fathHistoryList');if(list)list.innerHTML=window.renderRewardsHistoryHTML('wheel');
  const messageEl=document.getElementById('fathMessage');if(messageEl){messageEl.textContent=msg;messageEl.dataset.result='1';}
}
console.log('🎡 Колесо Фатх: отдельные шансы бесплатной и платной игры');
