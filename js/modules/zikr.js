const ZIKR_LIST_FULL = [
    { id: 'subhanallah', arabic: 'سُبْحَانَ اللَّهِ', translit: 'СубхьанаЛлох1', translation: 'Пречист Аллах' },
    { id: 'alhamdulillah', arabic: 'الْحَمْدُ لِلَّهِ', translit: 'АльхьамдулиЛлах1', translation: 'Хвала Аллаху' },
    { id: 'allahuakbar', arabic: 'اللَّهُ أَكْبَرُ', translit: 'Аллох1у Акбар', translation: 'Аллах Велик' },
    { id: 'astaghfirullah', arabic: 'أَسْتَغْفِرُ اللَّهَ', translit: 'Астаг1фируЛлох1', translation: 'Прошу прощения у Аллаха' },
    { id: 'lailahaillallah', arabic: 'لَا إِلَهَ إِلَّا اللَّهُ', translit: 'Льа ильах1а иллаЛлох1', translation: 'Нет бога, кроме Аллаха' },
    { id: 'subhanallah_wabihamdihi', arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', translit: 'СубхьаанаЛлох1и ва бих1амдих1', translation: 'Пречист Аллах и хвала Ему' },
    { id: 'subhanallah_alazim', arabic: 'سُبْحَانَ اللَّهِ الْعَظِيمِ', translit: 'СубхьаанаЛлох1иль-1азыым', translation: 'Пречист Аллах Великий' }
];
let salawatCount = 0, totalSalawatLifetime = 0;
function getTotalZikr() { return Object.values(userData.zikrCounters || {}).reduce((a,b) => a+b, 0); }
function salawatDay(d = new Date()) {
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function salawatTodayCount(date) {
    if (userData.lastSalawatDate === date) return Number(userData.dailySalawat) || 0;
    const owner = localStorage.getItem('salawat_owner');
    if (owner && owner !== (window._currentUser?.uid || 'guest')) return 0;
    return Number(localStorage.getItem('salawat_' + date)) || 0;
}
// Сброс видимого счётчика не начинает новую пятницу.
function recordSalawatCount(inc) {
    const date = salawatDay();
    const previous = salawatTodayCount(date);
    if (userData.lastSalawatDate !== date) userData.salawatOffset = 0;
    userData.dailySalawat = previous + inc;
    userData.lastSalawatDate = date;
    userData.totalSalawat = (Number(userData.totalSalawat)||0) + inc;
    localStorage.setItem('salawat_owner', window._currentUser?.uid || 'guest');
    localStorage.setItem('salawat_' + date, String(userData.dailySalawat));
    salawatCount = Math.max(0,userData.dailySalawat - (userData.salawatOffset||0));
    totalSalawatLifetime = userData.totalSalawat;
}
function checkMuhammadCardCondition() {
    // Секретное испытание доступно только в пятницу по локальному календарю устройства.
    const today = new Date();
    const todayStr = salawatDay(today);
    let ritual = userData.muhammadSecretRitual || null;

    // Награду за испытание можно получить только один раз.
    if (userData.muhammadSecretRitualClaimed === true) return;

    // Понедельник–четверг и суббота–воскресенье не подходят.
    // Любой незавершённый таймер, оставшийся с другого дня, аннулируется.
    if (today.getDay() !== 5) {
        if (ritual) {
            userData.muhammadSecretRitual = null;
            saveUserData();
        }
        return;
    }

    const todaySalawat = salawatTodayCount(todayStr);

    // Требуется ровно 1 000 салаватов за эту пятницу. Если счётчик изменился,
    // пятиминутное ожидание сбрасывается; превышение 1 000 не засчитывается.
    if (todaySalawat !== 1000) {
        if (ritual && ritual.date === todayStr) {
            userData.muhammadSecretRitual = null;
            saveUserData();
        }
        return;
    }

    if (!ritual || ritual.date !== todayStr || Number(ritual.count) !== 1000) {
        userData.muhammadSecretRitual = { date: todayStr, startedAt: Date.now(), count: 1000 };
        saveUserData();
        showNotification('🌙 Ровно 1 000 салаватов в пятницу. Теперь сделайте паузу 5 минут, не добавляя новых салаватов.');
        return;
    }

    if (Date.now() - Number(ritual.startedAt) >= 5 * 60 * 1000) {
        userData.muhammadSecretRitualClaimed = true;
        if (!userData.unlockedCards) userData.unlockedCards = [];
        // Если карточка уже была открыта другим способом, испытание всё равно
        // выдаёт свою уникальную награду, но не создаёт дубликат карточки.
        if (!userData.unlockedCards.includes('p24')) {
            if (typeof unlockCardIfNotHave === 'function') unlockCardIfNotHave('p24');
            else userData.unlockedCards.push('p24');
        }
        userData.muhammadSecretRitual = null;
        if (typeof window.awardStars === 'function') {
            window.awardStars(10000, 'Секретное пятничное испытание: ровно 1 000 салаватов и пауза 5 минут', 'secret:muhammad-seal-1000-friday-pause');
        }
        saveUserData();
        showFirework('✨ ПЕЧАТЬ ПРОРОКОВ ﷺ');
        showNotification('👑 Секретная золотая карточка Мухаммада ﷺ открыта · +10 000 ★');
        if (typeof renderCollection === 'function') renderCollection();
        if (typeof updateCollectionBadge === 'function') updateCollectionBadge();
    }
}

// UI preference only: existing worship counters and reward logic remain untouched.
const KUN_ZIKR_CHOICES = [
    ...ZIKR_LIST_FULL.map(z => ({id:z.id, label:z.translit})),
    {id:'salawat',label:'Салават'}
];
let kunZikrMode = 'single', kunZikrIndex = 0;
try { if (localStorage.getItem('kun-zikr-view') === 'all') kunZikrMode = 'all'; } catch (_) {}
window.kunCurrentZikr = () => KUN_ZIKR_CHOICES[kunZikrIndex].id;
function kunApplyZikrView(direction = 0) {
    const g = document.getElementById('zikrGrid');
    if (!g) return;
    const single = kunZikrMode === 'single';
    g.dataset.zikrMode = kunZikrMode;
    g.querySelectorAll('[data-zikr-page]').forEach(card => {
        card.hidden = single && card.dataset.zikrPage !== window.kunCurrentZikr();
        card.classList.remove('kun-dhikr-next','kun-dhikr-prev');
        if (!card.hidden && single && direction) {
            void card.offsetWidth;
            card.classList.add(direction > 0 ? 'kun-dhikr-next' : 'kun-dhikr-prev');
        }
    });
    const select = g.querySelector('#kunZikrSelect');
    if (select) select.value = window.kunCurrentZikr();
    const page = g.querySelector('#kunZikrPosition');
    if (page) page.textContent = (kunZikrIndex+1) + ' / ' + KUN_ZIKR_CHOICES.length;
    g.querySelectorAll('[data-zikr-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.zikrView === kunZikrMode)));
    const nav = g.querySelector('.kun-zikr-navigation');
    if (nav) nav.hidden = !single;
}
window.kunSelectZikr = function(id) {
    const next = KUN_ZIKR_CHOICES.findIndex(x => x.id === id);
    if (next < 0) return false;
    const direction = Math.sign(next-kunZikrIndex);
    kunZikrIndex = next;
    kunApplyZikrView(direction);
    return true;
};
window.kunChangeZikr = function(step) {
    if (step !== 1 && step !== -1) return false;
    kunZikrIndex = (kunZikrIndex + step + KUN_ZIKR_CHOICES.length) % KUN_ZIKR_CHOICES.length;
    kunApplyZikrView(step);
    return true;
};
// Native edge-back and vertical scrolling always win; swipe only within content.
window.kunDhikrSwipeDirection = function(x,y,endX,endY,width) {
    const dx=endX-x, dy=Math.abs(endY-y);
    if (x<=30 || x>=width-30 || Math.abs(dx)<55 || Math.abs(dx)<dy*1.5) return 0;
    return dx<0 ? 1 : -1;
};
window.kunBindDhikrSwipe = function(el, enabled, onSwipe) {
    if (!el || el.dataset.kunDhikrSwipe) return;
    el.dataset.kunDhikrSwipe='true';
    let start=null, suppressedUntil=0;
    el.addEventListener('touchstart', e => {
        start=null;
        if (!enabled() || e.touches.length!==1 || !e.target.closest('[data-zikr-page],#module-tasbih .ios-card') || e.target.closest('select,input,textarea,a')) return;
        const p=e.touches[0];
        if (p.clientX<=30 || p.clientX>=innerWidth-30) return;
        start={id:p.identifier,x:p.clientX,y:p.clientY};
    },{passive:true});
    el.addEventListener('touchmove', e => {
        if (!start) return;
        if (e.touches.length!==1 || e.touches[0].identifier!==start.id) { start=null; return; }
        const p=e.touches[0], dx=Math.abs(p.clientX-start.x),dy=Math.abs(p.clientY-start.y);
        if (dy>20&&dy>dx) { start=null; return; }
        if (dx>24&&dx>dy*1.5&&e.cancelable)e.preventDefault();
    },{passive:false});
    el.addEventListener('touchcancel',()=>{start=null;},{passive:true});
    el.addEventListener('touchend', e => {
        const g=start;start=null;
        if (!g||!enabled()||e.touches.length)return;
        const p=[...e.changedTouches].find(t=>t.identifier===g.id);
        if(!p)return;
        const step=window.kunDhikrSwipeDirection(g.x,g.y,p.clientX,p.clientY,innerWidth);
        if(!step)return;
        if(e.cancelable)e.preventDefault();
        // Mobile browsers can synthesize a click after a swipe over a counter button.
        suppressedUntil=Date.now()+450;
        onSwipe(step);
    },{passive:false});
    el.addEventListener('click', e => {
        if(Date.now()<suppressedUntil&&e.target.closest('.zikr-btn,.zikr-reset,#addSalawatBtn,.salawat-add-btn,#resetSalawatBtn,#tasbihBtn,#tasbihResetBtn,#tasbihSaveBtn,#tasbihSoundToggleBtn')){
            e.preventDefault();e.stopImmediatePropagation();
        }
    },true);
};

function renderZikr() {
    const g = document.getElementById('zikrGrid'); if (!g) return;
    const counters = userData.zikrCounters || {};
    totalSalawatLifetime = Number(userData.totalSalawat || 0);
    const date = salawatDay();
    salawatCount = Math.max(0,salawatTodayCount(date) - (userData.lastSalawatDate === date ? userData.salawatOffset||0 : 0));
    let h = `<div class="kun-zikr-controls">
      <div class="kun-zikr-mode" role="group" aria-label="Режим просмотра">
        <button type="button" data-zikr-view="single">По одному</button><button type="button" data-zikr-view="all">Все</button>
      </div>
      <label class="kun-dhikr-label" for="kunZikrSelect">Выбрать зикр или салават</label>
      <select class="kun-dhikr-select" id="kunZikrSelect">${KUN_ZIKR_CHOICES.map(x => `<option value="${x.id}">${x.label}</option>`).join('')}</select>
      <div class="kun-zikr-navigation">
        <button type="button" data-zikr-step="-1" aria-label="Предыдущий зикр">‹</button>
        <span><b id="kunZikrPosition" aria-live="polite"></b><small>Листайте влево или вправо</small></span>
        <button type="button" data-zikr-step="1" aria-label="Следующий зикр">›</button>
      </div>
    </div>`;
    ZIKR_LIST_FULL.forEach(z => {
        const count = counters[z.id] || 0;
        h += `<div class="zikr-counter-card" data-zikr-page="${z.id}" style="border-radius: 20px; padding: 16px; text-align: center; border: 2px solid #FFD700;">
            <div style="font-family: 'Amiri', serif; font-size: 2rem; direction: rtl; margin-bottom: 8px;">${z.arabic}</div>
            <div style="color: #8E8E93; font-size: 0.9rem; margin-bottom: 12px;">${z.translit}</div>
            <div class="zikr-live-count" data-zikr-count="${z.id}" style="font-size: 2.5rem; font-weight: 700; margin: 16px 0;">${count}</div>
            <div class="button-group">
                <button class="zikr-btn ios-button secondary" data-id="${z.id}" data-inc="1">+1</button>
                <button class="zikr-btn ios-button secondary" data-id="${z.id}" data-inc="10">+10</button>
                <button class="zikr-btn ios-button secondary" data-id="${z.id}" data-inc="50">+50</button>
                <button class="zikr-btn ios-button secondary" data-id="${z.id}" data-inc="100">+100</button>
                <button class="zikr-reset ios-button danger" data-id="${z.id}"><i class="fas fa-undo"></i></button>
            </div>
        </div>`;
    });
    h += `<div class="salawat-counter-card" data-zikr-page="salawat" style="border-radius: 20px; padding: 16px; text-align: center; border: 2px solid #FFD700;">
        <div style="font-family: 'Amiri', serif; font-size: 1.5rem; direction: rtl; margin-bottom: 8px;">ٱللَّٰهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ وَعَلَىٰ آلِ مُحَمَّدٍ‎</div>
        <div style="color: #8E8E93; font-size: 0.85rem; margin-bottom: 12px;">Аллох1умма солли 1ала Мухьаммадив-ва 1ала али Мухьаммад</div>
        <div id="salawatLiveCount" style="font-size: 2.5rem; font-weight: 700; margin: 16px 0;">${salawatCount}</div>
        <div class="button-group">
            <button class="ios-button" id="addSalawatBtn" data-inc="1" style="background: #FFD700; color: #1C1C1E;"><i class="fas fa-heart"></i> +1</button>
            <button class="ios-button secondary salawat-add-btn" data-inc="10">+10</button>
            <button class="ios-button secondary salawat-add-btn" data-inc="50">+50</button>
            <button class="ios-button secondary salawat-add-btn" data-inc="100">+100</button>
            <button class="ios-button secondary" id="resetSalawatBtn"><i class="fas fa-undo"></i> Сброс</button>
        </div>
        <div style="margin-top: 12px; font-size: 0.8rem; color: #FFD700;">🏆 Всего: <span id="salawatLifetime">${totalSalawatLifetime}</span></div>
    </div>`;
    g.innerHTML = h;
    g.querySelectorAll('[data-zikr-view]').forEach(b => b.addEventListener('click', () => {
        kunZikrMode = b.dataset.zikrView === 'all' ? 'all' : 'single';
        try {localStorage.setItem('kun-zikr-view',kunZikrMode);} catch (_) {}
        kunApplyZikrView();
    }));
    g.querySelector('#kunZikrSelect')?.addEventListener('change', e => {
        const id=e.target.value;
        if (window.kunSelectZikr(id) && kunZikrMode==='all') {
            const card=g.querySelector('[data-zikr-page="'+id+'"]');
            card?.scrollIntoView({block:'start',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
        }
    });
    g.querySelectorAll('[data-zikr-step]').forEach(b=>b.addEventListener('click',()=>window.kunChangeZikr(Number(b.dataset.zikrStep))));
    kunApplyZikrView();
    window.kunBindDhikrSwipe(g,()=>kunZikrMode==='single',window.kunChangeZikr);
    document.querySelectorAll('.zikr-btn').forEach(b => b.addEventListener('click', () => {
        const id = b.dataset.id, inc = parseInt(b.dataset.inc);
        if (!userData.zikrCounters) userData.zikrCounters = {};
        userData.zikrCounters[id] = (userData.zikrCounters[id] || 0) + inc;
        if (typeof window.addArmyMerit === 'function') window.addArmyMerit('zikr');
        userData.totalZikrOverall = (userData.totalZikrOverall || 0) + inc;
        if (typeof window.recordTreasureZikr === 'function') window.recordTreasureZikr(inc);
        window.kunRecordWeeklyZikr?.(inc);
        if (typeof window.awardMilestoneStars === 'function') window.awardMilestoneStars('zikr', userData.totalZikrOverall, 100, 1);
        addXP(typeof window.kunXPBudget==='function'?window.kunXPBudget('zikr',inc):inc); saveUserData(); checkZikrAchievements(); if (typeof window.refreshZikrLiveCounters === 'function') window.refreshZikrLiveCounters();
        updateHomeWidgets(); if (typeof updateTasbihStats === 'function') updateTasbihStats();
    }));
    document.querySelectorAll('.zikr-reset').forEach(b => b.addEventListener('click', () => { 
        userData.zikrCounters[b.dataset.id] = 0;
        saveUserData();
        window.refreshZikrLiveCounters();
    }));
    const addSalawat = (amount) => {
        const inc = Math.max(1, Math.min(1000, parseInt(amount, 10) || 1));
        recordSalawatCount(inc);
        if (typeof window.addArmyMerit === 'function') window.addArmyMerit('salawat');
        if (typeof window.recordTreasureSalawat === 'function') window.recordTreasureSalawat();
        if (typeof window.awardMilestoneStars === 'function') window.awardMilestoneStars('salawat', userData.totalSalawat, 100, 1);
        var _sx=(typeof window.kunXPBudget==='function'?window.kunXPBudget('salawat',10*inc):10*inc); if(_sx>0) addXP(_sx); saveUserData(); checkZikrAchievements(); if (typeof window.refreshZikrLiveCounters === 'function') window.refreshZikrLiveCounters();
        checkMuhammadCardCondition();
        if (typeof updateTasbihStats === 'function') updateTasbihStats();
        if (typeof updateHomeWidgets === 'function') updateHomeWidgets();
        showNotification(`🌹 Засчитано салаватов: +${inc}` + (_sx>0 ? ` · +${_sx} XP` : ' · лимит XP на сегодня'));
    };
    document.getElementById('addSalawatBtn')?.addEventListener('click', (e) => addSalawat(e.currentTarget.dataset.inc));
    document.querySelectorAll('.salawat-add-btn').forEach(btn => btn.addEventListener('click', () => addSalawat(btn.dataset.inc)));
    document.getElementById('resetSalawatBtn')?.addEventListener('click', () => { 
        recordSalawatCount(0);
        userData.salawatOffset = userData.dailySalawat;
        salawatCount = 0;
        window.refreshZikrLiveCounters();
        saveUserData();
    });
}
window.renderZikr = renderZikr;
window.checkZikrAchievements = checkZikrAchievements;
window.refreshZikrLiveCounters = function(){
  const counters = (typeof userData !== 'undefined' && userData.zikrCounters) || {};
  document.querySelectorAll('[data-zikr-count]').forEach(el => { el.textContent = Number(counters[el.dataset.zikrCount]) || 0; });
  const salEl = document.getElementById('salawatLiveCount');
  if (salEl) salEl.textContent = salawatCount;
  const total = document.getElementById('salawatLifetime');
  if (total) total.textContent = Number(userData.totalSalawat)||0;
  if (typeof window.updateTasbihStats === 'function') window.updateTasbihStats();
};
setTimeout(() => renderZikr(), 300);

// Проверяем завершение пятиминутной паузы даже если пользователь не нажимает кнопки.
let lastSalawatDay = salawatDay();
setInterval(() => {
    if (salawatDay() !== lastSalawatDay) {
        lastSalawatDay = salawatDay();
        renderZikr();
    }
    checkMuhammadCardCondition();
}, 1000);
