import {ARTS} from './story-data.mjs';
export const WIDTH=480,HEIGHT=560,POINTS=12000,ART_POINTS=11750;
export const TAG={sky:0,water:1,boat:2,rain:3,cloud:4,terrain:5,light:6};
const clamp=x=>Math.max(0,Math.min(1,x));
function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296}}
function mixColor(a,b,t){const p=a.slice(1).match(/../g).map(x=>parseInt(x,16)),q=b.slice(1).match(/../g).map(x=>parseInt(x,16));return '#'+p.map((x,i)=>Math.round(x+(q[i]-x)*t).toString(16).padStart(2,'0')).join('')}
const scratch=document.createElement('canvas'),tagCanvas=document.createElement('canvas');scratch.width=tagCanvas.width=WIDTH;scratch.height=tagCanvas.height=HEIGHT;
const c=scratch.getContext('2d',{willReadFrequently:true}),m=tagCanvas.getContext('2d',{willReadFrequently:true});
const maskColor=t=>'rgb('+(t*32+12)+',0,0)';
function gradient(x,y,x2,y2,colors){const g=c.createLinearGradient(x,y,x2,y2);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function radial(x,y,r,stops){const g=c.createRadialGradient(x,y,0,x,y,r);stops.forEach(([p,v])=>g.addColorStop(p,v));return g}
function path(d,fill,stroke,width=1,tag=TAG.terrain){const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p);m.fillStyle=maskColor(tag);m.fill(p)}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.lineJoin=c.lineCap='round';c.stroke(p);m.lineWidth=Math.max(width,1.8);m.strokeStyle=maskColor(tag);m.lineJoin=m.lineCap='round';m.stroke(p)}}
function line(d,color,width=1,tag=TAG.terrain){path(d,null,color,width,tag)}
function ellipse(x,y,rx,ry,fill,stroke=null,width=1,tag=TAG.sky){const p=new Path2D();p.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill(p);m.fillStyle=maskColor(tag);m.fill(p)}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);m.strokeStyle=maskColor(tag);m.lineWidth=Math.max(width,1.8);m.stroke(p)}}
function rect(x,y,w,h,fill,tag=TAG.terrain){c.fillStyle=fill;c.fillRect(x,y,w,h);m.fillStyle=maskColor(tag);m.fillRect(x,y,w,h)}
function withAlpha(a,fn){const last=c.globalAlpha;c.globalAlpha=a;fn();c.globalAlpha=last}
function transform(x,y,scale,fn){c.save();m.save();c.translate(x,y);m.translate(x,y);c.scale(scale,scale);m.scale(scale,scale);fn();c.restore();m.restore()}
function stars(r,p,count=70){for(let i=0;i<count;i++){const x=8+r()*464,y=7+r()*245,sz=.45+r()*1.50;withAlpha(.35+r()*.65,()=>ellipse(x,y,sz,sz,p[2],null,1,TAG.light));if(i%19===0){line(`M${x-4} ${y}L${x+4} ${y}M${x} ${y-4}L${x} ${y+4}`,p[2],.9,TAG.light)}}}
function cloudBand(x,y,rx,ry,p,r,strength=1){
 const points=Array.from({length:11},(_,i)=>[x-rx*.82+i*rx*.17,y+(r()-.5)*ry*.42,rx*(.13+r()*.13),ry*(.68+r()*.45)]);
 for(const[a,b,ex,ey] of points){withAlpha(.42*strength,()=>ellipse(a,b,ex,ey,radial(a,b,ex,[[0,mixColor(p[1],p[2],.25)],[.54,p[1]],[1,'#000000']]),null,1,TAG.cloud))}
 let d=`M${x-rx} ${y}`;for(let j=1;j<=16;j++){let q=j/16,xx=x-rx+2*rx*q,yy=y+Math.sin(j*.92)*ry*.18-Math.sin(q*Math.PI)*ry*.72;d+=`Q${xx-rx/16} ${yy+ry*.2} ${xx} ${yy}`};withAlpha(.56*strength,()=>line(d,p[2],1.0,TAG.cloud));
}
function sky(a,r){const p=a.palette,storm=a.storm||0,v=a.variant??0,bright=!['night','storm'].includes(a.palette)&&storm<.35;
 c.fillStyle='#000';c.fillRect(0,0,WIDTH,HEIGHT);m.fillStyle=maskColor(TAG.sky);m.fillRect(0,0,WIDTH,HEIGHT);
 // Subtle atmospheric gradient, no anthropomorphic or sacred figure.
 rect(0,0,WIDTH,HEIGHT,gradient(0,0,0,HEIGHT,['#000000',mixColor(p[0],'#000000',.35),'#030812']),TAG.sky);
 const sx=80+(v*73)%320,sy=92+(v*19)%72;
 if(storm<.27){const warm=a.palette[2].startsWith('#ff');if(warm){withAlpha(.72,()=>ellipse(sx,sy,88,88,radial(sx,sy,88,[[0,p[2]],[.25,p[1]],[.65,p[0]],[1,'#000000']]),null,1,TAG.light));ellipse(sx,sy,23,23,p[2],p[2],1.7,TAG.light)}else{stars(r,p,74);ellipse(sx,sy,21,21,p[2],null,1,TAG.light);ellipse(sx+7,sy-7,19,19,'#000',null,1,TAG.sky);}}
 for(let i=0;i<(storm>.35?7:4);i++){cloudBand(30+(i*91+v*21)%445,32+i*21+(v%3)*11,75+storm*38,22+storm*13,p,r,storm>.35?1:.55)}
 if(storm<.15){for(let i=0;i<34;i++){const x=r()*WIDTH,y=r()*215;withAlpha(.17+r()*.31,()=>ellipse(x,y,.9,.9,p[2],null,1,TAG.light));}}
}
function ridge(a,r,baseY,amp,color1,color2,outline,shift=0,tag=TAG.terrain){
 const points=[];for(let i=0;i<=24;i++){let x=i*20,y=baseY-Math.abs(Math.sin(i*.48+shift)*.66+Math.sin(i*.93+shift*1.7)*.34)*amp-(r()-.5)*amp*.14;points.push([x,y])}
 let d='M'+points.map(q=>q.join(' ')).join(' L')+` L480 560 L0 560Z`;
 path(d,gradient(0,baseY-amp,0,560,[mixColor(color1,outline,.28),mixColor(color2,color1,.45),'#06141c']),outline,1.45,tag);
 c.save();m.save();const clip=new Path2D(d);c.clip(clip);m.clip(clip);
 for(let i=0;i<32;i++){const x=r()*480,y=baseY-amp+r()*(560-baseY+amp),len=9+r()*48;withAlpha(.16+r()*.16,()=>line(`M${x} ${y}l${len*.55} ${len*.36}l-${len*.21} ${len*.50}`,outline,.85,tag))}
 c.restore();m.restore();
 for(let i=2;i<points.length-2;i+=3){const[x,y]=points[i],nx=x+16+r()*25;withAlpha(.35,()=>line(`M${x} ${y+2}L${nx} ${y+34+r()*23}L${nx-8} ${y+57+r()*24}`,outline,.85,tag))}
 return points;
}
function terrain(a,r){const p=a.palette,v=a.variant??0;
 ridge(a,r,310,88,p[0],'#091322',p[1],v*.32);
 ridge(a,r,385,106,mixColor(p[0],p[1],.26),'#071421',mixColor(p[1],p[2],.25),v*.57+1);
 ridge(a,r,466,96,mixColor(p[0],p[1],.48),'#08151d',p[1],v*.89+3);
 for(let i=0;i<5;i++){const y=410+i*24+v%3*3;withAlpha(.28,()=>line(`M0 ${y}Q${110+v*3} ${y-12} 240 ${y+5}T480 ${y-8}`,p[1],1.1))}
}
function valley(a,r){const p=a.palette,v=a.variant??0;terrain(a,r);const x0=90+(v*55)%280,turn=110+(v*37)%260,x2=240+(v%3-1)*80;
 const road=`M${x0-20} 560Q${turn-45} 480 ${x2-8} 422Q${x2-24} 385 241 346L248 346Q${x2+25} 389 ${x2+14} 426Q${turn+45} 485 ${x0+36} 560Z`;
 path(road,gradient(0,342,0,560,[p[2],p[1],p[0]]),p[2],1.6,TAG.terrain);
 if(v%3===2){withAlpha(.68,()=>path(`M${x2+8} 425Q${350-v} 452 480 523L480 548Q${319-v} 470 ${x2-2} 432Z`,gradient(0,382,480,555,[p[1],p[0]]),p[1],1.0,TAG.terrain));}
}
function house(x,y,w,h,p,r){const roof=h*.44;
 path(`M${x} ${y}L${x} ${y-h}L${x+w} ${y-h}L${x+w} ${y}Z`,gradient(x,y-h,x+w,y,[p[1],p[0]]),p[2],1.4);
 path(`M${x-7} ${y-h}L${x+w*.48} ${y-h-roof}L${x+w+7} ${y-h}Z`,p[0],p[1],1.9);
 path(`M${x+w*.42} ${y}v${-h*.43}q${w*.08} -8 ${w*.18} 0v${h*.43}Z`,'#040b13',p[1],1.0);
 for(let i=0;i<2;i++){const xx=x+w*(.17+.55*i);rect(xx,y-h*.70,w*.11,h*.16,p[2],TAG.light)}
 for(let i=0;i<4;i++){const yy=y-h+i*h/4;withAlpha(.22,()=>line(`M${x} ${yy}h${w}`,p[2],.8))}
}
function village(a,r){const p=a.palette,v=a.variant??0;terrain(a,r);const n=6+v%3;
 for(let i=0;i<n;i++){const x=14+i*(452/n),w=30+r()*20,h=27+r()*26,y=366+(i%3)*18+(v%3)*7;house(x,y,w,h,p,r)}
 // Foreground geological terrace, no claim of historical location.
 for(let i=0;i<5;i++){const y=438+i*24;line(`M6 ${y}Q120 ${y-15} 240 ${y+4}T474 ${y-9}`,p[1],1.3)}
}
function terraces(a,r){terrain(a,r);const p=a.palette,v=a.variant??0;for(let i=0;i<5;i++){const y=412+i*30;path(`M0 ${y}L${120+v*2} ${y-12}L289 ${y+8}L480 ${y-8}L480 ${y+14}L0 ${y+24}Z`,gradient(0,y-15,0,y+26,[p[1],p[0]]),p[1],1.3);for(let j=0;j<13;j++){const x=j*37;withAlpha(.35,()=>line(`M${x} ${y-4}L${x+5} ${y+13}`,p[2],.8))}}}
const HULL='M-185 -30Q-173 25 -124 56Q-54 74 35 73Q121 69 162 25L188 -32Q130 -4 0 -3Q-132 -4 -185 -30Z';
function boat(x,y,s,p,build=3){
 // Geometric, illustrative wooden ark shape; no claimed dimensions/design.
 transform(x,y,s,()=>{
  const tag=TAG.boat;
  if(build===0){for(let i=0;i<10;i++){let yy=22+i*7,xx=-150+(i%4)*19;path(`M${xx} ${yy}l${240+i%3*20} -12l10 8l-${240+i%3*20} 12Z`,gradient(xx,yy,xx+250,yy,[p[1],p[0]]),p[2],1.15,tag)}return;}
  if(build===1){line('M-174 28Q-20 82 176 25',p[2],5,tag);for(let i=0;i<13;i++){const xx=-153+i*25,ht=45+26*Math.sin(i/12*Math.PI);line(`M${xx} ${31+22*Math.sin(i/12*Math.PI)}Q${xx*.89} -4 ${xx*.98} ${-ht}`,p[2],2.65,tag);line(`M${xx} 32L${xx+8} 53`,p[1],1.4,tag)}line('M-175 -30Q0 -1 178 -30',p[1],2.5,tag);return;}
  path(HULL,gradient(0,-38,0,78,[p[2],p[1],p[0]]),p[2],3.2,tag);
  c.save();m.save();const clip=new Path2D(HULL);c.clip(clip);m.clip(clip);
  for(let i=0;i<10;i++){const yy=-19+i*10;line(`M-180 ${yy}Q0 ${yy+43} 179 ${yy-3}`,i%3===0?p[2]:p[0],i%3===0?1.8:1.1,tag);}
  for(let i=0;i<17;i++){let xx=-170+i*21;withAlpha(.53,()=>line(`M${xx} -22Q${xx-6} 43 ${xx+13} 72`,p[0],1.1,tag));}
  c.restore();m.restore();
  line('M-184 -31Q-120 -9 0 -8Q122 -10 187 -32',p[2],3.5,tag);
  line('M-166 -17Q0 21 164 -18',p[2],1.6,tag);
  if(build<3)return;
  // Anonymous upper deck, deliberately stylized. Empty decks, no prophet or face.
  path('M-130 -29L-130 -79L135 -79L135 -27Z',gradient(-130,-80,135,-22,[p[1],p[0]]),p[2],2.3,tag);
  path('M-146 -79L-92 -113L87 -113L149 -79Z',gradient(0,-114,0,-80,[p[2],p[1],p[0]]),p[2],2.8,tag);
  for(let i=0;i<12;i++){const x=-122+i*21;line(`M${x} -77v49`,p[0],1.3,tag)}
  for(let i=0;i<7;i++){const x=-112+i*34;path(`M${x} -62h14v18h-14Z`,p[0],p[2],1.15,tag);}
  line('M-140 -79L141 -79M-122 -92L112 -92',p[2],1.6,tag);
 });
}
function boatPalette(p){return [mixColor('#38271d',p[0],.18),mixColor('#aa723f',p[1],.20),mixColor('#ffcf89',p[2],.18)]}
function build(a,r){const p=a.palette;terrain(a,r);const x=242+(a.variant%3-1)*13,y=391;
 boat(x,y,.98,a.storm?boatPalette(p):p,a.build);for(let i=0;i<6;i++)line(`M${33+i*62} 481l43 -10l21 3`,p[1],1.1,TAG.terrain);
 if(a.build<3){for(let i=0;i<6;i++)path(`M${37+i*66} 510l48 -8l5 8l-48 8Z`,p[0],p[1],1.3,TAG.terrain)}
 return{x,y};
}
function waveY(x,y,amp,f,phase){return y+Math.sin(x/WIDTH*Math.PI*2*f+phase)*amp+Math.sin(x/WIDTH*6.28*f*.53-phase*.7)*amp*.4}
function waterLayer(a,r,y,amp,f,phase,front=false){const p=a.palette;let d='M0 560';for(let x=0;x<=480;x+=4)d+=`L${x} ${waveY(x,y,amp,f,phase)}`;d+='L480 560Z';
 const g=gradient(0,y-amp*1.3,0,y+92,[mixColor(p[1],p[2],front?.35:.23),mixColor(p[0],p[1],.37),'#092336']);
 path(d,g,null,1,TAG.water);
 for(let row=0;row<3;row++){let dd='M';for(let x=0;x<=480;x+=4)dd+=`${x} ${waveY(x,y+row*7,amp*(1-row*.12),f,phase)} `;withAlpha(row? .28: .86,()=>line(dd,p[2],row? .8:2.4,TAG.water))}
 for(let i=0;i<18;i++){const x=r()*480,yy=waveY(x,y,amp,f,phase)+8+r()*18,len=3+r()*15;withAlpha(.26+r()*.22,()=>line(`M${x} ${yy}q${len*.5} ${-len*.2} ${len} ${len*.1}`,p[1],1.0,TAG.water))}
 if(front||a.storm>.55){for(let i=0;i<24;i++){const x=r()*480,yy=waveY(x,y,amp,f,phase);withAlpha(.45+r()*.4,()=>ellipse(x,yy+(r()-.5)*6,.8+r()*1.7,.45+r()*.9,p[2],null,1,TAG.water))}}
}
function rain(a,r){const storm=a.storm||0,p=a.palette;if(storm<.16)return;
 const count=Math.floor(38+storm*145);for(let i=0;i<count;i++){const x=r()*540-30,y=r()*585-12,len=4+r()*17*(.4+storm);withAlpha(.29+r()*.44*storm,()=>line(`M${x} ${y}L${x-3.5*storm} ${y+len}`,p[2],.9+r()*.75,TAG.rain))}
}
function flood(a,r){const p=a.palette,storm=a.storm||0,v=a.variant??0;
 const waterY=362-(a.water||.55)*149;
 if(a.ridge){const dx=v===27?300:268;path(`M0 330L82 306L130 271L202 322L${dx} 168L${dx+54} 253L480 303L480 480H0Z`,gradient(0,160,0,480,[p[1],p[0],'#071425']),p[1],2,TAG.terrain);}
 else ridge(a,r,311,67,p[0],'#0b2132',p[1],v*.45);
 for(let j=0;j<6;j++){const y=waterY+j*26,amp=(6+j*4)*(1+storm*.6);waterLayer(a,r,y,amp,1.1+j*.14,v*.62+j*.72,false)}
 const x=238+(v%3-1)*32,y=waterY+78+(v%2)*5;boat(x,y,(a.boat||1)*(.87+(.05*(v%3))),boatPalette(p),3);
 if(a.barrier){waterLayer(a,r,waterY+65,43,1.17,v*.45+1.4,true);waterLayer(a,r,waterY+147,35,1.45,v*.23,true)}
 else {waterLayer(a,r,waterY+127,12+storm*27,1.45,v*.58,true);waterLayer(a,r,waterY+185,15+storm*22,1.75,v*.28,true)}
 rain(a,r);return{x,y};
}
function spring(a,r){terrain(a,r);const p=a.palette;
 // The water source is a symbolic overflow, not a reconstruction of the oven's shape.
 ellipse(240,374,58,18,p[0],p[2],2,TAG.terrain);for(let i=0;i<12;i++){let xx=198+i*8;withAlpha(.55,()=>line(`M${xx} 373Q${xx-18} ${306-i%4*10} ${xx+9} ${278+i%4*7}`,p[2],1.7,TAG.water))}
 for(let i=0;i<5;i++)waterLayer(a,r,390+i*31,9+i*3,1.1+i*.12,i*1.1,true);rain(a,r);
}
function boarding(a,r){const p=a.palette;terrain(a,r);for(let i=0;i<4;i++)waterLayer(a,r,462+i*25,6+i*3,1.5,i*.7,false);boat(286,379,.87,boatPalette(p),3);
 // Paired marks are a nonliteral visual metaphor for the instruction to load pairs.
 for(let i=0;i<4;i++){const x=55+i*32,y=418-i*9,rx=6+i%2;ellipse(x,y,rx,7,p[2],null,1,TAG.light);ellipse(x+11,y+2,rx,7,p[2],null,1,TAG.light)}
 line('M66 438Q177 414 211 398',p[2],2,TAG.terrain);rain(a,r);return{x:286,y:379};
}
function rest(a,r){const p=a.palette,v=a.variant??0;
 ridge(a,r,331,108,p[0],'#061c28',p[1],v*.63);path('M0 503L88 397 156 323 239 274 304 307 358 379 480 466V560H0Z',gradient(0,274,0,560,[p[1],p[0],'#030d17']),p[2],2.4);
 for(let i=0;i<6;i++){withAlpha(.37,()=>line(`M${95+i*15} ${410-i*13}L${240+i*19} ${329+i*5}L${350+i*12} ${393+i*18}`,p[2],1.15))}
 const x=243,y=270;boat(x,y,.76,boatPalette(p),3);
 for(let j=0;j<3;j++)waterLayer(a,r,494+j*27,5+j*3,1.35,v*.34+j*.4,true);return{x,y};
}
function drawArt(a){
 const r=rng(9817+a.variant*731);sky(a,r);let pivot={x:240,y:300};
 if(a.kind==='village')village(a,r);else if(a.kind==='valley')valley(a,r);else if(a.kind==='terraces')terraces(a,r);else if(a.kind==='build')pivot=build(a,r);else if(a.kind==='flood')pivot=flood(a,r);else if(a.kind==='spring')spring(a,r);else if(a.kind==='boarding')pivot=boarding(a,r);else if(a.kind==='rest')pivot=rest(a,r);else if(a.kind==='clouds'){terrain(a,r);rain(a,r)}else if(a.kind==='sky'){ridge(a,r,450,102,a.palette[0],'#07121f',a.palette[1],a.variant*.7)}
 return pivot;
}
// Morton key orders each deterministic shape spatially, keeping permanent IDs
// while avoiding expensive all-pairs matching over 37 scenes. Cloud buffers
// are allocated lazily and LRU-bounded on mobile.
function spread16(n){n&=0xffff;n=(n|(n<<8))&0x00ff00ff;n=(n|(n<<4))&0x0f0f0f0f;n=(n|(n<<2))&0x33333333;n=(n|(n<<1))&0x55555555;return n}
function morton(x,y){return(spread16(Math.max(0,Math.min(65535,Math.round((x+1)*32767.5))))|(spread16(Math.max(0,Math.min(65535,Math.round((y+1)*32767.5))))<<1))>>>0}
export function generateArt(index){
 const a=ARTS[index],r=rng(73533+a.variant*1732),pivot=drawArt(a);
 const im=c.getImageData(0,0,WIDTH,HEIGHT).data,mask=m.getImageData(0,0,WIDTH,HEIGHT).data,weighted=[];let total=0;
 const luminance=k=>Math.max(im[k],im[k+1],im[k+2])/255;
 for(let y=1;y<HEIGHT-1;y+=2)for(let x=1;x<WIDTH-1;x+=2){
  const k=(y*WIDTH+x)*4,l=luminance(k);if(l<.09)continue;
  const edge=Math.max(Math.abs(l-luminance(k-4)),Math.abs(l-luminance(k+4)),Math.abs(l-luminance(k-WIDTH*4)),Math.abs(l-luminance(k+WIDTH*4)));
  const tag=Math.max(0,Math.min(6,Math.round((mask[k]-12)/32)));
  total+=Math.pow(l,1.48)*(1+edge*1.85)*(tag===TAG.boat?2.45:tag===TAG.water?1.42:tag===TAG.rain?1.6:tag===TAG.cloud?1.55:tag===TAG.sky?.43:1.12);
  weighted.push([total,x,y,im[k],im[k+1],im[k+2],l,tag]);
 }
 const list=[];
 for(let i=0;i<ART_POINTS;i++){
  const t=r()*total;let lo=0,hi=weighted.length-1;while(lo<hi){const md=(lo+hi)>>1;if(weighted[md][0]<t)lo=md+1;else hi=md}
  const a=weighted[lo],x=(a[1]+(r()-.5)*2)/WIDTH*2-1,y=1-(a[2]+(r()-.5)*2)/HEIGHT*2;
  list.push({order:morton(x,y),x,y,r:Math.min(1,a[3]/255*1.15+.018),g:Math.min(1,a[4]/255*1.15+.018),b:Math.min(1,a[5]/255*1.15+.018),l:a[6],tag:a[7]});
 }
 list.sort((a,b)=>a.order-b.order);
 const array=new Float32Array(POINTS*7);
 for(let i=0;i<ART_POINTS;i++){const p=list[i],j=i*7;array.set([p.x,p.y,p.r,p.g,p.b,p.l,p.tag],j)}
 const field=rng(61853),accent=a.palette[1].slice(1),fr=parseInt(accent.slice(0,2),16)/255,fg=parseInt(accent.slice(2,4),16)/255,fb=parseInt(accent.slice(4,6),16)/255;
 for(let i=ART_POINTS;i<POINTS;i++){const j=i*7;array.set([(field()-.5)*3.2,(field()-.5)*3.6,fr,fg,fb,.045+field()*.13,TAG.sky],j)}
 return {array,pivot:[pivot.x/WIDTH*2-1,1-pivot.y/HEIGHT*2],storm:a.storm||0,boatMotion:a.kind==='flood'||a.kind==='boarding'?1:0};
}
