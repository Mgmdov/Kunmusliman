/* Kunmusliman v50: Групповой хатм — группа до 30 человек, страницы распределяются автоматически */
(function () {
  'use strict';
  var CANDS = ['khatm_rooms', 'khatm_groups'], COL = (function () { try { var c = localStorage.getItem('kun_gk_col'); return CANDS.indexOf(c) >= 0 ? c : CANDS[0]; } catch (e) { return CANDS[0]; } })(), TP = 604, MAXM = 30;
  var COLORS = ['#5dcaa5', '#d4a937', '#5a8acf', '#a878d8', '#e8825a', '#7F77DD', '#e24b4a', '#EF9F27'];
  var unsub = null, viewId = 0;
  function T(s) { return window.kunT ? window.kunT(s) : s; }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function db() { return window._db; }
  function me() { return window._currentUser; }
  function bridgeFixture(){if(window.KunGroupBridgeRuntime?.required?.())return window.KunGroupBridgeRuntime.current();return location.origin==='http://127.0.0.1:8789'&&window.kunGroupBridgeFixtureUI?.bridgeFixture===true?window.kunGroupBridgeFixtureUI:null;}
  function groupActor(g,accountUid){return bridgeFixture()?.bridgeProduction===true&&!g?.displayOnly?(typeof g?.viewerParticipantId==='string'&&/^p_[a-f0-9]{32}$/.test(g.viewerParticipantId)&&g.memberOrder?.includes(g.viewerParticipantId)?g.viewerParticipantId:null):accountUid;}
  function bridgeCanBrowse(m=bridgeFixture()){return !!m?.active()&&(typeof m.canBrowse==='function'?m.canBrowse():m.ready());}
  function protectedGroup(){return !!bridgeFixture()||window.KunGroupBridgeRuntime?.required?.()===true||window.kunWalletLegacyMutationAllowed?.()===false;}
  function managed(){var bridge=bridgeFixture();if(bridge)return bridge.active()?bridge:null;if(window.KunGroupBridgeRuntime?.required?.())return null;var m=window.kunWalletManagedGroup;return window.kunWalletLegacyMutationAllowed?.()===false&&m?.active()?m:null;}
  function loggedIn() { var u = me(); return !!(db() && u && !u.isAnonymous); }
  function leader(g) { return g.leader || g.creator; }
  function refFor(col, code) { return db().collection(col).doc(code); }
  function publicText(value,fallback='Мусульманин'){return window.kunPublicIdentityText ? window.kunPublicIdentityText(value,fallback) : fallback;}
  function profile() {
    var data = window.userData || {};
    return { name: publicText(data.nickname), avatar: publicText(data.avatar,'👤'), done: [] };
  }

  function setCol(c) { COL = c; try { localStorage.setItem('kun_gk_col', c); } catch (e) {} }
  function perm(e) { return !!e && (e.code === 'permission-denied' || /permission|insufficient/i.test(e.message || '')); }
  function friendly(e) {
    if (perm(e)) return 'Нет доступа к группе. Проверьте вход в аккаунт и права Firestore.';
    if (e && /unavailable|deadline-exceeded/.test(e.code)) return 'Нет связи с группой. Проверьте интернет и повторите попытку.';
    return (e && e.message) || 'Ошибка сети';
  }
  async function findCol(code) {
    var failed;
    for (var c of new Set([COL].concat(CANDS))) {
      try { if ((await refFor(c, code).get()).exists) return c; }
      catch (e) { failed = e; }
    }
    if (failed && !perm(failed)) throw failed;
    return null;
  }
  function toast(m) { if (typeof showNotification === 'function') showNotification(m); else alert(m); }

  /* ---------- распределение страниц ---------- */
  // Firestore не принимает вложенные массивы. Диапазон хранится как {from, to}.
  // Читаем и прежние пары границ из старых локальных данных.
  function distribute(order) {
    var n = order.length, page = 1, out = {};
    order.forEach(function (uid, i) {
      var size = Math.floor(TP / n) + (i < TP % n ? 1 : 0);
      out[uid] = [{ from: page, to: page + size - 1 }];
      page += size;
    });
    return out;
  }
  function validPage(p) { return Number.isInteger(p) && p >= 1 && p <= TP; }
  function list(value) { return Array.isArray(value) ? value : []; }
  function unique(pages) { return Array.from(new Set(list(pages).filter(validPage))).sort(function (a,b) { return a-b; }); }
  function toRanges(pages) {
    var ranges = [];
    unique(pages).forEach(function (p) {
      var prev = ranges[ranges.length - 1];
      if (prev && p === prev.to + 1) prev.to = p;
      else ranges.push({ from: p, to: p });
    });
    return ranges;
  }
  function expand(ranges) {
    var pages = [];
    list(ranges).forEach(function (r) {
      if (!r || typeof r !== 'object') return;
      var a = Array.isArray(r) ? r[0] : r.from, b = Array.isArray(r) ? r[1] : r.to;
      if (validPage(a) && validPage(b)) for (var p = a; p <= b; p++) pages.push(p);
    });
    return unique(pages);
  }
  function myPages(g, uid) { return expand((g.assign || {})[uid]); }
  function doneOf(g, uid) {
    var assigned = new Set(myPages(g, uid));
    return unique(list(((g.members || {})[uid] || {}).done).filter(p => assigned.has(p)));
  }
  function totalDone(g) {
    var all = new Set(list(g.archivedDone).filter(validPage));
    list(g.memberOrder).forEach(uid => doneOf(g, uid).forEach(p => all.add(p)));
    return all.size;
  }
  function progress(g) { var n = totalDone(g); return n === TP ? 100 : Math.floor(n * 100 / TP); }
  function nextPage(g, uid) { var done = new Set(doneOf(g, uid)); return myPages(g, uid).find(p => !done.has(p)); }
  function rangeText(rs) { return toRanges(expand(rs)).map(r => r.from === r.to ? r.from : r.from + '–' + r.to).join(', '); }
  function canMark(g, uid, p) {
    return g.status === 'active' && list(g.memberOrder).includes(uid) && validPage(p) &&
      myPages(g, uid).includes(p) && !doneOf(g, uid).includes(p) && !list(g.archivedDone).includes(p);
  }
  function leaveChanges(g, uid) {
    var rest = g.memberOrder.filter(u => u !== uid);
    var changes = { memberOrder: rest, members: Object.assign({}, g.members) };
    delete changes.members[uid];
    if (leader(g) === uid) changes.leader = rest[0] || null;
    if (g.status !== 'open') {
      // Сохранённые страницы не содержат персональных данных вышедшего.
      var archived = unique(list(g.archivedDone).concat(doneOf(g, uid)));
      var kept = new Set(archived), assign = {}, sizes = {};
      rest.forEach(function (u) {
        assign[u] = myPages(g, u);
        assign[u].forEach(p => kept.add(p));
        sizes[u] = assign[u].length;
      });
      // Раздаём только свободные страницы, не сдвигая прежние назначения.
      var free = [];
      for (var p = 1; p <= TP; p++) if (!kept.has(p)) free.push(p);
      if (rest.length) {
        free.forEach(function () {
          var u = rest.reduce((a, b) => sizes[b] < sizes[a] ? b : a);
          sizes[u]++;
        });
        var offset = 0;
        rest.forEach(function (u) {
          var n = sizes[u] - assign[u].length;
          assign[u] = toRanges(assign[u].concat(free.slice(offset, offset + n)));
          offset += n;
        });
      }
      changes.assign = assign;
      changes.archivedDone = archived;
    }
    if (!rest.length) changes.status = 'closed';
    return changes;
  }
  window.GroupKhatmMath = { distribute, toRanges, expand, totalDone, leaveChanges, canMark, progress };

  function gkIcon(name) {
    var shapes = {
      add:'<path d="M12 5v14M5 12h14"/>',
      key:'<circle cx="8" cy="15" r="4"/><path d="m11 12 8-8 2 2-2 2 2 2-3 3-2-2"/>',
      book:'<path d="M12 6.8C9.8 5.3 6.8 4.8 3.8 5.2v13.1c3-.4 6 .1 8.2 1.6 2.2-1.5 5.2-2 8.2-1.6V5.2c-3-.4-6 .1-8.2 1.6z"/><path d="M12 6.8v13"/>',
      check:'<path d="m5 12 4 4L19 6"/>',
      clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
      invite:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>',
      play:'<path d="m9 5 11 7-11 7z"/>',
      chevron:'<path d="m9 6 6 6-6 6"/>',
      star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2-4.5-4.4 6.2-.9z"/>',
      trash:'<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>',
      exit:'<path d="M11 5H5v14h6m3-12 5 5-5 5m5-5H9"/>',
      pages:'<path d="M12 4l8.5 4.5L12 13 3.5 8.5z"/><path d="M3.5 12.5L12 17l8.5-4.5M3.5 16.5L12 21l8.5-4.5"/>',
      people:'<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><circle cx="17" cy="9.5" r="2.4"/><path d="M16.5 14c2.6.1 4.5 1.8 4.5 4.5"/>',
      user:'<circle cx="12" cy="8" r="3"/><path d="M5 20v-1a7 7 0 0 1 14 0v1"/>'
    };
    return '<svg class="gk-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(shapes[name]||'')+'</svg>';
  }

  /* ---------- оболочка ---------- */
  function overlay() {
    var o = $('groupKhatmOverlay'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'groupKhatmOverlay'; o.className = 'fullscreen-overlay gk-wrap';
    o.innerHTML = '<div class="overlay-header"><i class="km-optics" aria-hidden="true"></i><button type="button" class="overlay-back-btn" id="gkBack" aria-label="Назад"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg></button><span class="overlay-title">Групповой хатм</span><span aria-hidden="true"></span></div><div class="gk-body" id="gkBody"></div>';
    if(managed())o.style.zIndex='2147483640';
    document.body.appendChild(o);
    $('gkBack').onclick = function () { if (unsub) { unsub(); unsub = null; } if (o.dataset.view === 'detail') showList(); else { viewId++; o.remove(); } };
    return o;
  }
  function body() { return $('gkBody'); }
  function setView(v) { viewId++; var o = $('groupKhatmOverlay'); if (o) o.dataset.view = v; }

  function needLogin() {
    body().innerHTML = '<div class="gk-empty"><div class="gk-empty-art">' + gkIcon('people') + '</div><h3>Нужен аккаунт</h3><p>Чтобы читать вместе, войдите по email — так друзья увидят ваш ник.</p><button class="gk-btn" id="gkLogin" onclick="document.getElementById(\'groupKhatmOverlay\').remove();openAuthModal&&openAuthModal()">' + gkIcon('user') + ' Войти</button></div>';
  }

  /* ---------- список групп ---------- */
  function showList() {
    setView('list'); if (unsub) { unsub(); unsub = null; }
    if (!loggedIn()) return needLogin();
    var el = body();
    if(bridgeFixture()?.hasPending()){el.innerHTML='<div class="gk-empty">Нужно подтвердить предыдущую операцию. Не отмечайте страницу повторно.</div><button class="gk-btn" id="gkRetry">Повторить синхронизацию</button>'; $('gkRetry').onclick=async()=>{if(await bridgeFixture().retry())showList();else toast(bridgeFixture()?.report()||'Не удалось подтвердить операцию');};return;}
    el.innerHTML = '<div class="gk-actions"><button class="gk-btn" id="gkNew">' + gkIcon('add') + ' Создать группу</button><button class="gk-btn gk-ghost" id="gkJoin">' + gkIcon('key') + ' Войти по коду</button></div><div id="gkList"><div class="gk-empty">Загрузка…</div></div>' +
      '<p class="gk-note">Создайте группу до 30 человек: приложение само разделит 604 страницы Корана между участниками. Прочитанные страницы отмечайте внутри группы. Личный прогресс сохраняется отдельно.</p>';
    const bridge=bridgeFixture();if(bridge&&!bridge.ready()){$('gkNew').disabled=true;$('gkNew').title='Новые группы пока недоступны; существующие группы сохранены.';const message=me()?.emailVerified===false?'Подтвердите электронную почту, чтобы создать новую группу. Ваши старые группы доступны для просмотра.':'Новые группы пока недоступны. Ваши старые группы доступны для просмотра.';$('gkList').insertAdjacentHTML('beforebegin','<p class="gk-note">'+esc(message)+'</p>');}
    $('gkNew').onclick = showCreate; $('gkJoin').onclick = function () { var c = prompt(T('Код группы:')); if (c) joinGroup(c.trim()); };
    var uid = me().uid, ticket = viewId;
    watchGroups();
    var errs = [];
    var m=managed();var load=m?m.list().then(rows=>{if(!rows)throw Error(m.report()||'Нужна синхронизация группы');return [rows.map(x=>Object.assign({},x.room,{code:x.code,_col:x.collection,_existing:!!x.existing,_route:x.route,_legacyShape:x.legacyShape,_progressVerified:x.progressVerified}))];}):Promise.all(CANDS.map(function (c) { return db().collection(c).where('memberOrder', 'array-contains', uid).get().then(function (sn) { var a = []; sn.forEach(function (d) { a.push(Object.assign({ code: d.id, _col: c }, d.data())); }); return a; }, function (e) { errs.push(e); return []; }); }));load.then(function (parts) {
      var gs = [].concat.apply([], parts).filter(function (g) { return g && g.members; });
      if (!gs.length && errs.length === CANDS.length) throw errs[0];
      if (ticket !== viewId || me()?.uid !== uid) return;
      var list = $('gkList'); if (!list) return;
      if (!gs.length) { list.innerHTML = (bridgeFixture()?.reviewRequired()?'<p class="gk-note">Некоторые старые группы требуют проверки.</p>':'')+'<div class="gk-empty"><div class="gk-empty-art">' + gkIcon('book') + '</div><p>У вас пока нет групп.<br>Создайте свою или введите код друга.</p></div>'; return; }
      list.innerHTML = gs.map(function (g, i) {
        var pct = progress(g), n = (g.memberOrder || []).length;
        var st = g._existing ? gkIcon('info') + (g._progressVerified===true?' Защищённая группа · просмотр':' Старый хатм · только просмотр') : g.status === 'done' ? (pct === 100 ? gkIcon('check') + ' Завершён' : gkIcon('clock') + ' Проверка завершения') : g.status === 'open' ? gkIcon('clock') + ' Набор · ' + n + '/' + (g.maxMembers || MAXM) : gkIcon('book') + ' Идёт · ' + pct + '%';
        return '<button class="gk-card" data-i="' + i + '"><div><b>' + esc(publicText(g.name,'Хатм')) + '</b><small>' + st + '</small></div><span>' + gkIcon('chevron') + '</span></button>';
      }).join('');
      if(bridgeFixture()?.reviewRequired())list.insertAdjacentHTML('beforeend','<p class="gk-note">Некоторые старые группы требуют проверки; их данные сохранены.</p>');
      list.querySelectorAll('.gk-card').forEach(function (b) { b.onclick = function () { var g0 = gs[+b.dataset.i]; if(g0._existing&&bridgeFixture())showExistingGroup(g0._col,g0.code);else showGroup(g0.code, g0._col); }; });
    }).catch(function (e) { if (ticket !== viewId) return; var l = $('gkList'); if (l) l.innerHTML = '<div class="gk-empty">' + esc(friendly(e)) + '</div>'; });
  }
  async function showExistingGroup(collection,code){
    if(!$('groupKhatmOverlay'))overlay();setView('detail');if(unsub){unsub();unsub=null;}const ticket=viewId,uid=me()?.uid;body().innerHTML='<div class="gk-empty">Загрузка…</div>';
    try{const item=await bridgeFixture().existingSnapshot(collection,code);if(ticket!==viewId||uid!==me()?.uid||!body())return;const g=item.room,n=g.memberOrder.length;const display=!!g.displayOnly,rows=g.memberOrder.map(id=>{const m=g.members[id]||{},reported=display?(Number.isInteger(m.reportedPages)?m.reportedPages+' стр. (сохранённая отметка)':'Нет подтверждённого счётчика'):doneOf(g,id).length+' стр.';return '<div class="gk-row"><span class="gk-av">'+gkIcon('user')+'</span><div class="gk-rm"><b>'+esc(publicText(m.name,'Участник'))+'</b><small>'+esc(reported)+'</small></div></div>';}).join('');body().innerHTML='<div class="gk-card"><div><b>'+esc(publicText(g.name,'Хатм'))+'</b><small>'+esc(n+' участников · только просмотр')+'</small></div></div><p class="gk-note">'+(display?'Старые отметки сохранены. Распределение страниц ожидает проверки.':item.progressVerified?'Защищённые отметки сохранены. Изменения требуют защищённого режима.':'Сохранённые отметки ожидают защищённой синхронизации.')+'</p><div class="gk-list">'+rows+'</div><p class="gk-note">Ваши страницы и награды сохраняются.</p>'; }catch(e){if(ticket===viewId&&body())body().innerHTML='<div class="gk-empty">Группа недоступна для просмотра. Повторите синхронизацию.</div>';}
  }
  // Не смешиваем назначения разных аккаунтов или коллекций с одинаковым кодом.
  var watching = null, stopWatching = [], active = new Map(), pending = new Map(), readerScope = null;
  function stopGroups() {
    stopWatching.forEach(stop => stop());
    stopWatching = []; watching = null; active.clear(); pending.clear();
    if (unsub) { unsub(); unsub = null; }
    viewId++;
    $('groupKhatmOverlay')?.remove();
    window.__gkReturn = false; readerScope = null;
  }
  function remember(col, code, g) {
    if(protectedGroup()&&!managed())return;
    var key = col + '/' + code;
    active.delete(key);
    if (!g || !loggedIn() || !g.memberOrder?.includes(groupActor(g,me().uid))||managed()&&g.managedVersion!==3) return;
    if (g.status === 'active') active.set(key, { col, code, g });
    if (!managed()&&g.status === 'done' && totalDone(g) === TP && doneOf(g, me().uid).length && typeof window.awardStars === 'function') {
      window.awardStars(20, 'Групповой хатм завершён', 'group:done:' + code);
    }
  }
  function watchGroups() {
    if(bridgeFixture())return;
    if(protectedGroup()&&!managed())return;
    if (!loggedIn() || watching === me().uid) return;
    if (watching) stopGroups();
    var uid = watching = me().uid;
    CANDS.forEach(function (col) {
      var query = db().collection(col).where('memberOrder', 'array-contains', uid);
      stopWatching.push(query.onSnapshot(function (snap) {
        if (watching !== uid || me()?.uid !== uid || protectedGroup()&&(!managed()||snap.metadata?.fromCache===true||snap.metadata?.hasPendingWrites===true)) return;
        snap.docChanges().forEach(change => remember(col, change.doc.id, change.type === 'removed' ? null : change.doc.data()));
      }, function (e) { if (!perm(e)) console.warn('Группы хатма', e.code); }));
    });
  }

  /* ---------- создание ---------- */
  function showCreate() {
    setView('create');
    body().innerHTML = '<div class="gk-form"><h3>Новая группа</h3>' +
      '<label>Название<input id="gkName" maxlength="40" placeholder="Например: Хатм друзей"></label>' +
      '<label>Участников (до ' + MAXM + '): <b id="gkNV">20</b><input id="gkN" type="range" min="2" max="' + MAXM + '" value="20"></label>' +
      '<label>Срок<select id="gkDays"><option value="7">7 дней</option><option value="10">10 дней</option><option value="30" selected>30 дней</option><option value="60">60 дней</option></select></label>' +
      '<p class="gk-note" id="gkHint"></p><button class="gk-btn" id="gkCreate">' + gkIcon('add') + ' Создать группу</button></div>';
    var hint = function () { var n = +$('gkN').value; $('gkNV').textContent = n; $('gkHint').textContent = 'Каждому участнику достанется примерно ' + Math.ceil(TP / n) + ' страниц.'; };
    $('gkN').oninput = hint; hint();
    $('gkCreate').onclick = function () {
      var name = publicText($('gkName').value,'Хатм'), n = +$('gkN').value, days = +$('gkDays').value, u = me();
      var btn = $('gkCreate');
      btn.disabled = true; btn.textContent = 'Создаю…';
      var members = { [u.uid]: profile() };
      var group = { name, creator: u.uid, maxMembers: n, days, status: 'open', memberOrder: [u.uid], members, assign: {}, created: Date.now() };
      createGroup(group).then(function (result) {
        if (me()?.uid !== u.uid) return;
        toast('Группа создана · код ' + result.code);
        showGroup(result.code, result.col);
      }).catch(function (e) { toast(friendly(e)); btn.disabled = false; btn.textContent = 'Создать группу'; });
    };
  }
  async function createGroup(group) {
    if(protectedGroup()){const m=managed(),r=await m?.create(group.name,group.days,group.maxMembers,profile());if(!r)throw Error(m?.report()||'Нужна синхронизация группы');return {code:r.code,col:r.collection};}
    for (var attempt = 0; attempt < 5; attempt++) {
      var code = String(Math.floor(100000 + Math.random() * 900000));
      if (await findCol(code)) continue;
      for (var col of new Set([COL].concat(CANDS))) {
        var ref = refFor(col, code);
        try {
          var created = await db().runTransaction(async function (tx) {
            if ((await tx.get(ref)).exists) return false;
            tx.set(ref, group);
            return true;
          });
          if (created) return { code, col };
          break;
        } catch (e) { if (!perm(e)) throw e; if (col !== COL) throw e; }
      }
    }
    throw Error('Не удалось выбрать свободный код. Повторите попытку.');
  }

  /* ---------- вход ---------- */
  async function joinGroup(code) {
    if(bridgeFixture()){const bridge=bridgeFixture();if(!bridgeCanBrowse(bridge)||!/^\d{6}$/.test(code)){toast('Введите шестизначный код группы или дождитесь синхронизации.');return false;}const route=await bridge.resolveInvite(code);if(!bridge.active())return false;if(!route){toast(bridge.report()==='lookup-rate-limited'?'Слишком много попыток. Попробуйте через минуту.':'Группа не найдена или недоступна');return false;}if(route.route==='legacy-read-only'||route.route==='managed'){if(route.access==='member'){await showExistingGroup(route.collection,code);return false;}toast('Для этой группы нужен защищённый режим аккаунта.');return false;}if(route.closedByArchive){toast('Группа закрыта');return false;}if(route.access==='member'){if(!$('groupKhatmOverlay'))overlay();showGroup(code,'khatm_rooms');return true;}if(!bridge.ready()){toast('Создание и вступление в новые группы пока недоступны.');return false;}const r=await bridge.joinResolved(route,profile());if(!r?.room||!bridge.active()){toast(bridge.report()||'Группа недоступна');return false;}if(!$('groupKhatmOverlay'))overlay();showGroup(code,'khatm_rooms');if(r.room.status==='open'&&r.room.memberOrder.length===r.room.maxMembers)await bridge.start('khatm_rooms',code,true);return true;}
    if(protectedGroup()){const m=managed();if(!m?.ready()||!/^\d{6}$/.test(code))return false;try{for(const col of CANDS){let g;try{g=await m.read(col,code);}catch(e){if(perm(e))continue;throw e;}if(!g)continue;if(g.memberOrder.includes(me().uid)){if(!$('groupKhatmOverlay'))overlay();showGroup(code,col);return true;}const r=await m.join(col,code,profile());if(!r)throw Error(m.report()||'Группа недоступна');if(!m.active())return false;if(!$('groupKhatmOverlay'))overlay();watchGroups();showGroup(code,col);if(r.room?.status==='open'&&r.room.memberOrder.length===r.room.maxMembers)await m.start(col,code,true);return true;}toast('Группа не найдена');}catch(e){toast(friendly(e));}return false;}
    if (!loggedIn()) return toast('Сначала войдите в аккаунт');
    if (!/^\d{6}$/.test(code)) return toast('Введите шестизначный код группы');
    var u = me();
    try {
      var col = await findCol(code);
      if (!col) return toast('Группа не найдена');
      var ref = refFor(col, code);
      var full = await db().runTransaction(async function (tx) {
        var g = (await tx.get(ref)).data();
        if (!g || !g.memberOrder) throw Error('Группа не найдена');
        var order = g.memberOrder, limit = g.maxMembers || MAXM;
        if (order.includes(u.uid)) return g.status === 'open' && order.length >= limit;
        if (g.status !== 'open') throw Error('Хатм уже начался — набор закрыт');
        if (order.length >= limit) throw Error('Группа заполнена');
        tx.update(ref, { memberOrder: firebase.firestore.FieldValue.arrayUnion(u.uid), ['members.' + u.uid]: profile() });
        return order.length + 1 >= limit;
      });
      if (me()?.uid !== u.uid) return;
      if (!$('groupKhatmOverlay')) overlay();
      watchGroups();
      showGroup(code, col);
      if (full) await startGroup(code, col, true);
    } catch (e) { toast(friendly(e)); }
  }
  window.joinGroupKhatm = joinGroup;

  async function startGroup(code, col, auto) {
    if(protectedGroup()){const m=managed(),r=await m?.start(col,code,auto);if(!r)throw Error(m?.report()||'Нужна синхронизация группы');return true;}
    var uid = me().uid, ref = refFor(col, code);
    return db().runTransaction(async function (tx) {
      var g = (await tx.get(ref)).data();
      if (!g || g.status !== 'open' || !g.memberOrder.includes(uid)) return;
      var n = g.memberOrder.length;
      if (n < 2 || n > MAXM || n > g.maxMembers) return;
      if (auto ? n < g.maxMembers : uid !== leader(g)) return;
      tx.update(ref, { status: 'active', assign: distribute(g.memberOrder), startedAt: Date.now(),
        deadline: new Date(Date.now() + (g.days || 30) * 864e5).toISOString() });
    });
  }
  function showGroup(code, col) {
    if (!body()) return;
    setCol(col);
    setView('detail');
    if (unsub) unsub();
    var ticket = viewId, uid = me().uid;
    body().innerHTML = '<div class="gk-empty">Загрузка…</div>';
    const bridge=bridgeFixture(),ref=bridge?null:refFor(col,code),subscribe=bridge?fn=>bridge.subscribe(col,code,fn,err):managed()?fn=>ref.onSnapshot({includeMetadataChanges:true},fn,err):fn=>ref.onSnapshot(fn,err);
    function err(e){if(ticket===viewId&&body())body().innerHTML='<div class="gk-empty">'+esc(friendly(e))+'</div>';}
    unsub = subscribe(function (d) {
      if (ticket !== viewId || !body() || me()?.uid !== uid || protectedGroup()&&(!managed()||d.metadata?.fromCache===true||d.metadata?.hasPendingWrites===true)) return;
      var g = d.data();
      if(managed()&&g?.managedVersion!==3){body().innerHTML='<div class="gk-empty">Группа ожидает защищённой синхронизации.</div>';return;}
      if(managed()&&g?.memberOrder?.includes(groupActor(g,uid)))managed().select(col,code,g);
      remember(col, code, g);
      if (!g?.memberOrder?.includes(groupActor(g,uid))) { showList(); return; }
      renderGroup(Object.assign({}, g, { code, _col: col }));
    });
  }
  function ring(pct) { var c = 264, off = Math.round(c - pct / 100 * c); return '<svg viewBox="0 0 100 100" class="gk-ring"><circle cx="50" cy="50" r="42" fill="none" stroke="rgba(128,128,128,.18)" stroke-width="8"/><circle cx="50" cy="50" r="42" fill="none" stroke="url(#gkg)" stroke-width="8" stroke-linecap="round" stroke-dasharray="' + c + '" stroke-dashoffset="' + off + '" transform="rotate(-90 50 50)"/><defs><linearGradient id="gkg"><stop offset="0" stop-color="#f4dc93"/><stop offset="1" stop-color="#5dcaa5"/></linearGradient></defs><text x="50" y="55" text-anchor="middle" font-size="20" font-weight="700" fill="currentColor">' + pct + '%</text></svg>'; }

  function renderGroup(g) {
    var b = body(); if (!b) return;
    var viewerUid = me().uid, uid = groupActor(g,viewerUid), order = g.memberOrder || [], isAdmin = leader(g) === uid, n = order.length;
    var done = totalDone(g), pct = progress(g);
    var left = Math.max(0, Math.ceil((new Date(g.deadline) - Date.now()) / 864e5));
    var h = '<div class="gk-hero"><div class="gk-hero-t"><b>' + esc(publicText(g.name,'Хатм')) + '</b><small>Код: <span class="gk-code">' + esc(g.code) + '</span></small><small>' + n + '/' + (g.maxMembers || MAXM) + ' участников' + (g.status === 'active' ? ' · осталось ' + left + ' дн' : '') + '</small></div>' + ring(pct) + '</div>';
    if(managed()&&g.status==='done')h+='<div class="gk-actions"><button class="gk-btn" id="gkReward">' + gkIcon('check') + (bridgeFixture()?.bridgeProduction?' Проверить завершение':' Проверить награду группы') + '</button></div>';
    if (g.status !== 'open') h += '<div class="gk-note">Прочитано ' + done + ' из 604 стр.' + (g.archivedDone?.length ? ' · из них до выхода участников ' + g.archivedDone.length : '') + '</div>';
    if (g.status === 'done') h += done === TP ? '<div class="gk-banner">' + gkIcon('check') + '<span>Хатм завершён всей группой! Да примет Аллах.</span></div>' : '<div class="gk-note">Завершение Хатма не подтверждено: не все страницы учтены.</div>';
    if (g.status === 'open') {
      h += '<div class="gk-banner">' + gkIcon('clock') + '<span>Идёт набор. При заполнении группы хатм начнётся автоматически. Организатор может начать раньше, если есть хотя бы двое. Сейчас на каждого пришлось бы ~' + Math.ceil(TP / Math.max(1, n)) + ' стр.</span></div>';
    }
    if (g.status === 'active' || g.status === 'done') {
      var mine = myPages(g, uid), md = doneOf(g, uid), np = nextPage(g, uid);
      h += '<div class="gk-mine"><div><small>' + gkIcon('pages') + ' Мои страницы</small><b>' + (rangeText((g.assign || {})[uid]) || '—') + '</b></div><div class="gk-mine-r"><b>' + md.length + '/' + mine.length + '</b><small>Прочитано</small></div></div>';
      if (np && g.status === 'active') h += '<div class="gk-actions"><button class="gk-btn" id="gkRead">' + gkIcon('book') + ' Читать стр. ' + np + '</button><button class="gk-btn gk-ghost" id="gkMark">' + gkIcon('check') + ' Отметить стр. ' + np + '</button></div>';
      else if (mine.length) h += '<div class="gk-banner">' + gkIcon('check') + '<span>Вы прочитали все свои страницы. Ма ша Аллах!</span></div>';
    }
    h += '<h4 class="gk-h">' + gkIcon('people') + ' Участники</h4>';
    var rows = order.map(function (u, i) { var m = (g.members || {})[u] || {}; var tot = myPages(g, u).length, dn = doneOf(g, u).length; return { u: u, i: i, m: m, tot: tot, dn: dn }; });
    rows.sort(function (a, b2) { return b2.dn - a.dn; });
    rows.forEach(function (r, k) {
      var me2 = r.u === uid, col = COLORS[r.i % COLORS.length], p = r.tot ? Math.floor(r.dn * 100 / r.tot) : 0;
      h += '<div class="gk-row' + (me2 ? ' me' : '') + '"><span class="gk-rank">' + (r.dn ? k + 1 : '·') + '</span><span class="gk-av">' + (window.kunAvatarHTML?window.kunAvatarHTML(r.m.avatar,29):(r.m.avatar?esc(publicText(r.m.avatar)):gkIcon('user'))) + '</span><div class="gk-rm"><b>' + esc(publicText(r.m.name)) + (me2 ? ' (вы)' : '') + (r.u === leader(g) ? ' ' + gkIcon('star') : '') + '</b><small>' + (r.tot ? 'стр. ' + rangeText(g.assign[r.u]) : 'ждёт начала') + '</small><i><u style="width:' + p + '%;background:' + col + '"></u></i></div><span class="gk-rc" style="color:' + col + '">' + r.dn + (r.tot ? '/' + r.tot : '') + '</span></div>';
    });
    h += '<div class="gk-actions" style="margin-top:16px">';
    if (g.status === 'open') h += '<button class="gk-btn gk-ghost" id="gkInv">' + gkIcon('invite') + ' Пригласить</button>';
    if (isAdmin && g.status === 'open') h += '<button class="gk-btn" id="gkStart"' + (n < 2 ? ' disabled' : '') + '>' + gkIcon('play') + ' Начать хатм</button>';
    h += '</div><div class="gk-actions">';
    if (g.creator === uid&&(!managed()||bridgeFixture())) h += '<button class="gk-btn gk-danger" id="gkDel">' + gkIcon('trash') + ' Удалить группу</button>';
    if (managed()||g.creator !== uid || n > 1) h += '<button class="gk-btn gk-danger" id="gkLeave">' + gkIcon('exit') + ' Выйти</button>';
    h += '</div>';
    b.innerHTML = h;
    var q = function (id, f) { var e = $(id); if (e) e.onclick = f; };
    q('gkRead', function () {
      var np2=nextPage(g,uid);if(!loggedIn()||me().uid!==viewerUid||!canMark(g,uid,np2)||typeof window.openGroupQuranPage!=='function')return;
      if(managed()&&!managed().select(g._col,g.code,g))return;
      readerScope=Object.freeze({uid:viewerUid,col:g._col,code:g.code});
      var o=$('groupKhatmOverlay');if(o)o.style.display='none';window.__gkReturn=true;
      if(!window.openGroupQuranPage(np2,readerScope))window.returnToGroupKhatm();
    });
    q('gkMark', function () { markPage(g._col, g.code, nextPage(g, uid)); });
    q('gkStart', function () { startGroup(g.code, g._col, false).catch(e => toast(friendly(e))); });
    q('gkInv', function () { invite(g); });
    q('gkReward',async function(){const m=managed();if(!m?.active())return;const r=await m.claimFor(g._col,g.code);if(m.active()){if(r?.pending)toast(bridgeFixture()?.bridgeProduction?'Хатм завершён и учтён. Начисление награды будет доступно позже.':'Хатм завершён. Награда сохранена и ожидает защищённой синхронизации аккаунта.');else toast(r?'Групповой хатм завершён · награда подтверждена':m.report()||'Награда уже получена или недоступна');}});
    q('gkDel', async function () {
      if(bridgeFixture()){const bridge=bridgeFixture(),singleton=g.status==='open'&&n===1;const message=singleton?'Закрыть пустую группу? Код будет закрыт.':'Удалить группу из своего списка? Для остальных участников хатм, страницы и награды сохранятся.';if(!confirm(message))return;const r=await bridge.archive(g._col,g.code);if(!bridge.active())return;if(r){toast(r.archiveKind==='closed-unstarted'?'Группа закрыта':'Группа скрыта из вашего списка');showList();}else toast(bridge.report()||'Не удалось удалить группу');return;}
      if (protectedGroup())return;
      if (confirm('Удалить группу для всех?')) refFor(g._col, g.code).delete().then(() => toast('Группа удалена')).catch(e => toast(friendly(e)));
    });
    q('gkLeave', function () {
      var msg = n === 1 ? 'Вы последний участник. Закрыть группу?' : 'Выйти из группы? Прочитанные страницы сохранятся, остальные перейдут участникам.';
      if (!confirm(msg)) return;
      var btn = $('gkLeave');
      btn.disabled = true;
      leave(bridgeFixture()?{path:g._col+'/'+g.code}:refFor(g._col, g.code), viewerUid).then(() => {toast('Вы вышли из группы');if(bridgeFixture()?.active()&&me()?.uid===viewerUid)showList();}).catch(e => { btn.disabled = false; toast(friendly(e)); });
    });
  }
  async function invite(g) {
    var url = location.origin + location.pathname + '?room=' + g.code, t = 'Присоединяйся к групповому хатму «' + publicText(g.name,'Хатм') + '»! Код: ' + g.code + '\n' + url;
    if (navigator.share) navigator.share({ title: 'Групповой хатм', text: t }).catch(function () {});
    else {
      try { await navigator.clipboard.writeText(t); toast('Приглашение скопировано'); }
      catch (e) { prompt('Скопируйте:', t); }
    }
  }
  // Legacy rules can reject stale assignments before Firestore retries the
  // transaction. Retry only after a confirmed change on the server, while the
  // same signed-in participant is still a member. Never retry a real denial.
  async function groupWrite(ref, uid, apply) {
    var sameUser = () => loggedIn() && me()?.uid === uid;
    var fingerprint = g => JSON.stringify([g?.status,g?.memberOrder,g?.assign,g?.members,g?.archivedDone,g?.leader,g?.completedAt]);
    for (var attempt=0; attempt<4; attempt++) {
      if (!sameUser()) throw Error('Аккаунт изменился');
      var previous;
      try {
        return await db().runTransaction(async function(tx) {
          if (!sameUser()) throw Error('Аккаунт изменился');
          var g=(await tx.get(ref)).data();
          if (!sameUser()) throw Error('Аккаунт изменился');
          previous=fingerprint(g);
          return apply(tx,g);
        });
      } catch(e) {
        if (attempt===3 || !sameUser() || e?.code!=='permission-denied' || previous===undefined) throw e;
        var snap=await ref.get({source:'server'}), fresh=snap.data();
        if (!sameUser() || snap.metadata?.fromCache || snap.metadata?.hasPendingWrites ||
          !Array.isArray(fresh?.memberOrder) || !fresh.memberOrder.includes(uid) || fingerprint(fresh)===previous) throw e;
      }
    }
  }
  async function leave(ref, uid) {
    if(protectedGroup()){const m=managed(),[col,key]=ref.path.split('/');if(uid!==me()?.uid||!m?.ready()||!await m.leave(col,key))throw Error(m?.report()||'Нужна синхронизация группы');active.delete(ref.path);return;}
    return leaveLegacyExisting(ref,uid);
  }
  async function leaveLegacyExisting(ref,uid) {
    if(!/^khatm_(rooms|groups)\/[^/]+$/.test(ref.path||''))throw Error('Группа недоступна');
    await groupWrite(ref, uid, function (tx,g) {
      if (!g?.memberOrder?.includes(uid)) return;
      // Точечно меняем только собственное членство. При конкурирующей
      // записи Firestore повторит расчёт диапазонов по свежим данным.
      var changes = leaveChanges(g, uid);
      delete changes.members;
      changes['members.' + uid] = firebase.firestore.FieldValue.delete();
      changes.memberOrder = firebase.firestore.FieldValue.arrayRemove(uid);
      tx.update(ref, changes);
    });
    if(me()?.uid===uid)active.delete(ref.path);
  }
  // Перед удалением своего аккаунта участник должен освободить свои назначения.
  window.leaveKhatmGroups = async function (uid) {
    const bridgeDeletion=window.KunGroupBridgeRuntime?.required?.()===true;
    if(protectedGroup()&&!bridgeDeletion)throw Error("Сначала необходимо безопасно передать страницы группы.");
    if (!loggedIn() || uid !== me().uid) return;
    if(bridgeDeletion){
      if(window.kunDeletingAccount!==true||window.kunWalletLegacyMutationAllowed?.()===false)throw Error('deletion-not-confirmed');
      const erased=await window.KunGroupBridgeRuntime.eraseSelf(uid);
      if(erased?.status!=='group-private-data-erased'||erased.accountAuthUnchanged!==true||!loggedIn()||me()?.uid!==uid)throw Error('Не удалось подтвердить удаление данных новых групп.');
    }
    var readable = 0;
    for (var col of CANDS) {
      var snap;
      try { snap = await db().collection(col).where('memberOrder', 'array-contains', uid).get({ source: 'server' }); }
      catch (e) { if (perm(e)) continue; throw e; }
      readable++;
      for (var doc of snap.docs) await (bridgeDeletion?leaveLegacyExisting(doc.ref,uid):leave(doc.ref,uid));
    }
    if (!readable && active.size) throw Error('Не удалось передать страницы группы.');
  };

  function markPage(col, code, page) {
    if(protectedGroup()){const m=managed();return m?.mark(col,code,[page]).then(r=>{if(r?.room&&m.active()){m.select(col,code,r.room);toast('Страница '+page+' подтверждена сервером');return true;}if(m?.active())toast(m.report()||'Страница не подтверждена');return false;})||Promise.resolve(false);}
    if (!loggedIn() || !validPage(page)) return Promise.resolve(false);
    var uid = me().uid, ref = refFor(col, code), key = [uid, col, code, page].join('/');
    if (pending.has(key)) return pending.get(key);
    var job = groupWrite(ref, uid, function (tx,g) {
      if (!g || !canMark(g, uid, page)) return false;
      var done = doneOf(g, uid).concat(page);
      var patch = { ['members.' + uid + '.done']: done };
      if (totalDone(g) === TP - 1) { patch.status = 'done'; patch.completedAt = Date.now(); }
      tx.update(ref, patch);
      return true;
    }).then(function (ok) {
      if (ok && me()?.uid === uid) toast('Страница ' + page + ' засчитана в группе');
      return ok;
    }).catch(function (e) { if(me()?.uid===uid)toast(friendly(e)); return false; }).finally(() => pending.delete(key));
    pending.set(key, job);
    return job;
  }
  function readerRoom(scope) {
    if(!scope||scope!==readerScope||!loggedIn()||scope.uid!==me().uid)return null;
    return active.get(scope.col+'/'+scope.code)||null;
  }
  window.groupKhatmReaderState = function(p,scope) {
    var item=readerRoom(scope);
    return {ready:!!item&&canMark(item.g,groupActor(item.g,scope.uid),p),done:!!item&&doneOf(item.g,groupActor(item.g,scope.uid)).includes(p)};
  };
  window.groupKhatmOnPage = function(p,scope) {
    var item=readerRoom(scope);
    if(!item||!canMark(item.g,groupActor(item.g,scope.uid),p))return Promise.resolve(false);
    return markPage(item.col,item.code,p);
  };
  window.groupKhatmNeedsPage = function(p,scope) {return window.groupKhatmReaderState(p,scope).ready;};
  function openGroupKhatm() { if(window.KunGroupBridgeRuntime?.required?.()&&!bridgeFixture()){window.KunGroupBridgeRuntime.open().then(ok=>{if(ok&&bridgeCanBrowse())openGroupKhatm();else toast('Групповой хатм ожидает защищённой синхронизации.');});return;}if(protectedGroup()&&!managed()?.ready()&&!bridgeCanBrowse()){if(bridgeFixture()?.active()&&bridgeFixture()?.hasPending()){overlay();showList();return;}if(!bridgeFixture()&&!window.KunGroupBridgeRuntime?.required?.()&&window.kunWalletManagedNavigation?.entry('group'))return;toast("Групповой хатм требует защищённой синхронизации.");return;}overlay(); showList(); }
  window.kunCloseManagedGroup=stopGroups;
  window.openGroupKhatm = openGroupKhatm;
  window.openCoopKhatm = openGroupKhatm;
  window.returnToGroupKhatm = function () {
    readerScope=null;
    if (!window.__gkReturn) return;
    window.__gkReturn = false;
    var o = $('groupKhatmOverlay');
    if (o) o.style.display = '';
  };
  var room = new URLSearchParams(location.search).get('room'), inviteOpening=false;
  async function ready() {
    if (!loggedIn()) return;
    if(protectedGroup()){
      if(!room||inviteOpening)return;
      const uid=me().uid;inviteOpening=true;
      try{
        if(window.KunGroupBridgeRuntime?.required?.()&&!bridgeFixture())await window.KunGroupBridgeRuntime.open();
        if(me()?.uid!==uid||!bridgeCanBrowse()||!room)return;
        const code=room;room=null;await joinGroup(code);
      }finally{inviteOpening=false;}
      return;
    }
    watchGroups();
    if (room) { var code = room; room = null; joinGroup(code); }
  }
  window.addEventListener('kun:entry-ready', ready);
  if (window._auth) window._auth.onAuthStateChanged(function (u) {
    if (watching && u?.uid !== watching) stopGroups();
  });
  setTimeout(ready, 4000);
})();
