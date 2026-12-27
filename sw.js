/* Kunmusliman v39: Quran card rewards, companion stories and live worship counters. */
const CACHE_NAME = 'kunmusliman-v121-atomic';
const APP_SHELL = [
      './css/quran-medina.css?rev=121',
      './css/liquid-glass.css?rev=121',
      './js/modules/liquid-glass.js?rev=121',
      './js/vendor/madina-lib/dist/quran-madina-html.js?rev=121',
      './js/vendor/madina-lib/dist/quran-madina-html.css?v=1.1',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-01.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-02.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-03.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-04.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-05.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-06.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-07.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-08.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-09.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-10.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-11.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-12.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-13.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-14.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-15.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-16.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-17.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-18.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-19.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-20.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-21.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-22.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-23.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-24.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-25.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-26.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-27.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-28.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-29.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-30.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/manifest.json',
      './js/vendor/madina-lib/assets/db/v2/oldmadina-qmh.woff2',
      './js/vendor/madina-lib/assets/img/sura_border_sym4.svg',
  './css/emerald-art.css?v=emerald2&rev=121',
  './css/emerald-mountains.css?v=prayer86&rev=121',
  './css/sun-scene-v95.css?rev=121',
  './css/azkar-quiz-v95.css?rev=121',
  './js/modules/sun-scene-v95.mjs?rev=121',
  './js/modules/embla-azkar-v95.js?rev=121',
  './images/emerald/sun-gradient-v95.svg',
  './css/open-ui-menu.css?v=menu84&rev=121',
  './css/navigation-v86.css?v=nav86&rev=121',
  './css/zikr-pager.css?v=zikr86&rev=121',
  './css/sira-periods.css?rev=121',
  './css/battle-history.css?rev=121',
  './js/modules/collection-motion.js?v=menu84&rev=121',
  './js/modules/emerald-mountains.js?v=prayer86&rev=121',
  './images/emerald/heroes-1.webp',
  './images/emerald/heroes-2.webp',
  './images/emerald/heroes-3.webp',
  './images/emerald/heroes-4.webp',
  './images/emerald/home-day.webp',
  './images/emerald/home-night.webp',
  './images/emerald/user-constellation.jpeg',
  './images/emerald/user-mosque-night.jpeg',
  './images/emerald/icons.webp',
  './images/emerald/rosary.webp',
  './images/emerald/rosary-dark.webp',
  './images/emerald/ibadat-dark.webp',

  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './apple-touch-icon.png',
  './icon-512.png',
  './css/achievements-v19.css?rev=121',
  './css/animations.css?v=nav2&rev=121',
  './css/fluid-interface.css?v=fluid2&rev=121',
  './css/army-campaign.css?rev=121',
  './css/army-v2.css?rev=121',
  './images/army/x-emerald-chest.webp',
  './images/army/openbook.webp',
  './images/army/shield.webp',
  './images/army/flag.webp',
  './images/army/beads.webp',
  './images/army/campaign-hero.webp',
  './images/army/x-gold-chest.webp',

  './css/cards.css?rev=121',
  './css/chest-wheel.css?v=card-facts1&rev=121',
      './css/chest-models.css?rev=121',
      './js/modules/chest-models.js?rev=121',
  './css/iphone-premium.css?rev=121',
  './css/juma-cards.css?rev=121',
  './css/main.css?rev=121',
  './css/names-cards.css?rev=121',
  './css/premium-v20.css?rev=121',
  './css/quran-reader.css?rev=121',
  './css/quran-player.css?v=player81&rev=121',
  './css/quran-inside.css?v=reader85&rev=121',
      './css/quran-sajda.css?v=reader85&rev=121',
      './fonts/kfgqpc-hafs.ttf', './fonts/amiri.ttf', './fonts/amiri-quran.ttf', './fonts/scheherazade.ttf',
  './css/quran-chechen-reciters.css?v=chechen1&rev=121',
  './images/emerald/quran-player-cover.jpg',
  './css/app-background.css?rev=121',
  './css/v46-ui.css?rev=121',
  './css/neon-wheel.css?rev=121',
  './css/guest-warning.css?rev=121',
  './css/v26-polish.css?rev=121',
  './css/reward-sequence.css?v=reward-flow1&rev=121',
  './css/mythic-motion.css?v=mythic80&rev=121',
  './js/modules/mythic-motion.js?v=mythic80&rev=121',
  './js/modules/reward-sequence.js?v=reward-flow1&rev=121',
  './js/modules/rewards-core.js?v=reward-flow1&rev=121',
  './css/ramadan.css?rev=121',
  './js/modules/ramadan.js?v=card-facts1&rev=121',
  './js/modules/legal-data.js?rev=121',
  './js/modules/legal.js?rev=121',
  './js/modules/collection-cats.js?rev=121',
  './privacy.html',
  './terms.html',
  './delete-account.html',
  './js/modules/anti-farm.js?rev=121',
  './js/modules/backup.js?rev=121',
  './js/modules/v47-features.js?v=emerald2&rev=121',
  './js/modules/prayer-push.js?rev=121',
  './js/modules/i18n-data.js?rev=121',
  './js/modules/fluid-interface.js?v=fluid1&rev=121',
  './js/modules/i18n.js?v=fluid1&rev=121',
  './images/splash-art.svg',
  './images/splash-mosque.jpg',
  './images/iphone/kun-splash-full-v116.mp4',
  './images/iphone/kun-splash-v119-atlas-00.webp',
  './images/iphone/kun-splash-v119-atlas-01.webp',
  './images/iphone/kun-splash-v119-atlas-02.webp',
  './images/iphone/kun-splash-v119-atlas-03.webp',
  './images/iphone/kun-splash-v119-atlas-04.webp',
  './images/iphone/kun-splash-v119-atlas-05.webp',
  './images/iphone/kun-splash-v119-atlas-06.webp',
  './images/iphone/kun-splash-v119-atlas-07.webp',
  './images/iphone/kun-splash-v119-atlas-08.webp',
  './images/iphone/cassette-icon.svg',
  './sounds/ambience/rain.mp3',
  './sounds/ambience/fire.mp3',
  './sounds/ambience/wind.mp3',
  './sounds/ambience/night.mp3',
  './sounds/ambience/CREDITS.txt',
  './images/iphone/kun-splash-first.webp',
  './images/iphone/kun-splash-final.webp',
  './images/chests/star-wooden.jpg',
  './images/chests/star-silver.jpg',
  './images/chests/star-gold.jpg',
  './images/chests/star-emerald.jpg',
  './images/chests/gold.jpg',
  './images/chests/emerald.jpg',
  './images/chests/sapphire.jpg',
  './js/modules/duplicates.js?rev=121',
  './images/bg/app-bg.jpg',
  './css/theme-fixes.css?rev=121',
  './css/themes.css?rev=121',
  './js/wallet-profile-gate.js?v=candidate1&rev=121',
  './js/wallet-browser-client.js?v=candidate1&rev=121',
  './js/wallet-session.js?v=candidate1&rev=121',
  './js/wallet-account-deletion.js?v=candidate1&rev=121',
  './js/wallet-managed-quiz.js?v=candidate1&rev=121',
  './js/wallet-managed-khatm.js?v=candidate1&rev=121',
  './js/wallet-managed-p24.js?v=candidate1&rev=121',
  './js/wallet-managed-economy.js?v=candidate1&rev=121',
  './js/wallet-managed-practice.js?v=candidate1&rev=121',
  './js/wallet-managed-group.js?v=candidate1&rev=121',
  './js/wallet-managed-navigation.js?v=candidate1&rev=121',
  './js/app.js?v=mythic80&rev=121',
  './js/modules/card-facts.js?v=card-facts1&rev=121',
  './js/modules/activity.js?rev=121',
  './js/modules/anti-cheat.js?rev=121',
  './js/modules/army.js?v=rosary79&rev=121',
  './js/modules/ayah-day.js?rev=121',
  './js/modules/azkar.js?rev=121',
  './js/modules/battles-data.js?rev=121',
  './js/modules/battles.js?v=card-facts1&rev=121',
  './js/modules/card-share.js?v=mythic80&rev=121',
  './js/modules/card-story-fullscreen.js?v=mythic80&rev=121',
  './js/modules/chest-cards-data.js?v=card-facts1&rev=121',
  './js/modules/chest-collection.js?rev=121',
  './css/collection-illustrations.css?v=collection-art-preview1&rev=121',
  './js/modules/collection-illustrations.js?v=collection-art-preview1&rev=121',
      './js/modules/secret-card-art.js?rev=121',
      './css/secret-pearl-p24.css?rev=121',
      './css/nr-medallion-rehearsal.css?rev=121',
      './js/modules/nr-firestore-claim.js?rev=121',
      './js/modules/nr-firestore-client.js?rev=121',
      './js/modules/nr-medallion-client.js?rev=121',
      './js/modules/secret-pearl-p24.js?rev=121',
  './css/rarity-effects-v95.css?rev=121',
  './css/rarity-particles-v95.css?rev=121',
  './js/modules/rarity-effects-v95.js?rev=121',
  './js/vendor/rarity-v95/engines.mjs?rev=95',
  './css/chest-model-viewer-v98.css?rev=121',
  './css/card-renderer-v98.css?rev=121',
  './css/rive-reward-v98.css?rev=121',
  './js/modules/chest-model-viewer-v98.js?rev=121',
  './js/modules/card-renderer-v98.js?rev=121',
  './js/modules/rive-reward-v98.js?rev=121',
  './js/modules/haptics-v98.mjs?rev=121',
  './js/vendor/web-haptics-v98/index.mjs',
  './js/vendor/web-haptics-v98/chunk-4NSAIXAB.mjs',
  './js/modules/chest.js?v=menu84&rev=121',
  './js/vendor/swiper-collection-v100/swiper-bundle.min.css?rev=121',
  './css/collection-carousel-v100.css?rev=121',
      './css/collection-ios-v102.css?rev=121',
  './js/vendor/swiper-collection-v100/swiper-bundle.min.js?rev=121',
  './js/modules/collection-carousel-v100.js?rev=121',
      './css/limited-collection-v100.css?rev=121',
      './images/limited-preview/gold-display.webp?rev=101',
      './images/limited-preview/nur-display.webp?rev=101',
      './js/modules/limited-collection-v100.mjs?rev=121',
      './js/modules/founder-inline-v117.mjs?rev=121',
      './js/modules/limited-nur-view-v101.mjs?rev=121',
      './js/modules/nr-inline-rigid-model-v113.mjs?rev=121',
      './js/modules/limited-series-v100.mjs',
      './js/modules/limited-nur-v101.mjs?rev=121',
  './js/modules/collection.js?v=nav78&rev=121',
  './js/modules/group-khatm.js?rev=121',
  './js/modules/army-scenes.js?rev=121',
  './css/companion-stories.css?v=companion1&rev=121',
  './js/modules/companion-stories.js?v=card-facts1&rev=121',
  './js/modules/daily-tasks.js?v=reward-flow1&rev=121',
  './js/modules/dictionary.js?rev=121',
  './js/modules/easter-eggs.js?v=mythic80&rev=121',
  './js/modules/fasting-calendar.js?rev=121',
  './js/modules/fasting.js?rev=121',
  './js/modules/fath-wheel-data.js?rev=121',
  './js/modules/fath-wheel.js?rev=121',
  './js/modules/friends.js?v=safe-ui1&rev=121',
  './js/modules/home-juma-widget.js?rev=121',
  './js/modules/juma-cards.js?v=card-facts1&rev=121',
  './js/modules/juma-tracking.js?rev=121',
  './js/modules/juma.js?rev=121',
  './js/modules/khatm.js?v=reward-flow1&rev=121',
  './js/modules/leaderboard.js?v=rosary79&rev=121',
  './js/modules/names-cards.js?v=card-facts1&rev=121',
  './js/modules/names.js?v=mythic80&rev=121',
  './js/modules/nav-globals.js?v=nav78&rev=121',
  './js/modules/admin-awards.js?v=admin-policy1&rev=121',
  './js/modules/admin-panel.js?v=admin-policy1&rev=121',
  './js/modules/nickname.js?rev=121',
  './js/modules/pillars.js?rev=121',
  './js/vendor/adhan-4.4.6/adhan.umd.min.js?rev=121',
  './js/modules/adhan-offline-v120.js?rev=121',
  './js/modules/prayer-geo.js?rev=121',
  './js/modules/prayer-adjustments-v120.js?rev=121',
  './js/modules/prayer-settings-v120.js?rev=121',
  './js/modules/prayer.js?rev=121',
  './js/modules/azan.js?rev=121',
  './js/modules/premium-tools.js?rev=121',
  './js/modules/qa.js?rev=121',
  './js/modules/quiz.js?rev=121',
  './js/modules/quran-chechen-reciters.js?v=chechen1&rev=121',
  './js/modules/quran-word-timings.js?rev=121',
  './js/modules/quran-reader.js?v=reader85&rev=121',
  './js/modules/quran.js?rev=121',
  './js/modules/rewards-history.js?rev=121',
  './js/modules/settings-overlays.js?rev=121',
  './js/modules/settings.js?rev=121',
  './js/modules/stars.js?v=reward-flow1&rev=121',
  './js/modules/swipe-back.js?v=nav78&rev=121',
  './js/modules/tasbih-counter.js?rev=121',
  './js/modules/tasbih.js?v=zikr86&rev=121',
  './js/modules/tauba.js?rev=121',
  './js/modules/treasure-vault.js?v=mythic80&rev=121',
  './js/modules/ui-fx-1.js?rev=121',
  './js/modules/ui-fx-2.js?rev=121',
  './js/modules/ui-fx-collection.js?rev=121',
  './js/modules/ui-sky.js?rev=121',
  './js/modules/ui-splash.js?rev=121',
  './js/modules/ui-water-icons.js?rev=121',
  './js/modules/weekly-tasks.js?rev=121',
  './js/modules/welcome.js?rev=121',
  './js/modules/zikr.js?v=zikr86&rev=121',
  './images/chests/animation/wooden-lid.webp',
  './images/chests/animation/wooden-opened.webp',
  './images/chests/animation/silver-lid.webp',
  './images/chests/animation/silver-opened.webp',
  './images/chests/animation/gold-lid.webp',
  './images/chests/animation/gold-opened.webp',
  './images/chests/animation/emerald-lid.webp',
  './images/chests/animation/emerald-opened.webp',
  './images/chests/animation/vault-gold-lid.webp',
  './images/chests/animation/vault-gold-opened.webp',
  './images/chests/animation/vault-emerald-lid.webp',
  './images/chests/animation/vault-emerald-opened.webp',
  './images/chests/animation/vault-sapphire-lid.webp',
  './images/chests/animation/vault-sapphire-opened.webp',
  './images/cards/badr-battle.png',
  './images/cards/khandaq.jpg',
  './images/cards/khaybar.png',
  './images/cards/muhammad.png',
  './images/cards/uhud.png',
  './alhamdulillah.mp3.m4a',
  './allahuakbar.mp3.m4a',
  './astaghfirullah.mp3.m4a',
  './lailahaillallah.pm3.m4a',
  './subhanallah.mp3.m4a'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Страницы, награды и расчёт намаза должны обновляться одновременно.
    const coreFiles = [
      './css/liquid-tab-lens.css?rev=121',
      './js/modules/liquid-tab-lens.js?rev=121',
      './css/sira-timeline-mockup.css?rev=121',
      './js/modules/sira-timeline-mockup.js?rev=121',
      './css/fa.css?rev=121',
      './css/iphone-shell.css?rev=121',
      './css/quran-cassette-deck.css?rev=121',
      './js/modules/iphone-shell.js?rev=121',
      './js/modules/iphone-viewport.js?rev=121',
      './js/modules/quran-deck-ambience.js?rev=121',
      './js/modules/quran-cassette-deck.js?rev=121',
      './js/vendor/iphone/glass-maps.js?rev=121',
      './js/vendor/iphone/icons.js?rev=121',
      './js/vendor/iphone/shell.js?rev=121',
      './images/iphone/beads.webp',
      './images/iphone/book.webp',
      './images/iphone/mark.svg',
      './images/quran-cassette-reference.jpg',
      './webfonts/fa-brands-400.woff2',
      './webfonts/fa-regular-400.woff2',
      './webfonts/fa-solid-900.woff2',
      './webfonts/fa-v4compatibility.woff2',

      './css/quran-medina.css?rev=121',
      './css/liquid-glass.css?rev=121',
      './js/modules/liquid-glass.js?rev=121',
      './js/vendor/madina-lib/dist/quran-madina-html.js?rev=121',
      './js/vendor/madina-lib/dist/quran-madina-html.css?v=1.1',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-01.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-02.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-03.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-04.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-05.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-06.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-07.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-08.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-09.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-10.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-11.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-12.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-13.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-14.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-15.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-16.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-17.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-18.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-19.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-20.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-21.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-22.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-23.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-24.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-25.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-26.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-27.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-28.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-29.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/juz-30.json',
      './js/vendor/madina-lib/assets/db/v2/Madina-1405H/manifest.json',
      './js/vendor/madina-lib/assets/db/v2/oldmadina-qmh.woff2',
      './js/vendor/madina-lib/assets/img/sura_border_sym4.svg',
      './css/emerald-mountains.css?v=prayer86&rev=121',
  './css/sun-scene-v95.css?rev=121',
  './css/azkar-quiz-v95.css?rev=121',
  './js/modules/sun-scene-v95.mjs?rev=121',
  './js/modules/embla-azkar-v95.js?rev=121',
  './images/emerald/sun-gradient-v95.svg',
  './css/open-ui-menu.css?v=menu84&rev=121',
  './css/navigation-v86.css?v=nav86&rev=121',
  './css/zikr-pager.css?v=zikr86&rev=121',
  './css/sira-periods.css?rev=121',
  './css/battle-history.css?rev=121',
  './js/modules/collection-motion.js?v=menu84&rev=121',
  './css/rarity-effects-v95.css?rev=121',
  './css/rarity-particles-v95.css?rev=121',
  './js/modules/rarity-effects-v95.js?rev=121',
  './js/vendor/rarity-v95/engines.mjs?rev=95',
  './css/chest-model-viewer-v98.css?rev=121',
  './css/card-renderer-v98.css?rev=121',
  './css/rive-reward-v98.css?rev=121',
  './js/modules/chest-model-viewer-v98.js?rev=121',
  './js/modules/card-renderer-v98.js?rev=121',
  './js/modules/rive-reward-v98.js?rev=121',
  './js/modules/haptics-v98.mjs?rev=121',
  './js/vendor/web-haptics-v98/index.mjs',
  './js/vendor/web-haptics-v98/chunk-4NSAIXAB.mjs',
  './js/modules/chest.js?v=menu84&rev=121',
      './css/emerald-art.css?v=emerald2&rev=121',
      './js/modules/emerald-mountains.js?v=prayer86&rev=121',
      './index.html',
      './css/quran-player.css?v=player81&rev=121',
  './css/quran-inside.css?v=reader85&rev=121',
      './css/quran-sajda.css?v=reader85&rev=121',
      './fonts/kfgqpc-hafs.ttf', './fonts/amiri.ttf', './fonts/amiri-quran.ttf', './fonts/scheherazade.ttf',
  './css/quran-chechen-reciters.css?v=chechen1&rev=121',
      './images/emerald/quran-player-cover.jpg',
      './css/fluid-interface.css?v=fluid2&rev=121',
      './js/modules/fluid-interface.js?v=fluid1&rev=121',
      './js/modules/i18n.js?v=fluid1&rev=121',
      './css/v46-ui.css?v=settings2&rev=121',
      './js/vendor/adhan-4.4.6/adhan.umd.min.js?rev=121',
      './js/modules/adhan-offline-v120.js?rev=121',
      './js/modules/prayer-geo.js?rev=121',
      './js/modules/prayer-adjustments-v120.js?rev=121',
      './js/modules/prayer-settings-v120.js?rev=121',
      './js/modules/prayer.js?rev=121',
      './js/modules/azan.js?rev=121',
      './js/modules/v47-features.js?v=emerald2&rev=121',
      './js/modules/prayer-push.js?rev=121',
      './js/wallet-profile-gate.js?v=candidate1&rev=121',
  './js/wallet-browser-client.js?v=candidate1&rev=121',
  './js/wallet-session.js?v=candidate1&rev=121',
  './js/wallet-account-deletion.js?v=candidate1&rev=121',
  './js/wallet-managed-quiz.js?v=candidate1&rev=121',
  './js/wallet-managed-khatm.js?v=candidate1&rev=121',
  './js/wallet-managed-p24.js?v=candidate1&rev=121',
  './js/wallet-managed-economy.js?v=candidate1&rev=121',
  './js/wallet-managed-practice.js?v=candidate1&rev=121',
  './js/wallet-managed-group.js?v=candidate1&rev=121',
  './js/wallet-managed-navigation.js?v=candidate1&rev=121',
  './js/app.js?v=mythic80&rev=121',
      './js/modules/army.js?v=rosary79&rev=121',
      './js/modules/azkar.js?rev=121',
      './js/modules/battles-data.js?rev=121',
      './js/modules/battles.js?v=card-facts1&rev=121',
      './js/vendor/swiper-collection-v100/swiper-bundle.min.css?rev=121',
      './css/collection-carousel-v100.css?rev=121',
      './css/collection-ios-v102.css?rev=121',
      './js/vendor/swiper-collection-v100/swiper-bundle.min.js?rev=121',
      './js/modules/collection-carousel-v100.js?rev=121',
      './css/limited-collection-v100.css?rev=121',
      './images/limited-preview/gold-display.webp?rev=101',
      './images/limited-preview/nur-display.webp?rev=101',
      './js/modules/limited-collection-v100.mjs?rev=121',
      './js/modules/founder-inline-v117.mjs?rev=121',
      './js/modules/limited-nur-view-v101.mjs?rev=121',
      './js/modules/nr-inline-rigid-model-v113.mjs?rev=121',
      './js/modules/limited-series-v100.mjs',
      './js/modules/limited-nur-v101.mjs?rev=121',
      './js/modules/collection.js?v=nav78&rev=121',
      './js/modules/daily-tasks.js?v=reward-flow1&rev=121',
      './js/modules/easter-eggs.js?v=mythic80&rev=121',
      './js/modules/group-khatm.js?rev=121',
      './js/modules/nickname.js?v=settings2&rev=121',
      './js/modules/leaderboard.js?v=rosary79&rev=121',
      './js/modules/friends.js?v=safe-ui1&rev=121',
      './js/modules/juma.js?rev=121',
      './js/modules/khatm.js?v=reward-flow1&rev=121',
      './js/modules/legal.js?rev=121',
      './js/modules/names.js?v=mythic80&rev=121',
      './js/modules/nav-globals.js?v=nav78&rev=121',
      './js/modules/qa.js?v=fluid1&rev=121',
      './js/modules/quiz.js?rev=121',
      './js/modules/quran-chechen-reciters.js?v=chechen1&rev=121',
  './js/modules/quran-word-timings.js?rev=121',
  './js/modules/quran-reader.js?v=reader85&rev=121',
      './js/modules/ramadan.js?v=card-facts1&rev=121',
      './js/modules/settings.js?v=settings2&rev=121',
      './css/reward-sequence.css?v=reward-flow1&rev=121',
  './css/mythic-motion.css?v=mythic80&rev=121',
  './js/modules/mythic-motion.js?v=mythic80&rev=121',
      './js/modules/reward-sequence.js?v=reward-flow1&rev=121',
      './js/modules/stars.js?v=reward-flow1&rev=121',
      './js/modules/tasbih-counter.js?rev=121',
      './js/modules/tasbih.js?v=zikr86&rev=121',
      './js/modules/zikr.js?v=zikr86&rev=121',
      './css/main.css?rev=121',
      './css/chest-wheel.css?rev=121',
      './css/neon-wheel.css?rev=121',
  './css/guest-warning.css?rev=121',
      './js/modules/chest-cards-data.js?v=card-facts1&rev=121',
      './js/modules/fath-wheel-data.js?rev=121',
      './js/modules/fath-wheel.js?rev=121',
      './js/modules/anti-farm.js?rev=121',
      './js/modules/juma-tracking.js?rev=121',
      './js/modules/juma-cards.js?v=card-facts1&rev=121',
      './js/modules/treasure-vault.js?v=mythic80&rev=121',
      './js/modules/weekly-tasks.js?rev=121',
      './js/modules/welcome.js?rev=121',
      './js/modules/i18n-data.js?rev=121',
      './images/emerald/user-constellation.jpeg',
      './images/emerald/user-mosque-night.jpeg',
      './css/chest-wheel.css?v=card-facts1&rev=121',
      './css/chest-models.css?rev=121',
      './js/modules/chest-models.js?rev=121',
      './css/animations.css?v=nav2&rev=121',
      './css/themes.css?rev=121',
      './css/cards.css?rev=121',
      './css/juma-cards.css?rev=121',
      './css/names-cards.css?rev=121',
      './css/theme-fixes.css?rev=121',
      './css/v26-polish.css?rev=121',
      './css/army-campaign.css?rev=121',
      './css/army-v2.css?rev=121',
      './css/quran-reader.css?rev=121',
      './css/iphone-premium.css?rev=121',
      './css/achievements-v19.css?rev=121',
      './css/premium-v20.css?rev=121',
      './css/app-background.css?rev=121',
      './css/ramadan.css?rev=121',
      './js/modules/rewards-core.js?v=reward-flow1&rev=121',
      './js/modules/card-facts.js?v=card-facts1&rev=121',
      './js/modules/rewards-history.js?rev=121',
      './css/collection-illustrations.css?v=collection-art-preview1&rev=121',
      './js/modules/collection-illustrations.js?v=collection-art-preview1&rev=121',
      './js/modules/secret-card-art.js?rev=121',
      './css/secret-pearl-p24.css?rev=121',
      './css/nr-medallion-rehearsal.css?rev=121',
      './js/modules/nr-firestore-claim.js?rev=121',
      './js/modules/nr-firestore-client.js?rev=121',
      './js/modules/nr-medallion-client.js?rev=121',
      './js/modules/secret-pearl-p24.js?rev=121',
      './js/modules/chest-collection.js?rev=121',
      './js/modules/anti-cheat.js?rev=121',
      './js/modules/names-cards.js?v=card-facts1&rev=121',
      './js/modules/activity.js?rev=121',
      './js/modules/settings-overlays.js?rev=121',
      './js/modules/fasting-calendar.js?rev=121',
      './js/modules/card-story-fullscreen.js?v=mythic80&rev=121',
      './js/modules/card-share.js?v=mythic80&rev=121',
      './js/modules/swipe-back.js?v=nav78&rev=121',
      './js/modules/duplicates.js?rev=121',
      './css/companion-stories.css?v=companion1&rev=121',
  './js/modules/companion-stories.js?v=card-facts1&rev=121',
      './js/modules/tauba.js?rev=121',
      './js/modules/fasting.js?rev=121',
      './js/modules/pillars.js?rev=121',
      './js/modules/army-scenes.js?rev=121',
      './js/modules/dictionary.js?rev=121',
      './js/modules/ayah-day.js?rev=121',
      './js/modules/ui-fx-1.js?rev=121',
      './js/modules/ui-fx-2.js?rev=121',
      './js/modules/ui-fx-collection.js?rev=121',
      './js/modules/home-juma-widget.js?rev=121',
      './js/modules/ui-sky.js?rev=121',
      './js/modules/ui-water-icons.js?rev=121',
      './js/modules/ui-splash.js?rev=121',
      './images/iphone/kun-splash-v119-atlas-00.webp',
      './images/iphone/kun-splash-v119-atlas-01.webp',
      './images/iphone/kun-splash-v119-atlas-02.webp',
      './images/iphone/kun-splash-v119-atlas-03.webp',
      './images/iphone/kun-splash-v119-atlas-04.webp',
      './images/iphone/kun-splash-v119-atlas-05.webp',
      './images/iphone/kun-splash-v119-atlas-06.webp',
      './images/iphone/kun-splash-v119-atlas-07.webp',
      './images/iphone/kun-splash-v119-atlas-08.webp',
      './js/modules/quran.js?rev=121',
      './js/modules/premium-tools.js?rev=121',
      './js/modules/backup.js?rev=121',
      './js/modules/legal-data.js?rev=121',
      './js/modules/collection-cats.js?rev=121',
      './js/modules/admin-awards.js?v=admin-policy1&rev=121',
      './js/modules/admin-panel.js?v=admin-policy1&rev=121'
    ];
    await cache.addAll(coreFiles.map(path => new Request(path, { cache: 'reload' })));
    const shell = await cache.match('./index.html');
    if (!shell || !(await shell.text()).includes('<meta name="kun-release" content="121">')) {
      throw new Error('Release shell and assets are not yet synchronized');
    }
    // Cache files independently so one optional missing asset cannot block installation.
    await Promise.all(APP_SHELL.filter(path => !coreFiles.includes(path)).map(async path => {
      try { await cache.add(path); } catch (error) { console.warn('Precache skipped:', path, error); }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key !== CACHE_NAME && key !== 'kunmusliman-cdn-v1' && key !== PRAYER_CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    // Шрифты и иконки с CDN: после первого онлайн-запуска работают и без интернета
    if (/(^|\.)(fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com)$/.test(url.hostname)) {
      event.respondWith((async () => {
        const cache = await caches.open('kunmusliman-cdn-v1');
        const hit = await cache.match(request);
        const net = fetch(request).then(r => { if (r && (r.ok || r.type === 'opaque')) cache.put(request, r.clone()); return r; }).catch(() => null);
        return hit || (await net) || Response.error();
      })());
    }
    return;
  }

  if (url.pathname === new URL('./images/iphone/kun-splash-full-v116.mp4', self.registration.scope).pathname && request.headers.has('range')) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const full = await cache.match(new URL('./images/iphone/kun-splash-full-v116.mp4', self.registration.scope).href);
      if (!full) return fetch(request);
      const bytes = await full.arrayBuffer(), total = bytes.byteLength, range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range'));
      if (!range || !(range[1] || range[2])) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+total}});
      let start = range[1] ? Number(range[1]) : Math.max(0,total-Number(range[2]));
      let end = range[1] && range[2] ? Math.min(total-1,Number(range[2])) : total-1;
      if (!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=total||end<start) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+total}});
      return new Response(bytes.slice(start,end+1),{status:206,headers:{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Range':'bytes '+start+'-'+end+'/'+total,'Content-Length':String(end-start+1)}});
    })());
    return;
  }

  if (url.pathname === new URL('./data/prayer-geo/moscow-official.json', self.registration.scope).pathname) {
    event.respondWith(fetch(request,{cache:'no-store'}));
    return;
  }

  // Navigation: prefer fresh HTML, fall back to cached app shell while offline.
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const indexURL = new URL('./index.html', self.registration.scope);
      const isIndex = url.pathname === indexURL.pathname || url.pathname === new URL('./', self.registration.scope).pathname;
      try {
        const response = await fetch(request, {cache:'no-store'});
        if (response.ok && isIndex && (await response.clone().text()).includes('<meta name="kun-release" content="121">')) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put('./index.html', response.clone());
        }
        return response;
      } catch (_) {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match(isIndex?'./index.html':request)) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await (await caches.open(CACHE_NAME)).match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') {
        const cache = await caches.open(CACHE_NAME);
        cache.put(request, response.clone());
      }
      return response;
    } catch (_) {
      return cached || Response.error();
    }
  })());
});

// Browser-side opt-in and revision check rejects old queued messages after any update.
const PRAYER_CACHE='kun-prayer-consent-v1';
async function showPrayerPush(m) {
  if(m?.kind!=='kun-prayer-reminder-v1'||typeof m.i!=='string'||!/^[0-9a-f]{40}$/.test(m.i)||
     typeof m.k!=='string'||! /^(Fajr|Dhuhr|Asr|Maghrib|Isha):\d{4}-\d{2}-\d{2}$/.test(m.k)||
     typeof m.title!=='string'||typeof m.body!=='string'||!Number.isSafeInteger(m.r)||
     !Number.isSafeInteger(m.until)||m.until<=Date.now()||m.until>Date.now()+120000)return;
  try{
    const c=await caches.open(PRAYER_CACHE);
    const res=await c.match(new URL('__kun_prayer_opt_in__',self.registration.scope).href);
    const sent=await res?.json();
    if(sent?.i!==m.i||sent.r!==m.r||!(sent.until>Date.now()))return;
    await self.registration.showNotification(m.title.slice(0,90),{
      body:m.body.slice(0,180),icon:new URL('apple-touch-icon.png',self.registration.scope).href,
      tag:'kun-prayer-'+m.k,data:{kind:'kun-prayer-reminder-v1'}
    });
  }catch{}
}
self.addEventListener('push',event=>{
  let m;try{m=event.data?.json();}catch{}
  if(m?.kind==='kun-prayer-reminder-v1')event.waitUntil(showPrayerPush(m));
});
self.addEventListener('notificationclick',event=>{
  if(event.notification.data?.kind!=='kun-prayer-reminder-v1')return;
  event.notification.close();
  event.waitUntil((async()=>{
    const target=self.registration.scope;
    for(const c of await self.clients.matchAll({type:'window',includeUncontrolled:true})){
      if(c.url.startsWith(target))return c.focus();
    }
    await self.clients.openWindow(target);
  })());
});
