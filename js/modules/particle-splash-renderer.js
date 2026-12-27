/* KunMusliman continuous-assembly live particle renderer. No media playback. */
(function(){'use strict';
window.kunCreateParticleRenderer=function(canvas,data,forceCanvas=false){
 const N=data.count,b=atob(data.shape),points=new Float32Array(N*3),timing=new Float32Array(N*2),seeds=new Float32Array(N);
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 const contour=[[403,375],[441,377],[451,387],[453,399],[462,398],[468,415],[477,431],[491,448],[499,461],[496,481],[484,490],[470,490],[466,530],[473,621],[488,745],[467,752],[451,761],[406,760],[367,750],[371,680],[371,585],[365,563],[357,544],[361,496],[361,472],[373,453],[388,444],[402,441],[404,420],[401,399]];
 const inside=(x,y)=>{let hit=false;for(let i=0,j=contour.length-1;i<contour.length;j=i++){const [xi,yi]=contour[i],[xj,yj]=contour[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)hit=!hit}return hit};
 const rand=i=>((Math.imul(i+1,2654435761)>>>0)%100000)/100000;
 // Each particle has one permanent destination and one arrival time. No stage-to-stage remapping.
 for(let i=0;i<N;i++){
  const o=i*5,j=i*3,x=(b.charCodeAt(o)+256*b.charCodeAt(o+1))/65535,y=(b.charCodeAt(o+2)+256*b.charCodeAt(o+3))/65535;
  points[j]=x*2-1;points[j+1]=1-y*2;points[j+2]=b.charCodeAt(o+4)/255;seeds[i]=rand(i);
  const title=y>.84, person=inside(x*540,y*960);
  let arrival,flight;
  if(title){arrival=7.15+(x*.85)+rand(i+N)*.5;flight=.78;}
  else if(person){arrival=.12+clamp((y-.392)/.41)*1.6+rand(i+N)*.7;flight=.9;}
  else{arrival=3.15+clamp((.78-y)/.72)*2.1+rand(i+N)*.85;flight=1.1;}
  timing[i*2]=arrival;timing[i*2+1]=flight;
 }
 const camera=t=>{const k=ease((t-2.15)/4.3);return {cx:.58*(1-k),cy:-.015*(1-k),zoom:1+2.35*(1-k)}};
 const gl=forceCanvas?null:canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:false,premultipliedAlpha:false,powerPreference:'low-power'});
 let paint,resize,dispose=()=>{},pixelRatio=1,backend='webgl';
 if(gl){
  const vs=`
  attribute vec3 target;attribute vec2 arrival;attribute float seed;
  uniform vec2 scale,center;uniform float clock,zoom,pixel;
  varying float intensity;varying float opacity;varying float twinkle;
  void main(){
   float k=smoothstep(arrival.x,arrival.x+arrival.y,clock);
   float phase=seed*6.2831853;
   vec2 direction=vec2(cos(phase),sin(phase));float drift=(1.-k)*(.025+.055*fract(seed*41.7));
   vec2 pos=target.xy+direction*drift;
   intensity=target.z;opacity=k;
   twinkle=.90+.10*sin(clock*1.35+phase*7.);
   gl_Position=vec4((pos-center)*scale*zoom,0.,1.);
   gl_PointSize=(.82+target.z*1.52)*pixel*(.7+fract(seed*12.7)*.55)*mix(1.,1.8,clamp((zoom-1.)/2.35,0.,1.));
  }`;
  const fs=`
  precision mediump float;varying float intensity;varying float opacity;varying float twinkle;
  void main(){vec2 q=gl_PointCoord-.5;float r=length(q);
   float core=1.-smoothstep(.07,.43,r);float halo=exp(-r*r*13.)*.23;
   float light=(core+halo)*(0.30+intensity*0.68)*twinkle*opacity;
   vec3 gold=mix(vec3(.64,.25,.045),vec3(1.,.84,.46),clamp(intensity*1.08,0.,1.));
   gl_FragColor=vec4(gold,light);
  }`;
  function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
  const program=gl.createProgram();const vert=shader(gl.VERTEX_SHADER,vs),frag=shader(gl.FRAGMENT_SHADER,fs);gl.attachShader(program,vert);gl.attachShader(program,frag);gl.linkProgram(program);gl.deleteShader(vert);gl.deleteShader(frag);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const buffers=[];function bind(name,arr,sz){const loc=gl.getAttribLocation(program,name),buffer=gl.createBuffer();buffers.push(buffer);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,sz,gl.FLOAT,false,0,0)}
  bind('target',points,3);bind('arrival',timing,2);bind('seed',seeds,1);
  const u={};for(const key of ['scale','center','clock','zoom','pixel'])u[key]=gl.getUniformLocation(program,key);
  gl.clearColor(0,0,0,1);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.disable(gl.DEPTH_TEST);
  resize=()=>{pixelRatio=Math.min(devicePixelRatio||1,2.25);canvas.width=Math.round((canvas.clientWidth||innerWidth)*pixelRatio);canvas.height=Math.round((canvas.clientHeight||innerHeight)*pixelRatio);gl.viewport(0,0,canvas.width,canvas.height);const ratio=canvas.width/canvas.height,base=9/16;gl.uniform2f(u.scale,Math.min(1,base/ratio),Math.min(1,ratio/base));gl.uniform1f(u.pixel,pixelRatio)};
  dispose=()=>{buffers.forEach(b=>gl.deleteBuffer(b));gl.deleteProgram(program)};
  paint=ms=>{const t=ms/1000,c=camera(t);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(u.clock,t);gl.uniform2f(u.center,c.cx,c.cy);gl.uniform1f(u.zoom,c.zoom);gl.drawArrays(gl.POINTS,0,N)};
 }else{
  backend='canvas';const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('canvas');
  resize=()=>{pixelRatio=Math.min(devicePixelRatio||1,2);canvas.width=Math.round((canvas.clientWidth||innerWidth)*pixelRatio);canvas.height=Math.round((canvas.clientHeight||innerHeight)*pixelRatio)};
  paint=ms=>{const t=ms/1000,c=camera(t),w=canvas.width,h=canvas.height,ratio=w/h,sx=Math.min(1,(9/16)/ratio),sy=Math.min(1,ratio/(9/16));ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);ctx.fillStyle='#ffd38c';for(let i=0;i<N;i+=2){const j=i*3,k=ease((t-timing[2*i])/timing[2*i+1]);if(!k)continue;const phase=seeds[i]*Math.PI*2,drift=(1-k)*.05;ctx.globalAlpha=(.28+.7*points[j+2])*k;ctx.fillRect(w/2+(points[j]-c.cx+Math.cos(phase)*drift)*w/2*sx*c.zoom,h/2-(points[j+1]-c.cy+Math.sin(phase)*drift)*h/2*sy*c.zoom,1.15*pixelRatio,1.15*pixelRatio)}ctx.globalAlpha=1};
 }

 const audit=ms=>{const t=ms/1000;let visible=0,settled=0,alpha=0;for(let i=0;i<N;i++){const k=ease((t-timing[2*i])/timing[2*i+1]);visible+=k>0;settled+=k===1;alpha+=k}return {visible,settled,alpha,camera:camera(t)}};
 return {paint,resize,dispose,backend,count:N,audit};
};
})();
