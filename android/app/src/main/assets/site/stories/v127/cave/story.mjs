import * as THREE from '../../v124/ibrahim/vendor/three.module.min.mjs';
import {scenePose,ayahProgress} from './scene-motion.mjs';
import {deformPoint,cameraDepth,GLSL_DEFORM} from './living-motion.mjs';
'use strict';
(()=>{
const initTime=performance.now();
const W=480,H=560,N=12000,ART=11750,STEP=11000,MORPH=2800,DURATION=STEP*18;
let canvas=document.getElementById('canvas');const story=document.getElementById('story'),captions=document.getElementById('captions');
const scenes=[
 ['Знамения пещеры',0,1],['Убежище',2,3],['Долгий сон',4,5],['Пробуждение',6,7],['Вера юношей',8,8],['Небеса и земля',9,10],['Ясный довод',11,11],['Укрытие',12,13],['Солнце над пещерой',14,17],['Собака у входа',18,19],['Серебряные монеты',20,23],['Осторожность',24,24],['Знамение для людей',25,26],['Число известно Аллаху',27,28],['О завтрашнем дне',29,29],['Если пожелает Аллах',30,30],['Много лет',31,32],['Сокровенное небес и земли',33,34]
].map(([title,art,end],i)=>({v:'18:'+(9+i),title,text:'',art,end,accent:i<5?'#b6dce9':i<10?'#f3d09a':'#d4e5cf'}));
const scratch=document.createElement('canvas');scratch.width=W;scratch.height=H;
const c=scratch.getContext('2d',{willReadFrequently:true});
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296}}
function path(d,fill,stroke,width=1){const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.lineJoin='round';c.lineCap='round';c.stroke(p)}}
function grad(x,y,x2,y2,colors){const g=c.createLinearGradient(x,y,x2,y2);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function circle(x,y,r,fill,stroke,width=1){c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function ellipse(x,y,rx,ry,fill,stroke,width=1){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
const artScenes=[
 ['distant','Дальний вид пещеры',1],['stone','Каменистый склон',1],['route','Путь к укрытию',1],['entrance','Вход в пещеру',3],
 ['chamber','В глубине пещеры',3],['night','Тишина долгой ночи',2],['firstLight','Свет у входа',3],['floor','Свет на камне',3],
 ['valley','Долина',1],['stars','Ночное небо',2],['earth','Земля и горы',1],['plaza','Безлюдная площадь',3],
 ['returnRoute','Путь к убежищу',1],['shelter','Укрытие в скале',3],['dawnRight','Солнце на восходе справа',0],['sunMotion','Путь солнца',0],['sunsetLeft','Солнце на закате слева',0],['insideLight','Середина пещеры в тени',3],
 ['dog','Собака у входа',3],['paws','Вытянутые лапы',3],
 ['waking','Свет нового дня',3],['coins','Серебряные монеты',3],['city','Путь в город',1],['food','Еда в городе',3],
 ['alley','Тихая улица',3],['caveKnown','Пещера становится известной',1],['plan','Предложение о строении',3],
 ['question','Пещера и неизвестное число',3],['nightSky','Сокровенное',2],['tomorrow','Горизонт завтрашнего дня',0],['litPath','Путь среди гор',1],
 ['years','Чередование времён',2],['centuries','Движение небесных светил',2],['universe','Небеса',2],['final','Земной горизонт',1]
].map(([kind,label,motion])=>({kind,label,motion,palette:motion===2?['#263962','#758bc5','#d0e7fd']:motion===0?['#a16842','#dfac70','#fff0ad']:motion===3?['#5b5749','#c0a682','#e8d3ad']:['#325662','#789a91','#d7d9ae']}));
function radial(x,y,rx,stops){const g=c.createRadialGradient(x,y,0,x,y,rx);for(const [f,v]of stops)g.addColorStop(f,v);return g}
function sky(r,mode='cool'){
 let p=mode==='warm'?['#735347','#443b52','#0b1d30']:mode==='night'?['#24375a','#17223b','#060d18']:['#466f7f','#234657','#071625'];
 c.fillStyle=radial(235,150,345,[[0,p[0]],[.50,p[1]],[1,p[2]]]);c.fillRect(0,0,W,H);
 for(let j=0;j<(mode==='night'?185:60);j++){let x=r()*W,y=r()*275;c.globalAlpha=.16+r()*.5;circle(x,y,.45+r()*1.5,mode==='warm'?'#f4ddb1':'#d1e8f4')}c.globalAlpha=1;
}
function rock(r,d,x,y,w,h,light='#d1c6a2',dark='#293f52'){
 path(d,grad(x,y,x+w,y+h,[light,'#6a7b75',dark]),'#a8b7ab',2);
 c.save();c.clip(new Path2D(d));
 for(let j=0;j<90;j++){let a=x+r()*w,b=y+r()*h;c.globalAlpha=.19+r()*.35;path(`M${a} ${b}l${7+r()*28} ${-4+r()*17}`,null,j%4?'#83968d':'#e3ceaa',.9+r()*.7)}
 c.restore();c.globalAlpha=1;
}
function hills(r,mode='warm'){
 sky(r,mode);
 for(let k=0;k<4;k++){
 let y=148+k*69,d=`M0 ${y}`;
 for(let x=0;x<=480;x+=110)d+=`L${x+48} ${y-32-r()*65} L${Math.min(480,x+110)} ${y+12+r()*22}`;
 d+='L480 560 0 560Z';
 path(d,grad(0,y-90,0,550,[mode==='night'?'#8497bf':'#bcaa87','#597780','#16303c']),'#a2b3a5',1.8);
 }
}
// A symbolic entrance of irregular stone: no claim about the actual cave.
const ARCH='M92 482L94 288 110 236 126 197 164 161 207 140 255 130 299 145 336 177 358 227 375 280 379 482Z';
function caveArch(r,variant='outer'){
 const night=variant==='night',warm=variant==='warm';
 if(variant==='outer'||variant==='warm'||night)hills(r,night?'night':warm?'warm':'cool');
 else if(variant!=='plain'){c.fillStyle='#0c1926';c.fillRect(0,0,W,H);}
 const rim='M0 560L0 244 21 183 49 136 89 99 134 72 188 52 236 42 307 57 354 88 402 138 445 205 480 260 480 560Z';
 rock(r,rim,0,42,480,518,warm?'#d1b785':'#a0b7ad','#203746');
 path('M57 504L60 278 77 219 101 170 137 138 190 112 248 101 303 116 345 148 383 196 407 257 422 504',null,warm?'#e4d1aa':'#b5ced0',2.4);
 path(ARCH,grad(0,130,0,482,['#182936','#081523','#05101d']),'#a1a99a',2.2);
 for(let j=0;j<14;j++){let x=j<7?10+r()*85:380+r()*95,y=167+r()*292;path(`M${x} ${y}l${13+r()*18} ${10+r()*28}`,null,'#b4c1ab',1.6)}
 path('M0 482Q128 467 242 487Q345 472 480 484L480 560 0 560Z',grad(0,474,0,560,['#a89d7d','#655d4d','#273d45']),'#d0c3a0',1.4);
}
function distant(r,known=false){
 hills(r,'cool');
 c.save();c.translate(108,192);c.scale(.54,.54);caveArch(r,'plain');c.restore();
 path('M-25 560Q155 519 191 462T242 412',null,'#d7c7a2',14);
 if(known){for(let j=0;j<6;j++)path(`M33 ${484+j*11}Q110 ${467+j*11} 182 ${478+j*10}`,null,'#a4bdac',1.4)}
}
function stoneClose(r){
 sky(r,'cool');
 rock(r,'M0 5L316 0 370 47 332 129 397 206 349 271 426 344 392 418 480 490 480 560 0 560Z',0,0,480,560,'#567d8a','#203446');
 for(let k=0;k<11;k++)path(`M0 ${36+k*46}Q146 ${15+k*49} ${315+k*6} ${58+k*44}`,null,k%2?'#8aaba4':'#c2cbb2',2);
}
function route(r,reverse=false,lit=false){
 hills(r,lit?'warm':'cool');
 let d=reverse?'M-10 560C81 496 364 514 301 428S127 402 190 346 367 289 325 224':'M45 560C216 511 144 439 249 386S395 306 313 228';
 path(d,null,'#5b5645',24);path(d,null,lit?'#eedba8':'#d3cdab',12);path(d,null,'#f5e7be',1.8);
}
function chamber(r,variant='dark'){
 sky(r,'night');
 const left='M0 0L138 0 159 84 121 145 144 218 101 286 123 380 160 560 0 560Z';
 const right='M480 0L345 0 314 75 361 146 329 232 379 320 351 402 311 560 480 560Z';
 rock(r,left,0,0,160,560,'#718f91','#182e46');rock(r,right,310,0,170,560,'#718f91','#182e46');
 path('M0 0L480 0 480 84 390 121 332 105 283 134 207 117 148 132 80 106 0 91Z',grad(0,0,0,135,['#516f7a','#253e51','#122337']),'#98b2b4',2);
 path('M126 438Q239 402 359 441L480 560 0 560Z',grad(0,426,0,560,['#788b83','#39525a','#1c3244']),'#b2c2ad',2);
 if(variant==='light'||variant==='waking'){
  path('M206 110Q238 77 271 111L282 271 194 271Z',grad(200,100,275,270,['#e8c994','#98b6b4','#395a67']),'#d6ddc1',1.8);
  c.globalAlpha=.48;path('M207 115L270 115 380 511 116 511Z',grad(220,110,220,511,['#f6dda0','#9cbfb2','#273f4a']));c.globalAlpha=1;
 }
 if(variant==='dark'){for(let j=0;j<62;j++)circle(169+r()*144,165+r()*255,.4+r()*1.4,'#a2bcce')}
}
function floorLight(r){
 c.fillStyle=radial(239,280,360,[[0,'#506c70'],[.47,'#253f51'],[1,'#0b1727']]);c.fillRect(0,0,W,H);
 path('M67 0L139 0 235 348 180 399 75 342Z',grad(100,0,180,399,['#ead5a9','#9eb9ae','#3c5a62']));
 path('M480 45L401 7 367 180 418 302 386 448 480 560Z',grad(400,0,480,560,['#88999a','#45616b','#182c40']),'#b5c2b9',2);
 for(let j=0;j<190;j++){let x=r()*W,y=297+r()*263;ellipse(x,y,2+r()*13,.8+r()*4,grad(x,y,x+12,y+4,['#b1b8a7','#59746d','#303e45']),'#b6bdad',.8)}
}
function starscape(r,variant='stars'){
 sky(r,'night');
 for(let j=0;j<230;j++){let x=r()*W,y=r()*H,sz=.45+r()*1.9;circle(x,y,sz,'#c9e6f5');if(j%22===0){path(`M${x-4} ${y}h8M${x} ${y-4}v8`,null,'#a7cfe9',1);}}
 if(variant==='night'){
  circle(325,152,45,'#d6e5e2');circle(344,140,45,'#14283d');
  path('M308 108Q267 144 302 183Q330 206 361 189',null,'#f4e3a9',2.1);
  path('M0 419L86 329 148 381 235 309 291 374 367 312 480 400 480 560 0 560Z',grad(0,300,0,560,['#75918d','#2f4d5a','#172b3a']),'#96b7ba',1.8);
 }else if(variant==='galaxy'){
  for(let j=0;j<4200;j++){const a=r()*6.8+(j%2)*Math.PI,d=14+(a-(j%2)*Math.PI)*31,z=(r()-.5)*(7+d*.24),x=240+Math.cos(a)*d*.89-Math.sin(a)*d*.28+z,y=260+Math.cos(a)*d*.32+Math.sin(a)*d*.52;c.globalAlpha=.14+r()*.52;circle(x,y,.35+r()*1.35,j%3?'#b2d8ea':'#e8d4a0')}c.globalAlpha=1;
 }
}
function earth(r){
 sky(r,'cool');
 path('M0 290Q120 222 240 290Q362 345 480 267L480 560 0 560Z',grad(0,260,0,560,['#9ba981','#567c6c','#1d3d46']),'#bdd0a9',2);
 for(let k=0;k<5;k++)path(`M0 ${325+k*42}Q110 ${278+k*43} 240 ${334+k*42}T480 ${309+k*42}`,null,'#b1c8b0',1.8);
 for(let j=0;j<230;j++){let x=r()*W,y=326+r()*225;circle(x,y,.5+r()*1.6,'#a2c39f')}
}
function plaza(r,alley=false){
 sky(r,'warm');const blocks=alley?[[0,84,156,380],[328,108,152,356],[156,219,172,111]]:[[24,215,100,150],[135,201,105,159],[254,211,97,145],[362,228,90,137]];
 for(const [x,y,w,h] of blocks){
 path(`M${x} ${y}h${w}v${h}h-${w}Z`,grad(x,y,x+w,y+h,['#c9aa83','#88765f','#433e42']),'#dbc39d',2.2);
 for(let yy=y+17;yy<y+h;yy+=19)for(let xx=x+5;xx<x+w-4;xx+=25){c.globalAlpha=.55;path(`M${xx} ${yy}h${Math.min(23,x+w-xx)}`,null,'#d8ba91',1)}c.globalAlpha=1;
 }
 const floor=alley?'M145 358L240 272 338 358 480 560 0 560Z':'M0 365L480 365 480 560 0 560Z';
 path(floor,grad(0,348,0,560,['#c6b28a','#8e7b5d','#514d46']),'#c5b495',2);
 if(!alley)for(let j=0;j<12;j++)path(`M${j*43} 560L${140+j*16} 366`,null,'#b8a783',1.1);
}
function sunDisc(x,y,r,mode){
 const g=radial(x,y,r*1.7,[[0,'#fff2b3'],[.25,'#f7d374'],[.55,'#ac6446'],[1,'#252840']]);circle(x,y,r*1.7,g);circle(x,y,r,grad(x-r,y-r,x+r,y+r,['#fff4bf','#e9a856','#9f4b39']),'#f8df9c',2.6);
 for(let j=0;j<42;j++){let a=j*Math.PI/21,d=r*1.1;path(`M${x+Math.cos(a)*d} ${y+Math.sin(a)*d}L${x+Math.cos(a)*(d+7+j%5*2)} ${y+Math.sin(a)*(d+7+j%5*2)}`,null,'#d69d64',1.15);}
}
function solarCave(r,side){
 hills(r,'warm');
 c.save();c.translate(94,206);c.scale(.62,.60);caveArch(r,'plain');c.restore();
 // From the viewer's orientation at the entrance, right at sunrise, left at sunset.
 let x=side==='right'?377:side==='left'?103:242,y=side==='high'?121:173;
 sunDisc(x,y,37,side);
 if(side==='right'||side==='left'){let sign=side==='right'?1:-1;c.globalAlpha=.25;path(`M${x-6} ${y+21}L${x+7} ${y+21} ${x+sign*104} 518 ${x+sign*22} 518Z`,grad(x,y,x,518,['#f1cb80','#9b7c63','#2a4150']));c.globalAlpha=1}
}
const DOG='M108 315Q121 281 146 269L154 237 176 211 187 239 212 249Q228 245 245 258L291 288Q325 296 352 277Q363 255 382 262Q394 270 382 288Q367 311 334 325Q294 345 239 337L225 351 174 351 168 342 118 352 83 349 81 339 104 326Z';
function dogView(r,close=false){
 caveArch(r,'plain');
 c.save();if(close){c.translate(-43,-9);c.scale(1.18,1.18)}
 path(DOG,grad(80,230,380,352,['#dfc99e','#a89068','#584e48']),'#e1cca0',2.5);
 path('M150 274Q169 263 190 275L225 322 172 342 101 342M223 319Q270 310 304 329M111 315L84 338 83 349 118 352',null,'#e3cea2',2.1);
 path('M155 237L166 250 178 234M186 242Q203 251 214 267',null,'#604e40',1.5);
 for(let j=0;j<95;j++){let x=88+r()*290,y=225+r()*124;if(c.isPointInPath(new Path2D(DOG),x,y))circle(x,y,.55+r()*1.2,'#d8c6a2')}
 c.restore();
}
const PAWS='M130 182Q155 157 186 177L211 360Q221 383 196 401L133 405Q111 403 113 383L133 351Z M278 171Q305 158 329 184L347 352Q367 374 350 395L287 400Q259 400 258 380L275 348Z';
function pawsClose(r){
 c.fillStyle=radial(235,272,340,[[0,'#4e625d'],[.46,'#30434c'],[1,'#0c1a28']]);c.fillRect(0,0,W,H);
 rock(r,'M0 0L115 0 157 102 126 237 95 351 133 560 0 560Z',0,0,157,560,'#a5afa0','#243f4b');
 rock(r,'M480 0L377 0 339 110 360 236 390 362 348 560 480 560Z',339,0,141,560,'#a5afa0','#243f4b');
 path('M82 372Q240 341 402 372L480 560 0 560Z',grad(0,355,0,560,['#a89b7b','#626153','#263b43']),'#c1b695',2);
 // Low frontal view of a resting animal, with the head and ears
 // visible above the stretched forelegs to keep the silhouette readable.
 const body='M102 222Q111 166 171 145L175 97 208 132Q239 118 272 132L305 95 310 145Q373 167 380 223Q345 269 310 268L171 268Q124 259 102 222Z';
 path(body,grad(100,103,380,270,['#e2cb9e','#ad9872','#61564b']),'#e2cda5',2.8);
 path('M201 171Q240 158 279 171L270 206Q240 219 210 206Z',grad(200,165,280,213,['#ad9878','#6b5b4b','#453f3b']),'#d0bb92',1.7);
 path(PAWS,grad(0,170,0,405,['#b59d7b','#d8c49d','#7c6954']),'#e1cba5',2.4);
 for(let j=0;j<90;j++){let x=110+r()*248,y=176+r()*222;if(c.isPointInPath(new Path2D(PAWS),x,y))circle(x,y,.5+r()*1.3,'#e1d0aa')}
 for(let j=0;j<3;j++){path(`M${137+j*18} 381v16M${279+j*18} 376v17`,null,'#77624e',1.8);}
}
function coin(r,x,y,size,tilt=1){
 c.save();c.translate(x,y);c.scale(1,tilt);circle(0,0,size,grad(-size,-size,size,size,['#eff6ef','#a3bac1','#637983']),'#f0e9ce',2.8);
 circle(0,0,size*.76,null,'#b6ced0',2);
 for(let j=0;j<36;j++){let a=j*Math.PI/18;path(`M${Math.cos(a)*size*.84} ${Math.sin(a)*size*.84}l${Math.cos(a)*size*.08} ${Math.sin(a)*size*.08}`,null,'#f6edd2',1.5)}
 for(let j=0;j<55;j++){let a=r()*6.28,n=r()*size*.66;circle(Math.cos(a)*n,Math.sin(a)*n,.6+r()*1.2,'#d1dad8')}
 c.restore();
}
function coins(r){c.fillStyle=radial(235,300,340,[[0,'#53666a'],[.56,'#243b4b'],[1,'#071323']]);c.fillRect(0,0,W,H);coin(r,250,231,96,.86);coin(r,148,355,72,.72);coin(r,312,358,67,.62);}
function city(r){hills(r,'warm');for(let j=0;j<7;j++){let x=20+j*64,y=245-r()*63,h=100+(j%3)*16;path(`M${x} ${y}h52v${h}h-52Z`,grad(x,y,x+52,y+h,['#d5bb94','#9b8064','#554d42']),'#e2cb9e',1.9);for(let k=0;k<3;k++)path(`M${x+11} ${y+20+k*24}h29`,null,'#e4bc90',1.2)}
 path('M0 560Q186 497 244 358',null,'#e0cba0',16);}
function food(r){
 plaza(r,false);
 // Food is mentioned; generic bowls of produce, no particular historical dish.
 for(let k=0;k<3;k++){let x=99+k*140,y=302+(k%2)*45;
 ellipse(x,y,60,24,grad(x-60,y-24,x+60,y+24,['#c6b29a','#826d56','#4a4540']),'#e2c89b',2.2);
 path(`M${x-60} ${y}Q${x} ${y+72} ${x+60} ${y}`,grad(x,y,x,y+72,['#c5aa83','#745f4d','#433d3a']),'#d6ba96',2);
 for(let j=0;j<80;j++){let a=r()*6.28,n=Math.sqrt(r());circle(x+Math.cos(a)*n*49,y-7+Math.sin(a)*n*18,1.5+r()*3.5,k===1?'#bdc999':'#e4c08d')}
 }
}
function plan(r){
 caveArch(r,'plain');
 // Architectural outline is a visual symbol of a *proposal*, not an
 // assertion that this structure was in fact built.
 c.globalAlpha=.88;path('M90 446L90 232 390 232 390 446M90 232L240 128 390 232M144 446L144 270 336 270 336 446M194 446V345Q240 285 286 345V446M102 446H378',null,'#e4d4a7',3.3);
 for(let k=0;k<7;k++)path(`M${100+k*45} 241V449`,null,'#8ba69f',.9);c.globalAlpha=1;
}
function years(r,variant='years'){
 sky(r,'night');
 c.save();c.translate(124,239);c.scale(.48,.48);caveArch(r,'plain');c.restore();
 for(let k=0;k<8;k++){let rx=93+k*19,ry=61+k*17;ellipse(240,231,rx,ry,null,k%2?'#6c9fb9':'#b4cbd7',1.5);}
 for(let k=0;k<5;k++){let a=k*1.12+.6,rx=130+k*16,ry=85+k*12;circle(240+Math.cos(a)*rx,231+Math.sin(a)*ry,variant==='centuries'?4+k*1.4:3+k,'#e7d6a4');}
 if(variant==='centuries'){for(let j=0;j<135;j++){let a=r()*6.28,rx=105+r()*95;circle(240+Math.cos(a)*rx,231+Math.sin(a)*rx*.76,.6+r()*1.2,'#c1d9e7')}}
}
function horizon(r){
 c.fillStyle=radial(240,248,330,[[0,'#c3ab84'],[.27,'#867b67'],[.60,'#4e6770'],[1,'#0a1a2a']]);c.fillRect(0,0,W,H);
 for(let k=0;k<5;k++){let y=278+k*49;path(`M0 ${y}L65 ${y-42} 121 ${y-12} 201 ${y-55} 263 ${y-15} 355 ${y-40} 480 ${y+4}L480 560 0 560Z`,grad(0,y-50,0,560,['#9eac9d','#4b686b','#192f39']),'#bac5ad',1.8);}
 for(let k=0;k<5;k++)path(`M30 ${188+k*17}Q236 ${171+k*17} 450 ${183+k*17}`,null,'#e6dcb4',1.2);
}
function drawScene(idx){
 const p=artScenes[idx].palette,r=rng(9817+idx*78),kind=artScenes[idx].kind;
 c.fillStyle='#000';c.fillRect(0,0,W,H);
 switch(kind){
 case 'distant':distant(r);break;case 'stone':stoneClose(r);break;case 'route':route(r);break;case 'entrance':caveArch(r,'outer');break;
 case 'chamber':chamber(r);break;case 'night':starscape(r,'night');break;case 'firstLight':chamber(r,'light');break;case 'floor':floorLight(r);break;
 case 'valley':hills(r,'cool');break;case 'stars':starscape(r);break;case 'earth':earth(r);break;case 'plaza':plaza(r);break;
 case 'returnRoute':route(r,true);break;case 'shelter':caveArch(r,'warm');break;case 'dawnRight':solarCave(r,'right');break;case 'sunMotion':solarCave(r,'high');break;case 'sunsetLeft':solarCave(r,'left');break;case 'insideLight':chamber(r,'dark');break;
 case 'dog':dogView(r);break;case 'paws':pawsClose(r);break;case 'waking':chamber(r,'waking');break;case 'coins':coins(r);break;case 'city':city(r);break;case 'food':food(r);break;
 case 'alley':plaza(r,true);break;case 'caveKnown':distant(r,true);break;case 'plan':plan(r);break;case 'question':caveArch(r,'night');break;case 'nightSky':starscape(r,'galaxy');break;
 case 'tomorrow':horizon(r);break;case 'litPath':route(r,false,true);break;case 'years':years(r);break;case 'centuries':years(r,'centuries');break;case 'universe':starscape(r,'galaxy');break;case 'final':horizon(r);break;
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
const livingStats={dogPoints:0,coinPoints:0,artworks:artScenes.length};window.livingMotionInfo=livingStats;window.storyMotion=movement;
const prepInfo={prepared:0,total:artScenes.length,typedBytes:0,peakSinglePrepMs:0,firstFrameMs:null,firstFramePrepared:null,firstFrameTypedBytes:null};
window.cavePrepInfo=prepInfo;
function prepareOne(){
 const start=performance.now(),art=particles.length;if(art>=artScenes.length)return;
 let data=drawScene(art);if(art>0)data=matchParticleIds(particles[art-1],data);
 const parts=new Float32Array(N),kind=artScenes[art].kind;
 const dog=kind==='dog'?new Path2D(DOG):kind==='paws'?new Path2D(PAWS+' M102 222Q111 166 171 145L175 97 208 132Q239 118 272 132L305 95 310 145Q373 167 380 223Q345 269 310 268L171 268Q124 259 102 222Z'):null;
 let dogPoints=0,coinPoints=0;
 for(let i=0;i<ART;i++){const x=(data[i*6]+1)*W/2,y=(1-data[i*6+1])*H/2;
  if(dog&&c.isPointInPath(dog,x,y)){parts[i]=1;dogPoints++;}
  else if(kind==='coins'){parts[i]=2;coinPoints++;}
  else if(artScenes[art].motion===3)parts[i]=3;
 }
 if(art===18)livingStats.dogPoints=dogPoints;if(art===21)livingStats.coinPoints=coinPoints;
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
 const seq=Math.min(17,Math.floor(t/STEP)),part=t-seq*STEP,u=clamp01(part/STEP);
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
  float warm=1.-step(.5,artMotion)+step(2.5,artMotion);float warmNext=1.-step(.5,nextMotion)+step(2.5,nextMotion);
  vec3 tintA=mix(vec3(.30,.84,1.),vec3(1.,.69,.36),warm),tintB=mix(vec3(.30,.84,1.),vec3(1.,.69,.36),warmNext);
  if(abs(mode-21.)<.1)tintA=vec3(.75,.87,.94);
  if(abs(mode+1.-21.)<.1)tintB=vec3(.75,.87,.94);
  vec3 tint=mix(tintA,tintB,t);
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
 const {art,end}=scenes[i],next=scenes[Math.min(17,i+1)].art,u=clamp01(progress);
 if(cross>0){return{art:end,blend:next>end?cross:0,label:artScenes[end].label};}
 if(end===art)return{art,blend:0,label:artScenes[art].label};
 // The scene stays recognisable for most of each shot, then transforms
 // coherently. Long ayahs have multiple distinct compositions.
 const count=end-art+1,position=u*count,k=Math.min(count-1,Math.floor(position));
 if(k===count-1)return{art:end,blend:0,label:artScenes[end].label};
 const local=position-k,blend=ease((local-.52)/.48);
 return{art:art+k,blend,label:artScenes[art+k].label};
}
function draw(){if(controlled&&controlState){drawControlled();return;}const i=Math.min(17,Math.floor(time/STEP)),part=time-i*STEP,progress=clamp01(part/STEP),v=visualAt(i,progress,ease((progress-.85)/.15));const a=reduced?{art:scenes[i].art,blend:0}:v;render(0,a.art,a.blend,time,scenePose(i,progress,0,reduced),time/1000);setCaption(i);window.storyInfo={backend,count:N,scene:i,time,running,media:false,morph:a.blend,continuous:true,development:progress,visual:a.label,reduced};}
function sync(){if(controlled){const status=controlState?.phase,action=['loading','playing','holding','transitioning'].includes(status)?'Пауза':status==='ended'?'Повторить историю':'Продолжить чтение';canvas.setAttribute('aria-label',action+'. Коснитесь экрана или нажмите пробел.');playback.textContent=controlState?.message||action;return;}const ended=time>=DURATION;let text=reduced?'Следующая сцена':running?'Пауза':ended?'Повторить историю':'Продолжить историю';canvas.setAttribute('aria-label',text+'. Коснитесь экрана или нажмите пробел.');playback.textContent=reduced?'Уменьшение движения: переход к следующему неподвижному кадру по касанию.':running?'Воспроизведение':ended?'История завершилась. Коснитесь экрана, чтобы повторить.':'Пауза';}
function frame(ts){raf=0;if(!running||document.hidden){last=null;return}if(last!==null)time=Math.min(DURATION,time+Math.min(100,ts-last));last=ts;if(time>=DURATION){running=false;last=null;sync();draw();return}draw();raf=requestAnimationFrame(frame)}
function schedule(){cancelAnimationFrame(raf);raf=0;last=null;if(!controlled&&running&&!document.hidden)raf=requestAnimationFrame(frame)}
function toggle(){if(controlled){
 try{window.parent.KunCaveStoryAudio?.toggleFromFrame(window)}catch(_){}return;
 }if(reduced){const next=(Math.min(17,Math.floor(time/STEP))+1)%18;time=next*STEP+1000;setCaption(next,true);draw();sync();return}if(time>=DURATION){time=0;setCaption(0,true);running=true}else running=!running;sync();draw();schedule()}
function drawControlled(){
 const s=controlState,i=Math.max(0,Math.min(17,Number(s.index)||0));
 const elapsed=Math.max(0,Number(s.elapsed)||0),length=Math.max(11,Number(s.minReadSeconds)||11,s.mode==='recitation'&&Number(s.duration)||0);
 const progress=ayahProgress(s),cross=s.transitioning&&i<17,blend=cross?ease(Math.max(0,Math.min(1,Number(s.transition)||0))):0;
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
window.KunCaveStoryTimeline=Object.freeze({
 update(s){if(!s||!Number.isInteger(s.index)||s.index<0||s.index>17||s.ayah!==9+s.index||!['recitation','silent'].includes(s.mode))return false;
  controlled=true;story.dataset.synchronized='true';controlState=s;schedule();draw();sync();return true;},
});
story.addEventListener('click',e=>{if(controlled&&e.target.closest?.('section.captions'))return;toggle()});

canvas.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();toggle()}});
document.addEventListener('visibilitychange',schedule);window.addEventListener('resize',()=>{resize();draw()});
const motion=matchMedia('(prefers-reduced-motion: reduce)');motion.addEventListener?.('change',e=>{reduced=e.matches;if(reduced&&!controlled){running=false;time=Math.min(17,Math.floor(time/STEP))*STEP+1000}sync();draw();schedule()});
resize();setCaption(0,true);if(embedded)sourceLabel.textContent='Перевод загружается';sync();draw();prepInfo.firstFrameMs=performance.now()-initTime;prepInfo.firstFramePrepared=particles.length;prepInfo.firstFrameTypedBytes=prepInfo.typedBytes;schedule();if(embedded)try{window.parent.KunCaveStoryAudio?.readyFromFrame(window)}catch(_){}
})();
