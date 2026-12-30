'use strict';const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const sourceRoot=path.resolve(__dirname,'..'),src=fs.readFileSync(path.join(sourceRoot,'js/modules/khatm.js'),'utf8'),app=fs.readFileSync(path.join(sourceRoot,'js/app.js'),'utf8');
// Synthetic page geometry derived from the app's pinned coverage metadata.
// No Quran text, private profile or remote service is used.
const raw=fs.readFileSync(path.join(sourceRoot,'js/wallet-managed-khatm.js'),'utf8'),first=JSON.parse(raw.match(/const PAGE_FIRST=(\[.*?\]),SURAH_FIRST=/s)[1]),counts=JSON.parse(raw.match(/const SURAH_TOTALS=(\[.*?\]);/s)[1]);
const pages=Array.from({length:605},()=>[]),surahPages=[],verses=[],q={surahs:[]};
for(let s=1;s<=114;s++){
 q.surahs.push({englishName:'fixture-sura-'+s});
 for(let a=1;a<=counts[s];a++)verses.push({number:verses.length+1,numberInSurah:a,text:'fixture-no-religious-text',surah:{number:s,numberOfAyahs:counts[s]}});
}
for(let p=1;p<=604;p++){
 const [s,a]=first[p],start=verses.findIndex(v=>v.surah.number===s&&v.numberInSurah===a);
 let end=verses.length;if(p<604){const [s2,a2]=first[p+1];end=verses.findIndex(v=>v.surah.number===s2&&v.numberInSurah===a2);}
 for(const v of verses.slice(start,end)){pages[p].push({...v,page:p});surahPages[v.surah.number]??=p;}
}
const copy=o=>JSON.parse(JSON.stringify(o)),range=(n,m=1)=>Array.from({length:n},(_,i)=>i+m);
function fixture({profile,values,online=true,allowed=true}={}){
 let time=Date.parse('2026-12-30T06:00:00+03:00'),xpEvents=[],stars=[],daily=[],weekly=[],army=[],notifications=[],events={},buttons={};
 const userData=profile||{khatm:{readPages:0,currentPage:1,currentSura:1,currentAyah:1,completedKhatms:0},xp:0,stars:{totalStars:20},unlockedCards:[],unlockedSurahs:[],achievements:['keep-achievement'],groupKhatm:{pages:7}};
 const storage=values||new Map([['qr_bm',JSON.stringify([{s:3,a:2,p:50}])]]);
 class Clock extends Date{constructor(...v){super(...(v.length?v:[time]))}static now(){return time}}
 const button=n=>buttons[n]||=( {id:n,style:{},value:'',classList:{toggle(){},add(){},remove(){}},addEventListener(e,cb){this.cb=cb;},setAttribute(){},appendChild(){}} );
 const ctx={KunWalletManagedKhatm:require(path.join(sourceRoot,'js/wallet-managed-khatm.js')),userData,Date:Clock,console:{warn(){},log(){}},document:{getElementById:n=>n.endsWith('Btn')?button(n):null},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v))},setTimeout(){},clearTimeout(){},SURA_NAMES_RU:q.surahs.map(x=>x.englishName),SAHABI_DATA:[],saveUserData(){},saveLocalBackup(){},addXP(n){userData.xp+=n;xpEvents.push(n)},awardStars(n,_,key){if(stars.includes(key))return false;stars.push(key);userData.stars.totalStars+=n;return true},showFirework(){},showNotification(n){notifications.push(n)},confirm:()=>true,unlockCardIfNotHave(id){if(!userData.unlockedCards.includes(id))userData.unlockedCards.push(id)},kunWalletLegacyMutationAllowed:()=>allowed,kunXPBudget:(_,n)=>n,completeDailyTask(x){daily.push(x)},kunRecordWeeklyQuran(...args){weekly.push(args)},addArmyMerit(x){army.push(x)},khatmSurahStart:n=>surahPages[n],addEventListener:(n,cb)=>events[n]=cb,fetch:async(url)=>{const page=Number(url.match(/page\/(\d+)/)?.[1]);return online?{ok:true,json:async()=>({code:200,data:{number:page,edition:{identifier:'quran-uthmani'},ayahs:pages[page]}})}:{ok:false}}};
 ctx.window=ctx;vm.createContext(ctx);vm.runInContext(src,ctx);
 const settle=async()=>{for(let i=0;i<20;i++)await Promise.resolve()};
 return {ctx,userData,storage,xpEvents,stars,daily,weekly,army,notifications,buttons,events,settle,go(ms){time+=ms},setOnline(v){online=v},reset(){buttons.resetKhatmBtn.cb()},surah(n){userData.khatm.currentSura=n;userData.khatm.currentPage=surahPages[n];ctx.completeCurrentSurah()},page(n,c=1){userData.khatm.currentPage=n;ctx.advanceKhatmPages(c)}};
}
function seedManual(f,n=50){for(let i=1;i<=n;i++)f.surah(i)}
const freezeMoney=p=>copy({xp:p.xp,stars:p.stars,achievements:p.achievements,cards:p.unlockedCards,surahs:p.unlockedSurahs,group:p.groupKhatm,completed:p.khatm.completedKhatms,total:p.khatm.totalPagesRead||0});
test('legacy reset after 50 completed surahs works and preserves existing counts, cards, achievements, manual bookmarks and group progress',()=>{
 const f=fixture();seedManual(f);const prior=freezeMoney(f.userData),bookmarks=f.storage.get('qr_bm');f.storage.set('qr_readpages','[7,8]');f.reset();
 a.equal(f.userData.khatm.currentPage,1);a.equal(f.userData.khatm.currentSura,1);a.equal(f.userData.khatm.currentAyah,1);a.equal(f.userData.khatm.readPages,0);a.equal(f.userData.khatm.confirmedSurahs.length,0);a.deepEqual(freezeMoney(f.userData),prior);a.equal(f.storage.get('qr_bm'),bookmarks);a.equal(f.storage.get('qr_readpages'),'[]');a.equal(JSON.parse(f.storage.get('qr_last')).s,1);
 for(let i=1;i<=50;i++)f.surah(i);a.deepEqual(freezeMoney(f.userData),prior);f.surah(51);a.equal(f.userData.xp,prior.xp+100+50*51);a.ok(f.userData.unlockedCards.includes('su51'));let xp=f.userData.xp;f.surah(51);a.equal(f.userData.xp,xp);
});
test('page read after reset advances but does not award previously credited page XP/stars/daily/army/weekly, even offline/reload',async()=>{
 const f=fixture({online:false});f.page(1,20);await f.settle();const before=freezeMoney(f.userData),count=f.userData.khatm.readPages;f.reset();a.equal(f.userData.khatm.readPages,0);a.equal(f.userData.khatm.currentPage,1);
 const g=fixture({profile:copy(f.userData),values:new Map(f.storage),online:false});g.page(1,20);await g.settle();a.equal(g.userData.khatm.readPages,count);a.deepEqual(freezeMoney(g.userData),before);a.equal(g.xpEvents.length,0);a.equal(g.stars.length,0);a.equal(g.daily.length,0);a.equal(g.weekly.length,0);a.equal(g.army.length,0);
 g.page(21);a.equal(g.userData.xp,before.xp+5);a.equal(g.userData.khatm.totalPagesRead,before.total+1);a.equal(g.stars.length,1);a.equal(g.daily.length,1);a.equal(g.weekly.length,1);a.equal(g.army.length,1);
});
test('old legacy credited page count without exact identity conservatively avoids new page rewards after reset, first new surah still grants',async()=>{
 const f=fixture();seedManual(f);delete f.userData.khatm.rewardLedger;Object.assign(f.userData.khatm,{readPages:10,totalPagesRead:10,currentPage:321});const before=freezeMoney(f.userData);f.reset();a.equal(f.userData.khatm.readPages,0);f.page(1);await f.settle();a.equal(f.userData.khatm.readPages,1);a.equal(f.userData.xp,before.xp);a.equal(f.stars.length,0);f.surah(51);a.equal(f.userData.xp,before.xp+2650);a.ok(f.userData.unlockedCards.includes('su51'));
});
test('sync reset timestamp wins against old device; previously credited round ledger unions even when reset timestamp differs',()=>{
 const f=fixture();seedManual(f);const old=copy(f.userData);f.reset();const fresh=copy(f.userData);
 const body=app.slice(app.indexOf('    function compareKhatm('),app.indexOf('    async function loadUserData(')),ctx={userData:old,Date,ensureFullDataStructure(){}};vm.runInNewContext(body,ctx);ctx.mergeProgress(fresh);
 a.equal(ctx.userData.khatm.currentSura,1);a.equal(ctx.userData.khatm.readPages,0);a.equal(ctx.userData.khatm.confirmedSurahs.length,0);a.equal(ctx.userData.khatm.rewardLedger.surahs.length,50);a.equal(ctx.userData.unlockedCards.length,50);a.equal(ctx.userData.xp,fresh.xp);
});
test('managed gate cannot be bypassed via legacy reset or complete surah',()=>{const f=fixture({allowed:false});f.userData.khatm.currentSura=50;f.reset();f.surah(50);a.equal(f.userData.khatm.currentSura,50);a.equal(f.userData.xp,0);});
test('a stale device sync restores new reset reader position and clears old marks, never removes actual bookmarks',()=>{
 const f=fixture();seedManual(f);const old=copy(f.userData);f.reset();f.surah(1);const newer=copy(f.userData);
 const storage=new Map([['qr_readpages','[7,8]'],['qr_last','{"p":321,"s":50,"a":1}'],['qr_bm','[{"p":7,"s":2,"a":38}]']]),ctx={userData:old,Date,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v))},ensureFullDataStructure(){}};
 vm.runInNewContext(app.slice(app.indexOf('    function compareKhatm('),app.indexOf('    async function loadUserData(')),ctx);ctx.mergeProgress(newer);
 a.equal(ctx.userData.khatm.currentSura,2);a.equal(JSON.parse(storage.get('qr_last')).s,2);a.equal(storage.get('qr_readpages'),'[]');a.equal(storage.get('qr_bm'),'[{"p":7,"s":2,"a":38}]');
});
test('after reset duplicate same page and undo/re-read only alter active progress, cannot create another credit or advance cumulative achievement counters',async()=>{
 const f=fixture({online:false});f.page(1,2);f.reset();f.page(1);const prior=freezeMoney(f.userData);f.page(1);a.equal(f.userData.khatm.readPages,1);a.deepEqual(freezeMoney(f.userData),prior);
 f.buttons.removePageBtn.cb();a.equal(f.userData.khatm.readPages,0);a.equal(f.userData.khatm.currentPage,1);f.page(1);a.equal(f.userData.khatm.readPages,1);a.deepEqual(freezeMoney(f.userData),prior);
});
test('existing rewarded card with absent unlockedSurahs marker is repaired without paying it again',()=>{
 const f=fixture();f.userData.unlockedCards.push('su50');f.ctx.unlockSurahAchievement(50);a.equal(f.userData.xp,0);a.ok(f.userData.unlockedSurahs.includes(50));
});
test('same-round ledger union preserves newly paid pages from another device despite differing reset timestamps',()=>{
 const f=fixture({online:false});f.page(1,3);const old=copy(f.userData);f.reset();f.page(4);
 const other=fixture({profile:old,online:false});other.page(5);const newProfile=copy(f.userData);
 const ctx={userData:newProfile,Date,ensureFullDataStructure(){}};
 vm.runInNewContext(app.slice(app.indexOf('    function compareKhatm('),app.indexOf('    async function loadUserData(')),ctx);ctx.mergeProgress(other.userData);
 a.deepEqual(Array.from(ctx.userData.khatm.rewardLedger.pages).sort((a,b)=>a-b),[1,2,3,4,5]);a.equal(ctx.userData.khatm.readPages,1);a.equal(ctx.userData.khatm.currentPage,5);
 const g=fixture({profile:copy(ctx.userData),online:false});const xp=g.userData.xp;g.page(5);a.equal(g.userData.xp,xp);a.equal(g.userData.khatm.readPages,2);g.page(6);a.equal(g.userData.xp,xp+5);
});
test('managed adapter accepts reset receipt with actual recovered server projection: confirmedSurahs is on khatm, not walletKhatmState',async()=>{
 const K=require(path.join(sourceRoot,'js/wallet-managed-khatm.js'));
 const profile={khatm:{currentPage:520,currentSura:51,currentAyah:1,readPages:0,period:30,completedKhatms:0,confirmedSurahs:range(50),totalPagesRead:0},walletKhatmState:{round:0,version:50,activePages:[]},unlockedCards:range(50).map(n=>'su'+n),xp:68750};
 const session={isReady:()=>true,refresh:async()=>{},submitQuran:async(req)=>{a.equal(req.command.kind,'reset');a.equal(req.command.version,50);profile.walletKhatmState={round:0,version:51,activePages:[]};Object.assign(profile.khatm,{currentPage:1,currentSura:1,currentAyah:1,readPages:0,confirmedSurahs:[],resetAt:Date.now()});return {receipt:{kind:req.kind,round:0,version:51}};}};
 const ctl=K.createController({session,profile});a.equal(await ctl.refresh(),true);a.equal(await ctl.reset(),true);a.equal(ctl.view().ready,true);a.equal(profile.unlockedCards.length,50);a.equal(profile.xp,68750);
});
test('failed managed reset receipt with actual projection still fails closed',async()=>{
 const K=require(path.join(sourceRoot,'js/wallet-managed-khatm.js'));const profile={khatm:{currentPage:520,currentSura:51,currentAyah:1,period:30,readPages:0,confirmedSurahs:range(50)},walletKhatmState:{round:0,version:50,activePages:[]}};
 const session={isReady:()=>true,refresh:async()=>{},submitQuran:async(req)=>{profile.walletKhatmState.version++;Object.assign(profile.khatm,{currentPage:1,currentSura:1,currentAyah:1,readPages:0});return {receipt:{kind:req.kind,round:0,version:51}};}};
 const ctl=K.createController({session,profile});a.equal(await ctl.refresh(),true);a.equal(await ctl.reset(),false);a.equal(ctl.view().ready,false);
});
test('genuine subsequent Khatm round retains legitimate first-time manual XP within that round; reset does not union all lifetime cards',()=>{
 const f=fixture();f.userData.khatm={readPages:0,currentPage:1,currentSura:1,currentAyah:1,completedKhatms:1,totalPagesRead:604,lastCompletion:new Date(Date.parse('2026-12-01T00:00:00+03:00')).toISOString()};
 f.userData.unlockedSurahs=range(114);f.userData.unlockedCards=range(114).map(n=>'su'+n);
 f.surah(2);a.equal(f.userData.xp,100);f.reset();a.equal(f.userData.khatm.readPages,0);a.equal(f.userData.khatm.completedKhatms,1);
 let xp=f.userData.xp;f.surah(2);a.equal(f.userData.xp,xp);f.surah(3);a.equal(f.userData.xp,xp+150);a.equal(f.userData.unlockedCards.length,114);
});
test('incomplete historical first-round records: replay triggers no prophet, reward popup, achievement or card repair side effects',()=>{
 const f=fixture();f.userData.khatm.confirmedSurahs=range(50);f.userData.unlockedCards=range(50).map(n=>'su'+n);
 f.userData.xp=68000;f.userData.unlockedSurahs=[];const calls=[];
 f.ctx.unlockProphet=n=>calls.push(['prophet',n]);f.ctx.kunQueueReward=r=>calls.push(['reward',r]);f.ctx.checkAllAchievements=()=>calls.push(['achievements']);
 f.reset();const prior=freezeMoney(f.userData);
 for(let n=1;n<=50;n++)f.surah(n);
 a.equal(f.userData.khatm.confirmedSurahs.length,50);a.deepEqual(freezeMoney(f.userData),prior);a.deepEqual(calls,[]);
 f.surah(51);a.equal(f.userData.xp,prior.xp+2650);a.ok(f.userData.unlockedCards.includes('su51'));a.ok(calls.some(c=>c[0]==='prophet'));a.ok(calls.some(c=>c[0]==='achievements'));
 const after=calls.length;f.surah(51);a.equal(calls.length,after);
});
test('canonical offline page replay cannot trigger missing historical surah metadata reward callbacks',async()=>{
 const f=fixture({online:false});f.userData.khatm.confirmedSurahs=[1];f.userData.unlockedCards=['su1'];f.userData.unlockedSurahs=[];
 const calls=[];f.ctx.kunQueueReward=r=>calls.push(['reward',r]);f.ctx.checkAllAchievements=()=>calls.push(['achievements']);
 f.storage.set('khatm_surah_page_cache_v1',JSON.stringify({1:pages[1].map(v=>({surah:v.surah.number,ayah:v.numberInSurah,total:v.surah.numberOfAyahs}))}));
 f.userData.khatm.readPages=1;f.reset();const prior=freezeMoney(f.userData);
 f.page(1);await f.settle();a.equal(f.userData.khatm.readPages,1);a.deepEqual(freezeMoney(f.userData),prior);a.deepEqual(calls,[]);
});
