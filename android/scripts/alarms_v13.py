import os,subprocess as sp,time,pathlib,datetime,json,xml.etree.ElementTree as ET,re
out=pathlib.Path(os.environ['RUNNER_TEMP'])/'proof';out.mkdir(exist_ok=True)
pkg='com.kunmusliman.app'
def adb(*args,timeout=60,check=True,input=None):return sp.run(['adb',*args],capture_output=True,timeout=timeout,check=check,input=input).stdout
def shell(*args,**kwargs):return adb('shell',*args,**kwargs).decode('utf-8','replace')
def save(name,cmd):s=shell('dumpsys',cmd);(out/(name+'.txt')).write_text(s);return s
def alarms(name):return save(name,'alarm')
def count(a):return len(re.findall(r'RTC_WAKEUP[^\n]*Alarm\{[^\n]*com\.kunmusliman\.app\}[^\n]*\n\s+tag=\*walarm\*:kun\.prayer\.time',a))
def cap(name): (out/(name+'.png')).write_bytes(adb('exec-out','screencap','-p'))
def now():return int(shell('date','+%s').strip())
def wait_until(target): 
 while now()<target:time.sleep(min(5,max(1,target-now())))
# No real user information; local fixture in an isolated emulator.
adb('install','-r','v13-qa.apk',timeout=120)
shell('am','start','-W','-n',pkg+'/.MainActivity','--ez','offline_test','true')
shell('pm','grant',pkg,'android.permission.POST_NOTIFICATIONS')
shell('appops','set',pkg,'SCHEDULE_EXACT_ALARM','allow')
shell('input','keyevent','KEYCODE_HOME');shell('am','force-stop',pkg)
target=((now()+420)//60)*60
base=datetime.datetime.fromtimestamp(target,datetime.timezone.utc)
# Shift timezone so synthetic prayer times accommodate five same-day events.
zone='UTC'
if base.hour>14:zone='America/Los_Angeles'
from zoneinfo import ZoneInfo
events=[]
for i,key in enumerate(['Fajr','Dhuhr','Asr','Maghrib','Isha']):
 d=datetime.datetime.fromtimestamp(target+3600*i,ZoneInfo(zone))
 events.append({'key':key,'at':(target+3600*i)*1000,'time':d.strftime('%H:%M'),'local':True})
schedule={'city':'QA-город','district':'Тест','source':'Синтетическое локальное расписание','timezone':zone,'events':events}
p='/data/user/0/'+pkg+'/shared_prefs/kun.xml'
raw=adb('shell','cat',p,check=False)
root=ET.fromstring(raw) if raw else ET.Element('map')
for key in ['schedule','reminders','pre','sound','planned','lastPre','lastAt']:
 for n in list(root):
  if n.get('name')==key:root.remove(n)
ET.SubElement(root,'string',name='schedule').text=json.dumps(schedule,ensure_ascii=False)
ET.SubElement(root,'boolean',name='reminders',value='true')
ET.SubElement(root,'boolean',name='pre',value='true')
ET.SubElement(root,'string',name='sound').text='azan-3'
uid=re.search(r'uid:(\d+)',shell('cmd','package','list','packages','-U',pkg)).group(1)
f=out/'fixture.xml';f.write_bytes(ET.tostring(root,encoding='utf-8',xml_declaration=True))
adb('push',str(f),'/data/local/tmp/kun-fixture.xml')
shell('cp','/data/local/tmp/kun-fixture.xml',p);shell('chown',uid+':'+uid,p);shell('chmod','660',p);shell('restorecon',p)
shell('am','start','-W','-n',pkg+'/.MainActivity','--ez','offline_test','true')
def wait_alarm(name,secs):
 end=time.monotonic()+secs
 while time.monotonic()<end:
  a=alarms(name)
  if count(a)>0 and str(target*1000) in a:return a
  time.sleep(4)
 return alarms(name)
a=wait_alarm('v13-native-alarms-before-reboot',65)
(out/'before-package.txt').write_text(shell('dumpsys','package',pkg));(out/'before-prefs.xml').write_bytes(adb('shell','cat',p,check=False));(out/'before-logcat.txt').write_bytes(adb('logcat','-d',check=False))
assert count(a)>0,'No system alarm scheduled'
shell('input','keyevent','KEYCODE_HOME');adb('reboot',timeout=45);adb('wait-for-device',timeout=180)
end=time.monotonic()+180
while time.monotonic()<end:
 if shell('getprop','sys.boot_completed',check=False).strip()=='1':break
 time.sleep(3)
shell('input','keyevent','82');shell('wm','dismiss-keyguard',check=False)
# Wait for actual user-unlocked/BOOT_COMPLETED dispatch and asynchronous receiver, not just sys.boot_completed.
a=wait_alarm('v13-native-alarms-after-reboot',110)
(out/'after-package.txt').write_text(shell('dumpsys','package',pkg));(out/'after-users.txt').write_text(shell('dumpsys','user'));(out/'after-broadcasts.txt').write_text(shell('dumpsys','activity','broadcasts'));(out/'after-prefs.xml').write_bytes(adb('shell','cat',p,check=False));(out/'after-logcat.txt').write_bytes(adb('logcat','-d',check=False))
assert count(a)>0 and str(target*1000) in a,'No restored alarm after reboot'
shell('input','keyevent','KEYCODE_SLEEP');time.sleep(2);save('v13-power-asleep','power')
wait_until(target+12)
n=save('v13-native-notification-posted','notification')
assert 'prayer_v1_azan-3' in n and re.search(r'NotificationRecord[^\n]*com\.kunmusliman\.app[^\n]*id=5301',n),'No actual prayer notification in selected azan channel'
shell('input','keyevent','KEYCODE_WAKEUP');shell('cmd','statusbar','expand-notifications');time.sleep(1);cap('v13-native-notification-shade')
print(json.dumps({'test':'synthetic schedule only; disposable signing key','alarms_before_reboot':True,'restored_without_app_launch':True,'selected_azan_channel':'prayer_v1_azan-3','real_notification_record':True},ensure_ascii=False))
