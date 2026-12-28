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
function salawatProfileKey(date) {
    return 'kun:salawat:v2:'+encodeURIComponent(window._currentUser?.uid||'guest')+':'+date;
}
function salawatTodayCount(date) {
    if (userData.lastSalawatDate === date) return Math.max(0,Number(userData.dailySalawat) || 0);
    // Old device-wide day keys cannot be attributed reliably to a profile.
    return Math.max(0,Number(localStorage.getItem(salawatProfileKey(date))) || 0);
}
// Сброс видимого счётчика не начинает новую пятницу.
function recordSalawatCount(inc) {
    if(window.kunWalletLegacyMutationAllowed?.()===false||!Number.isSafeInteger(inc)||inc<0)return false;
    const date = salawatDay();
    const previous = salawatTodayCount(date);
    if (userData.lastSalawatDate !== date) userData.salawatOffset = 0;
    userData.dailySalawat = previous + inc;
    userData.lastSalawatDate = date;
    userData.totalSalawat = (Number(userData.totalSalawat)||0) + inc;
    try{localStorage.setItem(salawatProfileKey(date), String(userData.dailySalawat));}catch(_){}
    salawatCount = Math.max(0,userData.dailySalawat - (userData.salawatOffset||0));
    totalSalawatLifetime = userData.totalSalawat;
    return true;
}
function checkMuhammadCardCondition() {
    // Managed or unresolved profiles cannot mint a legacy local P24 reward.
    if (window.kunWalletLegacyMutationAllowed?.() === false) return;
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
let kunZikrMode = 'single', kunZikrIndex = 0, kunZikrPager = null;
try { if (localStorage.getItem('kun-zikr-view') === 'all') kunZikrMode = 'all'; } catch (_) {}
window.kunCurrentZikr = () => KUN_ZIKR_CHOICES[kunZikrIndex].id;
function kunApplyZikrView() {
    const g = document.getElementById('zikrGrid');
    if (!g) return;
    const single = kunZikrMode === 'single';
    g.dataset.zikrMode = kunZikrMode;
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
    kunZikrIndex = next;
    kunZikrPager?.snap(next);
    kunApplyZikrView();
    return true;
};
window.kunChangeZikr = function(step) {
    if (step !== 1 && step !== -1) return false;
    if (kunZikrPager && kunZikrMode === 'single') return kunZikrPager.step(step);
    kunZikrIndex = (kunZikrIndex + step + KUN_ZIKR_CHOICES.length) % KUN_ZIKR_CHOICES.length;
    kunZikrPager?.snap(kunZikrIndex);
    kunApplyZikrView();
    return true;
};
// Native edge navigation and vertical scrolling always win. Only a deliberate
// horizontal movement begun away from either edge turns into a dhikr drag.
window.kunDhikrGestureAxis = function(dx,dy) {
    const x=Math.abs(dx),y=Math.abs(dy);
    if(y>10&&y>x*1.3)return 'vertical';
    if(x>9&&x>y*1.45)return 'horizontal';
    return 'pending';
};
window.kunDhikrSwipeDirection = function(x,y,endX,endY,width) {
    const dx=endX-x, dy=Math.abs(endY-y);
    if (x<=30 || x>=width-30 || Math.abs(dx)<55 || Math.abs(dx)<dy*1.5) return 0;
    return dx<0 ? 1 : -1;
};
window.kunDhikrPagePositions = (offset,direction,width) => [offset,offset+direction*(width+8)];
// A real two-panel carousel: both the outgoing and the neighbouring panel
// follow the finger. On release the existing nodes slide into place; no
// counters are copied or destroyed during a Zikr page change.
window.kunCreateDhikrPager = function(viewport, config) {
    const panels=[...viewport.children], n=panels.length;
    let current=0, selected=0, list=false, gesture=null, settling=false, timer=0, token=0, suppressUntil=0;
    const wrap=i=>(i+n)%n;
    const width=()=>Math.max(1,viewport.clientWidth||viewport.getBoundingClientRect().width);
    const motion=()=>!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const clearTimer=()=>{token++;clearTimeout(timer);timer=0;settling=false;};
    function panel(p, shown, interactive, offset=0, base=false, animate=false) {
        if(p.hidden!==!shown)p.hidden=!shown;
        if(p.inert!==!interactive)p.inert=!interactive;
        if(p.getAttribute('aria-hidden')!==String(!interactive))p.setAttribute('aria-hidden',String(!interactive));
        p.classList.toggle('kun-dhikr-base',base);
        p.style.transition=animate?'transform 260ms cubic-bezier(.22,.75,.25,1)':'none';
        p.style.transform=shown&&!list?'translate3d('+offset+'px,0,0)':'';
    }
    function resting(){
        viewport.classList.remove('is-dragging','is-settling');
        for(let i=0;i<n;i++)panel(panels[i],list||i===current,list||i===current,0,i===current);
    }
    function showPair(to, dir, offset, animate=false) {
        const w=width(), [fromX,toX]=window.kunDhikrPagePositions(offset,dir,w);
        // Keep the departing panel in document flow, lock the incoming one to
        // its neighbours so content height cannot jump while dragging.
        for(let i=0;i<n;i++){
            if(i===current)panel(panels[i],true,false,fromX,true,animate);
            else if(i===to)panel(panels[i],true,false,toX,false,animate);
            else panel(panels[i],false,false);
        }
        config.prepare?.(current,to);
    }
    function snap(index){
        clearTimer();gesture=null;current=selected=wrap(index);resting();
    }
    function finish(){
        clearTimer();current=selected;gesture=null;resting();
    }
    function settle(to,dir,offset,commit) {
        clearTimer();gesture=null;
        if (!motion()) {
            if(commit){current=selected=to;config.commit?.(selected);}
            resting();return;
        }
        settling=true;
        viewport.classList.remove('is-dragging');viewport.classList.add('is-settling');
        const from=current, dest=commit?-dir*(width()+8):0;
        showPair(to,dir,offset,false);
        // Separate positioning and the transition in the same animation frame.
        void viewport.offsetWidth;
        if(commit){selected=to;config.commit?.(selected);}
        showPair(to,dir,dest,true);
        const id=token;
        timer=setTimeout(()=>{if(id===token){current=commit?to:from;selected=current;finish();}},290);
    }
    function step(dir){
        if(list||n<2||!config.enabled()||(dir!==1&&dir!==-1))return false;
        if(settling)finish();
        if(gesture?.locked)resting();
        gesture=null;
        settle(wrap(current+dir),dir,0,true);return true;
    }
    function setList(all){
        clearTimer();gesture=null;list=!!all;current=selected;
        viewport.dataset.pagerEnabled=String(!list);resting();
    }
    function cancelGesture(){
        const g=gesture;gesture=null;
        if(g?.locked){suppressUntil=Date.now()+380;settle(wrap(current+g.dir),g.dir,g.offset,false);}
    }
    const eventRoot=config.eventRoot||viewport;
    eventRoot.addEventListener('touchstart', e=>{
        // A new intentional tap is not a synthetic click from the last drag.
        suppressUntil=0;
        if(gesture)cancelGesture();
        if(list||n<2||!config.enabled()||e.touches.length!==1||e.target.closest('select,input,textarea,a,[data-zikr-view],[data-zikr-counter],[data-zikr-step],.kun-tasbih-navigation'))return;
        if(config.acceptTarget&&!config.acceptTarget(e.target))return;
        const p=e.touches[0];
        if(p.clientX<=30||p.clientX>=innerWidth-30)return;
        if(settling)finish();
        gesture={id:p.identifier,x:p.clientX,y:p.clientY,locked:false,offset:0,dir:1};
    },{passive:true});
    eventRoot.addEventListener('touchmove',e=>{
        const g=gesture;if(!g)return;
        if(e.touches.length!==1||e.touches[0].identifier!==g.id||list||!config.enabled()){cancelGesture();return;}
        const p=e.touches[0],dx=p.clientX-g.x,dy=p.clientY-g.y;
        if(!g.locked){
            const axis=window.kunDhikrGestureAxis(dx,dy);
            if(axis==='vertical'){gesture=null;return;}
            if(axis!=='horizontal')return;
            g.locked=true;viewport.classList.add('is-dragging');
        }
        if(e.cancelable)e.preventDefault();
        g.dir=dx>0?-1:1;
        g.offset=Math.sign(dx)*Math.min(Math.abs(dx),width()+8);
        showPair(wrap(current+g.dir),g.dir,g.offset,false);
    },{passive:false});
    eventRoot.addEventListener('touchcancel',cancelGesture,{passive:true});
    eventRoot.addEventListener('touchend',e=>{
        const g=gesture;if(!g)return;gesture=null;
        if(!g.locked)return;
        // Committed axis but short/reversed/cancelled travel must still not
        // count as a tap when the mobile browser produces a synthetic click.
        if(e.cancelable)e.preventDefault();
        suppressUntil=Date.now()+380;
        const p=[...e.changedTouches].find(t=>t.identifier===g.id);
        const dir=p&&!e.touches.length?window.kunDhikrSwipeDirection(g.x,g.y,p.clientX,p.clientY,innerWidth):0;
        const commit=!!dir&&dir===g.dir&&config.enabled()&&!list;
        settle(wrap(current+g.dir),g.dir,g.offset,commit);
    },{passive:false});
    eventRoot.addEventListener('click',e=>{
        if((Date.now()<suppressUntil||gesture?.locked)&&e.target.closest('.zikr-btn,.zikr-reset,#addSalawatBtn,.salawat-add-btn,#resetSalawatBtn,#tasbihBtn,#tasbihResetBtn,#tasbihSaveBtn,#tasbihSoundToggleBtn')){
            e.preventDefault();e.stopImmediatePropagation();
        }
    },true);
    setList(false);
    return {step,snap,setList,dispose(){clearTimer();gesture=null;}};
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
        <button type="button" data-zikr-counter aria-label="Открыть счётчик тасбиха"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="4"/><path d="M8 7h8v4H8zM9 15h1m4 0h1m-6 3h1m4 0h1" stroke-linecap="round"/></svg>Счётчик</button>
      </div>
      <label class="kun-dhikr-label" for="kunZikrSelect">Выбрать зикр или салават</label>
      <select class="kun-dhikr-select" id="kunZikrSelect">${KUN_ZIKR_CHOICES.map(x => `<option value="${x.id}">${x.label}</option>`).join('')}</select>
      <div class="kun-zikr-navigation">
        <button type="button" data-zikr-step="-1" aria-label="Предыдущий зикр">‹</button>
        <span><b id="kunZikrPosition" aria-live="polite"></b><small>Листайте влево или вправо</small></span>
        <button type="button" data-zikr-step="1" aria-label="Следующий зикр">›</button>
      </div>
    </div><div class="kun-dhikr-viewport" id="kunZikrPages">`;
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
                <button class="zikr-reset ios-button danger" data-id="${z.id}" aria-label="Сбросить счётчик"><span aria-hidden="true">↺</span></button>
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
    kunZikrPager?.dispose();
    g.innerHTML = h+'</div>';
    const viewport=g.querySelector('#kunZikrPages');
    kunZikrPager=window.kunCreateDhikrPager(viewport,{
        enabled:()=>kunZikrMode==='single',
        commit:index=>{kunZikrIndex=index;kunApplyZikrView();}
    });
    kunZikrPager.snap(kunZikrIndex);
    kunZikrPager.setList(kunZikrMode==='all');
    g.querySelector('[data-zikr-counter]')?.addEventListener('click',()=>window.openModule('tasbih'));
    g.querySelectorAll('[data-zikr-view]').forEach(b => b.addEventListener('click', () => {
        kunZikrMode = b.dataset.zikrView === 'all' ? 'all' : 'single';
        try {localStorage.setItem('kun-zikr-view',kunZikrMode);} catch (_) {}
        kunZikrPager.setList(kunZikrMode==='all');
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
    const renderOwner=window._currentUser?.uid||'guest';
    const legacyCurrent=()=>window.kunWalletLegacyMutationAllowed?.()!==false&&(window._currentUser?.uid||'guest')===renderOwner;
    document.querySelectorAll('.zikr-btn').forEach(b => b.addEventListener('click', () => {
        if(!legacyCurrent())return;
        const id = b.dataset.id, inc = parseInt(b.dataset.inc);
        if(!ZIKR_LIST_FULL.some(z=>z.id===id)||!Number.isSafeInteger(inc)||inc<1||inc>1000)return;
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
        if(!legacyCurrent()||!ZIKR_LIST_FULL.some(z=>z.id===b.dataset.id))return;
        userData.zikrCounters ||= {}; userData.zikrCounters[b.dataset.id] = 0;
        saveUserData();
        window.refreshZikrLiveCounters();
    }));
    const addSalawat = (amount) => {
        if(!legacyCurrent())return;
        const inc = Math.max(1, Math.min(1000, parseInt(amount, 10) || 1));
        if(!recordSalawatCount(inc))return;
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
        if(!legacyCurrent()||!recordSalawatCount(0))return;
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
