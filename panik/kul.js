/* Färgkriget, Robotboll, Lavan stiger, Förklädda, Frys!, Taktfast och Sabotören: banor, rörelse och regler.
   Det som står här räknas lika hos spelledaren och i telefonerna. Läggs till i Sam. */
"use strict";
(function (K) {
  const TAU = Math.PI * 2, klamp = K.klamp, rep = K.rep;
  // Gemensam gång: mjuk fart mot dit spaken pekar
  const ga = (g, ix, iy, dt, v, tag = 13) => { const m = 1 - Math.exp(-dt * tag); g.vx += (ix * v - g.vx) * m; g.vy += (iy * v - g.vy) * m; g.x += g.vx * dt; g.y += g.vy * dt; };
  const runt = (g, x, y, r) => { const a = g.x - x, b = g.y - y, d = Math.hypot(a, b) || .01; if (d < r) { g.x = x + a / d * r; g.y = y + b / d * r; } };

  /* ---------- Färgkriget ---------- */
  const farg = {
    NX: 22, NY: 14, C: 6.4, FART: 41, tid: 75, pelare: [[-35, 0, 6.5], [35, 0, 6.5], [0, -20, 6], [0, 20, 6]], pensel: 5.4, stor: 10.5, krav: 30, langd: 30, bomb: 17,
    kor(J, g, ix, iy, dt, fl, w) {
      // Man springer fortare på sin egen färg och segare på andras.
      const r = w && w[1], i = farg.ruta(g.x, g.y), min = J.ordning.indexOf(g.id) + 1, c = r ? +r[i] || 0 : 0;
      ga(g, ix, iy, dt, farg.FART * (c === min ? 1.1 : c ? .8 : 1) * (fl & 4 ? 1.38 : 1));
      g.x = klamp(g.x, -farg.B / 2 + 4, farg.B / 2 - 4); g.y = klamp(g.y, -farg.H / 2 + 4, farg.H / 2 - 4); for (const p of farg.pelare) runt(g, p[0], p[1], p[2] + 4);
    },
    ruta(x, y) { return klamp(Math.floor(y / farg.C + farg.NY / 2), 0, farg.NY - 1) * farg.NX + klamp(Math.floor(x / farg.C + farg.NX / 2), 0, farg.NX - 1); },
    plats(i) { return [(i % farg.NX - farg.NX / 2 + .5) * farg.C, (Math.floor(i / farg.NX) - farg.NY / 2 + .5) * farg.C]; },
    stolpe(i) { const [x, y] = farg.plats(i); return farg.pelare.some(p => Math.hypot(x - p[0], y - p[1]) < p[2] - .5); }
  };
  farg.B = farg.NX * farg.C; farg.H = farg.NY * farg.C;

  /* ---------- Robotboll ---------- */
  const boll = {
    B: 144, H: 86, mal: 18, djup: 13, R: 8.5, FART: 41, tid: 150, vinst: 5, rackvidd: 21, vila: 750,
    kor(J, g, ix, iy, dt) {
      ga(g, ix, iy, dt, boll.FART); const inne = Math.abs(g.y) < boll.mal - 4, mx = boll.B / 2 - 4 + (inne ? boll.djup : 0);
      g.x = klamp(g.x, -mx, mx); g.y = klamp(g.y, -boll.H / 2 + 4, boll.H / 2 - 4); if (Math.abs(g.x) > boll.B / 2 - 4) g.y = klamp(g.y, -boll.mal + 4, boll.mal - 4);
    }
  };

  /* ---------- Lavan stiger ---------- */
  const DY = K.DY, TOPP = 226;
  const lava = {
    FART: 37, hopp: { tid: 620, h: 11 }, tid: 170, liv: 3, stig: 1.55, knuff: 13.5, hinder: rep.hinder, traff: rep.traff, blink: rep.blink, minne: {},
    bana(f) {
      if (lava.minne[f]) return lava.minne[f]; lava.minne = {}; const B = K.nyBana(), s = K.fro(f); let cx = 0, z = 0; const rad = (x, hw, typ, upp = lava.stig) => { z += upp; return K.rad(B, x, hw, typ, z, 0); };
      B.trygg = []; for (let i = 0; i < 6; i++) { K.rad(B, 0, 30, 0, 0, 0); } B.trygg.push(3);
      const sorter = ["hopp", "stock", "blink", "oar", "svep", "pendel", "smal", "sten", "delad"]; let ko = [], nr = 0;
      while (B.rad.length < TOPP) {
        if (!ko.length) { ko = K.blanda(sorter, s); if (!nr) ko = ["hopp", "sten"].concat(ko.filter(x => x !== "hopp" && x !== "sten")); }
        const d = ko.shift(), at = s() < .5 ? -1 : 1, r0 = B.rad.length, y = r => -(r0 + r) * DY, svar = nr > 7; nr++;
        const gap = n => { for (let i = 0; i < n; i++) rad(cx, 0, 0); };
        if (d === "hopp") for (let k = 0; k < 3; k++) { gap(svar && k === 1 ? 3 : 2); for (let i = 0; i < 2; i++) rad(cx, svar ? 15 : 20, 0); }
        if (d === "oar") for (let k = 0; k < 3; k++) { gap(2); cx += (k % 2 ? -at : at) * 15; for (let i = 0; i < 2; i++) rad(cx, 13, 0); }
        if (d === "blink") for (let i = 0; i < 10; i++) { const r = rad(cx, 17, 4); B.rad[r].forEach(p => { B.pl[p].g = (i >> 1) & 1; }); }
        if (d === "stock") { const n = 12; for (let i = 0; i < n; i++) rad(cx, 22, 0); B.hinder.push({ typ: "stock", x: cx, hw: 25, y0: y(n - .5), y1: y(-.3), T: svar ? 2.5 : 3.1, fas: s() }); }
        if (d === "sten") { for (let i = 0; i < 11; i++) rad(cx, 24, 0); for (let i = 0; i < 4; i++) B.hinder.push({ typ: "stock", liten: true, x: cx + (i - 1.5) * 13, hw: 4, y0: y(11), y1: y(-.5), T: 2.7 + (i * 7 % 3) * .35, fas: s() }); }
        if (d === "svep") { [20, 27, 31, 32, 31, 27, 20].forEach(h => rad(cx, h, 0, 0)); B.hinder.push({ typ: "svep", x: cx, y: y(3), R: 31, T: svar ? 3.5 : 4.2, fas: s() * 6.28, at }); }
        if (d === "pendel") { for (let i = 0; i < 10; i++) rad(cx, 16, 1); [2, 5, 8].forEach((r, i) => B.hinder.push({ typ: "pendel", y: y(r), x: cx, A: 44, T: 4.2, fas: s() * 6.28 + i * 1.3, r: 5 })); }
        if (d === "smal") for (let i = 0; i < 9; i++) rad(cx + Math.sin(i / 9 * 6.28) * 9 * at, 8, 1);
        // Två vägar: en smal och en med hopp
        if (d === "delad") for (let i = 0; i < 10; i++) { const r = B.rad.length, h = z + lava.stig; z = h; B.rad.push([]); B.mitt.push(cx); B.z.push(h); B.k.push(0); [-1, 1].forEach(q => { if (q === at && i % 4 > 1) return; for (const o of [-5.4, 5.4]) { const x = cx + q * 19 + o + (r & 1 ? 2.7 : -2.7); B.rad[r].push(B.pl.length); B.pl.push({ x, y: -r * DY, r, typ: q === at ? 0 : 1, h }); } }); }
        cx = klamp(cx, -40, 40); for (let i = 0; i < 3; i++) rad(cx, 24, 0, 0); B.trygg.push(B.rad.length - 2);
      }
      for (let i = 0; i < 2; i++) rad(cx, 26, 2); B.toppRad = B.rad.length + 2; for (let i = 0; i < 6; i++) rad(cx, 30, 2, 0); B.mal = { x: cx, y: -B.toppRad * DY }; return lava.minne[f] = B;
    },
    finns(B, i, sek) { return B.pl[i].typ !== 4 || rep.blink(B.pl[i], sek) > 0; },
    z(B, r) { const i = klamp(r, 0, B.z.length - 1.01), a = Math.floor(i); return r < 0 ? r * 2 : B.z[a] + (B.z[a + 1] - B.z[a]) * (i - a); },
    // Vem står framför mig, så nära att knappen blir KNUFF?
    offer(g, andra) { let b = null, bd = lava.knuff; for (const o of andra) { const dx = o.x - g.x, dy = o.y - g.y, d = Math.hypot(dx, dy); if (d < bd && d > .1 && (dx * Math.cos(g.a) + dy * Math.sin(g.a)) / d > .35) { bd = d; b = o; } } return b; },
    kor(J, g, ix, iy, dt, fl) { ga(g, ix, iy, dt, lava.FART * (fl & 4 ? 1.16 : 1), fl & 4 ? 4 : 13); }
  };

  /* ---------- Förklädda ---------- */
  const forkl = { B: 196, H: 132, N: 24, GANG: 20, tid: 75, rundor: 3, slag: 12.5, vila: 2300, pelare: [[-73, -41], [73, -41], [0, 2], [-73, 43], [73, 43]], stolpe: 4.5, NX: 19, NY: 13,
    ut(g) { g.x = klamp(g.x, -forkl.B / 2 + 5, forkl.B / 2 - 5); g.y = klamp(g.y, -forkl.H / 2 + 5, forkl.H / 2 - 5); for (const p of forkl.pelare) runt(g, p[0], p[1], forkl.stolpe + 3.5); } };

  /* ---------- Frys! ---------- */
  const frys = { L: 128, FART: 10.5, tid: 120, liv: 3, bak: 34, granser: 430, bredd: n => Math.min(18, 92 / Math.max(3, n)), plats(i, n) { return (i - (n - 1) / 2) * frys.bredd(n); } };

  /* ---------- Taktfast ---------- */
  // Låten går i 135 slag i minuten. Varje vers är 24 slag, sedan fyra slag vila innan det går fortare.
  const takt = {
    BPM: 135, T0: .045, VARM: 12, VERS: 24, VILA: 4, FART: [1, 1.1, 1.2, 1.31], kraft: 100, tid: 90, minne: {},
    start: v => takt.VARM + v * (takt.VERS + takt.VILA), slut: () => takt.start(takt.FART.length),
    vers: b => b < takt.VARM ? -1 : Math.min(takt.FART.length - 1, Math.floor((b - takt.VARM) / (takt.VERS + takt.VILA))),
    fart: b => takt.FART[Math.max(0, takt.vers(b + 2))],
    // Noterna: [slag, sort, längd]. Sort 0 tryck, 1 håll, 2 skaka. De åtta första är uppvärmning.
    noter(f) {
      if (takt.minne[f]) return takt.minne[f]; takt.minne = {}; const s = K.fro(f), l = []; for (let b = 4; b < takt.VARM; b++) l.push([b, 0, 0, 1]);
      for (let v = 0; v < takt.FART.length; v++) {
        const b0 = takt.start(v); let b = 0, skak = 0;
        while (b < takt.VERS - 1) {
          const q = s(), kvar = takt.VERS - b;
          if (b >= 6 && kvar > 5 && b - skak > 9 && q < .5) { l.push([b0 + b, 2, 3]); skak = b; b += 4; continue; }
          if (kvar > 4 && q > .84 - v * .02) { l.push([b0 + b, 1, 2]); b += 3; continue; }
          const m = v === 0 ? [[0], [0], [0, 1]] : v === 1 ? [[0, 1], [0, 1], [0, .5, 1]] : v === 2 ? [[0, .5, 1], [0, 1, 1.5], [0, 1]] : [[0, .5, 1, 1.5], [0, .5, 1], [0, 1, 1.5], [0, .5, 1.5]];
          m[Math.floor(s() * m.length)].forEach(d => l.push([b0 + b + d, 0, 0])); b += 2;
        }
      }
      return takt.minne[f] = l;
    },
    plats(i, n) { return [(i - (n - 1) / 2) * Math.min(24, 110 / n), 0]; }
  };

  /* ---------- Sabotören ---------- */
  // Samma skepp som i Skeppet läcker, men en i besättningen vill sänka det.
  const sabo = { vila: 13000, rost: 22, resultat: 5200, straff: 14, moten: [.4, .75] };

  Object.assign(K, { ga, runt, farg, boll, lava, forkl, frys, takt, sabo });
})(window.Sam);
