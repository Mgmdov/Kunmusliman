// Analytic deformers for each persistent point cloud. No frame sequence,
// video, respawn, or independent time source. All motion shares the player clock.
const clamp=x=>Math.max(0,Math.min(1,x));
export function smooth(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export function deformPoint(x,y,art,fishPart,clock,travel,enabled=true){
 if(!enabled)return [x,y];
 let dx=0,dy=0;
 if(art===0||art===3){
  const water=1-smooth(-.10,.18,y),near=1-smooth(-.95,.1,y);
  const a=5.8*x+3.1*y-clock*1.35,b=11*x-4.8*y+clock*.95;
  dx=water*(.027+.024*near)*Math.cos(a);
  dy=water*((.036+.06*near)*Math.sin(a)+.019*Math.sin(b));
 }else if(art===1&&fishPart>0){
  const u=clamp((x+.76)/1.69),tail=smooth(.52,1,u),wave=clock*3.1-u*5.7;
  const swim=smooth(.10,.83,travel),scale=.84+.13*Math.sin(Math.PI*swim);
  const bend=(.021+.155*tail)*smooth(.12,.58,u)*Math.sin(wave);
  const fin=fishPart===2?1:0,dorsal=fishPart===3?1:0;
  let xx=x-.085*tail*(1-Math.cos(wave))+.045*fin*Math.sin(clock*2.7+.3);
  let yy=y+bend+.075*fin*Math.sin(clock*2.7+.3)+.025*dorsal*Math.sin(clock*3.1);
  const angle=.035*Math.sin(clock*.72)+.22*smooth(.50,.83,travel);
  dx=(xx*Math.cos(angle)-yy*Math.sin(angle))*scale-x+.18-.34*swim;
  dy=(xx*Math.sin(angle)+yy*Math.cos(angle))*scale-y+.085-.20*swim+.038*Math.sin(clock*1.25);
 }else{
  // Water currents and bubbles in the deep: continuous, layered sway.
  dx=.034*Math.sin(2.5*y+clock*.76)+.016*Math.sin(7*y-clock*.8);
  dy=.022*Math.sin(5.2*x-clock*.84)+.018*Math.cos(3*y+clock*.59);
 }
 return [x+dx,y+dy];
}
export function cameraDepth(travel,enabled=true){
 return enabled?.07+.13*Math.sin(Math.PI*2*clamp(travel)-.48):0;
}
export const GLSL_DEFORM=`
vec2 living(vec2 p,float art,float part){
 if(motionEnabled<.5)return p;
 float x=p.x,y=p.y;
 if(art<.5||art>2.5){
  float water=1.-smoothstep(-.10,.18,y),near=1.-smoothstep(-.95,.1,y);
  float a=5.8*x+3.1*y-clock*1.35,b=11.*x-4.8*y+clock*.95;
  return p+vec2(water*(.027+.024*near)*cos(a),water*((.036+.06*near)*sin(a)+.019*sin(b)));
 }
 if(art<1.5&&part>.5){
  float u=clamp((x+.76)/1.69,0.,1.),tail=smoothstep(.52,1.,u),wave=clock*3.1-u*5.7;
  float swim=smoothstep(.10,.83,sceneTravel),scale=.84+.13*sin(3.14159265*swim);
  float bend=(.021+.155*tail)*smoothstep(.12,.58,u)*sin(wave);
  float fin=step(1.5,part)*(1.-step(2.5,part)),dorsal=step(2.5,part);
  float xx=x-.085*tail*(1.-cos(wave))+.045*fin*sin(clock*2.7+.3);
  float yy=y+bend+.075*fin*sin(clock*2.7+.3)+.025*dorsal*sin(clock*3.1);
  float ang=.035*sin(clock*.72)+.22*smoothstep(.50,.83,sceneTravel),cs=cos(ang),sn=sin(ang);
  return vec2((xx*cs-yy*sn)*scale+.18-.34*swim,(xx*sn+yy*cs)*scale+.085-.20*swim+.038*sin(clock*1.25));
 }
 return p+vec2(.034*sin(2.5*y+clock*.76)+.016*sin(7.*y-clock*.8),.022*sin(5.2*x-clock*.84)+.018*cos(3.*y+clock*.59));
}
`;
