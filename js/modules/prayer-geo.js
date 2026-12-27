/* Isolated v119 prototype. No network, storage, analytics, or browser permission call.
 * Boundary data is a separate, attributable, reviewed input. */
(function(root,factory){
  if(typeof module==='object'&&module.exports) module.exports=factory();
  else root.KunPrayerGeo=factory();
})(typeof globalThis==='undefined'? this:globalThis,function(){
  'use strict';
  const datePattern=/^\d{4}-\d{2}-\d{2}$/;
  const hhmm=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
  const timeKeys=['fajr','sunrise','dhuhr','asr','maghrib','isha'];
  function validDay(day){
    return typeof day==='string'&&datePattern.test(day)&&!Number.isNaN(Date.parse(day+'T00:00:00Z'))&&new Date(day+'T00:00:00Z').toISOString().slice(0,10)===day;
  }
  function officialDay(row, date, city, source, settings={}){
    if(!validDay(date)||row?.date!==date||row.city!==city||row.source!==source) return null;
    if(source==='assolat'&&(String(settings.method)!=='14'||String(settings.school)!=='0'||row.dhuhr!=='12:30'))return null;
    if(!['assolat','moscow-cathedral'].includes(source))return null;
    if(source==='moscow-cathedral'&&(city!=='moscow'||String(settings.method)!=='14'||String(settings.school)!=='0'))return null;
    let prev='';
    const timings={};
    for(const k of timeKeys){
      if(typeof row[k]!=='string'||!hhmm.test(row[k])||row[k]<=prev)return null;
      timings[k[0].toUpperCase()+k.slice(1)]=date+'T'+row[k]+':00+03:00';
      prev=row[k];
    }
    return {timings,date:{gregorian:{date:date.split('-').reverse().join('-')}},meta:{timezone:'Europe/Moscow',officialSource:source,officialCity:city}};
  }
  function pointInRing(lng,lat,ring){
    let inside=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const [x,y]=ring[i],[u,v]=ring[j];
      if((y>lat)!==(v>lat)&&lng<(u-x)*(lat-y)/(v-y)+x)inside=!inside;
    }return inside;
  }
  function pointInPolygon(lng,lat,poly){
    return Array.isArray(poly)&&poly.length>0&&pointInRing(lng,lat,poly[0])&&!poly.slice(1).some(r=>pointInRing(lng,lat,r));
  }
  function polygons(geometry){
    return geometry?.type==='Polygon'?[geometry.coordinates]:geometry?.type==='MultiPolygon'?geometry.coordinates:[];
  }
  // Local projection for small administrative polygons; conservative uncertainty:
  // distance to every outer or hole edge, and an extra margin for source simplification.
  function edgeDistance(lng,lat,ring){
    const scaleX=111195*Math.cos(lat*Math.PI/180),scaleY=111195;
    let min=Infinity;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const [x,y]=[(ring[i][0]-lng)*scaleX,(ring[i][1]-lat)*scaleY];
      const [u,v]=[(ring[j][0]-lng)*scaleX,(ring[j][1]-lat)*scaleY];
      const dx=u-x,dy=v-y,t=Math.max(0,Math.min(1,-(x*dx+y*dy)/(dx*dx+dy*dy||1)));
      min=Math.min(min,Math.hypot(x+t*dx,y+t*dy));
    }return min;
  }
  function validCoord(lat,lng){return Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=90&&Math.abs(lng)<=180;}
  function matchLocation({latitude:lat,longitude:lng,accuracy}={},features=[]){
    if(!validCoord(lat,lng)||!Number.isFinite(accuracy)||accuracy<0||accuracy>25000)return null;
    const matches=[];
    for(const f of features){
      const p=f?.properties;
      if(!p||typeof p.id!=='string'||typeof p.city!=='string'||!p.city||!validCoord(p.center?.lat,p.center?.lng))continue;
      if(!Array.isArray(f.bbox)||f.bbox.length!==4||lng<f.bbox[0]||lat<f.bbox[1]||lng>f.bbox[2]||lat>f.bbox[3])continue;
      const polys=polygons(f.geometry);
      for(const poly of polys){
        if(!pointInPolygon(lng,lat,poly))continue;
        if(!pointInPolygon(p.center.lng,p.center.lat,poly)&&!polys.some(q=>pointInPolygon(p.center.lng,p.center.lat,q)))continue;
        const margin=Number.isFinite(p.boundaryMarginMeters)?Math.max(0,p.boundaryMarginMeters):100;
        if(Math.min(...poly.map(r=>edgeDistance(lng,lat,r)))<=accuracy+margin)continue;
        // Only allowlisted district/city fields and PUBLIC centroid are returned.
        matches.push({id:p.id,city:p.city,district:p.district||'',country:p.country||'',regionCode:p.regionCode,lat:p.center.lat,lng:p.center.lng,geoPolicy:'public-centroid-v1'});
        break;
      }
    }
    if(matches.length!==1)return null;
    return matches[0];
  }
  function sanitizeCalculatedDay(data){
    const timings={};
    for(const key of timeKeys){
      const k=key[0].toUpperCase()+key.slice(1);
      if(typeof data?.timings?.[k]!=='string')return null;
      timings[k]=data.timings[k];
    }
    const date=data?.date?.gregorian?.date,timezone=data?.meta?.timezone;
    if(typeof date!=='string'||typeof timezone!=='string')return null;
    return {timings,date:{gregorian:{date}},meta:{timezone}};
  }
  return Object.freeze({officialDay,matchLocation,sanitizeCalculatedDay});
});
