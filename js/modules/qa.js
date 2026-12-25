// ========== ВОПРОСЫ И ОТВЕТЫ ==========

window.openQA = function() {
  if (document.getElementById('qaOverlay')) return;
  var previousFocus = document.activeElement;
  var overlay = document.createElement('dialog');
  overlay.id = 'qaOverlay';
  overlay.setAttribute('aria-labelledby', 'kunQaTitle');

  var qa = [
    { q: 'Как получить звёзды?', a: 'Звёзды начисляются за задания (3★ каждое), чтение, зикр, салават, полные азкары, правильные ответы, серию активности и достижения. Также доступны награды Сокровищницы и колеса Фатх. Регулярные начисления ограничены, разовые достижения и редкие награды считаются отдельно.' },
    { q: 'Как работает сундук?', a: '4 типа сундуков: Деревянный (50★), Серебряный (200★), Золотой (500★), Изумрудный (1200★). Чем дороже — тем выше шанс на редкую карту. Нажмите «Что внутри?» у сундука, чтобы увидеть точные шансы до покупки.' },
    { q: 'Какие бывают карты?', a: 'Обычная (серая), Редкая (синяя), Эпическая (фиолетовая), Легендарная (голубая, с 3D анимацией), Мифическая (фиолетовая, с голограммой). Мифическая «Зам-Зам» — самая редкая.' },
    { q: 'Как получить мифическую карту?', a: 'Способы: 1) Изумрудный сундук (15% шанс), 2) Золотой сундук (5%), 3) Серебряный (1%), 4) Серия 30 дней подряд, 5) Секретные условия (пасхалки).' },
    { q: 'Что такое колесо Фатх?', a: 'Колесо Фортуны с 8 секторами. Один бесплатный прокрут в день, затем до трёх платных по 60★. Бесплатный и платный режимы имеют разные, открыто показанные шансы. Призы: звёзды, сундук, карта или пусто.' },
    { q: 'Как работает серия входа?', a: 'Заходи каждый день подряд. День 1→50XP, День 3→сундук, День 5→3 прокрута колеса, День 7→редкая карта, День 15→легендарная, День 30→мифическая. Пропуск дня — серия сбрасывается.' },
    { q: 'Что дают ежедневные задания?', a: '3 задания каждый день: прочитать азкары, страницу Корана, 33 зикра. За каждое — 7★. Обновляются в полночь.' },
    { q: 'Что такое пасхалки?', a: 'Секретные карты, которые получаются за особые условия: зайти в полночь, на рассвете, набрать серию 7/30/100 дней, сделать 1000 зикров, 20 правильных ответов подряд в викторине, и другие тайные условия.' },
    { q: 'Как получить достижение за коллекцию?', a: 'Собирайте разные карточки из сундуков. За 10 карт начисляется 100 ★, за 20 — 200 ★, за 30 — 300 ★, за 50 — 500 ★. За все 65 карт вы получите 1000 ★ и мифическую карточку «Зам-Зам».' },
    { q: 'Как работает защита от накрутки?', a: 'Счётчики продолжают расти после дневного лимита наград. За зикр и салават можно получить до 8 ★ в день в каждой категории. За страницы Корана действует лимит 12 ★ в день с перерывом между наградами от 25 секунд.' },
    { q: 'Карточки Джума — как получить?', a: 'Карточки Джума даются по пятницам. Все 10 карт — легендарные с историями о пятнице. Нажми на карту чтобы прочитать историю.' },
    { q: 'Как работает тасбих?', a: 'Два режима: круглый счётчик и анимированные чётки. Звук бусин можно включить/выключить. Цели: 33, 99, 100. После 33 зикров засчитывается ежедневное задание.' },
    { q: 'Что означают карточки 99 Имён?', a: 'Золотые карточки с арабской каллиграфией. Получаются за изучение Имён Аллаха. Мильстоуны: 10, 20, 30, 40, 50, 60, 70, 75, 80, 90, 99 имён. Карточка «99 Имён» — мифическая.' }
  ];

  var html = '<header class="kun-qa-header">' +
    '<button type="button" class="kun-qa-back" autofocus><span aria-hidden="true">‹</span> Назад</button>' +
    '<h2 id="kunQaTitle">Вопросы и ответы</h2>' +
    '</header><div class="kun-qa-scroll"><div class="kun-qa-content">';

  qa.forEach(function(item, i) {
    html += '<div style="margin-bottom:12px;">' +
      '<details style="background:var(--card-bg,#fff);border-radius:12px;border:1px solid rgba(0,0,0,.08);overflow:hidden;">' +
        '<summary style="padding:14px 16px;font-size:14px;font-weight:500;cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;">' +
          item.q + '<span style="color:#888;font-size:18px;transition:transform .2s;">›</span>' +
        '</summary>' +
        '<div style="padding:0 16px 14px;font-size:13px;color:#666;line-height:1.6;">' + item.a + '</div>' +
      '</details>' +
    '</div>';
  });

  html += '</div></div>';
  overlay.innerHTML = html;
  var root = document.documentElement;
  var pageX = window.scrollX || 0, pageY = window.scrollY || 0;
  var lock = function () {
    root.style.setProperty('--kun-qa-top', -pageY + 'px');
    root.classList.add('kun-qa-open');
  };
  var unlock = function () {
    root.classList.remove('kun-qa-open');
    root.style.removeProperty('--kun-qa-top');
    window.scrollTo({left:pageX,top:pageY,behavior:'instant'});
  };
  var close = function () { if (overlay.open) overlay.close(); };
  overlay.querySelector('.kun-qa-back').addEventListener('click', close);
  overlay.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
  overlay.addEventListener('close', function () {
    overlay.remove();
    unlock();
    previousFocus?.focus?.({preventScroll:true});
  }, {once:true});

  var start = null;
  overlay.addEventListener('touchstart', function (e) {
    var p = e.touches.length === 1 && e.touches[0];
    start = p && !e.target.closest?.('button,a,input') ? {x:p.clientX,y:p.clientY} : null;
  }, {passive:true});
  overlay.addEventListener('touchcancel', function () { start = null; }, {passive:true});
  overlay.addEventListener('touchend', function (e) {
    var from = start, p = e.changedTouches[0]; start = null;
    if (!from || !p) return;
    var dir = document.documentElement.dir === 'rtl' ? -1 : 1;
    var dx = (p.clientX - from.x) * dir, dy = Math.abs(p.clientY - from.y);
    if (dx >= 75 && dx > 1.5 * dy) { e.stopPropagation(); close(); }
  }, {passive:true});
  document.body.appendChild(overlay);
  try {
    lock();
    overlay.showModal();
  } catch (error) {
    overlay.remove();
    unlock();
    throw error;
  }
};

console.log('❓ Q&A загружен');
