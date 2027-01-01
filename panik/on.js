/* Sista på ön: regler och rörelse. Samma räkning hos spelledaren och i telefonerna. */
"use strict";
window.On = (function () {
  const S = 6.2, R = 60, plattor = [];
  for (let q = -14; q <= 14; q++) for (let r = -7; r <= 7; r++) { const x = S * Math.sqrt(3) * (q + r / 2), y = S * 1.5 * r, d = Math.hypot(x, y); if (d <= R) plattor.push({ x, y, d }); }
  const slump = fro => () => { fro = (fro + 0x6D2B79F5) | 0; let t = Math.imul(fro ^ fro >>> 15, 1 | fro); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const minne = {};
  // När varje platta rasar, i sekunder från starten. Bestäms av rundans frö, så alla skärmar är överens utan att något skickas.
  function ras(fro) {
    if (minne[fro]) return minne[fro];
    const s = slump(fro), v = s() * 6.28;
    return minne[fro] = plattor.map(p => 7 + (1 - p.d / R) * 44 + s() * 8 + (p.d > 6 ? Math.cos(Math.atan2(p.y, p.x) - v) * 5 : 6));
  }
  const K = {
    S, R, plattor, ras, FART: 41, rad: 4.6, rundor: 5,
    knuff: { tid: 230, fart: 118, vila: 900 },
    bonus: { jatte: { namn: "Jätten", farg: "#3ddc97", tid: 7000 }, super: { namn: "Superknuff", farg: "#ff5470", tid: 9000 }, vag: { namn: "Stötvåg", farg: "#ffc53d", tid: 0 }, jet: { namn: "Raketrygg", farg: "#7df9ff", tid: 5000 } },
    mark(x, y, sek, fro) { const t = ras(fro); for (let i = 0; i < plattor.length; i++) { const p = plattor[i], a = x - p.x, b = y - p.y; if (a * a + b * b < 59.5 && sek < t[i]) return true; } return false; },
    // f: x, y, vx, vy, dx, dy, dash, slir. t i millisekunder.
    kor(f, ix, iy, dt, t, jatte) {
      if (t < f.dash) { f.vx = f.dx * K.knuff.fart; f.vy = f.dy * K.knuff.fart; }
      else if (t < f.slir) { const m = Math.exp(-dt * 2.3); f.vx = f.vx * m + ix * 34 * dt; f.vy = f.vy * m + iy * 34 * dt; }
      else { const m = 1 - Math.exp(-dt * 13), v = K.FART * (jatte ? .82 : 1); f.vx += (ix * v - f.vx) * m; f.vy += (iy * v - f.vy) * m; }
      f.x += f.vx * dt; f.y += f.vy * dt;
    }
  };
  return K;
})();

window.OnVard = function (A) {
  const { S, nu, aktiva, slump, blanda, rang, avsluta } = A, K = window.On, TAU = Math.PI * 2, t1 = v => Math.round(v * 10) / 10;
  let fys = {}, senast = 0, handelser = [], nasta = 0, nr = 0;
  const handelse = e => { handelser.push(e); if (A.vidHandelse) A.vidHandelse(e); };
  const lever = () => Object.keys(fys).filter(i => !fys[i].faller);
  function runda(forsta) {
    const J = S.on, t = nu(), ids = blanda(aktiva().map(p => p.id).filter(i => J.poang[i] != null)), v = Math.random() * TAU;
    fys = {}; J.runda++; J.fro = Math.floor(Math.random() * 1e9); J.fas = "spel"; J.vann = null; J.ute = []; J.kraft = []; J.start = t + (forsta ? 3900 : 3300); nasta = J.start + 4000; J.med = ids.length;
    ids.forEach((id, i) => { const a = v + i / ids.length * TAU; fys[id] = { x: Math.cos(a) * 36, y: Math.sin(a) * 36, vx: 0, vy: 0, dx: 0, dy: 0, a: a + Math.PI, ix: 0, iy: 0, dash: 0, slir: 0, vila: 0, yr: 0, sett: t, luft: 0, faller: 0, jatte: 0, super: 0, jet: 0, sist: null }; });
    J.lage = ids.map(id => [id, t1(fys[id].x), t1(fys[id].y)]);
  }
  function knuffad(id, av, dx, dy, kraft, t) {
    const f = fys[id], k = Math.min(190, kraft * (1 + f.yr / 95) / (t < f.jatte ? 1.9 : 1)), slir = Math.round(300 + k * 3.2);
    f.vx = dx * k; f.vy = dy * k; f.slir = t + slir; f.dash = 0; f.yr = Math.min(250, f.yr + Math.round(kraft / 4)); if (av !== id) f.sist = { av, t };
    handelse(["k", id, av, t1(f.vx), t1(f.vy), slir, Math.round(k), t1(f.x), t1(f.y)]);
  }
  const on = {
    start() {
      S.on = { omgang: ++S.nr, runda: 0, antal: K.rundor, poang: {}, stat: {}, kraft: [], ute: [] };
      aktiva().forEach(p => { S.on.poang[p.id] = 0; S.on.stat[p.id] = { n: 0, v: 0 }; }); handelser = []; senast = nu(); runda(true);
    },
    ta(m) {
      const f = fys[m.id], t = nu(); if (!f) return false;
      if (m.t === "spak") {
        const l = Math.hypot(m.x, m.y); if (!isFinite(l)) return false;
        f.ix = l > .2 ? m.x / l : 0; f.iy = l > .2 ? m.y / l : 0; f.sett = t; if (m.n > 0) { f.n = m.n; f.nTid = t; }
      } else if (m.t === "knuff" && t > f.vila && t > S.on.start && !f.faller && S.on.fas === "spel") {
        const l = Math.hypot(m.x, m.y) || 0, a = l > .2 ? Math.atan2(m.y, m.x) : f.a;
        f.dx = Math.cos(a); f.dy = Math.sin(a); f.a = a; f.dash = t + K.knuff.tid; f.slir = 0; f.vila = t + K.knuff.vila; f.trf = {}; handelse(["d", m.id]);
      }
      return false;
    },
    steg() {
      const J = S.on, t = nu(); let dt = Math.min(.1, (t - senast) / 1000), andrat = false; senast = t;
      if (J.fas === "paus") { if (t < J.vantar) return false; if (J.runda >= J.antal || aktiva().filter(p => J.poang[p.id] != null).length < 2) { on.klart(); return true; } runda(false); return true; }
      if (t < J.start) return false;
      const med = aktiva().map(p => p.id), sek = (t - J.start) / 1000, n = Math.ceil(dt / .017); dt /= n;
      for (let s = 0; s < n; s++) {
        const kvar = lever();
        for (const id of kvar) {
          const f = fys[id]; if (t - f.sett > 2500) f.ix = f.iy = 0;
          K.kor(f, f.ix, f.iy, dt, t, t < f.jatte); if ((f.ix || f.iy) && t > f.slir && t > f.dash) f.a = Math.atan2(f.iy, f.ix);
        }
        for (const id of kvar) {
          const f = fys[id], rf = K.rad * (t < f.jatte ? 1.55 : 1);
          for (const id2 of kvar) {
            if (id2 === id) continue; const o = fys[id2], ro = K.rad * (t < o.jatte ? 1.55 : 1), x = o.x - f.x, y = o.y - f.y, d = Math.hypot(x, y) || .01;
            if (t < f.dash && d < rf + ro + 3 && !f.trf[id2] && (x * f.dx + y * f.dy) / d > .15) {
              f.trf[id2] = 1; const bx = x / d * .55 + f.dx * .45, by = y / d * .55 + f.dy * .45, l = Math.hypot(bx, by) || 1, stark = t < f.super;
              if (t < o.dash && (x * o.dx + y * o.dy) / d < -.15) { o.trf[id] = 1; knuffad(id, id2, -bx / l, -by / l, 52, t); knuffad(id2, id, bx / l, by / l, 52, t); break; } // krock: båda flyger
              knuffad(id2, id, bx / l, by / l, 66 * (stark ? 1.8 : 1) * (t < f.jatte ? 1.35 : 1), t);
              f.dash = 0; f.slir = t + 110; f.vx = -f.dx * 20; f.vy = -f.dy * 20; J.stat[id].n++; if (stark) f.super = 0;
            } else if (d < rf + ro && id < id2) { const g = (rf + ro - d) / 2, tf = t < f.jatte ? 3 : 1, to = t < o.jatte ? 3 : 1, a = g * 2 * to / (tf + to), b = g * 2 * tf / (tf + to); f.x -= x / d * a; f.y -= y / d * a; o.x += x / d * b; o.y += y / d * b; }
          }
        }
      }
      for (const id of lever()) {
        const f = fys[id], i = J.kraft.findIndex(q => Math.hypot(q[0] - f.x, q[1] - f.y) < 7.5);
        if (i >= 0) {
          const typ = J.kraft.splice(i, 1)[0][2]; andrat = true; handelse(["b", id, typ]);
          if (typ === "vag") { handelse(["v", id, t1(f.x), t1(f.y)]); for (const o of lever()) if (o !== id) { const g = fys[o], x = g.x - f.x, y = g.y - f.y, d = Math.hypot(x, y) || 1; if (d < 38) knuffad(o, id, x / d, y / d, 84 * (1.15 - d / 60), t); } }
          else f[typ] = t + K.bonus[typ].tid;
        }
        f.saknas = med.includes(id) ? 0 : f.saknas || t; const borta = f.saknas && t - f.saknas > 3000, ok = t < f.jet || K.mark(f.x, f.y, sek, J.fro); f.luft = ok ? 0 : f.luft || t;
        if (borta || (!ok && t - f.luft > 90)) {
          f.faller = t; J.ute.push(id); andrat = true; const s = f.sist && t - f.sist.t < 4500 && !borta ? f.sist.av : null;
          if (s && J.poang[s] != null) { J.poang[s]++; J.stat[s].v++; }
          handelse(["f", id, s, t1(f.x), t1(f.y), t1(f.vx), t1(f.vy)]);
        }
      }
      // Bonusar landar på plattor som ligger kvar ett tag till.
      if (t > nasta && J.kraft.length < 4) {
        nasta = t + 4200; const ras = K.ras(J.fro), bra = K.plattor.filter((p, i) => ras[i] > sek + 6 && !J.kraft.some(q => Math.hypot(q[0] - p.x, q[1] - p.y) < 12) && lever().every(i2 => Math.hypot(fys[i2].x - p.x, fys[i2].y - p.y) > 9));
        if (bra.length) { const p = slump(bra); J.kraft.push([t1(p.x), t1(p.y), slump(Object.keys(K.bonus)), ++nr]); andrat = true; }
      }
      const ras = K.ras(J.fro), f = J.kraft.length; J.kraft = J.kraft.filter(q => { const i = K.plattor.findIndex(p => Math.abs(p.x - q[0]) < .2 && Math.abs(p.y - q[1]) < .2); return i < 0 || sek < ras[i]; }); if (f !== J.kraft.length) andrat = true;
      const kvar = lever();
      if (kvar.length <= 1) {
        J.vann = kvar[0] || J.ute[J.ute.length - 1]; J.fas = "paus"; J.vantar = t + (J.runda >= J.antal ? 3600 : 4200); if (J.poang[J.vann] != null) J.poang[J.vann] += 3; J.kraft = []; handelse(["w", J.vann]); andrat = true;
      }
      return andrat;
    },
    klart() {
      const J = S.on;
      avsluta({ spel: "on", placering: rang(S.spelare.filter(p => J.poang[p.id] != null).map(p => ({ id: p.id, v: J.poang[p.id], text: `${J.poang[p.id]} poäng, ${J.stat[p.id].v} ${J.stat[p.id].v === 1 ? "nerknuffad" : "nerknuffade"}` }))) });
    },
    tick() { return false; },
    tomHandelser() { const h = handelser; handelser = []; return h; },
    // [id, x, y, flaggor, riktning 0–63, yrsel, vx, vy, spelarens klocka, runda]
    pos() {
      const t = nu(), r = S.on ? S.on.runda : 0;
      return Object.keys(fys).map(id => { const f = fys[id]; return [id, t1(f.x), t1(f.y), (f.faller ? 2 : 0) | (t < f.dash ? 4 : 0) | (t < f.slir ? 8 : 0) | (t < f.jatte ? 16 : 0) | (t < f.super ? 32 : 0) | (t < f.jet ? 64 : 0) | (t < f.vila ? 128 : 0), Math.round(((f.a / TAU) % 1 + 1) % 1 * 64) % 64, f.yr, Math.round(f.vx), Math.round(f.vy), f.n ? Math.round(f.n + t - f.nTid) : 0, r]; });
    }
  };
  return on;
};
