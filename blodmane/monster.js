// Blodmåne – zombier och vampyrer: mörk serietecknad stil. En modell, ett skelett med elva leder
// som flyttas i grafikkortet, och två ritanrop per monster (kroppen och den svarta konturen).
import * as T from "./three.min.js";
import { MDATA as D } from "./monsterdata.js";

// Det som är ovanför taket syns inte förrän det kommit ner genom hålet.
export const TAK = { value: 99 };

function geometri(d) {
  const g = new T.BufferGeometry(), n = d.a.length;
  const f = (a, k, s) => g.setAttribute(a, new T.BufferAttribute(Float32Array.from(s.d, x => x * s.k), k));
  f("position", 3, { d: d.p, k: 0.001 }); f("rest", 3, { d: d.r, k: 0.001 }); f("normal", 3, { d: d.n, k: 0.01 }); f("ao", 1, { d: d.a, k: 0.01 }); f("b", 4, { d: d.b, k: 1 });
  g.setIndex(d.i); g.userData.n = n; return g;
}
let GEOM = null;
const geom = () => GEOM || (GEOM = { kropp: geometri(D.kropp), arm: geometri(D.arm), huvud: geometri(D.huvud) });

const VS = `attribute vec3 rest; attribute float ao; attribute vec4 b;
uniform mat4 uB[11]; uniform float uUt; uniform vec2 uArmar;
varying vec3 vR, vN, vW; varying float vA, vDel, vBort;
void main(){
  float w = b.z * 0.01; int i = int(b.x + 0.5), j = int(b.y + 0.5);
  mat4 m = uB[i] * w + uB[j] * (1.0 - w);
  vBort = ((i == 5 || i == 6) && uArmar.x < 0.5) || ((i == 3 || i == 4) && uArmar.y < 0.5) ? 1.0 : 0.0;
  vec4 wp = modelMatrix * (m * vec4(position + normal * uUt, 1.0));
  vR = rest; vA = ao; vDel = b.w; vW = wp.xyz; vN = mat3(modelMatrix) * (mat3(m) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const f1 = x => x.toFixed(3), f3 = v => `vec3(${v.map(f1).join(",")})`;
const HUVUD = `uniform float uTak, uBlink, uTonA, uFro, uVamp; uniform vec3 uTon, uHud, uTroja, uByxa, uOgaF;
varying vec3 vR, vN, vW; varying float vA, vDel, vBort;`;
const FS = `${HUVUD}
float h(vec3 p){ p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fb(vec3 p){ return vn(p) * 0.65 + vn(p * 2.1) * 0.35; }
float sar(vec3 c, float r){ return (length(vR - c) - r * (0.6 + 0.9 * fb(vR * 38.0 + c * 11.0 + uFro))) / r; }
void main(){
  if (vW.y > uTak || vBort > 0.001) discard;
  vec3 n = normalize(vN), v = normalize(cameraPosition - vW), c = uHud; float ao = vA; bool lyser = false;
  if (vDel > 2.5) c = vec3(0.14, 0.0, 0.03);
  else if (vDel > 1.5) { lyser = true; }
  else if (vDel > 0.5) { c = vec3(0.88, 0.82, 0.60); if (uVamp < 0.5 && vn(vR * 80.0) > 0.74) discard; }
  else {
    const vec3 MUN = ${f3(D.mun)}, OL = ${f3(D.ogaL)}, OR = ${f3(D.ogaR)};
    float y = vR.y, ax = abs(vR.x);
    if (uVamp < 0.5) c = mix(c, c * vec3(0.65, 0.65, 0.80), step(0.56, fb(vR * 8.0 + uFro)));
    float og = min(length((vR - OL) * vec3(0.85, 1.15, 1.0)), length((vR - OR) * vec3(0.85, 1.15, 1.0))); if (og < 0.033) c = vec3(0.015, 0.0, 0.02);
    if (length((vR - MUN) * vec3(0.8, 1.35, 1.0)) < 0.034) c = vec3(0.10, 0.0, 0.015);
    if (y < MUN.y && MUN.y - y < 0.05 + 0.09 * vn(vec3(vR.x * 150.0, uFro, 0.0)) && ax < 0.03 && vR.z > MUN.z - 0.07) c = vec3(0.42, 0.0, 0.02);
    float s = 9.0;
    if (uVamp < 0.5) {
      s = min(min(sar(${f3(D.brost)}, 0.095), sar(${f3(D.armsar)}, 0.055)), min(sar(MUN + vec3(-0.042, -0.004, -0.022), 0.034), sar(OL + vec3(0.018, 0.062, -0.01), 0.038)));
    }
    // vampyrens bakåtslickade hår
    float harlinje = OL.y + 0.062 + 0.022 * (1.0 - smoothstep(0.0, 0.022, ax)) * -1.0 + 0.02 * smoothstep(0.02, 0.05, ax);
    bool har = uVamp > 0.5 && y > ${f1(D.hals)} + 0.03 && (y > harlinje && vR.z > OL.z - 0.06 || y > OL.y - 0.02 && vR.z < OL.z - 0.06);
    // kläder: tröja och byxor med revor. Vampyren är hel och ren.
    float riv = uVamp > 0.5 ? 0.0 : step(0.70, fb(vR * 12.0 + uFro));
    float sick = uVamp > 0.5 ? 0.0 : (abs(fract((vR.x + vR.z) * 14.0) - 0.5)) * 0.14 - 0.035 + (vn(vR * 20.0) - 0.5) * 0.06;
    float ya = y + sick;
    bool troja = ya > ${f1(D.midja)} - 0.05 && y < ${f1(D.hals)} + 0.03 && ax < (uVamp > 0.5 ? ${f1(Math.abs(D.armsar[0]) + 0.085)} : ${f1(D.axel + (D.armbage - D.axel) * 0.8)})
      && length(vR - vec3(0.0, ${f1(D.hals)}, 0.07)) > 0.065 + (uVamp > 0.5 ? 0.0 : 0.06 * fb(vR * 28.0));
    bool byxa = ya > ${f1(D.kna)} - (uVamp > 0.5 ? 0.5 : 0.12) && y < ${f1(D.midja)} + 0.05 && ax < ${f1(D.axel)} + 0.06;
    if (har) c = vec3(0.045, 0.02, 0.05) + vec3(0.10, 0.05, 0.12) * step(0.62, vn(vec3(vR.x * 260.0, vR.y * 30.0, vR.z * 30.0)));
    else if (uVamp > 0.5 && y < 0.10) c = vec3(0.03, 0.02, 0.04);
    else if ((troja || byxa) && riv < 0.5 && s > 0.5) { c = troja ? uTroja : uByxa; if (uVamp < 0.5 && fb(vec3(vR.x * 15.0, vR.y * 6.0, vR.z * 15.0) + 4.0 + uFro) > 0.60) c = vec3(0.22, 0.0, 0.025); ao = mix(1.0, ao, 0.5); }
    else {
      if (s < 0.22) c = vec3(0.09, 0.0, 0.015); if (s < 0.0) c = vec3(0.58, 0.02, 0.05);
      if (s < -0.12 && length(vR - ${f3(D.brost)}) < 0.10 && sin((vR.y + vR.x * 0.35) * 200.0) > 0.45) c = vec3(0.85, 0.80, 0.66);
    }
  }
  vec3 o;
  if (lyser) {
    o = uOgaF;
  } else {
    float d = dot(n, normalize(vec3(-0.35, 0.65, 0.65)));
    float steg = mix(0.14, 0.46, step(0.0, d)); steg = mix(steg, 1.0, step(0.52, d)); steg *= mix(0.5, 1.0, step(0.7, ao));
    o = c * steg; float r = pow(1.0 - max(dot(n, v), 0.0), 2.2);
    o += vec3(0.95, 0.06, 0.12) * step(0.42, r * max(dot(n, normalize(vec3(0.8, 0.3, -0.4))) + 0.45, 0.0));
    o += vec3(0.15, 0.45, 0.75) * step(0.46, r * max(dot(n, normalize(vec3(-0.9, 0.1, -0.2))) + 0.5, 0.0)) * 0.85;
  }
  o = mix(o, uTon, uTonA); o = mix(o, vec3(1.0, 0.85, 0.8), uBlink);
  gl_FragColor = vec4(o, 1.0);
}`;
const FS_KANT = `${HUVUD}
void main(){ if (vW.y > uTak || vBort > 0.001) discard; gl_FragColor = vec4(mix(mix(vec3(0.012, 0.0, 0.015), uTon, uTonA * 0.7), vec3(1.0, 0.85, 0.8), uBlink), 1.0); }`;

const V3 = (a) => new T.Vector3(...a);
const ZHUD = [[0.64, 0.68, 0.66], [0.58, 0.66, 0.60], [0.66, 0.64, 0.68], [0.60, 0.68, 0.54]];
const ZTROJA = [[0.15, 0.08, 0.17], [0.07, 0.12, 0.22], [0.20, 0.08, 0.07], [0.09, 0.15, 0.11]];
const etta = () => Array.from({ length: 11 }, () => new T.Matrix4());
function utseende(typ, v) {
  if (typ === "vampyr" || typ === "greve") return { hud: [0.86, 0.83, 0.90], troja: typ === "greve" ? [0.16, 0.03, 0.18] : [0.08, 0.05, 0.11], byxa: [0.05, 0.035, 0.07], oga: [1.0, 0.08, 0.08], vamp: 1, fro: 0 };
  const hud = typ === "springare" ? [0.72, 0.76, 0.66] : typ === "bjasse" ? [0.47, 0.60, 0.40] : ZHUD[v];
  return { hud, troja: typ === "bjasse" ? [0.17, 0.11, 0.06] : ZTROJA[v], byxa: [0.11, 0.095, 0.16], oga: typ === "springare" ? [1.0, 0.30, 0.05] : [1.0, 0.72, 0.10], vamp: 0, fro: v * 7.3 };
}
// Ett par material (kropp + kontur) som delar leder och färger.
function klader(u) {
  const uni = { uB: { value: etta() }, uArmar: { value: new Float32Array([1, 1]) }, uTak: TAK, uBlink: { value: 0 }, uTonA: { value: 0 }, uTon: { value: new T.Color() },
    uFro: { value: u.fro }, uVamp: { value: u.vamp }, uHud: { value: V3(u.hud) }, uTroja: { value: V3(u.troja) }, uByxa: { value: V3(u.byxa) }, uOgaF: { value: V3(u.oga) } };
  const m = (frag, ut, side) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: frag, side, uniforms: { ...uni, uUt: { value: ut } } });
  return { uni, kropp: m(FS, 0, T.FrontSide), kant: m(FS_KANT, 0.0065, T.BackSide) };
}
function natet(far, geo, kl) {
  for (const mat of [kl.kropp, kl.kant]) { const m = new T.Mesh(geo, mat); m.frustumCulled = false; far.add(m); }
}

// En lös del (huvud eller avsliten arm) i samma stil som monstren.
export function losDel(vad, typ = "zombie", v = 0) {
  const g = new T.Group(); natet(g, geom()[vad], klader(utseende(typ, v))); return g;
}

let glodGeo = null, karnGeo = null;
function glod(farg) {
  glodGeo ||= new T.SphereGeometry(0.04, 12, 10);
  return new T.Mesh(glodGeo, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uF: { value: V3(farg) }, uTak: TAK },
    vertexShader: "varying vec3 vN, vV; varying float vY; void main(){ vY = (modelMatrix * vec4(position, 1.0)).y; vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = -m.xyz; gl_Position = projectionMatrix * m; }",
    fragmentShader: "uniform vec3 uF; uniform float uTak; varying vec3 vN, vV; varying float vY; void main(){ if (vY > uTak) discard; float a = pow(max(dot(normalize(vN), normalize(vV)), 0.0), 4.0); gl_FragColor = vec4(uF, a * 0.6); }" }));
}

const FAR = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9];
const LED = D.leder.map(l => new T.Vector3(...l));
const T1 = new T.Matrix4(), T2 = new T.Matrix4(), RX = new T.Matrix4();
// Räknar ut alla ledmatriser från vinklarna [x, y, z] per led.
function stall(B, vinklar, lyft) {
  for (let i = 0; i < 11; i++) {
    const [x, y, z] = vinklar[i], p = LED[i], m = B[i];
    if (i === 0) m.makeTranslation(0, lyft, 0); else m.copy(B[FAR[i]]);
    T1.makeTranslation(p.x, p.y, p.z); m.multiply(T1);
    m.multiply(RX.makeRotationY(y)).multiply(T2.makeRotationZ(z)).multiply(RX.makeRotationX(x));
    m.multiply(T1.makeTranslation(-p.x, -p.y, -p.z));
  }
}

// Bygger ett monster. tillbehor(bal, huvud) får sätta dit kappa, krona och annat.
export function byggMonster(f, tillbehor) {
  const typ = f.typ, u = utseende(typ, f.id % 4), kl = klader(u), g = new T.Group();
  const s = f.hojd / 1.55, bred = typ === "bjasse" ? 1.4 : typ === "springare" ? 0.9 : 1;
  const inre = new T.Group(); inre.scale.set(s * bred, s, s * bred); g.add(inre);
  natet(inre, geom().kropp, kl);
  const folj = () => { const x = new T.Group(); x.matrixAutoUpdate = false; inre.add(x); return x; };
  const bal = folj(), huvud = folj();
  karnGeo ||= new T.SphereGeometry(0.011, 8, 6);
  const karna = new T.MeshBasicMaterial({ color: u.vamp ? "#ff5a4a" : "#ffe27a" });
  for (const o of D.ogon) { const m = glod(u.oga); m.position.set(o[0], o[1], o[2] + 0.018); const k = new T.Mesh(karnGeo, karna); k.position.copy(m.position); huvud.add(k, m); }
  // Köttstumpar som visas när en arm slitits av.
  const stumpar = [LED[5], LED[3]].map(p => { const x = new T.Group(); x.position.copy(p); x.visible = false; bal.add(x); return x; });
  tillbehor?.(bal, huvud, stumpar);
  const skugga = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false,
    vertexShader: "varying vec2 q; void main(){ q = position.xy * 2.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec2 q; void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, smoothstep(1.0, 0.1, length(q)) * 0.6); }" }));
  skugga.rotation.x = -Math.PI / 2; skugga.scale.setScalar(0.75 * s * bred); skugga.renderOrder = 2; g.add(skugga);
  const v = Array.from({ length: 11 }, () => [0, 0, 0]);
  const satt = (i, x = 0, y = 0, z = 0) => { v[i][0] = x; v[i][1] = y; v[i][2] = z; };

  function posera(f, tid, golv) {
    const t = f.t, anfall = f.sla > 0 ? Math.min(1, f.sla / 0.8) : 0, hugg = f.sla > 0.65 ? 1.5 : 0, vinglar = f.skakad > 0 ? Math.sin(tid * 40) * 0.12 : 0;
    const lyft = anfall * -1.2 + hugg, ryck = f.skakad > 0 ? -0.35 : 0;
    if (u.vamp) {
      satt(0); satt(1, 0.10 + anfall * 0.3 + ryck, vinglar, vinglar); satt(2, -0.02, Math.sin(t * 0.8 + f.fas) * 0.15, Math.sin(t * 0.6) * 0.08);
      for (const [o, i, sida] of [[3, 4, 1], [5, 6, -1]]) { satt(o, 0.75 + lyft + (f.intag ? -0.5 : 0) + Math.sin(tid * 2 + f.fas) * 0.05, 0, sida * 0.12); satt(i, -0.55); }
      satt(7, 0.05 + Math.sin(tid * 2.2) * 0.04); satt(8, 0.35); satt(9, -0.12); satt(10, 0.55);
      stall(kl.uni.uB.value, v, Math.sin(tid * 2.5 + f.fas) * 0.025);
    } else {
      const still = f.sla > 0 || f.skakad > 0 || f.fryst > 0, spring = typ === "springare";
      const gang = still ? 0 : t * (spring ? 11 : typ === "bjasse" ? 3.5 : 5), ampl = spring ? 0.75 : 0.45;
      satt(0, 0, 0, Math.sin(gang) * 0.05);
      satt(1, 0.30 + (spring ? 0.28 : 0) - anfall * 0.3 + ryck, vinglar + Math.sin(gang) * 0.08, Math.sin(gang * 0.5) * 0.06);
      satt(2, -0.30 - (spring ? 0.2 : 0) + Math.sin(t * 2.3 + f.fas) * 0.1, Math.sin(t * 1.1 + f.fas) * 0.25, 0.22 * Math.sin(t * 0.9 + f.fas) + vinglar);
      satt(3, 0.18 + lyft + Math.sin(t * 3) * 0.1, 0, 0.08); satt(4, 0.15 - anfall * 0.2);
      satt(5, 0.48 + lyft * 1.1 + Math.sin(t * 3 + 2) * 0.12, 0, -0.10); satt(6, -0.05 - anfall * 0.2);
      for (const [o, i, fas] of [[7, 8, 0], [9, 10, Math.PI]]) {
        const g2 = gang + fas;
        satt(o, -0.18 + (still ? 0 : Math.sin(g2) * ampl)); satt(i, 0.30 + (still ? 0 : Math.max(0, Math.sin(g2 + 1.9)) * 0.8));
      }
      stall(kl.uni.uB.value, v, -0.02 + Math.abs(Math.cos(gang)) * 0.025);
    }
    const B = kl.uni.uB.value; bal.matrix.copy(B[1]); huvud.matrix.copy(B[2]);
    bal.matrixWorldNeedsUpdate = huvud.matrixWorldNeedsUpdate = true;
    kl.uni.uArmar.value[0] = f.armar[0] || u.vamp ? 1 : 0; kl.uni.uArmar.value[1] = f.armar[1] || u.vamp ? 1 : 0;
    if (!u.vamp) stumpar.forEach((x, i) => { x.visible = !f.armar[i]; });
    skugga.position.y = golv - f.y + 0.012;
  }
  g.userData = { inre, huvud, bal, posera, mat: [{ uniforms: kl.uni }], typ, v: f.id % 4, skala: s };
  return g;
}

// Vampyrens kappa: ett böjt tygstycke bakom ryggen med fransig nederkant. Rött foder, svart utsida.
let kappGeo = null;
export function kappa(boss) {
  if (!kappGeo) {
    const p = [], q = [], i = [], U = 20, Vn = 10;
    for (let v = 0; v <= Vn; v++) for (let u = 0; u <= U; u++) {
      const a = (u / U - 0.5) * 2, k = v / Vn, r = 0.23 + 0.20 * k, vink = a * (1.45 - 0.35 * k);
      const tand = v === Vn ? Math.abs((u % 4) - 2) * 0.07 : 0;
      p.push(Math.sin(vink) * r * 1.15, 1.43 - k * 1.22 + tand, 0.03 - Math.cos(vink) * r * (0.75 + 0.5 * k) + Math.cos(a * 14) * 0.022 * k);
      q.push(a, k);
    }
    for (let v = 0; v < Vn; v++) for (let u = 0; u < U; u++) { const n = v * (U + 1) + u; i.push(n, n + U + 1, n + 1, n + 1, n + U + 1, n + U + 2); }
    kappGeo = new T.BufferGeometry();
    kappGeo.setAttribute("position", new T.BufferAttribute(new Float32Array(p), 3)); kappGeo.setAttribute("q", new T.BufferAttribute(new Float32Array(q), 2)); kappGeo.setIndex(i);
  }
  const uni = { uTid: { value: 0 }, uUt: { value: 0 }, uTak: TAK, uFoder: { value: V3(boss ? [0.72, 0.03, 0.14] : [0.45, 0.02, 0.10]) } };
  const m = new T.Mesh(kappGeo, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: uni,
    vertexShader: `attribute vec2 q; uniform float uTid, uUt; varying vec2 vQ; varying float vY;
      void main(){ vQ = q; vec3 p = position; p.z -= sin(uTid * 3.0 + q.x * 5.0 + q.y * 3.0) * 0.05 * q.y + uUt * q.y * 0.18; p.x *= 1.0 + uUt * q.y * 0.9;
        vec4 w = modelMatrix * vec4(p, 1.0); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uFoder; uniform float uTak; varying vec2 vQ; varying float vY;
      void main(){ if (vY > uTak) discard; float veck = step(0.35, cos(vQ.x * 14.0)); float kant = step(0.93, abs(vQ.x));
        vec3 c = gl_FrontFacing ? uFoder * mix(0.45, 1.0, veck) : mix(vec3(0.045, 0.025, 0.06), vec3(0.10, 0.055, 0.13), veck);
        c = mix(c, vec3(0.75, 0.05, 0.12), kant * 0.8); gl_FragColor = vec4(c, 1.0); }` }));
  m.frustumCulled = false; m.userData.uni = uni; return m;
}
