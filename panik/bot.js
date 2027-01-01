/* Botar som fyller på när ni är färre än sex. De bor hos spelledaren och spelar med samma signaler som en telefon skickar. */
"use strict";
window.Botar = function (A) {
  const { S, nu, aktiva, slump, blanda, spela, SPEL } = A, TAU = Math.PI * 2;
  const minne = {}, r = Math.random, mellan = (a, b) => a + r() * (b - a), klamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const klocknormal = () => (r() + r() + r() + r() - 2) * .87; // ungefär normalfördelat kring 0
  const bot = id => minne[id] || (minne[id] = { nasta: 0, vass: mellan(.68, .96), fas: r() * 9, om: null, m: {} });
  const skilj = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  // Känner av sexton håll och väljer det bästa. Ger mjuka omvägar runt hål, murar och stenar.
  function hall(poang) { let b = -1e9, v = 0; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, p = poang(a, Math.cos(a), Math.sin(a)); if (p > b) { b = p; v = a; } } return v; }

  const B = {};

  /* ---------- Sista på ön ---------- */
  B.on = (b, id, t) => {
    const J = S.on, K = window.On; b.nasta = t + mellan(95, 170); if (J.fas !== "spel" || t < J.start - 200) return;
    const sek = (t - J.start) / 1000, pos = SPEL.on.pos(), jag = pos.find(p => p[0] === id); if (!jag || jag[3] & 2) return;
    const x = jag[1], y = jag[2], fl = jag[3], m = b.m, andra = pos.filter(p => p[0] !== id && !(p[3] & 2)), mark = (a, c, om) => K.mark(a, c, sek + om, J.fro);
    if (!andra.length) return spela({ id, t: "spak", x: 0, y: 0 });
    let mal = andra.find(p => p[0] === m.mal);
    if (!mal || t > m.byt) { mal = andra.map(p => [Math.hypot(p[1] - x, p[2] - y) * mellan(.6, 1.5) - p[5] * .08, p]).sort((a, c) => a[0] - c[0])[0][1]; m.mal = mal[0]; m.byt = t + mellan(1300, 2900); }
    const ras = K.ras(J.fro), trygg = om => { let bast = 1e9, v = [0, 0]; K.plattor.forEach((p, i) => { if (ras[i] < sek + om) return; const d = Math.hypot(p.x - x, p.y - y) + p.d * .25; if (d < bast) { bast = d; v = [p.x, p.y]; } }); return v; };
    let vx, vy, brott = false;
    const gava = J.kraft.map(q => [Math.hypot(q[0] - x, q[1] - y), q]).sort((a, c) => a[0] - c[0])[0];
    if (!mark(x, y, .9 + b.vass * .6)) { const p = trygg(3.2); vx = p[0] - x; vy = p[1] - y; brott = true; }
    else if (gava && gava[0] < 34 * b.vass) { vx = gava[1][0] - x; vy = gava[1][1] - y; }
    else {
      // Helst står man på insidan, så att knuffen går utåt.
      const ut = Math.atan2(mal[2], mal[1]), d = Math.hypot(mal[1] - x, mal[2] - y), inne = d > 26 ? 15 : 7;
      vx = mal[1] - Math.cos(ut) * inne - x; vy = mal[2] - Math.sin(ut) * inne - y; if (Math.hypot(vx, vy) < 5) { vx = mal[1] - x; vy = mal[2] - y; }
      // Nära kanten med någon tätt inpå: in mot mitten.
      if (d < 17 && !mark(x + (x - mal[1]) / d * 13, y + (y - mal[2]) / d * 13, .4) && r() < b.vass * .8) { vx = -x + (y - mal[2]) * .8; vy = -y - (x - mal[1]) * .8; }
    }
    const vill = Math.atan2(vy, vx) + klocknormal() * .22 * (1.4 - b.vass);
    const a = hall((v, cx, cy) => { let p = Math.cos(v - vill); [[6, 3], [12, 1.5], [18, .6]].forEach(([l, w]) => { if (!mark(x + cx * l, y + cy * l, l / 41 + (brott ? .15 : .55))) p -= w; }); return p; });
    spela({ id, t: "spak", x: Math.cos(a), y: Math.sin(a) });
    if (fl & (4 | 8 | 128) || t < (m.knuff || J.start + mellan(300, 1500))) return;
    for (const o of andra) {
      const d = Math.hypot(o[1] - x, o[2] - y); if (d > 23) continue;
      const v = Math.atan2(o[2] - y, o[1] - x), bak = s => !mark(o[1] + Math.cos(v) * s, o[2] + Math.sin(v) * s, .5);
      let p = .13 + (bak(14) ? .32 : 0) + (bak(26) ? .2 : 0) + o[5] / 300 + (fl & 32 ? .15 : 0);
      if (!mark(x + Math.cos(v) * 27, y + Math.sin(v) * 27, .3)) p *= d < 14 ? .7 : .25;
      if (r() < p * b.vass) { const s = v + klocknormal() * .2 * (1.5 - b.vass); m.knuff = t + mellan(950, 2300); spela({ id, t: "knuff", x: Math.cos(s), y: Math.sin(s) }); break; }
    }
  };

  /* ---------- Dragkampen ---------- */
  B.drag = (b, id, t) => {
    const D = S.drag, K = window.Drag; b.nasta = t + mellan(85, 130); if (D.fas !== "spel" || t < D.start) return;
    const p = SPEL.drag.pos().find(q => q[0] === id), m = b.m; if (!p) return;
    if (p[2] < .24 + .2 * (1 - b.vass)) m.vila = true; if (p[2] > .72) m.vila = false;
    const slut = D.slutar - t < 9000 ? .16 : 0, k = m.vila ? .36 : .3 + b.vass * .36 + slut + Math.sin(t / 640 + b.fas) * .17 + klocknormal() * .06;
    spela({ id, t: "dra", k: klamp(k, 0, 1) });
    if (!m.ryck) m.ryck = t + mellan(1500, 5500);
    if (t > m.ryck) { m.ryck = t + K.RYCK + mellan(500, 4200); m.ryckt = t; spela({ id, t: "ryck" }); }
  };

  /* ---------- Laserstriden ---------- */
  const RUTA = 4, rutnat = {};
  function nat(karta) {
    if (rutnat[karta]) return rutnat[karta];
    const K = window.Strid, w = Math.ceil(K.B / RUTA), h = Math.ceil(K.H / RUTA), fast = new Uint8Array(w * h), R = K.R + .6;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = (i + .5) * RUTA, y = (j + .5) * RUTA; if (x < R || y < R || x > K.B - R || y > K.H - R || K.banor[karta].some(v => x > v[0] - R && x < v[0] + v[2] + R && y > v[1] - R && y < v[1] + v[3] + R)) fast[j * w + i] = 1; }
    return rutnat[karta] = { w, h, fast };
  }
  const iMur = (karta, x, y, R) => window.Strid.banor[karta].some(v => x > v[0] - R && x < v[0] + v[2] + R && y > v[1] - R && y < v[1] + v[3] + R);
  const siktlinje = (karta, ax, ay, bx, by, R) => { const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 2.5); for (let i = 1; i < n; i++) if (iMur(karta, ax + (bx - ax) * i / n, ay + (by - ay) * i / n, R)) return false; return true; };
  // Närmaste vägen runt murarna. Ger en punkt en bit fram på vägen.
  function vag(karta, ax, ay, bx, by) {
    if (siktlinje(karta, ax, ay, bx, by, window.Strid.R + .4)) return [bx, by];
    const N = nat(karta), { w, h, fast } = N, ruta = (x, y) => {
      let i = klamp(Math.floor(x / RUTA), 0, w - 1), j = klamp(Math.floor(y / RUTA), 0, h - 1); if (!fast[j * w + i]) return j * w + i;
      let bast = 1e9, v = j * w + i; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= w || q >= h || fast[q * w + p]) continue; const d = Math.hypot((p + .5) * RUTA - x, (q + .5) * RUTA - y); if (d < bast) { bast = d; v = q * w + p; } } return v;
    };
    const fran = ruta(ax, ay), till = ruta(bx, by), avst = new Int16Array(w * h).fill(-1), ko = [till]; avst[till] = 0;
    for (let k = 0; k < ko.length && avst[fran] < 0; k++) { const c = ko[k], i = c % w; for (const [d, ok] of [[1, i < w - 1], [-1, i > 0], [w, c + w < w * h], [-w, c >= w]]) if (ok && !fast[c + d] && avst[c + d] < 0) { avst[c + d] = avst[c] + 1; ko.push(c + d); } }
    if (avst[fran] < 0) return [bx, by];
    let c = fran, v = null;
    for (let s = 0; s < 14 && c !== till; s++) {
      const i = c % w, g = [[1, i < w - 1], [-1, i > 0], [w, c + w < w * h], [-w, c >= w]].filter(([d, ok]) => ok && avst[c + d] >= 0 && avst[c + d] < avst[c]); if (!g.length) break; c += g[s % g.length][0];
      const p = [(c % w + .5) * RUTA, (Math.floor(c / w) + .5) * RUTA]; if (!v || siktlinje(karta, ax, ay, p[0], p[1], window.Strid.R + .2)) v = p; else break;
    }
    return v || [bx, by];
  }
  B.strid = (b, id, t) => {
    const J = S.strid, K = window.Strid; b.nasta = t + mellan(90, 150); if (t < J.start) return;
    const pos = SPEL.strid.pos(), jag = pos.find(p => p[0] === id), m = b.m; if (!jag || jag[3] & 1) { m.hp = 100; m.mal = null; return; }
    const x = jag[1], y = jag[2], hp = jag[4], vap = K.vapen[jag[6]], lag = S.lag[id];
    const fi = pos.filter(p => S.lag[p[0]] !== lag && !(p[3] & 1)).map(p => ({ p, d: Math.hypot(p[1] - x, p[2] - y), ser: siktlinje(J.karta, x, y, p[1], p[2], .4) })).sort((a, c) => a.d - c.d);
    const syns = fi.find(f => f.ser && f.d < vap.rackv * .95), traffad = hp < (m.hp || 100) - 4; m.hp = hp;
    if (!m.mal || t > m.tills || Math.hypot(m.mal[0] - x, m.mal[1] - y) < 5) {
      m.tills = t + mellan(500, 1300); m.sida = r() < .5 ? 1 : -1;
      const bra = J.kraft.filter(q => hp > 45 || ["hjarta", "skold", "spegel"].includes(q[2])).map(q => [Math.hypot(q[0] - x, q[1] - y), q]).sort((a, c) => a[0] - c[0])[0];
      if (bra && bra[0] < (hp < 45 ? 95 : jag[6] ? 30 : 58)) m.mal = [bra[1][0], bra[1][1]];
      else if (hp < 32 && syns) m.mal = [klamp(lag ? x + 45 : x - 45, 8, K.B - 8), klamp(y + mellan(-35, 35), 8, K.H - 8)];
      else if (syns) {
        // Har man någon i sikte rör man sig i sidled och håller lagom avstånd.
        const v = Math.atan2(y - syns.p[2], x - syns.p[1]) + m.sida * mellan(.35, .9), d = vap.rackv * (vap.id === "hagel" || vap.id === "blixt" ? .4 : .55); m.mal = [klamp(syns.p[1] + Math.cos(v) * Math.min(d, 62), 7, K.B - 7), klamp(syns.p[2] + Math.sin(v) * Math.min(d, 62), 7, K.H - 7)];
      } else if (fi.length) { const f = r() < .75 ? fi[0] : slump(fi); m.mal = [klamp(f.p[1] + mellan(-16, 16), 7, K.B - 7), klamp(f.p[2] + mellan(-16, 16), 7, K.H - 7)]; }
      else m.mal = [K.B * (lag ? .35 : .65) + mellan(-20, 20), mellan(15, K.H - 15)];
    }
    const p = vag(J.karta, x, y, m.mal[0], m.mal[1]), l = Math.hypot(p[0] - x, p[1] - y), a = Math.atan2(p[1] - y, p[0] - x), gar = l > 2.5;
    // Skjuter i skurar och siktar själv ibland, så att man hinner svara.
    if (t > (m.skur || 0)) { m.eld = !m.eld; m.skur = t + (m.eld ? mellan(450, 1300) * b.vass : mellan(250, 950) * (1.5 - b.vass)); }
    const skjuter = syns && m.eld && !(syns.p[3] & 2), slarv = syns && r() > b.vass * .8 ? Math.round((((Math.atan2(syns.p[2] - y, syns.p[1] - x) + klocknormal() * .5) / TAU) % 1 + 1) % 1 * 64) % 64 : -1;
    spela({ id, t: "spak", x: gar ? Math.cos(a) : 0, y: gar ? Math.sin(a) : 0, s: skjuter ? 1 : 0, a: skjuter ? slarv : -1 });
    if (traffad && r() < .4 * b.vass && t > (m.rull || 0)) { m.rull = t + K.rulla.vila + mellan(200, 2500); spela({ id, t: "rulla" }); }
  };

  /* ---------- Tre mot en ---------- */
  B.jakt = (b, id, t) => {
    const J = S.jakt, M = window.Info.arena; b.nasta = t + mellan(110, 210); if (t < J.start) return;
    const pos = SPEL.jakt.pos(), jag = pos.find(p => p[0] === id), m = b.m; if (!jag || jag[3] & 1) return;
    const x = jag[1], y = jag[2], mon = pos.find(p => p[0] === J.monster), ar = id === J.monster, rad = ar ? 7 : 4.2;
    const krock = (px, py) => { let k = 0; if (px < rad + 1 || px > M.b - rad - 1) k += .7; if (py < rad + 5 || py > M.h - rad - 1) k += .7; for (const h of J.hinder) if (Math.hypot(px - h[0], py - h[1]) < h[2] + rad) k += 1.1; return k; };
    let a;
    if (ar) {
      const byte = pos.filter(p => p[0] !== id && !(p[3] & 3)); if (!byte.length) return spela({ id, t: "ror", x: 0, y: 0 });
      let o = byte.find(p => p[0] === m.mal); if (!o || t > m.byt) { o = byte.map(p => [Math.hypot(p[1] - x, p[2] - y) * mellan(.75, 1.3), p]).sort((p, q) => p[0] - q[0])[0][1]; m.mal = o[0]; m.byt = t + mellan(1500, 3200); m.sist = null; }
      const d = Math.hypot(o[1] - x, o[2] - y), dt = m.sist ? (t - m.sist[2]) / 1000 : 0, vx = dt > .02 ? klamp((o[1] - m.sist[0]) / dt, -28, 28) : 0, vy = dt > .02 ? klamp((o[2] - m.sist[1]) / dt, -28, 28) : 0, fram = Math.min(.55, d / 60); m.sist = [o[1], o[2], t];
      const vill = Math.atan2(o[2] + vy * fram - y, o[1] + vx * fram - x) + klocknormal() * .5 * (1.35 - b.vass);
      a = hall((v, cx, cy) => Math.cos(v - vill) - krock(x + cx * 6, y + cy * 6) - krock(x + cx * 12, y + cy * 12) * .4);
      if (d < 27 && d > 9 && t > (m.rusa || 0) && r() < .22 * b.vass) { m.rusa = t + M.vilaMonster + mellan(200, 2200); spela({ id, t: "rusa" }); }
    } else {
      const fast = pos.filter(p => p[3] & 1), tagna = Object.keys(minne).filter(i => i !== id).map(i => minne[i].m.kristall).filter(Boolean), md = Math.hypot(mon[1] - x, mon[2] - y);
      // Tvekar ibland, som man gör när man letar efter nästa kristall.
      if (t < (m.tvekar || 0) && md > 24) return spela({ id, t: "ror", x: 0, y: 0 });
      if (r() < .055 * (1.6 - b.vass)) m.tvekar = t + mellan(250, 800);
      const mal = J.kristaller.map(k => [Math.hypot(k[0] - x, k[1] - y) * (k[2] === m.kristall ? .7 : mellan(.9, 1.3)) + (tagna.includes(k[2]) ? 28 : 0) + Math.max(0, 30 - Math.hypot(k[0] - mon[1], k[1] - mon[2])) * 1.3, k[0], k[1], k[2]])
        .concat(fast.map(p => [Math.hypot(p[1] - x, p[2] - y) * .6 - 8 + Math.max(0, 26 - Math.hypot(p[1] - mon[1], p[2] - mon[2])) * 2, p[1], p[2], 0])).sort((p, q) => p[0] - q[0])[0];
      m.kristall = mal ? mal[3] : 0; const vill = mal ? Math.atan2(mal[2] - y, mal[1] - x) : 0, rad2 = klamp((34 - md) / 20, 0, 1.15) * (.75 + b.vass * .3);
      a = hall((v, cx, cy) => { const px = klamp(x + cx * 13, 5, M.b - 5), py = klamp(y + cy * 13, 8, M.h - 5); return Math.cos(v - vill) * (1 - rad2 * .75) + (Math.hypot(px - mon[1], py - mon[2]) - md) / 13 * rad2 * 1.5 - krock(x + cx * 5, y + cy * 5) * (rad2 > .5 ? .7 : 1) - krock(x + cx * 10, y + cy * 10) * .35; }) + klocknormal() * .25 * (1.4 - b.vass);
      if (md < 17 && t > (m.rusa || 0) && r() < .4 * b.vass) { m.rusa = t + M.vilaAstro + mellan(300, 2500); spela({ id, t: "ror", x: Math.cos(a), y: Math.sin(a) }); spela({ id, t: "rusa" }); }
    }
    spela({ id, t: "ror", x: Math.cos(a), y: Math.sin(a) });
  };

  /* ---------- Stoppa klockan ---------- */
  B.stopp = (b, id, t) => {
    const K = S.stopp, m = b.m; b.nasta = t + 40; if (K.fas !== "gar" || K.tider[id] != null) return;
    if (m.runda !== K.runda) { m.runda = K.runda; m.tid = Math.max(1, K.mal + klocknormal() * { vanlig: .55, takt: .95, ljuger: .75 }[K.typ] * (1.7 - b.vass)); }
    if ((t - K.start) / 1000 * K.takt >= m.tid) spela({ id, t: "stopp", runda: K.runda, tid: m.tid });
  };

  /* ---------- Klottret ---------- */
  B.klotter = (b, id, t) => {
    const K = S.klotter, m = b.m, nyckel = K.runda + K.fas + (K.varv || 0); b.nasta = t + 120;
    if (m.nyckel !== nyckel) { m.nyckel = nyckel; m.da = t + (K.fas === "samla" ? mellan(150, 900) : mellan(1600, 6500)); }
    if (t < m.da) return;
    if (K.fas === "samla" && !K.bilder[id]) spela({ id, t: "bild", runda: K.runda, bild: window.Botrit(K.ord, K.regel, K.farg) });
    else if (K.fas === "rosta" && K.ordning.includes(id) && !K.roster[K.varv][id]) {
      const andra = K.ordning.filter(x => x !== id), vikt = x => { const p = S.spelare.find(q => q.id === x), n = K.bilder[x].reduce((a, s) => a + s[2].length, 0); return n < 30 ? .05 : (p && !p.bot ? 1.9 : 1) * (.6 + Math.min(1.1, n / 900)); };
      let s = r() * andra.reduce((a, x) => a + vikt(x), 0), pa = andra[0]; for (const x of andra) { s -= vikt(x); if (s <= 0) { pa = x; break; } }
      spela({ id, t: "rost", runda: K.runda, varv: K.varv, pa, betyg: vikt(pa) < .1 ? 1 : slump([3, 3, 4, 4, 5]) });
    }
  };

  /* ---------- Panik på skeppet ---------- */
  B.panik = (b, id, t) => {
    const P = S.panik, m = b.m; b.nasta = t + 130; if (P.paus) { m.order = {}; return; }
    if (P.meteor) { if (!m.skold) m.skold = t + mellan(800, 2700); if (t > m.skold) spela({ id, t: "skold" }); return; } m.skold = 0;
    m.order = m.order || {};
    // Boten hör det som ropas och letar en stund innan den hittar rätt reglage. Ibland hinner den inte.
    for (const [av, o] of Object.entries(P.order)) {
      const s = (P.paneler[id] || []).find(q => q.id === o.styr); if (!s) continue;
      if (!m.order[o.nr]) m.order[o.nr] = t + (av === id ? mellan(1100, 2600) : mellan(1900, 4600)) * (1.45 - b.vass * .5) * (r() < .07 ? 2.6 : 1);
      if (t > m.order[o.nr]) { spela({ id, t: "styr", sid: s.id, varde: s.typ === "knapp" ? 1 : o.mal }); b.nasta = t + mellan(300, 700); return; }
    }
  };

  /* ---------- Bomben ---------- */
  B.bomb = (b, id, t) => {
    const K = S.bomb, m = b.m; b.nasta = t + 120; if (K.paus || K.hallare !== id) { m.uppg = 0; return; }
    if (m.uppg !== K.uppg) { m.uppg = K.uppg; m.da = t + mellan(2000, 4600) * (1.5 - b.vass * .5) + (r() < .22 ? mellan(1200, 3200) : 0); }
    const kvar = aktiva().filter(p => p.id !== id && K.liv[p.id] > 0); if (t > m.da && kvar.length) spela({ id, t: "kasta", till: slump(kvar).id, uppg: K.uppg });
  };

  /* ---------- Samarbetsspelen ---------- */
  const SAM = window.Sam, folk = () => aktiva().filter(p => !p.bot).map(p => p.id);
  const spak = (id, a, k, s) => spela({ id, t: "spak", x: a === null ? 0 : Math.cos(a) * k, y: a === null ? 0 : Math.sin(a) * k, s: s ? 1 : 0 });

  // Botarna i Bär ägget går dit människorna drar. De lyfter sin sida när ägget rullar mot dem.
  B.bar = (b, id, t, sjalv) => {
    const J = S.sam, G = SAM.bar, m = b.m, F = SPEL.bar.fys, w = SPEL.bar.pos()[0], p = J.plats[id]; b.nasta = t + mellan(70, 130); if (J.fas !== "spel" || t < J.start || !p) return;
    const ex = w[3], ey = w[4], l = Math.hypot(ex, ey), in_ = ex * p[0] + ey * p[1], fart = in_ - (m.forra || 0), bor = F[id].bor; m.forra = in_;
    if (bor && !m.lyft) m.lyft = t + mellan(140, 430) * (1.7 - b.vass); else if (!bor && m.lyft && t > m.lyft) m.lyft = 0;
    if (fart < -.45 && in_ < 1 && l < 6.5) m.lyft = 0; // ägget är redan på väg tillbaka
    const lyfter = m.lyft && t > m.lyft, hj = folk().filter(i => i !== id && F[i]); let ix = 0, iy = 0;
    if (!sjalv && hj.length) { hj.forEach(i => { ix += F[i].ix / hj.length; iy += F[i].iy / hj.length; }); m.ix = (m.ix || 0) + (ix - (m.ix || 0)) * .5; m.iy = (m.iy || 0) + (iy - (m.iy || 0)) * .5; ix = m.ix; iy = m.iy; }
    else {
      const C = SAM.bana("bar", J.fro), sek = (t - J.start) / 1000, r = Math.round(-w[2] / SAM.DY), mal = C.mitt[Math.min(C.mitt.length - 1, r + 2)]; let gar = l > 5 ? .25 : .8;
      for (const h of C.hinder) { const d = w[2] - h.y; if (h.typ === "staket" || d < 15 || d > 31) continue; for (let s = 0; s < 2.7; s += .2) { const q = G.hinder(h, sek + s), yy = w[2] - s * 15; if (h.typ === "hammare" ? Math.abs(yy - h.y) < 20 && q.h < .5 : Math.abs(yy - h.y) < 15 && q.h < 12 && q.h > -6 && Math.abs(q.x + Math.sign(q.v) * 2 - w[1]) < 17) gar = 0; } }
      if (!gar) { m.vant = m.vant || t; if (t - m.vant > 5500) { gar = .9; if (t - m.vant > 8500) m.vant = 0; } } else if (!(t - m.vant < 8500)) m.vant = 0;
      const a = Math.atan2(-2 * SAM.DY, mal - w[1]); ix = Math.cos(a) * gar; iy = Math.sin(a) * gar; if (!gar) ix = klamp((mal - w[1]) / 20, -.4, .4);
    }
    spela({ id, t: "spak", x: ix, y: iy, s: lyfter ? 1 : 0 });
  };

  // Ihopknutna: håll dig nära människorna, hoppa över luckorna och dra upp den som hänger.
  B.rep = (b, id, t, sjalv) => {
    const J = S.sam, G = SAM.rep, m = b.m, F = SPEL.rep.fys, f = F[id]; b.nasta = t + mellan(60, 110); if (J.fas !== "spel" || t < J.start || !f) return;
    const C = SAM.bana("rep", J.fro), sek = (t - J.start) / 1000, ok = om => i => G.finns(J, C, i, sek + om) && G.faller(J, C, i) > sek + om, tryck = () => { spela({ id, t: "spak", x: 0, y: 0, s: 1 }); spela({ id, t: "spak", x: 0, y: 0, s: 0 }); };
    if (f.hang) { if (t > (m.tr || 0)) { m.tr = t + mellan(300, 700); tryck(); } return; }
    if (f.tung) { if (t > (m.tr || 0)) { m.tr = t + mellan(260, 560) * (1.6 - b.vass); tryck(); } if (SAM.mark(C, f.x, f.y, ok(1.6)) >= 0) return; }
    const r = Math.max(0, Math.round(-f.y / SAM.DY)), ids = J.kedja.filter(i => F[i]), i0 = ids.indexOf(id), hang = ids.some(i => F[i].hang), andra = (sjalv ? ids : folk()).filter(i => i !== id && F[i] && !F[i].hang); let rr = Math.min(r + 2, C.rad.length - 1); while (rr < C.rad.length - 2 && !C.rad[rr].length) rr++;
    const sidan = (i0 - (ids.length - 1) / 2) * (C.rad[rr].length > 3 ? 7 : 1.5), mal = [C.mitt[rr] + sidan, -rr * SAM.DY], a0 = Math.atan2(mal[1] - f.y, mal[0] - f.x), stressad = SAM.mark(C, f.x, f.y, ok(2.2)) < 0;
    const ledaren = andra.length ? Math.min(...andra.map(i => F[i].y)) : f.y, sist = andra.length ? Math.max(...andra.map(i => F[i].y)) : f.y;
    const vantar = !stressad && (hang || (sjalv ? sist - f.y > 17 : ledaren - f.y > 7) || (r >= C.malRad + 1 + (i0 % 2)));
    // Något på väg? En stock eller bom hoppar man över, en kula väntar man ut.
    const uppe = t < (f.hopp || 0) + G.hopp.tid; let hoppNu = false, stanna = false;
    if (t > f.skydd) for (const h of C.hinder) {
      if (h.typ === "pendel") { const d = f.y - h.y; if (d < 7 || d > 21) continue; for (let s = .1; s < .9; s += .1) { const q = G.hinder(h, sek + s), yy = f.y - s * 30; if (Math.abs(yy - h.y) < 9 && Math.abs(q.x - f.x) < 12) stanna = true; } }
      else if (h.typ !== "stock" && Math.abs(h.y - f.y) > 36) continue; else if (!uppe) for (let s = .16; s < .34; s += .06) if (G.traff(h, sek + s, f.x + f.vx * s * .6, f.y + f.vy * s * .6, false)) hoppNu = true;
    }
    if (hoppNu && Math.random() < .55 + .4 * b.vass) { spak(id, vantar ? null : a0, 1, false); spak(id, vantar ? null : a0, 1, true); m.sl = 1; return; }
    if (vantar || (stanna && !uppe && !stressad)) { spak(id, null, 0, false); return; }
    const a = a0, cx = Math.cos(a), cy = Math.sin(a), fram = s => SAM.mark(C, f.x + cx * s, f.y + cy * s, ok(.35)) >= 0, iLuft = t < (f.hopp || 0) + G.hopp.tid;
    const hoppa = !iLuft && !fram(5.5) && (fram(15) || fram(20) || fram(24)), smal = hall((v, x, y) => Math.cos(v - a) - (SAM.mark(C, f.x + x * 7, f.y + y * 7, ok(.4)) < 0 ? 1.4 : 0) - (SAM.mark(C, f.x + x * 12, f.y + y * 12, ok(.5)) < 0 ? .25 : 0));
    const v = iLuft || hoppa ? a : smal; spak(id, v, 1, false); if (hoppa) { spak(id, v, 1, true); m.sl = 1; }
  };

  B.forsvar = (b, id, t) => {
    const J = S.sam, G = SAM.forsvar, m = b.m, F = SPEL.forsvar.fys, f = F[id]; b.nasta = t + mellan(90, 160); if (J.fas !== "spel" || t < J.start || !f) return;
    if (J.val) { if (!m.rost) m.rost = t + mellan(1500, 4800); else if (t > m.rost && !J.rost[id]) { const hr = folk().map(i => J.rost[i]).filter(Boolean); spela({ id, t: "rosta", pa: hr.length && r() < .6 ? slump(hr) : slump(J.val) }); } } else m.rost = 0;
    if (f.hj <= 0) return; const w = SPEL.forsvar.pos()[0], mon = w[2].map(q => ({ x: q[1], y: q[2], typ: q[3], r: G.monster[q[3]].r })), v = window.Strid.vapen[f.vapen], bot_ = Object.keys(F).sort(), nr = bot_.indexOf(id);
    const nara = mon.map(q => [Math.hypot(q.x - f.x, q.y - f.y) - q.r, q]).sort((a, c) => a[0] - c[0]), hot = mon.map(q => [Math.hypot(q.x, q.y) + Math.abs(((Math.atan2(q.y, q.x) - nr * 1.1) % TAU + TAU) % TAU - Math.PI) * 15, q]).sort((a, c) => a[0] - c[0])[0];
    let mal = null; const nere = Object.keys(F).map(i => F[i]).find(o => o.hj <= 0 && !mon.some(q => Math.hypot(q.x - o.x, q.y - o.y) < 15)), lada = w[4].map(q => [Math.hypot(q[0] - f.x, q[1] - f.y), q]).sort((a, c) => a[0] - c[0])[0];
    if (nere) mal = [nere.x, nere.y, 5]; else if (lada && !f.vapen && lada[0] < 48 * b.vass) mal = [lada[1][0], lada[1][1], 1]; else { const a = hot ? Math.atan2(hot[1].y, hot[1].x) + (nr % 3 - 1) * .35 : nr / bot_.length * TAU; mal = [Math.cos(a) * 21, Math.sin(a) * 21, 5]; }
    let mx = mal[0] - f.x, my = mal[1] - f.y; const d = Math.hypot(mx, my); if (d < mal[2]) mx = my = 0; else { mx /= d; my /= d; } const fara = nara[0]; if (fara && fara[0] < 11 && t > f.skydd - 300) { const q = fara[1], k = (11 - fara[0]) / 6, dd = Math.hypot(f.x - q.x, f.y - q.y) || 1; mx += (f.x - q.x) / dd * k; my += (f.y - q.y) / dd * k; }
    if (t > (m.sl || 0)) { m.eld = !m.eld; m.sl = t + (m.eld ? mellan(700, 2000) * b.vass : mellan(120, 480)); } const l = Math.hypot(mx, my); spak(id, l > .25 ? Math.atan2(my, mx) : null, 1, m.eld && fara && fara[0] < Math.min(v.rackv, 62));
  };

  B.lacker = (b, id, t) => {
    const J = S.sam, G = SAM.lacker, m = b.m, F = SPEL[J.spel].fys, f = F[id]; b.nasta = t + mellan(100, 190); if (J.fas !== "spel" || t < J.start || !f) return;
    const w = SPEL[J.spel].pos()[0], bransle = w[2], saker = w[4], eldar = w[5], hal_ = w[6], min = saker.find(s => s[0] === f.har), typ = min ? min[1] : -1, d = (x, y) => Math.hypot(x - f.x, y - f.y), tagna = Object.keys(minne).filter(i => i !== id && F[i]).map(i => minne[i].m.jobb).filter(Boolean);
    const bast = (l, n) => l.map(q => [d(q.x, q.y) + (tagna.includes(n + q.k) ? 70 : 0), q]).sort((a, c) => a[0] - c[0])[0]; let mal = null, gor = "";
    const H = hal_.map(h => ({ x: G.hal[h[0]][0] - G.hal[h[0]][2] * 8, y: G.hal[h[0]][1] - G.hal[h[0]][3] * 8, k: h[0] })), E = eldar.map(e => ({ x: e[1], y: e[2], k: e[0] })), T = saker.filter(s => s[1] === 2 && s[4] < 2).map(s => ({ x: s[2], y: s[3], k: s[0], n: s[4] })), SL = saker.filter(s => s[1] === 1 && s[4] === 0).map(s => ({ x: s[2], y: s[3], k: s[0] }));
    if (typ === 2) { mal = { x: G.motor.x + 10, y: G.motor.y }; m.jobb = "t"; }
    else if (typ === 0 && H.length) { const q = bast(H, "h")[1]; mal = q; gor = d(q.x, q.y) < 6 ? "hall" : ""; m.jobb = "h" + q.k; }
    else if (typ === 1 && E.length) { const q = bast(E, "e")[1]; mal = q; if (d(q.x, q.y) < 17) { gor = "hall"; mal = null; } m.jobb = "e" + q.k; }
    else {
      // Välj det som brådskar mest: en tom tank, en kompis som släpar ensam, bränder eller hål.
      const val = [], bar_ = saker.some(s => s[1] === 2 && s[4] > 0), ensam = T.filter(q => q.n === 1).map(q => [d(q.x, q.y), q]).sort((a, c) => a[0] - c[0])[0];
      if (T.length && !bar_ && !tagna.includes("t")) val.push([bransle * 1.1 - 22 + d(T[0].x, T[0].y) * .2, () => { const q = T.slice().sort((a, c) => d(a.x, a.y) - d(c.x, c.y))[0]; m.jobb = "t"; return q; }, 9]);
      if (ensam && !tagna.includes("tt")) val.push([ensam[0] * .5 - 15, () => { m.jobb = "tt"; return ensam[1]; }, 9]);
      if (E.length && typ !== 1 && SL.length && !tagna.includes("e" + bast(E, "e")[1].k)) val.push([bast(SL, "s")[0] * .4 - 14, () => { m.jobb = "e" + bast(E, "e")[1].k; return bast(SL, "s")[1]; }, 8]);
      if (H.length && typ !== 0 && !tagna.includes("h" + bast(H, "h")[1].k)) val.push([d(G.platar.x, G.platar.y) * .4 - 10, () => { m.jobb = "h" + bast(H, "h")[1].k; return { x: G.platar.x, y: G.platar.y + 11 }; }, 3.6]);
      const v = val.sort((a, c) => a[0] - c[0])[0]; if (v) { mal = v[1](); if (d(mal.x, mal.y) < v[2]) gor = "tryck"; } else { m.jobb = null; if (!m.vilo || r() < .02) m.vilo = { x: mellan(-14, 14), y: mellan(-14, 14) }; mal = m.vilo; if (d(mal.x, mal.y) < 5) mal = null; }
    }
    if (gor === "tryck") { if (t > (m.tr || 0)) { m.tr = t + mellan(350, 800); spak(id, null, 0, true); spak(id, null, 0, false); } return; }
    let a = null; if (mal) { const zon = x => x < -22 ? -1 : x > 24 ? 1 : 0; let px = mal.x, py = mal.y; if (zon(f.x) !== zon(px)) { const ver = (zon(f.x) === -1 || (zon(f.x) === 0 && zon(px) === -1)) ? -22 : 24, ho = Math.sign(px - f.x); if (Math.abs(f.y) > 13 && Math.abs(f.x - ver) < 20) { px = ver - ho * 6; py = klamp(f.y, -10, 10); } else { px = ver + ho * 6; py = klamp(f.y, -11, 11); } } const vill = Math.atan2(py - f.y, px - f.x); a = d(px, py) < 3 ? null : hall((v, cx, cy) => { let p = Math.cos(v - vill); for (const [q, R] of [[G.motor, 12], [G.platar, 9]]) if (Math.hypot(f.x + cx * 6 - q.x, f.y + cy * 6 - q.y) < R) p -= .8; return p; }); }
    spak(id, a, 1, gor === "hall");
  };

  B.grotta = (b, id, t, sjalv) => {
    const J = S.sam, G = SAM.grotta, m = b.m, F = SPEL.grotta.fys, f = F[id]; b.nasta = t + mellan(90, 160); if (J.fas !== "spel" || t < J.start || !f || f.tagen) return;
    const w = SPEL.grotta.pos()[0], lx = w[1], ly = w[2], R = w[3], av = w[4], C = G.karta(J.fro), d = (x, y) => Math.hypot(x - f.x, y - f.y), dl = d(lx, ly), ids = Object.keys(F), fast = ids.filter(i => F[i].tagen).map(i => F[i]); let mal = null, k = 1, rusa = false; void sjalv;
    const kr = J.kr.map(i => C.kr[i]);
    if (av === id) {
      const efter = ids.filter(i => i !== id && !F[i].tagen && Math.hypot(F[i].x - f.x, F[i].y - f.y) > R - 3).length, q = fast.length ? fast.map(o => [d(o.x, o.y), [o.x, o.y]]).sort((p, q) => p[0] - q[0])[0][1] : J.port ? [C.ut.x, C.ut.y] : kr.length ? kr.map(o => [d(o[0], o[1]), o]).sort((p, q) => p[0] - q[0])[0][1] : null;
      if (efter && !(m.vant > 25)) { m.vant = (m.vant || 0) + 1; } else { m.vant = 0; if (q && d(q[0], q[1]) > (fast.length ? R * .5 : J.port ? 6 : 1)) mal = q; }
    } else {
      const led = ids.filter(i => !F[i].tagen).sort((p, q) => Math.hypot(F[p].x - lx, F[p].y - ly) - Math.hypot(F[q].x - lx, F[q].y - ly));
      if (!av && !w[5] && led[0] === id) mal = [lx, ly]; else if (dl > R - 5) { mal = [lx, ly]; rusa = dl > R + 2; }
      else if (J.port && Math.hypot(lx - C.ut.x, ly - C.ut.y) < R + 14) mal = d(C.ut.x, C.ut.y) > 11 ? [C.ut.x, C.ut.y] : null;
      else { const tag_ = Object.keys(minne).filter(i => i !== id).map(i => minne[i].m.kr), n = kr.filter(q => Math.hypot(q[0] - lx, q[1] - ly) < R + 1 && !tag_.includes(q.join())).map(q => [d(q[0], q[1]), q]).sort((p, q) => p[0] - q[0])[0]; m.kr = n ? n[1].join() : null; if (n) mal = n[1]; else { const a = ids.indexOf(id) / ids.length * TAU, px = lx + Math.cos(a) * R * .42, py = ly + Math.sin(a) * R * .42; if (d(px, py) > 6) mal = [px, py]; } }
    }
    // Siktar en skugga in sig på boten springer den mot lampan, och rusar undan om det är bråttom.
    const jagad = f.jagad; if (jagad && av !== id) { if (!m.radd) m.radd = t + mellan(180, 620) * (1.6 - b.vass); if (t > m.radd) { mal = dl > 5 ? [lx, ly] : null; if (dl > R * .55 && r() < .25) rusa = true; } } else m.radd = 0;
    // Kommer den inte närmare, till exempel för att en sten är i vägen, går den runt en stund.
    if (mal && d(mal[0], mal[1]) > 7) { if (!m.kollT || t - m.kollT > 1600) { if (m.kollT && t - m.kollT < 2600 && Math.hypot(f.x - m.kollX, f.y - m.kollY) < 9) { m.runt = t + mellan(900, 1700); m.sida = r() < .5 ? -1.35 : 1.35; } m.kollT = t; m.kollX = f.x; m.kollY = f.y; } } else m.kollT = 0;
    let a = null; if (mal) { const vill = Math.atan2(mal[1] - f.y, mal[0] - f.x) + (t < (m.runt || 0) ? m.sida : 0); a = hall((v, cx, cy) => { let p = Math.cos(v - vill); for (const s of C.sten) for (const l of [6, 13]) if (Math.hypot(f.x + cx * l - s[0], f.y + cy * l - s[1]) < s[2] + 4.6) p -= l < 8 ? .9 : .45; return p; }); if (d(mal[0], mal[1]) < 2) a = null; }
    // En rusning rakt på en skugga skrämmer bort den.
    if (av !== id && t > f.vila && !rusa) { const s = w[6].find(s => d(s[0], s[1]) < 20 && (dl > R - 14 || s[2] === 2)); if (s && r() < .22 * b.vass) { a = Math.atan2(s[1] - f.y, s[0] - f.x); rusa = true; } }
    spak(id, a, k, rusa && t > f.vila);
  };

  if (window.KulBotar) window.KulBotar(B, { S, SPEL, spela, spak, hall, mellan, slump, klamp, folk, aktiva, r });

  return {
    // För provkörning: låter en människas figur styras av samma regler som botarna.
    prova(id) { const t = nu(), b = bot(id), spel = S[S.spel] || S.sam; if (S.fas !== "spel" || !spel) return; if (b.spel !== spel) { b.spel = spel; b.m = {}; b.nasta = 0; } if (t >= b.nasta) { b.nasta = t + 100; B[S.spel](b, id, t, true); } },
    tick() {
      const t = nu(), fn = B[S.spel]; if (!fn) return;
      for (const p of blanda(aktiva().filter(q => q.bot))) {
        const b = bot(p.id), spel = S[S.spel] || S.sam; if (!spel) return;
        if (b.spel !== spel) { b.spel = spel; b.m = {}; b.nasta = 0; }
        if (t >= b.nasta) { b.nasta = t + 100; fn(b, p.id, t); if (S.fas !== "spel" || (S[S.spel] || S.sam) !== spel) return; }
      }
    },
    // En bot som hör en lagkompis rycka i repet försöker rycka samtidigt.
    handelse(e) {
      if (!S.drag || e[0] !== "r") return; const t = nu(), lag = S.lag[e[1]];
      for (const p of aktiva()) if (p.bot && p.id !== e[1] && S.lag[p.id] === lag) { const m = bot(p.id).m; if (t - (m.ryckt || 0) > window.Drag.RYCK && r() < .5) m.ryck = t + mellan(170, 620); }
    }
  };
};
