/* Азан: выбор записи и автоматическое воспроизведение в момент намаза (пока приложение открыто).
   Файлы лежат в папке azan/. Чтобы добавить запись — положить файл azan/azan-N.m4a и дописать её в AZAN_LIST. */
(function () {
  const AZAN_LIST = [
    { id: 'azan-1', name: 'Пение птиц' },
    { id: 'azan-6', name: 'Медина · Мечеть Пророка ﷺ' }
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
  const choice = () => { try { const saved=localStorage.getItem(KEY)||'none';return AZAN_LIST.some(a=>a.id===saved)?saved:'none'; } catch (e) { return 'none'; } };

  AZAN_LIST.forEach(a => { const o = document.createElement('option'); o.value = a.id; o.textContent = a.name; sel.appendChild(o); });
  sel.value = choice();
  try { const saved=localStorage.getItem(KEY);if(saved&&saved!=='none'&&sel.value==='none'){localStorage.setItem(KEY,'none');say('Ранее выбранная запись больше недоступна. Выберите новый звук.');} } catch(e) {}

  function stop() { if (audio) { try { audio.pause(); } catch (e) {} audio = null; } if (stopBtn) stopBtn.hidden = true; }

  function play(id) {
    stop();
    if (!AZAN_LIST.some(a => a.id === id)) return;
    const playing=audio=new Audio('azan/' + id + '.m4a');
    // A previous element may settle its play() promise or emit an event after
    // a rapid switch or Stop. It must not change the replacement's controls.
    playing.addEventListener('ended', () => {if(audio===playing)stop();});
    playing.addEventListener('error', () => {if(audio!==playing)return;say('Не удалось загрузить запись. Проверьте интернет.');stop();});
    playing.play().then(() => {if(audio!==playing)return;if(stopBtn)stopBtn.hidden=false;say('');})
      .catch(() => {if(audio!==playing)return;say('Браузер не дал включить звук сам. Нажмите «Прослушать» — после этого азан будет звучать вовремя.');stop();});
  }

  sel.addEventListener('change', () => {
    stop();
    if(sel.value!=='none'&&!AZAN_LIST.some(a=>a.id===sel.value))sel.value='none';
    try { localStorage.setItem(KEY, sel.value); } catch (e) {}
    say(sel.value === 'none' ? 'Азан выключен.' : 'Азан будет звучать в начало каждого намаза, если уведомления включены.');
  });
  testBtn && testBtn.addEventListener('click', () => { const id = sel.value; if (id === 'none') { say('Сначала выберите запись.'); return; } play(id); });
  stopBtn && stopBtn.addEventListener('click', stop);

  // Проверка раз в 5 секунд: наступило ли время намаза (в часовом поясе выбранного места)
  setInterval(() => {
    if (window.kunAndroid || choice() === 'none') return;
    const now = Date.now();
    const event = prayerEvents().find(p => now >= p.at && now < p.at + 60000);
    if (event && remember(event)) play(choice());
  }, 5000);
})();
