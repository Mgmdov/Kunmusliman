/* Азан: выбор записи и автоматическое воспроизведение в момент намаза (пока приложение открыто).
   Файлы лежат в папке azan/. Чтобы добавить запись — положить файл azan/azan-N.m4a и дописать её в AZAN_LIST. */
(function () {
  const AZAN_LIST = [
    { id: 'azan-1', name: 'Азан 1' },
    { id: 'azan-2', name: 'Азан 2' },
    { id: 'azan-3', name: 'Азан 3' },
    { id: 'azan-4', name: 'Азан 4' },
    { id: 'azan-5', name: 'Азан 5' }
  ];
  const KEY = 'azan_choice_v1';
  const sel = document.getElementById('azanSelect');
  const testBtn = document.getElementById('azanTestBtn');
  const stopBtn = document.getElementById('azanStopBtn');
  const hint = document.getElementById('azanHint');
  if (!sel) return;

  let audio = null;
  // No coordinate or profile data. Retain the last 64 distinct prayer instants,
  // so reloads, time-zone changes and clock rewinds cannot replay the same event.
  const PLAYED_KEY='azan_played_v2', LIMIT=64;
  const validEvent=id=>typeof id==='string'&&/^(Fajr|Dhuhr|Asr|Maghrib|Isha):[0-9]{1,16}$/.test(id)&&Number.isSafeInteger(Number(id.split(':')[1]));
  let played=[];
  function readPlayed(){
    try{const r=JSON.parse(localStorage.getItem(PLAYED_KEY)||'null');if(r?.version===2&&Array.isArray(r.events))return r.events.filter(validEvent).slice(-LIMIT);}catch(e){}
    return [];
  }
  function remember(event){
    if(!event||!Number.isSafeInteger(event.at)||event.at<0)return false;
    const id=event.key+':'+event.at;
    if(!validEvent(id))return false;
    played=Array.from(new Set([...played,...readPlayed()])).slice(-LIMIT);
    if(played.includes(id))return false;
    played.push(id);played=played.slice(-LIMIT);
    try{localStorage.setItem(PLAYED_KEY,JSON.stringify({version:2,events:played}));}catch(e){}
    return true;
  }
  const say = t => { if (hint) hint.textContent = t || ''; };
  const choice = () => { try { return localStorage.getItem(KEY) || 'none'; } catch (e) { return 'none'; } };

  AZAN_LIST.forEach(a => { const o = document.createElement('option'); o.value = a.id; o.textContent = a.name; sel.appendChild(o); });
  sel.value = AZAN_LIST.some(a => a.id === choice()) ? choice() : 'none';

  function stop() { if (audio) { try { audio.pause(); } catch (e) {} audio = null; } if (stopBtn) stopBtn.hidden = true; }

  function play(id) {
    stop();
    if (!AZAN_LIST.some(a => a.id === id)) return;
    audio = new Audio('azan/' + id + '.m4a');
    audio.addEventListener('ended', stop);
    audio.addEventListener('error', () => { say('Не удалось загрузить запись. Проверьте интернет.'); stop(); });
    audio.play().then(() => { if (stopBtn) stopBtn.hidden = false; say(''); })
      .catch(() => { say('Браузер не дал включить звук сам. Нажмите «Прослушать» — после этого азан будет звучать вовремя.'); stop(); });
  }

  sel.addEventListener('change', () => {
    try { localStorage.setItem(KEY, sel.value); } catch (e) {}
    say(sel.value === 'none' ? 'Азан выключен.' : 'Азан будет звучать в начало каждого намаза, если уведомления включены.');
  });
  testBtn && testBtn.addEventListener('click', () => { const id = choice() !== 'none' ? choice() : sel.value; if (id === 'none') { say('Сначала выберите запись.'); return; } play(id); });
  stopBtn && stopBtn.addEventListener('click', stop);

  // Проверка раз в 5 секунд: наступило ли время намаза (в часовом поясе выбранного места)
  setInterval(() => {
    if (window.kunAndroid || choice() === 'none') return;
    const now = Date.now();
    const event = prayerEvents().find(p => now >= p.at && now < p.at + 60000);
    if (event && remember(event)) play(choice());
  }, 5000);
})();
