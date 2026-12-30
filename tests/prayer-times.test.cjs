// Run with node --test tests/prayer-times.test.cjs. No network or browser required.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const script = fs.readFileSync(path.join(__dirname, '../js/modules/prayer.js'), 'utf8');

function app(start = '2026-12-18T16:01:00+03:00') {
  const elements = {}, storage = new Map();
  const element = id => elements[id] ||= { addEventListener() {} };
  const ctx = vm.createContext({
    AbortController, URLSearchParams, CustomEvent: class {},
    window: { addEventListener() {} },
    document: { getElementById: element, addEventListener() {}, dispatchEvent() {} },
    localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    setTimeout() {}, clearTimeout() {},
    Date: class extends Date { static now() { return Date.parse(ctx.time); } },
    time: start,
    async fetch(url) {
      if (url.startsWith('https://assolat.ru/')) return {ok:false,status:404};
      const { pathname, searchParams } = new URL(url);
      const day = pathname.split('/').pop();
      assert.equal(searchParams.get('iso8601'), 'true');
      const iso = day.split('-').reverse().join('-');
      const timings = { Fajr: day.startsWith('19-') ? '05:53' : '05:52', Sunrise: '07:24',
        Dhuhr: '11:54', Asr: '14:06', Maghrib: '16:23', Isha: '17:49' };
      for (const key in timings) timings[key] = iso + 'T' + timings[key] + ':00+03:00';
      const data = { timings, date: { gregorian: { date: day } }, meta: { timezone: 'Europe/Moscow' } };
      return { ok: true, json: async () => ({ code: 200, data }) };
    }
  });
  vm.runInContext(script, ctx);
  ctx.select = () => ctx.fetchPrayerByCoords(43.44, 45.86, 'Тестовый город', 'Россия');
  ctx.el = element;
  ctx.offline = () => { ctx.fetch = async () => { throw Error('Offline'); }; };
  return ctx;
}

test('place time, sunrise is separate, and prayer changes at the exact minute', async () => {
  const a = app();
  await a.select();
  assert.equal(a.nextPrayerAt().remaining, '22 мин');
  assert.equal(a.nextPrayerAt().key, 'Maghrib');
  a.time = '2026-12-18T16:23:00+03:00';
  assert.equal(a.nextPrayerAt().key, 'Isha');
  a.time = '2026-12-18T06:00:00+03:00';
  assert.equal(a.nextPrayerAt().key, 'Dhuhr');
  assert.equal(a.el('sunriseTime').textContent, '07:24');
});

test('tomorrow’s Fajr, local midnight and stale offline data', async () => {
  const a = app('2026-12-18T22:00:00+03:00');
  await a.select();
  assert.equal(a.el('homeFajr').textContent, '05:53');
  assert.match(a.el('nextPrayerName').textContent,/завтра/i);
  assert.equal(a.el('fajrTime').textContent,'05:53');
  assert.match(a.el('homePrayerDate').textContent,/Завтра/);
  assert.match(a.el('locationText').textContent,/19\.12\.2026/);
  for(const key of ['Fajr','Dhuhr','Asr','Maghrib','Isha'])assert.equal(a.el('home'+key).textContent,a.el(key.toLowerCase()+'Time').textContent);
  assert.equal(a.nextPrayerAt().time, '05:53');
  a.offline();
  a.time = '2026-12-19T00:01:00+03:00';
  await a.loadSavedLocation();
  assert.equal(a.el('homeFajr').textContent, '05:53');
  a.time = '2026-12-20T00:01:00+03:00';
  await a.loadSavedLocation();
  assert.equal(a.nextPrayerAt(), null);
  assert.equal(a.el('homeFajr').textContent, '--:--');
});

test('only reuse cache for matching coordinates, calculation method and Asr school', async () => {
  const a = app();
  await a.select();
  a.offline();
  assert.equal(await a.select(), true);
  assert.equal(await a.fetchPrayerByCoords(55.7558, 37.6173, 'Москва', 'Россия'), false);
  assert.equal(a.prayerEvents().length, 0);
  a.el('asrSchoolSelect').value = '1';
  assert.equal(await a.select(), false);
  a.el('asrSchoolSelect').value = '0';
  a.el('mazhabSelect').value = '3';
  assert.equal(await a.select(), false);
});

test('a late response does not replace the new selection', async () => {
  const a = app();
  const fetch = a.fetch;
  let resume;
  a.fetch = url => new Promise(resolve => { resume = () => resolve(fetch(url)); });
  const slow = a.select();
  a.fetch = fetch;
  await a.fetchPrayerByCoords(55.7558, 37.6173, 'Москва', 'Россия');
  resume();
  await slow;
  assert.match(a.el('locationText').textContent, /^Москва/);
  assert.equal(JSON.parse(a.localStorage.getItem('prayerLocation')).city, 'Москва');
});

test('calendar boundaries and different UTC offsets use the actual instant', () => {
  const a = app();
  assert.equal(a.followingDay('31-12-2026'), '01-01-2027');
  assert.equal(a.followingDay('28-02-2028'), '29-02-2028');
  assert.equal(a.prayerDate('Asia/Tokyo', Date.parse('2026-03-08T23:00Z')), '09-03-2026');
});

test('Grozny Dhuhr uses 12:30 in the table, widget and next-prayer clock', async () => {
  const a = app('2026-12-18T12:00:00+03:00');
  const select = () => a.fetchPrayerByCoords(43.318, 45.698, 'Грозный', 'Россия');
  await select();
  assert.equal(a.el('dhuhrTime').textContent, '12:30');
  assert.equal(a.el('homeDhuhr').textContent, '12:30');
  assert.equal(a.nextPrayerAt().time, '12:30');
  assert.match(a.el('locationText').textContent, /Зухр по ДУМ ЧР/);
  assert.equal(a.el('asrTime').textContent, '14:06');
  a.time = '2026-12-18T12:30:00+03:00';
  assert.equal(a.nextPrayerAt().key, 'Asr');
  a.offline();
  a.time = '2026-12-19T12:00:00+03:00';
  await select();
  assert.equal(a.el('dhuhrTime').textContent, '12:30');
});

test('other places and explicitly chosen calculation methods are not modified', async () => {
  const a = app();
  await a.fetchPrayerByCoords(44.87, 40.12, 'Грозный', 'Россия');
  assert.equal(a.el('dhuhrTime').textContent, '11:54');
  a.el('mazhabSelect').value = '3';
  await a.fetchPrayerByCoords(43.318, 45.698, 'Grozny', 'Russia');
  assert.equal(a.el('dhuhrTime').textContent, '11:54');
});

test('the Chechen timetable applies to Beno-Yurt, but not neighboring regions', async () => {
  const a = app('2026-12-18T12:00:00+03:00');
  const b = [43.60, 45.43, 'Бено-Юрт', 'Россия', false];
  await a.fetchPrayerByCoords(...b, 'RU-CE');
  assert.equal(a.el('dhuhrTime').textContent, '12:30');
  assert.equal(a.nextPrayerAt().time, '12:30');
  assert.equal(a.el('asrTime').textContent, '14:06');
  await a.fetchPrayerByCoords(43.16, 44.82, 'Назрань', 'Россия', false, 'RU-IN');
  assert.equal(a.el('dhuhrTime').textContent, '11:54');
  a.el('mazhabSelect').value = '3';
  await a.fetchPrayerByCoords(...b, 'RU-CE');
  assert.equal(a.el('dhuhrTime').textContent, '11:54');
});

test('older saved places get region via local public city catalogue', async () => {
  const a = app('2026-12-18T12:00:00+03:00');
  a.localStorage.setItem('prayerLocation', JSON.stringify({
    lat: 43.69305, lng: 45.05025, city: 'Бено-Юрт', country: 'Россия', method: '14', school: '0'
  }));
  const fetch = a.fetch;
  a.fetch = async url => url.includes('/prayer-cities-compact/')
    ? {ok:true,json:async()=>[['577485','Бено-Юрт','RU',43.69305,45.05025,'RU-CE',5642,['Benoy-Yurt','Бено-Юрт'],'12']]}
    : fetch(url);
  await a.loadSavedLocation();
  assert.equal(a.el('dhuhrTime').textContent, '12:30');
  assert.equal(JSON.parse(a.localStorage.getItem('prayerLocation')).regionCode, 'RU-CE');
});

test('local city calendar overrides every time and uses tomorrow Fajr after Isha', async () => {
  const a = app('2026-12-18T21:00:00+03:00');
  let hits = 0;
  a.fetch = async url => {
    assert.match(url, /^https:\/\/assolat\.ru\/api\/namaz\/2026\/12\?city=grozny$/);
    hits++;
    return {ok: true, json: async () => ({ city: 'grozny', year: 2026, month: 12, data: [
      {date:'2026-12-18', fajr:'06:03', sunrise:'07:22', dhuhr:'12:30', asr:'14:24', maghrib:'16:25', isha:'17:54'},
      {date:'2026-12-19', fajr:'06:03', sunrise:'07:23', dhuhr:'12:30', asr:'14:23', maghrib:'16:26', isha:'17:55'}
    ] })};
  };
  await a.fetchPrayerByCoords(43.318, 45.698, 'Грозный', 'Россия', false, 'RU-CE');
  assert.equal(hits, 1);
  assert.equal(a.el('homeFajr').textContent, '06:03');
  assert.equal(a.el('sunriseTime').textContent, '07:23');
  assert.equal(a.el('homeAsr').textContent, '14:23');
  assert.equal(a.el('homeMaghrib').textContent, '16:26');
  assert.equal(a.el('homeIsha').textContent, '17:55');
  assert.equal(a.el('asrTime').textContent,'14:23');
  assert.equal(a.el('maghribTime').textContent,'16:26');
  assert.equal(a.el('ishaTime').textContent,'17:55');
  assert.equal(a.el('sunriseTime').textContent,'07:23');
  assert.match(a.el('locationText').textContent, /Расписание ДУМ ЧР/);
  assert.equal(a.nextPrayerAt().key, 'Fajr');
  assert.equal(a.nextPrayerAt().time, '06:03');
  assert.equal(a.nextPrayerAt().at, Date.parse('2026-12-19T06:03:00+03:00'));
});

test('wrong city and invalid calendar rows are not presented as local data', async () => {
  const a = app();
  const fallback = a.fetch;
  a.fetch = async url => url.startsWith('https://assolat.ru/')
    ? {ok:true,json:async()=>({city:'shali',year:2026,month:12,data:[{date:'2026-12-18',fajr:'17:00',sunrise:'02:00',dhuhr:'12:30',asr:'14:24',maghrib:'16:25',isha:'17:54'}]})}
    : fallback(url);
  await a.fetchPrayerByCoords(43.318, 45.698, 'Грозный', 'Россия', false, 'RU-CE');
  assert.equal(a.el('fajrTime').textContent, '05:52');
  assert.match(a.el('locationText').textContent, /остальные по расчёту ДУМ РФ/);
});

test('visual context uses the actual selected coordinates and timezone without scheduling side effects', async () => {
  const a = app('2026-12-18T12:00:00+03:00');
  assert.equal(a.window.kunPrayerVisualContext(), null);
  await a.fetchPrayerByCoords('43.3180','45.6980','Грозный','Россия');
  const before = a.nextPrayerAt().time;
  const visual = a.window.kunPrayerVisualContext();
  assert.equal(visual.lat, 43.318);
  assert.equal(visual.lng, 45.698);
  assert.equal(visual.tz, 'Europe/Moscow');
  visual.lat = 12;
  assert.equal(a.window.kunPrayerVisualContext().lat, 43.318);
  assert.equal(a.nextPrayerAt().time, before);
  assert.equal(a.el('homeDhuhr').textContent, '12:30');
});
test('Beno-Yurt calculation uses fixed verified public village point for the same wallet sunset, while official push cities stay unchanged',async()=>{
 const a=app(),seen=[],original=a.fetch;a.fetch=async url=>{seen.push(url);return original(url)};
 await a.fetchPrayerByCoords(43.69,45.06,'Бено-Юрт','Россия',false,'RU-CE');
 assert.equal(a.window.kunFastingCalendarCity(),'beno_yurt');assert.equal(a.window.kunPrayerPushCity(),null);
 const u=new URL(seen.find(x=>x.startsWith('https://api.aladhan.com/')));assert.equal(u.searchParams.get('latitude'),'43.688387');assert.equal(u.searchParams.get('longitude'),'45.051949');assert.equal(u.searchParams.get('timezonestring'),'Europe/Moscow');
 await a.fetchPrayerByCoords(43.69,45.06,'Бено-Юрт','Россия',false,'OTHER');assert.equal(a.window.kunFastingCalendarCity(),null);
});

 test('both tables switch exactly at Isha, while scheduler and today context remain unchanged',async()=>{const a=app('2026-12-18T17:48:59+03:00');await a.select();assert.equal(a.el('homeFajr').textContent,'05:52');assert.equal(a.el('fajrTime').textContent,'05:52');a.time='2026-12-18T17:49:00+03:00';await a.loadSavedLocation();assert.equal(a.el('homeFajr').textContent,'05:53');assert.equal(a.el('fajrTime').textContent,'05:53');assert.equal(a.nextPrayerAt().time,'05:53');const snap=a.window.KunPrayerScheduleUI.snapshot();assert.equal(snap.timings.Fajr,'05:52');assert.equal(snap.display.timings.Fajr,'05:53');assert.equal(snap.display.source.date,'2026-12-19');a.time='2026-12-19T00:00:00+03:00';await a.loadSavedLocation();assert.match(a.el('homePrayerDate').textContent,/Сегодня/);assert.equal(a.el('fajrTime').textContent,a.el('homeFajr').textContent);});
