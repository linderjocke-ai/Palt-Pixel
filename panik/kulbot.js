/* Botarnas regler i de nya partyspelen. */
"use strict";
window.KulBotar = function (B, A) {
  const { S, SPEL, spela, spak, hall, mellan, slump, klamp, folk, aktiva, r } = A, K = window.Sam, TAU = Math.PI * 2, skilj = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const igang = (J, t) => J.fas === "spel" && t >= J.start;

  B.farg = (b, id, t) => {
    const J = S.sam, G = K.farg, m = b.m, F = SPEL.farg.fys, f = F[id]; b.nasta = t + mellan(90, 160); if (!igang(J, t) || !f || t < f.yr) return;
    const w = SPEL.farg.pos()[0], rut = w[1], min = String(J.ordning.indexOf(id) + 1), d = (x, y) => Math.hypot(x - f.x, y - f.y);
    const ledig = (x, y, R) => { let n = 0, s = 0; for (let gy = -3; gy <= 3; gy++) for (let gx = -3; gx <= 3; gx++) { const px = x + gx * G.C, py = y + gy * G.C; if (Math.hypot(gx, gy) * G.C > R || Math.abs(px) > G.B / 2 || Math.abs(py) > G.H / 2) continue; n++; const v = rut[G.ruta(px, py)]; if (v !== min) s += v === "0" ? 1 : 1.25; } return n ? s / 29 : 0; };
    if (!m.mal || d(m.mal[0], m.mal[1]) < 5 || t > m.byt) {
      let bast = -9; for (let i = 0; i < 12; i++) { const a = f.a + mellan(-1.9, 1.9) * (i > 7 ? 1.6 : 1), l = mellan(12, 46), x = klamp(f.x + Math.cos(a) * l, -G.B / 2 + 5, G.B / 2 - 5), y = klamp(f.y + Math.sin(a) * l, -G.H / 2 + 5, G.H / 2 - 5), v = ledig(x, y, 12) * 1.7 + ledig((x + f.x) / 2, (y + f.y) / 2, 9) - l * .008 + r() * .5 * (1.3 - b.vass); if (v > bast) { bast = v; m.mal = [x, y]; } }
      const q = w[2].map(q => [d(q[0], q[1]), q]).sort((a, c) => a[0] - c[0])[0]; if (q && q[0] < 48 * b.vass) m.mal = [q[1][0], q[1][1]]; m.byt = t + 1900;
    }
    const vill = Math.atan2(m.mal[1] - f.y, m.mal[0] - f.x), a = hall((v, cx, cy) => { let p = Math.cos(v - vill); for (const s of G.pelare) for (const l of [7, 13]) if (Math.hypot(f.x + cx * l - s[0], f.y + cy * l - s[1]) < s[2] + 4) p -= l < 8 ? 1 : .4; return p; });
    let kasta = false; if (f.ladd >= G.krav) { m.redo = m.redo || t + mellan(300, 1600); if (t > m.redo) { const x = f.x + Math.cos(a) * G.langd, y = f.y + Math.sin(a) * G.langd, folk_ = Object.keys(F).some(i => i !== id && Math.hypot(F[i].x - x, F[i].y - y) < 12); if (ledig(x, y, G.bomb) > (folk_ ? .35 : .75) || t > m.redo + 5000) kasta = true; } } else m.redo = 0;
    spak(id, a, 1, false); if (kasta) { spak(id, a, 1, true); spak(id, a, 1, false); }
  };

  B.boll = (b, id, t) => {
    const J = S.sam, G = K.boll, m = b.m, F = SPEL.boll.fys, f = F[id]; b.nasta = t + mellan(70, 130); if (!igang(J, t) || !f || t < f.yr) return;
    const w = SPEL.boll.pos()[0], L = S.lag[id], dit = L ? -1 : 1, mx = dit * G.B / 2; if (w[3] || !w[1].length) return spak(id, null, 0, false);
    const bollar = w[1].map(q => { const o = (m.forra || {})[q[0]]; return { nr: q[0], x: q[1], y: q[2], vx: o ? (q[1] - o[0]) / Math.max(.05, (t - m.forT) / 1000) : 0, vy: o ? (q[2] - o[1]) / Math.max(.05, (t - m.forT) / 1000) : 0 }; }); m.forra = {}; m.forT = t; w[1].forEach(q => { m.forra[q[0]] = [q[1], q[2]]; });
    const mina = Object.keys(F).filter(i => S.lag[i] === L), q = bollar.map(o => [Math.hypot(o.x - f.x, o.y - f.y), o]).sort((a, c) => a[0] - c[0])[0][1], bx = q.x + klamp(q.vx, -60, 60) * .22, by = klamp(q.y + klamp(q.vy, -60, 60) * .22, -G.H / 2 + G.R, G.H / 2 - G.R);
    const nr = mina.slice().sort((a, c) => Math.hypot(F[a].x - bx, F[a].y - by) - Math.hypot(F[c].x - bx, F[c].y - by)).indexOf(id), vack = mina.length > 1 && nr === mina.length - 1 && mina.length > 2 || (mina.length === 2 && nr === 1);
    let tx, ty, spark = false; const gy = klamp(-by * .25, -9, 9), sx = mx - bx, sy = gy - by, sl = Math.hypot(sx, sy) || 1, ux = sx / sl, uy = sy / sl, d = Math.hypot(bx - f.x, by - f.y) || 1, fram = ((bx - f.x) * ux + (by - f.y) * uy) / d;
    if (vack && d > 24) { tx = bx * .45 - dit * 30; ty = by * .6; if (dit * (f.x - bx) > 0) tx = bx - dit * 34; }
    else if (fram > .55) { tx = bx + ux * 4; ty = by + uy * 4; if (d < G.R + 8.5 && r() < .75 * b.vass) spark = true; }
    else { const s = (f.x - bx) * -uy + (f.y - by) * ux > 0 ? 1 : -1, bakom = [bx - ux * (G.R + 9), by - uy * (G.R + 9)]; if (fram < .1 && d < 26) { tx = bx - uy * s * (G.R + 9) - ux * 6; ty = by + ux * s * (G.R + 9) - uy * 6; } else { tx = bakom[0]; ty = bakom[1]; } }
    const a = Math.atan2(ty - f.y, tx - f.x) + (r() - .5) * .3 * (1.2 - b.vass), nara = Object.keys(F).some(i => S.lag[i] !== L && Math.hypot(F[i].x - f.x, F[i].y - f.y) < 11 && skilj(Math.atan2(F[i].y - f.y, F[i].x - f.x), a) < .9); if (nara && r() < .12 * b.vass) spark = true;
    const gar = Math.hypot(tx - f.x, ty - f.y) > 2 ? a : null; spak(id, gar, 1, false); if (spark && t > f.spark) { spak(id, gar, 1, true); spak(id, gar, 1, false); }
  };

  B.lava = (b, id, t) => {
    const J = S.sam, G = K.lava, m = b.m, F = SPEL.lava.fys, f = F[id]; b.nasta = t + mellan(60, 110); if (!igang(J, t) || !f || f.ner || !(J.liv[id] > 0)) return;
    const C = G.bana(J.fro), sek = (t - J.start) / 1000, ok = om => i => G.finns(C, i, sek + om), rad = Math.max(0, -f.y / K.DY), q0 = Math.round(rad), uppe = t < (f.hopp || 0) + G.hopp.tid, ids = J.ut.length + Object.keys(J.liv).indexOf(id), lavan = SPEL.lava.pos()[0][1];
    let rr = Math.min(q0 + 2, C.rad.length - 1); while (rr < C.rad.length - 2 && !C.rad[rr].length) rr++; if (m.sida == null) m.sida = r() < .5 ? -1 : 1;
    const vill = C.mitt[rr] + ((ids % 5) - 2) * (C.rad[rr].length > 3 ? 5 : 1.2), pl = C.rad[rr].map(i => C.pl[i]).map(p => [Math.abs(p.x - f.x) * .7 + Math.abs(p.x - vill - m.sida * (C.rad[rr].length === 4 && Math.abs(p.x - C.mitt[rr]) > 12 ? 19 : 0)), p]).sort((a, c) => a[0] - c[0])[0][1];
    const a0 = Math.atan2(pl.y - f.y, pl.x - f.x), nod = G.z(C, rad) - lavan < 15; let hoppNu = false, stanna = false;
    if (t > f.skydd) for (const h of C.hinder) { if (h.typ === "pendel") { const d = f.y - h.y; if (d < 7 || d > 21) continue; for (let s = .1; s < .9; s += .1) { const q = G.hinder(h, sek + s); if (Math.abs(f.y - s * 30 - h.y) < 9 && Math.abs(q.x - f.x) < 12) stanna = true; } } else if (h.typ !== "stock" && Math.abs(h.y - f.y) > 36) continue; else if (!uppe) for (let s = .16; s < .34; s += .06) if (G.traff(h, sek + s, f.x + f.vx * s * .6, f.y + f.vy * s * .6, false)) hoppNu = true; }
    const hopp = a => { spela({ id, t: "spak", x: Math.cos(a), y: Math.sin(a), s: 0 }); spela({ id, t: "spak", x: Math.cos(a), y: Math.sin(a), s: 1 }); spela({ id, t: "spak", x: Math.cos(a), y: Math.sin(a), s: 0 }); };
    if (hoppNu && r() < .5 + .42 * b.vass) return hopp(a0); if (stanna && !uppe && !nod) return spak(id, null, 0, false);
    const cx = Math.cos(a0), cy = Math.sin(a0), fram = s => K.mark(C, f.x + cx * s, f.y + cy * s, ok(.35)) >= 0, skaHoppa = !uppe && !fram(5.5) && (fram(15) || fram(20) || fram(24)) && r() < .72 + .28 * b.vass;
    if (!uppe && !skaHoppa && t > f.knuff && r() < .09) { const o = G.offer(f, Object.keys(F).filter(i => i !== id && !F[i].ner && J.liv[i] > 0).map(i => F[i])); if (o) { spela({ id, t: "spak", x: cx, y: cy, s: 2 }); spela({ id, t: "spak", x: cx, y: cy, s: 0 }); return; } }
    if (skaHoppa) return hopp(a0);
    spak(id, uppe ? a0 : hall((v, x, y) => Math.cos(v - a0) - (K.mark(C, f.x + x * 7, f.y + y * 7, ok(.4)) < 0 ? 1.4 : 0) - (K.mark(C, f.x + x * 12, f.y + y * 12, ok(.5)) < 0 ? .25 : 0)), 1, false);
  };

  B.forkl = (b, id, t) => {
    const J = S.sam, G = K.forkl, m = b.m, F = SPEL.forkl.fys, f = F[id]; b.nasta = t + mellan(110, 210); if (!igang(J, t) || !f || J.visa || J.ute[id]) return; const q = f.rob; if (q.ner) return;
    if (m.runda !== J.runda) { m.runda = J.runda; m.mal = null; m.vant = t + mellan(200, 1600); }
    if (m.vant > t) return spak(id, null, 0, false);
    if (!m.mal) { const kvar = G.pelare.map((p, i) => i).filter(i => !f.pel.includes(i)), p = kvar.length && r() < .5 ? G.pelare[slump(kvar)] : null; m.mal = p ? [p[0] + mellan(-3, 3), p[1] + mellan(-3, 3), 9] : [mellan(-G.B / 2 + 8, G.B / 2 - 8), mellan(-G.H / 2 + 8, G.H / 2 - 8), 3]; m.slut = t + 12000; }
    const dx = m.mal[0] - q.x, dy = m.mal[1] - q.y, d = Math.hypot(dx, dy); if (d < m.mal[2] || t > m.slut || r() < .012) { m.mal = null; m.vant = t + mellan(300, 2200); return spak(id, null, 0, false); }
    const a = Math.atan2(dy, dx); spak(id, a, 1, false); if (t < f.vila) return;
    for (const i in F) { const o = F[i].rob; if (i === id || J.ute[i] || !o) continue; const e = Math.hypot(o.x - q.x, o.y - q.y); if (e < G.slag * .85 && skilj(Math.atan2(o.y - q.y, o.x - q.x), a) < .8 && r() < .04 + .05 * F[i].pel.length) { spak(id, a, 1, true); spak(id, a, 1, false); return; } } if (r() < .0016) { spak(id, a, 1, true); spak(id, a, 1, false); }
  };

  B.frys = (b, id, t) => {
    const J = S.sam, m = b.m, w = SPEL.frys.pos()[0], f = SPEL.frys.fys[id]; b.nasta = t + mellan(80, 140); if (!igang(J, t) || !f || !(J.liv[id] > 0) || t < f.tagen) return;
    if (w[1] !== m.fas) { m.fas = w[1]; m.t = t; m.sen = mellan(150, 620) * (1.5 - b.vass); m.snubbel = w[1] === 2 && t > f.skydd && r() < (.1 + .28 * (1 - b.vass)) ? t + mellan(450, 1500) : 0; if (!m.kraft || r() < .4) m.kraft = mellan(.5, .95) * (.75 + b.vass * .25); }
    if (m.snubbel && t > m.snubbel && w[1] === 2) { m.snubbel = 0; return spela({ id, t: "rord" }); }
    const gar = w[1] === 0 ? t > m.t + m.sen : w[1] === 1 && t < m.t + m.sen; spela({ id, t: "spring", k: gar ? m.kraft : 0 });
  };

  B.takt = (b, id, t) => {
    const J = S.sam, G = K.takt, m = b.m; b.nasta = t + 60; if (!igang(J, t) || J.ut.includes(id)) return; const beat = SPEL.takt.pos()[0][1], l = G.noter(J.fro); if (m.i == null) m.i = 0;
    while (m.i < l.length && beat > l[m.i][0] + (l[m.i][2] || 0) + .12) { const n = l[m.i++], v = Math.max(0, G.vers(n[0])), miss = n[3] ? 0 : (.03 + v * .062) * (1.9 - b.vass) * (n[1] ? 1.3 : 1); spela({ id, t: "not", v: n[3] ? 1 : 0, q: r() < miss ? 0 : r() < b.vass * (.62 - v * .07) ? 2 : 1 }); if (S.fas !== "spel" || J.fas !== "spel") return; }
  };

  B.sabo = (b, id, t, sjalv) => {
    const J = S.sam, m = b.m; if (!igang(J, t)) { b.nasta = t + 200; return; } const M = J.mote, sab = id === J.sabotor;
    if (M) {
      b.nasta = t + 200; if (M.fas !== "rost") return; if (m.mote !== J.antalMoten) { m.mote = J.antalMoten; m.rost = t + mellan(5000, 13000); } if (t < m.rost || M.roster[id]) return;
      // Botarna har en aning om vem det är, men lyssnar gärna på människorna.
      const hr = folk().filter(i => i !== id).map(i => M.roster[i]).filter(x => x && x !== id), andra = Object.keys(SPEL.sabo.fys).filter(i => i !== id); let pa; if (hr.length && r() < .55) pa = slump(hr); else { const v = andra.map(i => [i, sab ? 1 : i === J.sabotor ? 1.5 + J.antalMoten * .5 : 1]).concat([["ingen", andra.length > 2 ? 1.7 : 1]]); let s = r() * v.reduce((a, q) => a + q[1], 0); pa = v[0][0]; for (const q of v) { s -= q[1]; if (s <= 0) { pa = q[0]; break; } } } spela({ id, t: "anklaga", pa }); return;
    }
    if (sab) { const w = SPEL.sabo.pos()[0]; if (w[7] <= 0) { if (!m.sab) m.sab = t + mellan(800, 7000); if (t > m.sab) { m.sab = 0; spela({ id, t: "sabotera" }); } } if (Math.sin(t / 2600 + b.fas) > .35) { b.nasta = t + mellan(150, 300); const f = SPEL.sabo.fys[id]; if (!m.lat || r() < .05) m.lat = [mellan(-45, 45), mellan(-9, 9)]; const d = Math.hypot(m.lat[0] - f.x, m.lat[1] - f.y); return spak(id, d > 4 ? Math.atan2(m.lat[1] - f.y, m.lat[0] - f.x) : null, 1, false); } }
    B.lacker(b, id, t, sjalv);
  };

  B.logn = (b, id, t) => {
    const L = S.logn, m = b.m; b.nasta = t + 200; const nyckel = L.runda + L.fas; if (m.n !== nyckel) { m.n = nyckel; m.da = t + (L.fas === "skriv" ? mellan(5000, 17000) : mellan(3000, 11000)); } if (t < m.da) return;
    if (L.fas === "skriv" && !L.klara.includes(id)) spela({ id, t: "logn", runda: L.runda, text: SPEL.logn.botlogn(id) });
    else if (L.fas === "valj" && L.val[id] == null) { const mojliga = L.svar.map((s, i) => i).filter(i => !(SPEL.logn.agare(i) || []).includes(id)), ratt = SPEL.logn.ratt(); spela({ id, t: "gissa", runda: L.runda, pa: r() < .26 && mojliga.includes(ratt) ? ratt : slump(mojliga) }); }
  };
  void aktiva;
};
