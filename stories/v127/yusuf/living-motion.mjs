const smooth=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)};
export function deformPoint(x,y,art,part,t,_unused,enabled=true){
 if(!enabled)return [x,y];
 // Independent wind and grain/cloth movement; neutral objects stay whole.
 if(part===1){const q=smooth(-.8,.7,y),w=t*1.35+x*9;return[x+q*.029*Math.sin(w),y+q*.018*Math.cos(w-y*5)]}
 if(part===2){const q=smooth(-.8,.6,y);return[x+q*.045*Math.sin(t*.8+y*4+x*6),y+q*.012*Math.cos(t*.8+x*6)]}
 if(part===3)return[x+.005*Math.sin(t*.26+y*4),y+.004*Math.cos(t*.29+x*4)];
 if(art===0){const w=1-smooth(-.12,.28,y);return[x+w*.016*Math.cos(6*x+3*y-t*.95),y+w*.024*Math.sin(6*x+3*y-t*.95)]}
 if(art===2)return[x+.017*Math.sin(t*.30+y*6),y+.011*Math.cos(t*.33+x*5)];
 if(art===3)return[x+.007*Math.sin(t*.25+y*3),y+.006*Math.cos(t*.25+x*4)];
 const land=1-smooth(-.75,.1,y);return[x+land*.026*Math.sin(t*.27+2*y)+.009*Math.sin(t*.37+y*6),y+land*.016*Math.sin(t*.41+x*4)];
}
export function cameraDepth(t,enabled=true){return enabled?.08+.09*Math.sin(t*.23-.6)+.06*Math.sin(t*.11):0;}
export const GLSL_DEFORM=`
vec2 living(vec2 p,float art,float part){
 if(motionEnabled<.5)return p;
 float x=p.x,y=p.y,t=clock;
 if(part>.5&&part<1.5){float q=smoothstep(-.8,.7,y),w=t*1.35+x*9.;return p+vec2(q*.029*sin(w),q*.018*cos(w-y*5.));}
 if(part>1.5&&part<2.5){float q=smoothstep(-.8,.6,y);return p+vec2(q*.045*sin(t*.8+y*4.+x*6.),q*.012*cos(t*.8+x*6.));}
 if(part>2.5)return p+vec2(.005*sin(t*.26+y*4.),.004*cos(t*.29+x*4.));
 if(art<.5){float w=1.-smoothstep(-.12,.28,y),a=6.*x+3.*y-t*.95;return p+vec2(w*.016*cos(a),w*.024*sin(a));}
 if(art>1.5&&art<2.5)return p+vec2(.017*sin(t*.30+y*6.),.011*cos(t*.33+x*5.));
 if(art>2.5)return p+vec2(.007*sin(t*.25+y*3.),.006*cos(t*.25+x*4.));
 float land=1.-smoothstep(-.75,.1,y);return p+vec2(land*.026*sin(t*.27+2.*y)+.009*sin(t*.37+y*6.),land*.016*sin(t*.41+x*4.));
}
`;
