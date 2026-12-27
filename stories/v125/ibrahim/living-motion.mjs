// Source and target points share a permanent identity and one running clock.
// Celestial objects travel and rotate as coherent masses, while their textures
// and atmospheric layers use bounded, continuous fields. No particle respawns.
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
const rot=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
export function deformPoint(x,y,art,t,enabled=true){
 if(!enabled)return [x,y];
 if(art===0){
   const f=smooth(-.52,-.30,y),[xx,yy]=rot(x,y-.16,.11*Math.sin(t*.28)+.095*Math.sin(t*.12));
   return [x+f*(xx-x+.025*Math.sin(t*.44)),y+f*(yy+.16-y)+.025*Math.sin(x*5-t*.8)*(1-f)];
 }
 if(art===1||art===2||art===3){
   const cx=art===1?-.008:art===2?.004:0,cy=art===1?.171:art===2?.121:.125;
   const a=x-cx,b=(y-cy)*560/480,r=Math.hypot(a,b);
   const area=1-smooth(art===3?.79:.69,art===3?.94:.87,r);
   let theta=art===1?.16*Math.sin(t*.59):art===2?.24*Math.sin(t*.24):.19*Math.sin(t*.32);
   if(art===3)theta+=.13*Math.sin(r*12-t*1.35);
   const [xx,yy]=rot(a,b,theta);
   const pulse=art===1?1+.07*Math.sin(t*1.25):art===3?1+.047*Math.sin(t*.9+r*11):1;
   const dx=art===1?.115*Math.sin(t*.43):art===2?.13*Math.sin(t*.38):.085*Math.sin(t*.34);
   const dy=art===1?.09*Math.cos(t*.43):art===2?.12*Math.cos(t*.38):.105*Math.cos(t*.34);
   return [x+area*(xx*pulse-a+dx),y+area*((yy*pulse-b)*480/560+dy)];
 }
 const near=1-smooth(-.85,-.33,y),land=1-smooth(-.38,-.22,y),air=smooth(-.33,.16,y);
 return [x+land*(.14+.09*near)*Math.sin(t*.36+near*2)+air*.05*Math.sin(t*.25+y*4),
 y+land*.035*Math.sin(t*.6+x*5+near)+air*.055*Math.sin(t*.32+x*2)];
}
export function cameraDepth(t,enabled=true){return enabled?.08+.17*Math.sin(t*.31-.6)+.06*Math.sin(t*.15):0;}
export const GLSL_DEFORM=`
vec2 living(vec2 p,float art){
 if(motionEnabled<.5)return p;
 float x=p.x,y=p.y,t=clock;
 if(art<.5){
  float f=smoothstep(-.52,-.30,y),a=.11*sin(t*.28)+.095*sin(t*.12);
  vec2 q=vec2(x*cos(a)-(y-.16)*sin(a),x*sin(a)+(y-.16)*cos(a)+.16);
  return p+f*(q-p+vec2(.025*sin(t*.44),0.))+vec2(0.,.025*sin(x*5.-t*.8)*(1.-f));
 }
 if(art<3.5){
  float cx=art<1.5?-.008:art<2.5?.004:0.,cy=art<1.5?.171:art<2.5?.121:.125;
  vec2 p2=vec2(x-cx,(y-cy)*560./480.);float r=length(p2);
  float area=1.-smoothstep(art>2.5?.79:.69,art>2.5?.94:.87,r);
  float th=art<1.5?.16*sin(t*.59):art<2.5?.24*sin(t*.24):.19*sin(t*.32)+.13*sin(r*12.-t*1.35);
  vec2 q=vec2(p2.x*cos(th)-p2.y*sin(th),p2.x*sin(th)+p2.y*cos(th));
  float pulse=art<1.5?1.+.07*sin(t*1.25):art>2.5?1.+.047*sin(t*.9+r*11.):1.;
  float dx=art<1.5?.115*sin(t*.43):art<2.5?.13*sin(t*.38):.085*sin(t*.34);
  float dy=art<1.5?.09*cos(t*.43):art<2.5?.12*cos(t*.38):.105*cos(t*.34);
  return p+area*(vec2((q.x*pulse-p2.x)+dx,(q.y*pulse-p2.y)*480./560.+dy));
 }
 float near=1.-smoothstep(-.85,-.33,y),land=1.-smoothstep(-.38,-.22,y),air=smoothstep(-.33,.16,y);
 return p+vec2(land*(.14+.09*near)*sin(t*.36+near*2.)+air*.05*sin(t*.25+y*4.),
 land*.035*sin(t*.6+x*5.+near)+air*.055*sin(t*.32+x*2.));
}
`;
