/* Samarbetsspelen hos spelledaren: Bär ägget, Ihopknutna, Försvara reaktorn, Skeppet läcker och Ljuset i grottan. */
"use strict";
window.SamVard = function (A) {
  const { S, nu, aktiva, slump, blanda, rang, avsluta } = A, K = window.Sam, TAU = Math.PI * 2, klamp = K.klamp;
  const t1 = v => Math.round(v * 10) / 10, t2 = v => Math.round(v * 100) / 100, mellan = (a, b) => a + Math.random() * (b - a);
  const avst = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), antal = (n, en, fler) => `${n} ${n === 1 ? en : fler}`;
  let fys = {}, senast = 0, handelser = [], nr = 0;
  const handelse = (...e) => { handelser.push(e); if (A.vidHandelse) A.vidHandelse(e); };

  /* Det som är lika i alla fem: start, styrning, tid, slut och stjärnor. */
  function spel(namn, tid, R) {
    const slut = (J, t, vann, text) => { J.fas = "slut"; J.vann = vann; J.sluttext = text; J.vantar = t + 4200; handelse(vann ? "vinst" : "forlust"); };
    const med = () => aktiva().map(p => p.id).filter(i => fys[i]);
    const sjalv = {
      get fys() { return fys; },
      start() {
        const ids = blanda(aktiva().map(p => p.id)), t = nu(); fys = {}; handelser = []; senast = t;
        const J = S.sam = { spel: namn, omgang: ++S.nr, fas: "spel", vann: null, fro: 1 + Math.floor(Math.random() * 1e6), stat: {}, start: t + 4300, slutar: t + 4300 + tid * 1000 };
        ids.forEach(id => { J.stat[id] = { r: 0, n: 0 }; fys[id] = { x: 0, y: 0, vx: 0, vy: 0, a: -Math.PI / 2, ix: 0, iy: 0, s: false, tryck: 0, sett: t, skydd: 0 }; });
        R.start(J, ids, t);
      },
      ta(m) {
        const f = fys[m.id], t = nu(), J = S.sam; if (!f) return false;
        if (m.t !== "spak") return R.ta ? R.ta(J, m, t) : false;
        let l = Math.hypot(m.x, m.y); if (!isFinite(l)) return false;
        // I Bär ägget spelar det roll hur långt man drar spaken. Annars springer man för fullt.
        const k = l < .12 ? 0 : R.mjuk ? Math.min(1, l) / l : l > .2 ? 1 / l : 0; f.ix = m.x * k; f.iy = m.y * k; f.sett = t; if (m.n > 0) { f.n = m.n; f.nTid = t; }
        const s = !!m.s; if (s && !f.s && t > J.start && J.fas === "spel") { f.tryck = t; if (R.tryck && R.tryck(J, m.id, f, t)) { f.s = s; return true; } } f.s = s; return false;
      },
      steg() {
        const J = S.sam, t = nu(); let dt = Math.min(.12, (t - senast) / 1000), andrat = false; senast = t;
        if (J.fas === "slut") { if (t > J.vantar) { sjalv.klart(); return true; } if (R.efter) R.efter(J, dt, t); return false; }
        if (t < J.start) return false;
        const m = med(); if (!m.length) return false;
        for (const id of Object.keys(fys)) { const f = fys[id]; f.saknas = m.includes(id) ? 0 : f.saknas || t; if (f.saknas && t - f.saknas > 3000) { if (R.bort) R.bort(J, id); delete fys[id]; andrat = true; } else if (t - f.sett > 2500) { f.ix = f.iy = 0; f.s = false; } }
        const n = Math.ceil(dt / .02); dt /= n; const sek = (t - J.start) / 1000, kvar = Object.keys(fys);
        for (let i = 0; i < n && J.fas === "spel"; i++) { const u = R.steg(J, dt, t, sek, kvar); if (u === true) andrat = true; else if (u) { slut(J, t, u.vann, u.text); return true; } }
        if (J.fas === "spel" && t > J.slutar) { slut(J, t, false, "Tiden tog slut"); return true; }
        return andrat;
      },
      klart() {
        const J = S.sam, rader = aktiva().filter(p => J.stat[p.id]).map(p => ({ id: p.id, v: Math.round(J.stat[p.id].r * 10), text: R.rad(J.stat[p.id]) })), mest = Math.max(1, ...rader.map(r => r.v));
        // Alla får lika många stjärnor. Den som hjälpte till mest får en extra.
        avsluta({ spel: namn, sam: true, vann: J.vann, text: J.sluttext, basta: rader.filter(r => r.v === mest).map(r => r.id), placering: rang(rader), stjarnor: r => (J.vann ? 4 : R.andel(J) > .6 ? 2 : 1) + (r.v === mest ? 1 : 0) });
      },
      tick() { return false; },
      tomHandelser() { const h = handelser; handelser = []; return h; },
      // Först världen, sedan [id, x, y, flaggor, riktning 0–63, spelets eget tal, spelarens klocka, höjd]
      pos() { const J = S.sam, t = nu(); return [[namn].concat(R.varld(J, t))].concat(Object.keys(fys).map(id => { const f = fys[id]; return [id, t1(f.x), t1(f.y), R.flaggor(J, f, t, id) | (f.s ? 16 : 0) | (t < f.skydd ? 2 : 0), Math.round(((f.a / TAU) % 1 + 1) % 1 * 64) % 64, R.tal ? R.tal(J, f, t, id) : 0, f.n ? Math.round(f.n + t - f.nTid) : 0, R.hojd ? R.hojd(f, t) : 0]; })); }
    };
    return sjalv;
  }
  const vand = f => { if (f.ix || f.iy) f.a = Math.atan2(f.iy, f.ix); };

  /* ---------- Bär ägget ---------- */
  const bar = (function () {
    const G = K.bar; let b = {}, B = null;
    const platser = J => { const ids = J.ordning.filter(i => fys[i]); J.plats = {}; ids.forEach((id, i) => { J.plats[id] = G.plats(i, ids.length); }); J.antal = ids.length; };
    const still = (t, ms) => { b.vx = b.vy = b.ex = b.ey = b.evx = b.evy = 0; b.ax = b.ay = 0; b.paus = t + ms; b.tapp = 0; };
    function spricka(J, t, fall) {
      J.liv--; handelse(fall ? "f" : "a", t1(b.x + b.ex), t1(b.y + b.ey), J.liv); if (J.liv <= 0) return { vann: false, text: `Ägget krossades ${Math.round(Math.max(0, G.andel(b.y) * 100))} % av vägen fram` };
      if (fall) { const f = B.flaggor[J.flagga]; b.x = f.x; b.y = f.y; } still(t, fall ? 1700 : 1300); return true;
    }
    G.andel = y => y / B.mal.y;
    return spel("bar", G.tid, {
      mjuk: true,
      start(J, ids, t) { B = K.bana("bar", J.fro); J.ordning = ids; J.liv = G.liv; J.flagga = 0; b = { x: 0, y: B.flaggor[0].y + 18 }; still(t, 0); platser(J); this.stall(J); },
      stall(J) { for (const id in fys) { const f = fys[id], p = J.plats[id]; f.x = b.x + p[0] * G.ring; f.y = b.y + p[1] * G.ring; } },
      bort(J, id) { J.ordning = J.ordning.filter(i => i !== id); fys[id].bort = true; const f = fys[id]; delete fys[id]; platser(J); fys[id] = f; },
      tryck(J, id, f) { const p = J.plats[id], l = Math.hypot(b.ex, b.ey); if (l > 3 && (b.ex * p[0] + b.ey * p[1]) / l > .35 && nu() - (f.sistL || 0) > 1400) { f.sistL = nu(); J.stat[id].r++; handelse("l", id); } return false; },
      steg(J, dt, t, sek, med) {
        let ix = 0, iy = 0, tx = 0, ty = 0, av = 0; const n = med.length, vantar = t < b.paus, lk = .42 * Math.sqrt(3 / Math.max(2, n));
        for (const id of med) { const f = fys[id], p = J.plats[id]; f.l = klamp((f.l || 0) + (f.s ? dt * 7 : -dt * 7), 0, 1); ix += f.ix / n; iy += f.iy / n; tx -= p[0] * f.l * lk; ty -= p[1] * f.l * lk; f.ute = K.mark(B, b.x + p[0] * G.ring, b.y + p[1] * G.ring) < 0; if (f.ute) { av++; tx += p[0] * .2; ty += p[1] * .2; } vand(f); }
        if (vantar) { ix = iy = 0; }
        const ax = (ix * G.V - b.vx) * 3.2, ay = (iy * G.V - b.vy) * 3.2; b.vx += ax * dt; b.vy += ay * dt; let vx = 0;
        for (const z of B.zoner) if (b.y < z.y0 + 5 && b.y > z.y1 - 5) vx = G.vind(z, sek);
        b.vind = vx; b.x += (b.vx + vx * 4) * dt; b.y = Math.min(6, b.y + b.vy * dt);
        for (const h of B.hinder) {
          if (Math.abs(h.y - b.y) > 24 || t < (b.trf || 0)) continue; const q = G.hinder(h, sek); if (q.h > 9 || q.h < -6) continue; const dx = b.x - q.x, dy = b.y - h.y, d = Math.hypot(dx, dy);
          if (d < h.r + 8.5) { b.trf = t + 900; b.evx += Math.sign(q.v) * 15; b.evy += dy / d * 4; b.vx += Math.sign(q.v) * 16; handelse("t", t1((b.x + q.x) / 2), t1((b.y + h.y) / 2)); }
        }
        // Ägget vill rulla till mitten, men knuffas av farten, vinden och hur bricka lutar.
        b.lx = (b.lx || 0) + (tx - (b.lx || 0)) * Math.min(1, dt * 9); b.ly = (b.ly || 0) + (ty - (b.ly || 0)) * Math.min(1, dt * 9);
        if (!vantar) { b.evx += (-ax * .62 - 2.5 * b.ex + 26 * b.lx + vx * 17) * dt; b.evy += (-ay * .62 - 2.5 * b.ey + 26 * b.ly) * dt; const m = Math.exp(-dt * 1.35); b.evx *= m; b.evy *= m; b.ex += b.evx * dt; b.ey += b.evy * dt; }
        this.stall(J);
        if (av > n / 2 || K.mark(B, b.x, b.y) < 0) { b.tapp += dt; if (b.tapp > .5) return spricka(J, t, true); } else b.tapp = Math.max(0, b.tapp - dt);
        if (Math.hypot(b.ex, b.ey) > G.tallrik) return spricka(J, t, false);
        const nf = B.flaggor[J.flagga + 1]; if (nf && b.y < nf.y + 6) { J.flagga++; handelse("g", J.flagga); return true; }
        if (b.y < B.mal.y + 8) return { vann: true, text: J.liv === G.liv ? "Ägget kom fram utan en enda spricka!" : `Ägget kom fram med ${antal(G.liv - J.liv, "spricka", "sprickor")}` };
        return false;
      },
      varld: () => [t1(b.x), t1(b.y), t1(b.ex), t1(b.ey), t2(b.lx || 0), t2(b.ly || 0), t1(b.vx), t1(b.vy), nu() < b.paus ? 1 : 0],
      flaggor: (J, f) => f.ute ? 64 : 0, tal: (J, f) => Math.round((f.l || 0) * 10),
      andel: () => G.andel(b.y), rad: s => s.r ? `räddade ägget ${antal(s.r, "gång", "gånger")}` : "höll i hårt"
    });
  })();

  /* ---------- Ihopknutna ---------- */
  const rep = (function () {
    const G = K.rep; let B = null, L = 24;
    const ok = (J, sek) => i => G.faller(J, B, i) > sek, iLuft = (f, t) => t < (f.hopp || 0) + G.hopp.tid;
    const kedja = J => J.kedja.filter(i => fys[i]);
    // Närmaste kompis på repet som står på marken, åt båda hållen.
    function fasten(J, id) { const k = kedja(J), i = k.indexOf(id), ut = []; for (const d of [-1, 1]) for (let j = i + d; j >= 0 && j < k.length; j += d) if (!fys[k[j]].hang) { ut.push(k[j]); break; } return ut; }
    const jagHaller = (J, id) => kedja(J).filter(i => fys[i].hang && fasten(J, i).includes(id));
    function stall(J, t) { const f0 = B.flaggor[J.flagga]; kedja(J).forEach((id, i, k) => { const f = fys[id]; Object.assign(f, { x: f0.x + (i - (k.length - 1) / 2) * 9, y: f0.y + (i % 2 ? 6 : 1), vx: 0, vy: 0, hang: false, upp: 0, hopp: 0, luft: 0, tung: false, a: -Math.PI / 2 }); }); J.vila = t + 900; }
    function ner(J, t, sek) { J.liv--; handelse("f", J.liv); J.glid = 0; if (J.liv <= 0) return { vann: false, text: `Ni kom ${Math.round(Math.max(0, Math.min(...kedja(J).map(i => fys[i].y / B.mal.y))) * 100)} % av vägen` }; const r = B.flaggor[J.flagga].r; J.ras = {}; J.plus = sek + 6.5 - (r - 5) / G.TAKT; stall(J, t); return true; }
    return spel("rep", G.tid, {
      start(J, ids, t) { B = K.bana("rep", J.fro); J.kedja = ids; J.liv = G.liv; J.flagga = 0; J.ras = {}; J.plus = 13; J.glid = 0; L = J.L = G.L(ids.length); stall(J, t); },
      bort(J, id) { J.kedja = J.kedja.filter(i => i !== id); },
      tryck(J, id, f, t) {
        if (f.hang) { f.upp += .07; return false; }
        const h = jagHaller(J, id); if (h.length) { h.forEach(i => { fys[i].upp += .17; fys[i].drog = id; }); J.stat[id].n++; handelse("d", id); return false; }
        // Trycker man strax innan man landar sparas hoppet till landningen.
        if (iLuft(f, t)) f.sparat = t; else if (t > J.vila) { f.hopp = t; f.luft = 0; f.vx *= 1.1; f.vy *= 1.1; handelse("h", id); } return false;
      },
      steg(J, dt, t, sek, med) {
        const k = kedja(J), finns = ok(J, sek), uppe = k.filter(i => !fys[i].hang); let andrat = false;
        for (const id of k) {
          const f = fys[id]; f.tung = !f.hang && jagHaller(J, id).length > 0;
          if (f.hang) {
            const fa = fasten(J, id).map(i => fys[i]); if (!fa.length) continue; const a = fa.sort((p, q) => avst(p, f) - avst(q, f))[0], d = avst(a, f) || 1; f.ank = a; const mal = 9.5; if (d > mal) { const m = Math.min(1, dt * 3); f.x += (a.x + (f.x - a.x) / d * mal - f.x) * m; f.y += (a.y + (f.y - a.y) / d * mal - f.y) * m; }
            f.upp += dt * .13 * fa.length; f.vx = f.vy = 0; if (f.upp >= 1) { const hj = Object.keys(fys).find(i => fys[i] === a); f.hang = false; f.upp = 0; f.x = a.x + (f.x - a.x) * .35; f.y = a.y + (f.y - a.y) * .35; if (K.mark(B, f.x, f.y, finns) < 0) { f.x = a.x; f.y = a.y; } f.skydd = t + 900; f.luft = 0; const av = f.drog && fys[f.drog] ? f.drog : hj; J.stat[av].r++; handelse("u", id, av); andrat = true; }
            continue;
          }
          vand(f); G.kor(J, f, f.ix, f.iy, dt, (iLuft(f, t) ? 4 : 0) | (f.tung ? 256 : 0));
        }
        // Repet: är två grannar för långt isär dras de ihop.
        for (let varv = 0; varv < 3; varv++) for (let i = 0; i + 1 < k.length; i++) { const a = fys[k[i]], b = fys[k[i + 1]], d = avst(a, b); if (d <= L || a.hang || b.hang) continue; const g = (d - L) / d * .5, dx = (b.x - a.x) * g, dy = (b.y - a.y) * g; a.x += dx; a.y += dy; b.x -= dx; b.y -= dy; }
        for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) { const a = fys[k[i]], b = fys[k[j]], d = avst(a, b) || .1; if (d < 7.6 && !a.hang && !b.hang) { const g = (7.6 - d) / d * .25; a.x -= (b.x - a.x) * g; a.y -= (b.y - a.y) * g; b.x += (b.x - a.x) * g; b.y += (b.y - a.y) * g; } }
        for (const id of uppe) {
          const f = fys[id]; if (iLuft(f, t)) { f.luft = 0; continue; } const p = K.mark(B, f.x, f.y, finns);
          if (p >= 0) { f.luft = 0; if (f.sparat && t - f.sparat < 190) { f.sparat = 0; f.hopp = t; handelse("h", id); } if (B.pl[p].typ === 3 && J.ras[p] == null) { J.ras[p] = t2(sek + 1.15); handelse("p", p, J.ras[p]); } continue; }
          f.luft = (f.luft || 0) + dt; if (f.luft < .13) continue; f.hang = true; f.upp = 0; f.luft = 0; f.drog = null; handelse("n", id, t1(f.x), t1(f.y)); andrat = true;
        }
        const hanger = k.filter(i => fys[i].hang).length, kvar = k.length - hanger;
        if (!kvar) return ner(J, t, sek); if (hanger > kvar) { J.glid = J.glid || t + 3200; if (t > J.glid) return ner(J, t, sek); } else J.glid = 0;
        const nf = B.flaggor[J.flagga + 1]; if (nf && k.filter(i => !fys[i].hang && fys[i].y < nf.y + 12).length > k.length / 2) { J.flagga++; handelse("g", J.flagga); andrat = true; }
        if (!hanger && k.every(i => fys[i].y < B.mal.y + 14)) return { vann: true, text: J.liv === G.liv ? "Ingen blev lämnad!" : `Alla kom fram, med ${antal(J.liv, "liv", "liv")} kvar` };
        return andrat;
      },
      varld: (J, t) => [J.glid ? Math.max(0, t1((J.glid - t) / 1000)) : -1],
      flaggor: (J, f, t) => (f.hang ? 64 : 0) | (iLuft(f, t) ? 4 : 0) | (f.tung ? 256 : 0), tal: (J, f) => Math.round((f.upp || 0) * 100),
      hojd: (f, t) => { if (!iLuft(f, t)) return 0; const u = (t - f.hopp) / G.hopp.tid; return t1(4 * G.hopp.h * u * (1 - u)); },
      andel: J => Math.max(...kedja(J).map(i => fys[i].y / B.mal.y)), rad: s => s.r ? `drog upp ${antal(s.r, "kompis", "kompisar")}` : "höll sig på benen"
    });
  })();

  /* ---------- Försvara reaktorn ---------- */
  const forsvar = (function () {
    const G = K.forsvar, VAP = window.Strid.vapen, LADOR = ["auto", "hagel", "bomb", "blixt", "salva"], NR = Object.fromEntries(VAP.map((v, i) => [v.id, i])); let mon = [], ko = [], skott = [], bomber = [], lador = [], nastaLada = 0, tornTid = 0;
    const lever = () => Object.keys(fys).filter(i => fys[i].hj > 0);
    function vag(J, t) {
      J.vag++; J.mellan = 0; J.val = null; const w = J.vag, n = Object.keys(fys).length, k = .2 + n * .32, hall = Array.from({ length: Math.min(4, 1 + Math.ceil(w / 2)) }, () => Math.random() * TAU), typer = [];
      const lagg = (typ, a) => { for (let i = 0; i < Math.round(a * k); i++) typer.push(typ); }; lagg(0, 8 + w * 3.4); if (w > 1) lagg(1, 3 + w * 2.4); if (w > 2) lagg(2, (w - 1.6) * 1.3); blanda(typer); if (w === G.vagor) typer.splice(Math.floor(typer.length / 2), 0, 3);
      ko = typer.map((typ, i) => ({ typ, t: t + 900 + i / typer.length * (9000 + w * 1500), a: slump(hall) + mellan(-.45, .45) })); J.fiender = ko.length; handelse("v", w);
      for (const id in fys) { const f = fys[id]; if (f.hj <= 0) { f.hj = G.hjartan; f.skydd = t + 1500; handelse("u", id, null); } }
    }
    function skada(J, m, d, av, x, y) { m.hp -= d; m.ryck = .12; handelse("t", m.nr, t1(x), t1(y)); if (m.hp <= 0 && !m.dod) { m.dod = true; handelse("m", m.nr, t1(m.x), t1(m.y), m.typ); if (av && J.stat[av]) { J.stat[av].n++; J.stat[av].r += [1, 1, 2.5, 8][m.typ]; } } }
    const narmast = (x, y, r) => { let b = null, bd = r; for (const m of mon) { if (m.dod) continue; const d = Math.hypot(m.x - x, m.y - y) - G.monster[m.typ].r; if (d < bd) { bd = d; b = m; } } return b; };
    function nyttSkott(av, x, y, a, v, d) { const s = { nr: ++nr, av, x: x + Math.cos(a) * 5, y: y + Math.sin(a) * 5, vx: Math.cos(a) * v.fart, vy: Math.sin(a) * v.fart, kvar: v.rackv, d }; skott.push(s); handelse("s", s.nr, t1(s.x), t1(s.y), t1(s.vx), t1(s.vy), Math.round(s.kvar), NR[v.id] || 0, av || ""); }
    function skjut(J, id, f, t) {
      const v = VAP[f.vapen], kraft = 1 + .35 * (J.upp.skada || 0); f.nasta = t + v.takt / (1 + .25 * (J.upp.takt || 0)); const m = narmast(f.x, f.y, Math.min(v.rackv, 66)); if (m) f.a = Math.atan2(m.y + (m.vy || 0) * .1 - f.y, m.x + (m.vx || 0) * .1 - f.x); const a = f.a;
      if (v.id === "bomb") { const d = m ? Math.hypot(m.x - f.x, m.y - f.y) : 40; bomber.push({ av: id, x: f.x + Math.cos(a) * d, y: f.y + Math.sin(a) * d, t: t + 480, d: v.skada * 1.3 * kraft }); handelse("g", ++nr, t1(f.x), t1(f.y), t1(f.x + Math.cos(a) * d), t1(f.y + Math.sin(a) * d), id); if (--f.styck <= 0) f.vapen = 0; return; }
      if (v.id === "blixt") { const pk = [t1(f.x + Math.cos(a) * 5), t1(f.y + Math.sin(a) * 5)], tog = []; let q = m && Math.hypot(m.x - f.x, m.y - f.y) < v.rackv + 12 ? m : null; while (q && tog.length < 5) { tog.push(q); pk.push(t1(q.x), t1(q.y)); skada(J, q, v.skada * kraft, id, q.x, q.y); const p = q; q = mon.filter(o => !o.dod && !tog.includes(o) && avst(o, p) < 34).sort((a, b) => avst(a, p) - avst(b, p))[0]; } if (pk.length < 4) pk.push(t1(f.x + Math.cos(a) * 30), t1(f.y + Math.sin(a) * 30)); handelse("l", pk, id); return; }
      if (v.salva) f.salva = { kvar: v.salva - 1, t: t + 75 };
      for (let i = 0; i < (v.antal || 1); i++) nyttSkott(id, f.x, f.y, a + (v.antal ? (i / (v.antal - 1) - .5) * v.sprid : (Math.random() - .5) * v.sprid * .6), v, v.skada * kraft);
    }
    return spel("forsvar", 420, {
      start(J, ids, t) {
        J.liv = G.liv; J.vag = 0; J.upp = {}; J.mur = []; J.mellan = t + 4300; J.val = null; J.rost = {}; mon = []; ko = []; skott = []; bomber = []; lador = []; nastaLada = t + 15000; tornTid = 0;
        ids.forEach((id, i) => { const a = i / ids.length * TAU - Math.PI / 2; Object.assign(fys[id], { x: Math.cos(a) * 22, y: Math.sin(a) * 22, a, hj: G.hjartan, vapen: 0, styck: 0, nasta: 0, rad: 0 }); });
      },
      ta(J, m) { if (m.t !== "rosta" || !J.val || !J.val.includes(m.pa)) return false; J.rost[m.id] = m.pa; return true; },
      steg(J, dt, t, sek, med) {
        let andrat = false;
        if (J.mellan && t > J.mellan) {
          if (J.val) { const r = Object.values(J.rost), p = J.val.map(v => [r.filter(x => x === v).length + Math.random() * .5, v]).sort((a, b) => b[0] - a[0])[0][1]; J.upp[p] = (J.upp[p] || 0) + 1; if (p === "laga") J.liv = Math.min(G.liv, J.liv + 40); if (p === "mur") J.mur = [100, 100, 100, 100, 100, 100]; handelse("q", p); }
          vag(J, t); return true;
        }
        if (J.val && med.filter(i => J.rost[i]).length === med.length && J.mellan > t + 900) { J.mellan = t + 900; andrat = true; }
        while (ko.length && ko[0].t < t && mon.length < 38) { const q = ko.shift(), g = G.monster[q.typ], n = med.length; mon.push({ nr: ++nr, typ: q.typ, x: Math.cos(q.a) * (G.R + 9), y: Math.sin(q.a) * (G.R + 9), vx: 0, vy: 0, hp: g.hp * (q.typ === 3 ? .5 + n * .3 : 1), max: g.hp * (q.typ === 3 ? .5 + n * .3 : 1), slag: 0, fas: Math.random() * 9 }); }
        const uppe = lever();
        for (const id of med) {
          const f = fys[id]; if (f.hj <= 0) { f.ix = f.iy = 0; const h = uppe.find(i => avst(fys[i], f) < 11); f.rad = h ? f.rad + dt / 1.5 : Math.max(0, f.rad - dt); if (f.rad >= 1) { f.hj = G.hjartan; f.rad = 0; f.skydd = t + 1800; J.stat[h].r += 3; handelse("u", id, h); andrat = true; } continue; }
          if (t < (f.stot || 0)) { f.x += f.sx * dt; f.y += f.sy * dt; } G.kor(J, f, f.ix, f.iy, dt, 0); if (!f.s) vand(f);
          if (f.salva && t > f.salva.t) { const v = VAP[NR.salva]; nyttSkott(id, f.x, f.y, f.a, v, v.skada * (1 + .35 * (J.upp.skada || 0))); if (--f.salva.kvar <= 0) f.salva = null; else f.salva.t = t + 75; }
          if (f.vapen && t > f.vapenTill) f.vapen = 0;
          if (f.s && t > f.nasta) skjut(J, id, f, t);
          const l = lador.findIndex(q => Math.hypot(q[0] - f.x, q[1] - f.y) < 8); if (l >= 0) { const typ = lador.splice(l, 1)[0][2]; f.vapen = NR[typ]; f.vapenTill = t + 11000; f.styck = 6; f.nasta = 0; handelse("k", id, typ); }
        }
        if (J.upp.torn && t > tornTid) { tornTid = t + 620 / J.upp.torn; const m = narmast(0, 0, 54); if (m) nyttSkott(null, 0, 0, Math.atan2(m.y, m.x), { id: "salva", fart: 190, rackv: 75 }, 17); }
        for (const m of mon) {
          const g = G.monster[m.typ], d0 = Math.hypot(m.x, m.y) || 1; let mx = 0, my = 0, tv = null; m.ryck = Math.max(0, (m.ryck || 0) - dt);
          if (m.typ === 1 || m.typ === 3) { let bd = m.typ === 1 ? 30 : 18; for (const i of uppe) { const d = avst(fys[i], m); if (d < bd) { bd = d; tv = fys[i]; } } } if (tv) { mx = tv.x; my = tv.y; }
          const a = Math.atan2(my - m.y, mx - m.x), v = g.v * (m.ryck ? .25 : 1) * (1 + .05 * J.vag); m.vx = Math.cos(a) * v; m.vy = Math.sin(a) * v; let gar = true;
          if (J.mur.length && d0 > G.mur - 2 && d0 < G.mur + g.r + 2) { const va = ((Math.atan2(m.y, m.x) / TAU) % 1 + 1) % 1 * 6, k = Math.round(va) % 6; if (J.mur[k] > 0 && Math.abs(va - Math.round(va)) < .36) { gar = false; if (t > m.slag) { m.slag = t + 1000; J.mur[k] = Math.max(0, J.mur[k] - g.s * 2); handelse("w", k, J.mur[k]); if (!J.mur[k]) andrat = true; } } }
          if (!tv && d0 < G.karna + g.r) { gar = false; if (t > m.slag) { m.slag = t + 1100; J.liv = Math.max(0, J.liv - g.s); handelse("r", J.liv, t1(m.x), t1(m.y)); andrat = true; } }
          if (gar) { m.x += m.vx * dt; m.y += m.vy * dt; }
          for (const i of uppe) { const f = fys[i], d = avst(f, m); if (d < g.r + 3.6 && t > f.skydd && f.hj > 0) { f.hj--; f.skydd = t + 1300; f.stot = t + 200; f.sx = (f.x - m.x) / (d || 1) * 85; f.sy = (f.y - m.y) / (d || 1) * 85; f.rad = 0; handelse(f.hj > 0 ? "o" : "n", i); andrat = true; } }
        }
        for (let i = 0; i < mon.length; i++) for (let j = i + 1; j < mon.length; j++) { const a = mon[i], b = mon[j], r = (G.monster[a.typ].r + G.monster[b.typ].r) * .82, x = b.x - a.x, y = b.y - a.y, d = Math.hypot(x, y) || .1; if (d < r) { const g = (r - d) / d * .25; a.x -= x * g; a.y -= y * g; b.x += x * g; b.y += y * g; } }
        skott = skott.filter(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.kvar -= Math.hypot(s.vx, s.vy) * dt; if (s.kvar < 0) return false; const m = mon.find(q => !q.dod && Math.hypot(q.x - s.x, q.y - s.y) < G.monster[q.typ].r + 1.6); if (!m) return true; skada(J, m, s.d, s.av, s.x, s.y); handelse("x", s.nr); return false; });
        bomber = bomber.filter(b => { if (t < b.t) return true; handelse("e", t1(b.x), t1(b.y), 19); mon.forEach(m => { const d = Math.hypot(m.x - b.x, m.y - b.y); if (!m.dod && d < 19 + G.monster[m.typ].r) skada(J, m, b.d * (1 - .5 * Math.min(1, d / 22)), b.av, m.x, m.y); }); return false; });
        mon = mon.filter(m => !m.dod);
        if (t > nastaLada && lador.length < 2 && !J.mellan) { nastaLada = t + 8500; const a = Math.random() * TAU, r = mellan(24, 46); lador.push([Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r), slump(LADOR), ++nr]); }
        if (J.liv <= 0) return { vann: false, text: `Reaktorn föll i våg ${J.vag}` };
        if (med.length && !med.some(i => fys[i].hj > 0)) return { vann: false, text: `Alla slogs ut i våg ${J.vag}` };
        if (J.vag && !J.mellan && !ko.length && !mon.length) { if (J.vag >= G.vagor) return { vann: true, text: `Reaktorn klarade sig med ${Math.round(J.liv)} % kraft` }; J.mellan = t + 8500; J.rost = {}; const fa = Object.keys(G.val).filter(v => (v !== "laga" || J.liv < 85) && (v !== "mur" || J.mur.filter(x => x > 50).length < 4)); J.val = blanda(fa).slice(0, 3); handelse("y", J.vag); return true; }
        return andrat;
      },
      varld: (J, t) => [Math.round(J.liv), mon.map(m => [m.nr, t1(m.x), t1(m.y), m.typ, Math.max(1, Math.round(m.hp / m.max * 100))]), ko.length, lador, J.mur.map(x => Math.round(x)), J.mellan ? Math.max(0, t1((J.mellan - t) / 1000)) : 0],
      flaggor: (J, f) => f.hj <= 0 ? 1 : 0, tal: (J, f) => f.hj > 0 ? f.hj + f.vapen * 10 : 100 + Math.round(f.rad * 99),
      andel: J => (J.vag - 1) / G.vagor, rad: s => `${antal(s.n, "monster", "monster")} besegrade`
    });
  })();

  /* ---------- Skeppet läcker ---------- */
  const lacker = (function () {
    const G = K.lacker; let saker = [], eldar = [], hal = [], skrov = 100, bransle = 70, dist = 0, nasta = 0, nyTunna = 0, v = [];
    const sak = n => saker.find(s => s.nr === n), slapp = (f) => { const s = sak(f.har); if (s) { s.av = s.av.filter(x => fys[x] && fys[x] !== f); if (s.typ === 0 && !s.av.length) saker.splice(saker.indexOf(s), 1); } f.har = -1; }, typ = f => { const s = sak(f.har); return s ? s.typ : -1; };
    const varld = () => v = ["lacker", Math.max(0, Math.round(skrov)), Math.round(bransle), t2(dist * 1) < 1 ? Math.round(dist * 1000) / 1000 : 1, saker.map(s => [s.nr, s.typ, t1(s.x), t1(s.y), s.av.length]), eldar.map(e => [e.nr, t1(e.x), t1(e.y), t2(e.s)]), hal.map(h => [h.i, t2(h.p)])];
    function eld(x, y) { if (eldar.length > 7) return; const e = { nr: ++nr, x: klamp(x, -G.B / 2 + 8, G.B / 2 - 8), y: klamp(y, -G.H / 2 + 8, G.H / 2 - 8), s: .35, full: 0 }; if (Math.hypot(e.x - G.motor.x, e.y) < 15) return; eldar.push(e); handelse("b", e.nr, t1(e.x), t1(e.y)); }
    return spel("lacker", G.tid, {
      start(J, ids, t) {
        saker = G.slackare.map(p => ({ nr: ++nr, typ: 1, x: p.x, y: p.y, av: [] })); saker.push({ nr: ++nr, typ: 2, x: G.tunnor.x, y: G.tunnor.y, av: [] }, { nr: ++nr, typ: 2, x: G.tunnor.x - 1, y: G.tunnor.y - 13, av: [] }); eldar = []; hal = []; skrov = 100; bransle = 62; dist = 0; nasta = t + 7000; nyTunna = 0;
        ids.forEach((id, i) => { const a = i / ids.length * TAU; Object.assign(fys[id], { x: Math.cos(a) * 11, y: 2 + Math.sin(a) * 11, a, har: -1 }); }); varld();
      },
      bort(J, id) { slapp(fys[id]); },
      tryck(J, id, f, t) {
        varld(); const q = G.kan(v, f.x, f.y, typ(f), f.har); f.gor = q.t;
        if (q.t === "slapp") { slapp(f); handelse("z", id); } else if (q.t === "plat") { slapp(f); const s = { nr: ++nr, typ: 0, x: f.x, y: f.y, av: [id] }; saker.push(s); f.har = s.nr; handelse("c", id, 0); } else if (q.t === "ta") { const s = sak(q.mal); if (s) { slapp(f); s.av.push(id); f.har = s.nr; handelse("c", id, s.typ); } }
        return false;
      },
      steg(J, dt, t, sek, med) {
        let andrat = false; const n = med.length;
        for (const id of med) {
          const f = fys[id], ty = typ(f), s = sak(f.har); if (s && !s.av.includes(id)) f.har = -1; f.arb = ""; vand(f); G.kor(J, f, f.ix, f.iy, dt, ty === 2 ? (s.av.length > 1 ? 512 : 256) : 0);
          if (!f.s || ty === 2) continue;
          if (ty === 0) { const h = hal.find(q => Math.hypot(f.x - G.hal[q.i][0], f.y - G.hal[q.i][1]) < 15); if (h) { f.arb = "laga"; f.a = Math.atan2(G.hal[h.i][1] - f.y, G.hal[h.i][0] - f.x); h.p += dt / 1.15; if (h.p >= 1) { hal.splice(hal.indexOf(h), 1); slapp(f); J.stat[id].r += 2; J.stat[id].n++; handelse("i", h.i, id); } } }
          if (ty === 1) { f.arb = "slack"; const e = eldar.filter(q => Math.hypot(q.x - f.x, q.y - f.y) < 21).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0]; if (e) { f.a = Math.atan2(e.y - f.y, e.x - f.x); e.s -= dt * .95; e.full = 0; if (e.s <= 0) { eldar.splice(eldar.indexOf(e), 1); J.stat[id].r += 1.5; J.stat[id].n++; handelse("j", e.nr, id, t1(e.x), t1(e.y)); } } }
        }
        for (const s of saker.slice()) {
          s.av = s.av.filter(i => fys[i]); if (!s.av.length) continue; const b = s.av.map(i => fys[i]);
          if (b.length > 1) { const d = avst(b[0], b[1]) || .1, g = (d - 12) / d * .5 * Math.min(1, dt * 14), dx = (b[1].x - b[0].x) * g, dy = (b[1].y - b[0].y) * g; b[0].x += dx; b[0].y += dy; b[1].x -= dx; b[1].y -= dy; }
          if (s.typ === 2) { if (b.length > 1) { s.x = (b[0].x + b[1].x) / 2; s.y = (b[0].y + b[1].y) / 2; } else { const f = b[0], d = Math.hypot(s.x - f.x, s.y - f.y) || .1; if (d > 7.5) { s.x = f.x + (s.x - f.x) / d * 7.5; s.y = f.y + (s.y - f.y) / d * 7.5; } } if (Math.hypot(s.x - G.motor.x, s.y - G.motor.y) < 19) { bransle = Math.min(100, bransle + 45); s.av.forEach(i => { J.stat[i].r += 2; J.stat[i].n++; fys[i].har = -1; }); saker.splice(saker.indexOf(s), 1); handelse("h", s.av[0], t1(s.x), t1(s.y)); } }
          else { s.x = b[0].x; s.y = b[0].y; }
        }
        if (saker.filter(s => s.typ === 2).length < 2) { nyTunna = nyTunna || t + 2500; if (t > nyTunna) { nyTunna = 0; saker.push({ nr: ++nr, typ: 2, x: G.tunnor.x, y: G.tunnor.y - (saker.some(s => s.typ === 2 && Math.hypot(s.x - G.tunnor.x, s.y - G.tunnor.y) < 9) ? 13 : 0), av: [] }); } } else nyTunna = 0;
        for (const e of eldar.slice()) { e.s = Math.min(1, e.s + dt * .09); if (e.s >= 1) { e.full += dt; if (e.full > 8) { e.full = 0; const a = Math.random() * TAU; eld(e.x + Math.cos(a) * 14, e.y + Math.sin(a) * 14); } } }
        for (const h of hal) h.p = Math.max(0, h.p - dt * .1);
        if (t > nasta) { nasta = t + Math.max(1200, (5900 - 2400 * dist) / (.62 + .2 * n)); const fri = G.hal.map((h, i) => i).filter(i => !hal.some(h => h.i === i)); if (hal.length < 6 && (Math.random() < .55 || eldar.length > 5)) { const i = slump(fri); hal.push({ i, p: 0 }); handelse("o", i); } else eld(mellan(-50, 52), mellan(-30, 30)); }
        skrov -= (hal.length * 1.1 + eldar.reduce((a, e) => a + e.s * .95, 0)) * dt; const gar = bransle > 0; bransle = Math.max(0, bransle - 2.35 * dt); if (gar) dist += dt / G.farden; J.d = dist;
        if (skrov <= 0) return { vann: false, text: `Skeppet sprack ${Math.round(dist * 100)} % av vägen hem` }; if (dist >= 1) return { vann: true, text: `Ni kom hem med ${Math.round(skrov)} % av skrovet kvar` };
        return andrat;
      },
      varld: () => varld().slice(1),
      flaggor: (J, f) => { const s = sak(f.har); return (s ? 32 : 0) | (s && s.typ === 2 ? (s.av.length > 1 ? 512 : 256) : 0) | (f.arb ? 1024 : 0); }, tal: (J, f) => typ(f) + 1,
      andel: () => dist, rad: s => `${antal(s.n, "sak", "saker")} fixade`
    });
  })();

  /* ---------- Ljuset i grottan ---------- */
  const grotta = (function () {
    const G = K.grotta; let l = {}, sk = [], B = null;
    const iLjus = (J, x, y, m = 0) => Math.hypot(x - l.x, y - l.y) < l.r + m || (J.port && Math.hypot(x - B.ut.x, y - B.ut.y) < 21 + m);
    return spel("grotta", G.tid, {
      start(J, ids, t) {
        B = G.karta(J.fro); J.kr = B.kr.map((k, i) => i); J.samlade = 0; J.mal = Math.min(40, 18 + 4 * ids.length); J.port = false; const forst = ids.find(i => !(S.spelare.find(p => p.id === i) || {}).bot) || ids[0];
        ids.forEach((id, i) => { const a = i / ids.length * TAU; Object.assign(fys[id], { x: B.start.x + Math.cos(a) * 12, y: B.start.y + Math.sin(a) * 9, tagen: false, rad: 0, rusar: 0, vila: 0, morker: 0 }); });
        l = { x: B.start.x, y: B.start.y, r: G.ljus, av: forst, kast: null, sist: null }; sk = Array.from({ length: ids.length > 3 ? 3 : 2 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * 110, y: -80 + i * 30, a: i * 2.1, vila: t + 6500 }));
      },
      tryck(J, id, f, t) {
        if (f.tagen) return false;
        if (l.av === id) {
          // Kastet söker sig till en kompis åt det hållet, annars landar lampan en bit bort.
          let m = null, bast = .9; for (const i of Object.keys(fys)) { const o = fys[i], d = avst(o, f); if (i === id || o.tagen || d > 60 || d < 6) continue; const v = Math.abs(Math.atan2(Math.sin(Math.atan2(o.y - f.y, o.x - f.x) - f.a), Math.cos(Math.atan2(o.y - f.y, o.x - f.x) - f.a))); if (v < bast) { bast = v; m = o; } }
          const p = m ? { x: m.x + m.vx * .3, y: m.y + m.vy * .3 } : { x: f.x + Math.cos(f.a) * 38, y: f.y + Math.sin(f.a) * 38 }; G.ut(J, p, 3); l.kast = { x0: f.x, y0: f.y, x1: p.x, y1: p.y, t, tid: 260 + Math.hypot(p.x - f.x, p.y - f.y) * 7 }; l.av = null; l.sist = { id, t }; handelse("o", id, t1(p.x), t1(p.y)); return false;
        }
        if (t > f.vila) { f.rusar = t + G.rusa; f.vila = t + G.vila; handelse("r", id); } return false;
      },
      steg(J, dt, t, sek, med) {
        let andrat = false; l.r = Math.max(G.minst, l.r - dt * .7);
        for (const id of med) {
          const f = fys[id]; if (!f.tagen) vand(f); G.kor(J, f, f.ix, f.iy, dt, (f.tagen ? 1 : 0) | (t < f.rusar ? 4 : 0) | (l.av === id ? 32 : 0)); const ljus = iLjus(J, f.x, f.y);
          if (f.tagen) { f.rad = ljus ? f.rad + dt / 1.1 : Math.max(0, f.rad - dt); if (f.rad >= 1) { f.tagen = false; f.rad = 0; f.skydd = t + 2000; const av = l.av && l.av !== id ? l.av : null; if (av) J.stat[av].r += 2; handelse("u", id, av); andrat = true; } continue; }
          f.morker = ljus ? 0 : f.morker + dt;
          const k = J.kr.findIndex(i => Math.hypot(B.kr[i][0] - f.x, B.kr[i][1] - f.y) < 8.5); if (k >= 0) { const i = J.kr.splice(k, 1)[0]; J.samlade++; J.stat[id].n++; J.stat[id].r++; l.r = Math.min(33, l.r + 3); handelse("k", id, B.kr[i][0], B.kr[i][1]); if (J.samlade >= J.mal && !J.port) { J.port = true; handelse("p"); } andrat = true; }
          if (!l.av && !l.kast && Math.hypot(l.x - f.x, l.y - f.y) < 7.5 && !(l.sist && l.sist.id === id && t - l.sist.t < 900)) { l.av = id; handelse("c", id); andrat = true; }
        }
        if (l.kast) { const q = l.kast, u = (t - q.t) / q.tid; l.x = q.x0 + (q.x1 - q.x0) * Math.min(1, u); l.y = q.y0 + (q.y1 - q.y0) * Math.min(1, u); if (u > .45) { const m = med.find(i => !fys[i].tagen && !(l.sist.id === i) && Math.hypot(fys[i].x - l.x, fys[i].y - l.y) < 9); if (m) { l.av = m; l.kast = null; J.stat[l.sist.id].r += .3; handelse("c", m); andrat = true; } } if (l.kast && u >= 1) l.kast = null; }
        if (l.av) { const f = fys[l.av]; if (f && !f.tagen) { l.x = f.x; l.y = f.y; } else l.av = null; }
        // Skuggorna tål inte ljus. De smyger runt kanten och tar den som stannar kvar i mörkret.
        sk.forEach((s, nr_) => {
          const byte = t > s.vila ? med.map(i => [i, fys[i]]).filter(([, f]) => !f.tagen && t > f.skydd && f.morker > .25).sort((a, b) => avst(a[1], s) - avst(b[1], s))[0] : null; let mx, my, v = 22;
          if (byte) { mx = byte[1].x; my = byte[1].y; v = 33 + sek * .03; s.jagar = byte[0]; } else { s.a += dt * .5 * (nr_ ? -1 : 1); s.jagar = null; const d = l.r + (t > s.vila ? 11 : 45); mx = l.x + Math.cos(s.a) * d; my = l.y + Math.sin(s.a) * d; }
          const d = Math.hypot(mx - s.x, my - s.y) || 1; s.x += (mx - s.x) / d * Math.min(d, v * dt); s.y += (my - s.y) / d * Math.min(d, v * dt);
          for (const [x, y, rr] of J.port ? [[l.x, l.y, l.r], [B.ut.x, B.ut.y, 21]] : [[l.x, l.y, l.r]]) { const e = Math.hypot(s.x - x, s.y - y) || 1; if (e < rr + 5) { s.x = x + (s.x - x) / e * (rr + 5); s.y = y + (s.y - y) / e * (rr + 5); } }
          s.x = klamp(s.x, -G.B / 2, G.B / 2); s.y = klamp(s.y, -G.H / 2, G.H / 2);
          const mod = med.find(i => t < fys[i].rusar && avst(fys[i], s) < 10); if (mod && t > s.vila) { const f = fys[mod], e = avst(f, s) || 1; s.vila = t + 6500; s.bett = 0; s.x += (s.x - f.x) / e * 30; s.y += (s.y - f.y) / e * 30; J.stat[mod].r += 1; handelse("j", mod, t1(s.x), t1(s.y)); return; }
          // Får en skugga vara ifred vid ljusets kant biter den i lågan.
          s.bett = !byte && t > s.vila && Math.hypot(s.x - l.x, s.y - l.y) < l.r + 14 ? (s.bett || 0) + dt : 0; if (s.bett > 5.5) { s.bett = 0; s.vila = t + 5000; l.r = Math.max(G.minst, l.r - 5); handelse("b", t1(s.x), t1(s.y)); }
          if (byte && avst(byte[1], s) < 7.5 && byte[1].morker > .3) { byte[1].tagen = true; byte[1].rad = 0; s.vila = t + 4500; handelse("n", byte[0], t1(s.x), t1(s.y)); andrat = true; }
        });
        if (!med.some(i => !fys[i].tagen)) return { vann: false, text: `Mörkret tog er alla. Ni hade ${J.samlade} av ${J.mal} kristaller` };
        if (J.port && med.every(i => !fys[i].tagen && Math.hypot(fys[i].x - B.ut.x, fys[i].y - B.ut.y) < 19)) return { vann: true, text: `Alla kom ut med ${J.samlade} kristaller` };
        return andrat;
      },
      varld: (J, t) => [t1(l.x), t1(l.y), t1(l.r), l.av || "", l.kast ? t2((t - l.kast.t) / l.kast.tid) : 0, sk.map(s => [t1(s.x), t1(s.y), s.jagar ? 1 : 0])],
      flaggor: (J, f, t, id) => (f.tagen ? 1 : 0) | (t < f.rusar ? 4 : 0) | (l.av === id ? 32 : 0) | (t < f.vila ? 128 : 0), tal: (J, f) => Math.round((f.rad || 0) * 100),
      andel: J => J.samlade / J.mal, rad: s => antal(s.n, "kristall", "kristaller")
    });
  })();
  return { bar, rep, forsvar, lacker, grotta };
};
