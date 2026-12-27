/* Private v10 Sira presentation: five existing chapters and one existing
   read/completion pipeline. Navigation never awards, marks or unlocks cards. */
(function(){
'use strict';
var root=document.getElementById('module-prophet-story');if(!root)return;
var track=root.querySelector('.kun-sira-periods'),tabs=Array.from(track.querySelectorAll('[data-prophet-tab]')),rail=root.querySelector('#siraDateRail'),events=root.querySelector('#siraEventNav'),related=root.querySelector('#siraRelated');
var prev=root.querySelector('#siraPrevious'),next=root.querySelector('#siraNext'),pending=null,programScroll=null,skipScroll=null,lastKey=null,drag=null,suppressClick=false;
var chapters=tabs.map(function(t){return {key:t.dataset.prophetTab,tab:t,section:document.getElementById(t.getAttribute('aria-controls')),title:t.querySelector('.kun-sira-label').textContent,date:t.querySelector('.kun-sira-copy small').textContent};});
var cardMap={early:['ch01','ch04','ch06','ch14'],revelation:['ch15','ch16','ch17','ch18'],mecca:['ch22','ch23','ch29','ch45'],medina:['ch34','ch35','ch41'],farewell:['ch53','ch54']};
function make(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
function selected(){return chapters.find(function(c){return c.tab.getAttribute('aria-selected')==='true';})||chapters[0];}
function reduced(){return window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;}
function scrollToChapter(ch){
 if(!track.clientWidth)return;
 var frame=track.getBoundingClientRect(),r=ch.tab.getBoundingClientRect(),left=track.scrollLeft+r.left-frame.left-(track.clientWidth-r.width)/2;
 // Keep the entire first/last card on screen; no vertical scrollIntoView.
 var target=Math.max(0,Math.min(track.scrollWidth-track.clientWidth,left));
 // A long programmatic jump can take >500ms. Suppress selection until the
 // measured destination has settled, rather than selecting passing cards.
 programScroll=Math.abs(track.scrollLeft-target)<2?null:{key:ch.key,left:target,expires:Date.now()+2000};
 track.scrollTo({left:target,behavior:reduced()?'auto':'smooth'});
}
function activate(ch,scroll){
 if(!ch)return;
 if(!scroll)skipScroll=ch.key;
 if(typeof setProphetStoryTab==='function')setProphetStoryTab(ch.key);else ch.tab.click();
 if(scroll)scrollToChapter(ch);
 sync();
}
function closestChapter(){
 var f=track.getBoundingClientRect(),center=f.left+f.width/2,min=Infinity,best=selected();
 chapters.forEach(function(c){var r=c.tab.getBoundingClientRect(),distance=Math.abs(r.left+r.width/2-center);if(distance<min){min=distance;best=c;}});
 return best;
}
function settle(){
 clearTimeout(pending);if(!track.clientWidth||drag?.moved)return;
 if(programScroll){if(Math.abs(track.scrollLeft-programScroll.left)<3||Date.now()>programScroll.expires)programScroll=null;return;}
 var ch=closestChapter();if(ch.key!==selected().key)activate(ch,false);
}
function makeRail(){
 chapters.forEach(function(c,i){
  var b=make('button','sira-date-step');b.type='button';b.dataset.siraDate=c.key;
  var dot=make('span','sira-date-dot');dot.setAttribute('aria-hidden','true');
  var label=make('small',null,c.date);b.append(dot,label);rail.append(b);
  b.addEventListener('click',function(){activate(c,true);});
 });
}
function eventLabels(ch,p,i){
 if(ch.key==='revelation')return ['Пещера Хира','Первые аяты','Хадиджа и Варака','Продолжение откровений'][i];
 var strong=p.firstElementChild&&p.firstElementChild.tagName==='STRONG'?p.firstElementChild:null;
 if(strong)return strong.textContent.replace(/:$/,'').trim();
 var txt=p.textContent.trim();return txt.length>38?txt.slice(0,35)+'…':txt;
}
function buildEvents(ch){
 events.replaceChildren();
 Array.from(ch.section.querySelectorAll('p')).forEach(function(p,i){
  p.classList.add('sira-event-paragraph');
  var b=make('button','sira-event-link',eventLabels(ch,p,i));b.type='button';b.setAttribute('aria-label','Перейти к событию: '+b.textContent);
  b.addEventListener('click',function(){
   p.scrollIntoView({block:'center',behavior:reduced()?'auto':'smooth'});
   p.classList.add('sira-event-focused');setTimeout(function(){p.classList.remove('sira-event-focused');},reduced()?200:1200);
  });
  events.append(b);
 });
}
function owns(id){try{return typeof collectionOwnedCardIds==='function'&&collectionOwnedCardIds().has(id);}catch(_){return false;}}
function buildRelated(ch){
 related.replaceChildren();var ids=cardMap[ch.key]||[],owned=ids.filter(owns),locked=ids.length-owned.length;
 var heading=make('div','sira-related-heading'),h=make('h3',null,'Карточки по теме'),count=make('span',null,owned.length+' / '+ids.length);heading.append(h,count);related.append(heading);
 var note=make('p','sira-related-note','Здесь отображаются только ваши открытые карточки. Чтение главы не выдаёт карточки сундуков или Армии.');related.append(note);
 var list=make('div','sira-related-list');
 owned.forEach(function(id){
  // Resolve only actual owned cards; never expose protected titles or artwork.
  var c=(window.CHEST_CARDS||[]).find(function(x){return x.id===id;});
  if(!c||!owns(id))return;
  var b=make('button','sira-related-card');b.type='button';b.append(make('span','sira-card-icon','✦'),make('b',null,c.name),make('span','sira-card-chevron','›'));
  b.addEventListener('click',function(){if(owns(id))window.showChestCardDetail?.(id);});list.append(b);
 });
 if(locked){var closed=make('div','sira-related-locked');closed.append(make('span','sira-card-icon','◇'),make('span',null,'Закрытые карточки · '+locked));list.append(closed);}
 related.append(list);
 var collection=make('button','sira-collection-link','Открыть коллекцию');collection.type='button';collection.addEventListener('click',function(){if(typeof openModule==='function')openModule('collection');});related.append(collection);
 if(owns('prophet_story')){
  var reward=make('button','sira-collection-link sira-completed-card','Открыть полученную карточку Сиры');reward.type='button';reward.addEventListener('click',function(){if(owns('prophet_story'))window.showChestCardDetail?.('prophet_story');});related.append(reward);
 }
}
function sync(){
 var ch=selected(),index=chapters.indexOf(ch),changed=lastKey!==ch.key;lastKey=ch.key;
 root.querySelector('#siraChapterIndex').textContent='Глава '+(index+1)+' из '+chapters.length;
 root.querySelector('#siraChapterName').textContent=ch.title;
 var read=ch.tab.classList.contains('prophet-chapter-read'),status=root.querySelector('#siraChapterStatus');
 status.textContent=read?'Прочитано':'Не прочитано';status.classList.toggle('done',read);
 prev.disabled=index===0;next.disabled=index===chapters.length-1;
 Array.from(rail.children).forEach(function(b,i){
  var c=chapters[i],isRead=c.tab.classList.contains('prophet-chapter-read'),active=i===index;
  b.classList.toggle('active',active);b.classList.toggle('done',isRead);b.setAttribute('aria-pressed',String(active));b.setAttribute('aria-label',c.title+' · '+c.date+' · '+(isRead?'прочитано':'не прочитано'));
 });
 if(changed){
  buildEvents(ch);buildRelated(ch);
  if(skipScroll===ch.key)skipScroll=null;else scrollToChapter(ch);
 }else buildRelated(ch);
}
makeRail();
prev.addEventListener('click',function(){activate(chapters[chapters.indexOf(selected())-1],true);});
next.addEventListener('click',function(){activate(chapters[chapters.indexOf(selected())+1],true);});
track.addEventListener('scroll',function(){clearTimeout(pending);pending=setTimeout(settle,150);},{passive:true});
track.addEventListener('scrollend',settle,{passive:true});
// Actual touch swipes use native scroll snap. Mouse drag additionally makes
// the same timeline comfortable on desktop and in an embedded preview.
track.addEventListener('pointerdown',function(e){
 programScroll=null;
 if(e.pointerType!=='mouse'||e.button!==0)return;
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:track.scrollLeft,moved:false};suppressClick=false;
});
track.addEventListener('touchstart',function(){programScroll=null;},{passive:true});
track.addEventListener('wheel',function(){programScroll=null;},{passive:true});
track.addEventListener('pointermove',function(e){
 if(!drag||drag.id!==e.pointerId)return;var dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.moved&&(Math.abs(dx)<9||Math.abs(dx)<Math.abs(dy)))return;
 if(!drag.moved){drag.moved=true;track.classList.add('dragging');try{track.setPointerCapture(e.pointerId);}catch(_){}}
 e.preventDefault();track.scrollLeft=drag.left-dx;
});
function endDrag(e){
 if(!drag||drag.id!==e.pointerId)return;
 var moved=drag.moved;drag=null;track.classList.remove('dragging');if(!moved)return;
 suppressClick=true;setTimeout(function(){suppressClick=false;},180);settle();scrollToChapter(selected());
}
track.addEventListener('pointerup',endDrag);track.addEventListener('pointercancel',endDrag);
track.addEventListener('click',function(e){if(suppressClick){e.preventDefault();e.stopImmediatePropagation();}},true);
// Observe the existing implementation for active/read changes; no reward
// handler is replaced, and no new userData writes occur from this module.
var observer=new MutationObserver(function(){sync();});
observer.observe(track,{subtree:true,attributes:true,attributeFilter:['aria-selected','class','hidden']});
observer.observe(root.querySelector('#prophetStoryProgress'),{childList:true});
window.addEventListener('kun:entry-ready',sync);
var screenObserver=new MutationObserver(function(){
 if(root.classList.contains('active')){sync();requestAnimationFrame(function(){scrollToChapter(selected());});}
});
screenObserver.observe(root,{attributes:true,attributeFilter:['class']});
sync();
})();
