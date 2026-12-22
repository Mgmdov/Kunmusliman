(()=>{function $e(n,e,{omega:u,zeta:f},i){let h=n.x-e;if(f>.9995){let R=n.v+u*h,M=Math.exp(-u*i);n.x=e+(h+R*i)*M,n.v=(n.v-u*R*i)*M}else{let R=u*Math.sqrt(1-f*f),M=(n.v+f*u*h)/R,p=Math.exp(-f*u*i),b=Math.cos(R*i),T=Math.sin(R*i),L=(h*b+M*T)*p;n.x=e+L,n.v=p*R*(M*b-h*T)-f*u*L}let k=Math.max(1,Math.abs(e)),v=Math.abs(n.x-e)<5e-4*k&&Math.abs(n.v)<.005*k;return v&&(n.x=e,n.v=0),!v}var Lt={amount:3.55,stack:3,select:.45,selectReach:1.6,selectSpread:1.2,selectLeave:.5,reach:1.65,spread:3,hold:.2,riseSpeed:60,fadeSpeed:5.5,spreadSpeed:5,cover:.9,coverUntil:.1,coverFadeSpeed:10,halo:.35},q={line:1,band:.7,depth:.58,fall:1,soft:1,gain:1.8,dim:.65,under:.08,underFull:.24,reach:.55,reachMin:24,reachMax:96,near:.25,mid:.35,far:.4,bounce:.6,tint:1,fade:600},sn={...Lt,reach:.7,spread:.7,riseSpeed:24,coverUntil:.5},Fo={hold:.05,riseSpeed:90,fadeSpeed:11,spreadSpeed:10},$n={...Lt,stack:3.5,hold:.5},Zo={...sn,stack:$n.stack,hold:$n.hold},Ce={on:!0,strength:.3,strengthDark:.16,press:1,size:.9,sizeMin:36,sizeMax:180,rise:.24,riseBounce:.2,fade:.42},gt={press:{omega:16,zeta:.6},hoverX:{omega:17,zeta:.42},hoverY:{omega:12,zeta:.34},dropletOut:{omega:5,zeta:.72},dropletIn:{omega:13,zeta:.7},budBody:{omega:9,zeta:.6},budOut:{omega:10.8,zeta:.75},budIn:{omega:31.46,zeta:1},slide:{omega:14,zeta:.75},drag:{omega:40,zeta:.999}},he={on:!0,smallUntil:72,smallReach:4,smallReachPerPx:.15,reach:3,reachPerPx:.04,reachMax:10,resistance:.55,follow:.18,followPerPx:5e-4,release:.5,releaseBounce:.42,stretch:.5,stretchPerSpeed:7e-5,stretchPerDrift:5e-5,smallStretchMax:.2,stretchMax:.12,driftIn:12,driftOut:10},Je={on:!0,reach:1.2,reachMin:2,reachMax:6,light:.07,lightFade:1};function Ao(n){return Je.on?Math.min(Math.max(Je.reach*n,Je.reachMin),Math.max(Je.reachMin,Je.reachMax)):0}var rn=new WeakSet;function Yn(n,e,u=.55){return e>0?Math.sign(n)*e*(1-1/(Math.abs(n)*u/e+1)):0}var Vt=(n,e,u)=>n+(e-n)*u,W=(n,e=0,u=1)=>Math.max(e,Math.min(u,n)),Ht=(n,e,u)=>{let f=W((u-n)/(e-n));return f*f*(3-2*f)};var Do=n=>!!n&&n!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(n)&&!/\/\s*0\)$/.test(n);function jn(n){for(let e=n;e;e=e.parentElement){let u=getComputedStyle(e).backgroundColor;if(Do(u))return u}return getComputedStyle(document.documentElement).colorScheme.includes("dark")?"black":"white"}var Po=120,qn=["uDrops[0]","uDrops[1]","uDrops[2]","uDrops[3]"],Go=`#version 300 es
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
`,Oo=`#version 300 es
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
`;function Io(){let n=document.createElement("canvas"),e=n.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!e)return null;let u=(t,o)=>{let r=e.createShader(t);return r?(e.shaderSource(r,o),e.compileShader(r),r):null},f=u(e.VERTEX_SHADER,Go),i=u(e.FRAGMENT_SHADER,Oo),h=e.createProgram();if(!f||!i||!h)return null;if(e.attachShader(h,f),e.attachShader(h,i),e.linkProgram(h),!e.getProgramParameter(h,e.LINK_STATUS)){for(let t of[f,i])e.getShaderParameter(t,e.COMPILE_STATUS)||console.warn("[liquid-glass] shader failed to compile",e.getShaderInfoLog(t));return null}e.useProgram(h),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW);let k=e.getAttribLocation(h,"a");e.enableVertexAttribArray(k),e.vertexAttribPointer(k,2,e.FLOAT,!1,0,0);let v=()=>{let t=document.createElement("canvas");return{canvas:t,ctx:t.getContext("2d")}},R=t=>{e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,t?e.LINEAR_MIPMAP_LINEAR:e.LINEAR)},M=t=>{let o=e.createTexture();return e.bindTexture(e.TEXTURE_2D,o),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array(4)),R(t),t&&e.generateMipmap(e.TEXTURE_2D),o},p=v(),b=(t,o,r,s)=>t.tex&&t.w===o&&t.h===r?(e.bindTexture(e.TEXTURE_2D,t.tex),!1):(t.tex&&e.deleteTexture(t.tex),t.tex=e.createTexture(),e.bindTexture(e.TEXTURE_2D,t.tex),R(s),e.texStorage2D(e.TEXTURE_2D,s?Math.floor(Math.log2(Math.max(o,r)))+1:1,e.RGBA8,o,r),t.w=o,t.h=r,!0),T=(t,o,r,s)=>{let d=o.width,l=o.height;if(b(t,d,l,r)&&(s=null),s&&p.ctx){let a=Math.min(d,Math.max(p.canvas.width,s.w)),y=Math.min(l,Math.max(p.canvas.height,s.h));(p.canvas.width!==a||p.canvas.height!==y)&&(p.canvas.width=a,p.canvas.height=y),s={x:Math.min(s.x,d-a),y:Math.min(s.y,l-y),w:a,h:y};let E=p.ctx;E.globalCompositeOperation="copy",E.imageSmoothingEnabled=!1,E.drawImage(o,s.x,s.y,s.w,s.h,0,0,s.w,s.h),e.texSubImage2D(e.TEXTURE_2D,0,s.x,l-s.y-s.h,e.RGBA,e.UNSIGNED_BYTE,p.canvas)}else s=null,e.texSubImage2D(e.TEXTURE_2D,0,0,0,e.RGBA,e.UNSIGNED_BYTE,o);return r&&e.generateMipmap(e.TEXTURE_2D),s??null},L=v(),D=v();if(!L.ctx||!D.ctx)return null;let O=12,j=new Map,Z=0,U=(t,o)=>{let r=v();return r.canvas.width=t,r.canvas.height=o,r},w=(t,o,r,s)=>{let d=`${t}x${o}|${r}x${s}`,l=j.get(d);if(!l){if(j.size>=O){let a="",y=1/0;for(let[C,P]of j)P.used<y&&([a,y]=[C,P.used]);let E=j.get(a);for(let C of E?[E.back,E.front]:[])C&&(C.canvas.width=C.canvas.height=0);j.delete(a)}j.set(d,l={back:U(t,o),front:null,used:0})}return r&&!l.front&&(l.front=U(r,s)),l.used=++Z,l},g={most:2},N=(t,o)=>{let r=t.refraction;if(!r||t.blob?.material||W(r.blurMix??1)<1)return 0;let s=Math.max(0,r.blur??0)*Math.min(1,Math.max(.05,t.tune?.frostEdge??1))*o;return s>0?W(Math.floor(Math.log2(s*.8)-.5),0,g.most):0},F=new Map,ne=v();if(!ne.ctx)return null;let K=[],Q=new Map,J=.5,le=new Set,_=.25,oe=2,re=document.createElement("canvas"),ee=re.getContext("2d",{willReadFrequently:!0}),V=t=>{if(!ee)return null;let o=Math.max(1,Math.round(t.width*_)),r=Math.max(1,Math.round(t.height*_));return(re.width<o||re.height<r)&&(re.width=Math.max(re.width,o),re.height=Math.max(re.height,r)),ee.globalCompositeOperation="copy",ee.imageSmoothingQuality="high",ee.drawImage(t,0,0,t.width,t.height,0,0,o,r),ee.getImageData(0,0,o,r).data},Le=(t,o)=>{if(t.length!==o.length)return!0;for(let r=0;r<t.length;r++)if(Math.abs(t[r]-o[r])>oe)return!0;return!1},$,Y=()=>{if($!==void 0)return $;$=null;let t=u(e.FRAGMENT_SHADER,No),o=e.createProgram(),r=e.createFramebuffer();return!t||!o||!r||(e.attachShader(o,f),e.attachShader(o,t),e.bindAttribLocation(o,k,"a"),e.linkProgram(o),!e.getProgramParameter(o,e.LINK_STATUS))?null:(e.useProgram(o),e.uniform1i(e.getUniformLocation(o,"uWas"),4),e.uniform1i(e.getUniformLocation(o,"uNext"),5),e.useProgram(h),$={program:o,at:e.getUniformLocation(o,"uMix"),fbo:r,sure:!1})},te=t=>{[t.pic,t.next]=[t.next,t.pic],t.since=0},pe=(t,o,r,s)=>{let d=Y();if(!d)return te(t);if(e.activeTexture(e.TEXTURE4),e.bindTexture(e.TEXTURE_2D,t.was.tex),e.activeTexture(e.TEXTURE5),e.bindTexture(e.TEXTURE_2D,t.next.tex),e.activeTexture(e.TEXTURE2),b(t.pic,t.w,t.h,!0),e.bindFramebuffer(e.FRAMEBUFFER,d.fbo),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t.pic.tex,0),!d.sure&&(d.sure=!0,e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE))return e.bindFramebuffer(e.FRAMEBUFFER,null),$=null,te(t);e.viewport(0,0,t.w,t.h),e.useProgram(d.program),e.uniform4f(d.at,t.dx,t.dy,o,0),e.drawArrays(e.TRIANGLES,0,3),e.bindFramebuffer(e.FRAMEBUFFER,null),e.useProgram(h),e.viewport(0,0,r,s),e.generateMipmap(e.TEXTURE_2D)},Te=400,ze=2e3,Ge=!1,at=!1,ke={back:M(!0),front:M(!1)};e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,ke.front),e.activeTexture(e.TEXTURE0);let ct=120,dt={reach:48,after:600};e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!0),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),e.uniform1i(e.getUniformLocation(h,"uBack"),0),e.uniform1i(e.getUniformLocation(h,"uFront"),1),e.uniform1i(e.getUniformLocation(h,"uAround"),2);let S={area:15e4,sigma:5,texel:2.5,most:3};e.uniform1i(e.getUniformLocation(h,"uFrostPic"),3);let H=e.getUniformLocation(h,"uFrostPass"),fe=0,X={tex:null,fbo:null,w:0,h:0,broken:!1},ue=(t,o)=>{if(X.broken)return!1;if(X.tex&&X.w>=t&&X.h>=o)return!0;let r=Math.max(X.w,t),s=Math.max(X.h,o);return X.tex&&e.deleteTexture(X.tex),X.tex=e.createTexture(),e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,X.tex),R(!1),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA8,r,s),X.fbo??(X.fbo=e.createFramebuffer()),e.bindFramebuffer(e.FRAMEBUFFER,X.fbo),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,X.tex,0),X.broken=e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE,e.bindFramebuffer(e.FRAMEBUFFER,null),X.w=r,X.h=s,!X.broken},ve=new Map,Ue=t=>(ve.has(t)||ve.set(t,e.getUniformLocation(h,t)),ve.get(t)??null),Fe=[],Ye=[],rt=[],x=(t,o,r,s,d)=>{Ye.push(t),rt.push(r===void 0?1:s===void 0?2:d===void 0?3:4),Fe.push(o,r??0,s??0,d??0)},fn=new Map,fo=()=>{for(let t=0;t<Ye.length;t++){let o=t*4,r=Fe[o],s=Fe[o+1],d=Fe[o+2],l=Fe[o+3],a=fn.get(Ye[t]);if(a&&a[0]===r&&a[1]===s&&a[2]===d&&a[3]===l)continue;a?[a[0],a[1],a[2],a[3]]=[r,s,d,l]:fn.set(Ye[t],a=[r,s,d,l]);let y=Ue(Ye[t]);rt[t]===1?e.uniform1f(y,r):rt[t]===2?e.uniform2f(y,r,s):rt[t]===3?e.uniform3f(y,r,s,d):e.uniform4f(y,r,s,d,l)}},mn=new WeakMap,qe=new Set,pn=window.matchMedia("(prefers-reduced-motion: reduce)"),Ft=!1,qt=document.createElement("canvas");qt.width=qt.height=1;let vt=qt.getContext("2d",{willReadFrequently:!0}),mo=/^(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)|black|white|transparent)$/i,At=new Map,po=t=>{if(!vt)return[1,1,1,1];let o=mo.test(t)&&!/currentcolor/i.test(t),r=o?At.get(t):void 0;if(r)return[r[0],r[1],r[2],r[3]];let s=document.createElement("span");s.style.color=t,document.body.appendChild(s);let d=getComputedStyle(s).color;s.remove(),vt.clearRect(0,0,1,1),vt.fillStyle=d,vt.fillRect(0,0,1,1);let[l,a,y,E]=vt.getImageData(0,0,1,1).data;return o&&(At.size>400&&At.clear(),At.set(t,[l/255,a/255,y/255,E/255])),[l/255,a/255,y/255,E/255]},ce={x:0,y:0,active:!1,moved:!1,mix:0},ge={x:0,y:0,over:null,id:-1},Xe=new Map,jt=!1,Ne=t=>t.canvas.parentElement,gn=t=>!!t.blob&&Math.abs(ge.x-(t.sx-t.bodyX+t.blob.x))<=t.blob.hx&&Math.abs(ge.y-(t.sy+t.blob.y))<=t.blob.hy,bn=(t,o)=>{if((Math.abs(ge.x-o.sx)>o.hx||Math.abs(ge.y-o.sy)>o.hy)&&!gn(o))return!1;if(o.free)return!0;let r=Ne(t);return!!r&&ge.over instanceof Node&&r.contains(ge.over)&&!r.matches(':disabled, [data-disabled], [aria-disabled="true"]')},go=t=>{let o=Ne(t);for(let[r,s]of Xe){let d=Ne(r);if(r!==t&&!s.free&&r.visible&&o&&d&&d!==o&&o.contains(d)&&bn(r,s))return!1}return!0},bo=(t,o,r)=>{let s=Xe.get(t);if(!s)return!1;let d=s.press||s.key,l=Ce.on&&d?Ce.press:0;if(r){let a=s.glow.x!==l;return s.glow.x=l,s.glow.v=0,a}return $e(s.glow,l,d?{omega:2*Math.PI/Math.max(Ce.rise,.01),zeta:W(1-Ce.riseBounce,.05,1)}:{omega:2*Math.PI/Math.max(Ce.fade,.01),zeta:1},o)},wn=":is([role=option],[role=menuitem],[data-glass-item],[data-glass-pick])",Ze=new Map,Dt=(t,o=!1)=>{if(o)return{...Dt(t),...Fo};if(t<=0)return Lt;if(t>=1)return sn;let r={...Lt};for(let s of Object.keys(r))r[s]=Vt(Lt[s],sn[s],t);return r},yt=(t,o,r,s,d,l=!1,a=!1)=>{let y=Ne(t);if(!y)return null;let E=Ze.get(t);E||Ze.set(t,E={glow:{x:0,v:0},spread:{x:0,v:0},x:0,y:0,hold:0,level:0,small:0,height:0,by:-1,key:!1,choice:!1,halo:!1,brief:!1});let C=y.getBoundingClientRect();E.glow.x<.08&&(E.spread.x=E.spread.v=0),E.x=o===void 0?0:W(o-(C.left+C.width/2),-C.width/2,C.width/2),E.y=r===void 0?0:W(r-(C.top+C.height/2),-C.height/2,C.height/2),E.choice=!!s,E.halo=l,E.brief=a,E.height=(s??d??y).offsetHeight,E.small=s?0:1-Ht(2,2.4,(d??y).offsetWidth/Math.max(E.height,1));let P=Dt(E.small,E.brief);return E.level=Math.min(Math.max(E.glow.x,0)+(s?P.select:1),P.stack),E.hold=P.hold,de(),E},wo=(t,o,r)=>{let s=Ze.get(t);if(!s)return!1;if(r){let C=s.glow.x!==0;return s.glow.x=s.glow.v=s.spread.x=s.spread.v=s.hold=0,C}let d=s.by!==-1||s.key||s.hold>0,l=s.hold>0;s.hold=Math.max(0,s.hold-o);let a=Dt(s.small,s.brief),y=$e(s.glow,d?s.level:0,{omega:d?a.riseSpeed:a.fadeSpeed,zeta:1},o),E=$e(s.spread,d||s.glow.x>.004?1:0,{omega:a.spreadSpeed,zeta:1},o);return l||y||E&&s.glow.x>.004},xn=t=>{let o=Ze.get(t);if(!o||o.glow.x<=.004)return;let r=Dt(o.small,o.brief),s=Math.max(.5,t.grow??1),d=W(o.spread.x),l=o.choice?r.selectReach+r.selectSpread*d:r.reach+r.spread*d;return{x:o.x/s,y:o.y/s,r:o.height*l,amount:Math.max(0,o.glow.x)*r.amount,blob:1,halo:o.halo?{around:"body",amount:r.halo}:void 0}},je=new Map,vn=t=>{let o=je.get(t);return o||je.set(t,o={x:{x:0,v:0},y:{x:0,v:0},by:null,driftX:0,driftY:0,own:null,moved:"",scaled:""}),o},yn=(t,o)=>{let r=t.getBoundingClientRect();return{x:r.left+r.width/2-o.x.x,y:r.top+r.height/2-o.y.x}},Mn=(t,o)=>{o.by=null,t.held=!1},xo=(t,o,r)=>{let s=je.get(t);if(!s&&t.grow===void 0)return!1;let d=Ne(t);if(!d)return!1;let l=s??vn(t);l.by&&(t.pull!==!0||!he.on)&&Mn(t,l);let a=1,y=1,E=!1;if(r)l.x.x=l.x.v=l.y.x=l.y.v=l.driftX=l.driftY=0;else if(l.by||l.x.x!==0||l.y.x!==0||l.x.v!==0||l.y.v!==0||l.driftX!==0||l.driftY!==0){let we=Math.max(d.offsetWidth,1),ae=Math.max(d.offsetHeight,1),ye=Math.max(we,ae),Me=ye<=he.smallUntil,Se=0,me=0,z=l.by;if(z){let xe=yn(d,l),ft=Me?z.nowX-z.x-(xe.x-z.cx):z.nowX-W(z.nowX,xe.x-we/2,xe.x+we/2),mt=Me?z.nowY-z.y-(xe.y-z.cy):z.nowY-W(z.nowY,xe.y-ae/2,xe.y+ae/2),kt=Me?he.smallReach+he.smallReachPerPx*ye:Math.min(he.reachMax,he.reach+he.reachPerPx*ye);Se=Yn(ft,kt,he.resistance),me=Yn(mt,kt,he.resistance),o>0&&(l.driftX+=((xe.x-z.lastX)/o-l.driftX)*Math.min(1,o*he.driftIn),l.driftY+=((xe.y-z.lastY)/o-l.driftY)*Math.min(1,o*he.driftIn)),z.lastX=xe.x,z.lastY=xe.y}else l.driftX=Math.abs(l.driftX)<1?0:l.driftX*Math.exp(-o*he.driftOut),l.driftY=Math.abs(l.driftY)<1?0:l.driftY*Math.exp(-o*he.driftOut);let He=z?{omega:2*Math.PI/(he.follow+he.followPerPx*z.size),zeta:1}:{omega:2*Math.PI/he.release,zeta:1-he.releaseBounce},it=$e(l.x,Se,He,o),Et=$e(l.y,me,He,o),Xt=Me?he.smallStretchMax:he.stretchMax,Ae=(xe,ft,mt)=>Math.min(Xt,he.stretch*Math.abs(xe.x)/ft+he.stretchPerSpeed*Math.abs(xe.v)+he.stretchPerDrift*Math.abs(mt)),et=Ae(l.x,we,l.driftX),Tt=Ae(l.y,ae,l.driftY);a=(1+et)/Math.sqrt(1+Tt),y=(1+Tt)/Math.sqrt(1+et),E=!!z||it||Et||l.driftX!==0||l.driftY!==0}let C=Math.abs(l.x.x)>.01||Math.abs(l.y.x)>.01,P=`${l.x.x.toFixed(3)}px`,G=`${l.y.x.toFixed(3)}px`,c=C?l.own?`calc(${l.own[0]} + ${P}) calc(${l.own[1]??"0px"} + ${G})`:`${P} ${G}`:"",A=t.grow??1,I=Math.abs(a-1)<1e-4&&Math.abs(y-1)<1e-4,B=I?A===1?"":A.toFixed(4):`${(A*a).toFixed(5)} ${(A*y).toFixed(5)}`;(c!==l.moved||B!==l.scaled)&&(E=!0),c!==l.moved&&(d.style.translate=l.moved=c),B!==l.scaled&&(d.style.scale=l.scaled=B);let se=t.pulled??(t.pulled={x:0,y:0,sx:1,sy:1});return se.x=C?l.x.x:0,se.y=C?l.y.x:0,se.sx=I?1:a,se.sy=I?1:y,E},Sn=t=>{let o=ce.x-t.screenX,r=ce.y-t.screenY,s=Math.hypot(o,r),d=t.cursorLight?ce.mix:0;return{aim:d>0&&s>.5?Math.round(Math.atan2(r,o)*(360/Math.PI))*Math.PI/360:-Math.PI/2,mix:d}},En=(t,o)=>{let r=Ce.on&&o.pointerLight!==!1?W(t.glow.x):0;if(r<=0)return null;let s=.2126*o.surface[0]+.7152*o.surface[1]+.0722*o.surface[2],d=t.onBlob&&t.blob?Math.max(t.blob.hx,t.blob.hy):Math.max(o.hx,o.hy),l=W(Ce.size*2*d,Ce.sizeMin,Math.max(Ce.sizeMin,Ce.sizeMax));return[t.x,t.y,l,r*W(Vt(Ce.strengthDark,Ce.strength,Ht(.25,.6,s)))]},Pt=4,Tn=Array.from({length:Pt},(t,o)=>["uNear","uNearShape","uNearTint","uNearLine","uNearLook","uNearShade","uNearMirror","uNearGlow","uNearLight"].map(r=>`${r}[${o}]`)),vo=Array.from({length:Pt},(t,o)=>`uNearPair[${o}]`),ht=Tn[0].length*4+2,Kt=t=>t.refraction?t.strength*Math.max(0,t.tune?.mirror??1)*W((1-t.refraction.frost)/.4):0,yo=t=>{let o=t.reflection?W(t.reflection.height*q.reach,q.reachMin,Math.max(q.reachMin,q.reachMax)):0;return{deep:Math.max(.01,q.depth)*Math.max(1,Math.min(t.hx,t.hy,o||1/0)),reach:Kt(t)>0&&t.reflection?o:0,soft:Math.max(0,q.soft)*o}},We=new Map,Jt=new Set,Gt=!1,Mo=(t,o)=>{let r=Ne(t);if(!r||!o||o.width<2||o.height<2)return null;let s=o.scale&&o.scale>0?o.scale:1,d=Math.max(0,Math.min(o.radius,o.hx-.5,o.hy-.5)),l=o.refraction?(o.band??0)*o.unit:0;return{v:t,m:o,host:r,g:s,sx:o.screenX,sy:o.screenY,x:o.screenX+o.bodyX*s,y:o.screenY,hx:Math.max(o.hx,.5*o.unit)*s,hy:Math.max(o.hy,.5*o.unit)*s,r:d*s,fr:Math.min(Math.max(d,l),Math.max(0,Math.min(o.hx,o.hy)-.5))*s,rest:Po*o.unit*s,du:o.unit*s}},kn=t=>Number.parseInt(getComputedStyle(t).zIndex)||0,So=(t,o,r,s,d)=>{let l=1/t.du,a=o.m,y=a.refraction,E=a.border?Math.max(0,a.borderWidth??1):0,C=a.border??a.color;d.push((o.x-t.sx)*l,(o.y-t.sy)*l,o.hx*l,o.hy*l),d.push(o.r*l,o.fr*l,Math.max(r*l,.001),Math.max(a.bevel,2)*o.du*l),d.push(a.color[0],a.color[1],a.color[2],y?W(y.frost):0),d.push(C[0],C[1],C[2],E>0?W(a.borderAlpha??1):0),d.push((y?.refract??0)*o.du*l,y?1:0,E*o.g*l,Sn(a).aim),d.push(a.shadow*a.strength,a.shadowSoftness*o.du*l,a.shadowOffset*o.du*l,o.du*l);let P=yo(a),G=Kt(t.m);d.push(P.deep*o.g*l,P.reach*o.g*l,P.soft*o.g*l,G>0?Kt(a)/G:0);let c=a.glow??xn(o.v);c?d.push((o.sx+c.x*o.g-t.sx)*l,(o.sy+c.y*o.g-t.sy)*l,c.r*o.g*l,Math.max(0,c.amount)):d.push(0,0,1,0);let A=Xe.get(o.v),I=A?En(A,a):null;I?d.push((o.sx+I[0]*o.g-t.sx)*l,(o.sy+I[1]*o.g-t.sy)*l,I[2]*o.g*l,I[3]):d.push(0,0,1,0);let[B,se]=[kn(t.host),kn(o.host)];d.push((B!==se?se>B:t.host.compareDocumentPosition(o.host)&Node.DOCUMENT_POSITION_FOLLOWING)?1:0,s)},Eo=t=>{let o=[],r=new Set;for(let a of qe){if(a.button!==!0||!a.visible)continue;r.add(a);let y=t.get(a);y===void 0&&t.set(a,y=a.lens(!1));let E=Mo(a,y);E&&o.push(E)}Jt=r;let s=new Set,d=new Set,l=new Set;for(let a of o){let y=[];for(let c of o){if(c===a||a.host.contains(c.host)||c.host.contains(a.host))continue;let A=Ao(Math.min(a.rest,c.rest));if(A<=0)continue;let I=Math.max(Math.abs(c.x-a.x)-a.hx-c.hx,Math.abs(c.y-a.y)-a.hy-c.hy),B=A*(1-Ht(.5,1,I/A));B>.05&&y.push({b:c,gap:I,k:B,join:(1-Ht(A/4,A/2,I))*W(Je.light)})}y.sort((c,A)=>c.gap-A.gap);let E=[],C=[];for(let{b:c,k:A,join:I}of y.slice(0,Pt))So(a,c,A,I,E),C.push(c.host);let P=We.get(a.v);((P?.length??0)!==E.length||E.some((c,A)=>c!==P[A]))&&s.add(a.v),E.length?(We.set(a.v,E),l.add(a.v)):We.delete(a.v);let G=a.v.near??[];(G.length!==C.length||C.some(c=>!G.includes(c)))&&(a.v.near=C.length?C:void 0,d.add(a.v))}for(let a of[...We.keys()])l.has(a)||(We.delete(a),s.add(a));return{changed:s,regrouped:d}},Qt={grain:32,most:.85},To=(t,o,r,s,d,l)=>{let a=o.refraction;if(!a?.part||l||(a.blur??0)>0||(a.radial??0)>0||a.bezel&&a.bezel.depth>0||a.magnify<=-1||o.blob||o.droplet&&o.droplet.r>0||o.droplets?.length||t.button===!0&&Je.on&&We.get(t)?.length)return null;let y=o.unit,E=a.magnify>=0?1:1/(1+a.magnify),C=Math.max(o.hx,y/2)+2,P=Math.max(o.hy,y/2)+2,G=Math.abs(a.refract)*(1+.35*Math.abs(a.dispersion))*y,c=Math.max(a.blurCenter,a.blurEdge)+Math.log2(Math.max(y*r/2.27,.001)),A=2**(Math.ceil(Math.max(c,0))+2)+4,I=(ye,Me,Se)=>{let me=Math.max(0,Math.floor(W(ye*r,0,Se)-A)),z=Math.min(Se,Math.ceil(W(Me*r,0,Se)+A)),He=Math.min(Se,Math.ceil((z-me)/Qt.grain)*Qt.grain);return[Math.max(0,Math.min(me,Se-He)),He]},[B,se]=I(o.cx+Math.min(0,E*(o.bodyX-C))-G,o.cx+Math.max(0,E*(o.bodyX+C))+G,s),[we,ae]=I(o.cy-E*P-G,o.cy+E*P+G,d);return se*ae<Qt.most*s*d?{x:B,y:we,w:se,h:ae}:null},ko=(t,o)=>!t||!!o&&t.x<=o.x&&t.y<=o.y&&t.x+t.w>=o.x+o.w&&t.y+t.h>=o.y+o.h,Mt={pad:3,most:.85},Ro=(t,o,r,s,d,l)=>{if(d||l||t.blob||t.droplet&&t.droplet.r>0||t.droplets?.length)return null;let a=t.unit,y=Math.max(t.hx/a,.5),E=Math.max(t.hy/a,.5),C=y,P=E,G=E;if(t.shadow*t.strength>0){let ye=t.shadowSoftness,Me=t.shadowOffset;if(!(ye>0)||!Number.isFinite(Me))return null;C=y+1.5*ye,P=E+Math.max(0,ye-Me,1.5*ye-1.6*Me),G=E+Math.max(0,ye+Me,1.5*ye+1.6*Me)}let c=a*o,A=(t.cx+t.bodyX)/a,I=t.cy/a,B=Math.max(0,Math.floor((A-C)*c)-Mt.pad),se=Math.min(r,Math.ceil((A+C)*c)+Mt.pad),we=Math.max(0,Math.floor((I-P)*c)-Mt.pad),ae=Math.min(s,Math.ceil((I+G)*c)+Mt.pad);return se>B&&ae>we&&(se-B)*(ae-we)<Mt.most*r*s?{x:B,y:we,w:se-B,h:ae-we}:null},Zt=(t,o,r,s,d=!1,l=!1)=>{let a=s!==void 0?s:t.lens(o),y=mn.get(t);if(y||mn.set(t,y={sent:[],box:""}),!a||a.width<2||a.height<2){t.ctx.clearRect(0,0,t.canvas.width,t.canvas.height),y.sent.length=0;return}let E=`${a.left}|${a.top}|${a.width}|${a.height}`;if(E!==y.box){y.box=E;let m=t.canvas.style;m.left=`${a.left}px`,m.top=`${a.top}px`,m.width=`${a.width}px`,m.height=`${a.height}px`}let C=Math.min(window.devicePixelRatio||1,2),P=Math.max(2,Math.round(a.width*C)),G=Math.max(2,Math.round(a.height*C));(t.canvas.width!==P||t.canvas.height!==G)&&(t.canvas.width=P,t.canvas.height=G,y.sent.length=0);let c=a.unit,A=a.refraction,I=!0,B,se,we=!!A&&A.paint.length>1,ae=N(a,C),ye=A?.part?To(t,a,C,P,G,ae):null;if(A){B=F.get(t),B||F.set(t,B={back:{tex:null,w:0,h:0},front:{tex:null,w:0,h:0},w:0,h:0,skip:0,at:0,held:null,near:-1/0});let m=performance.now(),Be=B.w===P&&B.h===G&&B.skip===ae,Re=ko(B.held,ye);ce.active&&Math.abs(ce.x-a.screenX)<=a.width/2+dt.reach&&Math.abs(ce.y-a.screenY)<=a.height/2+dt.reach&&(B.near=m);let Pe=l&&m-B.near>dt.after;if(I=!r&&Be&&Re&&(d||Pe||m-B.at<ct),!I){let _e=ae?Math.max(2,Math.ceil(P/2**ae)):P,Ve=ae?Math.max(2,Math.ceil(G/2**ae)):G,be=w(_e,Ve,we?P:0,we?G:0);be.back.ctx.setTransform(1,0,0,1,0,0),be.back.ctx.clearRect(0,0,_e,Ve),ae?be.back.ctx.setTransform(_e/a.width,0,0,Ve/a.height,0,0):be.back.ctx.setTransform(C,0,0,C,0,0),we&&be.front&&(be.front.ctx.setTransform(1,0,0,1,0,0),be.front.ctx.clearRect(0,0,P,G),be.front.ctx.setTransform(C,0,0,C,0,0)),I=A.paint(be.back.ctx,(be.front??D).ctx)===!1&&Be&&Re,I||(se=be,B.w=P,B.h=G,B.skip=ae,B.at=m)}}Fe.length=Ye.length=rt.length=0;let Me=A?W((1-A.frost)/.4):0,Se=a.strength*Math.max(0,a.tune?.mirror??1)*Me,me=Se>.001?a.reflection:void 0;if(o&&a.reflection&&!me){let m=Q.get(t);m&&(m.due=!0)}let z,He=!1,it,Et=-1;if(me){let m=Q.get(t);m||(q.fade>0&&Y(),Q.set(t,m={pic:{tex:null,w:0,h:0},was:{tex:null,w:0,h:0},next:{tex:null,w:0,h:0},since:0,over:0,even:!1,dx:0,dy:0,glance:null,w:0,h:0,at:0,left:0,top:0,reach:0,due:!0,timer:0,busy:!1})),it=m;let Be=m,Re=W(me.height*q.reach,q.reachMin,Math.max(q.reachMin,q.reachMax)),Pe=Math.max(2,Math.ceil((a.width+2*Re)*J)),_e=Math.max(2,Math.ceil((a.height+2*Re)*J)),Ve=performance.now();if((o||me.live&&r||m.w!==Pe||m.h!==_e||m.reach!==Re)&&(m.due=!0),!(m.due&&m.w&&t.around==="moving"&&!me.live)){if(m.due&&m.w&&Ge&&!me.live&&Ve-m.at<ze)m.busy=!0;else if(m.due&&m.w&&Ve-m.at<Te)m.timer||(m.timer=window.setTimeout(()=>{Be.timer=0,Q.get(t)===Be&&(t.repaint=!0,de())},Te-(Ve-m.at)));else if(m.due){m.due=!1,(ne.canvas.width!==Pe||ne.canvas.height!==_e)&&(ne.canvas.width=Pe,ne.canvas.height=_e);let be=ne.ctx;be.setTransform(1,0,0,1,0,0),be.clearRect(0,0,Pe,_e),be.setTransform(J,0,0,J,Re*J,Re*J),me.paint(be,Re),z=m,m.since&&Ve-m.since>=m.over&&te(m);let _n=Math.max(0,me.live?Math.min(q.fade,Te):q.fade),Vn=m.pic.tex!==null&&m.w===Pe&&m.h===_e&&m.reach===Re,an=_n>0?V(ne.canvas):null;Vn&&an&&m.glance&&Le(an,m.glance)&&Y()?(He=!0,m.since=Ve,m.over=_n,m.even=!!me.live,m.dx=(a.left-m.left)*J/Pe,m.dy=-(a.top-m.top)*J/_e):Vn||(m.since=0),m.glance=an,m.w=Pe,m.h=_e,m.at=Ve,m.left=a.left,m.top=a.top,m.reach=Re,K.push(m),I=!1}}if(m.since){I=!1;let be=(Ve-m.since)/m.over;Et=be>=1?1:m.even?be:.5-.5*Math.cos(Math.PI*be),be<1&&le.add(t)}x("uAroundBox",(m.left-a.left-m.reach)/c,(m.top-a.top-m.reach)/c,m.w/J/c,m.h/J/c),x("uAroundScale",J*c),x("uReach",Re/c)}else x("uAroundBox",0,0,1,1),x("uAroundScale",1),x("uReach",0);x("uTextured",A?1:0),x("uRefract",A?.refract??0),x("uMag",A?.magnify??0),x("uDisp",A?.dispersion??0),x("uBlurCenter",A?.blurCenter??0),x("uBlurEdge",A?.blurEdge??0),x("uBlurShift",Math.log2(Math.max(c*C/2.27,.001))),x("uFrost",A?.frost??0),x("uBackSkip",ae),x("uFrostBlur",Math.max(0,A?.blur??0)/c),x("uFrostMix",W(A?.blurMix??1));let Xt=Math.max(0,A?.radial??0);x("uRadial",Xt*window.innerWidth/c,Xt*window.innerHeight/c);let Ae=A?.bezel&&A.bezel.depth>0?A.bezel:void 0;x("uBezel",Ae?Ae.depth/c:0,Ae?Ae.bend/c:0,Ae?W(Ae.zoom??1,.25,8):1,Ae?Math.max(0,Ae.split??0):0),x("uBezelShine",Ae?W(Ae.shine??0):0),x("uCssPx",1/c),x("uSize",P,G),x("uRoom",Math.max(0,a.room?.x??0)*C,Math.max(0,a.room?.top??0)*C),x("uUnit",c*C),x("uDevicePx",1/(c*C)),x("uCenter",a.cx/c,a.cy/c),x("uHalf",Math.max(a.hx/c,.5),Math.max(a.hy/c,.5));let et=Math.max(0,Math.min(a.radius,a.hx-.5,a.hy-.5)/c);x("uRadius",et);let Tt=A?Ae?Ae.depth/c:a.band??0:0;x("uBand",Tt);let xe=m=>Math.min(Math.max(m,Tt),Math.max(0,(Math.min(a.hx,a.hy)-.5)/c));x("uFieldRadius",xe(et));let[ft,mt,kt,On]=a.corners?a.corners.map(m=>Math.max(0,Math.min(m,a.hx-.5,a.hy-.5)/c)):[et,et,et,et];x("uCorners",ft,mt,kt,On),x("uFieldCorners",xe(ft),xe(mt),xe(kt),xe(On)),x("uBodyX",a.bodyX/c),x("uDrop",(a.droplet?.x??0)/c,(a.droplet?.r??0)/c,(a.droplet?.k??0)/c);let pt=a.droplets,In=pt?Math.min(qn.length,pt.length):0;x("uDropCount",In);for(let m=0;m<In;m++)x(qn[m],pt[m].x/c,pt[m].y/c,pt[m].r/c,pt[m].k/c);let Ee=a.blob;x("uBlob",(Ee?.x??0)/c,(Ee?.y??0)/c,(Ee?.hx??0)/c,(Ee?.hy??0)/c),x("uBlobShape",(Ee?.r??0)/c,(Ee?.k??0)/c),x("uBlobNeck",(Ee?.neck?.x??0)/c,(Ee?.neck?.w??0)/c),x("uBlobFade",Ee?.fade?.amount??0,Ee?.fade?.reach??.5);let Ke=Ee?.material;x("uBlobMat",W(Ke?.frost??0),Math.max(0,Ke?.blur??0)/c,Math.max(.05,Ke?.bendCurve??1.6),.35*Math.max(.05,Ke?.bendDepth??1)),x("uBlobLine",Math.max(0,Ke?.borderWidth??0)/c,W(Ke?.borderAlpha??0),Ke?1:0,W(Ke?.borderShade??1));let tn=Ke?.color??a.color;x("uBlobLook",tn[0],tn[1],tn[2],Math.max(0,Ke?.saturation??a.tune?.saturation??1)),x("uBevel",Math.max(a.bevel,2));let Ie=a.tune??{};x("uRim",.55*a.strength*(Ie.rim??1)),x("uCaustic",.08*a.strength*(Ie.caustic??1)),x("uInner",.1*a.strength*(Ie.inner??1)),x("uTopRefl",.3*a.strength*(Ie.reflection??1)),x("uTopBase",.02*a.strength*(Ie.reflection??1)),x("uRimWidth",Math.max(.05,Ie.rimWidth??1)),x("uFresnel",.02*(Ie.fresnel??1));let zn=a.reflection?W(a.reflection.height*q.reach,q.reachMin,Math.max(q.reachMin,q.reachMax)):0,Bo=Math.max(.01,q.depth)*Math.max(1,Math.min(a.hx,a.hy,zn||1/0))/c;x("uMirror",W(q.line)*Se,q.band*Se,Bo,W(q.dim)),x("uSoft",Math.max(0,q.soft)*zn/c);let nn=Math.max(q.near+q.mid+q.far,.001);x("uSeen",q.near/nn,q.mid/nn,q.far/nn,Math.max(0,q.gain)),x("uBounce",Math.max(0,q.bounce),W(q.tint)*Me),x("uFall",Math.max(.05,q.fall)),x("uUnder",Math.max(0,q.under),Math.max(q.under+.001,q.underFull)),x("uBendCurve",Math.max(.05,Ie.bendCurve??1.6)),x("uEdgeBand",.35*Math.max(.05,Ie.bendDepth??1)),x("uSaturation",Math.max(0,Ie.saturation??1)),x("uFrostEdge",Math.max(.05,Ie.frostEdge??1)),x("uShadow",a.shadow*a.strength),x("uShadowSoft",a.shadowSoftness),x("uShadowOffset",a.shadowOffset),x("uShadowFlush",a.shadowFlush?1:0),x("uSurface",...a.surface),x("uColor",...a.color),x("uEdgeClear",a.edgeClear),x("uBorder",...a.border??a.color);let on=a.outline&&a.outline.alpha>0?Math.max(0,a.outline.width):0;x("uBorderWidth",a.border?(Math.max(0,a.borderWidth??1)+on)/c:0),x("uOutline",...a.outline?.color??a.color,on?W(a.outline.alpha):0),x("uOutlineWidth",on/c),x("uBorderAlpha",W(a.borderAlpha??1));let{aim:Un,mix:Co}=Sn(a);x("uLightDir",Math.cos(Un),Math.sin(Un)),x("uLightMix",Co);let tt=a.glow??xn(t);x("uGlow",(tt?.x??0)/c,(tt?.y??0)/c,(tt?.r??0)/c,Math.max(0,tt?.amount??0)),x("uGlowHalo",tt?.halo?tt.halo.around==="blob"&&Ee?2:1:0,W(tt?.halo?.amount??0)),x("uGlowBlob",W(tt?.blob??1));let ie=Xe.get(t),lt=a.lightOf&&a.lightOf!==t?Xe.get(a.lightOf):void 0;if(lt)ie={...lt,x:lt.x+lt.sx-lt.bodyX-a.screenX,y:lt.y+lt.sy-a.screenY};else if(Ce.on&&a.pointerLight!==!1){if(!ie){let Be=Ne(t);ie={glow:{x:0,v:0},x:0,y:0,press:!1,key:!1,free:!!Be&&getComputedStyle(Be).pointerEvents==="none",sx:0,sy:0,hx:0,hy:0,bodyX:0,blob:null,onBlob:!1},Xe.set(t,ie)}ie.sx=a.screenX+a.bodyX,ie.sy=a.screenY,ie.hx=a.hx,ie.hy=a.hy,ie.bodyX=a.bodyX,ie.blob=Ee?{x:Ee.x,y:Ee.y,hx:Ee.hx,hy:Ee.hy}:null;let m=ie.press||ge.id!==-1&&bn(t,ie)&&go(t);m!==ie.press&&(jt=!0,m&&(ie.x=ge.x-a.screenX,ie.y=ge.y-a.screenY,ie.onBlob=gn(ie)&&(Math.abs(ge.x-ie.sx)>ie.hx||Math.abs(ge.y-ie.sy)>ie.hy))),ie.press=m}let Rt=ie?En(ie,a):null;Rt?x("uLight",Rt[0]/c,Rt[1]/c,Rt[2]/c,Rt[3]):x("uLight",0,0,1,0);let st=t.button===!0&&Je.on?We.get(t):void 0,Wt=st?Math.min(Pt,st.length/ht):0;x("uNearCount",Wt),Wt&&x("uNearFade",Math.max(.01,Je.lightFade));for(let m=0;m<Wt;m++){let Be=Tn[m];for(let Re=0;Re<Be.length;Re++){let Pe=m*ht+Re*4;x(Be[Re],st[Pe],st[Pe+1],st[Pe+2],st[Pe+3])}x(vo[m],st[m*ht+ht-2],st[m*ht+ht-1])}if(I&&y.sent.length===Fe.length&&Fe.every((m,Be)=>m===y.sent[Be]))return;y.sent=Fe.slice(),(n.width<P||n.height<G)&&(n.width=Math.max(n.width,P),n.height=Math.max(n.height,G)),e.viewport(0,0,P,G),e.activeTexture(e.TEXTURE0),B&&se?B.held=T(B.back,se.back.canvas,!0,ye):e.bindTexture(e.TEXTURE_2D,B?.back.tex??ke.back),e.activeTexture(e.TEXTURE1),B&&se?.front&&we?T(B.front,se.front.canvas,!1):e.bindTexture(e.TEXTURE_2D,we&&B?.front.tex||ke.front),z&&He?([z.pic,z.was]=[z.was,z.pic],e.activeTexture(e.TEXTURE5),T(z.next,ne.canvas,!0)):z&&(e.activeTexture(z.since?e.TEXTURE5:e.TEXTURE2),T(z.since?z.next:z.pic,ne.canvas,!0)),it?.since&&(Et>=1?te(it):pe(it,Et,P,G)),e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,it?.pic.tex||ke.back),fo();let Xn=A&&!Ee?.material?Math.max(0,A.blur??0)*Math.min(1,Math.max(.05,Ie.frostEdge??1))*C:0,nt=Xn>=S.sigma&&4*a.hx*a.hy*C*C>=S.area?Math.min(S.most,Math.floor(Xn/S.texel)):0,Wn=nt>=2?Math.ceil(P/nt)+1:0,Hn=nt>=2?Math.ceil(G/nt)+1:0;if(nt>=2&&ue(Wn,Hn)){let m=1/(nt*X.w),Be=1/(nt*X.h);e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,ke.front),e.bindFramebuffer(e.FRAMEBUFFER,X.fbo),e.invalidateFramebuffer(e.FRAMEBUFFER,[e.COLOR_ATTACHMENT0]),e.viewport(0,0,Wn,Hn),e.uniform4f(H,1,nt,m,Be),e.drawArrays(e.TRIANGLES,0,3),e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,P,G),e.bindTexture(e.TEXTURE_2D,X.tex),e.uniform4f(H,2,nt,m,Be),fe=2}else fe&&(e.uniform4f(H,0,1,0,0),fe=0);let De=Ro(a,C,P,G,Wt,!!tt?.halo);De&&(e.enable(e.SCISSOR_TEST),e.scissor(De.x,G-De.y-De.h,De.w,De.h)),e.drawArrays(e.TRIANGLES,0,3),t.ctx.clearRect(0,0,P,G),De?(e.disable(e.SCISSOR_TEST),t.ctx.drawImage(n,De.x,n.height-G+De.y,De.w,De.h,De.x,De.y,De.w,De.h)):t.ctx.drawImage(n,0,n.height-G,P,G,0,0,P,G),t.drawn?.()},St=new Set,Rn=t=>{let o=!1;for(let r of[...St])r(t)?o=!0:St.delete(r);return o},Nt=!1,Ot=0,Ln=t=>{let o=Ot?Math.min((t-Ot)/1e3,.03333333333333333):.016666666666666666;Ot=t,Nt=Rn(o),Nt?requestAnimationFrame(Ln):Ot=0},Bn=()=>{Nt||!St.size||(Nt=!0,requestAnimationFrame(Ln))},It=0,zt=0,Lo=t=>{if(It=0,Ft)return;let o=zt?Math.min((t-zt)/1e3,1/30):1/60;zt=t;let r=pn.matches,s=ce.active&&!r?1:0,d=ce.mix;ce.mix+=(s-ce.mix)*Math.min(1,o*6),Math.abs(ce.mix-s)<.002&&(ce.mix=s);let l=ce.moved||ce.mix!==d;ce.moved=!1;let a=ce.mix!==s;Ge=at||a,Rn(o)&&(a=Ge=!0);let y=Je.on;if(!y&&We.size){for(let c of We.keys())c.near=void 0,c.dirty=!0;We.clear()}let E=[],C=!1,P=!1,G=Gt;Gt=!1;for(let c of qe){let A=c.step(o,r),I=xo(c,o,r),B=A||I,se=bo(c,o,r),we=wo(c,o,r),ae=se||we;(B||ae)&&(a=Ge=!0);let ye=y&&c.button===!0;ye&&c.visible!==Jt.has(c)&&(G=!0);let Me=le.delete(c);if(!c.visible)continue;let Se=c.repaint===!0;if(c.around==="changed"){let me=Q.get(c);me&&C?P=!0:(c.around=void 0,me&&(C=Me=me.due=!0))}if(B||ae||c.dirty||Se||l||Me){let me=!(B||ae||c.dirty||Se||l),z=c.dirty;c.dirty=!1,c.repaint=!1;let He=!(B||ae||z||Se);ye?E.push({v:c,refresh:z,repaint:B||z||Se,kept:me,lightOnly:He}):Zt(c,z,B||z||Se,void 0,me,He)}}if(y&&(E.length||G)){let c=new Map;for(let B of E)c.set(B.v,B.v.lens(B.refresh));let{changed:A,regrouped:I}=Eo(c);for(let B of E)Zt(B.v,B.refresh,B.repaint||I.has(B.v),c.get(B.v),B.kept,B.lightOnly&&!A.has(B.v)&&!I.has(B.v));for(let B of A)B.visible&&!E.some(se=>se.v===B)&&Zt(B,!1,I.has(B),c.get(B))}if(jt&&(a=!0),jt=!1,a)for(let c of K)c.busy=!0;if(K.length=0,at=a,a)de();else{It||(zt=0);let c=!1;for(let[A,I]of Q)I.busy&&(I.busy=!1,I.due=!0,I.at=0,A.repaint=!0,c=!0);c&&de()}(le.size||P)&&de()},de=()=>{!It&&!Ft&&(It=requestAnimationFrame(Lo))},Ut=()=>{for(let t of qe)t.dirty=!0;de()},Cn=120,Oe={at:0,timer:0,boxes:new Set,beside:new Set},Fn=()=>{let t=Cn-(performance.now()-Oe.at);if(t>1){Oe.timer=window.setTimeout(Fn,t);return}Oe.timer=0,Oe.boxes.clear();let o=!1;for(let r of Oe.beside)qe.has(r)&&(r.around="changed",o=!0);Oe.beside.clear(),o&&de()};window.addEventListener("scroll",t=>{let o=t.target instanceof Element?t.target:null;if(!(!o||!Q.size)){if(!Oe.boxes.has(o)){Oe.boxes.add(o);let r;for(let[s,d]of Q){if(!s.visible||!d.w||Oe.beside.has(s)||o.contains(s.canvas))continue;r??(r=o.getBoundingClientRect());let l=s.canvas.getBoundingClientRect();r.right>l.left-d.reach&&r.left<l.right+d.reach&&r.bottom>l.top-d.reach&&r.top<l.bottom+d.reach&&(Oe.beside.add(s),s.around="moving")}}Oe.at=t.timeStamp,Oe.timer||(Oe.timer=window.setTimeout(Fn,Cn))}},{passive:!0,capture:!0}),window.addEventListener("pointermove",t=>{t.pointerType==="mouse"&&(ce.x=t.clientX,ce.y=t.clientY,ce.active=!0,ce.moved=!0,de())},{passive:!0}),document.documentElement.addEventListener("pointerleave",()=>{ce.active=!1,ce.moved=!0,de()}),window.addEventListener("pointerdown",t=>{if(!he.on||t.button!==0||pn.matches||!(t.target instanceof Node)||rn.has(t))return;let o=null,r=null;for(let l of qe){let a=Ne(l);if(!(l.pull!==!0||!a||!a.contains(t.target)||a.matches(':disabled, [data-disabled], [aria-disabled="true"]'))){if(je.get(l)?.by)return;(!r||r.contains(a))&&(o=l,r=a)}}if(!o||!r)return;let s=vn(o);if(!s.moved){let l=getComputedStyle(r).translate;s.own=!l||l==="none"?null:l.split(" ")}let d=yn(r,s);s.by={id:t.pointerId,x:t.clientX,y:t.clientY,nowX:t.clientX,nowY:t.clientY,cx:d.x,cy:d.y,lastX:d.x,lastY:d.y,size:Math.max(r.offsetWidth,r.offsetHeight)},s.driftX=s.driftY=0,o.held=!0,de()},{passive:!0,capture:!0}),window.addEventListener("pointermove",t=>{for(let o of je.values())o.by?.id===t.pointerId&&(o.by.nowX=t.clientX,o.by.nowY=t.clientY,de())},{passive:!0,capture:!0});let An=t=>{for(let[o,r]of je)r.by?.id===t.pointerId&&(Mn(o,r),de())};window.addEventListener("pointerup",An,{passive:!0,capture:!0}),window.addEventListener("pointercancel",An,{passive:!0,capture:!0});let en=()=>{ce.moved=!0,de()};window.addEventListener("pointermove",t=>{!Ce.on||t.pointerId!==ge.id||(ge.x=t.clientX,ge.y=t.clientY,ge.over=t.target,en())},{passive:!0,capture:!0}),window.addEventListener("pointerdown",t=>{!Ce.on||t.button!==0||rn.has(t)||(ge.x=t.clientX,ge.y=t.clientY,ge.over=t.target,ge.id=t.pointerId,en())},{passive:!0,capture:!0});let Dn=t=>{if(t.pointerId===ge.id){ge.id=-1;for(let o of Xe.values())o.press=!1;en()}};window.addEventListener("pointerup",Dn,{passive:!0,capture:!0}),window.addEventListener("pointercancel",Dn,{passive:!0,capture:!0}),window.addEventListener("pointerdown",t=>{if(t.button!==0||rn.has(t)||!(t.target instanceof Node))return;let o=t.target instanceof Element?t.target.closest(wn):null,r=o&&!o.matches('[data-disabled], [aria-disabled="true"]')?o:null,s=null,d=null;for(let a of qe){let y=Ne(a);!y||y.matches(':disabled, [data-disabled], [aria-disabled="true"]')||(a.button===!0?!(a.pressArea??y).contains(t.target):!r||a.choices===!1||!a.visible||!y.contains(r))||(!d||d.contains(y))&&(s=a,d=y)}let l=s&&yt(s,t.clientX,t.clientY,s.button===!0?void 0:r??void 0);l&&(l.by=t.pointerId)},{passive:!0,capture:!0});let Pn=t=>{for(let o of Ze.values())o.by===t.pointerId&&(o.by=-1,de())};window.addEventListener("pointerup",Pn,{passive:!0,capture:!0}),window.addEventListener("pointercancel",Pn,{passive:!0,capture:!0});let Gn=t=>{if(t.key!==" "&&t.key!=="Enter")return;let o=t.type==="keydown";if(o&&t.repeat)return;if(!o){for(let y of Ze.values())y.key=!1;return de()}let r=document.activeElement;if(!r)return;let s=r.closest(wn),d=s&&!s.matches('[data-disabled], [aria-disabled="true"]')?s:null,l=null,a=null;for(let y of qe){let E=Ne(y);if(!(!E||E.matches(':disabled, [data-disabled], [aria-disabled="true"]')))if(y.button===!0){if(!r.contains(y.canvas))continue;let C=yt(y);C&&(C.key=!0)}else d&&y.choices!==!1&&y.visible&&E.contains(d)&&(!a||a.contains(E))&&(l=y,a=E)}if(l&&d){let y=d.getBoundingClientRect(),E=yt(l,y.left+y.width/2,y.top+y.height/2,d);E&&(E.key=!0)}de()};window.addEventListener("keydown",Gn,!0),window.addEventListener("keyup",Gn,!0),window.addEventListener("focusout",()=>{for(let t of Ze.values())t.key=!1;de()},!0);let Nn=t=>{if(t.key!==" "&&t.key!=="Enter")return;let o=t.type==="keydown";if(o&&(!Ce.on||t.repeat))return;let r=document.activeElement;for(let[s,d]of Xe){let l=o&&!d.free&&!!r&&r.contains(s.canvas);l&&!d.key&&!d.press&&(d.x=d.bodyX,d.y=0),d.key=l}de()};return window.addEventListener("keydown",Nn,!0),window.addEventListener("keyup",Nn,!0),window.addEventListener("focusout",()=>{for(let t of Xe.values())t.key=!1;de()},!0),new MutationObserver(Ut).observe(document.documentElement,{attributes:!0,attributeFilter:["class","data-theme","style"]}),new MutationObserver(Ut).observe(document.body,{attributes:!0,attributeFilter:["data-theme"],subtree:!0}),window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change",Ut),window.addEventListener("resize",Ut,{passive:!0}),n.addEventListener("webglcontextlost",()=>{Ft=!0;for(let t of qe)t.lost(),t.ctx.clearRect(0,0,t.canvas.width,t.canvas.height);for(let[t,o]of je){let r=Ne(t);t.held=!1,r&&o.moved&&(r.style.translate=""),r&&o.scaled&&(r.style.scale="")}je.clear(),Bn(),_t=void 0}),{add:t=>{qe.add(t),Gt=!0,de()},remove:t=>{qe.delete(t),Xe.delete(t),Ze.delete(t),t.button===!0&&(Gt=!0,de()),We.delete(t),Jt.delete(t),t.near=void 0;let o=je.get(t);if(o){je.delete(t),t.held=!1;let d=Ne(t);d&&o.moved&&(d.style.translate=""),d&&o.scaled&&(d.style.scale="")}let r=Q.get(t);r&&(Q.delete(t),le.delete(t),clearTimeout(r.timer),e.deleteTexture(r.pic.tex),e.deleteTexture(r.was.tex),e.deleteTexture(r.next.tex));let s=F.get(t);s&&(F.delete(t),e.deleteTexture(s.back.tex),e.deleteTexture(s.front.tex))},wake:de,light:(t,o)=>{t.button===!0||o?.press?yt(t,void 0,void 0,void 0,o?.on,o?.press===!0&&t.button!==!0,o?.brief):yt(t,void 0,void 0,o?.on??Ne(t)??void 0,void 0,!1,o?.brief)},lit:t=>(Ze.get(t)?.glow.x??0)>.004||(Xe.get(t)?.glow.x??0)>.004,drive:t=>(St.add(t),Ft?Bn():de(),()=>{St.delete(t)}),resolveColor:po}}var _t;function Kn(){return typeof window>"u"?null:(_t===void 0&&(_t=Io()),_t)}var zo=["TopLeft","TopRight","BottomRight","BottomLeft"];function Jn(n,e,u){let f=n.borderRadius;if(f&&!f.includes("%")&&!f.includes(" ")&&!f.includes("/"))return Math.min(parseFloat(f)||0,e/2,u/2);let i=n.borderTopLeftRadius;return!i.includes("%")&&!i.includes(" ")&&i===n.borderTopRightRadius&&i===n.borderBottomRightRadius&&i===n.borderBottomLeftRadius?Math.min(parseFloat(i)||0,e/2,u/2):zo.map(h=>{let[k="0",v=k]=n[`border${h}Radius`].split(" ");return{x:Math.max(0,ut(k,e)),y:Math.max(0,ut(v,u))}})}var so=n=>typeof n=="number"?n>0:n.some(e=>e.x>0&&e.y>0),Uo=(n,e)=>typeof n=="number"?Math.max(0,n-e):n.map(u=>({x:Math.max(0,u.x-e),y:Math.max(0,u.y-e)})),Ct=n=>!!n&&n!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(n)&&!/\/\s*0\)$/.test(n);function ot(n,e){let u=[],f=0,i=0;for(let h=0;h<n.length;h++){let k=n[h];k==="("?f++:k===")"?f--:k===e&&f===0&&(u.push(n.slice(i,h)),i=h+1)}return u.push(n.slice(i)),u.map(h=>h.trim()).filter(Boolean)}var ut=(n,e)=>n.endsWith("%")?e*parseFloat(n)/100:parseFloat(n)||0;function bt(n,e){if(!n)return e/2;let u=/^calc\(([-\d.]+)% ([+-]) ([\d.]+)px\)$/.exec(n);return u?e*Number(u[1])/100+(u[2]==="-"?-1:1)*Number(u[3]):/^-?[\d.]/.test(n)?ut(n,e):n==="left"||n==="top"?0:n==="right"||n==="bottom"?e:e/2}function dn(n,e,u){let[f,i,h,k]=ot(n," ");return k?[f==="right"?e-bt(i,e):bt(i,e),h==="bottom"?u-bt(k,u):bt(k,u)]:((f==="top"||f==="bottom"||i==="left"||i==="right")&&([f,i]=[i,f]),[bt(f,e),bt(i,u)])}var Qn=new WeakMap;function xt(n,e=""){let u=Qn.get(n);if(u&&u.key===e)return u.ok;let f=!1;try{let i=document.createElement("canvas");i.width=i.height=1;let h=i.getContext("2d",{willReadFrequently:!0});h&&(h.drawImage(n,0,0,1,1),h.getImageData(0,0,1,1),f=!0)}catch{}return Qn.set(n,{key:e,ok:f}),f}var ln=new WeakMap;function hn(n,e){if(n.complete)return n.naturalWidth>0;if(!e)return!1;let u=ln.get(n);if(!u){let f=u=new Set;ln.set(n,f),n.addEventListener("load",()=>{ln.delete(n),f.forEach(i=>i())},{once:!0})}return u.add(e),!1}var Xo=n=>{try{let e=new URL(n,location.href);return e.protocol==="data:"||e.protocol==="blob:"||e.origin===location.origin}catch{return!1}},$t=new Map;function io(n){let e=$t.get(n);return e||($t.size>200&&$t.clear(),e=new Image,Xo(n)||(e.crossOrigin="anonymous"),e.decoding="async",e.src=n,$t.set(n,e)),e}function Zn(n,e,u,f,i,h,k){let v=k.objectFit,R=i.w,M=i.h;if(v!=="fill"){let L=Math.min(i.w/u,i.h/f),D=v==="cover"?Math.max(i.w/u,i.h/f):v==="none"?1:v==="scale-down"?Math.min(1,L):L;R=u*D,M=f*D}let[p,b]=dn(k.objectPosition,i.w-R,i.h-M),T=so(h)||R>i.w+.5||M>i.h+.5;T&&(n.save(),n.beginPath(),n.roundRect(i.x,i.y,i.w,i.h,h),n.clip()),n.drawImage(e,i.x+p,i.y+b,R,M),T&&n.restore()}var eo=new WeakMap,to=!1;function Wo(n,e,u,f,i,h){if(to)return;let k=`${u}|${h}|${Math.round(f.w)}x${Math.round(f.h)}`,v=eo.get(e);if(!v||v.key!==k){let R=e.cloneNode(!0),M=[e,...e.querySelectorAll("*")],p=[R,...R.querySelectorAll("*")];M.forEach((T,L)=>{let D=getComputedStyle(T),O=p[L];O.removeAttribute("class"),O.style.fill=D.fill,O.style.stroke=D.stroke,O.style.animation="none"}),R.setAttribute("xmlns","http://www.w3.org/2000/svg"),R.setAttribute("width",String(f.w)),R.setAttribute("height",String(f.h)),R.style.color=u;let b=new Image;b.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(R))}`,v={key:k,image:b},eo.set(e,v)}hn(v.image,i)&&(xt(v.image)?n.drawImage(v.image,f.x,f.y,f.w,f.h):to=!0)}function no(n,e){let u=[];for(let f of n){let i=ot(f," "),h=[];for(;i.length&&/^-?[\d.]+(%|px)$/.test(i[i.length-1]);)h.unshift(i.pop());if(!i.length)continue;let k=i.join(" ").replace(/currentcolor/gi,e);h.length||u.push({color:k,at:null,px:!1});for(let v of h)u.push({color:k,at:parseFloat(v),px:v.endsWith("px")})}return u.length>1?u:null}function lo(n,e){let u=/^url\((['"]?)(.*)\1\)$/.exec(n);if(u)return{kind:"url",src:u[2]};let f=/^(repeating-)?(linear|radial)-gradient\(([\s\S]*)\)$/.exec(n);if(!f)return null;let i=!!f[1],h=ot(f[3],","),k=h[0]??"",v=k.replace(/\bin\s+[\w-]+(\s+\w+\s+hue)?/i,"").trim(),R=v===""&&k!=="";if(f[2]==="linear"){let D=Math.PI,O="",j=R;if(/^to\s/.test(v)){let U=/top/.test(v)?"t":/bottom/.test(v)?"b":"",w=/left/.test(v)?"l":/right/.test(v)?"r":"";U&&w?O=U+w:D={t:0,r:Math.PI/2,b:Math.PI,l:Math.PI*1.5}[U||w]??Math.PI,j=!0}else if(/^-?[\d.]+(deg|grad|rad|turn)$/.test(v)){let U=parseFloat(v);D=v.endsWith("turn")?U*Math.PI*2:v.endsWith("grad")?U*Math.PI/200:v.endsWith("rad")?U:U*Math.PI/180,j=!0}let Z=no(j?h.slice(1):h,e);return Z&&{kind:"linear",repeating:i,stops:Z,angle:D,corner:O}}let M=R||/^(circle|ellipse|closest-|farthest-|at\s|-?[\d.]+(px|%))/.test(v),[p="",b="center"]=M?v.split(/\s*\bat\s+/):[],T=p.match(/-?[\d.]+(px|%)/g)??[],L=no(M?h.slice(1):h,e);return L&&{kind:"radial",repeating:i,stops:L,circle:/circle/.test(p)||T.length===1,extent:/(closest|farthest)-(side|corner)/.exec(p)?.[0]??"farthest-corner",size:T,at:b}}var Yt=new Map;function Ho(n){let e=n.backgroundImage,u=/currentcolor/i.test(e)?`${e}|${n.color}`:e,f=Yt.get(u);return f||(Yt.size>300&&Yt.clear(),f=ot(e,",").map(i=>lo(i,n.color)),Yt.set(u,f)),f}function oo(n){let e=/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(n);if(e)return`rgba(${e[1]}, ${e[2]}, ${e[3]}, 0)`;let u=/^([a-z-]+\([^/)]+?)\s*(\/[^)]*)?\)$/.exec(n);return u?`${u[1]} / 0)`:n}function ao(n,e,u,f=1){let i=n.map(p=>p.at===null?null:p.px?p.at/Math.max(e,1e-6):p.at/100);i[0]===null&&(i[0]=0),i[i.length-1]===null&&(i[i.length-1]=1);for(let p=1;p<i.length;p++){if(i[p]===null){let b=p;for(;i[b]===null;)b++;let T=i[p-1],L=Math.max(i[b],T);for(let D=p;D<b;D++)i[D]=T+(L-T)*(D-p+1)/(b-p+1)}i[p]=Math.max(i[p],i[p-1])}let h=[];n.forEach((p,b)=>{let T=i[b],L=n[b-1],D=n[b+1],O=!Ct(p.color),j=O&&!!L&&Ct(L.color),Z=O&&!!D&&Ct(D.color);j&&h.push([T,oo(L.color)]),Z&&h.push([T,oo(D.color)]),!j&&!Z&&h.push([T,p.color])});let k=h[0][0],v=h[h.length-1][0],R=v-k;if(u&&R>1e-4){let p=Math.floor(-k/R),b=Math.ceil((f-k)/R)-p;if(b>200)return null;let T=h;h=[];for(let L=p;L<p+b;L++)for(let[D,O]of T)h.push([D+L*R,O]);k+=p*R,v=k+b*R}let M=Math.max(v-k,.02/Math.max(e,1e-6));return{from:k,to:k+M,stops:h.map(([p,b])=>[Math.min(1,Math.max(0,(p-k)/M)),b])}}function uo(n,e,u,f){if(e.kind==="linear"){let D=e.angle;if(e.corner){let F=Math.atan2(f,u);D={tr:F,br:Math.PI-F,bl:Math.PI+F,tl:-F}[e.corner]??F}let O=Math.sin(D),j=Math.cos(D),Z=Math.abs(u*O)+Math.abs(f*j),U=ao(e.stops,Z,e.repeating);if(!U)return;let w=F=>u/2+O*Z*(F-.5),g=F=>f/2-j*Z*(F-.5),N=n.createLinearGradient(w(U.from),g(U.from),w(U.to),g(U.to));for(let[F,ne]of U.stops)N.addColorStop(F,ne);n.fillStyle=N,n.fillRect(0,0,u,f);return}let[i,h]=dn(e.at,u,f),k=[Math.abs(i),Math.abs(u-i)],v=[Math.abs(h),Math.abs(f-h)],R=e.extent.startsWith("closest")?Math.min:Math.max,M=R(...k),p=R(...v);if(e.size.length?(M=ut(e.size[0],u),p=e.size[1]?ut(e.size[1],f):M):e.circle?M=p=e.extent.endsWith("corner")?Math.hypot(M,p):R(M,p):e.extent.endsWith("corner")&&(M*=Math.SQRT2,p*=Math.SQRT2),M<.01||p<.01)return;let b=ao(e.stops,M,e.repeating,Math.hypot(Math.max(...k)/M,Math.max(...v)/p));if(!b)return;let T=Math.max(0,M*b.from),L=n.createRadialGradient(0,0,T,0,0,Math.max(M*b.to,T+.001));for(let[D,O]of b.stops)L.addColorStop(D,O);n.save(),n.translate(i,h),n.scale(1,p/M),n.fillStyle=L,n.fillRect(-i,-h*M/p,u,f*M/p),n.restore()}function _o(n,e,u,f,i){let h=Ho(e),k=ot(e.backgroundSize,","),v=ot(e.backgroundPosition,","),R=ot(e.backgroundRepeat,",");for(let M=h.length-1;M>=0;M--){let p=h[M];if(!p)continue;let b=null,T=u.w,L=u.h;if(p.kind==="url"){if(b=io(p.src),!hn(b,i)||!xt(b))continue;T=b.naturalWidth,L=b.naturalHeight}let D=k[M%k.length]??"auto";if(D==="cover"||D==="contain"){let _=(D==="cover"?Math.max:Math.min)(u.w/T,u.h/L);T*=_,L*=_}else{let[_="auto",oe="auto"]=ot(D," "),re=T/L;_!=="auto"&&(T=ut(_,u.w)),oe!=="auto"&&(L=ut(oe,u.h)),b&&_!=="auto"&&oe==="auto"&&(L=T/re),b&&_==="auto"&&oe!=="auto"&&(T=L*re)}if(!(T>=.5&&L>=.5))continue;let[O,j]=dn(v[M%v.length]??"0% 0%",u.w-T,u.h-L),Z=R[M%R.length]??"repeat",[U,w=U]=Z.split(" "),g=Z!=="repeat-y"&&U!=="no-repeat",N=Z!=="repeat-x"&&w!=="no-repeat",F=u.x+O,ne=u.y+j,K=g?Math.floor((f.x-F)/T):0,Q=g?Math.floor((f.x+f.w-F-.01)/T):0,J=N?Math.floor((f.y-ne)/L):0,le=N?Math.floor((f.y+f.h-ne-.01)/L):0;if(!((Q-K+1)*(le-J+1)>400))try{for(let _=J;_<=le;_++)for(let oe=K;oe<=Q;oe++)n.save(),n.translate(F+oe*T,ne+_*L),b?n.drawImage(b,0,0,T,L):uo(n,p,T,L),n.restore()}catch{n.restore()}}}function Vo(n,e,u,f,i,h,k,v){let R=e.textContent??"",M=R.replace(/\s+/g," ").trim();if(!M)return;v.selectNodeContents(e);let p=[...v.getClientRects()].filter(w=>w.width>.5);if(!p.some(k))return;let b=u.textTransform;b==="uppercase"?M=M.toLocaleUpperCase(h):b==="lowercase"?M=M.toLocaleLowerCase(h):b==="capitalize"&&(M=M.replace(/(^|\s)(\S)/g,(w,g,N)=>g+N.toUpperCase()));let T=u.direction==="rtl";n.font=`${u.fontStyle} ${u.fontWeight} ${u.fontSize} ${u.fontFamily}`,"letterSpacing"in n&&(n.letterSpacing=u.letterSpacing==="normal"?"0px":u.letterSpacing),n.direction=T?"rtl":"ltr",n.textAlign="left",n.fillStyle=u.color,n.textBaseline="alphabetic";let L=n.measureText("Hg\u0130\u015F"),D=L.fontBoundingBoxAscent,O=L.fontBoundingBoxDescent,j=n.measureText(" ").width,Z=M.split(" "),U=0;p.forEach((w,g)=>{let N="";if(g===p.length-1)N=Z.slice(U).join(" ");else for(;U<Z.length;){let K=N?`${N} ${Z[U]}`:Z[U];if(N&&n.measureText(K).width>w.width+1)break;N=K,U++}if(!N||!k(w))return;let F=g===0&&!T&&/^\s/.test(R)&&w.width-n.measureText(N).width>j*.5?j:0,ne=w.top-i+(w.height-(D+O))/2+D;n.fillText(N,w.left-f+F,ne)})}var Qe;function $o(n,e,u,f){let i=n.getTransform(),h=i.a,k=i.d,v=Math.max(0,Math.floor(e.x*h+i.e)),R=Math.max(0,Math.floor(e.y*k+i.f)),M=Math.min(n.canvas.width,Math.ceil((e.x+e.w)*h+i.e))-v,p=Math.min(n.canvas.height,Math.ceil((e.y+e.h)*k+i.f))-R;if(M<1||p<1)return;let b=Math.ceil(f*h*3);Qe??(Qe=document.createElement("canvas")),Qe.width=M+2*b,Qe.height=p+2*b;let T=Qe.getContext("2d");T&&(T.imageSmoothingEnabled=!1,T.drawImage(n.canvas,v,R,M,p,b,b,M,p),T.drawImage(Qe,b,b,1,p,0,b,b,p),T.drawImage(Qe,b+M-1,b,1,p,b+M,b,b,p),T.drawImage(Qe,0,b,M+2*b,1,0,0,M+2*b,b),T.drawImage(Qe,0,b+p-1,M+2*b,1,0,b+p,M+2*b,b),n.save(),n.beginPath(),n.roundRect(e.x,e.y,e.w,e.h,u),n.clip(),n.setTransform(1,0,0,1,0,0),n.globalAlpha=1,n.clearRect(v,R,M,p),n.filter=`blur(${f*h}px)`,n.drawImage(Qe,v-b,R-b),n.restore())}function Yo(n,e){let u=n.maskImage||n.webkitMaskImage;if(!u||u==="none"||!u.includes("gradient(")||ot(u,",").length!==1)return null;let f=n.maskSize||"auto",i=n.maskPosition||"0% 0%";if(f!=="auto"&&f!=="auto auto"||!/^(0%|0px) (0%|0px)$/.test(i))return null;let k=/gradient\(\s*(to\s+(left|right)\s*,|(90|270|-90)deg)/.test(u)?e.w:e.h,v=u.replace(/calc\(\s*(-?[\d.]+)%\s*([+-])\s*([\d.]+)px\s*\)/g,(M,p,b,T)=>`${k*Number(p)/100+(b==="-"?-1:1)*Number(T)}px`);if(v.includes("calc("))return null;let R=lo(v,n.color);return R&&R.kind!=="url"?R:null}var un=[],Bt=0;function qo(n,e,u,f){let i=n.getTransform(),h=Math.max(0,Math.floor(e.x*i.a+i.e)),k=Math.max(0,Math.floor(e.y*i.d+i.f)),v=Math.min(n.canvas.width,Math.ceil((e.x+e.w)*i.a+i.e))-h,R=Math.min(n.canvas.height,Math.ceil((e.y+e.h)*i.d+i.f))-k;if(v<1||R<1)return;let M=un[Bt]??(un[Bt]=[document.createElement("canvas"),document.createElement("canvas")]),p=M.map(L=>(L.width=v,L.height=R,L.getContext("2d"))),[b,T]=p;if(!b||!T)return void f();b.drawImage(n.canvas,h,k,v,R,0,0,v,R),n.save(),n.beginPath(),n.rect(e.x,e.y,e.w,e.h),n.clip(),Bt++;try{f()}finally{Bt--,n.restore()}T.drawImage(n.canvas,h,k,v,R,0,0,v,R);try{for(let[L,D]of[[b,"destination-out"],[T,"destination-in"]])L.globalCompositeOperation=D,L.setTransform(i.a,0,0,i.d,i.e-h+e.x*i.a,i.f-k+e.y*i.d),uo(L,u,e.w,e.h),L.setTransform(1,0,0,1,0,0),L.globalCompositeOperation="source-over"}catch{return}n.save(),n.setTransform(1,0,0,1,0,0),n.globalAlpha=1,n.filter="none",n.clearRect(h,k,v,R),n.drawImage(M[0],h,k),n.globalCompositeOperation="lighter",n.drawImage(M[1],h,k),n.restore()}function jo(n,e){let u=n.position!=="static",f=(u||e)&&n.zIndex!=="auto"&&parseInt(n.zIndex,10)||0;return f?[f<0?0:3,f]:[u||n.opacity!=="1"||n.transform!=="none"||n.filter!=="none"||n.isolation==="isolate"||(n.backdropFilter||"none")!=="none"?2:1,0]}function Ko(n,e){if(!n||n==="none")return null;let u=/^path\((?:[a-z-]+\s*,\s*)?["'](.*)["']\)$/s.exec(n);if(u){let O=new Path2D;return O.addPath(new Path2D(u[1]),new DOMMatrix().translate(e.x,e.y)),O}let f=/^inset\((.*)\)$/s.exec(n);if(!f)return null;let[i,h=""]=f[1].split(/\s+round\s+/),k=(O,j)=>O.endsWith("%")?parseFloat(O)/100*j:parseFloat(O)||0,v=i.trim().split(/\s+/),R=k(v[0],e.h),M=k(v[1]??v[0],e.w),p=k(v[2]??v[0],e.h),b=k(v[3]??v[1]??v[0],e.w),T=Math.max(0,e.w-b-M),L=Math.max(0,e.h-R-p),D=new Path2D;return D.roundRect(e.x+b,e.y+R,T,L,Math.min(h?k(h.trim().split(/\s+/)[0],Math.min(T,L)):0,T/2,L/2)),D}var Jo=["Top","Right","Bottom","Left"],wt=(n,e)=>[2*n[0]-e[0],2*n[1]-e[1]],ro=n=>n.width<=0||n.height<=0||n.width<=1&&n.height<=1,cn;function Qo(n){if(cn?.of===n)return cn.is;let e;try{e=Intl.getCanonicalLocales(n)[0]}catch{}return cn={of:n,is:e},e}function co(n,e,u){let{origin:f,region:i,pinnedIn:h,skip:k,onStale:v,cacheKey:R=document.documentElement.className,found:M}=u,p=f.left,b=f.top,T=[],L=w=>!i||w.right>i.left&&w.left<i.right&&w.bottom>i.top&&w.top<i.bottom,D=Qo(document.documentElement.lang),O=document.createRange(),j=(w,g,N=!1,F=getComputedStyle(w),ne)=>{if(k?.(w))return;let K=F.display;if(K==="none"||F.visibility==="hidden")return;let Q=g*Number(F.opacity);if(Q<.01)return;let J=N||w===e?"":F.position;if(J==="fixed"||J==="sticky"){T.push({element:w,opacity:g}),M?.pinned.push(w);return}let le=()=>{let ee=/flex|grid/.test(K),V=[];if(F.contentVisibility==="hidden")return;let Le=w instanceof HTMLDetailsElement&&!w.open?w.querySelector(":scope > summary"):void 0;for(let $ of w.childNodes){if(Le!==void 0&&$!==Le)continue;if(!($ instanceof Element)){V.push({node:$,childStyle:null,layer:1,z:0});continue}let Y=getComputedStyle($),te,pe=Y.position;if(pe!=="fixed"&&pe!=="sticky"&&Y.display!=="contents"&&(te=$.getBoundingClientRect(),ro(te)||!L(te)))continue;let[Te,ze]=jo(Y,ee);V.push({node:$,childStyle:Y,layer:Te,z:ze,rect:te})}V.sort(($,Y)=>$.layer-Y.layer||$.z-Y.z);for(let{node:$,childStyle:Y,rect:te}of V)Y?j($,Q,!1,Y,te):$.nodeType===Node.TEXT_NODE&&(n.globalAlpha=Q,Vo(n,$,F,p,b,D,L,O))};if(K==="contents"){le();return}let _=ne??w.getBoundingClientRect();if(ro(_)||!L(_))return;if(M){if(N)M.touched=!0;else if(!M.loose){let ee=w.style;M.loose=F.animationName!=="none"||F.backgroundImage!=="none"&&F.backgroundAttachment.includes("fixed")||!!ee&&!!(ee.transform||ee.translate||ee.rotate||ee.scale)}}let oe={x:_.left-p,y:_.top-b,w:_.width,h:_.height},re=Ko(F.clipPath,oe);re&&(n.save(),n.clip(re));try{let ee=Yo(F,oe);ee?qo(n,oe,ee,()=>U(w,F,_,oe,Q,le,K==="inline")):U(w,F,_,oe,Q,le,K==="inline")}finally{re&&n.restore()}},Z=(w,g,N)=>{let F=w.backgroundClip!=="text",ne=F?w.backgroundColor:"";if(F&&Ct(ne)&&(n.beginPath(),n.roundRect(g.x,g.y,g.w,g.h,N()),n.fillStyle=ne,n.fill()),F&&w.backgroundImage!=="none"){let K={...g};i&&(K.x=Math.max(g.x,i.left-p),K.y=Math.max(g.y,i.top-b),K.w=Math.min(g.x+g.w,i.right-p)-K.x,K.h=Math.min(g.y+g.h,i.bottom-b)-K.y);let Q=w.backgroundAttachment.includes("fixed")?{x:-p,y:-b,w:innerWidth,h:innerHeight}:g;n.save(),n.beginPath(),n.roundRect(g.x,g.y,g.w,g.h,N()),n.clip(),_o(n,w,Q,K,v),n.restore()}if(w.borderWidth!=="0px"){let K=Jo.map(V=>({width:parseFloat(w[`border${V}Width`])||0,line:w[`border${V}Style`],color:w[`border${V}Color`]})),[Q,J,le,_]=K.map(V=>V.width),oe=K.every(V=>V.width===Q&&V.line===K[0].line&&V.color===K[0].color),re=[[g.x,g.y],[g.x+g.w,g.y],[g.x+g.w,g.y+g.h],[g.x,g.y+g.h]],ee=[[g.x+_,g.y+Q],[g.x+g.w-J,g.y+Q],[g.x+g.w-J,g.y+g.h-le],[g.x+_,g.y+g.h-le]];K.forEach(({width:V,line:Le,color:$},Y)=>{if(!(!(V>0)||Le==="none"||!Ct($)||oe&&Y>0)){if(n.save(),n.beginPath(),oe)n.roundRect(g.x+V/2,g.y+V/2,g.w-V,g.h-V,Uo(N(),V/2));else{let[te,pe,Te,ze]=[re[Y],re[(Y+1)%4],ee[(Y+1)%4],ee[Y]];so(N())&&(n.roundRect(g.x,g.y,g.w,g.h,N()),n.clip(),n.beginPath());for(let[ke,ct]of[wt(te,ze),wt(pe,Te),wt(Te,pe),wt(ze,te)])n.lineTo(ke,ct);n.clip(),n.beginPath();let Ge=[(te[0]+ze[0])/2,(te[1]+ze[1])/2],at=[(pe[0]+Te[0])/2,(pe[1]+Te[1])/2];n.moveTo(...wt(Ge,at)),n.lineTo(...wt(at,Ge))}n.lineWidth=V,n.strokeStyle=$,n.setLineDash(Le==="dashed"?[4,3]:[]),n.stroke(),n.restore()}})}},U=(w,g,N,F,ne,K,Q)=>{let J,le=()=>J??(J=Jn(g,N.width,N.height)),_=/blur\(([\d.]+)px\)/.exec(g.backdropFilter);_&&$o(n,F,le(),Number(_[1])),n.globalAlpha=ne;let oe=Q?w.getClientRects():void 0;if(oe&&oe.length>1){let ee=(g.boxDecorationBreak||g.getPropertyValue("-webkit-box-decoration-break"))==="clone",V=g.direction==="rtl",Le=0;for(let Y of oe)Le+=Y.width;let $=0;for(let Y of oe){let te={x:Y.left-p,y:Y.top-b,w:Y.width,h:Y.height};n.save(),n.beginPath(),n.rect(te.x,te.y,te.w,te.h),n.clip(),ee||(te.x-=V?Le-$-Y.width:$,te.w=Le),$+=Y.width;let pe;Z(g,te,()=>pe??(pe=Jn(g,te.w,te.h))),n.restore()}}else Z(g,F,le);if(w instanceof SVGSVGElement){Wo(n,w,g.color,F,v,R);return}if(w instanceof HTMLCanvasElement){w.width&&w.height&&xt(w)&&n.drawImage(w,F.x,F.y,F.w,F.h);return}if(w instanceof HTMLImageElement){let ee=w.currentSrc||w.src;if(!ee)return;let V=w.complete&&w.naturalWidth&&xt(w,ee)?w:io(ee);hn(V,v)&&xt(V,ee)&&Zn(n,V,V.naturalWidth,V.naturalHeight,F,le(),g);return}if(w instanceof HTMLVideoElement){w.readyState>=2&&w.videoWidth&&xt(w,w.currentSrc)&&Zn(n,w,w.videoWidth,w.videoHeight,F,le(),g);return}let re=w!==e&&g.overflow!=="visible"&&w!==document.body&&w!==document.documentElement;re&&(n.save(),n.beginPath(),n.roundRect(F.x,F.y,F.w,F.h,le()),n.clip()),K(),re&&n.restore()};j(e,1);for(let w=0;w<T.length;w++){if(h){let g=T[w].element.getBoundingClientRect();if(!(g.right>h.left&&g.left<h.right&&g.bottom>h.top&&g.top<h.bottom))continue}j(T[w].element,T[w].opacity,!0)}n.globalAlpha=1}function ho(){let n=document.querySelector(".tab-bar");if(!n||n.dataset.kunGlassInstalled)return;n.dataset.kunGlassInstalled="1";let e=matchMedia("(prefers-reduced-motion: reduce)"),u=document.createElement("span");u.className="kun-liquid-pill",u.setAttribute("aria-hidden","true"),n.prepend(u);let f=document.createElement("canvas");f.className="kun-liquid-canvas",f.setAttribute("aria-hidden","true"),n.prepend(f);let i=null,h=null,k=!1,v=!1,R=0,M=0,p=0,b=0,T=!0,L=!1,D=null,O={x:0,v:0},j={x:0,v:0},Z={x:0,v:0},U={x:0,v:0},w={x:0,v:0},g={x:0,y:0,w:0,h:0},N=null,F=null,ne=0,K=0,Q=0,J=!1,le=matchMedia("(pointer: coarse)"),_=()=>Array.from(n.querySelectorAll(".tab-item"));function oe(S){return _().filter(H=>!H.hasAttribute("disabled")).reduce((H,fe)=>{let X=ue=>{let ve=ue.getBoundingClientRect();return ve.left+ve.width/2};return!H||Math.abs(X(fe)-S)<Math.abs(X(H)-S)?fe:H},null)}function re(){let S=N;N=null,F=null,J=!1,delete n.dataset.kunGlassDrag,_().forEach(H=>delete H.dataset.kunGlassPreview),S!==null&&n.hasPointerCapture(S)&&n.releasePointerCapture(S)}function ee(S){let H=oe(S.clientX);if(!H)return;F=H,_().forEach(Ue=>{Ue===H?Ue.dataset.kunGlassPreview="1":delete Ue.dataset.kunGlassPreview}),n.dataset.kunGlassDrag=H.dataset.tab||"",n.dataset.kunGlassSlide="1",delete n.dataset.kunGlassGpu;let fe=Y(H),X=n.getBoundingClientRect(),ue=Y(_()[0]),ve=Y(_().at(-1));Te({...fe,x:Math.max(ue.x,Math.min(ve.x,S.clientX-X.left-n.clientLeft))})}function V(S,H){if(S.pointerId!==N)return;H&&J&&ee(S);let fe=J,X=n.getBoundingClientRect(),ue=H&&S.clientY>=X.top-24&&S.clientY<=X.bottom+24&&S.clientX>=X.left-24&&S.clientX<=X.right+24?F:null;S.preventDefault(),ne=performance.now()+500,re(),fe?(pe(),ue&&ue!==Le()&&ue.click(),ke(!1)):ue&&ue!==Le()&&ue.click()}n.addEventListener("pointerdown",S=>{!$()||!S.isPrimary||S.button!==0||N!==null||!S.target.closest(".tab-item")||(S.preventDefault(),N=S.pointerId,K=S.clientX,Q=S.clientY,F=oe(S.clientX),n.setPointerCapture(S.pointerId))},{passive:!1}),n.addEventListener("pointermove",S=>{S.pointerId===N&&(S.preventDefault(),!J&&Math.hypot(S.clientX-K,S.clientY-Q)>6&&(J=!0,pe()),J&&ee(S))},{passive:!1}),n.addEventListener("pointerup",S=>V(S,!0),{passive:!1}),n.addEventListener("pointercancel",S=>V(S,!1),{passive:!1}),n.addEventListener("lostpointercapture",S=>{S.pointerId===N&&(re(),ke(!1))}),n.addEventListener("click",S=>{S.isTrusted&&S.detail!==0&&performance.now()<ne&&(S.preventDefault(),S.stopImmediatePropagation())},!0);function Le(){return n.querySelector(".tab-item.active")}function $(){return document.body.classList.contains("glass-on")&&!e.matches&&!document.hidden}function Y(S){return{x:S.offsetLeft+S.offsetWidth/2,y:S.offsetTop+S.offsetHeight/2,w:S.offsetWidth,h:S.offsetHeight}}function te(){let S=Z.x*(1+w.x*.09),H=U.x*(1+w.x*.15);u.style.width=S+"px",u.style.height=H+"px",u.style.transform="translate3d("+(O.x-S/2)+"px,"+(j.x-H/2)+"px,0)"}function pe(){cancelAnimationFrame(R),clearTimeout(M),M=0,R=0,L=!1,p=0,b=0,delete n.dataset.kunGlassSlide,delete n.dataset.kunGlassGpu,h&&(h.dirty=!0,i?.wake())}function Te(S){O.x=S.x,j.x=S.y,Z.x=S.w,U.x=S.h,O.v=j.v=Z.v=U.v=w.v=0,w.x=0,te()}function ze(){if(v=!1,!(k||!$()||L||le.matches||N!==null)){k=!0;try{let S=performance.now();i=Kn();let H=f.getContext("2d");if(!i||!H)return;if(performance.now()-S>150){i=null;return}h={canvas:f,ctx:H,visible:!0,dirty:!1,step:()=>!1,lens:()=>{if(!L||!$()||!n.offsetWidth)return null;let fe=n.offsetWidth,X=n.offsetHeight,ue=9,ve=W(w.x),Ue=i.resolveColor(getComputedStyle(document.body).getPropertyValue("--ku-fluid-fill")||"#204237"),Fe=i.resolveColor(jn(n)),Ye=n.getBoundingClientRect();return{left:-ue,top:-ue,width:fe+2*ue,height:X+2*ue,unit:Math.max(.15,U.x/80),cx:O.x+ue,cy:j.x+ue,hx:Math.max(1,Z.x/2*(1+.09*ve)),hy:Math.max(1,U.x/2*(1+.15*ve)),radius:Math.min(14,U.x/2),bodyX:0,bevel:22,shadow:.05,shadowSoftness:18,shadowOffset:7,strength:.6*ve,color:[Ue[0],Ue[1],Ue[2]],surface:[Fe[0],Fe[1],Fe[2]],edgeClear:0,borderAlpha:.35,borderWidth:.8,refraction:{paint:rt=>{if(!T)return!1;T=!1,rt.translate(ue,ue),co(rt,n,{origin:Ye,skip:x=>x===f||x===u,onStale:()=>{h&&L&&(T=!0,h.dirty=!0,i?.wake())},cacheKey:document.body.className})},refract:Vt(2,17,ve),magnify:.07*ve,dispersion:.035*ve,blurCenter:1,blurEdge:2,frost:1-ve*.65},cursorLight:!1,pointerLight:!1,screenX:Ye.left+O.x,screenY:Ye.top+j.x}},drawn:()=>{L&&$()&&(n.dataset.kunGlassGpu="1")},lost:()=>{delete n.dataset.kunGlassGpu,h=null,i=null}},i.add(h)}catch{h=null,i=null}}}function Ge(){!$()||k||v||L||le.matches||N!==null||(v=!0,"requestIdleCallback"in window?window.requestIdleCallback(ze):window.setTimeout(ze,250))}function at(S){if(R=0,!$()||!Le()||!n.offsetWidth){pe();return}if(b&&S-b>700){pe(),Te(g),Ge();return}let H=p?(S-p)/1e3:1/60;if(H>.12&&h){try{i?.remove(h)}catch{}h=null,i=null,delete n.dataset.kunGlassGpu}let fe=Math.max(.001,Math.min(.12,H));p=S;let X=$e(O,g.x,gt.slide,fe),ue=$e(j,g.y,gt.slide,fe),ve=$e(Z,g.w,gt.slide,fe),Ue=$e(U,g.h,gt.slide,fe),Fe=$e(w,Math.abs(O.x-g.x)>g.w*.12?1:0,gt.press,fe);te(),h&&(h.dirty=!0,i?.wake()),X||ue||ve||Ue||Fe?R=requestAnimationFrame(at):(pe(),Te(g),Ge())}function ke(S){if(N!==null)if($()){if(J)return}else re();let H=Le(),fe=D;if(D=H,!H){pe();return}if(g=Y(H),!$()||!S||!fe||!g.w||!g.h){pe(),Te(g),Ge();return}if(H===fe){Ge();return}L||Te(Y(fe)),L=!0,b=performance.now(),T=!0,n.dataset.kunGlassSlide="1",clearTimeout(M),M=window.setTimeout(()=>{L&&(pe(),Te(g),Ge())},700),R||(p=0,R=requestAnimationFrame(at))}let ct=new MutationObserver(S=>{if(S.some(H=>H.target===document.body)){ke(!1);return}ke(!0)});ct.observe(document.body,{attributes:!0,attributeFilter:["class"]}),ct.observe(n,{subtree:!0,attributes:!0,attributeFilter:["class"]});let dt=new ResizeObserver(()=>ke(!1));dt.observe(n),n.querySelectorAll(".tab-item").forEach(S=>dt.observe(S)),e.addEventListener?.("change",()=>ke(!1)),document.addEventListener("visibilitychange",()=>ke(!1)),window.addEventListener("orientationchange",()=>ke(!1)),ke(!1)}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",ho,{once:!0}):ho();})();
