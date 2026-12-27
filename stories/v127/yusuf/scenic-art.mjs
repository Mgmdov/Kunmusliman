/* Original procedural symbol-art for Surah Yusuf. No historical reconstruction,
 * people, divine/prophetic figures, copied photographs, intimate or violent acts.
 * Each named composition is a cinematic motif based on the verse number. */
export function paintYusufShot(c,W,H,shot){
 const {kind,variant:v,palette:p,seed}=shot;
 let n=seed|0;const r=()=>((n=(Math.imul(n,1664525)+1013904223)|0)>>>0)/4294967296;
 const poly=(d,fill,stroke,width=1)=>{const a=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(a)}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.lineJoin='round';c.lineCap='round';c.stroke(a)}};
 const ln=(d,col,w=1)=>poly(d,null,col,w);
 const ell=(x,y,rx,ry,fill,stroke,w=1)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}};
 const disk=(x,y,s,fill,stroke,w)=>ell(x,y,s,s,fill,stroke,w);
 const linear=(x,y,x2,y2,colors)=>{const g=c.createLinearGradient(x,y,x2,y2);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g};
 const radial=(x,y,rad,stops)=>{const g=c.createRadialGradient(x,y,0,x,y,rad);for(const [x,col]of stops)g.addColorStop(x,col);return g};
 const alpha=(a,fn)=>{c.save();c.globalAlpha=a;fn();c.restore()};
 const rect=(x,y,w,h,fill,stroke,line=1)=>{if(fill){c.fillStyle=fill;c.fillRect(x,y,w,h)}if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.strokeRect(x,y,w,h)}};
 const sky=(mode='night',stars=true)=>{
  const warm=['dawn','sunrise','dusk','twilight','golden','morning','sunset','fertile','light'].includes(mode);
  const x=mode==='sunset'?345:mode==='dawn'||mode==='sunrise'?138:240;
  rect(0,0,W,H,radial(x,203,320,[[0,warm?'#a16a55':'#244867'],[.38,warm?'#514966':'#19334f'],[1,'#000000']]));
  if(stars)for(let i=0;i<38;i++)alpha(.2+r()*.36,()=>disk(r()*W,r()*205,.6+r()*1.25,warm?'#e7d0ac':'#c6def3'));
  if(warm){disk(x,206,21,radial(x,206,21,[[0,'#ffdea3'],[1,'#ca8959']]));}
 };
 const hill=(d,col,edge=p[1])=>poly(d,col,edge,1.5);
 const dust=(x,y,w,h,count,col=p[2])=>{for(let i=0;i<count;i++)alpha(.13+r()*.4,()=>ell(x+r()*w,y+r()*h,.65+r()*2.2,.65+r()*1.3,col))};
 const shadow=(x,y,rx=150,ry=32)=>ell(x,y,rx,ry,radial(x,y,rx,[[0,'#05080b'],[1,'#181c24']]));
 const star=(x,y,a,col='#f4e3b1')=>{disk(x,y,a*1.6,radial(x,y,a*1.6,[[0,col],[.25,'#678bb5'],[1,'#051125']]));poly(`M${x-a} ${y}Q${x} ${y-1} ${x} ${y-a}Q${x+1} ${y} ${x+a} ${y}Q${x} ${y+1} ${x} ${y+a}Q${x-1} ${y} ${x-a} ${y}Z`,col);disk(x,y,a*.14,'#fff5d8')};
 const ridges=(mode='day')=>{
  sky(['night','storm'].includes(mode)?'night':mode);
  const warm=!['night','storm','quiet','ridge'].includes(mode);
  hill('M0 250L48 199 92 225 144 148 215 214 270 165 335 211 412 172 480 221L480 560 0 560Z',linear(0,150,0,560,warm?['#b8947e','#615a6a','#272836']:['#728595','#465c72','#152331']));
  hill('M0 310Q72 246 141 285Q188 306 251 261Q337 245 480 300L480 560 0 560Z',linear(0,250,0,560,warm?['#9b795a','#63574b','#302b32']:['#6d7f7d','#334d5a','#142733']),'#a6a288');
  hill('M0 385Q86 318 194 365Q271 399 350 339Q425 316 480 360L480 560 0 560Z',linear(0,321,0,560,warm?['#a48357','#69543d','#312c2e']:['#7c8470','#485c55','#22322d']),'#cab18a');
  for(let i=0;i<21;i++){let x=r()*W,y=316+r()*220;ln(`M${x} ${y}q12 -3 ${15+r()*65} ${-4+r()*8}`,warm?'#b99b6f':'#9aafa0',.85)}
  dust(0,315,W,235,95,warm?'#dcca9e':'#c2d5cf');
 };
 function road(mode='trail'){
  ridges(mode);
  const d=mode==='fork'||mode==='converge'?'M233 260Q209 311 211 352L115 560H250Q284 420 252 369Q299 328 364 312L480 304 480 271Q369 274 283 331L246 356Q262 312 250 260Z':mode==='home'?'M100 560Q201 424 264 352Q372 288 392 246L403 251Q366 309 307 383Q245 455 231 560Z':'M214 265Q281 314 220 351Q145 388 240 431Q331 475 270 560L105 560Q133 488 174 447Q201 406 172 383Q157 349 199 319L226 264Z';
  poly(d,linear(0,285,0,560,['#d5bb82','#9d8059','#554638']),'#e3cf9c',1.8);
  if(['caravan','roadside'].includes(mode))for(let i=0;i<9;i++){let x=168+i*12,y=355+i*9;alpha(.78,()=>{ell(x,y,7+i*.4,4+i*.3,'#9b7147','#efd4a1',1.3);ln(`M${x-4} ${y-3}l8 6`,'#d7c092',1)})}
  if(mode==='home')house(386,254,.52);
  if(mode==='storm'){for(let i=0;i<10;i++)ln(`M${20+r()*410} ${65+r()*180}l${-35-r()*55} ${6+r()*14}`,'#7c9aab',1)}
 }
 function stone(x,y,w,h){poly(`M${x} ${y+3}l4 -3 ${w-8} 0 4 4 0 ${h-7} -4 3 -${w-8} 0 -4 -3Z`,linear(x,y,x+w,y+h,['#c9ae85','#98795c','#574842']),'#ddc399',1)}
 function house(cx,cy,s=1){
  c.save();c.translate(cx,cy);c.scale(s,s);
  rect(-44,-51,88,102,linear(-44,-51,44,51,['#c7ab80','#8a6c50','#5b4135']),'#d8bd8d',1.4);
  poly('M-51 -51L0 -79 51 -51Z',linear(-50,-76,50,-42,['#aa835a','#68533e']),'#d6b890',1.7);
  poly('M-13 51V8Q0 -17 13 8V51Z','#28282d','#d5b68d',1.4);rect(-32,-23,14,20,'#393c44','#d0b38b',1.2);rect(18,-23,14,20,'#393c44','#d0b38b',1.2);c.restore();
 }
 function door(cx,cy,w,h,open=false,barred=false){
  const d=`M${cx-w/2} ${cy+h/2}V${cy-h*.12}Q${cx-w/2} ${cy-h*.46} ${cx} ${cy-h*.55}Q${cx+w/2} ${cy-h*.46} ${cx+w/2} ${cy-h*.12}V${cy+h/2}Z`;
  poly(d,open?linear(cx,cy-h/2,cx,cy+h/2,['#dbbc88','#8f9c97','#354756']):linear(cx-w/2,cy-h/2,cx+w/2,cy+h/2,['#79543f','#443432','#221e25']),'#f0d7a2',2.4);
  if(!open&&!barred){for(let j=1;j<5;j++)ln(`M${cx-w/2+w*j/5} ${cy-h*.14}V${cy+h/2-7}`,'#a17c54',1.4);disk(cx+w*.25,cy+4,4,'#e7c582')}
  if(barred){for(let j=1;j<6;j++)ln(`M${cx-w/2+w*j/6} ${cy-h*.25}V${cy+h/2-7}`,'#bcac94',3);}
 }
 function city(mode){
  sky('dawn');hill('M0 355L480 330 480 560 0 560Z',linear(0,335,0,560,['#988669','#625548','#29272c']));
  // Distinct silhouettes rather than identifiable historical structures.
  for(let i=0;i<7;i++){const x=38+i*70,y=282+(i%3)*16,s=.65+(i%2)*.22;house(x,y,s)}
  if(mode==='city'||mode==='village'){roadLine(mode==='village');return}
  rect(35,230,410,193,linear(35,225,445,424,['#c5a77d','#93785c','#514742']),'#ddc399',2);
  for(let row=0;row<5;row++)for(let j=0;j<7;j++)stone(38+j*58+(row%2)*7,234+row*36,49,26);
  if(mode==='multiple'){for(const x of [112,240,368])door(x,346,75,135,true);return}
  door(240,323,mode==='gateClose'?180:128,mode==='gateClose'?220:180,true);roadLine(false);
 }
 function roadLine(narrow){poly(narrow?'M235 334L250 334 305 560H135Z':'M205 345H275L407 560H72Z',linear(0,340,0,560,['#c7a77b','#7b664e','#403b35']),'#d6bf94',1.3)}
 function architecture(mode){
  if(['city','village','gate','gateClose','multiple'].includes(mode)){city(mode);return;}
  if(mode==='ruins'){ridges('dusk');for(let i=0;i<7;i++){const x=50+i*58,top=278+(i%3)*24;for(let j=0;j<Math.ceil((410-top)/21);j++)stone(x,top+j*21,48,18)}return;}
  const dark=['shadow','closed','prison','bars','prisonDusk','window'].includes(mode);
  rect(0,0,W,H,linear(0,0,W,H,dark?['#1b2437','#483a39','#111a25']:['#726053','#ab895d','#2d2c37']));
  poly('M0 0L175 168 175 363 0 560Z',linear(0,120,175,350,dark?['#514a44','#453d39','#1e2631']:['#cea87b','#907553','#564937']),'#bba181',2);
  poly('M480 0L305 168 305 363 480 560Z',linear(480,120,305,350,dark?['#645449','#413a36','#1e2631']:['#d1ad81','#8e7454','#564937']),'#bba181',2);
  poly('M0 560L175 363H305L480 560Z',linear(240,363,240,560,['#766757','#3f4540','#23292d']),'#a58e73',1.8);
  for(let i=0;i<5;i++){const h=mode==='avenue'?145-i*11:190-i*18,w=mode==='avenue'?91-i*7:138-i*12,x=mode==='avenue'?240+((i%2)*2-1)*(64-i*9):240;
   if(['dais','hall','court','quiet'].includes(mode))break;door(x,252+i*12,w,h,!dark,dark&&['bars','window','prison','prisonDusk'].includes(mode));}
  if(['dais','hall','court','quiet'].includes(mode)){door(240,252,116,172,true);for(const x of [98,382]){rect(x-9,127,18,249,linear(x-9,127,x+9,376,['#e2bf8c','#9f7852','#695041']),'#ebd1a7',1.5);rect(x-17,118,34,13,'#c6a378','#f0d7ad',1.3)}
   if(mode==='dais'){for(let k=0;k<4;k++)poly(`M${143+k*22} ${419-k*16}H${337-k*22}l24 17H${119+k*22}Z`,linear(0,390,0,445,['#dab987','#b39561','#765739']),'#e5cf9f',1.7)}
  }
  if(mode==='window'||mode==='prisonDusk'){poly('M206 238H274L417 528H63Z',linear(240,238,240,528,['#b6b7a5','#514c41','#252733']));for(let i=1;i<5;i++)ln(`M${210+i*12} 252l${(i-2.5)*35} 235`,'#b1aa94',1.8)}
  if(mode==='light'||mode==='open'){door(240,250,124,186,true);poly('M190 345H290L415 530H65Z',linear(240,345,240,530,['#f2d6a5','#c1a982','#3c4248']),'#e7cfa0',1)}
  for(let i=0;i<6;i++)ln(`M${240+(i-2.5)*14} 365L${240+(i-2.5)*83} 560`,'#8e8067',1.1);
  dust(20,50,W-40,H-95,85,'#d2bca0');
 }
 function dream(){
  sky('night',false);
  if(v==='horizon'){ridges('night');}
  const sunX=v==='arc'?305:v==='fulfilled'?240:171,sunY=v==='fulfilled'?218:252;
  disk(sunX,sunY,72,radial(sunX,sunY,72,[[0,'#ffe6b4'],[.45,'#e0ad5f'],[.9,'#694a45'],[1,'#18273e']]));
  for(let i=0;i<22;i++){const a=i*Math.PI*2/22;ln(`M${sunX+Math.cos(a)*63} ${sunY+Math.sin(a)*63}L${sunX+Math.cos(a)*82} ${sunY+Math.sin(a)*82}`,'#e8c485',1.3)}
  const moonX=v==='arc'?175:v==='fulfilled'?356:310,moonY=v==='fulfilled'?290:252;
  disk(moonX,moonY,50,radial(moonX-16,moonY-17,78,[[0,'#e5f1ee'],[.62,'#9aaeb0'],[1,'#344e6a']]),'#d5e0dc',2);
  for(let k=0;k<7;k++)ell(moonX-30+r()*60,moonY-26+r()*53,3+r()*8,2+r()*4,'#8e9da8');
  // The number of prominent stars follows exactly the eleven of the dream.
  for(let i=0;i<11;i++){const a=-Math.PI*.87+i*Math.PI*1.74/10,rx=v==='arc'?182:190,ry=v==='fulfilled'?152:135;
   const x=240+Math.cos(a)*rx,y=264+Math.sin(a)*ry;star(x,y,i%3===0?10:7);}
  if(v==='fulfilled'||v==='horizon')for(let k=0;k<4;k++)ln(`M${34+k*32} ${435+k*15}Q240 ${400+k*18} ${446-k*32} ${435+k*15}`,'#e1c68b',1.7);
 }
 function deepSky(mode){
  sky(mode,mode!=='cosmos');
  if(['cosmos','night','final'].includes(mode)){for(let i=0;i<104;i++)alpha(.14+r()*.6,()=>star(15+r()*450,30+r()*380,1+r()*3,'#cde1ef'));
   if(mode==='cosmos'||mode==='final'){for(let i=0;i<245;i++){const a=r()*Math.PI*5,q=a/15*142,s=1+r()*5;alpha(.25+r()*.5,()=>disk(240+Math.cos(a)*q+(r()-.5)*18,235+Math.sin(a)*q*.48+(r()-.5)*15,s*.32,'#d6e9f1'));}}
  }else if(mode==='horizon'||mode==='sunset'||mode==='morning'||mode==='dawn'){for(let i=0;i<7;i++)ln(`M${35+i*16} ${335+i*18}Q240 ${305+i*20} ${445-i*16} ${335+i*18}`,'#dfd2ac',1.2)}
  hill('M0 382Q102 332 196 362Q279 391 349 350Q420 327 480 356V560H0Z',linear(0,332,0,560,['#8da494','#415253','#15212f']),'#bfc2a9');
 }
 function well(){
  ridges(v==='memory'?'dusk':'trail');
  if(v==='approach'){shadow(240,391,120,26);ell(240,343,94,29,'#182530','#d5bb8c',3);for(let i=0;i<11;i++){const x=154+i*16.5,y=345+Math.sin(i/10*Math.PI)*24;stone(x,y,18,37)}ell(240,343,94,29,null,'#ead2a3',4);return;}
  if(['depth','light'].includes(v)){
   rect(85,65,310,495,linear(85,65,395,560,['#bfa588','#5d686c','#142332']));
   poly('M86 74L180 124 180 560H86Z',linear(85,65,180,560,['#a79478','#5e686b','#263847']),'#a5acc0',2);
   poly('M394 74L300 124 300 560H394Z',linear(395,65,300,560,['#a79478','#5e686b','#263847']),'#a5acc0',2);
   rect(180,111,120,449,linear(240,110,240,560,['#92b9c9','#34556d','#102335']));
   ell(240,111,72,27,'#c1d9db','#e4dfc6',3);
   for(let j=1;j<11;j++){ln(`M87 ${75+j*45}L180 ${124+j*42}`,'#bac2ba',1.1);ln(`M393 ${75+j*45}L300 ${124+j*42}`,'#bac2ba',1.1)}
   if(v==='light')poly('M202 134H278L298 512H184Z',linear(240,134,240,512,['#dce4cb','#8daeb4','#244355']));
   ell(240,515,60,15,'#527986','#b2d8d8',1.6);return;
  }
  const cy=v==='rim'?290:330,rx=v==='rim'?177:133,ry=rx*.45;
  shadow(240,cy+55,rx,35);
  ell(240,cy,rx,ry,'#9b8b70','#dfc39a',3);ell(240,cy,rx*.74,ry*.72,radial(240,cy,rx,[[0,'#08101d'],[.65,'#193247'],[1,'#585f5c']]),'#c2bd9d',2.5);
  for(let i=0;i<18;i++){const a=i*Math.PI*2/18;ln(`M${240+Math.cos(a)*rx*.74} ${cy+Math.sin(a)*ry*.72}L${240+Math.cos(a)*rx} ${cy+Math.sin(a)*ry}`,'#ded1aa',1.6)}
  if(v==='water'){for(let k=1;k<5;k++)ell(240,cy+8,rx*.12*k,ry*.105*k,null,'#8bd3e1',1.5)}
  if(v==='bucket'){ln('M240 65V230','#e6ce9d',4);ln('M240 78l-8 9 15 9 -15 9 15 9 -15 9 15 9 -15 9 15 9 -15 9 15 9 -15 9 15 9','#b79a70',1.25);
   poly('M213 248Q240 216 267 248L259 289Q240 302 221 289Z',linear(211,228,270,291,['#d0b381','#967650','#5b4c39']),'#e6c998',2);ell(240,247,26,8,'#274c61','#c3c4a4',1.7);ln('M216 249Q240 207 264 249','#ead7ab',2)}
 }
 const FABRIC='M92 235Q146 170 215 191Q275 213 349 174Q369 216 400 267Q335 280 339 349Q275 328 247 384Q191 350 127 371Q153 310 92 235Z';
 function cloth(){
  sky(v==='light'?'morning':'dusk');shadow(240,416,172,40);
  if(v==='folded'||v==='front'){for(let i=0;i<4;i++){const x=102+i*14,y=221+i*31;poly(`M${x} ${y}L${342+i*13} ${y-25}L${382+i*5} ${y+45}L${x+8} ${y+67}Z`,linear(x,y,382,y+67,['#e6dec3','#b7a8a0','#786975']),'#efe3c9',2.3);ln(`M${x+9} ${y+13}L${350+i*10} ${y-8}`,'#f4e8d0',1.7)}return;}
  poly(FABRIC,linear(90,180,390,383,['#efe5c8','#baa6a1','#7f7482','#e1bfa5']),'#f6e4cc',2.8);
  c.save();c.clip(new Path2D(FABRIC));for(let i=0;i<11;i++)ln(`M${95+i*28} ${188-i%3*12}Q${190+i*11} 275 ${111+i*27} 386`,'#d1c2b6',1.5);
  for(let i=0;i<6;i++)ln(`M95 ${214+i*30}Q258 ${228+i*29} 396 ${199+i*32}`,'#e4d7c2',.9);
  c.restore();
  // Only cloth, no wearer, blood, or enacted event.
  if(['torn','back'].includes(v)){poly('M238 197L231 227 247 248 234 273 252 299 246 328 253 356 238 384 215 350 227 326 208 299 225 273 208 247 226 227 218 191Z','#233346','#f1e3cc',2.5)}
  if(v==='light')for(let k=0;k<4;k++)ln(`M${82+k*24} ${407+k*9}Q240 ${362+k*16} ${398-k*24} ${407+k*9}`,'#e7d5a9',1.5);
 }
 function pages(){
  sky('dawn');shadow(240,426,163,32);
  poly('M239 224Q163 175 66 215L75 379Q169 347 239 402Q310 346 405 380L414 215Q326 177 239 224Z',linear(76,177,408,403,['#f4dbae','#bfa67c','#806d5d']),'#ffedcd',2.6);
  ln('M240 219V404','#6c5747',3);for(let i=0;i<8;i++){const y=240+i*17;ln(`M89 ${y-18}Q157 ${y-32} 224 ${y+7}M256 ${y+7}Q322 ${y-32} 391 ${y-18}`,'#d4c09c',1.4)}
  // Purely abstract parallel page texture; no fabricated Arabic writing.
  if(v==='study'){ell(240,174,90,23,null,'#ddc5a1',1.6);for(let k=0;k<9;k++)star(160+k*20,165+Math.sin(k)*9,3,'#e9d8b8')}
  if(v==='light'){poly('M217 218L153 25 327 25 263 218Z',linear(240,25,240,218,['#695347','#bfa588','#f2d4a0']));}
 }
 function wheat(x,y,h,color,seed=0){
  ln(`M${x} ${y}Q${x-8} ${y-h*.49} ${x+7} ${y-h}`,color,1.8);
  for(let j=0;j<9;j++){const yy=y-h+j*h*.061,xx=x+7-j*.75,q=3+j*.38;ell(xx-5,yy,q+1,3.8+j*.08,color);ell(xx+6,yy+4,q,3.6,color);ln(`M${xx-6} ${yy}l-9 -5M${xx+8} ${yy+4}l9 -5`,color,.7)}
  ln(`M${x+4} ${y-h+7}l5 -15`,color,1.1);
 }
 function bag(x,y,s=1,open=false){
  c.save();c.translate(x,y);c.scale(s,s);
  poly('M-20 -50Q-57 -22 -64 23Q-65 62 -41 79Q0 91 41 79Q65 62 64 23Q57 -22 20 -50Z',linear(-60,-50,60,84,['#d9b685','#a77f53','#6b543f']),'#ebcea0',2);
  ln('M-18 -50L-35 -72 0 -62 35 -72 18 -50M-26 -45Q0 -36 26 -45','#e4c28f',2.1);
  if(open){ell(0,-39,26,11,'#44392d','#eed7aa',1.9);for(let k=0;k<18;k++)ell(-22+r()*45,-45+r()*14,2+r()*2,1.1,'#efd28b');}
  for(let j=0;j<8;j++){const y=-30+j*13;ln(`M-43 ${y}Q0 ${y+9} 43 ${y}`,'#c19e71',.85)}
  c.restore();
 }
 function cup(cx,cy,s=1){
  c.save();c.translate(cx,cy);c.scale(s,s);
  poly('M-55 -78Q0 -55 55 -78L42 -19Q22 15 9 20L9 65 34 71V84H-34V71L-9 65V20Q-22 15 -42 -19Z',linear(-55,-78,54,84,['#f3d9a1','#c4a05f','#795a38','#e4bf79']),'#f8e0a9',2.5);
  ell(0,-78,54,13,'#654e36','#f1d5a1',2.2);ell(0,79,34,7,'#ba9254','#f2daa2',1.8);
  for(let j=0;j<3;j++)ln(`M${-43+j*7} ${-51+j*12}Q0 ${-20+j*8} ${43-j*7} ${-51+j*12}`,'#f0cd8b',1.6);
  c.restore();
 }
 function scale(cx,cy,s=1){
  c.save();c.translate(cx,cy);c.scale(s,s);ln('M0 98V-127M-101 -70H101M-12 -103L0 -127 12 -103','#e9c985',4);ell(0,100,46,9,'#ad9056','#efd49d',2);
  for(const x of [-101,101]){ln(`M${x} -70L${x-40} 23M${x} -70L${x+40} 23`,'#e7c98f',1.8);poly(`M${x-44} 22Q${x} 49 ${x+44} 22Z`,linear(x-44,22,x+44,46,['#f0d196','#bb9456','#6e5231']),'#f6deaf',2);}
  disk(0,-71,6,'#ffe5ab');c.restore();
 }
 function coins(x,y,count=7){for(let i=0;i<count;i++){const a=x+(r()-.5)*89,b=y+(r()-.5)*31;ell(a,b,13,5,linear(a-13,b-5,a+13,b+5,['#f4d7a1','#b58f48','#775a37']),'#f9dca5',1.5);ell(a,b,8,2.7,null,'#e4c183',.8);}}
 function grain(){
  if(['granary','storeLow','measure'].includes(v)){architecture('hall');const cnt=v==='storeLow'?2:5;for(let i=0;i<cnt;i++)bag(88+i*76,364+(i%2)*34,.73,true);if(v==='measure')scale(240,244,.8);return;}
  if(['dream','contrast','sevenGreen','sevenDry','ears'].includes(v)){
   sky('night',false);const dry=v==='sevenDry',both=['dream','contrast'].includes(v);
   for(let i=0;i<7;i++)wheat((both?48:63)+i*(both?31:58),411,140+(i%3)*17,dry?'#a58f6e':'#b8c17a',i);
   if(both){for(let i=0;i<7;i++)wheat(273+i*27,421,120+(i%3)*15,'#c6a16c',i);}
   return;
  }
  ridges(v==='dry'?'dusk':v==='rain'?'night':'fertile');const color=v==='dry'?'#ad9270':'#edd38c';
  if(v==='harvest'){bag(155,388,.9,true);bag(323,399,.8,true);for(let i=0;i<115;i++)alpha(.6,()=>ell(102+r()*281,422+r()*52,1.8+r()*2,1.1,'#eed18c'));return;}
  for(let i=0;i<46;i++){let x=12+r()*456,y=390+r()*158,h=35+(y-370)*.48+r()*65;wheat(x,y,h,color,i);}
  if(v==='rain')for(let i=0;i<65;i++)alpha(.36+r()*.4,()=>{let x=r()*W,y=r()*378;ln(`M${x} ${y}l-8 19`,'#a8d7e3',1.2)});
 }
 function market(){
  architecture('hall');shadow(240,444,167,27);
  if(['coins','small'].includes(v)){bag(240,355,.83,true);coins(240,445,v==='small'?4:9);return;}
  scale(240,313,v==='balancedClose'?1.25:1);
  if(['measure','balanced'].includes(v)){bag(94,408,.57,true);bag(386,408,.57,true);for(let j=0;j<15;j++)ell(80+r()*39,338+r()*13,2.3,1.3,'#ead092')}
 }
 function provisions(){
  ridges(v==='closed'?'dusk':'trail');shadow(240,454,184,39);
  if(v==='many'||v==='search'){for(let i=0;i<5;i++)bag(79+i*80,355+(i%2)*38,.68,v==='search'&&i===4);if(v==='search')cup(397,263,.42);return;}
  if(v==='cup'){bag(172,389,.95,true);cup(318,342,.75);return;}
  if(v==='camelLoad'){bag(168,361,1.05);bag(313,361,1.05);ln('M168 300Q240 248 313 300M168 306Q240 264 313 306','#d8bc8d',3);return}
  bag(151,379,.9,v!=='closed');bag(329,398,.78,v==='open');
  if(v==='coins')coins(246,445,9);
 }
 function fruit(){
  sky(v==='grapesRain'?'night':'dawn');shadow(240,447,162,28);
  if(v==='bread'||v==='birds'){ell(240,389,126,37,linear(114,365,366,420,['#b49669','#816347','#4c3b39']),'#ead1a0',2);for(let i=0;i<6;i++){ell(168+i*29,361-(i%2)*16,25,21,linear(0,330,0,390,['#efcc91','#b58a54','#785b48']),'#e9c99a',2)}
   if(v==='birds')for(let i=0;i<7;i++){const x=50+i*61,y=101+(i%3)*19;ln(`M${x-15} ${y+8}Q${x-6} ${y-9} ${x} ${y}Q${x+6} ${y-9} ${x+15} ${y+8}`,'#bad0d8',2)}return;}
  if(v==='plate'){ell(240,353,152,55,linear(88,300,392,400,['#e3d5ab','#a19478','#5c6564']),'#eadcc0',3);
   for(let i=0;i<5;i++){const x=144+i*49,y=341+(i%2)*23;disk(x,y,25,radial(x-6,y-9,36,[[0,'#e7ba6e'],[.62,'#b69153'],[1,'#765c3e']]),'#e3c18d');}
   return;}
  if(v==='cup'){cup(240,315,1.28);return;}
  ln('M244 112Q189 143 209 198T222 239','#abc889',4);poly('M236 156Q169 92 142 154Q188 187 236 156Z','#93aa70','#d1d39c',1.8);
  for(let row=0;row<7;row++){const cnt=7-row*.75;for(let j=0;j<cnt;j++){const x=240+(j-(cnt-1)/2)*29,y=207+row*29+(j%2)*5;disk(x,y,18,radial(x-7,y-7,25,[[0,v==='grapesRain'?'#c5d6b7':'#ced9a0'],[.55,'#789269'],[1,'#3b5f53']]),'#c0d0a6',1.1);}}
  if(v==='grapesRain')for(let i=0;i<46;i++){let x=r()*W,y=r()*350;ln(`M${x} ${y}l-6 15`,'#a6c7d7',1.3)}
 }
 c.fillStyle='#000';c.fillRect(0,0,W,H);
 switch(kind){
 case 'dream':dream();break;case 'sky':deepSky(v);break;case 'pages':pages();break;
 case 'land':if(['ridge','quiet','night','dusk','dawn','twilight','sunrise','golden','fertile'].includes(v))ridges(v);else road(v);break;
 case 'architecture':architecture(v);break;case 'well':well();break;case 'cloth':cloth();break;case 'trade':market();break;case 'provisions':provisions();break;
 case 'fruit':fruit();break;case 'grain':grain();break;case 'vessel':architecture('hall');cup(240,313,v==='found'?1.24:1.04);break;
 default:deepSky('horizon');
 }
}
