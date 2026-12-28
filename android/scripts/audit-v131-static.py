import sys,zipfile,json,hashlib,re
z=zipfile.ZipFile(sys.argv[1])
m=json.loads(z.read('assets/site/bundled-content.json'))
checks=[]
def verify(name,value):
    checks.append((name,bool(value)))
    if not value:print('FAIL',name)
verify('APK ZIP CRC',z.testzip() is None)
verify('v131 source manifest',m['source']=='v131')
verify('v131 HTML meta',b'<meta name="kun-release" content="131">' in z.read('assets/site/index.html'))
verify('no web SW in native runtime',b'Android bundled app' in z.read('assets/site/sw.js'))
for path,sha in m['files'].items():
    n='assets/site/'+path+('.bin' if path.endswith('.gz') else '')
    verify('SHA-256 runtime asset '+path, n in z.namelist() and hashlib.sha256(z.read(n)).hexdigest()==sha)
q=json.loads(z.read('assets/QuranPages.json'))
verify('native Quran 604 pages',len(q)==604)
verify('native Quran 6236 verses',sum(v['verse'] is not None for page in q for v in page)==6236)
verify('native Quran exact official content hash',hashlib.sha256(z.read('assets/QuranPages.json')).hexdigest()=='fecab21772f9714db9c67deb3263479812f4ed7ec21bec2421f6a84cde9f98f3')
for i in range(1,6):verify(f'azan {i} bundled and nonempty',len(z.read(f'assets/site/azan/azan-{i}.m4a'))>100000)
verify('native alerts bridge',b'kaTry' in z.read('assets/alerts.js'))
verify('native widgets bridge',b'KunWidgets' in z.read('assets/widgets.js'))
verify('no secret/backend path in runtime bundle',not any(re.search(r'/(?:_|private/|secrets/|credentials/)',n,re.I) for n in z.namelist() if n.startswith('assets/site/')))
print('STATIC',sum(v for _,v in checks),'PASS',sum(not v for _,v in checks),'FAIL')
if not all(v for _,v in checks):sys.exit(1)
