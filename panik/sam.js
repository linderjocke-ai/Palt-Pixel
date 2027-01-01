/* Samarbetsspelen: banor, rörelse och regler. Det som står i Sam räknas lika hos spelledaren och i telefonerna. */
"use strict";
window.Sam = (function () {
  const HS = 6.2, DX = HS * Math.sqrt(3), DY = HS * 1.5, TAU = Math.PI * 2, klamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fro = f => () => { f = (f + 0x6D2B79F5) | 0; let t = Math.imul(f ^ f >>> 15, 1 | f); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const blanda = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const minne = {};

  /* Banor av sexkantiga plattor som går uppåt på skärmen (mot minus y). z = höjd i mitten av raden, k = lutning i sidled. */
  function nyBana() { return { pl: [], rad: [], mitt: [], z: [], k: [], flaggor: [], hinder: [], zoner: [] }; }
  function rad(B, cx, hw, typ, z = 0, k = 0) {
    const r = B.rad.length, l = []; B.rad.push(l); B.mitt.push(cx); B.z.push(z); B.k.push(k); if (hw <= 0) return r;
    const lagg = x => { l.push(B.pl.length); B.pl.push({ x, y: -r * DY, r, typ, h: z + k * (x - cx) }); };
    for (let q = -12; q <= 12; q++) { const x = (q + (r & 1) / 2) * DX; if (Math.abs(x - cx) <= hw) lagg(x); }
    if (!l.length) lagg((Math.round(cx / DX - (r & 1) / 2) + (r & 1) / 2) * DX);
    return r;
  }
  function flagga(B, cx) { const r = B.rad.length - 2; B.flaggor.push({ x: cx, y: -r * DY, r }); }
  // Markens höjd och lutning. Används av ägget, figurerna och grafiken.
  function hojd(B, x, y) { const q = klamp(-y / DY, 0, B.z.length - 1.001), r = Math.floor(q), u = q - r, h = i => B.z[i] + B.k[i] * (x - B.mitt[i]); return h(r) + (h(r + 1) - h(r)) * u; }
  const lutning = (B, x, y) => [(hojd(B, x + 1, y) - hojd(B, x - 1, y)) / 2, (hojd(B, x, y + 5) - hojd(B, x, y - 5)) / 10];
  const mjuk = u => u * u * (3 - 2 * u);
  const bygg = {
    bar(f) {
      const B = nyBana(), s = fro(f); let cx = 0; for (let i = 0; i < 5; i++) rad(B, 0, 30, 0); flagga(B, 0);
      // Tre partier kräver att man lyfter. Resten lottas, så att ingen bana är den andra lik.
      const delar = blanda(["staket", "lut", "backe"].concat(blanda(["pendel", "vind", "sten", "bro", "svang", "is", "hammare"], s).slice(0, 5)), s); while (/pendel|hammare|backe/.test(delar[0])) delar.push(delar.shift());
      delar.forEach((d, nr) => {
        const at = s() < .5 ? -1 : 1, r0 = B.rad.length, n = { bro: 9, backe: 13, lut: 12, staket: 10, hammare: 10 }[d] || 10, y = r => -(r0 + r) * DY;
        for (let i = 0; i < n; i++) {
          const u = (i + 1) / n; let c = cx, hw = 20, typ = 0, z = 0, k = 0;
          if (d === "bro") { c = cx + at * 20 * mjuk(u); hw = 12.5; typ = 1; } else if (d === "svang") { c = cx + at * 24 * Math.sin(u * Math.PI); hw = 16; } else if (d === "vind") hw = 21; else if (d === "sten") hw = 24; else if (d === "pendel") hw = 17;
          else if (d === "is") { c = cx + at * 15 * Math.sin(u * Math.PI); typ = 5; }
          else if (d === "backe") { z = 21 * (i < 6 ? mjuk(Math.min(1, (i + 1) / 6)) : mjuk(Math.min(1, (n - i - 1) / 6))); hw = 18; }
          else if (d === "lut") { const q = (i + .5) / n * 2, v = q < 1 ? q : q - 1; k = (q < 1 ? at : -at) * .36 * mjuk(Math.min(1, Math.min(v, 1 - v) * 4.5)); hw = 19; }
          rad(B, c, hw, typ, z, k);
        }
        if (d === "pendel") [2.5, 7].forEach((r, i) => B.hinder.push({ typ: "pendel", y: y(r), x: cx, A: 44, T: 5.2 - nr * .12, fas: s() * 6.28 + i * 2, r: 5 }));
        if (d === "sten") [1.5, 4.7, 8].forEach((r, i) => B.hinder.push({ typ: "sten", y: y(r), x: cx, A: 56, T: 4.4, fas: s() + i * .37, r: 5, at: i % 2 ? 1 : -1 }));
        if (d === "hammare") [2.5, 7].forEach((r, i) => B.hinder.push({ typ: "hammare", y: y(r), x: cx, T: 3.9 - nr * .06, fas: s() + i * .4, r: 9 }));
        if (d === "staket") [2.3, 7].forEach(r => B.hinder.push({ typ: "staket", y: y(r), x: cx, hw: 24 }));
        if (d === "vind") B.zoner.push({ y0: y(0), y1: y(n - 1), at, fas: s() * 6 });
        if (d === "bro") cx += at * 20;
        for (let i = 0; i < 3; i++) rad(B, cx, 25, 0); flagga(B, cx);
      });
      B.malRad = B.rad.length + 2; for (let i = 0; i < 6; i++) rad(B, cx, 31, 2); B.mal = { x: cx, y: -B.malRad * DY }; return B;
    },
    rep(f) {
      const B = nyBana(), s = fro(f); let cx = 0; for (let i = 0; i < 6; i++) rad(B, 0, 30, 0); flagga(B, 0);
      const gap = n => { for (let i = 0; i < n; i++) rad(B, cx, 0, 0); };
      // Först tre partier att värma upp på, sedan de svåra.
      const delar = blanda(["hopp", "stock", "skor"], s).concat(blanda(["svep", "blink", "pendel", "oar", "smal", "stock", "hopp"], s));
      delar.forEach((d, nr) => {
        const at = s() < .5 ? -1 : 1, svar = nr > 2, r0 = B.rad.length, y = r => -(r0 + r) * DY;
        if (d === "hopp") for (let k = 0; k < (svar ? 3 : 2); k++) { gap(svar && k ? 3 : 2); for (let i = 0; i < 2; i++) rad(B, cx, svar ? 11 : 16, 0); }
        if (d === "oar") for (let k = 0; k < 4; k++) { gap(2); cx += (k % 2 ? -at : at) * 15; for (let i = 0; i < 2; i++) rad(B, cx, 10, 0); }
        if (d === "skor") { for (let i = 0; i < 8; i++) { cx += at * (i < 4 ? 3 : -2); rad(B, cx, 15, 3); } gap(2); for (let i = 0; i < 2; i++) rad(B, cx, 13, 3); }
        if (d === "smal") { for (let i = 0; i < 9; i++) { cx += at * Math.sin(i / 9 * 6.28) * 7; rad(B, cx, 6, 1); } B.hinder.push({ typ: "pendel", y: y(4.5), x: B.mitt[r0 + 4], A: 46, T: 4.6, fas: s() * 6.28, r: 5 }); }
        if (d === "pendel") { for (let i = 0; i < 11; i++) rad(B, cx, 13, 1); [1.6, 5, 8.4].forEach((r, i) => B.hinder.push({ typ: "pendel", y: y(r), x: cx, A: 44, T: 4.3, fas: s() * 6.28 + i * 1.3, r: 5 })); }
        // Stockarna rullar mot er. De fyller hela bredden, så det enda som hjälper är att hoppa.
        if (d === "stock") { const n = 12; for (let i = 0; i < n; i++) rad(B, cx, 17, 0); B.hinder.push({ typ: "stock", x: cx, hw: 20, y0: y(n - .5), y1: y(-.3), T: svar ? 2.5 : 3.3, fas: s() }); }
        // Bommen snurrar runt en stolpe på en rund plattform.
        if (d === "svep") { [19, 27, 31, 32, 31, 27, 19].forEach(h => rad(B, cx, h, 0)); B.hinder.push({ typ: "svep", x: cx, y: y(3), R: 31, T: 4.1, fas: s() * 6.28, at }); }
        // Plattor som blinkar fram och försvinner i takt, två rader i taget.
        if (d === "blink") for (let i = 0; i < 12; i++) { const r = rad(B, cx, 14, 4); B.rad[r].forEach(p => { B.pl[p].g = (i >> 1) & 1; }); }
        cx = klamp(cx, -45, 45); for (let i = 0; i < 3; i++) rad(B, cx, 19, 0); flagga(B, cx);
      });
      gap(2); B.malRad = B.rad.length + 1; for (let i = 0; i < 6; i++) rad(B, cx, 31, 2); B.mal = { x: cx, y: -B.malRad * DY }; return B;
    }
  };
  function bana(spel, f) { const k = spel + f; if (!minne[k]) { for (const n in minne) delete minne[n]; const B = minne[k] = bygg[spel](f); for (const p of B.pl) p.brant = Math.hypot(...lutning(B, p.x, p.y)) > .09; } return minne[k]; }
  // Finns det mark här? ok(i) säger om platta i ligger kvar.
  function mark(B, x, y, ok) { const r0 = Math.round(-y / DY); for (let r = r0 - 1; r <= r0 + 1; r++) for (const i of B.rad[r] || []) { const p = B.pl[i], a = x - p.x, b = y - p.y; if (a * a + b * b < 59.5 && (!ok || ok(i))) return i; } return -1; }

  // En kula i en kedja. Samma i Bär ägget och Ihopknutna.
  const pendel = (h, sek) => ({ x: h.x + Math.sin(sek / h.T * TAU + h.fas) * h.A, v: Math.cos(sek / h.T * TAU + h.fas), h: 0 });
  /* ---------- Bär ägget ---------- */
  const bar = {
    V: 20, ring: 12.5, tallrik: 8.6, tid: 230, liv: 4, lyftkrav: .68,
    plats(i, n) { const a = (n === 2 ? Math.PI / 4 : Math.PI / 2) + i / n * TAU; return [Math.cos(a), Math.sin(a)]; },
    // Hinder rör sig efter klockan, så att alla skärmar är överens utan att något skickas.
    hinder(h, sek) {
      if (h.typ === "pendel") return pendel(h, sek); if (h.typ === "staket") return { x: h.x, v: 0, h: 0 };
      const u = ((sek / h.T + h.fas) % 1 + 1) % 1;
      // Stenblocket: hänger uppe, skakar till, smäller ner, ligger kvar och åker upp igen.
      if (h.typ === "hammare") return { x: h.x, v: 0, u, h: u < .55 ? 1 : u < .61 ? 1 - Math.pow((u - .55) / .06, 2) : u < .78 ? 0 : mjuk((u - .78) / .22), skakar: u > .4 && u < .55 };
      return { x: h.x + h.at * (u * 2 - 1) * h.A, v: h.at, h: Math.max(0, (Math.abs(u * 2 - 1) - .52)) * 70 * (u < .5 ? 1 : -1), u };
    },
    vind(z, sek) { return Math.pow(Math.max(0, Math.sin(sek * 1.15 + z.fas)), 1.2) * z.at; }
  };

  /* ---------- Ihopknutna ---------- */
  const BT = 4.3, BPA = .6;
  const rep = {
    FART: 36, hopp: { tid: 620, h: 11 }, tid: 260, liv: 4, L: n => n === 2 ? 29 : n < 5 ? 24 : 21, TAKT: 1.2,
    // När platta i rasar: först de bakom er, och de sköra strax efter att någon har klivit på dem.
    faller(J, B, i) { const p = B.pl[i], a = J.ras[i], b = p.typ === 2 ? 1e9 : J.plus + p.r / rep.TAKT + (i * 37 % 10) * .09; return a == null ? b : Math.min(a, b); },
    // Blinkande plattor: kvar = sekunder tills den försvinner (plus) eller kommer (minus).
    blink(p, sek) { const u = ((sek / BT + p.g * .5) % 1 + 1) % 1; return u < BPA ? (BPA - u) * BT : -(1 - u) * BT; },
    finns(J, B, i, sek) { return rep.faller(J, B, i) > sek && (B.pl[i].typ !== 4 || rep.blink(B.pl[i], sek) > 0); },
    hinder(h, sek) {
      if (h.typ === "pendel") return pendel(h, sek);
      if (h.typ === "svep") return { a: h.fas + h.at * sek / h.T * TAU, w: h.at / h.T * TAU };
      const u = ((sek / h.T + h.fas) % 1 + 1) % 1; return { y: h.y0 + (h.y1 - h.y0) * u, v: (h.y1 - h.y0) / h.T, u, h: u < .07 ? (1 - u / .07) * 22 : u > .94 ? -(u - .94) / .06 * 12 : 0 };
    },
    // Träffar hindret en figur på golvet? Ger riktningen man knuffas åt, annars null.
    traff(h, sek, x, y, uppe) {
      const q = rep.hinder(h, sek);
      if (h.typ === "pendel") { const a = x - q.x, b = y - h.y; return Math.hypot(a, b) < h.r + 4.2 ? [Math.sign(q.v) || 1, b / 14] : null; }
      if (uppe) return null;
      if (h.typ === "stock") return q.h < 5 && q.h > -4 && Math.abs(y - q.y) < 4.6 && Math.abs(x - h.x) < h.hw + 3 ? [(x - h.x) / 40, 1] : null;
      const a = x - h.x, b = y - h.y, d = Math.hypot(a, b); if (d > h.R + 1 || d < 2) return null; const v = Math.atan2(b, a) - q.a; return Math.abs(Math.sin(v)) * d < 3.1 ? [-b / d * h.at, a / d * h.at] : null;
    },
    kor(J, g, ix, iy, dt, fl) { const m = 1 - Math.exp(-dt * (fl & 4 ? 4 : 13)), v = rep.FART * (fl & 4 ? 1.16 : 1) * (fl & 256 ? .55 : 1); g.vx += (ix * v - g.vx) * m; g.vy += (iy * v - g.vy) * m; g.x += g.vx * dt; g.y += g.vy * dt; }
  };

  /* ---------- Försvara reaktorn ---------- */
  const forsvar = {
    R: 56, FART: 39, karna: 8.5, liv: 100, vagor: 8, mur: 21, hjartan: 3, bossar: [4, 8], maxmon: 52, klump: { fart: 44, r: 2.2, rackv: 62, avst: 37 },
    // 0 slem, 1 rusare, 2 tjockis, 3 boss, 4 spottare (skjuter på håll), 5 sprängslem (exploderar)
    monster: [{ hp: 66, v: 17, r: 4.6, s: 6 }, { hp: 34, v: 27, r: 3.5, s: 4 }, { hp: 290, v: 11, r: 7.4, s: 14 }, { hp: 1700, v: 7.8, r: 11.5, s: 26 }, { hp: 84, v: 15, r: 5, s: 5 }, { hp: 56, v: 23, r: 4.4, s: 13 }],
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
    B: 132, H: 84, FART: 40, rad: 4.4, farden: 88, tid: 220, svets: 2.1, rackvidd: 21, maxeld: 18,
    vagg: [[-24, -42, 4, 25], [-24, 17, 4, 25], [22, -42, 4, 25], [22, 17, 4, 25]],
    motor: { x: -57, y: 0 }, tunnor: { x: 54, y: 27 }, platar: { x: 0, y: -33 }, slackare: [{ x: -8, y: 34 }, { x: 8, y: 34 }],
    // Hål i skrovet: x, y, riktning utåt och om det är i golvet (botten på skrovet)
    hal: [[-51, -42, 0, -1], [-35, -42, 0, -1], [-13, -42, 0, -1], [13, -42, 0, -1], [36, -42, 0, -1], [53, -42, 0, -1], [-66, -25, -1, 0], [-66, 25, -1, 0], [66, -22, 1, 0], [66, 4, 1, 0], [-44, 32, 0, 1, 1], [-13, 22, 0, 1, 1], [14, 24, 0, 1, 1], [34, 31, 0, 1, 1]],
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
      if (har === 0) { const h = v[6].find(q => nara(lacker.hal[q[0]][0], lacker.hal[q[0]][1], 15)); if (h) return { t: "laga", text: "HÅLL: SVETSA", mal: h[0] }; }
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
    B: 270, H: 220, FART: 37, rad: 4.4, ljus: 29, minst: 15, tid: 300, rusa: 340, vila: 2300, gap: 7.6,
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
  return { nyBana, rad, blanda, HS, DX, DY, TAU, klamp, fro, bana, mark, hojd, lutning, bar, rep, forsvar, lacker, grotta, spel: ["bar", "rep", "forsvar", "lacker", "grotta"] };
})();
