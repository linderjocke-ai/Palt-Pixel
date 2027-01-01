/* Samarbetsspelen: banor, rörelse och regler. Det som står i Sam räknas lika hos spelledaren och i telefonerna. */
"use strict";
window.Sam = (function () {
  const HS = 6.2, DX = HS * Math.sqrt(3), DY = HS * 1.5, TAU = Math.PI * 2, klamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fro = f => () => { f = (f + 0x6D2B79F5) | 0; let t = Math.imul(f ^ f >>> 15, 1 | f); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const blanda = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const minne = {};

  /* Banor av sexkantiga plattor som går uppåt på skärmen (mot minus y). */
  function nyBana() { return { pl: [], rad: [], mitt: [], flaggor: [], hinder: [], zoner: [] }; }
  function rad(B, cx, hw, typ) {
    const r = B.rad.length, l = []; B.rad.push(l); B.mitt.push(cx); if (hw <= 0) return r;
    let n = 0; for (let q = -12; q <= 12; q++) { const x = (q + (r & 1) / 2) * DX; if (Math.abs(x - cx) <= hw) { l.push(B.pl.length); B.pl.push({ x, y: -r * DY, r, typ }); n++; } }
    if (!n) { const q = Math.round(cx / DX - (r & 1) / 2); l.push(B.pl.length); B.pl.push({ x: (q + (r & 1) / 2) * DX, y: -r * DY, r, typ }); }
    return r;
  }
  function flagga(B, cx) { const r = B.rad.length - 2; B.flaggor.push({ x: cx, y: -r * DY, r }); }
  const bygg = {
    bar(f) {
      const B = nyBana(), s = fro(f); let cx = 0; for (let i = 0; i < 5; i++) rad(B, 0, 30, 0); flagga(B, 0);
      const delar = blanda(["pendel", "vind", "sten", "bro", "svang"], s); if (delar[0] === "pendel") delar.push(delar.shift());
      delar.forEach((d, nr) => {
        const at = s() < .5 ? -1 : 1, r0 = B.rad.length, n = d === "bro" ? 9 : 10;
        for (let i = 0; i < n; i++) {
          const u = (i + 1) / n; let c = cx, hw = 20;
          if (d === "bro") { c = cx + at * 20 * (u * u * (3 - 2 * u)); hw = 12.5; } else if (d === "svang") { c = cx + at * 24 * Math.sin(u * Math.PI); hw = 16; } else if (d === "vind") hw = 21; else if (d === "sten") hw = 24; else hw = 17;
          rad(B, c, hw, d === "bro" ? 1 : 0);
        }
        const y = r => -(r0 + r) * DY;
        if (d === "pendel") [2.5, 7].forEach((r, i) => B.hinder.push({ typ: "pendel", y: y(r), x: cx, A: 44, T: 5.2 - nr * .12, fas: s() * 6.28 + i * 2, r: 5 }));
        if (d === "sten") [1.5, 4.7, 8].forEach((r, i) => B.hinder.push({ typ: "sten", y: y(r), x: cx, A: 56, T: 4.6, fas: s() + i * .37, r: 5, at: i % 2 ? 1 : -1 }));
        if (d === "vind") B.zoner.push({ y0: y(0), y1: y(n - 1), at, fas: s() * 6 });
        if (d === "bro") cx += at * 20;
        for (let i = 0; i < 4; i++) rad(B, cx, 25, 0); flagga(B, cx);
      });
      B.malRad = B.rad.length + 2; for (let i = 0; i < 6; i++) rad(B, cx, 31, 2); B.mal = { x: cx, y: -B.malRad * DY }; return B;
    },
    rep(f) {
      const B = nyBana(), s = fro(f); let cx = 0; for (let i = 0; i < 6; i++) rad(B, 0, 30, 0); flagga(B, 0);
      const gap = n => { for (let i = 0; i < n; i++) rad(B, cx, 0, 0); };
      const delar = blanda(["hopp", "oar", "skor", "smal", "hopp", "skor", "oar", "hopp"], s);
      delar.forEach((d, nr) => {
        const at = s() < .5 ? -1 : 1;
        if (d === "hopp") for (let k = 0; k < 2; k++) { gap(nr > 4 && k ? 3 : 2); for (let i = 0; i < 3; i++) rad(B, cx, 17, 0); }
        if (d === "oar") for (let k = 0; k < 3; k++) { gap(2); cx += (k % 2 ? -at : at) * 13; for (let i = 0; i < 3; i++) rad(B, cx, 12, 0); }
        if (d === "skor") { for (let i = 0; i < 8; i++) { cx += at * (i < 4 ? 3 : -2); rad(B, cx, 15, 3); } if (nr > 2) { gap(2); for (let i = 0; i < 2; i++) rad(B, cx, 15, 3); } }
        if (d === "smal") for (let i = 0; i < 9; i++) { cx += at * Math.sin(i / 9 * 6.28) * 7; rad(B, cx, 6, 1); }
        cx = klamp(cx, -45, 45); for (let i = 0; i < 4; i++) rad(B, cx, 21, 0); flagga(B, cx);
      });
      gap(2); B.malRad = B.rad.length + 1; for (let i = 0; i < 6; i++) rad(B, cx, 31, 2); B.mal = { x: cx, y: -B.malRad * DY }; return B;
    }
  };
  function bana(spel, f) { const k = spel + f; if (!minne[k]) { for (const n in minne) delete minne[n]; minne[k] = bygg[spel](f); } return minne[k]; }
  // Finns det mark här? ok(i) säger om platta i ligger kvar.
  function mark(B, x, y, ok) { const r0 = Math.round(-y / DY); for (let r = r0 - 1; r <= r0 + 1; r++) for (const i of B.rad[r] || []) { const p = B.pl[i], a = x - p.x, b = y - p.y; if (a * a + b * b < 59.5 && (!ok || ok(i))) return i; } return -1; }

  /* ---------- Bär ägget ---------- */
  const bar = {
    V: 20, ring: 12.5, tallrik: 8.6, tid: 150, liv: 4,
    plats(i, n) { const a = (n === 2 ? 0 : Math.PI / 2) + i / n * TAU; return [Math.cos(a), Math.sin(a)]; },
    // Hinder rör sig efter klockan, så att alla skärmar är överens utan att något skickas.
    hinder(h, sek) {
      if (h.typ === "pendel") return { x: h.x + Math.sin(sek / h.T * TAU + h.fas) * h.A, v: Math.cos(sek / h.T * TAU + h.fas), h: 0 };
      const u = ((sek / h.T + h.fas) % 1 + 1) % 1; return { x: h.x + h.at * (u * 2 - 1) * h.A, v: h.at, h: Math.max(0, (Math.abs(u * 2 - 1) - .52)) * 70 * (u < .5 ? 1 : -1), u };
    },
    vind(z, sek) { return Math.pow(Math.max(0, Math.sin(sek * 1.15 + z.fas)), 1.5) * z.at; }
  };

  /* ---------- Ihopknutna ---------- */
  const rep = {
    FART: 36, hopp: { tid: 620, h: 11 }, tid: 170, liv: 4, L: n => n === 2 ? 29 : n < 5 ? 24 : 21, TAKT: 1.05,
    // När platta i rasar: först de bakom er, och de sköra strax efter att någon har klivit på dem.
    faller(J, B, i) { const p = B.pl[i], a = J.ras[i], b = p.typ === 2 ? 1e9 : J.plus + p.r / rep.TAKT + (i * 37 % 10) * .09; return a == null ? b : Math.min(a, b); },
    kor(J, g, ix, iy, dt, fl) { const m = 1 - Math.exp(-dt * (fl & 4 ? 4 : 13)), v = rep.FART * (fl & 4 ? 1.16 : 1) * (fl & 256 ? .55 : 1); g.vx += (ix * v - g.vx) * m; g.vy += (iy * v - g.vy) * m; g.x += g.vx * dt; g.y += g.vy * dt; }
  };

  /* ---------- Försvara reaktorn ---------- */
  const forsvar = {
    R: 56, FART: 39, karna: 8.5, liv: 100, vagor: 5, mur: 21, hjartan: 3,
    monster: [{ hp: 62, v: 16, r: 4.6, s: 6 }, { hp: 32, v: 25, r: 3.5, s: 4 }, { hp: 270, v: 10.5, r: 7.4, s: 14 }, { hp: 1700, v: 7.6, r: 11.5, s: 28 }],
    val: {
      skada: { namn: "Starkare skott", text: "35 % mer skada", farg: "#ff5470" }, takt: { namn: "Snabbare skott", text: "25 % högre takt", farg: "#ffc53d" }, laga: { namn: "Laga reaktorn", text: "+40 kraft", farg: "#3ddc97" },
      mur: { namn: "Bygg en mur", text: "Sex murar runt reaktorn", farg: "#c9a6ff" }, torn: { namn: "Kanontorn", text: "Skjuter helt själv", farg: "#4cc9f0" }, fart: { namn: "Raketskor", text: "Alla springer fortare", farg: "#7df9ff" }
    },
    kor(J, g, ix, iy, dt, fl) {
      const m = 1 - Math.exp(-dt * 13), v = fl & 1 ? 0 : forsvar.FART * (1 + .14 * (J.upp.fart || 0)); g.vx += (ix * v - g.vx) * m; g.vy += (iy * v - g.vy) * m; g.x += g.vx * dt; g.y += g.vy * dt;
      const d = Math.hypot(g.x, g.y) || .01, lo = forsvar.karna + 4, hi = forsvar.R - 3; if (d < lo) { g.x *= lo / d; g.y *= lo / d; } else if (d > hi) { g.x *= hi / d; g.y *= hi / d; }
    }
  };

  /* ---------- Skeppet läcker ---------- */
  const lacker = {
    B: 132, H: 84, FART: 40, rad: 4.4, farden: 88, tid: 200,
    vagg: [[-24, -42, 4, 25], [-24, 17, 4, 25], [22, -42, 4, 25], [22, 17, 4, 25]],
    motor: { x: -57, y: 0 }, tunnor: { x: 54, y: 27 }, platar: { x: 0, y: -33 }, slackare: [{ x: -8, y: 34 }, { x: 8, y: 34 }],
    hal: [[-45, -42, 0, -1], [-32, 42, 0, 1], [-50, 42, 0, 1], [-12, -42, 0, -1], [13, -42, 0, -1], [-15, 42, 0, 1], [16, 42, 0, 1], [36, -42, 0, -1], [53, -42, 0, -1], [36, 42, 0, 1], [66, -20, 1, 0], [66, 6, 1, 0]],
    namn: ["plåt", "släckare", "tunna"],
    kor(J, g, ix, iy, dt, fl) {
      const m = 1 - Math.exp(-dt * 13), v = lacker.FART * (fl & 256 ? .34 : fl & 512 ? .8 : 1); g.vx += (ix * v - g.vx) * m; g.vy += (iy * v - g.vy) * m; g.x += g.vx * dt; g.y += g.vy * dt; const R = lacker.rad;
      for (const w of lacker.vagg) { const nx = klamp(g.x, w[0], w[0] + w[2]), ny = klamp(g.y, w[1], w[1] + w[3]), a = g.x - nx, b = g.y - ny, d = Math.hypot(a, b); if (d < R && d > 0) { g.x = nx + a / d * R; g.y = ny + b / d * R; } else if (!d) g.x = g.x < w[0] + w[2] / 2 ? w[0] - R : w[0] + w[2] + R; }
      for (const [p, r] of [[lacker.motor, 8.5], [lacker.platar, 5]]) { const a = g.x - p.x, b = g.y - p.y, d = Math.hypot(a, b) || .01; if (d < r + R) { g.x = p.x + a / d * (r + R); g.y = p.y + b / d * (r + R); } }
      g.x = klamp(g.x, -lacker.B / 2 + R, lacker.B / 2 - R); g.y = klamp(g.y, -lacker.H / 2 + R, lacker.H / 2 - R);
    },
    // Vad knappen gör just nu. har = typ av sak man bär (-1 inget), v = världen som den skickas ut.
    kan(v, x, y, har, nr) {
      const nara = (a, b, r) => Math.hypot(x - a, y - b) < r;
      if (har === 2) return { t: "slapp", text: "SLÄPP" };
      const tunna = v[4].filter(s => s[1] === 2 && nara(s[2], s[3], 13) && s[4] < 2).sort((a, b) => Math.hypot(a[2] - x, a[3] - y) - Math.hypot(b[2] - x, b[3] - y))[0];
      if (har === 0) { const h = v[6].find(q => nara(lacker.hal[q[0]][0], lacker.hal[q[0]][1], 15)); if (h) return { t: "laga", text: "HÅLL: LAGA", mal: h[0] }; }
      if (har === 1 && v[5].some(e => nara(e[1], e[2], 21))) return { t: "slack", text: "HÅLL: SLÄCK" };
      const sl = v[4].filter(s => s[1] === 1 && s[4] === 0 && s[0] !== nr && nara(s[2], s[3], 11))[0];
      if (tunna) return { t: "ta", text: tunna[4] ? "HJÄLP TILL" : "LYFT", mal: tunna[0] };
      if (har !== 0 && nara(lacker.platar.x, lacker.platar.y, 15)) return { t: "plat", text: "TA PLÅT" };
      if (har !== 1 && sl) return { t: "ta", text: "TA SLÄCKARE", mal: sl[0] };
      if (har >= 0) return { t: "slapp", text: "SLÄPP" };
      return { t: "", text: "" };
    }
  };

  /* ---------- Ljuset i grottan ---------- */
  const grotta = {
    B: 270, H: 220, FART: 37, rad: 4.4, ljus: 29, minst: 15, tid: 200, rusa: 320, vila: 2600,
    karta(f) {
      const k = "grotta" + f; if (minne[k]) return minne[k]; for (const n in minne) delete minne[n];
      const s = fro(f), sten = [], kr = []; for (let i = 0; i < 900 && sten.length < 26; i++) { const x = (s() - .5) * (grotta.B - 30), y = (s() - .5) * (grotta.H - 30), r = 7 + s() * 9; if (Math.hypot(x, y - 75) < 34 || Math.hypot(x, y + 88) < 27 || sten.some(q => Math.hypot(q[0] - x, q[1] - y) < q[2] + r + 15)) continue; sten.push([Math.round(x), Math.round(y), Math.round(r * 10) / 10]); }
      for (let i = 0; i < 2500 && kr.length < 48; i++) { const x = (s() - .5) * (grotta.B - 20), y = (s() - .5) * (grotta.H - 20); if (Math.hypot(x, y - 75) < 30 || Math.hypot(x, y + 90) < 18 || sten.some(q => Math.hypot(q[0] - x, q[1] - y) < q[2] + 6) || kr.some(q => Math.hypot(q[0] - x, q[1] - y) < 21)) continue; kr.push([Math.round(x), Math.round(y)]); }
      return minne[k] = { sten, kr, start: { x: 0, y: 75 }, ut: { x: 0, y: -90 } };
    },
    kor(J, g, ix, iy, dt, fl) {
      const m = 1 - Math.exp(-dt * 13), v = fl & 1 ? 0 : grotta.FART * (fl & 4 ? 2 : 1) * (fl & 32 ? .64 : 1); g.vx += (ix * v - g.vx) * m; g.vy += (iy * v - g.vy) * m; g.x += g.vx * dt; g.y += g.vy * dt; grotta.ut(J, g, grotta.rad);
    },
    ut(J, g, R) { for (const q of grotta.karta(J.fro).sten) { const a = g.x - q[0], b = g.y - q[1], d = Math.hypot(a, b) || .01; if (d < q[2] + R) { g.x = q[0] + a / d * (q[2] + R); g.y = q[1] + b / d * (q[2] + R); } } g.x = klamp(g.x, -grotta.B / 2 + R, grotta.B / 2 - R); g.y = klamp(g.y, -grotta.H / 2 + R, grotta.H / 2 - R); }
  };
  return { HS, DX, DY, TAU, klamp, fro, bana, mark, bar, rep, forsvar, lacker, grotta, spel: ["bar", "rep", "forsvar", "lacker", "grotta"] };
})();
