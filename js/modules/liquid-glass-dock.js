/*! Liquid Glass UI, Copyright (c) 2026 Bilal Abdullah Gürşen, MIT; see vendor/liquid-glass/LICENSE */
(()=>{function ze(n,e,{omega:u,zeta:f},i){let h=n.x-e;if(f>.9995){let k=n.v+u*h,M=Math.exp(-u*i);n.x=e+(h+k*i)*M,n.v=(n.v-u*k*i)*M}else{let k=u*Math.sqrt(1-f*f),M=(n.v+f*u*h)/k,p=Math.exp(-f*u*i),b=Math.cos(k*i),E=Math.sin(k*i),R=(h*b+M*E)*p;n.x=e+R,n.v=p*k*(M*b-h*E)-f*u*R}let T=Math.max(1,Math.abs(e)),x=Math.abs(n.x-e)<5e-4*T&&Math.abs(n.v)<.005*T;return x&&(n.x=e,n.v=0),!x}var vt={amount:3.55,stack:3,select:.45,selectReach:1.6,selectSpread:1.2,selectLeave:.5,reach:1.65,spread:3,hold:.2,riseSpeed:60,fadeSpeed:5.5,spreadSpeed:5,cover:.9,coverUntil:.1,coverFadeSpeed:10,halo:.35},V={line:1,band:.7,depth:.58,fall:1,soft:1,gain:1.8,dim:.65,under:.08,underFull:.24,reach:.55,reachMin:24,reachMax:96,near:.25,mid:.35,far:.4,bounce:.6,tint:1,fade:600},on={...vt,reach:.7,spread:.7,riseSpeed:24,coverUntil:.5},Co={hold:.05,riseSpeed:90,fadeSpeed:11,spreadSpeed:10},_n={...vt,stack:3.5,hold:.5},Zo={...on,stack:_n.stack,hold:_n.hold},Ee={on:!0,strength:.3,strengthDark:.16,press:1,size:.9,sizeMin:36,sizeMax:180,rise:.24,riseBounce:.2,fade:.42},lt={press:{omega:16,zeta:.6},hoverX:{omega:17,zeta:.42},hoverY:{omega:12,zeta:.34},dropletOut:{omega:5,zeta:.72},dropletIn:{omega:13,zeta:.7},budBody:{omega:9,zeta:.6},budOut:{omega:10.8,zeta:.75},budIn:{omega:31.46,zeta:1},slide:{omega:14,zeta:.75},drag:{omega:40,zeta:.999}},ue={on:!0,smallUntil:72,smallReach:4,smallReachPerPx:.15,reach:3,reachPerPx:.04,reachMax:10,resistance:.55,follow:.18,followPerPx:5e-4,release:.5,releaseBounce:.42,stretch:.5,stretchPerSpeed:7e-5,stretchPerDrift:5e-5,smallStretchMax:.2,stretchMax:.12,driftIn:12,driftOut:10},_e={on:!0,reach:1.2,reachMin:2,reachMax:6,light:.07,lightFade:1};function Fo(n){return _e.on?Math.min(Math.max(_e.reach*n,_e.reachMin),Math.max(_e.reachMin,_e.reachMax)):0}var nn=new WeakSet;function Hn(n,e,u=.55){return e>0?Math.sign(n)*e*(1-1/(Math.abs(n)*u/e+1)):0}var zt=(n,e,u)=>n+(e-n)*u,W=(n,e=0,u=1)=>Math.max(e,Math.min(u,n)),Gt=(n,e,u)=>{let f=W((u-n)/(e-n));return f*f*(3-2*f)};var Ao=n=>!!n&&n!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(n)&&!/\/\s*0\)$/.test(n);function $n(n){for(let e=n;e;e=e.parentElement){let u=getComputedStyle(e).backgroundColor;if(Ao(u))return u}return getComputedStyle(document.documentElement).colorScheme.includes("dark")?"black":"white"}var Do=120,Vn=["uDrops[0]","uDrops[1]","uDrops[2]","uDrops[3]"],Po=`#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`,No=`#version 300 es
precision highp float;
uniform sampler2D uWas, uNext;
uniform vec4 uMix;
out vec4 o;
void main() {
  vec2 st = gl_FragCoord.xy / vec2(textureSize(uNext, 0)) + uMix.xy;
  o = mix(textureLod(uWas, st, 0.0), texelFetch(uNext, ivec2(gl_FragCoord.xy), 0), uMix.z);
}
`,Go=`#version 300 es
precision highp float;
uniform vec2 uSize, uCenter, uHalf, uLightDir, uRoom;
uniform float uUnit, uDevicePx, uRadius, uBevel, uBodyX, uBand, uFieldRadius;
// The body's four corners, where they differ (GlassLens.corners): top left, top right, bottom
// right, bottom left. uCorners is their radius, uFieldCorners the radius the bend follows at each
// (as uRadius and uFieldRadius, which all four equal on every other glass).
uniform vec4 uCorners, uFieldCorners;
uniform vec3 uDrop;
// More droplets (GlassLens.droplets), four at most: centre, radius, bridge softness.
uniform vec4 uDrops[4];
uniform float uDropCount;
uniform vec4 uBlob;
uniform vec2 uBlobShape, uBlobNeck, uBlobFade;
uniform float uRim, uCaustic, uInner, uTopRefl, uTopBase, uRimWidth, uFresnel;
uniform float uShadow, uShadowSoft, uShadowOffset, uShadowFlush;
uniform float uLightMix, uEdgeClear;
uniform vec3 uSurface, uColor, uBorder;
uniform float uBorderWidth, uBorderAlpha;
// An outline (GlassLens.outline): its colour and opacity, and its width.
uniform vec4 uOutline;
uniform float uOutlineWidth;
uniform sampler2D uBack, uFront;
uniform float uTextured, uRefract, uMag, uDisp, uBlurCenter, uBlurEdge, uBlurShift, uFrost, uFrostBlur, uFrostMix;
uniform float uFrostEdge, uSaturation, uBendCurve, uEdgeBand;
uniform vec2 uRadial;
uniform vec4 uBezel;
uniform float uBezelShine;
uniform vec4 uGlow;
uniform vec2 uGlowHalo;
uniform float uGlowBlob;
uniform vec4 uLight;
uniform vec4 uBlobMat;
uniform vec4 uBlobLine;
uniform vec4 uBlobLook;
// The frost of large glass, worked out beforehand at a fraction of the size (FROST_PASS in the
// engine). uFrostPass.x: 0 = no such picture, the frost is worked out here as ever; 1 = this draw
// is that picture; 2 = this draw reads it. Then how many pixels one of its texels covers each
// way, and 1 / (that x the picture's size), to find a pixel in it.
uniform sampler2D uFrostPic;
uniform vec4 uFrostPass;
// How many halvings smaller the picture of the page was painted (BACK_SKIP in the engine): its
// mip levels are read that many lower.
uniform float uBackSkip;
uniform float uCssPx;
uniform sampler2D uAround;
uniform vec4 uAroundBox;
uniform float uAroundScale, uReach;
uniform vec4 uMirror, uSeen;
uniform vec2 uBounce;
uniform float uFall, uSoft;
uniform vec2 uUnder;
// The glass this one melts into (COHESION), up to four, in this glass's design units. uNear: centre
// (from the lens centre) and half size. uNearShape: corner radius, the radius its bend follows (as
// uFieldRadius), the bridge's softness, bevel. What the two share across the bridge: uNearTint
// (tint colour and how much of it covers clear glass, or the colour of tinted glass), uNearLine
// (rim line colour and opacity), uNearLook (bend, 1 = clear, rim line width, cursor light angle),
// uNearShade (shadow, its softness and offset, its design unit in this glass's), uNearMirror (as
// uMirror.z, uReach and uSoft, and how much it mirrors, \xD7 this glass's) and the light of a press,
// uNearGlow and uNearLight (as uGlow and uLight).
// uNearPair: 1 = that glass's canvas lies over this one's; how joined the two are (0 = apart, 1 =
// the bridge between them has some body: the light of a press on either fills both).
uniform float uNearCount;
uniform vec4 uNear[4], uNearShape[4], uNearTint[4], uNearLine[4], uNearLook[4], uNearShade[4], uNearMirror[4], uNearGlow[4], uNearLight[4];
uniform vec2 uNearPair[4];
// How far the light of a press runs into the glass it reaches before it has faded (\xD7 its half height).
uniform float uNearFade;
out vec4 outColor;

// design units -> texture uv (textures are uploaded flipped: top row at v = 1)
vec2 toUv(vec2 d) {
  vec2 q = d * uUnit;
  return clamp(vec2(q.x / uSize.x, 1.0 - q.y / uSize.y), vec2(0.0005), vec2(0.9995));
}
vec3 backdrop(vec2 st, float lod) {
  vec4 c = textureLod(uBack, st, max(lod - uBackSkip, 0.0));
  return c.rgb + (1.0 - c.a) * uSurface;
}
// What surrounds the glass (GlassLens.reflection), at a point of the canvas in design units and
// blurred over spread. Where the picture is empty, or there is none, it is the surface colour.
vec3 around(vec2 d, float spread) {
  vec2 st = clamp((d - uAroundBox.xy) / uAroundBox.zw, vec2(0.002), vec2(0.998));
  vec4 c = textureLod(uAround, vec2(st.x, 1.0 - st.y), log2(max(spread * uAroundScale, 1.0)));
  return c.rgb + (1.0 - c.a) * uSurface;
}
// Frosted glass: the backdrop under a gaussian blur of deviation sigma (design units),
// gathered from 32 taps on a golden-angle spiral out to 2.5 deviations. Each tap reads a
// mip about as wide as the gap between taps, so the frost stays smooth while the backdrop moves.
vec3 frosted(vec2 p, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    float w = exp(-0.5 * r * r / (sigma * sigma));
    sum += backdrop(toUv(p + r * vec2(cos(a), sin(a))), lod) * w;
    total += w;
  }
  return sum / total;
}
// The sharp bend: the backdrop at p pushed by bend, its colours split slightly.
vec3 bent(vec2 p, vec2 bend, float split, float lod) {
  return vec3(
    backdrop(toUv(p + bend * (1.0 + split)), lod).r,
    backdrop(toUv(p + bend), lod).g,
    backdrop(toUv(p + bend * (1.0 - split)), lod).b);
}
float roundRect(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
// The body: a rounded box with a radius of its own in each corner. (The four distances agree
// where the quadrants meet: away from a corner, a rounded box does not depend on its radius.)
float bodyRect(vec2 p, vec4 r) {
  return roundRect(p, uHalf, p.x < 0.0 ? (p.y < 0.0 ? r.x : r.w) : (p.y < 0.0 ? r.y : r.z));
}
float melt(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (a - b) / k, 0.0, 1.0);
  return mix(a, b, h) - k * h * (1.0 - h);
}
// The glass shape: a pill body, smoothly unioned with a separating droplet.
float bodyShape(vec2 p) {
  float body = bodyRect(p - vec2(uBodyX, 0.0), uCorners);
  if (uDrop.y > 0.0) {
    float d = length(p - vec2(uDrop.x, 0.0)) - uDrop.y;
    float k = max(uDrop.z, 1e-3);
    float h = clamp(0.5 + 0.5 * (d - body) / k, 0.0, 1.0);
    body = mix(d, body, h) - k * h * (1.0 - h);
  }
  // A row of droplets: each melts into the body and the droplets before it, so they leave as a chain.
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uDropCount) break;
    body = melt(length(p - uDrops[i].xy) - uDrops[i].z, body, max(uDrops[i].w, 1e-3));
  }
  return body;
}
// ...and with the optional second box (uBlobShape.y = its bridge softness, 0 = none).
float blobSoft(vec2 p) {
  float k = uBlobShape.y;
  if (uBlobNeck.y > 0.0) {
    float n = (p.x - uBlobNeck.x) / uBlobNeck.y;
    // A peaked falloff: as the softness drops, the bridge thins into a thread before it breaks.
    k *= exp(0.2 - sqrt(n * n + 0.04));
  }
  // On a small body the bridge belongs to the side that faces the second box: towards the far
  // edge the softness fades out (uBlobFade: how much, and how far in), or it raises a ridge there.
  if (uBlobFade.x > 0.0) {
    float back = smoothstep(-uHalf.y, -uHalf.y + 2.0 * uHalf.y * max(uBlobFade.y, 0.01), p.y * sign(uBlob.y));
    k *= mix(1.0, back, uBlobFade.x);
  }
  return max(k, 1e-3);
}
// The glass's own shape: the body, its droplet and its blob.
float selfShape(vec2 p) {
  float s = bodyShape(p);
  if (uBlobShape.y <= 0.0) return s;
  return melt(roundRect(p - uBlob.xy, uBlob.zw, uBlobShape.x), s, blobSoft(p));
}
// A glass this one melts into (COHESION): a rounded box.
float nearBox(int i, vec2 p) {
  return roundRect(p - uNear[i].xy, uNear[i].zw, uNearShape[i].x);
}
// The shape: its own, melted into every glass within reach.
float shape(vec2 p) {
  float s = selfShape(p);
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uNearCount) break;
    s = melt(nearBox(i, p), s, max(uNearShape[i].z, 1e-3));
  }
  return s;
}
// What casts the drop shadow: the body alone once a blob has a glass of its own.
float caster(vec2 p) {
  return uBlobShape.y > 0.0 && uBlobLine.z > 0.5 ? bodyShape(p) : shape(p);
}
// The body with corners at least as round as the bend is deep (see uBand in main).
float field(vec2 p) {
  float f = bodyRect(p - vec2(uBodyX, 0.0), uFieldCorners);
  if (uBlobShape.y > 0.0) f = melt(roundRect(p - uBlob.xy, uBlob.zw, uBlobShape.x), f, blobSoft(p));
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uNearCount) break;
    f = melt(roundRect(p - uNear[i].xy, uNear[i].zw, uNearShape[i].y), f, max(uNearShape[i].z, 1e-3));
  }
  return f;
}
// The reference darkens linear colour; on sRGB values the same factor is k^(1/2.2).
float dim(float k) { return pow(clamp(k, 0.0, 1.0), 1.0 / 2.2); }
vec3 dim(vec3 k) { return pow(clamp(k, 0.0, 1.0), vec3(1.0 / 2.2)); }
float height(vec2 p, float bevel) {
  float t = pow(clamp(-shape(p) / bevel, 0.0, 1.0), 1.0 / 1.4);
  return sqrt(1.0 - (1.0 - t) * (1.0 - t));
}
// Radial bend (the SVG card's): towards the centre, strongest at the rim, fading over the
// half size. uRadial is the full bend per axis (design units); uEdgeBand / 0.35 = bendDepth.
float radialRatio(float d) {
  return clamp(1.0 - abs(d) / (min(uHalf.x, uHalf.y) * uEdgeBand / 0.35), 0.0, 1.0);
}
// d = shape(q): the caller has it already.
vec2 radialBend(vec2 q, float d) {
  vec2 c = q - vec2(uBodyX, 0.0);
  float k = pow(radialRatio(d), uBendCurve) * smoothstep(1.5 * uCssPx, -0.5 * uCssPx, d);
  return -c / max(length(c), 1e-4) * k * uRadial;
}
// Frost after the bend: every tap is bent on its own, and taps outside the glass are left
// out (the SVG filter saw nothing beyond the card), so the rim keeps its colour.
vec3 frostedRadial(vec2 q, float dq, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    vec2 t = q + r * vec2(cos(a), sin(a));
    // One shape per tap: it masks the tap and bends it.
    float dt = shape(t);
    float w = exp(-0.5 * r * r / (sigma * sigma)) * step(dt, 0.0);
    sum += backdrop(toUv(uCenter + t + radialBend(t, dt)), lod) * w;
    total += w;
  }
  return total > 1e-4 ? sum / total : backdrop(toUv(uCenter + q + radialBend(q, dq)), lod);
}
// How much of the frost this deep in the glass is read from the picture (0 = worked out here).
// Within four of the picture's texels of the rim it is worked out in full: it changes too fast
// there for a smaller picture. The picture fades in over the inner half of that band.
float frostDeep(float d) {
  if (uFrostPass.x < 1.5) return 0.0;
  float band = 4.0 * uFrostPass.y * uDevicePx;
  return 1.0 - smoothstep(-band, -0.5 * band, d);
}
vec3 frostPicture() {
  return texture(uFrostPic, gl_FragCoord.xy * uFrostPass.zw).rgb;
}

void main() {
  // The frost's own pass draws one texel for every uFrostPass.y pixels each way, and a little
  // past the rim, so that a pixel on the rim finds its neighbours in the picture.
  bool pre = uFrostPass.x > 0.5 && uFrostPass.x < 1.5;
  vec2 fc = pre ? gl_FragCoord.xy * uFrostPass.y : gl_FragCoord.xy;
  float frostReach = pre ? 1.0 + 2.0 * uFrostPass.y * uDevicePx : 1.0;
  vec2 px = vec2(fc.x, uSize.y - fc.y);
  vec2 local = px / uUnit - uCenter;
  float dist = shape(local);

  // Melted into other glass (COHESION), both canvases draw one body: each its own side of the line
  // where the two glasses are as near (side: how much nearer the nearest neighbour is here). What
  // the look depends on is shared across the bridge: a neighbour takes r / (1 + \u03A3 r) of it, none
  // deep in this glass, half on that line, all of it deep in its own glass. Both canvases work out
  // the same values on the line, so it does not show. Without neighbours, each is this glass's own.
  float side = -1.0;
  float share = 1.0;
  float mine = dist;
  float nearTotal = 1.0;
  float nearT[4] = float[4](0.0, 0.0, 0.0, 0.0);
  float nearD[4] = float[4](0.0, 0.0, 0.0, 0.0);
  float scale = 1.0;
  float bevel = uBevel;
  float refract = uRefract;
  float blurShift = uBlurShift;
  float shadowAmount = uShadow;
  float shadowSoft = uShadowSoft;
  float shadowOffset = uShadowOffset;
  float ny = local.y / uHalf.y;
  float nx = (local.x - uBodyX) / uHalf.x;
  float ly = local.y;
  vec2 lightDir = uLightDir;
  vec3 lineColor = uBorder;
  float lineAlpha = step(1e-4, uBorderWidth) * uBorderAlpha;
  float lineWidth = uBorderWidth;
  vec3 mirrorShape = vec3(uMirror.z, uReach, uSoft);
  float glowNear = 0.0;
  float lightNear = 0.0;
  float ownLight = 1.0;
  if (uNearCount > 0.0) {
    mine = selfShape(local);
    float nearest = 1e9;
    float sumScale = 1.0;
    float sumBevel = uBevel;
    float sumRefract = uRefract;
    vec3 sumShadow = vec3(uShadow, uShadowSoft, uShadowOffset);
    vec3 sumPlace = vec3(ny, nx, ly);
    vec2 sumDir = uLightDir;
    vec3 sumLine = uBorder * lineAlpha;
    float sumAlpha = lineAlpha;
    float sumWidth = uBorderWidth * lineAlpha;
    vec3 sumMirror = mirrorShape;
    float apartAll = 0.0;
    float glowJoined = 0.0;
    float lightJoined = 0.0;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      float d = nearBox(i, local);
      nearD[i] = d;
      nearest = min(nearest, d);
      // How far this point has gone over to the neighbour: 0 to 1 across the bridge's softness.
      float t = clamp(0.5 + (mine - d) / max(uNearShape[i].z, 1e-3), 0.0, 1.0);
      nearT[i] = t;
      float r = t / max(1.0 - t, 1e-4);
      nearTotal += r;
      vec4 n = uNear[i];
      sumScale += r * uNearShade[i].w;
      sumBevel += r * uNearShape[i].w;
      sumRefract += r * uNearLook[i].x;
      sumShadow += r * uNearShade[i].xyz;
      sumPlace += r * vec3((local.y - n.y) / n.w, (local.x - n.x) / n.z, local.y - n.y);
      sumDir += r * vec2(cos(uNearLook[i].w), sin(uNearLook[i].w));
      float a = uNearLine[i].w;
      sumLine += r * a * uNearLine[i].rgb;
      sumAlpha += r * a;
      sumWidth += r * a * uNearLook[i].z;
      sumMirror += r * uNearMirror[i].xyz;
      // The light of a press on either glass: shared like the rest while they are apart, and all of
      // it everywhere once they are joined, so it runs on through the whole body.
      // ...fading as it goes deeper into this glass from the line between them, as a reflection would.
      float join = uNearPair[i].y * exp(-max(d - mine, 0.0) / max(uHalf.y * uNearFade, 0.5));
      float apart = r * (1.0 - join);
      apartAll += apart;
      vec2 gd = (local - uNearGlow[i].xy) / max(uNearGlow[i].z, 1.0);
      float glow = uNearGlow[i].w * exp(-dot(gd, gd));
      float light = uNearLight[i].w * max(1.0 - length(local - uNearLight[i].xy) / max(uNearLight[i].z, 1e-3), 0.0);
      glowNear += apart * glow;
      lightNear += apart * light;
      glowJoined += join * glow;
      lightJoined += join * light;
    }
    side = mine - nearest;
    share = clamp(0.5 - side / (4.0 * uDevicePx), 0.0, 1.0);
    // Lengths built into the look (in design units) follow the shared design unit.
    scale = sumScale / nearTotal;
    bevel = sumBevel / nearTotal;
    refract = sumRefract / nearTotal;
    blurShift = uBlurShift + log2(max(scale, 1e-3));
    shadowAmount = sumShadow.x / nearTotal;
    shadowSoft = sumShadow.y / nearTotal;
    shadowOffset = sumShadow.z / nearTotal;
    ny = sumPlace.x / nearTotal;
    nx = sumPlace.y / nearTotal;
    ly = sumPlace.z / nearTotal;
    if (dot(sumDir, sumDir) > 1e-6) lightDir = normalize(sumDir);
    lineAlpha = sumAlpha / nearTotal;
    if (sumAlpha > 1e-4) {
      lineColor = sumLine / sumAlpha;
      lineWidth = sumWidth / sumAlpha;
    }
    mirrorShape = sumMirror / nearTotal;
    glowNear = glowNear / nearTotal + glowJoined;
    lightNear = lightNear / nearTotal + lightJoined;
    ownLight = 1.0 - apartAll / nearTotal;
  }

  // Drop shadow: tight + ambient, kept near the glass, faded before the canvas edge.
  float vFade = smoothstep(-0.1, 0.9, ny) * 0.92 + 0.08;
  // (uShadowFlush: the shadow is whole from the edge on, with no lighter band between it and the glass.)
  float outside = mix(smoothstep(-4.0 * scale, 14.0 * scale, dist), 1.0, uShadowFlush);
  float near = 1.0 - smoothstep(-6.0 * scale, shadowSoft, caster(local - vec2(0.0, shadowOffset)));
  float far = 1.0 - smoothstep(-10.0 * scale, shadowSoft * 1.5, caster(local - vec2(0.0, shadowOffset * 1.6)));
  // (uRoom: what the canvas keeps at its sides and top for the glass alone. The shadow ends before it.)
  float border = min(min(px.x - uRoom.x, px.y - uRoom.y), min(uSize.x - px.x - uRoom.x, uSize.y - px.y));
  float sh = clamp((near + far) * shadowAmount * vFade * outside, 0.0, 0.85) * smoothstep(0.0, 14.0, border);
  // One glass over the other, the upper one's shadow falls across the line between the two, onto
  // the lower one's side, and the shared place (ny) there says "above my middle: no shadow": the
  // shadow would stop at the line. So stacked glasses each cast their own shadow whole, on both
  // sides of the line, as two that have not melted do (see share below). stacked: 0 for glasses
  // side by side, where nothing of this is done, to 1 for one right over the other.
  float stacked = 0.0;
  if (uNearCount > 0.0) {
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      vec4 n = uNear[i];
      float gapX = abs(n.x - uBodyX) - uHalf.x - n.z;
      float gapY = abs(n.y) - uHalf.y - n.w;
      stacked = max(stacked, smoothstep(0.0, 1.0, (gapY - gapX) / max(min(uHalf.y, n.w), 1e-3)));
    }
    if (stacked > 0.0) {
      bool alone = uBlobShape.y > 0.0 && uBlobLine.z > 0.5;
      vec2 nearAt = local - vec2(0.0, uShadowOffset);
      vec2 farAt = local - vec2(0.0, uShadowOffset * 1.6);
      float ownNear = 1.0 - smoothstep(-6.0, uShadowSoft, alone ? bodyShape(nearAt) : selfShape(nearAt));
      float ownFar = 1.0 - smoothstep(-10.0, uShadowSoft * 1.5, alone ? bodyShape(farAt) : selfShape(farAt));
      float ownFade = smoothstep(-0.1, 0.9, local.y / uHalf.y) * 0.92 + 0.08;
      float ownOutside = mix(smoothstep(-4.0, 14.0, mine), 1.0, uShadowFlush);
      float own = clamp((ownNear + ownFar) * uShadow * ownFade * ownOutside, 0.0, 0.85) * smoothstep(0.0, 14.0, border);
      sh = mix(sh, own, stacked);
    }
  }
  vec4 outsideCol = vec4(0.0, 0.0, 0.0, 1.0 - dim(1.0 - sh));

  // Glow (see below): its strength here. It stays inside the glass unless a halo is asked for
  // (uGlowHalo: 1 = around the body, 2 = around the blob; and how much).
  float glowAt = 0.0;
  if (uGlow.w > 0.0) {
    vec2 gd = (local - uGlow.xy) / max(uGlow.z, 1.0);
    glowAt = uGlow.w * exp(-dot(gd, gd));
    if (uGlowHalo.x > 0.5) {
      // Past that edge it brightens the page the same way: the page's own colour at its
      // brightest, laid over just thick enough to lift the surface colour to L^(1 / (1 + halo)).
      float edgeDist = uGlowHalo.x > 1.5 ? roundRect(local - uBlob.xy, uBlob.zw, uBlobShape.x) : bodyRect(local - vec2(uBodyX, 0.0), uCorners);
      float halo = glowAt * uGlowHalo.y * exp(-max(edgeDist, 0.0) / 28.0) * smoothstep(0.0, 14.0, border);
      float pageL = max(dot(uSurface, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
      float pageMax = max(max(uSurface.r, uSurface.g), uSurface.b);
      float cover = clamp((pow(pageL, 1.0 / (1.0 + halo)) / pageL - 1.0) * pageMax / max(1.0 - pageMax, 1e-3), 0.0, 1.0);
      outsideCol = vec4(uSurface / max(pageMax, 1e-3) * cover, cover + outsideCol.a * (1.0 - cover));
    }
  }

  // Outside the glass the shadow (and the halo) is the whole pixel: about half of every canvas
  // stops here, before the bevel, the bend and the light are worked out.
  float aa = max(fwidth(dist), 1e-4);
  float mask = 1.0 - smoothstep(-aa, aa, dist);
  // Past the line, the neighbour's own canvas draws the body: here only this glass's share of the
  // shadow the two cast together. Along the line the two canvases cross-fade over a few px: the
  // one beneath draws its glass a little past the line, and the one above fades in over it, so
  // what little the two pictures differ by (each blurs its own picture of the page) does not show
  // as a line. cover: how much of the glass this canvas draws here.
  float cover = 1.0;
  if (uNearCount > 0.0) {
    // (Stacked, each casts its own shadow on both sides: see stacked above.)
    outsideCol *= stacked > 0.0 ? mix(share, 1.0, stacked) : share;
    float fade = 4.0 * uCssPx;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      float s = mine - nearD[i];
      if (uNearPair[i].x > 0.5) cover *= step(s, fade + 2.0 * uDevicePx);
      else cover *= smoothstep(fade, -fade, s);
    }
    if (cover <= 0.0 && !pre) {
      outColor = outsideCol * (1.0 - mask);
      return;
    }
  }
  if (mask <= 0.0 && !pre) {
    outColor = outsideCol;
    return;
  }

  // The lighting belongs to the body. A melted blob takes none of it (no reflection, inner
  // shading, rim light or caustic): its face stays flat, and the light fades out where it begins.
  float lit = 1.0;
  if (uBlobShape.y > 0.0) lit = 1.0 - smoothstep(-2.0, 8.0, bodyRect(local - vec2(uBodyX, 0.0), uCorners));
  // A blob with a glass of its own: its tint, frost and bend take over where the light leaves.
  float own = (1.0 - lit) * uBlobLine.z;
  float frostCover = mix(uFrost, uBlobMat.x, own);
  float frostBlur = mix(uFrostBlur, uBlobMat.y, own);
  float bendCurve = mix(uBendCurve, uBlobMat.z, own);
  float edgeBand = mix(uEdgeBand, uBlobMat.w, own);

  // Surface normal from the bevel height field.
  float e = 1.25 * scale;
  float h = height(local, bevel);
  vec2 grad = vec2(height(local + vec2(e, 0.0), bevel) - h, height(local + vec2(0.0, e), bevel) - h) / e;
  vec3 normal = normalize(vec3(-grad * 42.0 * scale, 1.0));
  float depth = clamp(1.0 - h, 0.0, 1.0);
  float edge = 1.0 - smoothstep(0.0, bevel * edgeBand, -dist);
  vec2 dir = normalize(vec2(shape(local + vec2(e, 0.0)) - dist, shape(local + vec2(0.0, e)) - dist) + 1e-6);

  vec3 glass;
  if (uTextured > 0.5 && uBezel.x > 0.0) {
    // Bezel bend (Glisse's optics, MIT). uBezel: the bevel's width, the pull at the very edge
    // (design units), the zoom, and how far apart the colours are read along the pull.
    // The way in from the rim turns smoothly round each corner: that of a shape whose corners
    // are at least as round as the bevel is wide (the field; see uFieldRadius).
    float fd = field(local);
    vec2 way = normalize(vec2(field(local + vec2(e, 0.0)) - fd, field(local + vec2(0.0, e)) - fd) + 1e-6);
    float x = clamp(-dist / uBezel.x, 0.0, 1.0);
    float pull = uBezel.y * (1.0 - sqrt((2.0 - x) * x));
    vec2 middle = uCenter + vec2(uBodyX, 0.0);
    vec2 base = middle + (local - vec2(uBodyX, 0.0)) / uBezel.z - way * pull;
    vec2 spread = way * pull * uBezel.w;
    // (Read apart by under a fifth of a device px, the colours are one reading.)
    bool split = dot(spread, spread) * uUnit * uUnit >= 0.04;
    if (frostBlur > 0.0 && dist < frostReach) {
      // Frosted: each colour gathers its own patch, where the weight of its readings lies.
      // (Deep in large glass it is read from the frost's own picture, as on every other bend.)
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) {
        vec3 here = split
          ? vec3(frosted(base + spread * 0.7778, frostBlur).r, frosted(base, frostBlur).g, frosted(base - spread * 0.7778, frostBlur).b)
          : frosted(base, frostBlur);
        frost = mix(here, frost, deep);
      }
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = frost;
    } else if (split) {
      // Seven readings along the bend: red weighted to the far end, blue to the near, green
      // between, each as soft as the readings are apart, so the colours run into each other.
      float wide = max(log2(max(length(spread) * uUnit / 3.0, 1.0)), 0.0);
      vec3 a = backdrop(toUv(base + spread), wide);
      vec3 b = backdrop(toUv(base + spread * 0.6667), wide);
      vec3 c = backdrop(toUv(base + spread * 0.3333), wide);
      vec3 d = backdrop(toUv(base), wide);
      vec3 f = backdrop(toUv(base - spread * 0.3333), wide);
      vec3 g = backdrop(toUv(base - spread * 0.6667), wide);
      vec3 k = backdrop(toUv(base - spread), wide);
      glass = vec3(
        (a.r + b.r * 0.6667 + c.r * 0.3333) * 0.5,
        (b.g * 0.3333 + c.g * 0.6667 + d.g + f.g * 0.6667 + g.g * 0.3333) / 3.0,
        (f.b * 0.3333 + g.b * 0.6667 + k.b) * 0.5);
    } else {
      glass = backdrop(toUv(base), 0.0);
    }
    if (uSaturation != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, uSaturation), 0.0);
  } else if (uTextured > 0.5 && (uRadial.x > 0.0 || uRadial.y > 0.0)) {
    // Radial bend, then frost: the old SVG card's rim.
    float ratio = radialRatio(dist);
    float sharpLod = max(uBlurShift, 0.0);
    if (uFrostBlur > 0.0 && dist < frostReach) {
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) frost = mix(frostedRadial(local, dist, uFrostBlur * mix(1.0, uFrostEdge, pow(ratio, 1.3))), frost, deep);
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = uFrostMix < 1.0 ? mix(bent(uCenter + local, radialBend(local, dist), uDisp * 0.35, sharpLod), frost, uFrostMix) : frost;
    } else {
      glass = bent(uCenter + local, radialBend(local, dist), uDisp * 0.35, sharpLod);
    }
    if (uSaturation != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, uSaturation), 0.0);
  } else if (uTextured > 0.5) {
    // Refraction: magnify the middle, bend inwards at the rim, split colours slightly.
    // A lens with square corners (uBand > 0) bends deeper than its corner radius. The
    // bend then follows a shape whose corners are at least that round: on the real
    // shape its direction would break along the diagonals. Mask and light keep the real shape.
    float bendEdge = edge;
    vec2 bendDir = dir;
    if (uBand > 0.0) {
      float fd = field(local);
      bendDir = normalize(vec2(field(local + vec2(e, 0.0)) - fd, field(local + vec2(0.0, e)) - fd) + 1e-6);
      bendEdge = 1.0 - smoothstep(0.0, uBand, -fd);
    }
    vec2 magnified = local / (uMag * h + 1.0);
    vec2 bend = -bendDir * refract * pow(bendEdge, bendCurve);
    float split = uDisp * 0.35 * (1.0 - own);
    float lod = max(mix(uBlurCenter, uBlurEdge, pow(bendEdge, 1.3)) + blurShift, 0.0);
    vec2 at = uCenter + magnified;
    if (frostBlur > 0.0 && dist < frostReach) {
      // Frosted (inside the glass only: outside, nothing of it shows). The frost hides the
      // colour split, so one bent point is enough; uFrostMix lets the sharp bend show through.
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) frost = mix(frosted(at + bend, frostBlur * mix(1.0, uFrostEdge, pow(bendEdge, 1.3))), frost, deep);
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = uFrostMix < 1.0 ? mix(bent(at, bend, split, lod), frost, uFrostMix) : frost;
    } else {
      glass = bent(at, bend, split, lod);
    }
    // Vibrancy: what shows through, more (or less) saturated; a blob's own glass has its own.
    float vivid = mix(uSaturation, uBlobLook.w, own);
    if (vivid != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, vivid), 0.0);
  } else {
    // Tinted glass: its own colour in the middle, thinning towards the rim.
    glass = mix(uSurface, uColor, 1.0 - edge * uEdgeClear);
  }

  // (The frost's own pass ends here: where there is no frost, its picture is empty.)
  if (pre) {
    outColor = vec4(0.0);
    return;
  }

  // Top reflection.
  float top = ((1.0 - smoothstep(-0.05, 0.75, ny)) * (1.0 - nx * 0.12) * uTopRefl * 0.6 + uTopBase) * lit;
  vec3 topDim = dim(1.0 - vec3(1.0, 1.0, 0.72) * top);
  glass *= topDim;
  vec3 seenThrough = glass;

  // Frosted resting state: a still lens is the flat highlight colour.
  glass = mix(glass, mix(uColor, uBlobLook.rgb, own), frostCover * step(0.5, uTextured));
  // Melted into a neighbour (COHESION), the glass turns into that one's tint or colour across the
  // bridge. Clear glass beside tinted turns all the way by the line, for the tinted side cannot
  // draw what lies behind: that one keeps its own look, and the clear side meets it there.
  float mirrorShare = 1.0;
  if (uNearCount > 0.0) {
    vec3 sumLook = glass;
    float sumW = 1.0;
    float sumMirrors = 1.0;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      bool clearNear = uNearLook[i].y > 0.5;
      float t = clearNear == (uTextured > 0.5) ? nearT[i] : (clearNear ? 0.0 : min(1.0, 2.0 * nearT[i]));
      float w = t / max(1.0 - t, 1e-4);
      vec3 look = clearNear ? mix(seenThrough, uNearTint[i].rgb, uNearTint[i].a) : mix(uSurface, uNearTint[i].rgb, 1.0 - edge * uEdgeClear) * topDim;
      sumLook += w * look;
      sumW += w;
      sumMirrors += w * uNearMirror[i].w;
    }
    glass = sumLook / sumW;
    // What it mirrors is shared the same way: towards tinted glass, which mirrors nothing, it fades
    // out. Each canvas mirrors its own picture of the surroundings, so the mirror fades out across
    // the bridge too, to nothing on the line: the middle of one body mirrors nothing anyway.
    mirrorShare = sumMirrors / sumW;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      mirrorShare *= 1.0 - 4.0 * nearT[i] * (1.0 - nearT[i]);
    }
  }

  // Inner shading: just inside the rim, a wide band on the left, a deep ring.
  float up = clamp(-dir.y, 0.0, 1.0);
  float right = clamp(dir.x, 0.0, 1.0);
  float left = clamp(-dir.x, 0.0, 1.0);
  float down = clamp(dir.y, 0.0, 1.0);
  float inner = uInner * lit;
  float innerBand = smoothstep(bevel * -0.19, bevel * -0.024, dist);
  glass *= dim(1.0 - innerBand * (up + left * 0.6 + right * 0.3 + down * 0.15) * inner * 2.2);
  float deepBand = smoothstep(bevel * -0.73, bevel * -0.13, dist);
  glass *= dim(1.0 - deepBand * left * inner * 2.0);
  float hx = (dist + bevel * 0.45) / (bevel * 0.26);
  float ring = exp(-hx * hx);
  glass *= dim(1.0 - ring * (right * 0.9 + up * 0.5 + left * 0.4 + down * 0.3) * inner * 1.5);

  // Rim light + fresnel; leans a little towards the cursor when there is one.
  float fresnel = pow(clamp(1.0 - normal.z, 0.0, 1.0), 6.0);
  float rimW = max(uDevicePx * 1.1, scale) * uRimWidth;
  float rimLine = 1.0 - smoothstep(0.0, rimW * 1.6, abs(dist + rimW * 1.8));
  float fall = exp(-(ly / (30.0 * scale)) * (ly / (30.0 * scale)));
  float studio = right * right * fall * 0.9 + down * down * 0.2 + left * left * 0.55;
  float lightCos = dot(dir, lightDir);
  float facing = clamp(lightCos, 0.0, 1.0);
  float away = clamp(-lightCos, 0.0, 1.0);
  float aimed = facing * facing * 0.9 + away * away * 0.55;
  float lean = uLightMix * 0.4;
  float rimDir = mix(studio, aimed, lean);
  float front = mix(right, facing, lean);
  float back = mix(left, away, lean);
  // What this point of the glass mirrors. The bevel is a curved mirror: its very edge looks far
  // out, the way the rim faces there, and the look shortens with depth, down to nothing at the
  // band's inner end (uMirror.z). So a neighbour's picture is squeezed into the rim, deepest
  // where it is nearest and thinner as the rim turns away from it: a crescent on a round glass,
  // on a pill a band that tapers round the ends. Each point gathers a soft patch of the
  // surroundings (uSoft wide) at three places along its look, so the picture has no hard edge.
  // What the glass lies on is gathered the same way on the rim's inner side, as far in as the
  // look goes out (no further than the glass's shorter half): the mirror shows what differs from
  // that, so a picture the glass lies on is not taken for a neighbour. It counts once it differs
  // from the page's surface by more than a neighbour's colour can reach in through those soft
  // patches (uUnder: from where, and where in full): on a plain page it is the surface itself.
  float into = clamp(-dist / mirrorShape.x, 0.0, 1.0);
  float look = mirrorShape.y * (1.0 - into);
  vec2 rimAt = uCenter + local - dir * dist;
  vec2 across = vec2(-dir.y, dir.x) * mirrorShape.z * 0.7;
  bool mirrors = uMirror.x + uMirror.y > 0.0 && into < 1.0;
  float inside = min(uHalf.x, uHalf.y);
  vec3 seen = vec3(0.0);
  vec3 under = mirrors ? vec3(0.0) : uSurface;
  for (int i = 0; i < 3; i++) {
    float ahead = look * (0.4 + 0.3 * float(i));
    vec2 at = rimAt + dir * ahead;
    seen += (around(at, mirrorShape.z) * 0.4 + around(at + across, mirrorShape.z) * 0.3 + around(at - across, mirrorShape.z) * 0.3) * uSeen[i];
    if (mirrors) {
      vec2 below = rimAt - dir * min(ahead, inside);
      under += (around(below, mirrorShape.z) * 0.4 + around(below + across, mirrorShape.z) * 0.3 + around(below - across, mirrorShape.z) * 0.3) * uSeen[i];
    }
  }
  vec3 lies = abs(under - uSurface);
  under = mix(uSurface, under, smoothstep(uUnder.x, uUnder.y, max(max(lies.r, lies.g), lies.b)));
  // The light is white where it lands; the far side and the bottom are lit by what bounces back
  // from the surroundings, and take their colour (white from anything dark or grey).
  float seenMax = max(max(seen.r, seen.g), seen.b);
  vec3 bounce = mix(vec3(1.0), seen / max(seenMax, 1e-3), smoothstep(0.08, 0.5, seenMax) * uBounce.y);
  vec3 rimCol = mix(vec3(1.0), bounce, down * 0.6);
  rimCol = mix(rimCol, bounce * uBounce.x, back * 0.85);
  glass += rimCol * (rimLine * rimDir * uRim + fresnel * front * uFresnel * step(0.001, uRim)) * lit;

  // Reflection: the rim mirrors what differs from what the glass lies on (the page's surface, or
  // the picture under it). A neighbour of another colour shows on the rim that faces it; a darker
  // one dims it a little. What lies under the glass itself shows through it and is mirrored
  // nowhere: the tint covers the glass to its edge.
  // (uMirror: on the line, in the band inside it, that band's depth, the dimming. uSeen.w: the gain.)
  // much: how far what is seen differs from what is under; hue: that difference at full strength.
  vec3 differs = (seen - under) * uSeen.w;
  float much = max(max(abs(differs.r), abs(differs.g)), abs(differs.b));
  vec3 hue = differs / max(much, 1e-4);
  much = min(much, 1.0);
  // On the rim it is the rim light's own line, no thicker; the band begins inside that line.
  float band = pow(1.0 - into, uFall) * uMirror.y * smoothstep(0.0, rimW * 1.8, -dist);
  float mirror = min(lit * max(rimLine * uMirror.x, band), 1.0) * much * mirrorShare;
  // What it lacks of the colour under the glass is taken out of the glass; then the glass is
  // lifted towards the neighbour's colour: dark glass mirrors it on any page.
  glass *= 1.0 - max(-hue, 0.0) * mirror * uMirror.w;
  glass += max(clamp(under + hue, 0.0, 1.0) - glass, 0.0) * mirror;

  // Glow: light let in at one point, fading smoothly with distance. It brightens whatever glass
  // is near, evenly from the middle to the rim, a melted blob included (the halo is above),
  // unless the light is kept to the body (uGlowBlob: how much of it the blob takes).
  // Melted, the light of a press on a neighbour runs on into this side of the bridge.
  float glassL = max(dot(glass, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
  float glowHere = glowAt * mix(uGlowBlob, 1.0, lit);
  if (uNearCount > 0.0) glowHere = glowHere * ownLight + glowNear;
  glass *= pow(glassL, 1.0 / (1.0 + glowHere)) / glassL;

  // Pointer light (LIGHT): white laid over the glass, strongest where the press landed and falling
  // off evenly to nothing at its radius. (uLight: its centre, its radius, how white.)
  float white = uLight.w > 0.0 ? uLight.w * max(1.0 - length(local - uLight.xy) / max(uLight.z, 1e-3), 0.0) : 0.0;
  if (uNearCount > 0.0) white = white * ownLight + lightNear;
  if (white > 0.0) glass = mix(glass, vec3(1.0), min(white, 1.0));

  // Caustic: warm light gathering inside the bottom edge.
  glass += vec3(1.0, 0.92, 0.86) * smoothstep(0.72, 0.98, depth) * down * uCaustic * lit;

  // Bordered body (outline buttons): a flat line just inside the edge.
  glass = mix(glass, lineColor, smoothstep(-lineWidth - aa, -lineWidth + aa, dist) * lineAlpha);
  // An outline on the very edge, over that line: what is left of the line shows just inside it.
  if (uOutlineWidth > 0.0) glass = mix(glass, uOutline.rgb, smoothstep(-uOutlineWidth - aa, -uOutlineWidth + aa, dist) * uOutline.a);
  // The light on a bezel's rim (Glisse's, as iOS draws it): a line brightest at the very edge
  // and gone 1.22px in, slightly bowed. A light from the upper left lights the left side and the
  // top, its echo the right side and the bottom; it fades out over the corners between and is a
  // little wider on the two it faces.
  if (uBezelShine > 0.0) {
    float toLight = abs(dir.x + dir.y);
    float along = max(-dist, 0.0) / (1.22 * uCssPx * sqrt(max(1.0, toLight)));
    if (along < 1.0) glass = mix(glass, vec3(1.0), uBezelShine * pow(min(1.0, toLight), 1.5) * (1.0 - pow(along, 1.5)));
  }
  // ...and the line of a blob with its own glass, in its own shade.
  glass = mix(glass, vec3(uBlobLine.w), smoothstep(-uBlobLine.x - aa, -uBlobLine.x + aa, dist) * uBlobLine.y * own);
  vec4 col = mix(outsideCol, vec4(clamp(glass, 0.0, 1.0), 1.0), mask * cover);
  // Front layer (selected labels) sits on the frosted pill and fades as the lens clears.
  vec4 fg = texture(uFront, gl_FragCoord.xy / uSize) * mask * cover * uFrost * step(0.5, uTextured);
  outColor = fg + col * (1.0 - fg.a);
}
`;function Oo(){let n=document.createElement("canvas"),e=n.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!e)return null;let u=(t,o)=>{let r=e.createShader(t);return r?(e.shaderSource(r,o),e.compileShader(r),r):null},f=u(e.VERTEX_SHADER,Po),i=u(e.FRAGMENT_SHADER,Go),h=e.createProgram();if(!f||!i||!h)return null;if(e.attachShader(h,f),e.attachShader(h,i),e.linkProgram(h),!e.getProgramParameter(h,e.LINK_STATUS)){for(let t of[f,i])e.getShaderParameter(t,e.COMPILE_STATUS)||console.warn("[liquid-glass] shader failed to compile",e.getShaderInfoLog(t));return null}e.useProgram(h),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW);let T=e.getAttribLocation(h,"a");e.enableVertexAttribArray(T),e.vertexAttribPointer(T,2,e.FLOAT,!1,0,0);let x=()=>{let t=document.createElement("canvas");return{canvas:t,ctx:t.getContext("2d")}},k=t=>{e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,t?e.LINEAR_MIPMAP_LINEAR:e.LINEAR)},M=t=>{let o=e.createTexture();return e.bindTexture(e.TEXTURE_2D,o),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array(4)),k(t),t&&e.generateMipmap(e.TEXTURE_2D),o},p=x(),b=(t,o,r,s)=>t.tex&&t.w===o&&t.h===r?(e.bindTexture(e.TEXTURE_2D,t.tex),!1):(t.tex&&e.deleteTexture(t.tex),t.tex=e.createTexture(),e.bindTexture(e.TEXTURE_2D,t.tex),k(s),e.texStorage2D(e.TEXTURE_2D,s?Math.floor(Math.log2(Math.max(o,r)))+1:1,e.RGBA8,o,r),t.w=o,t.h=r,!0),E=(t,o,r,s)=>{let d=o.width,l=o.height;if(b(t,d,l,r)&&(s=null),s&&p.ctx){let a=Math.min(d,Math.max(p.canvas.width,s.w)),v=Math.min(l,Math.max(p.canvas.height,s.h));(p.canvas.width!==a||p.canvas.height!==v)&&(p.canvas.width=a,p.canvas.height=v),s={x:Math.min(s.x,d-a),y:Math.min(s.y,l-v),w:a,h:v};let S=p.ctx;S.globalCompositeOperation="copy",S.imageSmoothingEnabled=!1,S.drawImage(o,s.x,s.y,s.w,s.h,0,0,s.w,s.h),e.texSubImage2D(e.TEXTURE_2D,0,s.x,l-s.y-s.h,e.RGBA,e.UNSIGNED_BYTE,p.canvas)}else s=null,e.texSubImage2D(e.TEXTURE_2D,0,0,0,e.RGBA,e.UNSIGNED_BYTE,o);return r&&e.generateMipmap(e.TEXTURE_2D),s??null},R=x(),A=x();if(!R.ctx||!A.ctx)return null;let O=12,$=new Map,J=0,U=(t,o)=>{let r=x();return r.canvas.width=t,r.canvas.height=o,r},w=(t,o,r,s)=>{let d=`${t}x${o}|${r}x${s}`,l=$.get(d);if(!l){if($.size>=O){let a="",v=1/0;for(let[C,D]of $)D.used<v&&([a,v]=[C,D.used]);let S=$.get(a);for(let C of S?[S.back,S.front]:[])C&&(C.canvas.width=C.canvas.height=0);$.delete(a)}$.set(d,l={back:U(t,o),front:null,used:0})}return r&&!l.front&&(l.front=U(r,s)),l.used=++J,l},g={most:2},j=(t,o)=>{let r=t.refraction;if(!r||t.blob?.material||W(r.blurMix??1)<1)return 0;let s=Math.max(0,r.blur??0)*Math.min(1,Math.max(.05,t.tune?.frostEdge??1))*o;return s>0?W(Math.floor(Math.log2(s*.8)-.5),0,g.most):0},L=new Map,te=x();if(!te.ctx)return null;let Y=[],q=new Map,Z=.5,se=new Set,_=.25,ne=2,ee=document.createElement("canvas"),Q=ee.getContext("2d",{willReadFrequently:!0}),H=t=>{if(!Q)return null;let o=Math.max(1,Math.round(t.width*_)),r=Math.max(1,Math.round(t.height*_));return(ee.width<o||ee.height<r)&&(ee.width=Math.max(ee.width,o),ee.height=Math.max(ee.height,r)),Q.globalCompositeOperation="copy",Q.imageSmoothingQuality="high",Q.drawImage(t,0,0,t.width,t.height,0,0,o,r),Q.getImageData(0,0,o,r).data},X=(t,o)=>{if(t.length!==o.length)return!0;for(let r=0;r<t.length;r++)if(Math.abs(t[r]-o[r])>ne)return!0;return!1},N,G=()=>{if(N!==void 0)return N;N=null;let t=u(e.FRAGMENT_SHADER,No),o=e.createProgram(),r=e.createFramebuffer();return!t||!o||!r||(e.attachShader(o,f),e.attachShader(o,t),e.bindAttribLocation(o,T,"a"),e.linkProgram(o),!e.getProgramParameter(o,e.LINK_STATUS))?null:(e.useProgram(o),e.uniform1i(e.getUniformLocation(o,"uWas"),4),e.uniform1i(e.getUniformLocation(o,"uNext"),5),e.useProgram(h),N={program:o,at:e.getUniformLocation(o,"uMix"),fbo:r,sure:!1})},K=t=>{[t.pic,t.next]=[t.next,t.pic],t.since=0},ce=(t,o,r,s)=>{let d=G();if(!d)return K(t);if(e.activeTexture(e.TEXTURE4),e.bindTexture(e.TEXTURE_2D,t.was.tex),e.activeTexture(e.TEXTURE5),e.bindTexture(e.TEXTURE_2D,t.next.tex),e.activeTexture(e.TEXTURE2),b(t.pic,t.w,t.h,!0),e.bindFramebuffer(e.FRAMEBUFFER,d.fbo),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t.pic.tex,0),!d.sure&&(d.sure=!0,e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE))return e.bindFramebuffer(e.FRAMEBUFFER,null),N=null,K(t);e.viewport(0,0,t.w,t.h),e.useProgram(d.program),e.uniform4f(d.at,t.dx,t.dy,o,0),e.drawArrays(e.TRIANGLES,0,3),e.bindFramebuffer(e.FRAMEBUFFER,null),e.useProgram(h),e.viewport(0,0,r,s),e.generateMipmap(e.TEXTURE_2D)},pe=400,Re=2e3,Le=!1,He=!1,Ie={back:M(!0),front:M(!1)};e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,Ie.front),e.activeTexture(e.TEXTURE0);let nt=120,Xt={reach:48,after:600};e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!0),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),e.uniform1i(e.getUniformLocation(h,"uBack"),0),e.uniform1i(e.getUniformLocation(h,"uFront"),1),e.uniform1i(e.getUniformLocation(h,"uAround"),2);let St={area:15e4,sigma:5,texel:2.5,most:3};e.uniform1i(e.getUniformLocation(h,"uFrostPic"),3);let Wt=e.getUniformLocation(h,"uFrostPass"),_t=0,he={tex:null,fbo:null,w:0,h:0,broken:!1},uo=(t,o)=>{if(he.broken)return!1;if(he.tex&&he.w>=t&&he.h>=o)return!0;let r=Math.max(he.w,t),s=Math.max(he.h,o);return he.tex&&e.deleteTexture(he.tex),he.tex=e.createTexture(),e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,he.tex),k(!1),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA8,r,s),he.fbo??=e.createFramebuffer(),e.bindFramebuffer(e.FRAMEBUFFER,he.fbo),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,he.tex,0),he.broken=e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE,e.bindFramebuffer(e.FRAMEBUFFER,null),he.w=r,he.h=s,!he.broken},Ht=new Map,co=t=>(Ht.has(t)||Ht.set(t,e.getUniformLocation(h,t)),Ht.get(t)??null),Ve=[],ot=[],ht=[],y=(t,o,r,s,d)=>{ot.push(t),ht.push(r===void 0?1:s===void 0?2:d===void 0?3:4),Ve.push(o,r??0,s??0,d??0)},cn=new Map,ho=()=>{for(let t=0;t<ot.length;t++){let o=t*4,r=Ve[o],s=Ve[o+1],d=Ve[o+2],l=Ve[o+3],a=cn.get(ot[t]);if(a&&a[0]===r&&a[1]===s&&a[2]===d&&a[3]===l)continue;a?[a[0],a[1],a[2],a[3]]=[r,s,d,l]:cn.set(ot[t],a=[r,s,d,l]);let v=co(ot[t]);ht[t]===1?e.uniform1f(v,r):ht[t]===2?e.uniform2f(v,r,s):ht[t]===3?e.uniform3f(v,r,s,d):e.uniform4f(v,r,s,d,l)}},dn=new WeakMap,Ue=new Set,hn=window.matchMedia("(prefers-reduced-motion: reduce)"),Et=!1,Vt=document.createElement("canvas");Vt.width=Vt.height=1;let ft=Vt.getContext("2d",{willReadFrequently:!0}),fo=/^(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)|black|white|transparent)$/i,Tt=new Map,mo=t=>{if(!ft)return[1,1,1,1];let o=fo.test(t)&&!/currentcolor/i.test(t),r=o?Tt.get(t):void 0;if(r)return[r[0],r[1],r[2],r[3]];let s=document.createElement("span");s.style.color=t,document.body.appendChild(s);let d=getComputedStyle(s).color;s.remove(),ft.clearRect(0,0,1,1),ft.fillStyle=d,ft.fillRect(0,0,1,1);let[l,a,v,S]=ft.getImageData(0,0,1,1).data;return o&&(Tt.size>400&&Tt.clear(),Tt.set(t,[l/255,a/255,v/255,S/255])),[l/255,a/255,v/255,S/255]},ie={x:0,y:0,active:!1,moved:!1,mix:0},fe={x:0,y:0,over:null,id:-1},De=new Map,$t=!1,Ce=t=>t.canvas.parentElement,fn=t=>!!t.blob&&Math.abs(fe.x-(t.sx-t.bodyX+t.blob.x))<=t.blob.hx&&Math.abs(fe.y-(t.sy+t.blob.y))<=t.blob.hy,mn=(t,o)=>{if((Math.abs(fe.x-o.sx)>o.hx||Math.abs(fe.y-o.sy)>o.hy)&&!fn(o))return!1;if(o.free)return!0;let r=Ce(t);return!!r&&fe.over instanceof Node&&r.contains(fe.over)&&!r.matches(':disabled, [data-disabled], [aria-disabled="true"]')},po=t=>{let o=Ce(t);for(let[r,s]of De){let d=Ce(r);if(r!==t&&!s.free&&r.visible&&o&&d&&d!==o&&o.contains(d)&&mn(r,s))return!1}return!0},go=(t,o,r)=>{let s=De.get(t);if(!s)return!1;let d=s.press||s.key,l=Ee.on&&d?Ee.press:0;if(r){let a=s.glow.x!==l;return s.glow.x=l,s.glow.v=0,a}return ze(s.glow,l,d?{omega:2*Math.PI/Math.max(Ee.rise,.01),zeta:W(1-Ee.riseBounce,.05,1)}:{omega:2*Math.PI/Math.max(Ee.fade,.01),zeta:1},o)},pn=":is([role=option],[role=menuitem],[data-glass-item],[data-glass-pick])",$e=new Map,kt=(t,o=!1)=>{if(o)return{...kt(t),...Co};if(t<=0)return vt;if(t>=1)return on;let r={...vt};for(let s of Object.keys(r))r[s]=zt(vt[s],on[s],t);return r},mt=(t,o,r,s,d,l=!1,a=!1)=>{let v=Ce(t);if(!v)return null;let S=$e.get(t);S||$e.set(t,S={glow:{x:0,v:0},spread:{x:0,v:0},x:0,y:0,hold:0,level:0,small:0,height:0,by:-1,key:!1,choice:!1,halo:!1,brief:!1});let C=v.getBoundingClientRect();S.glow.x<.08&&(S.spread.x=S.spread.v=0),S.x=o===void 0?0:W(o-(C.left+C.width/2),-C.width/2,C.width/2),S.y=r===void 0?0:W(r-(C.top+C.height/2),-C.height/2,C.height/2),S.choice=!!s,S.halo=l,S.brief=a,S.height=(s??d??v).offsetHeight,S.small=s?0:1-Gt(2,2.4,(d??v).offsetWidth/Math.max(S.height,1));let D=kt(S.small,S.brief);return S.level=Math.min(Math.max(S.glow.x,0)+(s?D.select:1),D.stack),S.hold=D.hold,le(),S},bo=(t,o,r)=>{let s=$e.get(t);if(!s)return!1;if(r){let C=s.glow.x!==0;return s.glow.x=s.glow.v=s.spread.x=s.spread.v=s.hold=0,C}let d=s.by!==-1||s.key||s.hold>0,l=s.hold>0;s.hold=Math.max(0,s.hold-o);let a=kt(s.small,s.brief),v=ze(s.glow,d?s.level:0,{omega:d?a.riseSpeed:a.fadeSpeed,zeta:1},o),S=ze(s.spread,d||s.glow.x>.004?1:0,{omega:a.spreadSpeed,zeta:1},o);return l||v||S&&s.glow.x>.004},gn=t=>{let o=$e.get(t);if(!o||o.glow.x<=.004)return;let r=kt(o.small,o.brief),s=Math.max(.5,t.grow??1),d=W(o.spread.x),l=o.choice?r.selectReach+r.selectSpread*d:r.reach+r.spread*d;return{x:o.x/s,y:o.y/s,r:o.height*l,amount:Math.max(0,o.glow.x)*r.amount,blob:1,halo:o.halo?{around:"body",amount:r.halo}:void 0}},Xe=new Map,bn=t=>{let o=Xe.get(t);return o||Xe.set(t,o={x:{x:0,v:0},y:{x:0,v:0},by:null,driftX:0,driftY:0,own:null,moved:"",scaled:""}),o},wn=(t,o)=>{let r=t.getBoundingClientRect();return{x:r.left+r.width/2-o.x.x,y:r.top+r.height/2-o.y.x}},xn=(t,o)=>{o.by=null,t.held=!1},wo=(t,o,r)=>{let s=Xe.get(t);if(!s&&t.grow===void 0)return!1;let d=Ce(t);if(!d)return!1;let l=s??bn(t);l.by&&(t.pull!==!0||!ue.on)&&xn(t,l);let a=1,v=1,S=!1;if(r)l.x.x=l.x.v=l.y.x=l.y.v=l.driftX=l.driftY=0;else if(l.by||l.x.x!==0||l.y.x!==0||l.x.v!==0||l.y.v!==0||l.driftX!==0||l.driftY!==0){let ge=Math.max(d.offsetWidth,1),oe=Math.max(d.offsetHeight,1),we=Math.max(ge,oe),xe=we<=ue.smallUntil,ye=0,de=0,I=l.by;if(I){let be=wn(d,l),rt=xe?I.nowX-I.x-(be.x-I.cx):I.nowX-W(I.nowX,be.x-ge/2,be.x+ge/2),st=xe?I.nowY-I.y-(be.y-I.cy):I.nowY-W(I.nowY,be.y-oe/2,be.y+oe/2),xt=xe?ue.smallReach+ue.smallReachPerPx*we:Math.min(ue.reachMax,ue.reach+ue.reachPerPx*we);ye=Hn(rt,xt,ue.resistance),de=Hn(st,xt,ue.resistance),o>0&&(l.driftX+=((be.x-I.lastX)/o-l.driftX)*Math.min(1,o*ue.driftIn),l.driftY+=((be.y-I.lastY)/o-l.driftY)*Math.min(1,o*ue.driftIn)),I.lastX=be.x,I.lastY=be.y}else l.driftX=Math.abs(l.driftX)<1?0:l.driftX*Math.exp(-o*ue.driftOut),l.driftY=Math.abs(l.driftY)<1?0:l.driftY*Math.exp(-o*ue.driftOut);let Ne=I?{omega:2*Math.PI/(ue.follow+ue.followPerPx*I.size),zeta:1}:{omega:2*Math.PI/ue.release,zeta:1-ue.releaseBounce},Ze=ze(l.x,ye,Ne,o),bt=ze(l.y,de,Ne,o),Pt=xe?ue.smallStretchMax:ue.stretchMax,Te=(be,rt,st)=>Math.min(Pt,ue.stretch*Math.abs(be.x)/rt+ue.stretchPerSpeed*Math.abs(be.v)+ue.stretchPerDrift*Math.abs(st)),Ye=Te(l.x,ge,l.driftX),wt=Te(l.y,oe,l.driftY);a=(1+Ye)/Math.sqrt(1+wt),v=(1+wt)/Math.sqrt(1+Ye),S=!!I||Ze||bt||l.driftX!==0||l.driftY!==0}let C=Math.abs(l.x.x)>.01||Math.abs(l.y.x)>.01,D=`${l.x.x.toFixed(3)}px`,P=`${l.y.x.toFixed(3)}px`,c=C?l.own?`calc(${l.own[0]} + ${D}) calc(${l.own[1]??"0px"} + ${P})`:`${D} ${P}`:"",F=t.grow??1,z=Math.abs(a-1)<1e-4&&Math.abs(v-1)<1e-4,B=z?F===1?"":F.toFixed(4):`${(F*a).toFixed(5)} ${(F*v).toFixed(5)}`;(c!==l.moved||B!==l.scaled)&&(S=!0),c!==l.moved&&(d.style.translate=l.moved=c),B!==l.scaled&&(d.style.scale=l.scaled=B);let ae=t.pulled??(t.pulled={x:0,y:0,sx:1,sy:1});return ae.x=C?l.x.x:0,ae.y=C?l.y.x:0,ae.sx=z?1:a,ae.sy=z?1:v,S},yn=t=>{let o=ie.x-t.screenX,r=ie.y-t.screenY,s=Math.hypot(o,r),d=t.cursorLight?ie.mix:0;return{aim:d>0&&s>.5?Math.round(Math.atan2(r,o)*(360/Math.PI))*Math.PI/360:-Math.PI/2,mix:d}},vn=(t,o)=>{let r=Ee.on&&o.pointerLight!==!1?W(t.glow.x):0;if(r<=0)return null;let s=.2126*o.surface[0]+.7152*o.surface[1]+.0722*o.surface[2],d=t.onBlob&&t.blob?Math.max(t.blob.hx,t.blob.hy):Math.max(o.hx,o.hy),l=W(Ee.size*2*d,Ee.sizeMin,Math.max(Ee.sizeMin,Ee.sizeMax));return[t.x,t.y,l,r*W(zt(Ee.strengthDark,Ee.strength,Gt(.25,.6,s)))]},Rt=4,Mn=Array.from({length:Rt},(t,o)=>["uNear","uNearShape","uNearTint","uNearLine","uNearLook","uNearShade","uNearMirror","uNearGlow","uNearLight"].map(r=>`${r}[${o}]`)),xo=Array.from({length:Rt},(t,o)=>`uNearPair[${o}]`),at=Mn[0].length*4+2,Yt=t=>t.refraction?t.strength*Math.max(0,t.tune?.mirror??1)*W((1-t.refraction.frost)/.4):0,yo=t=>{let o=t.reflection?W(t.reflection.height*V.reach,V.reachMin,Math.max(V.reachMin,V.reachMax)):0;return{deep:Math.max(.01,V.depth)*Math.max(1,Math.min(t.hx,t.hy,o||1/0)),reach:Yt(t)>0&&t.reflection?o:0,soft:Math.max(0,V.soft)*o}},Pe=new Map,qt=new Set,Bt=!1,vo=(t,o)=>{let r=Ce(t);if(!r||!o||o.width<2||o.height<2)return null;let s=o.scale&&o.scale>0?o.scale:1,d=Math.max(0,Math.min(o.radius,o.hx-.5,o.hy-.5)),l=o.refraction?(o.band??0)*o.unit:0;return{v:t,m:o,host:r,g:s,sx:o.screenX,sy:o.screenY,x:o.screenX+o.bodyX*s,y:o.screenY,hx:Math.max(o.hx,.5*o.unit)*s,hy:Math.max(o.hy,.5*o.unit)*s,r:d*s,fr:Math.min(Math.max(d,l),Math.max(0,Math.min(o.hx,o.hy)-.5))*s,rest:Do*o.unit*s,du:o.unit*s}},Sn=t=>Number.parseInt(getComputedStyle(t).zIndex)||0,Mo=(t,o,r,s,d)=>{let l=1/t.du,a=o.m,v=a.refraction,S=a.border?Math.max(0,a.borderWidth??1):0,C=a.border??a.color;d.push((o.x-t.sx)*l,(o.y-t.sy)*l,o.hx*l,o.hy*l),d.push(o.r*l,o.fr*l,Math.max(r*l,.001),Math.max(a.bevel,2)*o.du*l),d.push(a.color[0],a.color[1],a.color[2],v?W(v.frost):0),d.push(C[0],C[1],C[2],S>0?W(a.borderAlpha??1):0),d.push((v?.refract??0)*o.du*l,v?1:0,S*o.g*l,yn(a).aim),d.push(a.shadow*a.strength,a.shadowSoftness*o.du*l,a.shadowOffset*o.du*l,o.du*l);let D=yo(a),P=Yt(t.m);d.push(D.deep*o.g*l,D.reach*o.g*l,D.soft*o.g*l,P>0?Yt(a)/P:0);let c=a.glow??gn(o.v);c?d.push((o.sx+c.x*o.g-t.sx)*l,(o.sy+c.y*o.g-t.sy)*l,c.r*o.g*l,Math.max(0,c.amount)):d.push(0,0,1,0);let F=De.get(o.v),z=F?vn(F,a):null;z?d.push((o.sx+z[0]*o.g-t.sx)*l,(o.sy+z[1]*o.g-t.sy)*l,z[2]*o.g*l,z[3]):d.push(0,0,1,0);let[B,ae]=[Sn(t.host),Sn(o.host)];d.push((B!==ae?ae>B:t.host.compareDocumentPosition(o.host)&Node.DOCUMENT_POSITION_FOLLOWING)?1:0,s)},So=t=>{let o=[],r=new Set;for(let a of Ue){if(a.button!==!0||!a.visible)continue;r.add(a);let v=t.get(a);v===void 0&&t.set(a,v=a.lens(!1));let S=vo(a,v);S&&o.push(S)}qt=r;let s=new Set,d=new Set,l=new Set;for(let a of o){let v=[];for(let c of o){if(c===a||a.host.contains(c.host)||c.host.contains(a.host))continue;let F=Fo(Math.min(a.rest,c.rest));if(F<=0)continue;let z=Math.max(Math.abs(c.x-a.x)-a.hx-c.hx,Math.abs(c.y-a.y)-a.hy-c.hy),B=F*(1-Gt(.5,1,z/F));B>.05&&v.push({b:c,gap:z,k:B,join:(1-Gt(F/4,F/2,z))*W(_e.light)})}v.sort((c,F)=>c.gap-F.gap);let S=[],C=[];for(let{b:c,k:F,join:z}of v.slice(0,Rt))Mo(a,c,F,z,S),C.push(c.host);let D=Pe.get(a.v);((D?.length??0)!==S.length||S.some((c,F)=>c!==D[F]))&&s.add(a.v),S.length?(Pe.set(a.v,S),l.add(a.v)):Pe.delete(a.v);let P=a.v.near??[];(P.length!==C.length||C.some(c=>!P.includes(c)))&&(a.v.near=C.length?C:void 0,d.add(a.v))}for(let a of[...Pe.keys()])l.has(a)||(Pe.delete(a),s.add(a));return{changed:s,regrouped:d}},jt={grain:32,most:.85},Eo=(t,o,r,s,d,l)=>{let a=o.refraction;if(!a?.part||l||(a.blur??0)>0||(a.radial??0)>0||a.bezel&&a.bezel.depth>0||a.magnify<=-1||o.blob||o.droplet&&o.droplet.r>0||o.droplets?.length||t.button===!0&&_e.on&&Pe.get(t)?.length)return null;let v=o.unit,S=a.magnify>=0?1:1/(1+a.magnify),C=Math.max(o.hx,v/2)+2,D=Math.max(o.hy,v/2)+2,P=Math.abs(a.refract)*(1+.35*Math.abs(a.dispersion))*v,c=Math.max(a.blurCenter,a.blurEdge)+Math.log2(Math.max(v*r/2.27,.001)),F=2**(Math.ceil(Math.max(c,0))+2)+4,z=(we,xe,ye)=>{let de=Math.max(0,Math.floor(W(we*r,0,ye)-F)),I=Math.min(ye,Math.ceil(W(xe*r,0,ye)+F)),Ne=Math.min(ye,Math.ceil((I-de)/jt.grain)*jt.grain);return[Math.max(0,Math.min(de,ye-Ne)),Ne]},[B,ae]=z(o.cx+Math.min(0,S*(o.bodyX-C))-P,o.cx+Math.max(0,S*(o.bodyX+C))+P,s),[ge,oe]=z(o.cy-S*D-P,o.cy+S*D+P,d);return ae*oe<jt.most*s*d?{x:B,y:ge,w:ae,h:oe}:null},To=(t,o)=>!t||!!o&&t.x<=o.x&&t.y<=o.y&&t.x+t.w>=o.x+o.w&&t.y+t.h>=o.y+o.h,pt={pad:3,most:.85},ko=(t,o,r,s,d,l)=>{if(d||l||t.blob||t.droplet&&t.droplet.r>0||t.droplets?.length)return null;let a=t.unit,v=Math.max(t.hx/a,.5),S=Math.max(t.hy/a,.5),C=v,D=S,P=S;if(t.shadow*t.strength>0){let we=t.shadowSoftness,xe=t.shadowOffset;if(!(we>0)||!Number.isFinite(xe))return null;C=v+1.5*we,D=S+Math.max(0,we-xe,1.5*we-1.6*xe),P=S+Math.max(0,we+xe,1.5*we+1.6*xe)}let c=a*o,F=(t.cx+t.bodyX)/a,z=t.cy/a,B=Math.max(0,Math.floor((F-C)*c)-pt.pad),ae=Math.min(r,Math.ceil((F+C)*c)+pt.pad),ge=Math.max(0,Math.floor((z-D)*c)-pt.pad),oe=Math.min(s,Math.ceil((z+P)*c)+pt.pad);return ae>B&&oe>ge&&(ae-B)*(oe-ge)<pt.most*r*s?{x:B,y:ge,w:ae-B,h:oe-ge}:null},Kt=(t,o,r,s,d=!1,l=!1)=>{let a=s!==void 0?s:t.lens(o),v=dn.get(t);if(v||dn.set(t,v={sent:[],box:""}),!a||a.width<2||a.height<2){t.ctx.clearRect(0,0,t.canvas.width,t.canvas.height),v.sent.length=0;return}let S=`${a.left}|${a.top}|${a.width}|${a.height}`;if(S!==v.box){v.box=S;let m=t.canvas.style;m.left=`${a.left}px`,m.top=`${a.top}px`,m.width=`${a.width}px`,m.height=`${a.height}px`}let C=Math.min(window.devicePixelRatio||1,2),D=Math.max(2,Math.round(a.width*C)),P=Math.max(2,Math.round(a.height*C));(t.canvas.width!==D||t.canvas.height!==P)&&(t.canvas.width=D,t.canvas.height=P,v.sent.length=0);let c=a.unit,F=a.refraction,z=!0,B,ae,ge=!!F&&F.paint.length>1,oe=j(a,C),we=F?.part?Eo(t,a,C,D,P,oe):null;if(F){B=L.get(t),B||L.set(t,B={back:{tex:null,w:0,h:0},front:{tex:null,w:0,h:0},w:0,h:0,skip:0,at:0,held:null,near:-1/0});let m=performance.now(),Se=B.w===D&&B.h===P&&B.skip===oe,Me=To(B.held,we);ie.active&&Math.abs(ie.x-a.screenX)<=a.width/2+Xt.reach&&Math.abs(ie.y-a.screenY)<=a.height/2+Xt.reach&&(B.near=m);let Be=l&&m-B.near>Xt.after;if(z=!r&&Se&&Me&&(d||Be||m-B.at<nt),!z){let Ge=oe?Math.max(2,Math.ceil(D/2**oe)):D,Oe=oe?Math.max(2,Math.ceil(P/2**oe)):P,me=w(Ge,Oe,ge?D:0,ge?P:0);me.back.ctx.setTransform(1,0,0,1,0,0),me.back.ctx.clearRect(0,0,Ge,Oe),oe?me.back.ctx.setTransform(Ge/a.width,0,0,Oe/a.height,0,0):me.back.ctx.setTransform(C,0,0,C,0,0),ge&&me.front&&(me.front.ctx.setTransform(1,0,0,1,0,0),me.front.ctx.clearRect(0,0,D,P),me.front.ctx.setTransform(C,0,0,C,0,0)),z=F.paint(me.back.ctx,(me.front??A).ctx)===!1&&Se&&Me,z||(ae=me,B.w=D,B.h=P,B.skip=oe,B.at=m)}}Ve.length=ot.length=ht.length=0;let xe=F?W((1-F.frost)/.4):0,ye=a.strength*Math.max(0,a.tune?.mirror??1)*xe,de=ye>.001?a.reflection:void 0;if(o&&a.reflection&&!de){let m=q.get(t);m&&(m.due=!0)}let I,Ne=!1,Ze,bt=-1;if(de){let m=q.get(t);m||(V.fade>0&&G(),q.set(t,m={pic:{tex:null,w:0,h:0},was:{tex:null,w:0,h:0},next:{tex:null,w:0,h:0},since:0,over:0,even:!1,dx:0,dy:0,glance:null,w:0,h:0,at:0,left:0,top:0,reach:0,due:!0,timer:0,busy:!1})),Ze=m;let Se=m,Me=W(de.height*V.reach,V.reachMin,Math.max(V.reachMin,V.reachMax)),Be=Math.max(2,Math.ceil((a.width+2*Me)*Z)),Ge=Math.max(2,Math.ceil((a.height+2*Me)*Z)),Oe=performance.now();if((o||de.live&&r||m.w!==Be||m.h!==Ge||m.reach!==Me)&&(m.due=!0),!(m.due&&m.w&&t.around==="moving"&&!de.live)){if(m.due&&m.w&&Le&&!de.live&&Oe-m.at<Re)m.busy=!0;else if(m.due&&m.w&&Oe-m.at<pe)m.timer||(m.timer=window.setTimeout(()=>{Se.timer=0,q.get(t)===Se&&(t.repaint=!0,le())},pe-(Oe-m.at)));else if(m.due){m.due=!1,(te.canvas.width!==Be||te.canvas.height!==Ge)&&(te.canvas.width=Be,te.canvas.height=Ge);let me=te.ctx;me.setTransform(1,0,0,1,0,0),me.clearRect(0,0,Be,Ge),me.setTransform(Z,0,0,Z,Me*Z,Me*Z),de.paint(me,Me),I=m,m.since&&Oe-m.since>=m.over&&K(m);let Xn=Math.max(0,de.live?Math.min(V.fade,pe):V.fade),Wn=m.pic.tex!==null&&m.w===Be&&m.h===Ge&&m.reach===Me,tn=Xn>0?H(te.canvas):null;Wn&&tn&&m.glance&&X(tn,m.glance)&&G()?(Ne=!0,m.since=Oe,m.over=Xn,m.even=!!de.live,m.dx=(a.left-m.left)*Z/Be,m.dy=-(a.top-m.top)*Z/Ge):Wn||(m.since=0),m.glance=tn,m.w=Be,m.h=Ge,m.at=Oe,m.left=a.left,m.top=a.top,m.reach=Me,Y.push(m),z=!1}}if(m.since){z=!1;let me=(Oe-m.since)/m.over;bt=me>=1?1:m.even?me:.5-.5*Math.cos(Math.PI*me),me<1&&se.add(t)}y("uAroundBox",(m.left-a.left-m.reach)/c,(m.top-a.top-m.reach)/c,m.w/Z/c,m.h/Z/c),y("uAroundScale",Z*c),y("uReach",Me/c)}else y("uAroundBox",0,0,1,1),y("uAroundScale",1),y("uReach",0);y("uTextured",F?1:0),y("uRefract",F?.refract??0),y("uMag",F?.magnify??0),y("uDisp",F?.dispersion??0),y("uBlurCenter",F?.blurCenter??0),y("uBlurEdge",F?.blurEdge??0),y("uBlurShift",Math.log2(Math.max(c*C/2.27,.001))),y("uFrost",F?.frost??0),y("uBackSkip",oe),y("uFrostBlur",Math.max(0,F?.blur??0)/c),y("uFrostMix",W(F?.blurMix??1));let Pt=Math.max(0,F?.radial??0);y("uRadial",Pt*window.innerWidth/c,Pt*window.innerHeight/c);let Te=F?.bezel&&F.bezel.depth>0?F.bezel:void 0;y("uBezel",Te?Te.depth/c:0,Te?Te.bend/c:0,Te?W(Te.zoom??1,.25,8):1,Te?Math.max(0,Te.split??0):0),y("uBezelShine",Te?W(Te.shine??0):0),y("uCssPx",1/c),y("uSize",D,P),y("uRoom",Math.max(0,a.room?.x??0)*C,Math.max(0,a.room?.top??0)*C),y("uUnit",c*C),y("uDevicePx",1/(c*C)),y("uCenter",a.cx/c,a.cy/c),y("uHalf",Math.max(a.hx/c,.5),Math.max(a.hy/c,.5));let Ye=Math.max(0,Math.min(a.radius,a.hx-.5,a.hy-.5)/c);y("uRadius",Ye);let wt=F?Te?Te.depth/c:a.band??0:0;y("uBand",wt);let be=m=>Math.min(Math.max(m,wt),Math.max(0,(Math.min(a.hx,a.hy)-.5)/c));y("uFieldRadius",be(Ye));let[rt,st,xt,Pn]=a.corners?a.corners.map(m=>Math.max(0,Math.min(m,a.hx-.5,a.hy-.5)/c)):[Ye,Ye,Ye,Ye];y("uCorners",rt,st,xt,Pn),y("uFieldCorners",be(rt),be(st),be(xt),be(Pn)),y("uBodyX",a.bodyX/c),y("uDrop",(a.droplet?.x??0)/c,(a.droplet?.r??0)/c,(a.droplet?.k??0)/c);let it=a.droplets,Nn=it?Math.min(Vn.length,it.length):0;y("uDropCount",Nn);for(let m=0;m<Nn;m++)y(Vn[m],it[m].x/c,it[m].y/c,it[m].r/c,it[m].k/c);let ve=a.blob;y("uBlob",(ve?.x??0)/c,(ve?.y??0)/c,(ve?.hx??0)/c,(ve?.hy??0)/c),y("uBlobShape",(ve?.r??0)/c,(ve?.k??0)/c),y("uBlobNeck",(ve?.neck?.x??0)/c,(ve?.neck?.w??0)/c),y("uBlobFade",ve?.fade?.amount??0,ve?.fade?.reach??.5);let We=ve?.material;y("uBlobMat",W(We?.frost??0),Math.max(0,We?.blur??0)/c,Math.max(.05,We?.bendCurve??1.6),.35*Math.max(.05,We?.bendDepth??1)),y("uBlobLine",Math.max(0,We?.borderWidth??0)/c,W(We?.borderAlpha??0),We?1:0,W(We?.borderShade??1));let Qt=We?.color??a.color;y("uBlobLook",Qt[0],Qt[1],Qt[2],Math.max(0,We?.saturation??a.tune?.saturation??1)),y("uBevel",Math.max(a.bevel,2));let Ae=a.tune??{};y("uRim",.55*a.strength*(Ae.rim??1)),y("uCaustic",.08*a.strength*(Ae.caustic??1)),y("uInner",.1*a.strength*(Ae.inner??1)),y("uTopRefl",.3*a.strength*(Ae.reflection??1)),y("uTopBase",.02*a.strength*(Ae.reflection??1)),y("uRimWidth",Math.max(.05,Ae.rimWidth??1)),y("uFresnel",.02*(Ae.fresnel??1));let Gn=a.reflection?W(a.reflection.height*V.reach,V.reachMin,Math.max(V.reachMin,V.reachMax)):0,Bo=Math.max(.01,V.depth)*Math.max(1,Math.min(a.hx,a.hy,Gn||1/0))/c;y("uMirror",W(V.line)*ye,V.band*ye,Bo,W(V.dim)),y("uSoft",Math.max(0,V.soft)*Gn/c);let Zt=Math.max(V.near+V.mid+V.far,.001);y("uSeen",V.near/Zt,V.mid/Zt,V.far/Zt,Math.max(0,V.gain)),y("uBounce",Math.max(0,V.bounce),W(V.tint)*xe),y("uFall",Math.max(.05,V.fall)),y("uUnder",Math.max(0,V.under),Math.max(V.under+.001,V.underFull)),y("uBendCurve",Math.max(.05,Ae.bendCurve??1.6)),y("uEdgeBand",.35*Math.max(.05,Ae.bendDepth??1)),y("uSaturation",Math.max(0,Ae.saturation??1)),y("uFrostEdge",Math.max(.05,Ae.frostEdge??1)),y("uShadow",a.shadow*a.strength),y("uShadowSoft",a.shadowSoftness),y("uShadowOffset",a.shadowOffset),y("uShadowFlush",a.shadowFlush?1:0),y("uSurface",...a.surface),y("uColor",...a.color),y("uEdgeClear",a.edgeClear),y("uBorder",...a.border??a.color);let en=a.outline&&a.outline.alpha>0?Math.max(0,a.outline.width):0;y("uBorderWidth",a.border?(Math.max(0,a.borderWidth??1)+en)/c:0),y("uOutline",...a.outline?.color??a.color,en?W(a.outline.alpha):0),y("uOutlineWidth",en/c),y("uBorderAlpha",W(a.borderAlpha??1));let{aim:On,mix:Lo}=yn(a);y("uLightDir",Math.cos(On),Math.sin(On)),y("uLightMix",Lo);let qe=a.glow??gn(t);y("uGlow",(qe?.x??0)/c,(qe?.y??0)/c,(qe?.r??0)/c,Math.max(0,qe?.amount??0)),y("uGlowHalo",qe?.halo?qe.halo.around==="blob"&&ve?2:1:0,W(qe?.halo?.amount??0)),y("uGlowBlob",W(qe?.blob??1));let re=De.get(t),et=a.lightOf&&a.lightOf!==t?De.get(a.lightOf):void 0;if(et)re={...et,x:et.x+et.sx-et.bodyX-a.screenX,y:et.y+et.sy-a.screenY};else if(Ee.on&&a.pointerLight!==!1){if(!re){let Se=Ce(t);re={glow:{x:0,v:0},x:0,y:0,press:!1,key:!1,free:!!Se&&getComputedStyle(Se).pointerEvents==="none",sx:0,sy:0,hx:0,hy:0,bodyX:0,blob:null,onBlob:!1},De.set(t,re)}re.sx=a.screenX+a.bodyX,re.sy=a.screenY,re.hx=a.hx,re.hy=a.hy,re.bodyX=a.bodyX,re.blob=ve?{x:ve.x,y:ve.y,hx:ve.hx,hy:ve.hy}:null;let m=re.press||fe.id!==-1&&mn(t,re)&&po(t);m!==re.press&&($t=!0,m&&(re.x=fe.x-a.screenX,re.y=fe.y-a.screenY,re.onBlob=fn(re)&&(Math.abs(fe.x-re.sx)>re.hx||Math.abs(fe.y-re.sy)>re.hy))),re.press=m}let yt=re?vn(re,a):null;yt?y("uLight",yt[0]/c,yt[1]/c,yt[2]/c,yt[3]):y("uLight",0,0,1,0);let Qe=t.button===!0&&_e.on?Pe.get(t):void 0,Nt=Qe?Math.min(Rt,Qe.length/at):0;y("uNearCount",Nt),Nt&&y("uNearFade",Math.max(.01,_e.lightFade));for(let m=0;m<Nt;m++){let Se=Mn[m];for(let Me=0;Me<Se.length;Me++){let Be=m*at+Me*4;y(Se[Me],Qe[Be],Qe[Be+1],Qe[Be+2],Qe[Be+3])}y(xo[m],Qe[m*at+at-2],Qe[m*at+at-1])}if(z&&v.sent.length===Ve.length&&Ve.every((m,Se)=>m===v.sent[Se]))return;v.sent=Ve.slice(),(n.width<D||n.height<P)&&(n.width=Math.max(n.width,D),n.height=Math.max(n.height,P)),e.viewport(0,0,D,P),e.activeTexture(e.TEXTURE0),B&&ae?B.held=E(B.back,ae.back.canvas,!0,we):e.bindTexture(e.TEXTURE_2D,B?.back.tex??Ie.back),e.activeTexture(e.TEXTURE1),B&&ae?.front&&ge?E(B.front,ae.front.canvas,!1):e.bindTexture(e.TEXTURE_2D,ge&&B?.front.tex||Ie.front),I&&Ne?([I.pic,I.was]=[I.was,I.pic],e.activeTexture(e.TEXTURE5),E(I.next,te.canvas,!0)):I&&(e.activeTexture(I.since?e.TEXTURE5:e.TEXTURE2),E(I.since?I.next:I.pic,te.canvas,!0)),Ze?.since&&(bt>=1?K(Ze):ce(Ze,bt,D,P)),e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,Ze?.pic.tex||Ie.back),ho();let zn=F&&!ve?.material?Math.max(0,F.blur??0)*Math.min(1,Math.max(.05,Ae.frostEdge??1))*C:0,je=zn>=St.sigma&&4*a.hx*a.hy*C*C>=St.area?Math.min(St.most,Math.floor(zn/St.texel)):0,In=je>=2?Math.ceil(D/je)+1:0,Un=je>=2?Math.ceil(P/je)+1:0;if(je>=2&&uo(In,Un)){let m=1/(je*he.w),Se=1/(je*he.h);e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,Ie.front),e.bindFramebuffer(e.FRAMEBUFFER,he.fbo),e.invalidateFramebuffer(e.FRAMEBUFFER,[e.COLOR_ATTACHMENT0]),e.viewport(0,0,In,Un),e.uniform4f(Wt,1,je,m,Se),e.drawArrays(e.TRIANGLES,0,3),e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,D,P),e.bindTexture(e.TEXTURE_2D,he.tex),e.uniform4f(Wt,2,je,m,Se),_t=2}else _t&&(e.uniform4f(Wt,0,1,0,0),_t=0);let ke=ko(a,C,D,P,Nt,!!qe?.halo);ke&&(e.enable(e.SCISSOR_TEST),e.scissor(ke.x,P-ke.y-ke.h,ke.w,ke.h)),e.drawArrays(e.TRIANGLES,0,3),t.ctx.clearRect(0,0,D,P),ke?(e.disable(e.SCISSOR_TEST),t.ctx.drawImage(n,ke.x,n.height-P+ke.y,ke.w,ke.h,ke.x,ke.y,ke.w,ke.h)):t.ctx.drawImage(n,0,n.height-P,D,P,0,0,D,P),t.drawn?.()},gt=new Set,En=t=>{let o=!1;for(let r of[...gt])r(t)?o=!0:gt.delete(r);return o},Lt=!1,Ct=0,Tn=t=>{let o=Ct?Math.min((t-Ct)/1e3,.03333333333333333):.016666666666666666;Ct=t,Lt=En(o),Lt?requestAnimationFrame(Tn):Ct=0},kn=()=>{Lt||!gt.size||(Lt=!0,requestAnimationFrame(Tn))},Ft=0,At=0,Ro=t=>{if(Ft=0,Et)return;let o=At?Math.min((t-At)/1e3,1/30):1/60;At=t;let r=hn.matches,s=ie.active&&!r?1:0,d=ie.mix;ie.mix+=(s-ie.mix)*Math.min(1,o*6),Math.abs(ie.mix-s)<.002&&(ie.mix=s);let l=ie.moved||ie.mix!==d;ie.moved=!1;let a=ie.mix!==s;Le=He||a,En(o)&&(a=Le=!0);let v=_e.on;if(!v&&Pe.size){for(let c of Pe.keys())c.near=void 0,c.dirty=!0;Pe.clear()}let S=[],C=!1,D=!1,P=Bt;Bt=!1;for(let c of Ue){let F=c.step(o,r),z=wo(c,o,r),B=F||z,ae=go(c,o,r),ge=bo(c,o,r),oe=ae||ge;(B||oe)&&(a=Le=!0);let we=v&&c.button===!0;we&&c.visible!==qt.has(c)&&(P=!0);let xe=se.delete(c);if(!c.visible)continue;let ye=c.repaint===!0;if(c.around==="changed"){let de=q.get(c);de&&C?D=!0:(c.around=void 0,de&&(C=xe=de.due=!0))}if(B||oe||c.dirty||ye||l||xe){let de=!(B||oe||c.dirty||ye||l),I=c.dirty;c.dirty=!1,c.repaint=!1;let Ne=!(B||oe||I||ye);we?S.push({v:c,refresh:I,repaint:B||I||ye,kept:de,lightOnly:Ne}):Kt(c,I,B||I||ye,void 0,de,Ne)}}if(v&&(S.length||P)){let c=new Map;for(let B of S)c.set(B.v,B.v.lens(B.refresh));let{changed:F,regrouped:z}=So(c);for(let B of S)Kt(B.v,B.refresh,B.repaint||z.has(B.v),c.get(B.v),B.kept,B.lightOnly&&!F.has(B.v)&&!z.has(B.v));for(let B of F)B.visible&&!S.some(ae=>ae.v===B)&&Kt(B,!1,z.has(B),c.get(B))}if($t&&(a=!0),$t=!1,a)for(let c of Y)c.busy=!0;if(Y.length=0,He=a,a)le();else{Ft||(At=0);let c=!1;for(let[F,z]of q)z.busy&&(z.busy=!1,z.due=!0,z.at=0,F.repaint=!0,c=!0);c&&le()}(se.size||D)&&le()},le=()=>{!Ft&&!Et&&(Ft=requestAnimationFrame(Ro))},Dt=()=>{for(let t of Ue)t.dirty=!0;le()},Rn=120,Fe={at:0,timer:0,boxes:new Set,beside:new Set},Bn=()=>{let t=Rn-(performance.now()-Fe.at);if(t>1){Fe.timer=window.setTimeout(Bn,t);return}Fe.timer=0,Fe.boxes.clear();let o=!1;for(let r of Fe.beside)Ue.has(r)&&(r.around="changed",o=!0);Fe.beside.clear(),o&&le()};window.addEventListener("scroll",t=>{let o=t.target instanceof Element?t.target:null;if(!(!o||!q.size)){if(!Fe.boxes.has(o)){Fe.boxes.add(o);let r;for(let[s,d]of q){if(!s.visible||!d.w||Fe.beside.has(s)||o.contains(s.canvas))continue;r??=o.getBoundingClientRect();let l=s.canvas.getBoundingClientRect();r.right>l.left-d.reach&&r.left<l.right+d.reach&&r.bottom>l.top-d.reach&&r.top<l.bottom+d.reach&&(Fe.beside.add(s),s.around="moving")}}Fe.at=t.timeStamp,Fe.timer||(Fe.timer=window.setTimeout(Bn,Rn))}},{passive:!0,capture:!0}),window.addEventListener("pointermove",t=>{t.pointerType==="mouse"&&(ie.x=t.clientX,ie.y=t.clientY,ie.active=!0,ie.moved=!0,le())},{passive:!0}),document.documentElement.addEventListener("pointerleave",()=>{ie.active=!1,ie.moved=!0,le()}),window.addEventListener("pointerdown",t=>{if(!ue.on||t.button!==0||hn.matches||!(t.target instanceof Node)||nn.has(t))return;let o=null,r=null;for(let l of Ue){let a=Ce(l);if(!(l.pull!==!0||!a||!a.contains(t.target)||a.matches(':disabled, [data-disabled], [aria-disabled="true"]'))){if(Xe.get(l)?.by)return;(!r||r.contains(a))&&(o=l,r=a)}}if(!o||!r)return;let s=bn(o);if(!s.moved){let l=getComputedStyle(r).translate;s.own=!l||l==="none"?null:l.split(" ")}let d=wn(r,s);s.by={id:t.pointerId,x:t.clientX,y:t.clientY,nowX:t.clientX,nowY:t.clientY,cx:d.x,cy:d.y,lastX:d.x,lastY:d.y,size:Math.max(r.offsetWidth,r.offsetHeight)},s.driftX=s.driftY=0,o.held=!0,le()},{passive:!0,capture:!0}),window.addEventListener("pointermove",t=>{for(let o of Xe.values())o.by?.id===t.pointerId&&(o.by.nowX=t.clientX,o.by.nowY=t.clientY,le())},{passive:!0,capture:!0});let Ln=t=>{for(let[o,r]of Xe)r.by?.id===t.pointerId&&(xn(o,r),le())};window.addEventListener("pointerup",Ln,{passive:!0,capture:!0}),window.addEventListener("pointercancel",Ln,{passive:!0,capture:!0});let Jt=()=>{ie.moved=!0,le()};window.addEventListener("pointermove",t=>{!Ee.on||t.pointerId!==fe.id||(fe.x=t.clientX,fe.y=t.clientY,fe.over=t.target,Jt())},{passive:!0,capture:!0}),window.addEventListener("pointerdown",t=>{!Ee.on||t.button!==0||nn.has(t)||(fe.x=t.clientX,fe.y=t.clientY,fe.over=t.target,fe.id=t.pointerId,Jt())},{passive:!0,capture:!0});let Cn=t=>{if(t.pointerId===fe.id){fe.id=-1;for(let o of De.values())o.press=!1;Jt()}};window.addEventListener("pointerup",Cn,{passive:!0,capture:!0}),window.addEventListener("pointercancel",Cn,{passive:!0,capture:!0}),window.addEventListener("pointerdown",t=>{if(t.button!==0||nn.has(t)||!(t.target instanceof Node))return;let o=t.target instanceof Element?t.target.closest(pn):null,r=o&&!o.matches('[data-disabled], [aria-disabled="true"]')?o:null,s=null,d=null;for(let a of Ue){let v=Ce(a);!v||v.matches(':disabled, [data-disabled], [aria-disabled="true"]')||(a.button===!0?!(a.pressArea??v).contains(t.target):!r||a.choices===!1||!a.visible||!v.contains(r))||(!d||d.contains(v))&&(s=a,d=v)}let l=s&&mt(s,t.clientX,t.clientY,s.button===!0?void 0:r??void 0);l&&(l.by=t.pointerId)},{passive:!0,capture:!0});let Fn=t=>{for(let o of $e.values())o.by===t.pointerId&&(o.by=-1,le())};window.addEventListener("pointerup",Fn,{passive:!0,capture:!0}),window.addEventListener("pointercancel",Fn,{passive:!0,capture:!0});let An=t=>{if(t.key!==" "&&t.key!=="Enter")return;let o=t.type==="keydown";if(o&&t.repeat)return;if(!o){for(let v of $e.values())v.key=!1;return le()}let r=document.activeElement;if(!r)return;let s=r.closest(pn),d=s&&!s.matches('[data-disabled], [aria-disabled="true"]')?s:null,l=null,a=null;for(let v of Ue){let S=Ce(v);if(!(!S||S.matches(':disabled, [data-disabled], [aria-disabled="true"]')))if(v.button===!0){if(!r.contains(v.canvas))continue;let C=mt(v);C&&(C.key=!0)}else d&&v.choices!==!1&&v.visible&&S.contains(d)&&(!a||a.contains(S))&&(l=v,a=S)}if(l&&d){let v=d.getBoundingClientRect(),S=mt(l,v.left+v.width/2,v.top+v.height/2,d);S&&(S.key=!0)}le()};window.addEventListener("keydown",An,!0),window.addEventListener("keyup",An,!0),window.addEventListener("focusout",()=>{for(let t of $e.values())t.key=!1;le()},!0);let Dn=t=>{if(t.key!==" "&&t.key!=="Enter")return;let o=t.type==="keydown";if(o&&(!Ee.on||t.repeat))return;let r=document.activeElement;for(let[s,d]of De){let l=o&&!d.free&&!!r&&r.contains(s.canvas);l&&!d.key&&!d.press&&(d.x=d.bodyX,d.y=0),d.key=l}le()};return window.addEventListener("keydown",Dn,!0),window.addEventListener("keyup",Dn,!0),window.addEventListener("focusout",()=>{for(let t of De.values())t.key=!1;le()},!0),new MutationObserver(Dt).observe(document.documentElement,{attributes:!0,attributeFilter:["class","data-theme","style"]}),new MutationObserver(Dt).observe(document.body,{attributes:!0,attributeFilter:["data-theme"],subtree:!0}),window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change",Dt),window.addEventListener("resize",Dt,{passive:!0}),n.addEventListener("webglcontextlost",()=>{Et=!0;for(let t of Ue)t.lost(),t.ctx.clearRect(0,0,t.canvas.width,t.canvas.height);for(let[t,o]of Xe){let r=Ce(t);t.held=!1,r&&o.moved&&(r.style.translate=""),r&&o.scaled&&(r.style.scale="")}Xe.clear(),kn(),Ot=void 0}),{add:t=>{Ue.add(t),Bt=!0,le()},remove:t=>{Ue.delete(t),De.delete(t),$e.delete(t),t.button===!0&&(Bt=!0,le()),Pe.delete(t),qt.delete(t),t.near=void 0;let o=Xe.get(t);if(o){Xe.delete(t),t.held=!1;let d=Ce(t);d&&o.moved&&(d.style.translate=""),d&&o.scaled&&(d.style.scale="")}let r=q.get(t);r&&(q.delete(t),se.delete(t),clearTimeout(r.timer),e.deleteTexture(r.pic.tex),e.deleteTexture(r.was.tex),e.deleteTexture(r.next.tex));let s=L.get(t);s&&(L.delete(t),e.deleteTexture(s.back.tex),e.deleteTexture(s.front.tex))},wake:le,light:(t,o)=>{t.button===!0||o?.press?mt(t,void 0,void 0,void 0,o?.on,o?.press===!0&&t.button!==!0,o?.brief):mt(t,void 0,void 0,o?.on??Ce(t)??void 0,void 0,!1,o?.brief)},lit:t=>($e.get(t)?.glow.x??0)>.004||(De.get(t)?.glow.x??0)>.004,drive:t=>(gt.add(t),Et?kn():le(),()=>{gt.delete(t)}),resolveColor:mo}}var Ot;function Yn(){return typeof window>"u"?null:(Ot===void 0&&(Ot=Oo()),Ot)}var zo=["TopLeft","TopRight","BottomRight","BottomLeft"];function qn(n,e,u){let f=n.borderRadius;if(f&&!f.includes("%")&&!f.includes(" ")&&!f.includes("/"))return Math.min(parseFloat(f)||0,e/2,u/2);let i=n.borderTopLeftRadius;return!i.includes("%")&&!i.includes(" ")&&i===n.borderTopRightRadius&&i===n.borderBottomRightRadius&&i===n.borderBottomLeftRadius?Math.min(parseFloat(i)||0,e/2,u/2):zo.map(h=>{let[T="0",x=T]=n[`border${h}Radius`].split(" ");return{x:Math.max(0,tt(T,e)),y:Math.max(0,tt(x,u))}})}var oo=n=>typeof n=="number"?n>0:n.some(e=>e.x>0&&e.y>0),Io=(n,e)=>typeof n=="number"?Math.max(0,n-e):n.map(u=>({x:Math.max(0,u.x-e),y:Math.max(0,u.y-e)})),Mt=n=>!!n&&n!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(n)&&!/\/\s*0\)$/.test(n);function Je(n,e){let u=[],f=0,i=0;for(let h=0;h<n.length;h++){let T=n[h];T==="("?f++:T===")"?f--:T===e&&f===0&&(u.push(n.slice(i,h)),i=h+1)}return u.push(n.slice(i)),u.map(h=>h.trim()).filter(Boolean)}var tt=(n,e)=>n.endsWith("%")?e*parseFloat(n)/100:parseFloat(n)||0;function ut(n,e){if(!n)return e/2;let u=/^calc\(([-\d.]+)% ([+-]) ([\d.]+)px\)$/.exec(n);return u?e*Number(u[1])/100+(u[2]==="-"?-1:1)*Number(u[3]):/^-?[\d.]/.test(n)?tt(n,e):n==="left"||n==="top"?0:n==="right"||n==="bottom"?e:e/2}function ln(n,e,u){let[f,i,h,T]=Je(n," ");return T?[f==="right"?e-ut(i,e):ut(i,e),h==="bottom"?u-ut(T,u):ut(T,u)]:((f==="top"||f==="bottom"||i==="left"||i==="right")&&([f,i]=[i,f]),[ut(f,e),ut(i,u)])}var jn=new WeakMap;function dt(n,e=""){let u=jn.get(n);if(u&&u.key===e)return u.ok;let f=!1;try{let i=document.createElement("canvas");i.width=i.height=1;let h=i.getContext("2d",{willReadFrequently:!0});h&&(h.drawImage(n,0,0,1,1),h.getImageData(0,0,1,1),f=!0)}catch{}return jn.set(n,{key:e,ok:f}),f}var an=new WeakMap;function un(n,e){if(n.complete)return n.naturalWidth>0;if(!e)return!1;let u=an.get(n);if(!u){let f=u=new Set;an.set(n,f),n.addEventListener("load",()=>{an.delete(n),f.forEach(i=>i())},{once:!0})}return u.add(e),!1}var Uo=n=>{try{let e=new URL(n,location.href);return e.protocol==="data:"||e.protocol==="blob:"||e.origin===location.origin}catch{return!1}},It=new Map;function ao(n){let e=It.get(n);return e||(It.size>200&&It.clear(),e=new Image,Uo(n)||(e.crossOrigin="anonymous"),e.decoding="async",e.src=n,It.set(n,e)),e}function Kn(n,e,u,f,i,h,T){let x=T.objectFit,k=i.w,M=i.h;if(x!=="fill"){let R=Math.min(i.w/u,i.h/f),A=x==="cover"?Math.max(i.w/u,i.h/f):x==="none"?1:x==="scale-down"?Math.min(1,R):R;k=u*A,M=f*A}let[p,b]=ln(T.objectPosition,i.w-k,i.h-M),E=oo(h)||k>i.w+.5||M>i.h+.5;E&&(n.save(),n.beginPath(),n.roundRect(i.x,i.y,i.w,i.h,h),n.clip()),n.drawImage(e,i.x+p,i.y+b,k,M),E&&n.restore()}var Jn=new WeakMap,Qn=!1;function Xo(n,e,u,f,i,h){if(Qn)return;let T=`${u}|${h}|${Math.round(f.w)}x${Math.round(f.h)}`,x=Jn.get(e);if(!x||x.key!==T){let k=e.cloneNode(!0),M=[e,...e.querySelectorAll("*")],p=[k,...k.querySelectorAll("*")];M.forEach((E,R)=>{let A=getComputedStyle(E),O=p[R];O.removeAttribute("class"),O.style.fill=A.fill,O.style.stroke=A.stroke,O.style.animation="none"}),k.setAttribute("xmlns","http://www.w3.org/2000/svg"),k.setAttribute("width",String(f.w)),k.setAttribute("height",String(f.h)),k.style.color=u;let b=new Image;b.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(k))}`,x={key:T,image:b},Jn.set(e,x)}un(x.image,i)&&(dt(x.image)?n.drawImage(x.image,f.x,f.y,f.w,f.h):Qn=!0)}function Zn(n,e){let u=[];for(let f of n){let i=Je(f," "),h=[];for(;i.length&&/^-?[\d.]+(%|px)$/.test(i[i.length-1]);)h.unshift(i.pop());if(!i.length)continue;let T=i.join(" ").replace(/currentcolor/gi,e);h.length||u.push({color:T,at:null,px:!1});for(let x of h)u.push({color:T,at:parseFloat(x),px:x.endsWith("px")})}return u.length>1?u:null}function ro(n,e){let u=/^url\((['"]?)(.*)\1\)$/.exec(n);if(u)return{kind:"url",src:u[2]};let f=/^(repeating-)?(linear|radial)-gradient\(([\s\S]*)\)$/.exec(n);if(!f)return null;let i=!!f[1],h=Je(f[3],","),T=h[0]??"",x=T.replace(/\bin\s+[\w-]+(\s+\w+\s+hue)?/i,"").trim(),k=x===""&&T!=="";if(f[2]==="linear"){let A=Math.PI,O="",$=k;if(/^to\s/.test(x)){let U=/top/.test(x)?"t":/bottom/.test(x)?"b":"",w=/left/.test(x)?"l":/right/.test(x)?"r":"";U&&w?O=U+w:A={t:0,r:Math.PI/2,b:Math.PI,l:Math.PI*1.5}[U||w]??Math.PI,$=!0}else if(/^-?[\d.]+(deg|grad|rad|turn)$/.test(x)){let U=parseFloat(x);A=x.endsWith("turn")?U*Math.PI*2:x.endsWith("grad")?U*Math.PI/200:x.endsWith("rad")?U:U*Math.PI/180,$=!0}let J=Zn($?h.slice(1):h,e);return J&&{kind:"linear",repeating:i,stops:J,angle:A,corner:O}}let M=k||/^(circle|ellipse|closest-|farthest-|at\s|-?[\d.]+(px|%))/.test(x),[p="",b="center"]=M?x.split(/\s*\bat\s+/):[],E=p.match(/-?[\d.]+(px|%)/g)??[],R=Zn(M?h.slice(1):h,e);return R&&{kind:"radial",repeating:i,stops:R,circle:/circle/.test(p)||E.length===1,extent:/(closest|farthest)-(side|corner)/.exec(p)?.[0]??"farthest-corner",size:E,at:b}}var Ut=new Map;function Wo(n){let e=n.backgroundImage,u=/currentcolor/i.test(e)?`${e}|${n.color}`:e,f=Ut.get(u);return f||(Ut.size>300&&Ut.clear(),f=Je(e,",").map(i=>ro(i,n.color)),Ut.set(u,f)),f}function eo(n){let e=/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(n);if(e)return`rgba(${e[1]}, ${e[2]}, ${e[3]}, 0)`;let u=/^([a-z-]+\([^/)]+?)\s*(\/[^)]*)?\)$/.exec(n);return u?`${u[1]} / 0)`:n}function to(n,e,u,f=1){let i=n.map(p=>p.at===null?null:p.px?p.at/Math.max(e,1e-6):p.at/100);i[0]===null&&(i[0]=0),i[i.length-1]===null&&(i[i.length-1]=1);for(let p=1;p<i.length;p++){if(i[p]===null){let b=p;for(;i[b]===null;)b++;let E=i[p-1],R=Math.max(i[b],E);for(let A=p;A<b;A++)i[A]=E+(R-E)*(A-p+1)/(b-p+1)}i[p]=Math.max(i[p],i[p-1])}let h=[];n.forEach((p,b)=>{let E=i[b],R=n[b-1],A=n[b+1],O=!Mt(p.color),$=O&&!!R&&Mt(R.color),J=O&&!!A&&Mt(A.color);$&&h.push([E,eo(R.color)]),J&&h.push([E,eo(A.color)]),!$&&!J&&h.push([E,p.color])});let T=h[0][0],x=h[h.length-1][0],k=x-T;if(u&&k>1e-4){let p=Math.floor(-T/k),b=Math.ceil((f-T)/k)-p;if(b>200)return null;let E=h;h=[];for(let R=p;R<p+b;R++)for(let[A,O]of E)h.push([A+R*k,O]);T+=p*k,x=T+b*k}let M=Math.max(x-T,.02/Math.max(e,1e-6));return{from:T,to:T+M,stops:h.map(([p,b])=>[Math.min(1,Math.max(0,(p-T)/M)),b])}}function so(n,e,u,f){if(e.kind==="linear"){let A=e.angle;if(e.corner){let L=Math.atan2(f,u);A={tr:L,br:Math.PI-L,bl:Math.PI+L,tl:-L}[e.corner]??L}let O=Math.sin(A),$=Math.cos(A),J=Math.abs(u*O)+Math.abs(f*$),U=to(e.stops,J,e.repeating);if(!U)return;let w=L=>u/2+O*J*(L-.5),g=L=>f/2-$*J*(L-.5),j=n.createLinearGradient(w(U.from),g(U.from),w(U.to),g(U.to));for(let[L,te]of U.stops)j.addColorStop(L,te);n.fillStyle=j,n.fillRect(0,0,u,f);return}let[i,h]=ln(e.at,u,f),T=[Math.abs(i),Math.abs(u-i)],x=[Math.abs(h),Math.abs(f-h)],k=e.extent.startsWith("closest")?Math.min:Math.max,M=k(...T),p=k(...x);if(e.size.length?(M=tt(e.size[0],u),p=e.size[1]?tt(e.size[1],f):M):e.circle?M=p=e.extent.endsWith("corner")?Math.hypot(M,p):k(M,p):e.extent.endsWith("corner")&&(M*=Math.SQRT2,p*=Math.SQRT2),M<.01||p<.01)return;let b=to(e.stops,M,e.repeating,Math.hypot(Math.max(...T)/M,Math.max(...x)/p));if(!b)return;let E=Math.max(0,M*b.from),R=n.createRadialGradient(0,0,E,0,0,Math.max(M*b.to,E+.001));for(let[A,O]of b.stops)R.addColorStop(A,O);n.save(),n.translate(i,h),n.scale(1,p/M),n.fillStyle=R,n.fillRect(-i,-h*M/p,u,f*M/p),n.restore()}function _o(n,e,u,f,i){let h=Wo(e),T=Je(e.backgroundSize,","),x=Je(e.backgroundPosition,","),k=Je(e.backgroundRepeat,",");for(let M=h.length-1;M>=0;M--){let p=h[M];if(!p)continue;let b=null,E=u.w,R=u.h;if(p.kind==="url"){if(b=ao(p.src),!un(b,i)||!dt(b))continue;E=b.naturalWidth,R=b.naturalHeight}let A=T[M%T.length]??"auto";if(A==="cover"||A==="contain"){let _=(A==="cover"?Math.max:Math.min)(u.w/E,u.h/R);E*=_,R*=_}else{let[_="auto",ne="auto"]=Je(A," "),ee=E/R;_!=="auto"&&(E=tt(_,u.w)),ne!=="auto"&&(R=tt(ne,u.h)),b&&_!=="auto"&&ne==="auto"&&(R=E/ee),b&&_==="auto"&&ne!=="auto"&&(E=R*ee)}if(!(E>=.5&&R>=.5))continue;let[O,$]=ln(x[M%x.length]??"0% 0%",u.w-E,u.h-R),J=k[M%k.length]??"repeat",[U,w=U]=J.split(" "),g=J!=="repeat-y"&&U!=="no-repeat",j=J!=="repeat-x"&&w!=="no-repeat",L=u.x+O,te=u.y+$,Y=g?Math.floor((f.x-L)/E):0,q=g?Math.floor((f.x+f.w-L-.01)/E):0,Z=j?Math.floor((f.y-te)/R):0,se=j?Math.floor((f.y+f.h-te-.01)/R):0;if(!((q-Y+1)*(se-Z+1)>400))try{for(let _=Z;_<=se;_++)for(let ne=Y;ne<=q;ne++)n.save(),n.translate(L+ne*E,te+_*R),b?n.drawImage(b,0,0,E,R):so(n,p,E,R),n.restore()}catch{n.restore()}}}function Ho(n,e,u,f,i,h,T,x){let k=e.textContent??"",M=k.replace(/\s+/g," ").trim();if(!M)return;x.selectNodeContents(e);let p=[...x.getClientRects()].filter(w=>w.width>.5);if(!p.some(T))return;let b=u.textTransform;b==="uppercase"?M=M.toLocaleUpperCase(h):b==="lowercase"?M=M.toLocaleLowerCase(h):b==="capitalize"&&(M=M.replace(/(^|\s)(\S)/g,(w,g,j)=>g+j.toUpperCase()));let E=u.direction==="rtl";n.font=`${u.fontStyle} ${u.fontWeight} ${u.fontSize} ${u.fontFamily}`,"letterSpacing"in n&&(n.letterSpacing=u.letterSpacing==="normal"?"0px":u.letterSpacing),n.direction=E?"rtl":"ltr",n.textAlign="left",n.fillStyle=u.color,n.textBaseline="alphabetic";let R=n.measureText("Hg\u0130\u015F"),A=R.fontBoundingBoxAscent,O=R.fontBoundingBoxDescent,$=n.measureText(" ").width,J=M.split(" "),U=0;p.forEach((w,g)=>{let j="";if(g===p.length-1)j=J.slice(U).join(" ");else for(;U<J.length;){let Y=j?`${j} ${J[U]}`:J[U];if(j&&n.measureText(Y).width>w.width+1)break;j=Y,U++}if(!j||!T(w))return;let L=g===0&&!E&&/^\s/.test(k)&&w.width-n.measureText(j).width>$*.5?$:0,te=w.top-i+(w.height-(A+O))/2+A;n.fillText(j,w.left-f+L,te)})}var Ke;function Vo(n,e,u,f){let i=n.getTransform(),h=i.a,T=i.d,x=Math.max(0,Math.floor(e.x*h+i.e)),k=Math.max(0,Math.floor(e.y*T+i.f)),M=Math.min(n.canvas.width,Math.ceil((e.x+e.w)*h+i.e))-x,p=Math.min(n.canvas.height,Math.ceil((e.y+e.h)*T+i.f))-k;if(M<1||p<1)return;let b=Math.ceil(f*h*3);Ke??=document.createElement("canvas"),Ke.width=M+2*b,Ke.height=p+2*b;let E=Ke.getContext("2d");E&&(E.imageSmoothingEnabled=!1,E.drawImage(n.canvas,x,k,M,p,b,b,M,p),E.drawImage(Ke,b,b,1,p,0,b,b,p),E.drawImage(Ke,b+M-1,b,1,p,b+M,b,b,p),E.drawImage(Ke,0,b,M+2*b,1,0,0,M+2*b,b),E.drawImage(Ke,0,b+p-1,M+2*b,1,0,b+p,M+2*b,b),n.save(),n.beginPath(),n.roundRect(e.x,e.y,e.w,e.h,u),n.clip(),n.setTransform(1,0,0,1,0,0),n.globalAlpha=1,n.clearRect(x,k,M,p),n.filter=`blur(${f*h}px)`,n.drawImage(Ke,x-b,k-b),n.restore())}function $o(n,e){let u=n.maskImage||n.webkitMaskImage;if(!u||u==="none"||!u.includes("gradient(")||Je(u,",").length!==1)return null;let f=n.maskSize||"auto",i=n.maskPosition||"0% 0%";if(f!=="auto"&&f!=="auto auto"||!/^(0%|0px) (0%|0px)$/.test(i))return null;let T=/gradient\(\s*(to\s+(left|right)\s*,|(90|270|-90)deg)/.test(u)?e.w:e.h,x=u.replace(/calc\(\s*(-?[\d.]+)%\s*([+-])\s*([\d.]+)px\s*\)/g,(M,p,b,E)=>`${T*Number(p)/100+(b==="-"?-1:1)*Number(E)}px`);if(x.includes("calc("))return null;let k=ro(x,n.color);return k&&k.kind!=="url"?k:null}var Yo=[],rn=0;function qo(n,e,u,f){let i=n.getTransform(),h=Math.max(0,Math.floor(e.x*i.a+i.e)),T=Math.max(0,Math.floor(e.y*i.d+i.f)),x=Math.min(n.canvas.width,Math.ceil((e.x+e.w)*i.a+i.e))-h,k=Math.min(n.canvas.height,Math.ceil((e.y+e.h)*i.d+i.f))-T;if(x<1||k<1)return;let M=Yo[rn]??=[document.createElement("canvas"),document.createElement("canvas")],p=M.map(R=>(R.width=x,R.height=k,R.getContext("2d"))),[b,E]=p;if(!b||!E)return void f();b.drawImage(n.canvas,h,T,x,k,0,0,x,k),n.save(),n.beginPath(),n.rect(e.x,e.y,e.w,e.h),n.clip(),rn++;try{f()}finally{rn--,n.restore()}E.drawImage(n.canvas,h,T,x,k,0,0,x,k);try{for(let[R,A]of[[b,"destination-out"],[E,"destination-in"]])R.globalCompositeOperation=A,R.setTransform(i.a,0,0,i.d,i.e-h+e.x*i.a,i.f-T+e.y*i.d),so(R,u,e.w,e.h),R.setTransform(1,0,0,1,0,0),R.globalCompositeOperation="source-over"}catch{return}n.save(),n.setTransform(1,0,0,1,0,0),n.globalAlpha=1,n.filter="none",n.clearRect(h,T,x,k),n.drawImage(M[0],h,T),n.globalCompositeOperation="lighter",n.drawImage(M[1],h,T),n.restore()}function jo(n,e){let u=n.position!=="static",f=(u||e)&&n.zIndex!=="auto"&&parseInt(n.zIndex,10)||0;return f?[f<0?0:3,f]:[u||n.opacity!=="1"||n.transform!=="none"||n.filter!=="none"||n.isolation==="isolate"||(n.backdropFilter||"none")!=="none"?2:1,0]}function Ko(n,e){if(!n||n==="none")return null;let u=/^path\((?:[a-z-]+\s*,\s*)?["'](.*)["']\)$/s.exec(n);if(u){let O=new Path2D;return O.addPath(new Path2D(u[1]),new DOMMatrix().translate(e.x,e.y)),O}let f=/^inset\((.*)\)$/s.exec(n);if(!f)return null;let[i,h=""]=f[1].split(/\s+round\s+/),T=(O,$)=>O.endsWith("%")?parseFloat(O)/100*$:parseFloat(O)||0,x=i.trim().split(/\s+/),k=T(x[0],e.h),M=T(x[1]??x[0],e.w),p=T(x[2]??x[0],e.h),b=T(x[3]??x[1]??x[0],e.w),E=Math.max(0,e.w-b-M),R=Math.max(0,e.h-k-p),A=new Path2D;return A.roundRect(e.x+b,e.y+k,E,R,Math.min(h?T(h.trim().split(/\s+/)[0],Math.min(E,R)):0,E/2,R/2)),A}var Jo=["Top","Right","Bottom","Left"],ct=(n,e)=>[2*n[0]-e[0],2*n[1]-e[1]],no=n=>n.width<=0||n.height<=0||n.width<=1&&n.height<=1,sn;function Qo(n){if(sn?.of===n)return sn.is;let e;try{e=Intl.getCanonicalLocales(n)[0]}catch{}return sn={of:n,is:e},e}function io(n,e,u){let{origin:f,region:i,pinnedIn:h,skip:T,onStale:x,cacheKey:k=document.documentElement.className,found:M}=u,p=f.left,b=f.top,E=[],R=w=>!i||w.right>i.left&&w.left<i.right&&w.bottom>i.top&&w.top<i.bottom,A=Qo(document.documentElement.lang),O=document.createRange(),$=(w,g,j=!1,L=getComputedStyle(w),te)=>{if(T?.(w))return;let Y=L.display;if(Y==="none"||L.visibility==="hidden")return;let q=g*Number(L.opacity);if(q<.01)return;let Z=j||w===e?"":L.position;if(Z==="fixed"||Z==="sticky"){E.push({element:w,opacity:g}),M?.pinned.push(w);return}let se=()=>{let Q=/flex|grid/.test(Y),H=[];if(L.contentVisibility==="hidden")return;let X=w instanceof HTMLDetailsElement&&!w.open?w.querySelector(":scope > summary"):void 0;for(let N of w.childNodes){if(X!==void 0&&N!==X)continue;if(!(N instanceof Element)){H.push({node:N,childStyle:null,layer:1,z:0});continue}let G=getComputedStyle(N),K,ce=G.position;if(ce!=="fixed"&&ce!=="sticky"&&G.display!=="contents"&&(K=N.getBoundingClientRect(),no(K)||!R(K)))continue;let[pe,Re]=jo(G,Q);H.push({node:N,childStyle:G,layer:pe,z:Re,rect:K})}H.sort((N,G)=>N.layer-G.layer||N.z-G.z);for(let{node:N,childStyle:G,rect:K}of H)G?$(N,q,!1,G,K):N.nodeType===Node.TEXT_NODE&&(n.globalAlpha=q,Ho(n,N,L,p,b,A,R,O))};if(Y==="contents"){se();return}let _=te??w.getBoundingClientRect();if(no(_)||!R(_))return;if(M){if(j)M.touched=!0;else if(!M.loose){let Q=w.style;M.loose=L.animationName!=="none"||L.backgroundImage!=="none"&&L.backgroundAttachment.includes("fixed")||!!Q&&!!(Q.transform||Q.translate||Q.rotate||Q.scale)}}let ne={x:_.left-p,y:_.top-b,w:_.width,h:_.height},ee=Ko(L.clipPath,ne);ee&&(n.save(),n.clip(ee));try{let Q=$o(L,ne);Q?qo(n,ne,Q,()=>U(w,L,_,ne,q,se,Y==="inline")):U(w,L,_,ne,q,se,Y==="inline")}finally{ee&&n.restore()}},J=(w,g,j)=>{let L=w.backgroundClip!=="text",te=L?w.backgroundColor:"";if(L&&Mt(te)&&(n.beginPath(),n.roundRect(g.x,g.y,g.w,g.h,j()),n.fillStyle=te,n.fill()),L&&w.backgroundImage!=="none"){let Y={...g};i&&(Y.x=Math.max(g.x,i.left-p),Y.y=Math.max(g.y,i.top-b),Y.w=Math.min(g.x+g.w,i.right-p)-Y.x,Y.h=Math.min(g.y+g.h,i.bottom-b)-Y.y);let q=w.backgroundAttachment.includes("fixed")?{x:-p,y:-b,w:innerWidth,h:innerHeight}:g;n.save(),n.beginPath(),n.roundRect(g.x,g.y,g.w,g.h,j()),n.clip(),_o(n,w,q,Y,x),n.restore()}if(w.borderWidth!=="0px"){let Y=Jo.map(H=>({width:parseFloat(w[`border${H}Width`])||0,line:w[`border${H}Style`],color:w[`border${H}Color`]})),[q,Z,se,_]=Y.map(H=>H.width),ne=Y.every(H=>H.width===q&&H.line===Y[0].line&&H.color===Y[0].color),ee=[[g.x,g.y],[g.x+g.w,g.y],[g.x+g.w,g.y+g.h],[g.x,g.y+g.h]],Q=[[g.x+_,g.y+q],[g.x+g.w-Z,g.y+q],[g.x+g.w-Z,g.y+g.h-se],[g.x+_,g.y+g.h-se]];Y.forEach(({width:H,line:X,color:N},G)=>{if(!(!(H>0)||X==="none"||!Mt(N)||ne&&G>0)){if(n.save(),n.beginPath(),ne)n.roundRect(g.x+H/2,g.y+H/2,g.w-H,g.h-H,Io(j(),H/2));else{let[K,ce,pe,Re]=[ee[G],ee[(G+1)%4],Q[(G+1)%4],Q[G]];oo(j())&&(n.roundRect(g.x,g.y,g.w,g.h,j()),n.clip(),n.beginPath());for(let[Ie,nt]of[ct(K,Re),ct(ce,pe),ct(pe,ce),ct(Re,K)])n.lineTo(Ie,nt);n.clip(),n.beginPath();let Le=[(K[0]+Re[0])/2,(K[1]+Re[1])/2],He=[(ce[0]+pe[0])/2,(ce[1]+pe[1])/2];n.moveTo(...ct(Le,He)),n.lineTo(...ct(He,Le))}n.lineWidth=H,n.strokeStyle=N,n.setLineDash(X==="dashed"?[4,3]:[]),n.stroke(),n.restore()}})}},U=(w,g,j,L,te,Y,q)=>{let Z,se=()=>Z??=qn(g,j.width,j.height),_=/blur\(([\d.]+)px\)/.exec(g.backdropFilter);_&&Vo(n,L,se(),Number(_[1])),n.globalAlpha=te;let ne=q?w.getClientRects():void 0;if(ne&&ne.length>1){let Q=(g.boxDecorationBreak||g.getPropertyValue("-webkit-box-decoration-break"))==="clone",H=g.direction==="rtl",X=0;for(let G of ne)X+=G.width;let N=0;for(let G of ne){let K={x:G.left-p,y:G.top-b,w:G.width,h:G.height};n.save(),n.beginPath(),n.rect(K.x,K.y,K.w,K.h),n.clip(),Q||(K.x-=H?X-N-G.width:N,K.w=X),N+=G.width;let ce;J(g,K,()=>ce??=qn(g,K.w,K.h)),n.restore()}}else J(g,L,se);if(w instanceof SVGSVGElement){Xo(n,w,g.color,L,x,k);return}if(w instanceof HTMLCanvasElement){w.width&&w.height&&dt(w)&&n.drawImage(w,L.x,L.y,L.w,L.h);return}if(w instanceof HTMLImageElement){let Q=w.currentSrc||w.src;if(!Q)return;let H=w.complete&&w.naturalWidth&&dt(w,Q)?w:ao(Q);un(H,x)&&dt(H,Q)&&Kn(n,H,H.naturalWidth,H.naturalHeight,L,se(),g);return}if(w instanceof HTMLVideoElement){w.readyState>=2&&w.videoWidth&&dt(w,w.currentSrc)&&Kn(n,w,w.videoWidth,w.videoHeight,L,se(),g);return}let ee=w!==e&&g.overflow!=="visible"&&w!==document.body&&w!==document.documentElement;ee&&(n.save(),n.beginPath(),n.roundRect(L.x,L.y,L.w,L.h,se()),n.clip()),Y(),ee&&n.restore()};$(e,1);for(let w=0;w<E.length;w++){if(h){let g=E[w].element.getBoundingClientRect();if(!(g.right>h.left&&g.left<h.right&&g.bottom>h.top&&g.top<h.bottom))continue}$(E[w].element,E[w].opacity,!0)}n.globalAlpha=1}function lo(){let n=document.querySelector(".tab-bar");if(!n||n.dataset.kunGlassInstalled)return;n.dataset.kunGlassInstalled="1";let e=matchMedia("(prefers-reduced-motion: reduce)"),u=document.createElement("span");u.className="kun-liquid-pill",u.setAttribute("aria-hidden","true"),n.prepend(u);let f=document.createElement("canvas");f.className="kun-liquid-canvas",f.setAttribute("aria-hidden","true"),n.prepend(f);let i=null,h=null,T=!1,x=!1,k=0,M=0,p=0,b=0,E=!0,R=!1,A=null,O={x:0,v:0},$={x:0,v:0},J={x:0,v:0},U={x:0,v:0},w={x:0,v:0},g={x:0,y:0,w:0,h:0};function j(){return n.querySelector(".tab-item.active")}function L(){return document.body.classList.contains("glass-on")&&!e.matches&&!document.hidden}function te(X){return{x:X.offsetLeft+X.offsetWidth/2,y:X.offsetTop+X.offsetHeight/2,w:X.offsetWidth,h:X.offsetHeight}}function Y(){let X=J.x*(1+w.x*.09),N=U.x*(1+w.x*.15);u.style.width=X+"px",u.style.height=N+"px",u.style.transform="translate3d("+(O.x-X/2)+"px,"+($.x-N/2)+"px,0)"}function q(){cancelAnimationFrame(k),clearTimeout(M),M=0,k=0,R=!1,p=0,b=0,delete n.dataset.kunGlassSlide,delete n.dataset.kunGlassGpu,h&&(h.dirty=!0,i?.wake())}function Z(X){O.x=X.x,$.x=X.y,J.x=X.w,U.x=X.h,O.v=$.v=J.v=U.v=w.v=0,w.x=0,Y()}function se(){if(x=!1,!(T||!L()||R)){T=!0;try{let X=performance.now();i=Yn();let N=f.getContext("2d");if(!i||!N)return;if(performance.now()-X>150){i=null;return}h={canvas:f,ctx:N,visible:!0,dirty:!1,step:()=>!1,lens:()=>{if(!R||!L()||!n.offsetWidth)return null;let G=n.offsetWidth,K=n.offsetHeight,ce=9,pe=W(w.x),Re=i.resolveColor(getComputedStyle(document.body).getPropertyValue("--ku-fluid-fill")||"#204237"),Le=i.resolveColor($n(n)),He=n.getBoundingClientRect();return{left:-ce,top:-ce,width:G+2*ce,height:K+2*ce,unit:Math.max(.15,U.x/80),cx:O.x+ce,cy:$.x+ce,hx:Math.max(1,J.x/2*(1+.09*pe)),hy:Math.max(1,U.x/2*(1+.15*pe)),radius:Math.min(14,U.x/2),bodyX:0,bevel:22,shadow:.05,shadowSoftness:18,shadowOffset:7,strength:.6*pe,color:[Re[0],Re[1],Re[2]],surface:[Le[0],Le[1],Le[2]],edgeClear:0,borderAlpha:.35,borderWidth:.8,refraction:{paint:Ie=>{if(!E)return!1;E=!1,Ie.translate(ce,ce),io(Ie,n,{origin:He,skip:nt=>nt===f||nt===u,onStale:()=>{h&&R&&(E=!0,h.dirty=!0,i?.wake())},cacheKey:document.body.className})},refract:zt(2,17,pe),magnify:.07*pe,dispersion:.035*pe,blurCenter:1,blurEdge:2,frost:1-pe*.65},cursorLight:!1,pointerLight:!1,screenX:He.left+O.x,screenY:He.top+$.x}},drawn:()=>{R&&L()&&(n.dataset.kunGlassGpu="1")},lost:()=>{delete n.dataset.kunGlassGpu,h=null,i=null}},i.add(h)}catch{h=null,i=null}}}function _(){!L()||T||x||R||(x=!0,"requestIdleCallback"in window?window.requestIdleCallback(se):window.setTimeout(se,250))}function ne(X){if(k=0,!L()||!j()||!n.offsetWidth){q();return}if(b&&X-b>700){q(),Z(g),_();return}let N=p?(X-p)/1e3:1/60;if(N>.12&&h){try{i?.remove(h)}catch{}h=null,i=null,delete n.dataset.kunGlassGpu}let G=Math.max(.001,Math.min(.12,N));p=X;let K=ze(O,g.x,lt.slide,G),ce=ze($,g.y,lt.slide,G),pe=ze(J,g.w,lt.slide,G),Re=ze(U,g.h,lt.slide,G),Le=ze(w,Math.abs(O.x-g.x)>g.w*.12?1:0,lt.press,G);Y(),h&&(h.dirty=!0,i?.wake()),K||ce||pe||Re||Le?k=requestAnimationFrame(ne):(q(),Z(g),_())}function ee(X){let N=j(),G=A;if(A=N,!N){q();return}if(g=te(N),!L()||!X||!G||!g.w||!g.h){q(),Z(g),_();return}if(N===G){_();return}R||Z(te(G)),R=!0,b=performance.now(),E=!0,n.dataset.kunGlassSlide="1",clearTimeout(M),M=window.setTimeout(()=>{R&&(q(),Z(g),_())},700),k||(p=0,k=requestAnimationFrame(ne))}let Q=new MutationObserver(X=>{if(X.some(N=>N.target===document.body)){ee(!1);return}ee(!0)});Q.observe(document.body,{attributes:!0,attributeFilter:["class"]}),Q.observe(n,{subtree:!0,attributes:!0,attributeFilter:["class"]});let H=new ResizeObserver(()=>ee(!1));H.observe(n),n.querySelectorAll(".tab-item").forEach(X=>H.observe(X)),e.addEventListener?.("change",()=>ee(!1)),document.addEventListener("visibilitychange",()=>ee(!1)),window.addEventListener("orientationchange",()=>ee(!1)),ee(!1)}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",lo,{once:!0}):lo();})();
