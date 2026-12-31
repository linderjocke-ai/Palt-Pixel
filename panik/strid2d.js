/* Laserstriden med enkel grafik, för telefoner och TV-apparater som inte orkar 3D. Samma gränssnitt som strid3d.js. */
"use strict";
window.Strid2D = (function () {
  const K = window.Strid;
  function bygg(ram, S, vy) {
    const J = S.strid, vagg = K.banor[J.karta], duk = document.createElement("canvas"), golv = document.createElement("canvas"), c = duk.getContext("2d"), g = golv.getContext("2d"), lager = document.createElement("div");
    duk.className = "scen"; lager.className = "scen figlager"; ram.insertBefore(lager, ram.firstChild); ram.insertBefore(duk, ram.firstChild);
    let k = 1, cx = 0, cy = 0, mx = 0, my = 0, spel = [0, 0], gb = 1, gh = 1, q = 1, h = [1, 0], f = [0, -1], bonus = [], tid = 0, eff = [], smul = [];
    const fig = {}, bilder = {}, TAU = Math.PI * 2, rund = (x, a, b, w, d, r) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + d, r); x.arcTo(a + w, b + d, a, b + d, r); x.arcTo(a, b + d, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); x.fill(); };
    const varld = (x, ax = cx, ay = cy) => x.setTransform(h[0] * k * q, -f[0] * k * q, h[1] * k * q, -f[1] * k * q, ax * q - ((K.B / 2) * h[0] + (K.H / 2) * h[1]) * k * q, ay * q + ((K.B / 2) * f[0] + (K.H / 2) * f[1]) * k * q);
    function murar() {
      const lyft = d => [f[0] * d, f[1] * d];
      for (const [x, y, w, d] of vagg) [["#120c30", -1.6], ["#5a4aa8", 0], ["#9484f0", 1.6]].forEach(([fa, m]) => { const o = lyft(m); g.fillStyle = fa; rund(g, x + o[0], y + o[1], w, d, 1.6); });
    }
    function ritaGolv() {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, golv.width, golv.height); varld(g, gb / 2, gh / 2);
      const gr = g.createLinearGradient(0, 0, K.B, 0); gr.addColorStop(0, "#5c3b2c"); gr.addColorStop(.22, "#2c2160"); gr.addColorStop(.78, "#2c2160"); gr.addColorStop(1, "#1d4a72");
      g.fillStyle = "#8472de"; rund(g, -1.2, -1.2, K.B + 2.4, K.H + 2.4, 3); g.fillStyle = gr; g.fillRect(0, 0, K.B, K.H);
      g.strokeStyle = "#ffffff0d"; g.lineWidth = .3; g.beginPath(); for (let x = 10; x < K.B; x += 10) { g.moveTo(x, 0); g.lineTo(x, K.H); } for (let y = 10; y < K.H; y += 10) { g.moveTo(0, y); g.lineTo(K.B, y); } g.stroke();
      [0, 1].forEach(l => { g.globalAlpha = .18; g.fillStyle = K.lag[l].farg; g.fillRect(l ? K.B - 18 : 0, 0, 18, K.H); g.globalAlpha = 1; });
      murar();
    }
    const gnist = (x, y, fa, n, v) => { for (let i = 0; i < n && smul.length < 60; i++) { const a = Math.random() * TAU, r = v * (.3 + Math.random()); smul.push({ x, y, vx: Math.cos(a) * r, vy: Math.sin(a) * r, l: 1, fa }); } };
    const flack = (x, y, fa, n, r) => { varld(g, gb / 2, gh / 2); g.fillStyle = fa; g.globalAlpha = .4; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, d = Math.random() * r; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, .5 + Math.random() * r * .3, 0, TAU); g.fill(); } g.globalAlpha = 1; murar(); };
    const ring = (x, y, fa, r, liv) => eff.push({ typ: "ring", x, y, fa, r, liv, t: 0 });
    const linje = (p, b, fa, a) => { c.globalAlpha = a; c.strokeStyle = fa; c.lineWidth = b; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); c.globalAlpha = 1; };
    const skarm = (x, y, hojd) => [cx + ((x - K.B / 2) * h[0] + (y - K.H / 2) * h[1]) * k, cy - ((x - K.B / 2) * f[0] + (y - K.H / 2) * f[1]) * k - (hojd ? 7.5 * k : 0)];
    function rita(dt, figurer, skott) {
      tid += dt; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, duk.width, duk.height); c.drawImage(golv, Math.round((cx - gb / 2) * q), Math.round((cy - gh / 2) * q)); varld(c); c.lineCap = "round";
      for (const b of bonus) { const s = skarm(b[0], b[1]), i = bilder[b[2]]; c.setTransform(q, 0, 0, q, 0, 0); if (i && i.complete) { const z = 8.5 * k * (1 + Math.sin(tid * 4 + b[3]) * .06); c.drawImage(i, s[0] - z / 2, s[1] - z / 2, z, z); } } varld(c);
      for (const id in figurer) {
        const o = figurer[id]; let e = fig[id]; const ute = o.f & 1;
        if (!e) { const d = document.createElement("div"); d.className = "skytt"; d.style.setProperty("--l", K.lag[o.lag].farg); d.innerHTML = `<div class="kropp">${window.Bild.gubbe(K.lag[o.lag].farg)}<i class="bubbla"></i></div><div class="vapen">${vy.blaster}</div>`; lager.appendChild(d); e = fig[id] = { d, v: d.querySelector(".vapen"), f: -1 }; }
        const s = skarm(o.x, o.y), z = 11 * k, a = [Math.cos(o.a), Math.sin(o.a)], vr = Math.atan2(-(a[0] * f[0] + a[1] * f[1]), a[0] * h[0] + a[1] * h[1]), gung = Math.hypot(o.vx, o.vy) > 4 ? Math.sin(tid * 18 + o.lag) : 0;
        e.d.style.width = e.d.style.height = z + "px"; e.d.style.transform = `translate(${s[0] - z / 2}px,${s[1] - z / 2 - Math.abs(gung) * k}px) rotate(${gung * 5}deg)`; e.v.style.transform = `rotate(${vr}rad)${Math.abs(vr) > 1.57 ? " scaleY(-1)" : ""}`;
        if (e.f !== o.f) { e.f = o.f; [["utslagen", 1], ["skydd", 2], ["trippel", 8], ["het", 16], ["rullar", 32], ["spegel", 128], ["skold", 512]].forEach(([n, b]) => e.d.classList.toggle(n, !!(o.f & b))); }
        if (o.jag) { c.strokeStyle = "#ffffffaa"; c.lineWidth = .6; c.beginPath(); c.arc(o.x, o.y, 6.6, 0, TAU); c.stroke(); }
        if (!ute && K.vapen[o.v].id === "laser" && o.ex > 0) { const p = [o.x + a[0] * 5, o.y + a[1] * 5, o.x + a[0] * o.ex, o.y + a[1] * o.ex]; linje(p, 3.4, "#ff4fd8", .45); linje(p, 1.2, "#fff", 1); }
      }
      for (const n in fig) if (!figurer[n]) { fig[n].d.remove(); delete fig[n]; }
      for (const n in skott) { const s = skott[n], fa = K.lag[s.lag].farg, p = [s.x - s.vx * .05, s.y - s.vy * .05, s.x, s.y]; linje(p, 2.6, fa, .35); linje(p, 1.3, fa, 1); linje([s.x - s.vx * .02, s.y - s.vy * .02, s.x, s.y], .6, "#fff", 1); }
      smul = smul.filter(p => (p.l -= dt * 2) > 0); for (const p of smul) { p.x += p.vx * dt; p.y += p.vy * dt; c.globalAlpha = p.l; c.fillStyle = p.fa; c.fillRect(p.x - .6, p.y - .6, 1.2, 1.2); } c.globalAlpha = 1;
      eff = eff.filter(e => (e.t += dt) < e.liv);
      for (const e of eff) {
        const u = e.t / e.liv;
        if (e.typ === "ring") { c.globalAlpha = 1 - u; c.strokeStyle = e.fa; c.lineWidth = 2.4 * (1 - u) + .3; c.beginPath(); c.arc(e.x, e.y, 2 + e.r * u, 0, TAU); c.stroke(); }
        else if (e.typ === "boll") { c.globalAlpha = .8 * (1 - u); c.fillStyle = e.fa; c.beginPath(); c.arc(e.x, e.y, e.r * Math.sqrt(u), 0, TAU); c.fill(); }
        else if (e.typ === "bomb") { const x = e.p[0] + (e.p[2] - e.p[0]) * u, y = e.p[1] + (e.p[3] - e.p[1]) * u; c.strokeStyle = "#ff5470"; c.globalAlpha = .7; c.lineWidth = .8; c.beginPath(); c.arc(e.p[2], e.p[3], 14 - 7 * u, 0, TAU); c.stroke(); c.globalAlpha = 1; c.fillStyle = "#1d1830"; const z = 2 + 9 * u * (1 - u); c.beginPath(); c.arc(x, y, z, 0, TAU); c.fill(); c.fillStyle = "#ffc53d"; c.beginPath(); c.arc(x, y, z * .4, 0, TAU); c.fill(); }
        else if (e.typ === "blixt") { const p = []; for (let i = 0; i + 3 < e.p.length; i += 2) for (let j = 0; j <= 6; j++) { const w = j / 6, r = j % 6 ? (Math.random() - .5) * 5 : 0; p.push(e.p[i] + (e.p[i + 2] - e.p[i]) * w + r, e.p[i + 1] + (e.p[i + 3] - e.p[i + 1]) * w + r); } linje(p, 1.8, "#7df9ff", 1 - u); linje(p, .7, "#fff", 1 - u); }
        c.globalAlpha = 1;
      }
    }
    function handelse(e, figurer) {
      if (e[0] === "t") { gnist(e[2], e[3], e[5] ? "#fff" : K.lag[e[4]].farg, 5, 20); if (e[5]) ring(e[2], e[3], "#fff", 5, .25); else flack(e[2], e[3], K.lag[e[4]].farg, 2, 3); }
      else if (e[0] === "l") eff.push({ typ: "blixt", p: e[2], liv: .22, t: 0 });
      else if (e[0] === "g") eff.push({ typ: "bomb", p: [e[2], e[3], e[4], e[5]], liv: K.bombtid / 1000, t: 0 });
      else if (e[0] === "e") { eff.push({ typ: "boll", x: e[1], y: e[2], r: e[3], fa: "#ffb347", liv: .35, t: 0 }); ring(e[1], e[2], "#ff7a3d", e[3] * 1.3, .45); gnist(e[1], e[2], "#ffc53d", 20, 40); flack(e[1], e[2], "#120b2e", 5, 7); }
      else if (e[0] === "u") { const l = figurer[e[2]] ? figurer[e[2]].lag : 0; gnist(e[3], e[4], K.lag[l].farg, 22, 36); ring(e[3], e[4], K.lag[l].farg, 20, .45); flack(e[3], e[4], K.lag[l].farg, 9, 8); }
      else if (e[0] === "h") ring(e[2], e[3], "#fff", 11, .4);
      else if (e[0] === "b" || e[0] === "x") { const g = figurer[e[1]]; if (g) ring(g.tx, g.ty, "#fff", 11, .4); }
    }
    return {
      rita, handelse, skarm, namn: "2d",
      bonusar(l) { bonus = l; l.forEach(b => { if (!bilder[b[2]]) { const i = new Image(); i.src = "data:image/svg+xml," + encodeURIComponent(vy.ikon(b[2]).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" ')); bilder[b[2]] = i; } }); },
      storlek(L, tathet) {
        const W = Math.max(50, ram.clientWidth), H = Math.max(50, ram.clientHeight); q = Math.min(2, tathet); h = L.hoger; f = L.fram;
        const b = W - L.marg.v - L.marg.h, d = H - L.marg.t - L.marg.b, B = L.hog ? K.H : K.B, D = L.hog ? K.B : K.H; k = L.utsnitt ? (L.hog ? b : d) / L.utsnitt : Math.min(b / (B + 4), d / (D + 4)); cx = mx = L.marg.v + b / 2; cy = my = L.marg.t + d / 2;
        spel = [Math.max(0, (B + 6) * k - b) / 2, Math.max(0, (D + 6) * k - d) / 2]; gb = (B + 8) * k; gh = (D + 8) * k;
        duk.width = W * q; duk.height = H * q; golv.width = gb * q; golv.height = gh * q; ritaGolv();
      },
      kamera(x, y) {
        const dx = (x - K.B / 2) * k, dy = (y - K.H / 2) * k;
        cx = mx - Math.max(-spel[0], Math.min(spel[0], dx * h[0] + dy * h[1])); cy = my + Math.max(-spel[1], Math.min(spel[1], dx * f[0] + dy * f[1]));
      },
      bort() { duk.remove(); lager.remove(); }
    };
  }
  return { bygg };
})();
