let notificationInterval = null;

function updateLastSyncTime() {
    const lastSync = localStorage.getItem('last_sync');
    const span = document.getElementById('lastSyncTime');
    if (span) {
        if (lastSync) {
            const date = new Date(lastSync);
            span.textContent = `Последняя синхронизация: ${date.toLocaleDateString()} ${date.toLocaleTimeString().slice(0,5)}`;
        } else {
            span.textContent = 'Синхронизация не выполнялась';
        }
    }
}

function updateAccountInfo() {
    const byId = id => document.getElementById(id);
    const u = currentUser, profile = userData || {};
    const member = !!u && !u.isAnonymous;
    const set = (id, value) => { const el = byId(id); if (el) el.textContent = value; };
    const stats = value => String(Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0);
    const uid = member ? u.uid : '';
    set('settingsStatus', profile.nickname || (member ? u.displayName || 'Мусульманин' : 'Гость'));
    set('settingsSessionLabel', member ? 'Вы вошли в аккаунт' : 'Гостевой режим');
    set('settingsEmail', member ? u.email || '—' : '—');
    set('settingsIdDisplay', uid ? (uid.length > 10 ? uid.slice(0, 4) + '…' + uid.slice(-4) : uid) : '—');
    set('settingsStarsDisplay', stats(profile.stars?.totalStars));
    set('settingsStreakDisplay', stats(profile.streakData?.streak));
    set('settingsKhatmsDisplay', stats(profile.khatm?.completedKhatms));
    const avatar = byId('settingsAvatarDisplay');
    if (avatar && window.kunAvatarHTML) avatar.innerHTML = window.kunAvatarHTML(profile.avatar || '👤', 62);
    const nick = byId('settingsNickInput');
    if (nick && document.activeElement !== nick) nick.value = profile.nickname || '';
    const copy = byId('settingsCopyId');
    if (copy) copy.hidden = !uid;
    for (const [id, visible] of [['signOutBtnSettings', member], ['deleteAccountBtn', member], ['loginBtnSettings', !member]]) {
        const button = byId(id);
        if (button) button.style.display = visible ? 'block' : 'none';
    }
}

async function copySettingsProfileId() {
    const u = currentUser;
    if (!u || u.isAnonymous || !u.uid) return;
    try {
        await navigator.clipboard.writeText(u.uid);
        showNotification('ID скопирован');
    } catch (_) {
        if (currentUser?.uid === u.uid) prompt('Скопируйте полный ID профиля:', u.uid);
    }
}
document.getElementById('settingsCopyId')?.addEventListener('click', copySettingsProfileId);
document.getElementById('settingsEditNick')?.addEventListener('click', event => {
    const editor = document.getElementById('settingsNickEditor');
    if (!editor) return;
    editor.hidden = !editor.hidden;
    event.currentTarget.setAttribute('aria-expanded', String(!editor.hidden));
    if (!editor.hidden) document.getElementById('settingsNickInput')?.focus();
});
window.addEventListener('kun:entry-ready', updateAccountInfo);

function loadSettingsUI() { 
    const sel = document.getElementById('notificationInterval'); 
    if (sel && userData.settings) sel.value = userData.settings.zikrNotificationInterval || 0; 
    const hideAyahCheck = document.getElementById('hideAyahWidgetCheck');
    // Переносим старое значение из localStorage в основной профиль настроек.
    const legacyAyahSetting = localStorage.getItem('hide_ayah_widget');
    if (legacyAyahSetting !== null && window.kunWalletLegacyMutationAllowed?.()!==false) {
        if (!userData.settings) userData.settings = {};
        userData.settings.hideAyahWidget = legacyAyahSetting === 'true';
        localStorage.removeItem('hide_ayah_widget');
        if (typeof saveUserData === 'function') saveUserData();
    }
    if (hideAyahCheck) hideAyahCheck.checked = !!userData.settings?.hideAyahWidget;
    const ayahWidget = document.getElementById('ayahWidget');
    if (ayahWidget) ayahWidget.hidden = !!userData.settings?.hideAyahWidget;
    updateAccountInfo();
    const oldRank=document.getElementById('kunManagedRankSetting');if(oldRank)oldRank.remove();
    if(window.kunManagedReadAllowed?.()){
        const box=document.createElement('label');box.id='kunManagedRankSetting';box.style.cssText='display:flex;gap:12px;align-items:center;padding:12px';const chk=document.createElement('input');chk.type='checkbox';chk.checked=!!userData.hideFromLeaderboard;const txt=document.createElement('span');txt.textContent='Скрыть профиль в рейтинге';box.append(chk,txt);document.getElementById('module-settings')?.append(box);chk.onchange=async()=>{const want=chk.checked;chk.disabled=true;const ok=await window.toggleLeaderboardVisibility?.(want);if(!ok)chk.checked=!!userData.hideFromLeaderboard;chk.disabled=false;};
    }
    if (!localStorage.getItem('km.sand.enabled')) loadSavedTheme(); 
    updateLastSyncTime();
}

function loadSavedTheme() {
    const savedTheme = localStorage.getItem('muslim_tracker_theme') || 'dark';
    if (typeof window.applyTheme === 'function') window.applyTheme(savedTheme);
}

function restoreNotificationInterval() { 
    const int = userData.settings?.zikrNotificationInterval || 0; 
    if (int > 0 && Notification.permission === 'granted') { 
        if (notificationInterval) clearInterval(notificationInterval); 
        notificationInterval = setInterval(() => { 
            new Notification('📿 Время для зикра!', { body: 'Не забывай поминать Аллаха — Субханаллах!' }); 
        }, int * 60 * 60 * 1000); 
    } 
}

// Мгновенное управление виджетом «Аят дня» с сохранением в основной профиль.
window.toggleAyahWidget = function(shouldHide) {
    if (!userData.settings) userData.settings = {};
    userData.settings.hideAyahWidget = !!shouldHide;
    localStorage.removeItem('hide_ayah_widget');
    const ayahWidget = document.getElementById('ayahWidget');
    if (ayahWidget) ayahWidget.hidden = !!shouldHide;
    if (typeof saveUserData === 'function') saveUserData();
    if (typeof showNotification === 'function') {
        showNotification(shouldHide ? 'Аят дня скрыт с главного экрана' : 'Аят дня снова отображается');
    }
};

function saveAllSettings() {
    if (!userData.settings) userData.settings = {};
    userData.settings.zikrNotificationInterval = parseInt(document.getElementById('notificationInterval').value);
    userData.settings.hideAyahWidget = document.getElementById('hideAyahWidgetCheck').checked;
    saveUserData();
    const ayahWidget = document.getElementById('ayahWidget');
    if (ayahWidget) ayahWidget.hidden = !!userData.settings.hideAyahWidget;
    restoreNotificationInterval();
    showNotification('✅ Настройки сохранены!');
}

// ========== НОВАЯ ФУНКЦИЯ: ВОССТАНОВЛЕНИЕ ИЗ FIREBASE ==========
async function restoreFromFirebase() {
    if(window.kunWalletLegacyMutationAllowed?.()===false){return window.kunRefreshManagedProfile?.()||false;}
    if (!currentUser || currentUser.isAnonymous) {
        showNotification('❌ Войдите в аккаунт для восстановления');
        openAuthModal();
        return;
    }
    
    if (!confirm('⚠️ ВОССТАНОВИТЬ ДАННЫЕ ИЗ ОБЛАКА?\n\nВсе текущие изменения будут ЗАМЕНЕНЫ данными из Firebase.\n\nПродолжить?')) {
        return;
    }
    
    showNotification('☁️ Загрузка из Firebase...');
    
    try {
        const doc = await db.collection('users').doc(currentUser.uid).get();
        
        if (!doc.exists) {
            showNotification('❌ В облаке нет сохраненных данных');
            return;
        }
        
        const cloudData = doc.data();
        
        // ПОЛНАЯ ЗАМЕНА локальных данных облачными
        Object.keys(userData).forEach(key => delete userData[key]);
        Object.assign(userData, cloudData);
        
        // Восстанавливаем структуру если чего-то не хватает
        ensureFullDataStructure();
        
        // Сохраняем в localStorage как бекап
        saveLocalBackup();
        
        // Обновляем ВСЁ
        updateAllUI();
        if (typeof renderCollection === 'function') renderCollection();
        if (typeof renderAchievements === 'function') renderAchievements();
        if (typeof updateKhatmUI === 'function') updateKhatmUI();
        if (typeof renderNamesOfAllah === 'function') renderNamesOfAllah();
        if (typeof renderZikr === 'function') renderZikr();
        
        showNotification('✅ Данные успешно восстановлены из облака!');
        showXPPopup();
        
        console.log('✅ Восстановлено из Firebase:', cloudData);
        
    } catch (e) {
        console.error('Ошибка восстановления:', e);
        showNotification('❌ Ошибка загрузки: ' + e.message);
    }
}

// Переключение тем выполняется через settings-overlays.js (только light/dark).

document.getElementById('notificationInterval')?.addEventListener('change', e => { 
    if (!userData.settings) userData.settings = {}; 
    userData.settings.zikrNotificationInterval = parseInt(e.target.value); 
});

document.getElementById('requestNotificationPermission')?.addEventListener('click', async () => { 
    if ('Notification' in window) { 
        const p = await Notification.requestPermission(); 
        if (p === 'granted') showNotification('✅ Уведомления включены!'); 
        else alert('Разрешение не получено'); 
    } else alert('Браузер не поддерживает'); 
});

document.getElementById('saveSettingsBtn')?.addEventListener('click', saveAllSettings);
document.getElementById('loginBtnSettings')?.addEventListener('click', () => openAuthModal());

document.getElementById('signOutBtnSettings')?.addEventListener('click', async (event) => {
    if (!currentUser || currentUser.isAnonymous) { showNotification('👤 Вы не вошли'); return; }
    const button = event.currentTarget;
    if (button.disabled || !confirm('Выйти?')) return;

    button.disabled = true;
    const previousChoice = localStorage.getItem(ENTRY_CHOICE_KEY);
    try {
        if(window.kunWalletLegacyMutationAllowed?.()!==false)await window.kunPrayerPush?.beforeSignOut();
        await saveUserData();
        // Clear the choice before Firebase's observer can start an anonymous session.
        localStorage.removeItem(ENTRY_CHOICE_KEY);
        await auth.signOut();
    } catch (error) {
        if (previousChoice === null) localStorage.removeItem(ENTRY_CHOICE_KEY);
        else localStorage.setItem(ENTRY_CHOICE_KEY, previousChoice);
        console.warn('Не удалось выйти из аккаунта', error);
        showNotification('Не удалось выйти из аккаунта. Попробуйте ещё раз.');
        return;
    } finally {
        button.disabled = false;
    }

    currentUser = null;
    selectProfile(null);
    const guestButton = document.getElementById('kunEntryGuest');
    if (guestButton) {
        guestButton.disabled = false;
        guestButton.textContent = 'Продолжить как гость';
    }
    for (const id of ['loginEmail', 'loginPassword', 'regEmail', 'regPassword', 'regConfirmPassword', 'resetEmail']) {
        const field = document.getElementById(id);
        if (field) field.value = '';
    }
    const entryStatus = document.getElementById('kunEntryStatus');
    if (entryStatus) entryStatus.textContent = '';
    closeAuthModal();
    updateAccountInfo();
    goHome();
    updateAllUI();
    showEntryGate();
});

// Резервная копия v22: сохраняем данные пользователя и безопасные ключи приложения.
const BACKUP_FORMAT = 'kunmusliman-backup';
const BACKUP_VERSION = 2;
const BACKUP_STORAGE_EXCLUDE = /^(firebase|firebase:|__|google\.|g_state|amp_)/i;

function collectAppStorage() {
    const values = {};
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || BACKUP_STORAGE_EXCLUDE.test(key)) continue;
        try { values[key] = localStorage.getItem(key); } catch (_) {}
    }
    return values;
}

function downloadJsonFile(payload, filename) {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
}

document.getElementById('exportDataBtn')?.addEventListener('click', () => {
    try {
        const payload = {
            format: BACKUP_FORMAT,
            backupVersion: BACKUP_VERSION,
            appVersion: '22.0',
            exportDate: new Date().toISOString(),
            userData: JSON.parse(JSON.stringify(userData)),
            specialDaysCounters: typeof specialDaysCounters !== 'undefined' ? JSON.parse(JSON.stringify(specialDaysCounters)) : {},
            appStorage: collectAppStorage()
        };
        downloadJsonFile(payload, `kunmusliman-backup-${new Date().toISOString().slice(0,10)}.json`);
        localStorage.setItem('kunmusliman_last_local_backup', new Date().toISOString());
        showNotification('Резервная копия создана');
    } catch (err) {
        console.error('Backup export failed:', err);
        showNotification('Не удалось создать копию: ' + err.message);
    }
});

document.getElementById('importDataBtn')?.addEventListener('click', () => document.getElementById('importFileInput')?.click());

document.getElementById('importFileInput')?.addEventListener('change', async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
        alert('Файл слишком большой (максимум 15 МБ).'); e.target.value = ''; return;
    }
    try {
        const parsed = JSON.parse(await file.text());
        const incoming = parsed?.format === BACKUP_FORMAT ? parsed.userData : (parsed?.userData || parsed);
        if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) throw new Error('В файле нет корректного объекта userData.');
        if (parsed?.format && parsed.format !== BACKUP_FORMAT) throw new Error('Неизвестный формат резервной копии.');
        if (!confirm('Восстановить данные из файла? Текущий прогресс будет заменён. Перед восстановлением будет создана локальная страховочная копия.')) return;

        // Страховочная копия текущего состояния перед любым изменением.
        const safetyCopy = {
            format: BACKUP_FORMAT, backupVersion: BACKUP_VERSION,
            exportDate: new Date().toISOString(), userData: JSON.parse(JSON.stringify(userData)),
            specialDaysCounters: typeof specialDaysCounters !== 'undefined' ? JSON.parse(JSON.stringify(specialDaysCounters)) : {},
            appStorage: collectAppStorage()
        };
        downloadJsonFile(safetyCopy, `kunmusliman-before-restore-${new Date().toISOString().slice(0,10)}.json`);

        Object.keys(userData).forEach(key => delete userData[key]);
        Object.assign(userData, incoming);
        if (parsed.specialDaysCounters && typeof specialDaysCounters !== 'undefined') {
            Object.assign(specialDaysCounters, parsed.specialDaysCounters);
        }
        if (parsed.appStorage && typeof parsed.appStorage === 'object') {
            Object.entries(parsed.appStorage).forEach(([key, value]) => {
                if (!BACKUP_STORAGE_EXCLUDE.test(key) && typeof value === 'string') {
                    try { localStorage.setItem(key, value); } catch (storageError) { console.warn('Skipped storage key:', key, storageError); }
                }
            });
        }
        ensureFullDataStructure();
        await saveUserData();
        if (typeof updateAllUI === 'function') updateAllUI();
        if (typeof renderCollection === 'function') renderCollection();
        if (typeof renderAchievements === 'function') renderAchievements();
        if (typeof updateKhatmUI === 'function') updateKhatmUI();
        showNotification('Данные восстановлены. Проверьте коллекцию и прогресс.');
    } catch (err) {
        console.error('Backup import failed:', err);
        alert('Не удалось восстановить копию: ' + err.message);
    } finally {
        e.target.value = '';
    }
});

document.getElementById('syncNowBtn')?.addEventListener('click', async () => { 
    if (!currentUser || currentUser.isAnonymous) { showNotification('⚠️ Войдите в аккаунт'); return; } 
    try { 
        const uid = currentUser.uid;
        const doc = await db.collection('users').doc(uid).get({source:'server'});
        if (currentUser?.uid !== uid) return;
        if (doc.exists) mergeProgress(doc.data());
        if (!await saveUserData()) throw Error('Не удалось записать прогресс');
        showNotification('🔄 Синхронизировано с Firebase (с защитой прогресса)!'); 
        updateAllUI(); 
    } catch (e) { 
        showNotification('❌ Ошибка синхронизации'); 
        console.error(e);
    } 
});

document.getElementById('syncFromGitHubBtn')?.addEventListener('click', async () => {
    if (confirm('Загрузить свежие данные с GitHub?')) {
        showNotification('🔄 Загрузка данных с GitHub...');
        if (!await manualSync()) return;
        updateLastSyncTime();
        if (typeof renderCollection === 'function') renderCollection();
        if (typeof renderAzkar === 'function') { checkAndResetAzkarDate(); renderAzkar(); }
        if (typeof renderNamesOfAllah === 'function') renderNamesOfAllah();
    }
});

// ========== ОБРАБОТЧИК НОВОЙ КНОПКИ ==========
document.getElementById('restoreFromCloudBtn')?.addEventListener('click', restoreFromFirebase);

// ========== ИСПРАВИТЬ КАРТИНКИ ==========
document.getElementById('fixAllImagesBtn')?.addEventListener('click', async () => {
    if (!confirm('Загрузить картинки для всех карточек из GitHub?')) return;
    
    showNotification('🔄 Загрузка карточек...');
    
    try {
        const response = await fetch('https://raw.githubusercontent.com/Mgmdov/Kunmusliman/main/data/cards.json');
        const cardsData = await response.json();
        
        if (!cardsData || !cardsData.cards) {
            showNotification('❌ Не удалось загрузить cards.json');
            return;
        }
        
        if (typeof ALL_COLLECTION_CARDS === 'undefined') window.ALL_COLLECTION_CARDS = [];
        
        let fixedCount = 0;
        
        cardsData.cards.forEach(jsonCard => {
            if (jsonCard.image) {
                let card = ALL_COLLECTION_CARDS.find(c => c.id === jsonCard.id);
                
                if (!card) {
                    card = { ...jsonCard };
                    ALL_COLLECTION_CARDS.push(card);
                }
                
                card.image = jsonCard.image.split('?')[0] + '?t=' + Date.now();
                fixedCount++;
            }
        });
        
        // СОХРАНЯЕМ карточки в localStorage
        try { localStorage.setItem('all_collection_cards', JSON.stringify(ALL_COLLECTION_CARDS)); } catch (e) { console.warn('Каталог карточек доступен без локального кэша:', e?.name); }
        saveUserData();
        if (typeof renderCollection === 'function') renderCollection();
        updateCollectionBadge();
        
        showNotification(`✅ Обновлено ${fixedCount} карточек!`);
    } catch (e) {
        showNotification('❌ Ошибка загрузки');
        console.error(e);
    }
});

setTimeout(() => { 
    loadSettingsUI(); 
    restoreNotificationInterval(); 
    updateLastSyncTime();
}, 300);

// ===== Сообщить о баге → сразу открывает WhatsApp =====
window.BUG_REPORT_WA = '79635890090';
window.reportBug = function () {
  var ver = 'v58';
  var ud = window.userData || {};
  var txt = 'Салам! Нашёл баг в Kunmusliman (' + ver + ').\n\nГде: \nЧто произошло: \nЧто ожидал: \n\n' +
    'Устройство: ' + (navigator.userAgent || '').slice(0, 90) + (ud.nickname ? '\nНик: ' + ud.nickname : '');
  var url = 'https://wa.me/' + window.BUG_REPORT_WA + '?text=' + encodeURIComponent(txt);
  var w = null;
  try { w = window.open(url, '_blank'); } catch (e) {}
  if (!w) location.href = url;
};
