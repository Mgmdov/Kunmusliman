    const firebaseConfig = {
        apiKey: "AIzaSyCUiXHBbxlSn1DladBWj5ODfEs-FXJXyTI",
        authDomain: "muslim-tracker-2d567.firebaseapp.com",
        projectId: "muslim-tracker-2d567",
        storageBucket: "muslim-tracker-2d567.firebasestorage.app",
        messagingSenderId: "527056085452",
        appId: "1:527056085452:web:47bf5ce838508ae2bf7d69",
        measurementId: "G-Y7TNSQYRCY"
    };
    // Exact localhost rehearsal only. Never connect a real account to the test transport.
    const walletAppRehearsal = typeof location!=='undefined' && location.origin==='http://127.0.0.1:8789' && location.pathname==='/wallet-app-rehearsal.html';
    firebase.initializeApp(walletAppRehearsal ? {projectId:'demo-kun-wallet-v3',apiKey:'fake-api-key',authDomain:'127.0.0.1'} : firebaseConfig);
    const auth = firebase.auth();
    const db = firebase.firestore();
    if(typeof walletAppRehearsal!=='undefined'&&walletAppRehearsal){auth.useEmulator('http://127.0.0.1:9199');db.useEmulator('127.0.0.1',8183);}


    let currentUser = null;
    let userData = {
        xp: 0, level: 1,
        khatm: { readPages: 0, completedKhatms: 0, period: 30, currentSura: 1, currentPage: 1, lastCompletion: null },
        tauba: { days: [] }, zikrCounters: {},
        azkarChecks: { morning: {}, evening: {}, morningDate: null, eveningDate: null },
        stars: { totalStars: 0, lastClaimDate: "", unlockedRanks: [] },
        namesLearned: [], achievements: [],
        settings: { zikrNotificationInterval: 0, showChechen: true, hideAyahWidget: false },
        unlockedSurahs: [], unlockedProphets: [],
        totalSalawat: 0, totalZikrOverall: 0,
        jumaCards: [], unlockedCards: [], jumaChecked: { kahf: false, khutba: false },
        dailySalawat: 0, lastSalawatDate: null,
        showInLeaderboard: false, showStats: false, showCollection: false,
        fasting: { days: [], total: 0 },
        ramadan: { year: null, days: {} },
        battlesRead: [],
        quizStats: { correct: 0, wrong: 0, totalXP: 0 }
    };

    const initialData = JSON.stringify(userData);
    let activeProfile = null;
    let offlineGuest = false;
    // Isolated candidate: legacy reward UI is disabled for managed/unknown
    // registered profiles until each transactional feature adapter is wired.
    const walletProfileGate = window.KunWalletProfileGate?.createGate();
    window.__kunWalletProfileGate = walletProfileGate;
    function walletLegacyAllowed() {
        return !window.kunManagedDeletionActive && (!walletProfileGate || offlineGuest || walletProfileGate.canLegacy());
    }
    window.kunWalletLegacyMutationAllowed = walletLegacyAllowed;
    let managedQuizView=null,managedKhatmView=null,managedP24View=null,managedEconomyView=null,managedPracticeView=null,managedGroupView=null;
    let managedNavigation=null,managedHomeTimer=null,managedHomeEligible=null,managedOpening=null,managedGold=null;
    function closeManagedNavigation(){const old=managedNavigation;managedNavigation=null;managedHomeEligible=null;clearInterval(managedHomeTimer);managedHomeTimer=null;if(window.kunWalletManagedNavigation===old)delete window.kunWalletManagedNavigation;old?.dispose();if(managedGold){if(window.kunGoldPuzzleApi===managedGold)delete window.kunGoldPuzzleApi;managedGold.dispose();managedGold=null;}if(old)window.dispatchEvent?.(new CustomEvent('kun:managed-read-closed'));}
    async function startManagedNavigation(){
      const p=userData,t=walletProfileGate.token(),u=currentUser,S=window.KunWalletSession;
      const mode=S?.managedMode(location,auth);
      const eligible=()=>!window.kunManagedDeletionActive&&!!mode&&S.managedMode(location,auth)===mode&&currentUser===u&&auth.currentUser?.uid===u?.uid&&walletProfileGate.current(t)&&walletProfileGate.mode()==='managed'&&userData===p&&navigator.onLine!==false;
      if(!eligible()||!window.KunWalletManagedNavigation||managedOpening)return false;
      const opening={};managedOpening=opening;
      try{
        const ready=await S.checkManagedReady({auth,gate:walletProfileGate,gateToken:t,profile:p,isProfileCurrent:()=>eligible()&&managedOpening===opening});
        if(!ready||!eligible()||managedOpening!==opening)return false;
      }catch{return false;}finally{if(managedOpening===opening)managedOpening=null;}
      hideWalletGate();managedHomeEligible=eligible;
      const adapters={quiz:'KunWalletManagedQuiz',khatm:'KunWalletManagedKhatm',dhikr:'KunWalletManagedP24',economy:'KunWalletManagedEconomy',practice:'KunWalletManagedPractice',group:'KunWalletManagedGroup'};
      const router=window.KunWalletManagedNavigation.createRouter({eligible,mount:(spec,onClose)=>{
        const host=document.createElement('div');host.id='kunManagedRouteHost';host.setAttribute('role','dialog');host.setAttribute('aria-modal','true');document.body.append(host);
        const v=window[adapters[spec.adapter]]?.mount({host,auth,gate:walletProfileGate,gateToken:t,profile:p,isProfileCurrent:()=>eligible(),initialScreen:spec.screen,initialEntry:spec.entry,onClose:()=>{host.remove();onClose();if(eligible())updateHomeWidgets();}});
        if(!v){host.remove();return null;}return {dispose:()=>{v.dispose();host.remove();}};
      },notify:m=>{if(typeof window.kunNotify==='function')window.kunNotify(m);else window.showNotification?.(m);},onChange:spec=>{if(eligible()&&!spec)updateHomeWidgets();}});
      managedNavigation=router;window.kunWalletManagedNavigation=router;
      if(mode==='production'&&S.managedLimitedEnabled?.()){try{managedGold=S.createManagedGold({auth,gate:walletProfileGate,gateToken:t,profile:p,isProfileCurrent:()=>eligible()});window.kunGoldPuzzleApi=managedGold;}catch{managedGold=null;}}
      // Do not emit legacy entry-ready; background reward timers remain blocked.
      window.__kunEntryReady=false;window.__kunEntryUid=undefined;hideEntryGate();window.goHome?.();updateHomeWidgets();window.dispatchEvent?.(new CustomEvent('kun:managed-read-ready'));
      managedHomeTimer=setInterval(()=>{if(!eligible()){closeManagedNavigation();if(currentUser&&!currentUser.isAnonymous)showWalletGate();}},250);return true;
    }
    function hideWalletGate() {managedOpening=null;closeManagedNavigation();const prior=managedQuizView,priorKhatm=managedKhatmView,priorP24=managedP24View,priorEconomy=managedEconomyView,priorPractice=managedPracticeView,priorGroup=managedGroupView;managedQuizView=null;managedKhatmView=null;managedP24View=null;managedEconomyView=null;managedPracticeView=null;managedGroupView=null;prior?.dispose();priorKhatm?.dispose();priorP24?.dispose();priorEconomy?.dispose();priorPractice?.dispose();priorGroup?.dispose(); document.getElementById('kunWalletGate')?.remove(); }
    function showWalletGate() {
        if (!walletProfileGate || !currentUser || currentUser.isAnonymous || walletLegacyAllowed()) return;
        window.__kunEntryReady = false; window.__kunEntryUid = undefined;
        if(managedNavigation&&managedHomeEligible?.())return;
        if((managedQuizView||managedKhatmView||managedP24View||managedEconomyView||managedPracticeView||managedGroupView)&&walletProfileGate.mode()==='managed'&&document.getElementById('kunWalletGate'))return;
        hideWalletGate();
        const box=document.createElement('div');box.id='kunWalletGate';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');
        box.style.cssText='position:fixed;inset:0;z-index:2147483640;background:#071e17;display:grid;place-items:center;padding:24px;color:#f5ecd7';
        const content=document.createElement('div');content.style.cssText='max-width:360px;text-align:center';
        const title=document.createElement('h2');title.textContent='Безопасная синхронизация';
        const detail=document.createElement('p');detail.textContent=walletProfileGate.mode().startsWith('managed')?'Прогресс защищён. Для операций нового кошелька нужно подтвердить соединение с сервером.':'Пока не удалось подтвердить версию профиля. Подключитесь к интернету и повторите загрузку.';
        const mode=window.KunWalletSession?.managedMode(location,auth);
        const retry=document.createElement('button');retry.type='button';retry.textContent='Повторить';retry.style.cssText='margin:10px;padding:12px;border-radius:12px';
        retry.onclick=async()=>{retry.disabled=true;const u=auth.currentUser;try{if(auth.currentUser!==u)return;await loadUserData();signalEntryReady();}catch{detail.textContent='Не удалось подтвердить соединение. Повторите попытку.';}finally{if(retry.isConnected)retry.disabled=false;}};

        const exit=document.createElement('button');exit.type='button';exit.textContent='Выйти из аккаунта';exit.style.cssText='margin:10px;padding:12px;border-radius:12px';
        exit.onclick=async()=>{localStorage.removeItem(ENTRY_CHOICE_KEY);await auth.signOut();hideWalletGate();};
        content.append(title,detail);
        if(mode==='production'&&window.KunWalletAccountDeletion?.capable(location,auth)){const recovery=document.createElement('button');recovery.type='button';recovery.textContent='Незавершённое удаление аккаунта';recovery.style.cssText='display:block;width:100%;margin:12px 0;padding:14px;border-radius:12px';recovery.onclick=()=>window.kunOpenManagedDeletion?.(true);content.append(recovery);}
        if(mode&&walletProfileGate.mode()==='managed'){
            const full=document.createElement('button');full.type='button';full.textContent='Открыть Кун Муслиман';full.style.cssText='display:block;width:100%;margin:12px 0;padding:14px;border-radius:12px;font-weight:700';full.onclick=async()=>{full.disabled=true;try{if(!await startManagedNavigation())detail.textContent='Защищённое меню пока недоступно. Повторите синхронизацию.';}finally{if(full.isConnected)full.disabled=false;}};content.append(full);
        }
        // Separate diagnostic buttons are never available in a production build.
        if(mode==='fixture'&&walletProfileGate.mode()==='managed'){
            const quiz=document.createElement('button');quiz.type='button';quiz.textContent='Открыть викторину';quiz.style.cssText='display:block;width:100%;margin:12px 0;padding:14px;border-radius:12px';
            quiz.onclick=()=>{const p=userData,t=walletProfileGate.token();if(!walletProfileGate.current(t)||walletProfileGate.mode()!=='managed'||managedQuizView||managedKhatmView||managedP24View||managedEconomyView||managedPracticeView||managedGroupView)return;
              managedQuizView=window.KunWalletManagedQuiz?.mount({host:box,auth,gate:walletProfileGate,gateToken:t,profile:p,isProfileCurrent:()=>userData===p,onClose:()=>{managedQuizView=null;}})||null;
              if(!managedQuizView)detail.textContent='Локальный проверяемый режим викторины недоступен.';
            };content.append(quiz);
            const khatm=document.createElement('button');khatm.type='button';khatm.textContent='Открыть личный хатм';khatm.style.cssText='display:block;width:100%;margin:12px 0;padding:14px;border-radius:12px';
            khatm.onclick=()=>{const p=userData,t=walletProfileGate.token();if(!walletProfileGate.current(t)||walletProfileGate.mode()!=='managed'||managedQuizView||managedKhatmView||managedP24View||managedEconomyView||managedPracticeView||managedGroupView)return;
              managedKhatmView=window.KunWalletManagedKhatm?.mount({host:box,auth,gate:walletProfileGate,gateToken:t,profile:p,isProfileCurrent:()=>userData===p,onClose:()=>{managedKhatmView=null;}})||null;
              if(!managedKhatmView)detail.textContent='Локальный проверяемый режим хатма недоступен.';
            };content.append(khatm);
            const dhikr=document.createElement('button');dhikr.type='button';dhikr.textContent='Открыть зикр и салават';dhikr.style.cssText='display:block;width:100%;margin:12px 0;padding:14px;border-radius:12px';
            dhikr.onclick=()=>{const p=userData,t=walletProfileGate.token();if(!walletProfileGate.current(t)||walletProfileGate.mode()!=='managed'||managedQuizView||managedKhatmView||managedP24View||managedEconomyView||managedPracticeView||managedGroupView)return;
              managedP24View=window.KunWalletManagedP24?.mount({host:box,auth,gate:walletProfileGate,gateToken:t,profile:p,isProfileCurrent:()=>userData===p,onClose:()=>{managedP24View=null;}})||null;
              if(!managedP24View)detail.textContent='Локальный проверяемый счётчик недоступен.';
            };content.append(dhikr);
            const economy=document.createElement('button');economy.type='button';economy.textContent='Открыть награды и коллекцию';economy.style.cssText='display:block;width:100%;margin:12px 0;padding:14px;border-radius:12px';
            economy.onclick=()=>{const p=userData,t=walletProfileGate.token();if(!walletProfileGate.current(t)||walletProfileGate.mode()!=='managed'||managedQuizView||managedKhatmView||managedP24View||managedEconomyView||managedPracticeView||managedGroupView)return;
              managedEconomyView=window.KunWalletManagedEconomy?.mount({host:box,auth,gate:walletProfileGate,gateToken:t,profile:p,isProfileCurrent:()=>userData===p,onClose:()=>{managedEconomyView=null;}})||null;
              if(!managedEconomyView)detail.textContent='Локальный проверяемый режим наград недоступен.';
            };content.append(economy);
            const practice=document.createElement('button');practice.type='button';practice.textContent='Открыть остальные разделы';practice.style.cssText='display:block;width:100%;margin:12px 0;padding:14px;border-radius:12px';
            practice.onclick=()=>{const p=userData,t=walletProfileGate.token();if(!walletProfileGate.current(t)||walletProfileGate.mode()!=='managed'||managedQuizView||managedKhatmView||managedP24View||managedEconomyView||managedPracticeView||managedGroupView)return;
              managedPracticeView=window.KunWalletManagedPractice?.mount({host:box,auth,gate:walletProfileGate,gateToken:t,profile:p,isProfileCurrent:()=>userData===p,onClose:()=>{managedPracticeView=null;}})||null;
              if(!managedPracticeView)detail.textContent='Локальный проверяемый режим разделов недоступен.';
            };content.append(practice);
            const group=document.createElement('button');group.type='button';group.textContent='Открыть групповой хатм';group.style.cssText='display:block;width:100%;margin:12px 0;padding:14px;border-radius:12px';
            group.onclick=()=>{const p=userData,t=walletProfileGate.token();if(!walletProfileGate.current(t)||walletProfileGate.mode()!=='managed'||managedQuizView||managedKhatmView||managedP24View||managedEconomyView||managedPracticeView||managedGroupView)return;
              managedGroupView=window.KunWalletManagedGroup?.mount({host:box,auth,gate:walletProfileGate,gateToken:t,profile:p,isProfileCurrent:()=>userData===p,onClose:()=>{managedGroupView=null;}})||null;
              if(!managedGroupView)detail.textContent='Локальный проверяемый режим групп недоступен.';
            };content.append(group);
        }
        content.append(retry,exit);box.append(content);document.body.append(box);retry.focus();
    }
    window.kunManagedReadAllowed=()=>managedHomeEligible?.()===true&&userData?.walletVersion===3;
    // Read-only private visuals use the same confirmed managed identity without
    // triggering legacy reward listeners. New limited issuance remains hard-off
    // until the unified release and qualification review are approved.
    window.kunManagedPrivateReadMode=()=>window.kunManagedReadAllowed()?window.KunWalletSession?.managedMode(location,auth):null;
    window.kunManagedLimitedClaimsEnabled=()=>window.kunManagedPrivateReadMode()==='production'&&window.KunWalletSession?.managedLimitedEnabled?.()===true&&!!managedGold;
    // NR can open independently to a protected prior P24 owner without requiring
    // wallet migration or Gold progress. No local marker is an entitlement.
    window.kunNrClaimsAllowed=()=>window.KunWalletSession?.nrReleaseEnabled?.(location,auth)===true&&!window.kunDeletingAccount&&!window.kunManagedDeletionActive&&!!currentUser&&auth.currentUser===currentUser&&navigator.onLine!==false&&((walletLegacyAllowed()&&window.__kunEntryReady&&window.__kunEntryUid===currentUser.uid)||window.kunManagedPrivateReadMode()==='production');

    window.kunManagedRanking=async function(hidden){
      if(!window.kunManagedReadAllowed()||hidden!==undefined&&typeof hidden!=='boolean')return null;
      const p=userData,u=currentUser,t=walletProfileGate.token(),valid=()=>window.kunManagedReadAllowed()&&currentUser===u&&userData===p&&walletProfileGate.current(t);let session=null;
      try{session=window.KunWalletSession.createManaged({auth,gate:walletProfileGate,gateToken:t,profile:p,isProfileCurrent:valid});await session.refresh();if(!valid())return null;const result=await session.publishRanking(hidden);if(!valid())return null;updateHomeWidgets();return result;}catch{return null;}finally{session?.dispose();}
    };
    window.kunManagedDeletionReview=async function(){
      if(!window.kunManagedReadAllowed()||window.KunWalletSession?.managedMode(location,auth)!=='fixture')return null;const p=userData,u=currentUser,t=walletProfileGate.token(),valid=()=>window.kunManagedReadAllowed()&&currentUser===u&&userData===p&&walletProfileGate.current(t);let session=null;
      try{session=window.KunWalletSession.createManaged({auth,gate:walletProfileGate,gateToken:t,profile:p,isProfileCurrent:valid});await session.refresh();if(!valid())return null;const review=await session.inspectAccountDeletion();return valid()?review:null;}catch{return null;}finally{session?.dispose();}
    };
    let deletionView=null;
    window.kunOpenManagedDeletion=function(recoveryOnly=false){
      const D=window.KunWalletAccountDeletion,S=window.KunWalletSession,u=auth?.currentUser;
      if(deletionView||!u||u.isAnonymous||currentUser!==u||!D?.capable(location,auth)||S?.managedMode(location,auth)!=='production'||(!recoveryOnly&&!window.kunManagedReadAllowed()))return false;
      window.kunManagedDeletionActive=true;closeManagedNavigation();window.__kunEntryReady=false;window.__kunEntryUid=undefined;window.kunSecretArt?.reset();
      const same=()=>auth.currentUser===u&&currentUser===u;
      const lang=(localStorage.getItem('kun_lang_v1')||navigator.language||'ru').slice(0,2);
      deletionView=D.mount({auth,location,lang,recoveryOnly,onFreeze:()=>{closeManagedNavigation();window.__kunEntryReady=false;window.__kunEntryUid=undefined;},onBeforeAuthDelete:()=>{if(!same())throw Error('account-changed');window.kunDeletingAccount=true;},onAuthDeleteFailed:()=>{window.kunDeletingAccount=false;},onAuthDeleted:(uid,safe)=>{if(!safe){window.kunDeletingAccount=false;window.kunManagedDeletionActive=false;return;}try{D.eraseLocalOwnerData(localStorage,uid);}catch{}window.kunDeletingAccount=true;activeProfile=null;currentUser=null;userData=JSON.parse(initialData);window.kunSecretArt?.reset();alert(lang==='ru'?'Учётная запись удалена. Очистка связанных серверных данных ожидает завершения.':'Sign-in account deleted. Linked server data cleanup is pending.');location.reload();},onClose:()=>{deletionView=null;window.kunManagedDeletionActive=false;if(same()&&!window.kunDeletingAccount)loadUserData({requireServer:true}).then(()=>{if(same())signalEntryReady();}).catch(()=>{if(same())showWalletGate();});}});
      if(!deletionView){window.kunManagedDeletionActive=false;if(same())showWalletGate();return false;}return true;
    };
    window.kunRefreshManagedProfile=async function(){
      if(!managedHomeEligible?.())return false;const u=currentUser;await loadUserData({requireServer:true});if(currentUser!==u||walletProfileGate.mode()!=='managed')return false;return startManagedNavigation();
    };
    function managedProfilePatch(profile) {
        const source = {...profile, walletVersion:3};
        const filtered = window.KunWalletBrowser?.safeProgressPatch(source);
        return filtered ? window.KunWalletProfileGate.managedPreferences(filtered) : {};
    }

    function profileBackupKey(profile) {
        return profile && !profile.anonymous
            ? 'muslim_tracker_backup_uid:' + profile.uid
            : 'muslim_tracker_backup_guest';
    }
    function selectProfile(u) {
        if ((activeProfile?.uid || null) === (u?.uid || null) && activeProfile?.anonymous === u?.isAnonymous) return;
        // Date-sensitive tasks must wait for this account's progress to load.
        window.__kunEntryReady = false;
        window.__kunEntryUid = undefined;
        window.kunSecretArt?.reset();
        // Save under the departing profile, even if Firebase has already
        // notified us that a different account is signed in.
        if (activeProfile || offlineGuest) saveProfileBackup(activeProfile);
        if(walletProfileGate){walletProfileGate.select(u);hideWalletGate();}
        userData = JSON.parse(initialData);
        activeProfile = u ? {uid:u.uid, anonymous:u.isAnonymous} : null;
        offlineGuest = false;
        if (u) loadLocalBackup();
    }

    // УВЕЛИЧЕННЫЕ ПОРОГИ XP ДЛЯ УРОВНЕЙ
    const XP_LEVELS = [0, 200, 500, 1000, 2000, 3500, 5500, 8000, 11000, 15000, 20000, 26000, 33000, 41000, 50000, 60000, 75000, 90000, 110000, 130000, 155000, 185000, 220000, 260000, 300000, 350000, 400000, 460000, 530000, 600000];


    let currentModule = 'khatm';
    let specialDaysCounters = { arafa: 0, ashura: 0, baraat: 0, laylatulqadr: 0, shawwal: 0 };
    let lastZikrStarMilestone = 0;

    const SURA_NAMES_RU = ["Аль-Фатиха","Аль-Бакара","Аль Имран","Ан-Ниса","Аль-Маида","Аль-Анам","Аль-Араф","Аль-Анфаль","Ат-Тавба","Юнус","Худ","Юсуф","Ар-Рад","Ибрахим","Аль-Хиджр","Ан-Нахль","Аль-Исра","Аль-Кахф","Марьям","Та Ха","Аль-Анбия","Аль-Хадж","Аль-Муминун","Ан-Нур","Аль-Фуркан","Аш-Шуара","Ан-Намль","Аль-Касас","Аль-Анкабут","Ар-Рум","Лукман","Ас-Саджда","Аль-Ахзаб","Саба","Фатир","Йа Син","Ас-Саффат","Сад","Аз-Зумар","Гафир","Фуссилят","Аш-Шура","Аз-Зухруф","Ад-Духан","Аль-Джасия","Аль-Ахкаф","Мухаммад","Аль-Фатх","Аль-Худжурат","Каф","Аз-Зарият","Ат-Тур","Ан-Наджм","Аль-Камар","Ар-Рахман","Аль-Вакиа","Аль-Хадид","Аль-Муджадиля","Аль-Хашр","Аль-Мумтахана","Ас-Сафф","Аль-Джумуа","Аль-Мунафикун","Ат-Тагабун","Ат-Таляк","Ат-Тахрим","Аль-Мульк","Аль-Калям","Аль-Хакка","Аль-Мааридж","Нух","Аль-Джинн","Аль-Муззаммиль","Аль-Муддассир","Аль-Кияма","Аль-Инсан","Аль-Мурсалят","Ан-Наба","Ан-Назиат","Абаса","Ат-Таквир","Аль-Инфитар","Аль-Мутаффифин","Аль-Иншикак","Аль-Бурудж","Ат-Тарик","Аль-Аля","Аль-Гашия","Аль-Фаджр","Аль-Баляд","Аш-Шамс","Аль-Ляйль","Ад-Духа","Аш-Шарх","Ат-Тин","Аль-Аляк","Аль-Кадр","Аль-Баййина","Аз-Зальзаля","Аль-Адият","Аль-Кариа","Ат-Такасур","Аль-Аср","Аль-Хумаза","Аль-Филь","Курайш","Аль-Маун","Аль-Кавсар","Аль-Кафирун","Ан-Наср","Аль-Масад","Аль-Ихляс","Аль-Фаляк","Ан-Нас"];

    const SURAH_STORIES = {
        1: "«Открывающая Книгу» — самая великая сура. Читается в каждом намазе. Пророк ﷺ сказал: «Клянусь Тем, в Чьей Длани моя душа, не ниспосылалось ни в Торе, ни в Евангелии, ни в Псалтыре, ни в Коране ничего подобного ей».",
        2: "«Корова» — самая длинная сура. Содержит аят «Аль-Курси» — величайший аят Корана. Шайтан покидает дом, где читают эту суру.",
        3: "«Семейство Имрана» — повествует о Марьям, рождении Исы и пророке Закарии. Ниспослана после битвы при Ухуде.",
        4: "«Женщины» — содержит законы о браке, наследстве, правах женщин и сирот.",
        5: "«Трапеза» — последняя ниспосланная сура. Содержит аят: «Сегодня Я завершил для вас вашу религию».",
        6: "«Скот» — сура о единобожии. Ибрахим спорит со своим народом о звёздах, луне и солнце.",
        7: "«Ограды» — описывает диалог между обитателями Рая и Ада.",
        8: "«Трофеи» — ниспослана после битвы при Бадре. Учит справедливому разделу добычи.",
        9: "«Покаяние» — единственная сура без «Бисмиллях». Говорит о лицемерах и джихаде.",
        10: "«Юнус» — пророк Юнус, проглоченный китом, покаялся во мраке и был спасён.",
        11: "«Худ» — история пророка Худа и наказание народа Ад.",
        12: "«Юсуф» — «лучшее из повествований» о пророке Юсуфе и его братьях.",
        18: "«Пещера» — история юношей, уснувших в пещере на 309 лет. Читается по пятницам.",
        19: "«Марьям» — чудесное рождение пророка Исы и история Закарии.",
        36: "«Йа Син» — «сердце Корана». Читается над умершими.",
        47: "«Мухаммад» — названа в честь Пророка ﷺ. Следуйте за Мухаммадом.",
        71: "«Нух» — история пророка Нуха, который 950 лет призывал свой народ.",
        112: "«Очищение веры» — «Скажи: Он — Аллах Единый»."
    };

    const PROPHETS_DATA = [
        { id: 1, name: "Адам", arabic: "آدَم", title: "Первый человек и пророк", story: "Адам — первый человек, созданный Аллахом из глины. Ему были обучены все имена. Ангелы поклонились ему, кроме Иблиса.", unlockLevel: 1 },
        { id: 2, name: "Идрис", arabic: "إِدْرِيس", title: "Пророк и мудрец", story: "Идрис (Енох) — правнук Адама. Ему были ниспосланы 30 свитков. Аллах вознёс его на высокое место живым.", unlockLevel: 3 },
        { id: 3, name: "Нух", arabic: "نُوح", title: "Первый посланник к людям", story: "Нух (Ной) призывал свой народ 950 лет. Великий потоп уничтожил всех неверующих.", unlockLevel: 5 },
        { id: 4, name: "Худ", arabic: "هُود", title: "Пророк народа Ад", story: "Худ был послан к народу Ад — могучим людям. Они отвергли его и были уничтожены ураганным ветром.", unlockLevel: 7 },
        { id: 5, name: "Салих", arabic: "صَالِح", title: "Пророк народа Самуд", story: "Салих был послан к народу Самуд. В знамение Аллах вывел из скалы верблюдицу. Они убили её и были наказаны.", unlockLevel: 8 },
        { id: 6, name: "Ибрахим", arabic: "إِبْرَاهِيم", title: "Друг Аллаха (Халилуллах)", story: "Ибрахим (Авраам) — «отец пророков». Он разбил идолов, был брошен в огонь, но Аллах сделал огонь прохладным. Построил Каабу.", unlockLevel: 10 },
        { id: 7, name: "Лут", arabic: "لُوط", title: "Племянник Ибрахима", story: "Лут (Лот) был послан к народу, погрязшему в мужеложстве. Его народ был уничтожен — города перевёрнуты.", unlockLevel: 8 },
        { id: 8, name: "Исмаил", arabic: "إِسْمَاعِيل", title: "Сын Ибрахима, отец арабов", story: "Исмаил (Измаил) — первенец Ибрахима. Помог отцу построить Каабу. Прадед Пророка Мухаммада ﷺ.", unlockLevel: 10 },
        { id: 9, name: "Исхак", arabic: "إِسْحَاق", title: "Сын Ибрахима, отец Исраила", story: "Исхак (Исаак) — сын Ибрахима и Сары, рождённый в старости. Отец пророка Якуба.", unlockLevel: 12 },
        { id: 10, name: "Якуб", arabic: "يَعْقُوب", title: "Исраил — отец 12 колен", story: "Якуб (Иаков) — сын Исхака. У него было 12 сыновей, от которых произошли 12 колен Израилевых.", unlockLevel: 12 },
        { id: 11, name: "Юсуф", arabic: "يُوسُف", title: "Самый красивый человек", story: "Юсуф (Иосиф) — сын Якуба. Братья бросили его в колодец. Стал управляющим казны Египта. Простил братьев.", unlockLevel: 15 },
        { id: 12, name: "Айюб", arabic: "أَيُّوب", title: "Пророк терпения", story: "Айюб (Иов) — образец терпения. Аллах испытал его потерей богатства, детей и болезнью. Он терпел и был вознаграждён.", unlockLevel: 13 },
        { id: 13, name: "Шуайб", arabic: "شُعَيْب", title: "Проповедник мадьянитов", story: "Шуайб (Иофор) — пророк народа Мадьян. Они обманывали в торговле. Были наказаны землетрясением.", unlockLevel: 9 },
        { id: 14, name: "Муса", arabic: "مُوسَى", title: "Тот, с кем говорил Аллах", story: "Муса (Моисей) — величайший пророк. Ему ниспослана Тора. Вывел сынов Исраила из Египта, море расступилось.", unlockLevel: 20 },
        { id: 15, name: "Харун", arabic: "هَارُون", title: "Брат и помощник Мусы", story: "Харун (Аарон) — старший брат Мусы, его помощник. Был красноречив.", unlockLevel: 15 },
        { id: 16, name: "Давуд", arabic: "دَاوُد", title: "Пророк и царь", story: "Давуд (Давид) — царь Израиля. Ему ниспослана Псалтырь. Горы и птицы восхваляли Аллаха вместе с ним.", unlockLevel: 18 },
        { id: 17, name: "Сулейман", arabic: "سُلَيْمَان", title: "Величайший царь", story: "Сулейман (Соломон) — сын Давуда. Власть над ветрами и джиннами. Понимал язык птиц и муравьёв.", unlockLevel: 22 },
        { id: 18, name: "Ильяс", arabic: "إِلْيَاس", title: "Пророк, вознесённый на небо", story: "Ильяс (Илия) — призывал народ к единобожию. Аллах вознёс его на небо живым.", unlockLevel: 14 },
        { id: 19, name: "Альяса", arabic: "اليَسَع", title: "Ученик Ильяса", story: "Альяса (Елисей) — ученик и преемник Ильяса. Продолжил его дело.", unlockLevel: 14 },
        { id: 20, name: "Юнус", arabic: "يُونُس", title: "Человек кита (Зун-Нун)", story: "Юнус (Иона) — проглочен китом. Во мраке воззвал: «Нет бога, кроме Тебя!» Аллах спас его.", unlockLevel: 16 },
        { id: 21, name: "Закария", arabic: "زَكَرِيَّا", title: "Опекун Марьям", story: "Закария (Захария) — пророк, опекун Марьям. В старости Аллах даровал ему сына Яхью.", unlockLevel: 17 },
        { id: 22, name: "Яхья", arabic: "يَحْيَى", title: "Сын Закарии, предтеча Исы", story: "Яхья (Иоанн Креститель) — сын Закарии, рождённый чудесным образом. Подтвердил истинность Исы.", unlockLevel: 17 },
        { id: 23, name: "Иса", arabic: "عِيسَى", title: "Мессия, Слово Аллаха", story: "Иса (Иисус) — сын Марьям, рождённый без отца. Исцелял слепых, оживлял мёртвых. Не был распят — вознесён к Аллаху.", unlockLevel: 25 },
        { id: 24, name: "Мухаммад", arabic: "مُحَمَّد", title: "Печать пророков", story: "Мухаммад ﷺ — последний пророк. Ему ниспослан Коран. Лучший пример для верующих.", unlockLevel: 30 },
        { id: 25, name: "Зуль-Кифль", arabic: "ذُو الْكِفْل", title: "Обладатель удела", story: "Зуль-Кифль — праведник и пророк. Взял на себя обязательство судить народ справедливо.", unlockLevel: 11 }
    ];const SAHABI_DATA = [
        { id: 1, name: "Абу Бакр", fullName: "Абу Бакр ас-Сиддик", arabicTitle: "الصِّدِّيق", titleMeaning: "Правдивейший", story: "Первый халиф. Ближайший друг Пророка ﷺ. Собрал Коран в единую книгу. Один из десяти обрадованных Раем.", starsRequired: 1000, isJanna: true },
        { id: 2, name: "Умар", fullName: "Умар ибн аль-Хаттаб", arabicTitle: "الفَارُوق", titleMeaning: "Различающий истину", story: "Второй халиф. Известен справедливостью. Пророк ﷺ сказал: «Если бы после меня был пророк, им был бы Умар». Один из десяти обрадованных Раем.", starsRequired: 500, isJanna: true },
        { id: 3, name: "Усман", fullName: "Усман ибн Аффан", arabicTitle: "ذُو النُّورَيْن", titleMeaning: "Обладатель двух светочей", story: "Третий халиф. Женат на двух дочерях Пророка ﷺ. Собрал Коран. Один из десяти обрадованных Раем.", starsRequired: 300, isJanna: true },
        { id: 4, name: "Али", fullName: "Али ибн Абу Талиб", arabicTitle: "أَبُو تُرَاب", titleMeaning: "Отец земли", story: "Четвёртый халиф, двоюродный брат и зять Пророка ﷺ. Первый из детей, принявший Ислам. Один из десяти обрадованных Раем.", starsRequired: 750, isJanna: true },
        { id: 5, name: "Тальха", fullName: "Тальха ибн Убайдуллах", arabicTitle: "طَلْحَةُ الْخَيْر", titleMeaning: "Тальха добра", story: "Один из десяти обещанных Рая. Защищал Пророка ﷺ в битве при Ухуде.", starsRequired: 400, isJanna: true },
        { id: 6, name: "Зубайр", fullName: "Зубайр ибн аль-Аввам", arabicTitle: "حَوَارِيُّ النَّبِيّ", titleMeaning: "Апостол Пророка", story: "Один из десяти обещанных Рая. Пророк ﷺ назвал его своим апостолом.", starsRequired: 400, isJanna: true },
        { id: 7, name: "Абдуррахман", fullName: "Абдуррахман ибн Ауф", arabicTitle: "أَمِينُ الأُمَّة", titleMeaning: "Честный уммы", story: "Один из десяти обещанных Рая. Очень богатый и щедрый.", starsRequired: 350, isJanna: true },
        { id: 8, name: "Саад", fullName: "Саад ибн Аби Ваккас", arabicTitle: "فَارِسُ الإِسْلَام", titleMeaning: "Всадник Ислама", story: "Один из десяти обещанных Рая. Первый, кто выпустил стрелу на пути Аллаха.", starsRequired: 350, isJanna: true },
        { id: 9, name: "Саид", fullName: "Саид ибн Зайд", arabicTitle: "أَبُو الأَعْوَر", titleMeaning: "Отец одноглазого", story: "Один из десяти обещанных Рая. Его молитва принималась.", starsRequired: 300, isJanna: true },
        { id: 10, name: "Абу Убайда", fullName: "Абу Убайда ибн аль-Джаррах", arabicTitle: "أَمِينُ الأُمَّة", titleMeaning: "Честный уммы", story: "Один из десяти обещанных Рая. Пророк ﷺ назвал его «честным уммы».", starsRequired: 300, isJanna: true },
        { id: 11, name: "Халид", fullName: "Халид ибн аль-Валид", arabicTitle: "سَيْفُ اللَّهِ", titleMeaning: "Меч Аллаха", story: "Великий полководец. Не проиграл ни одной битвы. Пророк ﷺ назвал его «Мечом Аллаха».", starsRequired: 600, isJanna: false },
        { id: 12, name: "Билял", fullName: "Билял ибн Рабах", arabicTitle: "مُؤَذِّنُ الرَّسُول", titleMeaning: "Муэдзин Посланника", story: "Первый муэдзин в Исламе. Эфиопский раб, подвергшийся пыткам.", starsRequired: 500, isJanna: false }
    ];

    // РАСШИРЕННЫЙ СПИСОК КАРТОЧЕК ДЛЯ ДЖУМА (ДОБАВЛЕНО МНОГО НОВЫХ)
    const JUMA_LINKS = [
        { title: "Пятничная хутба 1", url: "https://youtu.be/mrFKaKfkbcs?si=v9kQBVogp_xvVcl6" },
        { title: "Говорите о Коране уверенно и просто | Нуман Али Хан", url: "https://youtu.be/C5RtLVPRyW0?si=mOCC2dNGRZj2-xb_" },
        { title: "Пятничная хутба 3", url: "https://youtu.be/twXi4BaJ79A?si=NAwhQafh-v-c6_lv" },
        { title: "Пятничная хутба 4", url: "https://youtu.be/Jjdpo7U09_8?si=Ims8_j-ZJNXm3Nb8" },
        { title: "Пятничная хутба 5", url: "https://youtu.be/hvPmTbXPGYk?si=dg1XENi_0H08FFyn" },
        { title: "Пятничная хутба 6", url: "https://youtu.be/VjX2r6i2P_4?si=WO3OsHXasFaCROeq" },
        { title: "Пятничная хутба 7", url: "https://youtu.be/-ZoyVvfDv60?si=fXyYu4eV_yczOsh7" },
        { title: "Пятничная хутба 8", url: "https://youtu.be/R5X4kxW3pJQ?si=dZuwvrQH63zxcvBl" },
        { title: "Пятничная хутба 9", url: "https://youtu.be/cLOU89dkhL0?si=2u1v-xgEiAi3gjal" },
        { title: "Стойкость с силой | Нуман Али Хан", url: "https://youtu.be/qbnTK48cE5o?si=wT3VbTPoh1SNVTWC" }
    ];

    // ДАННЫЕ О БИТВАХ
    const BATTLE_DATA = [
        { id: 'badr', name: 'Битва при Бадре', year: '2 г.х.', emoji: '⚔️', story: 'Первое крупное сражение мусульман против курайшитов. 313 мусульман против 1000 язычников. Аллах ниспослал ангелов в помощь, и мусульмане одержали решительную победу.', result: 'Победа мусульман', cardRarity: 'legendary' },
        { id: 'uhud', name: 'Битва при Ухуде', year: '3 г.х.', emoji: '🏹', story: 'Курайшиты жаждали мести за Бадр. Мусульмане сначала побеждали, но лучники покинули позицию, и враг ударил с тыла. Пророк ﷺ был ранен, Хамза убит.', result: 'Поражение (урок)', cardRarity: 'epic' },
        { id: 'khandaq', name: 'Битва у Рва', title: 'Хандак', year: '5 г.х.', emoji: '🕳️', image: 'https://raw.githubusercontent.com/Mgmdov/Kunmusliman/main/images/cards/khandaq.jpg', story: 'Союз 10 000 врагов осадил Медину. По совету Салмана аль-Фариси мусульмане вырыли ров вокруг города. Враг не мог его преодолеть. Осада длилась около месяца. Аллах послал сильный ветер и холод, который разрушил лагерь союзников и заставил их отступить.', result: 'Победа без боя', cardRarity: 'epic' },
        { id: 'khaybar', name: 'Битва при Хайбаре', title: 'Хайбар', year: '7 г.х.', emoji: '🏰', image: 'https://raw.githubusercontent.com/Mgmdov/Kunmusliman/main/images/cards/khaybar.png', story: 'Поход против иудейских крепостей Хайбара. Пророк ﷺ сказал: «Завтра я вручу знамя человеку, который любит Аллаха и Его Посланника». Знамя было вручено Али ибн Абу Талибу, который проявил невиданную храбрость и открыл ворота крепости.', result: 'Победа', cardRarity: 'epic' },
        { id: 'mutah', name: 'Битва при Муте', year: '8 г.х.', emoji: '🛡️', story: 'Первое столкновение с Византией. Три командира (Зайд, Джафар, Абдуллах ибн Раваха) пали смертью храбрых. Знамя подхватил Халид ибн Валид, который мастерски отвёл войско.', result: 'Тактическое отступление', cardRarity: 'legendary' },
        { id: 'hunain', name: 'Битва при Хунайне', year: '8 г.х.', emoji: '🏔️', story: 'После завоевания Мекки племена Хавазин устроили засаду. Мусульмане дрогнули, но Пророк ﷺ устоял и призвал ансаров, после чего враг был разбит.', result: 'Победа', cardRarity: 'rare' },
        { id: 'tabuk', name: 'Поход на Табук', year: '9 г.х.', emoji: '🔥', story: 'Самый тяжёлый поход в сильную жару против Византии. Лицемеры уклонились, а верующие пожертвовали много имущества. Сражения не было — враг отступил.', result: 'Без боя', cardRarity: 'epic' }
    ];

    // У армии и каталога общие идентификаторы всех 12 кампаний.
    for (const battle of window.ISLAMIC_BATTLES || []) {
        const id = battle.id.replace(/^battle_/, '');
        if (!BATTLE_DATA.some(b => b.id === id)) {
            BATTLE_DATA.push({id, name:battle.name, year:battle.year, emoji:'⚔️',
                cardRarity:battle.rarity, story:battle.story, result:battle.details});
        }
    }
    const ALL_CARDS = [
    { id: 'prophet_story', name: 'Мухаммад ﷺ', title: 'Жизнь Пророка ﷺ', emoji: '🕋', type: 'prophet', rarity: 'mythic', story: 'История жизни Пророка Мухаммада ﷺ: ранние годы, первое откровение, мекканский и мединский периоды, прощальный хадж.', condition: 'prophet_story_read', conditionText: 'Прочитать историю Пророка ﷺ' },
    { id: 's1', name: 'Абу Бакр', title: 'ас-Сиддик', emoji: '👑', type: 'sahabi', rarity: 'legendary', story: 'Первый халиф, ближайший друг Пророка ﷺ. Один из десяти обрадованных Раем.', condition: 'stars_1000', conditionText: '1000 звёзд', isJanna: true },
    { id: 's2', name: 'Умар', title: 'аль-Фарук', emoji: '⚔️', type: 'sahabi', rarity: 'legendary', story: 'Второй халиф, различающий истину. Один из десяти обрадованных Раем.', condition: 'stars_500', conditionText: '500 звёзд', isJanna: true },
    { id: 's3', name: 'Усман', title: 'Зун-Нурайн', emoji: '📖', type: 'sahabi', rarity: 'epic', story: 'Третий халиф, обладатель двух светочей. Один из десяти обрадованных Раем.', condition: 'stars_300', conditionText: '300 звёзд', isJanna: true },
    { id: 's4', name: 'Али', title: 'Абу Тураб', emoji: '🦁', type: 'sahabi', rarity: 'legendary', story: 'Четвёртый халиф, лев Аллаха. Один из десяти обрадованных Раем.', condition: 'stars_750', conditionText: '750 звёзд', isJanna: true },
    { id: 's5', name: 'Тальха', title: 'Тальха добра', emoji: '🌴', type: 'sahabi', rarity: 'epic', story: 'Один из десяти обещанных Рая. Защищал Пророка ﷺ в битве при Ухуде.', condition: 'stars_400', conditionText: '400 звёзд', isJanna: true },
    { id: 's6', name: 'Зубайр', title: 'Апостол Пророка', emoji: '⭐', type: 'sahabi', rarity: 'epic', story: 'Один из десяти обещанных Рая. Пророк ﷺ назвал его своим апостолом.', condition: 'stars_400', conditionText: '400 звёзд', isJanna: true },
    { id: 's7', name: 'Абдуррахман', title: 'Честный уммы', emoji: '💼', type: 'sahabi', rarity: 'epic', story: 'Один из десяти обещанных Рая. Очень богатый и щедрый.', condition: 'stars_350', conditionText: '350 звёзд', isJanna: true },
    { id: 's8', name: 'Саад', title: 'Всадник Ислама', emoji: '🏹', type: 'sahabi', rarity: 'epic', story: 'Один из десяти обещанных Рая. Первый, кто выпустил стрелу на пути Аллаха.', condition: 'stars_350', conditionText: '350 звёзд', isJanna: true },
    { id: 's9', name: 'Саид', title: 'Отец одноглазого', emoji: '🌙', type: 'sahabi', rarity: 'epic', story: 'Один из десяти обещанных Рая. Его молитва принималась.', condition: 'stars_300', conditionText: '300 звёзд', isJanna: true },
    { id: 's10', name: 'Абу Убайда', title: 'Честный уммы', emoji: '🛡️', type: 'sahabi', rarity: 'epic', story: 'Один из десяти обещанных Рая. Пророк ﷺ назвал его «честным уммы».', condition: 'stars_300', conditionText: '300 звёзд', isJanna: true },
    { id: 's11', name: 'Халид', title: 'Сайфуллах', emoji: '⚔️', type: 'sahabi', rarity: 'legendary', story: 'Меч Аллаха, непобеждённый полководец.', condition: 'stars_600', conditionText: '600 звёзд', isJanna: false },
    { id: 's12', name: 'Билял', title: 'Муэдзин', emoji: '🎙️', type: 'sahabi', rarity: 'legendary', story: 'Первый муэдзин в Исламе. Эфиопский раб, подвергшийся пыткам.', condition: 'stars_500', conditionText: '500 звёзд', isJanna: false },
    { id: 'muhammad', secret: true, name: 'Мухаммад', title: 'ﷺ Печать пророков', emoji: '🕌', type: 'prophet', rarity: 'mythic', story: 'Мухаммад ﷺ — последний пророк, печать пророков. Ему ниспослан Коран. Лучший пример для верующих.', condition: 'secret', conditionText: '???' },
    // КАРТОЧКИ ДЖУМА
    { id: 'j1', name: 'Пятничная', title: 'Благословение', emoji: '🌟', type: 'juma', rarity: 'legendary', story: 'Особая пятничная карта', ayah: '«И стремитесь к поминанию Аллаха» (62:9)' },
    { id: 'j2', name: 'Пятничная', title: 'Свет', emoji: '💡', type: 'juma', rarity: 'legendary', story: 'Свет между двумя пятницами', ayah: '«Аллах — Свет небес и земли» (24:35)' },
    { id: 'j3', name: 'Пятничная', title: 'Милость', emoji: '🌙', type: 'juma', rarity: 'legendary', story: 'Милость Аллаха безгранична', ayah: '«Милость Моя объемлет всякую вещь» (7:156)' },
    { id: 'j4', name: 'Пятничная', title: 'Прощение', emoji: '🤲', type: 'juma', rarity: 'legendary', story: 'В пятницу есть час, когда дуа принимается', ayah: '«Просите Аллаха о прощении» (71:10)' },
    { id: 'j5', name: 'Пятничная', title: 'Саджда', emoji: '🕌', type: 'juma', rarity: 'legendary', story: 'Земной поклон — высшее проявление покорности', ayah: '«Падите ниц перед Аллахом и поклоняйтесь» (53:62)' },
    { id: 'j6', name: 'Пятничная', title: 'Барака', emoji: '✨', type: 'juma', rarity: 'legendary', story: 'Благословение пятницы', ayah: '«Это — благословенное Писание» (6:92)' },
    { id: 'j7', name: 'Пятничная', title: 'Сабр', emoji: '🌴', type: 'juma', rarity: 'legendary', story: 'Терпение — ключ к успеху', ayah: '«О те, которые уверовали! Обратитесь за помощью к терпению и намазу» (2:153)' },
    { id: 'j8', name: 'Пятничная', title: 'Шукр', emoji: '🙏', type: 'juma', rarity: 'legendary', story: 'Благодарность Аллаху', ayah: '«Если вы будете благодарны, Я одарю вас ещё большим» (14:7)' },
    { id: 'j9', name: 'Пятничная', title: 'Таваккуль', emoji: '🤲', type: 'juma', rarity: 'legendary', story: 'Упование на Аллаха', ayah: '«И на Аллаха пусть уповают верующие» (3:122)' },
    { id: 'j10', name: 'Пятничная', title: 'Ихлас', emoji: '💚', type: 'juma', rarity: 'legendary', story: 'Искренность в вере', ayah: '«Скажи: Он — Аллах Единый» (112:1)' },
    // КАРТОЧКИ БИТВ
    ...BATTLE_DATA.map(b => ({ id: `battle_${b.id}`, name: b.name, title: b.year, emoji: b.emoji, image: b.image || null, type: 'battle', rarity: b.cardRarity, story: `${b.story} Результат: ${b.result}`, condition: `battle_${b.id}`, conditionText: `Пройти этап в Армии` })),
    { id: 'z1', name: 'Зикр', title: '50 тысяч', emoji: '📿', type: 'achievement', rarity: 'epic', story: '50 000 зикров', condition: 'zikr_50000', conditionText: '50 000 зикров' },
    { id: 'z2', name: 'Зикр', title: '100 тысяч', emoji: '📿', type: 'achievement', rarity: 'legendary', story: '100 000 зикров', condition: 'zikr_100000', conditionText: '100 000 зикров' },
    { id: 'z3', name: 'Зикр', title: '500 тысяч', emoji: '🔥', type: 'achievement', rarity: 'legendary', story: '500 000 зикров', condition: 'zikr_500000', conditionText: '500 000 зикров' },
    { id: 'z4', name: 'Зикр', title: '1 миллион', emoji: '🏆', type: 'achievement', rarity: 'mythic', story: '1 000 000 зикров', condition: 'zikr_1000000', conditionText: '1 000 000 зикров' },
    { id: 'sal1', name: 'Салават', title: '50 тысяч', emoji: '🌹', type: 'achievement', rarity: 'epic', story: '50 000 салаватов', condition: 'salawat_50000', conditionText: '50 000 салаватов' },
    { id: 'sal2', name: 'Салават', title: '100 тысяч', emoji: '🌹', type: 'achievement', rarity: 'legendary', story: '100 000 салаватов', condition: 'salawat_100000', conditionText: '100 000 салаватов' },
    { id: 'sal3', name: 'Салават', title: '500 тысяч', emoji: '🔥', type: 'achievement', rarity: 'legendary', story: '500 000 салаватов', condition: 'salawat_500000', conditionText: '500 000 салаватов' },
    { id: 'sal4', name: 'Салават', title: '1 миллион', emoji: '🏆', type: 'achievement', rarity: 'mythic', story: '1 000 000 салаватов', condition: 'salawat_1000000', conditionText: '1 000 000 салаватов' },
    { id: 'k1', name: 'Хатм', title: 'Первый хатм', emoji: '📖', type: 'achievement', rarity: 'rare', story: 'Первое полное чтение Корана', condition: 'khatm_1', conditionText: 'Завершить один хатм' },
    { id: 'k5', name: 'Хатм', title: '5 хатмов', emoji: '📚', type: 'achievement', rarity: 'epic', story: '5 завершённых хатмов', condition: 'khatm_5', conditionText: '5 хатмов' },
    { id: 'k10', name: 'Хатм', title: '10 хатмов', emoji: '📖', type: 'achievement', rarity: 'epic', story: '10 завершённых хатмов', condition: 'khatm_10', conditionText: '10 хатмов' },
    { id: 'k25', name: 'Хатм', title: '25 хатмов', emoji: '💫', type: 'achievement', rarity: 'legendary', story: '25 завершённых хатмов', condition: 'khatm_25', conditionText: '25 хатмов' },
    { id: 'k50', name: 'Хатм', title: '50 хатмов', emoji: '👑', type: 'achievement', rarity: 'legendary', story: '50 завершённых хатмов', condition: 'khatm_50', conditionText: '50 хатмов' },
    { id: 'k100', name: 'Хатм', title: '100 хатмов', emoji: '🕋', type: 'achievement', rarity: 'mythic', story: '100 завершённых хатмов', condition: 'khatm_100', conditionText: '100 хатмов' },
    { id: 'name1', name: 'Ар-Рахман', title: 'Милостивый', emoji: '🌟', type: 'names', rarity: 'rare', story: 'Ар-Рохма́н — Милостивый ко всем на этом свете.', condition: 'names_1', conditionText: 'Выучить 1 имя' },
    { id: 'name99', name: '99 Имён', title: 'Хранитель', emoji: '👑', type: 'names', rarity: 'mythic', story: 'Все 99 Прекрасных Имён Аллаха!', condition: 'names_99', conditionText: 'Выучить все 99 имён' },
    { id: 'mira_isra', name: 'Исра и Мирадж', title: 'Ночное перенесение', emoji: '🚀', type: 'miracle', rarity: 'legendary', story: 'Пророк ﷺ был перенесён из Мекки в Иерусалим и вознесён на небеса, где ему были показаны знамения Аллаха и предписан пятикратный намаз.', condition: 'khatm_1', conditionText: 'Завершить 1 хатм' },
    { id: 'mira_moon', name: 'Раскол луны', title: 'Знамение', emoji: '🌙', type: 'miracle', rarity: 'legendary', story: 'По просьбе курайшитов Пророк ﷺ указал на луну, и она раскололась на две половины.', condition: 'zikr_50000', conditionText: '50 000 зикров' },
    { id: 'zamzam', name: 'Зам-Зам', title: 'Благословенный источник', emoji: '💧', type: 'miracle', rarity: 'mythic', story: 'Когда Хаджар искала воду для маленького Исмаила, по воле Аллаха забил источник Зам-Зам. «Вода Зам-Зама для того, для чего её пьют».', condition: 'secret', conditionText: '???' }
];

// ========== ИНИЦИАЛИЗАЦИЯ ALL_COLLECTION_CARDS (ТОЛЬКО ОДИН РАЗ) ==========
function initializeAllCollectionCards() {
    // Собираем актуальный каталог из исходных модулей, затем объединяем
    // с локальным каталогом. Это не даёт старому localStorage скрыть новые карты.
    const allCards = [...ALL_CARDS];
    // Подтягиваем полные карточные сведения о сподвижниках из единого справочника.
    SAHABI_DATA.forEach(s => {
        const card = allCards.find(c => c.id === `s${s.id}`);
        if (card) { card.name = s.fullName || s.name; card.title = s.titleMeaning || card.title; card.arabic = s.arabicTitle || ''; card.story = s.story || card.story; }
    });
    
    // Добавляем карточки сур
    for (let i = 1; i <= 114; i++) {
        const story = SURAH_STORIES[i] || `Сура «${SURA_NAMES_RU[i-1]}» — ${i}-я сура Корана.`;
        allCards.push({ 
            id: `su${i}`, 
            name: SURA_NAMES_RU[i-1], 
            title: `${i}-я сура`, 
            emoji: i === 1 ? '🌟' : (i === 36 ? '💚' : '📖'), 
            type: 'surah', 
            rarity: i === 1 ? 'legendary' : (i === 36 ? 'legendary' : 'rare'), 
            story: story,
            image: `https://raw.githubusercontent.com/Mgmdov/Kunmusliman/main/images/surah/${i}.png`,
            condition: `surah_${i}`, 
            conditionText: `Прочитать суру «${SURA_NAMES_RU[i-1]}»` 
        });
    }
    
    // Добавляем карточки пророков
    PROPHETS_DATA.forEach(p => {
        allCards.push({ 
            id: `p${p.id}`, 
            name: p.name, 
            title: p.title, 
            arabic: p.arabic || '',
            emoji: '🕋', 
            type: 'prophet', 
            rarity: p.id === 24 ? 'mythic' : (p.id <= 6 ? 'legendary' : 'rare'), 
            story: p.story,
            image: `https://raw.githubusercontent.com/Mgmdov/Kunmusliman/main/images/prophets/${p.id}.png`,
            condition: p.id === 24 ? 'secret' : `prophet_${p.id}`,
            conditionText: p.id === 24 ? 'Секретное пятничное испытание' : `Открыть пророка ${p.name}`
        });
    });
    
    // Добавляем 65 сюжетных карточек сундуков, если модуль подключён.
    if (Array.isArray(window.CHEST_CARDS)) {
        window.CHEST_CARDS.forEach(card => allCards.push({ ...card, type: card.type || 'chest', emoji: card.emoji || '🃏' }));
    }

    // Добавляем карточки достижений если есть ACHIEVEMENT_CARDS
    if (typeof ACHIEVEMENT_CARDS !== 'undefined') {
        Object.values(ACHIEVEMENT_CARDS).forEach(card => {
            if (!allCards.find(c => c.id === card.id)) {
                allCards.push(card);
            }
        });
    }
    
    // Сохраняем неизвестные текущему каталогу пользовательские карты из localStorage,
    // но при совпадении ID приоритет всегда у актуальных исходных данных.
    try {
        const saved = JSON.parse(localStorage.getItem('all_collection_cards') || '[]');
        if (Array.isArray(saved)) saved.forEach(card => {
            if (card && card.id && !allCards.some(current => current.id === card.id)) allCards.push(card);
        });
    } catch (e) { console.warn('Не удалось объединить старый каталог карточек:', e); }

    const uniqueCards = [...new Map(allCards.filter(c => c && c.id).map(c => [c.id, c])).values()];
    console.log('📦 Собрано всего карточек:', uniqueCards.length);
    return typeof window.kunVerifiedCard === "function" ? uniqueCards.map(window.kunVerifiedCard) : uniqueCards;
}

// Инициализируем ОДИН раз
window.ALL_COLLECTION_CARDS = initializeAllCollectionCards();

// Сохраняем в localStorage
try { localStorage.setItem('all_collection_cards', JSON.stringify(window.ALL_COLLECTION_CARDS)); } catch (e) { console.warn('Каталог карточек доступен без локального кэша:', e?.name); }

console.log('✅ ALL_COLLECTION_CARDS готов, всего:', window.ALL_COLLECTION_CARDS.length);

// ========== ВСПОМОГАТЕЛЬНАЯ ФУНКЦИЯ ДЛЯ ПОЛУЧЕНИЯ КАРТОЧЕК ==========
function getAllCollectionCards() {
    if (!window.ALL_COLLECTION_CARDS || window.ALL_COLLECTION_CARDS.length === 0) {
        window.ALL_COLLECTION_CARDS = initializeAllCollectionCards();
        try { localStorage.setItem('all_collection_cards', JSON.stringify(window.ALL_COLLECTION_CARDS)); } catch (e) { console.warn('Каталог карточек доступен без локального кэша:', e?.name); }
    }
    return window.ALL_COLLECTION_CARDS;
}

const TOTAL_PAGES = 604;
// ========== ФУНКЦИИ ЗАГРУЗКИ И СОХРАНЕНИЯ (С ИСПРАВЛЕННОЙ СИНХРОНИЗАЦИЕЙ) ==========
    function loadLocalBackup() {
        try {
            const key = profileBackupKey(activeProfile);
            let backup = localStorage.getItem(key);
            if (!backup) {
                const owner = localStorage.getItem('muslim_tracker_owner');
                // Migrate only a matching legacy account or an ownerless
                // legacy guest. Keep the legacy copy for rollback.
                if (owner ? owner === activeProfile?.uid : !activeProfile || activeProfile.anonymous) {
                    backup = localStorage.getItem('muslim_tracker_backup');
                    if (backup) localStorage.setItem(key, backup);
                }
            }
            if (!backup) return false;
            Object.assign(userData, JSON.parse(backup));
            delete userData.email;
            ensureFullDataStructure();
            return true;
        } catch (e) { console.warn('Ошибка загрузки бекапа:', e); return false; }
    }

    function saveProfileBackup(profile) {
        if (window.kunDeletingAccount) return;
        if (profile && !profile.anonymous && window.kunWalletLegacyMutationAllowed?.() === false) return;
        try {
            const {email: _email, adminGiftSyncAt: _as, ...progressWithoutEmail} = userData;
            localStorage.setItem(profileBackupKey(profile), JSON.stringify(progressWithoutEmail));
        } catch (e) {}
    }
    function saveLocalBackup() {
        if (!activeProfile && !offlineGuest) return;
        saveProfileBackup(activeProfile);
    }
    
    function normalizeBattleProgress() {
        const aliases = {battle_muta:'battle_mutah', battle_hunayn:'battle_hunain'};
        const cards = userData.unlockedCards || [];
        if (cards.some(id => Object.hasOwn(aliases, id))) {
            userData.unlockedCards = [...new Set(cards.map(id => Object.hasOwn(aliases, id) ? aliases[id] : id))];
        }
    }
    function ensureFullDataStructure() {
        if (!userData.khatm) userData.khatm = { readPages: 0, completedKhatms: 0, period: 30, currentSura: 1, currentPage: 1, lastCompletion: null };
        if (!userData.tauba) userData.tauba = { days: [] };
        if (!userData.zikrCounters) userData.zikrCounters = {};
        if (!userData.azkarChecks) userData.azkarChecks = { morning: {}, evening: {}, morningDate: null, eveningDate: null };
        if (!userData.stars) userData.stars = { totalStars: 0, lastClaimDate: "", unlockedRanks: [] };
        if (!userData.namesLearned) userData.namesLearned = [];
        if (!userData.achievements) userData.achievements = [];
        if (!userData.settings) userData.settings = { zikrNotificationInterval: 0, showChechen: true, hideAyahWidget: false };
        if (!userData.unlockedSurahs) userData.unlockedSurahs = [];
        if (!userData.unlockedProphets) userData.unlockedProphets = [];
        if (userData.totalSalawat === undefined) userData.totalSalawat = 0;
        if (userData.totalZikrOverall === undefined) userData.totalZikrOverall = 0;
        if (!userData.jumaCards) userData.jumaCards = [];
        if (!userData.unlockedCards) userData.unlockedCards = [];
        if (!userData.jumaChecked) userData.jumaChecked = { kahf: false, khutba: false };
        if (userData.dailySalawat === undefined) userData.dailySalawat = 0;
        if (!userData.lastSalawatDate) userData.lastSalawatDate = null;
        if (!userData.fasting) userData.fasting = { days: [], total: 0 };
        if (!userData.ramadan) userData.ramadan = { year: null, days: {} };
        if (!userData.battlesRead) userData.battlesRead = [];
        normalizeBattleProgress();
        if (!userData.quizStats) userData.quizStats = { correct: 0, wrong: 0, totalXP: 0 };
    }

    // ========== ФУНКЦИИ XP И УРОВНЕЙ ==========
    function addXP(amount, {quiet=false}={}) {
        if (window.kunWalletLegacyMutationAllowed?.() === false) return false;
        userData.xp = (userData.xp || 0) + amount;
        let newLevel = 1;
        for (let i = XP_LEVELS.length - 1; i >= 0; i--) {
            if (userData.xp >= XP_LEVELS[i]) { newLevel = i + 1; break; }
        }
        const levelChanged = newLevel > (userData.level || 1);
        if (levelChanged) {
            userData.level = newLevel;
            PROPHETS_DATA.forEach(p => { if (newLevel >= p.unlockLevel && !(userData.unlockedProphets || []).includes(p.id)) unlockProphet(p.id); });
        }
        // The unified notice is only presentation; never issue or change a reward here.
        if (typeof window.kunQueueReward === 'function' && Number.isFinite(amount) && amount > 0) {
            window.kunQueueReward({xp:amount, level:levelChanged ? newLevel : 0});
        } else if (levelChanged && !quiet) showNotification('Новый уровень: '+newLevel);
        saveUserData(); updateHomeWidgets();
    }

    function showXPPopup() {
        // Restore/refresh is not a new reward. Do not announce XP on account load.
        window.kunRenderProgress?.(userData, XP_LEVELS);
    }

    function showNotification(text) {
        if (typeof window.kunNotify === 'function') window.kunNotify(String(text));
    }

    function unlockProphet(id) {
        if (window.kunWalletLegacyMutationAllowed?.() === false) return false;
        if (!userData.unlockedProphets) userData.unlockedProphets = [];
        if (!userData.unlockedProphets.includes(id)) {
            userData.unlockedProphets.push(id);
            const prophet = PROPHETS_DATA.find(p => p.id === id);
            if (prophet && id !== 24) {
                const cardId = `p${id}`;
                if (!userData.unlockedCards) userData.unlockedCards = [];
                if (!userData.unlockedCards.includes(cardId)) userData.unlockedCards.push(cardId);
            }
            saveUserData();
        }
    }

    let lastFirework = -Infinity;
    function showFirework(text) {
    // Несколько одновременных достижений используют один салют.
    if (performance.now() - lastFirework < 1200 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    lastFirework = performance.now();
    const container = document.getElementById('fireworkContainer');
    if (!container) return;
    
    // Очищаем контейнер
    container.innerHTML = '';
    
    // Золотые кольца вокруг текста
    for (let ring = 0; ring < 3; ring++) {
        setTimeout(() => {
            const ringEl = document.createElement('div');
            ringEl.className = 'achievement-ring';
            document.body.appendChild(ringEl);
            setTimeout(() => ringEl.remove(), 2000);
        }, ring * 200);
    }
    
    // Текст достижения
    const centerText = document.createElement('div');
    centerText.className = 'achievement-center-text';
    centerText.innerHTML = text;
    document.body.appendChild(centerText);
    setTimeout(() => centerText.remove(), 3500);
    
    // Частицы салюта
    const colors = ['#FFD700', '#FFA500', '#FF6347', '#FF69B4', '#00CED1', '#ADFF2F', '#FF1493', '#FFE66D'];
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 3;
    
    for (let burst = 0; burst < 5; burst++) {
        setTimeout(() => {
            for (let i = 0; i < 40; i++) {
                const particle = document.createElement('div');
                particle.className = 'firework-particle';
                particle.style.left = cx + 'px';
                particle.style.top = cy + 'px';
                particle.style.background = colors[Math.floor(Math.random() * colors.length)];
                particle.style.setProperty('--tx', (Math.random() - 0.5) * 300 + 'px');
                particle.style.setProperty('--ty', (Math.random() - 0.5) * 300 + 'px');
                particle.style.width = (4 + Math.random() * 6) + 'px';
                particle.style.height = particle.style.width;
                container.appendChild(particle);
                setTimeout(() => particle.remove(), 1500);
            }
        }, burst * 250);
    }
}
// ========== ФУНКЦИИ АВТОРИЗАЦИИ И СИНХРОНИЗАЦИИ ==========
    const ENTRY_CHOICE_KEY = 'kunmusliman_entry_choice_v1';
    function showEntryGate() {
        const gate = document.getElementById('kunEntryGate');
        if (gate) gate.style.display = 'flex';
        document.body.style.overflow = 'hidden';
    }
    function hideEntryGate() {
        const gate = document.getElementById('kunEntryGate');
        if (gate) gate.style.display = 'none';
        if (document.getElementById('authModal')?.style.display !== 'flex' && document.getElementById('kunOnboarding')?.style.display !== 'flex') document.body.style.overflow = '';
    }
    function signalEntryReady() {
        if(currentUser?.uid !== auth.currentUser?.uid || !!currentUser?.isAnonymous !== !!auth.currentUser?.isAnonymous) return;
        if (window.kunWalletLegacyMutationAllowed?.() === false) {
            // General rollout authenticates and opens protected navigation on
            // normal entry. Keep the retry screen only when server readiness fails.
            if (managedNavigation&&managedHomeEligible?.() || managedOpening) return;
            showWalletGate();
            if (walletProfileGate?.mode()==='managed'&&window.KunWalletSession?.generalManagedRelease?.(location,auth)===true) startManagedNavigation().catch(()=>{});
            return;
        }
        hideWalletGate();
        // Auth observers may reopen the entry gate before signup records its choice.
        // Only a completed scoped entry may dismiss it; signed-out state still uses the gate.
        if ((currentUser || offlineGuest) && localStorage.getItem(ENTRY_CHOICE_KEY)) hideEntryGate();
        if (window.__kunEntryReady && window.__kunEntryUid === currentUser?.uid) return;
        window.__kunEntryUid = currentUser?.uid;
        window.__kunEntryReady = true;
        window.dispatchEvent(new Event('kun:entry-ready'));
    }
    function setAuthTabMode(mode) {
        for (const [id, name] of [['loginTabBtn','login'],['registerTabBtn','register']]) {
            const button = document.getElementById(id);
            if (!button) continue;
            const active = name === mode;
            button.classList.toggle('secondary', !active);
            button.setAttribute('aria-pressed', String(active));
            button.style.removeProperty('background');
        }
    }
    function openAuthModal() { hideEntryGate(); document.getElementById('authModal').style.display = 'flex'; }
    function closeAuthModal() {
        document.getElementById('authModal').style.display = 'none';
        document.getElementById('authError').textContent = '';
        document.getElementById('loginForm').style.display = 'block';
        document.getElementById('registerForm').style.display = 'none';
        document.getElementById('forgotPasswordForm').style.display = 'none';
        setAuthTabMode('login');
        if (!localStorage.getItem(ENTRY_CHOICE_KEY)) showEntryGate();
        else if (document.getElementById('kunOnboarding')?.style.display !== 'flex') document.body.style.overflow = '';
    }
    let guestSwitchPending = false;
    window.startKunGuestEntry = async function() {
        if(typeof walletAppRehearsal!=='undefined'&&walletAppRehearsal)return;
        if (guestSwitchPending || (typeof emailEntryPending!=='undefined'&&emailEntryPending) ||
            (typeof googleEntryPending!=='undefined'&&googleEntryPending) || window.kunDeletingAccount) return;
        guestSwitchPending = true;
        const previousChoice = localStorage.getItem(ENTRY_CHOICE_KEY);
        const guestBtn = document.getElementById('kunEntryGuest');
        const priorText = guestBtn?.textContent;
        const priorDisabled = guestBtn?.disabled;
        if (guestBtn) { guestBtn.disabled = true; guestBtn.textContent = 'Подключаем гостевой режим…'; }
        const restoreChoice = () => {
            if (localStorage.getItem(ENTRY_CHOICE_KEY) !== 'guest') return;
            if (previousChoice === null) localStorage.removeItem(ENTRY_CHOICE_KEY);
            else localStorage.setItem(ENTRY_CHOICE_KEY, previousChoice);
        };
        try {
            const u = auth.currentUser;
            if (u?.isAnonymous) {
                currentUser = u;
                selectProfile(u);
                localStorage.setItem(ENTRY_CHOICE_KEY, 'guest');
                await loadUserData();
                if (auth.currentUser?.uid === u.uid && auth.currentUser?.isAnonymous === true) signalEntryReady();
                return;
            }
            if (u) {
                await window.kunPrayerPush?.beforeSignOut();
                if (auth.currentUser?.uid !== u.uid) return;
                // The observer starts anonymous entry after a successful logout.
                localStorage.setItem(ENTRY_CHOICE_KEY, 'guest');
                await auth.signOut();
                return;
            }
            localStorage.setItem(ENTRY_CHOICE_KEY, 'guest');
            if (!await signInAnonymously() && auth.currentUser && !auth.currentUser.isAnonymous) restoreChoice();
        } catch (e) {
            restoreChoice();
            const status = document.getElementById('authModal')?.style?.display === 'flex' ?
                document.getElementById('authError') : document.getElementById('kunEntryStatus');
            if (status) status.textContent = 'Не удалось переключиться в гостевой режим. Попробуйте ещё раз.';
            console.warn('Не удалось переключить аккаунт в гостевой режим', e);
        } finally {
            guestSwitchPending = false;
            if (guestBtn) { guestBtn.disabled = priorDisabled; guestBtn.textContent = priorText; }
        }
    };
    document.getElementById('kunEntryEmail')?.addEventListener('click', openAuthModal);
    // GUEST_WARNING_START
    // Warn only for a deliberate selection; session recovery still uses signInAnonymously.
    let guestWarningOrigin = null;
    let guestWarningDecision = false;
    function requestKunGuestEntry(event) {
        if(typeof walletAppRehearsal!=='undefined'&&walletAppRehearsal)return;
        event?.preventDefault?.();
        if ((typeof emailEntryPending!=='undefined'&&emailEntryPending) ||
            (typeof googleEntryPending!=='undefined'&&googleEntryPending) ||
            (typeof guestSwitchPending!=='undefined'&&guestSwitchPending)) return;
        const dialog = document.getElementById('kunGuestWarning');
        if (!dialog || dialog.open) return;
        guestWarningOrigin = document.activeElement;
        guestWarningDecision = false;
        if (typeof dialog.showModal === 'function') dialog.showModal();
        else dialog.setAttribute('open','');
        document.getElementById('kunGuestAccount')?.focus();
    }
    function closeKunGuestWarning() {
        const dialog = document.getElementById('kunGuestWarning');
        if (!dialog?.open) return false;
        if (typeof dialog.close === 'function') dialog.close();
        else dialog.removeAttribute('open');
        return true;
    }
    document.getElementById('kunEntryGuest')?.addEventListener('click', requestKunGuestEntry);
    document.getElementById('continueAsGuest')?.addEventListener('click', requestKunGuestEntry);
    document.getElementById('kunGuestWarning')?.addEventListener('close', () => {
        if (!guestWarningDecision) guestWarningOrigin?.focus?.();
        guestWarningOrigin = null;
    });
    document.getElementById('kunGuestAccount')?.addEventListener('click', () => {
        guestWarningDecision = true;
        if (!closeKunGuestWarning()) return;
        const modal = document.getElementById('authModal');
        if (modal) modal.style.display = 'none';
        showEntryGate();
        document.getElementById('kunEntryGoogle')?.focus();
    });
    document.getElementById('kunGuestContinue')?.addEventListener('click', () => {
        guestWarningDecision = true;
        if (!closeKunGuestWarning()) return;
        window.startKunGuestEntry();
    });
    // GUEST_WARNING_END

    // GOOGLE_ENTRY_START
    // NATIVE_GOOGLE_START
    function requestNativeGoogleToken() {
        const bridge = window.kunAndroid;
        return new Promise((resolve, reject) => {
            const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2,'0')).join('');
            const fail = code => Object.assign(new Error('Google sign-in unavailable'), {code});
            const previous = bridge.onmessage || null;
            const finish = (error, token) => {
                clearTimeout(timer);
                bridge.onmessage = previous;
                if (error) reject(fail(error)); else resolve(token);
            };
            const timer = setTimeout(() => finish('auth/network-request-failed'), 180000);
            bridge.onmessage = event => {
                try {
                    const data = JSON.parse(event.data);
                    if (data.kind !== 'google-result' || data.requestId !== id) return;
                    if (typeof data.idToken === 'string' && data.idToken.length > 0 && data.idToken.length <= 16000) finish(null, data.idToken);
                    else finish(data.error === 'auth/popup-closed-by-user' ? data.error : 'auth/network-request-failed');
                } catch (_) { /* Ignore malformed unrelated messages. */ }
            };
            try { bridge.postMessage(JSON.stringify({kind:'google',requestId:id})); }
            catch (_) { finish('auth/network-request-failed'); }
        });
    }
    // NATIVE_GOOGLE_END
    let googleEntryPending = false;
    function googleEntryError(code) {
        switch (code) {
        case 'auth/popup-closed-by-user': return 'Окно Google закрыто. Можно попробовать снова или войти по почте.';
        case 'auth/popup-blocked': return 'Браузер заблокировал окно Google. Откройте сайт в Safari или войдите по почте.';
        case 'auth/account-exists-with-different-credential':
        case 'auth/credential-already-in-use':
            return 'Для этого адреса уже есть аккаунт. Войдите прежним способом, чтобы открыть свой прогресс.';
        case 'auth/network-request-failed': return 'Нет связи с Google. Проверьте интернет и попробуйте снова.';
        default: return 'Не удалось войти через Google. Попробуйте позже или войдите по почте.';
        }
    }
    async function startGoogleEntry(buttonId, statusId) {
        if(typeof walletAppRehearsal!=='undefined'&&walletAppRehearsal)return;
        if (googleEntryPending || (typeof emailEntryPending!=='undefined'&&emailEntryPending) || window.kunDeletingAccount) return;
        const status = document.getElementById(statusId);
        const buttons = [buttonId, 'kunEntryGoogle', 'kunModalGoogle', 'kunEntryGuest', 'kunEntryEmail', 'loginBtn', 'registerBtn']
            .filter((id,i,all) => all.indexOf(id) === i)
            .map(id => document.getElementById(id)).filter(Boolean);
        const oldStates = buttons.map(button => button.disabled);
        let stage = 'google';
        googleEntryPending = true;
        status.textContent = '';
        buttons.forEach(button => { button.disabled = true; });
        try {
            const provider = new firebase.auth.GoogleAuthProvider();
            provider.setCustomParameters({prompt:'select_account'});
            let result;
            if (window.kunAndroid && typeof window.kunAndroid.postMessage === 'function') {
                const idToken = await requestNativeGoogleToken();
                result = await auth.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(idToken));
            } else {
                result = await auth.signInWithPopup(provider);
            }
            if (!result.user || result.user.isAnonymous) throw new Error('Missing Google session');
            if (auth.currentUser?.uid !== result.user.uid || auth.currentUser?.isAnonymous !== false) {
                throw new Error('Profile changed');
            }
            stage = 'profile';
            currentUser = result.user;
            selectProfile(currentUser);
            await loadUserData({requireServer:true});
            if (auth.currentUser?.uid !== result.user.uid || currentUser?.uid !== result.user.uid) {
                throw new Error('Profile changed');
            }
            localStorage.setItem(ENTRY_CHOICE_KEY, 'google');
            closeAuthModal();
            signalEntryReady();
        } catch (error) {
            status.textContent = stage === 'profile'
                ? 'Не удалось загрузить профиль. Проверьте интернет и снова нажмите «Продолжить с Google».'
                : googleEntryError(error?.code);
        } finally {
            googleEntryPending = false;
            buttons.forEach((button,i) => { button.disabled = oldStates[i]; });
        }
    }
    // GOOGLE_ENTRY_END
    document.getElementById('kunEntryGoogle')?.addEventListener('click', e => { if (!window.kunAndroid || e.isTrusted) startGoogleEntry('kunEntryGoogle','kunEntryStatus'); });
    document.getElementById('kunModalGoogle')?.addEventListener('click', e => { if (!window.kunAndroid || e.isTrusted) startGoogleEntry('kunModalGoogle','authError'); });

    let anonymousEntryPending = false;
    async function signInAnonymously() {
        if(typeof walletAppRehearsal!=='undefined'&&walletAppRehearsal)return false;
        if (anonymousEntryPending || auth.currentUser && !auth.currentUser.isAnonymous ||
            (typeof emailEntryPending!=='undefined'&&emailEntryPending) || window.kunDeletingAccount) return false;
        anonymousEntryPending = true;
        localStorage.setItem(ENTRY_CHOICE_KEY, 'guest');
        try {
            const result = await auth.signInAnonymously();
            if (!result?.user || result.user.isAnonymous !== true || auth.currentUser?.uid !== result.user.uid ||
                auth.currentUser?.isAnonymous !== true) return false;
            currentUser = auth.currentUser;
            selectProfile(currentUser);
            closeAuthModal();
            return true;
        } catch (error) {
            console.error('Ошибка гостевого входа:', error);
            // A delayed failed anonymous request must not open another user's
            // profile as an offline guest. Only a genuinely signed-out SDK may.
            if (auth.currentUser) return false;
            currentUser = null;
            selectProfile(null);
            offlineGuest = true;
            loadLocalBackup();
            closeAuthModal();
            updateAllUI();
            signalEntryReady();
            return true;
        } finally {
            anonymousEntryPending = false;
        }
    }
    
    // Сравниваем позиции внутри одного прохождения. В новом круге страница
    // 1 новее страницы 604 из предыдущего, в том числе при ручном сбросе.
    function compareKhatm(a = {}, b = {}) {
        return (a.completedKhatms || 0) - (b.completedKhatms || 0) ||
            (a.resetAt || 0) - (b.resetAt || 0);
    }
    // Per-round credits survive explicit restart and stale-device sync.
    // The active progress belongs to the newest reset; the reward union
    // belongs to the whole reading round, regardless of reset timestamp.
    function mergeLegacyKhatmState(a={},b={},preferLocal=false) {
        a ||= {}; b ||= {};
        const cmp=compareKhatm(a,b), selected=(cmp>0||(!cmp&&((a.readPages||0)>(b.readPages||0)||preferLocal&&(a.readPages||0)===(b.readPages||0))))?a:b;
        const out={...selected}, round=Number(out.completedKhatms)||0;
        const ids=(v,max)=>[...new Set((Array.isArray(v)?v:[]).filter(n=>Number.isInteger(n)&&n>=1&&n<=max))];
        if(!cmp)out.confirmedSurahs=ids([...(a.confirmedSurahs||[]),...(b.confirmedSurahs||[])],114);
        out.totalPagesRead=Math.max(a.totalPagesRead||0,b.totalPagesRead||0,round*604+(out.readPages||0));
        const sameRound=[a,b].filter(k=>(Number(k.completedKhatms)||0)===round), existing=sameRound.filter(k=>k.rewardLedger?.version===1&&k.rewardLedger.round===round);
        if(existing.length){
            const pages=[],surahs=[];
            let uncertain=false;
            for(const k of sameRound){
                const r=k.rewardLedger;
                if(r?.version===1&&r.round===round){
                    pages.push(...ids(r.pages,604));surahs.push(...ids(r.surahs,114));
                    if(r.uncertainPages!==false)uncertain=true;
                }else if((Number(k.readPages)||0)>0||(Number(k.totalPagesRead)||0)>round*604||k.resetAt)uncertain=true;
                surahs.push(...ids(k.confirmedSurahs,114));
            }
            const current=sameRound.filter(k=>(Number(k.resetAt)||0)===(Number(out.resetAt)||0));
            const chosenActive=selected.rewardLedger?.activePages;
            let activePages=Array.isArray(chosenActive)&&ids(chosenActive,604).length===(Number(out.readPages)||0)?ids(chosenActive,604):null;
            if(activePages===null&&!out.readPages)activePages=[];
            if(activePages!==null&&current.length>1){
                for(const k of current){
                    const r=k.rewardLedger;
                    if(!k.readPages)continue;
                    if(r?.version!==1||r.round!==round||!Array.isArray(r.activePages)||ids(r.activePages,604).length!==(Number(k.readPages)||0)){activePages=null;uncertain=true;break;}
                    activePages=ids([...activePages,...r.activePages],604);
                }
            }
            // Keep the selected device's progress if aggregate-only data
            // prevents reconstruction; never replace the reward union.
            if(activePages!==null&&activePages.length!==Number(out.readPages||0))out.readPages=activePages.length;
            out.totalPagesRead=Math.max(out.totalPagesRead,round*604+(out.readPages||0));
            out.rewardLedger={version:1,round,pages:ids(pages,604),surahs:ids(surahs,114),activePages,uncertainPages:uncertain||activePages===null};
        }
        return out;
    }
    function adoptLegacyKhatmState(current, incoming, preferLocal=false) {
        const merged=mergeLegacyKhatmState(current,incoming,preferLocal);
        const newer=compareKhatm(merged,current||{})>0;
        if(newer && Number(merged.resetAt||0)>Number(current?.resetAt||0)){
            // Reset read markers from the superseded local round; preserve
            // user-created bookmarks (qr_bm) and all recorded reward receipts.
            try{
                localStorage.setItem('qr_readpages',JSON.stringify(merged.rewardLedger?.activePages||[]));
                localStorage.setItem('qr_last',JSON.stringify({p:merged.currentPage||1,s:merged.currentSura||1,a:merged.currentAyah||1,t:Date.now()}));
            }catch(_){}
        }
        // Do not invalidate an in-flight lookup of the same selected page.
        // Old async requests already check object identity on a newer position.
        return current&&!newer&&current.currentPage===merged.currentPage?Object.assign(current,merged):merged;
    }
    const AVATAR_PRICES = Object.freeze({'kun-avatar-sapphire':5000, 'kun-avatar-obsidian':7500});
    function avatarReceipts(profile) {
        const purchased = profile?.avatarPurchases || {};
        return Object.fromEntries(Object.keys(AVATAR_PRICES).filter(id => purchased[id] === true).map(id => [id, true]));
    }
    function starBalance(profile) {
        const balance = profile?.stars?.totalStars;
        return Number.isSafeInteger(balance) && balance >= 0 ? balance : 0;
    }
    function pendingAvatarDebit(profile, receipts) {
        const paid = avatarReceipts(profile);
        return Object.keys(receipts).reduce((sum, id) => sum + (paid[id] ? 0 : AVATAR_PRICES[id] || 0), 0);
    }
    function giftStarsSeen(profile, fallback = 0) {
        const amount = profile?.adminGiftStarsApplied;
        return Number.isSafeInteger(amount) && amount >= 0 ? amount : fallback;
    }
    function adjustedStarBalance(profile, receipts, credited, missingReceipt = 0) {
        return Math.max(0,starBalance(profile) - pendingAvatarDebit(profile,receipts) +
            Math.max(0,credited-giftStarsSeen(profile,missingReceipt)));
    }
    function applyAdminGiftWallet(profile, wallet) {
        const amount = wallet?.stars, previous = giftStarsSeen(profile);
        let changed = false;
        if(Number.isSafeInteger(amount)&&amount>previous&&amount<=1000000000) {
            profile.stars ||= {};
            profile.stars.totalStars = starBalance(profile) + amount - previous;
            profile.adminGiftStarsApplied = amount;
            changed = true;
        }
        for(const [id, granted] of Object.entries(wallet?.cards || {})) {
            if(granted!==true||!/^(?!ee_)[a-zA-Z0-9_-]{1,60}$/.test(id)||['p24','muhammad','prophet_story'].includes(id))continue;
            profile.unlockedCards ||= [];
            if(!profile.unlockedCards.includes(id)&&!profile.chestCards?.[id]) {
                profile.unlockedCards.push(id);
                (profile.cardTimes ||= {})[id]=Date.now();
                changed=true;
            }
        }
        return changed;
    }
    function syncAvatarWallet(target, remote, mergeBalances) {
        const known = avatarReceipts(target);
        const remoteReceipts = avatarReceipts(remote);
        const receipts = {...known, ...remoteReceipts};
        if (Object.keys(receipts).length) target.avatarPurchases = receipts;
        const credited = Math.max(giftStarsSeen(target),giftStarsSeen(remote));
        // Legacy local backups omitted the receipt even when their balance
        // already included the gift. Do not credit settled cloud gifts again.
        const localNet = adjustedStarBalance({...target,avatarPurchases:known},receipts,credited,giftStarsSeen(remote));
        const remoteNet = adjustedStarBalance(remote,receipts,credited);
        if(credited) target.adminGiftStarsApplied=credited;
        target.stars ||= {};
        target.stars.totalStars = mergeBalances ? Math.max(localNet, remoteNet) : localNet;
    }
    function streakDate(value) {
        return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : '';
    }
    function mergeStreakData(device = {}, cloud = {}) {
        device ||= {}; cloud ||= {};
        const localDay = streakDate(device.lastDate), remoteDay = streakDate(cloud.lastDate);
        const newer = remoteDay >= localDay ? cloud : device;
        const claims = {};
        for (const data of [device, cloud]) {
            for (const [date, count] of Object.entries(data.rewardClaims || {})) {
                if (streakDate(date) && Number.isSafeInteger(count) && count > 0) claims[date] = Math.max(count, claims[date] || 0);
            }
        }
        const merged = {...newer,lastDate:localDay > remoteDay ? localDay : remoteDay,rewardClaims:claims};
        if (localDay === remoteDay) {
            merged.streak = Math.max(device.streak || 0,cloud.streak || 0);
            merged.rewardPaid = !!(device.rewardPaid || cloud.rewardPaid);
            merged.claimedToday = !!(device.claimedToday || cloud.claimedToday);
            merged.tasksCompleted = {};
            for (const done of [device.tasksCompleted,cloud.tasksCompleted]) {
                for (const [task, value] of Object.entries(done || {})) {
                    if (value === true || (Number.isSafeInteger(value) && value > 0)) {
                        const prior = merged.tasksCompleted[task];
                        if (typeof value === 'number') merged.tasksCompleted[task] = Math.max(typeof prior === 'number' ? prior : 0,value);
                        else if (!prior) merged.tasksCompleted[task] = true;
                    }
                }
            }
            const baselines = [device.activityBase,cloud.activityBase].filter(n => Number.isFinite(n) && n >= 0);
            if (baselines.length) merged.activityBase = Math.min(...baselines);
        }
        merged.streak ||= 0;
        merged.tasksCompleted ||= {};
        merged.lastSeenTs = Math.max(device.lastSeenTs || 0,cloud.lastSeenTs || 0);
        return merged;
    }
    function mergeStreakWoodenChests(local, cloud) {
        const merged = {};
        for (const record of [local,cloud]) {
            for (const [date, status] of Object.entries(record || {})) {
                if (streakDate(date) && (status === 'ready' || status === 'opened') && merged[date] !== 'opened') merged[date] = status;
            }
        }
        return merged;
    }
    function mergeProgress(cloud) {
        const local = { ...userData };
        Object.assign(userData, cloud);
        userData.streakData = mergeStreakData(local.streakData,cloud.streakData);
        userData.streakWoodenChests = mergeStreakWoodenChests(local.streakWoodenChests,cloud.streakWoodenChests);
        delete userData.email;
        userData.khatm=adoptLegacyKhatmState(local.khatm,cloud.khatm);
        for (const key of ['xp','level','totalZikrOverall','totalSalawat','tasbihTotal','quranPagesRewarded','jumaClaimCount']) {
            userData[key] = Math.max(local[key]||0, cloud[key]||0);
        }
        userData.stars ||= {};
        const mergedWallet = {stars:{totalStars:starBalance(local)}, avatarPurchases:avatarReceipts(local),adminGiftStarsApplied:local.adminGiftStarsApplied};
        syncAvatarWallet(mergedWallet, cloud, true);
        userData.stars.totalStars = mergedWallet.stars.totalStars;
        if(giftStarsSeen(mergedWallet)) userData.adminGiftStarsApplied=giftStarsSeen(mergedWallet);
        if(Object.keys(mergedWallet.avatarPurchases).length) userData.avatarPurchases = mergedWallet.avatarPurchases;
        for (const key of ['achievements','unlockedCards','unlockedProphets','unlockedSurahs','battlesRead','readEducationalStories','readCompanionStories','namesLearned','rewardedNames','starRewardClaims']) {
            const values = [cloud[key],local[key]].filter(Array.isArray).flat();
            userData[key] = [...new Set(values)];
        }
        userData.jumaCards = [...new Map([...(cloud.jumaCards||[]),...(local.jumaCards||[])].map(c=>[c.id,c])).values()];
        userData.lastJumaClaim = [cloud.lastJumaClaim, local.lastJumaClaim].filter(Boolean).sort().pop() || '';
        userData.jumaKhutbaClaims={...(local.jumaKhutbaClaims||{}),...(cloud.jumaKhutbaClaims||{})};
        const coverage={};
        for(const candidate of [local.surahReadCoverage,cloud.surahReadCoverage])for(const [id,e] of Object.entries(candidate||{})){
            const n=Number(id);if(!Number.isInteger(n)||n<1||n>114||!Number.isInteger(e?.total)||e.total<1||e.total>286||!Array.isArray(e.ayahs))continue;
            if(!coverage[n]||coverage[n].total!==e.total)coverage[n]={total:e.total,ayahs:[]};
            coverage[n].ayahs=[...new Set([...coverage[n].ayahs,...e.ayahs].filter(a=>Number.isInteger(a)&&a>=1&&a<=e.total))];
        }
        userData.surahReadCoverage=coverage;
        userData.surahPendingPages=[...new Set([local.surahPendingPages,cloud.surahPendingPages].filter(Array.isArray).flat().filter(p=>Number.isInteger(p)&&p>=1&&p<=604))];
        userData.muhammadSecretRitualClaimed = !!(local.muhammadSecretRitualClaimed || cloud.muhammadSecretRitualClaimed);
        userData.easterEggs = {...local.easterEggs,...cloud.easterEggs};
        if (local.lastSalawatDate && (local.lastSalawatDate > (cloud.lastSalawatDate||'') ||
            (local.lastSalawatDate === cloud.lastSalawatDate && local.dailySalawat > (cloud.dailySalawat||0)))) {
            userData.lastSalawatDate = local.lastSalawatDate;
            userData.dailySalawat = local.dailySalawat;
            userData.salawatOffset = local.salawatOffset||0;
            userData.muhammadSecretRitual = local.muhammadSecretRitual || null;
        } else if (local.lastSalawatDate && local.lastSalawatDate === cloud.lastSalawatDate &&
            local.dailySalawat === 1000 && cloud.dailySalawat === 1000 && !userData.muhammadSecretRitualClaimed) {
            const now = Date.now();
            const validRitual = ritual => ritual?.date === local.lastSalawatDate && ritual.count === 1000 &&
                Number.isFinite(ritual.startedAt) && ritual.startedAt > 0 && ritual.startedAt <= now;
            // Keep the later of two valid starts so a sync cannot shorten the pause.
            userData.muhammadSecretRitual = [local.muhammadSecretRitual, cloud.muhammadSecretRitual]
                .filter(validRitual).sort((a, b) => b.startedAt - a.startedAt)[0] || null;
        }
        ensureFullDataStructure();
    }
    async function loadUserData({requireServer = false} = {}) {
        if (!currentUser) { if (!auth.currentUser && loadLocalBackup()) updateAllUI(); return; }
        const uid = currentUser.uid;
        const registered = !currentUser.isAnonymous;
        const matchingIdentity = () => currentUser?.uid === uid && auth.currentUser?.uid === uid && !!auth.currentUser.isAnonymous === !registered && !!currentUser.isAnonymous === !registered && !window.kunDeletingAccount;
        if (!matchingIdentity()) return;
        const gateToken = walletProfileGate?.begin(currentUser);
        const stillCurrent = () => matchingIdentity() && (!walletProfileGate || walletProfileGate.current(gateToken));
        try {
            const ref = db.collection('users').doc(uid);
            const doc = (requireServer || (registered && walletProfileGate)) ? await ref.get({source:'server'}) : await ref.get();
            if (!stillCurrent()) return;
            if(walletProfileGate && registered && doc.metadata?.fromCache===true){walletProfileGate.fail(gateToken);showWalletGate();return;}
            // The one-account pilot is only for an existing profile. Identify
            // against the server-confirmed account, not local cache or email.
            const pilot = registered && await window.KunWalletSession?.identifyOwner?.(location,auth);
            if (!stillCurrent()) return;
            let progress = doc.exists ? doc.data() : null;
            if (pilot && !progress) { walletProfileGate?.fail(gateToken); showWalletGate(); return; }
            if (walletProfileGate && registered) {
                if (userData.walletVersion && progress?.walletVersion !== 3) { walletProfileGate.fail(gateToken); showWalletGate(); return; }
                // Only the separately reviewed general build may bootstrap a
                // missing registered profile. Server disposition is exact;
                // capacity, connection or identity errors never create legacy data.
                const S=window.KunWalletSession;
                if (progress && (progress.walletVersion??0)===0 && S?.existingLoginRelease?.(location,auth)===true) {
                    const u=currentUser, options={auth,gate:walletProfileGate,gateToken,location,isProfileCurrent:()=>stillCurrent()&&currentUser===u&&auth.currentUser===u};
                    const readiness=await db.collection('reward_migration_intent_v3').doc(uid).get({source:'server'});
                    if (!stillCurrent() || currentUser!==u || auth.currentUser!==u) return;
                    if (readiness.metadata?.fromCache===true) throw new Error('managed-profile-review-required');
                    if (readiness.exists) {
                        const intent=readiness.data();if(!intent || Object.keys(intent).sort().join(',')!=='ready,revision,uid'||intent.uid!==uid||intent.revision!==1||typeof intent.ready!=='boolean')throw new Error('managed-profile-review-required');
                        if(intent.ready){
                            const outcome=await S.migrateExistingManaged(options);
                            if (!stillCurrent() || currentUser!==u || auth.currentUser!==u) return;
                            const fresh=await ref.get({source:'server'});
                            if (!stillCurrent() || currentUser!==u || auth.currentUser!==u) return;
                            if(!fresh.exists||fresh.metadata?.fromCache===true)throw new Error('managed-profile-review-required');
                            progress=fresh.data();
                            if(outcome.status==='managed'&&(progress?.walletVersion!==3||!Number.isSafeInteger(progress.walletRevision)||progress.walletRevision<outcome.walletRevision))throw new Error('managed-profile-review-required');
                        }
                    }
                }
                if (!progress && S?.managedMode(location,auth)==='production') {
                    const u=currentUser, options={auth,gate:walletProfileGate,gateToken,location,isProfileCurrent:()=>stillCurrent()&&currentUser===u&&auth.currentUser===u};
                    let disposition=await S.bootstrapDispositionManaged(options),opening=null;
                    if (!stillCurrent() || currentUser!==u || auth.currentUser!==u) return;
                    if(disposition==='managed') {
                        try{opening=await S.bootstrapManaged(options);}
                        catch(error){
                            if(!['fresh-capacity','fresh-origin-conflict'].includes(error?.message))throw error;
                            // Another registration may have consumed the final staged
                            // slot, or an older client created this exact profile.
                            // Only a new authoritative disposition can allow legacy.
                            disposition=await S.bootstrapDispositionManaged(options);
                            if(!['legacy','profile-exists'].includes(disposition))throw error;
                        }
                    }
                    if (!stillCurrent() || currentUser!==u || auth.currentUser!==u) return;
                    if (disposition==='managed' || disposition==='profile-exists') {
                        const fresh=await ref.get({source:'server'});
                        if (!stillCurrent() || currentUser!==u || auth.currentUser!==u) return;
                        if (!fresh.exists || fresh.metadata?.fromCache===true) throw new Error('managed-profile-review-required');
                        progress=fresh.data();
                        if (opening && (progress?.walletVersion!==3 || !Number.isSafeInteger(progress.walletRevision) || progress.walletRevision<opening.walletRevision)) throw new Error('managed-profile-review-required');
                    } else if (disposition!=='legacy') throw new Error('wallet-fresh-unavailable');
                }
                if (progress && (!walletProfileGate.confirm(gateToken,progress,{fromServer:true}) || !walletLegacyAllowed())) {
                    if (progress?.walletVersion === 3 && Number.isSafeInteger(progress.walletRevision)) {
                        userData = {...JSON.parse(initialData),...progress}; delete userData.email;
                    }
                    showWalletGate(); return;
                }
            }
            if ((requireServer || (registered && walletProfileGate)) && !progress) {
                ensureFullDataStructure();
                const {email: _email, adminGiftStarsApplied: _ac, adminGiftSyncAt: _as, ...snapshot} = userData;
                progress = await db.runTransaction(async tx => {
                    const existing = await tx.get(ref);
                    if (!stillCurrent()) throw new Error('Profile changed');
                    if (existing.exists) return existing.data();
                    tx.set(ref, {...snapshot, createdAt:firebase.firestore.FieldValue.serverTimestamp()});
                    return null;
                });
                if (!stillCurrent()) return;
                if (walletProfileGate && registered && (!walletProfileGate.confirm(gateToken,progress||{},{fromServer:true}) || !walletLegacyAllowed())) { if(progress?.walletVersion===3&&Number.isSafeInteger(progress.walletRevision)){userData={...JSON.parse(initialData),...progress};delete userData.email;}showWalletGate(); return; }
                if (!progress) {
                    saveLocalBackup();
                    updateAllUI();
                    return;
                }
            }
            if (progress) {
                mergeProgress(progress);
                saveLocalBackup(); 
                showXPPopup(); 
                updateAllUI();
                // Сохраняем в облако актуальные данные
                await saveUserData();
            }
            else { 
                loadLocalBackup(); 
                ensureFullDataStructure(); 
                await createNewUserInFirestore(); 
                if(stillCurrent()) saveLocalBackup();
            }
        } catch (e) { if (!stillCurrent()) return; if (walletProfileGate && registered) { walletProfileGate.fail(gateToken); showWalletGate(); if (requireServer) throw e; return; } if (requireServer) throw e; console.error(e); if (loadLocalBackup()) updateAllUI(); }
    }
    
    async function createNewUserInFirestore() {
        const u=currentUser;
        const sessionMatches = () => !!u && currentUser?.uid === u.uid && auth.currentUser?.uid === u.uid && !!auth.currentUser.isAnonymous === !!u.isAnonymous && !!currentUser.isAnonymous === !!u.isAnonymous && !window.kunDeletingAccount;
        if (!sessionMatches()) return;
        const {email: _email, adminGiftStarsApplied: _ac, adminGiftSyncAt: _as, ...progressWithoutEmail} = userData;
        const walletProfileGate = typeof window!=='undefined' ? window.__kunWalletProfileGate : null;
        if (walletProfileGate && !currentUser.isAnonymous) {
            const pilot=await window.KunWalletSession?.identifyOwner?.(location,auth);
            if(!sessionMatches())return;
            if(pilot || window.KunWalletSession?.managedMode(location,auth)==='production')return loadUserData();
            const ref=db.collection('users').doc(u.uid), token=walletProfileGate.begin(u);
            const data=await db.runTransaction(async tx=>{const doc=await tx.get(ref);if(!sessionMatches()||!walletProfileGate.current(token))throw new Error('Profile changed');if(doc.exists)return doc.data();if(userData.walletVersion)throw new Error('managed-profile-review-required');
                tx.set(ref,{...progressWithoutEmail,createdAt:firebase.firestore.FieldValue.serverTimestamp()});return {};
            });
            if(!sessionMatches()||!walletProfileGate.current(token))return;
            walletProfileGate.confirm(token,data,{fromServer:true});if(!walletLegacyAllowed()){showWalletGate();return;}return;
        }
        if (!sessionMatches()) return;
        await db.collection('users').doc(u.uid).set({
            ...progressWithoutEmail,
            createdAt: firebase.firestore.FieldValue.serverTimestamp() 
        });
    }
    
    // Объединяем многократные сохранения одного действия. Пока запись
    // выполняется, последующие нажатия ставят в очередь только свежий снимок.
    let saving = null;
    function saveUserData() {
        const walletProfileGate = window.__kunWalletProfileGate;
        if (window.kunDeletingAccount) return Promise.resolve(false);
        const uid = currentUser?.uid, anonymous=!!currentUser?.isAnonymous;
        const sessionMatches = () => !!uid && currentUser?.uid === uid && auth.currentUser?.uid === uid && !!auth.currentUser.isAnonymous === anonymous && !!currentUser.isAnonymous === anonymous && !window.kunDeletingAccount;
        if (!uid) { if(!auth.currentUser) saveLocalBackup(); return Promise.resolve(false); }
        if (!sessionMatches()) return Promise.resolve(false);
        saveLocalBackup();
        const gateToken = walletProfileGate?.token();
        if (walletProfileGate && !currentUser.isAnonymous && !walletLegacyAllowed() && walletProfileGate.mode()!=='managed') return Promise.resolve(false);
        if (saving?.uid === uid && (!walletProfileGate || saving.gateToken === gateToken)) {
            saving.dirty = true;
            return saving.promise;
        }
        const job = saving = { uid, dirty: true, gateToken };
        job.promise = Promise.resolve().then(async () => {
            if(!sessionMatches())return false;
            const ref = db.collection('users').doc(uid);
            while (job.dirty && sessionMatches() && saving === job) {
                job.dirty = false;
                const current = await db.runTransaction(async tx => {
                    const doc = await tx.get(ref);
                    if (!sessionMatches() || saving !== job || (walletProfileGate && !walletProfileGate.current(job.gateToken))) return null;
                    const cloud = doc.data() || {};
                    if(walletProfileGate) {
                        const kind = walletProfileGate.writeKind(job.gateToken,cloud);
                        if (!kind) return null;
                        if(kind==='preferences') {
                            const prefs=managedProfilePatch(userData);
                            if(Object.keys(prefs).length)tx.set(ref,{...prefs,lastModified:firebase.firestore.FieldValue.serverTimestamp()},{merge:true});
                            return {managed:true,cloud:{...cloud,...prefs,...(prefs.settings?{settings:{...cloud.settings,...prefs.settings}}:{})}};
                        }
                    }
                    if(cloud.walletVersion === 3) return null;
                    ensureFullDataStructure();
                    const round = compareKhatm(cloud.khatm, userData.khatm);
                    if (round > 0 || (!round && (cloud.khatm?.readPages||0) > (userData.khatm.readPages||0) + 20) ||
                        (cloud.xp||0) > (userData.xp||0) + 100) return {outdated:true, cloud};
                    const {email: _email, avatarPurchases: _owned, avatarShopSyncAt: _sync, streakData: _streak, streakWoodenChests: _wood, adminGiftStarsApplied: _adminCredit, adminGiftSyncAt: _adminSync, ...progress} = userData;
                    const streakData = mergeStreakData(userData.streakData,cloud.streakData);
                    const streakWoodenChests = mergeStreakWoodenChests(userData.streakWoodenChests,cloud.streakWoodenChests);
                    const receipts = avatarReceipts(cloud);
                    const timestamp = firebase.firestore.FieldValue.serverTimestamp();
                    const credited=Math.max(giftStarsSeen(userData),giftStarsSeen(cloud));
                    const stars={...progress.stars,totalStars:adjustedStarBalance(userData,receipts,credited,giftStarsSeen(cloud))};
                    const unlockedCards=[...new Set([cloud.unlockedCards,progress.unlockedCards].filter(Array.isArray).flat())];
                    const khatm=mergeLegacyKhatmState(progress.khatm,cloud.khatm,true);
                    const unlockedSurahs=[...new Set([cloud.unlockedSurahs,progress.unlockedSurahs].filter(Array.isArray).flat())];
                    const achievements=[...new Set([cloud.achievements,progress.achievements].filter(Array.isArray).flat())];
                    const unlockedProphets=[...new Set([cloud.unlockedProphets,progress.unlockedProphets].filter(Array.isArray).flat())];
                    const xp=Math.max(cloud.xp||0,progress.xp||0),level=Math.max(cloud.level||1,progress.level||1),quranPagesRewarded=Math.max(cloud.quranPagesRewarded||0,progress.quranPagesRewarded||0);
                    // set(merge) recursively retains absent task keys; delete those
                    // from the previous day without replacing unrelated profile maps.
                    const cloudTasks = {...streakData.tasksCompleted};
                    for (const key of Object.keys(cloud.streakData?.tasksCompleted || {})) {
                        if (!Object.hasOwn(cloudTasks,key)) cloudTasks[key] = firebase.firestore.FieldValue.delete();
                    }
                    tx.set(ref, {
                        ...progress, stars, unlockedCards, khatm, unlockedSurahs, achievements, unlockedProphets, xp, level, quranPagesRewarded, streakData:{...streakData,tasksCompleted:cloudTasks}, streakWoodenChests,
                        ...(credited ? {adminGiftStarsApplied:credited,adminGiftSyncAt:timestamp} : {}),
                        ...(Object.keys(receipts).length ? {avatarShopSyncAt:timestamp} : {}),
                        ...(Object.hasOwn(cloud, 'email') ? {email: firebase.firestore.FieldValue.delete()} : {}),
                        lastModified: timestamp
                    }, {merge:true});
                    return {cloud, streakData, streakWoodenChests, khatm, unlockedCards, unlockedSurahs, achievements, unlockedProphets, xp, level, quranPagesRewarded};
                });
                if (!current || !sessionMatches() || saving !== job || (walletProfileGate && !walletProfileGate.current(job.gateToken))) return false;
                if (current.managed) {
                    // A legacy save racing cutover must adopt the server profile.
                    // An already-managed save is preferences-only: never replace
                    // the live receipt projection with an older transaction read.
                    if(userData.walletVersion!==3||!Number.isSafeInteger(userData.walletRevision)){
                        userData={...JSON.parse(initialData),...current.cloud};delete userData.email;showWalletGate();return true;
                    }
                    continue;
                }
                if (Object.keys(avatarReceipts(current.cloud)).length || giftStarsSeen(current.cloud)) {
                    syncAvatarWallet(userData, current.cloud, current.outdated === true);
                    saveLocalBackup();
                    if(typeof window.updateStarsDisplay==='function')window.updateStarsDisplay();
                }
                // A stale device cannot overwrite a newer reset or credit ledger.
                userData.khatm=adoptLegacyKhatmState(userData.khatm,current.khatm||current.cloud.khatm,true);
                for(const key of ['unlockedCards','unlockedSurahs','achievements','unlockedProphets'])userData[key]=[...new Set([userData[key],current[key]||current.cloud[key]].filter(Array.isArray).flat())];
                for(const key of ['xp','level','quranPagesRewarded'])userData[key]=Math.max(userData[key]||0,current[key]||current.cloud[key]||0);
                userData.streakData = mergeStreakData(userData.streakData,current.streakData || current.cloud.streakData);
                userData.streakWoodenChests = mergeStreakWoodenChests(userData.streakWoodenChests,current.streakWoodenChests || current.cloud.streakWoodenChests);
                saveLocalBackup();
                if (current.outdated) return false;
            }
            return true;
        }).catch(e => {
            if(walletProfileGate && sessionMatches() && !currentUser.isAnonymous && walletProfileGate.current(job.gateToken)){walletProfileGate.fail(job.gateToken);showWalletGate();}
            console.warn('Прогресс сохранён локально, облако недоступно', e.code);
            return false;
        }).finally(() => { if (saving === job) saving = null; });
        return job.promise;
    }

    async function purchaseAvatar(id) {
        if (window.kunWalletLegacyMutationAllowed?.() === false) {const m=window.kunWalletManagedEconomy;return m?m.buyAvatar(id):{status:'unavailable'};}
        const cost = Object.hasOwn(AVATAR_PRICES,id) ? AVATAR_PRICES[id] : 0;
        if(!cost)return {status:'invalid'};
        const u=currentUser;
        if(!u||u.isAnonymous||window.kunDeletingAccount)return {status:'signin'};
        if(saving?.uid===u.uid)await saving.promise;
        if(currentUser?.uid!==u.uid||window.kunDeletingAccount)return {status:'signin'};
        const ref=db.collection('users').doc(u.uid);
        const result=await db.runTransaction(async tx=>{
            const doc=await tx.get(ref);
            if(currentUser?.uid!==u.uid||window.kunDeletingAccount||!doc.exists)return {status:'unavailable'};
            const profile=doc.data();
            if((profile.walletVersion??0) !== 0 || (window.kunWalletLegacyMutationAllowed?.() === false)) return {status:'unavailable'};
            const purchased=avatarReceipts(profile);
            const balance=starBalance(profile);
            if(purchased[id])return {status:'owned',profile};
            if(balance<cost)return {status:'insufficient',balance};
            const next={stars:{...profile.stars,totalStars:balance-cost}, avatarPurchases:{...purchased,[id]:true}};
            const timestamp=firebase.firestore.FieldValue.serverTimestamp();
            const credited=giftStarsSeen(profile);
            tx.update(ref,{...next,avatarShopSyncAt:timestamp,...(credited?{adminGiftSyncAt:timestamp}:{})});
            return {status:'purchased',profile:{...next,adminGiftStarsApplied:credited}};
        });
        if(currentUser?.uid!==u.uid||window.kunDeletingAccount)return {status:'signin'};
        if(result.profile){
            syncAvatarWallet(userData,result.profile,true);
            saveLocalBackup();
            if(typeof window.updateStarsDisplay==='function')window.updateStarsDisplay();
        }
        return {status:result.status,balance:result.balance};
    }

    function unlockCardIfNotHave(cardId) {
        if (window.kunWalletLegacyMutationAllowed?.() === false) return false;
        if ((/^battle_/.test(cardId)||['ch36','ch38','ch39','ch43'].includes(cardId)||window.kunIsArmyExclusiveCard?.(cardId)) && window.kunArmyGrantAllowed?.(cardId)!==true) return;
        if (cardId === 'p24' && !userData.muhammadSecretRitualClaimed) return;
        if (!userData.unlockedCards) userData.unlockedCards = [];
        if (!userData.unlockedCards.includes(cardId)) {
            const wasOwnedVisual = typeof collectionOwnedCardIds==='function' && collectionOwnedCardIds().has(cardId);
            userData.unlockedCards.push(cardId);
            (userData.cardTimes = userData.cardTimes || {})[cardId] = Date.now();
            saveUserData();
            if (!wasOwnedVisual) window.kunMythicGrant?.(cardId);
            if (typeof renderCollection === 'function') renderCollection();
            updateCollectionBadge();
        }
    }

    function updateCollectionBadge() {
        const total = (userData.unlockedCards || []).length;
        const badge = document.getElementById('collectionBadge');
        if (badge) badge.textContent = total;
    }

    function updateHomeWidgets() {
        const level = userData.level || 1;
        const xp = userData.xp || 0;
        const currentXP = XP_LEVELS[level - 1] || 0;
        const nextXP = XP_LEVELS[level] || XP_LEVELS[XP_LEVELS.length - 1];
        const progress = level >= XP_LEVELS.length ? 100 : Math.min(100, Math.max(0, ((xp - currentXP) / (nextXP - currentXP)) * 100));
        window.kunRenderProgress?.(userData, XP_LEVELS);
        
        // Элементы главной могут отсутствовать в вёрстке (блок «Мой день» заменил часть из них),
        // поэтому каждое обращение защищено: иначе ошибка обрывает addXP и updateAllUI.
        const setText = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
        setText('homeLevel', `Ур. ${level}`);
        setText('homeXpText', `${xp} / ${nextXP} XP`);
        const xpFill = document.getElementById('homeXpFill');
        if (xpFill) xpFill.style.width = progress + '%';
        setText('homeTodayPages', (userData.khatm?.readPages || 0) + ' стр.');
        setText('homeTodayZikr', userData.totalZikrOverall || 0);
        setText('homeTodayStars', userData.stars?.totalStars || 0);
        
        const days = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
        setText('homeDayName', days[new Date().getDay()]);
        
        const learned = userData.namesLearned?.length || 0;
        const namesBadge = document.getElementById('namesBadge');
        if (namesBadge) namesBadge.textContent = 99 - learned;
        
        const achievements = userData.achievements?.length || 0;
        const achBadge = document.getElementById('achievementsBadge');
        if (achBadge) achBadge.textContent = achievements;
        
        updateCollectionBadge();
        
        const today = new Date();
        const jumaBadge = document.getElementById('jumaBadge');
        if (jumaBadge) jumaBadge.style.display = today.getDay() === 5 ? 'inline-block' : 'none';
        
        // Скрытие/показ виджета Аят дня
        const ayahWidget = document.getElementById('ayahWidget');
        if (ayahWidget) {
            ayahWidget.hidden = !!userData.settings?.hideAyahWidget;
        }
    }

    document.addEventListener('DOMContentLoaded',()=>window.kunRenderProgress?.(userData, XP_LEVELS),{once:true});

    function updateAllUI() {
        if(window.kunWalletLegacyMutationAllowed?.()===false){showWalletGate();return;}
        showXPPopup();
        updateHomeWidgets();
        if (typeof updateKhatmUI === 'function') updateKhatmUI();
        if (typeof updateTaubaUI === 'function') updateTaubaUI();
        if (typeof updateStarsUI === 'function') updateStarsUI();
        if (typeof checkDailyTasks === 'function') checkDailyTasks();
        if (typeof renderCollection === 'function') renderCollection();
        if (typeof updateAccountInfo === 'function') updateAccountInfo();
    }

    // ========== ОБРАБОТЧИКИ АВТОРИЗАЦИИ ==========
    function emailAuthFeedback(action, error) {
        const code = error?.code;
        const resetNotice = 'Если к этой почте привязан аккаунт, придёт письмо для сброса пароля.';
        if (action === 'reset' && (!error || code === 'auth/user-not-found')) return resetNotice;
        if (code === 'auth/too-many-requests') return 'Слишком много попыток. Попробуйте позже.';
        if (code === 'auth/network-request-failed') return 'Нет связи. Проверьте интернет и попробуйте ещё раз.';
        if (code === 'auth/invalid-email') return 'Проверьте адрес почты.';
        if (action === 'login') return 'Не удалось войти. Проверьте почту и пароль.';
        if (action === 'register' && (code === 'auth/weak-password' || code === 'auth/password-does-not-meet-requirements')) {
            return 'Выберите пароль надёжнее. Проверьте требования к паролю.';
        }
        if (action === 'register') return 'Не удалось создать аккаунт. Попробуйте войти или восстановить пароль.';
        return 'Не удалось выполнить запрос. Попробуйте позже.';
    }

    let emailEntryPending = false;
    function registeredEmailSession(user) {
        return !!user && user.isAnonymous === false && auth.currentUser?.isAnonymous === false &&
            auth.currentUser.uid === user.uid && !window.kunDeletingAccount;
    }
    function lockEmailEntryButtons() {
        const buttons = ['loginBtn','registerBtn','kunEntryGoogle','kunModalGoogle','kunEntryGuest','kunEntryEmail','continueAsGuest']
            .map(id => document.getElementById(id)).filter(Boolean);
        const previous = buttons.map(button => button.disabled);
        buttons.forEach(button => { button.disabled = true; });
        return () => buttons.forEach((button,i) => { button.disabled = previous[i]; });
    }
    document.getElementById('loginBtn')?.addEventListener('click', async () => {
        if (emailEntryPending || googleEntryPending || window.kunDeletingAccount) return;
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;
        const errorEl = document.getElementById('authError');
        if (!email || !password) { errorEl.textContent = 'Введите email и пароль'; return; }
        if(typeof walletAppRehearsal!=='undefined'&&walletAppRehearsal&&!/^wallet-fixture-[a-z0-9-]{1,60}@fixture\.invalid$/.test(email)){errorEl.textContent='Только локальный тестовый аккаунт.';return;}
        emailEntryPending = true;
        const unlock = lockEmailEntryButtons();
        try {
            const r = await auth.signInWithEmailAndPassword(email, password);
            if (!registeredEmailSession(r?.user)) throw new Error('Profile changed');
            if(typeof walletAppRehearsal!=='undefined'&&walletAppRehearsal&&!window.KunWalletSession?.fixtureUid(r.user?.uid)){await auth.signOut();throw new Error('fixture-required');}
            currentUser = auth.currentUser;
            selectProfile(currentUser);
            await loadUserData({requireServer:true});
            if (!registeredEmailSession(r.user) || currentUser?.uid !== r.user.uid) throw new Error('Profile changed');
            localStorage.setItem(ENTRY_CHOICE_KEY, 'email');
            closeAuthModal();
            signalEntryReady();
        } catch (e) {
            errorEl.textContent = emailAuthFeedback('login', e);
        } finally {
            emailEntryPending = false;
            unlock();
        }
    });
    
    document.getElementById('registerBtn')?.addEventListener('click', async () => {
        if(typeof walletAppRehearsal!=='undefined'&&walletAppRehearsal)return;
        if (emailEntryPending || googleEntryPending || window.kunDeletingAccount) return;
        const email = document.getElementById('regEmail').value;
        const password = document.getElementById('regPassword').value;
        const confirm = document.getElementById('regConfirmPassword').value;
        const errorEl = document.getElementById('authError');
        if (!email || !password) { errorEl.textContent = 'Введите email и пароль'; return; }
        if (password !== confirm) { errorEl.textContent = 'Пароли не совпадают'; return; }
        if (password.length < 6) { errorEl.textContent = 'Пароль должен быть не менее 6 символов'; return; }
        emailEntryPending = true;
        const unlock = lockEmailEntryButtons();
        try {
            const r = await auth.createUserWithEmailAndPassword(email, password);
            if (!registeredEmailSession(r?.user)) throw new Error('Profile changed');
            currentUser = auth.currentUser;
            selectProfile(currentUser);
            await createNewUserInFirestore();
            if (!registeredEmailSession(r.user) || currentUser?.uid !== r.user.uid) throw new Error('Profile changed');
            localStorage.setItem(ENTRY_CHOICE_KEY, 'email');
            closeAuthModal();
            if(!walletLegacyAllowed()){signalEntryReady();return;}
            saveLocalBackup();
            updateAllUI();
            signalEntryReady();
        } catch (e) {
            errorEl.textContent = emailAuthFeedback('register', e);
        } finally {
            emailEntryPending = false;
            unlock();
        }
    });
    
    document.getElementById('forgotPasswordLink')?.addEventListener('click', (e) => { 
        e.preventDefault(); 
        document.getElementById('loginForm').style.display = 'none'; 
        document.getElementById('registerForm').style.display = 'none'; 
        document.getElementById('forgotPasswordForm').style.display = 'block'; 
    });
    
    document.getElementById('backToLoginLink')?.addEventListener('click', (e) => { 
        e.preventDefault(); 
        document.getElementById('loginForm').style.display = 'block'; 
        document.getElementById('registerForm').style.display = 'none'; 
        document.getElementById('forgotPasswordForm').style.display = 'none'; 
    });
    
    document.getElementById('sendResetBtn')?.addEventListener('click', async () => {
        if(typeof walletAppRehearsal!=='undefined'&&walletAppRehearsal)return; 
        const email = document.getElementById('resetEmail').value;
        const errorEl = document.getElementById('authError');
        if (!email) { errorEl.textContent = 'Введите email'; return; } 
        try {
            await auth.sendPasswordResetEmail(email);
        } catch (e) {
            if (e?.code !== 'auth/user-not-found') {
                errorEl.textContent = emailAuthFeedback('reset', e);
                return;
            }
        }
        errorEl.textContent = emailAuthFeedback('reset', null);
        document.getElementById('loginForm').style.display = 'block';
        document.getElementById('forgotPasswordForm').style.display = 'none'; 
    });
    
    document.getElementById('loginTabBtn')?.addEventListener('click', () => { 
        document.getElementById('loginForm').style.display = 'block'; 
        document.getElementById('registerForm').style.display = 'none'; 
        document.getElementById('forgotPasswordForm').style.display = 'none'; 
        setAuthTabMode('login');
    });
    
    document.getElementById('registerTabBtn')?.addEventListener('click', () => { 
        document.getElementById('loginForm').style.display = 'none'; 
        document.getElementById('registerForm').style.display = 'block'; 
        document.getElementById('forgotPasswordForm').style.display = 'none'; 
        setAuthTabMode('register');
    });
    
    window.onclick = (e) => { if (e.target === authModal) closeAuthModal(); };
    
    auth.onAuthStateChanged(async (u) => {
        if(u?.uid !== auth.currentUser?.uid || !!u?.isAnonymous !== !!auth.currentUser?.isAnonymous) return;
        if(typeof walletAppRehearsal!=='undefined'&&walletAppRehearsal&&u&&!window.KunWalletSession?.fixtureUid(u.uid)){await auth.signOut();return;}
        if (window.kunDeletingAccount || ((googleEntryPending || emailEntryPending) && u && !u.isAnonymous)) return;
        if (u && window.__kunEntryReady && window.__kunEntryUid === u.uid) return;
        currentUser = u;
        selectProfile(u);
        if (!u) {
            const choice = localStorage.getItem(ENTRY_CHOICE_KEY);
            if (choice === 'guest') { await signInAnonymously(); return; }
            showEntryGate();
            return;
        }
        if (!localStorage.getItem(ENTRY_CHOICE_KEY)) {
            showEntryGate();
            return;
        }
        await loadUserData();
        if(currentUser?.uid !== u.uid) return;
        signalEntryReady();
    });

    window.addEventListener?.('offline',()=>{if(walletProfileGate && currentUser && !currentUser.isAnonymous){walletProfileGate.fail(walletProfileGate.token());showWalletGate();}});
    setInterval(() => saveLocalBackup(), 30000);
    window.addEventListener('beforeunload', () => saveLocalBackup());

    // ===== ЭКСПОРТ ДЛЯ МОДУЛЕЙ ЭТАПА 2 (СУНДУК, КОЛЕСО ФАТХ) =====
    // Прокси на userData чтобы внешние модули могли читать/менять stars и chestCards
    Object.defineProperty(window, 'userData', {
        get: () => userData,
        set: (v) => { userData = v; },
        configurable: true
    });
    window.saveData = function() {
        if (typeof saveUserData === 'function') saveUserData();
        saveLocalBackup();
    };
    // Экспорт Firebase для мультиплеер-модулей
    window.kunApplyAdminGiftWallet = async function(uid,wallet){
        if (window.kunWalletLegacyMutationAllowed?.() === false) return false;
        const canApply = () => window.kunWalletLegacyMutationAllowed?.() !== false && currentUser && !currentUser.isAnonymous && currentUser.uid === uid &&
            !window.kunDeletingAccount && window.__kunEntryReady && window.__kunEntryUid === uid;
        if(!canApply())return false;
        // First positive gift requires a known receipt. A legacy offline
        // backup alone cannot prove that the server gift is still unclaimed.
        if (Number.isSafeInteger(wallet?.stars) && wallet.stars > 0 && giftStarsSeen(userData, null) === null) {
            try {
                const doc = await db.collection('users').doc(uid).get({source:'server'});
                if (!canApply() || !doc.exists || (doc.data()?.walletVersion??0)!==0) return false;
                syncAvatarWallet(userData, doc.data(), true);
            } catch (_) { return false; }
        }
        if(!applyAdminGiftWallet(userData,wallet))return false;
        window.saveData();
        if(typeof updateCollectionBadge==='function') updateCollectionBadge();
        if(typeof renderCollection==='function')renderCollection();
        if(typeof window.updateStarsDisplay==='function')window.updateStarsDisplay();
        if(typeof window._updLB==='function')window._updLB(true);
        return true;
    };
    window.kunAvatarPrices = AVATAR_PRICES;
    window.kunPurchaseAvatar = purchaseAvatar;
    window._db = db;
    window._auth = auth;
    Object.defineProperty(window, '_currentUser', { get: () => currentUser, configurable: true });
    window.updateStarsDisplay = function() {
        // Обновить счётчик звёзд везде где он показывается
        const total = (userData.stars && userData.stars.totalStars) || 0;
        const el1 = document.getElementById('homeTodayStars');
        if (el1) el1.textContent = total;
        const el2 = document.getElementById('chestStarsBadge');
        if (el2) el2.textContent = total;
        // Если есть другие элементы с классом stars-display — тоже обновим
        document.querySelectorAll('[data-stars-display]').forEach(el => { el.textContent = total; });
    };
