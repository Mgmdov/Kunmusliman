/* One set of real navigation buttons. Only the clipped optical layer moves. */
(function () {
  'use strict';
  const dock = document.getElementById('kunDock');
  if (!dock) return;
  const rail = dock.querySelector('.kd-track');
  const tabs = Array.from(rail.querySelectorAll('button[data-tab]'));
  const lens = rail.querySelector('.kd-lens');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const glass = () => root.dataset.kunGlass !== 'off';
  const mirrors = tabs.map(button => {
    const mirror = document.createElement('div');
    mirror.className = 'kd-mirror';
    for (const child of button.children) mirror.append(child.cloneNode(true));
    lens.append(mirror);
    return mirror;
  });
  const selected = () => Math.max(0, tabs.findIndex(tab => tab.classList.contains('active')));
  let centers = [], width, left, height, top;
  let drag = null, position = 0, speed = 0, target = 0, frame = 0, last = 0;
  let suppressClick = false;
  function stop() {
    cancelAnimationFrame(frame);
    frame = speed = 0;
  }
  function nearest(x) {
    return centers.reduce((best,c,i) => Math.abs(c-x) < Math.abs(centers[best]-x) ? i : best, 0);
  }
  function paint(x, stretch, lift) {
    position = x;
    // Keep the lens inside the dock at both ends, including spring overshoot.
    const inset = Math.min(x - Math.min(...centers), Math.max(...centers) - x);
    const w = width + Math.max(0, Math.min(width*stretch, 6 + 2*inset));
    lens.style.width = w + 'px';
    lens.style.transform = 'translate3d(' + (x-w/2) + 'px,-50%,0) scaleY(' + (1+lift) + ')';
    const current = nearest(x);
    for (let i=0; i<tabs.length; i++) {
      const offset = centers[i] - x;
      const edge = Math.min(1, Math.abs(offset)/w);
      // The centre enlarges, while objects at the perimeter twist away.
      const bend = reduce.matches ? 0 : -Math.sign(offset) * edge * 47;
      const zoom = reduce.matches ? 1 : 1.055 + lift*.37;
      mirrors[i].style.transform = 'translate3d('+(w/2 + offset*zoom - width/2)+'px,-50%,0) perspective(100px) rotateY('+bend+'deg) scale('+zoom+','+(zoom/(1+lift))+')';
      tabs[i].classList.toggle('kd-near', current === i);
    }
  }
  function spring(now) {
    const dt = Math.min(.025, Math.max(.001, (now-last)/1000));
    last = now;
    speed += ((target-position)*550 - speed*32)*dt;
    const next = position + speed*dt;
    if (Math.abs(next-target)<.15 && Math.abs(speed)<3) {
      paint(target,0,0);
      frame = speed = 0;
      return;
    }
    const stretch = Math.min(.31, Math.abs(speed)/(width*60));
    paint(next, stretch, stretch*.45);
    frame = requestAnimationFrame(spring);
  }
  function settle(index, instant=false) {
    target = centers[index];
    if (instant || reduce.matches || !glass()) {
      stop();
      paint(target,0,0);
    } else if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(spring);
    }
  }
  function sync(instant=false) {
    tabs.forEach(tab => {
      if (tab.classList.contains('active')) tab.setAttribute('aria-current','page');
      else tab.removeAttribute('aria-current');
    });
    if (!drag) settle(selected(),instant);
  }
  function measure() {
    const box = rail.getBoundingClientRect();
    if (!box.width) return;
    left = box.left; top = box.top; height = box.height;
    centers = tabs.map(tab => {
      const r = tab.getBoundingClientRect();
      return r.left-left + r.width/2;
    });
    width = tabs[0].getBoundingClientRect().width;
    lens.style.setProperty('--kd-unit', width+'px');
    sync(true);
  }
  function reset() {
    if (drag) suppressClick = true;
    drag = null;
    rail.classList.remove('kd-held');
    sync();
  }
  function within(x,y) {
    return y >= top-30 && y <= top+height+30 && x >= 0 && x <= Math.max(...centers)+width/2+6;
  }
  function follow(e) {
    const x = e.clientX-left;
    const min = Math.min(...centers), max = Math.max(...centers);
    const pin = Math.min(max,Math.max(min,x));
    const stretch = reduce.matches ? 0 : Math.min(.38, .13+Math.abs(pin-position)*.008);
    paint(pin,stretch,reduce.matches ? 0 : .29);
  }
  rail.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || drag) return;
    suppressClick = false;
    const button = e.target.closest('.tab-item');
    if (!button) return;
    stop();
    drag = {id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
    if (e.isTrusted) button.setPointerCapture?.(e.pointerId);
    rail.classList.add('kd-held');
    settle(tabs.indexOf(button));
  });
  rail.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    if (!drag.moved && Math.hypot(e.clientX-drag.x, e.clientY-drag.y)<5) return;
    drag.moved = true;
    stop();
    follow(e);
  });
  rail.addEventListener('pointerup', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const x = e.clientX-left;
    drag = null;
    rail.classList.remove('kd-held');
    // A captured gesture may be followed by a browser click on the starting
    // tab. Commit once on release and keep keyboard / assistive clicks native.
    suppressClick = true;
    if (within(x,e.clientY)) tabs[nearest(x)].click();
    sync();
  });
  for (const type of ['pointercancel','lostpointercapture']) {
    rail.addEventListener(type, e => { if (drag?.id === e.pointerId) reset(); });
  }
  rail.addEventListener('click', e => {
    if (suppressClick && e.detail !== 0) {
      suppressClick = false;
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },true);
  rail.addEventListener('keydown', e => {
    const button = e.target.closest('.tab-item');
    if (!button || !['ArrowRight','ArrowLeft','Home','End'].includes(e.key)) return;
    const step = (e.key === 'ArrowRight' ? 1 : -1) * (centers[0]<centers[1] ? 1 : -1);
    const i = e.key==='Home' ? 0 : e.key==='End' ? tabs.length-1 :
      (tabs.indexOf(button)+step+tabs.length)%tabs.length;
    e.preventDefault();
    tabs[i].focus({preventScroll:true});
    tabs[i].click();
  });
  // Follow normal navigation, Back, settings, and translated labels.
  const watcher = new MutationObserver(records => {
    if (records.some(r => r.type !== 'attributes')) {
      mirrors.forEach((mirror,i) => {
        mirror.querySelector('.tab-label').textContent = tabs[i].querySelector('.tab-label').textContent;
      });
    }
    if (records.some(r => r.type==='attributes' &&
        (r.oldValue || '').split(/\s+/).includes('active') !== r.target.classList.contains('active'))) sync();
  });
  tabs.forEach(tab => {
    watcher.observe(tab,{attributes:true,attributeFilter:['class'],attributeOldValue:true});
    watcher.observe(tab.querySelector('.tab-label'),{characterData:true,childList:true,subtree:true});
  });
  new MutationObserver(() => {reset();measure();}).observe(root,{attributes:true,attributeFilter:['dir','data-kun-glass']});
  if (window.ResizeObserver) new ResizeObserver(measure).observe(rail);
  window.addEventListener('resize',()=>{reset();measure();});
  window.addEventListener('blur',reset);
  document.addEventListener('visibilitychange',reset);
  reduce.addEventListener?.('change',()=>sync(true));
  measure();
  dock.classList.add('kd-ready');

  const dialog = document.getElementById('kunDockSearch');
  const search = dock.querySelector('.kd-search');
  const input = dialog.querySelector('input');
  const results = dialog.querySelector('.kd-results');
  const empty = dialog.querySelector('.kd-empty');
  const normalize = s => s.toLowerCase().replace(/ё/g,'е').trim();
  const hints = {
    'hub-quran':'суры чтение коран quran',prayer:'время намаза расписание молитва азан',
    'prophet-story':'сира история пророка',faith:'ислам иман столпы',zikr:'зикры салават',
    tasbih:'четки счётчик',azkar:'утренние вечерние азкары',juma:'пятница джума',
    'hub-rewards':'сундуки колесо фатх',settings:'оформление тема язык профиль',
    'hub-progress':'рейтинг прогресс',khatm:'хатм страницы'
  };
  const sections = ['home',...document.querySelectorAll('.module-screen[id^="module-"]')].map(
    el => typeof el==='string' ? el : el.id.slice(7)
  );
  function filter() {
    const terms = normalize(input.value).split(/\s+/);
    const fragment = document.createDocumentFragment();
    for (const id of sections) {
      const original = id==='home' ? 'Главная' : moduleTitle(id);
      const label = window.kunT?.(original) || original;
      const source = normalize([label,original,hints[id] || ''].join(' '));
      if (!terms.every(term => source.includes(term))) continue;
      const result = document.createElement('button');
      result.type = 'button';
      result.dataset.section = id;
      result.textContent = label;
      result.append(dialog.querySelector('template').content.cloneNode(true));
      fragment.append(result);
    }
    results.replaceChildren(fragment);
    results.scrollTop = 0;
    empty.hidden = !!results.childElementCount;
  }
  search.addEventListener('click', () => {
    input.value = '';
    input.placeholder = window.kunT?.('Название раздела') || 'Название раздела';
    filter();
    dialog.showModal();
    input.focus();
  });
  dialog.querySelector('.kd-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click', e => {
    if (e.target===dialog) {
      const r = dialog.getBoundingClientRect();
      if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close();
      return;
    }
    const result = e.target.closest('[data-section]');
    if (!result) return;
    dialog.close();
    const id = result.dataset.section;
    if (id==='home') goHome(); else openModule(id);
  });
  input.addEventListener('input',filter);
  input.addEventListener('keydown',e => {
    if (e.key==='Enter' && !e.isComposing) {
      e.preventDefault();
      results.firstElementChild?.click();
    }
  });
})();
