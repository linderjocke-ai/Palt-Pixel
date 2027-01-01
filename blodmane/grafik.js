// Blodmåne – allt som syns: monster, vapen, sprickor, stänk och skyltar.
import * as T from "./three.min.js";
import { PILAR } from "./spel.js";

// Månljus: kall kant bakifrån, varmt sken framifrån. Inga riktiga lampor behövs.
const VS = `varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y;
  vN = mat3(modelMatrix) * normal; vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FS = `uniform vec3 uF, uTon; uniform float uBlink, uGlod, uTonA, uTak; varying vec3 vN; varying vec3 vV; varying float vY;
  void main(){ if (vY > uTak) discard; vec3 n = normalize(vN), v = normalize(vV), l = normalize(vec3(0.3, 0.9, 0.5));
    float d = max(dot(n, l), 0.0); vec3 c = uF * (vec3(0.15, 0.16, 0.24) + vec3(0.78, 0.70, 0.60) * d);
    c += vec3(0.20, 0.32, 0.66) * pow(1.0 - max(dot(n, v), 0.0), 2.8) * 0.4;
    c = mix(c, uTon, uTonA); c = mix(c, uF * 1.25, uGlod); c = mix(c, vec3(1.0, 0.85, 0.8), uBlink);
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }`;
// Det som är ovanför taket syns inte förrän det kommit ner genom hålet.
const TAK = { value: 99 };
export const material = (farg, glod = 0) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS,
  uniforms: { uF: { value: new T.Color(farg) }, uTon: { value: new T.Color("#000") }, uTonA: { value: 0 }, uBlink: { value: 0 }, uGlod: { value: glod }, uTak: TAK } });
const platt = (farg, opacity = 1, extra = {}) => new T.MeshBasicMaterial({ color: farg, transparent: opacity < 1 || extra.blending !== undefined, opacity, depthWrite: opacity >= 1, ...extra });

export const GEO = {
  klot: new T.SphereGeometry(1, 16, 12), lada: new T.BoxGeometry(1, 1, 1), kon: new T.ConeGeometry(1, 1, 10),
  cyl: new T.CylinderGeometry(1, 1, 1, 12), avsmal: new T.CylinderGeometry(0.72, 1, 1, 10), ring: new T.TorusGeometry(1, 0.08, 8, 28),
  platta: new T.PlaneGeometry(1, 1), cirkel: new T.CircleGeometry(1, 20), kristall: new T.IcosahedronGeometry(1, 0), okta: new T.OctahedronGeometry(1, 0),
};
export function del(grupp, geo, mat, sx, sy, sz, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new T.Mesh(typeof geo === "string" ? GEO[geo] : geo, mat);
  m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); grupp.add(m); return m;
}
const grupp = (far, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); far.add(g); return g; };
const M = {
  oga: material("#ffd23a", 1), rodoga: material("#ff2a2a", 1), svart: material("#08060a"), ben: material("#cfc6a8"), tand: material("#f3ecd8", 0.4),
  kott: material("#7a1018"), byxor: material("#2b3038"), sko: material("#15100e"), har: material("#14090f"),
  trä: material("#6b4426"), metall: material("#9aa3ad"), morkmetall: material("#3a3f4a"), guld: material("#c9a227"), läder: material("#3d2418"),
  glas: material("#6fb8a8", 0.35), vax: material("#e8dfc4", 0.3), skärm: material("#1c1f27"), grön: material("#2f6b3a"), lampskärm: material("#d8b878", 0.5),
};

// ---------- Monstren ----------
const HUD_FARG = ["#7f9a63", "#8b9a78", "#6f8a70", "#9aa06a"], TROJA = ["#5b3a3a", "#39485c", "#55503a", "#46334f"];

function zombie(f) {
  const g = new T.Group(), s = f.hojd / 1.35, bred = f.typ === "bjasse" ? 1.55 : f.typ === "springare" ? 0.85 : 1;
  const v = f.id % 4;
  const hud = material(f.typ === "springare" ? "#a7b39a" : f.typ === "bjasse" ? "#5f7350" : HUD_FARG[v]);
  const troja = material(f.typ === "bjasse" ? "#3f3428" : TROJA[v]);
  const inre = grupp(g); inre.scale.setScalar(s);
  const ben = [-1, 1].map(sida => {
    const b = grupp(inre, sida * 0.1 * bred, 0.62, 0);
    del(b, "avsmal", M.byxor, 0.075 * bred, 0.58, 0.075 * bred, 0, -0.29, 0, Math.PI);
    del(b, "lada", M.sko, 0.11 * bred, 0.07, 0.19, 0, -0.58, 0.04);
    return b;
  });
  const bal = grupp(inre, 0, 0.62, 0); bal.rotation.x = 0.18;
  del(bal, "avsmal", troja, 0.17 * bred, 0.46, 0.12 * bred, 0, 0.24, 0, Math.PI);
  del(bal, "klot", troja, 0.2 * bred, 0.13, 0.13 * bred, 0, 0.44, 0);
  del(bal, "klot", M.kott, 0.055, 0.08, 0.03, 0.06 * bred, 0.22, 0.115 * bred);
  for (let i = 0; i < 3; i++) del(bal, "lada", M.ben, 0.09, 0.012, 0.012, 0.06 * bred, 0.19 + i * 0.035, 0.14 * bred, 0, 0, 0.15);
  const huvud = grupp(bal, 0, 0.6, 0.06);
  del(huvud, "klot", hud, 0.115, 0.13, 0.115, 0, 0.04, 0);
  del(huvud, "lada", hud, 0.13, 0.05, 0.1, 0, -0.075, 0.04, 0.3);
  del(huvud, "lada", M.svart, 0.09, 0.035, 0.02, 0, -0.045, 0.108);
  for (let i = -2; i <= 2; i++) if ((i + v) % 3) del(huvud, "lada", M.tand, 0.012, 0.022, 0.012, i * 0.018, -0.032, 0.116);
  for (const sida of [-1, 1]) {
    del(huvud, "klot", M.svart, 0.034, 0.028, 0.02, sida * 0.046, 0.045, 0.1);
    del(huvud, "klot", v === 3 && sida < 0 ? M.svart : M.oga, 0.015, 0.015, 0.015, sida * 0.046, 0.045, 0.116);
  }
  if (v !== 1) for (let i = 0; i < 7; i++) del(huvud, "kon", M.har, 0.025, 0.08, 0.025, Math.sin(i * 2.4) * 0.07, 0.15 + (i % 2) * 0.01, Math.cos(i * 1.7) * 0.06 - 0.02, Math.cos(i) * 0.6, 0, Math.sin(i * 3) * 0.6);
  const armar = [-1, 1].map(sida => {
    const a = grupp(bal, sida * (bred > 1 ? 0.3 : 0.2), 0.4, 0.02);
    const hel = grupp(a);
    del(hel, "cyl", troja, 0.05 * bred, 0.2, 0.05 * bred, 0, 0, 0.1, Math.PI / 2);
    del(hel, "cyl", hud, 0.036 * bred, 0.24, 0.036 * bred, 0, -0.02, 0.3, Math.PI / 2);
    hand(hel, hud, 0, -0.03, 0.45, bred);
    const stump = grupp(a); del(stump, "klot", M.kott, 0.055 * bred, 0.055 * bred, 0.055 * bred); del(stump, "cyl", M.ben, 0.016, 0.07, 0.016, 0, 0, 0.05, Math.PI / 2); stump.visible = false;
    return { hel, stump };
  });
  g.userData = { inre, ben, bal, huvud, armar, mat: [hud, troja] };
  return g;
}
function hand(far, hud, x, y, z, s = 1) {
  del(far, "lada", hud, 0.06 * s, 0.03 * s, 0.06 * s, x, y, z);
  for (let i = -1.5; i <= 1.5; i++) del(far, "lada", hud, 0.012 * s, 0.014 * s, 0.07 * s, x + i * 0.015 * s, y - 0.008, z + 0.055 * s, 0.35);
}
function vampyr(f) {
  const g = new T.Group(), boss = f.typ === "greve", s = f.hojd / 1.48;
  const hud = material("#d9d3e0"), drakt = material(boss ? "#1d0f22" : "#17121f"), cape = material("#100a14"), foder = material(boss ? "#b80f2e" : "#7a0d24");
  const inre = grupp(g); inre.scale.setScalar(s);
  const bal = grupp(inre, 0, 0.7, 0);
  del(bal, "kon", cape, 0.34, 1.1, 0.2, 0, -0.1, -0.08);
  del(bal, "avsmal", drakt, 0.15, 0.55, 0.1, 0, 0.18, 0.02, Math.PI);
  del(bal, "klot", drakt, 0.2, 0.1, 0.11, 0, 0.44, 0);
  del(bal, "kon", M.tand, 0.05, 0.2, 0.02, 0, 0.32, 0.12, Math.PI);
  del(bal, "okta", M.rodoga, 0.025, 0.035, 0.015, 0, 0.4, 0.14);
  // Hög krage och vingar av tyg.
  for (const sida of [-1, 1]) del(bal, "kon", foder, 0.09, 0.3, 0.03, sida * 0.12, 0.57, -0.07, 0, 0, -sida * 0.5);
  const vingar = [-1, 1].map(sida => {
    const v = grupp(bal, sida * 0.17, 0.42, -0.08);
    del(v, "kon", cape, 0.16, 0.85, 0.025, sida * 0.14, -0.38, 0, 0, 0, sida * 0.33);
    del(v, "kon", foder, 0.11, 0.7, 0.012, sida * 0.14, -0.38, 0.026, 0, 0, sida * 0.33);
    return v;
  });
  const huvud = grupp(bal, 0, 0.64, 0.02);
  del(huvud, "klot", hud, 0.095, 0.125, 0.1);
  del(huvud, "kon", hud, 0.06, 0.08, 0.06, 0, -0.1, 0.02, Math.PI);
  del(huvud, "klot", M.har, 0.105, 0.08, 0.11, 0, 0.07, -0.02);
  del(huvud, "kon", M.har, 0.03, 0.07, 0.02, 0, 0.095, 0.085, Math.PI);
  for (const sida of [-1, 1]) {
    del(huvud, "klot", M.svart, 0.03, 0.018, 0.015, sida * 0.038, 0.02, 0.086);
    del(huvud, "klot", M.rodoga, 0.014, 0.01, 0.01, sida * 0.038, 0.02, 0.099);
    del(huvud, "lada", M.har, 0.05, 0.01, 0.015, sida * 0.04, 0.048, 0.095, 0, 0, sida * 0.35);
    del(huvud, "kon", M.tand, 0.009, 0.035, 0.009, sida * 0.022, -0.072, 0.09, Math.PI);
    del(huvud, "kon", hud, 0.022, 0.09, 0.012, sida * 0.1, 0.03, 0, 0, 0, -sida * 0.6);
  }
  del(huvud, "lada", M.kott, 0.06, 0.016, 0.01, 0, -0.052, 0.095);
  const armar = [-1, 1].map(sida => {
    const a = grupp(bal, sida * 0.2, 0.4, 0.04);
    del(a, "cyl", drakt, 0.035, 0.3, 0.035, sida * 0.03, -0.04, 0.13, Math.PI / 2.3);
    hand(a, hud, sida * 0.03, -0.1, 0.3);
    for (let i = -1; i <= 1; i++) del(a, "kon", M.svart, 0.006, 0.05, 0.006, sida * 0.03 + i * 0.018, -0.13, 0.4, Math.PI / 2);
    return a;
  });
  if (boss) { for (let i = -2; i <= 2; i++) del(huvud, "kon", M.guld, 0.018, 0.07 - Math.abs(i) * 0.01, 0.018, i * 0.038, 0.16, 0.01); del(huvud, "cyl", M.guld, 0.085, 0.02, 0.085, 0, 0.12, 0); }
  g.userData = { inre, bal, huvud, vingar, vArmar: armar, mat: [hud, drakt, cape, foder] };
  return g;
}
function fladder() {
  const g = new T.Group(), k = material("#24162e");
  del(g, "klot", k, 0.05, 0.065, 0.05);
  for (const sida of [-1, 1]) { del(g, "kon", k, 0.016, 0.05, 0.016, sida * 0.025, 0.07, 0); del(g, "klot", M.rodoga, 0.009, 0.009, 0.009, sida * 0.018, 0.02, 0.046); }
  const vingar = [-1, 1].map(sida => {
    const v = grupp(g, sida * 0.035, 0, 0);
    del(v, "kon", k, 0.055, 0.17, 0.006, sida * 0.075, 0, 0, 0, 0, -sida * 1.4);
    del(v, "kon", k, 0.04, 0.1, 0.006, sida * 0.06, -0.035, 0, 0, 0, -sida * 2.3);
    return v;
  });
  g.userData = { vingar, mat: [k] };
  return g;
}

// ---------- Vapen och saker ----------
export function byggVapen(namn) {
  const g = new T.Group();
  if (namn === "pistol") {
    del(g, "lada", M.morkmetall, 0.032, 0.04, 0.17, 0, 0.01, -0.05); del(g, "lada", M.läder, 0.03, 0.09, 0.04, 0, -0.04, 0.02, 0.25);
    del(g, "cyl", M.metall, 0.011, 0.06, 0.011, 0, 0.017, -0.15, Math.PI / 2);
  } else if (namn === "hagel") {
    for (const s of [-1, 1]) del(g, "cyl", M.morkmetall, 0.017, 0.42, 0.017, s * 0.018, 0.015, -0.2, Math.PI / 2);
    del(g, "lada", M.trä, 0.055, 0.05, 0.16, 0, -0.015, -0.1); del(g, "lada", M.trä, 0.045, 0.07, 0.18, 0, -0.035, 0.08, 0.25);
  } else if (namn === "svard") {
    del(g, "cyl", M.läder, 0.017, 0.13, 0.017, 0, 0, 0.02, Math.PI / 2); del(g, "lada", M.guld, 0.16, 0.025, 0.028, 0, 0, -0.055);
    del(g, "lada", M.metall, 0.048, 0.009, 0.66, 0, 0, -0.4); del(g, "kon", M.metall, 0.034, 0.1, 0.0065, 0, 0, -0.78, -Math.PI / 2, 0.78);
    del(g, "lada", M.morkmetall, 0.008, 0.012, 0.55, 0, 0, -0.38); del(g, "klot", M.guld, 0.024, 0.024, 0.024, 0, 0, 0.1);
  } else if (namn === "laser") {
    del(g, "cyl", M.metall, 0.019, 0.17, 0.019, 0, 0, 0.01, Math.PI / 2); del(g, "cyl", M.morkmetall, 0.023, 0.04, 0.023, 0, 0, -0.07, Math.PI / 2);
    del(g, "cyl", platt("#eaffff"), 0.009, 0.84, 0.009, 0, 0, -0.51, Math.PI / 2);
    for (const [r, a] of [[0.019, 0.55], [0.034, 0.2]]) del(g, "cyl", platt("#26d9ff", a, { blending: T.AdditiveBlending }), r, 0.86, r, 0, 0, -0.52, Math.PI / 2);
  } else if (namn === "bage") {
    for (const s of [-1, 1]) {
      del(g, "cyl", M.trä, 0.012, 0.25, 0.012, 0, s * 0.12, -0.01, s * 0.18);
      del(g, "cyl", M.trä, 0.009, 0.17, 0.009, 0, s * 0.31, 0.04, s * 0.62);
    }
    del(g, "cyl", M.läder, 0.017, 0.09, 0.017);
  } else if (namn === "stjarna") {
    stjarna(g, 0.05, 0, 0, -0.06);
  } else if (namn === "bomb") {
    bomb(g, 0, 0, -0.04);
  }
  return g;
}
function stjarna(g, r, x = 0, y = 0, z = 0) {
  const s = grupp(g, x, y, z);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; del(s, "kon", M.metall, r * 0.34, r, r * 0.07, Math.sin(a) * r * 0.55, Math.cos(a) * r * 0.55, 0, 0, 0, -a); }
  del(s, "ring", M.morkmetall, r * 0.24, r * 0.24, r * 0.24);
  return s;
}
function bomb(g, x = 0, y = 0, z = 0) {
  del(g, "klot", M.morkmetall, 0.048, 0.048, 0.048, x, y, z); del(g, "cyl", M.metall, 0.015, 0.025, 0.015, x, y + 0.055, z);
  del(g, "klot", material("#ffb020", 1), 0.011, 0.011, 0.011, x, y + 0.08, z); del(g, "ring", M.kott, 0.05, 0.05, 0.05, x, y, z, Math.PI / 2);
}
export function byggSak(sort, hudfarg) {
  const g = new T.Group();
  if (sort === "flaska") { del(g, "cyl", M.grön, 0.032, 0.13, 0.032); del(g, "avsmal", M.grön, 0.032, 0.035, 0.032, 0, 0.082, 0); del(g, "cyl", M.grön, 0.012, 0.055, 0.012, 0, 0.125, 0); }
  else if (sort === "glas") { del(g, "avsmal", M.glas, 0.034, 0.1, 0.034, 0, 0, 0, Math.PI); del(g, "ring", M.glas, 0.034, 0.034, 0.034, 0, 0.05, 0, Math.PI / 2); }
  else if (sort === "ljusstake") { del(g, "cyl", M.guld, 0.038, 0.012, 0.038, 0, -0.065, 0); del(g, "cyl", M.guld, 0.012, 0.11, 0.012); del(g, "cyl", M.vax, 0.011, 0.07, 0.011, 0, 0.09, 0); del(g, "kon", material("#ffb74a", 1), 0.01, 0.035, 0.01, 0, 0.142, 0); }
  else if (sort === "lampa") { del(g, "cyl", M.morkmetall, 0.04, 0.015, 0.04, 0, -0.07, 0); del(g, "cyl", M.morkmetall, 0.008, 0.1, 0.008, 0, -0.015, 0); del(g, "avsmal", M.lampskärm, 0.07, 0.08, 0.07, 0, 0.065, 0); }
  else if (sort === "dosa") { del(g, "lada", M.skärm, 0.048, 0.022, 0.17); for (let i = 0; i < 5; i++) del(g, "lada", i ? M.metall : M.kott, 0.012, 0.006, 0.012, (i % 2 ? 1 : -1) * 0.01, 0.014, -0.06 + i * 0.025); }
  else if (sort === "vas") { del(g, "klot", material("#3b6aa0"), 0.052, 0.062, 0.052); del(g, "cyl", material("#3b6aa0"), 0.022, 0.06, 0.022, 0, 0.075, 0); }
  else if (sort === "bok") { del(g, "lada", material("#8a2f3a"), 0.13, 0.04, 0.18); del(g, "lada", M.vax, 0.12, 0.028, 0.172, 0.008, 0, 0); }
  else if (sort === "arm") {
    // En avsliten arm. Samma arm blir värre för varje slag.
    const hud = material(hudfarg || "#7f9a63");
    del(g, "cyl", M.kott, 0.046, 0.03, 0.046, 0, 0, 0.05, Math.PI / 2); del(g, "cyl", M.ben, 0.014, 0.08, 0.014, 0, 0, 0.08, Math.PI / 2);
    del(g, "cyl", hud, 0.044, 0.22, 0.044, 0, 0, -0.07, Math.PI / 2); del(g, "cyl", hud, 0.034, 0.22, 0.034, 0, -0.01, -0.28, Math.PI / 2);
    hand(g, hud, 0, -0.01, -0.42, 1.15); g.children.slice(-5).forEach(m => { m.position.z = -0.84 - m.position.z; });
    g.userData.mos = [];
    for (let i = 0; i < 18; i++) { const m = del(g, "kristall", M.kott, 0.028, 0.028, 0.028, Math.sin(i * 7) * 0.035, Math.cos(i * 11) * 0.035, -0.06 - (i % 9) * 0.042, i, i * 2); m.visible = false; g.userData.mos.push(m); }
  }
  return g;
}
function byggPil(pil) {
  const g = new T.Group(), c = PILAR[pil].farg;
  del(g, "cyl", M.trä, 0.005, 0.52, 0.005, 0, 0, 0, Math.PI / 2);
  del(g, pil === "bomb" ? "klot" : "okta", material(c, pil === "tra" ? 0 : 0.8), pil === "bomb" ? 0.028 : 0.016, pil === "bomb" ? 0.028 : 0.016, pil === "bomb" ? 0.028 : 0.035, 0, 0, -0.27);
  for (let i = 0; i < 3; i++) { const a = i * 2.09; del(g, "lada", material(c, 0.4), 0.003, 0.022, 0.07, Math.sin(a) * 0.012, Math.cos(a) * 0.012, 0.22, 0, 0, -a); }
  return g;
}

// ---------- Skyltar ----------
export class Skylt {
  constructor(px, py, bredd, ordning = 20) {
    this.c = document.createElement("canvas"); this.c.width = px; this.c.height = py; this.x = this.c.getContext("2d");
    this.t = new T.CanvasTexture(this.c); this.t.colorSpace = T.SRGBColorSpace; this.t.generateMipmaps = false; this.t.minFilter = T.LinearFilter;
    this.b = bredd; this.h = bredd * py / px;
    this.mesh = new T.Mesh(new T.PlaneGeometry(bredd, this.h), new T.MeshBasicMaterial({ map: this.t, transparent: true, depthTest: false, depthWrite: false }));
    this.mesh.renderOrder = ordning; this.mesh.visible = false; this.nyckel = null;
  }
  rita(nyckel, fn) {
    if (nyckel === this.nyckel) return;
    this.nyckel = nyckel; this.x.clearRect(0, 0, this.c.width, this.c.height); fn(this.x, this.c.width, this.c.height); this.t.needsUpdate = true;
  }
}

// Taggig, mörk reva med glödande sprickor – ritas en gång och klistras på vägg eller tak.
let sprickbild = null;
function sprickTextur() {
  if (sprickbild) return sprickbild;
  const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d"), m = 256;
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  x.lineCap = "round";
  for (let i = 0; i < 11; i++) {
    let a = i / 11 * 6.28 + r() * 0.4, px = m + Math.cos(a) * 120, py = m + Math.sin(a) * 140, w = 11;
    for (let k = 0; k < 5; k++) {
      a += (r() - 0.5) * 1.1; const nx = px + Math.cos(a) * 28, ny = py + Math.sin(a) * 28;
      x.strokeStyle = "rgba(255,40,40,.55)"; x.lineWidth = w + 7; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke();
      x.strokeStyle = "#07040a"; x.lineWidth = w; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke();
      px = nx; py = ny; w *= 0.68;
    }
  }
  x.beginPath();
  for (let i = 0; i < 28; i++) { const a = i / 28 * 6.28, q = i % 2 ? 118 + r() * 40 : 172 + r() * 34; x.lineTo(m + Math.cos(a) * q * 0.86, m + Math.sin(a) * q); }
  x.closePath();
  const g = x.createRadialGradient(m, m, 10, m, m, 200); g.addColorStop(0, "#000"); g.addColorStop(0.65, "#100208"); g.addColorStop(1, "#5c0710");
  x.fillStyle = g; x.fill(); x.lineWidth = 5; x.strokeStyle = "#ff3a2a"; x.stroke();
  sprickbild = new T.CanvasTexture(c); sprickbild.colorSpace = T.SRGBColorSpace;
  return sprickbild;
}
// Dörröppning och fönster: kallt töcken och månljus.
const portMat = (fonster) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide,
  uniforms: { uT: { value: 0 }, uA: { value: 0 }, uF: { value: fonster ? 1 : 0 } },
  vertexShader: "varying vec2 vU; void main(){ vU = position.xy + 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `varying vec2 vU; uniform float uT, uA, uF;
    void main(){ vec2 q = vU - 0.5; float kant = smoothstep(0.40, 0.5, max(abs(q.x), abs(q.y)));
      float t = 0.5 + 0.5 * sin(vU.y * 9.0 - uT * 2.0 + sin(vU.x * 11.0 + uT) * 2.0) * sin(vU.x * 7.0 + uT * 1.3);
      vec3 c = mix(vec3(0.01, 0.01, 0.025), mix(vec3(0.07, 0.10, 0.17), vec3(0.20, 0.28, 0.50), uF), t * (1.0 - vU.y * 0.5));
      c += vec3(0.55, 0.05, 0.08) * kant;
      if (uF > 0.5) { float d = length((vU - vec2(0.68, 0.72)) * vec2(1.0, 1.1)); c = mix(c, vec3(0.9, 0.15, 0.12), smoothstep(0.12, 0.10, d)); }
      gl_FragColor = vec4(c, uA * 0.93);
      #include <colorspace_fragment>
    }` });

const MAXP = 900;
export class Grafik {
  constructor(scen) {
    this.scen = scen; this.rot = new T.Group(); scen.add(this.rot);
    this.monster = new Map(); this.ingangar = new Map(); this.skott = new Map(); this.saker = new Map();
    // Husets väggar och möbler, osynliga men skymmer det som är bakom.
    this.skymning = new T.Group(); scen.add(this.skymning);
    this.skymMat = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide });
    // Partiklar
    const g = new T.BufferGeometry();
    this.pp = new Float32Array(MAXP * 3); this.pf = new Float32Array(MAXP * 4); this.ps = new Float32Array(MAXP);
    for (const [n, a, k] of [["position", this.pp, 3], ["farg", this.pf, 4], ["storlek", this.ps, 1]]) g.setAttribute(n, new T.BufferAttribute(a, k).setUsage(T.DynamicDrawUsage));
    this.pmesh = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false,
      vertexShader: "attribute vec4 farg; attribute float storlek; varying vec4 vF; void main(){ vF = farg; vec4 m = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = clamp(storlek * 900.0 / -m.z, 1.5, 80.0); }",
      fragmentShader: "varying vec4 vF; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(vF.rgb, vF.a * smoothstep(0.5, 0.3, d));\n#include <colorspace_fragment>\n}" }));
    this.pmesh.frustumCulled = false; this.pmesh.renderOrder = 5; this.rot.add(this.pmesh);
    this.partiklar = []; this.flackar = []; this.linjer = []; this.bitar = []; this.bollar = [];
    this.tid = 0; this.golv = 0;
  }
  sattHus(hus) {
    this.golv = hus.golv; TAK.value = hus.tak + 0.03;
    for (const m of [...this.skymning.children]) { this.skymning.remove(m); m.geometry.dispose?.(); }
    const lagg = (geo, sx, sy, sz, x, y, z, yaw) => { const m = new T.Mesh(geo, this.skymMat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.rotation.y = yaw; m.renderOrder = -5; this.skymning.add(m); };
    for (const m of hus.mobler) if (!m.latsas) lagg(GEO.lada, Math.max(0.02, m.hx * 2 - 0.04), Math.max(0.02, m.topp - hus.golv - 0.04), Math.max(0.02, m.hz * 2 - 0.04), m.x, (m.topp + hus.golv) / 2 - 0.02, m.z, -m.yaw);
    else {
      // Låtsasbord i det påhittade rummet.
      const b = new T.Group(); b.position.set(m.x, hus.golv, m.z); b.rotation.y = -m.yaw; this.skymning.add(b);
      del(b, "lada", M.trä, m.hx * 2, 0.04, m.hz * 2, 0, m.topp - hus.golv - 0.02, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) del(b, "lada", M.läder, 0.04, m.topp - hus.golv - 0.04, 0.04, sx * (m.hx - 0.04), (m.topp - hus.golv) / 2 - 0.02, sz * (m.hz - 0.04));
    }
    // Väggarna, med hål för dörrar och fönster.
    for (const v of hus.skannat ? hus.vaggar : []) {
      const tx = (v.b.x - v.a.x) / v.langd, tz = (v.b.z - v.a.z) / v.langd, yaw = Math.atan2(v.n.x, v.n.z);
      const hal = hus.oppningar.map(o => {
        const u = (o.c.x - v.a.x) * tx + (o.c.z - v.a.z) * tz, ut = (o.c.x - v.a.x) * v.n.x + (o.c.z - v.a.z) * v.n.z;
        return Math.abs(ut) < 0.5 && u > -o.b / 2 && u < v.langd + o.b / 2 ? [u - o.b / 2, u + o.b / 2, o.y0, o.y0 + o.h] : null;
      }).filter(Boolean);
      const snitt = [...new Set([0, v.langd, ...hal.flatMap(h => [h[0], h[1]])].map(u => Math.max(0, Math.min(v.langd, u))))].sort((a, b) => a - b);
      for (let i = 0; i < snitt.length - 1; i++) {
        const u0 = snitt[i], u1 = snitt[i + 1], um = (u0 + u1) / 2; if (u1 - u0 < 0.02) continue;
        let y = v.y0;
        const bit = (a, b) => { if (b - a > 0.02) lagg(GEO.platta, u1 - u0, b - a, 1, v.a.x + tx * um - v.n.x * 0.02, (a + b) / 2, v.a.z + tz * um - v.n.z * 0.02, yaw); };
        for (const h of hal.filter(h => um > h[0] && um < h[1]).sort((a, b) => a[2] - b[2])) { bit(y, h[2]); y = Math.max(y, h[3]); }
        bit(y, v.y1);
      }
    }
  }

  // ---------- Effekter ----------
  puff(p, farg, antal, { kraft = 1, liv = 0.8, storlek = 0.015, tyngd = 3, upp = 0 } = {}) {
    const c = new T.Color(farg);
    for (let i = 0; i < antal; i++) {
      if (this.partiklar.length >= MAXP) this.partiklar.shift();
      const a = Math.random() * 6.28, b = Math.acos(Math.random() * 2 - 1), s = kraft * (0.2 + Math.random() * 0.8);
      this.partiklar.push({ x: p.x, y: p.y, z: p.z, vx: Math.sin(b) * Math.cos(a) * s, vy: Math.cos(b) * s + upp, vz: Math.sin(b) * Math.sin(a) * s, l: 1,
        d: (0.7 + Math.random() * 0.7) / liv, c, s: storlek * (0.5 + Math.random()), t: tyngd });
    }
  }
  flack(x, z, farg, r) {
    const m = new T.Mesh(GEO.cirkel, new T.MeshBasicMaterial({ color: farg, transparent: true, opacity: 0.75, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.rotation.z = Math.random() * 6; m.scale.set(r * (0.7 + Math.random()), r * (0.5 + Math.random() * 0.6), 1);
    m.position.set(x, this.golv + 0.005 + Math.random() * 0.004, z); m.userData.t = 0; this.rot.add(m); this.flackar.push(m);
    if (this.flackar.length > 45) { const g = this.flackar.shift(); this.rot.remove(g); g.material.dispose(); }
  }
  linje(a, b, farg, tjock = 0.004, liv = 0.07) {
    const m = new T.Mesh(GEO.lada, new T.MeshBasicMaterial({ color: farg, transparent: true, depthWrite: false }));
    const av = new T.Vector3(b.x - a.x, b.y - a.y, b.z - a.z);
    m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); m.scale.set(tjock, tjock, av.length()); m.lookAt(b.x, b.y, b.z);
    m.userData = { t: 0, liv }; this.rot.add(m); this.linjer.push(m);
  }
  blixt(a, b) {
    let p = a;
    for (let i = 1; i <= 7; i++) {
      const k = i / 7, j = i < 7 ? 0.14 : 0;
      const q = { x: a.x + (b.x - a.x) * k + (Math.random() - 0.5) * j, y: a.y + (b.y - a.y) * k + (Math.random() - 0.5) * j, z: a.z + (b.z - a.z) * k + (Math.random() - 0.5) * j };
      this.linje(p, q, "#d9c4ff", 0.012, 0.28); this.linje(p, q, "#ffffff", 0.004, 0.28); p = q;
    }
    this.puff(b, "#c6a4ff", 14, { kraft: 0.8, liv: 0.4, tyngd: 0 });
  }
  // Delar som flyger iväg: huvuden, armar, skärvor.
  bit(mesh, p, v, liv = 4) {
    mesh.position.set(p.x, p.y, p.z); this.rot.add(mesh);
    this.bitar.push({ m: mesh, v: { ...v }, snurr: { x: (Math.random() - 0.5) * 12, y: (Math.random() - 0.5) * 12, z: (Math.random() - 0.5) * 12 }, t: liv });
    if (this.bitar.length > 60) this.rot.remove(this.bitar.shift().m);
  }
  skarvor(p, farg, antal, storlek = 0.025) {
    const mat = new T.MeshBasicMaterial({ color: farg, transparent: true, opacity: 0.85, side: T.DoubleSide });
    for (let i = 0; i < antal; i++) {
      const m = new T.Mesh(GEO.okta, mat); m.scale.set(storlek * (0.4 + Math.random()), storlek * (0.4 + Math.random()), storlek * 0.2);
      this.bit(m, p, { x: (Math.random() - 0.5) * 2.4, y: Math.random() * 2, z: (Math.random() - 0.5) * 2.4 }, 1.6 + Math.random());
    }
  }
  huvudFlyger(f, pos) {
    const g = this.monster.get(f.id)?.userData.huvud; if (!g) return;
    const kopia = g.clone(); kopia.scale.multiplyScalar(f.hojd / 1.35);
    this.bit(kopia, pos, { x: (Math.random() - 0.5) * 1.5, y: 2 + Math.random(), z: (Math.random() - 0.5) * 1.5 }, 5);
  }
  smallBoll(pos, radie, farg = "#ffb13a") {
    const m = new T.Mesh(GEO.klot, new T.MeshBasicMaterial({ color: farg, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    m.position.set(pos.x, pos.y, pos.z); m.userData = { t: 0, radie }; this.rot.add(m); this.bollar.push(m);
    this.puff(pos, "#ffd21f", 60, { kraft: radie * 2.5, storlek: 0.02 }); this.puff(pos, "#ff4a1a", 45, { kraft: radie * 1.6, storlek: 0.035, tyngd: 1 });
    this.puff(pos, "#2a2430", 30, { kraft: radie * 0.8, storlek: 0.07, tyngd: -0.5, liv: 1.6 });
  }

  // ---------- Bild för bild ----------
  byggIngang(s) {
    const g = new T.Group();
    if (s.typ === "spricka" || s.typ === "tak") {
      const m = new T.Mesh(GEO.platta, new T.MeshBasicMaterial({ map: sprickTextur(), transparent: true, depthWrite: false, side: T.DoubleSide }));
      g.add(m); g.userData.m = m;
    } else {
      const m = new T.Mesh(GEO.platta, portMat(s.typ === "fonster")); m.scale.set(s.b, s.h, 1); g.add(m); g.userData.m = m;
    }
    if (s.typ === "tak") { g.position.set(s.yta.x, s.yta.y - 0.02, s.yta.z); g.rotation.x = Math.PI / 2; }
    else { g.position.set(s.yta.x + s.n.x * 0.015, s.yta.y, s.yta.z + s.n.z * 0.015); g.rotation.y = Math.atan2(s.n.x, s.n.z); }
    g.children.forEach(m => { m.renderOrder = 1; });
    this.rot.add(g); return g;
  }
  synk(karta, lista, bygg, fn) {
    const kvar = new Set();
    for (const o of lista) {
      let m = karta.get(o.id);
      if (!m) { m = bygg(o); this.rot.add(m); karta.set(o.id, m); }
      kvar.add(o.id); fn(m, o);
    }
    for (const [id, m] of karta) if (!kvar.has(id)) { this.rot.remove(m); karta.delete(id); }
  }
  rita(spel, dt) {
    this.tid += dt; const t = this.tid;
    const S = spel || { fiender: [], ingangar: [], skott: [], saker: [] };
    this.synk(this.ingangar, S.ingangar, s => this.byggIngang(s), (g, s) => {
      const a = Math.min(1, s.t * 1.6, (4 - s.t) * 1.2), m = g.userData.m;
      if (s.typ === "spricka" || s.typ === "tak") { const k = Math.min(1, s.t * 1.1); m.scale.set(s.b * 1.5 * (0.25 + 0.75 * k), s.h * 1.25 * (0.25 + 0.75 * k), 1); m.material.opacity = Math.max(0, a); if (s.t < 1 && Math.random() < dt * 25) this.puff(s.yta, "#b8ab9a", 2, { kraft: 0.4, storlek: 0.012 }); }
      else { m.material.uniforms.uT.value = t; m.material.uniforms.uA.value = Math.max(0, a); }
    });
    this.synk(this.monster, S.fiender, f => /vampyr|greve/.test(f.typ) ? vampyr(f) : f.typ === "fladder" ? fladder() : zombie(f), (g, f) => this.rorMonster(g, f, spel, dt));
    this.synk(this.skott, S.skott, s => s.sort === "pil" ? byggPil(s.pil) : s.sort === "stjarna" ? stjarna(new T.Group(), 0.06).parent : s.sort === "bomb" ? byggVapen("bomb") : byggSak(s.sak), (g, s) => {
      g.position.set(s.x, s.y, s.z);
      if (s.sort === "pil") {
        g.lookAt(s.x - s.v.x, s.y - s.v.y, s.z - s.v.z);
        if (s.pil !== "tra" && Math.random() < dt * 60) this.puff(s, PILAR[s.pil].farg, 1, { kraft: 0.15, liv: 0.35, tyngd: s.pil === "eld" ? -2 : 0 });
      } else if (s.sort === "stjarna") { g.lookAt(s.x + s.v.z, s.y, s.z - s.v.x); g.children[0].rotation.z += dt * 30; }
      else { g.rotation.x += dt * 8; g.rotation.z += dt * 5; if (s.sort === "bomb" && Math.random() < dt * 40) this.puff(s, "#ffb13a", 1, { kraft: 0.2, liv: 0.3 }); }
    });
    this.synk(this.saker, S.saker, s => byggSak(s.sort), (g, s) => {
      g.position.set(s.x, s.y, s.z);
      // Ett svagt glim visar vad som går att plocka upp.
      if (Math.random() < dt * 0.7) this.puff({ x: s.x, y: s.y + 0.08, z: s.z }, "#fff2b0", 1, { kraft: 0.05, liv: 1, storlek: 0.007, tyngd: -0.3 });
    });

    this.bollar = this.bollar.filter(m => {
      m.userData.t += dt * 3; const k = m.userData.t;
      if (k >= 1) { this.rot.remove(m); m.material.dispose(); return false; }
      m.scale.setScalar(m.userData.radie * (0.15 + 0.6 * Math.sqrt(k))); m.material.opacity = (1 - k) * 0.7; return true;
    });
    this.linjer = this.linjer.filter(m => {
      m.userData.t += dt; const k = 1 - m.userData.t / m.userData.liv;
      if (k <= 0) { this.rot.remove(m); m.material.dispose(); return false; }
      m.material.opacity = k; return true;
    });
    this.flackar = this.flackar.filter(m => {
      m.userData.t += dt; if (m.userData.t > 25) { m.material.opacity -= dt * 0.15; if (m.material.opacity <= 0) { this.rot.remove(m); m.material.dispose(); return false; } }
      return true;
    });
    this.bitar = this.bitar.filter(b => {
      b.t -= dt; if (b.t <= 0) { this.rot.remove(b.m); return false; }
      const golv = this.golv + 0.05;
      if (b.m.position.y > golv || b.v.y > 0) {
        b.v.y -= 6 * dt; b.m.position.x += b.v.x * dt; b.m.position.y = Math.max(golv, b.m.position.y + b.v.y * dt); b.m.position.z += b.v.z * dt;
        b.m.rotation.x += b.snurr.x * dt; b.m.rotation.y += b.snurr.y * dt; b.m.rotation.z += b.snurr.z * dt;
      }
      return true;
    });
    let n = 0;
    this.partiklar = this.partiklar.filter(p => (p.l -= dt * p.d) > 0);
    for (const p of this.partiklar) {
      const br = Math.exp(-dt * 2); p.vx *= br; p.vz *= br; p.vy = p.vy * br - p.t * dt;
      p.x += p.vx * dt; p.y = Math.max(this.golv + 0.01, p.y + p.vy * dt); p.z += p.vz * dt;
      this.pp.set([p.x, p.y, p.z], n * 3); this.pf.set([p.c.r, p.c.g, p.c.b, Math.min(1, p.l * 1.6)], n * 4); this.ps[n] = p.s; n++;
    }
    const geo = this.pmesh.geometry; geo.setDrawRange(0, n);
    for (const a of ["position", "farg", "storlek"]) geo.attributes[a].needsUpdate = true;
  }
  rorMonster(g, f, spel, dt) {
    const u = g.userData, t = f.t, dold = f.intag && f.intag.sort === "spricka" && f.intag.t < 0.08;
    g.visible = !dold;
    g.position.set(f.x, f.y, f.z); g.rotation.y = f.vand;
    for (const m of u.mat) {
      m.uniforms.uBlink.value = f.blink > 0 ? 0.7 : 0;
      m.uniforms.uTon.value.set(f.fryst > 0 ? "#9fdcff" : "#ff7a1a");
      m.uniforms.uTonA.value = f.fryst > 0 ? 0.7 : f.brinner > 0 ? 0.35 + 0.15 * Math.sin(this.tid * 20) : 0;
    }
    if (f.brinner > 0 && Math.random() < dt * 30) this.puff({ x: f.x + (Math.random() - 0.5) * 0.25, y: f.y + Math.random() * f.hojd, z: f.z + (Math.random() - 0.5) * 0.25 }, Math.random() < 0.5 ? "#ff8a1a" : "#ffd21f", 2, { kraft: 0.1, liv: 0.6, tyngd: -2.5, storlek: 0.025 });
    if (f.typ === "fladder") { u.vingar.forEach((v, i) => { v.rotation.z = Math.sin(t * 28) * 0.7 * (i ? 1 : -1); }); return; }
    const anfall = f.sla > 0 ? Math.min(1, f.sla / 0.8) : 0, vinglar = f.skakad > 0 ? Math.sin(this.tid * 40) * 0.12 : 0;
    if (u.ben) {
      const gang = f.sla > 0 || f.skakad > 0 || f.fryst > 0 ? 0 : t * (f.typ === "springare" ? 11 : f.typ === "bjasse" ? 3.5 : 5);
      u.ben[0].rotation.x = Math.sin(gang) * 0.5; u.ben[1].rotation.x = -Math.sin(gang) * 0.5;
      u.bal.rotation.set(0.18 + (f.typ === "springare" ? 0.25 : 0) - anfall * 0.25 + (f.skakad > 0 ? -0.3 : 0), vinglar, Math.sin(gang * 0.5) * 0.07);
      u.huvud.rotation.set(Math.sin(t * 2.3 + f.fas) * 0.1, Math.sin(t * 1.1 + f.fas) * 0.25, 0.18 * Math.sin(t * 0.9 + f.fas) + vinglar);
      u.armar.forEach((a, i) => {
        a.hel.visible = f.armar[i]; a.stump.visible = !f.armar[i];
        a.hel.rotation.x = Math.sin(t * 3 + i * 2) * 0.1 - anfall * 1.1 + (f.sla > 0.65 ? 1.5 : 0);
      });
    } else {
      u.bal.position.y = 0.7 + Math.sin(this.tid * 2.5 + f.fas) * 0.02;
      u.bal.rotation.set(0.12 + anfall * 0.3, vinglar, vinglar);
      u.vingar.forEach((v, i) => { v.rotation.z = (i ? 1 : -1) * (0.15 + Math.sin(this.tid * 3) * 0.1 + anfall * 1.2 + (f.intag ? 1 : 0)); });
      u.vArmar.forEach(a => { a.rotation.x = -anfall * 1.2 + (f.intag ? -0.3 : 0); });
    }
  }
  rensa() {
    for (const k of [this.monster, this.ingangar, this.skott, this.saker]) { for (const [, m] of k) this.rot.remove(m); k.clear(); }
    for (const b of this.bitar) this.rot.remove(b.m); for (const m of [...this.flackar, ...this.linjer, ...this.bollar]) this.rot.remove(m);
    this.bitar = []; this.flackar = []; this.linjer = []; this.bollar = []; this.partiklar = [];
  }
}
