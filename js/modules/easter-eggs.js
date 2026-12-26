// ========== 15 ПАСХАЛОК — СЕКРЕТНЫЕ КАРТОЧКИ ==========
// Получаются за скрытые достижения, не за сундук

window.EASTER_EGG_CARDS = [
  { id: 'ee_midnight',    arabic: 'مُنَاجَاة',      name: 'Мунаджат',        title: 'Ночное обращение',       rarity: 'legendary', story: 'Ты зашёл в полночь — время, когда Аллах нисходит к ближнему небу. «Кто встанет ночью?» — спрашивает Он.', condition: 'login_midnight' },
  { id: 'ee_fajr',        arabic: 'فَجْر',          name: 'Фаджр',           title: 'Рассвет',                rarity: 'legendary', story: 'Ты зашёл на рассвете — между 4:00 и 5:30. Именно в это время ангелы свидетельствуют.', condition: 'login_fajr' },
  { id: 'ee_friday13',    arabic: 'يَوْم مُبَارَك', name: 'День благодати',  title: 'Пятница 13-го',          rarity: 'epic', story: 'Пятница 13-го в Исламе — не суеверие, а благословенный день. Ты зашёл в этот уникальный день.', condition: 'friday_13' },
  { id: 'ee_ramadan',     arabic: 'رَمَضَان',       name: 'Рамадан',         title: 'Священный месяц',        rarity: 'mythic', story: 'Ты открыл приложение в месяц Рамадан — месяц милости, прощения и освобождения от Огня.', condition: 'ramadan_login' },
  { id: 'ee_streak7',     arabic: 'مُوَاظَبَة',     name: 'Мувазаба',        title: 'Постоянство',            rarity: 'rare', story: 'Неделя без перерыва! Постоянство — любимое деяние перед Аллахом, пусть даже малое.', condition: 'streak_7' },
  { id: 'ee_streak30',    arabic: 'اِسْتِقَامَة',   name: 'Истикама',        title: 'Стойкость',              rarity: 'legendary', story: '30 дней подряд! «Скажи: Господь мой — Аллах, а затем будь стоек» (41:30).', condition: 'streak_30' },
  { id: 'ee_1000zikr',    arabic: 'ذَاكِر',         name: 'Закир',           title: 'Поминающий',             rarity: 'epic', story: '1000 зикров! Ты из тех, «кто поминает Аллаха часто» (33:35).', condition: 'zikr_1000' },
  { id: 'ee_quiz20',      arabic: 'عَالِم',          name: 'Алим',            title: 'Знающий',                rarity: 'epic', story: '20 правильных ответов подряд! Знание — свет, освещающий путь.', condition: 'quiz_streak_20' },
  { id: 'ee_allnames',    arabic: 'حَافِظ',          name: 'Хафиз',           title: 'Хранитель имён',         rarity: 'mythic', story: 'Все 99 Прекрасных Имён Аллаха выучены! «Кто выучит их — войдёт в Рай» (хадис).', condition: 'all_99_names' },
  { id: 'ee_quran114',    arabic: 'خَاتِم',          name: 'Хатим',           title: 'Завершивший',            rarity: 'mythic', story: 'Хатм Корана завершён! 114 сур, от Аль-Фатихи до Ан-Нас.', condition: 'khatm_complete' },
  { id: 'ee_100days',     arabic: 'مُجَاهِد',       name: 'Муджахид',        title: '100 дней',               rarity: 'legendary', story: '100 дней с приложением. Усердие на пути Аллаха — величайший джихад.', condition: 'streak_100' },
  { id: 'ee_newyear',     arabic: 'هِجْرَة',        name: 'Хиджра',          title: 'Исламский новый год',    rarity: 'epic', story: 'Ты зашёл в 1-й Мухаррам — начало нового исламского года. Хиджра Пророка ﷺ — начало эры.', condition: 'muharram_1' },
  { id: 'ee_collector',   arabic: 'جَامِع',          name: 'Джами',           title: 'Собиратель',             rarity: 'legendary', story: 'Собрано 50 разных карт из сундуков! Ты — истинный коллекционер.', condition: 'all_chest_cards' },
  { id: 'ee_firstday',    arabic: 'بِدَايَة',       name: 'Бидая',           title: 'Начало пути',            rarity: 'rare', story: 'Первый день в приложении. Каждое путешествие начинается с первого шага. Пусть Аллах благословит твой путь.', condition: 'first_day' },
  { id: 'ee_tasbih1000',  arabic: 'سَبِّح',          name: 'Саббих',          title: 'Славь!',                 rarity: 'epic', story: '1000 тасбихов! «Субхана Ллах» — 1000 раз. Деревья Рая растут от твоих слов.', condition: 'tasbih_1000' }
];


if (window.kunVerifiedCard) window.EASTER_EGG_CARDS = window.EASTER_EGG_CARDS.map(window.kunVerifiedCard);
// Секретные карты также входят в общий каталог коллекции.
if (typeof ALL_CARDS !== 'undefined') {
  window.EASTER_EGG_CARDS.forEach(function(egg){
    if (!ALL_CARDS.some(function(c){return c.id===egg.id;})) ALL_CARDS.push({id:egg.id,name:egg.name,title:egg.title,emoji:'🥚',arabic:egg.arabic,story:egg.story,type:'rare',rarity:egg.rarity});
  });
}

// New stars only; preserve cards and original unlock conditions.
const EASTER_STAR_REWARDS = Object.freeze({
  ee_midnight:15, ee_fajr:15, ee_friday13:25, ee_ramadan:25, ee_streak7:30,
  ee_streak30:80, ee_1000zikr:25, ee_quiz20:20, ee_allnames:100, ee_quran114:150,
  ee_100days:150, ee_newyear:25, ee_collector:100, ee_firstday:0, ee_tasbih1000:20
});
// Проверка условий пасхалок
window.checkEasterEggs = function() {
  if(window.kunWalletLegacyMutationAllowed?.()===false)return false;
  if (!window.userData) return;
  if (!window.userData.easterEggs) window.userData.easterEggs = {};

  var now = new Date();
  var hour = now.getHours();
  var day = now.getDay(); // 0=вс, 5=пт
  var date = now.getDate();
  var hijri = window.kunHijriDate?.(now);

  window.EASTER_EGG_CARDS.forEach(function(egg) {
    if (window.userData.easterEggs[egg.id]) return; // уже получена

    var unlocked = false;

    switch (egg.condition) {
      case 'login_midnight':
        unlocked = (hour === 0);
        break;
      case 'login_fajr':
        unlocked = (hour === 4 || (hour === 5 && now.getMinutes() <= 30));
        break;
      case 'friday_13':
        unlocked = (day === 5 && date === 13);
        break;
      case 'ramadan_login':
        unlocked = hijri?.m === 9;
        break;
      case 'streak_7':
        unlocked = (window.userData.streakData && window.userData.streakData.streak >= 7);
        break;
      case 'streak_30':
        unlocked = (window.userData.streakData && window.userData.streakData.streak >= 30);
        break;
      case 'streak_100':
        unlocked = (window.userData.streakData && window.userData.streakData.streak >= 100);
        break;
      case 'zikr_1000': {
        var counters = window.userData.zikrCounters || {};
        var total = 0;
        for (var k in counters) total += parseInt(counters[k] || 0);
        unlocked = Math.max(total, Number(window.userData.totalZikrOverall)||0) >= 1000;
        break;
      }
      case 'quiz_streak_20':
        unlocked = (window.userData.quizStreak >= 20);
        break;
      case 'all_99_names':
        unlocked = Array.isArray(window.userData.namesLearned) &&
          new Set(window.userData.namesLearned.map(Number).filter(n => Number.isInteger(n) && n >= 1 && n <= 99)).size === 99;
        break;
      case 'khatm_complete':
        unlocked = (Number((window.userData.khatm||{}).completedKhatms || window.userData.khatmCompleted || 0) > 0);
        break;
      case 'muharram_1':
        unlocked = hijri?.m === 1 && hijri.d === 1;
        break;
      case 'all_chest_cards':
        unlocked = window.ownedChestCardCount?.() >= 50;
        break;
      case 'first_day':
        unlocked = false; // v60: подарок новичку отключён — новый пользователь начинает с 0 звёзд и без карточек
        break;
      case 'tasbih_1000':
        unlocked = Math.max(Number(localStorage.getItem('tasbih_count'))||0, Number(window.userData.tasbihTotal)||0) >= 1000;
        break;
    }

    if (unlocked) {
      const ownedVisual=typeof collectionOwnedCardIds==='function'&&collectionOwnedCardIds().has(egg.id);
      window.userData.easterEggs[egg.id] = Date.now();
      if (typeof window.unlockCardIfNotHave === 'function') window.unlockCardIfNotHave(egg.id);
      if (typeof window.awardStars === 'function') window.awardStars(EASTER_STAR_REWARDS[egg.id] || 0, 'Секретная карта: '+egg.name, 'easter-egg:'+egg.id);
      if (typeof window.saveData === 'function') window.saveData(); else if (typeof window.saveUserData === 'function') window.saveUserData();
      showEasterEggPopup(egg);
      if(!ownedVisual)window.kunMythicGrant?.(egg.id);
    }
  });
};

function showEasterEggPopup(egg) {
  egg = window.kunVerifiedCard?.(egg) || egg;
  var rarityColor = {
    rare: '#5a8acf', epic: '#a878d8', legendary: '#88dcff', mythic: '#c060ff'
  };
  var color = rarityColor[egg.rarity] || '#f4d03f';

  var overlay = document.createElement('div');
  overlay.className='kun-easter-reveal';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.95);z-index:9999999;display:flex;align-items:center;justify-content:center;padding:20px;animation:fadeIn 0.3s;';
  overlay.innerHTML =
    '<div style="background:linear-gradient(180deg,#1a1020,#0a0410);border:2px solid ' + color + ';border-radius:20px;padding:28px 24px;max-width:320px;text-align:center;box-shadow:0 0 40px ' + color + '40;">' +
      '<div style="font-size:12px;letter-spacing:3px;color:' + color + ';margin-bottom:12px;">СЕКРЕТНАЯ КАРТА</div>' +
      '<div style="font-family:Amiri,serif;font-size:42px;color:#fff;direction:rtl;text-shadow:0 0 16px ' + color + ';margin-bottom:8px;">' + egg.arabic + '</div>' +
      '<div style="font-size:20px;font-weight:700;color:#fff;margin-bottom:4px;">' + egg.name + '</div>' +
      '<div style="font-size:13px;color:' + color + ';margin-bottom:16px;">' + egg.title + '</div>' +
      '<div style="font-size:13px;color:rgba(255,255,255,.8);line-height:1.6;margin-bottom:24px;">' + egg.story + '</div>' +
      (window.kunCardSourcesHTML?.(egg) || '') +
      '<button onclick="this.parentElement.parentElement.remove()" style="background:linear-gradient(180deg,' + color + ',' + color + '80);color:#fff;border:none;padding:12px 36px;border-radius:24px;font-size:14px;font-weight:600;cursor:pointer;">Забрать</button>' +
    '</div>';
  document.body.appendChild(overlay);
  overlay.onclick = function(e) { if (e.target === overlay) overlay.remove(); };
}

// Проверяем при загрузке и каждые 30 секунд
setTimeout(function() { window.checkEasterEggs(); }, 4000);
setInterval(function() { window.checkEasterEggs(); }, 30000);

console.log('🥚 Пасхалки загружены:', window.EASTER_EGG_CARDS.length, 'секретных карт');
