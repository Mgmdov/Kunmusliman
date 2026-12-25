const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs');
const source = fs.readFileSync('js/modules/zikr.js', 'utf8');
function runtime(){
 const ctx=vm.createContext({window:{},localStorage:{getItem(){return null},setItem(){}},document:{getElementById(){return null}},checkZikrAchievements(){},setTimeout(){},setInterval(){},innerWidth:393});
 vm.runInContext(source,ctx);return ctx;
}
test('pager swipe direction rejects edges and vertical/reversal gestures',()=>{
 const c=runtime(),d=c.window.kunDhikrSwipeDirection;
 assert.equal(d(180,200,90,205,393),1);
 assert.equal(d(180,200,267,202,393),-1);
 assert.equal(d(20,200,110,205,393),0);
 assert.equal(d(380,200,290,205,393),0);
 assert.equal(d(180,200,90,340,393),0);
 assert.equal(d(180,200,150,202,393),0);
});
test('pager only accepts known dhikr including salawat and wraps both ways',()=>{
 let c=runtime();
 assert.equal(c.window.kunSelectZikr('salawat'),true);
 assert.equal(c.window.kunSelectZikr('unknown'),false);
 assert.equal(c.window.kunCurrentZikr(),'salawat');
 assert.equal(c.window.kunChangeZikr(1),true);
 assert.equal(c.window.kunCurrentZikr(),'subhanallah');
 assert.equal(c.window.kunChangeZikr(-1),true);
 assert.equal(c.window.kunCurrentZikr(),'salawat');
});
test('Juma selects salawat in the current mode before scroll',()=>{
 const e=fs.readFileSync('js/modules/emerald-mountains.js','utf8').split('window.openFridaySalawat=function(){')[1];
 assert.match(e,/kunSelectZikr\?\.\('salawat'\)/);
 assert.ok(e.indexOf('kunSelectZikr')<e.indexOf('scrollIntoView'));
});
test('compact worship has three controls, no duplicate header shortcut or decorative hero',()=>{
 const html=fs.readFileSync('index.html','utf8');
 const em=fs.readFileSync('js/modules/emerald-mountains.js','utf8');
 assert.doesNotMatch(html,/id="navTasbihBtn"/);
 assert.match(source,/data-zikr-counter[^>]*>[\s\S]*?Счётчик/);
 assert.match(em,/if\s*\(id\s*===\s*'zikr'\)\s*continue/);
});
test('gesture only locks horizontally after intentional movement; reversal and vertical scrolling remain free',()=>{
 const c=runtime(), classify=c.window.kunDhikrGestureAxis;
 assert.equal(classify(4,3),'pending');
 assert.equal(classify(16,3),'horizontal');
 assert.equal(classify(-20,8),'horizontal');
 assert.equal(classify(4,20),'vertical');
 assert.equal(classify(16,14),'pending');
});
test('finger-follow transforms current and adjacent panels and returns short displacement',()=>{
 const c=runtime(), positions=c.window.kunDhikrPagePositions;
 assert.deepEqual(Array.from(positions(-37,1,290)),[-37,261]);
 assert.deepEqual(Array.from(positions(37,-1,290)),[37,-261]);
 assert.deepEqual(Array.from(positions(0,1,290)),[0,298]);
 assert.deepEqual(Array.from(positions(-298,1,290)),[-298,0]);
});
