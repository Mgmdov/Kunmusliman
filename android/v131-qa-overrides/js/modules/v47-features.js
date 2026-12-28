/* Kunmusliman v47: Liquid Glass, виджеты главного экрана, уведомления о намазе */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function lsGet(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* Legacy visual preference is retained in storage for backups; the
     obsolete glass effect is no longer applied to the new design. */
  function applyGlass() {
    document.body.classList.remove('glass-on','glass-clear');
    var r=document.documentElement;
    ['--g-blur','--g-alpha','--g-k','--g-edge','--g-shadow'].forEach(function(key){r.style.removeProperty(key);});
  }
  window.applyGlass = applyGlass;

  /* ================= Виджеты ================= */
  var W_KEY = 'kun_widgets_v1', H_KEY = 'kun_home_hide_v1';
  function hcfg() { return Object.assign({ all: false, prayer: false, day: false, xp: false, next: false, coll: false }, lsGet(H_KEY, {})); }
  /* v60: «Следующий намаз» и «Моя коллекция» скрываются по отдельности. Переносим старые настройки (общий v47 и переключатели wNext/wColl). */
  function migrateWidgetHide() {
    var raw = lsGet(H_KEY, {}); if (raw.mig === 2) return;
    var w = lsGet(W_KEY, {});
    if (raw.v47) { raw.next = true; raw.coll = true; }
    if (w.next === false) raw.next = true;
    if (w.coll === false) raw.coll = true;
    delete raw.v47; raw.mig = 2; lsSet(H_KEY, raw);
    if (w.next === false || w.coll === false) lsSet(W_KEY, Object.assign(w, { next: true, coll: true }));
  }
  function applyHide() {
    var h = hcfg(), b = document.body; if (!b) return;
    b.classList.toggle('hw-prayer', h.all || h.prayer); b.classList.toggle('hw-day', h.all || h.day);
    b.classList.toggle('hw-next', h.all || h.next); b.classList.toggle('hw-coll', h.all || h.coll); b.classList.toggle('hw-xp', h.all || h.xp);
  }
  window.applyHomeWidgetsHide = applyHide;
  migrateWidgetHide(); document.addEventListener('DOMContentLoaded', applyHide); applyHide();
  function wcfg() { return Object.assign({ next: true, coll: true, cards: [] }, lsGet(W_KEY, {})); }
  function ownedCards() {
    // Never use an account's previous collection while a new profile is loading.
    if (window._currentUser && (!window.__kunEntryReady || window.__kunEntryUid !== window._currentUser.uid)) return [];
    var all = [].concat(typeof getAllCollectionCards === 'function' ? getAllCollectionCards() : [], window.ALL_COLLECTION_CARDS || [], window.NAMES_CARDS || [], window.CHEST_CARDS || [], window.EASTER_EGG_CARDS || []);
    var own; try { own = collectionOwnedCardIds(); } catch (_) { return []; }
    var seen = new Set(), res = [];
    all.forEach(function (c) { if (c && typeof c.id === 'string' && own.has(c.id) && !seen.has(c.id)) { seen.add(c.id); res.push(c); } });
    return res;
  }
  var RC = { mythic: '#c084fc', legendary: '#f4c542', epic: '#a78bfa', rare: '#60a5fa', common: '#9ca3af' };
  var RN = { mythic: 'Мифическая', legendary: 'Легендарная', epic: 'Эпическая', rare: 'Редкая', common: 'Обычная' };
  function cardMini(c) {
    var rarity = Object.hasOwn(RC,c.rarity) ? c.rarity : 'common';
    var secret = window.kunSecretArt?.isSecret(c.id) || c.secret === true || /^ee_/.test(c.id) || ['p24','prophet_story','muhammad'].includes(c.id);
    var path = !secret && Object.hasOwn(window.KUN_COLLECTION_ILLUSTRATIONS || {},c.id) ? window.KUN_COLLECTION_ILLUSTRATIONS[c.id] : '';
    var image = typeof path === 'string' && /^visible\/[a-zA-Z0-9_-]+\.webp$/.test(path) ? '<img class="collection-illustration" src="./images/collection-illustrations/' + esc(path) + '" width="418" height="418" loading="lazy" alt="" decoding="async" draggable="false">' : '';
    var arabic = c.arabic || c.arabicTitle || '۞';
    return '<div class="w-card v47-cabinet" style="--rc:' + RC[rarity] + '"><div class="v47-cabinet-face"><div class="v47-cabinet-brand">KUNMUSLIMAN</div><div class="chest-card-art v47-cabinet-art" data-card="' + esc(c.id) + '"><span class="v47-cabinet-fallback" aria-hidden="true">' + esc(arabic) + '</span>' + image + '</div><b>' + esc(c.name || 'Карточка') + '</b><span class="v47-cabinet-rarity">' + RN[rarity] + '</span></div><i class="v47-cabinet-glass" aria-hidden="true"></i></div>';
  }
  function selectedCards(own,cfg) {
    var ids = Array.isArray(cfg.cards) ? cfg.cards : [];
    var pick = [...new Set(ids)].map(function (id) { return own.find(function (x) { return x.id === id; }); }).filter(Boolean).slice(0,3);
    if (!ids.length) {
      var rank = { mythic: 5, legendary: 4, epic: 3, rare: 2, common: 1 };
      pick = own.slice().sort(function (a,b) { return (rank[b.rarity]||0)-(rank[a.rarity]||0); }).slice(0,3);
    }
    return pick;
  }
  function ensureHost() {
    var anchor = document.querySelector('body.em-design .home-hub-grid') || $('prayerWidget'); if (!anchor) return null;
    var host = $('v47Widgets');
    if (!host) { host = document.createElement('div'); host.id = 'v47Widgets'; anchor.insertAdjacentElement('afterend', host); }
    return host;
  }
  function renderWidgets() {
    var host = ensureHost(); if (!host) return;
    var c = wcfg(), html = '', collectionHtml = ''; 
    if (c.next) {
      var n = nextPrayerAt();
      if (n) {
        html += '<div class="widget v47-w v47-next" onclick="openModule(\'prayer\')"><div class="v47-next-l"><small>СЛЕДУЮЩИЙ НАМАЗ</small><b>' + n.name + '</b><span>' + n.time + '</span></div><div class="v47-next-r"><strong>' + n.remaining + '</strong><small>осталось</small></div></div>';
      }
    }
    if (c.coll) {
      var own = ownedCards(), pick = selectedCards(own,c);
      collectionHtml = '<div class="widget v47-w v47-coll"><div class="v47-coll-h" onclick="openModule(\'collection\')"><small>МОЯ КОЛЛЕКЦИЯ</small><span>' + own.length + ' ' + ({one:'карта',few:'карты',many:'карт'}[new Intl.PluralRules('ru').select(own.length)]||'карт') + ' ›</span></div><div class="v47-coll-row">' +
        (pick.length ? pick.map(function(card){return '<button type="button" class="v47-cabinet-open" data-widget-card="'+esc(card.id)+'" aria-label="Рассмотреть: '+esc(card.name || 'Карточка')+'">'+cardMini(card)+'</button>';}).join('') : '<p class="v47-empty">' + (own.length ? 'Выберите карточки для витрины' : 'Откройте первую карточку в сундуке') + '</p>') +
        '</div><button type="button" class="v47-pick" onclick="openCardWidgetPicker()">Выбрать карточки</button></div>';
    }
    // Prayer countdown updates must not replace the collection's loaded images.
    var next = host.querySelector('.v47-next'), coll = host.querySelector('.v47-coll');
    if (next && html) next.outerHTML = html; else if (next) next.remove(); else if (html) host.insertAdjacentHTML('afterbegin',html);
    if (host._collectionMarkup !== collectionHtml || (!coll && collectionHtml)) {
      if (coll && collectionHtml) coll.outerHTML = collectionHtml; else if (coll) coll.remove(); else if (collectionHtml) host.insertAdjacentHTML('beforeend',collectionHtml);
      host._collectionMarkup = collectionHtml;
    }
    if (!host._cabinetClick) {
      host._cabinetClick = true;
      host.addEventListener('click',function(e){var button=e.target.closest('[data-widget-card]');if(!button)return;var id=button.dataset.widgetCard;if(ownedCards().some(function(card){return card.id===id;}))window.showChestCardDetail?.(id,{collectionCarousel:true});});
    }
  }
  window.renderV47Widgets = renderWidgets;

  /* ---------- листы настроек ---------- */
  function sheet(id, title, body) {
    var old = $(id); if (old) old.remove();
    var el = document.createElement('section');
    el.id = id; el.className = 'premium-tools-overlay v47-sheet-wrap'; el.setAttribute('role', 'dialog');
    el.innerHTML = '<div class="premium-tools-sheet v47-sheet"><header><button type="button" class="premium-tools-back" data-close>‹ Назад</button><h2>' + esc(title) + '</h2><span></span></header>' + body + '</div>';
    el.addEventListener('click', function (e) { if (e.target === el || e.target.closest('[data-close]')) el.remove(); });
    document.body.appendChild(el); return el;
  }
  window.openGlassSettings = function () {
    var el = sheet('v47GlassSheet', 'Оформление и виджеты',
      '<p class="v47-note">Настройте оформление и дополнительные виджеты. Следующий намаз всегда остаётся сверху.</p>' +
      '<h3 class="v47-h">Оформление</h3><div class="v47-group"><label class="v47-row"><span>Стеклянное оформление<small>Liquid Glass · можно отключить</small></span><input type="checkbox" id="kunLiquidGlassToggle" ' + (window.kunLiquidGlassEnabled && window.kunLiquidGlassEnabled() ? 'checked' : '') + '></label><label class="v47-row"><span>Тактильный отклик<small>Короткий сигнал при нажатии и открытии награды</small></span><input type="checkbox" id="kunHaptics98Toggle" ' + (window.kunHaptics98Enabled?.() !== false ? 'checked' : '') + '></label></div>' +
      '<h3 class="v47-h">Виджеты на главном экране</h3><div class="v47-group">' +
      '<label class="v47-row"><span>Скрыть дополнительные виджеты<small>Следующий намаз остаётся сверху</small></span><input type="checkbox" id="hAll" ' + (hcfg().all ? 'checked' : '') + '></label>' +
      '<label class="v47-row"><span>Скрыть расписание намазов<small>Следующий намаз остаётся сверху</small></span><input type="checkbox" id="hPrayer" ' + (hcfg().prayer ? 'checked' : '') + '></label>' +
      '<label class="v47-row"><span>Скрыть «Мой день»</span><input type="checkbox" id="hDay" ' + (hcfg().day ? 'checked' : '') + '></label>' +
      '<label class="v47-row"><span>Скрыть уровень и опыт</span><input type="checkbox" id="hXp" ' + (hcfg().xp ? 'checked' : '') + '></label>' +
      '<label class="v47-row"><span>Скрыть обратный отсчёт<small>Название и время следующего намаза остаются сверху</small></span><input type="checkbox" id="hNext" ' + (hcfg().next ? 'checked' : '') + '></label>' +
      '<label class="v47-row"><span>Скрыть «Мою коллекцию»<small>Виджет с тремя карточками</small></span><input type="checkbox" id="hColl" ' + (hcfg().coll ? 'checked' : '') + '></label>' +
      '<button type="button" class="v47-btn" onclick="openCardWidgetPicker()">Выбрать 3 карточки для виджета</button></div>');
        $('kunLiquidGlassToggle').addEventListener('change',function(e){window.kunSetLiquidGlass?.(e.target.checked);});
        $('kunHaptics98Toggle').addEventListener('change',function(e){window.kunSetHaptics98?.(e.target.checked);});
        var hu = function () { lsSet(H_KEY, Object.assign(lsGet(H_KEY, {}), { all: $('hAll').checked, prayer: $('hPrayer').checked, day: $('hDay').checked, xp: $('hXp').checked, next: $('hNext').checked, coll: $('hColl').checked })); applyHide(); };
    ['hAll', 'hPrayer', 'hDay', 'hXp', 'hNext', 'hColl'].forEach(function (i) { $(i).addEventListener('change', hu); });
  };
  window.openCardWidgetPicker = function () {
    var own = ownedCards(), sel = selectedCards(own,wcfg()).map(function(c){return c.id;});
    var el = sheet('v47PickSheet', 'Карточки для виджета',
      '<p class="v47-note">Выберите до 3 карточек (открытых).</p><div class="v47-pick-grid" id="v47PickGrid"></div>');
    var draw = function () {
      $('v47PickGrid').innerHTML = own.length ? own.map(function (c) { return '<button type="button" class="v47-pick-item' + (sel.indexOf(c.id) >= 0 ? ' on' : '') + '" aria-pressed="' + (sel.indexOf(c.id) >= 0) + '" data-id="' + esc(c.id) + '">' + cardMini(c) + '</button>'; }).join('') : '<p class="v47-empty">У вас пока нет открытых карточек.</p>';
    };
    draw();
    el.addEventListener('click', function (e) {
      var b = e.target.closest('.v47-pick-item'); if (!b) return;
      var id = b.dataset.id, i = sel.indexOf(id); if(!ownedCards().some(function(c){return c.id===id;}))return;
      if (i >= 0) sel.splice(i, 1); else if (sel.length < 3) sel.push(id); else sel.shift(), sel.push(id);
      lsSet(W_KEY, Object.assign(wcfg(), { cards: sel })); draw(); renderWidgets();
    });
  };

  /* ================= Уведомления о намазе ================= */
  var N_KEY = 'kun_notif_v1';
  function ncfg() { return Object.assign({ on: false, lead: 10 }, lsGet(N_KEY, {})); }
  function notify(title, body) {
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted') return false;
      var opts = { body: body, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'kun-prayer' };
      if (navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then(function (r) { r.showNotification(title, opts); }).catch(function () { new Notification(title, opts); });
      else new Notification(title, opts);
      return true;
    } catch (e) { return false; }
  }
  function tick() {
    var c = ncfg(); if (window.kunAndroid || !c.on || window.kunPrayerPush?.enabled() || (typeof backgroundPrayerActive==='function'&&backgroundPrayerActive())) return;
    var now = Date.now(), fired = lsGet('kun_notif_fired', {});
    Object.keys(fired).forEach(function (k) {
      if (!(fired[k] > now - 864e5)) delete fired[k];
    });
    prayerEvents().forEach(function (p) {
      var t = p.at - c.lead * 6e4, id = p.key + p.at;
      if (now >= t && now < t + 90e3 && !fired[id]) {
        fired[id] = p.at;
        notify(c.lead ? 'Скоро намаз ' + p.name : 'Время намаза: ' + p.name, c.lead ? 'Через ' + c.lead + ' мин. Да примет Аллах!' : 'Пора вставать на намаз.');
      }
    });
    lsSet('kun_notif_fired', fired);
  }
  window.openNotifSettings = function () { if(window.KunAlerts){window.KunAlerts.open();return;}
    var c = ncfg(), perm = ('Notification' in window) ? Notification.permission : 'unsupported';
    var el = sheet('v47NotifSheet', 'Уведомления',
      '<div class="v47-group"><label class="v47-row"><span>На открытом экране<small id="nStat"></small></span><input type="checkbox" id="nOn" ' + (c.on ? 'checked' : '') + '></label>' +
      '<div class="v47-row"><span>За сколько напомнить</span><select id="nLead">' + [0, 5, 10, 15, 30].map(function (m) { return '<option value="' + m + '"' + (m === c.lead ? ' selected' : '') + '>' + (m ? 'за ' + m + ' мин' : 'в момент намаза') + '</option>'; }).join('') + '</select></div>' +
      '<button type="button" class="v47-btn" id="nTest">Отправить пробное уведомление</button></div>' +
      '<div class="v47-group" id="kpRow" hidden><button type="button" class="v47-btn" id="kpToggle">Включить фоновые напоминания</button><small id="kpStatus" role="status"></small><p>Проба на твоём устройстве. После включения действует семь дней, звук системный.</p></div>' +
      '<p class="v47-note">На iPhone для фоновых напоминаний открой веб-приложение с экрана «Домой».</p>');
    var stat = function () { $('nStat').textContent = perm === 'unsupported' ? 'Не поддерживается этим браузером' : perm === 'denied' ? 'Запрещено в настройках iOS' : perm === 'granted' ? 'Разрешено' : 'Нужно разрешение'; };
    stat();
    $('nOn').addEventListener('change', function () {
      var on = this.checked, self = this;
      var save = function () { lsSet(N_KEY, Object.assign(ncfg(), { on: on })); };
      if (on && 'Notification' in window && Notification.permission !== 'granted') {
        Notification.requestPermission().then(function (p) { perm = p; stat(); if (p !== 'granted') { self.checked = false; on = false; } save(); });
      } else save();
    });
    window.kunPrayerPush?.bind(el, function () { return +$('nLead').value; });
    $('nLead').addEventListener('change', async function () {
      var before = ncfg().lead, desired = +this.value; this.disabled = true;
      try {
        if (window.kunPrayerPush && !await window.kunPrayerPush.change(desired)) { this.value = before; return; }
        lsSet(N_KEY, Object.assign(ncfg(), { lead: desired }));
      } finally { this.disabled = false; }
    });
    $('nTest').addEventListener('click', function () {
      var go = function () { if (!notify('Kunmusliman', 'Уведомления работают ✓') && typeof showNotification === 'function') showNotification('Сначала разрешите уведомления'); };
      if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().then(function (p) { perm = p; stat(); go(); }); else go();
    });
  };

  function init() {
    applyGlass(); renderWidgets();
    window.addEventListener('kun:entry-ready',function(){ $('v47PickSheet')?.remove(); var host=$('v47Widgets');if(host){host._collectionMarkup=null;host.querySelector('.v47-coll')?.remove();}renderWidgets(); });
    document.addEventListener('kunmusliman:prayer-times', function () { renderWidgets(); tick(); });
    setInterval(function () { renderWidgets(); tick(); }, 20000);
    setTimeout(renderWidgets, 1500); setTimeout(renderWidgets, 5000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { renderWidgets(); tick(); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
