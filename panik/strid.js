/* Laserstriden, spelledarens del: karta, skott, träffar och poäng. */
"use strict";
window.Strid = (function () {
  const B = 160, H = 90;
  // Halva banan ritas, resten är samma sak roterad ett halvt varv, så att lagen får lika villkor.
  const spegla = v => { const ut = v.slice(); v.forEach(([x, y, w, h]) => { const m = [B - x - w, H - y - h, w, h]; if (m[0] !== x || m[1] !== y) ut.push(m); }); return ut; };
  const banor = [
    spegla([[74, 35, 12, 20], [30, 12, 6, 20], [30, 58, 6, 20], [52, 30, 14, 5], [52, 66, 6, 14]]),
    spegla([[44, 0, 5, 28], [44, 44, 5, 20], [66, 20, 28, 5], [76, 39, 8, 12], [22, 37, 5, 16]]),
    spegla([[34, 17, 9, 9], [34, 64, 9, 9], [55, 40.5, 9, 9], [58, 12, 9, 9], [58, 69, 9, 9], [74, 27, 12, 6]])
  ];
  return { B, H, banor, skottfart: 78, lag: [{ namn: "Orange", farg: "#ffa62b" }, { namn: "Blå", farg: "#4cc9f0" }], ute: 3000 };
})();
window.StridVard = function (A) {
  const { S, nu, aktiva, slump, blanda, rang, avsluta } = A, K = window.Strid;
  const FART = 27, R = 4, RACKVIDD = 88, TAKT = 330, BONUS = 7000;
  let fys = {}, skott = [], senast = 0, nr = 0, nastaKraft = 0, handelser = [], smutsig = false;
  const vagg = () => K.banor[S.strid.karta];
  const iVagg = (x, y, r) => vagg().some(v => x > v[0] - r && x < v[0] + v[2] + r && y > v[1] - r && y < v[1] + v[3] + r);
  const handelse = e => { handelser.push(e); if (A.vidHandelse) A.vidHandelse(e); };
  // Går det en rak linje mellan två punkter utan att en mur är i vägen?
  function fri(ax, ay, bx, by) {
    return !vagg().some(v => {
      let t0 = 0, t1 = 1;
      for (const [p, d, a, b] of [[ax, bx - ax, v[0], v[0] + v[2]], [ay, by - ay, v[1], v[1] + v[3]]]) {
        if (Math.abs(d) < 1e-6) { if (p < a || p > b) return false; continue; }
        const u = (a - p) / d, w = (b - p) / d;
        t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w));
      }
      return t0 <= t1;
    });
  }

  /* lagindelning */
  const antal = l => S.spelare.filter(p => !p.borta && S.lag[p.id] === l).length;
  function slumpaLag() {
    S.lag = {};
    const s = Math.random() < 0.5 ? 0 : 1;
    blanda(S.spelare.filter(p => !p.borta).map(p => p.id)).forEach((id, i) => { S.lag[id] = (i + s) % 2; });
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
    const f = fys[id], i = f.plats;
    f.x = f.lag ? K.B - 9 : 9; f.y = [45, 22, 68, 34, 56][i % 5]; if (f.lag) f.y = K.H - f.y;
    f.a = f.lag ? Math.PI : 0; f.hp = S.strid.maxhp[id]; f.ute = 0; f.skydd = nu() + 1800;
    S.strid.hp[id] = f.hp;
  }
  const strid = {
    slumpaLag, sakraLag, bytLag,
    start() {
      sakraLag();
      const med = aktiva(), t = nu(), n = [antal(0), antal(1)];
      fys = {}; skott = []; handelser = []; nastaKraft = t + 4500 + 6000; smutsig = false;
      S.strid = { omgang: ++S.nr, karta: Math.floor(Math.random() * K.banor.length), poang: [0, 0], mal: 6 + 3 * Math.max(n[0], n[1]), hp: {}, maxhp: {}, ute: {}, stat: {}, kraft: [], guld: false, start: t + 4500, slutar: t + 4500 + 100000 };
      const raknare = [0, 0];
      med.forEach(p => {
        const l = S.lag[p.id], mindre = Math.max(1, n[1 - l] / n[l]);
        // Laget med färre spelare får lite mer liv.
        S.strid.maxhp[p.id] = Math.round(4 * (1 + (mindre - 1) * 0.2));
        S.strid.stat[p.id] = { k: 0, d: 0, t: 0, svit: 0 };
        fys[p.id] = { lag: l, plats: raknare[l]++, ix: 0, iy: 0, skjut: false, sikte: -1, vill: 0, sett: 0, nastaSkott: 0, takt: TAKT, trippel: 0, fart: 0 };
        hem(p.id);
      });
      senast = t;
    },
    ta(m) {
      const f = fys[m.id], t = nu();
      if (!f || m.t !== "spak") return false;
      const l = Math.hypot(m.x, m.y);
      if (!isFinite(l)) return false;
      f.ix = l > 0.2 ? m.x / l : 0; f.iy = l > 0.2 ? m.y / l : 0; f.sett = t;
      f.skjut = !!m.s; if (m.s) f.vill = t + 200;
      f.sikte = m.a >= 0 && m.a < 32 ? m.a : -1;
      return false;
    },
    skjut(id, t) {
      const f = fys[id], fiender = Object.keys(fys).filter(i => fys[i].lag !== f.lag && !fys[i].ute && !fys[i].borta).map(i => fys[i]);
      let a = f.sikte >= 0 ? f.sikte / 32 * Math.PI * 2 : f.a;
      // Siktehjälp: utan sikte tas närmaste synliga motståndare, med sikte rättas små missar.
      let basta = null, bv = 1e9;
      for (const e of fiender) {
        const d = Math.hypot(e.x - f.x, e.y - f.y);
        if (d > RACKVIDD * 0.8 || !fri(f.x, f.y, e.x, e.y)) continue;
        const tid = d / K.skottfart * 0.6, r = Math.atan2(e.y + e.iy * FART * tid - f.y, e.x + e.ix * FART * tid - f.x);
        let v = Math.abs(((r - a) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
        if (f.sikte >= 0 && v > 0.3) continue;
        if (f.sikte < 0) v = d;
        if (v < bv) { bv = v; basta = r; }
      }
      if (basta !== null) a = basta;
      f.a = a; f.nastaSkott = t + f.takt; f.vill = 0;
      a += (Math.random() - 0.5) * 0.13;
      (t < f.trippel ? [-0.2, 0, 0.2] : [0]).forEach(d => {
        const s = { nr: ++nr, av: id, lag: f.lag, x: f.x + Math.cos(a + d) * 5, y: f.y + Math.sin(a + d) * 5, vx: Math.cos(a + d) * K.skottfart, vy: Math.sin(a + d) * K.skottfart, kvar: RACKVIDD };
        if (iVagg(s.x, s.y, 0)) return;
        skott.push(s);
        handelse(["s", s.nr, Math.round(s.x * 10) / 10, Math.round(s.y * 10) / 10, Math.round(s.vx * 10) / 10, Math.round(s.vy * 10) / 10, s.lag]);
      });
    },
    steg() {
      const J = S.strid, t = nu(), dt = Math.min(0.1, (t - senast) / 1000);
      senast = t;
      if (t < J.start) return false;
      let andrat = false;
      const med = aktiva().map(p => p.id).filter(i => fys[i]);
      for (const id of Object.keys(fys)) {
        const f = fys[id];
        f.borta = !med.includes(id);
        if (f.ute) { if (t > f.ute) { hem(id); delete J.ute[id]; handelse(["h", id]); andrat = true; } continue; }
        if (f.borta || t - f.sett > 2500) { f.skjut = false; f.ix = f.iy = 0; continue; }
        const v = FART * (t < f.fart ? 1.5 : 1) * (f.skjut ? 0.85 : 1);
        f.x += f.ix * v * dt; f.y += f.iy * v * dt;
        for (const w of vagg()) {
          const nx = Math.max(w[0], Math.min(w[0] + w[2], f.x)), ny = Math.max(w[1], Math.min(w[1] + w[3], f.y));
          const dx = f.x - nx, dy = f.y - ny, d = Math.hypot(dx, dy);
          if (d < R && d > 0) { f.x = nx + dx / d * R; f.y = ny + dy / d * R; }
          else if (d === 0) { if (Math.min(f.x - w[0], w[0] + w[2] - f.x) < Math.min(f.y - w[1], w[1] + w[3] - f.y)) f.x = f.x < w[0] + w[2] / 2 ? w[0] - R : w[0] + w[2] + R; else f.y = f.y < w[1] + w[3] / 2 ? w[1] - R : w[1] + w[3] + R; }
        }
        f.x = Math.max(R, Math.min(K.B - R, f.x)); f.y = Math.max(R + 3, Math.min(K.H - R, f.y));
        if (f.sikte >= 0) f.a = f.sikte / 32 * Math.PI * 2; else if (!f.skjut && (f.ix || f.iy)) f.a = Math.atan2(f.iy, f.ix);
        if ((f.skjut || t < f.vill) && t > f.nastaSkott) strid.skjut(id, t);
        const k = J.kraft.findIndex(q => Math.hypot(q[0] - f.x, q[1] - f.y) < 8);
        if (k >= 0) {
          const typ = J.kraft.splice(k, 1)[0][2];
          if (typ === "trippel") f.trippel = t + BONUS; else if (typ === "fart") f.fart = t + BONUS; else if (typ === "skold") f.skydd = t + 5000;
          else { f.hp = J.maxhp[id]; J.hp[id] = f.hp; }
          handelse(["b", id, typ]); andrat = true;
        }
      }
      const kvar = [];
      for (const s of skott) {
        const ds = K.skottfart * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.kvar -= ds;
        if (s.kvar < 0 || s.x < 0 || s.x > K.B || s.y < 0 || s.y > K.H || iVagg(s.x, s.y, 0.3)) continue;
        const id = Object.keys(fys).find(i => { const f = fys[i]; return f.lag !== s.lag && !f.ute && !f.borta && Math.hypot(f.x - s.x, f.y - s.y) < 5; });
        if (!id) { kvar.push(s); continue; }
        const f = fys[id], skyddad = t < f.skydd;
        handelse(["t", s.nr, Math.round(s.x), Math.round(s.y), s.lag, skyddad ? 1 : 0]);
        if (skyddad) continue;
        f.hp--; J.hp[id] = f.hp; smutsig = true; J.stat[s.av].t++;
        if (f.hp <= 0) {
          f.ute = t + K.ute; J.ute[id] = 1; f.trippel = f.fart = 0;
          J.poang[s.lag]++; J.stat[s.av].k++; J.stat[s.av].svit++; J.stat[id].d++; J.stat[id].svit = 0;
          handelse(["u", id, s.av, Math.round(f.x), Math.round(f.y), J.stat[s.av].svit]); andrat = true;
        }
      }
      skott = kvar;
      if (t > nastaKraft) {
        nastaKraft = t + 8500;
        if (J.kraft.length < 2) for (let i = 0; i < 40; i++) {
          const x = 70 + Math.random() * 20, y = 9 + Math.random() * (K.H - 18);
          if (iVagg(x, y, 6) || J.kraft.some(q => Math.hypot(q[0] - x, q[1] - y) < 20)) continue;
          J.kraft.push([Math.round(x), Math.round(y), slump(["trippel", "skold", "fart", "hjarta"]), ++nr]); andrat = true; break;
        }
      }
      const kvarI = [0, 1].map(l => med.some(i => fys[i].lag === l)), P = J.poang;
      let vann = null;
      if (!kvarI[0] || !kvarI[1]) vann = kvarI[0] ? 0 : 1;
      else if (P[0] >= J.mal || P[1] >= J.mal) vann = P[0] > P[1] ? 0 : 1;
      else if (J.guld && P[0] !== P[1]) vann = P[0] > P[1] ? 0 : 1;
      else if (t > J.slutar) {
        if (P[0] !== P[1]) vann = P[0] > P[1] ? 0 : 1;
        else if (!J.guld) { J.guld = true; J.slutar = t + 45000; andrat = true; }
        else { const h = l => Object.keys(fys).filter(i => fys[i].lag === l).reduce((a, i) => a + J.stat[i].t, 0); vann = h(0) >= h(1) ? 0 : 1; }
      }
      if (vann !== null) { strid.klart(vann); return true; }
      if (smutsig) { smutsig = false; if (S.tv) andrat = andrat || "snart"; }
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
    pos() {
      const t = nu();
      return Object.keys(fys).filter(i => !fys[i].borta).map(id => {
        const f = fys[id], s = S.strid ? S.strid.stat[id] : { svit: 0 };
        return [id, Math.round(f.x * 10) / 10, Math.round(f.y * 10) / 10, (f.ute ? 1 : 0) | (t < f.skydd ? 2 : 0) | (t < f.fart ? 4 : 0) | (t < f.trippel ? 8 : 0) | (s.svit >= 3 ? 16 : 0), f.hp, Math.round(((f.a / (Math.PI * 2)) % 1 + 1) % 1 * 64) % 64];
      });
    }
  };
  return strid;
};
