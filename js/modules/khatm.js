function populateSuraSelect() {
    const s = document.getElementById('suraSelect'); if (!s) return;
    s.innerHTML = '<option value="">-- Выберите суру --</option>';
    SURA_NAMES_RU.forEach((n, i) => { const o = document.createElement('option'); o.value = i + 1; o.textContent = `${i + 1}. ${n}`; s.appendChild(o); });
}
// Синхронизация позиции Хатма с реальной страницей Корана.
let khatmSyncRequest = 0;
async function syncKhatmSurahFromPage(page) {
    if(window.kunWalletLegacyMutationAllowed?.()===false)return;
    const k = userData.khatm || (userData.khatm = {});
    const safePage = Math.min(604, Math.max(1, Math.trunc(Number(page) || 1)));
    const requestId = ++khatmSyncRequest;
    k.currentPage = safePage;
    try {
        const res = await fetch(`https://api.alquran.cloud/v1/page/${safePage}/quran-uthmani`);
        if (!res.ok) throw new Error('Quran API unavailable');
        const json = await res.json();
        const first=json?.code===200?window.KunWalletManagedKhatm?.coverageRowsFromRemote?.(safePage,json?.data)?.[0]:null;
        if(!first)throw new Error('Invalid Quran page identity');
        // Не позволяем более старому запросу перезаписать новую позицию.
        if (requestId !== khatmSyncRequest || window.kunWalletLegacyMutationAllowed?.()===false || userData.khatm!==k) return;
        k.currentSura=first.surah;
        k.currentAyah=first.ayah;
    } catch (e) {
        // Офлайн: сохраняем страницу и последнюю достоверно известную суру.
    }
    if (requestId !== khatmSyncRequest || window.kunWalletLegacyMutationAllowed?.()===false || userData.khatm!==k) return;
    updateKhatmUI();
    saveUserData();
}
// A reading round and its lifetime-in-round credits are separate.
// Explicit restart only clears active progress, never rewards already earned.
function khatmIds(values, max) {
    return [...new Set((Array.isArray(values)?values:[]).filter(n=>Number.isInteger(n)&&n>=1&&n<=max))];
}
function newKhatmRewardLedger(round) {
    return {version:1, round, pages:[], surahs:[], activePages:[], uncertainPages:false};
}
function khatmRewardLedger(k) {
    const round=Number(k.completedKhatms)||0, r=k.rewardLedger;
    if(r?.version===1&&r.round===round) {
        const pages=khatmIds(r.pages,604), active=r.activePages===null?null:khatmIds(r.activePages,604);
        const ledger={version:1,round,pages,surahs:khatmIds([...(Array.isArray(r.surahs)?r.surahs:[]),...(Array.isArray(k.confirmedSurahs)?k.confirmedSurahs:[])],114),
            activePages:active!==null&&active.length===(Number(k.readPages)||0)?active:null,uncertainPages:r.uncertainPages!==false};
        if(active===null||active.length!==(Number(k.readPages)||0))ledger.uncertainPages=true;
        return k.rewardLedger=ledger;
    }
    const progress=Math.max(0,Number(k.readPages)||0), total=Math.max(0,Number(k.totalPagesRead)||0), ledger=newKhatmRewardLedger(round);
    ledger.surahs=khatmIds(k.confirmedSurahs,114);
    // Historical aggregate counters don't establish which page was paid.
    // Keep progress usable but don't reissue page rewards after a reset
    // of an ambiguous old round. Exact identities are tracked from now on.
    if(progress||total>round*604||k.resetAt){ledger.uncertainPages=true;ledger.activePages=progress?null:[];}
    return k.rewardLedger=ledger;
}
function resetKhatmPosition(k) {
    if(window.kunWalletLegacyMutationAllowed?.()===false)return;
    ++khatmSyncRequest;
    Object.assign(k, {readPages:0, currentPage:1, currentSura:1, currentAyah:1, confirmedSurahs:[]});
    writeKhatmJSON('qr_readpages', []);
}
function finishKhatm() {
    if(window.kunWalletLegacyMutationAllowed?.()===false)return;
    const k = userData.khatm;
    if (!k || checkKhatmCooldown()) return;
    if (Number(k.readPages) !== 604 && new Set(k.confirmedSurahs || []).size !== 114) return;
    k.completedKhatms = (Number(k.completedKhatms) || 0) + 1;
    k.totalPagesRead = Math.max(Number(k.totalPagesRead) || 0, k.completedKhatms * 604);
    k.lastCompletion = new Date().toISOString();
    resetKhatmPosition(k);
    k.resetAt=0;
    k.rewardLedger=newKhatmRewardLedger(k.completedKhatms);
    const sequential = typeof window.kunQueueReward === 'function';
    addXP(1000,{quiet:sequential});
    const before = new Set(userData.unlockedCards || []);
    checkKhatmCards();
    if (sequential) {
        const after = new Set(userData.unlockedCards || []);
        const cards = (window.getAllCollectionCards?.() || []).filter(c=>after.has(c.id)&&!before.has(c.id));
        window.kunQueueReward({cards});
    }
    window.checkAllAchievements?.();
    window.checkEasterEggs?.();
    updateKhatmUI();
    saveUserData();
    if (sequential) {
        if (k.completedKhatms !== 1) window.kunQueueReward({achievements:[{id:'khatm-complete-'+k.completedKhatms,name:k.completedKhatms+'-й хатм завершён'}]});
    } else showFirework(`🎉 ${k.completedKhatms}-й ХАТМ ЗАВЕРШЁН!`);
}
function advanceKhatmPages(count) {
    if(window.kunWalletLegacyMutationAllowed?.()===false)return;
    if (checkKhatmCooldown()) return;
    const k = userData.khatm || (userData.khatm = {readPages:0,currentSura:1,currentPage:1});
    const requested = Math.max(0, Math.trunc(Number(count) || 0));
    const old = Math.min(604, Math.max(0, Math.trunc(Number(k.readPages)||0)));
    const from = Math.min(604, Math.max(1, Math.trunc(Number(k.currentPage)||1)));
    const ledger=khatmRewardLedger(k), active=ledger.activePages===null?null:new Set(ledger.activePages);
    if (!requested || old===604) { if(old===604)finishKhatm();return; }
    const maxSteps=Math.min(604,active?requested:Math.min(requested,604-old));
    const traversed=[];
    let next=from;
    for(let i=0;i<maxSteps&&(!active||active.size<604);i++){
        const p=next;next=p%604+1;traversed.push(p);if(active)active.add(p);
    }
    if(!traversed.length)return;
    const credited=new Set(ledger.pages), newly=[];
    for(const p of traversed)if(!credited.has(p)){credited.add(p);newly.push(p);}
    ledger.pages=[...credited];
    if(active)ledger.activePages=[...active];
    k.readPages=active?active.size:old+traversed.length;
    const eligible=k.resetAt&&ledger.uncertainPages?[]:newly;
    const base=(Number(k.completedKhatms)||0)*604;
    const previous=Math.max(base,Number(k.totalPagesRead)||0,k.resetAt?base:base+old);
    k.totalPagesRead=Math.max(previous+eligible.length,base+k.readPages);
    // Record new credits before any callback which can save the profile.
    k.currentPage=next;
    const end=from+traversed.length-1;
    trackKhatmCompletedSurahs(from,Math.min(604,end));
    if(end>604)trackKhatmCompletedSurahs(1,end-604);
    if(eligible.length){
        window.completeDailyTask?.('read_quran');
        for(const p of eligible)window.kunRecordWeeklyQuran?.(Number(k.completedKhatms)||0,p,1);
        window.addArmyMerit?.('quran');
        addXP(typeof window.kunXPBudget==='function'?window.kunXPBudget('quran',eligible.length*5):eligible.length*5,{quiet:typeof window.kunQueueReward==='function'});
        addStarForPage();
    }
    if (k.readPages === 604) { finishKhatm(); return; }
    updateKhatmUI();
    saveUserData();
    syncKhatmSurahFromPage(k.currentPage);
}


// При продвижении по страницам Хатма автоматически фиксируем именно те суры,
// последним аятом которых завершилась прочитанная страница, и сразу выдаём
// карточку суры: нажимать «Завершить суру» не нужно. Данные страниц берутся из
// Quran API и кэшируются локально. Каждая страница обрабатывается отдельно:
// если часть запросов не удалась (нет сети, сбой API), удачные страницы всё равно
// засчитываются, а остальные остаются в очереди и повторяются при открытии
// хатма, при возвращении сети и при следующем нажатии. Карточки не выдаются «на глаз».
const KHATM_CACHE_KEY = 'khatm_surah_page_cache_v1';
const KHATM_PENDING_KEY = 'khatm_pending_pages_v1';
let khatmTrackBusy = false, khatmTrackAgain = false, khatmOfflineNoticeShown = false;

function readKhatmJSON(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem(key) || ''); return v ?? fallback; } catch (e) { return fallback; }
}
function writeKhatmJSON(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }

async function fetchKhatmPageRows(page, cache) {
    const validator=window.KunWalletManagedKhatm;
    // A previous release accepted unchecked cache records. Verify their exact
    // canonical identities before reusing them, including offline.
    if(!validator?.validCoverageRows||!validator?.coverageRowsFromRemote)throw new Error('Quran page identity unavailable');
    if(validator.validCoverageRows(page,cache[page]))return cache[page];
    delete cache[page];
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = setTimeout(() => { if (ctrl) ctrl.abort(); }, 10000);
    try {
        const response = await fetch(`https://api.alquran.cloud/v1/page/${page}/quran-uthmani`, ctrl ? { signal: ctrl.signal } : undefined);
        if (!response.ok) throw new Error('Не удалось получить данные страницы ' + page);
        const json = await response.json();
        const rows=json?.code===200?validator.coverageRowsFromRemote(page,json?.data):null;
        if(!rows)throw new Error('Неверные данные страницы '+page);
        cache[page] = rows;
        return rows;
    } finally { clearTimeout(timer); }
}

// Only a complete set of marked ayahs earns a surah card. A final page
// by itself cannot unlock a multi-page surah. Covers out-of-order reading,
// including pages shared by several surahs, without assuming previous pages.
function mergeKhatmPageCoverage(profile, rows){
    const coverage=profile.surahReadCoverage ||= {};
    const touched=new Set();
    for(const row of rows||[]){
        const n=Number(row.surah),a=Number(row.ayah),total=Number(row.total);
        if(!Number.isInteger(n)||n<1||n>114||!Number.isInteger(total)||total<1||total>286||!Number.isInteger(a)||a<1||a>total)continue;
        let entry=coverage[n];if(!entry||entry.total!==total)entry=coverage[n]={total,ayahs:[]};
        entry.ayahs ||= [];if(!entry.ayahs.includes(a))entry.ayahs.push(a);
        touched.add(n);
    }
    return [...touched].filter(n=>{const e=coverage[n],seen=new Set(e.ayahs);return seen.size===e.total&&Array.from({length:e.total},(_,i)=>i+1).every(a=>seen.has(a));});
}
async function trackKhatmCompletedSurahs(firstPage,lastPage){
    if(window.kunWalletLegacyMutationAllowed?.()===false)return;
    const profile=window.userData;if(!profile)return;
    // Pending read claims are owned by the profile; old device-global pending
    // keys are left untouched rather than awarded to an unverified profile.
    let pending=Array.isArray(profile.surahPendingPages)?profile.surahPendingPages:[];
    if(firstPage!=null){const from=Math.max(1,Math.min(604,Math.trunc(Number(firstPage)||1))),to=Math.max(from,Math.min(604,Math.trunc(Number(lastPage)||from)));for(let page=from;page<=to;page++)pending.push(page);}
    profile.surahPendingPages=[...new Set(pending.map(Number).filter(n=>Number.isInteger(n)&&n>=1&&n<=604))].sort((a,b)=>a-b);
    if(!profile.surahPendingPages.length)return;
    if(firstPage!=null)saveUserData();
    if(khatmTrackBusy){khatmTrackAgain=true;return;}
    khatmTrackBusy=true;
    try{
        do{
            khatmTrackAgain=false;
            if(window.userData!==profile||window.kunWalletLegacyMutationAllowed?.()===false)break;
            const stored=readKhatmJSON(KHATM_CACHE_KEY,{}),cache=stored&&typeof stored==='object'&&!Array.isArray(stored)?stored:{},completed=new Set(),processed=new Set(),failed=[];
            const queue=profile.surahPendingPages.slice();
            for(let i=0;i<queue.length;i+=4){
                const batch=queue.slice(i,i+4),settled=await Promise.allSettled(batch.map(page=>fetchKhatmPageRows(page,cache)));
                if(window.userData!==profile||window.kunWalletLegacyMutationAllowed?.()===false)return;
                settled.forEach((res,idx)=>{if(res.status==='fulfilled'){processed.add(batch[idx]);for(const n of mergeKhatmPageCoverage(profile,res.value))completed.add(n);}else failed.push(batch[idx]);});
                if(failed.length>=4)break;
            }
            writeKhatmJSON(KHATM_CACHE_KEY,cache);
            profile.surahPendingPages=(profile.surahPendingPages||[]).filter(n=>!processed.has(n));
            const unlocked=[];
            const replayed=profile.khatm?.resetAt?new Set(khatmRewardLedger(profile.khatm).surahs):new Set();
            [...completed].sort((a,b)=>a-b).forEach(n=>{try{if(!replayed.has(n)&&unlockSurahAchievement(n))unlocked.push(n);}catch(e){console.warn('Не удалось выдать карточку суры',n,e);}});
            if(unlocked.length&&typeof window.kunQueueReward==='function')window.checkAllAchievements?.();
            else if(unlocked.length&&typeof window.showNotification==='function')window.showNotification('Карточки завершённых сур добавлены в коллекцию.');
            if(profile.surahPendingPages.length&&!khatmOfflineNoticeShown&&typeof window.showNotification==='function'){khatmOfflineNoticeShown=true;window.showNotification('Не удалось проверить отмеченные страницы. Проверка продолжится при подключении к интернету.');}
            if(!profile.surahPendingPages.length)khatmOfflineNoticeShown=false;
            saveUserData();
        }while(khatmTrackAgain&&window.userData===profile);
    }catch(error){console.warn('Проверка отмеченных страниц отложена:',error);}finally{khatmTrackBusy=false;}
}
window.addEventListener('online', () => trackKhatmCompletedSurahs());
setTimeout(() => trackKhatmCompletedSurahs(), 4000);
window.trackKhatmCompletedSurahs = trackKhatmCompletedSurahs;

function unlockSurahAchievement(num) {
    if(window.kunWalletLegacyMutationAllowed?.()===false)return false;
    num = Math.trunc(Number(num));
    if (!Number.isInteger(num) || num < 1 || num > 114) return false;
    userData.unlockedSurahs ||= [];
    userData.unlockedCards ||= [];
    const wasSurahUnlocked = userData.unlockedSurahs.includes(num);
    const cardId = `su${num}`;
    const wasCardUnlocked = userData.unlockedCards.includes(cardId);
    if (wasSurahUnlocked && wasCardUnlocked) return false;
    if (!wasSurahUnlocked) userData.unlockedSurahs.push(num);
    if (!wasCardUnlocked) userData.unlockedCards.push(cardId);

    // Пророки, упомянутые в соответствующих сурах. Награда идемпотентна:
    // повторное чтение не выдаёт повторные карточки и не дублирует XP.
    const SURA_PROPHET_IDS = {
      2:[1,6,8,9,10,14,16,23],
      3:[1,3,6,8,9,10,14,15,21,22,23],
      4:[1,3,6,14,16,17,21,22,23],
      5:[14,16,23], 6:[3,6,8,9,10,11,12,14,15,16,17,18,19,20,21,22,23],
      7:[1,3,4,5,7,13,14,15], 9:[6,23,24],
      10:[3,14,20], 11:[3,4,5,6,7,9,11,13,14],
      12:[6,9,10,11], 14:[3,6,14], 15:[1,6,7],
      17:[1,6,8,9,10,14,16,17,21,23], 18:[14],
      19:[1,2,6,8,9,10,11,21,22,23], 20:[1,14,15],
      21:[1,2,3,5,6,7,8,9,10,12,14,16,17,18,19,20,21,22,23,25],
      22:[3,4,5,6,7,13,14], 23:[3,14,15,23],
      25:[3,4,5,6,7,13,14,15], 26:[3,4,5,6,7,13,14],
      27:[5,7,14,16,17], 28:[14,15], 29:[3,6,7,9,10,13,14,15],
      33:[24], 37:[3,6,8,14,15,18,20],
      38:[6,8,9,10,12,16,17,18,19,25], 40:[3,6,11,14,15], 43:[6,14,23],
      44:[14], 46:[4], 47:[24], 48:[24], 49:[24], 51:[3,6,14], 52:[24], 53:[6,14], 54:[3,4,5,7],
      57:[3,6,23], 61:[14,23], 62:[24], 66:[3,7], 68:[24], 69:[3,4,5],
      71:[3], 73:[14,24], 74:[24], 79:[14], 80:[24], 87:[6,14], 91:[5], 93:[24], 96:[24], 108:[24], 110:[24]
    };
    const prophetIds = (SURA_PROPHET_IDS[num] || []).filter(id => id !== 24);
    prophetIds.forEach(id => { if (typeof unlockProphet === 'function') unlockProphet(id); });
    const sequential = typeof window.kunQueueReward === 'function';
    if (sequential && !wasCardUnlocked) window.kunQueueReward({cards:[{id:cardId,name:SURA_NAMES_RU[num-1]}]});
    if (!wasSurahUnlocked && !wasCardUnlocked) {
        const surahName = SURA_NAMES_RU[num-1];
        addXP(100,{quiet:sequential});
        if (!sequential) showNotification(`📖 Сура «${surahName}» открыта! Карточка суры${prophetIds.length ? ' и карточки упомянутых пророков' : ''} добавлены в коллекцию · +100 XP`);
    } else if (!wasCardUnlocked && !sequential) {
        showNotification(`🎴 Карточка суры «${SURA_NAMES_RU[num-1]}» добавлена в коллекцию.`);
    }
    saveUserData();
    if (typeof saveLocalBackup === 'function') saveLocalBackup();
    if (typeof updateCollectionBadge === 'function') updateCollectionBadge();
    if (typeof renderCollection === 'function') renderCollection();
    return !wasCardUnlocked;
}
function completeCurrentSurah() {
    if(window.kunWalletLegacyMutationAllowed?.()===false)return;
    if (checkKhatmCooldown()) return;
    const k = userData.khatm;
    const cur = Number(k.currentSura) || 1;
    if (!Number.isInteger(cur) || cur < 1 || cur > 114) return;
    ++khatmSyncRequest;
    const ledger=khatmRewardLedger(k);
    k.confirmedSurahs ||= [];
    const firstConfirm=!k.confirmedSurahs.includes(cur), firstCredit=firstConfirm&&!ledger.surahs.includes(cur);
    if(firstConfirm)k.confirmedSurahs.push(cur);
    if(firstCredit){
        ledger.surahs.push(cur);
        // Replay advances the reader but must not restore incomplete legacy
        // reward markers or re-trigger prophet/achievement unlock paths.
        unlockSurahAchievement(cur);
        if(cur<114)addXP(50*cur,{quiet:typeof window.kunQueueReward==='function'});
    }
    if (k.confirmedSurahs.length === 114) { finishKhatm(); return; }
    // Переход к последней суре сам по себе не означает полный хатм.
    k.currentSura = cur === 114 ? SURA_NAMES_RU.findIndex((_, i) => !k.confirmedSurahs.includes(i+1)) + 1 : cur + 1;
    k.currentAyah = 1;
    k.currentPage = window.khatmSurahStart?.(k.currentSura) || 1;
    if (typeof window.kunQueueReward==='function') {
        if(firstCredit)window.checkAllAchievements?.();
    } else showNotification(`📖 Сура «${SURA_NAMES_RU[cur-1]}» завершена. Отмечено ${k.confirmedSurahs.length} из 114.`);
    updateKhatmUI();
    saveUserData();
}
function checkKhatmCooldown() {
    const k = userData.khatm || {};
    if (!k.lastCompletion) return false;
    const daysPassed = (Date.now() - new Date(k.lastCompletion).getTime()) / 86400000;
    return daysPassed < 7;
}
function updateKhatmUI() {
    const k = userData.khatm || { readPages: 0, completedKhatms: 0, period: 30, currentSura: 1, currentPage: 1 };
    const setText = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
    setText('completedKhatmsDisplay', k.completedKhatms || 0);
    setText('readPages', k.readPages || 0);
    const periodEl = document.getElementById('khatmPeriod'); if (periodEl) periodEl.value = k.period || 30;
    const sura = k.currentSura || 1, page = k.currentPage || 1;
    setText('currentPositionDisplay', `Сура: ${sura}. ${SURA_NAMES_RU[sura-1] || '—'} | Страница: ${page}${k.currentAyah ? ' | Аят: '+k.currentAyah : ''}`);
    const suraEl = document.getElementById('suraSelect'); if (suraEl) suraEl.value = sura;
    const pageEl = document.getElementById('pageInput'); if (pageEl) pageEl.value = page;
    const prog = ((k.readPages || 0) / 604) * 100;
    const fillEl = document.getElementById('khatmProgressFill'); if (fillEl) fillEl.style.width = prog + '%';
    setText('khatmProgressText', prog.toFixed(1) + '%');
    // Обновляем круговое кольцо
    var ring = document.getElementById('khatmRingProgress');
    if (ring) ring.setAttribute('stroke-dashoffset', String(490 - (prog / 100) * 490));
    const ppd = 604 / (k.period || 30);
    setText('pagesPerDay', ppd.toFixed(1));
    const goalEl = document.getElementById('dailyGoalText'); if (goalEl) goalEl.textContent = `Читать ${ppd.toFixed(1)} страниц в день`;
    const remainingEl = document.getElementById('remainingText'); if (remainingEl) remainingEl.textContent = `Осталось: ${604 - (k.readPages || 0)} стр.`;
    const cooldown = checkKhatmCooldown();
    const btns = ['addPageBtn', 'removePageBtn', 'addJuzBtn', 'resetKhatmBtn', 'completeSurahBtn'];
    btns.forEach(id => { const btn = document.getElementById(id); if (btn) btn.disabled = cooldown; });
    const msg = document.getElementById('khatmCooldownMsg');
    if (msg && cooldown) {
        const daysLeft = Math.ceil(7 - (Date.now() - new Date(k.lastCompletion).getTime()) / 86400000);
        msg.textContent = `⏳ Перерыв после хатма: ${daysLeft} дн. осталось`;
    } else if (msg) { msg.textContent = ''; }
}
function checkKhatmCards() {
    if(window.kunWalletLegacyMutationAllowed?.()===false)return;
    const completed = Number(userData.khatm?.completedKhatms) || 0;
    if (completed >= 1) unlockCardIfNotHave('mira_isra');
    for (const n of [1,5,10,25,50,100]) {
        if (completed >= n) unlockCardIfNotHave('k' + n);
    }
}
window.addEventListener('kun:entry-ready', () => {
    if(window.kunWalletLegacyMutationAllowed?.()===false)return;
    // В ранних версиях счётчик останавливался на 604.
    if (Number(userData.khatm?.readPages) === 604 && !checkKhatmCooldown()) finishKhatm();
    else checkKhatmCards();
    if (userData.totalZikrOverall >= 50000 || userData.totalSalawat >= 50000) checkZikrAchievements();
});
function addStarForPage() {
    if(window.kunWalletLegacyMutationAllowed?.()===false)return false;
    if (typeof window.awardStars === 'function') {
        userData.quranPagesRewarded = (Number(userData.quranPagesRewarded)||0) + 1;
        return window.awardStars(1, 'Чтение страницы Корана', 'quran:page-read:'+userData.quranPagesRewarded,{quiet:typeof window.kunQueueReward==='function'});
    }
    if (!userData.stars) userData.stars = { totalStars: 0, lastClaimDate: '', unlockedRanks: [] };
    userData.stars.totalStars = (userData.stars.totalStars || 0) + 1;
    checkSahabiCards(); saveUserData(); if (typeof updateStarsUI === 'function') updateStarsUI();
}
function checkSahabiCards() {
    if(window.kunWalletLegacyMutationAllowed?.()===false)return;
    const totalStars = userData.stars?.totalStars || 0;
    SAHABI_DATA.forEach(s => { if (totalStars >= s.starsRequired) unlockCardIfNotHave(`s${s.id}`); });
}
document.getElementById('completeSurahBtn')?.addEventListener('click', () => {
    if(window.kunWalletLegacyMutationAllowed?.()===false)return; 
    if (checkKhatmCooldown()) { showNotification('⏳ Сейчас перерыв после хатма!'); return; }
    const cur = userData.khatm?.currentSura || 1;
    if (confirm(`Завершить суру «${SURA_NAMES_RU[cur-1]}»?`)) completeCurrentSurah(); 
});
document.getElementById('addPageBtn')?.addEventListener('click', () => {
    if(window.kunWalletLegacyMutationAllowed?.()===false)return;
    if (checkKhatmCooldown()) { showNotification('⏳ Сейчас перерыв после хатма!'); return; }
    advanceKhatmPages(1);
});
document.getElementById('addJuzBtn')?.addEventListener('click', () => {
    if(window.kunWalletLegacyMutationAllowed?.()===false)return;
    if (checkKhatmCooldown()) { showNotification('⏳ Сейчас перерыв после хатма!'); return; }
    advanceKhatmPages(20);
});
document.getElementById('removePageBtn')?.addEventListener('click', () => {
    if(window.kunWalletLegacyMutationAllowed?.()===false)return;
    if (checkKhatmCooldown()) { showNotification('⏳ Сейчас перерыв после хатма!'); return; }
    const k = userData.khatm || (userData.khatm = {});
    const current = Math.max(0, Math.trunc(Number(k.readPages)||0));
    if (current <= 0) return;
    const ledger=khatmRewardLedger(k);
    k.readPages=current-1;
    k.currentPage=ledger.activePages?.length?ledger.activePages.pop():((Number(k.currentPage)||1)===1?604:k.currentPage-1);
    // Undo changes active progress, not the previously granted reward ledger.
    k.totalPagesRead=Math.max((Number(k.completedKhatms)||0)*604+k.readPages,Number(k.totalPagesRead)||0);
    writeKhatmJSON('qr_readpages', readKhatmJSON('qr_readpages', []).filter(pg => pg !== k.currentPage));
    updateKhatmUI(); saveUserData(); syncKhatmSurahFromPage(k.currentPage);
});
// Legacy clients keep an account-local reward ledger. Old aggregate-only
// page history is conservatively nonrewardable within the reset round.
function restartUncreditedLegacyKhatm() {
    if(window.kunWalletLegacyMutationAllowed?.()===false || checkKhatmCooldown())return false;
    const k=userData.khatm;
    if(!k)return false;
    const ledger=khatmRewardLedger(k);
    const owned=Array.isArray(userData.unlockedCards)?userData.unlockedCards.filter(id=>typeof id==='string'&&/^su[1-9]\d{0,2}$/.test(id)).map(id=>Number(id.slice(2))):[];
    // Lifetime unlocks are a useful conservative clue only in the first
    // Khatm. In genuine later rounds, they predate the current round and
    // cannot suppress a previously uncredited manual round reward.
    if(ledger.round===0)ledger.surahs=khatmIds([...ledger.surahs,...(Array.isArray(userData.unlockedSurahs)?userData.unlockedSurahs:[]),...owned],114);
    ledger.activePages=[];
    // Keep cumulative totals and completed reading/reward records intact.
    k.totalPagesRead=Math.max((Number(k.completedKhatms)||0)*604+(Number(k.readPages)||0),Number(k.totalPagesRead)||0);
    k.resetAt=Math.max(Date.now(),(Number(k.resetAt)||0)+1);
    resetKhatmPosition(k);
    writeKhatmJSON('qr_last',{p:1,s:1,a:1,t:Date.now()});
    updateKhatmUI();saveUserData();return true;
}
document.getElementById('resetKhatmBtn')?.addEventListener('click', () => {
    if(window.kunWalletLegacyMutationAllowed?.()===false)return;
    if (checkKhatmCooldown()) { showNotification('⏳ Сейчас перерыв после хатма!'); return; }
    if (!confirm('Начать личный хатм заново? Текущий прогресс будет сброшен, чтение начнётся с Аль-Фатихи (стр. 1, аят 1). Закладки, завершённые хатмы, карточки, звёзды и групповой хатм сохранятся.'))return;
    if (!restartUncreditedLegacyKhatm())showNotification('Не удалось сбросить личный хатм. Попробуйте позже.');
    else showNotification('Чтение начинается с Аль-Фатихи.');
});
document.getElementById('khatmPeriod')?.addEventListener('change', e => { if(window.kunWalletLegacyMutationAllowed?.()===false)return; userData.khatm.period = parseInt(e.target.value); updateKhatmUI(); saveUserData(); });
document.getElementById('setPageBtn')?.addEventListener('click', () => {
    if(window.kunWalletLegacyMutationAllowed?.()===false)return;
    const pageEl = document.getElementById('pageInput');
    const p = Math.trunc(Number(pageEl?.value));
    if (p >= 1 && p <= 604) {
        const k = userData.khatm || (userData.khatm = {});
        k.currentPage = p;
        updateKhatmUI(); saveUserData(); syncKhatmSurahFromPage(p);
        showNotification('📌 Позиция установлена');
    } else { showNotification('Введите страницу от 1 до 604'); }
});
document.getElementById('suraSelect')?.addEventListener('change', e => {
    if(window.kunWalletLegacyMutationAllowed?.()===false)return;
    const n = Number(e.target.value);
    if (n < 1 || n > 114) return;
    ++khatmSyncRequest;
    userData.khatm.currentSura = n;
    userData.khatm.currentPage = window.khatmSurahStart?.(n) || 1;
    userData.khatm.currentAyah = 1;
    updateKhatmUI();
    saveUserData();
});
document.getElementById('savePositionBtn')?.addEventListener('click', () => { if(window.kunWalletLegacyMutationAllowed?.()===false)return; saveUserData(); showNotification('💾 Позиция сохранена'); });

function checkZikrAchievements() {
    if(window.kunWalletLegacyMutationAllowed?.()===false)return;
    const totalZ = Number(userData.totalZikrOverall || 0);
    const totalS = Number(userData.totalSalawat || 0);
    if ((totalZ >= 1000 && !userData.easterEggs?.ee_1000zikr) ||
        (userData.tasbihTotal >= 1000 && !userData.easterEggs?.ee_tasbih1000)) window.checkEasterEggs?.();
    if (totalZ >= 50000) {
        unlockCardIfNotHave('z1');
        unlockCardIfNotHave('mira_moon');
    }
    if (totalZ >= 100000) unlockCardIfNotHave('z2');
    if (totalZ >= 500000) unlockCardIfNotHave('z3');
    if (totalZ >= 1000000) unlockCardIfNotHave('z4');
    if (totalS >= 50000) unlockCardIfNotHave('sal1');
    if (totalS >= 100000) unlockCardIfNotHave('sal2');
    if (totalS >= 500000) unlockCardIfNotHave('sal3');
    if (totalS >= 1000000) unlockCardIfNotHave('sal4');
    if (typeof window.awardMilestoneStars === 'function') {
        window.awardMilestoneStars('zikr', totalZ, 100, 1);
        window.awardMilestoneStars('salawat', totalS, 100, 1);
    }
}

populateSuraSelect(); 
updateKhatmUI();

window.unlockSurahAchievement = unlockSurahAchievement; window.addStarForPage = addStarForPage;
