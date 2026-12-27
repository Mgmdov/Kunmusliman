const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
test('azkar solar state is based on actual selected pack and SunCalc phase; missing context does not imply a sun phase',async()=>{
 const {getAzkarSolarState}=await import(pathToFileURL(require('node:path').resolve('js/modules/sun-scene-v95.mjs')));
 const context={lat:43.31,lng:45.68,tz:'Europe/Moscow'}, noon=Date.parse('2026-12-25T09:00:00Z'),night=Date.parse('2026-12-25T22:00:00Z');
 assert.equal(getAzkarSolarState(noon,context,'morning'),'morning-day');assert.equal(getAzkarSolarState(noon,context,'evening'),'evening-day');
 assert.equal(getAzkarSolarState(night,context,'morning'),'morning-night');assert.equal(getAzkarSolarState(night,context,'evening'),'evening-night');
 assert.equal(getAzkarSolarState(noon,null,'evening'),'evening-fallback');
});
test('reading-first layout renders actual Arabic before compact repeat dock and secondary controls',()=>{
 const source=fs.readFileSync('js/modules/azkar.js','utf8'),template=source.slice(source.indexOf('const slides=list.map'),source.indexOf("c.innerHTML='<section"));
 assert.ok(template.indexOf('az95-arabic')>=0&&template.indexOf('az95-arabic')<template.indexOf('azkarControls(i,list.length)'));
 assert.match(source,/function azkarControls\(i,total\)/);
 assert.ok(source.includes('segment.after(secondary)'));assert.ok(source.includes('azkarRecordRepeat(scope.time,idx,scope.owner,scope.date'));
});
