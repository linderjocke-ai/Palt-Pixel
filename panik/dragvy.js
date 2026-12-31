/* Dragkampen: två lag astronauter på var sin sida om ett svart hål, med publik av monster. */
"use strict";
window.DragVy = function (H, V) {
  const { app, id, esc, satt, ljud, vibrera, send, vidStad } = H, { spelare, senare, upprepa, strid } = V, K = window.Drag, LAG = window.Strid.lag, Bild = window.Bild, G = 15; // G = halva hålets bredd
  let match = null, sagt = "", klockslag = 0;

  /* ---------- 3D ---------- */
  function scen3(ram, q) {
    const C = window.Scen3D.bygg(ram, { svag: q.svag, skuggyta: 74 }), { T, scen, kam, farg, ihop, eget, O, F, M, D } = C, fig = {}; let tid = 0, rep = 0, zoom = 1, bredd = 1;
    C.himmel.color.set("#cfc4ff"); C.himmel.groundColor.set("#40206e"); C.himmel.intensity = 1.35; C.sol.intensity = 2.5; C.sol.position.set(-24, 84, 66);
    const lada = (x, y, z, b, h, d, f) => ({ geo: V3box(b, h, d), m: M(x, y, z), f }); function V3box(b, h, d) { return new T.BoxGeometry(b, h, d); }
    // Två plattformar med lagens färger, kantljus och räcken
    const delar = [], lys = [];
    [0, 1].forEach(l => {
      const s = l ? 1 : -1, f = LAG[l].farg, x0 = G, L = 74, mx = s * (x0 + L / 2);
      delar.push(lada(mx, -4, 0, L, 8, 27, farg(l ? "#2a5f8f" : "#9a5a2c")), lada(mx, .15, 0, L, .5, 27.6, farg(l ? "#7fd4f2" : "#ffc27a")), lada(mx, -9.5, 0, L - 5, 4, 21, farg("#2b2166")));
      for (let i = 0; i < 9; i++) delar.push(lada(s * (x0 + 5 + i * 8.2), .45, 0, 3.6, .16, 25.6, farg(l ? "#a4e4f8" : "#ffd8a3")));
      for (let i = 0; i < 6; i++) delar.push(lada(s * (x0 + 6 + i * 13), -4, 13.7, 1.6, 7, .6, farg(l ? "#1f4a72" : "#7a4520")));
      lys.push(lada(s * (x0 + .3), .5, 0, .9, .9, 27.8, farg(f, 2.6)), lada(mx, -7.6, 13.9, L, .7, .5, farg(f, 2.2)));
    });
    const golv = new T.Mesh(eget(ihop(delar)), D.lam); golv.receiveShadow = true; golv.castShadow = true; scen.add(golv); scen.add(new T.Mesh(eget(ihop(lys)), eget(new T.MeshBasicMaterial({ vertexColors: true }))));
    // Det svarta hålet: virvlande skivor som snurrar olika fort
    const virvel = (f1, f2, n) => { const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d"); g.translate(256, 256); for (let a = 0; a < n; a++) for (let i = 0; i < 90; i++) { const u = i / 90, v = a / n * 6.283 + u * 5.2, r = 24 + u * 226; g.globalAlpha = Math.sin(u * Math.PI) * .5; g.fillStyle = u < .45 ? f1 : f2; g.beginPath(); g.arc(Math.cos(v) * r, Math.sin(v) * r, 5 + u * 17, 0, 7); g.fill(); } const t = eget(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; return t; };
    const skivor = [[27, -10.5, "#ffd1f5", "#c05cff", 3, 1.3], [33, -13, "#8fd3ff", "#5a3cff", 4, -.8], [22, -8.5, "#ffffff", "#ff7ad9", 2, 2.1]].map(([r, y, a, b, n, v]) => { const m = new T.Mesh(eget(new T.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2)), eget(new T.MeshBasicMaterial({ map: virvel(a, b, n), transparent: true, depthWrite: false, blending: T.AdditiveBlending }))); m.position.set(0, y, 0); scen.add(m); return { m, v }; });
    const karna = new T.Mesh(eget(new T.SphereGeometry(7.5, 24, 16)), eget(new T.MeshBasicMaterial({ color: "#05020f" }))); karna.position.set(0, -13, 0); karna.scale.y = .6; scen.add(karna);
    const krans = new T.Mesh(eget(new T.TorusGeometry(8.4, .5, 8, 40).rotateX(Math.PI / 2)), eget(new T.MeshBasicMaterial({ color: "#ffe3ff" }))); krans.position.set(0, -12.4, 0); scen.add(krans);
    const hallampa = new T.PointLight("#c77dff", 900, 90, 1.7); hallampa.position.set(0, -2, 6); scen.add(hallampa);
    // Publik: monster på läktare, i alla färger
    const PF = ["#c77dff", "#3ddc97", "#ff5470", "#ffc53d", "#4cc9f0", "#ff7ab8", "#8be88a", "#ff9f43"], platser = [], per = q.svag ? 15 : 25, rader = q.svag ? 3 : 4;
    for (let r = 0; r < rader; r++) for (let i = 0; i < per; i++) { const u = (i + (r % 2) * .5) / per - .5, a = u * 1.62, R = 74 + r * 12; platser.push({ x: Math.sin(a) * R * 1.1, y: 5 + r * 9.4, z: 32 - Math.cos(a) * R, s: 5.1 + (i * 7 + r * 3) % 4 * .35, f: (i * 5 + r * 3) % 8, o: (i * 37 + r * 11) % 63 / 10, l: Math.sin(a) < 0 ? 0 : 1, a }); }
    const laktare = []; for (let r = 0; r < rader; r++) for (let k = 0; k < 13; k++) { const a = (k / 12 - .5) * 1.75, R = 75.5 + r * 12; laktare.push({ geo: V3box(15.5, 9.4, 11), m: M(Math.sin(a) * R * 1.1, -1.6 + r * 9.4 - 1.6, 32 - Math.cos(a) * R, 1, 1, 1, 0, -a), f: farg(r % 2 ? "#33256f" : "#3d2d82") }); } const lak = new T.Mesh(eget(ihop(laktare)), D.lam); scen.add(lak);
    const kg = new T.SphereGeometry(1, 14, 10, 0, 6.3, 0, 1.75), pk = C.hop(eget(ihop([{ geo: kg, m: M(0, .1, 0, 1, 1.12, .92), f: [1, 1, 1] }, { geo: new T.CylinderGeometry(.985, .86, .62, 12), m: M(0, -.36, 0, 1, 1, .92), f: [.92, .92, .92] }])), eget(new T.MeshLambertMaterial({ vertexColors: true })), platser.length);
    const od = [], VI = farg("#ffffff"), MO = farg("#1b1440"), HO = farg("#fff6e9"); [-1, 1].forEach(s => { od.push({ geo: new T.SphereGeometry(.27, 9, 7), m: M(s * .36, .38, .74), f: VI }, { geo: new T.SphereGeometry(.13, 7, 5), m: M(s * .33, .36, .97), f: MO }, { geo: new T.ConeGeometry(.17, .6, 6), m: M(s * .66, 1.16, 0, 1, 1, 1, 0, 0, -s * .55), f: HO }); }); od.push({ geo: new T.SphereGeometry(.24, 9, 6), m: M(0, -.12, .84, 1.35, .7, .5), f: MO }, { geo: new T.ConeGeometry(.07, .15, 4), m: M(-.14, -.05, .97, 1, 1, 1, Math.PI), f: VI }, { geo: new T.ConeGeometry(.07, .15, 4), m: M(.14, -.05, .97, 1, 1, 1, Math.PI), f: VI });
    const pd = C.hop(eget(ihop(od)), eget(new T.MeshLambertMaterial({ vertexColors: true })), platser.length); platser.forEach((p, i) => { pk.setColorAt(i, F.set(PF[p.f])); });
    // Strålkastare och stjärnor
    const stralar = [-58, -22, 22, 58].map((x, i) => { const m = new T.Mesh(eget(new T.CylinderGeometry(1.4, 15, 92, 18, 1, true).translate(0, -46, 0)), eget(C.sken(i < 2 ? LAG[0].farg : LAG[1].farg, .1))); m.position.set(x, 78, -34); scen.add(m); return { m, i }; });
    const sp = new Float32Array(540); for (let i = 0; i < 180; i++) { sp[i * 3] = (Math.random() - .5) * 420; sp[i * 3 + 1] = 20 + Math.random() * 150; sp[i * 3 + 2] = -170 - Math.random() * 60; } const sg = eget(new T.BufferGeometry()); sg.setAttribute("position", new T.BufferAttribute(sp, 3)); scen.add(new T.Points(sg, eget(new T.PointsMaterial({ color: "#ffffff", size: 1.5, transparent: true, opacity: .8 }))));
    // Repet: segment mellan alla händer
    const NR = 64, seg = C.hop(eget(new T.CylinderGeometry(.52, .52, 1, 7).rotateX(Math.PI / 2)), eget(new T.MeshLambertMaterial()), NR), REP = [new T.Color("#f0d39a"), new T.Color("#c99a5a")]; for (let i = 0; i < NR; i++) seg.setColorAt(i, REP[i % 2]); seg.castShadow = true;
    const flagga = new T.Group(), band = new T.Mesh(eget(new T.CylinderGeometry(1, 1, 2.6, 12).rotateZ(Math.PI / 2)), eget(new T.MeshLambertMaterial({ color: "#ff3b5c", emissive: "#ff3b5c", emissiveIntensity: .35 }))), vimpel = new T.Mesh(eget(new T.ConeGeometry(2.5, 6, 3).rotateX(Math.PI).translate(0, -3.6, 0)), band.material); vimpel.scale.z = .16; flagga.add(band, vimpel); scen.add(flagga);
    const A = new T.Vector3(), B = new T.Vector3(), Zz = new T.Vector3(0, 0, 1), P1 = new T.Vector3(), P2 = new T.Vector3();
    function dragrep(pkt, slak) {
      const tot = pkt.length - 1; let n = 0; const per2 = Math.floor(NR / Math.max(1, tot));
      for (let i = 0; i < tot && n < NR; i++) { const m = i === tot - 1 ? NR - n : per2, a = pkt[i], b = pkt[i + 1], l = a.distanceTo(b), h = Math.min(6, l * l * .0016 * slak); for (let j = 0; j < m; j++) { const u = j / m, w = (j + 1) / m; P1.lerpVectors(a, b, u); P1.y -= Math.sin(u * Math.PI) * h; P2.lerpVectors(a, b, w); P2.y -= Math.sin(w * Math.PI) * h; O.position.addVectors(P1, P2).multiplyScalar(.5); A.subVectors(P2, P1); const d = A.length() || .01; O.quaternion.setFromUnitVectors(Zz, A.divideScalar(d)); O.scale.set(1, 1, d * 1.06); O.updateMatrix(); seg.setMatrixAt(n++, O.matrix); } }
      seg.instanceMatrix.needsUpdate = true; O.quaternion.identity();
    }
    let hejar = 0, hejLag = -1;
    return {
      namn: "3d", C,
      storlek(t) { C.storlek(t, H.tv ? 0 : -.05); bredd = ram.clientWidth / Math.max(1, ram.clientHeight); },
      heja(v, l) { hejar = Math.max(hejar, v); hejLag = l == null ? -1 : l; },
      rita(dt, f, st) {
        tid += dt; const nyRep = st.x, repfart = (nyRep - rep) / Math.max(.001, dt); rep = nyRep;
        const vf = kam.fov * Math.PI / 360, hf = Math.atan(Math.tan(vf) * bredd), ids = Object.keys(f), langst = Math.max(1, ...ids.map(i => f[i].plats + 1)), halv = G + 21 + langst * 10.5 + 3;
        const mal = st.vann != null ? .82 : 1 - Math.min(.16, Math.abs(rep) / K.L * .16); zoom += (mal - zoom) * Math.min(1, dt * 1.6);
        const d = Math.min(360, Math.max(halv / Math.tan(hf), 62) * zoom), fx = st.vann != null ? (st.vann ? 1 : -1) * 13 : rep * .45; kam.position.set(fx * .7 + Math.sin(tid * .25) * 4, 13 + d * .2, d); kam.lookAt(A.set(fx, 9, 0));
        const lag = [[], []];
        for (const pid of ids) {
          const g = f[pid]; let o = fig[pid]; if (!o) { o = fig[pid] = C.figur(LAG[g.lag].farg, g.jag); o.k = 0; }
          const s = g.lag ? 1 : -1, x0 = s * (G + 21 + g.plats * 10.5) + rep; o.k += (g.k - o.k) * Math.min(1, dt * 7); o.ryck = Math.max(0, (o.ryck || 0) - dt * 2.4); if (g.ryck) { o.ryck = 1; g.ryck = 0; }
          let x = x0, y = 0, z = (g.plats % 2 ? 1 : -1) * .5 * (langst > 1 ? 1 : 0), rot = s > 0 ? -Math.PI / 2 : Math.PI / 2, lut = 0, arm = { rep: 1 }, fart = Math.min(1, Math.abs(repfart) / 26 + o.k * .12), gang = Math.sign(-repfart * s) || 1, huka = .45 + o.k * .55;
          if (st.vann != null) {
            g.slut = (g.slut || 0) + dt; const u = g.slut;
            if (st.vann === g.lag) { arm = u > .7 ? { jubel: 1 } : { rep: 1 }; huka = 0; fart = 0; lut = u < .7 ? -.5 * (1 - u / .7) : 0; y = u > .8 ? Math.abs(Math.sin((u + g.plats * .13) * 6.5)) * 6 : 0; if (u > .7) { rot += Math.max(-1, Math.min(1, (u - .7) * 2)) * (s > 0 ? 1.2 : -1.2) * -1; if (Math.random() < dt * 7) C.gnistor(x, 24, 0, PF[Math.floor(Math.random() * 8)], 2, 22, 1.4, 1.1); } }
            else {
              // Förlorarna rycks över kanten och sugs ner i hålet.
              const kant = Math.max(0, (Math.abs(x0) - G + 1) / 48), t0 = kant * 1.0; x = u < t0 ? x0 - s * 48 * u : s * (G - 1) * Math.max(0, 1 - (u - t0) * 1.5); if (u < t0) { lut = .62; arm = { rep: 1, knuff: .3 }; fart = 1.5; gang = 1; huka = .2; }
              else { const w = u - t0; y = 7 * w - 26 * w * w; arm = { flax: 1 }; huka = 0; o.lut.rotation.z = w * 3 * s; lut = w * 5; g.krymp = Math.max(0, 1 - Math.max(0, w - .42) * 2.2); x += Math.sin(w * 7) * 3; z = Math.cos(w * 7) * 3 * Math.min(1, w * 2); if (w > .85 && !g.plask) { g.plask = 1; C.ring(0, -9, 0, "#ffb8ff", 20, .6); C.boll(0, -10, 0, "#c77dff", 11, .4); C.gnistor(0, -8, 0, "#e7b8ff", 14, 26, 2.2, 1.2); C.skaka(.35); if (st.har) ljud("sug", { gap: 90 }); } }
            }
          } else { g.slut = 0; g.krymp = 1; g.plask = 0; o.lut.rotation.z = 0; const pump = Math.sin(tid * (5 + o.k * 6) + g.plats) * .05 * o.k; lut = -(.16 + o.k * .3 + o.ryck * .28 + pump); if (g.trott) { lut = -.05; huka = .95; if (Math.random() < dt * 7) C.gnistor(x, 21, 1, "#8fd3ff", 1, 7, 1, .7); } else if (o.k > .7 && Math.random() < dt * 5) C.gnistor(x - s * 2, .8, 2, "#ffffff", 1, 7, .8, .8); }
          o.lut.rotation.x = lut; o.grupp.position.set(x, y + .4, z); o.grupp.rotation.y = rot; o.grupp.scale.setScalar(window.Scen3D.SK * (g.krymp == null ? 1 : Math.max(.001, g.krymp))); C.stall(o, dt, { fart, gang, arm, huka }); o.markring.visible = y < .5 && st.vann == null; o.grupp.updateMatrixWorld(true); g.px = x; g.py = y + 21 * (g.krymp == null ? 1 : g.krymp); g.pz = z;
          if (!(st.vann != null && (st.vann === g.lag ? g.slut > .7 : g.slut > .75))) { C.hand(o, "hand_l", A); C.hand(o, "hand_r", B); lag[g.lag].push([Math.abs(x0), A.clone().add(B).multiplyScalar(.5)]); }
        }
        for (const pid in fig) if (!f[pid]) { fig[pid].bort(); delete fig[pid]; }
        lag.forEach(l => l.sort((a, b) => a[0] - b[0])); const pkt = [], ut = l => { const e = l[l.length - 1][1]; return new T.Vector3(e.x + Math.sign(e.x || 1) * 9, 1, e.z + 2); };
        if (lag[0].length) { pkt.push(ut(lag[0])); lag[0].slice().reverse().forEach(p => pkt.push(p[1])); } if (st.vann == null) { const m = new T.Vector3(rep, lag[0].length && lag[1].length ? (lag[0][0][1].y + lag[1][0][1].y) / 2 - .4 + Math.sin(tid * 30) * .12 * st.spann : 9, 0); pkt.push(m); flagga.position.copy(m); flagga.rotation.z = Math.sin(tid * 5) * .12 - repfart * .01; flagga.visible = true; } else flagga.visible = false;
        if (lag[1].length) { lag[1].forEach(p => pkt.push(p[1])); pkt.push(ut(lag[1])); } if (pkt.length > 1) { dragrep(pkt, 1.2 - st.spann); seg.visible = true; } else seg.visible = false;
        // Publiken hoppar mer ju tätare det är
        hejar = Math.max(st.vann != null ? .8 : .12 + st.spann * .3, hejar - dt * .7);
        platser.forEach((p, i) => { const glad = hejLag < 0 || p.l === hejLag ? 1 : .15, h = Math.abs(Math.sin(tid * (3 + hejar * 5) + p.o)) * hejar * 5 * glad; O.position.set(p.x, p.y + 4 + h, p.z); O.rotation.set(0, -p.a * .8 + Math.sin(tid * .7 + p.o) * .12, Math.sin(tid * 4 + p.o) * .1 * hejar); O.scale.set(p.s * (1 - h * .012), p.s * (1 + h * .016), p.s); O.updateMatrix(); pk.setMatrixAt(i, O.matrix); pd.setMatrixAt(i, O.matrix); }); O.rotation.set(0, 0, 0); pk.instanceMatrix.needsUpdate = pd.instanceMatrix.needsUpdate = true;
        skivor.forEach(v => { v.m.rotation.y += v.v * dt * (1 + hejar); }); krans.scale.setScalar(1 + Math.sin(tid * 5) * .05); hallampa.intensity = 800 + Math.sin(tid * 7) * 160 + (st.vann != null ? 700 : 0);
        stralar.forEach(x => { x.m.rotation.z = Math.sin(tid * .8 + x.i * 1.7) * .32; x.m.rotation.x = .34 + Math.sin(tid * .5 + x.i) * .1; x.m.material.opacity = st.vann != null ? ((x.i < 2 ? 0 : 1) === st.vann ? .2 : .03) : .09; });
        if (Math.random() < dt * 9) C.gnistor((Math.random() - .5) * 18, -9, (Math.random() - .5) * 14, Math.random() < .5 ? "#ff9ff0" : "#9fc8ff", 1, 3, 2.4, .6, 6);
        C.rita(dt, ids.map(i => [f[i].px, .5, f[i].pz, f[i].slut ? 0 : 4.4]));
      },
      skarm: C.skarm, bort() { C.bort(); }
    };
  }

  /* ---------- Enkel grafik ---------- */
  function scen2(ram) {
    const c = document.createElement("canvas"); c.className = "scen"; ram.insertBefore(c, ram.firstChild); const g = c.getContext("2d"); let W = 1, Ho = 1, t = 1, k = 1, y0 = 1, tid = 0;
    return {
      namn: "2d", C: { gnistor() {}, ring() {}, boll() {}, skaka() {} }, heja() {}, skarm: (x, y) => [W / 2 + x * k, y0 - y * k, true],
      storlek(d) { t = Math.min(d, 1.5); W = ram.clientWidth; Ho = ram.clientHeight; c.width = W * t; c.height = Ho * t; c.style.width = W + "px"; c.style.height = Ho + "px"; k = W / 132; y0 = Ho * (H.tv ? .62 : .36); },
      rita(dt, f, st) {
        tid += dt; g.setTransform(t, 0, 0, t, 0, 0); g.clearRect(0, 0, W, Ho);
        for (let r = 0; r < 3; r++) for (let i = 0; i < 16; i++) { g.fillStyle = ["#c77dff", "#3ddc97", "#ff5470", "#ffc53d", "#4cc9f0"][(i * 3 + r) % 5]; g.globalAlpha = .75; g.beginPath(); g.arc((i + .5 + r % 2 * .5) * W / 16, y0 - (28 + r * 11) * k - Math.abs(Math.sin(tid * 4 + i)) * 2 * k, 4.4 * k, 0, 7); g.fill(); g.globalAlpha = 1; }
        [0, 1].forEach(l => { g.fillStyle = LAG[l].farg; g.fillRect(l ? W / 2 + G * k : 0, y0, W / 2 - G * k, 3 * k); g.fillStyle = l ? "#2a5f8f" : "#9a5a2c"; g.fillRect(l ? W / 2 + G * k : 0, y0 + 3 * k, W / 2 - G * k, 13 * k); });
        const gr = g.createRadialGradient(W / 2, y0 + 12 * k, 2, W / 2, y0 + 12 * k, G * k); gr.addColorStop(0, "#05020f"); gr.addColorStop(.5, "#5a3cff"); gr.addColorStop(1, "#c05cff00"); g.fillStyle = gr; g.fillRect(W / 2 - G * k, y0 - 4 * k, G * 2 * k, 30 * k);
        const ids = Object.keys(f), X = i => (f[i].lag ? 1 : -1) * (G + 9 + f[i].plats * 10) + st.x * .45; g.strokeStyle = "#f0d39a"; g.lineWidth = 1.3 * k; if (ids.length && st.vann == null) { const xs = ids.map(X); g.beginPath(); g.moveTo(W / 2 + (Math.min(...xs) - 6) * k, y0 - 6 * k); g.lineTo(W / 2 + (Math.max(...xs) + 6) * k, y0 - 6 * k); g.stroke(); g.fillStyle = "#ff3b5c"; g.fillRect(W / 2 + (st.x * .45 - 1) * k, y0 - 8 * k, 2 * k, 7 * k); }
        ids.forEach(i => { const p = f[i], s = p.lag ? 1 : -1; p.slut = st.vann != null ? (p.slut || 0) + dt : 0; let x = X(i), y = 0; if (st.vann != null) { if (st.vann === p.lag) y = Math.abs(Math.sin(tid * 7)) * 5; else { x *= Math.max(0, 1 - p.slut); y = p.slut > .7 ? -(p.slut - .7) * 40 : 0; } } if (p.slut > 1.4 && st.vann !== p.lag) return; const r = 4.4 * k, cx = W / 2 + x * k, cy = y0 - (y + 5) * k; g.save(); g.translate(cx, cy); g.rotate(s * (.1 + p.k * .35) * (st.vann == null ? 1 : 0)); g.fillStyle = LAG[p.lag].farg; g.fillRect(-r * .7, -r * .1, r * 1.4, r * 1.25); g.fillStyle = "#f4f1ff"; g.beginPath(); g.arc(0, -r, r, 0, 7); g.fill(); g.fillStyle = "#1b1440"; g.beginPath(); g.ellipse(-s * r * .3, -r, r * .62, r * .45, 0, 0, 7); g.fill(); g.restore(); p.px = x; p.py = y + 16; p.pz = 0; });
      }, bort() { c.remove(); }
    };
  }

  /* ---------- Matchen ---------- */
  function starta(ram, S) {
    const lager = document.createElement("div"); lager.className = "marken"; ram.appendChild(lager);
    const q = window.Scen3D.kvalitet(H.tv), f = {}, mark = {}, st = { x: 0, v: 0, vann: null, spann: 0, har: H.tv || !S.tv }; let R = null, igang = true, forra = performance.now(), forraPos = null, skick = 0, runda = S.drag.runda, dragit = 0;
    const vakt = window.Scen3D.vakt(q, { sank(t, sk) { if (R.C.utanSkuggor && sk) R.C.utanSkuggor(); R.storlek(t); }, enkel() { byt(false); } });
    function byt(tre) { if (R) R.bort(); R = tre ? scen3(ram, q) : scen2(ram); R.storlek(q.tathet); }
    byt(false); if (!(function () { try { return localStorage.getItem("pp-strid-enkel") === "1"; } catch (e) { return false; } })()) window.Scen3D.ladda().then(ok => { if (ok && igang) try { byt(true); } catch (e) { byt(false); } });
    const om = () => R.storlek(q.tathet); window.addEventListener("resize", om);
    S.spelare.forEach(p => { const D = S.drag; if (D.plats[p.id] == null) return; f[p.id] = { lag: S.lag[p.id], plats: D.plats[p.id], jag: p.id === id, k: 0, e: 1, trott: 0 }; const e = document.createElement("div"); e.className = "marke" + (p.id === id ? " jag" : ""); e.style.setProperty("--l", LAG[S.lag[p.id]].farg); e.innerHTML = `<span>${esc(p.namn)}</span><div><i></i></div>`; lager.appendChild(e); mark[p.id] = { e, i: e.querySelector("i") }; });
    /* egen dragkraft: skakning eller drag på skärmen */
    const yta = app.querySelector("#dragyta"), drag = { v: 0 }; let py = null;
    if (yta) { yta.onpointerdown = e => { e.preventDefault(); py = e.clientY; try { yta.setPointerCapture(e.pointerId); } catch (x) {} window.Skak.fraga(); }; yta.onpointermove = e => { if (py === null) return; const d = Math.abs(e.clientY - py); py = e.clientY; dragit += d; drag.v = Math.min(1.25, drag.v + d / 620); }; yta.onpointerup = yta.onpointercancel = () => { py = null; }; }
    function bild() {
      if (!igang) return; requestAnimationFrame(bild); const nu = performance.now(), dt = Math.min(.1, (nu - forra) / 1000), D = H.S().drag; forra = nu; if (!D) return;
      if (D.runda !== runda) { runda = D.runda; Object.values(f).forEach(g => { g.slut = 0; g.krymp = 1; g.plask = 0; }); }
      const pos = H.pos();
      if (pos && pos[0][0] === "rep") { if (pos !== forraPos) { forraPos = pos; st.mx = pos[0][1]; st.v = pos[0][2]; for (const [pid, k, e, tr] of pos.slice(1)) { const g = f[pid]; if (g) { g.mk = k; g.e = e; g.trott = tr; } } } if (!H.vard) st.mx += st.v * dt; }
      const vann = D.fas === "paus" ? D.vann : null; if (vann === null && st.vann !== null) { st.x = 0; } st.vann = vann; st.x += ((st.mx || 0) - st.x) * (1 - Math.exp(-dt * 14)); let s = 0;
      for (const p in f) { const g = f[p]; g.k += ((g.mk || 0) - g.k) * Math.min(1, dt * 10); s = Math.max(s, g.k); } st.spann += (s - st.spann) * Math.min(1, dt * 4);
      if (!H.tv) {
        const jag = f[id]; drag.v *= Math.exp(-dt * 2.6); const k = Math.min(1, Math.max(drag.v, window.Skak.styrka(dt)));
        if (nu - skick > Math.max(90, H.takt())) { skick = nu; if (vann === null && nu > klockslag) send({ t: "dra", k: Math.round(k * 100) / 100 }, true); }
        const e = app.querySelector("#orken"); if (e && jag) { e.style.transform = `scaleX(${jag.e})`; e.parentNode.classList.toggle("trott", !!jag.trott); yta.style.setProperty("--k", k.toFixed(2)); app.querySelector("#dragtext").textContent = vann !== null ? "" : jag.trott ? "Trött! Vila lite …" : k > .15 ? "DRA!" : window.Skak.funkar() ? "Skaka telefonen!" : "Skaka telefonen eller dra upp och ner här!"; }
      }
      R.rita(dt, f, st); if (R.namn === "3d") vakt(dt);
      for (const p in mark) { const g = f[p], m = mark[p]; if (st.vann !== null && st.vann !== g.lag) { m.e.classList.add("ute"); continue; } m.e.classList.remove("ute"); const a = R.skarm(g.px || 0, g.py || 20, g.pz || 0); m.e.style.transform = `translate(${a[0].toFixed(1)}px,${a[1].toFixed(1)}px)`; m.i.style.transform = `scaleX(${g.e})`; }
      const l = app.querySelector("#repmatt"); if (l) l.style.transform = `translateX(${(-st.x / K.L * 33.3).toFixed(2)}%)`;
    }
    requestAnimationFrame(bild); vidStad(() => { igang = false; match = null; window.removeEventListener("resize", om); R.bort(); });
    return {
      handelse(e) {
        if (e[0] === "r") { const g = f[e[1]], har = st.har; if (g) { g.ryck = 1; R.C.gnistor(g.px, 2, 2, e[2] ? "#ffc53d" : "#ffffff", e[2] ? 20 : 9, 20, 1, 1); R.C.skaka(e[2] ? .6 : .3); R.heja(1, g.lag); } if (har) { ljud("ryck", { stor: true, pan: g && g.lag ? .5 : -.5 }); if (e[2]) { ljud("storknuff"); const s = app.querySelector("#stortext"); s.innerHTML = `<b style="color:${LAG[g.lag].farg}">DUBBELRYCK!</b>`; s.className = "stortext visa"; senare(700, () => { if (s.textContent === "DUBBELRYCK!") s.className = "stortext"; }); } } }
        else if (e[0] === "w") { R.heja(1.2, e[1]); R.C.skaka(.6); if (st.har) { ljud("ryck", { stor: true }); ljud("fallvissla", { stor: true }); senare(500, () => { ljud("jubel", { stor: true }); ljud("seger", { stor: true }); }); H.damp(.35, 3000); } if (!H.tv) vibrera(H.S().lag[id] === e[1] ? [60, 40, 60, 40, 200] : 400); }
      }
    };
  }

  function vy(S) {
    const D = S.drag, mitt = S.lag[id], ny = performance.now() + D.nedrakning, har = H.tv || !S.tv; klockslag = vy.on === D.omgang + "-" + D.runda ? Math.min(klockslag, ny) : ny; vy.on = D.omgang + "-" + D.runda;
    satt("drag" + D.omgang, `<div class="stridfull dragfull"><div class="ram" id="ram"></div>
      <div class="tavlan"><div class="lp" style="--l:${LAG[0].farg}"><small>${H.tv ? "Lag " : ""}${LAG[0].namn}</small><b id="p0"></b></div><div class="mittid"><div class="sekunder" id="sek"></div></div><div class="lp" style="--l:${LAG[1].farg}"><b id="p1"></b><small>${H.tv ? "Lag " : ""}${LAG[1].namn}</small></div></div>
      <div class="repmatt" style="--a:${LAG[0].farg};--b:${LAG[1].farg}"><i id="repmatt"></i></div><div class="stortext" id="stortext"></div>
      ${H.tv ? "" : `<div class="dragkort" style="--l:${LAG[mitt].farg}"><div class="orkrad"><span>Ork</span><div><i id="orken"></i></div></div><div id="dragyta"><svg viewBox="0 0 60 60" aria-hidden="true"><path d="M30 6v48M18 18L30 6l12 12M18 42l12 12 12-12" stroke="currentColor" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg><b id="dragtext"></b></div><button id="ryck" type="button">RYCK!<small>Ryck samtidigt som laget</small></button></div>`}</div>`, () => {
      sagt = ""; match = starta(app.querySelector("#ram"), S);
      const b = app.querySelector("#ryck"); if (b) b.onpointerdown = e => { e.preventDefault(); const D = H.S().drag; if (b.classList.contains("vilar") || performance.now() < klockslag || D.fas !== "spel") return; send({ t: "ryck" }, true); vibrera(60); if (!har) ljud("ryck"); b.classList.add("vilar"); setTimeout(() => b.classList.remove("vilar"), K.RYCK); };
      let forra = null; upprepa(200, () => { const e = app.querySelector("#sek"), D = H.S().drag; if (!e || !D) return; const s = Math.max(0, Math.min(K.tid, Math.ceil((vy.slut - performance.now()) / 1000))); if (s === forra || D.fas === "paus") return; forra = s; e.textContent = s; e.classList.toggle("bratt", s <= 10); if (s <= 10 && s && (H.tv || !H.S().tv)) ljud("sista"); });
    });
    vy.slut = performance.now() + D.kvar;
    [0, 1].forEach(l => { app.querySelector("#p" + l).innerHTML = "★".repeat(D.vinster[l]) + `<i>${"★".repeat(Math.max(0, D.mal - D.vinster[l]))}</i>`; });
    const nyckel = D.runda + D.fas + (D.gyllene ? "g" : ""), t = app.querySelector("#stortext"); if (sagt === nyckel) return; sagt = nyckel;
    if (D.fas === "paus") { t.innerHTML = `<b style="color:${LAG[D.vann].farg}">Lag ${LAG[D.vann].namn} ${Math.max(...D.vinster) >= D.mal ? "vinner!" : "tar rundan!"}</b>`; t.className = "stortext visa"; return; }
    if (D.gyllene) { t.innerHTML = "<b>Nästa drag vinner!</b>"; t.className = "stortext visa"; senare(1400, () => { t.className = "stortext"; }); return; }
    const kvar = Math.max(0, klockslag - performance.now()); t.className = "stortext"; if (kvar < 300) return;
    t.innerHTML = `<b>Runda ${D.runda}</b><small>Först till två</small>`; t.className = "stortext visa"; if (har) ljud("svep");
    [2400, 1600, 800].forEach((m, i) => senare(Math.max(0, kvar - m), () => { t.innerHTML = `<b class="siffra">${3 - i}</b>`; if (har) ljud("rakna"); }));
    senare(kvar, () => { t.innerHTML = '<b class="siffra">DRA!</b>'; if (har) ljud("ga"); vibrera(80); senare(800, () => { t.className = "stortext"; }); });
  }
  return { vy, handelse: e => { if (match) match.handelse(e); } };
};
