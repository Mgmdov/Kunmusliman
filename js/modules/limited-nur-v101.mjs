/* NR "Свет веры". Read only genuine server-issued receipts; no client issuer or qualification heuristic. */
export const NR_LIMIT=10, NR_SERIES='second';
function strictSerial(n){if(!Number.isInteger(n)||n<1||n>NR_LIMIT)throw Error('invalid-serial');return n}
export const nrSerial=n=>'NR-'+String(strictSerial(n)).padStart(3,'0');
export const nrCount=n=>String(strictSerial(n)).padStart(2,'0')+' / '+NR_LIMIT;
const col=(db,name,id)=>db.collection('kun_limited_nr_'+name+'_v1').doc(id);
export const nrClaimRef=(db,uid)=>col(db,'claims',uid);
export const nrArtRef=(db,id)=>col(db,'art',id);
export function isNrClaim(c){return c?.series===NR_SERIES&&Number.isInteger(c.serial)&&c.serial>=1&&c.serial<=NR_LIMIT&&c.claimedAt!=null&&typeof c.unpacked==='boolean'&&typeof c.engraving==='string'&&c.engraving.length<=24}
const layout=Object.freeze({front:[[826,183,45,119,'count'],[389,1273,47,145,'count'],[659,1273,44,174,'id']],back:[[522,1116,88,316,'count'],[514,1236,47,203,'id']]});
export function faceFields(side,n){strictSerial(n);if(!layout[side])throw Error('invalid-face');return layout[side].map(([x,y,size,maxWidth,kind])=>({x,y,size,maxWidth,text:kind==='count'?nrCount(n):nrSerial(n)}))}
export function sizeCanvas(canvas,w,h){if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h}
export function drawNrFace(canvas,side,n,source){
 const fields=faceFields(side,n);sizeCanvas(canvas,1024,1536);const ctx=canvas.getContext('2d');ctx.clearRect(0,0,1024,1536);ctx.drawImage(source,0,0);
 for(const {text,x,y,size,maxWidth} of fields){
  ctx.save();let px=size;ctx.font='700 '+px+'px Georgia, serif';while(px>14&&ctx.measureText(text).width>maxWidth){px--;ctx.font='700 '+px+'px Georgia, serif'}
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=1.5;ctx.strokeStyle='#602a15';
  ctx.shadowColor='#80391755';ctx.shadowOffsetY=1.5;ctx.shadowBlur=1;
  ctx.strokeText(text,x,y,maxWidth);
  const grad=ctx.createLinearGradient(0,y-px/2,0,y+px/2);grad.addColorStop(0,'#e1a174');grad.addColorStop(.4,'#a24e27');grad.addColorStop(.69,'#7f361a');grad.addColorStop(1,'#c77d52');
  ctx.fillStyle=grad;ctx.fillText(text,x,y,maxWidth);ctx.restore();
 }
}
