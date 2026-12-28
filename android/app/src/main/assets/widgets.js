/* Included only by the two native shells. The page never writes native reward state. */
(() => {
  'use strict';
  if (window !== window.top || location.origin !== 'https://mgmdov.github.io' ||
      !location.pathname.startsWith('/Kunmusliman/') || window.KunWidgets) return;
  const ios = window.webkit?.messageHandlers?.kunNative;
  const android = window.kunAndroid;
  if (!ios && !android) return;
  const send = value => ios ? ios.postMessage(value) : android.postMessage(JSON.stringify(value));
  const day = () => {
    const d = new Date();
    return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
  };
  const n = (v, max=9999999) => Number.isSafeInteger(v) && v >= 0 && v <= max ? v : 0;
  let key='', prefs, last='', pending='', extras=null, panel, timer, inactive=false;
  const randomToken = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2,'0')).join('');
  const profile = () => {
    if (window.kunDeletingAccount || window.kunManagedDeletionActive || !window.userData) return '';
    const uid = window._currentUser?.uid;
    const ready = window.__kunEntryReady === true && window.__kunEntryUid === uid;
    const managed = uid && window.kunManagedReadAllowed?.() === true;
    if (!ready && !managed) return '';
    if (!uid && !(typeof offlineGuest !== 'undefined' && offlineGuest)) return '';
    return 'kun.widgets.1.' + (uid || 'guest');
  };
  const arr = x => Array.isArray(x) ? x : [];
  function catalog() {
    const p = window.userData;
    const owned = new Set([...arr(p.unlockedCards), ...arr(p.jumaCards).map(c=>c?.id||c), ...Object.keys(p.chestCards||{})]);
    const cards = new Map();
    for (const c of [...arr(window.ALL_COLLECTION_CARDS), ...arr(window.NAMES_CARDS), ...arr(window.CHEST_CARDS)]) {
      if (!c || !owned.has(c.id) || !/^[a-zA-Z0-9_]{1,60}$/.test(c.id) || c.secret ||
          c.id==='p24' || c.id==='prophet_story' || c.id.startsWith('ee_') ||
          window.KUN_COLLECTION_ILLUSTRATIONS?.[c.id] !== 'visible/'+c.id+'.webp') continue;
      const name = String(c.name||c.title||'').replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,70);
      if (name) cards.set(c.id, {id:c.id,name,rarity:['legendary','rare','mythic','epic'].includes(c.rarity)?c.rarity:'common'});
    }
    return cards;
  }
  function load(k) {
    let v;
    try { v = JSON.parse(localStorage.getItem(k)); } catch {}
    prefs = {scope:/^[a-f0-9]{32}$/.test(v?.scope||'')?v.scope:randomToken(),
      zGoal:n(v?.zGoal,9999)||33, sGoal:n(v?.sGoal,9999)||100,
      selected: Array.isArray(v?.selected) ? [...new Set(v.selected)].slice(0,3) : null};
    key=k;
    try { localStorage.setItem(key,JSON.stringify(prefs)); } catch {}
  }
  function snapshot() {
    const p=window.userData,today=day(),d=p.walletVersion===3?p.walletDhikrState:p.treasureVault;
    const all=catalog();
    const ids=prefs.selected===null?[...all.keys()].slice(0,3):prefs.selected;
    return {scope:prefs.scope,day:today,zGoal:prefs.zGoal,sGoal:prefs.sGoal,
      zikr:d?.day===today?n(d.dailyZikr):0,
      salawat:p.lastSalawatDate===today?n(p.dailySalawat):0,
      cards:ids.map(id=>all.get(id)).filter(Boolean)};
  }
  function closePanel() { if (panel) { panel.remove(); panel=null; } }
  function clear() {
    closePanel();
    if (key || !inactive) send({kind:'widgetsClear'});
    last=key=''; prefs=extras=null; inactive=true;
  }
  function publish() {
    const k=profile();
    if (!k) {
      // Avoid erasing a valid cached profile while the sign-in flow is loading.
      if (key || window.kunDeletingAccount || window.kunManagedDeletionActive) clear();
      return;
    }
    if (k!==key) { closePanel(); extras=null; load(k); last=''; }
    inactive=false;
    const snap=snapshot(), value=JSON.stringify(snap);
    if (last!==value) { last=value; send({kind:'widgets',snapshot:snap}); }
    if (pending) { const go=pending; pending=''; route(go); }
  }
  function schedule() { clearTimeout(timer); timer=setTimeout(publish,160); }
  function receive(x) {
    if (x?.scope!==prefs?.scope || x?.day!==day()) return;
    extras={scope:x.scope, day:x.day, zikr:n(x.zikr),salawat:n(x.salawat)};
    if(panel) panel.updateTotals();
  }
  function route(which) {
    if(!['settings','prayer','collection','zikr','salawat'].includes(which))return;
    if(!profile()){pending=which;return;}
    publish();
    if (which==='prayer') { window.openModule?.('prayer'); return; }
    showPanel(which);
  }
  function showPanel(which) {
    closePanel();
    const dialog=document.createElement('dialog');
    dialog.setAttribute('aria-label','Виджеты KunMusliman');
    dialog.style.cssText='padding:0;margin:auto;max-width:440px;width:94vw;border:1px solid #88888845;border-radius:26px;background:#161618;color:#f8f8fb;max-height:88dvh;box-shadow:0 12px 45px #0006;color-scheme:dark;overflow:hidden';
    const dayTheme=document.documentElement.classList.contains('km-day')||document.body.classList.contains('theme-light');
    if(dayTheme){dialog.style.background='#fff';dialog.style.color='#19191b';dialog.style.colorScheme='light';}
    const mount=document.createElement('div');dialog.append(mount);
    const shadow=mount.attachShadow({mode:'open'});
    shadow.innerHTML=`
    <style>
    *{box-sizing:border-box}main{font:15px/1.35 -apple-system,BlinkMacSystemFont,Roboto,Arial,sans-serif;color:#f8f6e8}
    header,footer,.line{display:flex;align-items:center;justify-content:space-between;gap:12px}
    header{padding:18px 20px 10px}h2,h3,p{margin:0}h2{font-size:23px;letter-spacing:-.6px}h3{font-size:17px}
    button,input{font:inherit;color:inherit;border:0;border-radius:13px;background:#ffffff11;min-height:44px;padding:10px 12px}
    button{cursor:pointer}button:focus-visible,input:focus-visible{outline:2px solid #ffe6a1}
    .scroll{overflow:auto;max-height:calc(87dvh - 144px);padding:4px 20px 18px;overscroll-behavior:contain}
    small,p{color:#bbd1c8;font-size:13px}p{margin-top:5px}.line{margin:10px 0}
    label{display:flex;align-items:center;gap:10px;font-weight:600}label input{width:80px;text-align:center;border:1px solid #629584}
    .goals{padding-bottom:12px;border-bottom:1px solid #ffffff20;margin-bottom:15px}
    .cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin:12px 0}
    .card{padding:0;position:relative;overflow:hidden;border:2px solid transparent;aspect-ratio:3/4;background:#123d32}
    .card[aria-pressed=true]{border-color:#f6cb75}.card img{width:100%;height:100%;object-fit:cover}
    .card span{position:absolute;inset:auto 0 0;background:linear-gradient(transparent,#021914ee 50%);padding:24px 4px 7px;font:600 13px/1.1 Georgia,serif;overflow-wrap:anywhere}
    .card b{position:absolute;top:5px;right:5px;border-radius:24px;padding:3px 8px;color:#052c25;background:#f7d185}
    footer{padding:10px 18px 16px}.ok{background:#ffde95;color:#102e24;flex:1;font-weight:700}
    .sub{font-size:13px;padding:8px;color:#ffdd9e}#find{width:100%;margin-top:10px}#msg{color:#ffe0a2}
    </style>
    <main><header><h2>Виджеты</h2><button id="close" aria-label="Закрыть">✕</button></header>
    <section class="scroll"><div class="goals"><h3>Цели на день</h3>
    <label class="line">Зикр <small id="z"></small><input type="number" id="zGoal" min="1" max="9999" inputmode="numeric"></label>
    <label class="line">Салават <small id="s"></small><input type="number" id="sGoal" min="1" max="9999" inputmode="numeric"></label>
    <p>В итог входят повторы из приложения и нажатия «+» на виджетах. Нажатия на виджетах хранятся на телефоне и не дают наград. Новый день начинается в полночь.</p></div>
    <div class="line" id="title"><h3>Мои карточки</h3><span id="amount"></span></div>
    <p>Выбери до трёх открытых карт. Первая появится в маленьком виджете. Чтобы скрыть все, сними выбор.</p>
    <input id="find" type="search" placeholder="Поиск по названию" aria-label="Найти открытую карту">
    <p role="status" id="msg"></p><div class="cards"></div>
    <div class="line"><button class="sub" id="collection">Открыть коллекцию</button><button class="sub" id="prayer">Время намазов</button></div>
    </section><footer><button id="cancel">Отмена</button><button class="ok" id="save">Сохранить</button></footer></main>`;
    const style=document.createElement('style');
    style.textContent='main{color:inherit}p,small{color:'+(dayTheme?'#626269':'#bcbcc5')+'}.ok{background:'+(dayTheme?'#151517':'#fff')+';color:'+(dayTheme?'#fff':'#111')+'}.sub,#msg{color:inherit}button,input{background:#8c8c9221}label input{border-color:#8884}.goals{border-color:#8884}.card span{color:white;background:linear-gradient(transparent,#000c 65%)}.card[aria-pressed=true]{border-color:'+(dayTheme?'#171719':'#fff')+'}.card b{background:#fff;color:#111}';
    shadow.append(style);
    panel=dialog;
    const $=s=>shadow.querySelector(s), snap=snapshot(), all=catalog(), selected=snap.cards.map(c=>c.id);
    const scope=snap.scope;
    for(const k of ['zGoal','sGoal']) $('#'+k).value=prefs[k];
    dialog.updateTotals=()=>{
      if (!profile() || scope!==prefs?.scope) return;
      const a=snapshot(), b=extras?.day===a.day?extras:{};
      $('#z').textContent='Сегодня '+(a.zikr+n(b.zikr));$('#s').textContent='Сегодня '+(a.salawat+n(b.salawat));
    };
    dialog.updateTotals();
    const msg=t=>$('#msg').textContent=t;
    function refresh(){
      $('#amount').textContent=selected.length+' / 3';
      shadow.querySelectorAll('.card').forEach(button=>{
        const i=selected.indexOf(button.dataset.id);
        button.setAttribute('aria-pressed',String(i!==-1));
        const flag=button.querySelector('b'); flag.textContent=i+1;flag.hidden=i<0;
      });
    }
    function list(){
      const q=$('#find').value.trim().toLowerCase(), grid=$('.cards');
      grid.replaceChildren();
      for (const c of [...all.values()].sort((a,b)=>Number(selected.includes(b.id))-Number(selected.includes(a.id)))) {
        if(!c.name.toLowerCase().includes(q))continue;
        const b=document.createElement('button'), im=new Image(), label=document.createElement('span'), flag=document.createElement('b');
        b.className='card';b.dataset.id=c.id;im.alt='';im.loading='lazy';im.src='./images/collection-illustrations/visible/'+c.id+'.webp';
        label.textContent=c.name;b.append(im,label,flag);
        b.onclick=()=>{const i=selected.indexOf(c.id);if(i!==-1)selected.splice(i,1);else if(selected.length<3)selected.push(c.id);else{msg('Сначала сними выбор с одной из трёх карт.');return;}msg('');refresh();};
        grid.append(b);
      }
      msg(!all.size?'Здесь появятся открытые карточки с иллюстрациями.':!grid.children.length?'Нет совпадений.':'');refresh();
    }
    list();$('#find').oninput=list;
    $('#close').onclick=$('#cancel').onclick=closePanel; dialog.oncancel=closePanel;
    for(const k of ['prayer','collection'])$('#'+k).onclick=()=>{closePanel();window.openModule?.(k);};
    $('#save').onclick=()=>{
      if(key!==profile()||prefs?.scope!==scope){closePanel();publish();return;}
      const zGoal=n(Number($('#zGoal').value),9999), sGoal=n(Number($('#sGoal').value),9999);
      if(!zGoal||!sGoal){msg('Цель должна быть целым числом от 1 до 9999.');$('#msg').scrollIntoView();return;}
      const next={scope,zGoal,sGoal,selected};
      try{localStorage.setItem(key,JSON.stringify(next));}catch{msg('Не удалось сохранить выбор на телефоне.');return;}
      prefs=next;closePanel();publish();
    };
    document.body.append(dialog);
    if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');
    if(which==='collection')$('#title').scrollIntoView({block:'start'});
    send({kind:'widgetRead'});
  }
  window.KunWidgets=Object.freeze({route,receive,publish});
  for (const name of ['kun:entry-ready','kun:managed-read-ready','pageshow','focus']) window.addEventListener(name,publish);
  document.addEventListener('visibilitychange',publish);
  document.addEventListener('click',schedule,true);
  window.addEventListener('pagehide',()=>{ if(key&&!profile())clear(); });
  try {
    window.firebase?.auth?.().onAuthStateChanged(u=>{
      // A returning offline guest first receives null while the web app restores its backup.
      let restoring=false;
      try { restoring=!key && localStorage.getItem('kunmusliman_entry_choice_v1')==='guest'; } catch {}
      if(!u && !profile() && !restoring)clear();else schedule();
    });
  } catch {}
  // Catch a day rollover or an async profile refresh; do no work while backgrounded.
  setInterval(()=>{if(!document.hidden)publish();},5000);
  publish();
})();
