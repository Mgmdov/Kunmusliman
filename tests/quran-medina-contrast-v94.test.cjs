const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const css=fs.readFileSync('css/quran-medina.css','utf8');
const colors=fs.readFileSync('css/quran-sajda.css','utf8');
test('Madinah word ink and opaque page follow the reader, not the global app theme',()=>{
  assert.match(css,/body #qrOverlay\[data-reader-theme\] \.qr-medina-fit :is\(quran-madina-html,\.qr-medina-flow\)\{color:var\(--qr-ink,var\(--qr-ayah\)\)!important\}/);
  assert.match(css,/quran-madina-html \*,\.qr-medina-flow \.qr-flow,\.qr-medina-flow \.qr-ay,\.qr-medina-flow \.qr-ay \*\)\{color:inherit!important\}/);
  assert.match(css,/:is\(\.qr-medina-stage,\.qr-medina-track,\.qr-medina-panel\)\{background:var\(--qr-bg\)!important\}/);
  for(const theme of ['light','dark']){
    assert.ok(css.includes('[data-reader-theme="'+theme+'"]{color-scheme:only '+theme+'}'));
    const rule=colors.match(new RegExp('data-reader-theme='+theme+'\\]\\{([^}]+)\\}'))[1];
    const value=k=>rule.match(new RegExp('--qr-'+k+':#([0-9a-f]{3,6})(?:;|$)'))[1];
    const lum=hex=>{if(hex.length===3)hex=hex.split('').map(c=>c+c).join('');return [0.2126,0.7152,0.0722].reduce((n,w,i)=>{const a=parseInt(hex.slice(2*i,2*i+2),16)/255;return n+w*(a<=0.04045?a/12.92:((a+0.055)/1.055)**2.4)},0)};
    const bg=lum(value('bg'));
    for(const ink of ['ayah','emerald','gold','contrast']){
      const fg=lum(value(ink));assert.ok((Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05)>=4.5,theme+' '+ink);
    }
  }
});
