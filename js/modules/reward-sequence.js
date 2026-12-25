/* Presentation only. Reward mutations always stay in their source modules. */
(function(){
  function createSequencer({present,clear,blocked,schedule=setTimeout,cancel=clearTimeout,settleMs=140,stageMs=1550,retryMs=150}){
    let pending=fresh(),stages=[],current=null,timer=null;
    function fresh(){return {cards:new Map(),stars:0,achievements:new Map(),xp:0,level:0,notice:''};}
    function has(b){return b.cards.size||b.stars||b.achievements.size||b.xp||b.level||b.notice;}
    function later(fn,ms){timer=schedule(()=>{timer=null;fn();},ms);}
    function ready(){
      if(blocked()){later(ready,retryMs);return;}
      if(!stages.length&&has(pending)){
        if(pending.cards.size)stages.push({kind:'cards',items:[...pending.cards.values()]});
        if(pending.stars)stages.push({kind:'stars',amount:pending.stars});
        if(pending.achievements.size)stages.push({kind:'achievements',items:[...pending.achievements.values()]});
        if(pending.xp)stages.push({kind:'xp',amount:pending.xp});
        if(pending.level)stages.push({kind:'level',level:pending.level});
        if(pending.notice)stages.push({kind:'notice',text:pending.notice});
        pending=fresh();
      }
      current=stages.shift()||null;
      if(current){present(current);later(finish,stageMs);}
    }
    function finish(){
      clear();
      if(blocked()){
        stages.unshift(current);
        current=null;
        later(ready,retryMs);
        return;
      }
      current=null;
      ready();
    }
    return {
      add(batch){
        for(const [key,map] of [['cards',pending.cards],['achievements',pending.achievements]]){
          for(const item of batch[key]||[])if(item?.id&&item?.name)map.set(item.id,item);
        }
        if(Number.isFinite(batch.stars)&&batch.stars>0)pending.stars+=Math.floor(batch.stars);
        if(Number.isFinite(batch.xp)&&batch.xp>0)pending.xp+=Math.floor(batch.xp);
        if(Number.isInteger(batch.level)&&batch.level>0)pending.level=Math.max(pending.level,batch.level);
        if(typeof batch.notice==='string'&&batch.notice.trim())pending.notice=batch.notice.trim();
        if(timer===null&&!current&&has(pending))later(ready,settleMs);
      },
      reset(){
        if(timer!==null)cancel(timer);
        timer=null;current=null;stages=[];pending=fresh();clear();
      },
    };
  }
  function progressSnapshot(value,lv,thresholds){
    const xp=Math.max(0,Number.isFinite(Number(value))?Math.floor(Number(value)):0);
    const level=Math.min(thresholds.length,Math.max(1,Math.floor(Number(lv)||1)));
    const start=thresholds[level-1],next=level<thresholds.length?thresholds[level]:null;
    const percent=next===null?100:Math.min(100,Math.max(0,(xp-start)/(next-start)*100));
    return {level,xp,start,next,percent,remaining:next===null?0:Math.max(0,next-xp)};
  }
  window.createKunRewardSequencer=createSequencer;
  window.kunProgressSnapshot=progressSnapshot;
  if(typeof document==='undefined')return;
  const fmt=n=>n.toLocaleString('ru-RU');
  let panel,owner,lastSlot;
  const blockers='.chest-opening,#chestSelectorOverlay,#cardStoryOverlay,.km-mythic-detail,#qrSheetWrap:not([hidden]),div[style*="z-index:999990"],div[style*="z-index:999991"]';
  const uid=()=>window._currentUser?.uid||'guest';
  function make(tag,cls,text){
    const el=document.createElement(tag);el.className=cls;
    if(text!==undefined)el.textContent=text;
    return el;
  }
  // The notice lives in a real layout row, never a floating overlay. Join the
  // existing sticky navigation on main screens; give Quran its own flex row.
  function appDock(){
    let dock=document.getElementById('kunNoticeDock');
    if(dock)return dock;
    const nav=document.getElementById('navBar');if(!nav)return null;
    const chrome=make('div','kun-notice-chrome');
    nav.before(chrome);chrome.append(nav);
    dock=make('div','kun-reward-dock');dock.id='kunNoticeDock';dock.hidden=true;
    chrome.append(dock);return dock;
  }
  function currentDock(){
    const reader=document.querySelector('#qrOverlay:not(.closing) .qr-app');
    if(!reader)return appDock();
    let dock=reader.querySelector('.kun-reward-dock');
    if(!dock){
      dock=make('div','kun-reward-dock');dock.hidden=true;
      reader.querySelector('.qr-top')?.after(dock);
    }
    return dock;
  }
  function mountPanel(){
    if(!panel)return;
    const slot=currentDock();if(!slot)return;
    if(lastSlot&&lastSlot!==slot)lastSlot.hidden=true;
    if(panel.parentNode!==slot){slot.append(panel);slot.hidden=false;}
    lastSlot=slot;
  }
  function clear(){
    panel?.remove();panel=null;
    if(lastSlot)lastSlot.hidden=true;
    lastSlot=null;
  }
  function visible(sel){
    return Array.from(document.querySelectorAll(sel)).some(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');
  }
  const queue=createSequencer({
    blocked:()=>document.hidden||visible(blockers)||visible('#kunEntryGate,#kunOnboarding,#authModal,#kunLangPicker,#splashScreen:not(.hidden),#kunGuestWarning'),
    clear,
    stageMs:1900,
    present(stage){
      clear();
      panel=make('aside','kun-reward-stage');panel.dataset.phase=stage.kind;
      panel.setAttribute('role','status');panel.setAttribute('aria-live','polite');panel.setAttribute('aria-atomic','true');
      const detail=stage.items?.[0];
      const ico={stars:'★',cards:'✦',achievements:'✓',xp:'XP',level:'↑',notice:'i'};
      const icon=make('span','kun-reward-icon',ico[stage.kind]);
      icon.setAttribute('aria-hidden','true');
      const asset=detail&&Object.hasOwn(window.KUN_COLLECTION_ILLUSTRATIONS||{},detail.id)
        ?window.KUN_COLLECTION_ILLUSTRATIONS[detail.id]:null;
      if(stage.kind==='cards'&&typeof asset==='string'&&/^visible\/[a-zA-Z0-9_-]+\.webp$/.test(asset)){
        const img=document.createElement('img');img.alt='';img.src='./images/collection-illustrations/'+asset;
        img.addEventListener('error',()=>img.remove(),{once:true});icon.append(img);
      }
      const copy=make('span','kun-reward-copy');
      const titles={cards:'В коллекции',stars:'Звёзды начислены',achievements:'Достижение получено',xp:'Опыт начислен',level:'Новый уровень',notice:'Кун Муслиман'};
      const message=stage.kind==='stars'?'+'+fmt(stage.amount)+' ★':
        stage.kind==='xp'?'+'+fmt(stage.amount)+' XP':
        stage.kind==='level'?'Уровень '+stage.level:
        stage.kind==='notice'?stage.text:
        detail.name+(stage.items.length>1?' · ещё '+(stage.items.length-1):'');
      copy.append(make('small','',titles[stage.kind]),make('strong','',message));
      panel.append(icon,copy);mountPanel();
    }
  });
  window.kunQueueReward=batch=>{
    const account=uid();if(owner!==account){queue.reset();owner=account;}
    queue.add(batch);
  };
  window.kunNotify=message=>{
    if(typeof message!=='string'||!message.trim())return;
    // reward-core already committed this amount; this is only its presentation.
    const stars=message.match(/^⭐\s*\+(\d+)\s+зв[её]зд(?:а|ы)?\s*·/);
    window.kunQueueReward(stars?{stars:Number(stars[1])}:{notice:message});
  };
  window.kunRenderProgress=(data,thresholds)=>{
    if(!data||!Array.isArray(thresholds)||!thresholds.length)return;
    const target=document.getElementById('module-hub-progress');if(!target)return;
    const snap=progressSnapshot(data.xp,data.level,thresholds);
    let card=document.getElementById('kunProgressCard');
    if(!card){
      card=make('section','kun-progress-card');card.id='kunProgressCard';card.setAttribute('aria-label','Опыт и уровень');
      card.innerHTML='<div class="kun-progress-head"><div class="kun-progress-medal"><span data-progress-level></span><small>УРОВЕНЬ</small></div><div class="kun-progress-title"><small>ЛИЧНЫЙ ПРОГРЕСС</small><strong data-progress-title></strong><span data-progress-total></span></div><div class="kun-progress-emblem" aria-hidden="true">✧</div></div><div class="kun-progress-labels"><span data-progress-from></span><span data-progress-to></span></div><div class="kun-progress-track" role="progressbar" aria-label="Прогресс до следующего уровня" aria-valuemin="0" aria-valuemax="100"><i></i></div><div class="kun-progress-foot"><span data-progress-remaining></span><strong data-progress-percent></strong></div>';
      const intro=target.querySelector('.hub-intro');if(intro)intro.after(card);else target.prepend(card);
    }
    const set=(sel,text)=>{card.querySelector(sel).textContent=text;};
    set('[data-progress-level]',snap.level);
    set('[data-progress-title]','Уровень '+snap.level);
    set('[data-progress-total]',fmt(snap.xp)+' XP всего');
    set('[data-progress-from]','Ур. '+snap.level);
    set('[data-progress-to]',snap.next===null?'Максимум':'Ур. '+(snap.level+1)+' · '+fmt(snap.next)+' XP');
    set('[data-progress-remaining]',snap.next===null?'Максимальный уровень достигнут':'До следующего уровня: '+fmt(snap.remaining)+' XP');
    set('[data-progress-percent]',Math.floor(snap.percent)+'%');
    const track=card.querySelector('.kun-progress-track');
    track.setAttribute('aria-valuenow',String(Math.floor(snap.percent)));
    track.querySelector('i').style.width=snap.percent+'%';
  };
  window.addEventListener('kun:entry-ready',()=>{if(owner!==uid()){queue.reset();owner=uid();}});
  // When the reader opens or closes while a stage is showing, relocate the same
  // element to the matching layout without repeating an award or its lifetime.
  if(typeof MutationObserver==='function')new MutationObserver(mountPanel).observe(document.body,{childList:true});
})();
