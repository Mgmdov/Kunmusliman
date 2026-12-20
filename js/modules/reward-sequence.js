/* Presentation only. Reward mutations always stay in their source modules. */
(function(){
  function createSequencer({present,clear,blocked,schedule=setTimeout,cancel=clearTimeout,settleMs=140,stageMs=1550,retryMs=150}){
    let pending=fresh(),stages=[],current=null,timer=null;
    function fresh(){return {cards:new Map(),stars:0,achievements:new Map()};}
    function has(b){return b.cards.size||b.stars||b.achievements.size;}
    function later(fn,ms){timer=schedule(()=>{timer=null;fn();},ms);}
    function ready(){
      if(blocked()){later(ready,retryMs);return;}
      if(!stages.length&&has(pending)){
        if(pending.cards.size)stages.push({kind:'cards',items:[...pending.cards.values()]});
        if(pending.stars)stages.push({kind:'stars',amount:pending.stars});
        if(pending.achievements.size)stages.push({kind:'achievements',items:[...pending.achievements.values()]});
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
        if(timer===null&&!current&&has(pending))later(ready,settleMs);
      },
      reset(){
        if(timer!==null)cancel(timer);
        timer=null;current=null;stages=[];pending=fresh();clear();
      },
    };
  }
  window.createKunRewardSequencer=createSequencer;
  if(typeof document==='undefined')return;
  let panel,owner;
  const blockers='.chest-opening,#chestSelectorOverlay,#cardStoryOverlay,.qr-toast';
  const uid=()=>window._currentUser?.uid||'guest';
  function clear(){panel?.remove();panel=null;}
  const queue=createSequencer({
    blocked:()=>document.hidden||Boolean(document.querySelector(blockers)),
    clear,
    present(stage){
      clear();
      panel=document.createElement('aside');
      panel.className='kun-reward-stage';
      panel.dataset.phase=stage.kind;
      panel.setAttribute('role','status');
      panel.setAttribute('aria-atomic','true');
      const detail=stage.items?.[0];
      const icon=document.createElement('span');
      icon.className='kun-reward-icon';
      icon.setAttribute('aria-hidden','true');
      icon.textContent=stage.kind==='stars'?'★':stage.kind==='cards'?'✦':'✓';
      const asset=detail&&Object.hasOwn(window.KUN_COLLECTION_ILLUSTRATIONS||{},detail.id)
        ?window.KUN_COLLECTION_ILLUSTRATIONS[detail.id]:null;
      if(stage.kind==='cards'&&typeof asset==='string'&&/^visible\/[a-zA-Z0-9_-]+\.webp$/.test(asset)){
        const img=document.createElement('img');img.alt='';img.src='./images/collection-illustrations/'+asset;
        img.addEventListener('error',()=>img.remove(),{once:true});
        icon.append(img);
      }
      const text=document.createElement('span');text.className='kun-reward-copy';
      const headline=document.createElement('small');
      headline.textContent=stage.kind==='cards'?'В коллекции':stage.kind==='stars'?'Звёзды начислены':'Достижение получено';
      const label=document.createElement('strong');
      label.textContent=stage.kind==='stars'?'+'+stage.amount.toLocaleString('ru-RU')+' ★':detail.name+(stage.items.length>1?' · ещё '+(stage.items.length-1):'');
      text.append(headline,label);panel.append(icon,text);
      document.body.append(panel);
    },
  });
  window.kunQueueReward=batch=>{
    const account=uid();if(owner!==account){queue.reset();owner=account;}
    queue.add(batch);
  };
  window.addEventListener('kun:entry-ready',()=>{if(owner!==uid()){queue.reset();owner=uid();}});
})();
