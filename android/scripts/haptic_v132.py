"""Exercise the actual candidate WebView using ADB input, no real account."""
import os,pathlib,subprocess,re,time,json,xml.etree.ElementTree as ET
out=pathlib.Path(os.environ['RUNNER_TEMP'])/'haptic-proof';out.mkdir(exist_ok=True)
pkg='com.kunmusliman.app'
def adb(*a,timeout=60,check=True):
 return subprocess.run(['adb',*a],capture_output=True,check=check,timeout=timeout).stdout
def sh(*a,**kw):return adb('shell',*a,**kw).decode('utf-8','replace')
def snapshot():
 adb('shell','uiautomator','dump','/sdcard/kun-haptic.xml',check=False,timeout=30)
 raw=adb('shell','cat','/sdcard/kun-haptic.xml',check=False)
 (out/'last-ui.xml').write_bytes(raw)
 try:return list(ET.fromstring(raw).iter('node'))
 except ET.ParseError:return []
def find(labels,attempts=25,contains=False,ids=()):
 for _ in range(attempts):
  for n in snapshot():
   if n.get('package')!=pkg: continue
   text=' '.join(filter(None,[n.get('text'),n.get('content-desc')]))
   if (n.get('resource-id') in ids if ids else any((label.casefold() in text.casefold() if contains else label.casefold()==text.strip().casefold()) for label in labels)):
    b=list(map(int,re.findall(r'\d+',n.get('bounds',''))))
    if len(b)==4 and b[2]>b[0] and b[3]>b[1]:return b
  time.sleep(2)
 return None
def tap(box):
 x,y,x2,y2=box;sh('input','tap',str((x+x2)//2),str((y+y2)//2));time.sleep(2)
def cap(name): (out/(name+'.png')).write_bytes(adb('exec-out','screencap','-p'))
adb('install','-r','candidate-qa.apk',timeout=120)
sh('settings','put','system','haptic_feedback_enabled','1')
sh('cmd','connectivity','airplane-mode','enable')
try:
 sh('am','start','-W','-n',pkg+'/.MainActivity')
 # A real app launch renders the animated intro over the entry pane.
 # WebView accessibility exposes controls underneath it; the first touch
 # intentionally dismisses the intro, never activating those controls.
 cap('launch-splash')
 size=re.findall(r'(?:Physical|Override) size:\s*(\d+)x(\d+)',sh('wm','size'))[-1]
 w,h=map(int,size)
 sh('input','tap',str(w//2),str(h//3));time.sleep(3)
 guest=find([],25,ids=('kunEntryGuest','continueAsGuest'))
 assert guest,'Guest entry was not visible';cap('entry');tap(guest)
 confirm=find([],5,ids=('kunGuestContinue',))
 if not confirm:
  still_guest=find([],3,ids=('kunEntryGuest','continueAsGuest'))
  if still_guest:
   cap('entry-after-splash');tap(still_guest)
   confirm=find([],15,ids=('kunGuestContinue',))
 assert confirm,'Guest warning confirmation was not visible';cap('guest-warning')
 tap(confirm)
 for _ in range(15):
  if not find([],1,ids=('kunGuestContinue',)):break
  time.sleep(1)
 else:raise AssertionError('Guest confirmation dialog did not close after genuine touch')
 cap('guest-after-confirmation')
 for labels in [['Забрать'],['Пропустить']]:
  b=find(labels,4)
  if b:tap(b)
 quran=find(['Коран'],12)
 if quran:tap(quran)
 deck=find(['Магнитофон'],15,contains=True)
 assert deck,'Cassette player entry not visible';tap(deck)
 dial=find([],10,ids=('qdVolume',)) or find(['Громкость'],15)
 assert dial,'Volume dial not visible'
 cap('before-dial')
 x,y,x2,y2=dial;cx=(x+x2)//2;cy=(y+y2)//2;r=max(3,min(x2-x,y2-y)//3)
 adb('logcat','-c')
 # Two angular sweeps across the visible control; use actual touch input.
 for a,b in [((cx+r,cy),(cx,cy-r)),((cx,cy-r),(cx-r,cy)),((cx-r,cy),(cx,cy+r))]:
  sh('input','swipe',str(a[0]),str(a[1]),str(b[0]),str(b[1]),'420')
  time.sleep(.2)
 cap('after-dial')
 log=adb('logcat','-d','-s','KunHaptic:D','*:S').decode('utf-8','replace')
 (out/'haptic-log.txt').write_text(log)
 vib=sh('dumpsys','vibrator_manager',check=False);(out/'vibrator-manager.txt').write_text(vib)
 total=len(re.findall(r'volume detent accepted=(?:true|false)',log))
 accepted=len(re.findall(r'volume detent accepted=true',log))
 report={'api':sh('getprop','ro.build.version.sdk').strip(),'native_detent_requests':total,'platform_accepted':accepted,'physical_actuator_verified':False}
 (out/'report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report))
 assert total>=2,'No multiple Android native detent calls from real touch'
 assert accepted>=1,'Android did not accept feedback; emulator/setting must be reviewed'
finally:
 cap('last-screen');(out/'final-log.txt').write_bytes(adb('logcat','-d','-s','KunHaptic:D','AndroidRuntime:E','*:S',check=False))
 sh('cmd','connectivity','airplane-mode','disable',check=False)
 sh('pm','clear',pkg,check=False)
