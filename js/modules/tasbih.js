// ========== КОНФИГУРАЦИЯ АУДИО ==========
const AUDIO_BASE_URL = 'https://raw.githubusercontent.com/Mgmdov/Kunmusliman/refs/heads/main/';
const TASBIH_AUDIO = {
    subhanallah: AUDIO_BASE_URL + 'subhanallah.mp3.m4a',
    alhamdulillah: AUDIO_BASE_URL + 'alhamdulillah.mp3.m4a',
    allahuakbar: AUDIO_BASE_URL + 'allahuakbar.mp3.m4a',
    astaghfirullah: AUDIO_BASE_URL + 'astaghfirullah.mp3.m4a',
    lailahaillallah: AUDIO_BASE_URL + 'lailahaillallah.pm3.m4a',  // ← исправлено!
   salawat: AUDIO_BASE_URL + 'salawat.mp3.m4a'
};

let tasbihSoundEnabled = true;
let currentAudio = null;

// Функция воспроизведения аудио
function playTasbihAudio(type) {
    if (!tasbihSoundEnabled) return;
    
    const audioUrl = TASBIH_AUDIO[type];
    if (!audioUrl) return;
    
    // Останавливаем предыдущее аудио, если играет
    if (currentAudio) {
        currentAudio.pause();
        currentAudio = null;
    }
    
    try {
        currentAudio = new Audio(audioUrl);
        currentAudio.play().catch(e => console.log('Ошибка воспроизведения:', e));
    } catch (e) {
        console.log('Аудио не поддерживается');
    }
}

function initTasbihSound() {
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        window.playTasbihSound = function() {
            if (audioContext.state === 'suspended') {
                audioContext.resume();
            }
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            oscillator.frequency.value = 800;
            oscillator.type = 'sine';
            gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.05);
            oscillator.start();
            oscillator.stop(audioContext.currentTime + 0.05);
        };
        return true;
    } catch (e) {
        return false;
    }
}

function tasbihFeedback(type) {
    if (navigator.vibrate) navigator.vibrate(10);
    
    // Воспроизводим голосовое аудио
    playTasbihAudio(type);
    
    // Если голос не загрузился — играем системный звук
    if (tasbihSoundEnabled && typeof window.playTasbihSound === 'function') {
        setTimeout(() => {
            if (!currentAudio || currentAudio.readyState === 0) {
                window.playTasbihSound();
            }
        }, 100);
    }
}

function toggleTasbihSound() {
    tasbihSoundEnabled = !tasbihSoundEnabled;
    localStorage.setItem('tasbih_sound', tasbihSoundEnabled);
    updateSoundButtonText();
    showNotification(tasbihSoundEnabled ? '🔊 Звук тасбиха включен' : '🔇 Звук тасбиха выключен');
}

function loadTasbihSoundSetting() {
    const saved = localStorage.getItem('tasbih_sound');
    if (saved !== null) {
        tasbihSoundEnabled = saved === 'true';
    }
}

function updateSoundButtonText() {
    const span = document.getElementById('tasbihSoundText');
    const icon = document.querySelector('#tasbihSoundToggleBtn i');
    if (span) {
        span.textContent = tasbihSoundEnabled ? 'Звук включен' : 'Звук выключен';
    }
    if (icon) {
        icon.className = tasbihSoundEnabled ? 'fas fa-volume-up' : 'fas fa-volume-mute';
    }
}

let tasbihCount = 0;

function updateTasbihStats() {
    const data = (typeof userData !== 'undefined' && userData) ? userData : {};
    const zikrEl = document.getElementById('tasbihTotalZikr');
    const salawatEl = document.getElementById('tasbihTotalSalawat');
    if (zikrEl) zikrEl.textContent = Number(data.totalZikrOverall) || 0;
    if (salawatEl) salawatEl.textContent = Number(data.totalSalawat) || 0;
}
window.updateTasbihStats = updateTasbihStats;

document.getElementById('tasbihSoundToggleBtn')?.addEventListener('click', toggleTasbihSound);

// Делегированный обработчик: работает даже если экран тасбиха был
// перерисован или открыт после первоначальной загрузки приложения.
document.addEventListener('click', (event) => {
    const button = event.target.closest('#tasbihBtn');
    if (!button || window.kunWalletLegacyMutationAllowed?.()===false) return;

    const select = document.getElementById('tasbihSelect');
    const selectedId = select ? select.value : 'subhanallah';
    if (typeof userData === 'undefined' || !userData || !(selectedId==='salawat'||Object.hasOwn(TASBIH_AUDIO,selectedId)||['subhanallah_wabihamdihi','subhanallah_alazim'].includes(selectedId))) return;

    tasbihFeedback(selectedId);
    tasbihCount++;
    userData.tasbihTotal = (Number(userData.tasbihTotal) || 0) + 1;
    const countEl = document.getElementById('tasbihCount');
    if (countEl) countEl.textContent = String(tasbihCount);

    if (selectedId === 'salawat') {
        recordSalawatCount(1);
        if (typeof window.addArmyMerit === 'function') window.addArmyMerit('salawat');
        if (typeof window.recordTreasureSalawat === 'function') window.recordTreasureSalawat();
        if (typeof window.awardMilestoneStars === 'function') window.awardMilestoneStars('salawat', userData.totalSalawat, 100, 1);
        if (typeof window.addXP === 'function') { var _x=window.kunXPBudget?window.kunXPBudget('salawat',10):10; if(_x>0) window.addXP(_x); }
        if (typeof window.checkMuhammadCardCondition === 'function') window.checkMuhammadCardCondition();
    } else {
        if (!userData.zikrCounters) userData.zikrCounters = {};
        userData.zikrCounters[selectedId] = (Number(userData.zikrCounters[selectedId]) || 0) + 1;
        userData.totalZikrOverall = (Number(userData.totalZikrOverall) || 0) + 1;
        if (typeof window.addArmyMerit === 'function') window.addArmyMerit('zikr');
        if (typeof window.recordTreasureZikr === 'function') window.recordTreasureZikr(1);
        if (typeof window.awardMilestoneStars === 'function') window.awardMilestoneStars('zikr', userData.totalZikrOverall, 100, 1);
        if (typeof window.addXP === 'function') { var _y=window.kunXPBudget?window.kunXPBudget('zikr',1):1; if(_y>0) window.addXP(_y); }
    }

    if (typeof window.saveUserData === 'function') window.saveUserData();
    if (typeof window.refreshZikrLiveCounters === 'function') window.refreshZikrLiveCounters();
    if (typeof window.checkZikrAchievements === 'function') window.checkZikrAchievements();
    updateTasbihStats();
    if (typeof window.updateHomeWidgets === 'function') window.updateHomeWidgets();
});

document.addEventListener('click', (event) => {
    if (event.target.closest('#tasbihResetBtn')) {
        tasbihCount = 0;
        const countEl = document.getElementById('tasbihCount');
        if (countEl) countEl.textContent = '0';
    }
    if (event.target.closest('#tasbihSaveBtn')) {
        if (typeof window.saveUserData === 'function') window.saveUserData();
        if (typeof window.showNotification === 'function') window.showNotification('✅ Прогресс сохранён!');
    }
});

setTimeout(() => {
    loadTasbihSoundSetting();
    updateSoundButtonText();
    updateTasbihStats();
    
    document.body.addEventListener('click', function initSound() {
        initTasbihSound();
        document.body.removeEventListener('click', initSound);
    }, { once: true });
}, 300);

// The Tasbih session is still one shared count; only the chosen preset changes.
// The same finger-follow carousel moves the phrase and visual count together.
(function initTasbihPager(){
    const select=document.getElementById('tasbihSelect');
    const card=select?.closest('.ios-card');
    const count=document.getElementById('tasbihCount');
    if(!select||!card||!count||select.closest('.kun-tasbih-picker'))return;
    const picker=document.createElement('div');
    picker.className='kun-tasbih-picker';
    const label=document.createElement('label');
    label.className='kun-dhikr-label';label.htmlFor='tasbihSelect';label.textContent='Выбрать зикр или салават';
    const row=document.createElement('div');row.className='kun-tasbih-navigation';
    const previous=document.createElement('button'), next=document.createElement('button');
    previous.type=next.type='button';previous.textContent='‹';next.textContent='›';
    previous.setAttribute('aria-label','Предыдущий зикр');next.setAttribute('aria-label','Следующий зикр');
    const hint=document.createElement('small');hint.textContent='Листайте влево или вправо';
    count.before(picker);picker.append(label,row,hint);row.append(previous,select,next);
    const viewport=document.createElement('div');viewport.className='kun-dhikr-viewport kun-tasbih-pages';
    count.before(viewport);
    const panels=[...select.options].map(option=>{
        const panel=document.createElement('div');panel.className='kun-tasbih-preset';panel.dataset.tasbihPage=option.value;
        const [arabic,...words]=option.textContent.split(' - ');
        const phrase=document.createElement('div');phrase.className='kun-tasbih-phrase';phrase.lang='ar';phrase.dir='rtl';phrase.textContent=arabic;
        const translation=document.createElement('div');translation.className='kun-tasbih-caption';translation.textContent=words.join(' - ');
        const preview=document.createElement('div');preview.className='kun-tasbih-visual';preview.setAttribute('aria-hidden','true');preview.textContent=count.textContent;
        panel.append(phrase,translation,preview);viewport.appendChild(panel);return {panel,preview};
    });
    count.classList.add('kun-tasbih-visual');
    function displayCount(index) {
        // Preserve the one original element and ID expected by counter logic.
        for(const item of panels){item.preview.textContent=String(tasbihCount);item.preview.hidden=false;}
        panels[index].preview.hidden=true;
        panels[index].panel.appendChild(count);
    }
    let changing=false;
    const pager=window.kunCreateDhikrPager(viewport,{
       eventRoot:card,
       enabled:()=>document.getElementById('module-tasbih')?.classList.contains('active'),
       acceptTarget:target=>!!target.closest('.kun-tasbih-pages,#tasbihBtn'),
       prepare:()=>{const value=String(tasbihCount);for(const item of panels)if(item.preview.textContent!==value)item.preview.textContent=value;},
       commit:index=>{
         displayCount(index);changing=true;select.selectedIndex=index;
         select.dispatchEvent(new Event('change',{bubbles:true}));changing=false;
       }
    });
    displayCount(select.selectedIndex);pager.snap(select.selectedIndex);
    select.addEventListener('change',()=>{if(!changing){displayCount(select.selectedIndex);pager.snap(select.selectedIndex);}});
    previous.addEventListener('click',()=>pager.step(-1));next.addEventListener('click',()=>pager.step(1));
})();
