# Kunmusliman · Muslim Tracker

PWA для ежедневного ибадата: Коран и хатм, намазы и азан, зикры и тасбих, пост, 99 имён, коллекция карточек, рейтинг и групповой хатм.

- Сайт: https://mgmdov.github.io/Kunmusliman/
- Хостинг: GitHub Pages (ветка `main`, корень репозитория)
- Бэкенд: Firebase Auth + Firestore (проект `muslim-tracker-2d567`)

## Структура

| Путь | Что там |
|---|---|
| `index.html` | разметка всех экранов, подключение скриптов |
| `js/app.js` | Firebase, данные пользователя, синхронизация |
| `js/modules/` | модули-экраны (обычные `<script>`, общаются через `window.*`) |
| `css/` | стили |
| `audio/`, `azan/`, `images/` | медиа |
| `sw.js` | service worker (офлайн-режим) |
| `firestore.rules` | правила доступа к базе |
| `scripts/` | служебные скрипты (сборка `sw.js`, проверка ссылок) |
| `tests/` | тесты правил Firestore |

## Разработка

```bash
npm install
npx serve .            # или любой статический сервер, открыть /index.html
npm run check          # синтаксис, ESLint, битые ссылки, актуальность sw.js
```

### После изменения файлов приложения

```bash
npm run build:sw
```

Скрипт пересчитывает версию кэша по содержимому файлов и обновляет список для офлайна. Если забыть — CI сделает это сам после пуша в `main` (коммит `chore: refresh service worker cache`).

### Правила Firestore

```bash
npm run test:rules     # нужны Java 21+ (эмулятор Firebase)
npx firebase login
npm run deploy:rules   # публикация в проект muslim-tracker-2d567
```

Перед первой публикацией сравните с текущими правилами в консоли Firebase (Firestore → Rules) — новые правила закрывают всё, что явно не разрешено.

## Безопасность

- Любые данные из Firestore или сторонних API перед вставкой в `innerHTML` проходят через `esc()`.
- ID документов передаются в обработчики через `data-*`-атрибуты, а не подстановкой в inline-JS.
- Email пользователя никогда не пишется в публичные коллекции (`leaderboard`, группы, заявки).
- Ключ Firebase в `js/app.js` публичный по задумке; доступ ограничивают правила, App Check и ограничение ключа по HTTP referrer в Google Cloud Console.
