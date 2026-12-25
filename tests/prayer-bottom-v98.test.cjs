const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
test('prayer settings entry belongs directly below calendar, not header or general settings',()=>{
 const html=fs.readFileSync('index.html','utf8'),js=fs.readFileSync('js/modules/emerald-mountains.js','utf8');
 const prayer=html.slice(html.indexOf('id="module-prayer"'),html.indexOf('id="module-juma"'));
 const calendar=prayer.indexOf('kun-prayer-calendar'),settings=prayer.indexOf('kun-prayer-settings');
 assert.ok(calendar>=0&&settings>calendar);assert.match(prayer,/id="kunPrayerSettingsEntry"/);assert.match(js,/getElementById\('kunPrayerSettingsEntry'\)/);
 assert.doesNotMatch(js,/right\.append\(gear\)/);assert.doesNotMatch(html.slice(html.indexOf('id="module-settings"')),/openPrayerBackgroundSettings\(/);
});
