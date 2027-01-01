// Ritar världen. Enkla former med egen skuggning, så att headsetet hinner med.
import * as T from "./three.min.js";
import { KRAFTER } from "./spel.js";

const VS = `varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix * vec4(position, 1.0);
  vN = mat3(modelMatrix) * normal; vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FS = `uniform vec3 uF; uniform float uBlink, uGlod; varying vec3 vN; varying vec3 vV;
  void main(){ vec3 n = normalize(vN), v = normalize(vV), l = normalize(vec3(0.4, 1.0, 0.5));
    float d = 0.5 + 0.5 * dot(n, l); vec3 c = uF * mix(vec3(0.32, 0.30, 0.52), vec3(1.15, 1.1, 1.05), d * d);
    c += (uF * 0.8 + 0.2) * pow(1.0 - max(dot(n, v), 0.0), 2.5) * 0.7 + pow(max(dot(n, normalize(l + v)), 0.0), 50.0) * 0.6;
    c = mix(c, uF * 1.2, uGlod); c = mix(c, vec3(1.0), uBlink); gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }`;
const material = (farg, glod = 0) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS,
  uniforms: { uF: { value: new T.Color(farg) }, uBlink: { value: 0 }, uGlod: { value: glod } } });

const GEO = {
  klot: new T.SphereGeometry(1, 20, 14), lada: new T.BoxGeometry(1, 1, 1), kon: new T.ConeGeometry(1, 1, 12),
  cyl: new T.CylinderGeometry(1, 1, 1, 14), ring: new T.TorusGeometry(1, 0.09, 8, 36), kristall: new T.IcosahedronGeometry(1, 0),
  diamant: new T.OctahedronGeometry(1, 0), platta: new T.PlaneGeometry(2, 2),
};
const MAT = {
  vit: material("#ffffff", 0.35), svart: material("#14101f"), gul: material("#ffd21f", 0.7), cyan: material("#37f0ff", 0.85),
  rosa: material("#ff3fa0", 0.85), gron: material("#8dff4a", 0.8), metall: material("#8b93b8"), mork: material("#34345a"),
};
function del(grupp, geo, mat, sx, sy, sz, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(GEO[geo], mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); grupp.add(m); return m;
}
// Ögon sitter på framsidan (+z), som vänds mot spelaren.
function oga(g, x, y, z, r) { del(g, "klot", MAT.vit, r, r, r, x, y, z); del(g, "klot", MAT.svart, r * 0.52, r * 0.52, r * 0.52, x, y, z + r * 0.72); }

// Varje fiende byggs med radien 1 och skalas sedan till rätt storlek.
const BYGG = {
  surr(g, kropp) {
    del(g, "klot", kropp, 0.8, 0.8, 0.8); oga(g, 0, 0.08, 0.64, 0.36);
    g.userData.vingar = [-1, 1].map(s => del(g, "klot", MAT.vit, 0.62, 0.06, 0.3, s * 1.0, 0.3, -0.1));
    for (const s of [-1, 1]) del(g, "kon", MAT.mork, 0.1, 0.5, 0.1, s * 0.35, 0.86, 0).rotation.z = -s * 0.5;
  },
  kryp(g, kropp) { del(g, "kristall", kropp, 1, 1, 1); oga(g, -0.34, 0.1, 0.74, 0.28); oga(g, 0.34, 0.1, 0.74, 0.28); },
  skytt(g, kropp) {
    del(g, "klot", kropp, 0.85, 0.62, 0.85); del(g, "klot", MAT.cyan, 0.48, 0.42, 0.48, 0, 0.42, 0);
    g.userData.snurr = del(g, "ring", MAT.metall, 1.12, 1.12, 1.4); g.userData.snurr.rotation.x = Math.PI / 2;
    oga(g, 0, -0.02, 0.76, 0.27);
    del(g, "cyl", MAT.mork, 0.16, 0.6, 0.16, 0, -0.5, 0.6).rotation.x = Math.PI / 2;
  },
  delare(g, kropp) {
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 1.57; del(g, "klot", kropp, 0.58, 0.58, 0.58, Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0); oga(g, Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.5, 0.22); }
    del(g, "klot", MAT.gron, 0.34, 0.34, 0.34, 0, 0, 0.3);
  },
  klump(g, kropp) {
    del(g, "lada", kropp, 1.35, 1.2, 1.1); for (const s of [-1, 1]) { del(g, "klot", MAT.metall, 0.42, 0.42, 0.42, s * 0.85, 0.35, 0); del(g, "lada", MAT.mork, 0.36, 0.75, 0.4, s * 0.9, -0.3, 0.15); }
    oga(g, -0.3, 0.2, 0.52, 0.2); oga(g, 0.3, 0.2, 0.52, 0.2); del(g, "lada", MAT.svart, 0.8, 0.16, 0.1, 0, -0.27, 0.56);
    for (const s of [-1, 1]) del(g, "lada", MAT.svart, 0.46, 0.1, 0.12, s * 0.3, 0.46, 0.66).rotation.z = s * 0.35;
  },
  blink(g, kropp) {
    del(g, "diamant", kropp, 0.85, 1.25, 0.85); oga(g, 0, 0.05, 0.58, 0.3);
    g.userData.snurr = del(g, "ring", MAT.cyan, 1.1, 1.1, 0.8); g.userData.snurr.rotation.x = 1.2;
  },
  boss(g, kropp) {
    del(g, "klot", kropp, 0.95, 0.85, 0.9);
    oga(g, 0, 0.12, 0.74, 0.34); oga(g, -0.52, 0.28, 0.66, 0.17); oga(g, 0.52, 0.28, 0.66, 0.17);
    del(g, "lada", MAT.svart, 0.85, 0.2, 0.2, 0, -0.4, 0.74); for (let i = -3; i <= 3; i++) del(g, "kon", MAT.vit, 0.055, 0.17, 0.055, i * 0.12, -0.35, 0.86).rotation.x = Math.PI;
    for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.42; del(g, "kon", MAT.gul, 0.14, 0.55, 0.14, Math.sin(a) * 0.85, Math.cos(a) * 0.92, 0).rotation.z = -a; }
    g.userData.snurr = del(g, "ring", MAT.metall, 1.28, 1.28, 1.2); g.userData.snurr.rotation.x = 1.4;
  },
};
const FARG = { surr: "#ff4d6d", kryp: "#ff9d3a", skytt: "#7b5cff", delare: "#27c98b", klump: "#5a78b8", blink: "#ff5ae0", boss: "#b02a6b" };

// En skylt i rummet, ritad på en canvas.
export class Skylt {
  constructor(px, py, bredd) {
    this.c = document.createElement("canvas"); this.c.width = px; this.c.height = py; this.x = this.c.getContext("2d");
    this.t = new T.CanvasTexture(this.c); this.t.colorSpace = T.SRGBColorSpace; this.t.generateMipmaps = false; this.t.minFilter = T.LinearFilter;
    this.b = bredd; this.h = bredd * py / px;
    this.mesh = new T.Mesh(new T.PlaneGeometry(bredd, this.h), new T.MeshBasicMaterial({ map: this.t, transparent: true, depthTest: false, depthWrite: false }));
    this.mesh.renderOrder = 20; this.mesh.visible = false; this.nyckel = null;
  }
  rita(nyckel, fn) {
    if (nyckel === this.nyckel) return;
    this.nyckel = nyckel; this.x.clearRect(0, 0, this.c.width, this.c.height); fn(this.x, this.c.width, this.c.height); this.t.needsUpdate = true;
  }
}

const skuggMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false,
  vertexShader: "varying vec2 vU; void main(){ vU = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: "varying vec2 vU; void main(){ float d = max(0.0, 1.0 - length(vU)); gl_FragColor = vec4(0.03, 0.0, 0.08, d * 0.55); }" });
const skenMat = farg => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  uniforms: { uF: { value: new T.Color(farg) }, uA: { value: 1 } },
  vertexShader: "varying vec2 vU; uniform float uA; void main(){ vU = position.xy; vec4 m = modelViewMatrix * vec4(0.0,0.0,0.0,1.0); m.xy += position.xy * vec2(length(modelMatrix[0].xyz)); gl_Position = projectionMatrix * m; }",
  fragmentShader: "varying vec2 vU; uniform vec3 uF; uniform float uA; void main(){ float d = max(0.0, 1.0 - length(vU)); gl_FragColor = vec4(uF, d * d * uA);\n#include <colorspace_fragment>\n}" });

// Själva revan: en virvlande öppning i luften.
const revMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide,
  uniforms: { uT: { value: 0 }, uF: { value: new T.Color("#a84dff") } },
  vertexShader: "varying vec2 vU; void main(){ vU = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `varying vec2 vU; uniform float uT; uniform vec3 uF; void main(){ float r = length(vU); if (r > 1.0) discard;
    float a = atan(vU.y, vU.x); float v = sin(a * 5.0 + r * 11.0 - uT * 9.0) * 0.5 + 0.5;
    float kant = smoothstep(0.62, 0.86, r) * smoothstep(1.0, 0.86, r);
    vec3 c = mix(vec3(0.02, 0.0, 0.08), uF, v * r * r) + kant * vec3(0.9, 0.7, 1.0);
    gl_FragColor = vec4(c, smoothstep(1.0, 0.9, r));
    #include <colorspace_fragment>
  }` });

class Pool {
  constructor(foralder, skapa) { this.f = foralder; this.skapa = skapa; this.karta = new Map(); this.lediga = []; }
  uppdatera(lista, fn) {
    const kvar = new Set();
    for (const o of lista) {
      let m = this.karta.get(o.id);
      if (!m) { m = this.lediga.pop() || this.skapa(); this.f.add(m); m.visible = true; this.karta.set(o.id, m); }
      kvar.add(o.id); fn(m, o);
    }
    for (const [id, m] of this.karta) if (!kvar.has(id)) { m.visible = false; this.karta.delete(id); this.lediga.push(m); }
  }
}

const MAXGNIST = 700;

export class Grafik {
  constructor(scen) {
    this.rum = new T.Group(); scen.add(this.rum);
    this.fiender = new Map(); this.lager = {};
    this.skott = new Pool(this.rum, () => {
      const g = new T.Group(), k = del(g, "klot", MAT.cyan, 0.018, 0.018, 0.09); g.userData.k = k; return g;
    });
    this.klot = new Pool(this.rum, () => {
      const g = new T.Group(); del(g, "klot", MAT.rosa, 0.045, 0.045, 0.045);
      const s = new T.Mesh(GEO.platta, skenMat("#ff2f8f")); s.scale.setScalar(0.13); g.add(s); return g;
    });
    this.kastade = new Pool(this.rum, () => this.byggBomb());
    this.bubblor = new Pool(this.rum, () => this.byggBubbla());
    this.revor = new Pool(this.rum, () => { const m = new T.Mesh(GEO.platta, revMat()); m.renderOrder = 1; return m; });
    this.skuggor = new Pool(this.rum, () => { const m = new T.Mesh(GEO.platta, skuggMat()); m.rotation.x = -Math.PI / 2; m.renderOrder = 0; return m; });
    // Gnistor
    const g = new T.BufferGeometry();
    this.gp = new Float32Array(MAXGNIST * 3); this.gf = new Float32Array(MAXGNIST * 4);
    g.setAttribute("position", new T.BufferAttribute(this.gp, 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute("farg", new T.BufferAttribute(this.gf, 4).setUsage(T.DynamicDrawUsage));
    this.gmesh = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false,
      vertexShader: "attribute vec4 farg; varying vec4 vF; void main(){ vF = farg; vec4 m = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = clamp(26.0 / -m.z, 2.0, 28.0) * farg.a + 1.0; }",
      fragmentShader: "varying vec4 vF; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(vF.rgb, vF.a);\n#include <colorspace_fragment>\n}" }));
    this.gmesh.frustumCulled = false; this.rum.add(this.gmesh);
    this.gnistor = []; this.smallar = [];
    this.dronare = new T.Group(); del(this.dronare, "klot", MAT.gron, 0.035, 0.028, 0.035); del(this.dronare, "ring", MAT.metall, 0.055, 0.055, 0.055).rotation.x = Math.PI / 2; this.rum.add(this.dronare); this.dronare.visible = false;
    this.skold = new T.Mesh(GEO.klot, skenKula("#6a8bff")); this.skold.scale.setScalar(0.55); this.skold.visible = false; this.rum.add(this.skold);
    this.tid = 0;
  }
  byggBomb() {
    const g = new T.Group(); del(g, "klot", MAT.mork, 0.055, 0.055, 0.055); del(g, "ring", MAT.gul, 0.058, 0.058, 0.058);
    del(g, "cyl", MAT.metall, 0.014, 0.03, 0.014, 0, 0.065, 0); del(g, "klot", MAT.rosa, 0.014, 0.014, 0.014, 0, 0.09, 0); return g;
  }
  byggBubbla() {
    const g = new T.Group(), s = new Skylt(256, 256, 0.17); s.mesh.visible = true; s.mesh.renderOrder = 9; g.add(s.mesh);
    const h = new T.Mesh(GEO.platta, skenMat("#ffffff")); h.scale.setScalar(0.17); g.add(h);
    g.userData = { skylt: s, sken: h }; return g;
  }
  fiende(f) {
    let m = this.fiender.get(f.id);
    if (!m) {
      m = (this.lager[f.typ] ||= []).pop();
      if (!m) {
        m = new T.Group(); const kropp = material(FARG[f.typ]); const inre = new T.Group(); m.add(inre); BYGG[f.typ](inre, kropp);
        m.userData = { inre, kropp, typ: f.typ };
      }
      this.rum.add(m); this.fiender.set(f.id, m);
    }
    m.visible = true; return m;
  }

  gnistra(p, farg, antal, kraft, liv = 0.7) {
    const c = new T.Color(farg);
    for (let i = 0; i < antal; i++) {
      if (this.gnistor.length >= MAXGNIST) this.gnistor.shift();
      const a = Math.random() * 6.28, b = Math.acos(Math.random() * 2 - 1), s = kraft * (0.3 + Math.random() * 0.7);
      this.gnistor.push({ x: p.x, y: p.y, z: p.z, vx: Math.sin(b) * Math.cos(a) * s, vy: Math.cos(b) * s, vz: Math.sin(b) * Math.sin(a) * s, l: 1, d: (0.7 + Math.random() * 0.6) / liv, c });
    }
  }
  smallBoll(pos, radie) {
    const m = new T.Mesh(GEO.klot, skenKula("#ffb13a")); m.position.set(pos.x, pos.y, pos.z); m.userData = { t: 0, radie }; this.rum.add(m); this.smallar.push(m);
    this.gnistra(pos, "#ffd21f", 50, radie * 3); this.gnistra(pos, "#ff5a2a", 35, radie * 2);
  }
  farg(typ) { return FARG[typ]; }

  rita(spel, dt, oga) {
    this.tid += dt;
    const t = this.tid, h = spel ? spel.huvud : oga;
    const levande = new Set();
    if (spel) for (const f of spel.fiender) {
      const m = this.fiende(f), u = m.userData; levande.add(f.id);
      const fram = Math.min(1, f.t * 4);
      m.position.set(f.x, f.y, f.z); m.scale.setScalar(f.r * (0.25 + 0.75 * fram));
      m.rotation.set(0, Math.atan2(h.x - f.x, h.z - f.z), Math.sin(f.t * 3 + f.fas) * 0.12);
      u.kropp.uniforms.uBlink.value = f.blink > 0 ? 0.75 : spel.aktiva.frys > 0 ? 0.35 : 0;
      if (u.inre.userData.vingar) u.inre.userData.vingar.forEach((v, i) => { v.rotation.z = Math.sin(f.t * 40) * 0.55 * (i ? 1 : -1); });
      if (u.inre.userData.snurr) u.inre.userData.snurr.rotation.z += dt * 2.5;
    }
    for (const [id, m] of this.fiender) if (!levande.has(id)) { m.visible = false; this.rum.remove(m); this.lager[m.userData.typ].push(m); this.fiender.delete(id); }
    const S = spel || { skott: [], klot: [], kastade: [], bubblor: [], revor: [], fiender: [] };
    this.skott.uppdatera(S.skott, (m, s) => {
      m.position.set(s.x, s.y, s.z); m.lookAt(this.rum.localToWorld(new T.Vector3(s.x + s.dx, s.y + s.dy, s.z + s.dz)));
      m.userData.k.material = s.drone ? MAT.gron : s.sprang ? MAT.gul : MAT.cyan;
    });
    this.klot.uppdatera(S.klot, (m, k) => { m.position.set(k.x, k.y, k.z); m.scale.setScalar(1 + 0.15 * Math.sin(t * 14 + k.id)); });
    this.kastade.uppdatera(S.kastade, (m, b) => { m.position.set(b.x, b.y, b.z); m.rotation.x += dt * 9; if (Math.random() < dt * 50) this.gnistra(b, "#ffb13a", 1, 0.15, 0.4); });
    this.bubblor.uppdatera(S.bubblor, (m, b) => {
      const K = KRAFTER[b.sort];
      m.position.set(b.x, b.y, b.z); m.visible = b.t < 9 || Math.sin(b.t * 14) > -0.3;
      m.userData.skylt.rita(b.sort, (c, w) => bubbelbild(c, w, b.sort, K));
      m.userData.skylt.mesh.lookAt(this.rum.localToWorld(new T.Vector3(h.x, h.y, h.z)));
      m.userData.sken.material.uniforms.uF.value.set(K.farg); m.userData.sken.material.uniforms.uA.value = 0.45 + 0.2 * Math.sin(t * 5);
    });
    this.revor.uppdatera(S.revor, (m, r) => {
      m.position.set(r.x, r.y, r.z); m.lookAt(this.rum.localToWorld(new T.Vector3(h.x, r.y, h.z)));
      m.scale.setScalar(Math.max(0.001, r.r * 1.5 * Math.min(1, r.t * 3) * Math.min(1, (1.6 - r.t) * 2.5)));
      m.material.uniforms.uT.value = t; m.material.uniforms.uF.value.set(r.typ === "boss" ? "#ff2f6a" : "#a84dff");
    });
    this.skuggor.uppdatera([...S.fiender, ...S.kastade], (m, o) => { m.position.set(o.x, 0.008, o.z); m.scale.setScalar((o.r || 0.06) * 1.5 * Math.max(0.4, 1.2 - o.y * 0.3)); });
    this.dronare.visible = !!spel && spel.aktiva.dronare > 0;
    if (this.dronare.visible) { const p = spel.dronPos(); this.dronare.position.set(p.x, p.y, p.z); this.dronare.rotation.y = t * 4; }
    this.skold.visible = !!spel && spel.skold > 0;
    if (this.skold.visible) { this.skold.position.set(h.x, h.y - 0.2, h.z); this.skold.material.uniforms.uA.value = 0.12 + spel.skold * 0.08; }
    this.smallar = this.smallar.filter(m => {
      m.userData.t += dt * 3.5; const k = m.userData.t;
      if (k >= 1) { this.rum.remove(m); m.material.dispose(); return false; }
      m.scale.setScalar(m.userData.radie * (0.2 + 0.8 * Math.sqrt(k))); m.material.uniforms.uA.value = 1 - k; return true;
    });
    let n = 0;
    this.gnistor = this.gnistor.filter(p => (p.l -= dt * p.d) > 0);
    for (const p of this.gnistor) {
      const b = Math.exp(-dt * 2.5); p.vx *= b; p.vy = p.vy * b - dt * 0.6; p.vz *= b; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      this.gp[n * 3] = p.x; this.gp[n * 3 + 1] = p.y; this.gp[n * 3 + 2] = p.z;
      this.gf[n * 4] = p.c.r; this.gf[n * 4 + 1] = p.c.g; this.gf[n * 4 + 2] = p.c.b; this.gf[n * 4 + 3] = p.l; n++;
    }
    const g = this.gmesh.geometry; g.setDrawRange(0, n); g.attributes.position.needsUpdate = true; g.attributes.farg.needsUpdate = true;
  }
}
function skenKula(farg) {
  return new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    uniforms: { uF: { value: new T.Color(farg) }, uA: { value: 1 } }, vertexShader: VS,
    fragmentShader: "uniform vec3 uF; uniform float uA; varying vec3 vN; varying vec3 vV; void main(){ float k = 1.0 - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(uF, (0.12 + k * k) * uA);\n#include <colorspace_fragment>\n}" });
}
// Bubblans bild: en tydlig ikon och namnet under.
export function bubbelbild(c, w, sort, K) {
  const m = w / 2;
  c.fillStyle = "rgba(20,12,45,.85)"; c.beginPath(); c.arc(m, m, m - 10, 0, 7); c.fill();
  c.lineWidth = 12; c.strokeStyle = K.farg; c.stroke();
  c.save(); c.translate(m, m - 24); c.fillStyle = c.strokeStyle = K.farg; c.lineWidth = 16; c.lineCap = "round"; c.lineJoin = "round";
  const linje = p => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
  const prick = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  if (sort === "trippel") { linje([[0, 40], [0, -40]]); linje([[-12, 40], [-50, -30]]); linje([[12, 40], [50, -30]]); }
  else if (sort === "snabb") { c.beginPath(); [[10, -55], [-34, 8], [-4, 8], [-12, 55], [34, -10], [4, -10]].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.fill(); }
  else if (sort === "sprang") { for (let i = 0; i < 8; i++) { const a = i * 0.785; linje([[Math.cos(a) * 24, Math.sin(a) * 24], [Math.cos(a) * 52, Math.sin(a) * 52]]); } prick(0, 0, 14); }
  else if (sort === "dronare") { prick(0, 8, 24); linje([[-52, -24], [52, -24]]); linje([[0, -24], [0, -4]]); }
  else if (sort === "frys") { for (let i = 0; i < 3; i++) { const a = i * 1.047; linje([[Math.cos(a) * -50, Math.sin(a) * -50], [Math.cos(a) * 50, Math.sin(a) * 50]]); } }
  else if (sort === "skold") { c.beginPath(); c.moveTo(0, -52); c.lineTo(46, -34); c.quadraticCurveTo(44, 32, 0, 55); c.quadraticCurveTo(-44, 32, -46, -34); c.closePath(); c.fill(); }
  else if (sort === "hjarta") hjarta(c, 0, 0, 58);
  else if (sort === "bomber") { prick(-6, 12, 38); linje([[14, -14], [28, -36], [46, -40]]); }
  else { c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * 0.393, r = i % 2 ? 24 : 58; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); }
  c.restore();
  c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; let px = 34;
  do c.font = `700 ${px--}px Fredoka, sans-serif`; while (c.measureText(K.namn).width > w - 56 && px > 16);
  c.fillText(K.namn, m, w - 60);
}
export function hjarta(c, x, y, r) {
  c.beginPath(); c.moveTo(x, y + r * 0.85);
  c.bezierCurveTo(x - r * 1.5, y - r * 0.15, x - r * 0.65, y - r * 1.25, x, y - r * 0.35);
  c.bezierCurveTo(x + r * 0.65, y - r * 1.25, x + r * 1.5, y - r * 0.15, x, y + r * 0.85); c.fill();
}
