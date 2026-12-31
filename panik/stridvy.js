/* Laserstriden: banan, effekterna och kontrollerna. Samma bana ritas på TV:n eller, utan TV, på varje telefon. */
"use strict";
window.StridVy = function (H, V) {
  const { app, id, esc, satt, knapp, pip, vibrera, send, vidStad } = H, { spelare, senare, upprepa } = V;
  const K = window.Strid, LAG = K.lag, Bild = window.Bild;
  const BLASTER = `<svg viewBox="0 0 40 20" aria-hidden="true"><rect x="16" y="5" width="20" height="8" rx="3" fill="#f4f1ff"/><rect x="33" y="3.500" width="5" height="11" rx="2" fill="#ffc53d"/><rect x="18" y="12" width="6" height="7" rx="2" fill="#8d82c4"/><rect x="20" y="7" width="9" height="3" rx="1.500" fill="var(--l)"/></svg>`;
  const KRAFT = {
    trippel: ["Trippelskott", "#ffc53d", '<path d="M8 20h24M8 20l22-9M8 20l22 9" stroke="#1b1440" stroke-width="4" stroke-linecap="round"/>'],
    skold: ["Sköld", "#4cc9f0", '<path d="M20 7l11 4v9q0 9-11 13Q9 29 9 20v-9z" fill="#1b1440"/>'],
    fart: ["Turbofart", "#3ddc97", '<path d="M23 6L10 22h8l-2 12 14-17h-8z" fill="#1b1440"/>'],
    hjarta: ["Fullt liv", "#ff8fab", '<path d="M20 32Q7 23 7 15q0-7 6.500-7 4.500 0 6.500 5 2-5 6.500-5Q33 8 33 15q0 8-13 17z" fill="#1b1440"/>']
  };
  const KNOPPAR = Object.keys(KRAFT).reduce((o, k) => { o[k] = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="${KRAFT[k][1]}" stroke="#fff" stroke-width="2"/>${KRAFT[k][2]}</svg>`; return o; }, {});
  const lagNamn = l => `Lag ${LAG[l].namn}`;
  const iLag = (S, l) => S.spelare.filter(p => S.lag && S.lag[p.id] === l);
  let bana = null, forraPoang = [0, 0], forraHp = null;

  /* ---------- Banan ---------- */
  function bygg(ram, S, vyB, vyH, k) {
    const J = S.strid, vagg = K.banor[J.karta], tv = H.tv, fig = {}, kraft = {}, skott = {}, max = tv ? 170 : 60;
    const q = tv ? 1 : Math.min(2, window.devicePixelRatio || 1), qd = tv ? 1 : Math.min(1.5, q);
    ram.style.width = vyB + "px"; ram.style.height = vyH + "px";
    const varld = document.createElement("div"); varld.className = "varld"; varld.style.width = K.B * k + "px"; varld.style.height = K.H * k + "px";
    const duk = z => { const c = document.createElement("canvas"); c.width = K.B * k * z; c.height = K.H * k * z; varld.appendChild(c); const x = c.getContext("2d"); x.scale(k * z, k * z); return x; };
    const golv = duk(q), luft = duk(qd);
    ram.appendChild(varld);
    const rund = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fill(); };
    function murar() {
      for (const [x, y, w, h] of vagg) {
        golv.fillStyle = "#120c30"; rund(golv, x, y + 1.6, w, h, 1.6);
        golv.fillStyle = "#5a4aa8"; rund(golv, x, y, w, h, 1.6);
        golv.fillStyle = "#8472de"; rund(golv, x, y - 1.4, w, h, 1.6);
        golv.fillStyle = "#a597f2"; rund(golv, x + 1, y - 0.5, w - 2, 1.1, 0.5);
      }
    }
    (function ritaGolv() {
      const g = golv.createLinearGradient(0, 0, K.B, 0);
      g.addColorStop(0, "#5c3b2c"); g.addColorStop(0.24, "#2c2160"); g.addColorStop(0.76, "#2c2160"); g.addColorStop(1, "#1d4a72");
      golv.fillStyle = g; golv.fillRect(0, 0, K.B, K.H);
      golv.strokeStyle = "#ffffff0d"; golv.lineWidth = 0.3; golv.beginPath();
      for (let x = 10; x < K.B; x += 10) { golv.moveTo(x, 0); golv.lineTo(x, K.H); }
      for (let y = 10; y < K.H; y += 10) { golv.moveTo(0, y); golv.lineTo(K.B, y); }
      golv.stroke();
      [[0, 0], [1, K.B - 18]].forEach(([l, x]) => { golv.globalAlpha = 0.16; golv.fillStyle = LAG[l].farg; golv.fillRect(x, 0, 18, K.H); golv.globalAlpha = 1; });
      golv.strokeStyle = "#ffffff1c"; golv.lineWidth = 0.6; golv.beginPath(); golv.arc(K.B / 2, K.H / 2, 17, 0, 7); golv.stroke();
      murar();
    })();
    // Träffar lämnar färgfläckar på golvet, så att banan berättar vad som har hänt.
    function flack(x, y, farg, stor) {
      golv.fillStyle = farg; golv.globalAlpha = 0.4;
      for (let i = 0; i < (stor ? 11 : 4); i++) { const a = Math.random() * 7, d = Math.random() * (stor ? 8 : 3); golv.beginPath(); golv.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, (stor ? 2.6 : 1.1) * Math.random() + 0.5, 0, 7); golv.fill(); }
      golv.globalAlpha = 1; murar();
    }
    let smulor = [], ringar = [], senast = performance.now(), igang = true, kx = 0, ky = 0;
    function gnistor(x, y, farg, n, fart) {
      for (let i = 0; i < (tv ? n : Math.ceil(n / 2)) && smulor.length < max; i++) { const a = Math.random() * 7, v = fart * (0.3 + Math.random()); smulor.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, s: 0.5 + Math.random() * 1.1, farg }); }
    }
    const nya = (pid, klass, html) => { const e = fig[pid] && fig[pid].e; if (!e) return; const d = document.createElement("em"); d.className = klass; d.innerHTML = html; e.appendChild(d); setTimeout(() => d.remove(), 1100); };
    function rita() {
      if (!igang) return;
      const nu = performance.now(), dt = Math.min(0.1, (nu - senast) / 1000); senast = nu;
      const mjuk = 1 - Math.exp(-dt * (H.vard ? 25 : 12));
      for (const [pid, x, y, f, hp, a] of H.pos() || []) {
        let g = fig[pid];
        const l = S.lag[pid] || 0;
        if (!g) {
          const e = document.createElement("div"); e.className = "skytt" + (pid === id ? " jag" : ""); e.style.setProperty("--l", LAG[l].farg);
          e.style.width = e.style.height = 11 * k + "px";
          e.innerHTML = `<div class="kropp">${Bild.gubbe(LAG[l].farg)}<i class="bubbla"></i></div><div class="vapen">${BLASTER}</div><span>${esc(spelare(S, pid).namn)}</span><div class="liven">${"<i></i>".repeat(J.maxhp[pid] || 4)}</div>`;
          varld.appendChild(e); g = fig[pid] = { e, x, y, f: -1, hp: -1, a: -1, v: e.querySelector(".vapen"), liv: e.querySelectorAll(".liven i") };
        }
        const hopp = Math.hypot(x - g.x, y - g.y) > 30;
        let mx = x, my = y;
        if (pid === id && !H.vard && !(f & 1)) { mx += spak.x * 3.5; my += spak.y * 3.5; }
        g.x += (mx - g.x) * (hopp ? 1 : mjuk); g.y += (my - g.y) * (hopp ? 1 : mjuk);
        g.e.style.transform = `translate(${(g.x - 5.5) * k}px,${(g.y - 5.5) * k}px)`;
        const ner = g.y < 15; if (g.ner !== ner) { g.ner = ner; g.e.classList.toggle("ner", ner); }
        if (g.a !== a) { g.a = a; g.v.style.transform = `rotate(${a * 5.625}deg)${a > 16 && a < 48 ? " scaleY(-1)" : ""}`; }
        if (g.f !== f) { g.f = f; [["utslagen", 1], ["skold", 2], ["fart", 4], ["trippel", 8], ["het", 16]].forEach(([n, b]) => g.e.classList.toggle(n, !!(f & b))); }
        if (g.hp !== hp) { g.hp = hp; g.liv.forEach((e, i) => e.classList.toggle("tom", i >= hp)); if (pid === id && !S.tv) visaLiv(hp, J.maxhp[id]); }
        if ((f & 4) && !(f & 1) && Math.random() < dt * 25) gnistor(g.x, g.y + 3, "#3ddc97", 1, 6);
      }
      if (vyB < K.B * k - 1) {
        const m = fig[id] || { x: K.B / 2, y: K.H / 2 };
        const tx = Math.max(vyB - K.B * k, Math.min(0, vyB / 2 - m.x * k)), ty = Math.max(vyH - K.H * k, Math.min(0, vyH / 2 - m.y * k));
        const km = 1 - Math.exp(-dt * 7); kx += (tx - kx) * km; ky += (ty - ky) * km;
        varld.style.transform = `translate(${kx}px,${ky}px)`;
      }
      luft.clearRect(0, 0, K.B, K.H);
      for (const n in skott) {
        const s = skott[n]; s.x += s.vx * dt; s.y += s.vy * dt; s.l -= K.skottfart * dt;
        const mur = vagg.some(v => s.x > v[0] && s.x < v[0] + v[2] && s.y > v[1] - 1 && s.y < v[1] + v[3]);
        if (mur || s.l < 0 || s.x < 0 || s.x > K.B || s.y < 0 || s.y > K.H) { delete skott[n]; if (s.l >= 0) gnistor(s.x, s.y, LAG[s.lag].farg, 5, 14); continue; }
        const f = LAG[s.lag].farg;
        luft.lineCap = "round"; luft.strokeStyle = f;
        luft.globalAlpha = 0.28; luft.lineWidth = 2.8; luft.beginPath(); luft.moveTo(s.x - s.vx * 0.075, s.y - s.vy * 0.075); luft.lineTo(s.x, s.y); luft.stroke();
        luft.globalAlpha = 1; luft.lineWidth = 1.5; luft.beginPath(); luft.moveTo(s.x - s.vx * 0.05, s.y - s.vy * 0.05); luft.lineTo(s.x, s.y); luft.stroke();
        luft.strokeStyle = "#fff"; luft.lineWidth = 0.6; luft.beginPath(); luft.moveTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03); luft.lineTo(s.x, s.y); luft.stroke();
      }
      smulor = smulor.filter(p => (p.l -= dt * 1.7) > 0);
      for (const p of smulor) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 2.5; p.vy *= 1 - dt * 2.5; luft.globalAlpha = p.l; luft.fillStyle = p.farg; luft.beginPath(); luft.arc(p.x, p.y, p.s, 0, 7); luft.fill(); }
      ringar = ringar.filter(r => (r.l -= dt * 2) > 0);
      for (const r of ringar) { luft.globalAlpha = r.l; luft.strokeStyle = r.farg; luft.lineWidth = 2.2 * r.l; luft.beginPath(); luft.arc(r.x, r.y, 3 + (1 - r.l) * r.r, 0, 7); luft.stroke(); }
      luft.globalAlpha = 1;
      requestAnimationFrame(rita);
    }
    requestAnimationFrame(rita);
    vidStad(() => { igang = false; bana = null; });
    let sistaPip = 0;
    return {
      handelse(e) {
        const t = performance.now();
        if (e[0] === "s") {
          skott[e[1]] = { x: e[2], y: e[3], vx: e[4], vy: e[5], lag: e[6], l: 88 };
          gnistor(e[2], e[3], "#fff6c9", 2, 12);
          if (t - sistaPip > 70) { sistaPip = t; pip(e[6] ? 760 : 620, 0.05, "square"); }
        } else if (e[0] === "t") {
          delete skott[e[1]];
          gnistor(e[2], e[3], e[5] ? "#ffffff" : LAG[e[4]].farg, 9, 22);
          if (!e[5]) flack(e[2], e[3], LAG[e[4]].farg, false);
          pip(e[5] ? 1500 : 210, 0.07, "sawtooth");
        } else if (e[0] === "u") {
          const l = S.lag[e[2]] || 0;
          gnistor(e[3], e[4], LAG[l].farg, 34, 42); gnistor(e[3], e[4], "#ffe27a", 14, 28);
          ringar.push({ x: e[3], y: e[4], l: 1, r: 26, farg: LAG[l].farg }, { x: e[3], y: e[4], l: 0.8, r: 14, farg: "#fff" });
          flack(e[3], e[4], LAG[l].farg, true);
          nya(e[2], "plusett", e[5] >= 3 ? `${e[5]} i rad!` : "+1");
          pip(80, 0.5, "sawtooth"); pip(1040, 0.18);
          if (tv || e[1] === id) H.skaka();
          const feed = app.querySelector("#feed");
          if (feed) {
            const d = document.createElement("div");
            d.innerHTML = `<b style="color:${LAG[l].farg}">${esc(spelare(S, e[2]).namn)}</b> slog ut <b style="color:${LAG[1 - l].farg}">${esc(spelare(S, e[1]).namn)}</b>`;
            feed.appendChild(d); while (feed.children.length > 3) feed.firstChild.remove(); setTimeout(() => d.remove(), 3500);
          }
        } else if (e[0] === "b") { nya(e[1], "plusett liten", KRAFT[e[2]][0]); pip(880, 0.1); pip(1320, 0.2); }
        else if (e[0] === "h") { const g = fig[e[1]]; if (g) ringar.push({ x: S.lag[e[1]] ? K.B - 9 : 9, y: g.y, l: 0.7, r: 9, farg: "#fff" }); }
      },
      kraft(lista) {
        const kvar = lista.map(p => p[3]);
        Object.keys(kraft).forEach(n => { if (!kvar.includes(+n)) { const e = kraft[n]; delete kraft[n]; e.classList.add("tagen"); setTimeout(() => e.remove(), 350); } });
        lista.forEach(p => { if (!kraft[p[3]]) { const e = document.createElement("div"); e.className = "kristall"; e.innerHTML = `<i>${KNOPPAR[p[2]]}</i>`; e.style.width = e.style.height = 9 * k + "px"; e.style.transform = `translate(${(p[0] - 4.5) * k}px,${(p[1] - 4.5) * k}px)`; varld.appendChild(e); kraft[p[3]] = e; } });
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
      bas.style.transform = `translate(${cx - r.left}px,${cy - r.top}px)`; bas.classList.add("pa"); knopp.style.transform = ""; andrad(true, 0, 0, true);
    };
    zon.onpointermove = e => {
      if (e.pointerId !== p) return;
      const dx = e.clientX - cx, dy = e.clientY - cy, l = Math.hypot(dx, dy), m = Math.min(l, 40);
      knopp.style.transform = l ? `translate(${dx / l * m}px,${dy / l * m}px)` : "";
      andrad(true, l < 13 ? 0 : dx / l, l < 13 ? 0 : dy / l, false);
    };
    zon.onpointerup = zon.onpointercancel = e => { if (e.pointerId !== p) return; p = null; bas.classList.remove("pa"); knopp.style.transform = ""; andrad(false, 0, 0, true); };
  }
  function kontroller(S) {
    Object.assign(spak, { x: 0, y: 0, s: 0, a: -1 });
    const min = S.spelare.length > 4 ? 200 : 125;
    let sista = "0,0,0,-1", sant = 0, nere = false;
    const skicka = genast => {
      const nyckel = [spak.x.toFixed(2), spak.y.toFixed(2), spak.s, spak.a].join(), t = performance.now(), aktiv = spak.s || spak.x || spak.y;
      if (nyckel === sista ? !(aktiv && t - sant > 900) : !genast && t - sant < min) return;
      sant = t; sista = nyckel; send({ t: "spak", x: +spak.x.toFixed(2), y: +spak.y.toFixed(2), s: spak.s, a: spak.a }, true);
    };
    upprepa(50, () => skicka(false));
    pinne(app.querySelector("#ga"), (pa, x, y, genast) => {
      if (!x && !y) spak.x = spak.y = 0; else { const a = Math.round(Math.atan2(y, x) / (Math.PI / 8)) * (Math.PI / 8); spak.x = Math.cos(a); spak.y = Math.sin(a); }
      if (genast) skicka(true);
    });
    pinne(app.querySelector("#skjut"), (pa, x, y, genast) => {
      spak.s = pa ? 1 : 0;
      spak.a = !pa || (!x && !y) ? -1 : (Math.round(Math.atan2(y, x) / (Math.PI * 2) * 32) + 32) % 32;
      if (genast) skicka(true);
      if (pa && !nere) vibrera(15);
      nere = pa;
    });
    vidStad(() => Object.assign(spak, { x: 0, y: 0, s: 0, a: -1 }));
  }
  function visaLiv(hp, max) {
    const e = app.querySelector("#mittliv"); if (!e) return;
    e.innerHTML = Array.from({ length: max || 4 }, (_, i) => `<i class="${i < hp ? "" : "tom"}">♥</i>`).join("");
    if (forraHp !== null && hp < forraHp) { vibrera(hp <= 0 ? [200, 60, 200] : 70); H.effekt('<div class="slag"></div>', 400); }
    forraHp = hp;
  }

  /* ---------- Skärmar ---------- */
  function lagkort(S, ar) {
    return `<div class="lagen">${[0, 1].map(l => `<div class="lagkort" style="--l:${LAG[l].farg}"><h2>${lagNamn(l)}</h2>${iLag(S, l).map(p => `<div data-p="${p.id}" class="lagsp${p.borta ? " borta" : ""}${p.id === id ? " jag" : ""}">${Bild.gubbe(LAG[l].farg)}<b>${esc(p.namn)}</b><small>&nbsp;</small></div>`).join("")}</div>`).join(ar || "")}</div>`;
  }
  function vy(S) {
    const J = S.strid, mitt = S.lag[id], visaBana = H.tv || !S.tv;
    const tavla = `<div class="tavlan"><div class="lp" style="--l:${LAG[0].farg}"><small>${H.tv ? iLag(S, 0).map(p => esc(p.namn)).join(" · ") : "Orange"}</small><b id="p0">0</b></div>
      <div class="mittid"><div class="sekunder" id="sek"></div><small id="malet">först till ${J.mal}</small></div>
      <div class="lp" style="--l:${LAG[1].farg}"><b id="p1">0</b><small>${H.tv ? iLag(S, 1).map(p => esc(p.namn)).join(" · ") : "Blå"}</small></div></div>`;
    satt("strid" + J.omgang, `${tavla}${visaBana ? '<div class="stridram" id="ram"><div class="feed" id="feed"></div></div>' : ""}
      ${H.tv ? "" : `<div class="mittlag" style="--l:${LAG[mitt].farg}">${visaBana ? "" : Bild.gubbe(LAG[mitt].farg)}<div><b>${lagNamn(mitt)}</b><span id="mittliv"></span></div></div>
        <div class="dubbel" id="dubbel" style="--l:${LAG[mitt].farg}"><div class="zon" id="ga"><span>Spring</span><div class="bas"><i class="knopp"></i></div></div>
        <div class="zon skjutzon" id="skjut"><span>Håll för att skjuta<br>Dra för att sikta</span><div class="bas"><i class="knopp"></i></div></div><div class="uteruta" id="uteruta" hidden></div></div>`}
      <div class="jaktstart vs" id="stridstart">${lagkort(S, '<em class="mot">mot</em>')}<div class="nedrakning sen"><b>3</b><b>2</b><b>1</b></div></div>`, () => {
      forraPoang = [0, 0]; forraHp = null;
      if (visaBana) {
        const ram = app.querySelector("#ram");
        if (H.tv) { const k = Math.min(innerHeight * 0.8 / K.H, innerWidth * 0.94 / K.B); bana = bygg(ram, S, K.B * k, K.H * k, k); }
        else { const b = app.clientWidth - 28, h = Math.min(innerHeight * 0.42, b * 0.85), k = Math.max(b / 96, h / K.H); bana = bygg(ram, S, b, h, k); }
      }
      if (!H.tv) { kontroller(S); visaLiv(J.hp[id], J.maxhp[id]); }
      klocka(J); H.guld = false;
      pip(200, .4, "sawtooth"); pip(400, .5);
      senare(Math.max(0, J.nedrakning), () => { const e = app.querySelector("#stridstart"); if (e) e.classList.add("bort"); pip(1200, .35); });
    });
    if (J.guld && !H.guld) { H.guld = true; klocka(J); app.querySelector("#malet").textContent = "nästa poäng vinner!"; H.effekt('<div class="plus guld">Sista poängen!</div>', 1400); pip(1400, .5); }
    if (bana) bana.kraft(J.kraft);
    [0, 1].forEach(l => {
      const e = app.querySelector("#p" + l); e.textContent = J.poang[l];
      if (J.poang[l] > forraPoang[l]) { e.classList.remove("hoppa-till"); void e.offsetWidth; e.classList.add("hoppa-till"); if (!H.tv && S.tv && l === mitt) pip(990, .12); }
    });
    forraPoang = J.poang.slice();
    if (!H.tv) {
      if (S.tv) visaLiv(J.hp[id], J.maxhp[id]);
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
      const s = Math.max(0, Math.min(100, Math.ceil((slut - Date.now()) / 1000)));
      if (s === forra) return;
      forra = s; e.textContent = s; e.classList.toggle("bratt", s <= 10);
      if (s <= 10 && s && H.tv) pip(660, .07, "square");
    };
    tick(); klockan = setInterval(tick, 200); vidStad(() => clearInterval(klockan));
  }
  return {
    vy, lagkort, LAG, lagNamn, iLag,
    handelse: e => { if (bana) bana.handelse(e); }
  };
};
