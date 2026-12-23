// Blockad: skjut varje block ut genom porten med samma färg.
import { T, M, lada, FARG, heltal, val, slump, blanda, inut } from './skal.js';
const RIKT = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // höger, ner, vänster, upp
//            id        namn        b  h färger block sten låsta [minst, högst] antal drag i lösningen
const NIV = [['xlatt', 'Extra lätt', 4, 5, 3, 5, 0, 0, [5, 7]], ['latt', 'Lätt', 5, 6, 4, 8, 0, 0, [9, 13]], ['medel', 'Medel', 6, 7, 5, 12, 0, 0.12, [16, 22]], ['svar', 'Svår', 6, 8, 6, 14, 1, 0.22, [23, 30]], ['expert', 'Expert', 7, 9, 7, 18, 2, 0.3, [28, 50]]];
const FORM = [['#'], ['##'], ['##'], ['###'], ['##', '#.'], ['##', '#.'], ['##', '##'], ['###', '#..'], ['###', '..#'], ['###', '.#.'], ['##.', '.##']].map(f => f.flatMap((r, z) => [...r].map((c, x) => c === '#' ? [x, z] : null).filter(Boolean)));
const vrid = c => { const h = Math.max(...c.map(q => q[1])); return c.map(([x, z]) => [h - z, x]); };
const matt = c => [Math.max(...c.map(q => q[0])) + 1, Math.max(...c.map(q => q[1])) + 1];

// ---- Regler. pos[i] = [x, z] för blockets hörn, eller null när det är ute. upp = vem som står i varje ruta (-1 tom, -2 sten).
export function karta(b, pos) { const u = new Int8Array(b.w * b.h).fill(-1); for (const [x, z] of b.sten) u[z * b.w + x] = -2; pos.forEach((p, i) => { if (p) for (const [x, z] of b.block[i].c) u[(z + p[1]) * b.w + x + p[0]] = i; }); return u; }
export function plats(b, u, i, x, z) { for (const [a, c] of b.block[i].c) { const q = x + a, w = z + c; if (q < 0 || w < 0 || q >= b.w || w >= b.h) return false; const v = u[w * b.w + q]; if (v !== -1 && v !== i) return false; } return true; }
export function utgang(b, u, i, x, z) { // riktningen ut om blocket står vid sin port och har fri väg, annars -1
  const o = b.block[i]; for (const g of b.port) {
    if (g.f !== o.f || (o.las && (o.las === 1) !== (g.d % 2 === 0))) continue; const [dx, dz] = RIKT[g.d]; let vid = false, ok = true;
    for (const [a, c] of o.c) { let q = x + a, w = z + c; const l = dx ? w : q; if (l < g.s || l >= g.s + g.n) { ok = false; break; } if (q + dx < 0 || w + dz < 0 || q + dx >= b.w || w + dz >= b.h) vid = true; for (q += dx, w += dz; q >= 0 && w >= 0 && q < b.w && w < b.h; q += dx, w += dz) { const v = u[w * b.w + q]; if (v !== -1 && v !== i) { ok = false; break; } } if (!ok) break; }
    if (ok && vid) return g.d;
  } return -1;
}
export function nabara(b, u, i, x0, z0) { // alla lägen blocket kan dras till, med vägen dit
  const l = [{ x: x0, z: z0, fran: -1 }], sett = new Set([z0 * 16 + x0]), las = b.block[i].las;
  for (let k = 0; k < l.length; k++) for (let d = 0; d < 4; d++) { if (las && (las === 1) !== (d % 2 === 0)) continue; const x = l[k].x + RIKT[d][0], z = l[k].z + RIKT[d][1]; if (sett.has(z * 16 + x) || x < 0 || z < 0 || !plats(b, u, i, x, z)) continue; sett.add(z * 16 + x); l.push({ x, z, fran: k }); } return l;
}
// Kortaste följden av drag som får ut något block. Ett block som är ute är aldrig i vägen, så det räcker att lösa ett i taget.
export function nasta(b, pos, tak = 2500) {
  const nyckel = p => String.fromCharCode(...p.map(q => q ? q[1] * 16 + q[0] + 1 : 0)), ko = [{ pos, fran: null }], sett = new Set([nyckel(pos)]);
  for (let k = 0; k < ko.length && k < tak; k++) {
    const s = ko[k], u = karta(b, s.pos), nya = [];
    for (let i = 0; i < s.pos.length; i++) { if (!s.pos[i]) continue; const l = nabara(b, u, i, ...s.pos[i]); for (const q of l) { if (utgang(b, u, i, q.x, q.z) >= 0) { const drag = [{ i, x: q.x, z: q.z, ut: true }]; for (let n = s; n.fran; n = n.fran) drag.unshift(n.drag); return drag; } if (q.fran >= 0) nya.push([i, q.x, q.z]); } }
    if (ko.length < tak) for (const [i, x, z] of nya) { const p = s.pos.slice(); p[i] = [x, z]; const n = nyckel(p); if (sett.has(n)) continue; sett.add(n); ko.push({ pos: p, fran: s, drag: { i, x, z } }); }
  } return null;
}
export function los(b, tak) { let pos = b.block.map(o => [o.x, o.z]), n = 0; while (pos.some(Boolean)) { const d = nasta(b, pos, tak); if (!d) return null; n += d.length; pos = pos.slice(); for (const q of d) pos[q.i] = q.ut ? null : [q.x, q.z]; } return n; }

export function kandidat([, , w, h, nf, antal, sten, las]) {
  const farger = blanda([0, 1, 2, 3, 4, 5, 6]).slice(0, nf), port = [], kant = [[], [], [], []];
  for (const f of farger) for (let t = 0; t < 40; t++) { const d = heltal(4), L = d % 2 ? w : h, n = 2 + (slump() < 0.4 ? 1 : 0), s = heltal(L - n + 1); if (kant[d].some(g => s < g.s + g.n && g.s < s + n)) continue; const g = { d, s, n, f }; kant[d].push(g); port.push(g); break; }
  if (port.length < nf) return null;
  const b = { w, h, port, block: [], sten: [] }; for (let i = 0; i < sten; i++) b.sten.push([1 + heltal(w - 2), 1 + heltal(h - 2)]);
  const pos = []; for (let t = 0; t < 260 && b.block.length < antal; t++) {
    let c = FORM[b.block.length < antal * 0.7 ? 1 + heltal(FORM.length - 1) : heltal(4)]; for (let r = heltal(4); r--;) c = vrid(c); const [bw, bh] = matt(c); if (bw > w || bh > h) continue;
    const l = c.length > 1 && slump() < las ? (bw === bh ? 1 + heltal(2) : bw > bh ? 1 : 2) : 0, g = blanda(port.slice()).sort((p, q) => b.block.filter(o => o.f === p.f).length - b.block.filter(o => o.f === q.f).length).find(g => (g.d % 2 ? bw : bh) <= g.n && !(l && (l === 1) !== (g.d % 2 === 0))); if (!g) continue;
    const o = { c, f: g.f, las: l }; b.block.push(o); const u = karta(b, pos), i = b.block.length - 1, fria = []; for (let z = 0; z <= h - bh; z++) for (let x = 0; x <= w - bw; x++) if (plats(b, u, i, x, z)) { if (l && (l === 1 ? z < g.s || z + bh > g.s + g.n : x < g.s || x + bw > g.s + g.n)) continue; if (utgang(b, u, i, x, z) < 0) fria.push([x, z]); }
    if (!fria.length) { b.block.pop(); continue; } const p = val(fria); pos.push(p); o.x = p[0]; o.z = p[1];
  }
  return b.block.length >= antal * 0.8 && farger.every(f => b.block.some(o => o.f === f)) ? b : null;
}
export function nyBana(id, ms = 1300) {
  const n = NIV.find(q => q[0] === id), [lo, hi] = n[8], t = performance.now(); let bast, bp = 1e9;
  while (!bast || performance.now() - t < ms) { const b = kandidat(n); if (!b) continue; const d = los(b, 700); if (!d) continue; const p = d < lo ? lo - d : d > hi ? d - hi : 0; if (p < bp) { bp = p; bast = b; b.drag = d; } if (!p) break; } return bast;
}

// ---- Utseende
const FA = ['r', 'y', 'b', 'g', 'p', 'k', 't'], TAK = { xlatt: 90, latt: 150, medel: 240, svar: 330, expert: 480 };
const form = (r, inat) => { const s = new T.Shape(); for (let i = 0; i < r.length; i++) i ? s.lineTo(...r[i]) : s.moveTo(...r[i]); if (inat) s.holes.push(inat); return s; };
const hörn = (n, r, vr = 0, r2 = r) => Array.from({ length: n }, (_, i) => { const a = vr + i * 2 * Math.PI / n, q = i % 2 ? r2 : r; return [Math.cos(a) * q, Math.sin(a) * q]; });
const cirkel = r => { const s = new T.Path(); s.absarc(0, 0, r, 0, 2 * Math.PI); return s; };
// Varje färg har också ett eget märke, så att man kan para ihop block och port utan att se färgen.
const MARKE = [() => { const s = new T.Shape(); s.absarc(0, 0, 0.18, 0, 2 * Math.PI); return s; }, () => form(hörn(3, 0.23, Math.PI / 2)), () => form(hörn(4, 0.23, Math.PI / 4)), () => form(hörn(10, 0.25, Math.PI / 2, 0.11)), () => { const s = new T.Shape(); s.absarc(0, 0, 0.21, 0, 2 * Math.PI); s.holes.push(cirkel(0.1)); return s; }, () => form([[-0.07, -0.21], [0.07, -0.21], [0.07, -0.07], [0.21, -0.07], [0.21, 0.07], [0.07, 0.07], [0.07, 0.21], [-0.07, 0.21], [-0.07, 0.07], [-0.21, 0.07], [-0.21, -0.07], [-0.07, -0.07]]), () => form(hörn(4, 0.24))];
function kontur(c, inn = 0.045, r = 0.17) { // rundad ytterkontur runt rutorna
  const har = (x, z) => c.some(q => q[0] === x && q[1] === z), ka = new Map(); for (const [x, z] of c) { if (!har(x, z - 1)) ka.set(`${x},${z}`, [[x, z], [x + 1, z], ...(ka.get(`${x},${z}`) || [])]); }
  const k = []; for (const [x, z] of c) { if (!har(x, z - 1)) k.push([[x, z], [x + 1, z]]); if (!har(x + 1, z)) k.push([[x + 1, z], [x + 1, z + 1]]); if (!har(x, z + 1)) k.push([[x + 1, z + 1], [x, z + 1]]); if (!har(x - 1, z)) k.push([[x, z + 1], [x, z]]); }
  const p = [k[0][0]]; let nu = k.shift(); while (k.length) { const kan = k.filter(q => q[0][0] === nu[1][0] && q[0][1] === nu[1][1]); if (!kan.length) break; const dx = nu[1][0] - nu[0][0], dz = nu[1][1] - nu[0][1]; const n = kan.sort((a, b) => (dx * (b[1][1] - b[0][1]) - dz * (b[1][0] - b[0][0])) - (dx * (a[1][1] - a[0][1]) - dz * (a[1][0] - a[0][0])))[0]; k.splice(k.indexOf(n), 1); p.push(n[0]); nu = n; }
  const h = p.filter((q, i) => { const a = p.at(i - 1), b = p[(i + 1) % p.length]; return (q[0] - a[0]) * (b[1] - q[1]) !== (q[1] - a[1]) * (b[0] - q[0]); });
  const inre = h.map((q, i) => { const a = h.at(i - 1), b = h[(i + 1) % h.length], u = [Math.sign(q[0] - a[0]), Math.sign(q[1] - a[1])], w = [Math.sign(b[0] - q[0]), Math.sign(b[1] - q[1])]; return { p: [q[0] - u[1] * inn - w[1] * inn, q[1] + u[0] * inn + w[0] * inn], u, w }; });
  const s = new T.Shape(); inre.forEach(({ p, u, w }, i) => { const a = [p[0] - u[0] * r, p[1] - u[1] * r], b = [p[0] + w[0] * r, p[1] + w[1] * r]; i ? s.lineTo(a[0], -a[1]) : s.moveTo(a[0], -a[1]); s.quadraticCurveTo(p[0], -p[1], b[0], -b[1]); }); s.closePath(); return s;
}
const platt = (s, y) => { const g = new T.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false, curveSegments: 10 }); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; };

export default {
  id: 'blockad', namn: 'Blockad', ingress: 'Skjut varje block ut genom porten med samma färg. Blocken står i vägen för varandra, så ordningen avgör.', forsta: 'Dra ett block med fingret till porten med samma färg och märke.', vinst: 'Vägen är fri!',
  farger: { bak: '#9ec9c4', yta: '#16353a', accent: '#ffcf4a' }, morka: { bak: '#14262a', yta: '#2f5058' }, lut: 68, maxPx: 96, demoTakt: 0.9, nivaer: NIV.map(([id, namn]) => ({ id, namn })), nyBana,
  poang: 'drag', drag: 'Visa ett meddelande när ett drag öppnar vägen för flera block', rader: [[['grans', 'Tidsgräns', 'Banan är slut när tiden tar slut. Avstängt: ta den tid du behöver', false]]],
  skapa(v) {
    v.r.localClippingEnabled = true; const H = 0.55, HB = 0.2, mg = MARKE.map(f => f()), geo = new Map(), mvit = new T.MeshBasicMaterial({ color: '#ffffff' });
    const pilg = (() => { const s = new T.Shape(); [[-0.36, 0], [-0.17, 0.17], [-0.17, 0.06], [0.17, 0.06], [0.17, 0.17], [0.36, 0], [0.17, -0.17], [0.17, -0.06], [-0.17, -0.06], [-0.17, -0.17]].forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); return platt(s, 0); })();
    let b, pos, obj, dra = null, drag = 0, visade = [], sek = -1; const X = x => x - b.w / 2, Z = z => z - b.h / 2;
    const kropp = c => { const k = JSON.stringify(c); if (!geo.has(k)) { const g = new T.ExtrudeGeometry(kontur(c), { depth: H - 0.12, bevelSize: 0.05, bevelOffset: -0.05, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 5 }); g.rotateX(-Math.PI / 2); g.translate(0, 0.06, 0); geo.set(k, g); } return geo.get(k); };
    const markg = mg.map(s => platt(s, 0));
    const fria = () => { const u = karta(b, pos); return pos.filter((p, i) => p && nabara(b, u, i, ...p).some(q => utgang(b, u, i, q.x, q.z) >= 0)).length; };
    const kvar = () => pos.filter(Boolean).length, tak = () => Math.max(TAK[b.niva] || 240, 0);
    const kor = (i, d) => { // ut genom porten: blocket klipps av vid portens ytterkant
      const o = obj[i], [dx, dz] = RIKT[d], innan = fria(); pos[i] = null; o.ute = true; const nu = fria() - innan + 1, [bw, bh] = matt(b.block[i].c), s = (dx ? bw : bh) + 0.7, x0 = o.g.position.x, z0 = o.g.position.z;
      const pl = new T.Plane(new T.Vector3(-dx, 0, -dz), (dx ? b.w : b.h) / 2 + 0.3); o.g.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.clippingPlanes = [pl]; m.material.clipShadows = true; } });
      v.ljud('sus'); v.traff(20, x0 + bw / 2, 0.8, z0 + bh / 2); if (nu >= 2) v.bast(`Bästa draget! ${nu} block till kan åka ut.`);
      const port = b.port.findIndex(g => g.f === b.block[i].f), pg = obj.portar[port]; v.tw(0.16 + s * 0.075, t => { const e = inut(t) * s; o.g.position.set(x0 + dx * e, HB, z0 + dz * e); pg.position.y = -0.1 * Math.sin(t * Math.PI); }, () => { v.grupp.remove(o.g); v.ljud('bort'); }); slack(); v.andrad(); if (!kvar()) v.klar(0.9);
    };
    const slack = () => { for (const m of visade) v.grupp.remove(m); visade = []; };
    const provUt = i => { const o = obj[i], d = utgang(b, karta(b, pos), i, ...pos[i]); if (d < 0) return false; if (dra) { dra = null; } o.g.position.set(X(pos[i][0]), HB, Z(pos[i][1])); o.vag = []; kor(i, d); return true; };
    const flyttaTill = (i, l, k) => { const o = obj[i], vag = []; for (let q = k; l[q].fran >= 0; q = l[q].fran) vag.unshift([l[q].x, l[q].z]); o.vag.push(...vag); pos[i] = [l[k].x, l[k].z]; };
    return {
      get ram() { return { x0: -b.w / 2 - 0.75, x1: b.w / 2 + 0.75, z0: -b.h / 2 - 0.8, z1: b.h / 2 + 0.7 }; },
      bygg(bana, l) {
        b = bana; pos = l ? l.pos.map(p => p && p.slice()) : b.block.map(o => [o.x, o.z]); drag = l ? l.drag : 0; dra = null; visade = []; sek = -1; const mork = v.mork, w = b.w, h = b.h;
        v.lagg(lada(w + 1.1, 0.12, h + 1.1, 0.4, 0.04), mork ? '#1d3238' : '#22424c'); for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) v.lagg(lada(0.94, 0.08, 0.94, 0.12, 0.02), M(mork ? '#2c4850' : '#3b616d', { cc: 0, ro: 0.8 }), X(x) + 0.5, 0.11, Z(z) + 0.5);
        const vagg = M(mork ? '#b9c9cc' : '#f1f5f4', { cc: 0.1, ro: 0.6 }), T0 = 0.42; obj = []; obj.portar = [];
        for (let d = 0; d < 4; d++) { const [dx, dz] = RIKT[d], L = d % 2 ? w : h, kx = dx * (w / 2 + T0 / 2 + 0.03), kz = dz * (h / 2 + T0 / 2 + 0.03); let s = 0; const bit = (a, e) => { if (e - a < 0.02) { const m = (a === 0 ? -1 : 1) * (L / 2 + T0 / 2 + 0.03); if (a === 0 || e === L) v.lagg(lada(T0, 0.7, T0, 0.12, 0.05), vagg, dx ? kx : m, 0.1, dx ? m : kz); return; } const q0 = a === 0 ? a - T0 - 0.03 : a + 0.03, q1 = e === L ? e + T0 + 0.03 : e - 0.03, m = (q0 + q1) / 2 - L / 2; if (dx) v.lagg(lada(T0, 0.7, q1 - q0, 0.12, 0.05), vagg, kx, 0.1, m); else v.lagg(lada(q1 - q0, 0.7, T0, 0.12, 0.05), vagg, m, 0.1, kz); };
          for (const g of b.port.filter(g => g.d === d).sort((p, q) => p.s - q.s)) { bit(s, g.s); s = g.s + g.n; const m = g.s + g.n / 2 - L / 2, gr = new T.Group(); v.lagg(dx ? lada(T0, 0.3, g.n - 0.06, 0.1, 0.05) : lada(g.n - 0.06, 0.3, T0, 0.1, 0.05), FA[g.f], 0, 0.1, 0, gr); const pr = v.lagg(markg[g.f], mvit, 0, 0.402, 0, gr); pr.scale.set(0.78, 1, 0.78); pr.castShadow = false; for (const e of [-1, 1]) { const o = v.lagg(new T.CylinderGeometry(0.11, 0.11, 0.012, 3), mvit, dx ? 0 : e * (g.n / 2 - 0.42), 0.408, dx ? e * (g.n / 2 - 0.42) : 0, gr); o.rotation.y = Math.PI / 2 - Math.atan2(dz, dx) - Math.PI / 2 + Math.PI / 2; o.castShadow = false; } gr.position.set(dx ? kx : m, 0, dx ? m : kz); v.grupp.add(gr); obj.portar[b.port.indexOf(g)] = gr; } bit(s, L); }
        for (const [x, z] of b.sten) v.lagg(lada(0.94, 0.62, 0.94, 0.16, 0.08), vagg, X(x) + 0.5, 0.15, Z(z) + 0.5);
        b.block.forEach((o, i) => { if (!pos[i]) { obj[i] = { ute: true }; return; } const g = new T.Group(); v.lagg(kropp(o.c), M(FA[o.f], { ro: 0.35 }), 0, 0, 0, g); const [bw, bh] = matt(o.c), mitt = o.c.slice().sort((p, q) => Math.hypot(p[0] + 0.5 - bw / 2, p[1] + 0.5 - bh / 2) - Math.hypot(q[0] + 0.5 - bw / 2, q[1] + 0.5 - bh / 2)); const mk = v.lagg(markg[o.f], mvit, mitt[0][0] + 0.5, H + 0.002, mitt[0][1] + 0.5, g); mk.castShadow = false;
          if (o.las) { const c = mitt.slice(1).sort((p, q) => Math.abs(o.las === 1 ? p[1] - mitt[0][1] : p[0] - mitt[0][0]) - Math.abs(o.las === 1 ? q[1] - mitt[0][1] : q[0] - mitt[0][0]))[0], p = v.lagg(pilg, mvit, c[0] + 0.5, H + 0.002, c[1] + 0.5, g); p.castShadow = false; if (o.las === 2) p.rotation.y = Math.PI / 2; }
          g.position.set(X(pos[i][0]), HB, Z(pos[i][1])); v.grupp.add(g); obj[i] = { g, vag: [], off: [0, 0] }; });
      },
      lage: () => ({ pos: pos.map(p => p && p.slice()), drag }), info: () => { const n = kvar(), t = Math.max(0, Math.ceil(tak() - v.sek)); return `${n} block kvar${v.opt.grans ? `  ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` : ''}`; },
      ned(pk) { const [x, z] = pk(HB + H), fx = x + b.w / 2, fz = z + b.h / 2; let bi = -1, bd = 0.4; pos.forEach((p, i) => { if (!p) return; for (const [a, c] of b.block[i].c) { const d = Math.max(Math.abs(fx - p[0] - a - 0.5), Math.abs(fz - p[1] - c - 0.5)) - 0.5; if (d < bd) { bd = d; bi = i; } } }); if (bi < 0) return; slack(); dra = { i: bi, x: fx - pos[bi][0], z: fz - pos[bi][1], fore: false, start: pos[bi].join() }; obj[bi].lyft = true; v.ljud('tryck'); },
      flytt(pk) {
        if (!dra) return; const [x, z] = pk(HB + H), i = dra.i, tx = x + b.w / 2 - dra.x, tz = z + b.h / 2 - dra.z, u = karta(b, pos), [cx, cz] = pos[i], l = nabara(b, u, i, cx, cz); let k = 0, bd = Math.hypot(l[0].x - tx, l[0].z - tz) - 0.08; l.forEach((q, n) => { const d = Math.hypot(q.x - tx, q.z - tz); if (d < bd) { bd = d; k = n; } });
        if (k) { if (!dra.fore) { dra.fore = true; v.fore(); drag++; } flyttaTill(i, l, k); }
        const [nx, nz] = pos[i], o = obj[i], las = b.block[i].las, ax = tx - nx, az = tz - nz, kan = (a, c) => plats(b, u, i, nx + a, nz + c); let q = [0, 0]; const vx = las !== 2 && ax && kan(Math.sign(ax), 0), vz = las !== 1 && az && kan(0, Math.sign(az)); if (vx && (!vz || Math.abs(ax) >= Math.abs(az))) q = [Math.max(-0.5, Math.min(0.5, ax)), 0]; else if (vz) q = [0, Math.max(-0.5, Math.min(0.5, az))]; o.off = q;
      },
      upp() { if (!dra) return; const i = dra.i, o = obj[i], bytt = dra.fore; o.off = [0, 0]; o.lyft = false; dra = null; if (utgang(b, karta(b, pos), i, ...pos[i]) >= 0) { if (!bytt) { v.fore(); drag++; } o.vantar = true; } else { if (!bytt) v.miss(); else v.andrad(); } },
      tick(dt) {
        pos.forEach((p, i) => { const o = obj[i]; if (!p || o.ute) return; const g = o.g.position; let s = dt * 30; if (dra?.i === i && !o.vag.length && dra.fore && utgang(b, karta(b, pos), i, ...p) >= 0) { o.lyft = false; o.off = [0, 0]; o.vantar = true; dra = null; }
          for (; o.vag.length && s > 0;) { const [x, z] = o.vag[0], tx = X(x), tz = Z(z), d = Math.hypot(tx - g.x, tz - g.z); if (d <= s) { g.x = tx; g.z = tz; s -= d; o.vag.shift(); } else { g.x += (tx - g.x) / d * s; g.z += (tz - g.z) / d * s; s = 0; } v.vakna(); }
          if (!o.vag.length) { const tx = X(p[0] + o.off[0]), tz = Z(p[1] + o.off[1]), e = 1 - Math.exp(-dt * 28); if (Math.abs(tx - g.x) + Math.abs(tz - g.z) > 0.002) { g.x += (tx - g.x) * e; g.z += (tz - g.z) * e; v.vakna(); } if (o.vantar && Math.abs(tx - g.x) + Math.abs(tz - g.z) < 0.05) { o.vantar = false; provUt(i); return; } }
          const ty = HB + (o.lyft ? 0.09 : 0); if (Math.abs(ty - g.y) > 0.002) { g.y += (ty - g.y) * (1 - Math.exp(-dt * 20)); v.vakna(); } });
        if (v.opt.grans && !v.demo && kvar()) { const t = Math.ceil(tak() - v.sek); if (t !== sek) { sek = t; v.hud(); } if (t <= 0) v.fast('Tiden är ute', `${kvar()} block stod kvar. Prova igen, eller stäng av tidsgränsen i inställningarna.`, 0.1, true); }
      },
      vaxla(k) { if (k === 'grans') sek = -1; },
      tips() {
        const d = nasta(b, pos, 6000); if (!d) return v.medd('Hittar ingen snabb väg härifrån. Ångra några steg och prova igen.', 4500); slack(); const q = d[0], o = obj[q.i], sam = q.x === pos[q.i][0] && q.z === pos[q.i][1], m = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false });
        if (!sam) for (const [x, z] of b.block[q.i].c) { const r = v.lagg(lada(0.8, 0.03, 0.8, 0.1, 0.01), m, X(q.x + x) + 0.5, 0.2, Z(q.z + z) + 0.5); r.castShadow = r.receiveShadow = false; visade.push(r); } v.tw(1.6, t => { if (pos[q.i] && !o.lyft) o.g.position.y = HB + Math.abs(Math.sin(t * Math.PI * 3)) * 0.3; });
        v.medd(q.ut ? 'Det gungande blocket kan åka ut genom sin port.' : 'Flytta det gungande blocket till de ljusa rutorna.', 4500);
      },
      drag() { const d = nasta(b, pos, 6000); if (!d) return v.medd('Hittar ingen snabb väg härifrån. Ångra några steg och prova igen.', 4500); const q = d[0], l = nabara(b, karta(b, pos), q.i, ...pos[q.i]), k = l.findIndex(p => p.x === q.x && p.z === q.z); slack(); v.fore(); drag++; if (k > 0) flyttaTill(q.i, l, k); if (q.ut) obj[q.i].vantar = true; v.andrad(); },
      demo() { if (kvar() && !obj.some(o => o.vag?.length || o.vantar)) this.drag(); },
    };
  },
};
