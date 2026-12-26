/* Истории сподвижников: чтение с отдельным подтверждением и одноразовой выдачей карточки. */
(function(){
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const $=id=>document.getElementById(id);
  const arrow='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg>';
  const nextArrow='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m10 6 6 6-6 6"/></svg>';
  function reviewed(p) {
    const card = window.kunVerifiedCard?.({id:'s'+p.id, story:p.story, title:p.titleMeaning, arabic:p.arabicTitle});
    return card ? {...p, story:card.story, titleMeaning:card.title, arabicTitle:card.arabic, sources:card.sources} : p;
  }
  function getRead(){ return new Set((userData && userData.readCompanionStories) || []); }
  let pageLock=null,listOpener=null,detailOpener=null;
  function freezePage(){
    if(pageLock)return;
    const body=document.body,keys=['overflow','position','top','left','right','width'];
    pageLock={y:window.scrollY||0,x:window.scrollX||0,styles:Object.fromEntries(keys.map(key=>[key,body.style[key]]))};
    body.style.overflow='hidden';body.style.position='fixed';body.style.top=-pageLock.y+'px';body.style.left='0';body.style.right='0';body.style.width='100%';
  }
  function releasePage(){
    if(!pageLock)return;
    const prior=pageLock;pageLock=null;
    for(const [key,value] of Object.entries(prior.styles))document.body.style[key]=value;
    window.scrollTo(prior.x,prior.y);
  }
  function focus(node){node?.focus({preventScroll:true});}
  function header(label,title){
    return '<header class="companion-header"><div class="companion-header-inner"><button type="button" class="companion-back" aria-label="'+esc(label)+'">'+arrow+'<span>'+esc(label)+'</span></button><span class="companion-header-title">'+esc(title)+'</span><span class="companion-header-end" aria-hidden="true"></span></div></header>';
  }
  function closeDetail(){
    const detail=$('companionStoryDetail');if(!detail)return;detail.remove();
    const list=$('companionStoriesOverlay');if(list){list.removeAttribute('aria-hidden');list.inert=false;focus(detailOpener?.isConnected?detailOpener:list.querySelector('.companion-back'));}
    detailOpener=null;
  }
  function closeList(){
    $('companionStoryDetail')?.remove();$('companionStoriesOverlay')?.remove();
    detailOpener=null;releasePage();focus(listOpener);listOpener=null;
  }
  function shell(id,title){
    const node=document.createElement('div');node.id=id;node.className='companion-overlay';
    node.setAttribute('role','dialog');node.setAttribute('aria-modal','true');node.setAttribute('aria-labelledby',title);
    const close=id==='companionStoryDetail'?closeDetail:closeList;
    node.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();}});
    return node;
  }
  window.openCompanionStories = function(){
    if(window.kunWalletLegacyMutationAllowed?.()===false&&!window.kunWalletManagedPractice?.active()){window.kunWalletManagedNavigation?.entry('companion');return;}
    const people = (typeof SAHABI_DATA !== 'undefined' ? SAHABI_DATA : []).map(reviewed);
    const read = getRead(),count=people.filter(p=>read.has(String(p.id))).length;
    const overlay=$('companionStoriesOverlay'),oldScroll=overlay?.querySelector('.companion-scroll')?.scrollTop||0;
    if(overlay){$('companionStoryDetail')?.remove();overlay.remove();}
    else {listOpener=document.activeElement;freezePage();}
    const root=shell('companionStoriesOverlay','companionListTitle');
    root.innerHTML=header('Назад','Сподвижники')+`<div class="companion-scroll"><div class="companion-wrap">
      <div class="companion-hero" data-em-hero="x-knowledge-hero">
        <div class="companion-hero-copy"><span class="companion-hero-ar" lang="ar" dir="rtl">سِيَرُ الصَّحَابَة</span><h2 id="companionListTitle">Истории сподвижников</h2></div>
      </div>
      <section class="companion-list-summary"><p>Читайте биографии и отмечайте изученные истории, чтобы получить карточку в коллекцию.</p>
        <div class="companion-progress-head"><span>Изучено историй</span><strong>${count} из ${people.length}</strong></div>
        <progress class="companion-progress" value="${count}" max="${Math.max(1,people.length)}" aria-label="Изучено историй сподвижников"></progress>
      </section>
      <div id="companionStoriesList" class="companion-list">${people.map((p,i)=>{const done=read.has(String(p.id));return `<button type="button" class="companion-row" data-companion="${esc(p.id)}" data-read="${done}"><span class="companion-number" aria-hidden="true">${String(i+1).padStart(2,'0')}</span><span class="companion-row-copy"><span class="companion-row-ar" lang="ar" dir="rtl">${esc(p.arabicTitle||'الصَّحَابَة')}</span><strong>${esc(p.fullName||p.name)}</strong><small>${esc(p.titleMeaning||p.title||'Сподвижник')}</small><span class="companion-row-status">${done?'✓ История изучена · карточка получена':'Открыть историю'}</span></span><span class="companion-chevron">${nextArrow}</span></button>`;}).join('')}</div>
    </div></div>`;
    document.body.appendChild(root);
    root.querySelector('.companion-back').addEventListener('click',closeList);
    root.querySelectorAll('[data-companion]').forEach(btn=>btn.addEventListener('click',()=>openCompanionDetail(Number(btn.dataset.companion),btn)));
    root.querySelector('.companion-scroll').scrollTop=oldScroll;
    if(!overlay)focus(root.querySelector('.companion-back'));
    else {const selected=detailOpener&&detailOpener.dataset.companion;focus((selected&&root.querySelector('[data-companion="'+selected+'"]'))||root.querySelector('.companion-back'));}
    detailOpener=null;
  };
  function openCompanionDetail(id,opener){
    const raw=(typeof SAHABI_DATA!=='undefined'?SAHABI_DATA:[]).find(x=>x.id===id); if(!raw)return;
    const p=reviewed(raw),already=getRead().has(String(id));
    $('companionStoryDetail')?.remove();detailOpener=opener||document.activeElement;
    const list=$('companionStoriesOverlay');if(list){list.setAttribute('aria-hidden','true');list.inert=true;}
    const modal=shell('companionStoryDetail','companionDetailTitle');
    modal.innerHTML=header('К списку','История')+`<div class="companion-scroll"><div class="companion-wrap companion-reading-wrap">
      <div class="companion-reading-art" data-em-hero="x-knowledge-hero" aria-hidden="true"></div>
      <section class="companion-reading">
        <div class="companion-reading-head">
          <div class="companion-reading-ar" lang="ar" dir="rtl">${esc(p.arabicTitle||'الصَّحَابَة')}</div>
          <h2 id="companionDetailTitle">${esc(p.fullName||p.name)}</h2>
          <div class="companion-reading-sub">${esc(p.titleMeaning||p.title||'')}</div>
        </div>
        <article class="companion-article"><div class="companion-story-text">${esc(p.story||'История пока не добавлена.')}</div>
        ${window.kunCardSourcesHTML?.(p) || ''}</article>
        <p class="companion-confirm-note">Карточка выдаётся один раз после подтверждения прочтения.</p>
        <button type="button" id="markCompanionRead" class="companion-confirm" ${already?'disabled':''}>${already?'✓ История уже изучена · карточка получена':'Я прочитал историю — получить карточку'}</button>
      </section>
    </div></div>`;
    document.body.appendChild(modal);
    modal.querySelector('.companion-back').addEventListener('click',closeDetail);
    focus(modal.querySelector('.companion-back'));
    modal.querySelector('#markCompanionRead')?.addEventListener('click',()=>{
      if(already)return;
      if(window.kunWalletLegacyMutationAllowed?.()===false){const m=window.kunWalletManagedPractice;if(!m?.ready())return;const btn=modal.querySelector('#markCompanionRead');btn.disabled=true;return m.story('companion',String(id)).then(r=>{if(r&&m.active()){modal.remove();window.openCompanionStories();}}).finally(()=>{if(btn.isConnected)btn.disabled=false;});}
      // Disable the pressed control while keeping the established reward path intact.
      modal.querySelector('#markCompanionRead').disabled=true;
      userData.readCompanionStories ||= [];
      if(!userData.readCompanionStories.includes(String(id))) userData.readCompanionStories.push(String(id));
      if(typeof unlockCardIfNotHave==='function') unlockCardIfNotHave('s'+id);
      if(typeof window.awardStars==='function') window.awardStars(2,'Изучение истории сподвижника: '+(p.fullName||p.name),'story:sahabi:'+id);
      if(typeof window.addXP==='function') window.addXP(100);
      if(typeof window.saveUserData==='function') window.saveUserData();
      if(typeof window.renderCollection==='function') window.renderCollection();
      if(typeof window.updateCollectionBadge==='function') window.updateCollectionBadge();
      if(typeof window.showNotification==='function') window.showNotification('Карточка сподвижника добавлена в коллекцию.');
      modal.remove(); window.openCompanionStories();
    });
  }
})();
