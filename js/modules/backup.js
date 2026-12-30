// ========== v58: Данные и бэкап — рабочее сохранение прогресса на телефон ==========
(function(){
var FORMAT='kunmusliman-backup',VER=4;
var DEVICE_KEYS=['muslim_tracker_theme','kun_lang_v1','qr_s','kun_deck_reciter','kun_deck_click','kun_deck_ambience_volume','quran_font','quran_size','quran_color','tasbih_sound','tasbih_mode','kun-zikr-view','kun.azkar.showTranslation','kun.azkar.showTranscription'];
var PRIVATE_FIELDS=new Set(['email','uid','phone','phoneNumber','adminGiftSyncAt','walletVersion']);
function T(s){return (window.kunT&&window.kunT(s))||s;}
function note(m){try{if(typeof showNotification==='function')showNotification(m);else alert(m);}catch(e){}}
function UD(){try{if(typeof userData!=='undefined'&&userData)return userData;}catch(e){}return window.userData||(window.userData={});}
function scope(){
  if(window.kunDeletingAccount||window.kunManagedDeletionActive)return null;
  try{
    if(currentUser&&auth.currentUser?.uid===currentUser.uid&&!!auth.currentUser.isAnonymous===!!currentUser.isAnonymous&&activeProfile?.uid===currentUser.uid&&
       ((window.__kunEntryReady&&window.__kunEntryUid===currentUser.uid)||(!currentUser.isAnonymous&&window.kunManagedReadAllowed?.()===true)))
      return {kind:currentUser.isAnonymous?'guest':'account',uid:currentUser.uid,data:UD()};
    if(!currentUser&&!auth.currentUser&&offlineGuest&&window.__kunEntryReady)return {kind:'guest',uid:null,data:UD()};
  }catch(e){}
  return null;
}
function sameScope(before){var now=scope();return now&&before&&now.kind===before.kind&&now.uid===before.uid&&now.data===before.data;}
function isRecord(o){return !!o&&typeof o==='object'&&!Array.isArray(o);}
function safeTree(o,depth){
  if(depth>32)throw Error(T('Некорректная структура копии'));
  if(o&&typeof o==='object')Object.keys(o).forEach(function(k){if(k==='__proto__'||k==='constructor'||k==='prototype')throw Error(T('Некорректный ключ копии'));safeTree(o[k],depth+1);});
}
function store(){var o={};DEVICE_KEYS.forEach(function(k){try{var v=localStorage.getItem(k);if(typeof v==='string'&&v.length<=250000)o[k]=v;}catch(e){}});return o;}
function pack(){
  var owner=scope();if(!owner)throw Error(T('Дождитесь загрузки текущего профиля'));
  var sd={};try{if(typeof specialDaysCounters!=='undefined')sd=JSON.parse(JSON.stringify(specialDaysCounters));}catch(e){}
  var data=JSON.parse(JSON.stringify(owner.data));PRIVATE_FIELDS.forEach(function(k){delete data[k];});
  // Device-wide reader history may belong to another account, so only
  // device preferences are copied. This does not erase the existing history.
  var storage=store();
  return {format:FORMAT,backupVersion:VER,app:'Kunmusliman',profile:owner.kind,exportDate:new Date().toISOString(),userData:data,specialDaysCounters:sd,appStorage:storage};
}
function fname(){return 'kunmusliman-backup-'+new Date().toISOString().slice(0,10)+'.json';}
function download(text,name){
  var blob=new Blob([text],{type:'application/json'});
  var url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=name;a.style.display='none';document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(url);},4000);
}
function doExport(){
  var text,name=fname();
  try{text=JSON.stringify(pack(),null,2);}catch(e){note(T('Не удалось создать копию')+': '+e.message);return;}
  try{localStorage.setItem('kunmusliman_last_local_backup',new Date().toISOString());}catch(e){}
  var file=null;try{file=new File([text],name,{type:'application/json'});}catch(e){}
  if(file&&navigator.canShare&&navigator.share&&navigator.canShare({files:[file]})){
    // На телефоне открывается системное меню «Сохранить в Файлы / отправить»
    navigator.share({files:[file],title:'Kunmusliman backup'}).then(function(){note(T('Резервная копия создана'));}).catch(function(e){if(e&&e.name==='AbortError')return;download(text,name);note(T('Резервная копия создана'));});
    return;
  }
  download(text,name);note(T('Резервная копия создана'));
}
function copyText(){
  var text;try{text=JSON.stringify(pack());}catch(e){note(T('Не удалось создать копию')+': '+e.message);return;}
  function ok(){note(T('Скопировано. Вставьте в заметки или отправьте себе'));}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(ok).catch(fallback);}else fallback();
  function fallback(){var t=document.createElement('textarea');t.value=text;t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();try{document.execCommand('copy');ok();}catch(e){note(T('Не удалось скопировать'));}t.remove();}
}
function restore(parsed,owner){
  owner=owner||scope();
  if(!sameScope(owner))throw Error(T('Дождитесь загрузки текущего профиля'));
  // An unsigned file must never replace a registered account or its wallet.
  if(owner.kind!=='guest')throw Error(T('Для аккаунта используйте восстановление из облака'));
  var incoming=parsed&&(parsed.userData||(parsed.format?null:parsed));
  if(!isRecord(incoming)||!Object.keys(incoming).length)throw new Error(T('В файле нет данных приложения'));
  if(parsed.format&&parsed.format!==FORMAT)throw new Error(T('Неизвестный формат'));
  if(parsed.backupVersion>=4&&parsed.profile!=='guest'||parsed.profile==='account')throw Error(T('Эта копия не принадлежит гостевому режиму'));
  safeTree(parsed,0);
  var defaults=JSON.parse(initialData);
  Object.keys(defaults).forEach(function(k){
    if(!Object.prototype.hasOwnProperty.call(incoming,k))return;
    var val=incoming[k],base=defaults[k];
    if(Array.isArray(base)?!Array.isArray(val):isRecord(base)?!isRecord(val):typeof base==='number'?typeof val!=='number'||!Number.isFinite(val)||val<0:typeof base==='boolean'?typeof val!=='boolean':false)throw Error(T('Некорректные данные копии'));
  });
  // Unlabelled old-format copies are still supported in guest mode, but their
  // arbitrary storage keys are never restored.
  var draft=Object.assign(defaults,JSON.parse(JSON.stringify(incoming)));PRIVATE_FIELDS.forEach(function(k){delete draft[k];});
  var st=parsed.appStorage||parsed.localStorage,sd=parsed.specialDaysCounters;
  if(!confirm(T('Восстановить гостевые данные из копии? Текущий гостевой прогресс будет заменён.')))return false;
  if(!sameScope(owner))throw Error(T('Профиль изменился. Повторите попытку'));
  // Preserve the previous guest state before any write. If storage is
  // unavailable or full, keep the current progress intact.
  try{localStorage.setItem('kunmusliman_before_guest_restore_v4',JSON.stringify(pack()));}catch(e){throw Error(T('Не удалось сохранить страховочную копию. Освободите место и повторите попытку'));}
  var ud=owner.data;
  if(isRecord(st))DEVICE_KEYS.forEach(function(k){if(typeof st[k]==='string'&&st[k].length<=250000)try{localStorage.setItem(k,st[k]);}catch(e){}});
  Object.keys(ud).forEach(function(k){delete ud[k];});Object.assign(ud,draft);
  if(isRecord(sd))try{if(typeof specialDaysCounters!=='undefined')Object.keys(specialDaysCounters).forEach(function(k){if(Number.isSafeInteger(sd[k])&&sd[k]>=0)specialDaysCounters[k]=sd[k];});}catch(e){}
  try{if(typeof ensureFullDataStructure==='function')ensureFullDataStructure();}catch(e){}
  try{if(typeof saveLocalBackup==='function')saveLocalBackup();if(typeof saveUserData==='function')saveUserData();}catch(e){}
  note(T('Данные восстановлены'));
  setTimeout(function(){if(sameScope(owner))location.reload();},900);
  return true;
}
function importText(txt,owner){
  try{if(typeof txt!=='string'||txt.length>15*1024*1024)throw Error(T('Файл слишком большой'));restore(JSON.parse(txt),owner);}catch(e){alert(T('Не удалось восстановить копию')+': '+e.message);}
}
// Делегирование: работает и когда меню «Данные» открыто в оверлее
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('#exportDataBtn,#importDataBtn,#copyDataBtn,#pasteDataBtn');if(!b)return;
  e.stopImmediatePropagation();e.preventDefault();
  if(b.id==='exportDataBtn')doExport();
  else if(b.id==='copyDataBtn')copyText();
  else if(b.id==='importDataBtn'){var owner=scope();if(!owner||owner.kind!=='guest'){note(T('Для аккаунта используйте восстановление из облака'));return;}var f=document.querySelector('#settingsDataOverlay #importFileInput')||document.getElementById('importFileInput');if(f){f.value='';f.__kunBackupOwner=owner;f.click();}}
  else if(b.id==='pasteDataBtn'){var owner=scope();if(!owner||owner.kind!=='guest'){note(T('Для аккаунта используйте восстановление из облака'));return;}var t=prompt(T('Вставьте скопированные данные'));if(t)importText(t,owner);}
},true);
document.addEventListener('change',function(e){
  if(!e.target||e.target.id!=='importFileInput')return;
  e.stopImmediatePropagation();
  var f=e.target.files&&e.target.files[0];if(!f)return;
  if(f.size>15*1024*1024){alert(T('Файл слишком большой'));return;}
  var owner=e.target.__kunBackupOwner||scope();delete e.target.__kunBackupOwner;var r=new FileReader();r.onload=function(){importText(r.result,owner);};r.onerror=function(){alert(T('Не удалось прочитать файл'));};r.readAsText(f);
},true);
// Добавляем кнопки «Скопировать / Вставить» (запасной путь, если системное меню недоступно)
function addExtra(){
  var imp=document.getElementById('importDataBtn');if(!imp||document.getElementById('copyDataBtn'))return;
  var cs='border-radius:12px;padding:12px;background:var(--set-card,rgba(255,255,255,0.04));border:1px solid rgba(255,255,255,0.1);color:var(--set-mute,rgba(255,255,255,0.6))';
  var c=document.createElement('button');c.className='ios-button';c.id='copyDataBtn';c.style.cssText=cs;c.textContent='Скопировать данные текстом';
  var p=document.createElement('button');p.className='ios-button';p.id='pasteDataBtn';p.style.cssText=cs;p.textContent='Вставить данные из текста';
  imp.parentNode.insertBefore(c,imp.nextSibling);imp.parentNode.insertBefore(p,c.nextSibling);
}
addExtra();document.addEventListener('DOMContentLoaded',addExtra);
window.kunExportBackup=doExport;
})();
