// Trippel-bricka: plocka brickor till raden, tre lika försvinner, raden rymmer sju.
import { T, M, lada, heltal, val, slump, blanda, ut, inut } from './skal.js';
const RAD = 7;
//            id        namn        bredd rader lager bilder antal  mål för en spelare som bara tar det närmaste
const NIV = [['xlatt', 'Extra lätt', 5, 5, 2, 6, 24, [0.9, 1]], ['latt', 'Lätt', 5, 6, 3, 8, 42, [0.6, 0.95]], ['medel', 'Medel', 6, 7, 4, 10, 66, [0.3, 0.6]], ['svar', 'Svår', 6, 8, 5, 12, 90, [0.1, 0.3]], ['expert', 'Expert', 7, 8, 6, 14, 120, [0.02, 0.1]]];

export function tacker(b) { return b.map((p, i) => b.flatMap((q, j) => q.l > p.l && Math.abs(q.x - p.x) < 0.99 && Math.abs(q.z - p.z) < 0.99 ? [j] : [])); }
export function lagtill(rad, i, t) { // lägg brickan intill sina likar, ger borttagna om det blev tre
  let p = -1; rad.forEach((r, k) => { if (t[r] === t[i]) p = k; }); rad.splice(p < 0 ? rad.length : p + 1, 0, i); const l = rad.filter(r => t[r] === t[i]); if (l.length < 3) return null; for (const r of l) rad.splice(rad.indexOf(r), 1); return l;
}
function spela(t, ov, borta, rad, slarv) { // spela klart från ett läge, ger första draget eller -1 om raden blir full
  borta = borta.slice(); rad = rad.slice(); let forsta = -1, kvar = borta.filter(x => !x).length;
  while (kvar) {
    let bi = -1, bp = -9; const fria = [], n = {}, r = {}; for (let i = 0; i < t.length; i++) if (!borta[i] && ov[i].every(j => borta[j])) { fria.push(i); n[t[i]] = (n[t[i]] || 0) + 1; } for (const i of rad) r[t[i]] = (r[t[i]] || 0) + 1;
    for (const i of fria) { const a = r[t[i]] || 0, p = (a === 2 ? 6 : a === 1 ? (n[t[i]] > 1 ? 4 : 1.5) : n[t[i]] > 2 ? 3 : n[t[i]] > 1 ? 1 : 0) + slump() * slarv; if (p > bp) { bp = p; bi = i; } }
    if (forsta < 0) forsta = bi; borta[bi] = 1; kvar--; lagtill(rad, bi, t); if (rad.length >= RAD) return -1;
  } return forsta;
}
export function andel(t, ov, g = 40) { let n = 0; const o = t.map(() => 0); for (let i = 0; i < g; i++) if (spela(t, ov, o, [], 1) >= 0) n++; return n / g; }
function kandidat([, , w, h, lager, typer, antal]) {
  let b = []; for (let l = 0; l < lager; l++) { const W = w - (l % 2), H = h - (l % 2), tat = 0.92 - l * 0.09; for (let z = 0; z < H; z++) for (let x = 0; x < Math.ceil(W / 2); x++) { if (slump() > tat) continue; const X = x - (W - 1) / 2, Z = z - (H - 1) / 2; for (const q of X ? [X, -X] : [0]) if (!l || b.some(p => p.l === l - 1 && Math.abs(p.x - q) < 0.99 && Math.abs(p.z - Z) < 0.99)) b.push({ x: q, z: Z, l }); } }
  for (; b.length > antal || b.length % 3;) { const ov = tacker(b), f = b.map((_, i) => i).filter(i => !ov[i].length); b.splice(val(f), 1); }
  // Dela ut bilder längs en tänkt plockordning där raden aldrig blir full: alltså alltid lösbart.
  const ov = tacker(b), borta = b.map(() => 0), t = b.map(() => -1), alla = blanda([...Array(14).keys()]).slice(0, typer), oppna = []; let grupper = b.length / 3, fyllda = 0, nasta = [];
  for (let k = 0; k < b.length; k++) {
    const i = val(b.map((_, i) => i).filter(i => !borta[i] && ov[i].every(j => borta[j]))); borta[i] = 1; let g; const f2 = oppna.filter(g => g.n === 2);
    if (grupper && (!oppna.length || (fyllda <= 4 && slump() < 0.62))) { if (!nasta.length) nasta = blanda(alla.slice()); g = { t: nasta.pop(), n: 0 }; oppna.push(g); grupper--; } else g = fyllda >= 5 && f2.length ? val(f2) : val(oppna);
    t[i] = g.t; g.n++; fyllda++; if (g.n === 3) { oppna.splice(oppna.indexOf(g), 1); fyllda -= 3; }
  }
  return { b, t, ov };
}
export function nyBana(id, ms = 900) {
  const n = NIV.find(q => q[0] === id), [lo, hi] = n[7], s = performance.now(); let bast, bp = 9;
  while (!bast || performance.now() - s < ms) { const k = kandidat(n), a = andel(k.t, k.ov); if (!a) continue; const d = a < lo ? lo - a : a > hi ? a - hi : 0; if (d < bp) { bp = d; bast = { w: n[2], h: n[3], b: k.b, t: k.t, andel: a }; } if (!d) break; } return bast;
}

// ---- Bilderna på brickorna, ritade i en 128-ruta
const ring = (q, x, y, r, f) => { q.fillStyle = f; q.beginPath(); q.arc(x, y, r, 0, 7); q.fill(); }, oval = (q, x, y, a, b, r, f) => { q.fillStyle = f; q.beginPath(); q.ellipse(x, y, a, b, r, 0, 7); q.fill(); }, form = (q, f, p) => { q.fillStyle = f; q.fill(new Path2D(p)); }, linje = (q, f, w, p) => { q.strokeStyle = f; q.lineWidth = w; q.lineCap = q.lineJoin = 'round'; q.stroke(new Path2D(p)); };
const BILD = [
  q => { linje(q, '#3b6b3a', 5, 'M62 26C58 40 50 50 44 60M62 26C68 40 76 50 82 62'); oval(q, 84, 26, 22, 10, -0.4, '#2c9a50'); ring(q, 42, 76, 22, '#c8202b'); ring(q, 84, 80, 22, '#d9333a'); ring(q, 35, 69, 5, '#ff9c9c'); ring(q, 77, 73, 5, '#ffb0b0'); },
  q => { form(q, '#6d4a33', 'M56 94h16v18H56z'); form(q, '#1f6b45', 'M64 40 106 98H22z'); form(q, '#2c8757', 'M64 26 98 72H30z'); form(q, '#3ba36c', 'M64 12 88 46H40z'); },
  q => { form(q, '#b5321f', 'M28 58h72v52H28z'); form(q, '#fff', 'M55 76h18v34H55zM35 68h14v14H35zM79 68h14v14H79z'); form(q, '#2f3a44', 'M64 18 114 62H14z'); form(q, '#2f3a44', 'M86 20h12v24H86z'); },
  q => { oval(q, 56, 64, 40, 24, 0, '#2f8fb5'); form(q, '#2f8fb5', 'M84 64 118 38v52z'); form(q, '#56b4d6', 'M22 72c14 20 50 22 68 2-20 8-48 8-68-2z'); ring(q, 36, 57, 7, '#fff'); ring(q, 35, 57, 3.5, '#111'); linje(q, '#1d6f90', 4, 'M54 48c6 10 6 22 0 32'); },
  q => { linje(q, '#f2a30f', 10, 'M64 12v10M64 106v10M12 64h10M106 64h10M27 27l7 7M94 94l7 7M101 27l-7 7M34 94l-7 7'); ring(q, 64, 64, 29, '#f7b915'); },
  q => { for (let i = 0; i < 6; i++) { q.save(); q.translate(64, 64); q.rotate(i * Math.PI / 3); linje(q, '#4b9ed6', 8, 'M0 0V-48M0-30l-13-11M0-30l13-11'); q.restore(); } },
  q => { form(q, '#f3e7d0', 'M48 62h32c-2 18 0 30 8 46H40c8-16 10-28 8-46z'); form(q, '#d3322c', 'M12 66C14 32 36 16 64 16s50 16 52 50c-30 10-74 10-104 0z'); ring(q, 42, 42, 8, '#fff'); ring(q, 74, 34, 9, '#fff'); ring(q, 94, 54, 7, '#fff'); ring(q, 60, 58, 6, '#fff'); },
  q => { oval(q, 64, 100, 52, 13, 0, '#cfd8de'); oval(q, 64, 72, 40, 32, 0, '#a08c7c'); oval(q, 56, 62, 20, 13, -0.4, '#b8a596'); form(q, '#f7d555', 'M58 34l26 6-5 17-26-6z'); ring(q, 104, 90, 8, '#c8202b'); ring(q, 92, 98, 8, '#d9333a'); },
  q => { linje(q, '#5c6b78', 6, 'M50 28c-6-8 6-10 0-18M72 28c-6-8 6-10 0-18'); linje(q, '#1f63cf', 11, 'M92 56c22-4 22 30-6 28'); form(q, '#1f63cf', 'M20 40h74v34c0 22-14 34-37 34S20 96 20 74z'); form(q, '#5b3a26', 'M26 40h62v9H26z'); },
  q => { form(q, '#d3322c', 'M44 14h40v52c12-14 30-8 26 8-4 18-18 26-24 40H44c-10-16-10-32-8-52z'); form(q, '#fff', 'M36 98h56v18H36z'); linje(q, '#fff', 6, 'M46 44l8-8 8 8 8-8 8 8'); },
  q => { form(q, '#a8663a', 'M10 82h108c-6 22-18 30-32 30H42C26 112 16 104 10 82z'); form(q, '#e9edf0', 'M60 12v62H18z'); form(q, '#f7b915', 'M68 24v50h36z'); linje(q, '#5c3a22', 6, 'M64 10v72'); },
  q => { form(q, '#ee7a22', 'M66 8c4 24 36 34 36 68 0 24-16 38-38 38S26 100 26 78c0-18 12-26 16-42 8 6 12 12 14 20 8-12 12-28 10-48z'); form(q, '#f7c93a', 'M66 58c2 12 18 18 18 34 0 12-8 20-20 20s-20-8-20-20c0-10 8-14 10-22 4 2 6 6 7 9 3-6 6-12 5-21z'); },
  q => { form(q, '#7d48bd', 'M82 14C44 14 20 38 20 68s24 48 52 46c18-1 32-10 40-22-40 8-66-32-30-78z'); form(q, '#f7b915', 'M98 26l5 12 13 1-10 8 3 13-11-7-11 7 3-13-10-8 13-1z'); },
  q => { form(q, '#7da342', 'M64 10C100 34 108 72 64 108 20 72 28 34 64 10z'); linje(q, '#4f7224', 5, 'M64 26v92M64 56l18-14M64 56 46 42M64 80l20-16M64 80 44 64'); },
];

export default {
  id: 'trippelbricka', namn: 'Trippel-bricka', ingress: 'Plocka brickor från högen. Tre likadana försvinner, men raden har bara sju platser.', forsta: 'Tryck på en ljus bricka så hamnar den i raden. Samla tre likadana.', vinst: 'Högen är borta!',
  farger: { bak: '#5a7fb0', yta: '#22395a', accent: '#ffd35c' }, morka: { bak: '#1c2736', yta: '#3b5270' }, poang: 'drag', drag: 'Visa ett meddelande när du räddar en nästan full rad', lut: 70, demoTakt: 0.6, nivaer: NIV.map(([id, namn]) => ({ id, namn })), nyBana,
  skapa(v) {
    const S = 1.04, LH = 0.3, bas = lada(1, 0.2, 1, 0.16, 0.05), topp = lada(1, 0.24, 1, 0.16, 0.06), pl = new T.PlaneGeometry(0.8, 0.8).rotateX(-Math.PI / 2);
    const bm = BILD.map(f => { const c = document.createElement('canvas'); c.width = c.height = 192; const q = c.getContext('2d'); q.scale(1.5, 1.5); f(q); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return [new T.MeshBasicMaterial({ map: t, transparent: true }), new T.MeshBasicMaterial({ map: t, transparent: true, color: '#8f8b83', opacity: 0.8 })]; });
    const LJUS = M('#fffaf0', { ro: 0.35 }), MORK = M('#aaa596', { ro: 0.6, cc: 0.1 }), KANT = M('#2f8a68'), KANTM = M('#25604b');
    let b, ov, borta, rad, obj; const rz = () => b.h * S / 2 + 1.35, slot = i => [(i - (RAD - 1) / 2) * 1.06, 0.14, rz()], fri = i => !borta[i] && ov[i].every(j => borta[j]);
    const ljusa = () => obj.forEach((o, i) => { if (!o || o.irad) return; const f = fri(i) ? 0 : 1; if (o.f === f) return; o.f = f; o.topp.material = f ? MORK : LJUS; o.bas.material = f ? KANTM : KANT; o.bild.material = bm[b.t[i]][f]; });
    const flytta = (o, [x, y, z], d, bage, klart) => { const p = o.g.position.clone(), nr = o.nr = (o.nr || 0) + 1; v.tw(d, t => { if (o.nr !== nr) return; const e = inut(t); o.g.position.set(p.x + (x - p.x) * e, p.y + (y - p.y) * e + Math.sin(t * Math.PI) * bage, p.z + (z - p.z) * e); }, klart); };
    const rada = () => rad.forEach((r, k) => { const o = obj[r]; if (o.k !== k) { o.k = k; flytta(o, slot(k), o.ny ? 0.28 : 0.16, o.ny ? 1.6 : 0); o.ny = false; } });
    const ta = i => {
      if (rad.length >= RAD) return; v.fore(); borta[i] = 1; const o = obj[i]; o.irad = o.ny = true; const fore = rad.slice(), tre = lagtill(rad, i, b.t); v.ljud('tryck');
      if (tre) { const alla = fore.slice(); let p = -1; fore.forEach((r, k) => { if (b.t[r] === b.t[i]) p = k; }); alla.splice(p + 1, 0, i); alla.forEach((r, k) => { const q = obj[r]; q.k = k; flytta(q, slot(k), q.ny ? 0.28 : 0.14, q.ny ? 1.6 : 0); q.ny = false; });
        v.tw(0.3, () => { }, () => { v.ljud('trippel'); v.traff(30, obj[tre[1]].g.position.x, 0.6, rz()); if (fore.length >= 6) v.bast('Bästa draget! Räddad i sista stund.'); for (const r of tre) { const q = obj[r]; q.nr = -1; v.tw(0.2, t => { q.g.scale.setScalar(Math.max(0.01, (1 + Math.sin(t * Math.PI) * 0.25) * (1 - ut(t)))); q.g.position.y = 0.14 + t * 0.9; }, () => v.grupp.remove(q.g)); } v.tw(0.12, () => { }, rada); });
      } else rada();
      ljusa(); v.andrad(); if (borta.every(Boolean) && !rad.length) v.klar(0.8); else if (rad.length >= RAD) v.fast('Raden är full', 'Det finns ingen plats för fler brickor.', 0.6);
    };
    return {
      get ram() { const x = Math.max(b.w * S / 2 + 0.4, RAD * 0.53 + 0.3); return { x0: -x, x1: x, z0: -b.h * S / 2 - 0.9, z1: rz() + 0.85 }; },
      bygg(bana, l) {
        b = bana; ov = tacker(b.b); borta = l ? l.borta.slice() : b.b.map(() => 0); rad = l ? l.rad.slice() : []; const RB = RAD * 1.06 + 0.2; v.lagg(lada(RB, 0.13, 1.26, 0.26, 0.04), '#2b486f', 0, 0, rz()); for (let i = 0; i < RAD; i++) { const [x, , z] = slot(i); v.lagg(lada(0.98, 0.02, 1.02, 0.17, 0.005), '#3b5f8e', x, 0.125, z); }
        obj = b.b.map((p, i) => { const irad = rad.indexOf(i); if (borta[i] && irad < 0) return null; const g = new T.Group(), o = { g, f: -1, irad: irad >= 0, k: irad }; o.bas = v.lagg(bas, KANT, 0, 0, 0, g); o.topp = v.lagg(topp, LJUS, 0, 0.1, 0, g); o.bild = v.lagg(pl, bm[b.t[i]][0], 0, 0.345, 0, g); o.bild.castShadow = false; if (irad >= 0) g.position.set(...slot(irad)); else g.position.set(p.x * S, p.l * LH, p.z * S); v.grupp.add(g); return o; }); ljusa();
      },
      lage: () => ({ borta: borta.slice(), rad: rad.slice() }), info: () => { const n = borta.filter(x => !x).length; return n ? `${n} brickor kvar` : 'Sista trippeln'; },
      ned(pk) { let bi = -1, bl = -1, gra = -1; b.b.forEach((p, i) => { if (borta[i]) return; const [x, z] = pk(p.l * LH + 0.34), d = Math.max(Math.abs(x - p.x * S), Math.abs(z - p.z * S)); if (d < 0.54 && p.l > bl) { bl = p.l; bi = i; } }); if (bi < 0) return; if (fri(bi)) return ta(bi); const o = obj[bi], x0 = b.b[bi].x * S; v.ljud('nej'); v.tw(0.25, t => { o.g.position.x = x0 + Math.sin(t * Math.PI * 4) * 0.05 * (1 - t); }); },
      tips() { const s = performance.now(); let i = -1; for (let k = 0; i < 0 && performance.now() - s < 400; k++) i = spela(b.t, ov, borta, rad, 0.3 + (k % 10) * 0.7); if (i < 0) return v.medd('Hittar ingen väg vidare härifrån. Ångra ett steg och prova igen.', 4500); const g = obj[i].g, y = g.position.y; v.tw(1.6, t => { if (borta[i]) return; g.position.y = y + Math.abs(Math.sin(t * Math.PI * 3)) * 0.45; }); v.medd('Ta brickan som hoppar.'); },
      drag() { const i = spela(b.t, ov, borta, rad, 0.4); let k = i; for (let n = 0; k < 0 && n < 300; n++) k = spela(b.t, ov, borta, rad, 0.3 + (n % 10) * 0.7); if (k < 0) v.medd('Hittar ingen väg vidare härifrån. Ångra ett steg och prova igen.', 4500); else ta(k); },
      demo() { const i = spela(b.t, ov, borta, rad, 0.4); const f = b.t.map((_, i) => i).filter(fri); if (i >= 0) ta(i); else if (f.length) ta(val(f)); },
    };
  },
};
