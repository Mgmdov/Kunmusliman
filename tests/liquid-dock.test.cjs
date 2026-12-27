const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const script = fs.readFileSync('js/modules/liquid-dock.js','utf8');

// Test the dock's actual event handlers without a browser dependency.
function fixture(rtl = false) {
  function element() {
    const listeners = {};
    const classes = new Set();
    return {
      addEventListener(name, fn) { listeners[name] = fn; },
      emit(name, event) { listeners[name](event); },
      classList: {
        add: key => classes.add(key),
        remove: key => classes.delete(key),
        contains: key => classes.has(key),
        toggle(key, on) { if (on) classes.add(key); else classes.delete(key); }
      },
      setAttribute() {}, removeAttribute() {}, focus() {}, append() {},
      children: [], style: {setProperty() {}}, closest() { return this; },
      querySelector: () => element()
    };
  }
  const rail = element(), lens = element(), dock = element(), dialog = element();
  const tabs = Array.from({length:5},element);
  const clicks = [];
  tabs[0].classList.add('active');
  tabs.forEach((tab,i) => {
    tab.getBoundingClientRect = () => ({left:10 + 60*(rtl ? 4-i : i), width:60});
    tab.click = () => {
      rail.emit('click',{detail:0});
      clicks.push(i);
      tabs.forEach(t => t.classList.toggle('active',t===tab));
    };
  });
  rail.querySelectorAll = () => tabs;
  rail.querySelector = () => lens;
  rail.getBoundingClientRect = () => ({left:10,top:700,width:300,height:60});
  dock.querySelector = s => s==='.kd-track' ? rail : element();
  const document = {...element(),documentElement:{dataset:{kunGlass:'on'}},
    createElement:element,querySelectorAll:() => [],
    getElementById:id => id==='kunDock' ? dock : dialog};
  vm.runInNewContext(script,{document,window:element(),matchMedia:()=>({matches:true}),
    MutationObserver:class {observe() {}},cancelAnimationFrame() {}});
  const pointer = (name,x,y=730,id=1) => rail.emit('pointer'+name,
    {pointerId:id, clientX:x, clientY:y, target:tabs[0], isPrimary:true, button:0});
  return {rail,tabs,clicks,pointer};
}

test('drag previews without navigation and commits once at release, even past the last move',()=>{
  const {rail,tabs,clicks,pointer}=fixture();
  pointer('down',40);
  pointer('move',102);
  assert.ok(tabs[1].classList.contains('kd-near'));
  assert.deepEqual(clicks,[]);
  pointer('up',221);
  assert.deepEqual(clicks,[3]);
  let blocked=false;
  rail.emit('click',{detail:1,preventDefault(){},stopImmediatePropagation(){blocked=true;}});
  assert.ok(blocked);
  pointer('down',40);
  pointer('up',40);
  assert.deepEqual(clicks,[3,0]);
});

test('cancelled gestures, other fingers and release beyond the rail never change route',()=>{
  const {tabs,clicks,pointer}=fixture();
  pointer('down',40); pointer('move',160); pointer('up',160,730,2); pointer('cancel',160);
  pointer('down',40); pointer('move',280); pointer('up',280,550);
  pointer('down',40); pointer('up',341);
  assert.deepEqual(clicks,[]);
  assert.ok(tabs[0].classList.contains('kd-near'));
});

test('RTL drag and arrow keys use visual order',()=>{
  const {rail,tabs,clicks,pointer}=fixture(true);
  pointer('down',280); pointer('move',100); pointer('up',40);
  rail.emit('keydown',{target:tabs[4],key:'ArrowRight',preventDefault(){}});
  assert.deepEqual(clicks,[4,3]);
});
