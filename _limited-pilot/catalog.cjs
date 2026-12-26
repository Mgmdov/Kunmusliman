'use strict';
// Gold revision 2, approved 489 obtainable ordinary IDs. The public card
// catalog, ownership and four retired card illustrations remain unchanged.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const RETIRED=Object.freeze(['ach_perfect1','ach_perfect50','ach_streak100','ach_streak365']);
const REVISION=2;
const map=JSON.parse(fs.readFileSync(path.join(__dirname,'../js/modules/collection-illustrations.js'),'utf8').match(/Object\.freeze\((\{[^\n]*\})\);/)[1]);
const ORDINARY=Object.freeze(Object.keys(map).filter(id=>!/^ee_/.test(id)&&!['p24','muhammad','prophet_story'].includes(id)).sort());
if(ORDINARY.length!==493||new Set(ORDINARY).size!==493||RETIRED.some(id=>!ORDINARY.includes(id)))throw Error('ordinary catalog revision requires review');
const REQUIRED=Object.freeze(ORDINARY.filter(id=>!RETIRED.includes(id)));
if(REQUIRED.length!==489||new Set(REQUIRED).size!==489)throw Error('Gold catalog revision requires review');
const DIGEST=createHash('sha256').update(JSON.stringify(REQUIRED)).digest('hex');
function exactCatalog(catalog){return Array.isArray(catalog)&&catalog.length===REQUIRED.length&&new Set(catalog).size===REQUIRED.length&&catalog.every(id=>REQUIRED.includes(id));}
module.exports={RETIRED,REVISION,ORDINARY,REQUIRED,DIGEST,exactCatalog};
