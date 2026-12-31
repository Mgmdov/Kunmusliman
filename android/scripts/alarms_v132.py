import os,subprocess as sp,time,pathlib,datetime,json,xml.etree.ElementTree as ET,re,array,math,wave,zipfile
from audio_evidence_v132 import measure
from zoneinfo import ZoneInfo
out=pathlib.Path(os.environ['RUNNER_TEMP'])/'locked-proof';out.mkdir(exist_ok=True)
pkg='com.kunmusliman.app'
def adb(*args,timeout=60,check=True):return sp.run(['adb',*args],capture_output=True,timeout=timeout,check=check).stdout
def shell(*args,**kw):return adb('shell',*args,**kw).decode('utf-8','replace')
def dump(name,*args):
    s=shell('dumpsys',*args);(out/(name+'.txt')).write_text(s);return s
def now():return int(shell('date','+%s').strip())
def wait(t):
    while now()<t:time.sleep(min(2,max(0.25,t-now())))
adb('install','-r','candidate-qa.apk',timeout=120)
api=shell('getprop','ro.build.version.sdk').strip()
assert api in ('34','35','36')
package=shell('dumpsys','package',pkg)
assert 'versionCode=8' in package and 'versionName=1.7' in package
if api!='35':
    shell('am','start','-W','-n',pkg+'/.MainActivity','--ez','offline_test','true')
shell('pm','grant',pkg,'android.permission.POST_NOTIFICATIONS')
shell('appops','set',pkg,'SCHEDULE_EXACT_ALARM','allow')
shell('cmd','media_session','volume','--stream','5','--set','6',check=False)
adb('logcat','-c',check=False)
if api!='35':
    shell('input','keyevent','KEYCODE_HOME');shell('am','force-stop',pkg)
else:
    # Fresh API35 emulator: install fixture before first launch. Do not
    # force-stop a running app, since Android 15 force-stop cancels pending intents.
    assert not shell('pidof',pkg,check=False).strip(),'Fresh install unexpectedly running'
target=((now()+(540 if api=='36' else 240))//60)*60
zone='UTC' if datetime.datetime.fromtimestamp(target,datetime.timezone.utc).hour<19 else 'America/Los_Angeles'
events=[]
for i,key in enumerate(['Fajr','Dhuhr','Asr','Maghrib','Isha']):
    d=datetime.datetime.fromtimestamp(target+3600*i,ZoneInfo(zone))
    events.append({'key':key,'at':(target+3600*i)*1000,'time':d.strftime('%H:%M'),'local':True})
sched={'city':'QA fixture','district':'','source':'Synthetic test only','timezone':zone,'events':events}
p='/data/user/0/'+pkg+'/shared_prefs/kun.xml'
raw=adb('shell','cat',p,check=False);root=ET.fromstring(raw) if raw else ET.Element('map')
for n in list(root):
    if n.get('name') in ['schedule','reminders','pre','sound','planned','lastPre','lastAt']:root.remove(n)
ET.SubElement(root,'string',name='schedule').text=json.dumps(sched)
ET.SubElement(root,'boolean',name='reminders',value='true')
ET.SubElement(root,'boolean',name='pre',value='false')
ET.SubElement(root,'string',name='sound').text='azan-6'
uid=re.search(r'uid:(\d+)',shell('cmd','package','list','packages','-U',pkg)).group(1)
if api=='35':
    directory=p.rsplit('/',1)[0]
    shell('mkdir','-p',directory);shell('chown',uid+':'+uid,directory);shell('chmod','770',directory);shell('restorecon',directory)
f=out/'fixture.xml';f.write_bytes(ET.tostring(root,encoding='utf-8',xml_declaration=True))
adb('push',str(f),'/data/local/tmp/kun-fixture.xml')
shell('cp','/data/local/tmp/kun-fixture.xml',p);shell('chown',uid+':'+uid,p);shell('chmod','660',p);shell('restorecon',p)
shell('am','start','-W','-n',pkg+'/.MainActivity','--ez','offline_test','true')
for _ in range(12):
    a=dump('scheduled','alarm')
    if str(target*1000) in a and pkg in a:break
    time.sleep(3)
assert str(target*1000) in a and pkg in a,'No actual alarm scheduled'
shell('input','keyevent','KEYCODE_HOME')
if api=='36':
    # Capture persisted state before reboot, then observe normal OS boot only.
    (out/'pre-reboot-prefs.xml').write_bytes(adb('shell','cat',p,check=False))
    (out/'pre-reboot-package.txt').write_text(shell('dumpsys','package',pkg))
    # Android persists package restrictions asynchronously after explicit launch.
    # A fixture uses force-stop beforehand; do not reboot while the on-disk
    # state still says stopped, because the platform excludes BOOT_COMPLETED.
    restrictions='/data/system/users/0/package-restrictions.xml'
    for _ in range(40):
        raw=adb('shell','abx2xml',restrictions,'-',check=False)
        if not raw.startswith(b'<?xml'):
            raw=adb('shell','cat',restrictions,check=False)
        try:
            root=ET.fromstring(raw)
            entry=next((x for x in root.iter('pkg') if x.get('name')==pkg),None)
            if entry is not None:
                saved=dict(entry.attrib)
                (out/'persisted-package-state.json').write_text(json.dumps(saved,indent=2))
                if saved.get('stopped','false')=='false':
                    break
        except ET.ParseError:
            pass
        time.sleep(2)
    else:
        raise AssertionError('Fixture precondition: Android did not persist app launch before reboot')
    shell('sync')
    adb('reboot',timeout=45);adb('wait-for-device',timeout=180)
    for _ in range(60):
        if shell('getprop','sys.boot_completed',check=False).strip()=='1':break
        time.sleep(3)
    assert shell('getprop','sys.boot_completed').strip()=='1','OS boot incomplete'
    adb('root',check=False);adb('wait-for-device',timeout=90)
    assert shell('id','-u').strip()=='0','Diagnostic adb root not restored'
    shell('input','keyevent','82');shell('wm','dismiss-keyguard',check=False)
    for _ in range(60):
        restored=dump('restored-after-reboot','alarm')
        if str(target*1000) in restored and pkg in restored:break
        time.sleep(3)
    (out/'post-reboot-prefs.xml').write_bytes(adb('shell','cat',p,check=False))
    (out/'post-reboot-package.txt').write_text(shell('dumpsys','package',pkg))
    (out/'post-reboot-appops.txt').write_text(shell('cmd','appops','get',pkg,check=False))
    dump('post-reboot-user','user')
    dump('post-reboot-broadcasts','activity','broadcasts')
    (out/'boot-log.txt').write_bytes(adb('logcat','-d','-v','threadtime','-s','ActivityManager:V','BroadcastQueue:V','BroadcastQueueModernImpl:V','UserController:V','AlarmManager:V','AndroidRuntime:E',check=False))
    assert str(target*1000) in restored and pkg in restored,'Alarm not restored after normal OS boot and 180s observation'
    assert now()<target-30,'Boot recovery consumed scheduling window'
    shell('cmd','connectivity','airplane-mode','enable')
    assert shell('settings','get','global','airplane_mode_on').strip()=='1'
dump('before-ordinary-kill','alarm')
shell('am','kill',pkg,check=False)
dump('after-ordinary-kill','alarm')
(out/'package-before.txt').write_text(shell('dumpsys','package',pkg))
(out/'appops-before.txt').write_text(shell('cmd','appops','get',pkg,check=False))
dump('notification-before','notification')
shell('locksettings','set-pin','2580')
shell('settings','put','secure','lock_screen_lock_after_timeout','0')
dump('after-lock-pin','alarm')
if api=='35':
    shell('dumpsys','battery','unplug')
    shell('dumpsys','battery','set','level','10')
    shell('dumpsys','battery','set','status','3')
    # The battery service posts changes asynchronously to PowerManager.
    for _ in range(20):
        battery=dump('battery-unplugged','battery')
        if all(re.search(rf'{kind} powered:\s*false',battery,re.I) for kind in ('AC','USB','Wireless')):
            break
        time.sleep(1)
    else: raise AssertionError('Emulated charger state did not become unplugged')
    for _ in range(20):
        shell('cmd','power','set-mode','1')
        time.sleep(1)
        low=shell('settings','get','global','low_power').strip()
        dump('battery-saver-power','power')
        if low=='1':break
    else: raise AssertionError('Battery saver not enabled after verified unplug')
    assert low=='1'
    dump('after-battery-saver','alarm')

shell('input','keyevent','KEYCODE_SLEEP');time.sleep(3)
power=dump('before-power','power')
keyguard=dump('before-keyguard','window','policy')
assert 'mWakefulness=Asleep' in power or 'mInteractive=false' in power, 'Screen not sleeping'
assert re.search(r'(?:showing|mShowing|isShowing)=true',keyguard,re.I), 'Keyguard not confirmed'
if api=='35':
    dump('before-force-idle','alarm')
    shell('dumpsys','deviceidle','force-idle')
    idle=dump('battery-idle','deviceidle')
    assert 'mState=IDLE' in idle
dump('alarm-after-lock','alarm')
dump('idle-after-lock','deviceidle')
print('Device sleeping/secure keyguard confirmed; ordinary app alarm scheduled',flush=True)
wait(target-12)
start=now()
wav=pathlib.Path(os.environ['RUNNER_TEMP'])/'emulator-audio.wav'
if not wav.exists(): wav=pathlib.Path('qemu.wav')
base_bytes=wav.stat().st_size if wav.exists() else 0
for delta in [4,12,30,65,125,175,185,195]:
    wait(target+delta)
    dump('power-'+str(delta),'power')
    dump('audio-'+str(delta),'audio')
    dump('notification-'+str(delta),'notification')
    if delta in [4,12,65,195]:
        dump('alarm-'+str(delta),'alarm')
        dump('idle-'+str(delta),'deviceidle')
api=shell('getprop','ro.build.version.sdk').strip()
(out/'prefs-after.xml').write_bytes(adb('shell','cat',p,check=False))
(out/'package-after.txt').write_text(shell('dumpsys','package',pkg))
(out/'appops-after.txt').write_text(shell('cmd','appops','get',pkg,check=False))
(out/'system-delivery-log.txt').write_bytes(adb('logcat','-d','-v','threadtime','-s','AlarmManager:V','AlarmManagerService:V','NotificationService:V','NotificationAttentionHelper:V','Ringtone:V','RingtonePlayer:V','RingtoneManager:V','MediaPlayer:V','MediaPlayerNative:V','AudioService:V','DeviceIdleController:V','ActivityManager:V','AndroidRuntime:E',check=False))
adb('emu','kill',check=False);time.sleep(5)
print('wav exists:',wav.exists(),'bytes:',wav.stat().st_size if wav.exists() else 0,'baseline bytes:',base_bytes,flush=True)
n=(out/'notification-4.txt').read_text()+(out/'notification-12.txt').read_text()
posted=bool('prayer_v1_azan-6' in n and re.search(r'NotificationRecord[^\n]*com\.kunmusliman\.app[^\n]*id=5301',n))
stayed=all('mWakefulness=Asleep' in (out/f'power-{d}.txt').read_text() or 'mInteractive=false' in (out/f'power-{d}.txt').read_text() for d in [4,12,30,65,125,175,185])
# Compute output energy only; no recording is published.
x=array.array('h');chunk=96000
if wav.exists():
    try:
        with wave.open(str(wav),'rb') as w:
            chunk=w.getframerate()*w.getnchannels()
            assert w.getsampwidth()==2
            offset=max(0,(base_bytes-44)//(w.getsampwidth()*w.getnchannels()))
            w.setpos(min(offset,w.getnframes()));x.frombytes(w.readframes(w.getnframes()-w.tell()))
    except Exception as exc: print('WAV read failed:',type(exc).__name__)
snapshots={str(d): bool(re.search(r'type:android.media.MediaPlayer.*state:started.*USAGE_NOTIFICATION.*mutedState:none',(out/f'audio-{d}.txt').read_text())) for d in [4,12,30,65,125,175,185,195]}
rms=[round(math.sqrt(sum(v*v for v in x[i:i+chunk:8])/max(1,len(x[i:i+chunk:8]))),2) for i in range(0,len(x),chunk)]
# Compare the energy signature to the actual packaged Medina source, not a
# time-shifted window of the signal itself. This also rejects unrelated sound.
source=pathlib.Path(os.environ['RUNNER_TEMP'])/'medina-reference.m4a'
with zipfile.ZipFile('candidate-qa.apk') as z:source.write_bytes(z.read('assets/site/azan/azan-6.m4a'))
ref=array.array('h');ref.frombytes(sp.check_output(['ffmpeg','-v','error','-i',str(source),'-ac','2','-ar','48000','-f','s16le','-']))
reference=[round(math.sqrt(sum(v*v for v in ref[i:i+96000:8])/max(1,len(ref[i:i+96000:8]))),2) for i in range(0,len(ref),96000)]
source.unlink()
evidence=measure(rms,reference)
report={'api':api,'system_player':snapshots,'apk_sha':__import__('hashlib').sha256(pathlib.Path('candidate-qa.apk').read_bytes()).hexdigest(),'profile':{'34':'locked','35':'battery saver + doze','36':'reboot + airplane mode'}[api],'synthetic_schedule':True,'notification_posted':posted,'screen_stayed_asleep':stayed,'secure_keyguard':True,'capture_start_offset_seconds':start-target,**evidence,'reference_seconds':len(reference),'rms_per_second':rms}
(out/'report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report),flush=True)
assert posted,'No scheduled selected-azan notification'
assert stayed,'Device woke during observation'
assert evidence['audio_proven'],'Captured output is not the full packaged Medina audio'
assert snapshots.get('4') and snapshots.get('175'),'Notification player missing at start or near end'
assert not snapshots.get('195'),'Notification player did not stop after the complete azan'
print('Locked audio duration and end verified')

