/* Motion (motion-dom 15.0.3 / motion-utils 15.0.0, MIT).
 * Export only the tiny spring sampler; the browser animates native transforms.
 * No extra frame loop, navigation changes, audio, user data or rewards.
 */
import {spring,generateLinearEasing} from '../vendor/motion-15.0.3/spring.mjs';
const MODES=Object.freeze({
 rebound:[340,.12,1.005],
 dismiss:[290,-.06,1],
 dock:[410,.16,1.01],
 icon:[320,.13,1.008],
 deal:[350,.14,1.009]
});
const cache=new Map();
export function motionCurve(kind){
 if(cache.has(kind))return cache.get(kind);
 const [duration,bounce,max]=MODES[kind]||MODES.rebound;
 const model=spring({keyframes:[0,1],duration,bounce});
 const css=generateLinearEasing(t=>{
  if(t<=0)return 0;if(t>=1)return 1;
  return Math.min(max,Math.max(0,model.next(t*duration).value));
 },duration,16);
 cache.set(kind,css);return css;
}
export function installMotionUI(root,css=globalThis.CSS){
 // Safari versions without linear() continue using the original bezier.
 if(!root?.style||!css?.supports?.('transition-timing-function','linear(0, 1)'))return false;
 for(const kind of Object.keys(MODES))root.style.setProperty('--kun-motion-'+kind,motionCurve(kind));
 return true;
}
if(typeof document!=='undefined')installMotionUI(document.documentElement);
