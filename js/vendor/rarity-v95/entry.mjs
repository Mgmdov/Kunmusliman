export {ShaderMount,liquidMetalFragmentShader} from '@paper-design/shaders';
export {playEffects,clearEffects} from '@react-cards-opening/effects';
import {getProject,types} from '@theatre/core';
const tracks={zoom:[[0,1.08],[.6,1.16],[1.35,1.0]],x:[[0,-2],[.6,1.4],[1.35,0]],shine:[[0,.1],[.48,.65],[1.35,0]]};
let trackData={},trackIdByPropPath={};
for(const [k,points] of Object.entries(tracks)){const id='track_'+k;trackIdByPropPath[JSON.stringify([k])]=id;trackData[id]={type:'BasicKeyframedTrack',__debugName:'Motion:'+k,keyframes:points.map(([position,value],i)=>({id:k+'_'+i,position,value,connectedRight:true,handles:[.45,0,.25,1],type:'bezier'}))}}
const state={definitionVersion:'0.4.0',revisionHistory:['KunV95CinemaCard01'],sheetsById:{'Reveal':{staticOverrides:{byObject:{}},sequence:{subUnitsPerUnit:30,length:1.35,type:'PositionalSequence',tracksByObject:{'Motion':{trackData,trackIdByPropPath}}}}}};
let project,sheet,motion;
export async function playCinema(render,alive){
 if(!project){project=getProject('Kun Card Cinema v95',{state});sheet=project.sheet('Reveal');motion=sheet.object('Motion',Object.fromEntries(Object.entries(tracks).map(([k,v])=>[k,types.number(v[0][1])])));}
 await project.ready;if(!alive())return ()=>{};
 sheet.sequence.pause();sheet.sequence.position=0;
 const unsub=motion.onValuesChange(v=>{if(alive())render(v)});let ended=false;
 const stop=()=>{if(ended)return;ended=true;sheet.sequence.pause();unsub();};
 sheet.sequence.play({range:[0,1.35],iterationCount:1}).then(stop,stop);
 return stop;
}
