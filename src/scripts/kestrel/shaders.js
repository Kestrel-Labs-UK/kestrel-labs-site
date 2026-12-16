// Shaders for the shard kestrel. Every shard is one instance of a small prism;
// the vertex shader places it between its two shapes (a piece of the kestrel,
// a piece of the before-site panel), adds the flight, spin, tilt and layer
// offsets, and the fragment shader lights it.
//
// Shading is written out here instead of using three.js's standard material:
// the sky the glass reflects is worked out in the shader from the same colours
// as the page, so no reflection map has to be rendered and blurred at start-up,
// and the shader is small enough to compile quickly on a first visit.

export const VERT_HEAD = /* glsl */ `
attribute vec4 aBirdAB; attribute vec4 aPanelAB; attribute vec4 aCx; attribute vec4 aMisc;
attribute vec3 aTint; attribute vec3 aPartColor; attribute vec4 aPartLift;
attribute vec3 aScatter; attribute vec3 aAxis; attribute vec4 aTilt; attribute vec4 aOff;
uniform float uTime, uPanel, uStagger, uBurst, uSolid, uApart;
uniform vec2 uPanelSize;
varying vec2 vPanelUV; varying float vMorph; varying float vFront; varying vec3 vTint; varying vec3 vPartColor;
vec3 kRot(vec3 v, vec3 a, float t) { float c = cos(t), s = sin(t); return v * c + cross(a, v) * s + a * dot(a, v) * (1. - c); }
vec2 kPick(int i, vec2 a, vec2 b, vec2 c) { return i == 0 ? a : (i == 1 ? b : c); }
`;

const VERT_BODY = /* glsl */ `
float kM = clamp(uPanel * (1. + uStagger) - aMisc.z * uStagger, 0., 1.);
kM = kM * kM * (3. - 2. * kM);
float kFly = sin(3.14159265 * kM) * uBurst;
vec2 kA = mix(aBirdAB.xy, aPanelAB.xy * uPanelSize, kM);
vec2 kB = mix(aBirdAB.zw, aPanelAB.zw * uPanelSize, kM);
vec2 kC = mix(aCx.zw, aCx.xy * uPanelSize, kM);
vec2 kG = (kA + kB + kC) / 3.;
int kI = int(position.x + .5);
int kF = int(position.z + .5);
float kGlass = (1. - kM) * (1. - uSolid);
float kDepth = mix(mix(aMisc.x, aPartLift.w, uSolid), .035, kM);
vec3 kLocal = vec3(kPick(kI, kA, kB, kC) - kG, position.y * kDepth * .5);
vec3 objectNormal = vec3(0., 0., position.y);
if (kF > 0) { vec2 e = kPick(kF % 3, kA, kB, kC) - kPick(kF - 1, kA, kB, kC); objectNormal = normalize(vec3(e.y, -e.x, 0.)); }
float kTiltA = aTilt.w * kGlass;
float kSpin = aOff.w + aMisc.w * kFly;
kLocal = kRot(kRot(kLocal, aTilt.xyz, kTiltA), aAxis, kSpin);
objectNormal = kRot(kRot(objectNormal, aTilt.xyz, kTiltA), aAxis, kSpin);
float kFlap = aMisc.y * sin(uTime * 19. + kG.x * 3.) * .018 * kGlass;
vec3 kMove = vec3(kG, 0.) + aOff.xyz * kGlass + aScatter * kFly + aPartLift.xyz * uApart;
kMove.z += kFlap * abs(kG.x) * 3.;
vec3 kTransformed = kLocal + kMove;
vPanelUV = kPick(kI, aPanelAB.xy, aPanelAB.zw, aCx.xy);
vMorph = kM;
vFront = (kF == 0 && position.y > 0.) ? 1. : 0.;
vTint = aTint; vPartColor = aPartColor;
`;

export const FRAG = /* glsl */ `
uniform sampler2D uCapture; uniform float uHasCapture, uScroll, uWindow, uSolid; uniform vec3 uPaper;
uniform vec3 uTop, uMid, uLow, uSun, uMoonDir, uMoonCol, uRimDir, uRimCol, uAmbient;
varying vec2 vPanelUV; varying float vMorph; varying float vFront; varying vec3 vTint; varying vec3 vPartColor;
varying vec3 vWorldPos; varying vec3 vWorldNormal;
const float PI = 3.14159265;
vec3 sky(vec3 d) {
  float h = d.y;
  vec3 c = h > 0. ? mix(uMid, uTop, smoothstep(0., .8, h)) : mix(uMid, uLow, smoothstep(0., .5, -h));
  return c + uSun * 1.6 * pow(max(0., 1. - length(d - vec3(.55, -.1, .8))), 6.);
}
vec3 ggx(vec3 N, vec3 V, vec3 L, vec3 F0, float a) {
  vec3 H = normalize(L + V);
  float nl = max(dot(N, L), 0.), nv = max(dot(N, V), 1e-3), nh = max(dot(N, H), 0.), vh = max(dot(V, H), 0.);
  float a2 = a * a, d = nh * nh * (a2 - 1.) + 1.;
  float D = a2 / (PI * d * d);
  float k = a * .5, G = .25 / ((nl * (1. - k) + k) * (nv * (1. - k) + k));
  vec3 F = F0 + (1. - F0) * pow(1. - vh, 5.);
  return F * D * G * nl;
}
void main() {
  vec3 N = normalize(vWorldNormal) * (gl_FrontFacing ? 1. : -1.);
  vec3 V = normalize(cameraPosition - vWorldPos);
  float nv = clamp(dot(N, V), 0., 1.);
  vec3 glassC = mix(vTint, vPartColor, uSolid);
  // the panel's back and edges are paper; its front face is lit by the capture alone
  vec3 base = mix(glassC, uPaper * (1. - vFront), vMorph);
  float rough = mix(mix(.18, .38, uSolid), .7, vMorph);
  float metal = mix(mix(.3, .04, uSolid), 0., vMorph);
  float envI = 1.5;
  vec3 diff = base * (1. - metal);
  vec3 F0 = mix(vec3(.04), base, metal);
  float a = rough * rough;
  // light from the sky (the reflection map's job), then the two lights and the ambient
  vec3 Fr = F0 + (max(vec3(1. - rough), F0) - F0) * pow(1. - nv, 5.);
  vec3 col = diff * sky(N) * envI * .8 + Fr * mix(sky(reflect(-V, N)), sky(N), rough) * envI;
  col += (diff / PI + ggx(N, V, uMoonDir, F0, a)) * uMoonCol * max(dot(N, uMoonDir), 0.);
  col += (diff / PI + ggx(N, V, uRimDir, F0, a)) * uRimCol * max(dot(N, uRimDir), 0.);
  col += diff / PI * uAmbient;
  // the before site, shown as it was: the panel's front face is the capture itself
  vec2 uv = vec2(vPanelUV.x + .5, uScroll + (.5 - vPanelUV.y) * uWindow);
  vec3 cap = uHasCapture > .5 ? texture2D(uCapture, uv).rgb : uPaper;
  col += cap * vMorph * vFront;
  gl_FragColor = vec4(col, mix(.94, 1., max(vMorph, uSolid)));
  #include <colorspace_fragment>
}
`;

export const VERT = /* glsl */ `
varying vec3 vWorldPos; varying vec3 vWorldNormal;
void main() {
${VERT_BODY}
  vec4 wp = modelMatrix * vec4(kTransformed, 1.);
  vWorldPos = wp.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

