/* Isolated managed quiz adapter. No legacy reward APIs, no global session export. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.KunWalletManagedQuiz=api;})(typeof window!=='undefined'?window:globalThis,function(root){
'use strict';
const categories=Object.freeze({quran:'Коран',sirah:'Сира',prophets:'Пророки',sahabah:'Сподвижники',mixed:'Все темы'}),hasCategory=k=>Object.hasOwn(categories,k);
const clone=o=>o==null?o:JSON.parse(JSON.stringify(o));
const validQuestion=q=>q&&typeof q.id==='string'&&/^[a-f0-9]{64}$/.test(q.id)&&typeof q.text==='string'&&Array.isArray(q.answers)&&q.answers.length>=2&&q.answers.length<=4&&q.answers.every(a=>typeof a==='string');
function createController({session,profile,alive=()=>true,now=()=>Date.now(),onView=()=>{}}){
 let disposed=false,busy=false,blocked=true,feedback=null,summary=null,error='',category='quran',timed=false,paused=false,seconds=30,deadline=0;
 const current=()=>!disposed&&alive(),round=()=>profile.walletQuizRound?.active||null;
 const ready=()=>current()&&!blocked&&session.isReady();
 function view(){if(!current())return {ready:false,question:null,busy:false,feedback:null,summary:null,error:'',stats:null};
  const a=round(),q=feedback?.question??a?.question??null;
  return {ready:ready(),busy,category:a?.category||category,active:a?{id:a.id,position:a.position,correct:a.correct,wrong:a.wrong,skipped:a.skipped}:null,question:validQuestion(q)?clone(q):null,feedback:clone(feedback),summary:clone(summary),timed,paused,seconds,error,remainingStarts:profile.walletQuizRound?.remainingStarts??0,stats:clone(profile.quizStats||{}),xp:profile.xp??0,balance:profile.stars?.totalStars??0};
 }
 const emit=()=>{if(current())onView(view())};
 function resetClock(n=30){seconds=n;deadline=timed?now()+n*1000:0;paused=false}
 function invalid(){blocked=true;error='wallet-refresh-required';emit()}
 async function run(req,prior=null){
  if(!ready()||busy)return false;busy=true;error='';emit();
  try{
   const out=await session.submitQuiz(req);if(!current())return false;
   const r=out?.receipt;if(!r||r.kind!==req.kind)throw Error('invalid-wallet-receipt');
   if(req.kind==='answerQuizRound'){
    if(r.question!==req.question||r.answer!==req.answer||!Number.isInteger(r.correctAnswer)||r.correctAnswer<0||r.correctAnswer>=prior.answers.length||typeof r.correct!=='boolean'||Boolean(r.skipped)!==(req.answer===null))throw Error('invalid-wallet-receipt');
    feedback={question:clone(prior),chosen:req.answer,correct:r.correct,skipped:r.skipped===true,correctAnswer:r.correctAnswer,amount:r.amount||0,weeklyAward:r.weeklyAward||0};
   }else if(req.kind==='completeQuizRound'){
    if(r.round!==req.round||!Number.isSafeInteger(r.roundXP)||r.roundXP<0)throw Error('invalid-wallet-receipt');
    summary={correct:r.correct,wrong:r.wrong,skipped:r.skipped,roundXP:r.roundXP};feedback=null;
   }else{feedback=null;summary=null;resetClock()}
   return true;
  }catch(e){if(current()){blocked=true;error=e.message||'wallet-unavailable'}return false}
  finally{if(current()){busy=false;emit()}}
 }
 async function refresh(){if(!current()||busy)return false;busy=true;blocked=true;error='';emit();try{await session.refresh();if(!current())return false;if(!session.isReady())throw Error('wallet-refresh-required');blocked=false;feedback=null;summary=null;resetClock();return true}catch(e){if(current())error=e.message||'wallet-unavailable';return false}finally{if(current()){busy=false;emit()}}}
 function choose(k){if(current()&&!round()&&hasCategory(k)&&!busy){category=k;summary=null;emit()}}
 function setTimed(on){if(!current()||busy||feedback)return;timed=!!on;resetClock();emit()}
 async function start(k=category){if(!hasCategory(k)||round()||profile.walletQuizRound?.remainingStarts===0)return false;category=k;summary=null;return run({kind:'startQuizRound',category:k})}
 async function answer(choice){const a=round(),q=a?.question;if(!ready()||busy||paused||feedback||!validQuestion(q)||choice!==null&&(!Number.isInteger(choice)||choice<0||choice>=q.answers.length))return false;
  return run({kind:'answerQuizRound',round:a.id,question:q.id,day:profile.walletQuizRound.day,answer:choice},q);
 }
 async function next(){if(!ready()||busy)return false;const a=round();if(!a)return false;if(feedback&&a.question){feedback=null;resetClock();emit();return true}if(!a.question&&a.position===12)return run({kind:'completeQuizRound',round:a.id});return false}
 async function abandon(){const a=round();if(!a)return false;return run({kind:'abandonQuizRound',round:a.id})}
 function pause(){if(!current()||!round()?.question||feedback||busy||paused)return;if(timed)seconds=Math.max(0,Math.ceil((deadline-now())/1000));paused=true;emit()}
 function resume(){if(!current()||!paused||busy)return;paused=false;if(timed)deadline=now()+seconds*1000;emit()}
 async function tick(){if(!ready()||!timed||paused||busy||feedback||!round()?.question)return;const next=Math.max(0,Math.ceil((deadline-now())/1000));if(next!==seconds){seconds=next;emit()}if(seconds===0)return answer(null)}
 function dispose(){if(disposed)return;disposed=true;feedback=summary=null;session.dispose?.()}
 return Object.freeze({view,refresh,choose,setTimed,start,answer,next,abandon,pause,resume,tick,dispose});
}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function mount({host,auth,gate,gateToken,profile,isProfileCurrent,onClose=()=>{}}){
 const S=root.KunWalletSession,d=root.document;
 if(!host||!S?.managedMode(root.location,auth)||gate?.mode()!=='managed'||!gate.current(gateToken)||!isProfileCurrent(profile))return null;
 const mod=d.getElementById('module-quiz'),container=d.getElementById('quizContainer');if(!mod||!container)return null;
 const marker=d.createComment('managed quiz return'),parent=mod.parentNode;parent.insertBefore(marker,mod);
 const oldActive=mod.classList.contains('active'),prevStyle=host.style.cssText,prevChildren=[...host.childNodes],ac=new AbortController(),opt={signal:ac.signal};
 let closed=false,timer=null,controller=null,session=null,lastKey='';
 const user=auth.currentUser,alive=()=>!closed&&auth.currentUser===user&&gate.current(gateToken)&&gate.mode()==='managed'&&isProfileCurrent(profile)&&root.navigator?.onLine!==false;
 function cleanup(){if(closed)return;closed=true;ac.abort();clearInterval(timer);controller?.dispose();session?.dispose();mod.classList.toggle('active',oldActive);mod.removeAttribute('data-managed-quiz');marker.parentNode?.insertBefore(mod,marker);marker.remove();host.style.cssText=prevStyle;host.replaceChildren(...prevChildren);onClose()}
 try{session=S.createManaged({auth,gate,gateToken,profile,isProfileCurrent,onChange:()=>{}})}catch(_){marker.remove();return null}
 const wrap=d.createElement('section');wrap.className='kun-managed-quiz';wrap.style.cssText='max-width:520px;width:100%;margin:auto;color:var(--text-color,#163b2b)';
 const back=d.createElement('button');back.type='button';back.className='ios-button secondary';back.textContent='‹ Закрыть викторину';back.addEventListener('click',cleanup,opt);
 const banner=d.createElement('p');banner.textContent=S.managedMode(root.location,auth)==='fixture'?'Локальный проверяемый режим · другие награды заблокированы':'Прогресс викторины подтверждается сервером';banner.style.cssText='color:#dacb98;text-align:center;font-size:12px;padding:8px';
 host.style.cssText='position:fixed;inset:0;z-index:2147483640;background:#071e17;overflow:auto;padding:16px;box-sizing:border-box';host.replaceChildren(wrap);wrap.append(back,banner,mod);mod.classList.add('active');mod.dataset.managedQuiz='true';
 const start=d.getElementById('startQuizBtn'),skip=d.getElementById('skipQuestionBtn'),reset=d.getElementById('resetQuizStatsBtn'),toggle=d.getElementById('quiz95TimerToggle');
 const button=(cmd,label)=>'<button type="button" class="ios-button secondary" data-managed-command="'+cmd+'">'+label+'</button>';
 function render(v){
  if(closed)return;if(!alive()){cleanup();return}
  for(const [id,k] of [['quizTotalCorrect','correct'],['quizTotalWrong','wrong'],['quizTotalXP','totalXP']]){const e=d.getElementById(id);if(e)e.textContent=String(v.stats?.[k]||0)}
  if(start){start.disabled=!v.ready||v.busy||!!v.active||v.remainingStarts===0;start.textContent=v.active?'Раунд продолжается':'Начать викторину (12 вопросов)'}
  if(skip){skip.style.display=v.question&&!v.feedback&&!v.paused?'block':'none';skip.disabled=!v.ready||v.busy||!!v.feedback}
  if(reset){reset.disabled=true;reset.title='Статистика хранится на сервере'}
  if(toggle){toggle.disabled=v.busy||!!v.active;toggle.checked=v.timed}
  mod.querySelectorAll('.quiz-tab').forEach(t=>{const selected=t.dataset.quiz===v.category;t.classList.toggle('active',selected);t.setAttribute('aria-pressed',String(selected));t.disabled=!!v.active||v.busy||!v.ready});
  const key=JSON.stringify({...v,seconds:0});if(lastKey===key){const t=d.getElementById('managedQuizSeconds');if(t)t.textContent=v.seconds+' сек';const f=container.querySelector('.quiz95-time-fill');if(f)f.style.width=v.seconds/30*100+'%';return}lastKey=key;
  if(!v.ready){container.innerHTML='<div class="quiz95-intro"><span>БЕЗОПАСНАЯ СИНХРОНИЗАЦИЯ</span><h3>'+esc(v.busy?'Проверяем профиль…':'Нужна синхронизация')+'</h3><p>'+esc(v.error?'Операция не подтверждена. Повторите синхронизацию: '+v.error:'Награды не начисляются без подтверждения сервера.')+'</p>'+(!v.busy?button('refresh','Синхронизировать'):'')+'</div>';return}
  if(v.summary){const s=v.summary,total=s.correct+s.wrong+s.skipped,p=total?Math.round(s.correct*100/total):0;container.innerHTML='<div class="quiz95-summary"><span>РЕЗУЛЬТАТ РАУНДА</span><h3>Викторина завершена!</h3><div class="quiz95-ring" style="--score:'+p+'%"><div><strong>'+p+'%</strong><small>Верных ответов</small></div></div><div class="quiz95-stats"><div><b>'+s.correct+'</b><small>Правильно</small></div><div><b>'+s.wrong+'</b><small>Ошибок</small></div><div><b>'+s.skipped+'</b><small>Пропущено</small></div></div><p>Сервер подтвердил начисление '+s.roundXP+' XP.</p></div>';return}
  if(!v.active){container.innerHTML='<div class="quiz95-intro"><span>ПРОВЕРЬ СЕБЯ</span><h3>'+esc(categories[v.category])+'</h3><p>12 вопросов определяются сервером. Осталось раундов сегодня: '+v.remainingStarts+'.</p></div>';return}
  if(v.paused){container.innerHTML='<div class="quiz95-intro quiz95-pause"><span>ПАУЗА</span><h3>Викторина на паузе</h3><p>Серверный раунд сохранён.</p>'+button('resume','Продолжить')+button('abandon','Завершить без XP')+'</div>';return}
  if(!v.question){container.innerHTML='<div class="quiz95-intro"><h3>Все 12 ответов приняты</h3><p>Подтвердите завершение раунда.</p>'+button('next','Посмотреть результат')+button('abandon','Завершить без XP')+'</div>';return}
  const q=v.question,f=v.feedback,n=f?v.active.position:v.active.position+1;
  let h='<div class="quiz95-top"><div><small>РАУНД ВИКТОРИНЫ</small><b>'+esc(categories[v.category])+'</b></div><span>Вопрос <strong>'+n+'/12</strong></span></div><div class="quiz95-progress" style="--total:12">'+Array.from({length:12},(_,i)=>'<i class="'+(i<v.active.position?'done':i===v.active.position?'current':'')+'"></i>').join('')+'</div><div class="quiz95-time"><span>'+(v.timed?'◷ <b id="managedQuizSeconds">'+v.seconds+' сек</b>':'✦ Без ограничения времени')+'</span>'+(!f&&!v.busy?button('pause','Ⅱ Пауза'):'')+'</div>'+(v.timed?'<div class="quiz95-time-track"><i class="quiz95-time-fill" style="width:'+v.seconds/30*100+'%"></i></div>':'')+'<div class="quiz95-question"><small>ВОПРОС '+n+'</small><h3>'+esc(q.text)+'</h3></div><div class="quiz95-answers">';
  q.answers.forEach((text,i)=>{const correct=f&&i===f.correctAnswer,wrong=f&&!f.correct&&i===f.chosen;h+='<button type="button" class="quiz-answer quiz95-answer ios-button secondary'+(correct?' correct':wrong?' wrong':'')+'" data-managed-answer="'+i+'" '+(f||v.busy?'disabled':'')+'><span class="quiz95-letter">'+['А','Б','В','Г'][i]+'</span><span class="quiz95-answer-text">'+esc(text)+'</span><span>'+(correct?'✓':wrong?'×':'')+'</span></button>'});
  h+='</div>';if(f)h+='<aside class="quiz95-feedback '+(f.correct?'correct':'wrong')+'" role="status"><b>'+esc(f.correct?'✓ Верно!':f.skipped?'Пропущено':'Не совсем')+'</b><p>Правильный ответ: <strong>'+esc(q.answers[f.correctAnswer])+'</strong></p><small>Подтверждено сервером.</small></aside>'+button('next',v.active.position===12?'Посмотреть результат':'Следующий вопрос');
  if(v.busy)h+='<p role="status">Ожидаем подтверждение сервера…</p>';else h+=button('abandon','Завершить без XP');
  container.innerHTML=h;
 }
 controller=createController({session,profile,alive,onView:render});
 // Capture only the managed module; stop its existing legacy delegated events.
 mod.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const cmd=b.dataset.managedCommand,choice=b.dataset.managedAnswer,cat=b.dataset.quiz;if(!cmd&&choice===undefined&&!cat&&![start,skip,reset].includes(b))return;e.preventDefault();e.stopImmediatePropagation();
  if(b.disabled)return;if(cat)controller.choose(cat);else if(b===start)controller.start();else if(b===skip)controller.answer(null);else if(choice!==undefined)controller.answer(Number(choice));else if(cmd==='refresh')controller.refresh();else if(cmd==='next')controller.next();else if(cmd==='pause')controller.pause();else if(cmd==='resume')controller.resume();else if(cmd==='abandon')controller.abandon();}, {capture:true,...opt});
 toggle?.addEventListener('change',e=>{e.stopImmediatePropagation();controller.setTimed(e.target.checked)},{capture:true,...opt});
 d.addEventListener('visibilitychange',()=>{if(d.hidden)controller.pause()},opt);root.addEventListener('offline',cleanup,opt);root.addEventListener('pagehide',cleanup,opt);
 timer=setInterval(()=>{if(!alive())cleanup();else controller.tick()},200);
 controller.refresh();return Object.freeze({dispose:cleanup});
}
return Object.freeze({createController,mount});
});
