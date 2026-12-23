// Sudokatt: en katt i varje rad, kolumn och färgfält, och inga katter intill varandra.
import { T, M, lada, heltal, blanda, studs } from './skal.js';
const NIV = [['xlatt', 'Extra lätt', 5], ['latt', 'Lätt', 6], ['medel', 'Medel', 7], ['svar', 'Svår', 8], ['expert', 'Expert', 9]];
const FALT = ['#e8776d', '#f3c75d', '#7fb7e6', '#9bd08a', '#b79be0', '#f5a9c6', '#6fd0c8', '#f2a05f', '#c9cdd2'], PALS = ['#4a4f57', '#e58a35', '#efe9dc', '#8d7560'];
const GR = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// Alla lösningar upp till max stycken. f[z*n+x] = färgfält.
export function losningar(f, n, max = 2) {
  const ut = [], rad = []; const kol = Array(n).fill(0), fa = Array(n).fill(0);
  (function ga(z) { if (ut.length >= max) return; if (z === n) { ut.push(rad.slice()); return; } for (let x = 0; x < n; x++) { const g = f[z * n + x]; if (kol[x] || fa[g] || (z && Math.abs(rad[z - 1] - x) < 2)) continue; kol[x] = fa[g] = 1; rad[z] = x; ga(z + 1); kol[x] = fa[g] = 0; } })(0); return ut;
}
const hel = (f, n, g) => { const alla = f.map((q, i) => q === g ? i : -1).filter(i => i >= 0), sett = new Set([alla[0]]), ko = [alla[0]]; while (ko.length) { const i = ko.pop(), x = i % n, z = i / n | 0; for (const [a, b] of GR) { const q = x + a, w = z + b, j = w * n + q; if (q >= 0 && w >= 0 && q < n && w < n && f[j] === g && !sett.has(j)) { sett.add(j); ko.push(j); } } } return sett.size === alla.length; };
export function nyBana(id) {
  const n = NIV.find(q => q[0] === id)[2];
  for (; ;) {
    let ratt; do ratt = blanda([...Array(n).keys()]); while (ratt.some((x, z) => z && Math.abs(ratt[z - 1] - x) < 2));
    const f = Array(n * n).fill(-1), vikt = ratt.map(() => 0.25 + Math.random()); ratt.forEach((x, z) => { f[z * n + x] = z; });
    while (f.includes(-1)) { const i = heltal(n * n); if (f[i] >= 0) continue; const x = i % n, z = i / n | 0, [a, b] = GR[heltal(4)], q = x + a, w = z + b; if (q >= 0 && w >= 0 && q < n && w < n && f[w * n + q] >= 0 && Math.random() < vikt[f[w * n + q]]) f[i] = f[w * n + q]; }
    for (let k = 0; k < 160; k++) { // finns en annan lösning, flytta en av dess rutor till ett grannfält så att den spricker
      const l = losningar(f, n, 3).filter(s => s.some((x, z) => x !== ratt[z])); if (!l.length) { if (ratt.every((_, g) => f.filter(q => q === g).length >= Math.min(3, n - 5))) return { n, f, ratt }; break; }
      const kan = blanda(l[0].map((x, z) => [x, z]).filter(([x, z]) => x !== ratt[z])); let bytt = false;
      for (const [x, z] of kan) { const i = z * n + x, g = f[i]; for (const [a, b] of blanda(GR.slice())) { const q = x + a, w = z + b; if (q < 0 || w < 0 || q >= n || w >= n || f[w * n + q] === g) continue; f[i] = f[w * n + q]; if (hel(f, n, g)) { bytt = true; break; } f[i] = g; } if (bytt) break; }
      if (!bytt) break;
    }
  }
}

export default {
  id: 'sudokatt', namn: 'Sudokatt', ingress: 'Placera en katt i varje rad, varje kolumn och varje färg. Katterna får inte sitta intill varandra, inte ens på snedden.', forsta: 'Tryck en gång för kryss och en gång till för katt. Dra för att kryssa flera rutor.', vinst: 'Alla katter har hittat sin plats!',
  farger: { bak: '#24604f', yta: '#10362b', accent: '#f3c75d' }, lut: 66, demoTakt: 1.1, nivaer: NIV.map(([id, namn]) => ({ id, namn })), nyBana, morka: { bak: '#17231f', yta: '#2f4a40' }, poang: 'slut', tvang: (k, o) => k === 'felkoll' && o.felgrans,
  rader: [[['auto', 'Autokryss', 'Rutor där en katt inte längre får sitta får en prick', false], ['omrade', 'Markera områden', 'Lys upp raden, kolumnen och färgfältet för rutan du tryckte på', false]], [['dubblett', 'Markera krockar', 'Katter som bryter mot reglerna blir röda', true], ['felkoll', 'Kontrollera fel automatiskt', 'En katt på fel plats markeras direkt. Alltid på när felgränsen är på', false], ['felgrans', 'Felgräns', 'Spelet är slut efter tre katter på fel plats', false]]],
  knappar: [{ id: 'auto', text1: 'Rutor där en katt inte längre får sitta får nu en prick.', text: 'Autokryss', ikon: 'M5 5l6 6M11 5l-6 6M14 17l2.500 2.500L21 14' }],
  skapa(v) {
    let b, m, vis, dra = null, fel = 0, vald = -1, lyser = []; const P = i => [(i % b.n - (b.n - 1) / 2) * 1.06, ((i / b.n | 0) - (b.n - 1) / 2) * 1.06];
    const kryssg = lada(0.4, 0.05, 0.085, 0.03, 0.015), kryssm = M('#ffffff', { cc: 0 }), kryssm2 = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5 });
    const K = { kr: new T.SphereGeometry(0.36, 20, 14), hu: new T.SphereGeometry(0.27, 20, 14), or: new T.ConeGeometry(0.11, 0.2, 4), og: new T.SphereGeometry(0.05, 10, 8), pu: new T.SphereGeometry(0.026, 8, 6), no: new T.SphereGeometry(0.03, 8, 6), sv: new T.TorusGeometry(0.3, 0.06, 8, 20, 2.2), ta: new T.SphereGeometry(0.1, 10, 8) };
    const katt = i => {
      const g = new T.Group(), p = PALS[(i * 7 + (i / b.n | 0)) % 4], pm = M(p, { cc: 0.1, ro: 0.75 }), l = (geo, mm, x, y, z) => v.lagg(geo, mm, x, y, z, g); const k = l(K.kr, pm, 0, 0.27, -0.06); k.scale.set(1, 0.8, 0.95); g.pals = [k];
      const hu = new T.Group(); hu.position.set(0, 0.5, 0.1); hu.rotation.x = -0.62; hu.scale.setScalar(1.22); g.add(hu); const h = (geo, mm, x, y, z) => v.lagg(geo, mm, x, y, z, hu); g.pals.push(h(K.hu, pm, 0, 0, 0)); for (const s of [-1, 1]) { const o = h(K.or, pm, s * 0.17, 0.25, -0.02); o.rotation.set(0, s * 0.7, -s * 0.35); g.pals.push(o); h(K.og, M('#ffffff'), s * 0.105, 0.06, 0.225); h(K.pu, M('#15181b'), s * 0.1, 0.062, 0.265); g.pals.push(l(K.ta, pm, s * 0.15, 0.08, 0.26)); }
      h(K.no, M('#f28bb4'), 0, -0.015, 0.265); const s = l(K.sv, pm, 0.12, 0.1, -0.06); s.rotation.set(Math.PI / 2, 0, -0.9); g.pals.push(s); g.farg = pm; return g;
    };
    const prickg = new T.CylinderGeometry(0.1, 0.1, 0.03, 20), prick = () => { const g = new T.Group(), o = v.lagg(prickg, kryssm2, 0, 0.02, 0, g); o.castShadow = false; return g; };
    const lysg = lada(0.9, 0.02, 0.9, 0.1, 0.008), lysm = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.3, depthWrite: false });
    const lys = () => { for (const o of lyser) v.grupp.remove(o); lyser = []; if (!v.opt.omrade || vald < 0 || v.demo) return; m.forEach((_, i) => { if (i !== vald && !((i % b.n) === (vald % b.n) || (i / b.n | 0) === (vald / b.n | 0) || b.f[i] === b.f[vald])) return; const [x, z] = P(i), o = v.lagg(lysg, lysm, x, 0.415, z); o.castShadow = o.receiveShadow = false; lyser.push(o); }); };
    const ratt = i => b.ratt[i / b.n | 0] === i % b.n;
    const kryss = mm => { const g = new T.Group(); for (const s of [-1, 1]) { const o = v.lagg(kryssg, mm, 0, 0, 0, g); o.rotation.y = s * Math.PI / 4; o.castShadow = false; } return g; };
    const katter = () => m.map((x, i) => x === 2 ? i : -1).filter(i => i >= 0);
    const ser = (i, j) => { const n = b.n, x = i % n, z = i / n | 0, a = j % n, c = j / n | 0; return i !== j && (x === a || z === c || b.f[i] === b.f[j] || Math.max(Math.abs(x - a), Math.abs(z - c)) < 2); };
    const uppd = () => {
      const kt = katter(); for (let i = 0; i < m.length; i++) {
        const t = m[i] === 2 ? 'katt' : m[i] === 1 ? 'kryss' : v.opt.auto && !v.demo && kt.some(k => ser(k, i)) ? 'auto' : ''; const o = vis[i];
        if (o.t !== t) { if (o.g) v.grupp.remove(o.g); o.g = null; o.t = t; if (t) { const [x, z] = P(i); o.g = t === 'katt' ? katt(i) : t === 'auto' ? prick() : kryss(kryssm); o.g.position.set(x, 0.42, z); v.grupp.add(o.g); const g = o.g; g.scale.setScalar(0.01); v.tw(t === 'katt' ? 0.32 : 0.14, k => g.scale.setScalar(Math.max(0.01, studs(k)))); } }
        if (t === 'katt') { const krock = (v.opt.dubblett && kt.some(k => ser(k, i))) || ((v.opt.felkoll || v.opt.felgrans) && !ratt(i)); for (const d of o.g.pals) d.material = krock ? M('r') : o.g.farg; }
      }
      v.vakna();
    };
    const satt = (i, t) => { m[i] = t; vald = i; lys(); uppd(); if (t === 2 && !v.demo && !ratt(i) && (v.opt.felkoll || v.opt.felgrans)) { fel++; v.ljud('nej'); if (v.opt.felgrans && fel >= 3) v.fast('Tre fel', 'Tre katter har hamnat på fel plats. Prova med kryss först, så ser du vilka rutor som blir kvar.', 0.7, true); } else v.ljud(t === 2 ? 'mjau' : 'tryck'); const kt = katter(); if (kt.length === b.n && !kt.some(i => kt.some(j => ser(i, j)))) { if (!v.demo) kt.forEach((i, q) => { const g = vis[i].g, [x, z] = P(i); v.tw(0.01, () => { }, () => v.traff(100, x, 0.9, z), 0.3 + q * 0.06); v.tw(0.5, k => { g.position.y = 0.42 + Math.sin(k * Math.PI) * 0.5; }, null, 0.3 + q * 0.06); }); v.klar(1.3); } };
    const ruta = pk => { const [x, z] = pk(0.4), a = Math.floor(x / 1.06 + b.n / 2), c = Math.floor(z / 1.06 + b.n / 2); return a >= 0 && c >= 0 && a < b.n && c < b.n ? c * b.n + a : -1; };
    const blinka = (l, f) => l.forEach(i => { const o = vis[i].platta, ga = o.material; o.material = M(f || '#ffffff'); v.tw(0.4, k => { o.position.y = 0.14 + Math.abs(Math.sin(k * Math.PI * 3)) * 0.1; }, () => { v.tw(1.4, () => { }, () => { o.material = ga; o.position.y = 0.14; }); }); });
    const A = {
      vaxla: k => { if (k === 'felgrans') fel = 0; lys(); uppd(); }, get ram() { const s = b.n * 1.06 / 2 + 0.35; return { x0: -s, x1: s, z0: -s - 0.4, z1: s + 0.2 }; },
      bygg(bana, l) {
        b = bana; const n = b.n; lyser = []; if (!l) { fel = 0; vald = -1; } else fel = Math.max(l.fel || 0, l._p === undefined ? 0 : fel); m = l ? l.m.slice() : Array(n * n).fill(0); vis = m.map(() => ({ t: '' })); const s = n * 1.06 + 0.3; v.lagg(lada(s, 0.14, s, 0.25, 0.05), '#0f3a2e');
        const mork = f => '#' + new T.Color(f).multiplyScalar(0.72).getHexString();
        b.f.forEach((g, i) => { const [x, z] = P(i); vis[i].platta = v.lagg(lada(0.98, 0.28, 0.98, 0.1, 0.045), M(FALT[g], { ro: 0.5, cc: 0.3 }), x, 0.14, z); if (i % n < n - 1 && b.f[i + 1] === g) v.lagg(lada(0.3, 0.2, 0.8, 0.02, 0.01), mork(FALT[g]), x + 0.53, 0.14, z); if (i + n < n * n && b.f[i + n] === g) v.lagg(lada(0.8, 0.2, 0.3, 0.02, 0.01), mork(FALT[g]), x, 0.14, z + 0.53); }); lys(); uppd();
      },
      lage: () => ({ m: m.slice(), fel }), info: () => `${katter().length} av ${b.n} katter${v.opt.felgrans ? '  ' + '♥'.repeat(Math.max(0, 3 - fel)) + '♡'.repeat(Math.min(3, fel)) : ''}`,
      ned(pk) { const i = ruta(pk); if (i < 0) return; dra = { i, mal: m[i] === 0 ? 1 : m[i] === 1 ? 2 : 0, fore: m[i] }; v.fore(); satt(i, dra.mal); v.andrad(); },
      flytt(pk) { if (!dra || dra.fore === 2) return; const i = ruta(pk); if (i < 0 || i === dra.i) return; if (!dra.malar) { dra.malar = dra.fore === 1 ? 'sudda' : 'kryssa'; if (dra.fore === 1) satt(dra.i, 0); } dra.i = i; if (dra.malar === 'kryssa' && m[i] === 0) { satt(i, 1); v.andrad(); } if (dra.malar === 'sudda' && m[i] === 1) { satt(i, 0); v.andrad(); } }, upp() { dra = null; },
      tips() {
        const n = b.n, kt = katter(), felk = kt.filter(i => !ratt(i)), felx = m.map((x, i) => x === 1 && ratt(i) ? i : -1).filter(i => i >= 0);
        if (felk.length) { blinka([felk[0]], 'r'); return v.medd('Den här katten sitter fel. Ta bort den.', 4500); } if (felx.length) { blinka([felx[0]], 'r'); return v.medd('Krysset här stämmer inte. Rutan kan vara en katts plats.', 4500); }
        const kan = m.map((x, i) => x === 0 && !kt.some(k => ser(k, i))), gr = []; for (let g = 0; g < n; g++) for (const [t, fn] of [['färgfält', i => b.f[i] === g], ['rad', i => (i / n | 0) === g], ['kolumn', i => i % n === g]]) { if (kt.some(fn)) continue; const l = kan.map((k, i) => k && fn(i) ? i : -1).filter(i => i >= 0); gr.push({ t, l }); }
        const en = gr.find(q => q.l.length === 1); if (en) { blinka(en.l); return v.medd(`Här finns bara en möjlig ruta kvar i ${en.t === 'färgfält' ? 'färgfältet' : en.t === 'rad' ? 'raden' : 'kolumnen'}. Sätt en katt där.`, 5000); }
        for (let i = 0; i < n * n; i++) if (kan[i]) { const q = gr.find(q => !q.l.includes(i) && q.l.length && q.l.every(j => ser(i, j))); if (q) { blinka([i], '#ffffff'); return v.medd(`Kryssa den vita rutan. En katt där skulle stänga alla rutor i ${q.t === 'färgfält' ? 'ett färgfält' : q.t === 'rad' ? 'en rad' : 'en kolumn'}.`, 6000); } }
        const i = b.ratt.map((x, z) => z * n + x).find(i => m[i] !== 2); blinka([i]); v.medd('Den vita rutan är en katts plats.', 4500);
      },
      drag() { v.fore(); const kt = katter().find(i => !ratt(i)), kr = m.findIndex((x, i) => x === 1 && ratt(i)); if (kt !== undefined) { satt(kt, 0); v.medd('Den katten satt fel, så den är borttagen.'); } else if (kr >= 0) { satt(kr, 0); v.medd('Det krysset stämde inte, så det är borttaget.'); } else { const l = b.ratt.map((x, z) => z * b.n + x).filter(i => m[i] !== 2); if (l.length) satt(l[heltal(l.length)], 2); } v.andrad(); },
      demo() { const i = b.ratt.map((x, z) => z * b.n + x).filter(i => m[i] !== 2); if (i.length) satt(i[heltal(i.length)], 2); },
    }; return A;
  },
};
