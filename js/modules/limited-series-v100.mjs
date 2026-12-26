/* First Gold Edition — never infer eligibility from mutable local/profile card counters. */
export const SERIES='first', LIMIT=10, WORD='اقرأ';
export const LETTERS=Object.freeze(['ا','ق','ر','أ']); // only alphabet, no universal card mapping
const col=(db,name,id)=>db.collection('kun_limited_'+name+'_v1').doc(id);
export const claimRef=(db,uid)=>col(db,'claims',uid);
export const configRef=db=>col(db,'config',SERIES);
export const counterRef=db=>col(db,'counter',SERIES);
export const eligibilityRef=(db,uid)=>col(db,'eligibility',uid);
export const artRef=(db,id)=>col(db,'art',id);
export const serialText=n=>String(n).padStart(2,'0');
export const serialId=n=>'GE-'+String(n).padStart(3,'0');
export function wordFrom(a){return Array.isArray(a)&&a.length===4&&a.every(x=>typeof x==='string'&&Object.values(LETTERS).includes(x))?a.join(''):''}
export function validEngraving(s){if(typeof s!=='string')return null;const t=s.normalize('NFKC').trim();return t.length>0&&[...t].length<=24&&t.length<=24&&!/[@＠\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(t)?t:null}
export function isClaim(c){return c?.series===SERIES&&c.word===WORD&&c.claimedAt!=null&&Number.isInteger(c.serial)&&c.serial>=1&&c.serial<=LIMIT&&typeof c.unpacked==='boolean'&&typeof c.engraving==='string'}
// Obsolete client allocator is intentionally closed. Existing clients cannot
// create a serial; the protected API allocates the claim and immutable index.
export async function claimLimited(){throw Error('server-claim-required')}
