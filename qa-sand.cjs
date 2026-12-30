const chrome=require('@sparticuz/chromium'),pw=require('playwright-core'),http=require('node:http'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=path.resolve('sand-dist');
const srv=http.createServer((req,res)=>{
 let file=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(file==='/')file='/index.html';
 const name=path.resolve(root,'.'+file);
 if(!name.startsWith(root+'/')||!fs.statSync(name,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);res.end();return}
 const mime={'.html':'text/html;charset=utf-8','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.mp4':'video/mp4','.svg':'image/svg+xml'};
 res.writeHead(200,{'Content-Type':mime[path.extname(name)]||'application/octet-stream'});fs.createReadStream(name).pipe(res);
});
(async()=>{
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+srv.address().port;
 const browser=await pw.chromium.launch({args:[...chrome.args,'--disable-gpu'],executablePath:await chrome.executablePath(),headless:true});
 try {
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 p.setDefaultTimeout(15000);
 await p.addLocatorHandler(p.locator('.kun-easter-reveal').last(),async()=>await p.locator('.kun-easter-reveal').last().locator('button').last().click());
 await p.addInitScript(()=>{window.flightShown=false;new MutationObserver(records=>{for(let r of records)for(let child of r.addedNodes)if(child.nodeName==='VIDEO'&&r.target===document.body)window.flightShown=true}).observe(document,{subtree:true,childList:true})});
 let count=0,flight=false,errors=[];
 p.on('pageerror',e=>{errors.push(e.message.slice(0,100));console.log('SAND ERROR',e.stack?.slice(0,240)||e.message.slice(0,100))});
 await p.route('**/*',r=>{let u=r.request().url();if(!u.startsWith(origin+'/'))return r.abort(); if(u.includes('/themes/'))count++;return r.continue()});
 await p.goto(origin,{waitUntil:'domcontentloaded'});
 await p.waitForSelector('#kunEntryGate .sand-picker');assert.equal(count,0);
 await p.click('.sand-picker');await p.waitForSelector('body[data-sand]');
 console.log('SAND installed',count);
 const downloads=count;await p.reload({waitUntil:'domcontentloaded'});await p.waitForSelector('#kunEntryGate #sandWind');
 assert.equal(count,downloads);console.log('SAND reload OK');
 await p.waitForSelector('#splashScreen',{state:'hidden',timeout:14500});
 await p.click('.sand-volume');assert.equal(await p.getAttribute('.sand-volume','aria-pressed'),'true');await p.click('.sand-volume');
 await p.click('.sand-replay');assert.equal(await p.isVisible('#kunEntryEmail'),true);
 await p.click('#kunEntryEmail');await p.waitForSelector('#authModal #loginBtn');await p.click('#authModal .close-modal');
 await p.click('#kunEntryGuest');await p.click('#kunGuestContinue');await p.waitForSelector('#kunEntryGate',{state:'hidden',timeout:16000});
 console.log('SAND offline guest OK');
 await p.waitForSelector('body > video',{state:'detached'});
 if(await p.isVisible('#kunOnboardingSkip'))await p.click('#kunOnboardingSkip');
 await p.waitForSelector('.sand-links button');
 assert.equal(await p.evaluate(()=>window.flightShown),true);console.log('SAND flight OK');
 await p.screenshot({path:'/tmp/actual-home.png'});
 for(const [index,route] of [[4,'hub-quran'],[2,'azkar'],[5,'zikr'],[3,'live-stories']]){
   await p.click('.sand-links button:nth-child('+index+')');
   await p.waitForSelector('#module-'+route+'.active');
   await p.click('#backButton');await p.waitForSelector('.sand-links button');
 }
 for(const route of ['hub-quran','azkar','collection','settings','home']){
   await p.click('.tab-item[data-tab="'+route+'"]');
   await p.waitForSelector(route==='home'?'.sand-links button':'#module-'+route+'.active');
 }
 console.log('SAND 4 shortcuts and 5 tabs OK');
 const modules=await p.locator('.module-screen').evaluateAll(nodes=>nodes.map(e=>e.id.slice(7)));
 const before=await p.locator('#module-collection').count();
 const report=[];
 for(const id of modules){
   try{
    await p.evaluate(id=>window.openModule(id),id);await p.waitForTimeout(300);
    const out=await p.evaluate(id=>{const el=document.getElementById('module-'+id);return [el.classList.contains('active'),el.scrollWidth-el.clientWidth,el.querySelectorAll('button,a,input,select').length]},id);
    report.push([id,...out]);
    await p.evaluate(()=>window.goHome());
   }catch(e){console.log('SAND module error',id,e.message.slice(0,115))}
 }
 console.log('SAND modules',JSON.stringify(report));
 assert.equal(report.length,modules.length);assert.ok(report.every(m=>m[1]&&m[2]<3));
 for(let name of ['openIslamicCalendar','openChestRoll','openFathWheel','openLeaderboard','openGroupKhatm']){
   await p.evaluate(n=>{window[n]()},name);
   await p.waitForTimeout(380);if(await p.isVisible('.kun-easter-reveal button'))await p.locator('.kun-easter-reveal button').last().click();
   await p.screenshot({path:'/tmp/'+name+'.png'});
   const back=await p.evaluate(()=>{let b=Array.from(document.querySelectorAll('.premium-tools-back,.overlay-back-btn,.chest-selector-header button,[aria-label="Назад"]')).filter(el=>el.offsetWidth).pop();if(b)b.click();return b?.className});
   console.log('SAND overlay',name,back);await p.waitForTimeout(350);
 }
 await p.reload({waitUntil:'domcontentloaded'});
 await p.waitForSelector('.sand-links button',{state:'attached'});
 await p.waitForSelector('#kunEntryGate',{state:'hidden',timeout:16000});
 if(await p.isVisible('#kunOnboardingSkip'))await p.click('#kunOnboardingSkip');
 
 await p.evaluate(()=>window.openModule('azkar'));
 for(const period of ['after','sleep']){
  await p.click('[data-period="'+period+'"]');await p.click('.sand-plus');assert.equal(await p.innerText('.sand-practice output'),'1 из 33');await p.click('.sand-practice header button')
 }
 await p.evaluate(()=>window.goHome());await p.click('.tab-item[data-tab=settings]');
 await p.click('[data-km-theme=dark]');assert.equal(await p.locator('body[data-sand]').count(),0);
 await p.click('.sand-choice');await p.click('[data-theme=sand]');await p.waitForSelector('body[data-sand]');
 assert.equal(count,downloads);assert.equal(before,await p.locator('#module-collection').count());
 assert.equal(errors.length,0);console.log('SAND switch OK',errors.length);
 }finally{await browser.close()}
})().catch(e=>{console.error('SAND failure',e.message.slice(-1400));process.exitCode=1}).finally(()=>srv.close());
