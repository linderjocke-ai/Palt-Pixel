/* Samarbetsspelen på skärmen: kamera, figurer, styrning, mätare och enkel grafik. Själva världarna i 3D finns i samscen.js. */
"use strict";
window.SamVy = function (H, V) {
  const { app, id, esc, satt, ljud, vibrera, send, vidStad } = H, { spelare, senare, upprepa } = V, K = window.Sam, TAU = Math.PI * 2, Bild = window.Bild, VAP = window.Strid.vapen;
  let match = null, klockslag = 0, sagt = "";
  const spak = { x: 0, y: 0, s: false };
  const har = () => H.tv || !H.S().tv;
  // Det är de här listorna i världen som hör ihop med nummer och kan röra sig mellan två lägen.
  const NUMRERADE = { forsvar: [2], lacker: [4, 5, 6] };

  /* ---------- Enkel grafik ---------- */
  function scen2(ram, namn, J) {
    const c = document.createElement("canvas"); c.className = "scen"; ram.insertBefore(c, ram.firstChild); const g = c.getContext("2d"); let W = 1, Ho = 1, k = 1, cy = 0, t = 1, mx = 0, my = 0, z = 50, hog = false, eff = [], skott = {}, tapp = 0, mork = null; const G = K[namn], B = namn === "bar" || namn === "rep" ? K.bana(namn, J.fro) : null, GK = namn === "grotta" ? G.karta(J.fro) : null;
    const P = (x, y, h = 0) => [W / 2 + (x - mx) * k, cy + (y - my) * k * .84 - h * k * .6], syns = (x, y, m = 20) => Math.abs(x - mx) * k < W / 2 + m * k && Math.abs(y - my) * k * .84 < Ho * .75 + m * k;
    const ring = (x, y, r, f, h = 0) => { const q = P(x, y, h); g.fillStyle = f; g.beginPath(); g.ellipse(q[0], q[1], r * k, r * k * .84, 0, 0, 7); g.fill(); }, klot = (x, y, r, f, h = 0) => { const q = P(x, y, h); g.fillStyle = f; g.beginPath(); g.arc(q[0], q[1], r * k, 0, 7); g.fill(); }, ruta = (x, y, b, h, f, hh = 0) => { const q = P(x, y, hh); g.fillStyle = f; g.fillRect(q[0], q[1], b * k, h * k * .84); };
    const gn = (x, h, y, f, n, v) => { for (let i = 0; i < Math.min(n, 12); i++) { const a = Math.random() * TAU; eff.push({ x, y, h, vx: Math.cos(a) * v * Math.random(), vy: Math.sin(a) * v * Math.random(), vh: 8 + Math.random() * v, l: 1, f }); } if (eff.length > 90) eff.splice(0, eff.length - 90); };
    const hex = (p, h, r) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6, q = P(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, h); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.closePath(); };
    function plattor(pl, sek, ras, farg, kant) { [0, 1].forEach(lager => pl.forEach((p, i) => { if (!syns(p.x, p.y, 10)) return; const kv = ras ? ras(i) - sek : 99; if (kv < -1.2) return; const h = kv < 0 ? -kv * kv * 40 : 0; g.globalAlpha = kv < 0 ? Math.max(0, 1 + kv / 1.2) : 1; if (!lager) { g.fillStyle = kant; hex(p, h - 6, K.HS * .97); g.fill(); } else { g.fillStyle = kv < 1.5 ? (Math.sin(sek * 18) > 0 ? "#ff7a4d" : "#ffb36b") : farg(p, i); hex(p, h, K.HS * .98); g.fill(); } })); g.globalAlpha = 1; }
    function gubbe(x, dt) {
      const ner = x.fl & 1, r = 4.6 * k, hj = x.ph != null ? x.ph : x.h || 0, q = P(x.x, x.y, hj); g.globalAlpha = x.fl & 2 && !ner ? .55 + Math.sin(performance.now() / 60) * .35 : 1; if (hj > -3) { g.fillStyle = "#0003"; g.beginPath(); g.ellipse(...P(x.x, x.y), r, r * .5, 0, 0, 7); g.fill(); }
      g.save(); g.translate(q[0], q[1]); if (ner && namn === "forsvar") g.rotate(1.4); g.fillStyle = x.farg; g.beginPath(); g.roundRect ? g.roundRect(-r * .8, -r * .7, r * 1.6, r * 1.1, r * .4) : g.rect(-r * .8, -r * .7, r * 1.6, r * 1.1); g.fill(); g.fillStyle = "#f4f1ff"; g.beginPath(); g.arc(0, -r * 1.35, r, 0, 7); g.fill(); const ax = Math.cos(x.a) * r * .3, ay = Math.sin(x.a) * r * .2; g.fillStyle = "#1b1440"; g.beginPath(); g.ellipse(ax, -r * 1.35 + ay, r * .68, r * .45, 0, 0, 7); g.fill(); g.fillStyle = x.farg; [-1, 1].forEach(s => { g.beginPath(); g.arc(ax + s * r * .3, -r * 1.35 + ay, r * .13, 0, 7); g.fill(); }); g.restore();
      if (x.jag) { g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.ellipse(...P(x.x, x.y), r * 1.3, r * .7, 0, 0, 7); g.stroke(); } g.globalAlpha = 1;
    }
    const streck = (a, b, f, l) => { g.strokeStyle = f; g.lineWidth = l * k; g.lineCap = "round"; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); };
    const FLAGG = (f, i, nu, s) => { const p = P(f.x + s, f.y), q = P(f.x + s, f.y, 20); streck(p, q, "#fff6e9", .8); g.fillStyle = i <= nu ? "#3ddc97" : "#9a8fd0"; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0] + 8 * k, q[1] + 2.5 * k); g.lineTo(q[0], q[1] + 5 * k); g.fill(); };
    const varld = {
      bar(R, dt) {
        const w = R.w; plattor(B.pl, R.sek, null, (p, i) => p.typ === 1 ? "#d9a566" : p.typ === 2 ? "#ffd166" : i % 3 ? "#7ad66a" : "#8fe07c", "#7d6a5e"); B.flaggor.forEach((f, i) => { if (syns(f.x, f.y)) [-24, 24].forEach(s => FLAGG(f, i, R.J.flagga, s)); }); ring(B.mal.x, B.mal.y - 16, 11, "#8a5a34"); ring(B.mal.x, B.mal.y - 16, 7, "#e0b878", 2);
        B.zoner.forEach(q => { const v = G.vind(q, R.sek); if (Math.abs(v) < .05 || !syns(mx, (q.y0 + q.y1) / 2, 60)) return; for (let j = 0; j < 9; j++) { const u = ((R.sek * 1.1 * q.at + j * .37) % 1 + 1) % 1, y = q.y0 + (q.y1 - q.y0) * ((j * .29) % 1); streck(P(mx - 45 + u * 90, y, 8), P(mx - 45 + u * 90 + v * 14, y, 8), "#ffffff99", .7); } });
        return () => {
          if (tapp > 0) { tapp -= dt; } const q = P(w[1] + w[5] * 5, w[2] + w[6] * 5, 13); g.fillStyle = "#8a5a34"; g.beginPath(); g.ellipse(q[0], q[1] + k, 10 * k, 7.6 * k, 0, 0, 7); g.fill(); g.fillStyle = "#e8b878"; g.beginPath(); g.ellipse(q[0], q[1], 9 * k, 6.8 * k, 0, 0, 7); g.fill();
          if (!(tapp > 0) && R.J.liv > 0) { const e = P(w[1] + w[3] + w[5] * 5, w[2] + w[4] + w[6] * 5, 18); g.fillStyle = "#fff6e4"; g.beginPath(); g.ellipse(e[0], e[1] - 2 * k, 5.2 * k, 6.6 * k, w[3] * .08, 0, 7); g.fill(); ["#ff9fc4", "#8fd3ff", "#ffd166"].forEach((f, i) => { g.fillStyle = f; g.beginPath(); g.arc(e[0] + Math.cos(i * 2.1 + w[3] * .2) * 2.6 * k, e[1] - 2 * k + Math.sin(i * 2.1 + w[3] * .2) * 3.4 * k, .9 * k, 0, 7); g.fill(); }); g.strokeStyle = "#3a2340"; g.lineWidth = .5 * k; for (let i = 0; i < G.liv - R.J.liv; i++) { const a = i * 1.9 - .6; g.beginPath(); g.moveTo(e[0] + Math.cos(a) * k, e[1] - 2 * k + Math.sin(a) * k); g.lineTo(e[0] + Math.cos(a + .3) * 3 * k, e[1] - 2 * k + Math.sin(a + .3) * 3.6 * k); g.lineTo(e[0] + Math.cos(a) * 4.8 * k, e[1] - 2 * k + Math.sin(a) * 6 * k); g.stroke(); } }
          B.hinder.forEach(h => { if (!syns(h.x, h.y, 60)) return; const s = G.hinder(h, R.sek); if (h.typ === "pendel") { streck(P(h.x, h.y, 90), P(s.x, h.y, 16), "#8f86c0", .7); klot(s.x, h.y, 6.4, "#ff5470", 15); klot(s.x, h.y, 5.2, "#4b4470", 15); } else if (s.h > -60) klot(s.x, h.y, 5.6, "#8d84a8", 5.6 + s.h); });
        };
      },
      rep(R) {
        plattor(B.pl, R.sek, i => G.faller(R.J, B, i), (p, i) => p.typ === 3 ? (i % 2 ? "#ffb35c" : "#ffa043") : p.typ === 1 ? "#5fd0e8" : p.typ === 2 ? "#ffd166" : i % 3 ? "#8f7bff" : "#a08dff", "#4d3279"); B.flaggor.forEach((f, i) => { if (syns(f.x, f.y)) [-20, 20].forEach(s => FLAGG(f, i, R.J.flagga, s)); }); const q = P(B.mal.x, B.mal.y - 26, 15); g.strokeStyle = "#ffd166"; g.lineWidth = 2.6 * k; g.beginPath(); g.ellipse(q[0], q[1], 12 * k, 12 * k, 0, 0, 7); g.stroke(); g.fillStyle = "#7df9ff66"; g.fill();
        for (const i in R.f) { const o = R.f[i]; o.ph = o.fl & 64 ? -17 + o.tal * .13 : o.h; } const l = R.J.kedja.map(i => R.f[i]).filter(Boolean); return () => { for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1]; streck(P(a.x, a.y, a.ph + (a.fl & 64 ? 14 : 4)), P(b.x, b.y, b.ph + (b.fl & 64 ? 14 : 4)), "#f0d39a", 1.1); } };
      },
      forsvar(R, dt) {
        const w = R.w; plattor(window.On.plattor, R.sek, null, (p, i) => p.d < 16 ? "#4f8fd0" : p.d > 50 ? "#8a4fa8" : i % 2 ? "#454b9e" : "#3c4290", "#2c2766"); for (let i = 0; i < 6; i++) if (w[5][i] > 0) { const a = i * TAU / 6; g.strokeStyle = "#c9a6ff"; g.lineWidth = (1 + w[5][i] * .02) * k; const q = P(0, 0, 4); g.beginPath(); g.ellipse(q[0], q[1], G.mur * k, G.mur * k * .84, 0, a - .37, a + .37); g.stroke(); }
        const l = w[1] / G.liv; ring(0, 0, 10, "#6a5fa8"); w[4].forEach(q => { const v = VAP.find(x => x.id === q[2]); ring(q[0], q[1], 5.5, v.farg + "66"); klot(q[0], q[1], 3.2, v.farg, 5); });
        return () => {
          klot(0, 0, 6.6, "#efeaff", 14); klot(0, 0, 5, l > .5 ? "#7df9ff" : l > .25 ? "#ffc53d" : "#ff5470", 14);
          w[2].slice().sort((a, b) => a[2] - b[2]).forEach(m => { const r = G.monster[m[3]].r, h = Math.abs(Math.sin(R.tid * 6 + m[0])) * 2; klot(m[1], m[2], r, window.SamScen.MF[m[3]], r * .7 + h); [-1, 1].forEach(s => { klot(m[1] + s * r * .35, m[2], r * .24, "#fff", r * 1.05 + h); klot(m[1] + s * r * .33, m[2], r * .11, "#1b1440", r + h); }); if (m[4] < 100 && m[3] > 1) { const q = P(m[1], m[2], r * 2.4); g.fillStyle = "#0b0820"; g.fillRect(q[0] - r * k, q[1], 2 * r * k, 1.2 * k); g.fillStyle = "#ff5470"; g.fillRect(q[0] - r * k, q[1], 2 * r * k * m[4] / 100, 1.2 * k); } });
          for (const i in skott) { const s = skott[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.k -= Math.hypot(s.vx, s.vy) * dt; if (s.k < 0) { delete skott[i]; continue; } const d = Math.hypot(s.vx, s.vy); streck(P(s.x, s.y, 9), P(s.x - s.vx / d * 5, s.y - s.vy / d * 5, 9), s.f, 1); }
        };
      },
      lacker(R) {
        const w = R.w, L = G.B / 2, h2 = G.H / 2; ruta(-L - 4, -h2 - 4, G.B + 8, G.H + 8, "#e9e4ff"); ruta(-L, -h2, G.B, G.H, "#5f6bb0"); ruta(-L, -h2, L - 22, G.H, "#7a5560"); ruta(24, -h2, L - 24, G.H, "#4d8a86"); ruta(G.tunnor.x - 8, G.tunnor.y - 19, 16, 26, "#ffc53d55"); G.vagg.forEach(v => { ruta(v[0], v[1], v[2], v[3], "#8f86d0"); ruta(v[0], v[1], v[2], v[3], "#cdc5f5", 6); }); ruta(G.platar.x - 6, G.platar.y - 4, 12, 8, "#cfd6ea", 3); ring(G.motor.x, 0, 8.5, "#6a5fa8"); const b = w[2] / 100; ruta(G.motor.x - 4, -6, 8, 12, "#241d4a", 4); ruta(G.motor.x - 3.4, 5.4 - 10.8 * b, 6.8, 10.8 * b, b > .5 ? "#3ddc97" : b > .22 ? "#ffc53d" : "#ff3b5c", 4);
        w[6].forEach(q => { const h = G.hal[q[0]], r = 5 * (1 - q[1] * .7); klot(h[0], h[1], r + 1.4 + Math.sin(R.tid * 9), "#ff5470"); klot(h[0], h[1], r, "#05020f"); }); w[5].forEach(e => { const s = .6 + e[3]; [["#ff5a1f", 4.6], ["#ffa31a", 3.2], ["#fff0a0", 1.7]].forEach(([f, r], i) => klot(e[1], e[2], r * s * (1 + Math.sin(R.tid * 14 + i) * .1), f, 2 + i * 1.5)); });
        const sak = (s, h) => { if (s[1] === 2) { ruta(s[2] - 5, s[3] - 3.4, 10, 7, "#ffc53d", h); ruta(s[2] - 1.6, s[3] - 2, 3.2, 4, "#ff5470", h); } else if (s[1] === 1) ruta(s[2] - 1.7, s[3] - 3, 3.4, 7, "#ff3b5c", h); }; w[4].filter(s => !s[4]).forEach(s => sak(s, 1)); return () => { w[4].filter(s => s[4] && s[1] === 2).forEach(s => sak(s, s[4] > 1 ? 9 : 3)); for (const i in R.f) { const o = R.f[i], a = o.a; if (o.tal === 1) ruta(o.x - 4, o.y - 2.5, 8, 5, "#cfd6ea", 5); if (o.tal === 2) ruta(o.x + Math.cos(a) * 4 - 1.5, o.y - 2, 3, 6, "#ff3b5c", 5); if (o.tal === 2 && o.fl & 1024) for (let j = 0; j < 4; j++) klot(o.x + Math.cos(a) * (9 + j * 4) + Math.random() * 3, o.y + Math.sin(a) * (9 + j * 4) + Math.random() * 3, 1.5 + j * .5, "#ffffffaa", 5); } };
      },
      grotta(R) {
        const w = R.w; ruta(-G.B / 2 - 10, -G.H / 2 - 10, G.B + 20, G.H + 20, "#554c9c"); GK.sten.forEach(s => { if (syns(s[0], s[1])) { ring(s[0], s[1], s[2], "#3f3780"); ring(s[0], s[1], s[2] * .92, "#7a6fc0", 5); } }); R.J.kr.forEach(i => { const q = GK.kr[i]; if (syns(q[0], q[1])) { const p = P(q[0], q[1], 4); g.fillStyle = ["#4cd9ff", "#ff8fe0", "#8affc1"][i % 3]; g.beginPath(); g.moveTo(p[0], p[1] - 4 * k); g.lineTo(p[0] + 2 * k, p[1]); g.lineTo(p[0], p[1] + 3 * k); g.lineTo(p[0] - 2 * k, p[1]); g.fill(); } }); if (R.J.port) ring(GK.ut.x, GK.ut.y, 20, "#8affc155");
        return () => {
          for (const i in R.f) if (R.f[i].fl & 1) klot(R.f[i].x, R.f[i].y, 9, "#3a1670aa", 5); const b = w[4] && R.f[w[4]], lx = b ? b.x : w[1], ly = b ? b.y : w[2], fl = w[5] ? Math.sin(Math.min(1, w[5]) * Math.PI) * 14 : 0; klot(lx, ly, 3, "#fff3c4", b ? 20 : 4 + fl); if (!mork) mork = document.createElement("canvas"); const s = .5; mork.width = W * s; mork.height = Ho * s; const m = mork.getContext("2d"); m.fillStyle = "#07031cee"; m.fillRect(0, 0, W * s, Ho * s); m.globalCompositeOperation = "destination-out"; const hala = (x, y, r) => { const q = P(x, y), gr = m.createRadialGradient(0, 0, r * k * s * .5, 0, 0, r * k * s); gr.addColorStop(0, "#000"); gr.addColorStop(.8, "#000c"); gr.addColorStop(1, "#0000"); m.save(); m.translate(q[0] * s, q[1] * s); m.scale(1, .84); m.fillStyle = gr; m.beginPath(); m.arc(0, 0, r * k * s, 0, 7); m.fill(); m.restore(); }; hala(lx, ly, w[3] * 1.06); if (R.J.port) hala(GK.ut.x, GK.ut.y, 22); g.drawImage(mork, 0, 0, W, Ho);
          R.J.kr.forEach(i => { const q = GK.kr[i]; if (syns(q[0], q[1])) { g.globalAlpha = .5 + Math.sin(R.tid * 2 + i) * .2; klot(q[0], q[1], .9, ["#4cd9ff", "#ff8fe0", "#8affc1"][i % 3], 5); g.globalAlpha = 1; } }); w[6].forEach(o => { klot(o[0], o[1], 7.5, "#0b0620cc", 8); [-1, 1].forEach(d => klot(o[0] + d * 2.6, o[1], 1.5, o[2] ? "#ff3b5c" : "#d9b8ff", 11)); });
        };
      }
    };
    return {
      namn: "2d", C: { gnistor: gn, skaka() {} }, skarm: (x, h, y) => { const p = P(x, y, h * .62); return [p[0], p[1], true]; },
      handelse(e) { if (namn === "bar" && e[0] === "a") { tapp = 1.1; gn(e[1], 6, e[2], "#fff6e4", 12, 24); } if (namn === "forsvar") { if (e[0] === "s") skott[e[1]] = { x: e[2], y: e[3], vx: e[4], vy: e[5], k: e[6], f: e[7] ? VAP[e[7]].farg : "#9ff3ff" }; if (e[0] === "x") delete skott[e[1]]; if (e[0] === "m") gn(e[2], 5, e[3], window.SamScen.MF[e[4]], 10, 22); if (e[0] === "e") gn(e[1], 4, e[2], "#ffb03a", 12, 40); } if (namn === "grotta" && e[0] === "k") gn(e[2], 5, e[3], "#9fefff", 8, 18); if (namn === "lacker" && e[0] === "j") gn(e[3], 4, e[4], "#ffffff", 10, 16); },
      storlek(d) { t = Math.min(d, 1.5); W = ram.clientWidth; Ho = ram.clientHeight; c.width = W * t; c.height = Ho * t; c.style.width = W + "px"; c.style.height = Ho + "px"; hog = Ho > W; cy = Ho * (H.tv ? .55 : hog ? .4 : .54); },
      rita(dt, R) {
        const F = R.fokus, hj = Ho * (hog ? .62 : .86), z2 = Math.min(W / (2 * F.zx), hj / (2 * F.zy * .84)); z += (z2 - z) * (k === 1 ? 1 : Math.min(1, dt * 2)); k = z; mx = F.x; my = F.y; g.setTransform(t, 0, 0, t, 0, 0); g.clearRect(0, 0, W, Ho); const over = varld[namn](R, dt); Object.values(R.f).sort((a, b) => a.y - b.y).forEach(x => gubbe(x, dt)); if (over) over();
        eff = eff.filter(e => (e.l -= dt * 1.6) > 0); eff.forEach(e => { e.vh -= 60 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.h += e.vh * dt; const q = P(e.x, e.y, e.h); g.globalAlpha = e.l; g.fillStyle = e.f; g.fillRect(q[0], q[1], k * 1.2, k * 1.2); }); g.globalAlpha = 1;
      }, bort() { c.remove(); }
    };
  }

  /* ---------- 3D ---------- */
  function scen3(ram, q, namn, J) {
    const C = window.Scen3D.bygg(ram, { svag: q.svag, skuggyta: namn === "lacker" ? 80 : namn === "forsvar" ? 72 : 62 }), W = window.SamScen[namn](C, J, H), fig = {}, SK = window.Scen3D.SK, LOOK = new C.T.Vector3(); let bredd = 1, x = null, y = 0, zx = 0, zy = 0, svaj = 0;
    return {
      namn: "3d", C, skarm: C.skarm, handelse: (e, R) => W.handelse(e, R),
      storlek(t) { const hog = ram.clientHeight > ram.clientWidth; C.storlek(t, H.tv ? .015 : hog ? .1 : .03); bredd = ram.clientWidth / Math.max(1, ram.clientHeight); },
      rita(dt, R) {
        const F = R.fokus, s = Math.min(1, dt * 4); if (x === null || Math.hypot(F.x - x, F.y - y) > 130) { x = F.x; y = F.y; zx = F.zx; zy = F.zy; } x += (F.x - x) * s; y += (F.y - y) * s; zx += (F.zx - zx) * Math.min(1, dt * 1.6); zy += (F.zy - zy) * Math.min(1, dt * 1.6); svaj += dt;
        const vf = C.kam.fov * Math.PI / 360, hf = Math.atan(Math.tan(vf) * bredd), a = F.v + Math.sin(svaj * .3) * .012, d = Math.max(zx / Math.tan(hf), (zy * Math.sin(a) + 7) / Math.tan(vf)) + zy * Math.cos(a) * .7, v = Math.sin(svaj * .21) * .045; C.kam.position.set(x + Math.sin(v) * Math.cos(a) * d, Math.sin(a) * d, y + Math.cos(v) * Math.cos(a) * d); C.kam.lookAt(LOOK.set(x, 3, y));
        const skugg = [];
        for (const pid in R.f) {
          const g = R.f[pid]; let o = fig[pid]; if (!o) { o = fig[pid] = C.figur(g.farg, g.jag); o.vrid = g.a; } const fart = Math.hypot(g.vx, g.vy), p = { y: g.h || 0, lut: Math.min(.16, fart / 250), roll: 0, arm: {}, fart: Math.min(1.5, fart / W.fart), gang: 1, huka: 0, rot: g.a };
          W.pose(g, p, dt, R, o); if (g.vinner) { p.arm = { jubel: 1 }; p.y = Math.max(0, p.y) + Math.abs(Math.sin(svaj * 7 + g.x)) * 4; p.huka = 0; p.ligg = 0; p.fart = 0; }
          o.y = o.y === undefined ? p.y : o.y + (p.y - o.y) * Math.min(1, dt * (g.h ? 40 : 10)); o.vrid += Math.atan2(Math.sin(p.rot - o.vrid), Math.cos(p.rot - o.vrid)) * Math.min(1, dt * 16); o.ligg = (o.ligg || 0) + ((p.ligg ? 1 : 0) - (o.ligg || 0)) * Math.min(1, dt * 7); o.lutar = (o.lutar || 0) + (p.lut - (o.lutar || 0)) * Math.min(1, dt * 12);
          C.stall(o, dt, { fart: p.ligg ? 0 : p.fart, gang: p.gang, arm: p.arm, huka: p.huka }); o.lut.rotation.set(o.lutar - o.ligg * 1.45, 0, p.roll); o.lut.position.y = o.ligg * .22; o.grupp.position.set(g.x, o.y + .45, g.y); o.grupp.rotation.y = Math.PI / 2 - o.vrid; o.grupp.visible = !p.blink || Math.sin(svaj * 40) > -.35; o.markring.visible = o.y > -2 && o.y < 2; g.py = o.y; if (o.y > -3) skugg.push([g.x, .55, g.y, 4.4]);
        }
        for (const pid in fig) if (!R.f[pid]) { fig[pid].bort(); delete fig[pid]; }
        W.rita(dt, R); C.rita(dt, skugg);
      }, bort() { W.bort(); C.bort(); }
    };
  }

  /* ---------- Matchen ---------- */
  function starta(ram, S) {
    const J0 = S.sam, namn = J0.spel, G = K[namn], lager = document.createElement("div"); lager.className = "marken"; ram.appendChild(lager); const q = window.Scen3D.kvalitet(H.tv), f = {}, mark = {}, M = window.Mjuk(H), snap = []; let R_ = null, igang = true, forra = performance.now(), w = null, hoppT = 0, rusT = 0, tid = 0; H.sprang = 0; H.blas = H.brand = 0; H.jagad = false;
    H.ras = p => { const nu = performance.now(); if (nu - (H.sistRas || 0) > 170 && har()) { H.sistRas = nu; ljud("ras", { v: .6, pan: Math.max(-1, Math.min(1, p.x / 60)) }); } };
    const R = { id, tv: H.tv, f, get J() { return H.S().sam || J0; }, get w() { return w; }, sek: -3, tid: 0, fokus: null, stor: false, ankare(g) { const o = Object.values(f).filter(x => x.fl & 64); return o.sort((a, b) => Math.hypot(a.x - g.x, a.y - g.y) - Math.hypot(b.x - g.x, b.y - g.y))[0]; } };
    const vakt = window.Scen3D.vakt(q, { sank(t, sk) { if (R_.C.utanSkuggor && sk) R_.C.utanSkuggor(); R_.storlek(t); }, enkel() { byt(false); } });
    function byt(tre) { if (R_) R_.bort(); R_ = null; R_ = tre ? scen3(ram, q, namn, R.J) : scen2(ram, namn, R.J); R_.storlek(q.tathet); }
    byt(false); if (!(function () { try { return localStorage.getItem("pp-strid-enkel") === "1"; } catch (e) { return false; } })()) window.Scen3D.ladda().then(ok => { if (ok && igang) try { byt(true); } catch (e) { console.error(e); byt(false); } });
    const om = () => { R.stor = !H.tv && ram.clientWidth > 700; R_.storlek(q.tathet); }; window.addEventListener("resize", om); om();
    Object.keys(J0.stat).forEach(pid => { const p = spelare(S, pid), e = document.createElement("div"); e.className = "marke" + (pid === id ? " jag" : ""); e.style.setProperty("--l", p.farg); e.innerHTML = `<span>${esc(p.namn)}</span><small></small>`; lager.appendChild(e); mark[pid] = { e, s: e.querySelector("small"), t: "" }; });
    // Världen mellan två kända lägen. Listor med nummer paras ihop, resten ritas som det är.
    const bland = (a, b, u) => typeof a === "number" && typeof b === "number" ? a + (b - a) * u : b, NUM = NUMRERADE[namn] || [];
    function varld(nu) {
      if (H.vard || snap.length < 2) return snap.length ? snap[snap.length - 1].w : null; const rt = M.rt; while (snap.length > 2 && snap[1].t <= rt) snap.shift(); const a = snap[0], b = snap[1], u = Math.max(0, Math.min(1.3, (rt - a.t) / Math.max(1, b.t - a.t)));
      const hopp = (namn === "bar" && Math.hypot(a.w[1] - b.w[1], a.w[2] - b.w[2]) > 22); if (hopp) return b.w;
      return b.w.map((x, i) => { if (!Array.isArray(x)) return i && i !== 9 ? bland(a.w[i], x, u) : x; if (NUM.includes(i)) return x.map(r => { const s = a.w[i].find(o => o[0] === r[0]); return s ? r.map((v, j) => j === 1 && namn === "lacker" && i === 4 ? v : bland(s[j], v, u)) : r; }); if (namn === "grotta" && i === 6) return x.map((r, j) => a.w[i][j] ? [bland(a.w[i][j][0], r[0], u), bland(a.w[i][j][1], r[1], u), r[2]] : r); return x; });
    }
    let sistPos = null;
    function bild() {
      if (!igang) return; requestAnimationFrame(bild); const nu = performance.now(), dt = Math.min(.1, (nu - forra) / 1000), J = H.S().sam; forra = nu; if (!J) return; tid += dt; R.tid = tid; R.sek = (nu - klockslag) / 1000;
      const pos = H.pos(), ny = M.ny(pos, nu); if (!pos && !w) return; if (pos && pos !== sistPos) { sistPos = pos; if (H.vard) snap.length = 0; snap.push({ t: M.T, w: pos[0] }); if (snap.length > 14) snap.shift(); } w = varld(nu) || w; if (!w) return; const finns = {};
      if (pos) for (const [pid, x, y, fl, a, tal, klocka, h] of pos.slice(1)) {
        finns[pid] = 1; let g = f[pid]; if (!g) g = f[pid] = { id: pid, x, y, vx: 0, vy: 0, a: a / 64 * TAU, farg: spelare(H.S(), pid).farg, jag: pid === id }; const ox = g.x, oy = g.y; g.tal = tal; if (namn === "bar") { g.mitt = [w[1], w[2]]; g.vill = g.jag ? Math.hypot(spak.x, spak.y) : 0; if (g.jag && !H.vard) g.tal = Math.max(g.tal, spak.s ? 7 : 0); }
        const fri = g.jag && !H.vard && namn !== "bar" && !(fl & 65) && J.fas === "spel" && R.sek > 0; let ta = a / 64 * TAU;
        if (fri) {
          if (ny) M.jamfor(g, x, y, klocka); const [rx, ry] = M.ratta(dt), luft = namn === "rep" && nu < hoppT + K.rep.hopp.tid, rus = namn === "grotta" && nu < rusT + K.grotta.rusa, l = { fl: (fl & ~4) | (luft || rus ? 4 : 0) };
          if (namn === "rep" && !luft && fl & 4 && nu > hoppT + K.rep.hopp.tid + 140) l.fl |= 4; G.kor(J, g, spak.x, spak.y, dt, l.fl); if (namn === "rep") { const k = J.kedja, i = k.indexOf(id); [k[i - 1], k[i + 1]].forEach(n => { const o = f[n]; if (!o || o.fl & 64) return; const dx = o.x - g.x, dy = o.y - g.y, d = Math.hypot(dx, dy); if (d > J.L) { g.x += dx / d * (d - J.L) * .5; g.y += dy / d * (d - J.L) * .5; } }); if (luft) { const u = (nu - hoppT) / K.rep.hopp.tid; g.h = 4 * K.rep.hopp.h * u * (1 - u); } else g.h = l.fl & 4 ? h : 0; }
          g.x += rx; g.y += ry; M.minns(nu, g); M.glom(pid); g.fl = l.fl; if ((spak.x || spak.y) && !(namn === "forsvar" && spak.s) && !(fl & 1024)) ta = Math.atan2(spak.y, spak.x);
        } else {
          if (g.jag) M.nolla(); g.h = h; g.fl = fl; if (H.vard) { const m = 1 - Math.exp(-dt * 50); if (Math.hypot(x - g.x, y - g.y) > 26) { g.x = x; g.y = y; } g.x += (x - g.x) * m; g.y += (y - g.y) * m; } else { if (ny) M.lagg(pid, x, y); const p = M.las(pid) || { x, y }; if (Math.hypot(p.x - x, p.y - y) > 26) M.glom(pid); g.x = p.x; g.y = p.y; }
          if (dt > 0 && Math.hypot(g.x - ox, g.y - oy) < 14) { const m = Math.min(1, dt * 14); g.vx += ((g.x - ox) / dt - g.vx) * m; g.vy += ((g.y - oy) / dt - g.vy) * m; }
        }
        g.a += Math.atan2(Math.sin(ta - g.a), Math.cos(ta - g.a)) * (1 - Math.exp(-dt * 20)); g.vinner = J.fas === "slut" && J.vann && !(fl & 1);
      }
      if (pos) for (const pid in f) if (!finns[pid]) { delete f[pid]; M.glom(pid); if (mark[pid]) mark[pid].e.classList.add("ute"); }
      R.fokus = fokus(namn, R); R_.rita(dt, R); if (R_.namn === "3d") vakt(dt);
      for (const pid in mark) { const g = f[pid], m = mark[pid]; if (!g) continue; const p = R_.skarm(g.x, (g.py || (g.ph == null ? g.h : g.ph) || 0) + 22 + (namn === "bar" && R_.namn === "3d" ? 4 : 0), g.y); m.e.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`; const s = text(namn, g); if (s !== m.t) { m.t = s; m.s.innerHTML = s; } }
      const sl = (n, l, v) => H.slinga(n, l, igang && har() && J.fas === "spel" ? v : 0); if (namn === "bar") sl("vind", "vindslinga", H.blas > .1 ? H.blas : 0); if (namn === "lacker") { sl("eld", "eldslinga", H.brand || 0); sl("slack", "slackslinga", Object.values(f).some(g => g.fl & 1024 && g.tal === 2) ? .9 : 0); }
    }
    requestAnimationFrame(bild);
    vidStad(() => { igang = false; match = null; window.removeEventListener("resize", om); ["vind", "eld", "slack"].forEach(n => H.slinga(n, "", 0)); if (R_) R_.bort(); });
    return {
      R, varld: () => w, egen: () => f[id],
      tryck() {
        const g = f[id], nu = performance.now(), J = H.S().sam; if (!g || R.sek < 0 || J.fas !== "spel") return; vibrera(18);
        if (namn === "rep") { if (g.fl & 64) ljud("dra", { v: .7 }); else if (g.fl & 256) ljud("dra", { v: 1.1 }); else if (nu > hoppT + K.rep.hopp.tid) { hoppT = nu; g.vx *= 1.1; g.vy *= 1.1; ljud("hopp"); } }
        else if (namn === "grotta") { if (g.fl & 32) ljud("lampa", { v: 1.2 }); else if (!(g.fl & 129)) { rusT = nu; ljud("rusa"); } } else if (namn === "bar") ljud("lyft");
      },
      handelse(e) { R_.handelse(e, R); lat(namn, e, f); }
    };
  }
  /* Vad kameran tittar på. Räknas här, så att 3D och enkel grafik visar samma utsnitt. */
  function fokus(namn, R) {
    const w = R.w, l = Object.values(R.f), e = R.f[id], tv = H.tv || R.stor, n = l.length || 1, mx = l.reduce((a, g) => a + g.x / n, 0), my = l.reduce((a, g) => a + g.y / n, 0);
    if (namn === "bar") return { x: w[1] * .85, y: w[2] - (tv ? 13 : 15), zx: tv ? 62 : 34, zy: tv ? 41 : 49, v: tv ? .78 : .86 };
    if (namn === "rep") { const ut = Math.max(12, ...l.map(g => Math.hypot(g.x - mx, g.y - my))); return tv || !e ? { x: mx, y: my - 14, zx: 64, zy: Math.max(38, ut + 14), v: .8 } : { x: e.x * .55 + mx * .45, y: e.y * .55 + my * .45 - 13, zx: Math.max(31, Math.min(40, ut + 9)), zy: 46, v: .88 }; }
    if (namn === "forsvar") { if (tv || !e) return { x: 0, y: 2, zx: 64, zy: 57, v: .86 }; const z = 49, k = Math.min(1, (66 - z) / (Math.hypot(e.x, e.y) || 1)); return { x: e.x * k, y: e.y * k, zx: z, zy: z + 4, v: .96 }; }
    if (namn === "lacker") return tv || !e ? { x: 0, y: 1, zx: 74, zy: 47, v: .92 } : { x: K.klamp(e.x, -35, 35), y: K.klamp(e.y * .5, -8, 8), zx: 38, zy: 50, v: .98 };
    return tv || !e ? { x: w[1] * .6 + mx * .4, y: w[2] * .6 + my * .4, zx: 86, zy: 47, v: .92 } : { x: e.x * .62 + w[1] * .38, y: e.y * .62 + w[2] * .38 - 2, zx: 37, zy: 46, v: .97 };
  }
  const hj = n => "♥".repeat(Math.max(0, n));
  function text(namn, g) {
    if (namn === "rep") return g.fl & 64 ? `<b class="nod">${g.tal} %</b>` : g.fl & 256 ? '<b class="dra">DRA!</b>' : ""; if (namn === "forsvar") return g.tal >= 100 ? `<b class="nod">${g.tal > 100 ? "väcks " + (g.tal - 100) + " %" : "HJÄLP!"}</b>` : hj(g.tal % 10); if (namn === "grotta") return g.fl & 1 ? `<b class="nod">${g.tal ? g.tal + " %" : "HJÄLP!"}</b>` : ""; if (namn === "bar") return g.tal > 6 ? '<b class="dra">LYFTER</b>' : ""; return g.tal === 3 && g.fl & 256 ? '<b class="nod">TUNGT!</b>' : "";
  }

  /* ---------- Ljud och skakningar för det som händer ---------- */
  function lat(namn, e, f) {
    const a = har(), jag = e[1] === id, pan = x => Math.max(-.9, Math.min(.9, x / 70)), L = (n, o) => { if (a) ljud(n, o); }, t = e[0], mig = e[2] === id;
    if (t === "vinst") { L("seger", { stor: true }); L("jubel", { stor: true }); if (a) H.damp(.35, 3000); vibrera([60, 40, 60, 40, 200]); return; } if (t === "forlust") { L("forlust", { stor: true }); if (a) H.damp(.3, 1800); vibrera(400); return; }
    if (namn === "bar") { if (t === "a" || t === "f") { L("aggspricka", { stor: true }); if (t === "f") L("fallvissla"); vibrera([180, 60, 120]); } if (t === "t") { L("smock", { stor: true }); vibrera(90); } if (t === "g") L("niva"); if (t === "l" && jag) { ljud("prick", { v: .7 }); vibrera(30); } }
    if (namn === "rep") { if (t === "h" && !jag) L("hopp", { v: .6 }); if (t === "d" && !jag) L("dra", { v: .7 }); if (t === "n") { L("fallvissla", { v: .8 }); if (jag) vibrera([120, 50, 160]); } if (t === "u") { L("loss"); if (jag || mig) { ljud("prick"); vibrera(60); } } if (t === "f") { L("fallvissla", { stor: true }); L("skrov"); vibrera(350); } if (t === "g") L("niva"); }
    if (namn === "forsvar") {
      if (t === "s") L(["blaster", "auto", "salva", "hagel", "laserstart", "blixt", "kast"][e[7]] || "blaster", { v: e[8] === id ? .8 : .38, pan: pan(e[2]), gap: 55 }); if (t === "l") L("blixt", { v: .8 }); if (t === "g") L("kast"); if (t === "e") L("small", { stor: true, pan: pan(e[1]) }); if (t === "t") L("slemtraff", { v: .6, gap: 70 }); if (t === "m") L("slem", { v: e[4] > 1 ? 1.3 : .8, takt: e[4] > 1 ? .7 : 1, pan: pan(e[2]), gap: 60 });
      if (t === "r") { L("reaktor", { gap: 160 }); vibrera(40); } if (t === "v") { L("vag", { stor: true }); rop(e[1] >= K.forsvar.vagor ? "Sista vågen!" : "Våg " + e[1]); } if (t === "y") { L("ratt"); L("applad"); } if (t === "q") { L("bonus"); rop(K.forsvar.val[e[1]].namn + "!", K.forsvar.val[e[1]].farg); } if (t === "k") { if (a || jag) ljud("bonus"); if (jag) { vibrera(30); rop(VAP.find(v => v.id === e[2]).namn + "!", VAP.find(v => v.id === e[2]).farg); } } if (t === "o" && jag) { ljud("aj"); vibrera(150); H.effekt('<div class="slag"></div>', 400); } if (t === "n") { L("utslagen"); if (jag) { vibrera([200, 60, 300]); H.effekt('<div class="slag"></div>', 400); } } if (t === "u") { L("tillbaka"); if (jag) vibrera(60); } if (t === "w") L(e[2] ? "traff" : "skrov");
    }
    if (namn === "lacker") { if (t === "o") { L("lacka", { stor: true, pan: pan(K.lacker.hal[e[1]][0]) }); vibrera(50); } if (t === "b") L("tand", { pan: pan(e[2]) }); if (t === "i") { L("lagad"); if (mig) { ljud("prick"); vibrera(50); } } if (t === "j") { L("loss"); if (mig) { ljud("prick"); vibrera(50); } } if (t === "h") { L("tanka", { stor: true }); rop("Tankat!", "#3ddc97"); } if (t === "c") { if (jag) ljud("plock"); else L("plock", { v: .4 }); } if (t === "z" && jag) ljud("land"); }
    if (namn === "grotta") { if (t === "k") { L("kristall"); if (jag) vibrera(25); } if (t === "n") { L("tagen", { stor: true }); if (jag) { vibrera([200, 60, 300]); H.effekt('<div class="slag"></div>', 500); } } if (t === "u") { L("loss"); if (jag || mig) { ljud("prick"); vibrera(60); } } if (t === "c") { L("lampfang"); if (jag) { vibrera(60); rop("Du har lampan!", "#ffd166"); } } if (t === "o" && !jag) L("lampa"); if (t === "p") { L("portal", { stor: true }); rop("Alla till utgången!", "#8affc1"); } if (t === "j") { L("skoldbort"); if (jag) { rop("Bu!", "#c9a6ff"); vibrera(70); } } if (t === "b") L("skugga", { stor: true }); if (t === "r" && !jag) L("rusa", { v: .4 }); }
  }
  function rop(t, f = "#fff6e9") { const b = app.querySelector("#bonusnamn"); if (!b) return; b.textContent = t; b.style.color = f; b.classList.remove("visa"); void b.offsetWidth; b.classList.add("visa"); }

  /* ---------- Styrning ---------- */
  function styrning(zon, knappzon, mjuk) {
    const bas = zon.querySelector(".bas"), knopp = zon.querySelector(".knopp"); let p = null, kp = null, cx = 0, cy = 0, sant = 0, sista = "";
    const skicka = tvinga => { const k = spak.x.toFixed(2) + "," + spak.y.toFixed(2) + spak.s, t = performance.now(), gar = spak.x || spak.y || spak.s; if (!tvinga && (k === sista ? !(gar && t - sant > 400) : t - sant < H.takt())) return; sant = t; sista = k; send({ t: "spak", x: +spak.x.toFixed(2), y: +spak.y.toFixed(2), s: spak.s ? 1 : 0, n: Math.round(t) }, true); };
    upprepa(16, () => skicka(false));
    zon.onpointerdown = e => { if (p !== null) return; e.preventDefault(); p = e.pointerId; try { zon.setPointerCapture(p); } catch (x) {} const r = zon.getBoundingClientRect(); cx = e.clientX; cy = e.clientY; bas.style.left = cx - r.left + "px"; bas.style.top = cy - r.top + "px"; bas.classList.add("pa"); knopp.style.transform = ""; };
    zon.onpointermove = e => { if (e.pointerId !== p) return; const dx = e.clientX - cx, dy = e.clientY - cy, l = Math.hypot(dx, dy), m = Math.min(l, 40); knopp.style.transform = l ? `translate(${dx / l * m}px,${dy / l * m}px)` : ""; if (l > 58) { cx += dx / l * (l - 58); cy += dy / l * (l - 58); } if (l < 9) spak.x = spak.y = 0; else { const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 24)) * (Math.PI / 24), s = mjuk ? Math.round(Math.min(1, (l - 5) / 36) * 10) / 10 : 1; spak.x = Math.cos(a) * s; spak.y = Math.sin(a) * s; } };
    zon.onpointerup = zon.onpointercancel = e => { if (e.pointerId !== p) return; p = null; spak.x = spak.y = 0; bas.classList.remove("pa"); bas.style.left = bas.style.top = ""; knopp.style.transform = ""; skicka(true); };
    knappzon.onpointerdown = e => { e.preventDefault(); if (kp !== null) return; kp = e.pointerId; try { knappzon.setPointerCapture(kp); } catch (x) {} spak.s = true; knappzon.classList.add("nere"); skicka(true); if (match) match.tryck(); };
    knappzon.onpointerup = knappzon.onpointercancel = e => { if (e.pointerId !== kp) return; kp = null; spak.s = false; knappzon.classList.remove("nere"); skicka(true); };
    vidStad(() => { spak.x = spak.y = 0; spak.s = false; });
  }
  const KNAPP = { bar: ["LYFT", "#ffd166"], rep: ["HOPPA", "#8f7bff"], forsvar: ["SKJUT", "#ff5470"], lacker: ["", "#ff9f43"], grotta: ["RUSA", "#8affc1"] };

  /* ---------- Mätare ---------- */
  const matare = (n, ikon, f) => `<div class="smatare" id="m${n}"><span>${ikon}</span><div><i style="background:${f}"></i></div></div>`;
  const HUD = {
    bar: () => `<div class="sliv" id="sliv"></div><div class="sbana"><i id="sfram"></i><em id="sfig">${Bild.agg}</em><b>${Bild.boet}</b></div>`,
    rep: () => `<div class="sliv" id="sliv"></div><div class="sbana"><i id="sfram"></i><em id="sfig">${Bild.knut}</em><b>${Bild.malflagga}</b></div>`,
    forsvar: () => `<div class="srad"><b id="svag"></b>${matare("liv", Bild.reaktorikon, "#7df9ff")}</div><div class="sboss" id="sboss" hidden><i></i></div>`,
    lacker: () => `<div class="srad">${matare("skrov", Bild.skoldikon, "#4cc9f0")}${matare("bransle", Bild.tunnikon, "#ffc53d")}</div><div class="sbana"><i id="sfram"></i><em id="sfig">${Bild.skeppikon}</em><b>${Bild.husikon}</b></div>`,
    grotta: () => `<div class="srad"><b id="skri"></b>${matare("ljus", Bild.lampikon, "#ffd166")}</div>`
  };
  function hud() {
    const S = H.S(), J = S.sam, w = match && match.varld(), $ = s => app.querySelector(s); if (!J || !w) return; const sp = J.spel, bredd = (s, v) => { const e = $(s); if (e) { e.style.transform = `scaleX(${K.klamp(v, 0, 1).toFixed(3)})`; e.parentNode.classList.toggle("illa", v < .28); } }, fram = v => { const q = K.klamp(v, 0, 1) * 100; $("#sfram").style.width = q + "%"; $("#sfig").style.left = q + "%"; }, skriv = (s, t) => { const e = $(s); if (e && e.textContent !== t) e.textContent = t; };
    if (sp === "bar") { const B = K.bana("bar", J.fro); fram(w[2] / B.mal.y); const n = K.bar.liv, h = Array.from({ length: n }, (_, i) => `<u class="${i < J.liv ? "" : "slut"}">${Bild.agg}</u>`).join(""), e = $("#sliv"); if (e.dataset.n !== String(J.liv)) { e.dataset.n = J.liv; e.innerHTML = h; } }
    if (sp === "rep") { const B = K.bana("rep", J.fro), g = Object.values(match.R.f); fram(g.reduce((a, o) => a + o.y / g.length, 0) / B.mal.y); const e = $("#sliv"); if (e.dataset.n !== String(J.liv)) { e.dataset.n = J.liv; e.innerHTML = Array.from({ length: K.rep.liv }, (_, i) => `<u class="${i < J.liv ? "" : "slut"}">♥</u>`).join(""); } const v = $("#varna"); v.hidden = w[1] < 0; if (w[1] >= 0) skriv("#varna", `Repet glider! Dra upp någon på ${Math.ceil(w[1])} s`); }
    if (sp === "forsvar") { skriv("#svag", J.mellan && !J.val ? "Gör er redo" : J.val ? "Vågen är klar!" : `Våg ${J.vag} av ${K.forsvar.vagor}`); bredd("#mliv i", w[1] / 100); const b = w[2].find(m => m[3] === 3), e = $("#sboss"); e.hidden = !b; if (b) e.firstChild.style.transform = `scaleX(${b[4] / 100})`; valen(J, S, w); }
    if (sp === "lacker") { bredd("#mskrov i", w[1] / 100); bredd("#mbransle i", w[2] / 100); fram(w[3]); const v = $("#varna"), t = w[2] <= 0 ? "Motorn står still. Bär dit en tunna!" : w[1] < 28 ? "Skrovet ger vika!" : w[2] < 18 ? "Bränslet tar slut!" : ""; v.hidden = !t; skriv("#varna", t); }
    if (sp === "grotta") { skriv("#skri", J.port ? "Till utgången!" : `${J.samlade} av ${J.mal} kristaller`); bredd("#mljus i", (w[3] - 11) / (K.grotta.ljus + 2 - 11)); const e = match.egen(), v = $("#varna"), ute = e && !(e.fl & 1) && Math.hypot(e.x - w[1], e.y - w[2]) > w[3] && !(J.port && Math.hypot(e.x - K.grotta.karta(J.fro).ut.x, e.y - K.grotta.karta(J.fro).ut.y) < 21); v.hidden = !ute; if (ute) skriv("#varna", "In i ljuset!"); app.querySelector(".samfull").classList.toggle("mork", !!ute); }
    const kn = $("#skn"), g = match.egen(); if (!kn || !g) return; let t = KNAPP[sp][0], av = false;
    if (sp === "rep") { t = g.fl & 64 ? "KLÄTTRA" : g.fl & 256 ? "DRA UPP" : "HOPPA"; } if (sp === "grotta") { t = g.fl & 1 ? "FAST" : g.fl & 32 ? "KASTA LAMPAN" : "RUSA"; av = !!(g.fl & 1) || (!(g.fl & 32) && !!(g.fl & 128)); } if (sp === "forsvar") av = !!(g.fl & 1);
    if (sp === "lacker") { const min = w[4].filter(s => s[1] === g.tal - 1 && s[4] && Math.hypot(s[2] - g.x, s[3] - g.y) < 14)[0], q = K.lacker.kan(w, g.x, g.y, g.tal - 1, min ? min[0] : -1); t = q.text || "TA"; av = !q.t; }
    if (kn.dataset.t !== t) { kn.dataset.t = t; kn.textContent = t; kn.classList.toggle("lang", t.length > 7); } kn.classList.toggle("vilar", av); kn.classList.toggle("pulsar", (sp === "rep" && !!(g.fl & 320)) || (sp === "lacker" && /LAGA|SLÄCK|HJÄLP/.test(t)));
  }
  // Mellan vågorna röstar alla på en förbättring. Flest röster vinner.
  function valen(J, S, w) {
    const e = app.querySelector("#sval"); if (!J.val) { if (!e.hidden) { e.hidden = true; e.dataset.n = ""; } return; } const ny = J.val.join() + JSON.stringify(J.rost); e.hidden = false; const s = app.querySelector("#svals"); if (s) s.textContent = Math.ceil(w[6]); if (e.dataset.n === ny) return; const forst = !e.dataset.n; e.dataset.n = ny;
    e.innerHTML = `<p>${H.tv ? "Rösta på telefonen" : "Välj en förbättring"} <span id="svals">${Math.ceil(w[6])}</span></p><div>${J.val.map(v => { const q = K.forsvar.val[v]; return `<${H.tv ? "div" : "button"} data-v="${v}" class="skort${J.rost[id] === v ? " vald" : ""}${forst ? " ny" : ""}" style="--f:${q.farg}"><i>${Bild.uppikon(v)}</i><b>${q.namn}</b><small>${q.text}</small><span>${Object.keys(J.rost).filter(i => J.rost[i] === v).map(i => Bild.gubbe(spelare(S, i).farg)).join("")}</span></${H.tv ? "div" : "button"}>`; }).join("")}</div>`;
    e.querySelectorAll("button").forEach(b => { b.onpointerdown = x => { x.stopPropagation(); ljud("ratt"); vibrera(25); send({ t: "rosta", pa: b.dataset.v }); }; });
  }

  /* ---------- Skärmen ---------- */
  const START = { bar: ["Bär ägget", "Gå lugnt. Lyft när ägget rullar mot dig!"], rep: ["Ihopknutna", "Vänta in varandra vid hoppen!"], forsvar: ["Försvara reaktorn", "Sprid ut er runt reaktorn!"], lacker: ["Skeppet läcker", "Dela upp jobben!"], grotta: ["Ljuset i grottan", "Håll ihop runt lampan!"] };
  function vy(S) {
    const J = S.sam, sp = J.spel, ny = performance.now() + J.nedrakning; klockslag = satt.sam === J.omgang ? Math.min(klockslag, ny) : ny; satt.sam = J.omgang;
    satt("sam" + J.omgang, `<div class="stridfull samfull s-${sp}"><div class="ram" id="ram"></div><div class="samtopp">${HUD[sp]()}</div><div id="varna" hidden></div><div class="stortext" id="stortext"></div><div id="bonusnamn"></div><div id="sval" hidden></div>
      ${H.tv ? "" : `<div class="spakzon" id="ga"><div class="bas"><i class="knopp"></i><span>${sp === "bar" ? "Gå" : "Spring"}</span></div></div><div class="spakzon hoger" id="knuffzon"><button id="skn" type="button" style="background-color:${KNAPP[sp][1]}">${KNAPP[sp][0]}</button></div>`}</div>`, () => {
      sagt = ""; match = starta(app.querySelector("#ram"), S); if (!H.tv) styrning(app.querySelector("#ga"), app.querySelector("#knuffzon"), sp === "bar"); upprepa(90, hud);
    });
    const nyckel = J.fas, st = app.querySelector("#stortext"); if (sagt === nyckel) return; sagt = nyckel;
    if (J.fas === "slut") { st.innerHTML = `<b style="color:${J.vann ? "#3ddc97" : "#ff5470"}">${J.vann ? "Ni klarade det!" : sp === "forsvar" ? "Reaktorn föll" : sp === "bar" ? "Krasch!" : "Nästan!"}</b><small>${esc(J.sluttext)}</small>`; st.className = "stortext visa"; return; }
    const kvar = Math.max(0, klockslag - performance.now()); if (kvar < 300) return; st.innerHTML = `<b>${START[sp][0]}</b><small>${START[sp][1]}</small>`; st.className = "stortext visa"; if (har()) ljud("svep");
    [2400, 1600, 800].forEach((m, i) => senare(Math.max(0, kvar - m), () => { st.innerHTML = `<b class="siffra">${3 - i}</b><small>${START[sp][1]}</small>`; if (har()) ljud("rakna"); })); senare(kvar, () => { st.innerHTML = '<b class="siffra">KÖR!</b>'; if (har()) ljud("ga"); senare(700, () => { st.className = "stortext"; }); });
  }
  return { vy, handelse: e => { if (match) match.handelse(e); } };
};
