if (!userData.fasting) userData.fasting = { days: [], total: 0 };
if (!userData.ramadan) userData.ramadan = { year: null, days: {} };

function updateFastingUI() {
    const today = (window.kunLocalDay?window.kunLocalDay():new Date().toISOString().split('T')[0]);
    const fastingDays = userData.fasting?.days || [];
    const todayFast = fastingDays.find(d => d.date === today);
    const todayEmoji = document.getElementById('fastingTodayEmoji');
    const todayText = document.getElementById('fastingTodayText');
    const toggleBtn = document.getElementById('toggleFastBtnText');
    if (todayFast) { todayEmoji.textContent = '✅'; todayText.textContent = 'Сегодня вы постились'; toggleBtn.textContent = 'Отменить отметку'; }
    else { todayEmoji.textContent = '🌙'; todayText.textContent = 'Сегодня не пост'; toggleBtn.textContent = 'Отметить пост'; }
    document.getElementById('fastingTotalDays').textContent = fastingDays.length;
    const date=window.kunFastingDate(today);
    const valid=new Set(fastingDays.map(d=>d?.date).filter(k=>window.kunFastingDate(k)&&k<=today));
    let streak=0;
    if(date){
        for(let d=new Date(date);;d.setDate(d.getDate()-1)){
            const key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
            if(!valid.has(key))break;
            streak++;
        }
    }
    document.getElementById('fastingStreak').textContent = streak;
    document.getElementById('fastingThisMonth').textContent = [...valid].filter(k=>k.slice(0,7)===today.slice(0,7)).length;
    // The disabled legacy inputs are hidden by the current design.
    const day = date?.getDay();
    document.getElementById('fastingMonday').checked = !!(day === 1 && todayFast);
    document.getElementById('fastingThursday').checked = !!(day === 4 && todayFast);
    document.getElementById('fastingWhiteDays').checked = !!(date && window.kunFastingIsWhiteDay(date) && todayFast);

}

// The authoritative Hijri implementation in ramadan.js owns all Ramadan
// records and rewards. Until it loads, render a harmless placeholder only.
function renderRamadanCalendar() {
    const container=document.getElementById('ramadanCalendar');
    if(container)container.textContent='Календарь Рамадана загружается…';
}
window.toggleRamadanDay = function() {};
document.getElementById('completeRamadanBtn')?.addEventListener('click', () => {
    showNotification('Дождитесь загрузки календаря Рамадана.');
});

document.getElementById('toggleFastTodayBtn')?.addEventListener('click', () => {
    if(window.kunWalletLegacyMutationAllowed?.()===false){const m=window.kunWalletManagedPractice;if(!m?.ready())return;const day=m.day(),marked=!userData.fasting?.days?.some(d=>d.date===day);return m.fasting('sunnah',day,{marked}).then(r=>{if(r&&m.active()){updateFastingUI();window.renderRamadanCalendar?.();}});}
    const today = (window.kunLocalDay?window.kunLocalDay():new Date().toISOString().split('T')[0]);
    if (!userData.fasting) userData.fasting = { days: [] };
    const fastingDays = userData.fasting.days || [];
    const idx = fastingDays.findIndex(d => d.date === today);
    if (idx !== -1) { fastingDays.splice(idx, 1); showNotification('Пост отменён'); }
    else { fastingDays.push({ date: today, type: 'sunnah' }); if (!userData.stars) userData.stars = { totalStars: 0 }; const awarded=window.awardStars?.(2, 'Добровольный пост', 'fasting:sunnah:'+today); if(awarded===true){addXP(50);showNotification('🌙 Пост отмечен! +50 XP, +2 ⭐');}else showNotification('🌙 Пост отмечен'); }
    userData.fasting.days = fastingDays; userData.fasting.total = fastingDays.length;
    saveUserData(); updateFastingUI(); checkSahabiCards(); updateHomeWidgets();
});

// Переключение вкладок
document.querySelectorAll('.fasting-tab').forEach(tab => {
    tab.addEventListener('click', () => {
        document.querySelectorAll('.fasting-tab').forEach(t => { t.style.background = '#F2F2F7'; t.style.color = '#007AFF'; });
        tab.style.background = '#007AFF'; tab.style.color = 'white';
        const tabName = tab.dataset.tab;
        document.getElementById('fastingRegularContent').style.display = tabName === 'regular' ? 'block' : 'none';
        document.getElementById('fastingRamadanContent').style.display = tabName === 'ramadan' ? 'block' : 'none';
        if (tabName === 'ramadan') renderRamadanCalendar();
    });
});

setTimeout(() => { updateFastingUI(); renderRamadanCalendar(); }, 300);
