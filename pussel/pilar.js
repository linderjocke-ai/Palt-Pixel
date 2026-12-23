// Pilknuten: tryck ut pilarna i rätt ordning.
import { T, M, lada, FARG, heltal, val, slump, ut } from './skal.js';
const RIKT = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const NIV = [['xlatt', 'Extra lätt', 6, 8, 5], ['latt', 'Lätt', 8, 11, 7], ['medel', 'Medel', 11, 15, 10], ['svar', 'Svår', 13, 19, 14], ['expert', 'Expert', 16, 23, 18]];

// Pilarna läggs i den ordning de kan köra ut. En ny pils väg får bara korsa rutor som redan är upptagna
// av pilar som försvinner före den. Därför går brädet alltid att tömma, och nästan varje ruta fylls.
export function nyBana(id) {
  const [, , w, h, max] = NIV.find(n => n[0] === id), upp = Array.from({ length: h }, () => Array(w).fill(-1)), inne = (x, z) => x >= 0 && z >= 0 && x < w && z < h, pilar = [];
  const fria = (x, z, d) => { let n = 0; for (let a = x + RIKT[d][0], b = z + RIKT[d][1]; inne(a, b); a += RIKT[d][0], b += RIKT[d][1]) { if (upp[b][a] < 0) return -1; n++; } return n; };
  for (;;) {
    const kan = []; for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) if (upp[z][x] < 0) for (let d = 0; d < 4; d++) { const bx = x - RIKT[d][0], bz = z - RIKT[d][1]; if (!inne(bx, bz) || upp[bz][bx] >= 0) continue; const n = fria(x, z, d); if (n >= 0) kan.push({ x, z, d, p: Math.min(n, 6) * 0.25 + slump() * 1.5 }); }
    if (!kan.length) break; const { x, z, d } = kan.sort((a, b) => b.p - a.p)[0], nr = pilar.length, c = [[x, z], [x - RIKT[d][0], z - RIKT[d][1]]]; for (const [a, b] of c) upp[b][a] = nr;
    const langd = 3 + heltal(max - 2); let r = (d + 2) % 4;
    while (c.length < langd) { // kroppen växer bakåt, gärna in i trånga hörn så att inga rutor blir över
      const [a, b] = c.at(-1), v = RIKT.map(([i, j], e) => ({ e, a: a + i, b: b + j })).filter(q => inne(q.a, q.b) && upp[q.b][q.a] < 0);
      if (!v.length) break; for (const q of v) q.p = RIKT.filter(([i, j]) => inne(q.a + i, q.b + j) && upp[q.b + j][q.a + i] < 0).length + slump() * 1.6 - (q.e === r ? 0.7 : 0);
      const q = v.sort((m, n) => m.p - n.p)[0]; r = q.e; c.push([q.a, q.b]); upp[q.b][q.a] = nr;
    }
    pilar.push({ c: c.reverse(), d, f: slump() < 0.5 ? 's' : val(['r', 'b', 'g', 'o', 'p']) });
  }
  return { w, h, pilar };
}
export const stopp = (b, borta, p) => { // antal fria steg framåt, eller -1 om vägen är öppen
  const upp = new Set(); b.pilar.forEach((q, i) => { if (!borta[i]) for (const c of q.c) upp.add(c + ''); }); let [x, z] = p.c.at(-1), n = 0;
  for (; ;) { x += RIKT[p.d][0]; z += RIKT[p.d][1]; if (x < 0 || z < 0 || x >= b.w || z >= b.h) return -1; if (upp.has(x + ',' + z)) return n; n++; }
};

class Linje extends T.Curve { constructor(p, a, b) { super(); this.p = p; this.a = a; this.b = b; } getPoint(t, o = new T.Vector3()) { const [x, z] = this.p.vid(this.a + (this.b - this.a) * t); return o.set(x, 0.26, z); } getPointAt(t, o) { return this.getPoint(t, o); } }
function spar(c, d, fram) { // rundad väg genom rutorna, förlängd rakt fram
  const [hx, hz] = c.at(-1), p = [...c, [hx + RIKT[d][0] * fram, hz + RIKT[d][1] * fram]], l = [[p[0][0], p[0][1]]];
  for (let i = 1; i < p.length - 1; i++) { const a = p[i - 1], b = p[i], q = p[i + 1], n = Math.hypot(q[0] - b[0], q[1] - b[1]), s = [b[0] + (a[0] - b[0]) * 0.36, b[1] + (a[1] - b[1]) * 0.36], e = [b[0] + (q[0] - b[0]) * 0.36 / n, b[1] + (q[1] - b[1]) * 0.36 / n]; for (let j = 0; j <= 6; j++) { const t = j / 6, u = 1 - t; l.push([u * u * s[0] + 2 * u * t * b[0] + t * t * e[0], u * u * s[1] + 2 * u * t * b[1] + t * t * e[1]]); } }
  l.push(p.at(-1)); const m = [0]; for (let i = 1; i < l.length; i++) m[i] = m[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]);
  return { langd: m.at(-1), kropp: m.at(-1) - fram, vid(s) { let i = 1; while (i < l.length - 1 && m[i] < s) i++; const t = (s - m[i - 1]) / (m[i] - m[i - 1] || 1), a = l[i - 1], b = l[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; } };
}

export default {
  id: 'pilknuten', namn: 'Pilknuten', ingress: 'Tryck ut alla pilar i rätt ordning. En pil kan bara åka om vägen framför den är fri.', forsta: 'Tryck på en pil med fri väg ut. Pilen åker åt det håll spetsen pekar.', vinst: 'Knuten är löst!',
  farger: { bak: '#f6c637', yta: '#22303e', accent: '#f6c637' }, himmel: '#c9b98a', lut: 74, utanAngra: true, morka: { bak: '#1b242c', yta: '#3a4958' }, poang: 'drag', drag: 'Visa ett meddelande när en pil gör många andra fria', rader: [[['hjartan', 'Tre hjärtan', 'Spelet är slut efter tre krockar. Avstängt: krocka hur mycket du vill', true]]], demoTakt: 0.7, nivaer: NIV.map(([id, namn]) => ({ id, namn })), nyBana,
  skapa(v) {
    const bol = new T.SphereGeometry(0.15, 12, 10), kon = new T.ConeGeometry(0.34, 0.5, 20); let b, borta, fel, obj = []; const u = p => [p[0] - (b.w - 1) / 2, p[1] - (b.h - 1) / 2];
    const rita = (o, s) => { // pilen flyttad s steg längs sin väg
      const a = s, e = o.sp.kropp + s, k = new Linje(o.sp, a, e - 0.12), g = new T.TubeGeometry(k, Math.max(8, Math.round((e - a) * 5)), 0.15, 9); o.kropp.geometry.dispose(); o.kropp.geometry = g;
      const [x, z] = o.sp.vid(a), [hx, hz] = o.sp.vid(e), [d, f] = RIKT[o.p.d]; o.svans.position.set(x, 0.26, z); o.huv.position.set(hx + d * 0.06, 0.26, hz + f * 0.06);
    };
    const F = f => v.mork ? { s: '#dfe6ec', b: '#4f93f5', p: '#a274e0', r: '#f0524b', g: '#3fbd6b' }[f] || f : f;
    const farga = (o, f) => { for (const m of [o.kropp, o.svans, o.huv]) m.material = M(F(f)); };
    const kan = () => b.pilar.map((p, i) => i).filter(i => !borta[i] && !obj[i].ror && stopp(b, borta, b.pilar[i]) < 0);
    const tryck = i => {
      const o = obj[i], p = b.pilar[i], n = stopp(b, borta, p); if (o.ror) return; o.ror = true;
      if (n < 0) {
        const innan = kan().length; borta[i] = 1; const nya = kan().length - innan + 1, [hx, hz] = u(p.c.at(-1)); v.traff(10, hx, 0.3, hz); if (nya >= 3) v.bast(`Bästa draget! ${nya} pilar blev fria.`); v.ljud('sus'); let s = 0, f = 4; const slut = o.sp.langd - o.sp.kropp; v.andrad();
        v.tw(slut / 26 + 0.25, (t, dt) => { f = Math.min(34, f + dt * 90); s = Math.min(slut, s + f * dt); rita(o, s); }, () => { for (const m of [o.kropp, o.svans, o.huv]) v.grupp.remove(m); o.kropp.geometry.dispose(); });
        if (borta.every(Boolean)) v.klar(0.7);
      } else {
        fel++; v.miss(); farga(o, 'r'); v.andrad(); const s = n + 0.22; let slag = 0;
        v.tw(0.28 + n * 0.05, t => { if (t > 0.45 && !slag) { slag = 1; v.ljud('nej'); } rita(o, s * (t < 0.45 ? (t / 0.45) ** 2 : 1 - ut((t - 0.45) / 0.55))); }, () => { o.ror = false; farga(o, p.f); });
        if (v.opt.hjartan && fel >= 3) v.fast('Tre krockar', 'Pilarna kommer åt varandra. Leta efter en pil som har fri väg ända ut.', 0.7);
      }
    };
    return {
      get ram() { return { x0: -b.w / 2 - 0.75, x1: b.w / 2 + 0.75, z0: -b.h / 2 - 0.75, z1: b.h / 2 + 0.75 }; },
      bygg(bana, l) {
        b = bana; borta = l ? l.borta.slice() : b.pilar.map(() => 0); fel = l ? l.fel : 0; for (const o of obj) o.kropp.geometry.dispose();
        v.lagg(lada(b.w + 0.7, 0.12, b.h + 0.7, 0.7, 0.04), M(v.mork ? '#2c3843' : '#fffdf6', { cc: 0, ro: 0.9 }));
        obj = b.pilar.map((p, i) => { const o = { p, sp: spar(p.c.map(u), p.d, Math.max(b.w, b.h) * 2.4) }; if (borta[i]) return { kropp: { geometry: { dispose() { } } } }; const m = M(F(p.f)); o.kropp = v.lagg(new T.BufferGeometry(), m); o.kropp.frustumCulled = false; o.svans = v.lagg(bol, m); o.huv = v.lagg(kon, m); const [x, z] = RIKT[p.d]; o.huv.rotation.set(z * Math.PI / 2, 0, -x * Math.PI / 2); rita(o, 0); return o; });
      },
      lage: () => ({ borta: borta.slice(), fel }), info: () => `${borta.filter(x => !x).length} pilar kvar${v.opt.hjartan ? '  ' + '♥'.repeat(Math.max(0, 3 - fel)) + '♡'.repeat(Math.min(3, fel)) : ''}`,
      ned(pk) { const [x, z] = pk(0.26); let bi = -1, bd = 0.85; b.pilar.forEach((p, i) => { if (borta[i]) return; for (const c of p.c) { const [a, e] = u(c), d = Math.hypot(a - x, e - z); if (d < bd) { bd = d; bi = i; } } }); if (bi >= 0) tryck(bi); },
      tips() { const k = kan(); if (!k.length) return; const o = obj[val(k)]; v.tw(1.8, t => { const s = 1 + Math.abs(Math.sin(t * Math.PI * 3)) * 0.5; o.huv.scale.setScalar(s); if (!o.ror) rita(o, Math.abs(Math.sin(t * Math.PI * 3)) * 0.12); }, () => o.huv.scale.setScalar(1)); v.medd('Den gungande pilen har fri väg.'); },
      vaxla(k) { if (k === 'hjartan') fel = 0; }, drag() { const k = kan(); if (k.length) tryck(val(k)); },
      demo() { const k = kan(); if (k.length) tryck(val(k)); },
    };
  },
};
