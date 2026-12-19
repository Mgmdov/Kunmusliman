const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const src=fs.readFileSync(require.resolve('../js/modules/quran-reader.js'),'utf8');
const read=(a,b)=>{const start=src.indexOf('function '+a+'('),end=src.indexOf('function '+b+'(',start+1);return start<0||end<0?'':src.slice(start,end)};
test('legacy translation mode and reading data are retained',()=>{
 const old={mode:'tr',tr:'ru.kuliev'};
 const c=vm.createContext({setting:(k,v)=>old[k]??v});
 vm.runInContext(read('readingMode','toggleBM'),c);
 assert.equal(c.readingMode(),'surah');assert.equal(c.readerTranslation(),true);
 old.mode='mushaf';assert.equal(c.readingMode(),'mushaf');assert.equal(c.readerTranslation(),false);
});
test('sequential page turns count once, not when revisiting or jumping',()=>{
 const readOnce=new Set();let current=1,marked=0;
 const st={view:'page',page:1,data:{page:1},loading:false,sheet:false};
 const c=vm.createContext({st,readingMode:()=> 'page',setting:(_k,v)=>v,markRead:(_auto,p)=>{if(!readOnce.has(p)&&p===current){readOnce.add(p);marked++;current++;}},go:p=>{st.page=p;st.data={page:p};}});
 vm.runInContext(read('turnPage','go'),c);
 c.turnPage(1);c.turnPage(-1);c.turnPage(1);
 assert.equal(marked,1);assert.equal(current,2);
 c.go(15);assert.equal(marked,1);
 st.loading=true;c.turnPage(1);assert.equal(st.page,15);assert.equal(marked,1);
});
test('resume carries page, surah and ayah instead of resetting to first verse',()=>{
 const c=vm.createContext({lsGet:()=>({p:2,s:2,a:4}),go:(p,o)=>[p,o?.focus?.s,o?.focus?.a]});
 vm.runInContext(read('resumeReader','renderHome'),c);
 assert.deepEqual(c.resumeReader(),[2,2,4]);
});
test('tagged Quran text is accepted only with its correct page, surah and ayah identifiers',()=>{
 const c=vm.createContext({});
 vm.runInContext(read('esc','surahName')+read('tajweedMarkup','cacheSave'),c);
 const target={n:1,s:1,a:1,page:1};
 const row={number:1,surah:{number:1},numberInSurah:1,page:1,text:'بِسْمِ [h:1[ٱ]للَّهِ'};
 assert.match(c.tajweedAyahMarkup(target,row),/class="qr-tj qr-tj-h"/);
 assert.equal(c.tajweedAyahMarkup(target,{...row,number:2}),null);
 assert.equal(c.tajweedAyahMarkup(target,{...row,page:5}),null);
 assert.equal(c.tajweedAyahMarkup(target,{...row,text:'<script>بِسْمِ'}),null);
 assert.equal(c.tajweedAyahMarkup(target,{...row,text:'بِسْمِ poison'}),null);
});
test('surah mode cannot credit a whole shared page after jumping directly to the last surah',()=>{
 const st={view:'page',page:603,data:{page:603,ayahs:[{s:109,a:1},{s:110,a:1},{s:111,a:1}]},surah:111,surahCoverage:null,loading:false,sheet:false};
 let marked=0;
 const c=vm.createContext({st,readingMode:()=> 'surah',setting:(_k,v)=>v,markRead:()=>marked++,go:p=>p,saveLast(){},renderPage(){},renderBottom(){}});
 vm.runInContext(read('turnPage','go'),c);
 assert.equal(c.turnPage(1),604);assert.equal(marked,0);
 st.surah=109;st.surahCoverage=0;
 c.turnPage(1);c.turnPage(1);assert.equal(marked,0);
 assert.equal(c.turnPage(1),604);assert.equal(marked,1);
});
test('nested Tajweed segments retain orthography and fail safely on broken syntax',()=>{
 const c=vm.createContext({});
 vm.runInContext(read('esc','surahName')+read('tajweedMarkup','cacheSave'),c);
 const canonical='بِسْمِ ٱللَّهِ';
 assert.match(c.tajweedMarkup('بِسْمِ [h:1[ٱ[l[ل]]لَّهِ',canonical),/qr-tj-h.*qr-tj-l/);
 assert.equal(c.tajweedMarkup('بِسْمِ [h:1[ٱللَّهِ',canonical),null);
 assert.equal(c.tajweedMarkup('بِسْمِ [ٱ]للَّهِ',canonical),null);
});
