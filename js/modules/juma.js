let currentMysteryCards = [];
let jumaFormDate = '';
function jumaDate(now = new Date()) {
    if(window.kunWalletLegacyMutationAllowed?.()===false&&window.kunWalletManagedPractice?.day())return window.kunWalletManagedPractice.day();
    return [now.getFullYear(), String(now.getMonth()+1).padStart(2,'0'), String(now.getDate()).padStart(2,'0')].join('-');
}
function jumaFriday(){return window.kunWalletLegacyMutationAllowed?.()===false?new Date(jumaDate()+'T00:00Z').getUTCDay()===5:new Date().getDay()===5;}
function updateJumaCheckboxesState() {
    const today = new Date(); const isFriday = jumaFriday();
    const kahfCheck = document.getElementById('jumaKahfCheck'), khutbaCheck = document.getElementById('jumaKhutbaCheck'), lockedMsg = document.getElementById('jumaLockedMessage'), hint = document.getElementById('jumaFridayOnlyHint'), claimBtn = document.getElementById('claimJumaCardBtn');
    if (jumaFormDate !== jumaDate(today)) {
        jumaFormDate = jumaDate(today);
        currentMysteryCards = [];
        document.getElementById('mysteryOverlay')?.classList.remove('active');
        if (kahfCheck) kahfCheck.checked = false;
        if (khutbaCheck) khutbaCheck.checked = false;
    }
    if (isFriday) {
        if (kahfCheck) kahfCheck.disabled = false; if (khutbaCheck) {khutbaCheck.disabled=true;khutbaCheck.checked=!!window.kunJumaKhutbaComplete?.();}
        if (lockedMsg) lockedMsg.style.display = 'none'; if (hint) { hint.textContent = '✅ Сегодня пятница! Отметьте выполненные дела.'; hint.style.color = '#34C759'; }
        updateJumaButton(); { const jb = document.getElementById('jumaBadge'); if (jb) jb.style.display = 'inline-block'; }
    } else {
        if (kahfCheck) { kahfCheck.disabled = true; kahfCheck.checked = false; } if (khutbaCheck) { khutbaCheck.disabled = true; khutbaCheck.checked = false; }
        if (lockedMsg) lockedMsg.style.display = 'block';
        const daysUntilFriday = (5 - today.getDay() + 7) % 7;
        const daysText = daysUntilFriday === 0 ? 'сегодня' : daysUntilFriday === 1 ? 'завтра' : `через ${daysUntilFriday} ${getDayWord(daysUntilFriday)}`;
        if (hint) { hint.textContent = `⏳ До пятницы осталось: ${daysText}`; hint.style.color = '#8E8E93'; }
        if (claimBtn) claimBtn.disabled = true; { const jb = document.getElementById('jumaBadge'); if (jb) jb.style.display = 'none'; }
    }
    refreshKhutbaChoices(isFriday);
}
function refreshKhutbaChoices(isFriday){
    const done=!!window.kunJumaKhutbaComplete?.();
    const chosen=window.kunJumaKhutbaMethod?.();
    document.querySelectorAll('[data-khutba-choice]').forEach(btn=>{btn.disabled=!isFriday||done;btn.setAttribute('aria-pressed',String(done&&btn.dataset.khutbaChoice===chosen));});
    const status=document.getElementById('jumaKhutbaStatus');if(status)status.textContent=done?'✓ Хутба подтверждена':'Пятничная хутба';
}
function getDayWord(n) { if (n % 10 === 1 && n % 100 !== 11) return 'день'; if (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) return 'дня'; return 'дней'; }
function getCurrentKhutbaIndex() { const saved = localStorage.getItem('juma_khutba_index'); if (saved) return parseInt(saved); return 0; }
function updateKhutbaForFriday() {
    const today = new Date(); const dayOfWeek = today.getDay(); const lastFriday = localStorage.getItem('last_friday_update'); const todayStr = jumaDate(today);
    if (dayOfWeek === 5 && lastFriday !== todayStr) { let index = getCurrentKhutbaIndex(); index = (index + 1) % JUMA_LINKS.length; localStorage.setItem('juma_khutba_index', index); localStorage.setItem('last_friday_update', todayStr); }
    const index = getCurrentKhutbaIndex(); const khutba = JUMA_LINKS[index];
    document.getElementById('khutbaTitle').textContent = khutba.title; document.getElementById('khutbaLink').href = khutba.url;
}
function checkFridayAndNotify() {
    const today = new Date();
    // Напоминание за день до пятницы, один раз за неделю и без навязчивого повторения при каждом запуске.
    if (today.getDay() === 4) {
        const key = `juma_reminder_shown_${jumaDate(today)}`;
        if (localStorage.getItem(key) !== 'true') {
            localStorage.setItem(key, 'true');
            const banner = document.createElement('div');
            banner.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top) + 14px);left:12px;right:12px;max-width:520px;margin:auto;background:#1c1c1e;border:1px solid #d6b875;border-radius:18px;padding:14px 18px;color:#f2dfad;font-weight:700;z-index:99999;cursor:pointer;box-shadow:0 12px 32px rgba(0,0,0,.3);text-align:center;';
            banner.innerHTML = '🌙 Завтра пятница — подготовьтесь к Джума';
            banner.onclick = () => { banner.remove(); openModule('juma'); };
            document.body.appendChild(banner); setTimeout(() => banner.remove(), 9000);
        }
    }
}
function getWeekNumber() { const now = new Date(); const start = new Date(now.getFullYear(), 0, 1); return Math.ceil((((now - start) / 86400000) + start.getDay() + 1) / 7); }
function claimedJuma() {
    if(window.kunWalletLegacyMutationAllowed?.()===false)return userData.lastJumaClaim===jumaDate();
    if (userData.lastJumaClaim) return userData.lastJumaClaim === jumaDate();
    // Старый ключ содержал номер недели без года. Переносим его только один раз.
    const legacy = 'juma_claimed_' + getWeekNumber();
    if (new Date().getDay() === 5 && userData.jumaCards?.length && localStorage.getItem(legacy) === 'true') {
        userData.lastJumaClaim = jumaDate();
        localStorage.removeItem(legacy);
        saveUserData();
        return true;
    }
    return false;
}
function canClaimJuma() {
    return jumaFriday() && jumaFormDate === jumaDate() &&
        document.getElementById('jumaKahfCheck')?.checked && !!window.kunJumaKhutbaComplete?.() && !claimedJuma();
}
function updateJumaButton() {
    const btn = document.getElementById('claimJumaCardBtn');
    if (!btn) return;
    btn.disabled = !canClaimJuma();
    if (new Date().getDay() === 5 && claimedJuma()) {
        const hint = document.getElementById('jumaFridayOnlyHint');
        if (hint) hint.textContent = 'Подарок этой пятницы уже получен.';
    }
}
function mysteryCardBack(i) {
    return `<button type="button" class="mystery-card" data-index="${i}" aria-label="Выбрать карточку ${i+1}"><span class="mystery-back-inner" aria-hidden="true"><span class="mystery-ornament">✧</span><span class="mystery-back-medallion"><span>✦</span></span><span class="mystery-back-label">ДЖУМА</span><span class="mystery-ornament mystery-ornament-bottom">✧</span></span></button>`;
}
function closeMysteryCards() {
    currentMysteryCards = [];
    document.getElementById('mysteryOverlay')?.classList.remove('active');
    document.getElementById('mysteryCards').innerHTML = '';
}
function showMysteryCards() {
    if (!canClaimJuma()) return;
    if(window.kunWalletLegacyMutationAllowed?.()===false){if(!window.kunWalletManagedPractice?.ready())return;currentMysteryCards=[null,null,null];document.getElementById('mysteryCards').innerHTML=[0,1,2].map(mysteryCardBack).join('');document.getElementById('mysteryOverlay').classList.add('active');return;}
    const pool = ALL_CARDS.filter(c => c.type === 'juma');
    const fresh = pool.filter(c => !userData.unlockedCards?.includes(c.id) && !userData.jumaCards?.some(jc => (typeof jc==='string'?jc:jc?.id) === c.id));
    const candidates=[...(fresh.length ? fresh : pool)];
    for(let i=candidates.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[candidates[i],candidates[j]]=[candidates[j],candidates[i]];}
    const cardsToShow=candidates.slice(0,3);
    if (!cardsToShow.length) return;
    currentMysteryCards = cardsToShow;
    const container = document.getElementById('mysteryCards');
    // No card-specific text, data, image or ARIA name is rendered before the choice.
    container.innerHTML = cardsToShow.map((_, i) => mysteryCardBack(i)).join('');
    document.getElementById('mysteryOverlay').classList.add('active');
}
document.getElementById('mysteryCards')?.addEventListener('click', (e) => {
    const card = e.target.closest('.mystery-card'); if (!card) return;
    if(window.kunWalletLegacyMutationAllowed?.()===false){const m=window.kunWalletManagedPractice,index=Number(card.dataset.index);if(!m?.ready()||!canClaimJuma())return;closeMysteryCards();return m.juma(index,true).then(r=>{if(r&&m.active()){updateJumaButton();window.showChestCardDetail?.(r.cardId,{reward:true});}});}
    const index = parseInt(card.dataset.index); const selected = currentMysteryCards[index];
    if (!selected || selected.type !== 'juma' || !canClaimJuma()) return;
    closeMysteryCards();
    userData.jumaCards ||= [];
    userData.jumaClaimCount = Math.max(Number(userData.jumaClaimCount)||0, userData.jumaCards.length) + 1;
    userData.lastJumaClaim = jumaDate();
    if (!userData.jumaCards.some(c => (typeof c === 'string' ? c : c?.id) === selected.id)) userData.jumaCards.push(selected);
    unlockCardIfNotHave(selected.id);
    updateJumaButton();
    window.checkAllAchievements?.();
    saveUserData();
    window.showChestCardDetail?.(selected.id, {reward:true});
});
document.getElementById('mysteryOverlay')?.addEventListener('click', (e) => { if (e.target === document.getElementById('mysteryOverlay')) closeMysteryCards(); });
document.getElementById('mysteryClose')?.addEventListener('click', closeMysteryCards);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('mysteryOverlay')?.classList.contains('active')) closeMysteryCards(); });
document.getElementById('jumaKahfCheck')?.addEventListener('change', function(e) { if (this.checked && !confirm('Ты точно прочитал(а) суру Аль-Кахф? Обманывать — харам.')) { this.checked = false; e.preventDefault(); } updateJumaButton(); });
document.querySelectorAll('[data-khutba-choice]').forEach(btn=>btn.addEventListener('click',()=>{if(btn.disabled)return; const method=btn.dataset.khutbaChoice;if(!confirm(method==='mosque'?'Подтвердить, что ты послушал(а) пятничную хутбу в мечети?':'Подтвердить, что ты посмотрел(а) пятничную хутбу?'))return; if(window.kunWalletLegacyMutationAllowed?.()===false){const m=window.kunWalletManagedPractice;if(!m?.ready())return;m.khutba(method).then(r=>{if(r&&m.active())updateJumaCheckboxesState();});return;}const result=window.kunConfirmJumaKhutba?.(method);if(result?.ok){const check=document.getElementById('jumaKhutbaCheck');if(check){check.checked=true;check.dispatchEvent(new Event('change',{bubbles:true}));}updateJumaCheckboxesState();}}));
document.getElementById('claimJumaCardBtn')?.addEventListener('click', () => {
    const today = new Date(); if (!jumaFriday()) { alert('🔒 Карту можно получить только в пятницу!'); return; }
    if (!document.getElementById('jumaKahfCheck')?.checked || !document.getElementById('jumaKhutbaCheck')?.checked) { alert('⚠️ Сначала прочитай суру Аль-Кахф и подтверди хутбу!'); return; }
    if (claimedJuma()) { updateJumaButton(); return; }
    showMysteryCards();
});
function refreshJumaDate() {
    if (jumaFormDate === jumaDate()) return;
    updateKhutbaForFriday();
    updateJumaCheckboxesState();
    checkFridayAndNotify();
}
setInterval(refreshJumaDate, 60000);
document.addEventListener('visibilitychange', refreshJumaDate);
updateKhutbaForFriday(); checkFridayAndNotify(); updateJumaCheckboxesState();
