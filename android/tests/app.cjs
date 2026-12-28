/* Private ephemeral browser. All requests outside this local copy are blocked. */
const {chromium}=require("playwright"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.join(__dirname,'../app/src/main/assets');
const origin="https://mgmdov.github.io/Kunmusliman/";
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,headless:true,args:['--no-sandbox']});
 try{
 const c=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:"ru-RU",timezoneId:"Europe/Moscow",serviceWorkers:"block"});
 const p=await c.newPage();p.setDefaultTimeout(7500);
 await p.route('**/*',r=>{
  const u=r.request().url();if(!u.startsWith(origin))return r.abort();
  const rel=decodeURIComponent(u.slice(origin.length).split('?')[0]||'index.html');
  if(rel.includes('..'))return r.abort();
  const f=path.join(root,'site',rel);
  if(!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();return r.fulfill({path:f});
 });
 p.on('pageerror',err=>console.log('Page error',err.message.slice(0,123)));
 await p.addInitScript(()=>{localStorage.setItem('kun_lang_v1','ru');window.sent=[];window.kunAndroid={postMessage:s=>window.sent.push(JSON.parse(s))};});
 await p.goto(origin,{waitUntil:"load",timeout:30000});
 for(let file of ['bridge.js','widgets.js','alerts.js'])await p.addScriptTag({content:fs.readFileSync(path.join(root,file),'utf8')});
 await p.evaluate(()=>startKunGuestEntry());
 await p.waitForFunction(()=>window.__kunEntryReady===true);
 if(await p.locator('#kunOnboardingSkip').isVisible())await p.locator('#kunOnboardingSkip').evaluate(b=>b.click());
 const success=await p.evaluate(()=>fetchPrayerByCoords(43.688387,45.051949,'Бено-Юрт','Россия',false,'RU-CE'));
 assert.equal(success,true);
 await p.waitForTimeout(720);
 const snapshots=await p.evaluate(()=>sent.filter(x=>x.kind==='prayer').map(m=>m.snapshot));
 console.log('schedule sizes',snapshots.map(x=>x.events.length));
 let x=snapshots.at(-1);assert.equal(x.city,'Бено-Юрт');assert.equal(x.timezone,'Europe/Moscow');
 assert.equal(x.events.length,150);assert(x.events.every((v,i)=>!i||v.at>x.events[i-1].at));
 assert(x.events.filter(v=>v.key==='Dhuhr').every(v=>v.time==='12:30'));
 assert.deepEqual(x.events.slice(0,5).map(v=>v.key),['Fajr','Dhuhr','Asr','Maghrib','Isha']);
 assert(!JSON.stringify(x).includes('lat"'));assert(!JSON.stringify(x).includes('uid"'));
 const source=await p.evaluate(()=>KunPrayerScheduleUI.snapshot().events.map(v=>v.at));
 assert.deepEqual(x.events.slice(0,source.length).map(v=>v.at),source);
 console.log('Prayer projection and 30-day reserve OK');
 if(process.env.KUN_TEST_DIR)fs.writeFileSync(path.join(process.env.KUN_TEST_DIR,'schedule.json'),JSON.stringify(x));
 await p.locator('#splashScreen').waitFor({state:'hidden',timeout:28500});
 if(await p.locator('#kunLangPicker').isVisible())await p.locator('.kun-lang-btn[data-c=ru]').click();
 if(await p.locator('#kunOnboardingSkip').isVisible())await p.locator('#kunOnboardingSkip').click();
 await p.evaluate(()=>window.openNotifSettings());
 await p.waitForTimeout(420);
 await p.selectOption('#azanSelect','azan-3');await p.evaluate(()=>KunAlerts.render({enabled:true,allowed:true,exact:false,pre:true,sound:'none',next:'Зухр · 12:30 · Бено-Юрт',until:'—',backup:true}));
 console.log('settings visible',await p.locator('#kaOn').isVisible(),await p.locator('#azanSelect').isVisible());
 if(process.env.KUN_TEST_DIR)await p.screenshot({path:path.join(process.env.KUN_TEST_DIR,'android-settings.png')});
 assert(await p.locator('#kaOn').isVisible());
 for(let i=1;i<=5;i++){
  await p.selectOption('#azanSelect','azan-'+i);
  assert.equal(await p.evaluate(()=>sent.filter(x=>x.kind==='alertChoice').at(-1).sound),'azan-'+i);
  assert.equal(await p.evaluate(()=>localStorage.getItem('azan_choice_v1')),'azan-'+i);
 }
 await p.locator('#kaPre').click();assert.equal(await p.evaluate(()=>sent.filter(x=>x.kind==='alertPre').at(-1).enabled),false);
 await p.locator('#kaExact').click();assert(await p.evaluate(()=>sent.some(x=>x.kind==='alertExact')));
 await p.locator('#kaTry').click();assert.equal(await p.evaluate(()=>sent.filter(x=>x.kind==='alertTest').at(-1)?.sound),'azan-5');
 await p.locator('#kaOn').click();assert.equal(await p.evaluate(()=>sent.filter(x=>x.kind==='alertEnable').at(-1)?.enabled),false);
 await p.selectOption('#azanSelect','none');assert.equal(await p.evaluate(()=>sent.filter(x=>x.kind==='alertChoice').at(-1)?.sound),'none');
 await p.evaluate(()=>KunAlerts.render({enabled:false,allowed:false,exact:true}));
 assert(await p.locator('#kaAllow').isVisible());assert(!await p.locator('#kaPreLabel').isVisible());assert(!await p.locator('#kaExact').isVisible());
 console.log('Test notification, 5 tones, silent channel, permissions, precision and early toggle OK');
 await p.evaluate(()=>{window.userData.unlockedCards=['su1','su18','su67','ee_secret','p24'];KunWidgets.publish();});
 const cards=await p.evaluate(()=>sent.filter(x=>x.kind==='widgets').at(-1).snapshot.cards.map(c=>c.id));
 assert.deepEqual(cards,['su1','su18','su67']);
 console.log('Guest widget selection OK');
 }finally{await browser.close();}
})().catch(err=>{console.error(err.message.slice(-685),err.stack.split('\n').filter(a=>a.includes('.cjs:')).slice(-3));process.exitCode=1;});
