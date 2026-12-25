// Local adapter for creating the original scene specification. No third-party generator code.
export const hex=s=>s, rgba=(r,g,b,a)=>'#'+[r,g,b,a].map(v=>(v??255).toString(16).padStart(2,'0')).join(''), PropertyKey={x:'x',y:'y',rotation:'rotation',scaleX:'scaleX',scaleY:'scaleY'};
export class RiveFile{
 constructor(){this.scene={groups:[],shapes:[],animations:[]};this.counter=0}
 id(name){return (name||'object').replace(/[^a-zA-Z0-9]/g,'-')+'-'+this.counter++}
 addArtboard(o){this.scene.artboard=o;return {id:null}}
 addNode(p,o){const g={id:this.id(o.name),x:o.x??0,y:o.y??0,...(p.id?{parent:p.id}:{}),...(o.rotation!==undefined?{rotation:o.rotation*180/Math.PI}:{}),...(o.scaleX!==undefined?{scaleX:o.scaleX}:{}),...(o.scaleY!==undefined?{scaleY:o.scaleY}:{})}; this.scene.groups.push(g);return g}
 addShape(p,o){const s={id:this.id(o.name),x:o.x??0,y:o.y??0,...(p.id?{parent:p.id}:{}),z:this.scene.shapes.length};this.scene.shapes.push(s);return s}
 addEllipse(s,o){Object.assign(s,{type:'ellipse',width:o.width,height:o.height});}
 addRectangle(s,o){Object.assign(s,{type:'rect',width:o.width,height:o.height,cornerRadius:o.cornerRadius||0});}
 addPointsPath(s,o){Object.assign(s,{type:'polygon',closed:o.closed,points:[]});return s.points}
 addVertex(points,o){points.push({x:o.x,y:o.y})}
 addFill(s){s.fill={};return s.fill}
 addStroke(s,o){s.stroke={thickness:o.thickness??1,join:'round',color:'#ffffff'};return s.stroke}
 addSolidColor(p,c){p.color=c}
 addLinearGradient(p,o){p.gradient={type:'linear',start:{x:o.startX,y:o.startY},end:{x:o.endX,y:o.endY},stops:[]};return p.gradient}
 addRadialGradient(p,o){let g=this.addLinearGradient(p,o);g.type='radial';return g}
 addGradientStop(g,o){g.stops.push({position:o.position,color:o.color})}
 addLinearAnimation(a,o){const anim={name:o.name,fps:o.fps,duration:o.duration,loop:o.loop,tracks:[]};this.scene.animations.push(anim);return anim}
 addKeyedObject(a,target){return {animation:a,target:target.id}}
 addKeyedProperty(o,k){const t={target:o.target,property:k,keyframes:[]};o.animation.tracks.push(t);return t}
 addKeyFrameDouble(t,o){t.keyframes.push({frame:o.frame,value:t.property==='rotation'?o.value*180/Math.PI:o.value,easing:'linear'})}
}
