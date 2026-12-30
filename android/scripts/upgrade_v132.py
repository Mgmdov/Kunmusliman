import json, os, pathlib, re, subprocess as sp, time, xml.etree.ElementTree as ET, datetime, zipfile
out=pathlib.Path(os.environ['RUNNER_TEMP'])/'proof';out.mkdir(exist_ok=True)
pkg='com.kunmusliman.app'
def adb(*args,timeout=45,check=True):return sp.run(['adb',*args],capture_output=True,timeout=timeout,check=check).stdout
def sh(*a,**kw): return adb('shell',*a,**kw).decode('utf-8','replace')
def cap(name):
 (out/(name+'.png')).write_bytes(adb('exec-out','screencap','-p'))
 (out/(name+'-window.txt')).write_text(sh('dumpsys','window'))
def nodes(name):
 adb('shell','uiautomator','dump','/sdcard/kun-ui.xml',timeout=30,check=False)
 xml=adb('shell','cat','/sdcard/kun-ui.xml',check=False);(out/(name+'.xml')).write_bytes(xml)
 try:return list(ET.fromstring(xml).iter('node'))
 except:return []
def tap(name,labels,sec=70,package=pkg,exact=True):
 end=time.monotonic()+sec
 while time.monotonic()<end:
  for n in nodes(name):
   if package and n.get('package')!=package:continue
   text=(n.get('text','')+' '+n.get('content-desc','')).strip()
   if not any((label.casefold()==text.casefold() if exact else label.casefold() in text.casefold()) for label in labels):continue
   b=re.findall(r'\d+',n.get('bounds',''))
   if len(b)==4:
    x,y,x2,y2=map(int,b)
    if x2>x and y2>y:cap(name);sh('input','tap',str((x+x2)//2),str((y+y2)//2));time.sleep(2);return text
  time.sleep(2)
 cap(name+'-not-found');raise RuntimeError('No control: '+name)
def uid():return re.search(r'uid:(\d+)',sh('cmd','package','list','packages','-U',pkg)).group(1)
def ver():return re.search(r'versionCode=(\d+)',sh('dumpsys','package',pkg)).group(1)
def start(offline=False):sh('am','start','-W','-n',pkg+'/.MainActivity',*(['--ez','offline_test','true'] if offline else []),timeout=45)
def pref():return sh('cat',f'/data/user/0/{pkg}/shared_prefs/kun.xml',check=False)
def report(): (out/'report.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));print(json.dumps(result,ensure_ascii=False))
result={'scope':'isolated emulator; old 1.5 official binary and exact new 1.6 compiled release re-signed with a disposable test key; no real user data'}
try:
 adb('uninstall',pkg,check=False)
 sh('cmd','connectivity','airplane-mode','enable')
 adb('install','v15-qa.apk',timeout=90);assert ver()=='6';old_uid=uid();start(True);time.sleep(3)
 tap('old-page1',['‹ Следующая'],45);tap('old-page2',['‹ Следующая'],45);time.sleep(2);cap('old-page3');assert 'name="page" value="3"' in pref();sh('am','force-stop',pkg)
 adb('install','-r','candidate-qa.apk',timeout=120);assert ver()=='7';assert uid()==old_uid;start(True);time.sleep(4);cap('new-page3');assert 'name="page" value="3"' in pref();assert any('3 / 604' in (n.get('text') or '') for n in nodes('new-page3'))
 result['native_upgrade_same_uid_page3']=True
 result['old_version_code']=6;result['new_version_code']=7
 result['offline_reader_after_upgrade']=True
 widgets=sh('dumpsys','appwidget');(out/'appwidget.txt').write_text(widgets);result['providers']={name:(f'KunWidgets${name}' in widgets) for name in ['Prayer','Collection','Zikr','Salawat','Pair']};assert all(result['providers'].values())
 sh('cmd','connectivity','airplane-mode','disable');sh('am','force-stop',pkg);start();time.sleep(22);cap('new-entry')
 if any('Русский' in (n.get('text') or '') for n in nodes('language-check')):tap('language',['Русский'],65)
 # Test Google button with no Google account on emulator. Never enter a personal credential.
 # Dismiss intro safely before targeting the known Google entry button.
 size=re.findall(r'(?:Physical|Override) size:\s*(\d+)x(\d+)',sh('wm','size'))[-1]
 w,h=map(int,size);sh('input','tap',str(w//2),str(h//3));time.sleep(2)
 tap('google-button',['Продолжить с Google','Войти через Google','Google'],50,exact=False)
 time.sleep(6);cap('google-picker');xml=nodes('google-picker');result['google_ui_window']=sh('dumpsys','window').split('mCurrentFocus=')[-1].split('\n')[0];result['google_ui_labels']=[(n.get('text') or n.get('content-desc')) for n in xml if n.get('text') or n.get('content-desc')][:35]
 assert ('com.google.android.gms' in result['google_ui_window'].lower() or any(n.get('package','').startswith('com.google.android.gms') and (n.get('text') or n.get('content-desc')) for n in xml)), 'No Google Play Services sign-in UI observed'; result['google_picker_opened']=True
 sh('input','keyevent','KEYCODE_BACK');time.sleep(4);cap('google-after-back')
 # Native launcher provider registration for all five widgets and receiver metadata.
 widgets=sh('dumpsys','appwidget');(out/'appwidget.txt').write_text(widgets);result['providers']={name:(f'KunWidgets${name}' in widgets) for name in ['Prayer','Collection','Zikr','Salawat','Pair']};assert all(result['providers'].values())
except Exception as e:result['error']=str(e)
finally:
 sh('cmd','connectivity','airplane-mode','disable',check=False)
 (out/'logcat.txt').write_bytes(adb('logcat','-d','-s','AndroidRuntime','ActivityManager',check=False,timeout=45));report()

if result.get("error"):raise SystemExit(1)
