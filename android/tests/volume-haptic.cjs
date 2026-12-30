const {test}=require('node:test'),a=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync('app/src/main/assets/site/js/modules/quran-cassette-deck.js','utf8');
const code=src.slice(src.indexOf('function commitVolume('),src.indexOf('function dialPoint('));
function fixture({native=true,on=true,click=true,hidden=false}={}){
 let vol=1,time=100,events=[],sound=[],vibrated=[];
 const dial={classList:{toggle(){}}},window={kunHaptics98Enabled:()=>on};
 if(native)window.kunAndroid={postMessage:s=>events.push(JSON.parse(s))};
 const c=vm.createContext({window,document:{hidden},localStorage:{getItem:()=>on?'on':'off'},navigator:{vibrate:n=>vibrated.push(n)},engine:{state:()=>({volume:vol}),volume:n=>vol=n},detentValue:n=>n,q:()=>dial,text(){},paintVolume(){},performance:{now:()=>time},clickEnabled:click,makeClick:x=>sound.push(x),volumeUpdating:false,lastVolumeFeedback:-Infinity});
 vm.runInContext(code,c);return {events,sound,vibrated,step(n,ms=50,feedback=true){time+=ms;return c.commitVolume(n,feedback);}};
}
test('native detent emits one native message, not browser vibration',()=>{let f=fixture();f.step(.8);a.deepEqual(f.events,[{kind:'volumeHaptic'}]);a.deepEqual(f.vibrated,[]);a.equal(f.sound.length,1);});
test('disabled click sound does not disable native vibration',()=>{let f=fixture({click:false});f.step(.8);a.equal(f.events.length,1);a.equal(f.sound.length,0);});
test('disabled haptics or hidden application sends no vibration',()=>{for(const opts of [{on:false},{hidden:true}]){let f=fixture(opts);f.step(.8);a.equal(f.events.length,0);}});
test('rapid changes rate limited and no detent change emits no signal',()=>{let f=fixture();f.step(.8);f.step(.8,1);f.step(.7,1);f.step(.6,50);a.equal(f.events.length,2);f.step(.5,100,false);a.equal(f.events.length,2);});
test('non-native fallback once only',()=>{let f=fixture({native:false});f.step(.8);a.deepEqual(f.vibrated,[8]);a.deepEqual(f.events,[]);});
test('Android native handler is foreground-only and respects platform settings',()=>{let n=fs.readFileSync('app/src/main/java/com/kunmusliman/app/MainActivity.java','utf8');a.match(n,/case "volumeHaptic":.*v.isShown\(\).*v.hasWindowFocus\(\).*performHapticFeedback\(HapticFeedbackConstants.CLOCK_TICK\)/);});
