(function(){
  'use strict';
  const api=()=>window.kunAdminAPI;
  const uid=()=>window._auth?.currentUser?.uid||'';
  const mask=id=>id.slice(0,4)+'…'+id.slice(-4);
  const esc=t=>String(t||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const labels={common:'Обычная',rare:'Редкая',epic:'Эпическая',legendary:'Легендарная',mythic:'Мифическая'};
  let entry=null,dialog=null,session=0;
  function clear(){
    session++;
    entry?.remove();dialog?.remove();entry=dialog=null;
  }
  async function refresh(){
    clear();
    const seen=session, id=uid();
    if(!id||!api()||!await api().isAdmin()||session!==seen||uid()!==id)return;
    const mount=document.querySelector('#module-settings .module-content')||document.getElementById('module-settings');
    if(!mount)return;
    entry=document.createElement('button');
    entry.type='button';entry.className='ios-button secondary';entry.style.margin='12px 0';
    entry.textContent='Панель администратора';entry.onclick=()=>open(id,seen);
    mount.appendChild(entry);
  }
  function open(id,seen){
    if(dialog||uid()!==id||session!==seen)return;
    const panel=dialog=document.createElement('dialog');
    panel.setAttribute('aria-labelledby','kunAdminHeading');
    panel.style.cssText='max-width:min(94vw,480px);width:100%;max-height:88dvh;overflow:auto;box-sizing:border-box;padding:20px;border:1px solid #aa965e;border-radius:20px;background:#192720;color:#fff4dc';
    panel.innerHTML=`
      <style>#kunAdminPanel input,#kunAdminPanel textarea,#kunAdminPanel select{display:block;width:100%;box-sizing:border-box;margin:5px 0 12px;border:1px solid #857352;border-radius:9px;padding:8px;color:#fff4dc;background:#21342b}
      #kunAdminPanel button{margin:4px 4px 6px 0}#kunAdminPanel [hidden]{display:none!important}</style>
      <section id="kunAdminPanel"><button type="button" class="ios-button secondary" data-close>Закрыть</button>
      <h2 id="kunAdminHeading">Выдать награду</h2>
      <form data-search><label>Почта или полный ID <input name="recipient" type="text" autocomplete="off" maxlength="254" required></label>
      <small>Поиск по почте работает для подтверждённого адреса после входа игрока в обновлённое приложение.</small><br>
      <button class="ios-button" type="submit">Найти профиль</button></form>
      <p data-recipient aria-live="polite"></p>
      <form data-draft hidden>
       <label>Награда <select name="kind"><option value="stars">Звёзды</option><option value="card">Карточка</option></select></label>
       <label data-stars>Количество звёзд <input name="stars" type="number" min="1" max="10000" step="1"></label>
       <div data-card hidden>
        <label>Поиск по каталогу <input type="search" name="cardFilter" autocomplete="off"></label>
        <label>Карточка <select name="card"></select></label>
        <div data-preview aria-label="Миниатюра карточки" inert></div>
       </div>
       <label>Причина <textarea name="reason" rows="2" required maxlength="160" placeholder="Без почты и других личных данных"></textarea></label>
       <button class="ios-button" type="submit">Проверить выдачу</button>
      </form>
      <section data-confirm hidden><p data-summary></p><button class="ios-button" type="button" data-send>Подтвердить выдачу</button><button type="button" class="ios-button secondary" data-back>Назад</button></section>
      <p role="status" data-status></p>
      <h3>Последние выдачи</h3><ol data-history></ol></section>`;
    document.body.appendChild(panel);
    const $=s=>panel.querySelector(s),field=n=>$('[name='+n+']');
    const active=()=>dialog===panel&&uid()===id&&session===seen;
    let busy=false,target=null,draft=null,findVersion=0;
    const cards=api().listCards(), close=()=>{if(!busy&&dialog===panel){panel.remove();dialog=null;}};
    const msg=text=>$('[data-status]').textContent=text;
    panel.addEventListener('cancel',e=>{e.preventDefault();close();});
    $('[data-close]').onclick=close;
    function putPreview(){
      const selected=cards.find(o=>o.id===field('card').value), tile=$('[data-preview]');
      if(!selected){tile.textContent='Нет подходящих карточек';return;}
      if(typeof window.renderChestCardSmall==='function'){
        tile.innerHTML=window.renderChestCardSmall(selected.card,true);
        const b=tile.querySelector('button');if(b){b.removeAttribute('onclick');b.tabIndex=-1;}
      }else tile.textContent=selected.name+' · '+(labels[selected.rarity]||selected.rarity);
    }
    function fillCards(){
      const filter=field('cardFilter').value.trim().toLowerCase(), current=field('card').value;
      const options=cards.filter(c=>[c.name,c.title,c.id,labels[c.rarity]].join(' ').toLowerCase().includes(filter));
      field('card').innerHTML=options.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name+' · '+(labels[c.rarity]||c.rarity))+'</option>').join('');
      if(options.some(c=>c.id===current))field('card').value=current;
      putPreview();
    }
    field('cardFilter').oninput=fillCards;
    field('card').onchange=putPreview;
    function updateType(){
      const card=field('kind').value==='card';
      $('[data-card]').hidden=!card;$('[data-stars]').hidden=card;
      field('stars').required=!card;field('card').required=card;
      if(card)fillCards();
    }
    field('kind').onchange=updateType;updateType();
    function reset(){
      target=draft=null;
      $('[data-draft]').hidden=true;$('[data-confirm]').hidden=true;$('[data-recipient]').textContent='';msg('');
    }
    field('recipient').oninput=()=>{findVersion++;reset();};
    $('[data-search]').onsubmit=async ev=>{
      ev.preventDefault();if(!active()||busy)return;
      reset();const version=++findVersion;
      $('[data-recipient]').textContent='Ищу…';
      try{
        const found=await api().findPlayer(field('recipient').value);
        if(!active()||version!==findVersion)return;
        if(!found){$('[data-recipient]').textContent='Профиль не найден. Проверь адрес или попробуй полный ID.';return;}
        target=found;
        $('[data-recipient]').textContent=found.name+' · '+mask(found.uid);
        $('[data-draft]').hidden=false;
        field('reason').value='';
      }catch(_){if(active()&&version===findVersion)$('[data-recipient]').textContent='Поиск пока недоступен.';}
    };
    $('[data-draft]').onsubmit=ev=>{
      ev.preventDefault();if(!active()||busy||!target)return;
      const kind=field('kind').value,amount=Number(field('stars').value),reason=field('reason').value.trim();
      const selected=cards.find(c=>c.id===field('card').value);
      if(!reason||reason.normalize('NFKC').includes('@')){msg('Укажи причину без почты и личных данных.');return;}
      if(kind==='stars'&&(!Number.isInteger(amount)||amount<1||amount>10000)||kind==='card'&&!selected)return;
      const requestId=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
      draft={uid:target.uid,kind,reason,requestId,...(kind==='stars'?{amount}:{cardId:selected.id})};
      $('[data-summary]').textContent=target.name+' · '+mask(target.uid)+' · '+(kind==='stars'?amount+' ★':selected.name+' · '+(labels[selected.rarity]||selected.rarity))+' · '+reason;
      const confirm=$('[data-confirm]');
      let mini=confirm.querySelector('[data-confirm-preview]');
      if(!mini){mini=document.createElement('div');mini.setAttribute('data-confirm-preview','');mini.inert=true;confirm.prepend(mini);}
      mini.replaceChildren();
      if(selected&&kind==='card'){const picture=$('[data-preview]').cloneNode(true);picture.removeAttribute('data-preview');mini.appendChild(picture);}
      $('[data-draft]').hidden=true;confirm.hidden=false;msg('');
    };
    $('[data-back]').onclick=()=>{if(!busy){draft=null;$('[data-confirm]').hidden=true;$('[data-draft]').hidden=false;}};
    async function history(){
      try{
        const recent=await api().history();if(!active())return;
        $('[data-history]').innerHTML=recent.map(g=>'<li>'+esc(mask(g.uid)+' · '+(g.kind==='stars'?g.amount+' ★':cards.find(c=>c.id===g.cardId)?.name||g.cardId)+' · '+g.reason+' · '+(g.createdAt?.toDate?.().toLocaleString('ru-RU')||''))+'</li>').join('')||'<li>Выдач пока нет.</li>';
      }catch(_){if(active())$('[data-history]').textContent='Журнал временно недоступен.';}
    }
    $('[data-send]').onclick=async()=>{
      if(!active()||!draft||busy)return;
      busy=true;const pending=draft;
      const disabled=[$('[data-send]'),$('[data-back]'),$('[data-close]'),field('recipient')];
      disabled.forEach(el=>{el.disabled=true;});
      try{
        await api().grant(pending);if(!active())return;
        reset();field('recipient').value='';msg('Награда выдана.');await history();
      }catch(e){
        if(active())msg(e?.message==='self-grant-forbidden'?'Нельзя выдать награду собственному профилю.':e?.message==='card-already-gifted'?'Эту карточку уже выдавали этому профилю.':'Не удалось подтвердить выдачу. Повтор той же операции не начислит награду дважды.');
      }finally{if(active()){busy=false;disabled.forEach(el=>{el.disabled=false;});}}
    };
    panel.showModal();history();
  }
  window.addEventListener('kun:entry-ready',()=>refresh().catch(()=>{}));
  window._auth?.onAuthStateChanged(()=>{clear();if(window.__kunEntryReady&&window.__kunEntryUid===uid())refresh().catch(()=>{});});
  if(window.__kunEntryReady)refresh().catch(()=>{});
})();
