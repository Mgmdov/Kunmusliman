// ========== СЕРИИ ВХОДА + ЕЖЕДНЕВНЫЕ ЗАДАНИЯ + ДОСТИЖЕНИЯ СУНДУКА ==========

// ========== СЕРИИ ВХОДА ==========
// Экономика серии входа v2: каждый день — небольшая награда (растёт до 3 ★),
// на вехах — бонус звёзд + сундук / колесо / карта.
window.STREAK_BASE = function (day) { return Math.min(2 + Math.floor((Math.max(1, day) - 1) / 2), 3); };
window.STREAK_REWARDS = [
  { day: 3,   type: 'chest', amount: 1,  bonus: 5,   label: 'Деревянный сундук' },
  { day: 5,   type: 'wheel', amount: 3,  bonus: 0,   label: '3 прокрута колеса' },
  { day: 7,   type: 'card',  rarity: 'rare', bonus: 10, label: 'Редкая карта' },
  { day: 14,  type: 'stars', amount: 0,  bonus: 20,  label: 'Бонус 14 дней' },
  { day: 15,  type: 'card',  rarity: 'legendary', bonus: 0, label: 'Легендарная карта' },
  { day: 30,  type: 'card',  rarity: 'mythic', bonus: 50, label: 'Мифическая карта' },
  { day: 60,  type: 'stars', amount: 0,  bonus: 100, label: 'Бонус 60 дней' },
  { day: 100, type: 'stars', amount: 0,  bonus: 200, label: 'Бонус 100 дней' },
  { day: 365, type: 'stars', amount: 0,  bonus: 500, label: 'Год подряд!' }
];

function getStreakData() {
  if(window.kunWalletLegacyMutationAllowed?.()===false)return window.userData?.streakData||{streak:0,lastDate:"",claimedToday:false,tasksCompleted:{}};
  if (!window.userData) return { streak: 0, lastDate: '', claimedToday: false };
  if (!window.userData.streakData) {
    window.userData.streakData = { streak: 0, lastDate: '', claimedToday: false, tasksCompleted: {} };
  }
  return window.userData.streakData;
}

// Локальная дата (полночь по часам устройства), а не UTC
window.kunLocalDay = function (ts) {
  var d = new Date(ts === undefined ? Date.now() : ts);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};

function streakProfileReady() {
  if(window.kunWalletLegacyMutationAllowed?.()===false)return false;
  return !!window.__kunEntryReady && window.__kunEntryUid === window._currentUser?.uid && !!window.userData;
}

window.checkAndUpdateStreak = function() {
  if (!streakProfileReady()) return false;
  var data = getStreakData();
  var now = Date.now();
  // Защита от перевода часов назад.
  if (data.lastSeenTs && now < data.lastSeenTs - 3600000) return false;
  data.lastSeenTs = Math.max(now, data.lastSeenTs || 0);
  var today = window.kunLocalDay(now);
  // Считаем календарную дату, а не 24 часа назад (переход на летнее время).
  var [year, month, day] = today.split('-').map(Number);
  var yesterday = new Date(Date.UTC(year, month - 1, day - 1)).toISOString().slice(0, 10);

  if (data.lastDate && data.lastDate >= today) { updateStreakBadge(); return false; }
  data.streak = data.lastDate === yesterday ? Math.max(0, Number(data.streak) || 0) + 1 : 1;
  data.lastDate = today;
  data.claimedToday = false;
  data.rewardPaid = false;
  data.activityBase = window.kunActivityScore();
  data.tasksCompleted = {};
  if (typeof window.saveData === 'function') window.saveData();
  updateStreakBadge();

  var popupKey = 'streak_popup_' + (window._currentUser?.uid || 'guest') + '_' + today;
  try {
    if (localStorage.getItem(popupKey)) return true;
    localStorage.setItem(popupKey, '1');
  } catch (e) {}
  // Login is not a grant. A small queued message waits until the introduction
  // is closed; the existing day and payout rule remain intact.
  if (typeof window.kunQueueReward === 'function') window.kunQueueReward({notice:'День '+data.streak+' · награда после первого действия'});
  else showStreakReward(data.streak);
  return true;
};

// «Очки действий»: настоящая активность, а не просто открытие приложения
window.kunActivityScore = function () {
  var u = window.userData || {};
  return (u.totalZikrOverall || 0) + (u.totalSalawat || 0) + 20 * (u.quranPagesRewarded || 0) + 10 * (u.quizCorrectAnswers || 0);
};
// Вызывается когда есть признаки реального действия
window.kunMarkActivity = function () {
  if (!streakProfileReady()) return;
  var today = window.kunLocalDay();
  if (getStreakData().lastDate !== today) window.checkAndUpdateStreak();
  var d = getStreakData();
  if (d.rewardPaid || d.lastDate !== today || d.streak < 1) return;
  d.rewardPaid = true;
  window.kunRecordWeeklyActivity?.(today);
  // Старый профиль мог уже получить награду на другом устройстве.
  if (!d.rewardClaims?.[today] && !window.userData.starRewardClaims?.includes('streak:base:' + today)) {
    d.rewardClaims ||= {};
    d.rewardClaims[today] = d.streak;
    payStreakReward(d.streak, today);
  }
  if (typeof window.saveData === 'function') window.saveData();
};
setInterval(function () {
  try {
    if (!streakProfileReady()) return;
    var d = getStreakData();
    if (d.rewardPaid || d.lastDate !== window.kunLocalDay()) return;
    if (window.kunActivityScore() - (d.activityBase || 0) >= 33) window.kunMarkActivity();
  } catch (e) {}
}, 10000);

function payStreakReward(day, dateKey) {
  var milestone = window.STREAK_REWARDS.find(function(r) { return r.day === day; });
  var base = window.STREAK_BASE(day);
  if (typeof window.awardStars === 'function') window.awardStars(base, 'Серия входа · день ' + day, 'streak:base:' + dateKey);
  if (milestone) {
    if (milestone.bonus && typeof window.awardStars === 'function') window.awardStars(milestone.bonus, 'Веха серии · ' + day + ' дн', 'streak:bonus:' + day + ':' + dateKey);
    if (milestone.type !== 'stars') giveStreakReward(milestone, day, dateKey);
  }
}

function showStreakReward(day) {
  var milestone = window.STREAK_REWARDS.find(function(r) { return r.day === day; });
  var base = window.STREAK_BASE(day);
  var reward = { day: day, type: 'stars', amount: base, label: base + ' ★' + (milestone ? ' + ' + milestone.label + (milestone.bonus ? ' + ' + milestone.bonus + ' ★' : '') : '') };

  // Награда НЕ выдаётся за простой вход: нужно действие (страница, азкар, 33 зикра, ответ викторины)

  // Показываем popup
  var overlay = document.createElement('div');
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.9);z-index:999990;display:flex;align-items:center;justify-content:center;padding:20px;animation:fadeIn 0.3s;';
  overlay.innerHTML =
    '<div style="background:linear-gradient(180deg,#1a1408,#0a0804);border:2px solid #f4d03f;border-radius:20px;padding:28px 24px;max-width:320px;text-align:center;">' +
      '<div style="font-size:48px;margin-bottom:12px;">🔥</div>' +
      '<div style="color:#f4d03f;font-size:28px;font-weight:700;margin-bottom:4px;">День ' + day + '</div>' +
      '<div style="color:#c0a040;font-size:13px;margin-bottom:14px;">Серия входа</div>' +
      '<div style="display:flex;justify-content:center;gap:6px;margin-bottom:16px;">' + [1,2,3,4,5,6,7].map(function(i){ var cur=((day-1)%7)+1; var on=i<=cur; return '<div style="width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;' + (on ? 'background:linear-gradient(145deg,#f4dc93,#c9a04a);color:#2a1d03;' : 'background:rgba(255,255,255,.08);color:#8a7a50;') + (i===cur?'box-shadow:0 0 0 3px rgba(244,208,63,.35);':'') + '">' + (on && i<cur ? '✓' : i) + '</div>'; }).join('') + '</div>' +
      '<div style="background:rgba(244,208,63,0.1);border:1px solid rgba(244,208,63,0.3);border-radius:12px;padding:14px;margin-bottom:12px;">' +
        '<div style="color:#f4d03f;font-size:18px;font-weight:600;">🎁 ' + reward.label + '</div>' +
      '</div>' +
      '<div style="color:#c9b27a;font-size:12px;line-height:1.5;margin-bottom:10px;">Награда придёт после первого действия сегодня: прочитайте страницу Корана, азкар или 33 зикра.</div>' +
      '<div style="color:#888;font-size:11px;margin-bottom:16px;">' + getNextMilestone(day) + '</div>' +
      '<button onclick="this.parentElement.parentElement.remove()" style="background:linear-gradient(180deg,#d4a937,#8b6914);color:#1a1004;border:none;padding:12px 36px;border-radius:24px;font-size:14px;font-weight:600;cursor:pointer;">Понятно</button>' +
    '</div>';
  document.body.appendChild(overlay);
  overlay.onclick = function(e) { if (e.target === overlay) overlay.remove(); };
}

function getNextMilestone(currentDay) {
  var milestones = [3, 5, 7, 14, 15, 30, 60, 100, 365];
  for (var i = 0; i < milestones.length; i++) {
    if (currentDay < milestones[i]) {
      var reward = window.STREAK_REWARDS.find(function(r) { return r.day === milestones[i]; });
      return 'До ' + reward.label + ': ещё ' + (milestones[i] - currentDay) + ' дн';
    }
  }
  return 'Легендарная серия! Продолжай!';
}

function giveStreakReward(reward, day, dateKey) {
  dateKey = dateKey || window.kunLocalDay();
  if (!window.userData) return;
  var starsObj = window.userData.stars || { totalStars: 0 };

  switch (reward.type) {
    case 'xp':
      if (typeof window.awardXP === 'function') window.awardXP(reward.amount, 'Серия входа');
      break;
    case 'stars':
      if (typeof window.awardStars === 'function') window.awardStars(reward.amount, 'Награда за серию входа', 'streak:login:'+day+':'+dateKey); else { starsObj.totalStars = parseInt(starsObj.totalStars || 0) + reward.amount; window.userData.stars = starsObj; }
      break;
    case 'chest':
      window.userData.streakWoodenChests ||= {};
      if (!window.userData.streakWoodenChests[dateKey]) window.userData.streakWoodenChests[dateKey] = 'ready';
      break;
    case 'wheel':
      // Разрешаем 3 бесплатных прокрута
      try { if (typeof window.fathAddBonusSpins==='function') window.fathAddBonusSpins(reward.amount); } catch (e) {}
      break;
    case 'card':
      var pool = (window.kunChestDropPool?.() || window.CHEST_CARDS || []).filter(function(c) { return c.rarity === reward.rarity; });
      if (pool.length > 0) {
        var card = pool[Math.floor(Math.random() * pool.length)];
        var userChest = window.getUserChestCards ? window.getUserChestCards() : {};
        if (!userChest[card.id]) {
          userChest[card.id] = { firstOpened: Date.now(), count: 1 };
        } else {
          userChest[card.id].count++;
        }
      }
      break;
  }

  if (typeof window.updateStarsDisplay === 'function') window.updateStarsDisplay();
  if (typeof window.saveData === 'function') window.saveData();
}

// ========== ЕЖЕДНЕВНЫЕ ЗАДАНИЯ ==========
window.DAILY_TASKS = [
  { id: 'read_azkar',   title: 'Прочитать утренние азкары',    reward: 3,  icon: '📿' },
  { id: 'read_quran',   title: 'Прочитать страницу Корана',    reward: 3,  icon: '📖' },
  { id: 'do_zikr',      title: 'Сделать 33 зикра',             reward: 3,  icon: '🤲' }
];

window.isDailyTaskCompleted = function(taskId) {
  var data = getStreakData();
  return !!(data.tasksCompleted && data.tasksCompleted[taskId]);
};

window.completeDailyTask = function(taskId) {
  if (!streakProfileReady()) return false;
  if (getStreakData().lastDate !== window.kunLocalDay()) window.checkAndUpdateStreak();
  var data = getStreakData();
  if (data.lastDate !== window.kunLocalDay()) return false;
  if (!data.tasksCompleted) data.tasksCompleted = {};
  if (data.tasksCompleted[taskId]) return false; // уже выполнено

  var task = window.DAILY_TASKS.find(function(t) { return t.id === taskId; });
  if (!task) return false;

  data.tasksCompleted[taskId] = Date.now();

  // Начисляем звёзды
  var starsObj = window.userData.stars || { totalStars: 0 };
  var quietReading = taskId === 'read_quran' && typeof window.kunQueueReward === 'function';
  if (typeof window.awardStars === 'function') window.awardStars(task.reward, 'Ежедневное задание: '+task.title, 'daily-task:'+taskId+':'+window.kunLocalDay(),{quiet:quietReading}); else { starsObj.totalStars = parseInt(starsObj.totalStars || 0) + task.reward; window.userData.stars = starsObj; }

  if (typeof window.updateStarsDisplay === 'function') window.updateStarsDisplay();
  if (typeof window.saveData === 'function') window.saveData();

  // Уведомление
  if (!quietReading) showTaskCompleteNotification(task);
  document.dispatchEvent(new CustomEvent('kunmusliman:daily-task-completed', { detail: { taskId: taskId } }));
  return true;
};

function showTaskCompleteNotification(task) {
  if (typeof window.kunNotify === 'function') { window.kunNotify('Задание выполнено: '+task.title); return; }
  var notif = document.createElement('div');
  notif.style.cssText = 'position:fixed;top:60px;left:50%;transform:translateX(-50%);background:linear-gradient(180deg,#1a3020,#0a1810);border:1px solid #5dcaa5;border-radius:14px;padding:12px 20px;z-index:999995;display:flex;align-items:center;gap:10px;animation:slideDown 0.3s ease-out;box-shadow:0 4px 20px rgba(0,0,0,0.5);';
  notif.innerHTML =
    '<span style="font-size:20px;">' + task.icon + '</span>' +
    '<div>' +
      '<div style="color:#5dcaa5;font-size:13px;font-weight:600;">' + task.title + '</div>' +
      '<div style="color:#7df0c0;font-size:12px;">+' + task.reward + ' ★</div>' +
    '</div>';
  document.body.appendChild(notif);
  setTimeout(function() {
    notif.style.animation = 'slideUp 0.3s ease-in forwards';
    setTimeout(function() { notif.remove(); }, 300);
  }, 2500);
}

window.renderDailyTasksWidget = function() {
  var html = '<div class="daily-tasks-widget">';

  var pendingTasks = [];
  var doneTasks = [];
  window.DAILY_TASKS.forEach(function(task) {
    if (window.isDailyTaskCompleted(task.id)) doneTasks.push(task);
    else pendingTasks.push(task);
  });

  // Показываем только невыполненные
  if (pendingTasks.length > 0) {
    html += '<div class="daily-tasks-title">Ежедневные задания</div>';
    pendingTasks.forEach(function(task) {
      html += '<div class="daily-task-item">';
      html += '<span class="daily-task-icon">' + task.icon + '</span>';
      html += '<div class="daily-task-text">';
      html += '<div class="daily-task-name">' + task.title + '</div>';
      html += '<div class="daily-task-reward">+' + task.reward + ' ★</div>';
      html += '</div>';
      html += '<div class="daily-task-check"></div>';
      html += '</div>';
    });
  } else {
    html += '<div style="text-align:center;padding:12px;"><div style="color:#5dcaa5;font-size:14px;font-weight:600;">Все задания выполнены!</div><div style="color:#888;font-size:11px;margin-top:4px;">Обновление в полночь</div></div>';
  }

  // Серия
  var data = getStreakData();
  html += '<div class="daily-streak-info">';
  html += '<span>🔥 ' + (data.streak || 0) + ' дн подряд</span>';
  html += '<span>' + getNextMilestone(data.streak || 0) + '</span>';
  html += '</div>';

  html += '</div>';
  return html;
};

// ========== ДОСТИЖЕНИЯ ЗА СУНДУК ==========
window.CHEST_ACHIEVEMENTS = [
  { id: 'chest_10',  cards: 10, reward: 25, label: 'Собрано 10 карт',  title: 'Начинающий коллекционер' },
  { id: 'chest_20',  cards: 20, reward: 50, label: 'Собрано 20 карт',  title: 'Опытный коллекционер' },
  { id: 'chest_30',  cards: 30, reward: 80, label: 'Собрано 30 карт',  title: 'Мастер коллекции' },
  { id: 'chest_50',  cards: 50, reward: 150, label: 'Собрано 50 карт',  title: 'Мастер коллекции' },
  { id: 'chest_65',  cards: 65, reward: 250, label: 'Все 65 карт!',  title: 'Полная коллекция' }
];

window.ownedChestCardCount = function() {
  const owned = window.getUserChestCards?.() || {};
  const ids = new Set((window.CHEST_CARDS || []).map(c => c.id));
  return [...ids].filter(id => owned[id] && (owned[id].count === undefined || owned[id].count > 0)).length;
};

window.checkChestAchievements = function() {
  if(window.kunWalletLegacyMutationAllowed?.()===false)return false;
  if (!window.userData) return;
  var ownedCount = window.ownedChestCardCount();
  if (ownedCount >= 65) window.unlockCardIfNotHave?.('zamzam');

  if (!window.userData.chestAchievements) window.userData.chestAchievements = {};

  window.CHEST_ACHIEVEMENTS.forEach(function(ach) {
    if (ownedCount >= ach.cards && !window.userData.chestAchievements[ach.id]) {
      // Достижение разблокировано!
      window.userData.chestAchievements[ach.id] = Date.now();

      var starsObj = window.userData.stars || { totalStars: 0 };
      const sequential = typeof window.kunQueueReward === 'function';
      let earned = true;
      if (typeof window.awardStars === 'function') earned=window.awardStars(ach.reward, 'Достижение: '+ach.title, 'chest-achievement:'+ach.id,{quiet:sequential}); else { starsObj.totalStars = parseInt(starsObj.totalStars || 0) + ach.reward; window.userData.stars = starsObj; }

      if (typeof window.updateStarsDisplay === 'function') window.updateStarsDisplay();
      if (typeof window.saveData === 'function') window.saveData();

      // Показываем popup
      if (sequential) window.kunQueueReward({stars:earned===true?ach.reward:0,achievements:[{id:ach.id,name:ach.title}]});
      else showAchievementPopup(ach);
    }
  });
};

function showAchievementPopup(ach) {
  var overlay = document.createElement('div');
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.92);z-index:999991;display:flex;align-items:center;justify-content:center;padding:20px;animation:fadeIn 0.3s;';
  overlay.innerHTML =
    '<div style="background:linear-gradient(180deg,#180a28,#0a0418);border:2px solid #b080e0;border-radius:20px;padding:28px 24px;max-width:320px;text-align:center;">' +
      '<div style="font-size:48px;margin-bottom:12px;">🏆</div>' +
      '<div style="color:#b080e0;font-size:12px;letter-spacing:2px;margin-bottom:8px;">ДОСТИЖЕНИЕ</div>' +
      '<div style="color:#d0b0f0;font-size:22px;font-weight:700;margin-bottom:4px;">' + ach.title + '</div>' +
      '<div style="color:#a080c0;font-size:13px;margin-bottom:20px;">' + ach.label + '</div>' +
      '<div style="background:rgba(176,128,224,0.15);border:1px solid rgba(176,128,224,0.3);border-radius:12px;padding:14px;margin-bottom:20px;">' +
        '<div style="color:#d0b0f0;font-size:20px;font-weight:600;">+' + ach.reward + ' ★</div>' +
      '</div>' +
      '<button onclick="this.parentElement.parentElement.remove()" style="background:linear-gradient(180deg,#8050c0,#5030a0);color:#fff;border:none;padding:12px 36px;border-radius:24px;font-size:14px;font-weight:600;cursor:pointer;">Забрать</button>' +
    '</div>';
  document.body.appendChild(overlay);
  overlay.onclick = function(e) { if (e.target === overlay) overlay.remove(); };
}

// ========== АВТОЗАПУСК ==========
// Начинаем только после загрузки прогресса текущего профиля.
setTimeout(function() { if (streakProfileReady()) window.checkAndUpdateStreak(); }, 2000);
window.addEventListener('kun:entry-ready', function () {
  window.checkAndUpdateStreak();
  window.checkChestAchievements();
});
// Проверяем достижения сундука периодически
setInterval(function() {
  if (window.userData && window.getUserChestCards) {
    window.checkChestAchievements();
  }
}, 10000);

// Инъекция виджета ежедневных заданий в существующий грид на главной
function injectDailyTasks() {
  var grid = document.getElementById('dailyTasksGrid');
  if (!grid) return;
  if (grid._tasksInjected) return;
  grid._tasksInjected = true;

  // Рендерим виджет
  grid.innerHTML = window.renderDailyTasksWidget();

  // Перерисовка каждые 30 секунд
  setInterval(function() {
    var g = document.getElementById('dailyTasksGrid');
    if (g) g.innerHTML = window.renderDailyTasksWidget();
  }, 30000);
}

setTimeout(injectDailyTasks, 2500);
setTimeout(injectDailyTasks, 5000);

// Обновляем бейдж серии вверху
function updateStreakBadge() {
  var badge = document.getElementById('homeStreakBadge');
  if (!badge) return;
  var data = getStreakData();
  badge.textContent = '🔥 ' + (data.streak || 0) + ' дн';
}
setTimeout(updateStreakBadge, 3000);
setInterval(updateStreakBadge, 10000);

// Инжектим задания ТАКЖЕ в модуль Тауба (сверху)
function injectTasksToTauba() {
  var tauba = document.getElementById('module-tauba');
  if (!tauba) return;
  if (tauba.querySelector('.tauba-tasks-injected')) return;
  var card = tauba.querySelector('.ios-card');
  if (!card) return;
  var title = card.querySelector('.ios-card-title');
  if (!title) return;
  var div = document.createElement('div');
  div.className = 'tauba-tasks-injected';
  div.innerHTML = window.renderDailyTasksWidget();
  title.insertAdjacentElement('afterend', div);
  setInterval(function() {
    var d = tauba.querySelector('.tauba-tasks-injected');
    if (d) d.innerHTML = window.renderDailyTasksWidget();
  }, 15000);
}
setTimeout(injectTasksToTauba, 3000);
setTimeout(injectTasksToTauba, 6000);

// CSS для анимаций
(function addTaskCSS() {
  var style = document.createElement('style');
  style.textContent =
    '@keyframes fadeIn { 0% { opacity: 0; } 100% { opacity: 1; } }' +
    '@keyframes slideDown { 0% { opacity: 0; transform: translateX(-50%) translateY(-20px); } 100% { opacity: 1; transform: translateX(-50%) translateY(0); } }' +
    '@keyframes slideUp { 0% { opacity: 1; transform: translateX(-50%) translateY(0); } 100% { opacity: 0; transform: translateX(-50%) translateY(-20px); } }' +
    '.daily-tasks-widget { background: rgba(0,0,0,0.05); border-radius: 14px; padding: 14px; margin: 12px 0; }' +
    '.daily-tasks-title { font-size: 14px; font-weight: 600; margin: 0 0 10px; color: inherit; }' +
    '.daily-task-item { display: flex; align-items: center; gap: 10px; padding: 10px; border-radius: 10px; margin-bottom: 6px; background: rgba(255,255,255,0.05); transition: opacity 0.3s; }' +
    '.daily-task-item.done { opacity: 0.5; }' +
    '.daily-task-icon { font-size: 20px; flex-shrink: 0; }' +
    '.daily-task-text { flex: 1; }' +
    '.daily-task-name { font-size: 13px; font-weight: 500; }' +
    '.daily-task-reward { font-size: 11px; color: #f4d03f; }' +
    '.daily-task-item.done .daily-task-reward { color: #5dcaa5; }' +
    '.daily-task-check { width: 24px; height: 24px; border-radius: 50%; border: 2px solid #5dcaa5; display: flex; align-items: center; justify-content: center; color: #5dcaa5; font-size: 14px; font-weight: 700; }' +
    '.daily-task-item:not(.done) .daily-task-check { border-color: #444; color: transparent; }' +
    '.daily-streak-info { display: flex; justify-content: space-between; padding: 8px 4px 0; font-size: 11px; color: #888; }';
  document.head.appendChild(style);
})();

console.log('📅 Серии входа + задания + достижения загружены');

// ========== МОСТЫ К СУЩЕСТВУЮЩИМ МОДУЛЯМ ==========

// Мост для азкаров — вызывается из azkar.js через checkDailyTasks()
window.checkDailyTasks = function() {
  // v96: Embla no longer uses checkboxes. Only today's full saved morning set
  // qualifies, regardless of which carousel slide/tab is visible.
  if (window.kunMorningAzkarComplete?.() === true) return window.completeDailyTask('read_azkar');
  return false;
};

// Мост для зикра — проверяем общий счётчик зикра
window.checkZikrForDailyTask = function() {
  var daily = window.userData && window.userData.treasureVault && Number(window.userData.treasureVault.dailyZikr || 0);
  if (daily >= 33) window.completeDailyTask('do_zikr');
};

// Мост для Корана — проверяем что страница была прочитана
window.checkQuranForDailyTask = function() {
  window.completeDailyTask('read_quran');
};

// Привязка к зикру — добавляем проверку при каждом клике
(function hookZikr() {
  function tryHook() {
    document.querySelectorAll('#module-zikr button, #module-zikr [onclick]').forEach(function(btn) {
      if (btn._dailyHooked) return;
      btn._dailyHooked = true;
      btn.addEventListener('click', function() {
        setTimeout(window.checkZikrForDailyTask, 300);
      });
    });
  }
  setTimeout(tryHook, 3000);
  setTimeout(tryHook, 6000);
})();


