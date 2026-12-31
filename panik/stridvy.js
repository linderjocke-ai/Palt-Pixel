/* Laserstriden: det som syns och styrs på varje skärm. Själva ritandet sköts av strid3d.js eller strid2d.js. */
"use strict";
window.StridVy = function (H, V) {
  const { app, id, esc, satt, knapp, ljud, vibrera, send, vidStad } = H, { spelare, senare, upprepa } = V;
  const K = window.Strid, LAG = K.lag, Bild = window.Bild, TAU = Math.PI * 2;
  const BLASTER = `<svg viewBox="0 0 40 20" aria-hidden="true"><rect x="16" y="5" width="20" height="8" rx="3" fill="#f4f1ff"/><rect x="33" y="3.500" width="5" height="11" rx="2" fill="#ffc53d"/><rect x="18" y="12" width="6" height="7" rx="2" fill="#8d82c4"/></svg>`;
  const s = 'stroke="#1b1440" stroke-linecap="round" stroke-linejoin="round" fill="none"', FORM = {
    blaster: `<path d="M9 15h20v7H18l-2 8h-5l2-8H9z" fill="#1b1440"/>`,
    auto: `<path d="M8 13h13M8 20h20M8 27h13M31 20h1" ${s} stroke-width="4"/>`,
    salva: `<path d="M8 13l7 7-7 7M17 13l7 7-7 7M26 13l7 7-7 7" ${s} stroke-width="3.600"/>`,
    hagel: `<path d="M9 20l22-10M9 20l24-3M9 20l24 4M9 20l21 11" ${s} stroke-width="3"/><circle cx="9" cy="20" r="3.500" fill="#1b1440"/>`,
    laser: `<path d="M6 20h28" ${s} stroke-width="5"/><path d="M12 11h16M12 29h16" ${s} stroke-width="2.600"/>`,
    blixt: `<path d="M23 5L10 22h8l-2 13 14-18h-8z" fill="#1b1440"/>`,
    bomb: `<circle cx="18" cy="23" r="10" fill="#1b1440"/><path d="M24 15l4-5q4-1 4 3" ${s} stroke-width="3"/><circle cx="33" cy="14" r="2.500" fill="#fff"/>`,
    skold: `<path d="M20 7l11 4v9q0 9-11 13Q9 29 9 20v-9z" fill="#1b1440"/>`,
    spegel: `<path d="M20 7l11 4v9q0 9-11 13Q9 29 9 20v-9z" ${s} stroke-width="3.400"/><path d="M15 24l10-10M25 14h-5M25 14v5" ${s} stroke-width="3"/>`,
    kraft: `<path d="M20 6l4 9 10 1-7.500 7 2 10-8.500-5-8.500 5 2-10L6 16l10-1z" fill="#1b1440"/>`,
    fart: `<path d="M9 12l8 8-8 8M20 12l8 8-8 8" ${s} stroke-width="4.500"/>`,
    hjarta: `<path d="M20 32Q7 23 7 15q0-7 6.500-7 4.500 0 6.500 5 2-5 6.500-5Q33 8 33 15q0 8-13 17z" fill="#1b1440"/>`
  };
  const info = t => K.bonus[t] || K.vapen.find(v => v.id === t);
  const ikon = t => `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18.500" fill="${info(t).farg}" stroke="#ffffff" stroke-width="2.500"/>${FORM[t]}</svg>`;
  const lagNamn = l => `Lag ${LAG[l].namn}`;
  const iLag = (S, l) => S.spelare.filter(p => !p.vantar && S.lag && S.lag[p.id] === l);
  const las = () => { try { return localStorage.getItem("pp-strid-enkel") === "1"; } catch (e) { return false; } };
  const enkel = v => { try { localStorage.setItem("pp-strid-enkel", v ? "1" : "0"); } catch (e) {} };
  const svag = H.tv || (navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 4;
  let match = null, forraPoang = [0, 0], nara = true;
  try { nara = localStorage.getItem("pp-strid-hela") !== "1"; } catch (e) {}

  /* ---------- Matchen ---------- */
  function starta(ram, S) {
    const J = S.strid, vagg = K.banor[J.karta], figurer = {}, marken = {}, skott = {}, mittLag = S.lag[id] || 0;
    const lager = document.createElement("div"); lager.className = "marken"; ram.appendChild(lager);
    let R = null, L = null, igang = true, senast = performance.now(), forraPos = null, seg = 0, bilder = 0, matt = 0, niva = 0, tathet = Math.min(window.devicePixelRatio || 1, H.tv ? 1 : svag ? 1.25 : 2);
    // På högkant vrids banan så att det egna laget alltid är längst ner.
    const lage = () => {
      const hog = !H.tv && ram.clientHeight > ram.clientWidth;
      const utsnitt = H.tv || !nara ? 0 : hog ? 90 : 88; // så många enheter av banans bredd syns
      return hog ? { hog, utsnitt, fram: mittLag ? [-1, 0] : [1, 0], hoger: mittLag ? [0, -1] : [0, 1], marg: { t: 118, b: Math.max(80, ram.clientHeight * .12), v: 1, h: 1 } }
        : { hog, utsnitt, fram: [0, -1], hoger: [1, 0], marg: H.tv ? { t: innerHeight * .135, b: innerHeight * .02, v: 10, h: 10 } : { t: 34, b: 6, v: 40, h: 40 } };
    };
    const vy = { tv: H.tv, svag, lage, ikon, blaster: BLASTER };
    function byggOm(tre) {
      if (R) R.bort();
      try { R = (tre ? window.Strid3D : window.Strid2D).bygg(ram, S, vy); } catch (e) { if (!tre) throw e; R = window.Strid2D.bygg(ram, S, vy); }
      L = lage(); R.storlek(L, tathet); R.bonusar(H.S().strid ? H.S().strid.kraft : []);
    }
    byggOm(false);
    if (!las()) window.Strid3D.ladda().then(ok => { if (ok && igang) { byggOm(true); seg = bilder = 0; } });
    const omstorlek = () => { L = lage(); R.storlek(L, tathet); };
    window.addEventListener("resize", omstorlek);

    // Spelledarens klocka jämförs med telefonens, så att de andra kan ritas jämnt mellan två kända lägen.
    let skev = null, lucka = 60, sistTid = 0;
    const egen = { hist: [], fx: 0, fy: 0, rull: 0, rx: 0, ry: 0 }, fokus = { x: S.lag[id] ? K.B : 0, y: K.H / 2 }; let stralar = 0;
    function mellan(g, t) {
      const s = g.snap; while (s.length > 2 && s[1].t <= t) s.shift();
      const a = s[0], b = s[1]; if (!b) return a;
      const u = Math.max(0, Math.min(1.6, (t - a.t) / Math.max(1, b.t - a.t))), v = Math.atan2(Math.sin(b.a - a.a), Math.cos(b.a - a.a));
      return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, a: a.a + v * Math.min(1, u) };
    }
    function flyttaEgen(g, f, dt, nu) {
      const rullar = nu < egen.rull, w = rullar ? K.FART * K.rulla.fart : K.farten(f);
      // Skillnaden mot spelledaren rättas in lite i taget, så att det aldrig rycker.
      const m = 1 - Math.exp(-dt * 9), rx = egen.fx * m, ry = egen.fy * m; egen.fx -= rx; egen.fy -= ry;
      K.flytta(g, (rullar ? egen.rx : spak.x) * w * dt + rx, (rullar ? egen.ry : spak.y) * w * dt + ry, vagg);
      egen.hist.push([nu, g.x, g.y]); if (egen.hist.length > 90) egen.hist.shift();
    }
    function jamfor(g, x, y, klocka) {
      if (!klocka) { egen.fx = x - g.x; egen.fy = y - g.y; return; }
      let b = null; for (let i = egen.hist.length; i--;) if (egen.hist[i][0] <= klocka) { b = egen.hist[i]; break; }
      if (!b) return;
      const ex = x - b[1], ey = y - b[2], l = Math.hypot(ex, ey);
      if (l > 26) { g.x = x; g.y = y; egen.fx = egen.fy = 0; egen.hist = []; } else if (l < .6) egen.fx = egen.fy = 0; else { egen.fx = ex; egen.fy = ey; egen.hist.forEach(h => { h[1] += ex; h[2] += ey; }); }
    }

    function bild() {
      if (!igang) return;
      requestAnimationFrame(bild);
      const nu = performance.now(), dt = Math.min(.1, (nu - senast) / 1000); senast = nu;
      const pos = H.pos() || [], ny = pos !== forraPos; forraPos = pos;
      const finns = {}, T = H.vard ? 0 : H.posTid();
      if (!H.vard && ny && T) { const s = nu - T; skev = skev === null || s < skev ? s : skev + (s - skev) * .03; if (sistTid && T > sistTid && T - sistTid < 600) lucka += (T - sistTid - lucka) * .15; sistTid = T; }
      const rt = nu - (skev || 0) - Math.max(45, Math.min(280, lucka * 1.4 + 14));
      for (const [pid, x, y, f, hp, a, v, ex, klocka] of pos) {
        finns[pid] = 1; let g = figurer[pid]; const ta = a / 64 * TAU;
        if (!g) {
          const l = S.lag[pid] || 0; g = figurer[pid] = { lag: l, jag: pid === id, x, y, tx: x, ty: y, vx: 0, vy: 0, a: ta, ta, f, hp, v, ex, snap: [] };
          const e = document.createElement("div"); e.className = "marke" + (g.jag ? " jag" : ""); e.style.setProperty("--l", LAG[l].farg); e.innerHTML = `<span>${esc(spelare(S, pid).namn)}</span><div><i></i><u></u></div>`; lager.appendChild(e);
          marken[pid] = { e, i: e.querySelector("i"), u: e.querySelector("u"), hp: -1, f: -1 };
          if (g.jag) { fokus.x = x; fokus.y = y; }
        }
        const styrsHar = g.jag && !H.vard && !(f & 1);
        if (ny) {
          if ((g.f & 1) && !(f & 1)) { g.snap = []; g.x = x; g.y = y; egen.hist = []; egen.fx = egen.fy = 0; }
          if (!H.vard) { if (!g.snap.length || T > g.snap[g.snap.length - 1].t) g.snap.push({ t: T, x, y, a: ta }); if (g.snap.length > 12) g.snap.shift(); if (styrsHar) jamfor(g, x, y, klocka); }
          g.tx = x; g.ty = y; g.ta = ta; g.v = v; g.ex = ex;
          if (g.jag && hp < g.hp && !(f & 1)) { vibrera(35); H.effekt('<div class="slag mild"></div>', 260); }
          if (g.jag && (f & 1) && !(g.f & 1)) { vibrera([160, 60, 160]); H.effekt('<div class="slag"></div>', 400); }
          g.f = f; g.hp = hp;
        }
        const ox = g.x, oy = g.y; let mal = g.ta;
        if (styrsHar) flyttaEgen(g, f, dt, nu);
        else if (H.vard) { const m = 1 - Math.exp(-dt * 45); g.x += (g.tx - g.x) * m; g.y += (g.ty - g.y) * m; }
        else { const p = mellan(g, rt); g.x = p.x; g.y = p.y; mal = p.a; }
        if (dt > 0) { const m = Math.min(1, dt * 14); g.vx += ((g.x - ox) / dt - g.vx) * m; g.vy += ((g.y - oy) / dt - g.vy) * m; }
        if (g.jag && nu < egen.rull) { mal = Math.atan2(egen.ry, egen.rx); g.f |= 32; } else if (g.jag && spak.a >= 0 && g.v !== 4) mal = spak.a / 64 * TAU; else if (g.jag && !spak.s && (spak.x || spak.y)) mal = Math.atan2(spak.y, spak.x);
        g.a += Math.atan2(Math.sin(mal - g.a), Math.cos(mal - g.a)) * (1 - Math.exp(-dt * 22));
      }
      const jag = figurer[id];
      if (jag) {
        // Kameran ligger lite före åt det håll man siktar eller springer.
        const vx = spak.a >= 0 ? Math.cos(spak.a / 64 * TAU) : spak.x, vy = spak.a >= 0 ? Math.sin(spak.a / 64 * TAU) : spak.y, m = 1 - Math.exp(-dt * 7);
        fokus.x += (jag.x + vx * 11 - fokus.x) * m; fokus.y += (jag.y + vy * 11 - fokus.y) * m;
      }
      R.kamera(fokus.x, fokus.y);
      for (const pid in figurer) {
        const g = figurer[pid], k = marken[pid];
        if (!finns[pid]) { delete figurer[pid]; k.e.remove(); delete marken[pid]; continue; }
        const p = R.skarm(g.x, g.y, 19); k.e.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`;
        if (k.hp !== g.hp) { k.hp = g.hp; k.i.style.transform = `scaleX(${g.hp / 100})`; }
        if (k.f !== g.f) { k.f = g.f; k.e.classList.toggle("ute", !!(g.f & 1)); k.u.hidden = !(g.f & 512); }
        if (g.jag) mittVapen(g.v, g.ex, g.f, g.hp);
      }
      for (const n in skott) {
        const s = skott[n], px = s.x, py = s.y; s.x += s.vx * dt; s.y += s.vy * dt; s.l -= Math.hypot(s.vx, s.vy) * dt;
        const mx = (px + s.x) / 2, my = (py + s.y) / 2, mur = vagg.some(v => (s.x > v[0] && s.x < v[0] + v[2] && s.y > v[1] && s.y < v[1] + v[3]) || (mx > v[0] && mx < v[0] + v[2] && my > v[1] && my < v[1] + v[3]));
        if (mur) R.handelse(["t", 1, s.x, s.y, s.lag, 0], {});
        if (mur || s.l < 0 || s.x < 0 || s.x > K.B || s.y < 0 || s.y > K.H) delete skott[n];
      }
      let stral = 0;
      for (const pid in figurer) { const g = figurer[pid]; if (g.v === 4 && g.ex > 0 && !(g.f & 1)) stral = Math.max(stral, g.jag ? 1 : !H.tv && H.S().tv ? 0 : H.tv ? .85 : .85 * Math.max(.16, 1 - Math.hypot(g.x - fokus.x, g.y - fokus.y) / 120)); }
      if (stral && !stralar) ljud("laserstart", { v: stral }); stralar = stral; H.slinga("laser", "laserslinga", stral);
      R.rita(dt, figurer, skott);
      if (++bildNr % 5 === 0) ritaKarta();
      // Hackar det sänks upplösningen i steg, och till sist byts 3D mot enkel grafik.
      if (!document.hidden && dt < .1) { seg += dt; bilder++; }
      if (seg > 1.3 && !window.STRID_LAS) {
        const fps = bilder / seg; seg = bilder = 0; matt++;
        if (matt > 1 && R.namn === "3d") { if (fps < 50 && tathet > 1) { tathet = Math.max(1, tathet * .8); omstorlek(); } else if (fps < 36 && niva < 2) { niva++; tathet *= .78; omstorlek(); } else if (fps < 22 && niva > 1) { if (H.tv) enkel(true); byggOm(false); } }
      }
    }
    /* minikartan: hela banan i hörnet när kameran är nära */
    const karta = app.querySelector("#karta"), kc = karta && karta.getContext("2d"); let bildNr = 0;
    function ritaKarta() {
      if (!kc || !L.utsnitt) return;
      const z = 2, B = L.hog ? K.H : K.B, D = L.hog ? K.B : K.H, k = L.hog ? 92 / K.B : 92 / K.B, w = B * k, d = D * k, h = L.hoger, f = L.fram;
      if (karta.width !== Math.round(w * z)) { karta.width = Math.round(w * z); karta.height = Math.round(d * z); karta.style.width = w + "px"; karta.style.height = d + "px"; }
      kc.setTransform(1, 0, 0, 1, 0, 0); kc.clearRect(0, 0, karta.width, karta.height); const s = k * z;
      kc.setTransform(h[0] * s, -f[0] * s, h[1] * s, -f[1] * s, karta.width / 2 - (K.B / 2 * h[0] + K.H / 2 * h[1]) * s, karta.height / 2 + (K.B / 2 * f[0] + K.H / 2 * f[1]) * s);
      [0, 1].forEach(l => { kc.globalAlpha = .3; kc.fillStyle = LAG[l].farg; kc.fillRect(l ? K.B - 18 : 0, 0, 18, K.H); }); kc.globalAlpha = 1;
      kc.fillStyle = "#8f80e8"; vagg.forEach(v => kc.fillRect(v[0], v[1], v[2], v[3]));
      const prick = (x, y, r, c) => { kc.fillStyle = c; kc.beginPath(); kc.arc(x, y, r, 0, 7); kc.fill(); };
      (H.S().strid ? H.S().strid.kraft : []).forEach(b => prick(b[0], b[1], 4, "#ffffffcc"));
      for (const n in figurer) { const g = figurer[n]; if (g.f & 1) continue; if (g.jag) prick(g.x, g.y, 9.5, "#fff"); prick(g.x, g.y, 7, LAG[g.lag].farg); }
    }
    requestAnimationFrame(bild);
    vidStad(() => { igang = false; match = null; window.removeEventListener("resize", omstorlek); H.slinga("laser", "", 0); if (R) R.bort(); });

    // Ljud på en plats i banan: svagare längre bort och från rätt håll. Är TV:n med hörs bara det egna i telefonen.
    const plats = (min, namn, x, y, v = 1, o = {}) => {
      if (!H.tv && H.S().tv) { if (!min) return; v *= .6; }
      const dx = x - fokus.x, dy = y - fokus.y;
      ljud(namn, Object.assign({ v: H.tv || min ? v : v * Math.max(.16, 1 - Math.hypot(dx, dy) / 120), pan: min ? 0 : H.tv ? (x / K.B - .5) * 1.3 : (dx * L.hoger[0] + dy * L.hoger[1]) / 75 }, o));
    };
    const SKOTT = ["blaster", "auto", "salva", "hagel", "laserstart", "blixt", "kast"];
    const siffra = (pid, klass, text) => { const k = marken[pid]; if (!k) return; const d = document.createElement("em"); d.className = klass; d.textContent = text; k.e.appendChild(d); setTimeout(() => d.remove(), 1100); };
    return {
      zoom() { nara = !nara; try { localStorage.setItem("pp-strid-hela", nara ? "0" : "1"); } catch (e) {} omstorlek(); karta.hidden = !nara; },
      rulla() { const g = figurer[id]; if (!g || (g.f & 1)) return; const l = Math.hypot(spak.x, spak.y); egen.rx = l ? spak.x / l : Math.cos(g.a); egen.ry = l ? spak.y / l : Math.sin(g.a); egen.rull = performance.now() + K.rulla.tid; },
      riktning: (x, y) => [L.hoger[0] * x - L.fram[0] * y, L.hoger[1] * x - L.fram[1] * y],
      bonusar: l => R.bonusar(l),
      handelse(e) {
        const min = e[1] === id;
        if (e[0] === "s") { skott[e[1]] = { x: e[2], y: e[3], vx: e[4], vy: e[5], lag: e[6], v: e[7], l: e[8] }; const jag = figurer[id] && figurer[id].lag === e[6] && Math.hypot(figurer[id].x - e[2], figurer[id].y - e[3]) < 9; plats(jag, SKOTT[e[7]] || "blaster", e[2], e[3], jag ? 1 : .75); }
        else if (e[0] === "t") { if (e[1]) delete skott[e[1]]; const g = figurer[id], jag = !!g && g.lag !== e[4] && Math.hypot(g.x - e[2], g.y - e[3]) < 7; plats(jag, e[5] === 2 ? "spegel" : e[5] ? "skold" : jag ? "aj" : "traff", e[2], e[3], jag ? 1 : .8); }
        else if (e[0] === "l") { const g = figurer[id], jag = !!g && Math.hypot(g.x - e[2][0], g.y - e[2][1]) < 9; plats(jag, "blixt", e[2][0], e[2][1], 1.1); }
        else if (e[0] === "g") plats(e[7] === id, "kast", e[2], e[3], 1.1);
        else if (e[0] === "e") { const g = figurer[id]; plats(!!g && Math.hypot(g.x - e[1], g.y - e[2]) < e[3] + 6, "small", e[1], e[2], 1.1, { stor: true, gap: 90 }); if (H.tv || !H.S().tv) H.damp(.55, 450); }
        else if (e[0] === "b") { siffra(e[1], "plusett liten", info(e[2]).namn); if (min) { vibrera(30); nyBonus(e[2]); } const g = figurer[e[1]]; if (g) plats(min, "bonus", g.x, g.y, min ? 1 : .5); }
        else if (e[0] === "h") plats(min, "tillbaka", e[2], e[3], min ? 1 : .5);
        else if (e[0] === "x") { const g = figurer[e[1]]; if (g) plats(min, "skoldbort", g.x, g.y); }
        else if (e[0] === "u") {
          const l = S.lag[e[2]] || 0; siffra(e[2], "plusett", e[5] >= 3 ? `${e[5]} i rad!` : "+1");
          if (min) { ljud("jagute", { stor: true }); H.damp(.5, 700); } else plats(false, "utslagen", e[3], e[4], 1); if (e[2] === id && !min) { ljud("prick", { stor: true, takt: Math.min(1.5, .94 + e[5] * .08) }); vibrera(60); }
          const feed = app.querySelector("#feed");
          if (feed) { const d = document.createElement("div"); d.innerHTML = `<b style="color:${LAG[l].farg}">${esc(spelare(S, e[2]).namn)}</b>${ikon(K.vapen[e[6] || 0].id)}<b style="color:${LAG[1 - l].farg}">${esc(spelare(S, e[1]).namn)}</b>`; feed.appendChild(d); while (feed.children.length > (H.tv ? 3 : 1)) feed.firstChild.remove(); setTimeout(() => d.remove(), 2800); }
        }
        R.handelse(e, figurer);
      }
    };
  }

  /* ---------- Kontroller ---------- */
  const spak = { x: 0, y: 0, s: 0, a: -1 };
  function pinne(zon, andrad) {
    const bas = zon.querySelector(".bas"), knopp = zon.querySelector(".knopp");
    let p = null, cx = 0, cy = 0;
    zon.onpointerdown = e => {
      if (p !== null) return;
      e.preventDefault(); p = e.pointerId; try { zon.setPointerCapture(p); } catch (x) {}
      const r = zon.getBoundingClientRect(); cx = e.clientX; cy = e.clientY;
      bas.style.left = cx - r.left + "px"; bas.style.top = cy - r.top + "px"; bas.classList.add("pa"); knopp.style.transform = ""; andrad(true, 0, 0, true);
    };
    zon.onpointermove = e => {
      if (e.pointerId !== p) return;
      const dx = e.clientX - cx, dy = e.clientY - cy, l = Math.hypot(dx, dy), m = Math.min(l, 40);
      knopp.style.transform = l ? `translate(${dx / l * m}px,${dy / l * m}px)` : "";
      andrad(true, l < 13 ? 0 : dx / l, l < 13 ? 0 : dy / l, false);
    };
    zon.onpointerup = zon.onpointercancel = e => { if (e.pointerId !== p) return; p = null; bas.classList.remove("pa"); bas.style.left = bas.style.top = ""; knopp.style.transform = ""; andrad(false, 0, 0, true); };
  }
  function kontroller() {
    Object.assign(spak, { x: 0, y: 0, s: 0, a: -1 });
    let sista = "0,0,0,-1", sant = 0, nere = false;
    const skicka = genast => {
      const nyckel = [spak.x.toFixed(2), spak.y.toFixed(2), spak.s, spak.a].join(), t = performance.now(), aktiv = spak.s || spak.x || spak.y;
      if (nyckel === sista ? !(aktiv && t - sant > 500) : !genast && t - sant < H.takt()) return;
      sant = t; sista = nyckel; send({ t: "spak", x: +spak.x.toFixed(2), y: +spak.y.toFixed(2), s: spak.s, a: spak.a, n: Math.round(performance.now()) }, true);
    };
    upprepa(16, () => skicka(false));
    // Riktningen på skärmen räknas om till banans riktning, eftersom banan kan vara vriden.
    const vrid = (x, y) => match ? match.riktning(x, y) : [x, y];
    pinne(app.querySelector("#ga"), (pa, x, y, genast) => {
      if (!x && !y) spak.x = spak.y = 0; else { const w = vrid(x, y), a = Math.round(Math.atan2(w[1], w[0]) / (Math.PI / 24)) * (Math.PI / 24); spak.x = Math.cos(a); spak.y = Math.sin(a); }
      if (genast) skicka(true);
    });
    pinne(app.querySelector("#skjut"), (pa, x, y, genast) => {
      const w = vrid(x, y); spak.s = pa ? 1 : 0; spak.a = !pa || (!x && !y) ? -1 : (Math.round(Math.atan2(w[1], w[0]) / TAU * 64) + 64) % 64;
      if (genast) skicka(true); if (pa && !nere) vibrera(12); nere = pa;
    });
    const r = app.querySelector("#rulla");
    r.onpointerdown = e => { e.preventDefault(); if (r.classList.contains("vilar")) return; if (match) match.rulla(); send({ t: "rulla" }, true); ljud("rulla"); vibrera(20); r.classList.add("vilar"); setTimeout(() => r.classList.remove("vilar"), K.rulla.vila); };
    vidStad(() => Object.assign(spak, { x: 0, y: 0, s: 0, a: -1 }));
  }

  /* det egna vapnet, livet och bonusarna */
  let visat = "";
  function mittVapen(v, ex, f, hp) {
    const b = K.vapen[v], nyckel = [v, b.id === "bomb" ? ex : 0, f & 0x28e, hp].join(); if (nyckel === visat) return;
    const e = app.querySelector("#mittvapen"); if (!e) return; const bytte = +visat.split(",")[0] !== v; visat = nyckel;
    if (bytte) { e.innerHTML = `${ikon(b.id)}<div><b>${b.namn}</b>${b.tid ? `<div class="tidrad"><i style="animation:rinn ${b.tid}ms linear forwards"></i></div>` : ""}</div><em id="styck"></em>`; e.style.setProperty("--f", b.farg); e.classList.remove("ny"); void e.offsetWidth; if (v) e.classList.add("ny"); }
    app.querySelector("#styck").textContent = b.id === "bomb" ? "×" + ex : "";
    app.querySelector("#mittliv").style.transform = `scaleX(${hp / 100})`;
    app.querySelector("#extra").innerHTML = [[512, "skold"], [128, "spegel"], [8, "kraft"], [4, "fart"]].filter(x => f & x[0]).map(x => ikon(x[1])).join("");
  }
  function nyBonus(typ) { visat = visat.replace(/^\d+/, "-1"); const e = app.querySelector("#bonusnamn"); if (!e) return; e.textContent = info(typ).namn + "!"; e.style.color = info(typ).farg; e.classList.remove("visa"); void e.offsetWidth; e.classList.add("visa"); }

  /* ---------- Skärmar ---------- */
  function lagkort(S, ar) {
    return `<div class="lagen">${[0, 1].map(l => `<div class="lagkort" style="--l:${LAG[l].farg}"><h2>${lagNamn(l)}</h2>${iLag(S, l).map(p => `<div data-p="${p.id}" class="lagsp${p.borta ? " borta" : ""}${p.id === id ? " jag" : ""}">${Bild.gubbe(LAG[l].farg)}<b>${esc(p.namn)}</b><small>&nbsp;</small></div>`).join("")}</div>`).join(ar || "")}</div>`;
  }
  function vyn(S) {
    const J = S.strid, mitt = S.lag[id];
    satt("strid" + J.omgang, `<div class="stridfull"><div class="ram" id="ram"></div>
      <div class="tavlan"><div class="lp" style="--l:${LAG[0].farg}"><small>${H.tv ? iLag(S, 0).map(p => esc(p.namn)).join(" · ") : ""}</small><b id="p0">0</b></div>
      <div class="mittid"><div class="sekunder" id="sek"></div><small id="malet">först till ${J.mal}</small></div>
      <div class="lp" style="--l:${LAG[1].farg}"><b id="p1">0</b><small>${H.tv ? iLag(S, 1).map(p => esc(p.namn)).join(" · ") : ""}</small></div></div>
      <div class="feed" id="feed"></div>
      ${H.tv ? "" : `<div class="mitt" style="--l:${LAG[mitt].farg}"><div class="vapenruta" id="mittvapen"></div><div class="livrad"><i id="mittliv"></i></div><div id="extra"></div></div><div id="bonusnamn"></div><canvas id="karta" ${nara ? "" : "hidden"}></canvas><button id="zoom" aria-label="Byt mellan nära och hela banan"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500" stroke="currentColor" stroke-width="2.500" fill="none"/><path d="M15.500 15.500L21 21M7.500 10.500h6" stroke="currentColor" stroke-width="2.500" stroke-linecap="round"/></svg></button>
        <div class="spakzon" id="ga"><div class="bas"><i class="knopp"></i><span>Spring</span></div></div>
        <div class="spakzon hoger" id="skjut" style="--l:${LAG[mitt].farg}"><div class="bas"><i class="knopp"></i><span>Skjut</span></div></div>
        <button id="rulla" aria-label="Rulla undan"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M31 21a11 11 0 11-4-9.500" stroke="#1b1440" stroke-width="4.500" fill="none" stroke-linecap="round"/><path d="M30 4v10H20z" fill="#1b1440"/></svg><small>Rulla</small></button>
        <div class="uteruta" id="uteruta" hidden></div>`}</div>
      <div class="jaktstart vs" id="stridstart">${lagkort(S, '<em class="mot">mot</em>')}<div class="nedrakning snabb"><b>3</b><b>2</b><b>1</b></div></div>`, () => {
      forraPoang = [0, 0]; visat = "-1";
      match = starta(app.querySelector("#ram"), S);
      if (!H.tv) { kontroller(); knapp("#zoom", () => match.zoom()); }
      klocka(J); H.guld = false; const har = H.tv || !S.tv; if (har) { ljud("svep"); [0, 950, 1900].forEach(t => senare(Math.max(0, J.nedrakning - 2950) + t, () => ljud("rakna"))); }
      senare(Math.max(0, J.nedrakning), () => { const e = app.querySelector("#stridstart"); if (e) e.classList.add("bort"); if (har) ljud("ga"); });
    });
    if (J.guld && !H.guld) { H.guld = true; klocka(J); app.querySelector("#malet").textContent = "nästa poäng vinner!"; H.effekt('<div class="plus guld">Sista poängen!</div>', 1400); if (H.tv || !S.tv) ljud("guld", { stor: true }); }
    if (match) match.bonusar(J.kraft);
    [0, 1].forEach(l => { const e = app.querySelector("#p" + l); e.textContent = J.poang[l]; if (J.poang[l] > forraPoang[l]) { e.classList.remove("hoppa-till"); void e.offsetWidth; e.classList.add("hoppa-till"); } });
    forraPoang = J.poang.slice();
    if (!H.tv) {
      const u = app.querySelector("#uteruta"), ute = !!J.ute[id];
      if (ute && u.hidden) { u.hidden = false; const slut = Date.now() + K.ute; upprepa(200, () => { const s = Math.ceil((slut - Date.now()) / 1000); if (s > 0) u.innerHTML = `<h2>Utslagen!</h2><p>Tillbaka om ${s}</p>`; }); }
      if (!ute) u.hidden = true;
    }
  }
  let klockan = null;
  function klocka(J) {
    if (klockan) clearInterval(klockan);
    const slut = Date.now() + J.kvar; let forra = null;
    const tick = () => {
      const e = app.querySelector("#sek"); if (!e) return;
      const s = Math.max(0, Math.min(120, Math.ceil((slut - Date.now()) / 1000)));
      if (s === forra) return;
      forra = s; e.textContent = s; e.classList.toggle("bratt", s <= 10);
      if (s <= 10 && s && (H.tv || !H.S().tv)) ljud("sista");
    };
    tick(); klockan = setInterval(tick, 200); vidStad(() => clearInterval(klockan));
  }
  return {
    vy: vyn, lagkort, LAG, lagNamn, iLag, ikon, enkel, arEnkel: las,
    handelse: e => { if (match) match.handelse(e); }
  };
};
