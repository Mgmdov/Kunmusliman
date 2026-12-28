const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('js/modules/quran-reader.js','utf8');

function fixture(reciter){
 let now=1_800_000_000_000,nextId=0;const scheduled=new Map(),elements=new Map(),audio=[],docEvents={},winEvents={},metadataCalls=[];
 const ls=new Map(),stored=(k,v)=>ls.set(k,JSON.stringify(v));
 const page={page:3,hasTr:true,ayahs:[{s:2,a:6,n:13,t:'fixture 6',j:1},{s:2,a:7,n:14,t:'fixture 7',j:1}]};
 if(reciter)stored('qr_s',{rec:reciter});
 stored('qrp_3',page);stored('qrp_4',{page:4,hasTr:true,ayahs:[{s:2,a:17,n:24,t:'fixture 17',j:1}]});
 let marks=0;
 class El {
  constructor(){this.listeners={};this.innerHTML='';this.id='';this.style={};this.attrs={};this.classList={toggle(){},add(){},remove(){}};}
  setAttribute(k,v){this.attrs[k]=String(v)}
  removeAttribute(k){delete this.attrs[k]}
  addEventListener(k,f){this.listeners[k]=f;}
  remove(){elements.delete(this.id);}
  querySelector(){return null;}
  querySelectorAll(){return [];}
 }
 const document={hidden:false,getElementById:id=>elements.get(id)||null,querySelector:()=>null,createElement:()=>new El(),body:{appendChild(el){elements.set(el.id,el)},classList:{add(){},remove(){},toggle(){}}},addEventListener(k,fn){docEvents[k]=fn}};
 const window={addEventListener(k,fn){winEvents[k]=fn},dispatchEvent(){},showNotification(){},advanceKhatmPages(){marks++}};
 const mediaSession={metadata:null,actions:{},setActionHandler(k,f){this.actions[k]=f},setPositionState(o){metadataCalls.push(o)},playbackState:'none'};
 class Audio {
  constructor(){this.listeners={};this.paused=true;this.duration=42;this.currentTime=0;this.src='';this.playCount=0;audio.push(this)}
  addEventListener(k,f){(this.listeners[k]??=[]).push(f)}
  emit(k){for(const f of this.listeners[k]||[])f()}
  play(){this.paused=false;this.playCount++;this.emit('play');return Promise.resolve()}
  pause(){this.paused=true;this.emit('pause')}
  removeAttribute(k){if(k==='src')this.src=''}
  load(){}
 }
 const FakeDate=class extends Date {static now(){return now}};
 const setTimeout=(fn,ms)=>{const id=++nextId;scheduled.set(id,{fn,due:now+ms});return id};
 const clearTimeout=id=>scheduled.delete(id);
 const ctx={window,document,CustomEvent:class {constructor(type){this.type=type}},navigator:{mediaSession},MediaMetadata:class {constructor(o){Object.assign(this,o)}},Audio,Date:FakeDate,localStorage:{getItem:k=>ls.get(k)||null,setItem:(k,v)=>ls.set(k,v),removeItem:k=>ls.delete(k)},setTimeout,clearTimeout,console:{log(){},warn(){}},fetch:()=>Promise.reject(new Error('offline fixture'))};
 window.MediaMetadata=ctx.MediaMetadata;vm.runInNewContext(source,ctx);
 const mini=()=>elements.get('qrMini');
 function click(m,minutes){const b={dataset:{m,minutes:String(minutes??'')}};assert.ok(mini(),'mini player is visible');mini().listeners.click({target:{closest:()=>b},stopPropagation(){}});}
 function advance(ms,{run=true}={}){now+=ms;if(run){for(let i=0;i<100;i++){const due=[...scheduled].filter(([,t])=>t.due<=now).sort((a,b)=>a[1].due-b[1].due)[0];if(!due)break;scheduled.delete(due[0]);due[1].fn();}}}
 async function start(){window.quranListen(3);await Promise.resolve();await Promise.resolve();assert.ok(mini());assert.match(mini().innerHTML,/data-m="expand"/);click('expand');return audio[0]}
 return {start,click,mini,advance,docEvents,winEvents,mediaSession,marks:()=>marks,ls,deck:window.KunQuranDeckAudio,audio};
}
test('new mini player offers precisely 10, 30, 60 and 120 minute sleep choices',async()=>{
 const f=fixture();await f.start();assert.match(f.mini().innerHTML,/data-m="timer"/);f.click('timer');
 for(const m of [10,30,60,120])assert.match(f.mini().innerHTML,new RegExp('data-minutes="'+m+'"'));
 assert.doesNotMatch(f.mini().innerHTML,/data-minutes="(5|15|45|90)"/);
 assert.match(f.mini().innerHTML,/Выключить таймер/);
});
test('all four deadlines stop playback without adding a read page, and clear the system player',async()=>{
 for(const minutes of [10,30,60,120]){
  const f=fixture(),a=await f.start();f.click('sleep',minutes);
  assert.match(f.mini().innerHTML,/qr-mini-countdown/);
  f.advance(minutes*60000-1);assert.equal(a.paused,false);
  f.advance(1);assert.equal(a.paused,true);assert.equal(a.src,'');assert.equal(f.mini(),undefined);assert.equal(f.marks(),0);
  assert.equal(f.ls.has('qr_readpages'),false);assert.equal(f.mediaSession.metadata,null);
 }
});
test('sleep timer is cancelled and can be replaced; invalid selections are ignored',async()=>{
 const f=fixture(),a=await f.start();f.click('sleep',10);assert.match(f.mini().innerHTML,/10:00/);f.advance(60000);f.click('sleep',30);assert.match(f.mini().innerHTML,/30:00/);f.advance(9*60000);assert.equal(a.paused,false);
 f.click('sleep',0);assert.doesNotMatch(f.mini().innerHTML,/qr-mini-countdown/);f.advance(40*60000);assert.equal(a.paused,false);
 f.click('sleep',5);f.advance(5*60000);assert.equal(a.paused,false);
});
test('background timer deadline is enforced before starting another ayah even when timer callbacks were suspended',async()=>{
 const f=fixture(),a=await f.start();f.click('sleep',10);const count=a.playCount;f.advance(10*60000,{run:false});a.emit('ended');
 assert.equal(a.paused,true);assert.equal(a.playCount,count);assert.equal(f.ls.has('qr_readpages'),false);
});
test('timeupdate and visibility restore expired wall-clock deadline without waiting for timer callbacks',async()=>{
 for(const signal of ['timeupdate','visibilitychange','pageshow']){
  const f=fixture(),a=await f.start();f.click('sleep',10);f.advance(10*60000,{run:false});
  if(signal==='timeupdate')a.emit(signal);else if(signal==='visibilitychange')f.docEvents[signal]();else f.winEvents[signal]();
  assert.equal(a.paused,true);assert.equal(f.mini(),undefined);
 }
});
test('manual stop cancels timer and system media metadata; playback can subsequently start fresh',async()=>{
 const f=fixture(),a=await f.start();f.click('sleep',10);f.click('x');await f.start();f.advance(11*60000);assert.equal(a.paused,false);assert.ok(f.mini());
 assert.match(f.mediaSession.metadata.title,/Аль-Бакара/);assert.ok(f.mediaSession.metadata.artwork.some(x=>x.src.includes('quran-player-cover')));
});
test('new mini-player assets are versioned and present in offline shell',()=>{
 const html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8');
 for(const name of ['js/modules/quran-reader.js?v=reader85','css/quran-player.css?v=player81']){assert.ok(html.includes(name));assert.ok(sw.includes(name));}
 assert.ok(sw.includes('images/emerald/quran-player-cover.jpg'));assert.ok(fs.existsSync('images/emerald/quran-player-cover.jpg'));
});

test('Yasser ad-Dossari uses his actual EveryAyah files, never an unsupported surah-only edition',async()=>{
 const f=fixture('ar.yasseraldossari'),a=await f.start();
 assert.equal(a.src,'https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/002006.mp3');
 assert.match(f.mini().innerHTML,/Ясир ад-Досари/);
 a.emit('ended');assert.equal(a.src,'https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/002007.mp3');
});
test('timer expiry or manual stop during asynchronous next page prevents playback from restarting',async()=>{
 for(const manual of [true,false]){
  const f=fixture(),a=await f.start();f.click('sleep',10);
  a.emit('ended');a.emit('ended');const n=a.playCount;
  if(manual)f.click('x');else f.advance(10*60000,{run:false});
  await Promise.resolve();await Promise.resolve();
  assert.equal(a.playCount,n);assert.equal(a.paused,true);
 }
});
test('Luhaidan plays official per-ayah MP3Quran URLs with ayah metadata',async()=>{
 const f=fixture('ar.muhammadalluhaidan'),a=await f.start();
 assert.equal(a.src,'https://api.mp3quran.net/v4/recitations/muhammad-luhaidan/r1/surahs/2/clip?ayah=6');
 assert.match(f.mini().innerHTML,/Мухаммад аль-Люхайдан/);
 assert.match(f.mini().innerHTML,/Следующий аят/);
 assert.match(f.mediaSession.metadata.title,/Аль-Бакара.*аят 6/);
 a.emit('ended');assert.match(a.src,/clip[?]ayah=7$/);
 f.click('p');assert.match(a.src,/clip[?]ayah=6$/);
 assert.equal(f.ls.has('qr_readpages'),false);
});
test('Luhaidan page completion and manual skipping do not grant page or hatm credit',async()=>{
 const f=fixture('ar.muhammadalluhaidan'),a=await f.start();
 f.click('n');f.click('n');await Promise.resolve();await Promise.resolve();
 assert.match(a.src,/clip[?]ayah=17$/);
 assert.equal(f.ls.has('qr_readpages'),false);assert.equal(f.marks(),0);
});
test('Luhaidan timer expiry stops without loading next ayah or awarding pages',async()=>{
 const f=fixture('ar.muhammadalluhaidan'),a=await f.start();f.click('sleep',10);f.advance(600000,{run:false});a.emit('ended');
 assert.equal(a.paused,true);assert.equal(a.src,'');assert.equal(f.ls.has('qr_readpages'),false);
});
test('queued clip retries are bounded, never skip verses and cancel on stop or seeking another ayah',async()=>{
 const f=fixture('ar.muhammadalluhaidan'),a=await f.start();
 const count=a.playCount;a.emit('error');f.advance(4999);assert.equal(a.playCount,count);
 f.advance(1);assert.equal(a.playCount,count+1);assert.match(a.src,/ayah=6$/);
 a.emit('error');f.click('n');const nextCount=a.playCount;f.advance(30000);assert.equal(a.playCount,nextCount);assert.match(a.src,/ayah=7$/);
 a.emit('error');f.click('x');const stopCount=a.playCount;f.advance(30000);assert.equal(a.playCount,stopCount);assert.equal(a.src,'');
 assert.equal(f.ls.has('qr_readpages'),false);
});
test('queued clip retries stop after four attempts',async()=>{
 const f=fixture('ar.muhammadalluhaidan'),a=await f.start();
 for(let i=0;i<4;i++){a.emit('error');f.advance(15000);}
 assert.equal(a.src,'');assert.equal(f.mini(),undefined);assert.equal(f.ls.has('qr_readpages'),false);
});
test('reader player is versioned, single playback control, timer and progress present',()=>{
 const html=fs.readFileSync('index.html','utf8'),sw=fs.readFileSync('sw.js','utf8');
 for(const p of ['js/modules/quran-reader.js?v=reader85','css/quran-inside.css?v=reader85']){assert.ok(html.includes(p));assert.ok(sw.includes(p));}
 assert.ok(fs.existsSync('css/quran-inside.css'));
 assert.match(source,/data-act="pl-timer"/);assert.match(source,/qr-inner-progress/);
 assert.match(source,/qr-has-player/);
 const css=fs.readFileSync('css/quran-inside.css','utf8');assert.match(css,/\.qr-has-player[^\n]*\.qr-play[^\n]*display:none/);
 assert.match(css,/\.qr-ay\.playing[^\n]*background:transparent/);
});
test('removed reciter preference safely falls back to Alafasy, not Zaki audio',async()=>{
 const f=fixture('ar.zakialdaghestani'),a=await f.start();
 assert.match(a.src,/ar.alafasy/);assert.match(f.mini().innerHTML,/Мишари Альфасы/);
 assert.doesNotMatch(source,/Заки аль-Дагестани|zaki-daghistani/);
});
test('Luhaidan stops at end of page when auto-next disabled',async()=>{
 const f=fixture('ar.muhammadalluhaidan');f.ls.set('qr_s',JSON.stringify({rec:'ar.muhammadalluhaidan',auto:false,automark:true}));const a=await f.start();
 f.click('n');assert.match(a.src,/ayah=7$/);a.emit('ended');
 assert.equal(a.paused,true);assert.equal(a.src,'');assert.equal(f.ls.has('qr_readpages'),false);
});

test('approved new reader has bottom-only reading settings, independent themes and official font',()=>{
 const top=source.slice(source.indexOf('function renderTop'),source.indexOf('function khatmPage'));
 const pageTop=top.slice(top.indexOf("var m=st.data"));
 assert.doesNotMatch(pageTop,/data-act="settings"|qr-head-mode/);
 assert.match(source,/qr-medina-gear" data-act="settings"/);
 assert.match(source,/readerTheme/);assert.match(source,/KFGQPC Hafs/);
 for(const p of ['fonts/kfgqpc-hafs.ttf','fonts/kfgqpc-license.txt','fonts/amiri.ttf','fonts/amiri-quran.ttf','fonts/scheherazade.ttf'])assert.ok(fs.existsSync(p));
});
test('Tajweed styling uses the original Uthmani text, preserves marks and rejects mismatched verses',()=>{
 const funcs=source.slice(source.indexOf('const RULES='),source.indexOf('function norm(w)'));
 const ctx={};vm.runInNewContext('const esc=s=>s;const cleanBase=s=>s.trim();'+funcs+';globalThis.colored=colored;',ctx);
 const original='ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ';
 const out=ctx.colored('ٱهْدِنَا ٱلصِّرَ[n[ٲ]طَ ٱلْمُسْتَقِيمَ',original);
 assert.equal(out.replace(/<[^>]+>/g,''),original);
 assert.doesNotMatch(out,/ٲ/);
 assert.equal(ctx.colored('[g[خطأ]',original),original);
 assert.match(ctx.colored('بِ[n[سْ]مِ','بِسْمِ'),/<span class="tj-n">سْ<\/span>/);
});
test('quiet current verse indicator follows only the playing ayah, honors scroll preference and never paints a background',()=>{
 const f=source.slice(source.indexOf('function markPlaying('),source.indexOf('function renderPlayer()'));
 const classes=new Set(),attribs={},scrolls=[];
 const e={classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)},setAttribute:(k,v)=>attribs[k]=v,removeAttribute:k=>delete attribs[k],getBoundingClientRect:()=>({top:900,height:90})};
 const b={scrollTop:0,querySelectorAll:()=>classes.has('playing')?[e]:[],querySelector:()=>e,getBoundingClientRect:()=>({top:100,height:600}),scrollTo:o=>scrolls.push(o)};
 const au={readyState:0,paused:false,ended:false};
 const ctx={body:()=>b,P:{i:0,q:[{n:1}]},au,clipWaiting:false,st:{sheet:null},setting:()=>true,window:{matchMedia:()=>({matches:false})},clearWordFollow:()=>{},updateWordFollow:()=>false,Math};
 vm.runInNewContext(f+';globalThis.markPlaying=markPlaying;',ctx);
 ctx.markPlaying(true);assert.equal(classes.has('playing'),false);
 au.readyState=4;ctx.markPlaying(true);assert.equal(classes.has('playing'),true);assert.equal(attribs['aria-current'],'true');assert.equal(scrolls[0].behavior,'smooth');
 ctx.setting=()=>false;ctx.markPlaying(true);assert.equal(scrolls.length,1);au.paused=true;ctx.markPlaying(false);assert.equal(classes.has('playing'),false);
 const css=fs.readFileSync('css/quran-sajda.css','utf8');assert.match(css,/qr-mushaf .qr-ay\.playing\{text-decoration:underline/);assert.match(css,/qr-by-verse .qr-ay\.playing::before/);
});


test('expanded catalog keeps seven IDs and adds 26 distinct reciters to both reader and cassette',()=>{
 const f=fixture(),r=f.deck.catalog().reciters;assert.equal(r.length,33);assert.equal(new Set(r.map(x=>x.id)).size,33);assert.ok(r.some(x=>x.id==='ar.muhammadalluhaidan'));assert.ok(r.some(x=>x.id==='api.ghamadi'));assert.ok(r.every(x=>x.fullSurah===true));
});
test('cassette plays one full surah file, seeks whole surah and moves to next full surah without hatm',()=>{
 const f=fixture();assert.equal(f.deck.start('ar.alafasy',1),true);const a=f.audio[0];assert.match(a.src,/mishary-alafasy\/r1\/001\.mp3/);assert.equal(f.deck.state().count,1);assert.equal(f.deck.state().ayah,null);assert.equal(f.deck.state().full,true);f.deck.seek(17);assert.equal(a.currentTime,17);a.emit('ended');assert.match(a.src,/mishary-alafasy\/r1\/002\.mp3/);assert.equal(f.deck.state().surah,2);assert.equal(f.deck.state().deck,true);assert.equal(f.marks(),0);assert.equal(f.ls.has('qr_readpages'),false);
});
test('new cassette and reading choose same reciter with different recording modes',async()=>{
 const f=fixture();assert.equal(f.deck.start('api.ghamadi',2),true);const a=f.audio[0];assert.match(a.src,/surah-audio\/ghamadi\/2|saad-ghamdi\/r1\/002\.mp3/);assert.equal(f.deck.state().count,1);f.deck.stop();await f.start();assert.match(a.src,/Ghamadi_40kbps\/002006\.mp3|audio\/ghamadi\/surah\/2\/ayah\/6/);assert.equal(f.deck.state().deck,false);
});
test('Luhaidan full cassette does not request clips or prematurely advance on error',()=>{
 const f=fixture();assert.equal(f.deck.start('ar.muhammadalluhaidan',114),true);const a=f.audio[0];assert.match(a.src,/muhammad-luhaidan\/r1\/114\.mp3/);assert.doesNotMatch(a.src,/clip/);a.emit('ended');assert.equal(f.deck.state().active,false);assert.equal(f.marks(),0);
});

test('cassette checks actual progress, probes a reserve after three seconds without stopping first stream',()=>{
 const f=fixture();f.deck.start('ar.yasseraldossari',1);const primary=f.audio[0];primary.emit('playing');
 assert.equal(f.deck.state().playing,false,'a playing event alone is insufficient');
 f.advance(2999);assert.equal(f.audio.length,1);f.advance(1);assert.equal(f.audio.length,2);
 const probe=f.audio[1];assert.match(probe.src,/yasser-dosari/);assert.equal(primary.paused,false);assert.equal(probe.playCount,0);
 primary.currentTime=.3;primary.emit('timeupdate');assert.equal(f.deck.state().playing,true);assert.equal(probe.src,'');
});
test('ready reserve replaces a stalled source; all failures expose retry instead of indefinite spinner',()=>{
 const f=fixture();f.deck.start('ar.yasseraldossari',1);const primary=f.audio[0];f.advance(3000);const probe=f.audio[1];assert.ok(probe);probe.emit('canplay');assert.equal(f.audio.filter(x=>!x.paused).length,1);let active=f.audio.find(x=>!x.paused);assert.match(active.src,/yasser-dosari/);f.advance(12000);assert.equal(f.deck.state().failed,true);assert.equal(f.deck.state().pending,false);
});
test('stop cancels the reserve and delayed events cannot restart playback',()=>{
 const f=fixture();f.deck.start('ar.yasseraldossari',1);f.advance(3000);const probe=f.audio[1];assert.ok(probe);f.deck.stop();probe.emit('canplay');f.advance(20000);assert.equal(f.deck.state().active,false);assert.ok(f.audio.every(x=>x.paused));
});
test('mobile preload restrictions cannot block the alternate forever',()=>{
 const f=fixture();f.deck.start('ar.alafasy',1);f.advance(3000);assert.match(f.audio[1].src,/quranicaudio/);f.advance(9000);assert.match(f.audio.find(x=>!x.paused).src,/quranicaudio/);f.advance(12000);assert.equal(f.deck.state().failed,true);
});
test('pause cancels pending automatic fallback; resume requires an advancing clock',()=>{
 const f=fixture();f.deck.start('ar.yasseraldossari',1);f.advance(3000);const probe=f.audio[1];f.deck.pause();probe.emit('canplay');f.advance(20000);assert.equal(f.deck.state().paused,true);assert.equal(f.audio.filter(x=>!x.paused).length,0);f.deck.resume();assert.equal(f.deck.state().pending,true);const active=f.audio.find(x=>!x.paused);active.currentTime=.4;active.emit('timeupdate');assert.equal(f.deck.state().playing,true);
});
test('cassette resume saves fractional time on pagehide, pause and seeks, then restores same recording',()=>{
 const f=fixture();f.deck.start('ar.alafasy',36);let a=f.audio[0];a.currentTime=17.4321;f.winEvents.pagehide();assert.equal(f.deck.bookmark('ar.alafasy',36).elapsed,17.4321);
 const g=fixture();g.ls.set('qr_deck_resume_v1',f.ls.get('qr_deck_resume_v1'));g.deck.start('ar.alafasy',36);assert.equal(g.audio[0].currentTime,17.4321);g.deck.seek(20.5678);g.deck.pause();assert.equal(g.deck.bookmark('ar.alafasy',36).elapsed,20.5678);
 g.deck.start('ar.yasseraldossari',36);assert.equal(g.deck.bookmark('ar.alafasy',36).elapsed,20.5678);assert.equal(g.deck.bookmark('ar.yasseraldossari',36),null);
});
test('natural end clears bookmark, does not re-credit Quran pages',()=>{
 const f=fixture();f.deck.start('ar.alafasy',1);f.deck.seek(17.2);assert.ok(f.deck.bookmark('ar.alafasy',1));f.audio[0].emit('ended');assert.equal(f.deck.bookmark('ar.alafasy',1),null);assert.equal(f.deck.state().surah,2);assert.equal(f.marks(),0);
});
