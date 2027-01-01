/* Sista på ön: det som syns och styrs. En svävande ö av sexkantiga plattor som rasar en efter en. */
"use strict";
window.OnVy = function (H, V) {
  const { app, id, esc, satt, ljud, vibrera, send, vidStad } = H, { spelare, senare, upprepa } = V, K = window.On, TAU = Math.PI * 2, Bild = window.Bild;
  const s = 'stroke="#1b1440" stroke-linecap="round" stroke-linejoin="round" fill="none"', FORM = {
    jatte: `<path d="M20 8v24M11 17l9-9 9 9M11 23l9 9 9-9" ${s} stroke-width="4"/>`,
    super: `<path d="M11 20v-5q0-3 3-3t3 3v-2q0-3 3-3t3 3v2q0-3 3-3t3 3v9q0 9-9 9-10 0-10-10l-2-4q-1-3 2-3t4 4z" fill="#1b1440"/>`,
    vag: `<circle cx="20" cy="20" r="4" fill="#1b1440"/><path d="M12 12q-4 8 0 16M28 12q4 8 0 16M7 9q-6 11 0 22M33 9q6 11 0 22" ${s} stroke-width="3"/>`,
    jet: `<path d="M20 7q7 5 6 15l3 5h-6q-3 8-3 8t-3-8h-6l3-5Q13 12 20 7z" fill="#1b1440"/><circle cx="20" cy="17" r="3" fill="#7df9ff"/>`
  };
  const ikon = t => `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18.500" fill="${K.bonus[t].farg}" stroke="#ffffff" stroke-width="2.500"/>${FORM[t]}</svg>`;
  let match = null, klockslag = 0;
  const spak = { x: 0, y: 0 };

  // TV:n visar hela ön. I telefonen följer kameran den egna figuren, så att gubbarna inte blir för små på den stora ön.
  function ram_(f, r, blick) {
    const hel = Math.max(24, r + 9), g = f[id];
    if (!blick || !g || g.f & 2) return { x: 0, y: 0, z: hel };
    const z = Math.min(hel, 46), fri = Math.max(0, hel - z + 3), d = Math.hypot(g.x, g.y) || 1, k = Math.min(1, fri / d);
    return { x: g.x * k, y: g.y * k, z };
  }

  /* ---------- 3D ---------- */
  function scen3(ram, q) {
    const C = window.Scen3D.bygg(ram, { svag: q.svag, skuggyta: K.R + 14 }), { T, scen, kam, farg, ihop, eget, O, F, M, D } = C, fig = {}, n = K.plattor.length, S = K.S;
    C.himmel.color.set("#ffe3f1"); C.himmel.groundColor.set("#7a4bb5"); C.himmel.intensity = 1.75; C.sol.color.set("#ffe2b0"); C.sol.intensity = 2.9; C.sol.position.set(-58, 78, 40);
    // Tre lager per platta: gräs, jord och en klippa som smalnar av nedåt.
    const vrid = Math.PI / 6 * 0, gras = C.hop(eget(ihop([{ geo: new T.CylinderGeometry(S * .985, S * .985, 1.7, 6), m: M(0, -.85, 0, 1, 1, 1, 0, vrid), f: [1, 1, 1] }, { geo: new T.CylinderGeometry(S * .8, S * .97, .5, 6), m: M(0, .2, 0, 1, 1, 1, 0, vrid), f: [1.12, 1.12, 1.05] }])), eget(new T.MeshLambertMaterial({ vertexColors: true })), n);
    const jord = C.hop(eget(new T.CylinderGeometry(S * .97, S * .86, 5, 6).translate(0, -4.2, 0)), eget(new T.MeshLambertMaterial()), n), klippa = C.hop(eget(new T.CylinderGeometry(S * .86, S * .12, 1, 6).translate(0, -.5, 0)), eget(new T.MeshLambertMaterial({ flatShading: true })), n);
    [gras, jord, klippa].forEach(m => { m.receiveShadow = true; m.castShadow = m !== gras; });
    const djup = [], ton = K.plattor.map((p, i) => { const r = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1; djup[i] = 7 + Math.pow(1 - p.d / (K.R + 8), 1.25) * 44 + r * 9; return r; });
    const GRON = ["#5fd068", "#7be07a", "#4dbd6a", "#8be88a"].map(c => new T.Color(c)), JORD = ["#a5654a", "#8d5140", "#b97a55"].map(c => new T.Color(c)), KLIPP = ["#7a5aa6", "#6a4c98", "#8d6cba"].map(c => new T.Color(c)), ROD = new T.Color("#ff5a3c");
    // Blommor och svampar på en del av plattorna
    const deko = []; K.plattor.forEach((p, i) => { for (let j = 0; j < 3; j++) { const r = Math.abs(Math.sin((i * 7 + j) * 78.233) * 12543.123) % 1; if (r < .42) deko.push({ i, x: Math.cos(r * 40) * S * .58, z: Math.sin(r * 40) * S * .58, s: .7 + r, t: j % 2 }); } });
    const blom = C.hop(eget(ihop([{ geo: new T.CylinderGeometry(.09, .12, 1, 5), m: M(0, .5, 0), f: farg("#3f9e58") }, { geo: new T.SphereGeometry(.42, 7, 5), m: M(0, 1.1, 0, 1, .7, 1), f: [1, 1, 1] }])), eget(new T.MeshLambertMaterial({ vertexColors: true })), deko.length), BLOM = ["#ff7ab8", "#fff3b0", "#c9a6ff", "#ffffff"].map(c => new T.Color(c));
    // Moln, små öar och ett hav av ljus långt där nere
    const moln = C.hop(eget(new T.SphereGeometry(1, 12, 8)), eget(new T.MeshLambertMaterial({ emissive: "#ff9ec4", emissiveIntensity: .32, transparent: true, opacity: .93 })), q.svag ? 26 : 60), mo = Array.from({ length: q.svag ? 26 : 60 }, (_, i) => { const g = Math.floor(i / 5), a = g * 2.4, r = K.R + (g * 37) % 78; return { x: Math.cos(a) * r + (i % 5 - 2) * 8, y: -62 - (g * 13) % 26, z: Math.sin(a) * r - 26 + ((i * 7) % 5) * 2, s: 7 + (i * 5) % 7, v: 1.2 + g % 3 * .7 }; });
    mo.forEach((m, i) => moln.setColorAt(i, F.set(["#ffe9f4", "#ffd3e6", "#e9dcff"][i % 3])));
    const holmar = [[-96, -22, -84, 9], [104, -38, -66, 12], [74, -8, -128, 8], [-128, -48, -34, 10]].map(([x, y, z, r], k) => { const m = new T.Mesh(eget(ihop([{ geo: new T.CylinderGeometry(r, r * .92, r * .25, 7), f: farg("#6fd879") }, { geo: new T.ConeGeometry(r * .92, r * 1.9, 7), m: M(0, -r * 1.07, 0, 1, 1, 1, Math.PI), f: farg("#8a63b0") }, { geo: new T.ConeGeometry(r * .3, r * .9, 6), m: M(r * .3, r * .7, -r * .1), f: farg("#3fae68") }, { geo: new T.ConeGeometry(r * .22, r * .7, 6), m: M(-r * .3, r * .55, r * .2), f: farg("#57c477") }])), D.lam); m.position.set(x, y, z); scen.add(m); return { m, y, k }; });
    const bonus = {}, bilder = {}; let tid = 0, lodd = new Float32Array(n), zoom = K.R + 8, mx = 0, my = 0, fro = null, klar = false, borta = 0;
    function bild(typ) { if (bilder[typ]) return bilder[typ]; const c = document.createElement("canvas"); c.width = c.height = 128; const t = eget(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; const i = new Image(); i.onload = () => { c.getContext("2d").drawImage(i, 0, 0, 128, 128); t.needsUpdate = true; }; i.src = "data:image/svg+xml," + encodeURIComponent(ikon(typ).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" ')); return bilder[typ] = t; }
    function plattor(sek, fr) {
      const ras = K.ras(fr); if (fr !== fro) { fro = fr; klar = false; lodd.fill(0); }
      let andrat = !klar, r = 0; borta = 0;
      for (let i = 0; i < n; i++) {
        const p = K.plattor[i], kvar = ras[i] - sek; if (kvar > 0) r = Math.max(r, p.d); else borta++;
        if (klar && kvar > 1.8) continue; if (klar && lodd[i] > 1) continue;
        andrat = true; let y = 0, rx = 0, rz = 0, dx = 0;
        const varn = kvar > 0 && kvar < 1.7 ? 1 - kvar / 1.7 : 0;
        if (varn) { dx = Math.sin(sek * 70 + i) * .28 * varn; y = -varn * .7; }
        if (kvar <= 0) { const f = -kvar; y = -.7 - f * f * 34; rx = f * (ton[i] - .5) * 2.4; rz = f * (.5 - ton[(i * 7) % n]) * 2.4; if (f > 2.6) { lodd[i] = 2; y = -900; } if (!lodd[i]) { lodd[i] = .5; if (klar) { C.gnistor(p.x, -1, p.y, "#a5654a", 7, 14, .7, 1.1); H.rasljud(p); } } }
        O.position.set(p.x + dx, y, p.y); O.rotation.set(rx, 0, rz); O.scale.set(1, 1, 1); O.updateMatrix(); gras.setMatrixAt(i, O.matrix); jord.setMatrixAt(i, O.matrix);
        F.copy(GRON[Math.floor(ton[i] * 4)]); if (varn || kvar <= 0) F.lerp(ROD, kvar <= 0 ? .75 : .25 + .6 * Math.abs(Math.sin(sek * 9)) * varn + .2 * varn); gras.setColorAt(i, F); jord.setColorAt(i, JORD[Math.floor(ton[i] * 3)]); klippa.setColorAt(i, KLIPP[Math.floor(ton[(i * 3) % n] * 3)]);
        O.translateY(-6.5); O.scale.set(1, djup[i], 1); O.updateMatrix(); klippa.setMatrixAt(i, O.matrix);
      }
      if (andrat) {
        deko.forEach((d, j) => { gras.getMatrixAt(d.i, O.matrix); O.matrix.multiply(new T.Matrix4().compose(new T.Vector3(d.x, .35, d.z), new T.Quaternion(), new T.Vector3(d.s, d.s, d.s))); blom.setMatrixAt(j, O.matrix); if (!klar) blom.setColorAt(j, BLOM[(d.i + j) % 4]); });
        [gras, jord, klippa, blom].forEach(m => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }); klar = true;
      }
      return r;
    }
    const LOOK = new T.Vector3(), POS = new T.Vector3();
    let ner = 0, bredd = 1;
    return {
      namn: "3d", C,
      storlek(t) { const hog = ram.clientHeight > ram.clientWidth; ner = H.tv ? .015 : hog ? .13 : .03; C.storlek(t, ner); bredd = ram.clientWidth / Math.max(1, ram.clientHeight); },
      rita(dt, f, sek, fr, lugn, blick) {
        tid += dt; const r = plattor(sek, fr), skugg = [], hog = bredd < 1;
        const B = ram_(f, r, blick); zoom += (B.z - zoom) * Math.min(1, dt * 1.6); mx += (B.x - mx) * Math.min(1, dt * 3.5); my += (B.y - my) * Math.min(1, dt * 3.5);
        // Kameran går närmare när ön krymper och gungar lite, så att det känns att ön svävar.
        const vf = kam.fov * Math.PI / 360, hf = Math.atan(Math.tan(vf) * bredd), a = (hog ? .98 : .8) + Math.sin(tid * .3) * .015, d = Math.max((zoom + 2) / Math.tan(hf), (zoom * Math.sin(a) + 9) / Math.tan(vf) * (hog ? 1 : 1.02)) + zoom * Math.cos(a) * .75, v = Math.sin(tid * .21) * .07 + (lugn ? Math.sin(tid * .5) * .25 : 0);
        POS.set(mx + Math.sin(v) * Math.cos(a) * d, Math.sin(a) * d, my + Math.cos(v) * Math.cos(a) * d); kam.position.copy(POS); kam.lookAt(LOOK.set(mx, 3, my));
        for (const pid in f) {
          const g = f[pid]; let o = fig[pid]; if (!o) o = fig[pid] = C.figur(g.farg, g.jag);
          const fart = Math.hypot(g.vx, g.vy); let y = 0, sk = window.Scen3D.SK * (o.sk = (o.sk || 1) + ((g.f & 16 ? 1.6 : 1) - (o.sk || 1)) * Math.min(1, dt * 8));
          if (g.f & 2) {
            g.fallt = (g.fallt || 0) + dt; const u = g.fallt; y = u < .16 ? 0 : -Math.pow(u - .16, 2) * 46; g.x += g.vx * dt * .55; g.y += g.vy * dt * .55;
            o.grupp.visible = u < 2.4; o.lut.rotation.set(u * 3.1, 0, u * 1.7); o.lut.position.y = Math.min(.6, u); C.stall(o, dt, { arm: { flax: 1 }, fart: 1.4 }); o.markring.visible = false;
            if (u > 1.55 && !g.puff) { g.puff = 1; C.gnistor(g.x, -62, g.y, "#ffe9f4", 16, 22, 1.3, 2.6, 30); C.ring(g.x, -58, g.y, "#ffd3e6", 12, .6); }
          } else {
            g.fallt = 0; g.puff = 0; o.grupp.visible = true; o.markring.visible = true; const dash = g.f & 4, slir = g.f & 8;
            o.lut.position.y = 0; o.lutar = (o.lutar || 0) + ((dash ? .42 : slir ? -.5 : Math.min(.16, fart / 260)) - (o.lutar || 0)) * Math.min(1, dt * 14); o.lut.rotation.set(o.lutar, 0, slir ? Math.sin(tid * 26) * .1 : g.yr > 80 ? Math.sin(tid * 7) * .07 : 0);
            if (g.f & 64) { y = 5.5 + Math.sin(tid * 8) * .5; if (Math.random() < dt * 60) C.gnistor(g.x, y + 1, g.y, Math.random() < .5 ? "#7df9ff" : "#ffc53d", 1, 5, -2, .9, 10); }
            C.stall(o, dt, { fart: dash ? 1.6 : slir ? .2 : fart / K.FART * 1.05, arm: { knuff: dash ? 1 : 0, flax: slir || g.f & 64 ? 1 : 0, jubel: g.vinner ? 1 : 0 } });
            if (dash && Math.random() < dt * 50) C.gnistor(g.x - g.vx * .03, 1, g.y - g.vy * .03, "#ffffff", 1, 6, .8, .8);
            if (g.vinner) { y = Math.abs(Math.sin(tid * 7)) * 4; if (Math.random() < dt * 26) C.gnistor(g.x, 26, g.y, ["#ffc53d", "#ff7ab8", "#4cc9f0", "#3ddc97"][Math.floor(Math.random() * 4)], 1, 16, 1.4, 1); }
            if (g.f & 32 && Math.random() < dt * 30) C.gnistor(g.x, 9, g.y, "#ff5470", 1, 8, 1, .7);
            skugg.push([g.x, .55, g.y, 4.4 * (o.sk || 1)]);
          }
          o.grupp.position.set(g.x, y + .45, g.y); o.grupp.rotation.y = Math.atan2(Math.cos(g.a), Math.sin(g.a)); o.grupp.scale.setScalar(sk); g.h = y + sk * 1.78;
        }
        for (const pid in fig) if (!f[pid]) { fig[pid].bort(); delete fig[pid]; }
        mo.forEach((m, i) => { m.x += m.v * dt; if (m.x > 150) m.x -= 300; O.position.set(m.x, m.y, m.z); O.rotation.set(0, 0, 0); O.scale.set(m.s * 1.5, m.s * .72, m.s); O.updateMatrix(); moln.setMatrixAt(i, O.matrix); }); moln.instanceMatrix.needsUpdate = true; if (tid < .3) moln.instanceColor.needsUpdate = true;
        holmar.forEach(h => { h.m.position.y = h.y + Math.sin(tid * .6 + h.k * 2) * 2; h.m.rotation.y += dt * .04; });
        for (const k in bonus) { const b = bonus[k]; b.t += dt; const u = Math.min(1, b.t * 3); b.b.position.y = 8 + Math.sin(tid * 3 + b.f) * 1 + (1 - u) * 26; b.b.scale.setScalar(8.6 * u); b.r.scale.setScalar(5 + Math.sin(tid * 4 + b.f) * .5); }
        C.rita(dt, skugg);
      },
      bonusar(l) {
        const kvar = l.map(p => p[3]); Object.keys(bonus).forEach(k => { if (!kvar.includes(+k)) { scen.remove(bonus[k].b, bonus[k].r); delete bonus[k]; } });
        l.forEach(p => { if (bonus[p[3]]) return; const b = new T.Sprite(eget(new T.SpriteMaterial({ map: bild(p[2]), depthTest: false }))), r = new T.Mesh(D.ring, eget(C.sken(K.bonus[p[2]].farg, .85))); b.renderOrder = 5; b.position.set(p[0], 8, p[1]); r.position.set(p[0], .7, p[1]); scen.add(b, r); bonus[p[3]] = { b, r, t: 0, f: p[3] }; });
      },
      traff(id, g) { if (fig[id]) fig[id].traff = 0; void g; }, skarm: C.skarm, bort() { C.bort(); }
    };
  }

  /* ---------- Enkel grafik ---------- */
  function scen2(ram) {
    const c = document.createElement("canvas"); c.className = "scen"; ram.insertBefore(c, ram.firstChild); const g = c.getContext("2d"), lista = {}; let W = 1, Ho = 1, k = 1, cy = 0, t = 1, tid = 0, bonus = [], eff = [], hog = false, zoom = K.R + 8, mx = 0, my = 0;
    const P = (x, y, h = 0) => [W / 2 + (x - mx) * k, cy + (y - my) * k * .82 - h * k * .62];
    const gn = (x, y, z, f, n, v) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; eff.push({ x, y: z, h: y, vx: Math.cos(a) * v * Math.random(), vy: Math.sin(a) * v * Math.random(), vh: 8 + Math.random() * v, l: 1, f }); } };
    return {
      namn: "2d", C: { gnistor: gn, ring() {}, boll() {}, skaka() {} }, traff() {}, bonusar(l) { bonus = l; }, skarm: (x, y, z) => { const p = P(x, z, y); return [p[0], p[1], true]; },
      storlek(d) { t = Math.min(d, 1.5); W = ram.clientWidth; Ho = ram.clientHeight; c.width = W * t; c.height = Ho * t; c.style.width = W + "px"; c.style.height = Ho + "px"; hog = Ho > W; cy = Ho * (H.tv ? .54 : hog ? .37 : .52); },
      rita(dt, f, sek, fr, lugn, blick) {
        let rr = 0; K.ras(fr).forEach((v, i) => { if (v > sek) rr = Math.max(rr, K.plattor[i].d); });
        const B = ram_(f, rr, blick); zoom += (B.z - zoom) * Math.min(1, dt * 1.6); mx += (B.x - mx) * Math.min(1, dt * 3.5); my += (B.y - my) * Math.min(1, dt * 3.5);
        k = Math.min(W / (2 * zoom - 4), Ho * (hog ? .5 : .78) / (2 * zoom - 16)); tid += dt; g.setTransform(t, 0, 0, t, 0, 0); g.clearRect(0, 0, W, Ho); const ras = K.ras(fr);
        const hex = (p, h, r) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6, q = P(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, h); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.closePath(); };
        // Först alla kanter, sedan alla ovansidor, så att ön blir en sammanhängande yta.
        [0, 1].forEach(lager => K.plattor.forEach((p, i) => { const kv = ras[i] - sek; if (kv < -1.4) return; const h = kv < 0 ? -kv * kv * 40 : 0; g.globalAlpha = kv < 0 ? Math.max(0, 1 + kv / 1.4) : 1; if (!lager) { g.fillStyle = "#7a4a5e"; hex(p, h - 6, K.S * .97); g.fill(); return; } g.fillStyle = kv < 1.7 && kv > 0 ? (Math.sin(sek * 18) > 0 ? "#ff7a4d" : "#ffb36b") : kv <= 0 ? "#ff7a4d" : i % 3 ? "#62d06c" : "#7be07a"; hex(p, h, K.S * .98); g.fill(); })); g.globalAlpha = 1;
        bonus.forEach(b => { const q = P(b[0], b[1], 5); g.fillStyle = K.bonus[b[2]].farg; g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.arc(q[0], q[1], 3.6 * k, 0, 7); g.fill(); g.stroke(); });
        Object.values(f).sort((a, b) => a.y - b.y).forEach(x => {
          if (x.f & 2) x.fallt = (x.fallt || 0) + dt; else x.fallt = 0; if (x.fallt > 1.3) return; const st = (x.f & 16 ? 1.6 : 1) * (1 - Math.min(1, x.fallt / 1.3)), h = -x.fallt * x.fallt * 30 + (x.f & 64 ? 5 : 0) + (x.vinner ? Math.abs(Math.sin(tid * 7)) * 4 : 0), q = P(x.x, x.y, h), r = 4.6 * k * st; x.h = h + 11 * st;
          g.fillStyle = "#0003"; g.beginPath(); g.ellipse(...P(x.x, x.y), r, r * .5, 0, 0, 7); g.fill();
          g.fillStyle = x.farg; g.beginPath(); g.roundRect ? g.roundRect(q[0] - r * .8, q[1] - r * .7, r * 1.6, r * 1.1, r * .4) : g.rect(q[0] - r * .8, q[1] - r * .7, r * 1.6, r * 1.1); g.fill(); g.fillStyle = "#f4f1ff"; g.beginPath(); g.arc(q[0], q[1] - r * 1.35, r, 0, 7); g.fill();
          g.fillStyle = "#1b1440"; g.beginPath(); g.ellipse(q[0] + Math.cos(x.a) * r * .3, q[1] - r * 1.35 + Math.sin(x.a) * r * .2, r * .68, r * .45, 0, 0, 7); g.fill(); g.fillStyle = x.farg; [-1, 1].forEach(s => { g.beginPath(); g.arc(q[0] + Math.cos(x.a) * r * .3 + s * r * .3, q[1] - r * 1.35 + Math.sin(x.a) * r * .2, r * .13, 0, 7); g.fill(); });
          if (x.jag) { g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.ellipse(...P(x.x, x.y), r * 1.3, r * .7, 0, 0, 7); g.stroke(); }
        });
        eff = eff.filter(e => (e.l -= dt * 1.6) > 0); eff.forEach(e => { e.vh -= 60 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.h += e.vh * dt; const q = P(e.x, e.y, e.h); g.globalAlpha = e.l; g.fillStyle = e.f; g.fillRect(q[0], q[1], k * 1.2, k * 1.2); }); g.globalAlpha = 1; void lista;
      }, bort() { c.remove(); }
    };
  }

  /* ---------- Matchen ---------- */
  function starta(ram, S) {
    const lager = document.createElement("div"); lager.className = "marken"; ram.appendChild(lager);
    const q = window.Scen3D.kvalitet(H.tv), J0 = S.on, f = {}, mark = {}, M = window.Mjuk(H); let R = null, igang = true, forra = performance.now(), runda = 0, sek = -3, efterslap = [];
    H.rasljud = p => { const nu = performance.now(); if (nu - (H.sistRas || 0) > 160) { H.sistRas = nu; if (H.tv || !H.S().tv) ljud("ras", { v: .7, pan: p.x / 80 }); } };
    const vakt = window.Scen3D.vakt(q, { sank(t, sk) { if (R.C.utanSkuggor && sk) R.C.utanSkuggor(); R.storlek(t); }, enkel() { byt(false); } });
    function byt(tre) { if (R) R.bort(); R = tre ? scen3(ram, q) : scen2(ram); R.storlek(q.tathet); R.bonusar(H.S().on ? H.S().on.kraft : []); if (tre) { const F = window.Scen3D; void F; } }
    byt(false);
    if (!(function () { try { return localStorage.getItem("pp-strid-enkel") === "1"; } catch (e) { return false; } })()) window.Scen3D.ladda().then(ok => { if (ok && igang) try { byt(true); } catch (e) { byt(false); } });
    const om = () => R.storlek(q.tathet); window.addEventListener("resize", om);
    function nyRunda(J) {
      runda = J.runda; M.nolla(); Object.keys(f).forEach(k => { delete f[k]; M.glom(k); });
      (J.lage || []).forEach(([pid, x, y]) => { f[pid] = { x, y, vx: 0, vy: 0, a: Math.atan2(-y, -x), ta: Math.atan2(-y, -x), f: 0, yr: 0, farg: spelare(H.S(), pid).farg, jag: pid === id, dash: 0, slir: 0, dx: 0, dy: 0, vila: 0 }; });
      Object.keys(mark).forEach(k => { mark[k].e.remove(); delete mark[k]; });
      (J.lage || []).forEach(([pid]) => { const e = document.createElement("div"); e.className = "marke" + (pid === id ? " jag" : ""); e.style.setProperty("--l", f[pid].farg); e.innerHTML = `<span>${esc(spelare(H.S(), pid).namn)}</span><small></small>`; lager.appendChild(e); mark[pid] = { e, s: e.querySelector("small"), yr: -1 }; });
    }
    nyRunda(J0);
    function bild() {
      if (!igang) return; requestAnimationFrame(bild);
      const nu = performance.now(), dt = Math.min(.1, (nu - forra) / 1000), J = H.S().on; forra = nu; if (!J) return;
      if (J.runda !== runda) nyRunda(J);
      sek = (nu - klockslag) / 1000; const pos = (H.pos() || []).filter(p => p[9] === runda), ny = M.ny(pos.length ? H.pos() : null, nu);
      for (const [pid, x, y, fl, a, yr, vx, vy, klocka] of pos) {
        const g = f[pid]; if (!g) continue; const egen = g.jag && !H.vard && !(fl & 2), ox = g.x, oy = g.y;
        g.yr = yr; g.ta = a / 64 * TAU;
        if (egen) {
          if (ny) M.jamfor(g, x, y, klocka); const [rx, ry] = M.ratta(dt);
          if (sek > 0 && J.fas === "spel") { K.kor(g, spak.x, spak.y, dt, nu, fl & 16); if (nu > g.dash && nu > g.slir && (spak.x || spak.y)) g.ta = Math.atan2(spak.y, spak.x); else if (nu < g.dash) g.ta = Math.atan2(g.dy, g.dx); else g.ta = g.a; }
          // Man går inte rakt igenom de andra i väntan på spelledaren.
          for (const k in f) if (k !== pid && !(f[k].f & 2)) { const o = f[k], ax = g.x - o.x, ay = g.y - o.y, d = Math.hypot(ax, ay) || 1, m = K.rad * 1.85; if (d < m) { g.x += ax / d * (m - d) * .5; g.y += ay / d * (m - d) * .5; } }
          g.x += rx; g.y += ry; M.minns(nu, g); g.f = (fl & ~12) | (nu < g.dash ? 4 : 0) | (nu < g.slir ? 8 : 0);
        } else if (fl & 2) { if (!(g.f & 2)) { g.vx = vx; g.vy = vy; g.x += (x - g.x) * .5; g.y += (y - g.y) * .5; if (g.jag) { M.nolla(); vibrera([200, 60, 300]); H.effekt('<div class="slag"></div>', 400); } } g.f = fl; }
        else {
          if (H.vard) { const m = 1 - Math.exp(-dt * 50); g.x += (x - g.x) * m; g.y += (y - g.y) * m; } else { if (ny) M.lagg(pid, x, y); const p = M.las(pid) || { x, y }; g.x = p.x; g.y = p.y; }
          if (dt > 0) { const m = Math.min(1, dt * 14); g.vx += ((g.x - ox) / dt - g.vx) * m; g.vy += ((g.y - oy) / dt - g.vy) * m; } g.f = fl;
        }
        g.a += Math.atan2(Math.sin(g.ta - g.a), Math.cos(g.ta - g.a)) * (1 - Math.exp(-dt * 20)); g.vinner = J.fas === "paus" && J.vann === pid;
      }
      R.rita(dt, f, sek, J.fro, J.fas === "paus", !H.tv && ram.clientWidth < 700); if (R.namn === "3d") vakt(dt);
      for (const pid in mark) {
        const g = f[pid], m = mark[pid]; if (g.f & 2) { if (!m.b) { m.b = 1; m.e.classList.add("ute"); } continue; } const p = R.skarm(g.x, g.h || 20, g.y); m.e.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`;
        if (m.yr !== g.yr) { m.yr = g.yr; m.s.textContent = g.yr ? g.yr + " %" : ""; m.s.style.color = g.yr > 110 ? "#ff5470" : g.yr > 55 ? "#ff9f43" : "#fff"; }
      }
      const kn = app.querySelector("#knuff"), j = f[id]; if (kn && j) kn.classList.toggle("vilar", nu < j.vila);
      void efterslap;
    }
    requestAnimationFrame(bild);
    vidStad(() => { igang = false; match = null; window.removeEventListener("resize", om); if (R) R.bort(); });
    const har = () => H.tv || !H.S().tv, siffra = (pid, t) => { const k = mark[pid]; if (!k) return; const d = document.createElement("em"); d.className = "plusett liten"; d.textContent = t; k.e.appendChild(d); setTimeout(() => d.remove(), 1100); };
    return {
      bonusar: l => R.bonusar(l),
      knuff() {
        const g = f[id], nu = performance.now(), J = H.S().on; if (!g || (g.f & 2) || sek < 0 || J.fas !== "spel" || nu < g.vila) return;
        const l = spak.x || spak.y, a = l ? Math.atan2(spak.y, spak.x) : g.a; g.vila = nu + K.knuff.vila; if (!H.vard) { g.dx = Math.cos(a); g.dy = Math.sin(a); g.dash = nu + K.knuff.tid; g.slir = 0; }
        send({ t: "knuff", x: +Math.cos(a).toFixed(2), y: +Math.sin(a).toFixed(2) }, true); ljud("rusa", { v: 1.3 }); vibrera(25);
      },
      handelse(e) {
        const g = f[e[1]], C = R.C, min = e[1] === id, mig = e[2] === id;
        if (e[0] === "d") { if (!min && har()) ljud("rusa", { v: .6 }); }
        else if (e[0] === "k" && g) {
          const stark = e[6] > 100; if (min && !H.vard) { g.vx = e[3]; g.vy = e[4]; g.slir = performance.now() + e[5]; g.dash = 0; }
          R.traff(e[1]); C.gnistor(e[7], 10, e[8], "#fff3b0", stark ? 22 : 12, stark ? 40 : 26, 1.1, 1); C.boll(e[7], 9, e[8], stark ? "#ff9f43" : "#ffffff", stark ? 9 : 6, .18); C.ring(e[7], 2, e[8], "#ffffff", stark ? 15 : 9, .35); C.skaka(stark ? .55 : .25);
          if (har() || min || mig) ljud(stark ? "storknuff" : "smock", { v: har() ? 1 : .7, stor: stark, pan: e[7] / 80 }); if (min) vibrera(stark ? [120, 40, 120] : 70); if (mig) vibrera(40);
        } else if (e[0] === "f" && g) { if (har() || min) ljud("fallvissla", { stor: true, pan: e[3] / 80 }); if (e[2]) siffra(e[2], "+1"); if (mig) { ljud("prick", { stor: true }); vibrera(60); } C.skaka(.2); }
        else if (e[0] === "b" && g) { siffra(e[1], K.bonus[e[2]].namn); C.ring(g.x, 1, g.y, K.bonus[e[2]].farg, 14, .5); C.gnistor(g.x, 8, g.y, K.bonus[e[2]].farg, 14, 20, 1.4); if (har() || min) ljud("bonus"); if (min) { vibrera(30); const b = app.querySelector("#bonusnamn"); if (b) { b.textContent = K.bonus[e[2]].namn + "!"; b.style.color = K.bonus[e[2]].farg; b.classList.remove("visa"); void b.offsetWidth; b.classList.add("visa"); } } }
        else if (e[0] === "v") { C.ring(e[2], 2, e[3], "#ffc53d", 42, .6); C.ring(e[2], 4, e[3], "#ffffff", 33, .45); C.boll(e[2], 4, e[3], "#ffc53d", 16, .3); C.skaka(.7); if (har()) { ljud("small", { stor: true }); H.damp(.5, 500); } }
        else if (e[0] === "w") { if (har()) { ljud("seger", { stor: true }); ljud("applad"); H.damp(.4, 2200); } if (min && !har()) ljud("seger"); }
      }
    };
  }

  /* ---------- Skärmen ---------- */
  function pinne(zon) {
    const bas = zon.querySelector(".bas"), knopp = zon.querySelector(".knopp"); let p = null, cx = 0, cy = 0, sant = 0, sista = "";
    const skicka = () => { const k = spak.x.toFixed(2) + "," + spak.y.toFixed(2), t = performance.now(), gar = spak.x || spak.y; if (k === sista ? !(gar && t - sant > 400) : (sista !== "0.00,0.00" && gar) && t - sant < H.takt()) return; sant = t; sista = k; send({ t: "spak", x: +spak.x.toFixed(2), y: +spak.y.toFixed(2), n: Math.round(t) }, true); };
    upprepa(16, skicka);
    zon.onpointerdown = e => { if (p !== null) return; e.preventDefault(); p = e.pointerId; try { zon.setPointerCapture(p); } catch (x) {} const r = zon.getBoundingClientRect(); cx = e.clientX; cy = e.clientY; bas.style.left = cx - r.left + "px"; bas.style.top = cy - r.top + "px"; bas.classList.add("pa"); knopp.style.transform = ""; };
    zon.onpointermove = e => { if (e.pointerId !== p) return; let dx = e.clientX - cx, dy = e.clientY - cy; const l = Math.hypot(dx, dy), m = Math.min(l, 40); knopp.style.transform = l ? `translate(${dx / l * m}px,${dy / l * m}px)` : ""; if (l > 58) { cx += dx / l * (l - 58); cy += dy / l * (l - 58); } if (l < 11) spak.x = spak.y = 0; else { const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 24)) * (Math.PI / 24); spak.x = Math.cos(a); spak.y = Math.sin(a); } };
    zon.onpointerup = zon.onpointercancel = e => { if (e.pointerId !== p) return; p = null; spak.x = spak.y = 0; bas.classList.remove("pa"); bas.style.left = bas.style.top = ""; knopp.style.transform = ""; skicka(); };
    vidStad(() => { spak.x = spak.y = 0; });
  }
  let sagt = "";
  function vy(S) {
    const J = S.on, ny = performance.now() + J.nedrakning; klockslag = satt.on === J.omgang + "-" + J.runda ? Math.min(klockslag, ny) : ny; satt.on = J.omgang + "-" + J.runda;
    satt("on" + J.omgang, `<div class="stridfull onfull"><div class="ram" id="ram"></div><div class="onlista" id="onlista"></div><div class="stortext" id="stortext"></div>
      ${H.tv ? "" : `<div id="bonusnamn"></div><div class="spakzon" id="ga"><div class="bas"><i class="knopp"></i><span>Spring</span></div></div><div class="spakzon hoger" id="knuffzon"><button id="knuff" type="button">KNUFF</button></div>`}</div>`, () => {
      sagt = ""; match = starta(app.querySelector("#ram"), S);
      if (!H.tv) { pinne(app.querySelector("#ga")); app.querySelector("#knuffzon").onpointerdown = e => { e.preventDefault(); if (match) match.knuff(); }; }
    });
    if (match) match.bonusar(J.kraft);
    app.querySelector("#onlista").innerHTML = S.spelare.filter(p => J.poang[p.id] != null).map(p => `<div class="${J.ute.includes(p.id) ? "ute" : ""}" style="--c:${p.farg}">${Bild.gubbe(p.farg)}<b>${J.poang[p.id]}</b>${H.tv ? `<span>${esc(p.namn)}</span>` : ""}</div>`).join("");
    const nyckel = J.runda + J.fas, st = app.querySelector("#stortext"), har = H.tv || !S.tv; if (sagt === nyckel) return; sagt = nyckel;
    if (J.fas === "paus") { const p = spelare(S, J.vann); st.innerHTML = `<b style="color:${p.farg}">${p.id === id ? "Du" : esc(p.namn)} står kvar!</b><small>+3 poäng</small>`; st.className = "stortext visa"; if (p.id === id) vibrera([60, 40, 60, 40, 200]); return; }
    st.className = "stortext";
    const kvar = Math.max(0, klockslag - performance.now()); if (kvar < 300) return;
    st.innerHTML = `<b>Runda ${J.runda}${J.runda >= J.antal ? " · sista" : ""}</b><small>Var sist kvar på ön</small>`; st.className = "stortext visa"; if (har) ljud("svep");
    [2400, 1600, 800].forEach((m, i) => senare(Math.max(0, kvar - m), () => { st.innerHTML = `<b class="siffra">${3 - i}</b>`; if (har) ljud("rakna"); }));
    senare(kvar, () => { st.innerHTML = '<b class="siffra">KNUFFA!</b>'; if (har) ljud("ga"); senare(700, () => { st.className = "stortext"; }); });
  }
  return { vy, ikon, handelse: e => { if (match) match.handelse(e); } };
};
