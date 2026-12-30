// Совпадает с источниками открытых карточек в экране коллекции.
function collectionOwnedCardIds() {
    const list = value => Array.isArray(value) ? value : [];
    const keys = value => value && typeof value === 'object' && !Array.isArray(value) ? Object.keys(value) : [];
    const eggs = userData.easterEggs;
    return new Set([
        ...list(userData.unlockedCards),
        ...list(userData.jumaCards).map(c => typeof c === 'string' ? c : c?.id),
        ...keys(userData.chestCards),
        ...keys(eggs).filter(id => eggs[id])
    ].filter(id => typeof id === 'string' && id.length > 0));
}

// Managed progress is display-only, from the latest validated server snapshot.
// Legacy achievement award conditions remain personal and are never changed here.
function displayedKhatmAchievementCount(){
    const combined=window.kunWalletLegacyMutationAllowed?.()===false?window.KunWalletBrowser?.khatmAchievementProgress?.(userData):null;
    return Number.isSafeInteger(combined)&&combined>=0?combined:(userData.khatm?.completedKhatms||0);
}

// ========== БАЗОВЫЕ ДОСТИЖЕНИЯ (ВСЕ ТВОИ + НОВЫЕ) ==========
let BASE_ACHIEVEMENTS = [
    // ===== ТВОИ СУЩЕСТВУЮЩИЕ =====
    { id: 'firstPage', category: 'khatm', title: '📖 Первая страница', desc: 'Прочитать 1 страницу', icon: '📖', xp: 50, check: () => (userData.khatm?.totalPagesRead || userData.khatm?.readPages || 0) >= 1, current: () => Math.min(userData.khatm?.totalPagesRead || userData.khatm?.readPages || 0, 1), target: 1 },
    { id: 'juz1', category: 'khatm', title: '📚 Первый джуз', desc: 'Прочитать 20 страниц', icon: '📚', xp: 100, check: () => (userData.khatm?.totalPagesRead || userData.khatm?.readPages || 0) >= 20, current: () => Math.min(userData.khatm?.totalPagesRead || userData.khatm?.readPages || 0, 20), target: 20 },
    { id: 'halfQuran', category: 'khatm', title: '🌓 Половина Корана', desc: 'Прочитать 302 страницы', icon: '🌓', xp: 300, check: () => (userData.khatm?.totalPagesRead || userData.khatm?.readPages || 0) >= 302, current: () => Math.min(userData.khatm?.totalPagesRead || userData.khatm?.readPages || 0, 302), target: 302 },
    { id: 'khatm1', category: 'khatm', title: '🕋 Первый Хатм', desc: 'Завершить Коран 1 раз', icon: '🕋', xp: 500, check: () => (userData.khatm?.completedKhatms || 0) >= 1, current: () => Math.min(displayedKhatmAchievementCount(), 1), target: 1 },
    { id: 'khatm5', category: 'khatm', title: '📖 5 Хатмов', desc: 'Завершить 5 раз', icon: '📖', xp: 1000, check: () => (userData.khatm?.completedKhatms || 0) >= 5, current: () => Math.min(displayedKhatmAchievementCount(), 5), target: 5 },
    { id: 'khatm10', category: 'khatm', title: '🌟 10 Хатмов', desc: 'Завершить 10 раз', icon: '🌟', xp: 2000, check: () => (userData.khatm?.completedKhatms || 0) >= 10, current: () => Math.min(displayedKhatmAchievementCount(), 10), target: 10 },
    { id: 'zikr100', category: 'zikr', title: '📿 100 зикров', desc: 'Совершить 100 зикров', icon: '📿', xp: 50, check: () => (userData.totalZikrOverall || 0) >= 100, current: () => Math.min(userData.totalZikrOverall || 0, 100), target: 100 },
    { id: 'zikr1000', category: 'zikr', title: '🌟 1 000 зикров', desc: 'Совершить 1 000 зикров', icon: '🌟', xp: 150, check: () => (userData.totalZikrOverall || 0) >= 1000, current: () => Math.min(userData.totalZikrOverall || 0, 1000), target: 1000 },
    { id: 'zikr10000', category: 'zikr', title: '⚡ 10 000 зикров', desc: 'Совершить 10 000 зикров', icon: '⚡', xp: 500, check: () => (userData.totalZikrOverall || 0) >= 10000, current: () => Math.min(userData.totalZikrOverall || 0, 10000), target: 10000 },
    { id: 'zikr50000', category: 'zikr', title: '💫 50 000 зикров', desc: 'Совершить 50 000 зикров', icon: '💫', xp: 1000, check: () => (userData.totalZikrOverall || 0) >= 50000, current: () => Math.min(userData.totalZikrOverall || 0, 50000), target: 50000 },
    { id: 'zikr100000', category: 'zikr', title: '👑 100 000 зикров', desc: 'Совершить 100 000 зикров', icon: '👑', xp: 2500, check: () => (userData.totalZikrOverall || 0) >= 100000, current: () => Math.min(userData.totalZikrOverall || 0, 100000), target: 100000 },
    { id: 'salawat100', category: 'salawat', title: '🌹 100 салаватов', desc: 'Прочитать 100 салаватов', icon: '🌹', xp: 150, check: () => (userData.totalSalawat || 0) >= 100, current: () => Math.min(userData.totalSalawat || 0, 100), target: 100 },
    { id: 'salawat1000', category: 'salawat', title: '💐 1 000 салаватов', desc: 'Прочитать 1 000 салаватов', icon: '💐', xp: 500, check: () => (userData.totalSalawat || 0) >= 1000, current: () => Math.min(userData.totalSalawat || 0, 1000), target: 1000 },
    { id: 'names10', category: 'names', title: '📜 10 Имён', desc: 'Выучить 10 Имён', icon: '📜', xp: 100, check: () => (userData.namesLearned?.length || 0) >= 10, current: () => Math.min(userData.namesLearned?.length || 0, 10), target: 10 },
    { id: 'names50', category: 'names', title: '🏅 50 Имён', desc: 'Выучить 50 Имён', icon: '🏅', xp: 500, check: () => (userData.namesLearned?.length || 0) >= 50, current: () => Math.min(userData.namesLearned?.length || 0, 50), target: 50 },
    { id: 'names99', category: 'names', title: '👑 99 Имён', desc: 'Выучить все 99 Имён', icon: '👑', xp: 1000, check: () => (userData.namesLearned?.length || 0) >= 99, current: () => Math.min(userData.namesLearned?.length || 0, 99), target: 99 },
    { id: 'streak7', category: 'tauba', title: '🔥 7 дней', desc: 'Вести дневник 7 дней', icon: '🔥', xp: 150, check: () => getStreak() >= 7, current: () => Math.min(getStreak(), 7), target: 7 },
    { id: 'streak30', category: 'tauba', title: '🌙 30 дней', desc: 'Вести дневник 30 дней', icon: '🌙', xp: 500, check: () => getStreak() >= 30, current: () => Math.min(getStreak(), 30), target: 30 },
    { id: 'stars50', category: 'stars', title: '🌟 50 звёзд', desc: 'Накопить 50 звёзд', icon: '🌟', xp: 300, check: () => (userData.stars?.totalStars || 0) >= 50, current: () => Math.min(userData.stars?.totalStars || 0, 50), target: 50 },
    { id: 'stars100', category: 'stars', title: '💫 100 звёзд', desc: 'Накопить 100 звёзд', icon: '💫', xp: 500, check: () => (userData.stars?.totalStars || 0) >= 100, current: () => Math.min(userData.stars?.totalStars || 0, 100), target: 100 },
    { id: 'stars500', category: 'stars', title: '👑 500 звёзд', desc: 'Накопить 500 звёзд', icon: '👑', xp: 2000, check: () => (userData.stars?.totalStars || 0) >= 500, current: () => Math.min(userData.stars?.totalStars || 0, 500), target: 500 },
    { id: 'battle1', category: 'battles', title: '⚔️ Первая битва', desc: 'Прочитать 1 битву', icon: '⚔️', xp: 100, check: () => (userData.battlesRead?.length || 0) >= 1, current: () => Math.min(userData.battlesRead?.length || 0, 1), target: 1 },
    { id: 'battle3', category: 'battles', title: '🛡️ Историк', desc: 'Прочитать 3 битвы', icon: '🛡️', xp: 300, check: () => (userData.battlesRead?.length || 0) >= 3, current: () => Math.min(userData.battlesRead?.length || 0, 3), target: 3 },
    { id: 'battleAll', category: 'battles', title: '🏆 Полководец', desc: 'Прочитать все битвы', icon: '🏆', xp: 1000, check: () => BATTLE_DATA.every(b => userData.battlesRead?.includes(b.id)), current: () => BATTLE_DATA.filter(b => userData.battlesRead?.includes(b.id)).length, target: BATTLE_DATA.length },

    // ===== НОВЫЕ ДОСТИЖЕНИЯ =====
    { id: 'zikr20000', category: 'zikr', title: '💫 20 000 зикров', desc: 'Совершить 20 000 зикров', icon: '💫', xp: 750, check: () => (userData.totalZikrOverall || 0) >= 20000, current: () => Math.min(userData.totalZikrOverall || 0, 20000), target: 20000 },
    { id: 'zikr500000', category: 'zikr', title: '🏆 500 000 зикров', desc: 'Совершить 500 000 зикров', icon: '🏆', xp: 5000, check: () => (userData.totalZikrOverall || 0) >= 500000, current: () => Math.min(userData.totalZikrOverall || 0, 500000), target: 500000 },
    { id: 'zikr1000000', category: 'zikr', title: '💎 1 000 000 зикров', desc: 'Совершить 1 000 000 зикров', icon: '💎', xp: 10000, check: () => (userData.totalZikrOverall || 0) >= 1000000, current: () => Math.min(userData.totalZikrOverall || 0, 1000000), target: 1000000 },
    { id: 'salawat10000', category: 'salawat', title: '🌹🌹 10 000 салаватов', desc: 'Прочитать 10 000 салаватов', icon: '🌹🌹', xp: 1000, check: () => (userData.totalSalawat || 0) >= 10000, current: () => Math.min(userData.totalSalawat || 0, 10000), target: 10000 },
    { id: 'salawat50000', category: 'salawat', title: '🌹🌹🌹 50 000 салаватов', desc: 'Прочитать 50 000 салаватов', icon: '🌹🌹🌹', xp: 2500, check: () => (userData.totalSalawat || 0) >= 50000, current: () => Math.min(userData.totalSalawat || 0, 50000), target: 50000 },
    { id: 'salawat100000', category: 'salawat', title: '🏆 100 000 салаватов', desc: 'Прочитать 100 000 салаватов', icon: '🏆', xp: 5000, check: () => (userData.totalSalawat || 0) >= 100000, current: () => Math.min(userData.totalSalawat || 0, 100000), target: 100000 },
    { id: 'khatm20', category: 'khatm', title: '📖📖 20 Хатмов', desc: 'Завершить 20 раз', icon: '📖📖', xp: 3000, check: () => (userData.khatm?.completedKhatms || 0) >= 20, current: () => Math.min(displayedKhatmAchievementCount(), 20), target: 20 },
    { id: 'khatm50', category: 'khatm', title: '👑 50 Хатмов', desc: 'Завершить 50 раз', icon: '👑', xp: 5000, check: () => (userData.khatm?.completedKhatms || 0) >= 50, current: () => Math.min(displayedKhatmAchievementCount(), 50), target: 50 },
    { id: 'khatm100', category: 'khatm', title: '🏆 100 Хатмов', desc: 'Завершить 100 раз', icon: '🏆', xp: 10000, check: () => (userData.khatm?.completedKhatms || 0) >= 100, current: () => Math.min(displayedKhatmAchievementCount(), 100), target: 100 },
    { id: 'stars1000', category: 'stars', title: '⭐ 1000 звёзд', desc: 'Накопить 1000 звёзд', icon: '⭐', xp: 3000, check: () => (userData.stars?.totalStars || 0) >= 1000, current: () => Math.min(userData.stars?.totalStars || 0, 1000), target: 1000 },
    { id: 'stars2500', category: 'stars', title: '💫 2500 звёзд', desc: 'Накопить 2500 звёзд', icon: '💫', xp: 5000, check: () => (userData.stars?.totalStars || 0) >= 2500, current: () => Math.min(userData.stars?.totalStars || 0, 2500), target: 2500 },
    { id: 'stars5000', category: 'stars', title: '👑 5000 звёзд', desc: 'Накопить 5000 звёзд', icon: '👑', xp: 10000, check: () => (userData.stars?.totalStars || 0) >= 5000, current: () => Math.min(userData.stars?.totalStars || 0, 5000), target: 5000 },
    { id: 'streak100', category: 'tauba', title: '🔥 100 дней', desc: 'Вести дневник 100 дней', icon: '🔥', xp: 2000, check: () => getStreak() >= 100, current: () => Math.min(getStreak(), 100), target: 100 },
    { id: 'streak365', category: 'tauba', title: '🌙 365 дней', desc: 'Вести дневник 365 дней', icon: '🌙', xp: 10000, check: () => getStreak() >= 365, current: () => Math.min(getStreak(), 365), target: 365 },
    { id: 'morningAzkar100', category: 'azkar', title: '🌅 Жаворонок', desc: 'Прочитать утренние азкары 100 раз', icon: '🌅', xp: 1500, check: () => (userData.azkarChecks?.morningCount || 0) >= 100, current: () => Math.min(userData.azkarChecks?.morningCount || 0, 100), target: 100 },
    { id: 'eveningAzkar100', category: 'azkar', title: '🌙 Сова', desc: 'Прочитать вечерние азкары 100 раз', icon: '🦉', xp: 1500, check: () => (userData.azkarChecks?.eveningCount || 0) >= 100, current: () => Math.min(userData.azkarChecks?.eveningCount || 0, 100), target: 100 },
    { id: 'tasbih10000', category: 'tasbih', title: '📿 Чётки', desc: 'Нажать 10 000 раз в Тасбихе', icon: '📿', xp: 1000, check: () => (userData.tasbihTotal || 0) >= 10000, current: () => Math.min(userData.tasbihTotal || 0, 10000), target: 10000 },
    { id: 'tasbih50000', category: 'tasbih', title: '💯 Сотник', desc: 'Нажать 50 000 раз в Тасбихе', icon: '💯', xp: 2500, check: () => (userData.tasbihTotal || 0) >= 50000, current: () => Math.min(userData.tasbihTotal || 0, 50000), target: 50000 },
    { id: 'tasbih100000', category: 'tasbih', title: '🏆 Мастер тасбиха', desc: 'Нажать 100 000 раз в Тасбихе', icon: '🏆', xp: 5000, check: () => (userData.tasbihTotal || 0) >= 100000, current: () => Math.min(userData.tasbihTotal || 0, 100000), target: 100000 },
    { id: 'fasting30', category: 'fasting', title: '🤲 Постящийся', desc: 'Держать пост 30 дней', icon: '🤲', xp: 500, check: () => (userData.fasting?.total || 0) >= 30, current: () => Math.min(userData.fasting?.total || 0, 30), target: 30 },
    { id: 'ramadanComplete', category: 'fasting', title: '🌙 Рамадан', desc: 'Завершить Рамадан (30 дней)', icon: '🌙', xp: 2000, check: () => (Object.values(userData.ramadan?.days || {}).filter(v => v).length) >= 30, current: () => Math.min(Object.values(userData.ramadan?.days || {}).filter(v => v).length, 30), target: 30 },
    { id: 'juma10', category: 'juma', title: '🕌 Пятничный', desc: 'Забрать подарок в 10 разных пятниц', icon: '🕌', xp: 1000, check: () => (Math.max(userData.jumaClaimCount || 0, userData.jumaCards?.length || 0)) >= 10, current: () => Math.min(Math.max(userData.jumaClaimCount || 0, userData.jumaCards?.length || 0), 10), target: 10 },
    { id: 'juma25', category: 'juma', title: '🕌🕌 25 пятниц', desc: 'Забрать подарок в 25 разных пятниц', icon: '🕌🕌', xp: 2500, check: () => (Math.max(userData.jumaClaimCount || 0, userData.jumaCards?.length || 0)) >= 25, current: () => Math.min(Math.max(userData.jumaClaimCount || 0, userData.jumaCards?.length || 0), 25), target: 25 },
    { id: 'pages1000', category: 'khatm', title: '📖 Чтец', desc: 'Прочитать 1000 страниц', icon: '📖', xp: 1500, check: () => (userData.khatm?.totalPagesRead || userData.khatm?.readPages || 0) >= 1000, current: () => Math.min(userData.khatm?.totalPagesRead || userData.khatm?.readPages || 0, 1000), target: 1000 },
    { id: 'pages5000', category: 'khatm', title: '📚 Библиотека', desc: 'Прочитать 5000 страниц', icon: '📚', xp: 3000, check: () => (userData.khatm?.totalPagesRead || userData.khatm?.readPages || 0) >= 5000, current: () => Math.min(userData.khatm?.totalPagesRead || userData.khatm?.readPages || 0, 5000), target: 5000 },
    { id: 'pages10000', category: 'khatm', title: '🎓 Учёный', desc: 'Прочитать 10000 страниц', icon: '🎓', xp: 5000, check: () => (userData.khatm?.totalPagesRead || userData.khatm?.readPages || 0) >= 10000, current: () => Math.min(userData.khatm?.totalPagesRead || userData.khatm?.readPages || 0, 10000), target: 10000 },
    { id: 'collection50', category: 'collection', title: '📜 Свиток', desc: 'Собрать 50 карточек', icon: '📜', xp: 1000, check: () => collectionOwnedCardIds().size >= 50, current: () => Math.min(collectionOwnedCardIds().size, 50), target: 50 },
    { id: 'collection100', category: 'collection', title: '🏛️ Музей', desc: 'Собрать 100 карточек', icon: '🏛️', xp: 2500, check: () => collectionOwnedCardIds().size >= 100, current: () => Math.min(collectionOwnedCardIds().size, 100), target: 100 },
    { id: 'collection200', category: 'collection', title: '🎴 Коллекционер', desc: 'Собрать 200 карточек', icon: '🎴', xp: 5000, check: () => collectionOwnedCardIds().size >= 200, current: () => Math.min(collectionOwnedCardIds().size, 200), target: 200 },
    { id: 'quiz10streak', category: 'quiz', title: '⚡ Молниеносный', desc: '10 правильных ответов подряд', icon: '⚡', xp: 1000, check: () => (userData.quizStreak || 0) >= 10, current: () => Math.min(userData.quizStreak || 0, 10), target: 10 },
    { id: 'quiz50streak', category: 'quiz', title: '🧠 Эрудит', desc: '50 правильных ответов подряд', icon: '🧠', xp: 3000, check: () => (userData.quizStreak || 0) >= 50, current: () => Math.min(userData.quizStreak || 0, 50), target: 50 },
    { id: 'quiz100streak', category: 'quiz', title: '🏆 Чемпион', desc: '100 правильных ответов подряд', icon: '🏆', xp: 5000, check: () => (userData.quizStreak || 0) >= 100, current: () => Math.min(userData.quizStreak || 0, 100), target: 100 },
    { id: 'level7', category: 'level', title: '🔥 Огненный', desc: 'Достичь 7-го уровня', icon: '🔥', xp: 500, check: () => (userData.level || 1) >= 7, current: () => Math.min(userData.level || 1, 7), target: 7 },
    { id: 'level15', category: 'level', title: '💫 Продвинутый', desc: 'Достичь 15-го уровня', icon: '💫', xp: 1500, check: () => (userData.level || 1) >= 15, current: () => Math.min(userData.level || 1, 15), target: 15 },
    { id: 'level25', category: 'level', title: '👑 Элита', desc: 'Достичь 25-го уровня', icon: '👑', xp: 3000, check: () => (userData.level || 1) >= 25, current: () => Math.min(userData.level || 1, 25), target: 25 },
    { id: 'level30', category: 'level', title: '💎 Легенда', desc: 'Достичь 30-го уровня', icon: '💎', xp: 5000, check: () => (userData.level || 1) >= 30, current: () => Math.min(userData.level || 1, 30), target: 30 },
    { id: 'perfectDay', category: 'tauba', title: '💯 Идеальный день', desc: 'Отметить все 9 целей за день', icon: '💯', xp: 500, check: () => (userData.tauba?.days || []).some(d => Object.values(d.goals || {}).filter(v => v).length >= 9), current: () => (userData.tauba?.days || []).some(d => Object.values(d.goals || {}).filter(v => v).length >= 9) ? 1 : 0, target: 1 },
    { id: 'perfectDays50', category: 'tauba', title: '🌟🌟 50 идеальных дней', desc: '50 дней со всеми целями', icon: '🌟🌟', xp: 5000, check: () => (userData.tauba?.days || []).filter(d => Object.values(d.goals || {}).filter(v => v).length >= 9).length >= 50, current: () => Math.min((userData.tauba?.days || []).filter(d => Object.values(d.goals || {}).filter(v => v).length >= 9).length, 50), target: 50 },

    // ===== ПЕРВЫЕ ШАГИ: мягкое знакомство с возможностями приложения =====
    { id: 'firstAzkar', category: 'azkar', title: '🌅 Первые азкары', desc: 'Отметить хотя бы один утренний или вечерний зикр', icon: '🌅', xp: 40, check: () => Object.values(userData.azkarChecks?.morning || {}).some(Boolean) || Object.values(userData.azkarChecks?.evening || {}).some(Boolean), current: () => (Object.values(userData.azkarChecks?.morning || {}).some(Boolean) || Object.values(userData.azkarChecks?.evening || {}).some(Boolean)) ? 1 : 0, target: 1 },
    { id: 'firstSalawat', category: 'salawat', title: '🌹 Первый салават', desc: 'Прочитать первый салават', icon: '🌹', xp: 40, check: () => (userData.totalSalawat || 0) >= 1, current: () => Math.min(userData.totalSalawat || 0, 1), target: 1 },
    { id: 'firstCard', category: 'collection', title: '🎴 Первая карточка', desc: 'Получить первую карточку в коллекцию', icon: '🎴', xp: 60, check: () => collectionOwnedCardIds().size >= 1, current: () => Math.min(collectionOwnedCardIds().size, 1), target: 1 },
    { id: 'firstBattleRead', category: 'battles', title: '📚 Первое знакомство с историей', desc: 'Открыть одну историческую статью', icon: '📚', xp: 50, check: () => (userData.battlesRead?.length || 0) >= 1, current: () => Math.min(userData.battlesRead?.length || 0, 1), target: 1 },
    { id: 'firstQuiz', category: 'quiz', title: '🧠 Первый ответ', desc: 'Дать первый правильный ответ в викторине', icon: '🧠', xp: 40, check: () => (userData.quizStats?.correct || 0) >= 1, current: () => Math.min(userData.quizStats?.correct || 0, 1), target: 1 },
    { id: 'firstFast', category: 'fasting', title: '🌙 Первый день поста', desc: 'Отметить один день поста', icon: '🌙', xp: 50, check: () => (userData.fasting?.total || 0) >= 1, current: () => Math.min(userData.fasting?.total || 0, 1), target: 1 },
    { id: 'steady7', category: 'level', title: '🌿 Неделя постоянства', desc: 'Сформировать серию активности 7 дней', icon: '🌿', xp: 120, check: () => (userData.streakData?.streak||0) >= 7, current: () => Math.min(userData.streakData?.streak||0, 7), target: 7 }
];

function generateSurahAchievements() {
    const arr = [];
    for (let i = 1; i <= 114; i++) arr.push({ id: `surah_${i}`, category: 'surah', title: SURA_NAMES_RU[i-1], desc: 'Прочитать суру', icon: i === 1 ? '🌟' : (i === 36 ? '💚' : '📖'), xp: 100, check: () => (userData.unlockedSurahs || []).includes(i), current: () => (userData.unlockedSurahs || []).includes(i) ? 1 : 0, target: 1 });
    return arr;
}

function generateProphetAchievements() {
    return PROPHETS_DATA.map(p => ({ id: `prophet_${p.id}`, category: 'prophet', title: p.name, desc: p.title, icon: '🕋', xp: 200, check: () => (userData.unlockedProphets || []).includes(p.id), current: () => (userData.unlockedProphets || []).includes(p.id) ? 1 : 0, target: 1 }));
}

// v55: раздел «Тауба» убран (личное дело между рабом и Аллахом — без звёзд и достижений)
BASE_ACHIEVEMENTS = BASE_ACHIEVEMENTS.filter(a => a.category !== 'tauba');
const ALL_ACHIEVEMENTS_FULL = [...BASE_ACHIEVEMENTS, ...generateSurahAchievements(), ...generateProphetAchievements()];

// Награды в звёздах: базовое достижение — 45, сложные цели получают больше.
const ACHIEVEMENT_STAR_REWARDS = {
  firstPage:45, juz1:75, halfQuran:250, khatm1:700, khatm5:1800, khatm10:3500, khatm20:6000, khatm50:12000, khatm100:25000,
  zikr100:45, zikr1000:100, zikr10000:250, zikr20000:400, zikr50000:700, zikr100000:1200, zikr500000:4000, zikr1000000:8000,
  salawat100:45, salawat1000:150, salawat10000:500, salawat50000:1500, salawat100000:3000,
  names10:75, names50:350, names99:1000, streak7:100, streak30:500, streak100:1500, streak365:5000,
  battle1:75, battle3:200, battleAll:1000, stars50:45, stars100:75, stars500:150, stars1000:250, stars2500:500, stars5000:1000,
  morningAzkar100:300, eveningAzkar100:300, fasting30:500, ramadanComplete:1000, juma10:200, juma25:500,
  pages1000:250, pages5000:800, pages10000:1800, collection50:200, collection100:500, collection200:1200,
  quiz10streak:150, quiz50streak:600, quiz100streak:1500, level7:100, level15:300, level25:700, level30:1200,
  perfectDay:100, perfectDays50:1200, tasbih10000:250, tasbih50000:700, tasbih100000:1500
};


// Future payouts only. The original table above is retained for existing card
// rarity and IDs; XP, ownership and already earned star balances do not change.
const BALANCED_ACHIEVEMENT_STARS = Object.freeze({
  firstPage:15, juz1:30, halfQuran:150, khatm1:700, khatm5:1000, khatm10:1500, khatm20:2000, khatm50:3000, khatm100:4000,
  zikr100:10, zikr1000:40, zikr10000:100, zikr20000:150, zikr50000:250, zikr100000:400, zikr500000:1000, zikr1000000:1800,
  salawat100:10, salawat1000:40, salawat10000:120, salawat50000:300, salawat100000:500,
  names10:15, names50:60, names99:150,
  battle1:10, battle3:20, battleAll:80,
  morningAzkar100:150, eveningAzkar100:150, fasting30:150, ramadanComplete:300, juma10:100, juma25:200,
  pages1000:100, pages5000:300, pages10000:500, collection50:50, collection100:100, collection200:200,
  quiz10streak:20, quiz50streak:50, quiz100streak:100, level7:15, level15:30, level25:60, level30:80,
  tasbih10000:50, tasbih50000:150, tasbih100000:250,
  firstAzkar:10, firstSalawat:10, firstCard:10, firstBattleRead:10, firstQuiz:10, firstFast:10, steady7:25,
  ramFirst:15, ramWeek:35, ramHalf:75, ramStreak:50, ramQadr:25, ramYears:150
});
function achievementStars(ach) {
    if (!ach) return 0;
    if (ach.category === 'stars') return 0;
    if (ach.category === 'surah' || ach.category === 'prophet') return 10;
    return BALANCED_ACHIEVEMENT_STARS[ach.id] ?? 10;
}
// ========== ВЫДАЧА КАРТОЧЕК ЗА ДОСТИЖЕНИЯ ==========
const ACHIEVEMENT_CARDS = {
    // Зикры
    zikr20000: { id: 'ach_zikr20k', name: 'Зикр 20K', title: '20 000 зикров', emoji: '💫', type: 'achievement', rarity: 'epic', story: 'Вы совершили 20 000 зикров! Пусть Аллах примет ваше поклонение.' },
    zikr500000: { id: 'ach_zikr500k', name: 'Зикр 500K', title: '500 000 зикров', emoji: '🏆', type: 'achievement', rarity: 'legendary', story: 'Полмиллиона зикров! Вы на пути великих праведников.' },
    zikr1000000: { id: 'ach_zikr1m', name: 'Зикр 1M', title: '1 000 000 зикров', emoji: '💎', type: 'achievement', rarity: 'mythic', story: 'МИЛЛИОН ЗИКРОВ! Ваше сердце всегда поминает Аллаха. Вы достигли уровня избранных.' },
    // Салаваты
    salawat10000: { id: 'ach_sal10k', name: 'Салават 10K', title: '10 000 салаватов', emoji: '🌹', type: 'achievement', rarity: 'epic', story: 'Десять тысяч благословений Пророку ﷺ. Да будет он вашим заступником!' },
    salawat50000: { id: 'ach_sal50k', name: 'Салават 50K', title: '50 000 салаватов', emoji: '🌹🌹', type: 'achievement', rarity: 'legendary', story: 'Пятьдесят тысяч салаватов! Ваша любовь к Пророку ﷺ безгранична.' },
    salawat100000: { id: 'ach_sal100k', name: 'Салават 100K', title: '100 000 салаватов', emoji: '🏆', type: 'achievement', rarity: 'mythic', story: 'СТО ТЫСЯЧ САЛАВАТОВ! В Судный день вы будете рядом с Пророком ﷺ.' },
    // Хатмы
    khatm20: { id: 'ach_khatm20', name: 'Хатм 20', title: '20 хатмов', emoji: '📖', type: 'achievement', rarity: 'epic', story: 'Двадцать полных прочтений Корана! Ваше сердце наполнено Словом Аллаха.' },
    khatm50: { id: 'ach_khatm50', name: 'Хатм 50', title: '50 хатмов', emoji: '👑', type: 'achievement', rarity: 'legendary', story: 'Пятьдесят хатмов! Коран стал вашим постоянным спутником.' },
    khatm100: { id: 'ach_khatm100', name: 'Хатм 100', title: '100 хатмов', emoji: '🏆', type: 'achievement', rarity: 'mythic', story: 'СТО ХАТМОВ! Вы из числа тех, о ком говорят: «Они прочитали Коран и он возвысил их».' },
    // Звёзды
    stars1000: { id: 'ach_stars1k', name: 'Звёзды 1K', title: '1000 звёзд', emoji: '⭐', type: 'achievement', rarity: 'legendary', story: 'Тысяча звёзд! Ваше усердие сияет на небесах.' },
    stars2500: { id: 'ach_stars2_5k', name: 'Звёзды 2.5K', title: '2500 звёзд', emoji: '💫', type: 'achievement', rarity: 'legendary', story: 'Две с половиной тысячи звёзд! Вы — светоч для окружающих.' },
    stars5000: { id: 'ach_stars5k', name: 'Звёзды 5K', title: '5000 звёзд', emoji: '👑', type: 'achievement', rarity: 'mythic', story: 'ПЯТЬ ТЫСЯЧ ЗВЁЗД! Ваше имя записано среди усердных.' },
    // Серии
    streak100: { id: 'ach_streak100', name: 'Серия 100', title: '100 дней', emoji: '🔥', type: 'achievement', rarity: 'legendary', story: 'Сто дней непрерывного поклонения! Привычка стала поклонением.' },
    streak365: { id: 'ach_streak365', name: 'Серия 365', title: '365 дней', emoji: '🌙', type: 'achievement', rarity: 'mythic', story: 'ГОД НЕПРЕРЫВНОГО ПОКЛОНЕНИЯ! Вы достигли уровня постоянства (истикама).' },
    // Азкары
    morningAzkar100: { id: 'ach_morning100', name: 'Жаворонок', title: '100 утренних азкаров', emoji: '🌅', type: 'achievement', rarity: 'rare', story: 'Сто раз вы встретили рассвет с поминанием Аллаха. Ваш день всегда под защитой.' },
    eveningAzkar100: { id: 'ach_evening100', name: 'Сова', title: '100 вечерних азкаров', emoji: '🦉', type: 'achievement', rarity: 'rare', story: 'Сто раз вы проводили закат с поминанием Аллаха. Ваша ночь под Его охраной.' },
    // Тасбих
    tasbih10000: { id: 'ach_tasbih10k', name: 'Чётки', title: '10 000 нажатий', emoji: '📿', type: 'achievement', rarity: 'epic', story: 'Десять тысяч нажатий тасбиха! Ваши пальцы привыкли поминать Аллаха.' },
    tasbih50000: { id: 'ach_tasbih50k', name: 'Сотник', title: '50 000 нажатий', emoji: '💯', type: 'achievement', rarity: 'legendary', story: 'Пятьдесят тысяч тасбихов! Вы — настоящий подвижник.' },
    tasbih100000: { id: 'ach_tasbih100k', name: 'Мастер тасбиха', title: '100 000 нажатий', emoji: '🏆', type: 'achievement', rarity: 'mythic', story: 'СТО ТЫСЯЧ ТАСБИХОВ! Ваши чётки — свидетели вашего усердия.' },
    // Пост
    fasting30: { id: 'ach_fast30', name: 'Постящийся', title: '30 дней поста', emoji: '🤲', type: 'achievement', rarity: 'rare', story: 'Месяц поста! Да примет Аллах ваше поклонение.' },
    ramadanComplete: { id: 'ach_ramadan', name: 'Рамадан', title: 'Завершённый Рамадан', emoji: '🌙', type: 'achievement', rarity: 'legendary', story: 'Вы завершили Рамадан! Да будет он искуплением ваших грехов.' },
    // Джума
    juma10: { id: 'ach_juma10', name: 'Пятничный', title: '10 карт Джума', emoji: '🕌', type: 'achievement', rarity: 'epic', story: 'Десять благословенных пятниц! Каждая — как праздник.' },
    juma25: { id: 'ach_juma25', name: '25 карт Джума', title: '25 карт Джума', emoji: '🕌🕌', type: 'achievement', rarity: 'legendary', story: 'Двадцать пять пятничных карт! Вы не пропускаете лучший день недели.' },
    // Страницы
    pages1000: { id: 'ach_pages1k', name: 'Чтец', title: '1000 страниц', emoji: '📖', type: 'achievement', rarity: 'epic', story: 'Тысяча страниц Корана! Ваши глаза привыкли к Слову Аллаха.' },
    pages5000: { id: 'ach_pages5k', name: 'Библиотека', title: '5000 страниц', emoji: '📚', type: 'achievement', rarity: 'legendary', story: 'Пять тысяч страниц! Вы прочитали Коран несколько раз.' },
    pages10000: { id: 'ach_pages10k', name: 'Учёный', title: '10000 страниц', emoji: '🎓', type: 'achievement', rarity: 'mythic', story: 'ДЕСЯТЬ ТЫСЯЧ СТРАНИЦ! Вы — хранитель Корана в своём сердце.' },
    // Коллекция
    collection50: { id: 'ach_coll50', name: 'Свиток', title: '50 карточек', emoji: '📜', type: 'achievement', rarity: 'epic', story: 'Пятьдесят карточек в коллекции! Вы начали собирать наследие.' },
    collection100: { id: 'ach_coll100', name: 'Музей', title: '100 карточек', emoji: '🏛️', type: 'achievement', rarity: 'legendary', story: 'Сто карточек! Ваша коллекция достойна музея.' },
    collection200: { id: 'ach_coll200', name: 'Коллекционер', title: '200 карточек', emoji: '🎴', type: 'achievement', rarity: 'mythic', story: 'ДВЕСТИ КАРТОЧЕК! Вы — легендарный коллекционер исламского наследия.' },
    // Викторина
    quiz10streak: { id: 'ach_quiz10', name: 'Молниеносный', title: '10 побед подряд', emoji: '⚡', type: 'achievement', rarity: 'epic', story: 'Десять правильных ответов подряд! Ваш ум быстр как молния.' },
    quiz50streak: { id: 'ach_quiz50', name: 'Эрудит', title: '50 побед подряд', emoji: '🧠', type: 'achievement', rarity: 'legendary', story: 'Пятьдесят побед подряд! Ваши знания впечатляют.' },
    quiz100streak: { id: 'ach_quiz100', name: 'Чемпион', title: '100 побед подряд', emoji: '🏆', type: 'achievement', rarity: 'mythic', story: 'СТО ПОБЕД ПОДРЯД! Вы — непревзойдённый чемпион викторины.' },
    // Уровни
    level7: { id: 'ach_level7', name: 'Огненный', title: '7-й уровень', emoji: '🔥', type: 'achievement', rarity: 'rare', story: 'Вы достигли 7-го уровня! Ваше усердие заметно.' },
    level15: { id: 'ach_level15', name: 'Продвинутый', title: '15-й уровень', emoji: '💫', type: 'achievement', rarity: 'epic', story: 'Пятнадцатый уровень! Вы уже многое умеете.' },
    level25: { id: 'ach_level25', name: 'Элита', title: '25-й уровень', emoji: '👑', type: 'achievement', rarity: 'legendary', story: 'Двадцать пятый уровень! Вы в элите.' },
    level30: { id: 'ach_level30', name: 'Легенда', title: '30-й уровень', emoji: '💎', type: 'achievement', rarity: 'mythic', story: 'ТРИДЦАТЫЙ УРОВЕНЬ! Вы — живая легенда.' },
    // Идеальные дни
    perfectDay: { id: 'ach_perfect1', name: 'Идеальный день', title: 'Все 9 целей', emoji: '💯', type: 'achievement', rarity: 'rare', story: 'Вы выполнили все цели за день! Это образцовый день мусульманина.' },
    perfectDays50: { id: 'ach_perfect50', name: '50 идеальных дней', title: '50 дней со всеми целями', emoji: '🌟🌟', type: 'achievement', rarity: 'legendary', story: 'Пятьдесят идеальных дней! Вы — пример для подражания.' }
};

// Каждое достижение получает собственную коллекционную карточку.
ALL_ACHIEVEMENTS_FULL.forEach(ach => {
    if (!ACHIEVEMENT_CARDS[ach.id]) {
        const reward = ACHIEVEMENT_STAR_REWARDS[ach.id] || 45;
        const rarity = reward >= 3000 ? 'mythic' : reward >= 1000 ? 'legendary' : reward >= 300 ? 'epic' : reward >= 100 ? 'rare' : 'common';
        ACHIEVEMENT_CARDS[ach.id] = {
            id: 'ach_' + ach.id, name: ach.title.replace(/^[^\p{L}\p{N}]+/u, ''), title: ach.desc,
            emoji: ach.icon || '🏆', type: 'achievement', rarity,
            story: 'Достижение «' + ach.title.replace(/^[^\p{L}\p{N}]+/u, '') + '». ' + ach.desc + '. Эта карточка подтверждает пройденный этап вашего пути.'
        };
    }
});

// Добавляем карточки в общий список
Object.values(ACHIEVEMENT_CARDS).forEach(card => {
    if (!ALL_CARDS.find(c => c.id === card.id)) {
        ALL_CARDS.push(card);
    }
});

// Avoid replacing the achievement DOM when its generated content did not change.
const achievementMarkupCache = new WeakMap();
function setAchievementMarkup(container, markup) {
    const previous = achievementMarkupCache.get(container);
    if (previous?.input === markup && previous.output === container.innerHTML) return;
    container.innerHTML = markup;
    achievementMarkupCache.set(container, {input: markup, output: container.innerHTML});
}
function renderAchievements() {
    const c = document.getElementById('achievementsList');
    if (!c) return;
    const filter = document.getElementById('achievementFilter')?.value || 'all';
    const unlocked = (userData.achievements ||= []);
    const filtered = ALL_ACHIEVEMENTS_FULL.filter(a => filter === 'all' || a.category === filter);
    const total = ALL_ACHIEVEMENTS_FULL.length;
    const earned = ALL_ACHIEVEMENTS_FULL.filter(a => unlocked.includes(a.id)).length;
    const percent = total ? Math.round(earned * 100 / total) : 0;
    const overview = document.getElementById('achievementOverview');
    if (overview) setAchievementMarkup(overview, `
      <div class="achievement-overview-card">
        <div class="achievement-overview-top"><span>Ваш путь</span><strong>${earned} / ${total}</strong></div>
        <div class="achievement-progress"><span style="width:${percent}%"></span></div>
        <div class="achievement-overview-foot"><span>${percent}% достижений открыто</span><span>🏆 ${earned} получено</span></div>
      </div>`);
    const CAT = { khatm:['#2e9b60','#14573a'], surah:['#3f8fe0','#1c4a82'], zikr:['#e0a63a','#8a5a12'], salawat:['#e0608a','#7e2a49'], names:['#9a6ae0','#4a2a82'], tauba:['#e07a3a','#843a12'], stars:['#f2cf4a','#946b0a'], battles:['#d9534f','#7a2220'] };
    const rows = filtered.map(ach => {
        const isUnlocked = unlocked.includes(ach.id);
        const current = Math.max(0, Number(ach.current()) || 0);
        const target = Math.max(1, Number(ach.target) || 1);
        return { ach, isUnlocked, current, target, progress: isUnlocked ? 100 : Math.min(100, (current / target) * 100) };
    });
    if (filter === 'all') rows.sort((x, y) => (x.isUnlocked - y.isUnlocked) || (y.progress - x.progress));
    let h = '';
    rows.forEach(({ ach, isUnlocked, current, target, progress }) => {
        const col = CAT[ach.category] || ['#8a8a92', '#3a3a40'];
        const title = String(ach.title).replace(/^[^A-Za-zА-Яа-яЁё0-9]+/, '').trim() || ach.title;
        const star = achievementStars(ach);
        const pct = Math.floor(progress);
        h += `<article class="ach-row ${isUnlocked ? 'is-unlocked' : (pct === 0 ? 'is-new' : '')}" style="--c1:${col[0]};--c2:${col[1]}" onclick="showAchievementRewardDetails('${ach.id}')">
            <div class="ach-badge"><span>${ach.icon}</span>${isUnlocked ? '<i class="ach-check">✓</i>' : ''}</div>
            <div class="ach-main">
                <div class="ach-top"><b>${title}</b><em>${isUnlocked ? 'Получено' : pct + '%'}</em></div>
                <div class="ach-desc">${ach.desc}</div>
                <div class="ach-bar"><span style="width:${progress}%"></span></div>
                <div class="ach-foot"><small>${isUnlocked ? target.toLocaleString('ru-RU') : current.toLocaleString('ru-RU')} / ${target.toLocaleString('ru-RU')}</small><span class="ach-rw"><u>+${ach.xp} XP</u>${star?`<u>+${star} ★</u>`:''}</span></div>
            </div>
        </article>`;
    });
    setAchievementMarkup(c, h || '<div style="text-align:center;padding:32px;color:var(--text-secondary,#8E8E93);grid-column:1/-1;">В этой категории пока нет достижений</div>');
    updateAchievementsBadge();
}
function updateAchievementsBadge() { const unlocked = userData.achievements?.length || 0; const badge = document.getElementById('achievementsBadge'); if (badge) badge.textContent = unlocked; }

function showAchievementRewardDetails(id) {
    const ach = ALL_ACHIEVEMENTS_FULL.find(a => a.id === id); if (!ach) return;
    const isUnlocked = (userData.achievements || []).includes(id);
    const card = ACHIEVEMENT_CARDS[id];
    document.getElementById('storyIcon').innerHTML = ach.icon; document.getElementById('storyTitle').textContent = ach.title;
    const stars = achievementStars(ach);
    document.getElementById('storyText').innerHTML = isUnlocked ? `<p><strong>${ach.desc}</strong></p><p style="margin-top:15px;">✅ Достижение получено · +${ach.xp} XP</p>${card ? `<button type="button" id="openAchievementCardBtn" style="margin-top:16px;padding:12px 22px;border:1px solid #d8b65a;border-radius:14px;background:linear-gradient(135deg,#8b681d,#d8b65a);color:#17120a;font-weight:700;">🎴 Открыть карточку</button>` : '<p style="margin-top:12px;color:#aaa;">Для этого достижения отдельная карточка пока не предусмотрена.</p>'}` : `<p>${ach.desc}</p><p style="margin-top:15px;color:#8E8E93;">Прогресс: ${ach.current()} / ${ach.target}</p><p style="color:#d8b65a;">Награда: ${ach.xp} XP${stars?' · '+stars+' ★':''}${card ? ' и карточка коллекции' : ''}</p>`;
    document.getElementById('storyModal').style.display = 'flex';
    if (isUnlocked && card) setTimeout(() => { const b=document.getElementById('openAchievementCardBtn'); if(b) b.onclick=()=>{ const m=document.getElementById('storyModal'); if(m)m.style.display='none'; if(typeof window.showCardStory==='function')window.showCardStory(card.id,card.name,card.emoji,card.story); }; }, 0);
}


function checkAllAchievements() {
    if(window.kunWalletLegacyMutationAllowed?.()===false)return false;
    const unlocked = (userData.achievements ||= []); let changed = false;
    // В старых профилях достижение могло сохраниться раньше его карточки.
    // Довосстанавливаем только карточку, не вызывая повторно выдачу наград.
    if (unlocked.length) {
        const earned = new Set(unlocked);
        const owned = collectionOwnedCardIds();
        for (const ach of ALL_ACHIEVEMENTS_FULL) {
            const card = ACHIEVEMENT_CARDS[ach.id];
            if (card && earned.has(ach.id) && !owned.has(card.id)) {
                if (!Array.isArray(userData.unlockedCards)) userData.unlockedCards = [];
                userData.unlockedCards.push(card.id);
                owned.add(card.id);
                changed = true;
            }
        }
        if (changed && typeof updateCollectionBadge === 'function') updateCollectionBadge();
    }

    const sequential = typeof window.kunQueueReward === 'function';
    const batch = {cards:[], stars:0, achievements:[]};
    ALL_ACHIEVEMENTS_FULL.forEach(a => { 
        if (!unlocked.includes(a.id) && a.check()) { 
            userData.achievements.push(a.id); 
            if (a.xp > 0) addXP(a.xp,{quiet:sequential});
            const starReward = achievementStars(a);
            const earned = starReward>0 && window.awardStars?.(starReward, 'Достижение: '+a.title, 'achievement:'+a.id,{quiet:sequential});
            if (sequential) {
                if (earned === true) batch.stars += starReward;
                batch.achievements.push({id:a.id,name:a.title});
            } else {
                showFirework(`🏆 ${a.title}!`);
                showNotification(`🏆 ${a.title}! +${a.xp} XP${starReward?' · +'+starReward+' ★':''}`);
            }
            const card = ACHIEVEMENT_CARDS[a.id];
            if (card) {
                const alreadyOwned = collectionOwnedCardIds().has(card.id);
                if (typeof unlockCardIfNotHave === 'function') unlockCardIfNotHave(card.id);
                if (sequential) {
                    if (!alreadyOwned && collectionOwnedCardIds().has(card.id)) batch.cards.push(card);
                } else showNotification(`🎴 Карточка «${card.name}» добавлена в коллекцию!`);
            }
            
            changed = true; 
        } 
    });
    if (sequential && batch.achievements.length) window.kunQueueReward(batch);
    if (changed) { 
        saveUserData(); 
        renderAchievements(); 
        updateAchievementsBadge(); 
        if (typeof renderCollection === 'function') renderCollection();
    }
}

// These milestones reflect virtual currency only, not religious standing.
const STAR_BALANCE_MILESTONES = Object.freeze([50,200,500,1200,2500,5000]);
function updateStarsUI() {
    const total = Math.max(0,Number(userData.stars?.totalStars)||0);
    const countEl=document.getElementById('starCountDisplay'); if(countEl) countEl.textContent = '⭐ '+total.toLocaleString('ru-RU');
    const next = STAR_BALANCE_MILESTONES.find(value=>value>total);
    const rt=document.getElementById('rankTitle'),rs=document.getElementById('rankStars'),rd=document.getElementById('rankDesc');
    if(rt)rt.textContent='Накопления';
    if(rs)rs.textContent='★';
    if(rd)rd.textContent=next?'Следующая отметка: '+next.toLocaleString('ru-RU')+' ★':'Все отметки накоплений пройдены';
    const pc=document.getElementById('rankProgressContainer');
    if(pc)pc.innerHTML=next?`<div style="background:#3A3A3C;border-radius:100px;height:6px;margin-bottom:8px"><div style="width:${Math.min(100,total/next*100)}%;background:#FFD700;height:100%;border-radius:100px"></div></div><div style="display:flex;justify-content:space-between;font-size:.78rem"><span>★ ${total.toLocaleString('ru-RU')}</span><span>Осталось ${(next-total).toLocaleString('ru-RU')} ★</span></div>`:'';
    if(typeof window.refreshStarBalances==='function')window.refreshStarBalances();
}


function checkDailyTasks() {
    const today = new Date().toISOString().split('T')[0];
    const m = Object.values(userData.azkarChecks?.morning || {}).some(v => v), e = Object.values(userData.azkarChecks?.evening || {}).some(v => v);
    const q = (userData.khatm?.readPages || 0) > 0, z = (userData.totalZikrOverall || 0) >= 100;
    const g = document.getElementById('dailyTasksGrid');
    if (g) g.innerHTML = `<div style="background:${m?'#E8F5E9':'#F2F2F7'};padding:12px;border-radius:12px;display:flex;justify-content:space-between;"><span>🌅 Утренние азкары</span><span>${m?'✅':'⏳'}</span></div><div style="background:${e?'#E8F5E9':'#F2F2F7'};padding:12px;border-radius:12px;display:flex;justify-content:space-between;"><span>🌙 Вечерние азкары</span><span>${e?'✅':'⏳'}</span></div><div style="background:${q?'#E8F5E9':'#F2F2F7'};padding:12px;border-radius:12px;display:flex;justify-content:space-between;"><span>📖 1+ страница</span><span>${q?'✅':'⏳'}</span></div><div style="background:${z?'#E8F5E9':'#F2F2F7'};padding:12px;border-radius:12px;display:flex;justify-content:space-between;"><span>🔢 100+ зикров</span><span>${z?'✅':'⏳'}</span></div>`;
}

document.getElementById('achievementFilter')?.addEventListener('change', renderAchievements);

setInterval(() => { checkAllAchievements(); checkDailyTasks(); }, 5000);
setTimeout(() => { updateStarsUI(); checkDailyTasks(); renderAchievements(); }, 500);
