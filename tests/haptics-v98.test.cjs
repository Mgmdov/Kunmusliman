const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
test('haptics are local, opt-out, only within a trusted user gesture, with no debug audio',async()=>{
 const {createHapticController}=await import('../js/modules/haptics-v98.mjs');
 let now=1000,visible=true;const values=new Map(),calls=[];
 const c=createHapticController({engine:{trigger:p=>{calls.push(p);return Promise.resolve()},cancel:()=>calls.push('cancel')},storage:{getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)},now:()=>now,visible:()=>visible});
 assert.equal(c.trigger('success'),false);c.noteGesture(false);assert.equal(c.trigger('light'),false);
 c.noteGesture(true);assert.equal(c.trigger('success'),true);assert.deepEqual(calls,['success']);
 assert.equal(c.trigger('buzz'),false);now+=1600;assert.equal(c.trigger('selection'),false);
 c.noteGesture(true);c.setEnabled(false);assert.equal(c.trigger('success'),false);c.setEnabled(true);visible=false;assert.equal(c.trigger('success'),false);
 const src=fs.readFileSync('js/modules/haptics-v98.mjs','utf8');assert.match(src,/new WebHaptics\(\{debug:false,showSwitch:false\}\)/);assert.doesNotMatch(src,/pointermove|scroll|new Audio\(/);
});
