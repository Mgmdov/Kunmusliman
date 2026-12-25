/* Local, light CSS 3D chest mesh. No canvas, raster textures, audio or external dependencies.
 * Geometry: rectangular body, two semicircular end caps and a nine-sided barrel lid.
 * Only decorative markup; does not interact with balances, rewards, probabilities or storage. */
(function(root){
  'use strict';
  const TYPES=new Set(['wooden','silver','gold','emerald']);
  const R=20.5, top=-12.5, facets=9;
  const facetMarkup=Array.from({length:facets},(_,i)=>{
    const angle=-90+180*(i+.5)/facets, phi=angle*Math.PI/180;
    const y=top-R*Math.cos(phi), z=R*Math.sin(phi), tilt=90-angle;
    // The planes are the actual tangent sections of the barrel, not a drawn projection.
    return '<span class="kun-cm-facet" style="--cm-fy:'+y.toFixed(4)+';--cm-fz:'+z.toFixed(4)+';--cm-fa:'+tilt.toFixed(2)+'deg;--cm-fl:'+(.06+.20*Math.cos(phi)).toFixed(3)+'"><i class="kun-cm-facet-piece"></i><i class="kun-cm-facet-piece"></i><i class="kun-cm-facet-piece"></i></span>';
  }).join('');
  const rails='<i class="kun-cm-rail kun-cm-rail-top"></i><i class="kun-cm-rail kun-cm-rail-bottom"></i><i class="kun-cm-rail kun-cm-rail-left"></i><i class="kun-cm-rail kun-cm-rail-right"></i>';
  const studs='<i class="kun-cm-stud kun-cm-stud-tl"></i><i class="kun-cm-stud kun-cm-stud-tr"></i><i class="kun-cm-stud kun-cm-stud-bl"></i><i class="kun-cm-stud kun-cm-stud-br"></i>';
  const ornament='<i class="kun-cm-ornament"></i>';
  function face(name,decor){
    return '<span class="kun-cm-face kun-cm-'+name+'">'+(decor?rails+studs+ornament:'')+(name==='front'?'<i class="kun-cm-medallion"><i class="kun-cm-emblem"></i></i>':'')+'</span>';
  }
  function renderKunChestModel(type,options){
    const id=TYPES.has(type)?type:'wooden';
    const opts=options&&typeof options==='object'?options:{};
    const mode=(opts.large===true?' kun-cm-large':'')+(opts.animated===true?' kun-cm-animated':'');
    return '<span class="kun-chest-model'+mode+'" data-chest-model="'+id+'" aria-hidden="true">'+
      '<span class="kun-cm-shadow"></span><span class="kun-cm-view"><span class="kun-cm-camera">'+
      face('front',true)+face('back',true)+face('left',true)+face('right',true)+face('base',false)+face('rim',false)+
      (opts.animated===true?'<span class="kun-cm-inner-bottom"></span><span class="kun-cm-inner-front"></span><span class="kun-cm-inner-back"></span><span class="kun-cm-inner-left"></span><span class="kun-cm-inner-right"></span>':'')+
      '<span class="kun-cm-lid"><span class="kun-cm-cap kun-cm-cap-l"><i></i></span><span class="kun-cm-cap kun-cm-cap-r"><i></i></span>'+facetMarkup+'</span>'+
      '</span></span></span>';
  }
  if(typeof module==='object'&&module.exports)module.exports={renderKunChestModel};
  if(root){root.renderKunChestModel=renderKunChestModel;root.kunChestModel=renderKunChestModel;}
})(typeof window==='object'?window:null);
