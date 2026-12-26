const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm');
const ui=fs.readFileSync('js/modules/fath-wheel.js','utf8'), css=fs.readFileSync('css/neon-wheel.css','utf8');
function harness(){
 const window={__kunEntryReady:true,__kunEntryUid:'test',_currentUser:{uid:'test'},userData:{stars:{totalStars:500}},kunLocalDay:()=> '2026-12-25'};
 const context=vm.createContext({window,console:{log(){}},localStorage:{getItem(){return null}},document:{getElementById(){return null}},setTimeout(){}});
 for(const name of ['fath-wheel-data','fath-wheel']) vm.runInContext(fs.readFileSync('js/modules/'+name+'.js','utf8'),context);
 return {context,window};
}
test('wheel displays emerald and gold sectors with no SVG neon glow and every current prize label',()=>{
 const {context}=harness();
 const svg=vm.runInContext("renderFathWheel(window.fathPrizes('paid'))",context);
 assert.match(svg,/id="fathEmerald"/);
 assert.match(svg,/id="fathGold"/);
 assert.doesNotMatch(svg,/nwGlow|feGaussianBlur|#2fe6ff|#7a3cff|#c04bff/i);
 assert.equal((svg.match(/data-sector=/g)||[]).length,8);
 for(const label of ['10','25','50','100','Сундук','Карта','Пусто'])assert.ok(svg.includes(label),label);
});
test('odds are presented before the spin action and identify decorative sector sizes',()=>{
 const {context}=harness();
 const table=vm.runInContext("renderFathOdds('paid',window.fathPrizes('paid'))",context);
 assert.match(table,/40 ★/);
 for(const [name,pct] of [['10 ★',15],['25 ★',28],['50 ★',27],['100 ★',12],['Деревянный сундук',5],['Обычная или редкая карта',5],['Пусто',8]])assert.match(table,new RegExp(name+'[\\s\\S]*?'+pct+'%'));
 assert.match(table,/Размеры секторов декоративные/);
 assert.ok(ui.indexOf('id="fathOdds"')<ui.indexOf('id="fathActions"'));
 assert.match(css,/body\.theme-light #fathWheelOverlay/);
 assert.match(css,/body\.theme-dark #fathWheelOverlay/);
});
