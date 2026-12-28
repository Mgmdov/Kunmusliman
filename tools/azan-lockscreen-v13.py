#!/usr/bin/env python3
"""Real Android Emulator test of published release's built-in 15s notification.
No production writes: fresh app, no account, internet disabled before launch.
PASS requires exact azan notification, sleeping screen/keyguard, and a new active
notification playback track. It does NOT prove sound emitted by a physical speaker
or a scheduled prayer event rather than the app's built-in 15s test alarm.
"""
import json, pathlib, re, subprocess, time, xml.etree.ElementTree as ET
OUT=pathlib.Path('audit-results')
OUT.mkdir(exist_ok=True)
PKG='com.kunmusliman.app'
ACT=PKG+'/.MainActivity'
def adb(*args,check=True):
    return subprocess.run(['adb',*args],check=check,stdout=subprocess.PIPE,stderr=subprocess.STDOUT).stdout.decode(errors='replace')
def shell(*args,check=True): return adb('shell',*args,check=check)
def save(name,text): (OUT/name).write_text(text)
def shot(name): (OUT/name).write_bytes(subprocess.check_output(['adb','exec-out','screencap','-p']))
def ui():
    shell('uiautomator','dump','/sdcard/azan-audit.xml',check=False)
    raw=shell('cat','/sdcard/azan-audit.xml')
    root=ET.fromstring(raw[raw.index('<?xml'):])
    return raw,list(root.iter('node'))
def click(*wanted,exact=False,timeout=18,scroll=False,required=True):
    end=time.monotonic()+timeout
    while time.monotonic()<end:
        try: raw,nodes=ui()
        except (ValueError,ET.ParseError): time.sleep(.5);continue
        for n in nodes:
            values=[n.get('text','').strip(),n.get('content-desc','').strip(),n.get('resource-id','').strip()]
            hit=any((v==w if exact else w.lower() in v.lower()) for w in wanted for v in values if v)
            if hit:
                coords=list(map(int,re.findall(r'\d+',n.get('bounds',''))))
                if len(coords)==4:
                    x1,y1,x2,y2=coords
                    if x2>x1 and y2>y1:
                        print('TAP',values,flush=True)
                        shell('input','tap',str((x1+x2)//2),str((y1+y2)//2))
                        time.sleep(.5);return True
        save('last-ui.xml',raw)
        if scroll:shell('input','swipe','550','1450','550','650','320',check=False)
        time.sleep(.5)
    if required: raise RuntimeError('UI target not found: '+str(wanted))
    return False
def route():
    shell('am','start','-n',ACT,'--es','widgetRoute','alerts')
    time.sleep(3)
def active(text):
    return {m.group(0) for m in re.finditer(r'(?im)^.*(?:state\s*[:=]\s*started|state\s*[:=]\s*2).*(?:USAGE_NOTIFICATION|usage\s*[:=]\s*5).*$',text)}
def is_off(power):
    return bool(re.search(r'mWakefulness\s*=\s*(Asleep|Dozing)|(?:Display Power|Display power): state=OFF',power,re.I))
def is_locked(policy,trust):
    return bool(re.search(r'(?im)^\s*(?:showing|mShowingLockscreen|mKeyguardShowing)\s*[:=]\s*true',policy) or re.search(r'deviceLocked\s*[:=]\s*true',trust,re.I))
report={'sha256':'79e6334d2e3c680df9291eeabfce7666379ead5f741c3c03f631aba3247e8e00','scenario':'built-in 15-second azan test','notification':False,'screen_off':False,'keyguard':False,'notification_audio_active':False}
try:
    shell('pm','grant',PKG,'android.permission.POST_NOTIFICATIONS')
    shell('cmd','appops','set',PKG,'SCHEDULE_EXACT_ALARM','allow')
    shell('cmd','notification','set_dnd','off',check=False)
    shell('settings','put','global','zen_mode','0',check=False)
    shell('media','volume','--stream','5','--set','7',check=False)
    shell('cmd','connectivity','airplane-mode','enable',check=False)
    route()
    # Guest entry and onboarding may or may not appear in offline bundle.
    if click('Продолжить как гость',timeout=12,required=False):
        click('Продолжить как гость',timeout=8,required=False)
        click('Пропустить',timeout=8,required=False)
        route()
    # Route opens the native-integrated Azan settings without changing package.
    if not click('Азан: без звука','Азан',exact=True,timeout=12,required=False):
        click('Функции Android',timeout=8,required=False)
        click('Азан и уведомления',timeout=8,required=False)
        click('Азан: без звука','Азан',exact=True,timeout=12)
    click('Азан 1',exact=True)
    click('Уведомления о намазах',timeout=12,scroll=True,required=False)
    # Device PIN ensures lock screen, not merely display blanking.
    shell('locksettings','set-pin','2580')
    before=shell('dumpsys','audio')
    save('audio-before.txt',before)
    baseline=active(before)
    shell('logcat','-c')
    click('Проверить через 15 секунд',timeout=18,scroll=True)
    t0=time.monotonic()
    shell('input','keyevent','KEYCODE_SLEEP')
    time.sleep(3)
    for i in range(25):
        entry=shell('dumpsys','power')
        policy=shell('dumpsys','window','policy');trust=shell('dumpsys','trust')
        note=shell('dumpsys','notification','--noredact')
        audio=shell('dumpsys','audio')
        save(f'{i:02}-power.txt',entry)
        save(f'{i:02}-policy.txt',policy)
        save(f'{i:02}-trust.txt',trust)
        save(f'{i:02}-notification.txt',note)
        save(f'{i:02}-audio.txt',audio)
        locked=is_locked(policy,trust)
        # Exact record and selected channel must be present in same dump.
        # Matching package+ID and channel in one record prevents generic
        # notifications or channel registrations being counted as delivery.
        records=re.split(r'(?=NotificationRecord\()',note)
        delivered=any(PKG in rec and re.search(r'(?:id=5303|\|5303\|)',rec) and 'prayer_v1_azan-1' in rec for rec in records if rec.startswith('NotificationRecord('))
        playback=bool(active(audio)-baseline)
        if delivered and is_off(entry) and locked:
            report.update(notification=True,screen_off=True,keyguard=True)
            if playback:
                report['notification_audio_active']=True
                save('audio-active.txt',audio);break
        print('sample',i,'seconds',round(time.monotonic()-t0,1),'locked',locked,'off',is_off(entry),'notification',delivered,'audio',playback,flush=True)
        if time.monotonic()-t0>40: break
        time.sleep(.4)
    if not all(report[k] for k in ('notification','screen_off','keyguard','notification_audio_active')):
        raise RuntimeError('No complete locked-screen notification+audio evidence; see raw dumps and report.')
finally:
    save('report.json',json.dumps(report,indent=2))
    save('logcat.txt',shell('logcat','-d',check=False))
    save('alarms.txt',shell('dumpsys','alarm',check=False))
    shot('final-screen.png')
