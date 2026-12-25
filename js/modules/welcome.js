/* Kunmusliman — первое знакомство и повторное обучение из настроек. */
(function(){
  const KEY = 'kunmusliman_onboarding_v1';
  const slides = [
    {art:'quran',title:'Коран и ежедневные практики',text:'На главной странице — ближайший намаз, чтение Корана и Хатм, зикр и салават, пост и Джума. Время намаза открывается по виджету, а тасбих — кнопкой «Счётчик» рядом с режимами раздела зикра. Азкары всегда доступны в нижней панели.'},
    {art:'x-achievements-hero',title:'Ваш личный прогресс',text:'В «Мой прогресс» хранится уровень, достигнутые этапы, статистика и Армия. XP и звёзды — только игровые показатели приложения; они не измеряют веру, искренность или ценность поклонения. Коллекционные карточки находятся в нижней вкладке «Коллекция».'},
    {art:'x-treasury-hero',title:'Награды и сокровищница',text:'Задания дня и недели помогают планировать привычки. Здесь можно открыть сундуки и Колесо Фатх за игровые звёзды, посмотреть условия получения наград и вероятность выпадения карточек. Редкость карточки — часть коллекционной системы, а не оценка религиозной значимости.'},
    {art:'x-knowledge-hero',title:'Знания и настройки',text:'В «Знания и история» собраны Основы веры, 99 имён, словарь, сира, истории сподвижников, походы и викторина. Исламский календарь находится в расписании намаза. Повторить обучение, выбрать оформление или сохранить резервную копию можно в «Настройки».'}
  ];
  let index = 0, previousFocus = null, previousOverflow = '';
  const el = id => document.getElementById(id);
  function close(markSeen=true){
    const modal=el('kunOnboarding'); if(!modal)return;
    modal.style.display='none'; document.body.style.overflow=previousOverflow;
    if(previousFocus?.isConnected) previousFocus.focus();
    if(markSeen) { try{localStorage.setItem(KEY,'1');}catch(_){} }
  }
  function render(){
    const slide=slides[index];
    el('kunOnboardingVisual').dataset.emHero=slide.art;
    el('kunOnboardingTitle').textContent=slide.title;
    el('kunOnboardingText').textContent=slide.text;
    el('kunOnboardingCount').textContent=(index+1)+' / '+slides.length;
    el('kunOnboardingProgress').style.width=((index+1)/slides.length*100)+'%';
    el('kunOnboardingBack').disabled=index===0;
    el('kunOnboardingNext').textContent=index===slides.length-1?'Начать пользоваться':'Далее';
    el('kunOnboardingDots').innerHTML=slides.map((_,i)=>'<i class="'+(i===index?'active':'')+'"></i>').join('');
  }
  window.openKunmuslimanTutorial=function(){
    const modal=el('kunOnboarding'); if(!modal)return;
    if(modal.style.display==='flex')return;
    previousFocus=document.activeElement;previousOverflow=document.body.style.overflow;
    index=0; render(); modal.style.display='flex'; document.body.style.overflow='hidden';
    el('kunOnboardingNext')?.focus();
  };
  function maybeStart(){
    if(document.getElementById('authModal')?.style.display==='flex')return;
    if(document.getElementById('kunOnboarding')?.style.display==='flex')return;
    try{if(localStorage.getItem(KEY)==='1')return;}catch(_){}
    window.openKunmuslimanTutorial();
  }
  el('kunOnboardingBack')?.addEventListener('click',()=>{if(index>0){index--;render();}});
  el('kunOnboardingNext')?.addEventListener('click',()=>{if(index<slides.length-1){index++;render();}else close(true);});
  el('kunOnboardingSkip')?.addEventListener('click',()=>close(true));
  el('kunOnboarding')?.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();close(true);}
    if(event.key==='Tab'){
      const controls=[el('kunOnboardingSkip'),el('kunOnboardingBack'),el('kunOnboardingNext')].filter(c=>c&&!c.disabled);
      const first=controls[0],last=controls[controls.length-1];
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
      if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
    }
  });
  window.addEventListener('kun:entry-ready',maybeStart);
  if(window.__kunEntryReady) maybeStart();
})();
