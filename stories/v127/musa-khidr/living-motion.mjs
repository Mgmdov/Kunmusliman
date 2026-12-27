const smooth=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)};
export function deformPoint(x,y,art,part,t,_unused,enabled=true){
 if(!enabled)return [x,y];
 if(part===1){const q=smooth(.08,.38,x),w=t*3.6-x*14;return [x+.095*Math.sin(t*.62)-q*.018*(1-Math.cos(w)),y+.05*Math.sin(t*.9)+q*.045*Math.sin(w)];}
 if(part===2){const a=.045*Math.sin(t*.72);return[x*Math.cos(a)-y*Math.sin(a)+.045*Math.sin(t*.32),x*Math.sin(a)+y*Math.cos(a)+.042*Math.sin(t*.81)];}
 if(part===3)return[x+.012*Math.sin(t*.28),y+.008*Math.cos(t*.32)];
 if(art===0){const w=1-smooth(-.10,.18,y),n=1-smooth(-.95,.1,y);return[x+w*(.028+.02*n)*Math.cos(5.8*x+3.1*y-t*1.35),y+w*((.035+.045*n)*Math.sin(5.8*x+3.1*y-t*1.35)+.014*Math.sin(11*x-4.8*y+t*.95))];}
 if(art===2)return[x+.045*Math.sin(t*.72+y*6)+.02*Math.cos(t*.93+x*7),y+.025*Math.cos(t*.55+x*5)];
 if(art===3)return[x+.013*Math.sin(t*.30+y*3),y+.009*Math.cos(t*.3+x*4)];
 const land=1-smooth(-.75,.1,y);return[x+land*.05*Math.sin(t*.27+2*y)+.018*Math.sin(t*.37+y*6),y+land*.022*Math.sin(t*.51+x*4)];
}
export function cameraDepth(t,enabled=true){return enabled?.08+.12*Math.sin(t*.30-.6)+.07*Math.sin(t*.12):0;}
export const GLSL_DEFORM=`
vec2 living(vec2 p,float art,float part){
 if(motionEnabled<.5)return p;
 float x=p.x,y=p.y,t=clock;
 if(part>.5&&part<1.5){float q=smoothstep(.08,.38,x),w=t*3.6-x*14.;return p+vec2(.095*sin(t*.62)-q*.018*(1.-cos(w)),.05*sin(t*.9)+q*.045*sin(w));}
 if(part>1.5&&part<2.5){float a=.045*sin(t*.72);return vec2(x*cos(a)-y*sin(a)+.045*sin(t*.32),x*sin(a)+y*cos(a)+.042*sin(t*.81));}
 if(part>2.5)return p+vec2(.012*sin(t*.28),.008*cos(t*.32));
 if(art<.5){float w=1.-smoothstep(-.10,.18,y),n=1.-smoothstep(-.95,.1,y),a=5.8*x+3.1*y-t*1.35;return p+vec2(w*(.028+.02*n)*cos(a),w*((.035+.045*n)*sin(a)+.014*sin(11.*x-4.8*y+t*.95)));}
 if(art>1.5&&art<2.5)return p+vec2(.045*sin(t*.72+y*6.)+.02*cos(t*.93+x*7.),.025*cos(t*.55+x*5.));
 if(art>2.5)return p+vec2(.013*sin(t*.30+y*3.),.009*cos(t*.3+x*4.));
 float land=1.-smoothstep(-.75,.1,y);return p+vec2(land*.05*sin(t*.27+2.*y)+.018*sin(t*.37+y*6.),land*.022*sin(t*.51+x*4.));
}
`;
