const smooth=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)};
const rot=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
export function deformPoint(x,y,art,part,t,_unused,enabled=true){
 if(!enabled)return [x,y];
 if(part===1){const wing=smooth(.08,.75,Math.abs(x)),pulse=Math.sin(t*2.7+Math.abs(x)*2.1);return[x*(1-.05*wing*(1-Math.cos(t*2.7)))+.025*Math.sin(t*.6),y+wing*.09*pulse+.035*Math.sin(t*.8)];}
 if(part===2){const u=Math.sin(t*1.1);return[x+.055*u,y+.019*Math.cos(t*2.4+x*6)];}
 if(art===5){const w=1-smooth(-.2,.7,y);return[x+w*.023*Math.sin(t*.9+y*7),y+w*.026*Math.sin(t*1.1+x*9)];}
 if(art===4)return[x+.027*Math.sin(t*.8+y*4),y+.015*Math.cos(t*.7+x*5)];
 if(art===2){const [xx,yy]=rot(x,y,.06*Math.sin(t*.19));return[xx+.024*Math.sin(t*.5+y*4),yy+.02*Math.cos(t*.4+x*3)];}
 if(art===0){const f=smooth(-.35,.2,y);return[x+f*.025*Math.sin(t*.35+y*5),y+f*.024*Math.cos(t*.32+x*5)];}
 if(part===3||art===3)return[x+.012*Math.sin(t*.28+y*2),y+.008*Math.cos(t*.32+x*2)];
 const land=1-smooth(-.75,.1,y);return[x+land*.05*Math.sin(t*.27+2*y)+.018*Math.sin(t*.37+y*6),y+land*.022*Math.sin(t*.51+x*4)];
}
export function cameraDepth(t,enabled=true){return enabled?.08+.12*Math.sin(t*.30-.6)+.07*Math.sin(t*.12):0;}
export const GLSL_DEFORM=`
vec2 living(vec2 p,float art,float part){
 if(motionEnabled<.5)return p;
 float x=p.x,y=p.y,t=clock;
 if(part>.5&&part<1.5){float wing=smoothstep(.08,.75,abs(x)),pulse=sin(t*2.7+abs(x)*2.1);return vec2(x*(1.-.05*wing*(1.-cos(t*2.7)))+.025*sin(t*.6),y+wing*.09*pulse+.035*sin(t*.8));}
 if(part>1.5&&part<2.5)return p+vec2(.055*sin(t*1.1),.019*cos(t*2.4+x*6.));
 if(art>4.5){float w=1.-smoothstep(-.2,.7,y);return p+vec2(w*.023*sin(t*.9+y*7.),w*.026*sin(t*1.1+x*9.));}
 if(art>3.5)return p+vec2(.027*sin(t*.8+y*4.),.015*cos(t*.7+x*5.));
 if(art>1.5&&art<2.5){float a=.06*sin(t*.19);return vec2(x*cos(a)-y*sin(a)+.024*sin(t*.5+y*4.),x*sin(a)+y*cos(a)+.02*cos(t*.4+x*3.));}
 if(art<.5){float f=smoothstep(-.35,.2,y);return p+vec2(f*.025*sin(t*.35+y*5.),f*.024*cos(t*.32+x*5.));}
 if(part>2.5||art>2.5)return p+vec2(.012*sin(t*.28+y*2.),.008*cos(t*.32+x*2.));
 float land=1.-smoothstep(-.75,.1,y);return p+vec2(land*.05*sin(t*.27+2.*y)+.018*sin(t*.37+y*6.),land*.022*sin(t*.51+x*4.));
}
`;
