// ========== ЕЖЕНЕДЕЛЬНЫЕ ЗАДАНИЯ ==========

window.WEEKLY_TASKS = [
  { id: 'w_azkar_7',    title: 'Завершить утренние азкары в 7 разных дней',      reward: 10,  icon: '📿', target: 7 },
  { id: 'w_quran_5',    title: 'Прочитать 5 страниц Корана',          reward: 10,  icon: '📖', target: 5 },
  { id: 'w_quiz_10',    title: 'Ответить на 10 вопросов викторины',   reward: 10,  icon: '🧠', target: 10 },
  { id: 'w_zikr_100',   title: 'Сделать 100 зикров за неделю',        reward: 10,  icon: '🤲', target: 100 },
  { id: 'w_login_7',    title: 'Заниматься в приложении в 7 разных дней',              reward: 10,  icon: '🔥', target: 7 }
];

function getWeeklyData() {
  if(window.kunWalletLegacyMutationAllowed?.()===false){
    const u=window.userData||{}, weekStart=getCurrentWeekStart(), progress={}, claimed={};
    const fields={w_azkar_7:'walletAzkarWeek',w_quran_5:'walletKhatmWeek',w_quiz_10:'walletQuizWeek',w_zikr_100:'walletDhikrWeek',w_login_7:'walletActivityWeek'};
    for(const task of window.WEEKLY_TASKS){const w=u[fields[task.id]];if(!w||w.week!==weekStart)continue;const n=task.id==='w_login_7'?(Array.isArray(w.days)?new Set(w.days).size:0):w.progress;progress[task.id]=Math.max(0,Math.min(task.target,Number.isSafeInteger(n)?n:0));claimed[task.id]=w.claimed===true;}
    return {weekStart,progress,claimed};
  }
  if (!window.userData) return { weekStart: '', progress: {}, claimed: {} };
  if (!window.userData.weeklyTasks) {
    window.userData.weeklyTasks = { weekStart: '', progress: {}, claimed: {} };
  }
  return window.userData.weeklyTasks;
}

function getCurrentWeekStart() {
  if(window.kunWalletLegacyMutationAllowed?.()===false){const day=window.userData?.walletDhikrState?.day;if(!/^\d{4}-\d{2}-\d{2}$/.test(day||''))return '';const date=new Date(day+'T00:00:00Z');if(!Number.isFinite(date.getTime()))return '';date.setUTCDate(date.getUTCDate()-((date.getUTCDay()+6)%7));return date.toISOString().slice(0,10);}
  var now = new Date();
  var day = now.getDay();
  var diff = day === 0 ? 6 : day - 1; // Пн=0
  var monday = new Date(now);
  monday.setDate(monday.getDate() - diff);
  return window.kunLocalDay ? window.kunLocalDay(monday.getTime()) : monday.getFullYear()+'-'+String(monday.getMonth()+1).padStart(2,'0')+'-'+String(monday.getDate()).padStart(2,'0');
}

window.checkWeeklyReset = function() {
  if(window.kunWalletLegacyMutationAllowed?.()===false)return false;
  var data = getWeeklyData();
  var weekStart = getCurrentWeekStart();
  if (data.weekStart !== weekStart) {
    data.weekStart = weekStart;
    data.progress = {};
    data.claimed = {};
    data.events = {};
    if (typeof window.saveData === 'function') window.saveData();
  }
};

window.updateWeeklyProgress = function(taskId, increment) {
  if(window.kunWalletLegacyMutationAllowed?.()===false)return false;
  window.checkWeeklyReset();
  var data = getWeeklyData();
  var task = window.WEEKLY_TASKS.find(function(t) { return t.id === taskId; });
  if (!task || !Number.isSafeInteger(increment) || increment<=0) return false;
  if (!data.progress[taskId]) data.progress[taskId] = 0;
  data.progress[taskId] = Math.min(task.target,data.progress[taskId] + increment);

  // Проверяем завершение
  if (task && data.progress[taskId] >= task.target && !data.claimed[taskId]) {
    data.claimed[taskId] = Date.now();
    // Начисляем звёзды
    var starsObj = window.userData.stars || { totalStars: 0 };
    if (typeof window.awardStars === 'function') window.awardStars(task.reward, 'Еженедельное задание: '+task.title, 'weekly-task:'+taskId+':'+(data.weekStart||'')); else { starsObj.totalStars = parseInt(starsObj.totalStars || 0) + task.reward; window.userData.stars = starsObj; }
    if (typeof window.updateStarsDisplay === 'function') window.updateStarsDisplay();

    // Уведомление
    if (typeof window.kunNotify === 'function') window.kunNotify('Еженедельное задание выполнено: '+task.title);
    else {
    var notif = document.createElement('div');
    notif.style.cssText = 'position:fixed;top:60px;left:50%;transform:translateX(-50%);background:linear-gradient(180deg,#1a2040,#0a1030);border:1px solid #6a8ae0;border-radius:14px;padding:12px 20px;z-index:999995;display:flex;align-items:center;gap:10px;animation:slideDown 0.3s;box-shadow:0 4px 20px rgba(0,0,0,0.5);';
    notif.innerHTML = '<span style="font-size:20px;">' + task.icon + '</span><div><div style="color:#6a8ae0;font-size:13px;font-weight:600;">Еженедельное задание!</div><div style="color:#a0b8f0;font-size:12px;">' + task.title + ' · +' + task.reward + '★</div></div>';
    document.body.appendChild(notif);
    setTimeout(function() { notif.remove(); }, 3500);
    }
  }

  if (typeof window.saveData === 'function') window.saveData();
};

window.renderWeeklyTasksWidget = function() {
  window.checkWeeklyReset();
  var data = getWeeklyData();

  var html = '<div style="margin-top:12px;background:rgba(0,0,0,0.03);border-radius:14px;padding:14px;">';
  html += '<div style="font-size:13px;font-weight:600;margin-bottom:10px;color:inherit;">Еженедельные задания</div>';

  window.WEEKLY_TASKS.forEach(function(task) {
    var progress = data.progress[task.id] || 0;
    var done = !!data.claimed[task.id];
    var pct = Math.min(100, Math.round(progress * 100 / task.target));

    html += '<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid rgba(0,0,0,0.05);' + (done ? 'opacity:0.5;' : '') + '">';
    html += '<span style="font-size:18px;">' + task.icon + '</span>';
    html += '<div style="flex:1;">';
    html += '<div style="font-size:12px;font-weight:500;">' + task.title + '</div>';
    html += '<div style="height:4px;background:rgba(0,0,0,0.08);border-radius:2px;margin-top:4px;overflow:hidden;"><div style="height:100%;width:' + pct + '%;background:' + (done ? '#5dcaa5' : '#007AFF') + ';border-radius:2px;transition:width 0.3s;"></div></div>';
    html += '</div>';
    html += '<div style="font-size:11px;color:' + (done ? '#5dcaa5' : '#888') + ';white-space:nowrap;">' + (done ? '✓' : progress + '/' + task.target) + '</div>';
    html += '</div>';
  });

  html += '</div>';
  return html;
};

// Каждое событие привязано к реальному действию и календарной неделе.
function recordUniqueWeekly(taskId, key) {
  if(window.kunWalletLegacyMutationAllowed?.()===false)return false;
  if (!window.userData || !key) return false;
  window.checkWeeklyReset();var data=getWeeklyData();
  data.events ||= {};data.events[taskId] ||= {};
  if(Object.hasOwn(data.events[taskId],key))return false;
  if(data.claimed[taskId])return false;
  data.events[taskId][key]=true;
  window.updateWeeklyProgress(taskId,1);
  return true;
}
window.kunRecordWeeklyActivity = function(day){return recordUniqueWeekly('w_login_7', 'day:'+day);};
window.kunRecordWeeklyAzkar = function(time,day){if(time==='morning')return recordUniqueWeekly('w_azkar_7','day:'+day);return false;};
window.kunRecordWeeklyQuran = function(round,from,count){
  const n=Math.max(0,Math.min(604,Math.floor(count)||0));for(let i=0;i<n;i++)recordUniqueWeekly('w_quran_5','page:'+round+':'+((from+i-1)%604+1));
};
window.kunRecordWeeklyQuiz = function(id){return recordUniqueWeekly('w_quiz_10','quiz:'+id);};
window.kunRecordWeeklyZikr = function(amount){if(window.userData&&Number.isSafeInteger(amount)&&amount>0)window.updateWeeklyProgress('w_zikr_100',amount);};

// Инъекция в виджет ежедневных заданий
(function injectWeekly() {
  function tryInject() {
    var grid = document.getElementById('dailyTasksGrid');
    if (!grid) return;
    // Проверяем не добавлены ли уже
    if (grid.querySelector('.weekly-injected')) return;

    var weeklyDiv = document.createElement('div');
    weeklyDiv.className = 'weekly-injected';
    weeklyDiv.innerHTML = window.renderWeeklyTasksWidget();
    grid.appendChild(weeklyDiv);

    // Обновление каждые 30 сек
    setInterval(function() {
      var wd = grid.querySelector('.weekly-injected');
      if (wd) wd.innerHTML = window.renderWeeklyTasksWidget();
    }, 30000);
  }
  setTimeout(tryInject, 3500);
  setTimeout(tryInject, 6000);
})();

console.log('📋 Еженедельные задания загружены');
