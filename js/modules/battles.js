// Переключение разделов сиры: активной остаётся только одна вкладка.
const prophetStoryTabs = [...document.querySelectorAll('[data-prophet-tab]')];
const prophetStorySections = {
    early: 'prophetEarly',
    revelation: 'prophetRevelation',
    mecca: 'prophetMecca',
    medina: 'prophetMedina',
    farewell: 'prophetFarewell'
};
const prophetStoryCompleteId = 'prophet_story';
const prophetStoryChapterId = name => 'prophet_story:' + name;
let activeProphetStoryTab = 'early';
function alreadyReadProphetChapter(key, progress = userData.readEducationalStories || []) {
    return progress.includes(prophetStoryCompleteId) || progress.includes(prophetStoryChapterId(key));
}
function setProphetStoryTab(tabName) {
    if (!Object.hasOwn(prophetStorySections, tabName)) return;
    activeProphetStoryTab = tabName;
    prophetStoryTabs.forEach(t => {
        const active = t.dataset.prophetTab === tabName;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', active ? 'true' : 'false');
        t.tabIndex = active ? 0 : -1;
    });
    Object.entries(prophetStorySections).forEach(([key, id]) => {
        const section = document.getElementById(id);
        if (section) section.style.display = key === tabName ? 'block' : 'none';
    });
    updateProphetStoryReadButton();
}
prophetStoryTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => setProphetStoryTab(tab.dataset.prophetTab));
    tab.addEventListener('keydown', event => {
        if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key)) return;
        event.preventDefault();
        const rtl = document.documentElement?.dir === 'rtl';
        const delta = event.key === 'ArrowUp' ? -2 : event.key === 'ArrowDown' ? 2 :
            event.key === 'ArrowLeft' ? (rtl ? 1 : -1) : (rtl ? -1 : 1);
        const target = event.key === 'Home' ? 0 : event.key === 'End' ? prophetStoryTabs.length - 1 :
            (index + delta + prophetStoryTabs.length) % prophetStoryTabs.length;
        const next = prophetStoryTabs[target];
        setProphetStoryTab(next.dataset.prophetTab);
        next.focus?.();
    });
});

function updateProphetStoryReadButton() {
    const progress = userData.readEducationalStories || [];
    prophetStoryTabs.forEach(tab => {
        const read = alreadyReadProphetChapter(tab.dataset.prophetTab, progress);
        tab.classList.toggle('prophet-chapter-read', read);
        const check = tab.querySelector?.('.kun-sira-read');
        if (check) check.hidden = !read;
    });
    const total = Object.keys(prophetStorySections).length;
    const done = Object.keys(prophetStorySections).filter(key => alreadyReadProphetChapter(key, progress)).length;
    const count = document.getElementById('prophetStoryProgress');
    if (count) count.textContent = done + ' / ' + total;
    const meter = document.getElementById('prophetStoryMeter');
    if (meter) { meter.max = total; meter.value = done; }
    const button = document.getElementById('markProphetStoryRead');
    if (!button) return;
    const isRead = alreadyReadProphetChapter(activeProphetStoryTab, progress);
    button.classList.toggle('prophet-story-read', isRead);
    button.classList.toggle('secondary', !isRead);
    button.classList.toggle('success', isRead);
    button.disabled = isRead;
    button.innerHTML = '<i class="fas fa-check-circle"></i> ' +
        (isRead ? 'Прочитано' : 'Отметить как прочитанное') + ' · ' + done + ' / ' + total;
}
function completeProphetStoryIfReady() {
    if(window.kunWalletLegacyMutationAllowed?.()===false)return false;
    const progress = userData.readEducationalStories || [];
    if (progress.includes(prophetStoryCompleteId) ||
        !Object.keys(prophetStorySections).every(key => progress.includes(prophetStoryChapterId(key)))) return false;
    progress.push(prophetStoryCompleteId);
    unlockCardIfNotHave(prophetStoryCompleteId);
    if (typeof window.awardStars === 'function') window.awardStars(5, 'Изучение истории Пророка ﷺ', 'story:prophet:complete');
    if (typeof addXP === 'function') addXP(200);
    if (typeof showNotification === 'function') showNotification('Все главы изучены. Особая карточка открыта!');
    if (typeof checkAllAchievements === 'function') checkAllAchievements();
    return true;
}
function markActiveProphetChapterRead() {
    if(window.kunWalletLegacyMutationAllowed?.()===false){const m=window.kunWalletManagedPractice;if(!m?.ready())return;const chapter=activeProphetStoryTab;return m.story('sira',chapter).then(r=>{if(r&&m.active())updateProphetStoryReadButton();});}
    if (alreadyReadProphetChapter(activeProphetStoryTab)) return;
    userData.readEducationalStories ||= [];
    userData.readEducationalStories.push(prophetStoryChapterId(activeProphetStoryTab));
    completeProphetStoryIfReady();
    updateProphetStoryReadButton();
    if (typeof saveUserData === 'function') saveUserData();
}
document.getElementById('markProphetStoryRead')?.addEventListener('click', markActiveProphetChapterRead);

setProphetStoryTab('early');
window.addEventListener('kun:entry-ready', () => {
    // Restore legacy completion without XP or stars, and complete a set of
    // five chapters that may have come together during account sync.
    const progress = userData.readEducationalStories || [];
    if (progress.includes(prophetStoryCompleteId)) unlockCardIfNotHave(prophetStoryCompleteId);
    else if (completeProphetStoryIfReady() && typeof saveUserData === 'function') saveUserData();
    updateProphetStoryReadButton();
});

// ========== ЛОГИКА БИТВ ==========
let currentBattle = 'badr';

const BATTLE_CONTENT = {
    badr: { name: 'Битва при Бадре', year: '2 г.х.', emoji: '⚔️', story: '<strong>Первое крупное сражение мусульман.</strong> 313 мусульман (2 коня и 70 верблюдов) против 1000 хорошо вооружённых курайшитов. Пророк ﷺ усердно молился о победе. Аллах ниспослал ангелов в помощь, и мусульмане одержали решительную победу. 70 курайшитов убиты, 70 взяты в плен. Погибло 14 мусульман.', result: 'Победа мусульман', ayah: '«Аллах помог вам при Бадре, когда вы были слабы» (3:123)' },
    uhud: { name: 'Битва при Ухуде', year: '3 г.х.', emoji: '🏹', story: '<strong>Курайшиты жаждали мести за Бадр.</strong> 3000 воинов против 700 мусульман. Пророк ﷺ поставил 50 лучников на горе с приказом не покидать позицию. Мусульмане начали побеждать, но лучники, увидев добычу, покинули пост. Халид ибн Валид (тогда ещё не мусульманин) ударил с тыла. Пророк ﷺ был ранен, его дядя Хамза убит.', result: 'Поражение (урок)', ayah: '«Аллах сдержал Своё обещание, когда вы уничтожали их с Его дозволения» (3:152)' },
    khandaq: { name: 'Битва у Рва (Хандак)', year: '5 г.х.', emoji: '🕳️', story: '<strong>Союз 10 000 врагов осадил Медину.</strong> По совету Салмана аль-Фариси мусульмане вырыли ров вокруг города. Враг не мог его преодолеть. Осада длилась около месяца. Аллах послал сильный ветер и холод, который разрушил лагерь союзников и заставил их отступить.', result: 'Победа без боя', ayah: '«О те, которые уверовали! Вспомните милость Аллаха, когда к вам пришли войска, и Мы послали на них ветер и воинов, которых вы не видели» (33:9)' },
    khaybar: { name: 'Битва при Хайбаре', year: '7 г.х.', emoji: '🏰', story: '<strong>Поход против иудейских крепостей Хайбара.</strong> Крепости были хорошо укреплены. Пророк ﷺ сказал: «Завтра я вручу знамя человеку, который любит Аллаха и Его Посланника». Знамя было вручено Али ибн Абу Талибу. Он проявил невиданную храбрость, выбил ворота крепости и мусульмане одержали победу.', result: 'Победа', ayah: '«Он — Тот, Кто удалил их и вложил в ваши сердца гнев» (59:2)' },
    mutah: { name: 'Битва при Муте', year: '8 г.х.', emoji: '🛡️', story: '<strong>Первое столкновение с Византией.</strong> 3000 мусульман против 200 000 византийцев и арабов-христиан. Пророк ﷺ назначил командирами Зайда ибн Харису, затем Джафара, затем Абдуллаха ибн Раваху. Все трое пали смертью храбрых. Знамя подхватил Халид ибн Валид, который мастерски отвёл войско с минимальными потерями.', result: 'Тактическое отступление', ayah: '«Сражайтесь с теми, кто не верует в Аллаха и в Последний день» (9:29)' },
    hunain: { name: 'Битва при Хунайне', year: '8 г.х.', emoji: '🏔️', story: '<strong>После завоевания Мекки племена Хавазин устроили засаду в долине.</strong> 12 000 мусульман попали под град стрел. Многие обратились в бегство. Пророк ﷺ остался на месте, призывая: «Я — Пророк, это правда! Я — сын Абдуль-Мутталиба!» Ансары сплотились вокруг него, и враг был разбит. Захвачены огромные трофеи.', result: 'Победа', ayah: '«Аллах даровал вам победу во многих местах и в день Хунайна» (9:25)' },
    tabuk: { name: 'Поход на Табук', year: '9 г.х.', emoji: '🔥', story: '<strong>Самый тяжёлый поход в сильную жару.</strong> 30 000 мусульман выступили против Византии. Многие лицемеры уклонились под разными предлогами. Верующие жертвовали много имущества (Усман снарядил целую армию). Когда мусульмане дошли до Табука, византийцы отступили, испугавшись. Это укрепило авторитет Ислама на севере Аравии.', result: 'Без боя', ayah: '«О те, которые уверовали! Сражайтесь с неверными, которые находятся вблизи вас» (9:123)' }
};

// Связываем исторический раздел с прохождением соответствующего этапа армии.
const CAMPAIGN_TO_BATTLE = { badr:'badr', uhud:'uhud', khandaq:'khandaq', khaybar:'khaybar', mutah:'mutah', fath:'fath', hunain:'hunain', tabuk:'tabuk', yarmouk:'yarmouk', qadisiyyah:'qadisiyyah', hattin:'hattin', aynjalut:'aynjalut' };
function getArmyCampaignState(){if(window.kunWalletLegacyMutationAllowed?.()===false){const t=window.kunWalletManagedPractice?.treasury();return {units:t?.units||0,completed:t?.stages||[]};}try{return JSON.parse(localStorage.getItem('kun_army_v3')||'{}');}catch(_){return {};}}
function isCampaignBattleUnlocked(battleId){const state=getArmyCampaignState();const campaignId=Object.keys(CAMPAIGN_TO_BATTLE).find(k=>CAMPAIGN_TO_BATTLE[k]===battleId);return !!campaignId && Array.isArray(state.completed) && state.completed.includes(campaignId);}
const BATTLE_MINI_ART={badr:'x-badr',uhud:'x-uhud',khandaq:'x-khandaq',khaybar:'x-khaybar',mutah:'x-muta',fath:'x-kaaba',hunain:'x-hunain',tabuk:'x-tabuk',yarmouk:'x-campaign-shield',qadisiyyah:'x-history-scroll',hattin:'x-army-flag',aynjalut:'flag'};
let battleFromArmy=false,battleListScroll=0;
function battleEscape(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function refreshBattleTabs(){
  const tabs=document.querySelector('.battle-tabs');if(!tabs)return;
  if(Array.isArray(window.ISLAMIC_BATTLES)&&window.ISLAMIC_BATTLES.length){
    const read=userData.battlesRead||[];
    tabs.innerHTML=window.ISLAMIC_BATTLES.map((b,index)=>{const id=b.id.replace(/^battle_/,'');const unlocked=isCampaignBattleUnlocked(id),done=read.includes(id);const status=done?'Изучено':unlocked?'Доступно':'Через Армию';return `<button class="battle-tab ${id===currentBattle&&unlocked?'active':''} ${unlocked?'':'is-locked'}" data-battle="${id}" type="button" ${unlocked?'':'disabled'} aria-label="${battleEscape(b.name)} — ${status}"><span class="battle-mini" data-em-art="${BATTLE_MINI_ART[id]||'x-history-scroll'}" aria-hidden="true"></span><span class="battle-tile-copy"><b>${battleEscape(b.name)}</b><small>${battleEscape(b.year||'')}</small><em class="battle-tile-status ${done?'is-read':unlocked?'is-ready':''}">${done?'✓ ':unlocked?'• ':''}${status}</em></span></button>`;}).join('');
    window.ISLAMIC_BATTLES.forEach(b=>{const id=b.id.replace(/^battle_/,'');if(!BATTLE_CONTENT[id])BATTLE_CONTENT[id]={name:b.name,year:b.year||'',emoji:'⚔️',story:b.story||'',result:'Историческое событие',ayah:b.details||''};});
    tabs.querySelectorAll('.battle-tab').forEach(tab=>tab.addEventListener('click',()=>showBattleReader(tab.dataset.battle,false)));
  }
  updateBattlesProgress();
}
function openBattleOverview(restore=false){
  document.getElementById('battleReader').hidden=true;document.getElementById('battleOverview').hidden=false;battleFromArmy=false;refreshBattleTabs();
  if(restore)requestAnimationFrame(()=>(document.getElementById('kmViewport')||window).scrollTo({top:battleListScroll,behavior:'instant'}));else battleListScroll=0;
}
function showBattleReader(id,fromArmy=false){
  if(!isCampaignBattleUnlocked(id)||!BATTLE_CONTENT[id])return false;
  battleListScroll=document.getElementById('kmViewport')?.scrollTop??window.scrollY??0;currentBattle=id;battleFromArmy=fromArmy;
  document.getElementById('battleOverview').hidden=true;document.getElementById('battleReader').hidden=false;renderBattleContent(id);
  requestAnimationFrame(()=>(document.getElementById('kmViewport')||window).scrollTo({top:0,behavior:'instant'}));return true;
}
window.kunBattleReturnToList=function(){if(document.getElementById('battleReader').hidden||battleFromArmy)return false;openBattleOverview(true);return true;};
window.openBattleHistoryFromArmy=function(campaignId){const battleId=CAMPAIGN_TO_BATTLE[campaignId];if(!battleId||!isCampaignBattleUnlocked(battleId))return;openModule('battles');showBattleReader(battleId,true);};
document.getElementById('battleListBackBtn')?.addEventListener('click',()=>openBattleOverview(true));
document.getElementById('battleOpenArmyBtn')?.addEventListener('click',()=>openModule('army'));
document.addEventListener('army:battle-unlocked',refreshBattleTabs);

function renderBattleContent(battleId) {
    const raw = BATTLE_CONTENT[battleId];
    if (!raw) return;
    const battle = window.kunVerifiedCard?.({id:"battle_"+battleId, ...raw}) || raw;
    
    const container = document.getElementById('battleContentContainer');
    const unlocked = isCampaignBattleUnlocked(battleId);
    const isRead = (userData.battlesRead || []).includes(battleId);
    const markButton = document.getElementById('markBattleReadBtn');
    if (!unlocked) {
        container.innerHTML = '<div class="battle-locked-notice">🔒 Сначала пройдите соответствующий этап в разделе «Армия». После прохождения здесь откроются история битвы и карточка.</div>';
        document.getElementById('battleReadStatus').innerHTML = '<span>Событие пока закрыто в исторической кампании.</span>';
        markButton.disabled = true;
        document.getElementById('markBattleReadText').textContent = 'Сначала пройдите битву в Армии';
        updateBattlesProgress();
        return;
    }
    
    const battleImages = { badr: 'images/cards/badr-battle.png', uhud: 'images/cards/uhud.png', khandaq: 'images/cards/khandaq.jpg', khaybar: 'images/cards/khaybar.png' };
    const image = battleImages[battleId];
    container.innerHTML = `
        ${image ? `<div class="battle-art" style="background-image:linear-gradient(0deg,rgba(7,12,10,.88),rgba(7,12,10,.08)),url('${image}')"></div>` : `<div class="battle-art battle-art-fallback has-scene">${window.armySceneFor ? window.armySceneFor(battleId) : battle.emoji}</div>`}
        <div class="battle-detail-heading"><span class="battle-detail-emoji">${battle.emoji}</span><div><h3>${battle.name}</h3><p>${battle.year}</p></div></div>
        <div class="battle-story">${battle.sources ? (window.kunEscapeCardFact?.(battle.story) || battle.story) : battle.story}</div>
        ${window.kunCardSourcesHTML?.(battle) || ''}
        <div class="battle-result"><small>ИТОГ СОБЫТИЯ</small><strong>${battle.result}</strong></div>
        ${!battle.sources && battle.ayah ? `<blockquote class="battle-ayah"><span>📖</span><div>${battle.ayah}</div></blockquote>` : ''}
    `;
    
    const statusEl = document.getElementById('battleReadStatus');
    if (isRead) {
        statusEl.innerHTML = '<span class="battle-status-done"><i class="fas fa-check-circle"></i> Вы уже изучили это событие</span>';
        statusEl.className = 'battle-read-status is-done';
        document.getElementById('markBattleReadText').textContent = 'Уже прочитано';
        document.getElementById('markBattleReadBtn').disabled = true;
    } else {
        statusEl.innerHTML = '<span><i class="fas fa-book-open"></i> Изучите материал, затем отметьте прочтение</span>';
        statusEl.className = 'battle-read-status';
        document.getElementById('markBattleReadText').textContent = 'Отметить как прочитанное';
        document.getElementById('markBattleReadBtn').disabled = false;
    }
    
    updateBattlesProgress();
}

function updateBattlesProgress() {
    const read = userData.battlesRead || [];
    const ids=(window.ISLAMIC_BATTLES||[]).map(b=>b.id.replace(/^battle_/,''));
    const count=ids.filter(id=>read.includes(id)).length,total=ids.length||12;
    document.getElementById('battlesReadCount').textContent=count;
    document.getElementById('battlesTotalCount').textContent=total;
    document.getElementById('battlesAvailableCount').textContent=ids.filter(isCampaignBattleUnlocked).length;
    document.getElementById('battlesProgressFill').style.width=(count/total*100)+'%';
}

document.getElementById('markBattleReadBtn')?.addEventListener('click', () => {
    if(window.kunWalletLegacyMutationAllowed?.()===false){const m=window.kunWalletManagedPractice;if(!m?.ready())return;const id=currentBattle;return m.story('battle',id).then(r=>{if(r&&m.active())renderBattleContent(id);});}
    if (!isCampaignBattleUnlocked(currentBattle)) { showNotification('Сначала пройдите этот этап в разделе «Армия».'); return; }
    if (!userData.battlesRead) userData.battlesRead = [];
    if (!userData.battlesRead.includes(currentBattle)) {
        userData.battlesRead.push(currentBattle);
        
        // История начисляет только собственный XP и звёзды. Карточка выдаётся в Армии.

        addXP(150);
        if (typeof window.awardStars === 'function') window.awardStars(3, 'Изучение исторического события', 'battle:'+currentBattle);
        showNotification(`⚔️ Битва «${BATTLE_CONTENT[currentBattle].name}» прочитана! +150 XP`);
        showFirework(`⚔️ ${BATTLE_CONTENT[currentBattle].name}!`);
        
        saveUserData();
        renderBattleContent(currentBattle);
        checkAllAchievements();
    }
});

// Инициализация
setTimeout(() => {
    if (!userData.battlesRead) userData.battlesRead = [];
    refreshBattleTabs();
    if(!document.getElementById('battleReader').hidden)renderBattleContent(currentBattle);
}, 300);
