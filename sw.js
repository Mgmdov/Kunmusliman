/* Kunmusliman service worker. Список файлов и версия кэша генерируются: node scripts/build-sw.mjs */
// BEGIN GENERATED (scripts/build-sw.mjs) — не редактируйте вручную
const CACHE_NAME = 'kunmusliman-88c52218614e';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './privacy.html',
  './terms.html',
  './delete-account.html',
  './css/achievements-v19.css',
  './css/animations.css',
  './css/app-background.css',
  './css/army-campaign.css',
  './css/cards.css',
  './css/chest-wheel.css',
  './css/iphone-premium.css',
  './css/juma-cards.css',
  './css/main.css',
  './css/names-cards.css',
  './css/neon-wheel.css',
  './css/premium-v20.css',
  './css/quran-reader.css',
  './css/ramadan.css',
  './css/theme-fixes.css',
  './css/themes.css',
  './css/v26-polish.css',
  './css/v46-ui.css',
  './js/app.js',
  './js/modules/activity.js',
  './js/modules/anti-cheat.js',
  './js/modules/anti-farm.js',
  './js/modules/army-scenes.js',
  './js/modules/army.js',
  './js/modules/ayah-day.js',
  './js/modules/azan.js',
  './js/modules/azkar.js',
  './js/modules/backup.js',
  './js/modules/battles-data.js',
  './js/modules/battles.js',
  './js/modules/card-share.js',
  './js/modules/card-story-fullscreen.js',
  './js/modules/chest-cards-data.js',
  './js/modules/chest-collection.js',
  './js/modules/chest.js',
  './js/modules/collection-cats.js',
  './js/modules/collection.js',
  './js/modules/companion-stories.js',
  './js/modules/daily-tasks.js',
  './js/modules/dictionary.js',
  './js/modules/duplicates.js',
  './js/modules/easter-eggs.js',
  './js/modules/fasting-calendar.js',
  './js/modules/fasting.js',
  './js/modules/fath-wheel-data.js',
  './js/modules/fath-wheel.js',
  './js/modules/friends.js',
  './js/modules/group-khatm.js',
  './js/modules/home-juma-widget.js',
  './js/modules/i18n-data.js',
  './js/modules/i18n.js',
  './js/modules/juma-cards.js',
  './js/modules/juma-tracking.js',
  './js/modules/juma.js',
  './js/modules/khatm.js',
  './js/modules/leaderboard.js',
  './js/modules/legal-data.js',
  './js/modules/legal.js',
  './js/modules/names-cards.js',
  './js/modules/names.js',
  './js/modules/nav-globals.js',
  './js/modules/nickname.js',
  './js/modules/pillars.js',
  './js/modules/prayer.js',
  './js/modules/premium-tools.js',
  './js/modules/qa.js',
  './js/modules/quiz.js',
  './js/modules/quran-reader.js',
  './js/modules/quran.js',
  './js/modules/ramadan.js',
  './js/modules/rewards-core.js',
  './js/modules/rewards-history.js',
  './js/modules/settings-overlays.js',
  './js/modules/settings.js',
  './js/modules/stars.js',
  './js/modules/swipe-back.js',
  './js/modules/tasbih-counter.js',
  './js/modules/tasbih.js',
  './js/modules/tauba.js',
  './js/modules/treasure-vault.js',
  './js/modules/ui-fx-1.js',
  './js/modules/ui-fx-2.js',
  './js/modules/ui-fx-collection.js',
  './js/modules/ui-sky.js',
  './js/modules/ui-splash.js',
  './js/modules/ui-water-icons.js',
  './js/modules/v47-features.js',
  './js/modules/weekly-tasks.js',
  './js/modules/welcome.js',
  './js/modules/zikr.js',
  './images/bg/app-bg.jpg',
  './images/cards/badr-battle.png',
  './images/cards/khandaq.jpg',
  './images/cards/khaybar.png',
  './images/cards/muhammad.png',
  './images/cards/uhud.png',
  './images/chests/emerald.jpg',
  './images/chests/gold.jpg',
  './images/chests/sapphire.jpg',
  './images/chests/star-emerald.jpg',
  './images/chests/star-gold.jpg',
  './images/chests/star-silver.jpg',
  './images/chests/star-wooden.jpg',
  './images/splash-art.svg',
  './images/splash-mosque.jpg',
  './audio/alhamdulillah.m4a',
  './audio/allahuakbar.m4a',
  './audio/astaghfirullah.m4a',
  './audio/lailahaillallah.m4a',
  './audio/subhanallah.m4a'
];
// END GENERATED

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Эти модули используют общее расписание. Обновляем их одной операцией,
    // чтобы старый виджет и новый расчёт не попали в один кеш.
    const prayerFiles = ['./index.html', './js/modules/prayer.js', './js/modules/azan.js', './js/modules/v47-features.js'];
    await cache.addAll(prayerFiles.map(path => new Request(path, { cache: 'reload' })));
    // Cache files independently so one optional missing asset cannot block installation.
    await Promise.all(APP_SHELL.filter(path => !prayerFiles.includes(path)).map(async path => {
      try { await cache.add(path); } catch (error) { console.warn('Precache skipped:', path, error); }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key !== CACHE_NAME && key !== 'kunmusliman-cdn-v1').map(key => caches.delete(key)));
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

  // Navigation: prefer fresh HTML, fall back to cached app shell while offline.
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        // Кэшируем под реальным адресом страницы: раньше любая страница (privacy.html и т.п.)
        // записывалась как ./index.html и в офлайне открывалась вместо приложения.
        if (response.ok && response.type === 'basic') {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, response.clone());
        }
        return response;
      } catch (_) {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match(request, { ignoreSearch: true }))
          || (await cache.match('./index.html'))
          || Response.error();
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
