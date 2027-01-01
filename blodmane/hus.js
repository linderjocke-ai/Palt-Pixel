// Blodmåne – huset. Tolkar headsetets rumsskanning till väggar, öppningar och möbler,
// och räknar ut hur monstren hittar fram till spelaren. Ren logik, inga beroenden.
// Koordinaterna är headsetets egna (meter, y uppåt).

const CELL = 0.15;
const klam = (v, a, b) => v < a ? a : v > b ? b : v;
const FAST = ["wall", "floor", "ceiling", "door", "window", "global mesh", "wall art", "door frame", "window frame", "invisible wall face", "inner wall face", "opening"];

const mitt = pts => {
  let x = 0, y = 0, z = 0; for (const p of pts) { x += p.x; y += p.y; z += p.z; }
  return { x: x / pts.length, y: y / pts.length, z: z / pts.length };
};
export function iPolygon(x, z, pts) {
  let inne = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) inne = !inne;
  }
  return inne;
}
function tillSegment(x, z, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz;
  const t = l ? klam(((x - a.x) * dx + (z - a.z) * dz) / l, 0, 1) : 0;
  return { d: Math.hypot(x - a.x - dx * t, z - a.z - dz * t), t };
}
// Minsta rätvinkliga lådan runt punkterna, sedd uppifrån.
function lada(pts) {
  let bast = null;
  for (let i = 0; i < 18; i++) {
    const v = i * Math.PI / 36, c = Math.cos(v), s = Math.sin(v);
    let a = 1e9, b = -1e9, d = 1e9, e = -1e9;
    for (const p of pts) { const u = p.x * c + p.z * s, w = -p.x * s + p.z * c; a = Math.min(a, u); b = Math.max(b, u); d = Math.min(d, w); e = Math.max(e, w); }
    const yta = (b - a) * (e - d);
    if (!bast || yta < bast.yta) { const u = (a + b) / 2, w = (d + e) / 2; bast = { yta, yaw: v, x: u * c - w * s, z: u * s + w * c, hx: (b - a) / 2, hz: (e - d) / 2 }; }
  }
  return bast;
}
export function iLada(m, x, z, extra = 0) {
  const c = Math.cos(m.yaw), s = Math.sin(m.yaw), dx = x - m.x, dz = z - m.z;
  return Math.abs(dx * c + dz * s) <= m.hx + extra && Math.abs(-dx * s + dz * c) <= m.hz + extra;
}

// data: { plan: [{label, punkter, normal}], nat: [{label, punkter}] }
export function tolka(data, spelare) {
  const plan = data.plan || [], nat = data.nat || [];
  const golvplan = plan.filter(p => p.label === "floor");
  const golv = golvplan.length ? Math.min(...golvplan.map(p => mitt(p.punkter).y)) : 0;
  const takplan = plan.filter(p => p.label === "ceiling");
  const hus = { golv, tak: takplan.length ? Math.max(...takplan.map(p => mitt(p.punkter).y)) : golv + 2.5,
    golvytor: golvplan.map(p => p.punkter), vaggar: [], oppningar: [], mobler: [], skannat: false };

  for (const p of plan.filter(p => /^(wall|wall face)$/.test(p.label))) {
    const m = mitt(p.punkter);
    let nx = p.normal.x, nz = p.normal.z; const l = Math.hypot(nx, nz); if (l < 0.5) continue; nx /= l; nz /= l;
    const tx = -nz, tz = nx;
    let u0 = 1e9, u1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const q of p.punkter) { const u = (q.x - m.x) * tx + (q.z - m.z) * tz; u0 = Math.min(u0, u); u1 = Math.max(u1, u); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
    // Normalen ska peka in i rummet.
    const inne = s => hus.golvytor.some(g => iPolygon(m.x + nx * s * 0.25, m.z + nz * s * 0.25, g));
    let vand = false;
    if (inne(-1) && !inne(1)) vand = true;
    else if (inne(1) === inne(-1)) vand = (spelare.x - m.x) * nx + (spelare.z - m.z) * nz < 0;
    const a = { x: m.x + tx * u0, z: m.z + tz * u0 }, b = { x: m.x + tx * u1, z: m.z + tz * u1 };
    if (vand) { nx = -nx; nz = -nz; }
    hus.vaggar.push({ a, b, n: { x: nx, z: nz }, y0, y1, langd: u1 - u0 });
  }

  for (const p of [...plan, ...nat]) {
    const typ = /door/.test(p.label) ? "dorr" : /window/.test(p.label) ? "fonster" : p.label === "opening" ? "dorr" : null;
    if (!typ || !p.punkter.length) continue;
    const m = mitt(p.punkter);
    let vagg = null, bd = 0.6;
    for (const v of hus.vaggar) { const d = tillSegment(m.x, m.z, v.a, v.b).d; if (d < bd) { bd = d; vagg = v; } }
    let n = vagg?.n;
    if (!n) { const dx = spelare.x - m.x, dz = spelare.z - m.z, l = Math.hypot(dx, dz) || 1; n = { x: dx / l, z: dz / l }; }
    let b = 0, y0 = 1e9, y1 = -1e9;
    for (const q of p.punkter) { b = Math.max(b, Math.abs((q.x - m.x) * -n.z + (q.z - m.z) * n.x)); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
    if (hus.oppningar.some(o => Math.hypot(o.c.x - m.x, o.c.z - m.z) < 0.4 && o.typ === typ)) continue;
    hus.oppningar.push({ typ, c: { x: m.x, y: (y0 + y1) / 2, z: m.z }, n, b: Math.max(0.5, b * 2), h: Math.max(0.4, y1 - y0), y0 });
  }

  // Möbler: nätens lådor först, sedan plan som inte redan täcks.
  const lagg = (label, punkter, topp) => {
    if (topp - golv < 0.12 || topp - golv > 2.6) return;
    const l = lada(punkter);
    if (l.hx < 0.04 || l.hz < 0.04 || l.hx * l.hz > 6) return;
    if (hus.mobler.some(m => iLada(m, l.x, l.z, 0.05) && Math.abs(m.topp - topp) < 0.35)) return;
    hus.mobler.push({ label, x: l.x, z: l.z, yaw: l.yaw, hx: l.hx, hz: l.hz, topp });
  };
  for (const p of nat) if (!FAST.includes(p.label) && p.label) lagg(p.label, p.punkter, Math.max(...p.punkter.map(q => q.y)));
  for (const p of plan) if (!FAST.includes(p.label) && p.label && Math.abs(p.normal.y) > 0.8) lagg(p.label, p.punkter, mitt(p.punkter).y);

  hus.skannat = hus.vaggar.length >= 2;
  return hus;
}

// Ett rum att spela i när huset inte är skannat.
export function lattsasRum(spelare, yaw, golv = 0) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const P = (x, z) => ({ x: spelare.x + x * c + z * s, z: spelare.z - x * s + z * c });
  const N = (x, z) => ({ x: x * c + z * s, z: -x * s + z * c });
  const H = 2.3, vaggar = [], oppningar = [];
  const horn = [P(-H, -H), P(H, -H), P(H, H), P(-H, H)], normaler = [N(0, 1), N(-1, 0), N(0, -1), N(1, 0)];
  for (let i = 0; i < 4; i++) vaggar.push({ a: horn[i], b: horn[(i + 1) % 4], n: normaler[i], y0: golv, y1: golv + 2.5, langd: H * 2 });
  const o = (typ, x, z, nx, nz) => { const p = P(x, z), h = typ === "dorr" ? 2.05 : 1.1, y0 = golv + (typ === "dorr" ? 0 : 0.85); oppningar.push({ typ, c: { x: p.x, y: y0 + h / 2, z: p.z }, n: N(nx, nz), b: 0.95, h, y0 }); };
  o("dorr", 0.6, -H, 0, 1); o("fonster", -H, -0.5, 1, 0); o("fonster", H, -0.5, -1, 0); o("dorr", -0.7, H, 0, -1);
  const mobel = (x, z, hx, hz, h) => { const p = P(x, z); return { label: "table", x: p.x, z: p.z, yaw: -yaw, hx, hz, topp: golv + h, latsas: true }; };
  return { golv, tak: golv + 2.5, golvytor: [horn.map(p => ({ x: p.x, z: p.z }))], vaggar, oppningar,
    mobler: [mobel(-1.25, -0.9, 0.35, 0.28, 0.75), mobel(1.3, -0.5, 0.28, 0.4, 0.65)], skannat: false };
}

// Rutnät över huset. "gang" går runt möbler, "flyg" bryr sig bara om väggar.
export class Karta {
  constructor(hus, spelare) {
    this.hus = hus;
    const xs = [spelare.x - 3, spelare.x + 3], zs = [spelare.z - 3, spelare.z + 3];
    for (const v of hus.vaggar) { xs.push(v.a.x, v.b.x); zs.push(v.a.z, v.b.z); }
    this.x0 = Math.max(spelare.x - 15, Math.min(...xs) - 0.9); this.z0 = Math.max(spelare.z - 15, Math.min(...zs) - 0.9);
    this.nx = Math.ceil((Math.min(spelare.x + 15, Math.max(...xs) + 0.9) - this.x0) / CELL);
    this.nz = Math.ceil((Math.min(spelare.z + 15, Math.max(...zs) + 0.9) - this.z0) / CELL);
    const N = this.nx * this.nz;
    this.vaggceller = new Uint8Array(N); this.mobelceller = new Uint8Array(N);
    this.gang = new Float32Array(N); this.flyg = new Float32Array(N);
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      const x = this.x0 + (i + 0.5) * CELL, z = this.z0 + (j + 0.5) * CELL, k = j * this.nx + i;
      for (const v of hus.vaggar) {
        const s = tillSegment(x, z, v.a, v.b);
        if (s.d > 0.11) continue;
        const dorr = hus.oppningar.some(o => o.typ === "dorr" && Math.hypot(o.c.x - x, o.c.z - z) < o.b / 2 + 0.04);
        if (!dorr) { this.vaggceller[k] = 1; break; }
      }
      if (hus.mobler.some(m => m.topp - hus.golv > 0.25 && iLada(m, x, z, 0.14))) this.mobelceller[k] = 1;
    }
    this.mal(spelare);
  }
  cell(x, z) {
    const i = Math.floor((x - this.x0) / CELL), j = Math.floor((z - this.z0) / CELL);
    return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? -1 : j * this.nx + i;
  }
  mal(spelare) {
    this._fyll(this.gang, spelare, true); this._fyll(this.flyg, spelare, false);
  }
  _fyll(falt, p, mobler) {
    falt.fill(Infinity);
    const start = this.cell(p.x, p.z); if (start < 0) return;
    // Dijkstra med en enkel hink per avstånd (raka steg 10, sneda 14).
    const hinkar = [[start]]; falt[start] = 0;
    const nx = this.nx;
    for (let d = 0; d < hinkar.length; d++) {
      for (const k of hinkar[d] || []) {
        if (falt[k] < d) continue;
        const i = k % nx, j = (k - i) / nx;
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          const a = i + di, b = j + dj;
          if ((!di && !dj) || a < 0 || b < 0 || a >= nx || b >= this.nz) continue;
          const q = b * nx + a;
          const nara = Math.hypot((a + 0.5) * CELL + this.x0 - p.x, (b + 0.5) * CELL + this.z0 - p.z) < 0.6;
          if (this.vaggceller[q] || (mobler && this.mobelceller[q] && !nara)) continue;
          if (di && dj && (this.vaggceller[j * nx + a] || this.vaggceller[b * nx + i])) continue;
          const ny = d + (di && dj ? 14 : 10);
          if (ny < falt[q]) { falt[q] = ny; (hinkar[ny] ||= []).push(q); }
        }
      }
    }
  }
  avstand(x, z, flyg) { const k = this.cell(x, z); return k < 0 ? Infinity : (flyg ? this.flyg : this.gang)[k] * CELL / 10; }
  // Riktningen ett monster ska gå i för att komma närmare spelaren.
  riktning(x, z, flyg, spelare) {
    const falt = flyg ? this.flyg : this.gang, k = this.cell(x, z);
    const rakt = () => { const dx = spelare.x - x, dz = spelare.z - z, l = Math.hypot(dx, dz) || 1; return { x: dx / l, z: dz / l }; };
    if (k < 0 || Math.hypot(spelare.x - x, spelare.z - z) < 0.7) return rakt();
    const i = k % this.nx, j = (k - i) / this.nx;
    let bast = falt[k], bx = 0, bz = 0;
    for (const r of [1, 3]) {
      for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        const a = i + di, b = j + dj;
        if (a < 0 || b < 0 || a >= this.nx || b >= this.nz) continue;
        const v = falt[b * this.nx + a];
        if (v < bast) { bast = v; bx = di; bz = dj; }
      }
      if (bx || bz) break;
    }
    if (!bx && !bz) return rakt();
    const l = Math.hypot(bx, bz); return { x: bx / l, z: bz / l };
  }
  // Ingångar: dörrar, fönster, sprickor i väggar och hål i taket.
  ingang(spelare, slump, flyger, typ) {
    const hus = this.hus, val = [];
    const ok = (x, z) => { const d = Math.hypot(x - spelare.x, z - spelare.z); return d > 1.25 && d < 8 && this.avstand(x, z, flyger) < 25; };
    for (const o of hus.oppningar) {
      const inne = { x: o.c.x + o.n.x * 0.45, z: o.c.z + o.n.z * 0.45 };
      if (ok(inne.x, inne.z)) val.push({ typ: o.typ, o, n: o.n, inne, yta: { x: o.c.x, y: o.c.y, z: o.c.z }, b: o.b, h: o.h, vikt: 3 });
    }
    for (let forsok = 0; forsok < 24 && hus.vaggar.length; forsok++) {
      const v = hus.vaggar[Math.floor(slump() * hus.vaggar.length)];
      if (v.langd < 0.9) continue;
      const t = (0.4 + slump() * (v.langd - 0.8)) / v.langd;
      const x = v.a.x + (v.b.x - v.a.x) * t, z = v.a.z + (v.b.z - v.a.z) * t;
      const inne = { x: x + v.n.x * 0.45, z: z + v.n.z * 0.45 };
      if (!ok(inne.x, inne.z) || hus.oppningar.some(o => Math.hypot(o.c.x - x, o.c.z - z) < o.b / 2 + 0.45)) continue;
      if (hus.mobler.some(m => iLada(m, inne.x, inne.z, 0.1))) continue;
      val.push({ typ: "spricka", n: v.n, inne, yta: { x, y: hus.golv + (flyger ? 1.5 : 0.9), z }, b: 0.9, h: 1.5, vikt: 1.2 });
      if (val.filter(s => s.typ === "spricka").length >= 3) break;
    }
    for (let forsok = 0; forsok < 16; forsok++) {
      const a = slump() * 6.28, d = 1.4 + slump() * 2, x = spelare.x + Math.cos(a) * d, z = spelare.z + Math.sin(a) * d;
      if (!ok(x, z) || !hus.golvytor.some(g => iPolygon(x, z, g)) || hus.mobler.some(m => iLada(m, x, z, 0.25))) continue;
      val.push({ typ: "tak", n: { x: (spelare.x - x) / d, z: (spelare.z - z) / d }, inne: { x, z }, yta: { x, y: hus.tak, z }, b: 0.9, h: 0.9, vikt: 1.5 });
      break;
    }
    const lista = typ ? val.filter(s => s.typ === typ) : val;
    const alla = lista.length ? lista : val;
    let r = slump() * alla.reduce((a, s) => a + s.vikt, 0);
    for (const s of alla) { r -= s.vikt; if (r <= 0) return s; }
    // Sista utvägen: rakt ur luften.
    const a = slump() * 6.28;
    const inne = { x: spelare.x + Math.cos(a) * 1.8, z: spelare.z + Math.sin(a) * 1.8 };
    return { typ: "tak", n: { x: -Math.cos(a), z: -Math.sin(a) }, inne, yta: { x: inne.x, y: hus.tak, z: inne.z }, b: 0.9, h: 0.9 };
  }
}
