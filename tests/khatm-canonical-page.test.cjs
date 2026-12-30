'use strict';const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,process.env.KM_CANON_ROOT||'..'),K=require(path.join(root,'js/wallet-managed-khatm.js')),code=fs.readFileSync(path.join(root,'js/modules/khatm.js'),'utf8'),pinned=fs.readFileSync(path.join(root,'js/wallet-managed-khatm.js'),'utf8');
const pf=JSON.parse(pinned.match(/const PAGE_FIRST=(\[.*?\]),SURAH_FIRST=/s)[1]),counts=JSON.parse(pinned.match(/const SURAH_TOTALS=(\[.*?\]);/s)[1]),pages=Array.from({length:605},()=>[]),verses=[];
for(let s=1;s<=114;s++)for(let n=1;n<=counts[s];n++)verses.push({number:verses.length+1,numberInSurah:n,text:'fixture-no-religious-text',surah:{number:s,numberOfAyahs:counts[s]}});
for(let p=1;p<=604;p++){
 const [s,a]=pf[p],start=verses.findIndex(v=>v.surah.number===s&&v.numberInSurah===a);
 let end=verses.length;if(p<604){const [s2,a2]=pf[p+1];end=verses.findIndex(v=>v.surah.number===s2&&v.numberInSurah===a2);}
 pages[p]=verses.slice(start,end).map(v=>({...v,page:p}));
}
const response=p=>({number:p,edition:{identifier:'quran-uthmani'},ayahs:pages[p]});
const copy=o=>JSON.parse(JSON.stringify(o)),rows=p=>pages[p].map(v=>({surah:v.surah.number,ayah:v.numberInSurah,total:v.surah.numberOfAyahs}));
function fixture({initialCache={},res,online=true,helper=true}={}){
 const profile={khatm:{currentPage:1,currentSura:1,currentAyah:1,readPages:0},unlockedCards:[],unlockedSurahs:[]};
 const store=new Map([['khatm_surah_page_cache_v1',JSON.stringify(initialCache)]]),calls=[];let xp=0;
 const ctx={userData:profile,document:{getElementById:()=>null},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,String(v))},setTimeout(){},clearTimeout(){},addEventListener(){},saveUserData(){},SURA_NAMES_RU:Array(114).fill('fixture'),SAHABI_DATA:[],console:{warn(){}},addXP:n=>xp+=n,showNotification(){},fetch:async(url)=>{const page=Number(url.match(/page\/(\d+)/)?.[1]);calls.push(page);return online?{ok:true,json:async()=>({code:200,data:typeof res==='function'?res(page):res||response(page)})}:{ok:false}}};ctx.window=ctx;if(helper)ctx.KunWalletManagedKhatm=K;vm.createContext(ctx);vm.runInContext(code,ctx);
 return {ctx,profile,store,calls,xp:()=>xp,read:p=>ctx.trackKhatmCompletedSurahs(p,p),online(v){online=v}};
}
test('reject wrong API page and edition even if numeric metadata claims completed surah; no card, XP, coverage or poisoned cache',async()=>{
 const f=fixture({res:{number:600,edition:{identifier:'fixture-wrong'},ayahs:[{surah:{number:112,numberOfAyahs:1},numberInSurah:1}]}});
 await f.read(1);a.equal(f.profile.unlockedCards.length,0);a.equal(f.xp(),0);a.deepEqual(copy(f.profile.surahPendingPages),[1]);a.equal(JSON.parse(f.store.get('khatm_surah_page_cache_v1'))[1],undefined);
});
test('reject correct page/edition with fake canonical surah total, wrong global or verse page identity, and incomplete page',async()=>{
 for(const bad of [
  x=>{x.ayahs[0].surah.numberOfAyahs=1},x=>{x.ayahs[0].number=999},x=>{x.ayahs[0].page=2},x=>{x.ayahs=x.ayahs.slice(1)},x=>{x.ayahs[0].text=' '}
 ]){
  const res=copy(response(1));bad(res);const f=fixture({res});await f.read(1);a.equal(f.xp(),0);a.deepEqual(copy(f.profile.surahPendingPages),[1]);a.equal(JSON.parse(f.store.get('khatm_surah_page_cache_v1'))[1],undefined);
 }
});
test('valid cached canonical page works offline, no fetch, grants correct card once; repeated page cannot duplicate credit',async()=>{
 const f=fixture({initialCache:{1:rows(1)},online:false});await f.read(1);await f.read(1);a.deepEqual(f.calls,[]);a.ok(f.profile.unlockedCards.includes('su1'));a.equal(f.xp(),100);a.deepEqual(copy(f.profile.surahPendingPages),[]);
});
test('malformed cache is ignored and retried online: wrong page, fake total, incomplete rows, noncanonical identities',async()=>{
 const corrupt=[rows(604),[{surah:112,ayah:1,total:1}],rows(1).slice(1),[{...rows(1)[0],ayah:7},...rows(1).slice(1)]];
 for(const c of corrupt){const f=fixture({initialCache:{1:c}});await f.read(1);a.deepEqual(f.calls,[1]);a.deepEqual(copy(f.profile.unlockedSurahs),[1]);a.equal(f.xp(),100);a.deepEqual(JSON.parse(f.store.get('khatm_surah_page_cache_v1'))[1],rows(1));}
});
test('bad cached page offline cannot award card or XP; remains pending and valid API replay grants once',async()=>{
 const f=fixture({initialCache:{1:[{surah:112,ayah:1,total:1}]},online:false});await f.read(1);a.equal(f.xp(),0);a.deepEqual(copy(f.profile.surahPendingPages),[1]);a.equal(JSON.parse(f.store.get('khatm_surah_page_cache_v1'))[1],undefined);
 f.online(true);await f.ctx.trackKhatmCompletedSurahs();a.equal(f.xp(),100);a.deepEqual(copy(f.profile.unlockedSurahs),[1]);a.deepEqual(copy(f.profile.surahPendingPages),[]);
});
test('valid canonical API full page awards exactly the surah, removes pending; delayed wrong position response cannot change selected surah/ayah',async()=>{
 const f=fixture();await f.read(1);a.deepEqual(copy(f.profile.unlockedSurahs),[1]);a.equal(f.xp(),100);a.deepEqual(copy(f.profile.surahPendingPages),[]);
 const g=fixture({res:response(604)});g.profile.khatm.currentSura=2;g.profile.khatm.currentAyah=3;await g.ctx.syncKhatmSurahFromPage(2);a.equal(g.profile.khatm.currentPage,2);a.equal(g.profile.khatm.currentSura,2);a.equal(g.profile.khatm.currentAyah,3);
});
test('canonical validator unavailable fails closed instead of trusting cache or API',async()=>{
 const f=fixture({helper:false,initialCache:{1:rows(1)}});await f.read(1);a.equal(f.xp(),0);a.deepEqual(copy(f.profile.surahPendingPages),[1]);
});
