const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('js/modules/leaderboard.js','utf8');
function start({pendingWrite=false}={}){
 const queries=[],writes=[],profile=[],handlers={},overlays=[],timers=[];
 const nodes=Object.fromEntries(['lbContent','lbMine','lbLeague','lbXPButton','lbLeagueButton'].map(id=>[id,{hidden:false,innerHTML:'',attrs:{},setAttribute(k,v){this.attrs[k]=v;}}]));
 const docs=[['a',{name:'Peer',xp:90}],['hidden',{name:'Invisible',xp:80,hidden:true}],['me',{name:'Me',xp:25}],['old',{name:'Not synced',khatms:12}]];
 const collection={orderBy(field,direction){queries.push([field,direction]);return {limit:()=>({get:()=>Promise.resolve({forEach(fn){docs.forEach(([id,data])=>fn({id,data:()=>({...data})}));}})})}},doc:()=>({get:()=>Promise.resolve({exists:true,data:()=>({name:'Peer',xp:8,stars:17,khatms:5,zikr:6,cards:7})}),set:(data,options)=>{writes.push({data,options});return pendingWrite?new Promise(()=>{}):Promise.resolve()}})};
 const ctx={userData:{xp:25,stars:{totalStars:90},khatm:{completedKhatms:2},totalZikrOverall:101},__kunEntryReady:true,__kunEntryUid:'me',_currentUser:{uid:'me'},_db:{collection:()=>collection},kunPublicIdentityText:(v,f)=>v||f,setTimeout(fn,ms){if(ms===1500)timers.push(fn);return timers.length;},clearTimeout(){},firebase:{firestore:{FieldValue:{serverTimestamp:()=> 'SERVER_TIME',delete:()=> 'DELETE_FIELD'}}},document:{getElementById:id=>nodes[id]??null,createElement(){return {attrs:{},setAttribute(k,v){this.attrs[k]=v;},addEventListener(n,f){handlers[n]=f},contains(){return true;},isConnected:true}},body:{appendChild(el){if(el.className==='lb-modal')profile.push(el);else overlays.push(el)}}}};
 ctx.window=ctx;vm.runInNewContext(source,ctx);return {ctx,queries,writes,profile,handlers,overlays,nodes,timers};
}
test('single XP rating has no search or former categories; hidden and unsynced rows excluded',async()=>{
 const {ctx,queries,nodes,overlays}=start();ctx.openLeaderboard();await new Promise(r=>setImmediate(r));
 assert.deepEqual(queries,[['xp','desc']]);assert.match(overlays[0].innerHTML,/Рейтинг XP|Рейтинг по XP/);assert.doesNotMatch(overlays[0].innerHTML,/lbSearch|Хатмы|Зикры|Коллекция карточек/);
 assert.match(nodes.lbContent.innerHTML,/Peer/);assert.doesNotMatch(nodes.lbContent.innerHTML,/Invisible|Not synced/);assert.match(nodes.lbMine.innerHTML,/#2/);
});
test('public sync publishes exact XP only for confirmed registered UID; hidden deletes XP and all private metrics',async()=>{
 const {ctx,writes}=start();await ctx._updLB(true);const {data}=writes[0];assert.equal(data.xp,25);
 for(const key of ['stars','streak','level','pages','email','khatms','zikr','cards'])assert.equal(data[key],'DELETE_FIELD');
 assert.equal(ctx.userData.stars.totalStars,90);assert.equal(ctx.userData.xp,25);
 ctx.userData.hideFromLeaderboard=true;await ctx._updLB(true);assert.equal(writes[1].data.xp,'DELETE_FIELD');
 ctx._currentUser.isAnonymous=true;await ctx._updLB(true);assert.equal(writes.length,2);
 ctx._currentUser.isAnonymous=false;ctx.__kunEntryUid='other';await ctx._updLB(true);assert.equal(writes.length,2);
});
test('public profile shows XP only, never old public metrics',async()=>{const {ctx,profile}=start();ctx._lbProfile('peer');await Promise.resolve();assert.match(profile[0].innerHTML,/8.*XP/);assert.doesNotMatch(profile[0].innerHTML,/Хатмы|Зикры|Коллекция карточек|Звёзды/);});
test('profile button opens selected peer via data attribute',()=>{const {ctx,handlers}=start();const opened=[];ctx._lbProfile=id=>opened.push(id);ctx.openLeaderboard();handlers.click({target:{closest:()=>({dataset:{lbProfile:'sample-member'}})}});assert.deepEqual(opened,['sample-member']);});
test('weekly league placeholder cannot simulate or assign an actual tier',()=>{const {ctx,overlays}=start();ctx.openLeaderboard();assert.match(overlays[0].innerHTML,/Лиги|XP за неделю/);assert.match(overlays[0].innerHTML,/пока|готовится|не открыт/i);assert.doesNotMatch(source,/Демо: повышение|Демо: понижение|Math.random|leagueClaim/);});

test('pending network write does not indefinitely block public ranking query',async()=>{const {ctx,queries,timers}=start({pendingWrite:true});ctx.openLeaderboard();assert.equal(queries.length,0);assert.equal(timers.length,1);timers[0]();await new Promise(r=>setImmediate(r));assert.deepEqual(queries,[['xp','desc']]);});
