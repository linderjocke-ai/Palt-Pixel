/* Laserstriden, spelledarens del: karta, vapen, sköldar, träffar och poäng. */
"use strict";
window.Strid = (function () {
  const B = 220, H = 124;
  // Halva banan beskrivs, resten är samma sak roterad ett halvt varv, så att lagen får lika villkor.
  const spegla = v => { const ut = v.slice(); v.forEach(([x, y, w, h]) => { const m = [B - x - w, H - y - h, w, h]; if (m[0] !== x || m[1] !== y) ut.push(m); }); return ut; };
  const banor = [
    // Korset
    spegla([[104, 50, 12, 24], [38, 16, 7, 24], [38, 84, 7, 24], [66, 38, 18, 6], [66, 86, 7, 22], [88, 12, 7, 20], [60, 58, 6, 12]]),
    // Gångarna
    spegla([[58, 0, 6, 36], [58, 58, 6, 28], [88, 26, 44, 6], [104, 54, 12, 16], [28, 50, 6, 24], [82, 48, 6, 24], [34, 100, 14, 6]]),
    // Stenlunden
    spegla([[42, 20, 11, 11], [42, 56.5, 11, 11], [42, 93, 11, 11], [72, 38, 11, 11], [72, 76, 11, 11], [98, 14, 11, 11], [98, 99, 11, 11], [103, 56, 14, 12]]),
    // Borgen
    spegla([[84, 34, 20, 6], [84, 34, 6, 20], [100, 57, 20, 10], [48, 12, 6, 26], [48, 52, 18, 6], [30, 82, 24, 6], [70, 98, 6, 26]])
  ];
  // takt = millisekunder mellan skotten, liv är 100 från början.
  const vapen = [
    { id: "blaster", namn: "Blaster", farg: "#ffffff", takt: 230, skada: 22, fart: 125, sprid: 0.1, rackv: 110 },
    { id: "auto", namn: "Kulsprutan", farg: "#ffc53d", takt: 80, skada: 13, fart: 150, sprid: 0.2, rackv: 110, tid: 7000 },
    { id: "salva", namn: "Trippelsalvan", farg: "#3ddc97", takt: 480, salva: 3, skada: 24, fart: 185, sprid: 0.03, rackv: 160, tid: 8000 },
    { id: "hagel", namn: "Hagelbössan", farg: "#ff9f43", takt: 540, antal: 7, skada: 17, fart: 140, sprid: 0.45, rackv: 52, tid: 8000 },
    { id: "laser", namn: "Laserstrålen", farg: "#ff4fd8", takt: 80, skada: 9, rackv: 125, tid: 5500 },
    { id: "blixt", namn: "Elkanonen", farg: "#7df9ff", takt: 380, skada: 32, rackv: 56, kedja: 40, tid: 7000 },
    { id: "bomb", namn: "Bomber", farg: "#ff5470", takt: 480, skada: 64, radie: 17, rackv: 72, styck: 3, tid: 12000 }
  ];
  const bonus = {
    skold: { namn: "Sköld", farg: "#4cc9f0" }, spegel: { namn: "Spegelsköld", farg: "#d7c8ff" }, kraft: { namn: "Superladdning", farg: "#ff4d4d" },
    fart: { namn: "Turbofart", farg: "#3ddc97" }, hjarta: { namn: "Fullt liv", farg: "#ff8fab" }
  };
  const FART = 39, R = 4;
  // Flyttar en figur och håller den utanför murarna. Används av både spelledaren och telefonerna.
  function flytta(f, dx, dy, vagg) {
    f.x += dx; f.y += dy;
    for (const w of vagg) {
      const nx = Math.max(w[0], Math.min(w[0] + w[2], f.x)), ny = Math.max(w[1], Math.min(w[1] + w[3], f.y));
      const ax = f.x - nx, ay = f.y - ny, d = Math.hypot(ax, ay);
      if (d < R && d > 0) { f.x = nx + ax / d * R; f.y = ny + ay / d * R; }
      else if (d === 0) { if (Math.min(f.x - w[0], w[0] + w[2] - f.x) < Math.min(f.y - w[1], w[1] + w[3] - f.y)) f.x = f.x < w[0] + w[2] / 2 ? w[0] - R : w[0] + w[2] + R; else f.y = f.y < w[1] + w[3] / 2 ? w[1] - R : w[1] + w[3] + R; }
    }
    f.x = Math.max(R, Math.min(B - R, f.x)); f.y = Math.max(R, Math.min(H - R, f.y));
  }
  const farten = flaggor => FART * (flaggor & 4 ? 1.4 : 1) * (flaggor & 64 ? 0.92 : 1) * (flaggor & 256 ? 0.62 : 1);
  return { B, H, R, FART, banor, vapen, bonus, flytta, farten, bombtid: 520, start: 3400, rulla: { tid: 380, vila: 1700, fart: 2.1 }, lag: [{ namn: "Orange", farg: "#ffa62b" }, { namn: "Blå", farg: "#4cc9f0" }], ute: 2000 };
})();
window.StridVard = function (A) {
  const { S, nu, aktiva, slump, blanda, rang, avsluta } = A, K = window.Strid, TAU = Math.PI * 2;
  const V = K.vapen, NR = V.reduce((o, v, i) => { o[v.id] = i; return o; }, {});
  let fys = {}, skott = [], bomber = [], senast = 0, nr = 0, nastaKraft = 0, omgang = 0, handelser = [];
  const vagg = () => K.banor[S.strid.karta], t1 = v => Math.round(v * 10) / 10;
  const iVagg = (x, y, r) => vagg().some(v => x > v[0] - r && x < v[0] + v[2] + r && y > v[1] - r && y < v[1] + v[3] + r);
  const handelse = e => { handelser.push(e); if (A.vidHandelse) A.vidHandelse(e); };
  // Hur långt når en rak linje innan den träffar en mur? 1 = hela vägen fram.
  function fritt(ax, ay, bx, by) {
    let kort = 1;
    for (const v of vagg()) {
      let t0 = 0, t2 = 1, miss = false;
      for (const [p, d, a, b] of [[ax, bx - ax, v[0], v[0] + v[2]], [ay, by - ay, v[1], v[1] + v[3]]]) {
        if (Math.abs(d) < 1e-6) { if (p < a || p > b) miss = true; continue; }
        const u = (a - p) / d, w = (b - p) / d;
        t0 = Math.max(t0, Math.min(u, w)); t2 = Math.min(t2, Math.max(u, w));
      }
      if (!miss && t0 <= t2) kort = Math.min(kort, t0);
    }
    return kort;
  }
  const fri = (a, b) => fritt(a.x, a.y, b.x, b.y) >= 1;

  /* lagindelning */
  const antal = l => S.spelare.filter(p => !p.borta && !p.vantar && S.lag[p.id] === l).length;
  function slumpaLag() {
    S.lag = {};
    const s = Math.random() < 0.5 ? 0 : 1;
    blanda(S.spelare.filter(p => !p.borta && !p.vantar).map(p => p.id)).forEach((id, i) => { S.lag[id] = (i + s) % 2; });
  }
  function sakraLag() {
    if (!S.lag) return slumpaLag();
    S.spelare.forEach(p => { if (!p.borta && S.lag[p.id] == null) S.lag[p.id] = antal(0) <= antal(1) ? 0 : 1; });
    if (!antal(0) || !antal(1)) slumpaLag();
  }
  function bytLag(id) {
    if (antal(S.lag[id]) < 2) return false;
    S.lag[id] = 1 - S.lag[id]; return true;
  }

  function hem(id) {
    const f = fys[id];
    f.x = f.lag ? K.B - 9 : 9; f.y = K.H * [.5, .25, .75, .38, .62][f.plats % 5]; if (f.lag) f.y = K.H - f.y;
    Object.assign(f, { a: f.lag ? Math.PI : 0, hp: f.max, ute: 0, skydd: nu() + 1300, vapen: 0, vapenTill: 0, styck: 0, skold: 0, skoldTill: 0, spegel: 0, kraft: 0, turbo: 0, trog: 0, rullar: 0, salva: 0, strale: 0 });
  }
  const fiender = f => Object.keys(fys).filter(i => fys[i].lag !== f.lag && !fys[i].ute && !fys[i].borta);

  // Siktehjälp: utan sikte tas närmaste motståndare, med sikte rättas små missar.
  function sikta(f, rackv, overMur, fart, vidd) {
    let mal = null, bast = 1e9, a = f.sikte >= 0 ? f.sikte / 64 * TAU : f.a;
    for (const id of fiender(f)) {
      const e = fys[id], d = Math.hypot(e.x - f.x, e.y - f.y);
      if (d > rackv || (!overMur && !fri(f, e))) continue;
      const tid = fart ? d / fart * 0.6 : 0, r = Math.atan2(e.y + e.vy * tid - f.y, e.x + e.vx * tid - f.x);
      let v = Math.abs(((r - (f.sikte >= 0 ? f.sikte / 64 * TAU : f.a)) % TAU + TAU * 1.5) % TAU - Math.PI);
      if (f.sikte >= 0 && v > vidd) continue;
      if (f.sikte < 0) v = d;
      if (v < bast) { bast = v; mal = id; a = r; }
    }
    return { a, mal };
  }

  function traffa(id, av, skada, x, y) {
    const J = S.strid, f = fys[id], t = nu();
    if (f.ute || t < f.skydd) return 1;
    J.stat[av].t++;
    if (t < f.skoldTill && f.skold > 0) {
      f.skold -= skada;
      if (f.skold > 0) return 1;
      skada = -f.skold; f.skold = 0; handelse(["x", id]);
      if (skada <= 0) return 1;
    }
    f.hp -= skada;
    if (f.hp > 0.5) return 0;
    const s = J.stat[av];
    f.hp = 0; f.ute = t + K.ute; J.ute[id] = 1; f.strale = 0;
    J.poang[1 - f.lag]++; s.k++; s.svit++; J.stat[id].d++; J.stat[id].svit = 0;
    handelse(["u", id, av, Math.round(f.x), Math.round(f.y), s.svit, fys[av] ? fys[av].vapen : 0]);
    f.andrat = true;
    return 0;
  }

  function nyttSkott(f, id, a, v, lag) {
    const s = { nr: ++nr, av: id, lag: lag == null ? f.lag : lag, x: f.x + Math.cos(a) * 5, y: f.y + Math.sin(a) * 5, vx: Math.cos(a) * v.fart, vy: Math.sin(a) * v.fart, kvar: v.rackv, skada: v.skada * (nu() < f.kraft ? 1.6 : 1), v: NR[v.id] };
    if (fritt(f.x, f.y, s.x, s.y) < 1) return;
    skott.push(s); visaSkott(s);
  }
  const visaSkott = s => handelse(["s", s.nr, t1(s.x), t1(s.y), t1(s.vx), t1(s.vy), s.lag, s.v, Math.round(s.kvar)]);

  function skjut(id, t) {
    const f = fys[id], v = V[f.vapen], stark = t < f.kraft ? 1.6 : 1;
    f.nastaSkott = t + v.takt; f.vill = 0;
    if (v.id === "bomb") {
      const { a, mal } = sikta(f, v.rackv, true, 0, 0.6); f.a = a;
      const d = mal ? Math.hypot(fys[mal].x - f.x, fys[mal].y - f.y) : 48;
      const b = { av: id, lag: f.lag, x: Math.max(3, Math.min(K.B - 3, f.x + Math.cos(a) * d)), y: Math.max(3, Math.min(K.H - 3, f.y + Math.sin(a) * d)), till: t + K.bombtid, skada: v.skada * stark, r: v.radie * (stark > 1 ? 1.25 : 1) };
      bomber.push(b); handelse(["g", ++nr, t1(f.x), t1(f.y), t1(b.x), t1(b.y), f.lag, id]);
      if (--f.styck <= 0) f.vapenTill = t;
      return;
    }
    if (v.id === "blixt") {
      const { a, mal } = sikta(f, v.rackv, false, 0, 0.7); f.a = a;
      const punkter = [t1(f.x + Math.cos(a) * 5), t1(f.y + Math.sin(a) * 5)], tagna = [];
      if (!mal) {
        const k = fritt(f.x, f.y, f.x + Math.cos(a) * 32, f.y + Math.sin(a) * 32);
        punkter.push(t1(f.x + Math.cos(a) * 32 * k), t1(f.y + Math.sin(a) * 32 * k));
      }
      for (let nasta = mal; nasta && tagna.length < 4;) {
        const e = fys[nasta]; tagna.push(nasta); punkter.push(t1(e.x), t1(e.y));
        if (t >= e.spegel) { e.trog = t + 700; traffa(nasta, id, v.skada * stark, e.x, e.y); }
        nasta = fiender(f).filter(i => !tagna.includes(i) && Math.hypot(fys[i].x - e.x, fys[i].y - e.y) < v.kedja && fri(e, fys[i]))[0];
      }
      handelse(["l", f.lag, punkter]);
      return;
    }
    if (v.id === "laser") return strala(id, t, v, stark);
    const { a } = sikta(f, v.rackv * 0.85, false, v.fart, 0.3); f.a = a;
    if (v.salva) { f.salva = v.salva - 1; f.nastaSalva = t + 75; }
    for (let i = 0; i < (v.antal || 1); i++) nyttSkott(f, id, a + (v.antal ? (i / (v.antal - 1) - 0.5) * v.sprid + (Math.random() - 0.5) * 0.06 : (Math.random() - 0.5) * v.sprid), v);
  }
  function strala(id, t, v, stark) {
    const f = fys[id], { a } = sikta(f, v.rackv, false, 0, 0.22); f.a = a;
    const cx = Math.cos(a), cy = Math.sin(a);
    // Strålen stannar vid murar och banans kant, men går igenom motståndare.
    const kant = Math.min(v.rackv, cx > 0 ? (K.B - f.x) / cx : cx < 0 ? -f.x / cx : 1e9, cy > 0 ? (K.H - f.y) / cy : cy < 0 ? -f.y / cy : 1e9);
    const l = kant * fritt(f.x, f.y, f.x + cx * kant, f.y + cy * kant);
    f.strale = l; f.straleTill = t + 160;
    for (const i of fiender(f)) {
      const e = fys[i], u = (e.x - f.x) * cx + (e.y - f.y) * cy;
      if (u < 0 || u > l + 2 || Math.abs((e.x - f.x) * -cy + (e.y - f.y) * cx) > 5) continue;
      if (t < e.spegel) traffa(id, i, v.skada * 0.7, f.x, f.y);
      else { traffa(i, id, v.skada * stark, e.x, e.y); handelse(["t", 0, Math.round(e.x), Math.round(e.y), f.lag, 0]); }
    }
  }

  const strid = {
    slumpaLag, sakraLag, bytLag,
    // Alla människor i ett lag och botarna i det andra.
    motBotar() { const s = S.spelare.filter(p => !p.borta && !p.vantar); if (!s.some(p => p.bot) || s.every(p => p.bot)) return false; s.forEach(p => { S.lag[p.id] = p.bot ? 1 : 0; }); return true; },
    start() {
      sakraLag();
      const med = aktiva(), t = nu(), n = [antal(0), antal(1)];
      fys = {}; skott = []; bomber = []; handelser = []; nastaKraft = t + K.start + 600; omgang = 0;
      let karta; do karta = Math.floor(Math.random() * K.banor.length); while (karta === strid.forra); strid.forra = karta;
      S.strid = { omgang: ++S.nr, karta, poang: [0, 0], mal: 8 + 4 * Math.max(n[0], n[1]), ute: {}, stat: {}, kraft: [], guld: false, start: t + K.start, slutar: t + K.start + 110000 };
      const raknare = [0, 0];
      med.forEach(p => {
        const l = S.lag[p.id], mindre = Math.max(1, n[1 - l] / n[l]);
        S.strid.stat[p.id] = { k: 0, d: 0, t: 0, svit: 0 };
        // Laget med färre spelare får lite mer liv.
        fys[p.id] = { lag: l, plats: raknare[l]++, max: 100 * (1 + (mindre - 1) * 0.2), ix: 0, iy: 0, vx: 0, vy: 0, skjut: false, sikte: -1, vill: 0, sett: 0, nastaSkott: 0, rullVila: 0 };
        hem(p.id);
      });
      senast = t;
    },
    ta(m) {
      const f = fys[m.id], t = nu();
      if (!f) return false;
      if (m.t === "rulla") {
        if (t > f.rullVila && !f.ute && t > S.strid.start) {
          f.rullar = t + K.rulla.tid; f.rullVila = t + K.rulla.vila;
          const l = Math.hypot(f.ix, f.iy); f.rx = l ? f.ix / l : Math.cos(f.a); f.ry = l ? f.iy / l : Math.sin(f.a);
        }
        return false;
      }
      if (m.t !== "spak") return false;
      const l = Math.hypot(m.x, m.y);
      if (!isFinite(l)) return false;
      f.ix = l > 0.2 ? m.x / l : 0; f.iy = l > 0.2 ? m.y / l : 0; f.sett = t;
      f.skjut = !!m.s; if (m.s) f.vill = t + 200;
      f.sikte = m.a >= 0 && m.a < 64 ? m.a : -1;
      if (m.n > 0) { f.n = m.n; f.nTid = t; }
      return false;
    },
    flaggor(f, t, id) {
      const s = S.strid && S.strid.stat[id];
      return (f.ute ? 1 : 0) | (t < f.skydd ? 2 : 0) | (t < f.turbo ? 4 : 0) | (t < f.kraft ? 8 : 0) | (s && s.svit >= 3 ? 16 : 0) | (t < f.rullar ? 32 : 0) | (f.skjut || t < f.vill ? 64 : 0) | (t < f.spegel ? 128 : 0) | (t < f.trog ? 256 : 0) | (t < f.skoldTill && f.skold > 0 ? 512 : 0);
    },
    taBonus(id, typ, t) {
      const f = fys[id], i = NR[typ];
      if (i != null) { const igen = f.vapen === i && t < f.vapenTill; f.vapen = i; f.vapenTill = t + V[i].tid; f.styck = V[i].styck || 0; f.nastaSkott = 0; f.salva = 0; if (igen) f.kraft = Math.max(f.kraft, t + V[i].tid); }
      else if (typ === "skold") { f.skold = 70; f.skoldTill = t + 15000; }
      else if (typ === "spegel") f.spegel = t + 6000;
      else if (typ === "kraft") f.kraft = t + 8000;
      else if (typ === "fart") f.turbo = t + 8000;
      else f.hp = f.max;
    },
    nyaBonusar(t) {
      const J = S.strid;
      nastaKraft = t + 4200;
      if (J.kraft.length > 7) return;
      // Bonusar kommer i par, lika långt från båda lagen. Vapen varannan gång.
      const typ = omgang++ % 2 ? slump(Object.keys(K.bonus)) : slump(V.slice(1).filter(v => !J.kraft.some(q => q[2] === v.id))).id;
      for (let i = 0; i < 60; i++) {
        const x = K.B * (.2 + Math.random() * .29), y = 9 + Math.random() * (K.H - 18), p = [[x, y], [K.B - x, K.H - y]];
        if (Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) < 18 || p.some(([a, b]) => iVagg(a, b, 5.5) || J.kraft.some(q => Math.hypot(q[0] - a, q[1] - b) < 18))) continue;
        p.forEach(([a, b]) => J.kraft.push([Math.round(a), Math.round(b), typ, ++nr])); return;
      }
    },
    steg() {
      const J = S.strid, t = nu(), dt = Math.min(0.1, (t - senast) / 1000);
      senast = t;
      if (t < J.start) return false;
      let andrat = false;
      const med = aktiva().map(p => p.id).filter(i => fys[i]);
      for (const id of Object.keys(fys)) {
        const f = fys[id]; f.borta = !med.includes(id);
        if (f.ute) { f.vx = f.vy = 0; if (t > f.ute) { hem(id); delete J.ute[id]; handelse(["h", id, f.x, f.y]); andrat = true; } continue; }
        if (f.borta || t - f.sett > 2500) { f.skjut = false; f.ix = f.iy = 0; }
        if (f.borta) continue;
        if (f.vapen && t > f.vapenTill) { f.vapen = 0; f.salva = 0; f.strale = 0; }
        const rullar = t < f.rullar, v = rullar ? K.FART * K.rulla.fart : K.farten(strid.flaggor(f, t, id));
        f.vx = (rullar ? f.rx : f.ix) * v; f.vy = (rullar ? f.ry : f.iy) * v;
        K.flytta(f, f.vx * dt, f.vy * dt, vagg());
        if (f.sikte >= 0 && V[f.vapen].id !== "laser") f.a = f.sikte / 64 * TAU; else if (!f.skjut && (f.ix || f.iy)) f.a = Math.atan2(f.iy, f.ix);
        if (rullar) f.a = Math.atan2(f.ry, f.rx);
        else if (f.salva > 0 && t > f.nastaSalva) { f.salva--; f.nastaSalva = t + 75; nyttSkott(f, id, f.a + (Math.random() - 0.5) * V[f.vapen].sprid, V[f.vapen]); }
        else if ((f.skjut || t < f.vill) && t > f.nastaSkott) skjut(id, t);
        if (f.strale && t > f.straleTill) f.strale = 0;
        const k = J.kraft.findIndex(q => Math.hypot(q[0] - f.x, q[1] - f.y) < 8);
        if (k >= 0) { const typ = J.kraft.splice(k, 1)[0][2]; strid.taBonus(id, typ, t); handelse(["b", id, typ]); andrat = true; }
      }
      const kvar = [];
      for (const s of skott) {
        const px = s.x, py = s.y, ds = Math.hypot(s.vx, s.vy) * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.kvar -= ds;
        if (s.kvar < 0 || s.x < 0 || s.x > K.B || s.y < 0 || s.y > K.H || fritt(px, py, s.x, s.y) < 1) continue;
        const id = Object.keys(fys).find(i => { const f = fys[i]; return f.lag !== s.lag && !f.ute && !f.borta && t > f.rullar && Math.hypot(f.x - s.x, f.y - s.y) < 5.2; });
        if (!id) { kvar.push(s); continue; }
        const f = fys[id];
        if (t < f.spegel) {
          // Spegelskölden skickar tillbaka skottet mot den som sköt.
          const till = fys[s.av], fart = Math.hypot(s.vx, s.vy), a = till && !till.ute ? Math.atan2(till.y - s.y, till.x - s.x) : Math.atan2(-s.vy, -s.vx);
          handelse(["t", s.nr, Math.round(s.x), Math.round(s.y), s.lag, 2]);
          Object.assign(s, { nr: ++nr, av: id, lag: f.lag, vx: Math.cos(a) * fart, vy: Math.sin(a) * fart, kvar: 110 }); s.x += Math.cos(a) * 6; s.y += Math.sin(a) * 6;
          visaSkott(s); kvar.push(s); continue;
        }
        handelse(["t", s.nr, Math.round(s.x), Math.round(s.y), s.lag, traffa(id, s.av, s.skada, s.x, s.y)]);
      }
      skott = kvar;
      bomber = bomber.filter(b => {
        if (t < b.till) return true;
        handelse(["e", t1(b.x), t1(b.y), b.r, b.lag]);
        for (const id of Object.keys(fys)) {
          const f = fys[id], d = Math.hypot(f.x - b.x, f.y - b.y);
          if (f.lag !== b.lag && !f.ute && !f.borta && d < b.r + 3) traffa(id, b.av, (t < f.spegel ? 0.4 : 1) * b.skada * (1 - 0.6 * Math.min(1, d / b.r)), f.x, f.y);
        }
        return false;
      });
      for (const f of Object.values(fys)) if (f.andrat) { f.andrat = false; andrat = true; }
      if (t > nastaKraft) { strid.nyaBonusar(t); andrat = true; }
      const kvarI = [0, 1].map(l => med.some(i => fys[i].lag === l)), P = J.poang;
      let vann = null;
      if (!kvarI[0] || !kvarI[1]) vann = kvarI[0] ? 0 : 1;
      else if (P[0] >= J.mal || P[1] >= J.mal || (J.guld && P[0] !== P[1])) vann = P[0] > P[1] ? 0 : 1;
      else if (t > J.slutar) {
        if (P[0] !== P[1]) vann = P[0] > P[1] ? 0 : 1;
        else if (!J.guld) { J.guld = true; J.slutar = t + 45000; andrat = true; }
        else { const h = l => Object.keys(fys).filter(i => fys[i].lag === l).reduce((a, i) => a + J.stat[i].t, 0); vann = h(0) >= h(1) ? 0 : 1; }
      }
      if (vann !== null) { strid.klart(vann); return true; }
      return andrat;
    },
    klart(vann) {
      const J = S.strid, rader = aktiva().filter(p => J.stat[p.id]).map(p => {
        const s = J.stat[p.id];
        return { id: p.id, lag: fys[p.id].lag, v: (fys[p.id].lag === vann ? 1000 : 0) + s.k * 10 - s.d, text: `${s.k} ${s.k === 1 ? "utslagning" : "utslagningar"}, ute ${s.d} ${s.d === 1 ? "gång" : "gånger"}` };
      });
      const flest = Math.max(1, ...rader.map(r => J.stat[r.id].k));
      avsluta({ spel: "strid", vann, poang: J.poang, basta: rader.filter(r => J.stat[r.id].k === flest).map(r => r.id), placering: rang(rader),
        stjarnor: x => (x.lag === vann ? 4 : 1) + (J.stat[x.id].k === flest ? 1 : 0) });
    },
    tick() { return false; },
    tomHandelser() { const h = handelser; handelser = []; return h; },
    // [id, x, y, flaggor, liv i procent, riktning 0–63, vapen, strålens längd eller antal bomber, spelarens egen klocka]
    pos() {
      const t = nu();
      return Object.keys(fys).filter(i => !fys[i].borta).map(id => {
        const f = fys[id];
        return [id, t1(f.x), t1(f.y), strid.flaggor(f, t, id), Math.ceil(f.hp / f.max * 100), Math.round(((f.a / TAU) % 1 + 1) % 1 * 64) % 64, f.vapen, V[f.vapen].id === "bomb" ? f.styck : Math.round(f.strale), f.n ? Math.round(f.n + t - f.nTid) : 0];
      });
    }
  };
  return strid;
};
