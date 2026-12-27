import {ARTS} from './story-data.mjs';
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
export function artPose(art,local=0,next=art,blend=0,reduced=false){
 if(reduced)return{scale:1,x:0,y:0,depth:0};
 const pose=(i,u)=>{const a=ARTS[i],c=a.camera,t=ease(u);return [mix(c[0],c[1],t),mix(c[2],c[3],t),mix(c[4],c[5],t),a.kind==='flood'?.14+(a.storm||0)*.05:a.kind==='build'?.11:.055]};
 const a=pose(art,local),b=pose(next,0);const [scale,x,y,depth]=a.map((v,i)=>mix(v,b[i],blend));return{scale,x,y,depth};
}
// Shared analytic field in CPU fallback and WebGL. Persistent glyph identity
// never changes. Rain wraps beyond the viewing field, not within the image.
export function deformPoint(x,y,tag,t,pivot=[0,0],storm=0,boatMotion=0,enabled=true){
 if(!enabled)return[x,y];
 if(tag===1){const near=clamp((.55-y)*.77),a=x*7.1+y*3.1-t*(1.16+.4*storm),b=x*13-y*3+t*.92;return[x+(.014+.028*near+.018*storm)*Math.cos(a),y+(.019+.045*near+.045*storm)*Math.sin(a)+.012*Math.sin(b)]}
 if(tag===2&&boatMotion){const a=(.025+.075*storm)*Math.sin(t*1.72)+.018*Math.cos(t*.8),xx=x-pivot[0],yy=y-pivot[1],cs=Math.cos(a),sn=Math.sin(a);return[pivot[0]+xx*cs-yy*sn+.019*Math.sin(t*.49),pivot[1]+xx*sn+yy*cs+(.025+.032*storm)*Math.sin(t*1.72+.65)]}
 if(tag===3){const q=((y+1.55-t*(.52+.40*storm))%3.1+3.1)%3.1-1.55;return[x+.055*Math.sin(t*.75+y*2),q]}
 if(tag===4)return[x+.055*Math.sin(t*.22+y*2.7),y+.012*Math.sin(t*.31+x*3.2)];
 if(tag===6)return[x+.006*Math.sin(t*.51+y*3),y+.005*Math.cos(t*.43+x*3)];
 if(tag===0)return[x+.013*Math.sin(t*.13+y*3),y+.009*Math.sin(t*.16+x*2)];
 return[x,y];
}
export const GLSL_DEFORM=`
vec2 living(vec2 p,float tag,vec2 pivot,float storm,float boatMotion){
 if(motionEnabled<.5)return p;
 float x=p.x,y=p.y,t=clock;
 if(tag>.5&&tag<1.5){
  float near=clamp((.55-y)*.77,0.,1.);float a=x*7.1+y*3.1-t*(1.16+.4*storm),b=x*13.-y*3.+t*.92;
  return p+vec2((.014+.028*near+.018*storm)*cos(a),(.019+.045*near+.045*storm)*sin(a)+.012*sin(b));
 }
 if(tag>1.5&&tag<2.5&&boatMotion>.5){float a=(.025+.075*storm)*sin(t*1.72)+.018*cos(t*.8),cs=cos(a),sn=sin(a);vec2 q=p-pivot;return pivot+vec2(q.x*cs-q.y*sn,q.x*sn+q.y*cs)+vec2(.019*sin(t*.49),(.025+.032*storm)*sin(t*1.72+.65));}
 if(tag>2.5&&tag<3.5){float yy=mod(y+1.55-t*(.52+.40*storm),3.1)-1.55;return vec2(x+.055*sin(t*.75+y*2.),yy);}
 if(tag>3.5&&tag<4.5)return p+vec2(.055*sin(t*.22+y*2.7),.012*sin(t*.31+x*3.2));
 if(tag>5.5)return p+vec2(.006*sin(t*.51+y*3.),.005*cos(t*.43+x*3.));
 if(tag<.5)return p+vec2(.013*sin(t*.13+y*3.),.009*sin(t*.16+x*2.));
 return p;
}
`;
