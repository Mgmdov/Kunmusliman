const smooth=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)};
const rot=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
export function deformPoint(x,y,art,part,t,_unused,enabled=true){
 if(!enabled)return [x,y];
 if(part===1){const breath=.014*Math.sin(t*1.6),chest=smooth(-.30,-.04,y)*(1-smooth(.4,.6,x));return[x,y+chest*breath];}
 if(part===2){const [xx,yy]=rot(x,y,.035*Math.sin(t*.58));return[xx+.012*Math.sin(t*.4),yy];}
 if(art===2){const [xx,yy]=rot(x,y,.09*Math.sin(t*.19));return[xx+.012*Math.sin(t*.5+y*4),yy];}
 if(art===0){const f=smooth(-.35,.2,y);return[x+f*.025*Math.sin(t*.35+y*5),y+f*.024*Math.cos(t*.32+x*5)];}
 if(part===3||art===3)return[x+.012*Math.sin(t*.28+y*2),y+.008*Math.cos(t*.32+x*2)];
 const land=1-smooth(-.75,.1,y);return[x+land*.05*Math.sin(t*.27+2*y)+.018*Math.sin(t*.37+y*6),y+land*.022*Math.sin(t*.51+x*4)];
}
export function cameraDepth(t,enabled=true){return enabled?.08+.12*Math.sin(t*.30-.6)+.07*Math.sin(t*.12):0;}
export const GLSL_DEFORM=`
vec2 living(vec2 p,float art,float part){
 if(motionEnabled<.5)return p;
 float x=p.x,y=p.y,t=clock;
 if(part>.5&&part<1.5){float breath=.014*sin(t*1.6),chest=smoothstep(-.30,-.04,y)*(1.-smoothstep(.4,.6,x));return p+vec2(0.,chest*breath);}
 if(part>1.5&&part<2.5){float a=.035*sin(t*.58);return vec2(x*cos(a)-y*sin(a)+.012*sin(t*.4),x*sin(a)+y*cos(a));}
 if(art>1.5&&art<2.5){float a=.09*sin(t*.19);return vec2(x*cos(a)-y*sin(a)+.012*sin(t*.5+y*4.),x*sin(a)+y*cos(a));}
 if(art<.5){float f=smoothstep(-.35,.2,y);return p+vec2(f*.025*sin(t*.35+y*5.),f*.024*cos(t*.32+x*5.));}
 if(part>2.5||art>2.5)return p+vec2(.012*sin(t*.28+y*2.),.008*cos(t*.32+x*2.));
 float land=1.-smoothstep(-.75,.1,y);return p+vec2(land*.05*sin(t*.27+2.*y)+.018*sin(t*.37+y*6.),land*.022*sin(t*.51+x*4.));
}
`;
