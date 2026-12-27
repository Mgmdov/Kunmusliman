"""Bundle only runtime public site files, not backend, tests, or private records."""
import hashlib,json,pathlib,re,shutil,sys,urllib.parse
ROOT=pathlib.Path(sys.argv[1]).resolve()
DEST=pathlib.Path(__file__).resolve().parents[1]/'app/src/main/assets/site'
DIRS=('css','js','images','fonts','webfonts','data','sounds','stories','azan')
ROOT_FILES=('index.html','manifest.json','privacy.html','terms.html','delete-account.html','icon-192.png','icon-512.png','apple-touch-icon.png','muhammad.png','alhamdulillah.mp3.m4a','allahuakbar.mp3.m4a','astaghfirullah.mp3.m4a','lailahaillallah.pm3.m4a','subhanallah.mp3.m4a')
ALLOWED_EXT={'.html','.css','.js','.mjs','.json','.geojson','.webp','.jpg','.jpeg','.png','.svg','.ico','.ttf','.otf','.woff','.woff2','.m4a','.mp3','.mp4','.ogg','.wav','.gz','.wasm','.glb','.gltf','.riv','.qoook','.txt','.md'}
assert ROOT.is_dir()
if DEST.exists(): shutil.rmtree(DEST)
DEST.mkdir(parents=True)
files=[ROOT/f for f in ROOT_FILES]
for d in DIRS:
    for f in (ROOT/d).rglob('*'):
        if not f.is_file(): continue
        rel=f.relative_to(ROOT)
        if f.is_symlink() or any(p.startswith('.') for p in rel.parts): continue
        if d=='images' and len(rel.parts)>1 and rel.parts[1]=='collection-illustrations' and (len(rel.parts)<3 or rel.parts[2]!='visible'): continue
        if f.suffix.lower() not in ALLOWED_EXT and 'LICENSE' not in f.name and 'NOTICE' not in f.name: continue
        files.append(f)
for f in files:
    assert f.is_file() and f.resolve().is_relative_to(ROOT), f
    rel=f.relative_to(ROOT)
    assert not any(x.startswith('_') or x.lower() in {'private','secrets','credentials'} for x in rel.parts),rel
    # AAPT treats .gz specially; keep exact compressed bytes under an internal suffix.
    target=DEST/(str(rel)+".bin" if str(rel).endswith(".gz") else str(rel));target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(f,target)
# In the native offline shell no website cache is required. Supersede any old
# WebView service worker without deleting application storage or account data.
(DEST/'sw.js').write_text("""/* Android bundled app 1.2, renderer updates only through APK. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys()) if(key.startsWith('kunmusliman-')) await caches.delete(key);
 await self.clients.claim();
})()));
""")
# Exact HTML and public-file integrity, plus verify existing cache manifest.
shell=(ROOT/'sw.js').read_text().split('const APP_SHELL = [',1)[1].split('];',1)[0]
missing=[]
for ref in re.findall(r"['\"](\./[^'\"]*)['\"]",shell):
    path=urllib.parse.urlsplit(ref).path.removeprefix('./') or 'index.html'
    if not (DEST/(path+".bin" if path.endswith(".gz") else path)).is_file():missing.append(path)
assert not missing, f'Runtime precache missing: {missing}'
html=(DEST/'index.html').read_text()
# Replace only remote font stylesheet tags with equivalent local font faces.
html=re.sub(r'<link[^>]+href="https://fonts\.googleapis\.com/[^"]+"[^>]*>', '', html)
local_fonts='<style>@font-face{font-family:Amiri;src:url(./fonts/amiri.ttf) format("truetype");font-display:swap}@font-face{font-family:"Amiri Quran";src:url(./fonts/amiri-quran.ttf) format("truetype");font-display:swap}@font-face{font-family:Scheherazade;src:url(./fonts/scheherazade.ttf) format("truetype");font-display:swap}</style>'
html=html.replace('</head>',local_fonts+'</head>',1)
(DEST/'index.html').write_text(html)

# Android WebView software/GPU drivers can run out of memory while starting
# the desktop 20,000-glyph WebGL shader. Use the existing Canvas renderer
# with the same authored scenes and persistent particle IDs at mobile density.
# This is an APK-only adaptation; the live website is untouched.
story_files=[DEST/'stories'/v/name/'story.mjs' for v,name in (
 ('v125','ibrahim'),('v125','yunus'),('v127','cave'),('v127','musa-khidr'),
 ('v127','nuh'),('v127','sulayman'),('v127','yusuf'))]
for f in story_files:
    code=f.read_text()
    assert code.count('try{renderer=new THREE.WebGLRenderer')==1, f
    code=code.replace('try{renderer=new THREE.WebGLRenderer', 'try{if(true)throw new Error("Android Canvas profile");renderer=new THREE.WebGLRenderer', 1)
    if f.parent.name!='nuh':
        assert 'N=20000,ART=19650' in code,f
        code=code.replace('N=20000,ART=19650','N=6000,ART=5750',1)
    code=re.sub(r'Math.min\(devicePixelRatio\|\|1,(1\.6|1\.4)\)', 'Math.min(devicePixelRatio||1,1.0)',code)
    # Native WebView Canvas: prefer a CPU-backed bitmap and bound repaint work while audio/scene clocks continue normally.
    start=code.index("backend='canvas';const ctx=canvas.getContext('2d',{alpha:true});")
    head,tail=code[:start],code[start:]
    tail=tail.replace("backend='canvas';const ctx=canvas.getContext('2d',{alpha:true});", "backend='canvas';let nativePaintAt=-Infinity;const ctx=canvas.getContext('2d',{alpha:true,willReadFrequently:true});",1)
    tail=tail.replace('resize=()=>{','resize=()=>{nativePaintAt=-Infinity;',1)
    tail,n=re.subn(r'(render=\([^\n]*?\)=>\{)', r'\1const paintAt=performance.now();if(paintAt-nativePaintAt<42)return;nativePaintAt=paintAt;',tail,count=1)
    assert n==1, f
    code=head+tail
    f.write_text(code)
nuh_art=DEST/'stories/v127/nuh/art.mjs'
code=nuh_art.read_text()
assert 'POINTS=20000,ART_POINTS=19700' in code
nuh_art.write_text(code.replace('POINTS=20000,ART_POINTS=19700','POINTS=6000,ART_POINTS=5700',1))

assert 'module-live-stories' in html and 'tab-item' in html and 'kunEntryGuest' in html
assert re.search(r'kunmusliman-v130', (ROOT/'sw.js').read_text())
manifest={(f.relative_to(DEST).as_posix().removesuffix('.bin') if f.name.endswith('.gz.bin') else f.relative_to(DEST).as_posix()):hashlib.sha256(f.read_bytes()).hexdigest() for f in sorted(DEST.rglob('*')) if f.is_file()}
(DEST/'bundled-content.json').write_text(json.dumps({'version':'1.2','source':'v130','files':manifest},sort_keys=True,separators=(',',':')))
print(f'Bundled {len(manifest)} runtime files, {sum(f.stat().st_size for f in DEST.rglob("*") if f.is_file())/1e6:.1f} MB; verified site shell, 7 stories and navigation')
