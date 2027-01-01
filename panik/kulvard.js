/* Färgkriget, Robotboll, Lavan stiger, Förklädda, Frys!, Taktfast och Sabotören hos spelledaren. Bygger på samma grund som samarbetsspelen. */
"use strict";
window.KulVard = function (A, V) {
  const { S, nu, aktiva, slump, blanda, rang } = A, { spel, lackerSpel, vand, handelse, t1, t2, mellan, avst, antal, nr } = V, K = window.Sam, TAU = Math.PI * 2, klamp = K.klamp;
  let F = {}; const ut = {}, lagg = (namn, tid, R) => { ut[namn] = spel(namn, tid, R); };
  const fys = namn => (F = ut[namn].fys), namnet = id => (S.spelare.find(p => p.id === id) || { namn: "Någon" }).namn;
  const knuffad = (f, x, y, v, t, ms) => { const d = Math.hypot(f.x - x, f.y - y) || 1; f.sx = (f.x - x) / d * v; f.sy = (f.y - y) / d * v; f.stot = t + ms; f.vx = f.sx * .3; f.vy = f.sy * .3; };
  // Kroppar som går in i varandra glider isär.
  function isar(l, r = 7.6) { for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .1; if (d < r) { const g = (r - d) / d * .25; a.x -= dx * g; a.y -= dy * g; b.x += dx * g; b.y += dy * g; } } }
  const spelaren = J => aktiva().filter(p => J.stat[p.id]);
  const vinnare = l => l.filter(r => r.plats === 1).map(r => r.id);

  /* ---------- Färgkriget ---------- */
  (function () {
    const G = K.farg; let rut = [], bomber = [], lador = [], nastaLada = 0, sagt = 0;
    const mala = (J, x, y, r, n) => { let nya = 0; const r2 = r * r, c = G.C; for (let gy = Math.floor((y - r) / c + G.NY / 2); gy <= (y + r) / c + G.NY / 2; gy++) for (let gx = Math.floor((x - r) / c + G.NX / 2); gx <= (x + r) / c + G.NX / 2; gx++) { if (gx < 0 || gy < 0 || gx >= G.NX || gy >= G.NY) continue; const i = gy * G.NX + gx, p = G.plats(i); if (rut[i] === n || rut[i] < 0 || (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y) > r2) continue; rut[i] = n; nya++; } return nya; };
    const andelar = J => { const a = J.ordning.map(() => 0); rut.forEach(v => { if (v > 0) a[v - 1]++; }); const tot = rut.filter(v => v >= 0).length; return a.map(v => v / tot * 100); };
    const rader = J => { const a = andelar(J); return rang(spelaren(J).map(p => ({ id: p.id, v: Math.round(a[J.ordning.indexOf(p.id)] * 10), text: `${Math.round(a[J.ordning.indexOf(p.id)])} % av golvet` }))); };
    const klart = J => { J.vinnare = vinnare(rader(J)); const a = andelar(J), v = J.vinnare[0]; return { vann: true, text: J.vinnare.length > 1 ? "Delad seger!" : `${namnet(v)} målade ${Math.round(a[J.ordning.indexOf(v)])} % av golvet` }; };
    lagg("farg", G.tid, {
      start(J, ids, t) {
        J.ordning = ids; rut = Array.from({ length: G.NX * G.NY }, (_, i) => G.stolpe(i) ? -1 : 0); bomber = []; lador = []; nastaLada = t + 11000; sagt = 0;
        ids.forEach((id, i) => { const a = i / ids.length * TAU + .4, f = fys("farg")[id]; Object.assign(f, { x: Math.cos(a) * G.B * .38, y: Math.sin(a) * G.H * .36, a: a + Math.PI, ladd: 0, fart: 0, bred: 0, yr: 0 }); mala(J, f.x, f.y, 9, i + 1); });
      },
      tryck(J, id, f, t) { if (f.ladd < G.krav || t < f.yr) return false; f.ladd = 0; const x = klamp(f.x + Math.cos(f.a) * G.langd, -G.B / 2 + 5, G.B / 2 - 5), y = klamp(f.y + Math.sin(f.a) * G.langd, -G.H / 2 + 5, G.H / 2 - 5); bomber.push({ id, x, y, t: t + 520 }); handelse("b", nr(), t1(f.x), t1(f.y), t1(x), t1(y), id); return false; },
      steg(J, dt, t, sek, med) {
        const l = med.map(i => fys("farg")[i]);
        for (const id of med) {
          const f = F[id], n = J.ordning.indexOf(id) + 1; if (t < f.yr) { f.ix = f.iy = 0; } if (t < (f.stot || 0)) { f.x += f.sx * dt; f.y += f.sy * dt; } else vand(f);
          f.id = id; G.kor(J, f, f.ix, f.iy, dt, t < f.fart ? 4 : 0, [0, rut]);
          if (t >= f.yr) { const ny = mala(J, f.x, f.y, t < f.bred ? G.stor : G.pensel, n); if (ny) { const fore = f.ladd; f.ladd = Math.min(G.krav, f.ladd + ny); J.stat[id].r += ny; if (fore < G.krav && f.ladd >= G.krav) handelse("l", id); } }
          const q = lador.findIndex(q => Math.hypot(q[0] - f.x, q[1] - f.y) < 8); if (q >= 0) { const typ = lador.splice(q, 1)[0][2]; if (typ) f.bred = t + 7500; else f.fart = t + 6500; handelse("k", id, typ); }
        }
        isar(l);
        bomber = bomber.filter(b => { if (t < b.t) return true; const n = J.ordning.indexOf(b.id) + 1; J.stat[b.id].n++; J.stat[b.id].r += mala(J, b.x, b.y, G.bomb, n); handelse("p", t1(b.x), t1(b.y), b.id); for (const id of med) { const f = F[id]; if (id !== b.id && t > f.skydd && Math.hypot(f.x - b.x, f.y - b.y) < G.bomb) { knuffad(f, b.x, b.y, 90, t, 260); f.yr = t + 1150; f.skydd = t + 2600; handelse("o", id, b.id); } } return false; });
        if (t > nastaLada && lador.length < 3) { nastaLada = t + 6500; for (let i = 0; i < 20; i++) { const r = Math.floor(Math.random() * rut.length), p = G.plats(r); if (rut[r] < 0 || med.some(i => Math.hypot(F[i].x - p[0], F[i].y - p[1]) < 20)) continue; lador.push([t1(p[0]), t1(p[1]), Math.random() < .5 ? 0 : 1, nr()]); break; } }
        return false;
      },
      varld: (J, t) => [rut.map(v => v < 0 ? 0 : v).join(""), lador, Math.max(0, Math.ceil((J.slutar - t) / 1000))],
      flaggor: (J, f, t) => (t < f.yr ? 1 : 0) | (t < f.fart ? 4 : 0) | (t < f.bred ? 256 : 0) | (f.ladd >= G.krav ? 128 : 0), tal: (J, f) => Math.round(f.ladd / G.krav * 100),
      tidslut: J => klart(J), resultat: J => ({ spel: "farg", text: J.sluttext, placering: rader(J) })
    });
  })();

  /* ---------- Robotboll ---------- */
  (function () {
    const G = K.boll; let bollar = [], paus = 0, tva = false;
    const nyBoll = (y = 0) => ({ nr: nr(), x: 0, y, vx: 0, vy: 0, rort: [null, null] });
    function stall(J) { [0, 1].forEach(l => { const ids = Object.keys(fys("boll")).filter(i => S.lag[i] === l), s = l ? 1 : -1; ids.forEach((id, i) => Object.assign(F[id], { x: s * (34 + (i % 2) * 14), y: (i - (ids.length - 1) / 2) * 20, vx: 0, vy: 0, a: l ? Math.PI : 0, stot: 0, yr: 0, spark: 0 })); }); }
    const rader = J => rang(spelaren(J).map(p => ({ id: p.id, lag: S.lag[p.id], v: (S.lag[p.id] === J.vinstlag ? 1000 : 0) + J.stat[p.id].r * 10 + J.stat[p.id].n * .1, text: J.stat[p.id].r ? antal(J.stat[p.id].r, "mål", "mål") : `${antal(J.stat[p.id].n, "spark", "sparkar")}` })));
    const klart = (J, l) => { J.vinstlag = l; J.vinnare = Object.keys(J.stat).filter(i => S.lag[i] === l); return { vann: true, text: `${J.poang[l]}–${J.poang[1 - l]}` }; };
    lagg("boll", G.tid, {
      slutvila: 3800,
      start(J) { J.poang = [0, 0]; J.gyllene = false; bollar = [nyBoll()]; paus = 0; tva = false; stall(J); },
      tryck(J, id, f, t) {
        if (t < f.spark || t < f.yr) return false; f.spark = t + G.vila; let traff = 0; const c = Math.cos(f.a), s = Math.sin(f.a);
        for (const b of bollar) { const dx = b.x - f.x, dy = b.y - f.y, d = Math.hypot(dx, dy) || 1; if (d > G.rackvidd || (dx * c + dy * s) / d < -.25) continue; let kx = dx / d * .55 + c * .75, ky = dy / d * .55 + s * .75; const l = Math.hypot(kx, ky) || 1; kx /= l; ky /= l; b.vx = b.vx * .25 + kx * 112; b.vy = b.vy * .25 + ky * 112; b.rort[S.lag[id]] = id; b.sist = S.lag[id]; traff = 1; J.stat[id].n++; }
        for (const i in F) { const o = F[i], dx = o.x - f.x, dy = o.y - f.y, d = Math.hypot(dx, dy) || 1; if (o === f || d > 12.5 || t < o.skydd || (dx * c + dy * s) / d < .2 || S.lag[i] === S.lag[id]) continue; knuffad(o, f.x, f.y, 92, t, 260); o.yr = t + 950; o.skydd = t + 2000; handelse("o", i, id); traff = traff || 2; }
        handelse("k", id, traff); return false;
      },
      steg(J, dt, t, sek, med) {
        fys("boll"); if (paus) { if (t < paus) { for (const id of med) { const f = F[id]; f.vx *= .9; f.vy *= .9; } return false; } paus = 0; bollar = tva ? [nyBoll(-18), nyBoll(18)] : [nyBoll()]; stall(J); handelse("n"); return true; }
        for (const id of med) { const f = F[id]; let ix = f.ix, iy = f.iy; if (t < f.yr) ix = iy = 0; if (t < (f.stot || 0)) { f.x += f.sx * dt; f.y += f.sy * dt; } else if (t >= f.yr) vand(f); G.kor(J, f, ix, iy, dt); }
        isar(med.map(i => F[i]));
        for (const b of bollar) {
          const br = Math.exp(-dt * .6); b.vx *= br; b.vy *= br; const v = Math.hypot(b.vx, b.vy); if (v > 135) { b.vx *= 135 / v; b.vy *= 135 / v; } b.x += b.vx * dt; b.y += b.vy * dt; const ly = G.H / 2 - G.R, lx = G.B / 2 - G.R, studs = () => { if (v > 22) handelse("s", t1(b.x), t1(b.y), Math.round(v)); };
          if (Math.abs(b.y) > ly) { b.y = Math.sign(b.y) * ly; b.vy *= -.82; studs(); }
          if (Math.abs(b.x) > lx) {
            const s = Math.sign(b.x), oppen = G.mal - G.R * .55;
            if (Math.abs(b.y) < oppen) { if (Math.abs(b.y) > G.mal - G.R) b.y -= Math.sign(b.y) * dt * 24; if (Math.abs(b.x) > G.B / 2 + 2) { const l = s > 0 ? 0 : 1; J.poang[l]++; const vem = b.rort[l] && b.sist === l ? b.rort[l] : null; if (vem && J.stat[vem]) J.stat[vem].r++; handelse("g", l, vem, t1(b.x), t1(b.y)); if (J.poang[l] >= G.vinst || J.gyllene) return klart(J, l); paus = t + 2300; bollar = bollar.filter(x => x !== b); return true; } }
            else if (Math.abs(b.y) < G.mal) { const sy = Math.sign(b.y); b.vy = -sy * Math.abs(b.vy) * .8 - sy * 14; b.vx *= -.6; b.x = s * lx; studs(); } else { b.x = s * lx; b.vx *= -.82; studs(); }
          }
          for (const id of med) { const f = F[id], dx = b.x - f.x, dy = b.y - f.y, d = Math.hypot(dx, dy) || .1, r = G.R + 3.8; if (d >= r) continue; const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny, fn = f.vx * nx + f.vy * ny; b.x = f.x + nx * r; b.y = f.y + ny * r; if (vn < fn * 1.15 + 6) { const m = fn * 1.15 + 6 - vn; b.vx += nx * m; b.vy += ny * m; } b.rort[S.lag[id]] = id; b.sist = S.lag[id]; if (v > 88 && -vn > 55 && t > f.skydd) { knuffad(f, b.x, b.y, 70, t, 240); f.yr = t + 700; f.skydd = t + 1500; handelse("o", id, null); } }
        }
        if (bollar.length > 1) { const [a, b] = bollar, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .1; if (d < G.R * 2) { const nx = dx / d, ny = dy / d, m = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny, g = (G.R * 2 - d) / 2; a.x -= nx * g; a.y -= ny * g; b.x += nx * g; b.y += ny * g; if (m > 0) { a.vx -= m * nx; a.vy -= m * ny; b.vx += m * nx; b.vy += m * ny; } } }
        if (!tva && !J.gyllene && J.slutar - t < 50000) { tva = true; bollar.push(nyBoll(bollar[0] && Math.hypot(bollar[0].x, bollar[0].y) < 20 ? 24 : 0)); handelse("2"); return true; }
        return false;
      },
      varld: (J, t) => [bollar.map(b => [b.nr, t1(b.x), t1(b.y)]), Math.max(0, Math.ceil((J.slutar - t) / 1000)), paus ? 1 : 0],
      flaggor: (J, f, t) => (t < f.yr ? 1 : 0) | (t < f.spark ? 128 : 0), tal: () => 0,
      tidslut(J, t) { const [a, b] = J.poang; if (a !== b) return klart(J, a > b ? 0 : 1); if (!J.gyllene) { J.gyllene = true; J.slutar = t + 40000; handelse("y"); return true; } const b0 = bollar[0]; return klart(J, b0 && b0.x < 0 ? 1 : 0); },
      resultat(J) { const r = rader(J), mest = Math.max(...r.map(q => J.stat[q.id].r)); return { spel: "boll", vann: J.vinstlag, poang: J.poang, basta: mest ? r.filter(q => J.stat[q.id].r === mest).map(q => q.id) : [], placering: r, stjarnor: q => (q.lag === J.vinstlag ? 4 : 1) + (mest && J.stat[q.id].r === mest ? 1 : 0) }; }
    });
  })();

  /* ---------- Lavan stiger ---------- */
  (function () {
    const G = K.lava; let B = null, lava = -14, takt = 1;
    const radNr = f => -f.y / K.DY, iLuft = (f, t) => t < (f.hopp || 0) + G.hopp.tid, lever = J => Object.keys(fys("lava")).filter(i => J.liv[i] > 0);
    const varde = (J, id) => J.fram[id] ? 5000 - J.fram[id] : J.liv[id] > 0 ? 1000 + Math.round(J.bast[id] || 0) : J.ut.indexOf(id);
    const rader = J => rang(spelaren(J).map(p => ({ id: p.id, v: varde(J, p.id), text: J.fram[p.id] ? "nådde toppen!" : `${Math.round(Math.max(0, G.z(B, J.bast[p.id] || 0)))} meter upp` })));
    const klart = J => { J.vinnare = vinnare(rader(J)); const v = J.vinnare[0]; return { vann: true, text: J.fram[v] ? `${namnet(v)} nådde toppen!` : `${namnet(v)} klarade sig längst` }; };
    lagg("lava", G.tid, {
      start(J, ids) { B = G.bana(J.fro); lava = -16; takt = 1; J.liv = {}; J.bast = {}; J.ut = []; J.fram = {}; ids.forEach((id, i) => { J.liv[id] = G.liv; Object.assign(fys("lava")[id], { x: (i - (ids.length - 1) / 2) * 9, y: -2 * K.DY + (i % 2) * 7, a: -Math.PI / 2, hopp: 0, luft: 0, ner: 0, knuff: 0 }); }); },
      tryck(J, id, f, t) {
        if (f.ner || J.liv[id] <= 0) return false;
        if (f.val === 2 && t > f.knuff) { const o = G.offer(f, lever(J).filter(i => i !== id && !F[i].ner && t > F[i].skydd).map(i => Object.assign(F[i], { id: i }))); f.knuff = t + 900; handelse("s", id, o ? o.id : null); if (o) { o.sx = Math.cos(f.a) * 76; o.sy = Math.sin(f.a) * 76; o.stot = t + 250; o.skydd = t + 1300; o.vx = o.sx * .35; o.vy = o.sy * .35; o.av = id; o.avT = t; handelse("o", o.id, id); } return false; }
        if (iLuft(f, t)) f.sparat = t; else { f.hopp = t; f.luft = 0; f.vx *= 1.1; f.vy *= 1.1; handelse("h", id); } return false;
      },
      steg(J, dt, t, sek, med) {
        fys("lava"); let andrat = false; const ok = i => G.finns(B, i, sek), upp = lever(J);
        // Lavan stiger fortare och fortare, och ligger aldrig långt efter den som leder.
        const led = Math.max(0, ...upp.filter(i => !F[i].ner).map(i => G.z(B, radNr(F[i])))); takt = 1.6 + Math.min(2.6, sek * .034); if (sek > 3.5) lava += dt * (takt + Math.max(0, led - 36 - lava) * .5);
        for (const id of med) {
          const f = F[id]; if (J.liv[id] <= 0 || J.fram[id]) { f.ix = f.iy = 0; continue; }
          if (f.ner) { if (t > f.ner) { const r0 = Math.max(Math.min(radNr(f), J.bast[id]) - 1, 1); let p = B.trygg.find(r => r >= r0 - 3 && B.z[r] > lava + 9); if (p == null) p = B.trygg.find(r => B.z[r] > lava + 9); if (p == null) p = B.toppRad - 4; Object.assign(f, { x: B.mitt[p] + mellan(-8, 8), y: -p * K.DY, vx: 0, vy: 0, ner: 0, hopp: 0, luft: 0, stot: 0, skydd: t + 1700, a: -Math.PI / 2 }); handelse("u", id, t1(f.x), t1(f.y)); andrat = true; } continue; }
          if (t < (f.stot || 0)) { f.x += f.sx * dt; f.y += f.sy * dt; } else { vand(f); G.kor(J, f, f.ix, f.iy, dt, iLuft(f, t) ? 4 : 0); }
          if (f.y > 6) f.y = 6;
          if (t > f.skydd) for (const h of B.hinder) { if (h.typ !== "stock" && Math.abs(h.y - f.y) > 36) continue; const q = G.traff(h, sek, f.x, f.y, iLuft(f, t)); if (!q) continue; const l = Math.hypot(q[0], q[1]) || 1, v = h.typ === "stock" ? 60 : 78; f.sx = q[0] / l * v; f.sy = q[1] / l * v; f.stot = t + 230; f.skydd = t + 1000; f.vx = f.sx * .4; f.vy = f.sy * .4; handelse("k", id, t1(f.x), t1(f.y)); break; }
        }
        isar(upp.map(i => F[i]).filter(f => !f.ner), 7.4);
        for (const id of upp) {
          const f = F[id]; if (f.ner) continue; const r = radNr(f), z = G.z(B, r), luft = iLuft(f, t); let dog = 0;
          if (!luft) { const p = K.mark(B, f.x, f.y, ok); if (p >= 0) { f.luft = 0; J.bast[id] = Math.max(J.bast[id] || 0, r); if (f.sparat && t - f.sparat < 190) { f.sparat = 0; f.hopp = t; handelse("h", id); } } else { f.luft = (f.luft || 0) + dt; if (f.luft > .13) dog = 1; } } else f.luft = 0;
          if (z + .5 < lava) dog = 2;
          if (dog) { J.liv[id]--; f.luft = 0; f.hopp = 0; f.stot = 0; f.ner = t + 1500; const av = f.av && t - f.avT < 1600 ? f.av : null; if (av && J.stat[av]) J.stat[av].n++; handelse("n", id, t1(f.x), t1(f.y), dog, av, J.liv[id]); if (J.liv[id] <= 0) J.ut.push(id); andrat = true; }
          else if (f.y < B.mal.y + 10) { J.fram[id] = Math.round(sek * 10); handelse("w", id); return klart(J); }
        }
        const kvar = lever(J).length; if (!kvar || (kvar === 1 && med.length > 1)) return klart(J);
        return andrat;
      },
      varld: (J, t) => [t1(lava), t2(takt)], flaggor: (J, f, t) => (f.ner ? 64 : 0) | (iLuft(f, t) ? 4 : 0) | (t < f.knuff ? 128 : 0),
      tal: (J, f, t, id) => J.liv[id], hojd: (f, t) => { if (!iLuft(f, t)) return 0; const u = (t - f.hopp) / G.hopp.tid; return t1(4 * G.hopp.h * u * (1 - u)); },
      tidslut: J => klart(J), resultat: J => ({ spel: "lava", text: J.sluttext, placering: rader(J) })
    });
  })();

  /* ---------- Förklädda ---------- */
  (function () {
    const G = K.forkl; let rob = [], paus = 0;
    const plats = () => ({ x: mellan(-G.B / 2 + 8, G.B / 2 - 8), y: mellan(-G.H / 2 + 8, G.H / 2 - 8) });
    const mal = r => { const p = Math.random() < .42 ? slump(G.pelare) : null, q = plats(); r.mx = p ? p[0] + mellan(-11, 11) : q.x; r.my = p ? p[1] + mellan(-11, 11) : q.y; r.vant = 0; };
    function runda(J, t) {
      J.runda++; J.visa = null; J.ute = {}; J.stolpar = {}; J.kvar = Object.keys(fys("forkl")).length; rob = []; paus = 0; J.slutar = t + G.tid * 1000;
      for (let i = 0; i < G.N; i++) { let p = plats(); for (let k = 0; k < 14 && rob.some(r => Math.hypot(r.x - p.x, r.y - p.y) < 13); k++) p = plats(); const r = { nr: nr(), x: p.x, y: p.y, a: Math.random() * TAU, ner: 0, slar: 0, ljus: 0, id: null }; mal(r); r.vant = Math.random() < .5 ? t + mellan(300, 2400) : 0; rob.push(r); }
      const lediga = blanda(rob.slice()); Object.keys(F).forEach((id, i) => { const r = lediga[i]; r.id = id; F[id].rob = r; F[id].vila = t + 2600; F[id].pel = []; F[id].a = r.a; });
    }
    const rader = J => rang(spelaren(J).map(p => ({ id: p.id, v: J.poang[p.id] || 0, text: antal(J.poang[p.id] || 0, "poäng", "poäng") })));
    function slutRunda(J, t, vem, hur) { if (vem) J.poang[vem] = (J.poang[vem] || 0) + 3; J.visa = { vem, hur }; paus = t + 4600; J.slutar = paus + 1000; handelse(vem ? "W" : "L", vem); return true; }
    lagg("forkl", G.tid, {
      dold: true, slutvila: 3600,
      start(J) { J.poang = {}; J.runda = 0; runda(J, J.start); },
      bort(J, id) { const r = F[id] && F[id].rob; if (r) r.id = null; },
      tryck(J, id, f, t) {
        const r = f.rob; if (paus || J.ute[id] || t < f.vila || r.ner) return false; f.vila = t + G.vila; r.slar = t + 420; const c = Math.cos(r.a), s = Math.sin(r.a);
        const o = rob.filter(q => q !== r && !q.ner && !q.ute).map(q => { const dx = q.x - r.x, dy = q.y - r.y, d = Math.hypot(dx, dy) || 1; return [d, (dx * c + dy * s) / d, q]; }).filter(q => q[0] < G.slag && q[1] > .25).sort((p, q) => p[0] - q[0])[0];
        handelse("s", r.nr, t1(r.x), t1(r.y)); if (!o) return false; const q = o[2]; q.sx = c * 40; q.sy = s * 40; q.stot = t + 260;
        if (q.id) { const v = q.id; J.ute[v] = id; q.ute = true; q.ner = 1e15; J.poang[id] = (J.poang[id] || 0) + 1; J.stat[id].n++; J.kvar--; handelse("t", q.nr, v, t1(q.x), t1(q.y)); return true; }
        q.ner = t + 2300; r.ljus = t + 1700; r.av = id; handelse("m", q.nr, id, t1(q.x), t1(q.y)); return false;
      },
      steg(J, dt, t, sek, med) {
        fys("forkl"); if (paus) { if (t < paus) return false; if (J.runda >= G.rundor) { J.vinnare = vinnare(rader(J)); return { vann: true, text: J.vinnare.length > 1 ? "Delad seger!" : `${namnet(J.vinnare[0])} lurade flest` }; } runda(J, t); handelse("r", J.runda); return true; }
        for (const r of rob) {
          if (r.ner && t > r.ner) r.ner = 0; if (t < (r.stot || 0)) { r.x += r.sx * dt; r.y += r.sy * dt; G.ut(r); continue; } if (r.ner) continue; const f = r.id && F[r.id]; r.gar = false;
          if (f) { if (f.ix || f.iy) { r.a = Math.atan2(f.iy, f.ix); r.x += f.ix * G.GANG * dt; r.y += f.iy * G.GANG * dt; r.gar = true; } }
          else if (r.vant) { if (t > r.vant) mal(r); }
          else { const dx = r.mx - r.x, dy = r.my - r.y, d = Math.hypot(dx, dy); if (d < 2 || Math.random() < dt * .14) { r.vant = t + (Math.random() < .3 ? 60 : mellan(350, 2300)); continue; } const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 24)) * (Math.PI / 24); r.a = a; r.x += Math.cos(a) * G.GANG * dt; r.y += Math.sin(a) * G.GANG * dt; r.gar = true; }
          const x = r.x, y = r.y; G.ut(r); if (!f && !r.vant && Math.hypot(r.x - x, r.y - y) > .05 && Math.random() < dt * 5) mal(r);
        }
        isar(rob.filter(r => !r.ner), 7);
        for (const id of med) { const f = F[id], r = f.rob; f.x = r.x; f.y = r.y; if (J.ute[id] || r.ner) continue; G.pelare.forEach((p, i) => { if (!f.pel.includes(i) && Math.hypot(r.x - p[0], r.y - p[1]) < G.stolpe + 5.6) { f.pel.push(i); J.stolpar[id] = f.pel.length; handelse("p", i, id, f.pel.length); } }); if (f.pel.length === G.pelare.length) { J.stat[id].r++; return slutRunda(J, t, id, "stolpar"); } }
        const kvar = med.filter(i => !J.ute[i]); if (kvar.length < 2 && med.length > 1) return slutRunda(J, t, kvar[0] || null, "sist");
        return false;
      },
      varld: (J, t) => [rob.map(r => [r.nr, t1(r.x), t1(r.y), Math.round(((r.a / TAU) % 1 + 1) % 1 * 64) % 64, (r.ner ? 1 : 0) | (t < r.slar ? 2 : 0) | (t < r.ljus ? 4 : 0) | (r.gar && !r.ner ? 8 : 0), r.ute || (J.visa && r.id) ? r.id : t < r.ljus ? r.av : ""]), paus ? 0 : Math.max(0, Math.ceil((J.slutar - t) / 1000))],
      flaggor: (J, f, t, id) => (J.ute[id] ? 1 : 0) | (t < f.vila ? 128 : 0), tal: (J, f) => f.pel.length,
      tidslut: (J, t) => { slutRunda(J, t, null, "tid"); return true; }, resultat: J => ({ spel: "forkl", text: J.sluttext, placering: rader(J) })
    });
  })();

  /* ---------- Frys! ---------- */
  (function () {
    const G = K.frys; let fas = 0, byt = 0, fasT = 0;
    const kvar = J => Object.keys(fys("frys")).filter(i => J.liv[i] > 0 && !J.mal.includes(i));
    const rader = J => rang(spelaren(J).map(p => { const i = J.mal.indexOf(p.id), f = F[p.id]; return { id: p.id, v: i >= 0 ? 1000 - i : J.liv[p.id] > 0 && f ? 200 + Math.round(f.d) : J.ut.indexOf(p.id), text: i >= 0 ? "i mål" : J.liv[p.id] > 0 && f ? `${Math.round(f.d / G.L * 100)} % av vägen` : "fångad" }; }));
    const klart = J => { J.vinnare = vinnare(rader(J)); const v = J.vinnare[0]; return { vann: true, text: J.mal.length ? `${namnet(v)} kom fram först!` : J.liv[v] > 0 ? `${namnet(v)} kom längst` : "Monstret tog alla" }; };
    function byta(J, t) { const andel = Math.max(0, ...kvar(J).map(i => F[i].d)) / G.L; if (fas === 0) { fas = 1; byt = t + mellan(620, 950) - andel * 130; } else if (fas === 1) { fas = 2; byt = t + mellan(1900, 3300); } else { fas = 0; byt = t + (Math.random() < .2 ? mellan(900, 1300) : mellan(1700, 3900) - andel * 700); } fasT = t; handelse("f", fas); }
    lagg("frys", G.tid, {
      start(J, ids) { J.ordning = ids; J.liv = {}; J.mal = []; J.ut = []; fas = 0; fasT = J.start; byt = J.start + 3200; ids.forEach((id, i) => { J.liv[id] = G.liv; Object.assign(fys("frys")[id], { d: 0, k: 0, kT: 0, tagen: 0, x: G.plats(i, ids.length), y: G.L / 2, a: -Math.PI / 2 }); }); },
      ta(J, m, t) {
        const f = F[m.id]; if (!f || t < J.start || J.fas !== "spel" || !(J.liv[m.id] > 0) || J.mal.includes(m.id)) return false;
        if (m.t === "spring") { f.k = klamp(+m.k || 0, 0, 1); f.kT = t; return false; }
        // Telefonen känner själv efter om den är still. Ett rör räknas bara om det var rött nyss.
        if (m.t === "rord" && (fas === 2 || t - fasT < 700) && t > f.skydd) { J.liv[m.id]--; f.skydd = t + 2600; f.tagen = t + 1100; f.fran = f.d; f.till = Math.max(0, f.d - G.bak); f.k = 0; handelse("t", m.id, t1(f.x), t1(f.y), J.liv[m.id]); if (J.liv[m.id] <= 0) J.ut.push(m.id); return true; }
        return false;
      },
      steg(J, dt, t, sek, med) {
        fys("frys"); if (t > byt) byta(J, t); const n = J.ordning.length; let andrat = false;
        for (const id of med) {
          const f = F[id], i = J.ordning.indexOf(id); f.a = -Math.PI / 2; f.x = G.plats(i, n);
          if (t < f.tagen) { const u = 1 - (f.tagen - t) / 1100; f.d = f.fran + (f.till - f.fran) * Math.min(1, u * 1.3); f.v = 0; } else if (J.liv[id] > 0 && !J.mal.includes(id)) { const k = t - f.kT < 350 && (fas < 2 || t - fasT < 420) ? f.k : 0, v = k > .05 ? G.FART * (.3 + .7 * k) : 0; f.v = (f.v || 0) + (v - (f.v || 0)) * Math.min(1, dt * 7); if (f.v < .2) f.v = 0; f.d += f.v * dt; if (f.d >= G.L) { f.d = G.L; J.mal.push(id); f.v = 0; handelse("w", id, J.mal.length); J.slutar = Math.min(J.slutar, t + 9000); andrat = true; } } else f.v = 0;
          f.y = G.L / 2 - f.d; J.stat[id].r = f.d;
        }
        const k = kvar(J); if (!k.length || (J.mal.length && J.mal.length >= Math.min(3, med.length))) return klart(J);
        return andrat;
      },
      varld: (J, t) => [fas, Math.round(t - fasT), Math.max(0, Math.round(byt - t))],
      flaggor: (J, f, t, id) => (J.liv[id] <= 0 ? 1 : 0) | (t < f.tagen ? 64 : 0) | (f.v > .5 ? 4 : 0) | (J.mal.includes(id) ? 32 : 0), tal: (J, f, t, id) => J.liv[id],
      tidslut: J => klart(J), resultat: J => ({ spel: "frys", text: J.sluttext, placering: rader(J) })
    });
  })();

  /* ---------- Taktfast ---------- */
  (function () {
    const G = K.takt; let b = 0, slutT = 0;
    const rader = J => rang(spelaren(J).map(p => { const s = J.stat[p.id], u = J.ut.indexOf(p.id); return { id: p.id, v: u < 0 ? 10000 + s.r : u, text: u < 0 ? `${antal(s.r, "poäng", "poäng")}, längsta svit ${s.n}` : `åkte ut i vers ${(J.utVers || {})[p.id] || 1}` }; }));
    const klart = J => { J.vinnare = vinnare(rader(J)); return { vann: true, text: J.vinnare.length > 1 ? "Delad seger!" : `${namnet(J.vinnare[0])} höll takten bäst` }; };
    lagg("takt", G.tid, {
      start(J, ids) { J.ordning = ids; J.ut = []; J.utVers = {}; J.vers = 0; b = -4; slutT = 0; ids.forEach((id, i) => { const p = G.plats(i, ids.length); Object.assign(fys("takt")[id], { x: p[0], y: p[1], a: Math.PI / 2, kraft: G.kraft, svit: 0 }); }); },
      ta(J, m, t) {
        const f = F[m.id]; if (!f || m.t !== "not" || t < J.start || J.fas !== "spel" || J.ut.includes(m.id)) return false; const q = m.q | 0, v = Math.max(0, G.vers(b)), s = J.stat[m.id]; if (m.v) { f.q = q; handelse("n", m.id, q, 0); return false; }
        if (q === 3) f.kraft -= 2 + v; else if (q) { f.kraft = Math.min(G.kraft, f.kraft + (q === 2 ? 2.2 : 1.2)); f.svit++; s.n = Math.max(s.n, f.svit); s.r += q + (f.svit >= 10 ? 1 : 0); } else { f.kraft -= 9 + v * 2.4; f.svit = 0; } handelse("n", m.id, q, f.svit);
        if (f.kraft <= 0) { f.kraft = 0; J.ut.push(m.id); J.utVers[m.id] = v + 1; handelse("u", m.id); return true; } return false;
      },
      steg(J, dt, t, sek, med) {
        fys("takt"); b += dt * G.BPM / 60 * G.fart(b); const v = G.vers(b + 3); let andrat = false; if (v + 1 > J.vers && b > G.VARM - 3) { J.vers = v + 1; handelse("v", J.vers); andrat = true; }
        const k = med.filter(i => !J.ut.includes(i)); if (!slutT && (b > G.slut() - 3 || !k.length || (k.length === 1 && med.length > 1 && J.ut.length))) slutT = t + (b > G.slut() - 3 ? 600 : 1700); if (slutT && t > slutT) return klart(J); return andrat;
      },
      varld: () => [t2(b)], flaggor: (J, f, t, id) => J.ut.includes(id) ? 1 : 0, tal: (J, f) => Math.round(f.kraft),
      tidslut: J => klart(J), resultat: J => ({ spel: "takt", text: J.sluttext, placering: rader(J) })
    });
  })();

  /* ---------- Sabotören ---------- */
  ut.sabo = lackerSpel("sabo", (R, I) => {
    const G = K.sabo; let ko = [], sistMote = 0, vila = 0;
    const mote = (J, id, t) => { J.mote = { av: id, fas: "rost", roster: {}, slutar: t + G.rost * 1000 }; J.antalMoten++; sistMote = t; handelse("M", id); for (const i in ut.sabo.fys) { const f = ut.sabo.fys[i]; f.s = false; f.ix = f.iy = 0; f.vx = f.vy = 0; } };
    const klart = (J, vann, text) => { J.vinnare = Object.keys(J.stat).filter(i => (i !== J.sabotor) === vann); return { vann, text }; };
    return Object.assign({}, R, {
      slutvila: 5600,
      start(J, ids, t) { R.start(J, ids, t); J.ordning = ids; J.sabotor = slump(ids); J.mote = null; J.antalMoten = 0; J.auto = 0; J.knapp = {}; J.ratt = []; ko = []; sistMote = J.start; vila = J.start + 9000; },
      ta(J, m, t) {
        if (t < J.start || J.fas !== "spel") return false; const M = J.mote;
        if (m.t === "sabotera" && m.id === J.sabotor && !M && t > vila) { vila = t + G.vila; const v = ["hal", "eld", "hal", "eld", "bransle"][Math.floor(Math.random() * 5)]; ko.push({ t: t + mellan(1400, 4200), v }); if (I.andel() > .45) ko.push({ t: t + mellan(3000, 6500), v: slump(["hal", "eld"]) }); J.stat[m.id].n++; return true; }
        if (m.t === "mote" && !M && !J.knapp[m.id] && t - sistMote > 16000) { J.knapp[m.id] = 1; mote(J, m.id, t); return true; }
        if (m.t === "anklaga" && M && M.fas === "rost" && (m.pa === "ingen" || (J.stat[m.pa] && m.pa !== m.id))) { M.roster[m.id] = m.pa; return true; }
        return false;
      },
      steg(J, dt, t, sek, med) {
        const M = J.mote;
        if (M) {
          const ms = dt * 1000; I.skjut(ms); J.slutar += ms; vila += ms; sistMote = t; ko.forEach(k => { k.t += ms; }); const roster = med.filter(i => M.roster[i]);
          if (M.fas === "rost" && (t > M.slutar || (roster.length === med.length && !M.snart))) { if (roster.length === med.length && !M.snart && t < M.slutar - 900) { M.snart = true; M.slutar = t + 900; return true; } const n = {}; roster.forEach(i => { n[M.roster[i]] = (n[M.roster[i]] || 0) + 1; }); const l = Object.keys(n).sort((a, b) => n[b] - n[a]), v = l[0]; M.ut = v && v !== "ingen" && (!l[1] || n[v] > n[l[1]]) && n[v] * 2 > med.length * .8 ? v : null; M.ratt = M.ut === J.sabotor; roster.forEach(i => { if (M.roster[i] === J.sabotor && !J.ratt.includes(i)) J.ratt.push(i); }); M.fas = "svar"; M.slutar = t + G.resultat; handelse("S", M.ut, M.ratt ? 1 : 0); return true; }
          if (M.fas === "svar" && t > M.slutar) { const r = M.ratt, u = M.ut; J.mote = null; if (r) return klart(J, true, `${namnet(J.sabotor)} var sabotören och blev avslöjad`); if (u) { I.skrov(-G.straff); handelse("H"); } return true; }
          return false;
        }
        ko = ko.filter(k => { if (t < k.t) return true; if (k.v === "hal") I.hal(); else if (k.v === "eld") I.eld(); else { I.bransle(-20); handelse("B"); } return false; });
        if (I.andel() > (G.moten[J.auto] || 9)) { J.auto++; if (t - sistMote > 9000) { mote(J, null, t); return true; } }
        const u = R.steg(J, dt, t, sek, med); if (u && u !== true) return u.vann ? klart(J, true, `Skeppet kom hem. ${namnet(J.sabotor)} var sabotören`) : klart(J, false, `${namnet(J.sabotor)} sänkte skeppet!`); return u;
      },
      varld: (J, t) => { const w = R.varld(J, t); w[6] = Math.max(0, Math.ceil((vila - t) / 1000)); w[7] = J.mote ? Math.max(0, Math.ceil((J.mote.slutar - t) / 1000)) : 0; w[8] = Math.max(0, Math.ceil((sistMote + 16000 - t) / 1000)); return w; },
      tidslut: J => klart(J, false, `Tiden tog slut. ${namnet(J.sabotor)} var sabotören`),
      resultat(J) { const r = rang(spelaren(J).map(p => { const s = p.id === J.sabotor; return { id: p.id, v: s ? (J.vann ? 0 : 9) : J.vann ? 5 + (J.ratt.includes(p.id) ? 1 : 0) : 2 + (J.ratt.includes(p.id) ? 1 : 0), text: s ? "sabotör" : J.ratt.includes(p.id) ? "genomskådade sabotören" : `${antal(J.stat[p.id].n, "sak", "saker")} fixade` }; })); return { spel: "sabo", vann: J.vann, sabotor: J.sabotor, text: J.sluttext, placering: r, stjarnor: q => q.id === J.sabotor ? (J.vann ? 1 : 5) : (J.vann ? 3 : 1) + (J.ratt.includes(q.id) ? 1 : 0) }; }
    });
  });
  return ut;
};
