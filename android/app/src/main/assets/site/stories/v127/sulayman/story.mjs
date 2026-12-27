import * as THREE from '../../v124/ibrahim/vendor/three.module.min.mjs';
import {scenePose,ayahProgress} from './scene-motion.mjs';
import {deformPoint,cameraDepth,GLSL_DEFORM} from './living-motion.mjs';
'use strict';
(()=>{
const initTime=performance.now();
const W=480,H=560,N=12000,ART=11750,STEP=11000,MORPH=2800,DURATION=STEP*30;
let canvas=document.getElementById('canvas');const story=document.getElementById('story'),captions=document.getElementById('captions');
const scenes=[
 ['Дарованное знание',0,1],['Язык птиц',2,3],['Собранные ряды',4,4],['Долина муравьёв',5,6],['Благодарность',7,8],['Отсутствующий удод',9,10],['Ясный довод',11,11],['Весть из Сабы',12,13],['Царица и её трон',14,15],['Поклонение солнцу',16,17],['Небеса и земля',18,18],['Единство Аллаха',19,19],['Проверка вести',20,20],['Послание',21,22],['Благородное письмо',23,23],['Письмо Сулеймана',24,24],['Призыв к покорности',25,25],['Совет',26,26],['Решение',27,27],['Предостережение',28,28],['Дары',29,30],['Ответ на дары',31,31],['Возвращение послов',32,32],['Трон царицы',33,33],['Обещание',34,34],['Трон перед Сулейманом',35,36],['Изменение трона',37,38],['Узнавание',39,39],['Прежнее поклонение',40,40],['Хрустальный дворец',41,44]
].map(([title,art,end],i)=>({v:'27:'+(15+i),title,text:'',art,end,accent:i<9?'#b9e3df':i<22?'#f0ca85':'#d7e5df'}));
const scratch=document.createElement('canvas');scratch.width=W;scratch.height=H;
const c=scratch.getContext('2d',{willReadFrequently:true});
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296}}
function path(d,fill,stroke,width=1){const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.lineJoin='round';c.lineCap='round';c.stroke(p)}}
function grad(x,y,x2,y2,colors){const g=c.createLinearGradient(x,y,x2,y2);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function circle(x,y,r,fill,stroke,width=1){c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function ellipse(x,y,rx,ry,fill,stroke,width=1){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
const artScenes=[
 ['dawn','Утренний горизонт',0],['land','Земля и свет',1],['birdClose','Птица в полёте',2],['birdFlight','Птицы над землёй',2],['formation','Собранные птицы',2],
 ['antValley','Долина муравьёв',1],['antMacro','Муравей',4],['antPaths','Пути к жилищам',4],['garden','Долина и свет',1],
 ['perches','Птицы на ветвях',2],['emptyPerch','Отсутствующая птица',1],['wind','Ветер над пустой ветвью',1],
 ['hoopoe','Удод',2],['saba','Дальний вид Сабы',1],['palace','Дворец',3],['throne','Трон царицы',3],
 ['citySun','Солнце над городом',0],['sun','Солнечный диск',0],['earth','Небеса и земля',1],['stars','Звёздное небо',2],['trail','Дорога',1],
 ['letter','Послание',3],['hoopoeLetter','Удод с посланием',2],['letterHall','Письмо в зале',3],['openLetter','Раскрытое письмо',3],
 ['gate','Вход во дворец',3],['council','Зал совета',3],['pillars','Колонны',3],['ruins','Символ предупреждения',3],
 ['gift','Условный дар',3],['giftRoad','Путь послов',1],['giftHall','Ответ на дар',3],['returnBirds','Птицы над горизонтом',2],
 ['throneSide','Трон: другой ракурс',3],['throneHall','Трон в зале',3],['emptyDais','Пустое возвышение',3],['arrivedThrone','Трон установлен',3],
 ['throneVeil','Изменяемые детали трона',3],['changedThrone','Изменённый трон',3],['throneReflect','Трон и отражение',3],
 ['sunset','Затухающий солнечный свет',0],['glassGate','Вход во дворец',3],['glassFloor','Прозрачный пол',5],['waterIllusion','Отражённый свет',5],['final','Спокойный горизонт',1]
].map(([kind,label,motion])=>({kind,label,motion,palette:motion===2?['#214a68','#72a8c1','#d5ecf7']:motion===0?['#9d5328','#d0924e','#ffdfa0']:motion===3?['#795337','#b98b56','#f1d49a']:motion===4?['#604530','#af815e','#eed2ac']:motion===5?['#24566d','#65b9c9','#bdf1e6']:['#325662','#789a91','#d7d9ae']}));
function radial(x,y,rx,stops){const g=c.createRadialGradient(x,y,0,x,y,rx);for(const [f,v]of stops)g.addColorStop(f,v);return g}
function sky(r,mode='cool'){
 let p=mode==='warm'?['#765048','#443b52','#0b1d30']:mode==='night'?['#24375a','#17223b','#060d18']:['#466f7f','#234657','#071625'];
 c.fillStyle=radial(235,150,345,[[0,p[0]],[.50,p[1]],[1,p[2]]]);c.fillRect(0,0,W,H);
 for(let j=0;j<(mode==='night'?185:60);j++){let x=r()*W,y=r()*275;c.globalAlpha=.16+r()*.5;circle(x,y,.45+r()*1.5,mode==='warm'?'#f4ddb1':'#d1e8f4')}c.globalAlpha=1;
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
function horizon(r,mode='warm'){
 sky(r,mode);circle(240,198,64,radial(240,198,102,[[0,'#ffecb9'],[.42,'#e6b16b'],[1,'#394b5a']]));
 for(let k=0;k<5;k++){let y=278+k*49;path(`M0 ${y}L65 ${y-42} 121 ${y-12} 201 ${y-55} 263 ${y-15} 355 ${y-40} 480 ${y+4}L480 560 0 560Z`,grad(0,y-50,0,560,['#9eac9d','#4b686b','#192f39']),'#bac5ad',1.8);}
 for(let k=0;k<5;k++)path(`M30 ${188+k*17}Q236 ${171+k*17} 450 ${183+k*17}`,null,'#e6dcb4',1.2);
}
function earth(r,green=false){
 sky(r,'cool');
 path('M0 290Q120 222 240 290Q362 345 480 267L480 560 0 560Z',grad(0,260,0,560,['#9ba981','#567c6c','#1d3d46']),'#bdd0a9',2);
 for(let k=0;k<5;k++)path(`M0 ${325+k*42}Q110 ${278+k*43} 240 ${334+k*42}T480 ${309+k*42}`,null,green?'#b7d1a0':'#b1c8b0',1.8);
 for(let j=0;j<230;j++){let x=r()*W,y=326+r()*225;circle(x,y,.5+r()*1.6,'#a2c39f')}
 if(green)path('M241 263Q183 330 271 411T194 560',null,'#a3d8d1',6);
}
const FLY='M0 20Q-17 -2 -32 -3L-82 -48Q-123 -84 -172 -74Q-129 -32 -101 4Q-75 38 -34 39L-13 68 0 51 13 68 34 39Q75 38 101 4Q129 -32 172 -74Q123 -84 82 -48L32 -3Q17 -2 0 20Z';
function flyingBird(r,x,y,size,detail=false){
 c.save();c.translate(x,y);c.scale(size,size);
 path(FLY,grad(-170,-75,170,70,['#d5e6db','#7eaeb8','#d5e6db']),'#dfeddd',1.6);
 if(detail){for(let j=0;j<12;j++){let q=j*10;path(`M${-151+q} ${-63+q*.5}Q${-105+q*.7} -15 ${-48+q*.2} 29M${151-q} ${-63+q*.5}Q${105-q*.7} -15 ${48-q*.2} 29`,null,'#e4f2e3',1.3)}ellipse(0,18,11,26,'#d4d8c6','#eff0d6',1.4)}
 c.restore();
}
function birds(r,mode='flight'){
 if(mode==='close'||mode==='formation'){sky(r,'cool');path('M0 456L88 397 179 439 247 365 318 431 401 392 480 450 480 560 0 560Z',grad(0,365,0,560,['#456775','#294c61','#193241']),'#8fb4b9',1.8);}else hills(r,'cool');
 if(mode==='close')flyingBird(r,240,246,1.05,true);
 else if(mode==='formation'||mode==='return'){for(let row=0;row<5;row++){for(let j=0;j<row+1;j++){let x=240+(j-row/2)*61,y=87+row*41;flyingBird(r,x,y,.13+row*.025,false);}}}
 else{for(let j=0;j<10;j++){let x=33+r()*417,y=77+r()*225;flyingBird(r,x,y,.12+r()*.20,false)}flyingBird(r,265,280,.58,true)}
}
const HOOPOE='M110 276Q105 225 156 203L181 186Q189 143 162 122L193 145 193 103 220 145 239 97 252 153 276 126 275 166Q307 182 302 219L407 197 327 238Q310 267 270 285Q250 332 217 356L214 405 206 400 205 351 192 357 185 405 177 400 181 345Q124 344 110 276Z';
function hoopoe(r,letter=false){
 sky(r,'cool');path('M0 410Q152 367 304 389Q404 379 480 355',null,'#b1a486',8);
 path(HOOPOE,grad(110,100,310,405,['#dfb47d','#af855a','#384d53']),'#e9d3a8',2.2);
 const wing='M128 249Q183 206 253 250Q240 309 181 329Q144 326 128 249Z';path(wing,grad(128,235,248,329,['#ced9ca','#627984','#2b4959']),'#d9e5d7',2);
 for(let j=0;j<7;j++)path(`M${138+j*14} ${242+j*1.6}L${152+j*13} ${321-j*3}`,null,j%2?'#e1e2c3':'#304a56',3.3);
 path('M169 131L195 155M201 107L219 151M238 103L249 153M272 127L268 164',null,'#f1db9d',2.3);
 circle(270,202,5,'#233c43','#e4d7ba',1.3);
 if(letter){c.save();c.translate(350,255);c.rotate(-.16);envelope(0,0,95,58);c.restore()}
}
const ANT='M-42 -12Q-58 -27 -78 -20Q-99 -11 -97 7Q-95 28 -71 30Q-51 26 -41 11Q-29 17 -16 7Q-3 23 14 15Q30 46 66 40Q99 36 102 8Q104 -19 77 -30Q39 -40 15 -14Q-2 -23 -16 -12Q-29 -22 -42 -12Z';
function ant(r,x,y,scale,angle=0){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
 path(ANT,grad(-100,-35,100,40,['#f5d298','#a8784f','#70503e']),'#ffdfae',2.1);
 for(let j=0;j<3;j++){const v=-33+j*18;path(`M${v} -8L${v-24} -42 ${v-52} -56M${v} 8L${v-17} 44 ${v-42} 61`,null,'#d4bb9b',2.8)}
 path('M-85 -11Q-113 -33 -130 -22M-91 4Q-118 21 -129 43',null,'#e7d0ac',2.4);
 c.restore();
}
function antValley(r,mode){
 sky(r,mode==='macro'?'night':'warm');for(let k=0;k<6;k++){let y=(mode==='macro'?410:181)+k*58;path(`M0 ${y+32}Q105 ${y-52} 228 ${y+9}T480 ${y-8}L480 560 0 560Z`,grad(0,y-50,0,560,['#b89c73','#806c55','#3a4944']),'#d0b694',1.2);}
 if(mode==='macro'){ant(r,242,277,1.42,.09);for(let j=0;j<90;j++){let x=r()*W,y=397+r()*155;circle(x,y,.6+r()*3,'#c7af8c')}}
 else if(mode==='paths'){for(let j=0;j<4;j++){let x=72+j*108,y=331+(j%2)*30;ellipse(x,y,26,12,'#293b45','#c4b397',1.4);path(`M${x} ${y+12}Q${x-13} ${y+72} ${x+12} 550`,null,'#d3b88f',1.7);for(let k=0;k<4;k++)ant(r,x+(k%2?7:-9),y+22+k*34,.11,-1.45)}}
 else{for(let j=0;j<14;j++){let x=25+r()*430,y=280+r()*235;ant(r,x,y,.085+r()*.09,r()*.9-1)}}
}
function branch(r,mode){
 sky(r,mode==='wind'?'night':'cool');
 path('M0 465Q130 342 278 358Q378 368 480 266M165 371Q210 277 242 233M302 354Q345 275 393 246M60 428Q91 364 106 284',null,'#ac9470',9);
 for(let j=0;j<80;j++){let x=30+r()*430,y=245+r()*139;if(j%3)continue;c.globalAlpha=.52;ellipse(x,y,5+r()*7,2+r()*4,'#a5c4a0');}c.globalAlpha=1;
 if(mode==='perches'){flyingBird(r,113,269,.23,true);flyingBird(r,246,214,.24,true);flyingBird(r,390,229,.23,true);}
 if(mode==='wind')for(let k=0;k<8;k++)path(`M0 ${168+k*27}Q230 ${133+k*27} 480 ${169+k*27}`,null,'#91bac6',1.3);
}
function masonry(r,x,y,w,h){
 path(`M${x} ${y}h${w}v${h}h-${w}Z`,grad(x,y,x+w,y+h,['#d7b78a','#9a7d59','#4b4d48']),'#e5ca9e',2);
 for(let yy=y+18;yy<y+h;yy+=20)for(let xx=x+5;xx<x+w-4;xx+=26){c.globalAlpha=.45;path(`M${xx} ${yy}h${Math.min(23,x+w-xx)}`,null,'#dfc59c',1)}c.globalAlpha=1;
}
function city(r,mode='far'){
 hills(r,'warm');const blocks=mode==='palace'?[[18,176,112,215],[350,176,112,215],[130,119,220,275]]:[[25,256,57,113],[94,232,69,137],[174,249,61,120],[247,212,80,157],[344,246,61,123],[416,259,59,110]];
 for(const [x,y,w,h]of blocks)masonry(r,x,y,w,h);
 if(mode==='palace')path('M189 392V245Q240 170 291 245V392Z',grad(0,200,0,392,['#4a5d60','#22353e','#162832']),'#ecd4a7',3.3);
 path('M0 560Q172 473 240 373',null,'#d7c49c',16);
}
function hall(r,mode='council'){
 sky(r,'warm');
 path('M0 0L480 0 415 140 65 140Z',grad(0,0,0,140,['#c3a97b','#766750','#263942']),'#e6c594',2);
 path('M0 560L150 310 330 310 480 560Z',grad(0,310,0,560,['#a88e66','#6b6957','#333f43']),'#d6b982',2.4);
 for(let k=0;k<5;k++){let w=35-k*4,x=7+k*33,y=76+k*37,h=423-k*53;masonry(r,x,y,w,h);masonry(r,480-x-w,y,w,h);}
 for(let k=0;k<8;k++)path(`M${k*67-18} 560L${156+k*23} 310`,null,'#d7b98c',1.25);
 if(mode==='council'){ellipse(240,390,111,39,grad(135,350,345,430,['#c5a77d','#8b704e','#544b43']),'#e8c89b',2.4);ellipse(240,391,84,24,null,'#d4b68a',1.4);}
}
const THRONE='M101 441V308L129 282 129 111 164 87 240 65 316 87 351 111 351 282 379 308 379 441 335 441 325 398 155 398 145 441Z';
function throne(r,variant='base'){
 const side=variant==='side';c.save();if(side){c.translate(48,9);c.scale(.79,1);}
 const inner=variant==='changed'?'M167 146L240 114 313 146 313 283 167 283Z':'M167 151Q240 89 313 151V283H167Z';
 path(THRONE,grad(100,65,379,441,['#e2bc78','#a78654','#684d39']),'#f1d39a',3.6);
 path(inner,grad(160,115,322,285,['#35686d','#204a56','#273e48']),'#f1d5a5',3);
 path('M130 281L350 281 378 318 354 368 126 368 102 318Z',grad(120,278,360,367,['#ddb578','#9a784e','#654f3e']),'#e5c28b',2.9);
 path('M155 311H325L337 345H143Z',grad(145,310,335,345,['#5a8b86','#376568','#21464e']),'#d9be8c',2);
 for(let k=0;k<4;k++){const x=142+k*64;path(`M${x} 117L${x+18} 134 ${x} 151 ${x-18} 134Z`,null,'#f6d69d',1.8)}
 for(let j=0;j<80;j++){let x=134+r()*212,y=90+r()*315;if(c.isPointInPath(new Path2D(THRONE),x,y))circle(x,y,.8+r()*1.3,'#e5c78b')}
 if(variant==='changed')for(let k=0;k<3;k++)ellipse(240,170+k*39,42-k*8,12,null,'#f3d9a1',2.2);
 if(variant==='veil'){for(let k=0;k<8;k++)path(`M${147+k*25} 92Q${134+k*27} 266 ${123+k*30} 425`,null,'#d8c69b',2.9);}
 c.restore();
}
function throneScene(r,mode){if(mode==='base'){sky(r,'night');ellipse(240,449,161,39,grad(78,410,402,488,['#b89f77','#6b6353','#283c45']),'#e4c698',2.6);}else hall(r,'empty');
 if(mode==='empty'){ellipse(240,425,126,37,grad(110,389,360,462,['#c5b18a','#857155','#425054']),'#e1c99b',2.6);}
 else{c.save();if(mode==='hall'||mode==='arrived'){c.translate(61,62);c.scale(.76,.80);}throne(r,mode==='changed'?'changed':mode==='veil'?'veil':mode==='side'?'side':'base');c.restore();}
 if(mode==='reflect')for(let k=0;k<6;k++)ellipse(240,458+k*12,56+k*12,7+k*2,null,'#b5cdc7',1.5);
}
function sunDisc(x,y,r){
 circle(x,y,r*1.6,radial(x,y,r*1.6,[[0,'#fff2bb'],[.28,'#efbd6f'],[.58,'#b96c46'],[1,'#302d40']]));
 circle(x,y,r,grad(x-r,y-r,x+r,y+r,['#fff4bf','#e9a856','#9f4b39']),'#f8df9c',2.6);
 for(let j=0;j<70;j++){let a=j*Math.PI/35,d=r*1.07;path(`M${x+Math.cos(a)*d} ${y+Math.sin(a)*d}L${x+Math.cos(a)*(d+7+j%7*3)} ${y+Math.sin(a)*(d+7+j%7*3)}`,null,'#e5ac70',1.1);}
}
function solar(r,mode){if(mode==='city'){city(r,'far');sunDisc(240,120,56)}else if(mode==='set'){hills(r,'warm');sunDisc(240,246,65);path('M0 276Q130 250 240 276T480 267L480 560 0 560Z',grad(0,270,0,560,['#a29777','#5d756f','#233e4a']),'#c3b08a',1.8)}else{sky(r,'night');sunDisc(240,270,128)}}
function stars(r){sky(r,'night');for(let j=0;j<240;j++){let x=r()*W,y=r()*H;circle(x,y,.45+r()*1.8,'#d8e9f4');if(j%24===0)path(`M${x-4} ${y}h8M${x} ${y-4}v8`,null,'#b5d1e7',1.2)}}
function trail(r,mode='road'){
 hills(r,'warm');let d=mode==='gift'?'M0 560Q180 489 185 413T313 243':'M25 560C200 493 170 412 270 369S384 293 315 228';path(d,null,'#5b5645',22);path(d,null,'#d9c79a',11);path(d,null,'#f4e3b2',1.6);
}
function envelope(x,y,w,h){
 path(`M${x} ${y}h${w}v${h}h-${w}Z`,grad(x,y,x+w,y+h,['#f0dbaf','#bca884','#81725e']),'#f3ddae',2.6);
 path(`M${x} ${y}L${x+w/2} ${y+h*.61} ${x+w} ${y}M${x} ${y+h}L${x+w/2} ${y+h*.37} ${x+w} ${y+h}`,null,'#445760',4.2);
 circle(x+w*.5,y+h*.58,h*.085,'#9b6551','#ffe0ac',2.4);
}
function letter(r,mode){if(mode==='hall')hall(r,'empty');else sky(r,'night');
 c.save();c.translate(240,265);c.rotate(mode==='hall'?.08:-.13);
 if(mode==='open'){
 path('M-158 -141Q-70 -154 0 -134Q90 -151 158 -141L158 141Q72 130 0 146Q-85 130 -158 141Z',grad(-158,-141,158,141,['#f4dfb6','#c3b18d','#84735c']),'#f7e1b4',3.2);
 path('M0 -134V146',null,'#49555a',5.0);path('M-150 -134Q-70 -154 0 -134Q80 -151 150 -134',null,'#fff0c8',2.1);
 // No invented lettering, or Quranic text converted into particles.
 for(let k=0;k<7;k++)path(`M-145 ${-112+k*34}h9M136 ${-112+k*34}h9`,null,'#c5ad84',1.1);
 }else envelope(-159,-105,318,210);
 c.restore();
}
function gate(r,glass=false){
 hall(r,'empty');
 path('M66 461L66 221Q240 33 414 221V461M104 445V239Q240 88 376 239V445',null,glass?'#b3eef1':'#ebd1a0',4);
 path('M124 446V245Q240 118 356 245V446Z',grad(120,200,360,446,glass?['#78babe','#3b6d84','#173b55']:['#84765c','#40575a','#1a303e']),glass?'#b8e3e1':'#ddc294',2);
 if(glass)for(let k=0;k<11;k++)path(`M${125+k*21} 446L${191+k*10} 211`,null,'#9ccdd1',1.4);
}
function ruins(r){sky(r,'warm');for(let j=0;j<5;j++){let x=18+j*92,y=236+(j%2)*29,h=133-j%3*22;path(`M${x} ${y}l25 -19 16 11 22 -17 22 17v${h}h-85Z`,grad(x,y,x+85,y+h,['#bba181','#7a7061','#3d4746']),'#d5ba92',1.8);for(let k=0;k<5;k++)path(`M${x+5} ${y+25+k*20}h67`,null,'#bda88a',1.2)}
 path('M0 425Q180 399 480 428L480 560 0 560Z',grad(0,415,0,560,['#a4997d','#6c6860','#39494b']),'#c4ae8c',1.7);}
function gift(r,mode){if(mode==='road'){sky(r,'night');}else hall(r,'empty');ellipse(240,412,124,27,grad(105,390,375,438,['#cbb193','#9a8062','#514f4b']),'#e5c69c',2);
 // Generic wrapped shapes stand for unspecified gifts, not a reconstruction.
 path('M120 239L360 239 360 386 120 386Z',grad(120,239,360,386,['#d0b281','#867459','#4f5c5b']),'#eed5a5',3);
 path('M105 235L375 235 375 270 105 270Z',grad(105,235,375,270,['#e0c58f','#ad946b','#766753']),'#e6d1a4',2.4);
 path('M227 235H252V386H227Z','#9a6c4a','#e2c297',1.4);
 path('M239 233Q164 159 154 212Q153 235 239 247Q323 235 326 213Q310 166 239 233Z',null,'#ebc98e',2.2);
 if(mode==='hall')for(let k=0;k<4;k++)path(`M90 ${438+k*12}Q240 ${420+k*12} 390 ${438+k*12}`,null,'#bcb6a0',1.3);
}
function glass(r,mode){
 // The Quran describes a polished glass/crystal palace, mistaken for water.
 // Optical reflections only; no claim that real water lay beneath the floor.
 sky(r,'cool');const floor='M0 560L164 185 316 185 480 560Z';
 path(floor,grad(0,185,0,560,['#b5dfe0','#5bafba','#376e83']),'#c9eeea',2.7);
 for(let k=0;k<15;k++){let z=k/14,y=185+(z*z)*375,w=77+z*163;path(`M${240-w} ${y}H${240+w}`,null,'#d7f0eb',2.7);}
 for(let k=0;k<10;k++){let x=164+k*17;path(`M${x} 185L${k*53-1} 560`,null,'#c1e9e9',1.6)}
 for(let k=0;k<20;k++){let y=216+k*17,w=58+k*7;c.globalAlpha=.38;path(`M${240-w} ${y}Q240 ${y+12} ${240+w} ${y}`,null,'#e3f5e8',1.3)}c.globalAlpha=1;
 if(mode==='illusion'){for(let k=0;k<13;k++){let y=256+k*21,a=5+k*.7,w=70+k*13;path(`M${240-w} ${y}Q${240-w/2} ${y-a} 240 ${y}T${240+w} ${y}`,null,'#b4e9e9',2.5)}}
 else {for(let j=0;j<4;j++){let x=14+j*27,y=25+j*40,h=380-j*66;masonry(r,x,y,28,h);masonry(r,480-x-28,y,28,h);}}
}
function drawScene(idx){
 const p=artScenes[idx].palette,r=rng(9817+idx*78),kind=artScenes[idx].kind;
 c.fillStyle='#000';c.fillRect(0,0,W,H);
 switch(kind){
 case 'dawn':horizon(r);break;case 'land':earth(r,true);break;case 'birdClose':birds(r,'close');break;case 'birdFlight':birds(r);break;case 'formation':birds(r,'formation');break;
 case 'antValley':antValley(r,'valley');break;case 'antMacro':antValley(r,'macro');break;case 'antPaths':antValley(r,'paths');break;case 'garden':earth(r,true);break;
 case 'perches':branch(r,'perches');break;case 'emptyPerch':branch(r,'empty');break;case 'wind':branch(r,'wind');break;case 'hoopoe':hoopoe(r);break;case 'saba':city(r);break;
 case 'palace':city(r,'palace');break;case 'throne':throneScene(r,'base');break;case 'citySun':solar(r,'city');break;case 'sun':solar(r,'disc');break;
 case 'earth':earth(r);break;case 'stars':stars(r);break;case 'trail':trail(r);break;case 'letter':letter(r,'sealed');break;case 'hoopoeLetter':hoopoe(r,true);break;
 case 'letterHall':letter(r,'hall');break;case 'openLetter':letter(r,'open');break;case 'gate':gate(r);break;case 'council':hall(r);break;case 'pillars':hall(r,'empty');break;case 'ruins':ruins(r);break;
 case 'gift':gift(r,'road');break;case 'giftRoad':trail(r,'gift');break;case 'giftHall':gift(r,'hall');break;case 'returnBirds':birds(r,'return');break;
 case 'throneSide':throneScene(r,'side');break;case 'throneHall':throneScene(r,'hall');break;case 'emptyDais':throneScene(r,'empty');break;case 'arrivedThrone':throneScene(r,'arrived');break;
 case 'throneVeil':throneScene(r,'veil');break;case 'changedThrone':throneScene(r,'changed');break;case 'throneReflect':throneScene(r,'reflect');break;case 'sunset':solar(r,'set');break;
 case 'glassGate':gate(r,true);break;case 'glassFloor':glass(r,'clear');break;case 'waterIllusion':glass(r,'illusion');break;case 'final':horizon(r,'cool');break;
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
const livingStats={birdPoints:0,antPoints:0,artworks:artScenes.length};window.livingMotionInfo=livingStats;window.storyMotion=movement;
const prepInfo={prepared:0,total:artScenes.length,typedBytes:0,peakSinglePrepMs:0,firstFrameMs:null,firstFramePrepared:null,firstFrameTypedBytes:null};
window.sulaymanPrepInfo=prepInfo;
function prepareOne(){
 const start=performance.now(),art=particles.length;if(art>=artScenes.length)return;
 let data=drawScene(art);if(art>0)data=matchParticleIds(particles[art-1],data);
 const parts=new Float32Array(N),kind=artScenes[art].kind;
 const mask=kind==='hoopoe'||kind==='hoopoeLetter'?new Path2D(HOOPOE):null,fly=kind==='birdClose'?new Path2D(FLY):null;
 let birdPoints=0,antPoints=0;
 for(let i=0;i<ART;i++){const x=(data[i*6]+1)*W/2,y=(1-data[i*6+1])*H/2;
  if(mask&&c.isPointInPath(mask,x,y)){parts[i]=1;birdPoints++;}
  else if(fly&&c.isPointInPath(fly,(x-240)/1.05,(y-246)/1.05)){parts[i]=1;birdPoints++;}
  else if(kind==='antMacro'&&x>=40&&x<=420&&y>=180&&y<=385){parts[i]=2;antPoints++;}
  else if(artScenes[art].motion===3){parts[i]=3;}
 }
 if(art===12)livingStats.birdPoints=birdPoints;if(art===6)livingStats.antPoints=antPoints;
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
 const seq=Math.min(29,Math.floor(t/STEP)),part=t-seq*STEP,u=clamp01(part/STEP);
 const z=3.4-t*.00024, x=reduced?0:.055*Math.sin(t*.00024),y=reduced?0:.035*Math.sin(t*.00027);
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
  float warm=1.-step(.5,artMotion)+step(2.5,artMotion)*(1.-step(4.5,artMotion));
  float warmNext=1.-step(.5,nextMotion)+step(2.5,nextMotion)*(1.-step(4.5,nextMotion));
  vec3 tint=mix(vec3(.32,.84,1.),vec3(1.,.69,.36),mix(warm,warmNext,t));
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
 const {art,end}=scenes[i],next=scenes[Math.min(29,i+1)].art,u=clamp01(progress);
 if(cross>0){return{art:end,blend:next>end?cross:0,label:artScenes[end].label};}
 if(end===art)return{art,blend:0,label:artScenes[art].label};
 // The scene stays recognisable for most of each shot, then transforms
 // coherently. Long ayahs have multiple distinct compositions.
 const count=end-art+1,position=u*count,k=Math.min(count-1,Math.floor(position));
 if(k===count-1)return{art:end,blend:0,label:artScenes[end].label};
 const local=position-k,blend=ease((local-.52)/.48);
 return{art:art+k,blend,label:artScenes[art+k].label};
}
function draw(){if(controlled&&controlState){drawControlled();return;}const i=Math.min(29,Math.floor(time/STEP)),part=time-i*STEP,progress=clamp01(part/STEP),v=visualAt(i,progress,ease((progress-.85)/.15));const a=reduced?{art:scenes[i].art,blend:0}:v;render(0,a.art,a.blend,time,scenePose(i,progress,0,reduced),time/1000);setCaption(i);window.storyInfo={backend,count:N,scene:i,time,running,media:false,morph:a.blend,continuous:true,development:progress,visual:a.label,reduced};}
function sync(){if(controlled){const status=controlState?.phase,action=['loading','playing','holding','transitioning'].includes(status)?'Пауза':status==='ended'?'Повторить историю':'Продолжить чтение';canvas.setAttribute('aria-label',action+'. Коснитесь экрана или нажмите пробел.');playback.textContent=controlState?.message||action;return;}const ended=time>=DURATION;let text=reduced?'Следующая сцена':running?'Пауза':ended?'Повторить историю':'Продолжить историю';canvas.setAttribute('aria-label',text+'. Коснитесь экрана или нажмите пробел.');playback.textContent=reduced?'Уменьшение движения: переход к следующему неподвижному кадру по касанию.':running?'Воспроизведение':ended?'История завершилась. Коснитесь экрана, чтобы повторить.':'Пауза';}
function frame(ts){raf=0;if(!running||document.hidden){last=null;return}if(last!==null)time=Math.min(DURATION,time+Math.min(100,ts-last));last=ts;if(time>=DURATION){running=false;last=null;sync();draw();return}draw();raf=requestAnimationFrame(frame)}
function schedule(){cancelAnimationFrame(raf);raf=0;last=null;if(!controlled&&running&&!document.hidden)raf=requestAnimationFrame(frame)}
function toggle(){if(controlled){
 try{window.parent.KunSulaymanStoryAudio?.toggleFromFrame(window)}catch(_){}return;
 }if(reduced){const next=(Math.min(29,Math.floor(time/STEP))+1)%30;time=next*STEP+1000;setCaption(next,true);draw();sync();return}if(time>=DURATION){time=0;setCaption(0,true);running=true}else running=!running;sync();draw();schedule()}
function drawControlled(){
 const s=controlState,i=Math.max(0,Math.min(29,Number(s.index)||0));
 const elapsed=Math.max(0,Number(s.elapsed)||0),length=Math.max(11,Number(s.minReadSeconds)||11,s.mode==='recitation'&&Number(s.duration)||0);
 const progress=ayahProgress(s),cross=s.transitioning&&i<29,blend=cross?ease(Math.max(0,Math.min(1,Number(s.transition)||0))):0;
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
window.KunSulaymanStoryTimeline=Object.freeze({
 update(s){if(!s||!Number.isInteger(s.index)||s.index<0||s.index>29||s.ayah!==15+s.index||!['recitation','silent'].includes(s.mode))return false;
  controlled=true;story.dataset.synchronized='true';controlState=s;schedule();draw();sync();return true;},
});
story.addEventListener('click',e=>{if(controlled&&e.target.closest?.('section.captions'))return;toggle()});

canvas.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();toggle()}});
document.addEventListener('visibilitychange',schedule);window.addEventListener('resize',()=>{resize();draw()});
const motion=matchMedia('(prefers-reduced-motion: reduce)');motion.addEventListener?.('change',e=>{reduced=e.matches;if(reduced&&!controlled){running=false;time=Math.min(29,Math.floor(time/STEP))*STEP+1000}sync();draw();schedule()});
resize();setCaption(0,true);if(embedded)sourceLabel.textContent='Перевод загружается';sync();draw();prepInfo.firstFrameMs=performance.now()-initTime;prepInfo.firstFramePrepared=particles.length;prepInfo.firstFrameTypedBytes=prepInfo.typedBytes;schedule();if(embedded)try{window.parent.KunSulaymanStoryAudio?.readyFromFrame(window)}catch(_){}
})();
