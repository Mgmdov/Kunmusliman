// ========== СУНДУК — ОКНО ВЫБОРА + ОТКРЫТИЕ + ИСТОРИЯ ==========

window.getUserChestCards = function() {
  if (!window.userData) return {};
  if (!window.userData.chestCards) window.userData.chestCards = {};
  return window.userData.chestCards;
};

// ========== ГЛАВНОЕ ОКНО — ВЫБОР СУНДУКА ==========
window.openChestRoll = function() {
  if(window.kunWalletLegacyMutationAllowed?.()===false&&!window.kunWalletManagedEconomy?.active()){window.kunWalletManagedNavigation?.entry('chest');return;}
  // Гарантия что данные доступны
  if (!window.userData) {
    setTimeout(window.openChestRoll, 600);
    return;
  }
  showChestSelector();
};

function streakWoodenChestDates() {
  return Object.keys(window.userData?.streakWoodenChests || {})
    .filter(date => /^\d{4}-\d{2}-\d{2}$/.test(date) && window.userData.streakWoodenChests[date] === 'ready')
    .sort();
}

// Show the exact configured rarity weights without invoking the purchase path.
function renderChestOddsDetails(t) {
  const labels={common:'Обычная',rare:'Редкая',epic:'Эпическая',legendary:'Легендарная',mythic:'Мифическая'};
  const entries=Object.entries(t.chances).filter(([,weight])=>weight>0);
  return `<details class="chest-odds-details">
    <summary class="chest-odds-trigger" aria-label="Что внутри: ${t.name} сундук">
      <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"><circle cx="12" cy="12" r="9.25"/><path d="M12 11v5M12 7.5h.01"/></svg>
      <span>Что внутри?</span>
      <svg class="chest-odds-chevron" width="13" height="13" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </summary>
    <div class="chest-odds-panel">
      <div class="chest-odds-heading"><strong>Возможные карточки</strong><small>Шанс выпадения</small></div>
      <div class="chest-odds-bar" aria-hidden="true">${entries.map(([rarity,weight])=>`<i data-rarity="${rarity}" style="width:${weight}%"></i>`).join('')}</div>
      <ul class="chest-odds-list" aria-label="Шансы выпадения по редкости">${entries.map(([rarity,weight])=>`<li data-rarity="${rarity}" class="chest-odds-row"><i class="chest-odds-dot" aria-hidden="true"></i><span>${labels[rarity]}</span><b class="chest-odds-percent">${weight}%</b></li>`).join('')}</ul>
      <p class="chest-odds-caption">За одно открытие — одна случайная карточка.</p>
    </div>
  </details>`;
}

// Dedicated preview only: model renderer may supply a real 3D asset; opening/vault art is unchanged.
function renderChestSelectorPreview(type) {
  return window.renderKunChestModel?.(type) || renderChestSVG(type);
}

function showChestSelector() {
  document.body.style.overflow = 'hidden';
  document.body.style.position = 'fixed';
  document.body.style.width = '100%';
  // удалим старый если был
  const existing = document.getElementById('chestSelectorOverlay');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'chestSelectorOverlay';
  overlay.className = 'chest-selector-overlay';

  const stars = parseInt(((window.userData||{}).stars||{}).totalStars || 0);

  let chestsHtml = '';
  const woodenCredits = streakWoodenChestDates().length;
  for (const key of ['wooden', 'silver', 'gold', 'emerald']) {
    const t = window.CHEST_TYPES[key];
    const free = key === 'wooden' && woodenCredits > 0;
    chestsHtml += `
      <div class="chest-card-select chest-${t.id}">
        <div class="chest-svg-wrapper" data-chest-model="${t.id}">
          ${renderChestSelectorPreview(t.id)}
        </div>
        <div class="chest-name-line">${t.name}</div>
        <div class="chest-arabic-line">${t.nameArabic}</div>
        <div class="chest-desc-line">${t.description}</div>
        ${renderChestOddsDetails(t)}
        <button type="button" class="chest-cost-line" aria-label="Открыть ${t.name} сундук, ${free ? 'бесплатно' : t.cost+' звёзд'}" onclick="window.openChestOfType('${t.id}')">${free ? 'Бесплатно · ' + woodenCredits : '★ ' + t.cost}</button>
      </div>
    `;
  }

  overlay.innerHTML = `
    <div class="chest-selector-bg"></div>
    <div class="chest-selector-content">
      <div class="overlay-header" style="position:sticky;top:0;z-index:100;"><button class="overlay-back-btn" type="button" aria-label="Назад" onclick="closeChestSelector()">← Назад</button><span class="overlay-title" style="color:#f4d03f;">Сундуки</span><span style="width:60px;"></span></div>

      <div class="chest-selector-header">
        <div class="chest-selector-title">Сундуки</div>
        <div class="chest-selector-stars"><span class="chest-balance-label">Ваш баланс</span><span class="chest-balance-value"><span aria-hidden="true">★</span> <span id="chestSelectorStars">${stars}</span></span></div>
      </div>

      <div class="chest-selector-tabs">
        <div class="chest-selector-segment" role="tablist" aria-label="Разделы сундуков">
          <button type="button" id="chestListTab" role="tab" aria-controls="chestListPanel" aria-selected="true" onclick="window.switchChestSelectorTab('chests')">Сундуки</button>
          <button type="button" id="chestHistoryTab" role="tab" aria-controls="chestHistoryPanel" aria-selected="false" tabindex="-1" onclick="window.switchChestSelectorTab('history')">История</button>
        </div>
      </div>
      <div class="chest-selector-grid" id="chestListPanel" role="tabpanel" aria-labelledby="chestListTab">
        ${chestsHtml}
      </div>

      <div class="chest-history-section" id="chestHistoryPanel" role="tabpanel" aria-labelledby="chestHistoryTab" hidden>
        <div class="chest-history-title">История открытий</div>
        <div class="chest-history-tabs">
          <button class="chest-history-tab active" data-filter="all" onclick="window.switchHistoryFilter('all', this)">Все</button>
          <button class="chest-history-tab" data-filter="chest" onclick="window.switchHistoryFilter('chest', this)">📦 Сундуки</button>
          <button class="chest-history-tab" data-filter="wheel" onclick="window.switchHistoryFilter('wheel', this)">🎡 Колесо</button>
        </div>
        <div class="chest-history-list" id="chestHistoryList">
          ${window.renderRewardsHistoryHTML('all')}
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  window.kunChestViewerPreload?.();
  const segment=overlay.querySelector?.('.chest-selector-segment');
  segment?.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();
    const history=e.key==='End'||(e.key!=='Home'&&document.getElementById('chestListTab')?.getAttribute('aria-selected')==='true');
    window.switchChestSelectorTab(history?'history':'chests');
    document.getElementById(history?'chestHistoryTab':'chestListTab')?.focus();
  });
  requestAnimationFrame(() => overlay.classList.add('active'));
}

window.switchChestSelectorTab = function(tab) {
  const list=document.getElementById('chestListPanel'),history=document.getElementById('chestHistoryPanel');
  const listBtn=document.getElementById('chestListTab'),historyBtn=document.getElementById('chestHistoryTab');
  if(!list||!history||!listBtn||!historyBtn)return;
  const showHistory=tab==='history';
  list.hidden=showHistory;history.hidden=!showHistory;
  listBtn.setAttribute('aria-selected',String(!showHistory));
  historyBtn.setAttribute('aria-selected',String(showHistory));
  listBtn.tabIndex=showHistory?-1:0;historyBtn.tabIndex=showHistory?0:-1;
  if(showHistory){
    const activeFilter=(history.querySelector('.chest-history-tab.active')||{}).dataset?.filter||'all';
    const historyList=document.getElementById('chestHistoryList');
    if(historyList)historyList.innerHTML=window.renderRewardsHistoryHTML(activeFilter);
    if(window.kunWalletLegacyMutationAllowed?.()===false)window.kunLoadManagedRewardHistory?.();
  }
};

window.switchHistoryFilter = function(filter, btn) {
  document.querySelectorAll('.chest-history-tab').forEach(t => t.classList.remove('active'));
  if (btn) btn.classList.add('active');
  const list = document.getElementById('chestHistoryList');
  if (list) list.innerHTML = window.renderRewardsHistoryHTML(filter);
};

window.closeChestSelector = function() {
  document.body.style.overflow = '';
  document.body.style.position = '';
  document.body.style.width = '';
  const overlay = document.getElementById('chestSelectorOverlay');
  if (overlay) {
    window.kunChestViewerStop?.(overlay);
    window.kunPearlStop?.(overlay);
    overlay.classList.add('closing');
    setTimeout(() => overlay.remove(), 300);
  }
};

// ========== РЕНДЕР SVG СУНДУКА ==========
function renderChestSVGOld(type) {
  const colors = {
    wooden:  { body: '#8B5A2B', bodyDark: '#4A2E14', lid: '#A0703F', lidDark: '#6B4423', metal: '#f4d03f', metalDark: '#8b6914' },
    silver:  { body: '#9aa8b8', bodyDark: '#5a6878', lid: '#b8c4d4', lidDark: '#7a8898', metal: '#dde8f4', metalDark: '#8a9aae' },
    gold:    { body: '#d4a937', bodyDark: '#7a5e10', lid: '#e6c25a', lidDark: '#9a7a1c', metal: '#fff4ad', metalDark: '#c09020' },
    emerald: { body: '#1d9e75', bodyDark: '#0a4a35', lid: '#3ec299', lidDark: '#1a7058', metal: '#7df0c0', metalDark: '#0a8060' }
  };
  const c = colors[type] || colors.wooden;
  return `
    <svg viewBox="0 0 100 80" width="100" height="80" class="chest-svg">
      <defs>
        <linearGradient id="cb-${type}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${c.body}"/>
          <stop offset="100%" stop-color="${c.bodyDark}"/>
        </linearGradient>
        <linearGradient id="cl-${type}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${c.lid}"/>
          <stop offset="100%" stop-color="${c.lidDark}"/>
        </linearGradient>
        <linearGradient id="cm-${type}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${c.metal}"/>
          <stop offset="100%" stop-color="${c.metalDark}"/>
        </linearGradient>
      </defs>
      <rect x="12" y="40" width="76" height="36" rx="2" fill="url(#cb-${type})" stroke="${c.bodyDark}" stroke-width="0.6"/>
      <path class="chest-lid" d="M 12 40 Q 12 18 50 18 Q 88 18 88 40 Z" fill="url(#cl-${type})" stroke="${c.bodyDark}" stroke-width="0.6"/>
      <rect class="chest-lid-band" x="12" y="36" width="76" height="6" fill="url(#cm-${type})"/>
      <rect x="12" y="60" width="76" height="3" fill="url(#cm-${type})"/>
      <rect x="44" y="42" width="12" height="14" fill="url(#cm-${type})" stroke="${c.metalDark}" stroke-width="0.4"/>
      <circle cx="50" cy="49" r="1.5" fill="${c.bodyDark}"/>
      <ellipse cx="50" cy="26" rx="28" ry="2" fill="#fff" opacity="0.18"/>
    </svg>
  `;
}

// ========== ОТКРЫТИЕ СУНДУКА КОНКРЕТНОГО ТИПА ==========
window.openChestOfType = function(typeId) {
  if(window.kunWalletLegacyMutationAllowed?.() === false){
    const managed=window.kunWalletManagedEconomy;const type=window.CHEST_TYPES?.[typeId];if(!managed||!type||document.getElementById('chestOpeningOverlay'))return;
    return managed.openChest(typeId).then(receipt=>{if(!receipt||managed!==window.kunWalletManagedEconomy||!managed.active())return;const card=(window.CHEST_CARDS||[]).find(x=>x.id===receipt.cardId);if(!card)return;
      window.updateStarsDisplay?.();window.refreshStarBalances?.();const st=document.getElementById('chestSelectorStars');if(st)st.textContent=managed.balance();showChestOpening(card,type,receipt.count>1,receipt.count,{receipt:true});});
  }
  const type = window.CHEST_TYPES[typeId];
  if (!type || !window.userData || document.getElementById('chestOpeningOverlay')) return;

  const freeDate = typeId === 'wooden' ? streakWoodenChestDates()[0] : null;
  const starsObj = window.userData.stars || { totalStars: 0 };
  const stars = parseInt(starsObj.totalStars || 0);

  if (!freeDate && stars < type.cost) {
    showSimpleMessage(`Для открытия нужно ${type.cost} ★. Ваш баланс: ${stars} ★.`,'Недостаточно звёзд');
    return;
  }

  const card = window.rollChestCard(typeId);
  if (!card || !card.id) return;
  if (freeDate) {
    window.userData.streakWoodenChests[freeDate] = 'opened';
  } else {
    starsObj.totalStars = stars - type.cost;
    window.userData.stars = starsObj;
  }

  // обновим звёзды в UI
  if (typeof window.updateStarsUI === 'function') window.updateStarsUI();
  if (typeof window.refreshStarBalances === 'function') window.refreshStarBalances();
  const ssEl = document.getElementById('chestSelectorStars');
  if (ssEl) ssEl.textContent = starsObj.totalStars;

  // Сохранить в коллекцию
  const userChest = window.getUserChestCards();
  const isDuplicate = !!userChest[card.id];
  if (!userChest[card.id]) {
    userChest[card.id] = { firstOpened: Date.now(), count: 1 };
  } else {
    userChest[card.id].count++;
  }
  if (typeof window.saveData === 'function') window.saveData();

  // Записать в историю
  window.addRewardToHistory({
    source: 'chest',
    type: 'card',
    label: card.name + ' · ' + (card.title || ''),
    rarity: card.rarity,
    chestType: type.name
  });

  // Показать анимацию открытия (после начисления и истории).
  window.kunHaptic98?.('success');
  showChestOpening(card, type, isDuplicate, userChest[card.id].count, {receipt:true});
  if (typeof window.kunQueueReward==='function') window.checkAllAchievements?.();
};

// ========== АНИМАЦИЯ ОТКРЫТИЯ ==========
function showChestOpening(card, chestType, isDuplicate = false, ownedCount = 1, visualOptions = {}) {
  card = window.kunVerifiedCard?.(card) || card;
  const rarity = card.rarity;

  const overlay = document.createElement('div');
  overlay.id = 'chestOpeningOverlay';
  overlay.className = `chest-opening rarity-${rarity}${rarity==='mythic'&&visualOptions.receipt?' km-mythic-receipt':''}`;

  const cfg = (card.id === 'p24' || card.id === 'prophet_story') ? {bg:'radial-gradient(ellipse at center,#6b4b12 0%,#211505 60%,#000 100%)',accent:'#f5d878',label:'ОСОБАЯ ЗОЛОТАЯ'} : ({
    common:    { bg: 'linear-gradient(180deg, #2a2a2e 0%, #0a0a0e 100%)', accent: '#b0b0b4', label: 'ОБЫЧНАЯ' },
    rare:      { bg: 'linear-gradient(180deg, #1a2030 0%, #050810 100%)', accent: '#5a8acf', label: 'РЕДКАЯ' },
    epic:      { bg: 'linear-gradient(180deg, #1f1530 0%, #080410 100%)', accent: '#a878d8', label: 'ЭПИЧЕСКАЯ' },
    legendary: { bg: 'radial-gradient(ellipse at center, #284b37 0%, #10281d 60%, #05110b 100%)', accent: '#e5bf72', label: 'ЛЕГЕНДАРНАЯ' },
    mythic:    { bg: 'radial-gradient(ellipse at center, #2a1048 0%, #0a0218 70%, #000 100%)', accent: '#c060ff', label: 'МИФИЧЕСКАЯ' }
  })[rarity];

  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  const cardMarkup = renderChestCardLarge(card);

  // The animation displays the previously awarded card; it does not draw or award again.
  overlay.innerHTML = `
    <div class="chest-opening-bg" style="background:${cfg.bg};"></div>
    ${!reduceMotion && rarity === 'legendary' && !window.kunRarityMount ? generateWaterParticles() : ''}

    <div class="chest-opening-content">
      <div class="chest-opening-stage chest-stage-shaking" id="chestOpeningStage">
        ${reduceMotion ? '' : `
          <div class="chest-shake-wrapper">
            <div class="chest-svg-large">${window.renderKunChestModel?.(chestType.id,{large:true,animated:true}) || renderChestSVG(chestType.id, true)}</div>
          </div>
          ${rarity==='mythic'?'<div class="km-chest-light" aria-hidden="true"></div>':''}
          <div class="chest-flight-card" aria-hidden="true">${cardMarkup}</div>
          <div class="chest-opening-hint">Открываем…</div>
        `}
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  if(visualOptions.receipt===true&&!reduceMotion){window.kunChestViewerOpening?.(overlay,chestType.id);window.kunRiveRewardPreload?.(card,{receipt:true});}
  requestAnimationFrame(() => overlay.classList.add('active'));

  // Local to this overlay: a stale timer must never reveal into another opening.
  const currentStage = () => overlay.isConnected && !overlay.classList.contains('closing')
    ? overlay.querySelector('#chestOpeningStage') : null;
  const reveal = () => {
    const stage = currentStage();
    if (!stage) return;
    const flight=rarity==='mythic'?stage.querySelector('.chest-flight-card .chest-card'):null;
    const from=flight?.getBoundingClientRect?.();
    stage.classList.remove('chest-stage-shaking', 'chest-stage-opening', 'chest-stage-flight');
    stage.classList.add('chest-stage-revealed');
    stage.innerHTML = `
      <div class="chest-rarity-label" style="color:${cfg.accent};">${cfg.label}</div>
      <div class="chest-rarity-chance" style="color:${cfg.accent};">${chestOddsLabel(chestType, rarity)}</div>

      <div class="chest-card-wrapper">
        ${cardMarkup}
      </div>

      <div class="chest-card-name" style="color:${cfg.accent};">${card.name}</div>
      <div class="chest-card-title">${card.title || ''}</div>
      <div class="chest-card-story">${escapeChestText(card.story || '')}</div>
      ${window.kunCardSourcesHTML?.(card) || ''}
      ${isDuplicate ? `<div class="chest-duplicate-note">Дубликат · теперь у вас ${ownedCount} коп. этой карточки</div>` : '<div class="chest-new-note">Новая карточка добавлена в коллекцию</div>'}

      <div class="chest-card-actions">
        <button class="chest-btn-secondary" onclick="closeChestOpening()">Закрыть</button>
        <button class="chest-btn-primary" onclick="closeChestOpening();setTimeout(()=>window.openChestRoll(),300);">К сундукам</button>
      </div>
    `;
    if (rarity==='mythic') {
      if(flight)stage.querySelector('.chest-card-wrapper .chest-card')?.replaceWith(flight);
      window.kunMythicConsume?.(card.id); window.kunMythicMount?.(overlay,card,{receipt:visualOptions.receipt===true,from});
    }
    else window.kunRarityMount?.(overlay,card,{receipt:visualOptions.receipt===true});
    if(visualOptions.receipt===true)window.kunRiveRewardMount?.(overlay,card,{receipt:true});
  };
  if (reduceMotion) {
    overlay.classList.add('chest-reduced-motion');
    reveal();
    return;
  }
  runChestOpeningMotion(currentStage, reveal);
}

function runChestOpeningMotion(currentStage, reveal) {
  setTimeout(() => {
    const stage = currentStage();
    if (!stage) return;
    stage.classList.remove('chest-stage-shaking');
    const base = stage.querySelector('.cp-lid-base');
    const lid = stage.querySelector('.cp-lid-layer');
    if (base?.complete && base.naturalWidth && lid?.complete && lid.naturalWidth) {
      stage.classList.add('chest-photo-layered');
    }
    stage.classList.add('chest-stage-opening');
    stage.querySelector('.chest-shake-wrapper')?.classList.add('chest-opening-lid');
  }, 650);
  setTimeout(() => currentStage()?.classList.add('chest-stage-flight'), 1110);
  setTimeout(reveal, 2020);
}

// Visual-only bridge for the Treasure Vault. Rewards have already been saved by its caller.
window.animateTreasureChestReveal = function(type, rewards, onReveal) {
  if (!['gold', 'emerald', 'sapphire'].includes(type) ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true) {
    onReveal();
    return;
  }
  const overlay = document.createElement('div');
  overlay.className = 'chest-opening chest-vault-opening';
  const card = rewards?.[0]?.card;
  const cardMarkup = card ? renderChestCardLarge(card) : '';
  overlay.innerHTML = `
    <div class="chest-opening-bg" style="background:radial-gradient(ellipse at center,#211c36 0%,#090812 68%)"></div>
    <div class="chest-opening-content">
      <div class="chest-opening-stage chest-stage-shaking">
        <div class="chest-shake-wrapper">
          <div class="chest-svg-large">${renderChestSVG(type, true, true)}</div>
        </div>
        ${cardMarkup ? `<div class="chest-flight-card" aria-hidden="true">${cardMarkup}</div>` : ''}
        <div class="chest-opening-hint">Открываем…</div>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  window.kunChestViewerOpening?.(overlay,type);
  window.kunHaptic98?.('success');
  requestAnimationFrame(() => { if (overlay.isConnected) overlay.classList.add('active'); });
  runChestOpeningMotion(
    () => overlay.isConnected ? overlay.querySelector('.chest-opening-stage') : null,
    () => {
      overlay.remove();
      onReveal();
    }
  );
};

function chestOddsLabel(chestType, rarity) {
  const chance = Number((chestType.chances || {})[rarity] || 0);
  return `Шанс этой редкости в сундуке: ${chance}%`;
}

window.closeChestOpening = function() {
  const overlay = document.getElementById('chestOpeningOverlay');
  if (overlay) {
    window.kunChestViewerStop?.(overlay);
    window.kunPearlStop?.(overlay);
    window.kunCollection3DStop?.(overlay);
    window.kunCardRendererStop?.(overlay);
    window.kunRiveRewardStop?.(overlay);
    window.kunMythicStop?.(overlay);
    window.kunRarityStop?.(overlay);
    window.kunCollectionMotionClose?.(overlay);
    overlay.classList.add('closing');
    setTimeout(() => overlay.remove(), 300);
  }
  // Обновим коллекцию если открыта
  // Только если сейчас открыта вкладка «Сундук»: иначе перерисовка подменяет сетку другой вкладки
  // (Сподвижники, Суры и т.д.) списком карточек сундука.
  if (typeof window.renderChestCollection === 'function') {
    setTimeout(() => {
      const chestTab = document.querySelector('#module-collection .collection-tab[data-collection="chest"]');
      if (chestTab && chestTab.classList.contains('active')) window.renderChestCollection();
    }, 100);
  }
  // Обновим историю на странице сундуков
  const list = document.getElementById('chestHistoryList');
  if (list) {
    const activeFilter = (document.querySelector('.chest-history-tab.active')||{}).dataset?.filter || 'all';
    list.innerHTML = window.renderRewardsHistoryHTML(activeFilter);
  }
};

function showSimpleMessage(msg,title='Недостаточно звёзд') {
  if(document.getElementById('chestInsufficientStars'))return;
  const previousFocus=document.activeElement;
  const overlay=document.createElement('dialog');
  overlay.id='chestInsufficientStars';
  overlay.className='chest-insufficient-dialog';
  overlay.setAttribute('aria-labelledby','chestInsufficientTitle');
  overlay.setAttribute('aria-describedby','chestInsufficientBody');
  overlay.innerHTML='<div class="chest-insufficient-icon" aria-hidden="true">★</div><h2 id="chestInsufficientTitle"></h2><p id="chestInsufficientBody"></p><button type="button" autofocus>Понятно</button>';
  overlay.querySelector('h2').textContent=title;
  overlay.querySelector('p').textContent=msg;
  document.body.appendChild(overlay);
  const cleanup=()=>{overlay.remove();previousFocus?.focus?.({preventScroll:true});};
  const dismiss=()=>{if(typeof overlay.close==='function')overlay.close();else cleanup();};
  overlay.addEventListener('close',cleanup,{once:true});
  overlay.querySelector('button').addEventListener('click',dismiss);
  overlay.addEventListener('click',e=>{if(e.target===overlay){const r=overlay.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss();}});
  if(typeof overlay.showModal==='function')overlay.showModal();else overlay.setAttribute('open','');
}

function generateWaterParticles() {
  let html = '<div class="water-particles">';
  for (let i = 0; i < 12; i++) {
    const left = Math.floor(Math.random() * 100);
    const delay = (Math.random() * 3).toFixed(1);
    const dur = (2.5 + Math.random() * 2).toFixed(1);
    const size = 4 + Math.floor(Math.random() * 6);
    html += `<span class="water-drop" style="left:${left}%;animation-delay:${delay}s;animation-duration:${dur}s;width:${size}px;height:${size}px;"></span>`;
  }
  html += '</div>';
  return html;
}

// ========== 65 ИНДИВИДУАЛЬНЫХ ВЕКТОРНЫХ СЦЕН ========== 
// Только архитектура, природные мотивы и исторические предметы; священные личности не изображаются.
function renderChestCardArtwork(card, compact = false) {
  const id = String(card.id || 'card');
  const seed = id.split('').reduce((n, ch) => n + ch.charCodeAt(0), 0);
  const text = `${card.name || ''} ${card.title || ''} ${card.story || ''}`.toLowerCase();
  const has = (...words) => words.some(w => text.includes(w));
  let motif = 'desert';
  if (has('слон','абраха','птиц')) motif='elephant';
  else if (has('кааба','зам-зам','чёрный камень','камень')) motif='kaaba';
  else if (has('пещер','хира','саур','гора нур')) motif='cave';
  else if (has('караван','шам','верблюд','торгов')) motif='caravan';
  else if (has('свиток','письм','книг','читай','откровен','аят')) motif='scroll';
  else if (has('мечет','куба','медина','минбар')) motif='mosque';
  else if (has('битв','бадр','ухуд','ров','хайбар','осад','знамя','погон')) motif='fortress';
  else if (has('луна','ночн','мирадж','небес','сидрат','звёзд','звезд')) motif='celestial';
  else if (has('вода','рек','каусар','хавд','жажд','затмен')) motif='water';
  else if (has('пальм','ствол','дерев','сад')) motif='palm';
  else if (has('кольц','печать','перстень','золот','браслет')) motif='seal';
  else if (has('союз','братств','присяг','мир','худайбий')) motif='oasis';
  else if (has('пустын','песк','таиф','абва','могил')) motif='desert';
  else if (card.type === 'juma') motif='mosque';
  else if (card.type === 'sahabi') motif='oasis';
  else if (card.type === 'prophet') motif='celestial';
  else if (card.type === 'surah' || card.type === 'names') motif='scroll';
  else if (card.type === 'achievement') motif='seal';
  const palettes = {
    common:['#c69b62','#6f4c32','#f0d4a0'], rare:['#83a9bd','#294d68','#d8edf5'],
    epic:['#d5a64d','#65451f','#f7df9b'], legendary:['#b89af0','#40336f','#e7d8ff'],
    mythic:['#71d8c1','#164d4c','#d7fff3']
  };
  const [a,b,c] = (card.id === 'p24' || card.id === 'prophet_story') ? ['#f2cf68','#6b4510','#fff0ad'] : (palettes[card.rarity] || palettes.common);
  if (card.id === 'p24' || card.id === 'prophet_story') motif = 'kaaba';
  const variants = seed % 7;
  const motifs = {
    desert:`<path d="M0 112 Q45 ${75+variants} 92 112T220 105V150H0Z" fill="${a}" opacity=".42"/><path d="M0 128 Q70 100 130 128T220 122V150H0Z" fill="${b}" opacity=".7"/><circle cx="${155+variants*3}" cy="${30+variants}" r="13" fill="${c}"/><path d="M30 106q12-28 24 0m-12-1v15M178 105q10-23 20 0m-10 0v12" stroke="${c}" stroke-width="2" fill="none"/>`,
    elephant:`<path d="M0 118Q70 80 130 118T220 110V150H0Z" fill="${a}"/><path d="M80 98q-5-25 18-30 27-5 31 20l-3 17h-45z" fill="${b}"/><path d="M120 87q23-8 23 14t-13 23" stroke="${c}" stroke-width="5" fill="none"/><path d="M90 106v24m24-24v24" stroke="${c}" stroke-width="5"/><g fill="${c}"><path d="M30 32l4 9 10 1-8 6 3 10-9-6-9 6 3-10-8-6 10-1z"/></g>`,
    kaaba:`<path d="M0 120Q110 95 220 120V150H0Z" fill="${a}"/><path d="M72 62l38-18 38 18v63H72Z" fill="${b}"/><path d="M72 62l38 17 38-17" stroke="${c}" stroke-width="5" fill="none"/><path d="M72 83h76" stroke="${c}" stroke-width="4"/><rect x="102" y="91" width="17" height="34" fill="${c}" opacity=".65"/><circle cx="110" cy="31" r="12" fill="${c}" opacity=".8"/>`,
    cave:`<path d="M0 150V112Q28 100 48 75Q75 18 110 20Q154 18 175 78Q196 105 220 112V150Z" fill="${a}" opacity=".55"/><path d="M63 150V108Q72 65 110 62Q150 65 158 108V150Z" fill="${b}"/><path d="M81 150V111Q88 83 110 82Q134 83 140 111V150Z" fill="#070b13"/><path d="M28 42l5 10 11 1-8 7 3 11-11-6-9 6 3-11-9-7 11-1z" fill="${c}"/>`,
    caravan:`<path d="M0 116Q65 88 120 116T220 112V150H0Z" fill="${a}"/><g fill="${b}"><path d="M45 100q-8-25 6-27 12-2 12 12 10-8 17 2l9 15h-44zM112 106q-8-26 6-28 12-2 12 13 10-8 17 2l9 13z"/></g><path d="M55 100v18m25-18v18m48-13v13m24-13v13M0 124h220" stroke="${c}" stroke-width="2"/><circle cx="175" cy="35" r="12" fill="${c}"/>`,
    scroll:`<path d="M0 130H220" stroke="${a}" stroke-width="2"/><rect x="73" y="36" width="74" height="82" rx="8" fill="${b}" stroke="${c}" stroke-width="3"/><path d="M85 55h50m-50 12h42m-42 12h47m-47 12h33" stroke="${c}" stroke-width="2" opacity=".8"/><circle cx="73" cy="77" r="8" fill="${a}"/><circle cx="147" cy="77" r="8" fill="${a}"/><path d="M25 110q25-18 42 0m86 0q20-18 42 0" stroke="${c}" fill="none"/>`,
    mosque:`<path d="M0 135H220" stroke="${c}" stroke-width="2"/><path d="M48 135V88Q48 51 110 51Q172 51 172 88V135Z" fill="${b}" stroke="${c}" stroke-width="2"/><path d="M87 135V96Q87 72 110 72Q133 72 133 96V135" fill="#080d18" stroke="${a}" stroke-width="2"/><path d="M35 135V67h12V135m126 0V67h12V135" fill="${a}"/><path d="M31 67q10-20 20 0m118 0q10-20 20 0" fill="none" stroke="${c}" stroke-width="3"/>`,
    fortress:`<path d="M0 130H220" stroke="${c}" stroke-width="2"/><path d="M45 130V76h25V58h18v18h44V58h18v18h25v54Z" fill="${b}" stroke="${c}" stroke-width="2"/><path d="M92 130V99q18-25 36 0v31" fill="#070b13"/><path d="M30 48l8 8-8 8-8-8zM190 40l7 7-7 7-7-7z" fill="${c}"/>`,
    celestial:`<circle cx="110" cy="68" r="42" fill="${b}" opacity=".6"/><path d="M126 25a25 25 0 1 0 25 40 28 28 0 1 1-25-40" fill="${c}"/><g fill="${c}"><path d="M48 28l4 10 10 1-8 6 3 10-9-6-9 6 3-10-8-6 10-1zM181 81l3 7 8 1-6 5 2 8-7-5-7 5 2-8-6-5 8-1z"/></g><path d="M0 132Q110 110 220 132V150H0Z" fill="${a}" opacity=".45"/>`,
    water:`<path d="M0 88Q28 72 55 88T110 88T165 88T220 88V150H0Z" fill="${b}"/><path d="M0 105Q28 89 55 105T110 105T165 105T220 105M0 125Q28 109 55 125T110 125T165 125T220 125" stroke="${c}" stroke-width="2" fill="none"/><circle cx="160" cy="35" r="13" fill="${a}"/><path d="M48 80q10-20 20 0" stroke="${c}" stroke-width="2" fill="none"/>`,
    palm:`<path d="M0 130Q110 105 220 130V150H0Z" fill="${a}"/><path d="M105 132Q112 84 108 42" stroke="${b}" stroke-width="7" fill="none"/><path d="M108 48q-38-28-58-5 35-4 58 15m0-10q35-35 66-14-40 0-65 25m-1-12q-5-38-28-43 18 25 22 50m7-5q22-40 43-36-25 18-36 48" fill="${c}"/><circle cx="110" cy="28" r="3" fill="${a}"/>`,
    seal:`<circle cx="110" cy="78" r="46" fill="${b}" stroke="${c}" stroke-width="4"/><circle cx="110" cy="78" r="34" fill="none" stroke="${a}" stroke-width="2"/><path d="M110 47l9 22 24 2-18 15 6 23-21-13-21 13 6-23-18-15 24-2z" fill="${c}" opacity=".8"/><path d="M30 130H190" stroke="${a}" stroke-width="2"/>`,
    oasis:`<path d="M0 110Q55 80 110 110T220 110V150H0Z" fill="${a}"/><path d="M0 130Q55 100 110 130T220 130" fill="${b}"/><path d="M95 95q15-20 30 0m-15-1v30" stroke="${c}" stroke-width="3" fill="none"/><circle cx="110" cy="55" r="16" fill="${c}" opacity=".7"/>`
  };
  const scene = motifs[motif] || motifs.desert;
  const ornaments = Array.from({length: 3 + variants}, (_,i) => `<circle cx="${18+i*31}" cy="${18+(i*17+variants*3)%42}" r="${1.5+(i%2)}" fill="${c}" opacity=".65"/>`).join('');
  // Only vetted app-relative paths from a local export; fallback is the old vector art.
  const path = Object.hasOwn(window.KUN_COLLECTION_ILLUSTRATIONS || {}, id)
    ? window.KUN_COLLECTION_ILLUSTRATIONS[id] : '';
  const src = typeof path === 'string' && /^visible\/[a-zA-Z0-9_-]+\.webp$/.test(path) ? path : '';
  const illustrated = src
    ? `<img class="collection-illustration" src="./images/collection-illustrations/${src}" width="418" height="418" ${compact ? 'loading="lazy"' : 'fetchpriority="high"'} alt="" decoding="async" draggable="false">`
    : '';
  const safe = id.replace(/[^a-zA-Z0-9_-]/g,'');
  return `<div class="chest-card-art ${compact ? 'chest-card-art-compact' : ''}" aria-hidden="true" data-art="${motif}" data-card="${safe}"><svg viewBox="0 0 220 150" preserveAspectRatio="xMidYMid slice" focusable="false"><defs><linearGradient id="artSky-${safe}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${b}"/><stop offset="1" stop-color="#05070d"/></linearGradient></defs><rect width="220" height="150" fill="url(#artSky-${safe})"/>${scene}${ornaments}<g opacity=".22" fill="none" stroke="${c}" stroke-width="1"><circle cx="110" cy="75" r="58"/><path d="M110 7l9 9-9 9-9-9zM110 125l9 9-9 9-9-9z"/></g></svg>${illustrated}</div>`;
}

window.renderChestCardArtwork = renderChestCardArtwork;

function escapeChestText(value) { return String(value == null ? '' : value).replace(/[&<>\"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[ch])); }
function collectionCardArabic(card) { return card.arabic || card.arabicTitle || ({sahabi:'الصَّحَابَة',juma:'الْجُمُعَة',prophet:'الْأَنْبِيَاء',surah:'الْقُرْآن',names:'أَسْمَاءُ اللّٰهِ',achievement:'إِنْجَاز'}[card.type]) || card.emoji || '۞'; }
window.collectionCardArabic = collectionCardArabic;

// ========== РЕНДЕР КАРТОЧКИ ==========
window.renderChestCardLarge = function(card) {
  const rarity = ['common','rare','epic','legendary','mythic'].includes(card.rarity) ? card.rarity : 'common';
  const isAnimated = rarity === 'legendary' || rarity === 'mythic';
  const visual = {...card, rarity, arabic:collectionCardArabic(card)};
  return `
    <div class="chest-card chest-card-${rarity} ${(card.id === 'p24' || card.id === 'prophet_story') ? 'chest-card-prophet-seal' : ''} ${isAnimated ? 'chest-card-animated' : ''}" onclick="event.stopPropagation();">
      <div class="chest-card-frame" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <div class="chest-card-topline"><span class="chest-card-series">${window.kunSecretArt?.isSecret(card.id) ? 'СЕКРЕТНАЯ' : 'КОЛЛЕКЦИЯ · ' + escapeChestText(card.id || '').toUpperCase()}</span><div class="chest-card-rarity-badge">${(card.id === 'p24' || card.id === 'prophet_story') ? 'УНИКАЛЬНАЯ' : rarityLabel(rarity)}</div></div>
      ${renderChestCardArtwork(visual)}
      <div class="chest-card-medallion" aria-hidden="true"><span>۞</span></div>
      <div class="chest-card-arabic">${escapeChestText(visual.arabic)}</div>
      <div class="chest-card-bottom"><div class="chest-card-card-name">${escapeChestText(card.name || 'Карточка')}</div><div class="chest-card-card-title">${escapeChestText(card.title || card.titleMeaning || '')}</div></div>
      ${rarity === 'legendary' ? '<div class="chest-card-orbit"><span>✦</span><span>✦</span><span>✦</span></div>' : ''}
      ${rarity === 'mythic' ? '<div class="chest-card-orbit chest-card-orbit-mythic"><span>✦</span><span>✦</span><span>✦</span><span>✦</span></div><div class="chest-card-shimmer"></div>' : ''}
    </div>`;
};

window.renderChestCardSmall = function(card, isOwned, options = {}) {
  const rarity = ['common','rare','epic','legendary','mythic'].includes(card.rarity) ? card.rarity : 'common';
  if (!isOwned) return `<button type="button" class="chest-card-mini chest-card-hidden" onclick="window.showChestCardLocked('${window.kunIsArmyExclusiveCard?.(card.id)?String(card.id).replace(/[^a-zA-Z0-9_-]/g,''):''}')" aria-label="Закрытая карточка"><span style="flex:1;display:flex;align-items:center;justify-content:center;font-size:30px;color:rgba(255,255,255,.18)">?</span><span class="chest-card-bottom"><span class="chest-card-card-name">Неизвестная</span></span></button>`;
  const isAnimated = rarity === 'legendary' || rarity === 'mythic';
  const visual = {...card, rarity, arabic:collectionCardArabic(card)};
  return `
    <button type="button" class="chest-card-mini chest-card-${rarity} ${(card.id === 'p24' || card.id === 'prophet_story') ? 'chest-card-prophet-seal' : ''} ${isAnimated ? 'chest-card-animated' : ''}" data-card-motion-id="${String(card.id || '').replace(/[^a-zA-Z0-9_-]/g,'')}" ${options.carousel ? '' : `onclick="window.showChestCardDetail('${String(card.id || '').replace(/[^a-zA-Z0-9_-]/g,'')}',{source:this})"`} aria-label="Открыть историю: ${escapeChestText(card.name || 'карточка')}">
      <span class="chest-card-frame" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
      <span class="chest-card-topline"><span class="chest-card-series">${window.kunSecretArt?.isSecret(card.id) ? 'СЕКРЕТНАЯ' : escapeChestText(card.id || '').toUpperCase()}</span><span class="chest-card-rarity-badge">${(card.id === 'p24' || card.id === 'prophet_story') ? 'УНИКАЛЬНАЯ' : rarityLabel(rarity)}</span></span>
      ${renderChestCardArtwork(visual, true)}
      <span class="chest-card-medallion" aria-hidden="true"><span>۞</span></span>
      <span class="chest-card-arabic">${escapeChestText(visual.arabic)}</span>
      <span class="chest-card-bottom"><span class="chest-card-card-name">${escapeChestText(card.name || 'Карточка')}</span></span>
      ${rarity === 'legendary' ? '<span class="chest-card-orbit"><span>✦</span><span>✦</span><span>✦</span></span>' : ''}
      ${rarity === 'mythic' ? '<span class="chest-card-orbit chest-card-orbit-mythic"><span>✦</span><span>✦</span><span>✦</span><span>✦</span></span><span class="chest-card-shimmer"></span>' : ''}
    </button>`;
};

function rarityLabel(r) {
  return { common:'ОБЫЧНАЯ', rare:'РЕДКАЯ', epic:'ЭПИЧЕСКАЯ', legendary:'ЛЕГЕНДАРНАЯ', mythic:'МИФИЧЕСКАЯ' }[r] || '';
}

// Показать карту в коллекции при нажатии
window.showChestCardDetail = function(cardId, visualOptions = {}) {
  if (typeof collectionOwnedCardIds!=='function' || !collectionOwnedCardIds().has(cardId)) { window.showChestCardLocked?.(cardId); return; }
  let card = (window.CHEST_CARDS || []).find(c => c.id === cardId)
    || (typeof getAllCollectionCards === 'function' ? getAllCollectionCards() : (window.ALL_COLLECTION_CARDS || [])).find(c => c.id === cardId);
  if (!card) return;
  card = window.kunVerifiedCard?.(card) || card;
  const baseJuma = window.JUMA_STORIES?.[card.id];
  const juma = baseJuma ? (window.kunVerifiedCard?.({id: card.id, ...baseJuma}) || baseJuma) : null;
  const story = juma?.story || card.story || 'История для этой карточки пока не добавлена.';
  const detailTitle = juma?.title || card.title || card.titleMeaning || '';
  const ayah = juma?.ayah || card.ayah || '';
  const hadith = juma?.hadith || card.hadith || '';
  const rarity = ['common','rare','epic','legendary','mythic'].includes(card.rarity) ? card.rarity : 'common';
  const cfg = (card.id === 'p24' || card.id === 'prophet_story') ? {bg:'radial-gradient(ellipse at center,#6b4b12 0%,#211505 60%,#000 100%)',accent:'#f5d878',label:'ОСОБАЯ ЗОЛОТАЯ'} : ({
    common:{bg:'linear-gradient(180deg,#2a2a2e 0%,#0a0a0e 100%)',accent:'#b0b0b4',label:'ОБЫЧНАЯ'},
    rare:{bg:'linear-gradient(180deg,#1a2030 0%,#050810 100%)',accent:'#83a9bd',label:'РЕДКАЯ'},
    epic:{bg:'linear-gradient(180deg,#302044 0%,#080410 100%)',accent:'#d5a64d',label:'ЭПИЧЕСКАЯ'},
    legendary:{bg:'radial-gradient(ellipse at center,#284b37 0%,#10281d 60%,#05110b 100%)',accent:'#e5bf72',label:'ЛЕГЕНДАРНАЯ'},
    mythic:{bg:'radial-gradient(ellipse at center,#2a1048 0%,#0a0218 70%,#000 100%)',accent:'#c060ff',label:'МИФИЧЕСКАЯ'}
  }[rarity]);
  const visual = {...card, rarity, title:detailTitle, arabic:collectionCardArabic(card)};
  const old = document.getElementById('chestOpeningOverlay'); if (old) { window.kunPearlStop?.(old); window.kunCollection3DStop?.(old); window.kunCardRendererStop?.(old); window.kunRiveRewardStop?.(old); window.kunMythicStop?.(old); window.kunRarityStop?.(old); old.remove(); }
  const overlay = document.createElement('div');
  overlay.id = 'chestOpeningOverlay'; overlay.className = `chest-opening rarity-${rarity}`;
  overlay.innerHTML = `
    <div class="chest-opening-bg" style="background:${cfg.bg};"></div>
    ${rarity === 'legendary' && !window.kunRarityMount ? generateWaterParticles() : ''}
    <div class="chest-opening-content collection-card-detail-content"><div class="chest-opening-stage">
      <div class="chest-rarity-label" style="color:${cfg.accent};">${cfg.label} · ${escapeChestText(card.type || 'КОЛЛЕКЦИЯ').toUpperCase()}</div>
      <div class="chest-card-wrapper">${window.renderChestCardLarge(visual)}</div>
      <div class="chest-card-name" style="color:${cfg.accent};">${escapeChestText(card.name || 'Карточка')}</div>
      <div class="chest-card-title">${escapeChestText(detailTitle)}</div>
      <div class="chest-card-story">${escapeChestText(story)}</div>
      ${window.kunCardSourcesHTML?.(juma || card) || ''}
      ${ayah ? `<div class="collection-card-source">${escapeChestText(ayah)}</div>` : ''}
      ${hadith ? `<div class="collection-card-source">${escapeChestText(hadith)}</div>` : ''}
      <div class="chest-card-actions"><button class="chest-btn-secondary" onclick="closeChestOpening()">Закрыть</button></div>
    </div></div>`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('active'));
  if(!visualOptions.reward&&window.kunPearlMount?.(overlay,card,visualOptions)){window.kunMythicConsume?.(card.id);return;}
  if(!visualOptions.reward&&window.kunCollection3DMount?.(overlay,card,visualOptions)){window.kunMythicConsume?.(card.id);return;}
  if(!visualOptions.reward&&window.kunCardRendererMount?.(overlay,card)){window.kunMythicConsume?.(card.id);return;}
  window.kunCollectionMotionOpen?.(overlay,visualOptions.source,cardId,rarity,visualOptions.reward);
  if (rarity==='mythic') { window.kunMythicConsume?.(card.id); window.kunMythicMount?.(overlay,card,{receipt:visualOptions.reward===true}); }
  else window.kunRarityMount?.(overlay,card,{receipt:false});
  if(visualOptions.reward===true){window.kunRiveRewardMount?.(overlay,card,{receipt:true});window.kunHaptic98?.('success');}
};

window.showChestCardLocked = function(cardId) {
  var overlay = document.createElement('div');
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.9);z-index:9999999;display:flex;align-items:center;justify-content:center;padding:20px;';
  overlay.innerHTML = `
    <div style="background:#1a1410;border:1px solid #444;border-radius:16px;padding:24px;max-width:300px;text-align:center;">
      <div style="font-size:48px;color:rgba(255,255,255,0.15);margin:0 0 12px;">?</div>
      <p style="color:#aaa;font-size:16px;margin:0 0 8px;">Карта не открыта</p>
      <p style="color:#666;font-size:13px;margin:0 0 16px;">Откройте сундук, чтобы узнать что внутри</p>
      <button onclick="this.parentElement.parentElement.remove()" style="background:#444;color:#fff;border:none;padding:10px 28px;border-radius:24px;cursor:pointer;">Закрыть</button>
    </div>`;
  document.body.appendChild(overlay);
  overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
};

console.log('📦 Модуль сундука загружен (4 типа)');

// Периодическое обновление badge на иконке сундука
(function startBadgeUpdater() {
  function tick() {
    if (window.userData && window.userData.stars && typeof window.updateStarsDisplay === 'function') {
      window.updateStarsDisplay();
    }
  }
  setTimeout(tick, 1000);
  setTimeout(tick, 3000);
  setInterval(tick, 5000);
})();


// v53: сундуки на настоящих иллюстрациях + световая анимация открытия
function renderChestSVG(type, animatedLid = false, vault = false) {
  const valid = vault ? ['gold', 'emerald', 'sapphire'] : ['wooden', 'silver', 'gold', 'emerald'];
  const t = valid.includes(type) ? type : valid[0];
  const art = 'images/chests/' + (vault ? '' : 'star-') + t + '.jpg';
  const layerId = (vault ? 'vault-' : '') + t;
  let sparks = '';
  for (let i = 0; i < 14; i++) sparks += '<i style="--a:' + (i * 26 - 170) + 'deg;--d:' + (70 + (i * 37 % 90)) + 'px;--t:' + ((i % 5) * 0.06).toFixed(2) + 's"></i>';
  const layers = animatedLid
    ? '<img class="cp-lid-base" src="images/chests/animation/' + layerId + '-opened.webp" alt="" draggable="false">' +
      '<img class="cp-lid-layer" src="images/chests/animation/' + layerId + '-lid.webp" alt="" draggable="false">'
    : '';
  return '<div class="chest-photo chest-photo-' + t + '"><img class="cp-original" src="' + art + '" alt="" draggable="false">' +
    layers + '<span class="cp-rays"></span><span class="cp-flash"></span><span class="cp-sparks">' + sparks + '</span></div>';
}
