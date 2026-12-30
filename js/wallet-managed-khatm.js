/* Emulator-only managed personal Khatm: existing controls, confirmed server receipts. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.KunWalletManagedKhatm=api;})(typeof window!=='undefined'?window:globalThis,function(root){
'use strict';
// Generated from the exact pinned Quran coverage table, page first verse only.
const PAGE_FIRST=[null,[1,1],[2,1],[2,6],[2,17],[2,25],[2,30],[2,38],[2,49],[2,58],[2,62],[2,70],[2,77],[2,84],[2,89],[2,94],[2,102],[2,106],[2,113],[2,120],[2,127],[2,135],[2,142],[2,146],[2,154],[2,164],[2,170],[2,177],[2,182],[2,187],[2,191],[2,197],[2,203],[2,211],[2,216],[2,220],[2,225],[2,231],[2,234],[2,238],[2,246],[2,249],[2,253],[2,257],[2,260],[2,265],[2,270],[2,275],[2,282],[2,283],[3,1],[3,10],[3,16],[3,23],[3,30],[3,38],[3,46],[3,53],[3,62],[3,71],[3,78],[3,84],[3,92],[3,101],[3,109],[3,116],[3,122],[3,133],[3,141],[3,149],[3,154],[3,158],[3,166],[3,174],[3,181],[3,187],[3,195],[4,1],[4,7],[4,12],[4,15],[4,20],[4,24],[4,27],[4,34],[4,38],[4,45],[4,52],[4,60],[4,66],[4,75],[4,80],[4,87],[4,92],[4,95],[4,102],[4,106],[4,114],[4,122],[4,128],[4,135],[4,141],[4,148],[4,155],[4,163],[4,171],[4,176],[5,3],[5,6],[5,10],[5,14],[5,18],[5,24],[5,32],[5,37],[5,42],[5,46],[5,51],[5,58],[5,65],[5,71],[5,77],[5,83],[5,90],[5,96],[5,104],[5,109],[5,114],[6,1],[6,9],[6,19],[6,28],[6,36],[6,45],[6,53],[6,60],[6,69],[6,74],[6,82],[6,91],[6,95],[6,102],[6,111],[6,119],[6,125],[6,132],[6,138],[6,143],[6,147],[6,152],[6,158],[7,1],[7,12],[7,23],[7,31],[7,38],[7,44],[7,52],[7,58],[7,68],[7,74],[7,82],[7,88],[7,96],[7,105],[7,121],[7,131],[7,138],[7,144],[7,150],[7,156],[7,160],[7,164],[7,171],[7,179],[7,188],[7,196],[8,1],[8,9],[8,17],[8,26],[8,34],[8,41],[8,46],[8,53],[8,62],[8,70],[9,1],[9,7],[9,14],[9,21],[9,27],[9,32],[9,37],[9,41],[9,48],[9,55],[9,62],[9,69],[9,73],[9,80],[9,87],[9,94],[9,100],[9,107],[9,112],[9,118],[9,123],[10,1],[10,7],[10,15],[10,21],[10,26],[10,34],[10,43],[10,54],[10,62],[10,71],[10,79],[10,89],[10,98],[10,107],[11,6],[11,13],[11,20],[11,29],[11,38],[11,46],[11,54],[11,63],[11,72],[11,82],[11,89],[11,98],[11,109],[11,118],[12,5],[12,15],[12,23],[12,31],[12,38],[12,44],[12,53],[12,64],[12,70],[12,79],[12,87],[12,96],[12,104],[13,1],[13,6],[13,14],[13,19],[13,29],[13,35],[13,43],[14,6],[14,11],[14,19],[14,25],[14,34],[14,43],[15,1],[15,16],[15,32],[15,52],[15,71],[15,91],[16,7],[16,15],[16,27],[16,35],[16,43],[16,55],[16,65],[16,73],[16,80],[16,88],[16,94],[16,103],[16,111],[16,119],[17,1],[17,8],[17,18],[17,28],[17,39],[17,50],[17,59],[17,67],[17,76],[17,87],[17,97],[17,105],[18,5],[18,16],[18,21],[18,28],[18,35],[18,46],[18,54],[18,62],[18,75],[18,84],[18,98],[19,1],[19,12],[19,26],[19,39],[19,52],[19,65],[19,77],[19,96],[20,13],[20,38],[20,52],[20,65],[20,77],[20,88],[20,99],[20,114],[20,126],[21,1],[21,11],[21,25],[21,36],[21,45],[21,58],[21,73],[21,82],[21,91],[21,102],[22,1],[22,6],[22,16],[22,24],[22,31],[22,39],[22,47],[22,56],[22,65],[22,73],[23,1],[23,18],[23,28],[23,43],[23,60],[23,75],[23,90],[23,105],[24,1],[24,11],[24,21],[24,28],[24,32],[24,37],[24,44],[24,54],[24,59],[24,62],[25,3],[25,12],[25,21],[25,33],[25,44],[25,56],[25,68],[26,1],[26,20],[26,40],[26,61],[26,84],[26,112],[26,137],[26,160],[26,184],[26,207],[27,1],[27,14],[27,23],[27,36],[27,45],[27,56],[27,64],[27,77],[27,89],[28,6],[28,14],[28,22],[28,29],[28,36],[28,44],[28,51],[28,60],[28,71],[28,78],[28,85],[29,7],[29,15],[29,24],[29,31],[29,39],[29,46],[29,53],[29,64],[30,6],[30,16],[30,25],[30,33],[30,42],[30,51],[31,1],[31,12],[31,20],[31,29],[32,1],[32,12],[32,21],[33,1],[33,7],[33,16],[33,23],[33,31],[33,36],[33,44],[33,51],[33,55],[33,63],[34,1],[34,8],[34,15],[34,23],[34,32],[34,40],[34,49],[35,4],[35,12],[35,19],[35,31],[35,39],[35,45],[36,13],[36,28],[36,41],[36,55],[36,71],[37,1],[37,25],[37,52],[37,77],[37,103],[37,127],[37,154],[38,1],[38,17],[38,27],[38,43],[38,62],[38,84],[39,6],[39,11],[39,22],[39,32],[39,41],[39,48],[39,57],[39,68],[39,75],[40,8],[40,17],[40,26],[40,34],[40,41],[40,50],[40,59],[40,67],[40,78],[41,1],[41,12],[41,21],[41,30],[41,39],[41,47],[42,1],[42,11],[42,16],[42,23],[42,32],[42,45],[42,52],[43,11],[43,23],[43,34],[43,48],[43,61],[43,74],[44,1],[44,19],[44,40],[45,1],[45,14],[45,23],[45,33],[46,6],[46,15],[46,21],[46,29],[47,1],[47,12],[47,20],[47,30],[48,1],[48,10],[48,16],[48,24],[48,29],[49,5],[49,12],[50,1],[50,16],[50,36],[51,7],[51,31],[51,52],[52,15],[52,32],[53,1],[53,27],[53,45],[54,7],[54,28],[54,50],[55,17],[55,41],[55,68],[56,17],[56,51],[56,77],[57,4],[57,12],[57,19],[57,25],[58,1],[58,7],[58,12],[58,22],[59,4],[59,10],[59,17],[60,1],[60,6],[60,12],[61,6],[62,1],[62,9],[63,5],[64,1],[64,10],[65,1],[65,6],[66,1],[66,8],[67,1],[67,13],[67,27],[68,16],[68,43],[69,9],[69,35],[70,11],[70,40],[71,11],[72,1],[72,14],[73,1],[73,20],[74,18],[74,48],[75,20],[76,6],[76,26],[77,20],[78,1],[78,31],[79,16],[80,1],[81,1],[82,1],[83,7],[83,35],[85,1],[86,1],[87,16],[89,1],[89,24],[91,1],[92,15],[95,1],[97,1],[98,8],[100,10],[103,1],[106,1],[109,1],[112,1]],SURAH_FIRST=[null,1,2,50,77,106,128,151,177,187,208,221,235,249,255,262,267,282,293,305,312,322,332,342,350,359,367,377,385,396,404,411,415,418,428,434,440,446,453,458,467,477,483,489,496,499,502,507,511,515,518,520,523,526,528,531,534,537,542,545,549,551,553,554,556,558,560,562,564,566,568,570,572,574,575,577,578,580,582,583,585,586,587,587,589,590,591,591,592,593,594,595,595,596,596,597,597,598,598,599,599,600,600,601,601,601,602,602,602,603,603,603,604,604,604];
const clone=x=>x==null?x:JSON.parse(JSON.stringify(x)),uint=x=>Number.isSafeInteger(x)&&x>=0,range=(x,n)=>Number.isInteger(x)&&x>=1&&x<=n;
const SURAH_TOTALS=[0,7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
const offsets=SURAH_TOTALS.map((_,s)=>SURAH_TOTALS.slice(0,s).reduce((a,b)=>a+b,0));
function ordinal(s,a){return range(s,114)&&range(a,SURAH_TOTALS[s])?offsets[s]+a:0;}
function validReaderPage(page,model){if(!range(page,604)||model?.page!==page||!Array.isArray(model.ayahs))return false;const first=ordinal(...PAGE_FIRST[page]),end=page===604?offsets[114]+SURAH_TOTALS[114]+1:ordinal(...PAGE_FIRST[page+1]);return model.ayahs.length===end-first&&model.ayahs.every((v,i)=>ordinal(v?.s,v?.a)===first+i);}
// Legacy coverage rewards share the same pinned canonical page geometry.
 // Do not infer completion from an API's untrusted numberOfAyahs or cached
 // partial page. The cache stores metadata only, never replacement text.
 function validCoverageRows(page,rows){
  return Array.isArray(rows)&&validReaderPage(page,{page,ayahs:rows.map(r=>({s:r?.surah,a:r?.ayah}))})&&rows.every(r=>r.total===SURAH_TOTALS[r.surah]);
 }
 function coverageRowsFromRemote(page,data){
  if(!range(page,604)||data?.number!==page||data.edition?.identifier!=='quran-uthmani'||!Array.isArray(data.ayahs))return null;
  const rows=[];
  for(const a of data.ayahs){
   const s=a?.surah?.number,n=a?.numberInSurah,total=a?.surah?.numberOfAyahs;
   if(a?.page!==page||ordinal(s,n)!==a?.number||typeof a.text!=='string'||!a.text.trim())return null;
   rows.push({surah:s,ayah:n,total});
  }
  return validCoverageRows(page,rows)?rows:null;
 }
function createController({session,profile,alive=()=>true,onView=()=>{}}){
 let blocked=true,busy=false,closed=false,error='';
 const current=()=>!closed&&alive(),state=()=>profile.walletKhatmState,khatm=()=>profile.khatm;
 const valid=()=>!!(state()&&uint(state().round)&&uint(state().version)&&khatm()&&range(khatm().currentPage,604)&&range(khatm().currentSura,114)&&range(khatm().currentAyah,286)&&[7,10,30,60].includes(khatm().period));
 const ready=()=>current()&&!blocked&&session.isReady()&&valid();
 function view(){return current()?{ready:ready(),busy,error,khatm:valid()?clone(khatm()):null,round:state()?.round,version:state()?.version}: {ready:false,busy:false,error:'',khatm:null};}
 const emit=()=>{if(current())onView(view())};
 async function refresh(){if(!current()||busy)return false;busy=true;blocked=true;error='';emit();try{await session.refresh();if(!current())return false;if(!session.isReady()||!valid())throw Error('wallet-refresh-required');blocked=false;return true;}catch(e){if(current())error=e.message||'wallet-unavailable';return false;}finally{if(current()){busy=false;emit();}}}
 async function send(req){
  if(!ready()||busy)return false;busy=true;error='';emit();
  try{const r=(await session.submitQuran(req))?.receipt;if(!current())return false;if(!r||r.kind!==req.kind||!valid())throw Error('invalid-wallet-receipt');
   if(req.kind==='khatmCommand'&&(r.round!==state().round||r.version!==state().version||r.version!==req.command.version+1))throw Error('invalid-wallet-receipt');
   if(req.kind==='khatmCommand'&&req.command.kind==='reset'&&(khatm().readPages!==0||khatm().currentPage!==1||khatm().currentSura!==1||khatm().currentAyah!==1||!Array.isArray(state().activePages)||state().activePages.length!==0||!Array.isArray(khatm().confirmedSurahs)||khatm().confirmedSurahs.length!==0))throw Error('invalid-wallet-reset-receipt');
   if(req.kind==='attestQuranCoverage'&&(!Array.isArray(r.newCards)||!uint(r.added)||r.attested!==true))throw Error('invalid-wallet-receipt');
   return true;
  }catch(e){if(current()){blocked=true;error=e.message||'wallet-unavailable';}return false;}finally{if(current()){busy=false;emit();}}
 }
 function command(kind,fields={}){if(!ready()||busy)return Promise.resolve(false);return send({kind:'khatmCommand',command:{kind,...fields,round:state().round,version:state().version}});}
 function positionPage(page){if(!range(page,604)||!valid())return Promise.resolve(false);const [sura,ayah]=PAGE_FIRST[page];return command('position',{page,sura,ayah,period:khatm().period});}
 function selectSurah(sura){if(!range(sura,114)||!valid())return Promise.resolve(false);return command('position',{page:SURAH_FIRST[sura],sura,ayah:1,period:khatm().period});}
 function period(period){if(![7,10,30,60].includes(period)||!valid())return Promise.resolve(false);const k=khatm();return command('position',{page:k.currentPage,sura:k.currentSura,ayah:k.currentAyah,period});}
 function advance(count){return [1,20].includes(count)&&valid()?command('advance',{from:khatm().currentPage,count}):Promise.resolve(false)}
 function savePosition(){if(!valid())return Promise.resolve(false);const k=khatm();return command('position',{page:k.currentPage,sura:k.currentSura,ayah:k.currentAyah,period:k.period});}
 function completeSurah(){return valid()?command('surah',{sura:khatm().currentSura}):Promise.resolve(false);}
 function attestCoverage(pages){return Array.isArray(pages)&&pages.length>0&&pages.length<=20&&pages.every(x=>range(x,604))&&new Set(pages).size===pages.length?send({kind:'attestQuranCoverage',pages:[...pages].sort((a,b)=>a-b)}):Promise.resolve(false);}
 function readerState({page,model,context}={}){
  const loaded=context==='main'&&validReaderPage(page,model),cooling=!!khatm()?.lastCompletion&&Date.now()-Date.parse(khatm().lastCompletion)<7*86400000;
  const atKhatm=loaded&&valid()&&khatm().currentPage===page&&!cooling;
  const coverage=profile.surahReadCoverage,covered=loaded&&model.ayahs.every(a=>Array.isArray(coverage?.[a.s]?.ayahs)&&coverage[a.s].ayahs.includes(a.a));
  return {ready:loaded&&ready()&&!busy,busy,done:covered&&!atKhatm,atKhatm};
 }
 function readPage(input){if(input?.auto)return Promise.resolve(false);const st=readerState(input);if(!st.ready||st.done)return Promise.resolve(false);return st.atKhatm?advance(1):attestCoverage([input.page]);}
 return Object.freeze({view,refresh,advance,positionPage,selectSurah,period,savePosition,completeSurah,readerState,readPage,undo:()=>command('undo'),reset:()=>command('reset'),attestCoverage,dispose:()=>{closed=true;}});
}
function mount({host,auth,gate,gateToken,profile,isProfileCurrent=()=>true,initialEntry=null,onClose=()=>{}}={}){
 const d=root.document,S=root.KunWalletSession,mod=d?.getElementById('module-khatm');if(!host||!S?.managedMode(root.location,auth)||!mod?.parentNode)return null;
 const marker=d.createComment('managed-personal-khatm-placeholder');mod.parentNode.insertBefore(marker,mod);
 const oldActive=mod.classList.contains('active'),prevStyle=host.style.cssText,prevChildren=[...host.childNodes],ac=new AbortController(),opt={signal:ac.signal};
 let closed=false,controller=null,session=null,timer=null,reader=null;const oldDisabled=new Map(),user=auth.currentUser,alive=()=>!closed&&auth.currentUser===user&&gate.current(gateToken)&&gate.mode()==='managed'&&isProfileCurrent(profile)&&root.navigator?.onLine!==false;
 function cleanup(){if(closed)return;closed=true;ac.abort();clearInterval(timer);if(root.kunWalletManagedReader===reader){delete root.kunWalletManagedReader;root.kunWalletReaderClose?.();}controller?.dispose();session?.dispose();for(const [el,v] of oldDisabled)el.disabled=v;mod.classList.toggle('active',oldActive);mod.removeAttribute('data-managed-khatm');marker.parentNode?.insertBefore(mod,marker);marker.remove();host.style.cssText=prevStyle;host.replaceChildren(...prevChildren);onClose();}
 try{session=S.createManaged({auth,gate,gateToken,profile,isProfileCurrent})}catch(_){marker.remove();return null}
 const wrap=d.createElement('section');wrap.style.cssText='max-width:520px;width:100%;margin:auto;color:#f5ecd7';
 const back=d.createElement('button');back.type='button';back.className='ios-button secondary';back.textContent='Закрыть хатм';back.addEventListener('click',cleanup,opt);
 const banner=d.createElement('p');banner.textContent=S.managedMode(root.location,auth)==='fixture'?'Локальный проверяемый режим личного хатма · данные только тестовые':'Прогресс личного хатма подтверждается сервером';banner.style.cssText='text-align:center;color:#dacb98;font-size:12px';
 const status=d.createElement('p');status.setAttribute('role','status');status.style.cssText='text-align:center;color:#f5ecd7';
 const retry=d.createElement('button');retry.type='button';retry.className='ios-button secondary';retry.textContent='Синхронизировать';retry.addEventListener('click',()=>controller?.refresh(),opt);
 host.style.cssText='position:fixed;inset:0;z-index:2147483640;background:#071e17;overflow:auto;padding:16px;box-sizing:border-box';host.replaceChildren(wrap);const openReader=d.createElement('button');openReader.type='button';openReader.className='ios-button';openReader.textContent='Открыть Коран';openReader.addEventListener('click',()=>{if(controller?.view().ready&&!controller.view().busy&&alive())root.openQuranPage?.(profile.khatm.currentPage);},opt);wrap.append(back,banner,status,retry,openReader,mod);mod.classList.add('active');mod.dataset.managedKhatm='true';
 root.populateSuraSelect?.();
 const handlers={addPageBtn:()=>controller.advance(1),addJuzBtn:()=>controller.advance(20),completeSurahBtn:()=>root.confirm('Подтвердите прочтение текущей суры.')&&controller.completeSurah(),savePositionBtn:()=>controller.savePosition(),removePageBtn:()=>controller.undo(),khatmContinueBtn:()=>root.openQuranPage?.(profile.khatm.currentPage),resetKhatmBtn:()=>root.confirm('Начать личный хатм заново? Текущий прогресс будет сброшен, чтение начнётся с Аль-Фатихи (стр. 1, аят 1). Закладки, завершённые хатмы, карточки, звёзды и групповой хатм сохранятся.')&&controller.reset(),setPageBtn:()=>controller.positionPage(Number(d.getElementById('pageInput')?.value))};
 const selectors={suraSelect:v=>controller.selectSurah(Number(v)),khatmPeriod:v=>controller.period(Number(v))};
 function render(v){if(closed)return;if(!alive()){cleanup();return;}if(v.ready)root.updateKhatmUI?.();status.textContent=v.busy?'Проверяем ответ сервера…':v.error?'Нужна синхронизация: '+v.error:v.ready?'Состояние подтверждено сервером.':'Синхронизируйте профиль.';retry.disabled=v.busy;openReader.disabled=!v.ready||v.busy;if(root.kunWalletManagedReader===reader)root.kunWalletReaderRefresh?.();
  const cooling=!!profile.khatm?.lastCompletion&&Date.now()-Date.parse(profile.khatm.lastCompletion)<7*86400000;
  for(const b of mod.querySelectorAll('button,select,input')){if(!oldDisabled.has(b))oldDisabled.set(b,b.disabled);const known=Object.hasOwn(handlers,b.id)||Object.hasOwn(selectors,b.id)||b.id==='pageInput';b.disabled=!known||!v.ready||v.busy||cooling&&['addPageBtn','addJuzBtn','completeSurahBtn','removePageBtn','resetKhatmBtn'].includes(b.id);}
 }
 controller=createController({session,profile,alive,onView:render});
 reader=Object.freeze({active:alive,readerState:input=>controller.readerState(input),readPage:input=>controller.readPage(input)});root.kunWalletManagedReader=reader;
 mod.addEventListener('click',e=>{const b=e.target.closest('button,a,[onclick]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();if(!b.disabled&&Object.hasOwn(handlers,b.id))handlers[b.id]();},{capture:true,...opt});
 mod.addEventListener('change',e=>{const b=e.target;if(!b?.id)return;if(b.id==='pageInput')return;e.stopImmediatePropagation();if(!b.disabled&&Object.hasOwn(selectors,b.id))selectors[b.id](b.value);},{capture:true,...opt});
 root.addEventListener('offline',cleanup,opt);root.addEventListener('pagehide',cleanup,opt);timer=setInterval(()=>{if(!alive())cleanup()},250);
 controller.refresh().then(ok=>{if(ok&&alive()&&initialEntry==='reader')root.openQuranReader?.();});return Object.freeze({dispose:cleanup});
}
return Object.freeze({createController,mount,validReaderPage,validCoverageRows,coverageRowsFromRemote});
});
