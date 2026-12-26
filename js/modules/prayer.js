/* Время намаза по координатам. Расписание, виджет, уведомления и азан
   используют одни и те же моменты времени с часовым поясом места. */
let latestPrayerTimings = null;
let prayerState = null;
let locationRequest = 0;
const PRAYER_NAMES = { Fajr: 'Фаджр', Dhuhr: 'Зухр', Asr: 'Аср', Maghrib: 'Магриб', Isha: 'Иша' };
const PRAYER_ROWS = [...Object.keys(PRAYER_NAMES), 'Sunrise'];
const PL = {
  $: id => document.getElementById(id),
  lang() { try { return (localStorage.getItem('kun_lang_v1') || 'ru').slice(0, 2); } catch (e) { return 'ru'; } },
  setText(t) { const el = PL.$('locationText'); if (el) el.textContent = t; }
};

function currentSettings() {
  return { method: PL.$('mazhabSelect')?.value || '14', school: PL.$('asrSchoolSelect')?.value || '0' };
}

// Календарная дата для API. Завтра в городе не всегда наступает через 24 часа.
function prayerDate(tz, now = Date.now()) {
  const values = {};
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit'
  });
  for (const p of fmt.formatToParts(now)) values[p.type] = p.value;
  return [values.day, values.month, values.year].join('-');
}

function followingDay(day) {
  const [d, m, y] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10).split('-').reverse().join('-');
}

function validPrayerDay(data, day, tz) {
  if (!data?.meta?.timezone || (tz && data.meta.timezone !== tz) || data.date?.gregorian?.date !== day) return false;
  return PRAYER_ROWS.every(key => {
    const time = data.timings?.[key];
    return typeof time === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:Z|[+-]\d\d:\d\d)$/.test(time) && Number.isFinite(Date.parse(time));
  });
}

function prayerEvents() {
  return prayerState?.events || [];
}

function nextPrayerAt(now = Date.now()) {
  const next = prayerEvents().find(event => event.at > now);
  if (!next) return null;
  const minutes = Math.ceil((next.at - now) / 60000);
  const hours = Math.floor(minutes / 60);
  return { ...next, remaining: (hours ? hours + ' ч ' : '') + (minutes % 60) + ' мин' };
}

function updateNextPrayer() {
  const next = nextPrayerAt();
  PL.$('nextPrayerName').textContent = next?.name || '—';
  PL.$('nextPrayerTime').textContent = next?.time || '--:--';
  const countdown = PL.$('nextPrayerCountdown');
  if (countdown) countdown.textContent = next ? 'через ' + next.remaining : '';
  document.dispatchEvent(new CustomEvent('kunmusliman:prayer-times', {
    detail: { timings: latestPrayerTimings, tz: prayerState.tz }
  }));
}

// Региональное расписание: https://namaz.islam95.ru/
function prayerRegionCode(address) {
  const code = address['ISO3166-2-lvl4'];
  if (typeof code === 'string' && code) return code.toUpperCase();
  const region = address.state || address.region || '';
  if (/^(чеченская республика|чечня|chechen republic|chechnya)$/i.test(region.trim())) return 'RU-CE';
  return region ? 'OTHER' : undefined;
}

function usesChechnyaDhuhr(state) {
  const { lat, lng, city, method, regionCode } = state.place;
  if (state.tz !== 'Europe/Moscow' || method !== '14') return false;
  if (regionCode) return regionCode === 'RU-CE';
  // Пока уточняем регион старого сохранённого адреса, узнаём только сам Грозный.
  return /^(грозный|grozny|groznyy|groznyj)$/i.test(city.trim())
    && Math.abs(Number(lat) - 43.318) <= 0.12
    && Math.abs(Number(lng) - 45.698) <= 0.16;
}

const regionalPrayerMonths = new Map();
const regionalPrayerCities = new Map([
  ['грозный', 'grozny'], ['grozny', 'grozny'], ['groznyy', 'grozny'], ['groznyj', 'grozny'],
  ['ачхой-мартан', 'achkhoy'], ['achkhoy-martan', 'achkhoy'],
  ['гудермес', 'gudermes'], ['gudermes', 'gudermes'],
  ['шали', 'shali'], ['shali', 'shali'],
  ['урус-мартан', 'urus_martan'], ['urus-martan', 'urus_martan']
]);

function regionalPrayerCity(place) {
  if (place.method !== '14' || place.school !== '0') return null;
  const slug = regionalPrayerCities.get(place.city.trim().toLowerCase().replace(/[‐-–]/g, '-'));
  if (!slug) return null;
  if (place.regionCode === 'RU-CE') return slug;
  if (!place.regionCode && slug === 'grozny' && usesChechnyaDhuhr({ place, tz: 'Europe/Moscow' })) return slug;
  return null;
}

window.kunPrayerPushCity = () => prayerState?.place ? regionalPrayerCity(prayerState.place) : null;
// Separate fasting source: public village centroid from the regional
// territorial scheme, not a user's private GPS position. Keep the existing
// five-city official push mapping unchanged.
const BENO_FASTING_POINT=Object.freeze({lat:43.688387,lng:45.051949});
function fastingCalendarCity(place){
  if(!place||place.method!=='14'||place.school!=='0')return null;
  const regional=regionalPrayerCity(place);if(regional)return regional;
  const name=String(place.city||'').trim().toLowerCase().replace(/[‐-–]/g,'-');
  if(!['бено-юрт','beno-yurt','беной-юрт','benoy-yurt'].includes(name))return null;
  const regionOK=place.regionCode==='RU-CE'||!place.regionCode&&Math.abs(Number(place.lat)-BENO_FASTING_POINT.lat)<0.10&&Math.abs(Number(place.lng)-BENO_FASTING_POINT.lng)<0.10;
  return regionOK?'beno_yurt':null;
}
window.kunFastingCalendarCity=()=>prayerState?.place?fastingCalendarCity(prayerState.place):null;
// Read-only visual context. Never changes the selected location or the scheduler.
window.kunPrayerVisualContext = () => {
  const state = prayerState;
  if (!state?.place || !state.tz) return null;
  const { lat: rawLat, lng: rawLng } = state.place;
  if (![rawLat, rawLng].every(value => (typeof value === 'number' || typeof value === 'string') && String(value).trim() !== '')) return null;
  const lat = Number(rawLat), lng = Number(rawLng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng, tz: state.tz };
};


function regionalPrayerMonth(slug, year, month) {
  const key = slug + ':' + year + '-' + month;
  const cached = regionalPrayerMonths.get(key);
  if (cached && cached.until > Date.now()) return cached.promise;
  if (regionalPrayerMonths.size >= 24) regionalPrayerMonths.delete(regionalPrayerMonths.keys().next().value);
  const entry = { until: Date.now() + 5 * 60000 };
  entry.promise = (async () => {
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 4500);
    try {
      const r = await fetch('https://assolat.ru/api/namaz/' + year + '/' + month + '?city=' + slug, { signal: ctrl.signal });
      if (!r.ok) return null;
      const data = await r.json();
      return data.city === slug && data.year === Number(year) && data.month === Number(month)
        && Array.isArray(data.data) && data.data.length <= 31 ? data.data : null;
    } catch (e) { return null; }
    finally { clearTimeout(timeout); }
  })();
  regionalPrayerMonths.set(key, entry);
  return entry.promise;
}

async function regionalPrayerDay(slug, day) {
  const [d, m, y] = day.split('-');
  const iso = [y, m, d].join('-');
  const rows = await regionalPrayerMonth(slug, y, String(Number(m)));
  const matches = rows?.filter(row => row?.date === iso);
  if (matches?.length !== 1) return null;
  const timings = {};
  let prev = '';
  for (const key of ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']) {
    const time = matches[0][key.toLowerCase()];
    if (typeof time !== 'string' || !/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(time) || time <= prev) return null;
    timings[key] = iso + 'T' + time + ':00+03:00';
    prev = time;
  }
  return { timings, date: { gregorian: { date: day } }, meta: { timezone: 'Europe/Moscow', regionalCity: slug } };
}

function displayPrayerSchedule(state) {
  const today = state.tz && prayerDate(state.tz);
  const data = state.days[today];
  const tomorrow = today && state.days[followingDay(today)];
  const label = [state.place.city, state.place.country].filter(Boolean).join(', ');
  const chechnyaDhuhr = usesChechnyaDhuhr(state);
  const eventTime = (record, key) => {
    const iso = record.timings[key];
    return chechnyaDhuhr && !record.meta.regionalCity && key === 'Dhuhr' ? iso.slice(0, 11) + '12:30:00+03:00' : iso;
  };
  latestPrayerTimings = null;
  state.events = [];
  if (data) {
    // Восход показываем отдельно. В списке намазов его нет.
    latestPrayerTimings = {};
    for (const key of PRAYER_ROWS) {
      latestPrayerTimings[key] = eventTime(data, key).slice(11, 16);
    }
    for (const day of [data, tomorrow].filter(Boolean)) {
      for (const [key, name] of Object.entries(PRAYER_NAMES)) {
        const iso = eventTime(day, key);
        state.events.push({ key, name, at: Date.parse(iso), time: iso.slice(11, 16) });
      }
    }
    state.events.sort((a, b) => a.at - b.at);
    const status = !tomorrow && state.failed ? ' · нет данных на завтра' : '';
    const source = data.meta.regionalCity ? 'Расписание ДУМ ЧР'
      : chechnyaDhuhr ? 'Зухр по ДУМ ЧР, остальные по расчёту ДУМ РФ' : '';
    const tomorrowSource = data.meta.regionalCity && tomorrow && !tomorrow.meta.regionalCity ? ' · завтра — расчёт ДУМ РФ' : '';
    PL.setText([label, today.replace(/-/g, '.'), source].filter(Boolean).join(' · ') + status + tomorrowSource);
  } else {
    PL.setText((label ? label + ' · ' : '') + (state.failed
      ? 'Нет расписания на сегодня. Проверьте подключение к интернету.' : 'Загрузка…'));
  }
  for (const key of PRAYER_ROWS) {
    const time = latestPrayerTimings?.[key] || '--:--';
    PL.$(key.toLowerCase() + 'Time').textContent = time;
    const home = PL.$('home' + key);
    if (home) home.textContent = time;
  }
  updateNextPrayer();
}

function savePrayerLocation(state) {
  try { localStorage.setItem('prayerLocation', JSON.stringify(state.place)); } catch (e) {}
}

async function requestPrayerDay(state, day) {
  const slug = regionalPrayerCity(state.place);
  if (state.days[day]?.meta.regionalCity) return;
  if (slug) {
    const regional = await regionalPrayerDay(slug, day);
    if (regional && validPrayerDay(regional, day, state.tz)) {
      state.tz = regional.meta.timezone;
      state.days[day] = regional;
      return;
    }
  }
  if (state.days[day]) return;
  const { lat, lng, method, school } = state.place;
  const beno=fastingCalendarCity(state.place)==='beno_yurt',point=beno?BENO_FASTING_POINT:{lat,lng};
  const params = new URLSearchParams({ latitude: point.lat, longitude: point.lng, method, school, iso8601: 'true', ...(beno?{timezonestring:'Europe/Moscow'}:{}) });
  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 12000);
  try {
    const r = await fetch('https://api.aladhan.com/v1/timings/' + day + '?' + params, { cache: 'no-store', signal: ctrl.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const { code, data } = await r.json();
    if (code !== 200 || !validPrayerDay(data, day, state.tz)) throw new Error('Invalid prayer times');
    prayerDate(data.meta.timezone); // Проверяем поддержку часового пояса до записи в кеш.
    state.tz = data.meta.timezone;
    state.days[day] = data;
  } finally { clearTimeout(timeout); }
}

// Загружаем недостающие дни. Запоздалый ответ для прежнего города или
// способа расчёта не должен менять экран и сохранённые данные.
async function refreshPrayerSchedule(state, force = false) {
  if (!state || state !== prayerState || state.loading) return;
  let today = prayerDate(state.tz);
  const slug = regionalPrayerCity(state.place);
  const tryRegional = slug && (!state.days[today]?.meta.regionalCity || !state.days[followingDay(today)]?.meta.regionalCity)
    && Date.now() >= (state.regionalRetry || 0);
  if (tryRegional) state.regionalRetry = Date.now() + 5 * 60000;
  if (state.current === today && !force && !tryRegional && (!state.failed || Date.now() < state.retryAt)) {
    updateNextPrayer();
    return;
  }
  state.loading = true;
  state.failed = false;
  try {
    if (!state.tz) {
      // При первом запросе часовой пояс ещё неизвестен. Сверяем дату
      // с ответом и при необходимости запрашиваем местный день отдельно.
      displayPrayerSchedule(state);
      await requestPrayerDay(state, today);
      if (state !== prayerState) return;
      today = prayerDate(state.tz);
    }
    const tomorrow = followingDay(today);
    for (const day of Object.keys(state.days)) {
      if (day !== today && day !== tomorrow) delete state.days[day];
    }
    if (!state.days[today] || (tryRegional && !state.days[today]?.meta.regionalCity)) {
      displayPrayerSchedule(state);
      await requestPrayerDay(state, today);
      if (state !== prayerState) return;
    }
    if (!state.days[tomorrow] || (tryRegional && !state.days[tomorrow]?.meta.regionalCity)) {
      displayPrayerSchedule(state);
      await requestPrayerDay(state, tomorrow);
    }
  } catch (e) {
    state.failed = true;
    state.retryAt = Date.now() + 5 * 60000;
  } finally {
    state.loading = false;
    if (state === prayerState) {
      state.current = today;
      if (state.days[today]) {
        try {
          localStorage.setItem('prayer_last_response', JSON.stringify({ key: state.key, days: state.days }));
        } catch (e) {}
      }
      displayPrayerSchedule(state);
      if (state.tz && prayerDate(state.tz) !== today) refreshPrayerSchedule(state);
    }
  }
}

async function fetchPrayerByCoords(lat, lng, name, country, auto = false, regionCode) {
  ++locationRequest;
  const place = { lat, lng, city: name || '', country: country || '', auto, regionCode, ...currentSettings() };
  const key = JSON.stringify([Number(lat), Number(lng), place.method, place.school,...(fastingCalendarCity(place)==='beno_yurt'?['beno-centroid-v1']:[])]);
  const state = prayerState = { place, key, days: {}, events: [] };
  savePrayerLocation(state);
  try {
    const cached = JSON.parse(localStorage.getItem('prayer_last_response'));
    if (cached?.key === key) {
      for (const [day, data] of Object.entries(cached.days)) {
        if (!validPrayerDay(data, day, state.tz) || (data.meta.regionalCity && data.meta.regionalCity !== regionalPrayerCity(place))) continue;
        prayerDate(data.meta.timezone);
        state.tz = data.meta.timezone;
        state.days[day] = data;
      }
    }
  } catch (e) {}
  await refreshPrayerSchedule(state);
  return state === prayerState && !!latestPrayerTimings;
}

// Совместимость с сохранённым городом без координат.
async function fetchPrayerTimes(city, country) {
  const request = ++locationRequest;
  try {
    const [place] = await searchPlaces([city, country].filter(Boolean).join(', '), '', 1);
    if (request !== locationRequest) return false;
    if (place) return fetchPrayerByCoords(place.lat, place.lng, place.name, place.country, false, place.regionCode);
  } catch (e) {}
  if (request === locationRequest) PL.setText('Не удалось найти город. Проверьте подключение и повторите поиск.');
  return false;
}

// ---------- Поиск мест ----------
async function searchPlaces(q, cc, limit) {
  const lang = PL.lang();
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=${limit || 8}&accept-language=${encodeURIComponent(lang)}&q=${encodeURIComponent(q)}${cc ? '&countrycodes=' + cc : ''}`;
  const r = await fetch(url, { headers: { 'Accept': 'application/json' } });
  const arr = await r.json();
  return (arr || []).map(x => {
    const a = x.address || {};
    const name = a.village || a.hamlet || a.town || a.city || a.municipality || a.suburb || a.locality || a.county || a.state || (x.display_name || '').split(',')[0];
    const region = a.state || a.region || a.county || '';
    return { lat: parseFloat(x.lat).toFixed(4), lng: parseFloat(x.lon).toFixed(4), name, region, regionCode: prayerRegionCode(a), country: a.country || '', type: x.type, full: x.display_name };
  });
}

let searchSeq = 0, searchTimer = null;
async function runSearch() {
  const my = ++searchSeq;
  const q = (PL.$('cityInput')?.value || '').trim();
  const box = PL.$('placeResults'); if (!box) return;
  if (q.length < 2) { box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false; box.innerHTML = '<div class="pl-empty">Поиск…</div>';
  try {
    const list = await searchPlaces(q, PL.$('countryFilter')?.value || '', 8);
    if (my !== searchSeq) return;
    if (!list.length) { box.innerHTML = '<div class="pl-empty">Ничего не найдено. Попробуйте написать иначе или выберите другую страну.</div>'; return; }
    box.innerHTML = '';
    list.forEach(p => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'pl-item';
      b.innerHTML = '<b></b><small></small>';
      b.firstChild.textContent = p.name;
      b.lastChild.textContent = [p.region && p.region !== p.name ? p.region : '', p.country].filter(Boolean).join(', ');
      b.addEventListener('click', async () => {
        box.hidden = true; PL.$('cityInput').value = p.name; PL.$('countryInput').value = p.country;
        await fetchPrayerByCoords(p.lat, p.lng, p.name, p.country, false, p.regionCode);
      });
      box.appendChild(b);
    });
  } catch (e) {
    if (my !== searchSeq) return;
    box.innerHTML = '<div class="pl-empty">Не удалось выполнить поиск. Проверьте интернет.</div>';
  }
}

// ---------- Геопозиция ----------
async function reverseName(lat, lng) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=14&addressdetails=1&accept-language=${encodeURIComponent(PL.lang())}&lat=${lat}&lon=${lng}`, { signal: ctrl.signal });
    if (!r.ok) return {};
    const d = await r.json(); const a = d.address || {};
    return { name: a.village || a.hamlet || a.town || a.city || a.municipality || a.suburb || a.locality || a.county || a.state || '', country: a.country || '', regionCode: prayerRegionCode(a) };
  } catch (e) { return {}; }
  finally { clearTimeout(timer); }
}

async function resolvePrayerRegion(state, rename = false) {
  if (!state || state.resolvingRegion) return;
  const { lat, lng, regionCode } = state.place;
  // Не делаем новый запрос для старых адресов вдали от Чечни.
  if (!rename && (regionCode || !(lat >= 42 && lat <= 45 && lng >= 44 && lng <= 48))) return;
  state.resolvingRegion = true;
  try {
    const place = await reverseName(lat, lng);
    if (state !== prayerState || (!place.regionCode && !place.name)) return;
    if (place.regionCode) state.place.regionCode = place.regionCode;
    if (rename && place.name) {
      PL.$('cityInput').value = state.place.city = place.name;
      PL.$('countryInput').value = state.place.country = place.country;
    }
    savePrayerLocation(state);
    displayPrayerSchedule(state);
    if (regionalPrayerCity(state.place)) refreshPrayerSchedule(state, true);
  } finally { state.resolvingRegion = false; }
}

function autoLocate() {
  const request = ++locationRequest;
  const geo = (typeof navigator !== 'undefined') && navigator.geolocation;
  if (!geo) { PL.setText('Геопозиция недоступна на этом устройстве — найдите город или село в поиске.'); PL.$('cityInput')?.focus(); return; }
  PL.setText('📍 Определение геопозиции…');
  const btn = PL.$('autoLocateBtn'); if (btn) btn.disabled = true;
  geo.getCurrentPosition(async pos => {
    if (btn) btn.disabled = false;
    if (request !== locationRequest) return;
    const lat = pos.coords.latitude.toFixed(4), lng = pos.coords.longitude.toFixed(4);
    fetchPrayerByCoords(lat, lng, 'Моё местоположение', '', true);
    await resolvePrayerRegion(prayerState, true);
  }, err => {
    if (btn) btn.disabled = false;
    if (request !== locationRequest) return;
    const msg = err && err.code === 1
      ? 'Доступ к геопозиции запрещён. Разрешите его: Настройки телефона → Конфиденциальность → Службы геолокации → Kunmusliman (или значок замка в адресной строке браузера). Либо найдите город / село в поиске выше.'
      : err && err.code === 3 ? 'Не удалось определить геопозицию вовремя. Выйдите на открытое место или найдите город / село в поиске.'
      : 'Не удалось определить геопозицию. Найдите город / село в поиске выше.';
    PL.setText(msg);
  }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
}

function loadSavedLocation() {
  if (prayerState) return refreshPrayerSchedule(prayerState, prayerState.failed);
  if (PL.$('autoLocateBtn')?.disabled) return;
  try {
    const saved = JSON.parse(localStorage.getItem('prayerLocation') || 'null');
    if (saved) {
      if (saved.school !== undefined && PL.$('asrSchoolSelect')) PL.$('asrSchoolSelect').value = String(saved.school);
      if (saved.method === '16') saved.method = '14'; // раньше «ДУМ РФ» ошибочно был методом 16 (Дубай)
      if (saved.method && PL.$('mazhabSelect')) PL.$('mazhabSelect').value = saved.method;
      if (PL.$('cityInput') && saved.city && saved.city !== 'Моё местоположение') PL.$('cityInput').value = saved.city;
      if (saved.lat != null && saved.lng != null) {
        const ready = fetchPrayerByCoords(saved.lat, saved.lng, saved.city, saved.country, saved.auto, saved.regionCode);
        return Promise.all([ready, resolvePrayerRegion(prayerState)]);
      }
      if (saved.city) { fetchPrayerTimes(saved.city, saved.country); return; }
    }
  } catch (e) { try { localStorage.removeItem('prayerLocation'); } catch (x) {} }
  autoLocate(); // первый запуск: пробуем определить сами
}

function reloadPrayerSettings() {
  const p = prayerState?.place;
  if (p) {
    fetchPrayerByCoords(p.lat, p.lng, p.city, p.country, p.auto, p.regionCode);
    resolvePrayerRegion(prayerState);
  }
}
PL.$('searchCityBtn')?.addEventListener('click', () => { clearTimeout(searchTimer); runSearch(); });
PL.$('cityInput')?.addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(runSearch, 600); });
PL.$('cityInput')?.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(searchTimer); runSearch(); } });
PL.$('countryFilter')?.addEventListener('change', () => { if ((PL.$('cityInput')?.value || '').trim().length >= 2) runSearch(); });
PL.$('autoLocateBtn')?.addEventListener('click', autoLocate);
PL.$('asrSchoolSelect')?.addEventListener('change', reloadPrayerSettings);
PL.$('mazhabSelect')?.addEventListener('change', reloadPrayerSettings);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refreshPrayerSchedule(prayerState);
});
window.addEventListener('online', () => {
  refreshPrayerSchedule(prayerState, true);
  resolvePrayerRegion(prayerState);
});
window.addEventListener('pageshow', () => refreshPrayerSchedule(prayerState));
setTimeout(loadSavedLocation, 500);
function prayerClockTick() {
  refreshPrayerSchedule(prayerState);
  setTimeout(prayerClockTick, 60000 - Date.now() % 60000 + 20);
}
prayerClockTick();
