import * as THREE from '../../v124/ibrahim/vendor/three.module.min.mjs';
import {scenePose,ayahProgress} from './scene-motion.mjs';
import {deformPoint,cameraDepth,GLSL_DEFORM} from './living-motion.mjs';
'use strict';
(()=>{
const initTime=performance.now();
const W=480,H=560,N=12000,ART=11750,STEP=11000,MORPH=2800,DURATION=STEP*23;
let canvas=document.getElementById('canvas');const story=document.getElementById('story'),captions=document.getElementById('captions');
const scenes=[
 ['Путь к двум морям',0,1],['Ускользнувшая рыба',2,3],['Дорога',4,4],['Воспоминание о рыбе',5,6],['Возвращение',7,7],['Встреча',8,8],['Просьба о знании',9,9],['Терпение',10,10],['Предел знания',11,11],['Обещание',12,12],['Условие',13,13],['Лодка',14,16],['Напоминание',17,17],['Просьба о прощении',18,18],['Испытание',19,19],['Напоминание о терпении',20,20],['Обещание',21,21],['Стена',22,26],['Разъяснение',27,27],['Причина повреждения лодки',28,29],['Объяснение',30,30],['Милость',31,31],['Тайна стены',32,34]
].map(([title,art,end],i)=>({v:'18:'+(60+i),title,text:'',art,end,accent:i<5?'#b4e2eb':i<14?'#efc68e':i<17?'#d1d8d0':'#f1d8ae'}));
const scratch=document.createElement('canvas');scratch.width=W;scratch.height=H;
const c=scratch.getContext('2d',{willReadFrequently:true});
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296}}
function path(d,fill,stroke,width=1){const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.lineJoin='round';c.lineCap='round';c.stroke(p)}}
function grad(x,y,x2,y2,colors){const g=c.createLinearGradient(x,y,x2,y2);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function circle(x,y,r,fill,stroke,width=1){c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function ellipse(x,y,rx,ry,fill,stroke,width=1){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
// Each shot has its own composition, not merely a repeated plate or zoom.
const artScenes=[
 ['coast','Берег двух морей',0],['confluence','Встреча течений',0],['rock','Скала над водой',0],['fishTrail','Рыба уходит вглубь',2],
 ['ridgeRoad','Дальний путь',1],['rockClose','У подножия скалы',0],['underfish','Рыба в морской глубине',2],['returnTrail','Извилистый обратный путь',1],
 ['twoPaths','Встреча путей',1],['highPass','Подъём',1],['canyon','Теснина',1],['mountainSky','Небо над хребтами',1],['wind','Ветер над долиной',1],['shoreTrail','Путь к побережью',0],
 ['boatApproach','Лодка у берега',0],['boat','Парус и корпус',0],['hullClose','Пробоина в досках',0],['boatDamaged','Лодка на воде',0],['wake','След на воде',0],
 ['dunes','Безлюдный пейзаж',1],['cliff','Тихие скалы',1],['villageFar','Дорога к селению',1],['gate','Вход в селение',3],['alley','Узкая улица',3],
 ['wall','Обрушивающаяся кладка',3],['wallRepair','Камни встают на место',3],['wallRebuilt','Восстановленная стена',3],['fork','Развилка',1],
 ['fleet','Корабли на горизонте',0],['boatCutaway','Объяснение о лодке',0],['emptyTrees','Безлюдная долина',1],['greenValley','Тихий свет над долиной',1],
 ['wallUnder','Слои земли под стеной',3],['wallFinal','Объяснение о кладе',3],['horizon','Спокойный горизонт',1]
].map(([kind,label,motion])=>({kind,label,motion,palette:motion===0||motion===2?['#174660','#478fa7','#c2f4f4']:motion===3?['#725033','#c28e57','#f2d6a0']:['#304d54','#8a9567','#efd696']}));
function radial(x,y,rx,stops){const g=c.createRadialGradient(x,y,0,x,y,rx);for(const [f,v]of stops)g.addColorStop(f,v);return g}
function wave(x0,y0,amp,cycles,end,width,color,phase=0){c.beginPath();for(let x=x0;x<=end;x+=2){const y=y0+Math.sin((x-x0)/W*Math.PI*2*cycles+phase)*amp+Math.sin((x-x0)/W*Math.PI*2*cycles*.56-phase*.7)*amp*.38;if(x===x0)c.moveTo(x,y);else c.lineTo(x,y)}c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke()}
function sky(r,warm=false){
 c.fillStyle=radial(235,170,290,[[0,warm?'#665448':'#244761'],[.47,warm?'#393449':'#193249'],[1,'#000']]);c.fillRect(0,0,W,360);
 for(let i=0;i<60;i++){let x=r()*W,y=r()*213;c.globalAlpha=.16+r()*.45;circle(x,y,.4+r()*1.4,warm?'#efdcba':'#bde6f8')}c.globalAlpha=1;
}
function sea(r,meeting=false,warm=false){
 sky(r,warm);
 if(meeting){
  // Two differently lit currents meet; an artistic symbol, not a geographical claim.
  path('M0 176Q113 184 240 230Q363 182 480 175L480 560 0 560Z',grad(0,180,480,500,['#163956','#266d79','#172944']),'#80bdc9',1.8);
  path('M0 230Q165 214 240 230Q283 355 480 500L480 560 0 560Z',grad(0,235,430,480,['#285e79','#163c60','#12263f']));
  path('M240 230Q190 305 198 365T143 560',null,'#b3e8ec',2.2);
 }
 for(let k=0;k<8;k++){
  const y=224+k*43,a=6+k*2.7,f=1.2+k*.07,o=k*.84;
  if(!meeting){c.beginPath();c.moveTo(0,H);for(let x=0;x<=W;x+=2)c.lineTo(x,y+Math.sin(x/W*Math.PI*2*f+o)*a+Math.sin(x/W*6.28*f*.56-o)*a*.38);c.lineTo(W,H);c.closePath();c.fillStyle=grad(0,y-a,0,y+48,[warm?'#65696a':'#2e5b72','#163c54','#0a1c30']);c.fill();}
  wave(0,y,a,f,W,k<3?2.3:3.1,warm?'#e7d4a9':'#a6dbec',o);
  for(let n=0;n<28;n++){let x=r()*W,yy=y+Math.sin(x/W*Math.PI*2*f+o)*a+Math.sin(x/W*6.28*f*.56-o)*a*.38;c.globalAlpha=.3+r()*.38;circle(x,yy+r()*8,.6+r()*1.6,warm?'#d7dbc5':'#b8e3f2')}c.globalAlpha=1;
 }
}
const FISH='M179 283Q201 243 255 253Q285 258 307 283L337 258 328 283 337 311 307 293Q255 324 206 306Q185 298 179 283Z';
function fish(r){sea(r,false,false);
 path('M0 108Q65 89 106 124Q147 128 165 175L196 215Q166 250 0 268Z',grad(30,90,170,265,['#c3b4a1','#557386','#162d41']),'#b2cec8',2.7);
 for(let i=0;i<70;i++){let x=r()*158,y=107+r()*96;c.globalAlpha=.5;path(`M${x} ${y}l${7+r()*16} ${1+r()*6}`,null,'#d7d0bc',1)}c.globalAlpha=1;
 path(FISH,grad(183,245,325,313,['#ebf2c8','#5aa5a9','#276071']),'#d8f6df',2.9);
 path('M229 252Q248 224 275 254M235 304Q247 330 264 304',null,'#a9eedb',1.7);
 path('M190 282Q245 264 302 288',null,'#f2f3d9',1.45);
 for(let i=0;i<65;i++){let x=179+r()*147,y=255+r()*55;if(c.isPointInPath(new Path2D(FISH),x,y))circle(x,y,.9+r()*1.4,'#c5ebd7')}
 for(let i=0;i<20;i++){let x=193+r()*140,y=175+r()*78;circle(x,y,.8+r()*2.9,null,'#7dcbe0',1)}
}
function road(r,quiet=false,meeting=false){
 sky(r,true);
 const g=grad(0,145,0,520,['#7f7778','#425d6b','#183241']);
 path('M0 235L65 161 107 209 165 143 219 218 296 156 363 223 431 160 480 211 480 560 0 560Z',g,'#c4b8aa',1.7);
 path('M0 330Q65 250 143 283Q184 294 242 245Q315 270 367 251Q423 245 480 301L480 560 0 560Z',grad(0,240,0,550,['#757b69','#293e46','#0f202c']),'#a2b3a5',1.5);
 path('M228 255Q262 289 219 325Q162 375 246 413Q325 450 294 560L90 560Q115 484 189 435Q214 417 164 382Q132 355 179 313Q209 283 228 255Z',grad(0,270,0,560,['#e2cb87','#b09b69','#655b4b']),'#d5bb87',2.1);
 if(meeting){path('M235 247Q300 260 334 308Q365 352 451 372L480 366 480 410Q385 401 325 350Q279 296 235 270Z',grad(230,250,460,410,['#d5c795','#81866c','#5c6e63']),'#ebd3a6',1.8);}
 for(let i=0;i<235;i++){const y=277+r()*270,x=r()*W;if(c.isPointInPath(new Path2D('M228 255Q262 289 219 325Q162 375 246 413Q325 450 294 560L90 560Q115 484 189 435Q214 417 164 382Q132 355 179 313Q209 283 228 255Z'),x,y))continue;c.globalAlpha=.28+r()*.3;ellipse(x,y,.7+r()*4,1+r()*2,'#9cb0a0')}c.globalAlpha=1;
 // No people or implied depiction of the event in verse 74.
 if(quiet){for(let i=0;i<6;i++)wave(0,120+i*16,3+i,1.1,W,.9,'#667575',i*.66)}
}
const BOAT='M54 306Q122 330 240 332Q363 330 430 301L392 376Q363 404 167 397Q87 390 54 306Z';
function boat(r,damaged=false,background=true){
 if(background)sea(r,false,true);
 path('M240 322L240 114',null,'#e4c793',4);
 path('M240 116L94 306 237 302Z',grad(98,130,238,310,['#e8c68a','#9f896d','#5f5f58']),'#eed7a1',2.6);
 path('M245 140L381 307 245 301Z',grad(250,142,380,307,['#bbab8d','#866f57','#584b43']),'#d7bf8f',2.1);
 path('M240 116L430 305M240 116L53 306',null,'#b49a7e',1);
 path(BOAT,grad(0,306,0,402,['#d09f69','#926342','#4b3b37']),'#e9c18b',3);
 c.save();c.clip(new Path2D(BOAT));for(let i=0;i<7;i++)path(`M46 ${320+i*12}Q220 ${351+i*10} 438 ${315+i*10}`,null,'#f1ce96',1.3);
 for(let i=0;i<90;i++){let x=60+r()*365,y=312+r()*83;c.globalAlpha=.32;path(`M${x} ${y}q11 3 19 1`,null,'#f2c38a',.9)}c.restore();c.globalAlpha=1;
 if(damaged){path('M333 357L350 350 367 361 382 354 380 382 360 392 347 381 331 383Z','#153149','#e0a775',2.3);path('M330 358L347 365M367 383L379 371',null,'#ffddb2',1.4);}
}
function wall(r,repaired,final){
 sky(r,true);
 path('M0 326L74 286 131 315 205 278 262 309 345 272 480 324 480 560 0 560Z',grad(0,275,0,550,['#9d876f','#63574b','#302f34']),'#bda58c',1.3);
 // A neutral masonry wall, rendered as individual stones.
 for(let row=0;row<8;row++){const y=205+row*27;for(let col=0;col<8;col++){
  const x=54+col*47+(row%2)*18;if(x>416)continue;
  if(!repaired&&((row===0&&col>3)||(row===1&&col>5)||(row===2&&col===7)))continue;
  const w=Math.min(43,430-x),h=23+r()*2,light=0.25+r()*.35;
  const v=grad(x,y,x+w,y+h,['#d0ad82','#967653','#66574a']);path(`M${x} ${y+4}l4 -4 ${w-8} 0 4 4 0 ${h-7} -4 3 -${w-8} 0 -4 -3Z`,v,'#e3c18f',1.5);
  c.globalAlpha=light;path(`M${x+5} ${y+7}l${w*.65} -2`,null,'#f9d8a4',1.2);c.globalAlpha=1;
 }}
 if(!repaired){path('M287 210L277 252 309 273 284 300 308 325',null,'#161c28',5);for(let k=0;k<10;k++){const x=290+r()*123,y=432+r()*35;path(`M${x} ${y}l16 -5 16 7 -8 12 -23 -1Z`,'#987456','#e8bd86',1.2)}}
 if(final){ // restrained golden glints represent the explicitly mentioned hidden treasure; not a claim about its appearance.
  c.globalAlpha=.48;ellipse(245,471,100,21,radial(245,471,97,[[0,'#e9b575'],[.6,'#95693e'],[1,'#302f34']]));c.globalAlpha=1;
  for(let i=0;i<25;i++){let x=190+r()*110,y=450+r()*20;circle(x,y,.8+r()*1.4,'#f0cb8b')}
 }
}
// Additional procedural cinematic views. Every shape is drawn in code; no
// historical geography, architecture, dress, or appearance is claimed.
const stoneGrad=(x,y,w,h)=>grad(x,y,x+w,y+h,['#ddbc8b','#9c7750','#594a43']);
function texturedRock(r,d,x,y,w,h){
 path(d,grad(x,y,x+w,y+h,['#c7c7a6','#76939a','#293f52']),'#c4dad5',2.2);
 c.save();c.clip(new Path2D(d));for(let j=0;j<90;j++){const a=x+r()*w,b=y+r()*h;c.globalAlpha=.22+r()*.4;path(`M${a} ${b}l${7+r()*28} ${-4+r()*17}`,null,j%4?'#6c939b':'#e0ead3',.9+r()*.7)}c.restore();c.globalAlpha=1;
}
function coast(r){
 sky(r);sea(r,false);
 texturedRock(r,'M0 0L175 0 202 86 184 142 246 178 219 235 156 293 180 369 107 455 123 560 0 560Z',0,0,246,560);
 texturedRock(r,'M480 0L358 0 316 73 341 154 288 201 326 254 308 342 386 387 358 474 410 560 480 560Z',288,0,192,560);
 for(let j=0;j<5;j++)wave(124,286+j*46,7+j*2,1.3,380,2.4,'#a4e7e9',j*.72);
}
function confluence(r){
 c.fillStyle=radial(235,258,340,[[0,'#1f818c'],[.46,'#102d50'],[1,'#061222']]);c.fillRect(0,0,W,H);
 for(let arm=0;arm<2;arm++)for(let j=0;j<24;j++){
 const o=j*9, y=18+j*7; c.globalAlpha=.45+j*.015;
 if(!arm)path(`M-8 ${y}C${74+o} ${38+o*.5} ${180-o*.12} ${192+o*.85} ${242+o*.22} ${305+o*.55}Q${298+o*.35} ${405+o*.8} ${448+o*.3} 580`,null,'#81ebed',1.8);
 else path(`M493 ${y}C${413-o} ${40+o*.5} ${304+o*.12} ${192+o*.85} ${237-o*.22} ${305+o*.55}Q${178-o*.35} ${410+o*.8} ${35-o*.3} 580`,null,'#aeabea',1.9);
 }c.globalAlpha=1;
 for(let j=0;j<160;j++){let a=r()*Math.PI*2,n=r()*168;circle(240+Math.cos(a)*n,275+Math.sin(a)*n,.4+r()*1.7,'#b0e5e6')}
}
function rockScene(r,close=false){
 sea(r,false,false);
 const d=close?'M0 0L359 0 404 74 379 133 430 197 397 266 326 241 275 263 186 216 110 236 0 195Z':'M0 56L97 54 156 96 181 137 251 144 288 204 250 235 178 247 127 216 65 241 0 217Z';
 texturedRock(r,d,0,0,close?430:288,close?266:247);
 for(let k=0;k<8;k++){const y=270+k*30;wave(0,y,4+k,1.4,W,2,'#9ccfde',k*.93)}
}
const BIGFISH='M69 256Q119 185 217 201Q286 211 325 255L401 205 383 255 400 312 325 269Q230 335 130 301Q87 292 69 256Z';
const SMALLFISH='M185 264Q210 240 248 248L275 262 305 244 297 263 305 282 275 268Q245 293 205 277Z';
function fishSilhouette(r,d,big=false){
 path(d,grad(75,206,405,316,['#d5eecb','#75d2ce','#286a89']),'#e0ffe2',2.6);
 c.save();c.clip(new Path2D(d));for(let j=0;j<100;j++){const x=75+r()*330,y=200+r()*125;ellipse(x,y,1+r()*4,1+r()*2,null,'#a6eeeb',.8)}c.restore();
 if(big)path('M115 258Q190 222 318 264M203 202l26 -27 34 37M196 308l23 24 27 -29',null,'#e1ead5',1.7);
}
function underwater(r,close=false){
 c.fillStyle=radial(245,-35,600,[[0,'#3b849b'],[.28,'#1a4e73'],[.67,'#101f46'],[1,'#050b19']]);c.fillRect(0,0,W,H);
 for(let k=0;k<9;k++){const x=20+k*56; c.globalAlpha=.14+k*.009;path(`M${x} 0l9 0 ${100-k*14} 410 -34 0Z`,grad(x,0,x+40,410,['#a3edf1','#2d7891','#070d1d']))}c.globalAlpha=1;
 for(let j=0;j<95;j++){let x=r()*W,y=r()*H;circle(x,y,.5+r()*1.8,null,'#85d5d9',.9)}
 fishSilhouette(r,close?BIGFISH:SMALLFISH,close);
 for(let k=0;k<13;k++){let x=close?391+k*5:296+k*9,y=263+Math.sin(k*.7)*22;circle(x,y,1.8+k*.24,null,'#c2f6ec',1.3);}
}
function ridges(r,variant){
 sky(r,true);
 const pal=variant==='green'?['#95a77a','#426e63','#143340']:['#baaaa0','#637b83','#19323d'];
 for(let layer=0;layer<4;layer++){
 const y=145+layer*72,step=layer===0?62:78;
 let d=`M0 ${y}`;for(let x=0;x<=W;x+=step){d+=`L${x+step*.48} ${y-34-r()*70} L${Math.min(W,x+step)} ${y+12+r()*32}`}d+=' L480 560L0 560Z';
 path(d,grad(0,y-100,0,540,pal),'#8faaa0',1.6);
 }
}
function ridgeRoad(r,variant='road'){
 ridges(r,variant==='green'?'green':'road');
 let d=variant==='return'?'M40 535C105 474 410 501 376 412S72 405 112 322 396 329 350 248':'M-20 560C186 494 115 452 253 395S385 330 291 254 268 215 306 182';
 if(variant==='high')d='M35 560Q265 450 175 378T315 270Q370 214 362 170';
 if(variant==='fork')d='M247 560C239 460 244 416 254 349Q275 284 398 217M254 349Q180 273 111 212';
 if(variant==='shore')d='M73 560Q264 481 241 384T362 250';
 path(d,null,'#685742',20);path(d,null,'#d7c795',11);path(d,null,'#f1e4b7',1.8);
 if(variant==='return'){for(let j=0;j<30;j++){let x=100+r()*266,y=321+r()*187;circle(x,y,1+r()*1.4,'#d1caaf')}}
}
function canyon(r,quiet=false){
 sky(r,true);
 texturedRock(r,'M0 53L121 30 166 106 140 151 201 205 158 258 174 309 122 365 149 433 119 560 0 560Z',0,10,205,550);
 texturedRock(r,'M480 20L387 9 333 92 348 156 280 219 322 273 297 337 361 397 324 455 378 560 480 560Z',280,0,200,560);
 path('M238 211L250 257 234 317 259 363 225 426 285 560 163 560 208 438 198 391 226 340 211 285Z',grad(230,210,220,560,['#e2cb8d','#83836b','#423e3d']),'#d0bc93',1.6);
 if(quiet)for(let k=0;k<8;k++)path(`M${18+k*55} ${64+k*6}q74 -24 117 -3`,null,'#adbec1',1.2);
}
function windScene(r){ridges(r,'green');
 for(let k=0;k<220;k++){let x=r()*W,y=344+r()*210,h=6+r()*17;c.globalAlpha=.4+r()*.38;path(`M${x} ${y}q${h*.8} -${h*.3} ${h} -${h}`,null,k%2?'#b6cb9e':'#d7ddba',.9)}c.globalAlpha=1;
 for(let k=0;k<12;k++)path(`M0 ${190+k*23}C143 ${165+k*23} 272 ${224+k*23} 480 ${170+k*23}`,null,'#93b7b4',1.3);
}
function shoreline(r){sea(r,false,true);
 path('M0 0L100 50 131 114 111 174 187 235 177 323 230 395 260 560 0 560Z',grad(0,0,260,560,['#dbc9a7','#9c8b67','#385a66']),'#e2d6b8',2.3);
 path('M10 0Q35 123 83 180T110 323Q120 426 209 560',null,'#e7d2a3',12);
}
function boatApproach(r){sea(r,false,true);
 c.save();c.translate(110,90);c.scale(.54,.54);boat(r,false,false);c.restore();
 path('M0 420Q107 385 185 445T480 467L480 560 0 560Z',grad(0,420,0,560,['#c8af7d','#736b51','#394955']),'#d9b786',2.5);
 for(let k=0;k<45;k++){let x=r()*W,y=455+r()*100;ellipse(x,y,1+r()*4,.8+r()*1.3,'#c1b895')}
}
function hullClose(r){c.fillStyle=radial(240,270,340,[[0,'#84654b'],[.5,'#433c39'],[1,'#131d29']]);c.fillRect(0,0,W,H);
 for(let k=0;k<7;k++){let y=84+k*66;path(`M0 ${y}Q220 ${y-45} 480 ${y+10}L480 ${y+55}Q240 ${y+5} 0 ${y+49}Z`,grad(0,y,480,y+50,['#cc9e66','#a47047','#5f4b39']),'#e7c595',2.5);
 for(let j=0;j<26;j++){let x=r()*W,b=y+r()*45;c.globalAlpha=.6;path(`M${x} ${b}q40 -${4+r()*10} 60 0`,null,'#e4bc86',.7)}c.globalAlpha=1;}
 path('M207 219L245 200 301 206 324 244 313 281 334 322 276 344 219 329 193 289Z','#102b44','#f2c08a',4);
 for(let k=0;k<6;k++)wave(199,244+k*13,3,1.7,323,1.25,'#79d0dc',k);
}
function wake(r){sea(r,false,true);
 for(let k=0;k<24;k++){let z=10+k*13;c.globalAlpha=.4+k*.015;path(`M240 169Q${240-z*.55} ${225+z*.42} ${240-z} ${312+z*.7}M240 169Q${240+z*.55} ${225+z*.42} ${240+z} ${312+z*.7}`,null,'#bce3de',1.7)}c.globalAlpha=1;
}
function dunes(r){sky(r,true);
 for(let k=0;k<7;k++){let y=208+k*49;path(`M0 ${y+35}C95 ${y-52} 162 ${y-16} 243 ${y+8}S408 ${y+50} 480 ${y-2}L480 560 0 560Z`,grad(0,y-35,0,560,['#c5a77d','#8b7861','#504843']),'#dbc29b',1.9)}
}
function cliffFace(r){sky(r,true);
 texturedRock(r,'M0 0L295 0 319 78 271 131 315 196 248 251 290 300 225 358 261 422 198 482 206 560 0 560Z',0,0,320,560);
 for(let j=0;j<20;j++){let y=27+j*25;path(`M0 ${y}Q${105+j*3} ${y+26} ${227+j%3*26} ${y+11}`,null,'#adbdac',1.8);}
 path('M201 560Q320 413 356 349T462 244',null,'#b7bda4',7);
 path('M262 560L388 410 480 388 480 560Z',grad(310,380,0,560,['#a4aa91','#47606a','#162c36']),'#899f97',1.4);
}
function forkAfter(r){dunes(r);
 path('M239 560Q238 447 241 379Q218 301 94 195M241 379Q282 289 421 214',null,'#5d5948',24);
 path('M239 560Q238 447 241 379Q218 301 94 195M241 379Q282 289 421 214',null,'#e1c999',12);
 path('M241 379Q249 335 255 280',null,'#edd3a1',1.2);
}
function greenRavine(r){ridges(r,'green');
 path('M0 397Q89 284 175 340Q243 367 289 309Q380 252 480 341L480 560 0 560Z',grad(0,320,0,550,['#aabe91','#5e946f','#25463e']),'#9bc7a2',2);
 path('M263 259Q133 317 226 384T255 460Q184 503 103 560L296 560Q356 498 298 452T280 383Q204 331 263 259Z',grad(200,265,280,560,['#c3edf0','#65afac','#3f6b78']),'#a6dbd2',2.4);
 for(let j=0;j<160;j++){let x=r()*W,y=365+r()*195;circle(x,y,.5+r()*1.7,j%2?'#b8d2a4':'#80ba92')}
}
function village(r,mode){ridges(r,'road');
 const blocks=mode==='far'?[[44,284,70,69],[124,270,63,76],[194,283,77,64],[277,260,74,89],[360,280,59,68]]:mode==='gate'?[[0,120,125,312],[355,120,125,312],[113,135,255,265]]:[[0,74,165,390],[330,105,150,360],[165,203,166,135]];
 for(const [x,y,w,h] of blocks){
 path(`M${x} ${y}L${x+w} ${y}L${x+w} ${y+h}L${x} ${y+h}Z`,stoneGrad(x,y,w,h),'#dabe95',2.2);
 for(let yy=y+15;yy<y+h;yy+=19)for(let xx=x+5;xx<x+w-4;xx+=25){c.globalAlpha=.64;path(`M${xx} ${yy}h${Math.min(23,x+w-xx)}`,null,'#e0bf98',1)}c.globalAlpha=1;
 }
 if(mode==='gate')path('M174 432L174 260Q240 175 306 260L306 432Z',grad(174,240,306,430,['#152937','#283846','#18242b']),'#efd5a1',3);
 if(mode==='alley')path('M167 380L243 294 328 380 480 560 0 560Z',grad(190,300,190,560,['#ded1aa','#a59070','#504b42']),'#ceb790',2.2);
 if(mode==='far')path('M30 560Q247 445 243 352',null,'#dbce9f',14);
}
function wallRepair(r){wall(r,true,false);
 // Missing upper-right blocks are represented as discrete symbolic pieces
 // that settle into the masonry through the next morph, not as human action.
 const d='M294 198L425 198 425 295 294 295Z';path(d,'#20313c');
 for(let j=0;j<7;j++){let x=298+(j%3)*40,y=77+Math.floor(j/3)*36;path(`M${x} ${y}l34 -3 3 21 -34 4Z`,stoneGrad(x,y,37,22),'#efd4a5',1.9);}
 for(let k=0;k<3;k++)path(`M${326+k*30} 115Q${308+k*31} 158 ${326+k*32} 208`,null,'#cfb482',1);
}
function fleet(r){sea(r,false,true);
 for(let j=0;j<5;j++){let x=22+j*99,y=170+(j%2)*18,k=.18+j*.025;c.save();c.translate(x,y);c.scale(k,k);path('M0 220Q180 260 390 216L340 285 72 285Z','#c69b6b','#ecdbb1',5);path('M184 221V15L65 219Z','#d4b68b','#f4e3c2',5);c.restore()}
}
function boatCutaway(r){sea(r,false,true);c.save();c.translate(-43,-30);c.scale(1.2,1.2);boat(r,true,false);c.restore();for(let j=0;j<6;j++)path(`M${340+j*7} ${410+j*14}q-45 9 -67 0`,null,'#b6dadd',1.3);}
function trees(r,green){ridges(r,green?'green':'road');
 for(let k=0;k<7;k++){let x=30+k*71,y=311+(k%3)*33;path(`M${x} ${y+66}Q${x-4} ${y+12} ${x+1} ${y-12}M${x} ${y+23}l-24 -28M${x} ${y+17}l26 -23`,null,'#c2ae85',3.3);
 for(let j=0;j<95;j++){let a=r()*6.28,n=Math.sqrt(r())*33;circle(x+Math.cos(a)*n,y-8+Math.sin(a)*n*.66,.5+r()*1.4,green?'#b6d19f':'#a8b7a3')}}
 if(green)path('M245 242Q157 326 272 384T232 560',null,'#89dce0',9);
}
function wallUnder(r){wall(r,true,false);
 for(let k=0;k<4;k++){const y=428+k*32;path(`M0 ${y}Q220 ${y-15} 480 ${y+9}L480 ${y+34} 0 ${y+34}Z`,grad(0,y,0,y+35,['#927755','#5c503f','#302f2e']),'#bd9b67',1.4);}
 c.globalAlpha=.76;ellipse(248,491,75,18,radial(248,491,80,[[0,'#fae2a0'],[.6,'#a96d3c'],[1,'#42362e']]));c.globalAlpha=1;
 for(let k=0;k<70;k++)circle(182+r()*133,477+r()*26,.8+r()*2.2,'#ffe0a2');
}
function horizon(r){
 c.fillStyle=radial(239,254,276,[[0,'#dac28c'],[.27,'#867b67'],[.60,'#4e6770'],[1,'#0a1a2a']]);c.fillRect(0,0,W,H);
 for(let k=0;k<4;k++){let y=287+k*47;path(`M0 ${y}L65 ${y-42} 121 ${y-12} 201 ${y-55} 263 ${y-15} 355 ${y-40} 480 ${y+4}L480 560 0 560Z`,grad(0,y-50,0,560,['#9eac9d','#4b686b','#192f39']),'#bac5ad',1.8);}
 for(let k=0;k<5;k++)path(`M30 ${188+k*17}Q236 ${171+k*17} 450 ${183+k*17}`,null,'#e6dcb4',1.2);
}
function drawScene(idx){
 const p=artScenes[idx].palette,r=rng(9817+idx*78),kind=artScenes[idx].kind;
 c.fillStyle='#000';c.fillRect(0,0,W,H);
 switch(kind){
 case 'coast':coast(r);break;case 'confluence':confluence(r);break;case 'rock':rockScene(r);break;case 'fishTrail':underwater(r,false);break;
 case 'ridgeRoad':ridgeRoad(r);break;case 'rockClose':rockScene(r,true);break;case 'underfish':underwater(r,true);break;case 'returnTrail':ridgeRoad(r,'return');break;
 case 'twoPaths':ridgeRoad(r,'fork');break;case 'highPass':ridgeRoad(r,'high');break;case 'canyon':canyon(r);break;case 'mountainSky':ridges(r,'road');break;
 case 'wind':windScene(r);break;case 'shoreTrail':shoreline(r);break;case 'boatApproach':boatApproach(r);break;case 'boat':boat(r,false);break;
 case 'hullClose':hullClose(r);break;case 'boatDamaged':boat(r,true);break;case 'wake':wake(r);break;case 'dunes':dunes(r);break;case 'cliff':cliffFace(r);break;
 case 'villageFar':village(r,'far');break;case 'gate':village(r,'gate');break;case 'alley':village(r,'alley');break;
 case 'wall':wall(r,false,false);break;case 'wallRepair':wallRepair(r);break;case 'wallRebuilt':wall(r,true,false);break;case 'fork':forkAfter(r);break;
 case 'fleet':fleet(r);break;case 'boatCutaway':boatCutaway(r);break;case 'emptyTrees':trees(r,false);break;case 'greenValley':greenRavine(r);break;
 case 'wallUnder':wallUnder(r);break;case 'wallFinal':wall(r,true,true);break;case 'horizon':horizon(r);break;
 }
 const im=c.getImageData(0,0,W,H).data,weighted=[];let total=0;
 for(let y=1;y<H-1;y+=2)for(let x=1;x<W-1;x+=2){
  const k=(y*W+x)*4,rr=im[k],gg=im[k+1],bb=im[k+2],l=Math.max(rr,gg,bb)/255;
  if(l<.10)continue;
  const bright=j=>Math.max(im[j],im[j+1],im[j+2])/255;
  const edge=Math.max(Math.abs(l-bright(k-4)),Math.abs(l-bright(k+4)),Math.abs(l-bright(k-W*4)),Math.abs(l-bright(k+W*4)));
  total+=Math.pow(l,1.91)*(1+edge*3.0);weighted.push([total,x,y,rr,gg,bb,l]);
 }
 const data=new Float32Array(N*6);
 for(let i=0;i<ART;i++){const target=r()*total;let lo=0,hi=weighted.length-1;while(lo<hi){const m=(lo+hi)>>1;if(weighted[m][0]<target)lo=m+1;else hi=m}const z=weighted[lo],j=i*6;
 data[j]=(z[1]+(r()-.5)*2)/W*2-1;data[j+1]=1-(z[2]+(r()-.5)*2)/H*2;data[j+2]=Math.min(1,z[3]/255*1.14+.025);data[j+3]=Math.min(1,z[4]/255*1.14+.025);data[j+4]=Math.min(1,z[5]/255*1.14+.025);data[j+5]=z[6];}
 const field=rng(61853),accent=p[1].slice(1);
 const fr=parseInt(accent.slice(0,2),16)/255,fg=parseInt(accent.slice(2,4),16)/255,fb=parseInt(accent.slice(4,6),16)/255;
 for(let i=ART;i<N;i++){const j=i*6;data[j]=(field()-.5)*3.2;data[j+1]=(field()-.5)*4.15;data[j+2]=fr;data[j+3]=fg;data[j+4]=fb;data[j+5]=.05+field()*.12;}
 return data;
}
// The point identifiers never change. Match each new scene bijectively to the
// preceding point positions, preserving spatial neighborhoods through balanced
// recursive subdivision instead of random cross-scene pairing.
function matchParticleIds(previous,next){
 const output=new Float32Array(next.length),indices=Array.from({length:ART},(_,i)=>i);
 function match(a,b,axis){
   const count=a.length;
   if(count===1){const from=b[0]*6,to=a[0]*6;output.set(next.subarray(from,from+6),to);return}
   // Compare along the longest shared axis; exact rank splitting produces a
   // one-to-one pairing with no discarded, duplicated or regenerated points.
   if(count>32){
     let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
     for(const i of a){const x=previous[i*6],y=previous[i*6+1];minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
     for(const i of b){const x=next[i*6],y=next[i*6+1];minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
     axis=maxX-minX>maxY-minY?0:1;
   }
   a.sort((i,j)=>previous[i*6+axis]-previous[j*6+axis]||i-j);
   b.sort((i,j)=>next[i*6+axis]-next[j*6+axis]||i-j);
   const mid=count>>1;
   match(a.slice(0,mid),b.slice(0,mid),1-axis);match(a.slice(mid),b.slice(mid),1-axis);
 }
 match(indices.slice(),indices.slice(),0);output.set(next.subarray(ART*6),ART*6);
 return output;
}
const particles=[],fishMask=[],movement=[];
const livingStats={fishPoints:0,boatPoints:0,wallPoints:0,waterMotion:true,artworks:artScenes.length};window.livingMotionInfo=livingStats;window.storyMotion=movement;
const prepInfo={prepared:0,total:artScenes.length,typedBytes:0,peakSinglePrepMs:0,firstFrameMs:null,firstFramePrepared:null,firstFrameTypedBytes:null};
window.musaPrepInfo=prepInfo;
function prepareOne(){
 const start=performance.now(),art=particles.length;if(art>=artScenes.length)return;
 let data=drawScene(art);if(art>0)data=matchParticleIds(particles[art-1],data);
 const parts=new Float32Array(N),kind=artScenes[art].kind;
 const mask=kind==='fishTrail'?new Path2D(SMALLFISH):kind==='underfish'?new Path2D(BIGFISH):kind==='boat'||kind==='boatDamaged'?new Path2D(BOAT):null;
 let fishPoints=0,boatPoints=0,wallPoints=0;
 for(let i=0;i<ART;i++){const x=(data[i*6]+1)*W/2,y=(1-data[i*6+1])*H/2;
  if(mask&&c.isPointInPath(mask,x,y)){parts[i]=artScenes[art].motion===2?1:2;if(parts[i]===1)fishPoints++;else boatPoints++;}
  else if((kind==='boat'||kind==='boatDamaged')&&x>50&&x<432&&y>110&&y<325&&Math.abs(x-240)<(y-108)*.91){parts[i]=2;boatPoints++;}
  else if(artScenes[art].motion===3&&x>=50&&x<=435&&y>=60&&y<=422){parts[i]=3;wallPoints++;}
 }
 if(art===3)livingStats.fishPoints=fishPoints;if(art===15)livingStats.boatPoints=boatPoints;if(art===24)livingStats.wallPoints=wallPoints;
 if(art>0){const prev=particles[art-1];let sum=0,max=0;for(let i=0;i<N;i++){const j=i*6,d=Math.hypot(data[j]-prev[j],data[j+1]-prev[j+1]);sum+=d;max=Math.max(max,d)}movement.push({count:N,mean:sum/N,max});}
 particles.push(data);fishMask.push(parts);
 prepInfo.prepared=particles.length;prepInfo.typedBytes+=data.byteLength+parts.byteLength;prepInfo.peakSinglePrepMs=Math.max(prepInfo.peakSinglePrepMs,performance.now()-start);
}
function ensureArt(i){for(;particles.length<=Math.min(i,artScenes.length-1);)prepareOne();}
let wanted=3,preparing=false,closed=false;
function warmNext(){
 if(preparing||closed||particles.length>wanted||particles.length>=artScenes.length)return;
 preparing=true;
 const job=()=>{preparing=false;if(closed)return;if(document.hidden){setTimeout(warmNext,350);return;}prepareOne();setTimeout(warmNext,100);};
 if(typeof requestIdleCallback==='function')requestIdleCallback(job,{timeout:850});else setTimeout(job,90);
}
function requestArt(i){
 // Guaranteed exact neighboring positions for this render; idle prefetch only
 // a few future scenes, preserving deterministic bijective matching.
 ensureArt(i+1);wanted=Math.min(artScenes.length-1,Math.max(wanted,i+3));warmNext();
}
window.addEventListener('pagehide',()=>{closed=true;},{once:true});
// Only the first pair before first frame. Future shots are prepared lazily.
ensureArt(1);
let renderer=null,render,resize,backend='three.js';
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const seed=rng(2314),seeds=Float32Array.from({length:N},seed),depths=Float32Array.from(seeds,(s,i)=>i>=ART?-.4+s*1.7:-.96+s*2.10);
// Inspired by the glyph-atlas rendering principle of FORM//FLUX.
// Independently generated harmless programming glyphs: never Quranic text.
const GLYPHS=Array.from('01ABCDEFabcdef[]{}<>+-=*/!?#%&|_');
const COLS=8,ROWS=Math.ceil(GLYPHS.length/COLS),CELL=48;
const glyphImage=document.createElement('canvas');glyphImage.width=COLS*CELL;glyphImage.height=ROWS*CELL;
const glyphCtx=glyphImage.getContext('2d',{alpha:true});
glyphCtx.clearRect(0,0,glyphImage.width,glyphImage.height);
glyphCtx.fillStyle='#fff';glyphCtx.font='700 36px Menlo, Monaco, Consolas, monospace';glyphCtx.textAlign='center';glyphCtx.textBaseline='middle';
GLYPHS.forEach((value,i)=>glyphCtx.fillText(value,(i%COLS+.5)*CELL,(Math.floor(i/COLS)+.5)*CELL+1));
const glyphSeed=rng(59326),glyphIds=Float32Array.from({length:N},()=>Math.floor(glyphSeed()*GLYPHS.length));
let glyphHash=2166136261;for(const id of glyphIds){glyphHash=Math.imul(glyphHash^id,16777619)>>>0}
const BASE=3.4,FOV=44;let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp01=x=>Math.max(0,Math.min(1,x));
// One steady forward camera; four varied visual transitions.
function cameraPose(t){
 const seq=Math.min(22,Math.floor(t/STEP)),part=t-seq*STEP,u=clamp01(part/STEP);
 const z=3.4-t*.00024, x=reduced?0:.055*Math.sin(t*.00024),y=reduced?0:.035*Math.sin(t*.00018);
 return{x,y,z,tx:x,ty:y,tz:z-4,seq,u};
}
try{if(true)throw new Error("Android Canvas profile");renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:false,premultipliedAlpha:true,powerPreference:'low-power'});}
catch(error){
 const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);canvas=replacement;
}
if(renderer){
 const vs=`
 precision highp float;
 attribute vec2 scenePos,nextPos;attribute vec4 sceneColor,nextColor;attribute float rnd,layer,glyphId,sceneFish,nextFish;
 uniform mat4 modelViewMatrix,projectionMatrix;
 uniform vec2 sceneSize,artCenter;uniform float clock,px,baseZ,morph,mode,twist,motionEnabled,sceneTravel,artMotion,nextMotion;uniform vec4 stage;varying vec3 col;varying float lum,cellId,screenSize,lighting;
 ${GLSL_DEFORM}
 void main(){
  float a=rnd*6.2831853;
  float t=morph;
  if(mode>2.5&&t>0.&&t<1.)t=smoothstep(0.,1.,clamp(t*1.35-clamp(scenePos.y+1.,0.,2.)*.175,0.,1.));
  vec2 p=mix(living(scenePos,artMotion,sceneFish),living(nextPos,nextMotion,nextFish),t);
  float arc=t<=0.||t>=1.?0.:sin(t*3.14159265);
  float choreography=mod(mode,4.);
  if(choreography<.5)p+=vec2(.045*sin(a),.04*cos(a))*arc;
  else if(choreography<1.5)p+=vec2(.08*sin(a),.12*cos(a))*arc;
  else if(choreography<2.5)p+=vec2((.17+.12*rnd)*arc,(.08*sin(a)+.05)*arc);
  else p+=vec2(.04*sin(a),-.08+.03*cos(a))*arc;

  // Slow, staggered streams converge toward the existing silhouette.
  // Position changes remain continuous for the whole ayah.
  float flow=clock*.34+a+length(p)*2.8;
  vec2 orbit=vec2(cos(flow),sin(flow));
  vec2 tangent=vec2(-p.y,p.x);
  float stagger=.48+.72*rnd;
  float fishWeight=mix(step(.5,sceneFish),step(.5,nextFish),t);
  p=p*stage.x+stage.yz+stage.w*stagger*(1.-.72*fishWeight)*(orbit+.45*tangent);
  p+=tangent*twist*.18;
  // Each id has a permanent depth; compensate baseline projection so the
  // vector illustration remains crisp at rest, while camera travel creates
  // physically projected parallax and flies past foreground points.
  vec2 center=p*sceneSize+artCenter;
  vec3 world=vec3(center*(baseZ-layer)/baseZ,layer);
  vec4 view=modelViewMatrix*vec4(world,1.);
  gl_Position=projectionMatrix*view;
  vec4 color=mix(sceneColor,nextColor,t);
  vec3 chroma=color.rgb/max(.3,max(color.r,max(color.g,color.b)));
  // Cool water and warm stone/copper retain their color even at dense edges.
  float warm=step(.5,artMotion)*(1.-step(1.5,artMotion))+step(2.5,artMotion);float warmNext=step(.5,nextMotion)*(1.-step(1.5,nextMotion))+step(2.5,nextMotion);
  vec3 tint=mix(vec3(.30,.84,1.),vec3(1.,.69,.36),mix(warm,warmNext,t));
  col=mix(chroma,tint,.32);
  // Spatial illumination only. Distant chambers sit in haze and grow
  // brighter as the forward camera approaches; there is no timed fade/rebirth.
  float rangeLight=1.-smoothstep(5.1,10.8,-view.z);
  lum=(.56+color.a*.44)*(.96+.04*sin(clock*1.5+a*9.))*rangeLight;
  float perspective=clamp((baseZ-layer)/max(.22,-view.z),.7,8.);
  screenSize=min(26.,(1.13+color.a*1.82)*(.85+rnd*.4)*perspective);
  gl_PointSize=screenSize*px;
  cellId=glyphId;
  // Lighting reacts continuously to layer and projected proximity, not scene cuts.
  lighting=.79+.16*clamp((layer+.96)/2.26,0.,1.)+.15*clamp((perspective-1.)/3.,0.,1.);
 }
 `;
 const fs=`
 precision mediump float;
 uniform sampler2D glyphAtlas;
 uniform vec2 glyphGrid,glyphTexel;
 varying vec3 col;varying float lum,cellId,screenSize,lighting;
 void main(){
  vec2 local=gl_PointCoord;
  vec2 tile=vec2(mod(cellId,glyphGrid.x),floor(cellId/glyphGrid.x));
  vec2 uv=(tile+local)/glyphGrid;
  float ink=texture2D(glyphAtlas,uv).a;
  // Four local neighbor taps are sufficient for luminous, legible glyph edges;
  // padded cells prevent leakage from neighboring glyphs.
  vec2 dx=vec2(glyphTexel.x*1.65,0.);
  vec2 dy=vec2(0.,glyphTexel.y*1.65);
  float nearInk=max(max(texture2D(glyphAtlas,uv+dx).a,texture2D(glyphAtlas,uv-dx).a),
                    max(texture2D(glyphAtlas,uv+dy).a,texture2D(glyphAtlas,uv-dy).a));
  float r=length(local-.5),dot=(1.-smoothstep(.10,.48,r))+.12*exp(-r*r*13.);
  // At tiny screen sizes a subtle aura preserves silhouettes. During a fly-in
  // the exact same ids reveal sharp individual letters instead of dots.
  float resolved=smoothstep(2.8,6.5,screenSize);
  float distant=dot*.91+ink*.19;
  float letter=ink*1.14+nearInk*.13+dot*.025;
  float alpha=mix(distant,letter,resolved)*lum;
  vec3 lit=mix(col*lighting,min(vec3(1.),col*1.10+.035),ink*.58);
  gl_FragColor=vec4(lit,alpha);
 }
 `;
 const atlas=new THREE.CanvasTexture(glyphImage);
 atlas.flipY=false;atlas.generateMipmaps=false;atlas.minFilter=THREE.LinearFilter;atlas.magFilter=THREE.LinearFilter;atlas.wrapS=atlas.wrapT=THREE.ClampToEdgeWrapping;atlas.needsUpdate=true;
 const world=new THREE.Scene(),camera=new THREE.PerspectiveCamera(FOV,1,.065,30);
 const basePosition=new THREE.BufferAttribute(new Float32Array(N*3),3),seedAttribute=new THREE.BufferAttribute(seeds,1),depthAttribute=new THREE.BufferAttribute(depths,1),glyphAttribute=new THREE.BufferAttribute(glyphIds,1);
 const uniforms={sceneSize:{value:new THREE.Vector2(1,1)},artCenter:{value:new THREE.Vector2(0,0)},clock:{value:0},px:{value:1},baseZ:{value:BASE},morph:{value:0},mode:{value:0},stage:{value:new THREE.Vector4(1,0,0,0)},twist:{value:0},motionEnabled:{value:1},sceneTravel:{value:0},artMotion:{value:0},nextMotion:{value:0},glyphAtlas:{value:atlas},glyphGrid:{value:new THREE.Vector2(COLS,ROWS)},glyphTexel:{value:new THREE.Vector2(1/glyphImage.width,1/glyphImage.height)}};
 const material=new THREE.RawShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms,transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneFactor,blendEquation:THREE.AddEquation});
 // One set of persistent glyph identifiers. Position correspondences and colors
 // for successive scenes are paired in spatial order; no particles respawn.
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',basePosition);geometry.setAttribute('rnd',seedAttribute);geometry.setAttribute('layer',depthAttribute);geometry.setAttribute('glyphId',glyphAttribute);
 let track=-1;
 function slot(){const b=new THREE.InterleavedBuffer(new Float32Array(N*6),6);b.setUsage(THREE.DynamicDrawUsage);const fish=new THREE.BufferAttribute(new Float32Array(N),1);fish.setUsage(THREE.DynamicDrawUsage);return {buf:b,pos:new THREE.InterleavedBufferAttribute(b,2,0),color:new THREE.InterleavedBufferAttribute(b,4,2),fish};}
 const aSlot=slot(),bSlot=slot();
 geometry.setAttribute('scenePos',aSlot.pos);geometry.setAttribute('sceneColor',aSlot.color);geometry.setAttribute('nextPos',bSlot.pos);geometry.setAttribute('nextColor',bSlot.color);geometry.setAttribute('sceneFish',aSlot.fish);geometry.setAttribute('nextFish',bSlot.fish);
 function fillSlot(slot,i){slot.buf.array.set(particles[i]);slot.fish.array.set(fishMask[i]);slot.buf.needsUpdate=true;slot.fish.needsUpdate=true}
 function pair(i){if(i===track)return;requestArt(i);track=i;fillSlot(aSlot,i);fillSlot(bSlot,Math.min(i+1,artScenes.length-1));}
 pair(0);const cloud=new THREE.Points(geometry,material);cloud.frustumCulled=false;world.add(cloud);
 renderer.setClearColor(0x000000,0);
 resize=()=>{
   const r=canvas.getBoundingClientRect(),px=Math.min(devicePixelRatio||1,2.25),w=Math.max(1,r.width),h=Math.max(1,r.height);
   renderer.setPixelRatio(px);renderer.setSize(w,h,false);
   camera.aspect=w/h;camera.updateProjectionMatrix();
   const halfY=BASE*Math.tan(THREE.MathUtils.degToRad(FOV/2)),halfX=halfY*camera.aspect,base=W/H;
   // Portrait art emphasizes the celestial silhouette; landscape keeps it visible.
   const sx=Math.min(halfX*.94,halfY*.80*base),sy=sx/base;
   uniforms.sceneSize.value.set(sx,sy);uniforms.artCenter.value.set(0,halfY*.075);uniforms.px.value=px;
 };
 render=(a,b,k,t,stage={scale:1,x:0,y:0,spread:0,twist:0},clockTime=t/1000,travel=0)=>{
  const p=cameraPose(clockTime*1000);camera.position.set(p.x,p.y,p.z);camera.lookAt(p.tx,p.ty,p.tz);camera.updateMatrixWorld();
  pair(b);uniforms.clock.value=reduced?0:clockTime;uniforms.morph.value=k;uniforms.mode.value=b;uniforms.stage.value.set(stage.scale,stage.x,stage.y,stage.spread);uniforms.twist.value=stage.twist;uniforms.motionEnabled.value=reduced?0:1;uniforms.sceneTravel.value=travel;uniforms.artMotion.value=artScenes[b].motion;uniforms.nextMotion.value=artScenes[Math.min(b+1,artScenes.length-1)].motion;
  const approach=cameraDepth(clockTime,!reduced);cloud.position.set(p.x*.8,p.y*.8,p.z-BASE+approach);
  renderer.render(world,camera);
  window.threeStoryInfo={revision:THREE.REVISION,renderer:renderer.isWebGLRenderer,points:renderer.info.render.points,calls:renderer.info.render.calls,count:N,totalPoints:N,perspective:camera.isPerspectiveCamera,camera:{x:camera.position.x,y:camera.position.y,z:camera.position.z,fov:camera.fov},transition:artScenes[b].label,glyphs:{atlas:atlas.isCanvasTexture,characters:GLYPHS.length,width:glyphImage.width,height:glyphImage.height,count:glyphAttribute.count,identity:glyphHash,textures:renderer.info.memory.textures}};

 };
}else{
 backend='canvas';const ctx=canvas.getContext('2d',{alpha:true});ctx.globalCompositeOperation='lighter';
 resize=()=>{const r=canvas.getBoundingClientRect(),px=Math.min(devicePixelRatio||1,1.25);canvas.width=Math.max(1,r.width*px);canvas.height=Math.max(1,r.height*px);ctx.globalCompositeOperation='lighter'};
 render=(a,b,k,t,stage={scale:1,x:0,y:0,spread:0,twist:0},clockTime=t/1000,travel=0)=>{requestArt(b);const pa=particles[b],pb=particles[Math.min(b+1,artScenes.length-1)],w=canvas.width,h=canvas.height,fit=Math.min(w/W,h/H)*1.12;ctx.clearRect(0,0,w,h);for(let i=0;i<N;i+=2){const z=i*6,q=ease(k),nextArt=Math.min(b+1,artScenes.length-1),ap=deformPoint(pa[z],pa[z+1],artScenes[b].motion,fishMask[b][i],clockTime,travel,!reduced),bp=deformPoint(pb[z],pb[z+1],artScenes[nextArt].motion,fishMask[nextArt][i],clockTime,travel,!reduced),x=ap[0]+(bp[0]-ap[0])*q,y=ap[1]+(bp[1]-ap[1])*q;const r=pa[z+2]+(pb[z+2]-pa[z+2])*q,g=pa[z+3]+(pb[z+3]-pa[z+3])*q,bb=pa[z+4]+(pb[z+4]-pa[z+4])*q,l=pa[z+5]+(pb[z+5]-pa[z+5])*q;ctx.globalAlpha=(.4+l*.6)*1;ctx.fillStyle=`rgb(${r*255|0},${g*255|0},${bb*255|0})`;const flow=clockTime*.34+seeds[i]*Math.PI*2+Math.hypot(x,y)*2.8,spread=stage.spread*(.48+.72*seeds[i])*(1-.72*((fishMask[b][i]>0?1:0)*(1-q)+(fishMask[nextArt][i]>0?1:0)*q));const xx=x*stage.scale+stage.x+spread*(Math.cos(flow)-.45*y)-y*stage.twist*.18,yy=y*stage.scale+stage.y+spread*(Math.sin(flow)+.45*x)+x*stage.twist*.18;const sx=w/2+xx*W*fit/2,sy=h*.47-yy*H*fit/2,size=1.4+l*1.3;
ctx.fillRect(sx,sy,size,size);
if(i>=ART){const id=glyphIds[i];ctx.globalAlpha=.4;ctx.drawImage(glyphImage,(id%COLS)*CELL,Math.floor(id/COLS)*CELL,CELL,CELL,sx-2,sy-2,5,5)}}ctx.globalAlpha=1};
}
const title=document.getElementById('caption-title'),caption=document.getElementById('caption'),verse=document.getElementById('verse'),playback=document.getElementById('playback'),sourceLabel=document.getElementById('translation-source'),captionWindow=document.getElementById('caption-window');
const embedded=window.parent!==window&&new URLSearchParams(location.search).get('sync')==='1';
let controlled=embedded,controlState=null,controlSignature='';
if(embedded)story.dataset.synchronized='true';
let time=reduced?1000:0,current=0,running=!embedded&&!reduced,last=null,raf=0,captionTimer=0;
function setCaption(i,instant=false){if(i===current&&!instant)return;current=i;clearTimeout(captionTimer);const apply=()=>{const s=scenes[i];story.style.setProperty('--accent',s.accent);title.textContent=s.title;caption.textContent=s.text;verse.textContent=s.v;captions.classList.remove('changing')};if(instant||reduced)apply();else{captions.classList.add('changing');captionTimer=setTimeout(apply,180)}}
// A single environment spans allied verses. Move only when the narrative changes;
// the next artwork develops in the last inter-ayah transition.
function visualAt(i,progress,cross=0){
 const {art,end}=scenes[i],next=scenes[Math.min(22,i+1)].art,u=clamp01(progress);
 if(cross>0){return{art:end,blend:next>end?cross:0,label:artScenes[end].label};}
 if(end===art)return{art,blend:0,label:artScenes[art].label};
 // The scene stays recognisable for most of each shot, then transforms
 // coherently. Long ayahs have multiple distinct compositions.
 const count=end-art+1,position=u*count,k=Math.min(count-1,Math.floor(position));
 if(k===count-1)return{art:end,blend:0,label:artScenes[end].label};
 const local=position-k,blend=ease((local-.52)/.48);
 return{art:art+k,blend,label:artScenes[art+k].label};
}
function draw(){if(controlled&&controlState){drawControlled();return;}const i=Math.min(22,Math.floor(time/STEP)),part=time-i*STEP,progress=clamp01(part/STEP),v=visualAt(i,progress,ease((progress-.85)/.15));const a=reduced?{art:scenes[i].art,blend:0}:v;render(0,a.art,a.blend,time,scenePose(i,progress,0,reduced),time/1000);setCaption(i);window.storyInfo={backend,count:N,scene:i,time,running,media:false,morph:a.blend,continuous:true,development:progress,visual:a.label,reduced};}
function sync(){if(controlled){const status=controlState?.phase,action=['loading','playing','holding','transitioning'].includes(status)?'Пауза':status==='ended'?'Повторить историю':'Продолжить чтение';canvas.setAttribute('aria-label',action+'. Коснитесь экрана или нажмите пробел.');playback.textContent=controlState?.message||action;return;}const ended=time>=DURATION;let text=reduced?'Следующая сцена':running?'Пауза':ended?'Повторить историю':'Продолжить историю';canvas.setAttribute('aria-label',text+'. Коснитесь экрана или нажмите пробел.');playback.textContent=reduced?'Уменьшение движения: переход к следующему неподвижному кадру по касанию.':running?'Воспроизведение':ended?'История завершилась. Коснитесь экрана, чтобы повторить.':'Пауза';}
function frame(ts){raf=0;if(!running||document.hidden){last=null;return}if(last!==null)time=Math.min(DURATION,time+Math.min(100,ts-last));last=ts;if(time>=DURATION){running=false;last=null;sync();draw();return}draw();raf=requestAnimationFrame(frame)}
function schedule(){cancelAnimationFrame(raf);raf=0;last=null;if(!controlled&&running&&!document.hidden)raf=requestAnimationFrame(frame)}
function toggle(){if(controlled){
 try{window.parent.KunMusaKhidrStoryAudio?.toggleFromFrame(window)}catch(_){}return;
 }if(reduced){const next=(Math.min(22,Math.floor(time/STEP))+1)%23;time=next*STEP+1000;setCaption(next,true);draw();sync();return}if(time>=DURATION){time=0;setCaption(0,true);running=true}else running=!running;sync();draw();schedule()}
function drawControlled(){
 const s=controlState,i=Math.max(0,Math.min(22,Number(s.index)||0));
 const elapsed=Math.max(0,Number(s.elapsed)||0),length=Math.max(11,Number(s.minReadSeconds)||11,s.mode==='recitation'&&Number(s.duration)||0);
 const progress=ayahProgress(s),cross=s.transitioning&&i<22,blend=cross?ease(Math.max(0,Math.min(1,Number(s.transition)||0))):0;
 // The current verse remains on-screen until its actual audio ends and
 // enough reading time has passed. Only then morph to the next scene;
 // the next verse cannot begin before this inter-ayah transition ends.
 time=i*STEP+(cross?(.9+.1*blend):.9*progress)*STEP;running=!!s.running;
 const stage=scenePose(i,progress,cross?blend:0,reduced),v=visualAt(i,progress,cross?blend:0);
 // Monotonic story clock supplies camera motion; local scale and drift
 // choreograph each celestial object. All clocks freeze on pause.
 const flowClock=Number.isFinite(s.motionTime)?s.motionTime:(i+(cross?.9+.1*blend:.9*progress))*STEP/1000;
 const a=reduced?{art:scenes[i].art,blend:0,label:artScenes[scenes[i].art].label}:v;
 render(Math.max(0,a.art-1),a.art,a.blend,time,stage,flowClock,progress);
 // No fade-to-black or abrupt opacity reset between the two ayahs.
 // The same water and the same persistent points keep moving across silence.
 canvas.style.opacity='1';
 
 const signature=[i,s.translationStatus,s.translation,s.translator].join('|');
 if(signature!==controlSignature){controlSignature=signature;setCaption(i,true);caption.textContent=s.translation||'';
  sourceLabel.textContent=s.translation?('Перевод: '+s.translator):s.translationStatus==='error'?'Точный перевод недоступен':'Перевод загружается';
  captionWindow.scrollTop=0;
 }
 // Credits-like rolling lines: three lines at a time, first and last
 // lines get their own reading hold. Movement uses the same scene clock;
 // pausing the recitation also freezes this offset. The exact text stays
 // in the DOM and reduced-motion readers can freely scroll a static text.
 const overflow=Math.max(0,captionWindow.scrollHeight-captionWindow.clientHeight);
 if(reduced){captionWindow.tabIndex=0;captionWindow.dataset.overflow='none';}
 else{
  captionWindow.removeAttribute('tabindex');
  const firstHold=Math.min(2.5,length*.18),lastHold=Math.min(2.5,length*.18),travel=Math.max(.5,length-firstHold-lastHold);
  const fraction=cross||s.phase==='ended'?1:clamp01((elapsed-firstHold)/travel);
  captionWindow.scrollTop=overflow*fraction;
  captionWindow.dataset.overflow=overflow<2?'none':fraction<=.005?'top':fraction>=.995?'bottom':'middle';
 }
 window.storyInfo={backend,count:N,scene:i,time,running,media:s.mode==='recitation',audioPhase:s.phase,ayah:s.ayah,development:progress,stage,motionClock:flowClock,tailTime:s.tailTime,position:s.position,duration:s.duration,translationStatus:s.translationStatus,subtitle:{offset:captionWindow.scrollTop,overflow,visibleHeight:captionWindow.clientHeight},morph:blend,continuous:true,forward:true,transition:a.label,visual:a.label,visualArt:a.art,visualBlend:a.blend,reduced};
}
window.KunMusaKhidrStoryTimeline=Object.freeze({
 update(s){if(!s||!Number.isInteger(s.index)||s.index<0||s.index>22||s.ayah!==60+s.index||!['recitation','silent'].includes(s.mode))return false;
  controlled=true;story.dataset.synchronized='true';controlState=s;schedule();draw();sync();return true;},
});
story.addEventListener('click',e=>{if(controlled&&e.target.closest?.('section.captions'))return;toggle()});

canvas.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();toggle()}});
document.addEventListener('visibilitychange',schedule);window.addEventListener('resize',()=>{resize();draw()});
const motion=matchMedia('(prefers-reduced-motion: reduce)');motion.addEventListener?.('change',e=>{reduced=e.matches;if(reduced&&!controlled){running=false;time=Math.min(22,Math.floor(time/STEP))*STEP+1000}sync();draw();schedule()});
resize();setCaption(0,true);if(embedded)sourceLabel.textContent='Перевод загружается';sync();draw();prepInfo.firstFrameMs=performance.now()-initTime;prepInfo.firstFramePrepared=particles.length;prepInfo.firstFrameTypedBytes=prepInfo.typedBytes;schedule();if(embedded)try{window.parent.KunMusaKhidrStoryAudio?.readyFromFrame(window)}catch(_){}
})();
