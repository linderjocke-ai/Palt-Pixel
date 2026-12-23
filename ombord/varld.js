// Allt som syns: hållplatsen, fordonen och resenärerna i 3D.
import * as T from './three.module.min.js';
import { SLINGA, LANGD } from './motor.js';

export const FARG = ['#d3322c', '#f7b915', '#1f63cf', '#2c9a50', '#7d48bd', '#f28bb4', '#35bfc6'];
const PI = Math.PI, man = new Date().getMonth(), VINTER = man >= 10 || man <= 2, HOST = man === 8 || man === 9;
const MARK = VINTER ? '#dbe3ea' : '#8fae72', LOV = VINTER ? ['#35584c', '#416b5a'] : HOST ? ['#c9842f', '#b5572c', '#d6a53a'] : ['#4f8a4c', '#6a9e52'];
const ASFALT = '#4b545e', VAG = '#3f4851', STEN = '#c6ccd1', KANT = '#f3f5f6';

// ---- Byggklossar: geometrier med färg per hörn, ihopslagna till en
function mala(g, hex) { const c = new T.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; }
function ihop(lista) {
  const l = lista.map(g => g.index ? g.toNonIndexed() : g), ut = new T.BufferGeometry();
  for (const [namn, s] of [['position', 3], ['normal', 3], ['color', 3]]) {
    if (!l.every(g => g.attributes[namn])) continue;
    const a = new Float32Array(l.reduce((m, g) => m + g.attributes[namn].count * s, 0)); let o = 0;
    for (const g of l) { a.set(g.attributes[namn].array, o); o += g.attributes[namn].array.length; }
    ut.setAttribute(namn, new T.BufferAttribute(a, s));
  }
  return ut;
}
function rrekt(l, b, r) { const s = new T.Shape(), x = l / 2, y = b / 2; r = Math.min(r, x, y); s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, PI / 2, PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, PI, PI * 1.5); return s; }
// Rundad låda: längd i x, höjd i y, bredd i z, botten på höjden y
function lada(l, h, b, y = 0, r = 0.12, f = 0.05, x = 0, z = 0) {
  const g = new T.ExtrudeGeometry(rrekt(l - 2 * f, b - 2 * f, r), { depth: Math.max(0.001, h - 2 * f), bevelSize: f, bevelThickness: f, bevelSegments: 3, curveSegments: 5 });
  g.rotateX(-PI / 2); g.translate(x, y + f, z); g.deleteAttribute('uv'); return g;
}
function platta(form, y, farg, mat) { const g = new T.ShapeGeometry(form, 24); g.rotateX(-PI / 2); const m = new T.Mesh(g, mat || new T.MeshStandardMaterial({ color: farg, roughness: 0.95 })); m.position.y = y; m.receiveShadow = true; return m; }

// ---- Fordon. Framåt är +x.
function pil(l, y, x = 0) {
  const s = new T.Shape(), w = 0.075, h = 0.2, n = l / 2;
  [[-n, -w], [n - 0.24, -w], [n - 0.24, -h], [n, 0], [n - 0.24, h], [n - 0.24, w], [-n, w]].forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b));
  const g = new T.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }); g.rotateX(-PI / 2); g.translate(x, y, 0); g.deleteAttribute('uv'); return g;
}
function hjul(l, xs) { return xs.flatMap(x => [-1, 1].map(s => { const g = new T.CylinderGeometry(0.17, 0.17, 0.14, 14); g.rotateX(PI / 2); g.translate(x, 0.17, s * 0.36); g.deleteAttribute('uv'); return mala(g, '#22262b'); })); }
const lyktor = (l, y) => [-1, 1].flatMap(s => [mala(lada(0.05, 0.1, 0.15, y, 0.03, 0.02, l / 2, s * 0.27), '#fff6d8'), mala(lada(0.04, 0.09, 0.12, y, 0.03, 0.015, -l / 2, s * 0.29), '#8f1620')]);
const GLAS = '#1d2a36';
function modeller() {
  const m = [], [a, b, c] = LANGD.map(l => l - 0.06);
  { // personbil
    const lack = [lada(a, 0.34, 0.82, 0.13, 0.2, 0.08), lada(0.86, 0.09, 0.64, 0.66, 0.16, 0.04, -0.12)];
    const del = [mala(lada(1.12, 0.26, 0.7, 0.44, 0.2, 0.07, -0.12), GLAS), ...hjul(a, [0.56, -0.56]), ...lyktor(a, 0.27), mala(lada(a + 0.04, 0.07, 0.7, 0.13, 0.1, 0.03), '#2b3036')];
    m.push({ lack, del, pil: pil(0.68, 0.752, -0.12), hojd: 0.76 });
  }
  { // minibuss med takräcke
    const lack = [lada(b, 0.44, 0.84, 0.13, 0.16, 0.07), lada(b - 0.44, 0.13, 0.78, 0.82, 0.14, 0.05, -0.2)];
    for (const x of [-1.02, -0.45, 0.12]) lack.push(lada(0.07, 0.34, 0.8, 0.52, 0.02, 0.01, x));
    const del = [mala(lada(b - 0.4, 0.34, 0.76, 0.52, 0.16, 0.06, -0.18), GLAS), ...hjul(b, [0.76, -0.76]), ...lyktor(b, 0.3), mala(lada(b + 0.04, 0.08, 0.72, 0.13, 0.1, 0.03), '#2b3036')];
    for (const s of [-1, 1]) del.push(mala(lada(1.5, 0.04, 0.035, 0.95, 0.015, 0.01, -0.2, s * 0.31), '#dfe4e8'));
    m.push({ lack, del, pil: pil(0.95, 0.952, -0.2), hojd: 0.96 });
  }
  { // buss
    const lack = [lada(c, 0.5, 0.88, 0.13, 0.13, 0.06), lada(c - 0.03, 0.17, 0.86, 0.91, 0.13, 0.06)];
    for (const x of [-1.52, -0.93, -0.32, 0.3, 0.92]) lack.push(lada(0.07, 0.36, 0.85, 0.58, 0.02, 0.01, x));
    const del = [mala(lada(c - 0.05, 0.36, 0.82, 0.58, 0.12, 0.05), GLAS), ...hjul(c, [1.05, -1.0]), ...lyktor(c, 0.3), mala(lada(c + 0.04, 0.08, 0.76, 0.13, 0.1, 0.03), '#2b3036')];
    del.push(mala(lada(0.5, 0.09, 0.5, 1.07, 0.05, 0.02, -1.08), '#c3cbd2'), mala(lada(0.34, 0.03, 0.34, 1.15, 0.05, 0.01, -1.08), '#8f9aa4'), mala(lada(0.04, 0.12, 0.56, 0.92, 0.02, 0.01, c / 2), '#11161b'));
    m.push({ lack, del, pil: pil(1.35, 1.082, 0.12), hojd: 1.1 });
  }
  return m.map(o => ({ lack: ihop(o.lack), del: ihop(o.del), pil: o.pil, hojd: o.hojd }));
}

// ---- Slingan: börjar nere till vänster, går åt höger, runt och tillbaka
const RAK = 3.3, R = 1.25, OMK = 2 * RAK + 2 * PI * R, BAN = 0.74;
export function bana(u, ut = 0) {
  let d = ((u % 1) + 1) % 1 * OMK; const r = R + ut;
  if (d < RAK) return [-RAK / 2 + d, r, 0]; d -= RAK;
  if (d < PI * R) { const a = PI / 2 - d / R; return [RAK / 2 + Math.cos(a) * r, Math.sin(a) * r, a - PI / 2]; } d -= PI * R;
  if (d < RAK) return [RAK / 2 - d, -r, PI]; d -= RAK;
  const a = -PI / 2 - d / R; return [-RAK / 2 + Math.cos(a) * r, Math.sin(a) * r, a - PI / 2];
}
const kurva = s => new T.CatmullRomCurve3([[3.25, -1.5], [4.1, -1.62], [4.75, -2.05], [5.05, -2.9], [5.1, -4], [5.1, -7]].map(([x, z]) => new T.Vector3(x * s, 0, z)));
const KO = [kurva(-1), kurva(1)], KOL = KO.map(k => k.getLength()), RADAVST = OMK / SLINGA;
const band = (k, a, b, t0 = 0, t1 = 1, n = 40) => { // band längs en kurva
  const s = new T.Shape(), v = [], h = []; for (let i = 0; i <= n; i++) { const t = Math.min(1, t0 + (t1 - t0) * i / n), p = k.getPointAt(t), q = k.getTangentAt(t); v.push([p.x - q.z * a, -(p.z + q.x * a)]); h.unshift([p.x - q.z * b, -(p.z + q.x * b)]); }
  v.concat(h).forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return s;
};
const list = (pts, r = 0.055) => { const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts), pts.length * 3, r, 6); g.deleteAttribute('uv'); return g; };

export class Varld {
  constructor(duk) {
    const r = this.r = new T.WebGLRenderer({ canvas: duk, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.setClearColor(MARK);
    const s = this.s = new T.Scene(); this.kam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 120);
    this.lut = 62 * PI / 180;
    s.add(this.hemi = new T.HemisphereLight('#f4f8ff', VINTER ? '#aab4c0' : '#8d9a80', 1.3));
    const sol = this.sol = new T.DirectionalLight('#fff1da', 2.35); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.02; sol.shadow.radius = 4; s.add(sol, sol.target);
    // Himmel som speglas i lacken
    const m = new T.Scene(); m.background = new T.Color('#8d9aa8');
    for (const [x, y, z, l, h, i] of [[0, 9, 0, 9, 3, 3.2], [-8, 4, 3, 2, 8, 2], [7, 5, -5, 3, 3, 1.4]]) { const b = new T.Mesh(new T.BoxGeometry(l, 0.2, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i) })); b.position.set(x, y, z); b.lookAt(0, 0, 0); m.add(b); }
    const pm = new T.PMREMGenerator(r); s.environment = pm.fromScene(m, 0.03).texture; s.environmentIntensity = 0.5;

    this.mod = modeller();
    this.lack = FARG.map(c => new T.MeshPhysicalMaterial({ color: c, roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.18 }));
    this.del = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 });
    this.vit = new T.MeshBasicMaterial({ color: '#ffffff' });
    // Resenärer: kappa + mössa i färg, ansikte för sig
    const kappa = new T.CapsuleGeometry(0.145, 0.14, 3, 10); kappa.translate(0, 0.29, 0); kappa.deleteAttribute('uv');
    const mossa = new T.SphereGeometry(0.128, 10, 6, 0, 2 * PI, 0, PI * 0.42); mossa.translate(0, 0.53, 0); mossa.deleteAttribute('uv');
    const tofs = new T.SphereGeometry(0.045, 6, 5); tofs.translate(0, 0.675, 0); tofs.deleteAttribute('uv');
    const ben = new T.CylinderGeometry(0.115, 0.1, 0.16, 8); ben.translate(0, 0.07, 0); ben.deleteAttribute('uv');
    const huvud = new T.SphereGeometry(0.128, 10, 8); huvud.translate(0, 0.51, 0.012);
    this.MAX = 460;
    this.folk = new T.InstancedMesh(ihop([mala(kappa, '#ffffff'), mala(ben, '#4a4a50'), mala(mossa, '#e2e2e2'), mala(tofs, '#ffffff')]), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), this.MAX);
    this.hy = new T.InstancedMesh(huvud, new T.MeshStandardMaterial({ roughness: 0.7 }), this.MAX);
    for (const f of [this.folk, this.hy]) { f.castShadow = true; f.frustumCulled = false; f.instanceMatrix.setUsage(T.DynamicDrawUsage); f.setColorAt(0, new T.Color()); s.add(f); }
    this.fc = FARG.map(c => new T.Color(c).multiplyScalar(1.3)); this.hc = ['#f1c9a5', '#d9a47a', '#a8714a', '#7a4c31', '#f6d7bd'].map(c => new T.Color(c));
    this.bilar = new T.Group(); s.add(this.bilar); this.miljo = new T.Group(); s.add(this.miljo);
    this.ring = new T.Mesh(new T.RingGeometry(0.86, 1, 48).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthTest: false })); this.ring.renderOrder = 5; this.ring.visible = false; s.add(this.ring);
    this.rok = []; this.rokg = new T.SphereGeometry(0.16, 8, 6);
  }

  morkt(m) { // kväll: svalare och svagare ljus, men färgerna ska fortfarande gå att skilja åt
    this.hemi.color.set(m ? '#b9cdf2' : '#f4f8ff'); this.hemi.intensity = m ? 0.8 : 1.3; this.sol.color.set(m ? '#cfe0ff' : '#fff1da'); this.sol.intensity = m ? 1.45 : 2.35; this.s.environmentIntensity = m ? 0.4 : 0.5; this.r.setClearColor(m ? '#5c6a7c' : MARK);
  }
  // Var allt ligger beror på skärmens form: under varandra på mobil, bredvid varandra på bred skärm.
  mata(b, bredd, hojd, topp, botten) {
    const nyckel = [b.w, b.h, b.platser, bredd, hojd, topp, botten].join(); if (nyckel === this.nyckel) return false; this.nyckel = nyckel;
    const L = this.L = {}, H = hojd - topp - botten, si = Math.sin(this.lut), ZT = -3.5, SB = 11.2;
    L.gz = 6.95; L.slot = i => (i - (b.platser - 1) / 2) * 1.32; L.sz = 4.25; L.bred = bredd > H * 1.05;
    const pw = b.w / 2 + 0.85, ph = b.h / 2 + 0.85;
    let x0, x1, z0, z1;
    if (L.bred) { L.cx = SB / 2 + 0.2 + pw + 0.8; const mid = (ZT + L.gz + 0.8) / 2; L.cz = Math.max(mid, L.gz - ph); x0 = -SB / 2; x1 = L.cx + pw + 0.8; z0 = Math.min(ZT, L.cz - ph - 0.8); z1 = Math.max(L.gz + 0.8, L.cz + ph + 0.8); }
    else { L.cx = 0; L.cz = L.gz + ph; x1 = Math.max(SB / 2, pw + 0.75); x0 = -x1; z0 = ZT; z1 = L.cz + ph + 0.7; }
    L.ring = { x0: L.cx - pw, x1: L.cx + pw, z0: L.cz - ph, z1: L.cz + ph };
    const px = this.px = Math.min(bredd / (x1 - x0), H / ((z1 - z0) * si)), hh = hojd / 2 / px, hw = bredd / 2 / px;
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2 - (topp - botten) / 2 / px / si;
    const k = this.kam; k.left = -hw; k.right = hw; k.top = hh; k.bottom = -hh; k.position.set(mx, 50 * si, mz + 50 * Math.cos(this.lut)); k.lookAt(mx, 0, mz); k.updateProjectionMatrix(); k.updateMatrixWorld();
    this.syn = { x0: mx - hw, x1: mx + hw, z0: mz - hh / si, z1: mz + hh / si }; this.bredd = bredd; this.hojd = hojd;
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); this.r.setSize(bredd, hojd, false);
    const o = this.sol; o.target.position.set(mx, 0, mz); o.position.set(mx - 11, 24, mz - 9); o.target.updateMatrixWorld();
    const c = o.shadow.camera, d = Math.max(hw, hh / si) + 1; c.left = -d; c.right = d; c.top = d; c.bottom = -d; c.near = 1; c.far = 70; c.updateProjectionMatrix();
    this.byggMiljo(b); return true;
  }

  byggMiljo(b) {
    const g = this.miljo, L = this.L, S = this.syn, y0 = S.z0 - 4; g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); } }); g.clear();
    const rekt = (x0, x1, z0, z1, r) => { const s = rrekt(x1 - x0, z1 - z0, r); return [s, (x0 + x1) / 2, (z0 + z1) / 2]; };
    const lagg = (x0, x1, z0, z1, r, y, f, mat) => { const [s, x, z] = rekt(x0, x1, z0, z1, r), m = platta(s, y, f, mat); m.position.x = x; m.position.z = z; g.add(m); return m; };
    lagg(S.x0 - 6, S.x1 + 6, y0 - 4, S.z1 + 6, 0, 0, MARK);
    // Stenlagt torg
    const sten = this.stenmat ||= new T.MeshStandardMaterial({ map: this.plattor(), roughness: 0.9 });
    const torg = lagg(-6.6, 6.6, -9, L.gz, 1.2, 0.02, '', sten); const uv = torg.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.4, uv.getY(i) / 2.4);
    // Gata och parkering
    const R0 = L.ring, u = 0.72;
    const gx0 = Math.min(S.x0, -8) - 6, gx1 = L.bred ? R0.x0 + 1 : S.x1 + 6;
    for (const [d, y, f] of [[0.1, 0.03, KANT], [0, 0.04, ASFALT]]) {
      lagg(gx0, gx1, L.gz - u - d, L.gz + u + d, 0, y, f);
      lagg(R0.x0 - u - d, R0.x1 + u + d, R0.z0 - u - d, R0.z1 + u + d, 1 + d, y, f);
      const w = b.platser * 1.32 / 2 + 0.2; lagg(-w - d, w + d, 2.3 - d, L.gz, 0.35, y, f);
    }
    lagg(R0.x0 + 0.62, R0.x1 - 0.62, R0.z0 + 0.62, R0.z1 - 0.62, 0.5, 0.05, KANT); lagg(R0.x0 + 0.68, R0.x1 - 0.68, R0.z0 + 0.68, R0.z1 - 0.68, 0.45, 0.055, '#59636e');
    for (let i = 0; i < b.platser; i++) { const x = L.slot(i); lagg(x - 0.6, x + 0.6, 2.42, 6.08, 0.2, 0.05, '#dfe5ea'); lagg(x - 0.55, x + 0.55, 2.47, 6.03, 0.16, 0.055, '#434c56'); }
    // Gångbanan runt och köerna in
    const slinga = d => { const s = new T.Shape(); for (let i = 0; i <= 90; i++) { const [x, z] = bana(i / 90, d); i ? s.lineTo(x, -z) : s.moveTo(x, -z); } return s; };
    g.add(platta(rrekt(2.2, 1.5, 0.05), 0.045, VAG)); g.children.at(-1).position.set(0, 0.045, 1.75);
    KO.forEach(k => g.add(platta(band(k, BAN, -BAN), 0.05, VAG)));
    g.add(platta(slinga(BAN), 0.06, VAG));
    const o = platta(slinga(-BAN), 0.1, VINTER ? MARK : '#8fae72'); g.add(o);
    const kanter = [];
    const bage = (a, b2, d) => { const p = []; for (let i = 0; i <= 36; i++) { const [x, z] = bana(a + (b2 - a) * i / 36, d); p.push(new T.Vector3(x, 0.08, z)); } return p; };
    const G0 = (RAK / 2 - 1.1) / OMK, G1 = (RAK / 2 + 1.1) / OMK, A = (RAK + PI * R * 0.62) / OMK, B = (RAK + PI * R * 1.02) / OMK, C = (2 * RAK + PI * R * 0.98) / OMK, D = (2 * RAK + PI * R * 1.38) / OMK, U = BAN + 0.04;
    kanter.push(list(bage(G1, A, U)), list(bage(B, C, U)), list(bage(D, 1 + G0, U)), list(bage(0, 1, -BAN)));
    KO.forEach((k, i) => { const s = i ? 1 : -1; for (const [d, t] of [[U, 0.075], [-U, 0.0]]) { const p = []; for (let j = 0; j <= 24; j++) { const v = Math.min(1, t + (1 - t) * j / 24), q = k.getPointAt(v), w = k.getTangentAt(v); p.push(new T.Vector3(q.x - w.z * d * s, 0.08, q.z + w.x * d * s)); } kanter.push(list(p)); } });
    const km = new T.Mesh(ihop(kanter), new T.MeshStandardMaterial({ color: KANT, roughness: 0.8 })); km.castShadow = km.receiveShadow = true; g.add(km);
    // Väderskydd, träd och lyktor
    const saker = [], glas = [];
    for (const s of [-1, 1]) {
      const x = s * 4.72, z = 1.25;
      for (const [a, c] of [[-0.75, -0.42], [0.75, -0.42], [-0.75, 0.42], [0.75, 0.42]]) saker.push(mala(lada(0.06, 1.15, 0.06, 0.02, 0.02, 0.01, x + a, z + c), '#39434d'));
      saker.push(mala(lada(1.75, 0.09, 1.1, 1.16, 0.08, 0.03, x, z), '#2f6f8f'), mala(lada(1.2, 0.06, 0.3, 0.34, 0.03, 0.02, x, z - 0.12), '#a8703f'));
      saker.push(mala(lada(0.05, 1.5, 0.05, 0.02, 0.02, 0.01, x - s * 1.15, z + 0.75), '#39434d'), mala(lada(0.44, 0.44, 0.05, 1.3, 0.06, 0.012, x - s * 1.15, z + 0.75), '#0b56a8'), mala(lada(0.28, 0.2, 0.02, 1.42, 0.03, 0.005, x - s * 1.15, z + 0.79), '#ffffff'));
    }
    const slumptal = i => { const v = Math.sin(i * 91.7) * 43758.5; return v - Math.floor(v); };
    const trad = (x, z, i, sk = 1) => {
      const h = (0.9 + slumptal(i) * 0.5) * sk, f = LOV[i % LOV.length]; const st = new T.CylinderGeometry(0.06, 0.08, 0.5, 7); st.translate(x, 0.25, z); st.deleteAttribute('uv'); saker.push(mala(st, '#6d5442'));
      if (VINTER || i % 3 === 0) for (let j = 0; j < 3; j++) { const k = new T.ConeGeometry((0.56 - j * 0.14) * sk, 0.7 * h, 12); k.translate(x, 0.6 + j * 0.42 * h, z); k.deleteAttribute('uv'); saker.push(mala(k, VINTER && j === 2 ? '#f2f6f8' : f)); }
      else for (const [a, c, d, e] of [[0, 0.95, 0, 0.5], [0.26, 0.75, 0.16, 0.34], [-0.25, 0.8, -0.1, 0.36]]) { const k = new T.SphereGeometry(e * sk, 12, 9); k.translate(x + a, c * h, z + d); k.deleteAttribute('uv'); saker.push(mala(k, f)); }
    };
    [[-4.6, 3.3], [4.6, 3.3], [-4.15, 5.3], [4.15, 5.3], [-5.4, 4.7], [5.4, 4.7]].forEach(([x, z], i) => trad(x, z, i + 1));
    trad(-0.75, 0, 20, 0.5); trad(0.75, 0, 21, 0.5); trad(0, 0, 25, 0.6);
    for (let i = 0; i < 260; i++) { // skog runt om, bara där det är tomt
      const x = S.x0 - 1 + slumptal(i + 50) * (S.x1 - S.x0 + 2), z = S.z0 - 1 + slumptal(i + 400) * (S.z1 - S.z0 + 3);
      const inne = (a, c, d, e) => x > a && x < c && z > d && z < e;
      if (inne(-7.3, 7.3, -20, L.gz + 1.7) || inne(gx0, gx1, L.gz - 1.4, L.gz + 1.7) || inne(R0.x0 - 1.4, R0.x1 + 1.4, R0.z0 - 1.6, R0.z1 + 1.7)) continue;
      trad(x, z, i + 30, 0.85 + slumptal(i) * 0.6);
    }
    const sm = new T.Mesh(ihop(saker), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })); sm.castShadow = sm.receiveShadow = true; g.add(sm);
  }
  plattor() {
    const c = document.createElement('canvas'), n = 256; c.width = c.height = n; const q = c.getContext('2d'); q.fillStyle = '#aab2b9'; q.fillRect(0, 0, n, n);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) { const v = 186 + ((x * 7 + y * 5) % 4) * 3; q.fillStyle = `rgb(${v},${v + 5},${v + 9})`; q.fillRect(((x * 128 + (y % 2) * 64) % n) + 1.5, y * 64 + 1.5, 125, 61); if (y % 2 && x) q.fillRect(-64 + 1.5, y * 64 + 1.5, 125, 61); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }

  nyBil(v) {
    const m = this.mod[v.k], g = new T.Group(), a = new T.Mesh(m.lack, this.lack[v.c]), b = new T.Mesh(m.del, this.del); g.pil = new T.Mesh(m.pil, this.vit);
    for (const o of [a, b]) o.castShadow = o.receiveShadow = true; g.add(a, b, g.pil); g.v = v; g.hojd = m.hojd; g.rotation.order = 'YXZ'; this.bilar.add(g); return g;
  }
  stall(g, x, z, a) { g.position.x = x; g.position.z = z; g.rotation.y = -a; }
  tomBilar() { this.bilar.clear(); for (const p of this.rok) this.s.remove(p); this.rok = []; }

  // Körväg med mjuka hörn. Ger punkt och riktning för en sträcka i meter.
  mjuk(p, r = 1.1) {
    const ut = [p[0]];
    for (let i = 1; i < p.length - 1; i++) {
      const [a, b, c] = [p[i - 1], p[i], p[i + 1]], d1 = Math.hypot(b[0] - a[0], b[1] - a[1]), d2 = Math.hypot(c[0] - b[0], c[1] - b[1]); if (d1 < 0.01 || d2 < 0.01) continue;
      const k1 = Math.min(r, d1 / 2) / d1, k2 = Math.min(r, d2 / 2) / d2, s = [b[0] + (a[0] - b[0]) * k1, b[1] + (a[1] - b[1]) * k1], e = [b[0] + (c[0] - b[0]) * k2, b[1] + (c[1] - b[1]) * k2];
      for (let j = 0; j <= 10; j++) { const t = j / 10, q = 1 - t; ut.push([q * q * s[0] + 2 * q * t * b[0] + t * t * e[0], q * q * s[1] + 2 * q * t * b[1] + t * t * e[1]]); }
    }
    ut.push(p.at(-1)); const l = [0]; for (let i = 1; i < ut.length; i++) l[i] = l[i - 1] + Math.hypot(ut[i][0] - ut[i - 1][0], ut[i][1] - ut[i - 1][1]);
    return { langd: l.at(-1), vid(d) { d = Math.max(0, Math.min(this.langd, d)); let i = 1; while (i < ut.length - 1 && l[i] < d) i++; const t = (d - l[i - 1]) / (l[i] - l[i - 1] || 1), a = ut[i - 1], b = ut[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[1] - a[1], b[0] - a[0])]; } };
  }
  vagTill(v, plats) {
    const L = this.L, r = L.ring, x = L.cx + v.x, z = L.cz + v.z, c = Math.cos(v.a), s = Math.sin(v.a);
    const t = Math.min(c > 1e-6 ? (r.x1 - x) / c : c < -1e-6 ? (r.x0 - x) / c : 1e9, s > 1e-6 ? (r.z1 - z) / s : s < -1e-6 ? (r.z0 - z) / s : 1e9);
    const W = r.x1 - r.x0, H = r.z1 - r.z0, O = 2 * (W + H), sx = L.slot(plats);
    const till = (x, z) => Math.abs(z - r.z0) < 1e-4 ? x - r.x0 : Math.abs(x - r.x1) < 1e-4 ? W + z - r.z0 : Math.abs(z - r.z1) < 1e-4 ? W + H + r.x1 - x : 2 * W + H + r.z1 - z;
    const e = [x + c * t, z + s * t], m = L.bred ? [r.x0, L.gz] : [Math.max(r.x0, Math.min(r.x1, sx)), r.z0], a = till(...e), b = till(...m), h = [[0, r.x0, r.z0], [W, r.x1, r.z0], [W + H, r.x1, r.z1], [2 * W + H, r.x0, r.z1]];
    const fram = ((b - a) % O + O) % O, med = fram <= O / 2, p = [[x, z], e];
    const horn = h.map(([q, hx, hz]) => ({ d: med ? ((q - a) % O + O) % O : ((a - q) % O + O) % O, p: [hx, hz] })).filter(o => o.d > 0.02 && o.d < (med ? fram : O - fram) - 0.02).sort((q, w) => q.d - w.d);
    p.push(...horn.map(o => o.p)); if (L.bred || Math.abs(m[0] - sx) > 0.01) p.push(m); p.push([sx, L.gz], [sx, L.sz]); return this.mjuk(p);
  }
  vagUt(plats) { const L = this.L, x = L.slot(plats); return { ba: this.mjuk([[x, L.sz], [x, L.gz], [x + 1.7, L.gz]], 1.5), fram: this.mjuk([[x + 1.7, L.gz], [this.syn.x0 - 4, L.gz]]) }; }

  koplats(sida, n) { const k = KO[sida], d = Math.min(1, n * RADAVST / KOL[sida]), p = k.getPointAt(d), t = k.getTangentAt(d); return [p.x, p.z, Math.atan2(-t.z, -t.x)]; }
  koMax(sida) { return Math.floor(KOL[sida] * 0.72 / RADAVST); }
  // folk: [{x,y,z,a,c,h,s}]
  ritaFolk(l) {
    const m = this.m4 ||= new T.Matrix4(), q = this.q ||= new T.Quaternion(), e = this.e ||= new T.Euler(), p = this.p3 ||= new T.Vector3(), s = this.s3 ||= new T.Vector3(), n = Math.min(l.length, this.MAX);
    for (let i = 0; i < n; i++) { const f = l[i]; e.set(0, PI / 2 - f.a, 0); m.compose(p.set(f.x, f.y + 0.06, f.z), q.setFromEuler(e), s.setScalar(f.s)); this.folk.setMatrixAt(i, m); this.hy.setMatrixAt(i, m); this.folk.setColorAt(i, this.fc[f.c]); this.hy.setColorAt(i, this.hc[f.h]); }
    for (const f of [this.folk, this.hy]) { f.count = n; f.instanceMatrix.needsUpdate = true; f.instanceColor.needsUpdate = true; }
  }
  puff(x, z) { if (this.rok.length > 30) return; const m = new T.Mesh(this.rokg, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 })); m.position.set(x, 0.2, z); m.t = 0; this.s.add(m); this.rok.push(m); }
  rita(dt) {
    for (let i = this.rok.length; i--;) { const p = this.rok[i]; p.t += dt * 2.2; p.scale.setScalar(0.6 + p.t * 1.3); p.position.y += dt * 0.5; p.material.opacity = 0.55 * (1 - p.t); if (p.t >= 1) { this.s.remove(p); p.material.dispose(); this.rok.splice(i, 1); } }
    this.r.render(this.s, this.kam);
  }
  skarm(x, y, z) { const p = (this.tmp ||= new T.Vector3()).set(x, y, z).project(this.kam); return [(p.x + 1) / 2 * this.bredd, (1 - p.y) / 2 * this.hojd]; }
  mark(px, py, h = 0.6) { // skärmpunkt till markpunkt, på ungefär halva fordonets höjd
    const S = this.syn, si = Math.sin(this.lut); return [S.x0 + px / this.px, S.z0 + py / this.px / si + h * Math.cos(this.lut) / si];
  }
}
