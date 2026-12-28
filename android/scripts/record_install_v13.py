import os,subprocess as sp,time,pathlib,xml.etree.ElementTree as ET,re,json,signal
out=pathlib.Path(os.environ['RUNNER_TEMP'])/'footage';out.mkdir(exist_ok=True)
pkg='com.kunmusliman.app';url='https://kunmusliman-telegram-mgmdov.vercel.app/'
apk='https://github.com/Mgmdov/Kunmusliman/releases/download/android-v1.3/KunMusliman-1.3.apk'
report={'scope':'real Android emulator screen recording; public site and original signed release; no Telegram account or personal data','mini_app':False,'browser_download':False,'installer_ui':False,'app_opened':False}
def adb(*a,timeout=60,check=True):
 r=sp.run(['adb',*a],capture_output=True,timeout=timeout,check=check);return r.stdout
def sh(*a,**kw):return adb('shell',*a,**kw).decode('utf-8','replace')
def shot(name): (out/(name+'.png')).write_bytes(adb('exec-out','screencap','-p'))
def nodes(name='last'):
 sh('uiautomator','dump','/sdcard/kun-ui.xml',check=False,timeout=20);x=adb('shell','cat','/sdcard/kun-ui.xml',check=False);(out/(name+'.xml')).write_bytes(x)
 try: return list(ET.fromstring(x).iter('node'))
 except: return []
def label(n):return (n.get('text','')+' '+n.get('content-desc','')).strip()
def tap(name,terms,timeout=20,exact=False,optional=False):
 deadline=time.monotonic()+timeout
 while time.monotonic()<deadline:
  for n in nodes(name):
   l=label(n)
   if not l or not any(l.casefold()==s.casefold() if exact else s.casefold() in l.casefold() for s in terms):continue
   b=re.findall(r'\d+',n.get('bounds',''))
   if len(b)!=4:continue
   x,y,x2,y2=map(int,b)
   if x2>x and y2>y and (x2-x)<1000 and not (y2-y>700):
    print(name,l,flush=True);sh('input','tap',str((x+x2)//2),str((y+y2)//2));time.sleep(1.0);return True
  time.sleep(1)
 if optional:return False
 shot(name+'-not-found');raise RuntimeError('No control: '+name)
def contains(name,terms,timeout=20):
 end=time.monotonic()+timeout
 while time.monotonic()<end:
  n=nodes(name)
  if any(any(k.casefold() in label(x).casefold() for k in terms) for x in n):return True
  time.sleep(1)
 return False
def record(name):
 p='/sdcard/'+name+'.mp4';proc=sp.Popen(['adb','shell','screenrecord','--size','720x1280','--bit-rate','6500000','--time-limit','180',p],stdout=sp.DEVNULL,stderr=sp.DEVNULL);time.sleep(1);return proc,p,name
def stop(rec):
 proc,p,name=rec;sh('pkill','-2','screenrecord',check=False);time.sleep(2)
 try:proc.wait(timeout=15)
 except sp.TimeoutExpired:proc.terminate()
 adb('pull',p,str(out/(name+'.mp4')),timeout=90,check=False)
def browser_setup():
 # Native browser, not a mock. No personal account used.
 sh('am','start','-W','-a','android.intent.action.VIEW','-d',url,timeout=45,check=False)
 time.sleep(5)
 for i in range(4):
  if contains('browser-ready',['Выберите версию','Скачать Android APK'],timeout=3):return True
  if not tap('chrome-first-run',['Use without an account','Continue without an account','Продолжить без аккаунта','Продолжить без входа','Без аккаунта','Без входа','Accept & continue','Accept and continue','Принять и продолжить','No thanks','Нет, спасибо','Нет спасибо','Не сейчас','Got it','Понятно','Continue'],timeout=5,optional=True):break
 time.sleep(3)
 return contains('mini-app',['Выберите версию','Скачать Android APK'],timeout=30)
def open_downloads():
 sh('am','start','-W','-a','android.intent.action.VIEW_DOWNLOADS',check=False);time.sleep(3)
 if contains('download-view',['KunMusliman-1.3.apk'],timeout=6):return True
 sh('am','start','-W','-a','android.intent.action.MAIN','-c','android.intent.category.APP_FILES',check=False);time.sleep(3)
 if contains('file-manager',['KunMusliman-1.3.apk'],timeout=5):return True
 if tap('downloads-tab',['Downloads','Загрузки'],timeout=12,optional=True):return contains('download-file',['KunMusliman-1.3.apk'],timeout=10)
 return False
try:
 sh('settings','put','system','show_touches','1');sh('settings','put','system','screen_off_timeout','600000')
 # Preconfigure permission in test environment only so the real installer can show its normal dialog.
 # No changes to any user device or app store.
 print('Installed browser packages:',sh('cmd','package','resolve-activity','--brief','-a','android.intent.action.VIEW','-d',url,check=False),flush=True)
 if browser_setup():
  report['mini_app']=True;shot('actual-miniapp')
  rec=record('01-miniapp-download')
  try:
   time.sleep(3)
   tap('download-button',['Скачать Android APK','Download Android APK'],timeout=15)
   time.sleep(2)
   tap('browser-download-confirm',['Download anyway','Скачать все равно','Скачать всё равно','Все равно скачать','Всё равно скачать','Download','Скачать'],timeout=10,optional=True,exact=True)
   if contains('download-complete',['Open','Открыть','Download complete','Загрузка завершена','KunMusliman-1.3.apk'],timeout=40):
    files=sh('ls','-l','/sdcard/Download/',check=False);report['browser_download']='KunMusliman-1.3.apk' in files
   time.sleep(2)
   shot('browser-after-download')
  finally:stop(rec)
 else:
  shot('browser-unavailable')
 # If download did not complete through the browser, copy the exact verified original APK
 # from the runner to the disposable emulator Downloads folder; don't label this a browser download.
 if not report['browser_download']:
  adb('push','KunMusliman-1.3.apk','/sdcard/Download/KunMusliman-1.3.apk',timeout=120)
  sh('am','broadcast','-a','android.intent.action.MEDIA_SCANNER_SCAN_FILE','-d','file:///sdcard/Download/KunMusliman-1.3.apk',check=False)
 # Use Android Downloads or file manager to start actual OS installer.
 if open_downloads():
  rec=record('02-install')
  try:
   time.sleep(2);tap('apk-file',['KunMusliman-1.3.apk'],timeout=15)
   time.sleep(1)
   if contains('unknown-source',['Settings','Настройки','unknown apps','неизвестных приложений','not allowed'],timeout=5):
    tap('source-settings',['Settings','Настройки'],timeout=8,optional=True,exact=True)
    time.sleep(2);tap('source-allow',['Allow from this source','Разрешить установку из этого источника','Разрешить из этого источника','Разрешить установку','Allow apps from this source'],timeout=10,optional=True)
    tap('permission-back',['Navigate up','Перейти вверх','Назад'],timeout=5,optional=True,exact=True);time.sleep(2)
    if not contains('install-after-permission',['Do you want to install','Install this app','Установить это приложение','Хотите установить это приложение','Установить приложение'],timeout=5):
     # Reopen downloaded APK from actual Downloads after source approval.
     if open_downloads():tap('apk-after-permission',['KunMusliman-1.3.apk'],timeout=12);time.sleep(2)
   if tap('install-button',['Install','Установить'],timeout=20,optional=True,exact=True):
    report['installer_ui']=True
    if tap('open-installed',['Open','Открыть'],timeout=70,optional=True,exact=True):report['app_opened']=True;time.sleep(5)
   shot('install-end')
  finally:stop(rec)
 else:shot('downloads-unavailable')
 # If installer UI could not be found, install exact app via ADB off-camera, then honestly record only launch.
 if not report['app_opened']:
  adb('install','-r','KunMusliman-1.3.apk',timeout=120,check=False)
  sh('am','force-stop',pkg,check=False);rec=record('03-actual-app')
  try:
   sh('am','start','-W','-n',pkg+'/.MainActivity',timeout=30,check=False);time.sleep(5)
   if contains('app-language',['Выберите язык','Русский','Choose language'],timeout=30):
    tap('russian',['Русский'],timeout=10,optional=True,exact=True);time.sleep(6)
   report['app_opened']=pkg in sh('dumpsys','window',check=False);shot('actual-app-launched')
  finally:stop(rec)
 else:
  rec=record('03-actual-app')
  try:
   time.sleep(1)
   if contains('app-language',['Выберите язык','Русский'],timeout=12):
    tap('russian',['Русский'],timeout=10,optional=True,exact=True);time.sleep(5)
   shot('actual-app-launched');time.sleep(2)
  finally:stop(rec)
finally:
 (out/'report.json').write_text(json.dumps(report,indent=2,ensure_ascii=False));print(json.dumps(report,ensure_ascii=False),flush=True)
