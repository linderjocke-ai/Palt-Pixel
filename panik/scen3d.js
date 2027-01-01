/* Gemensam 3D-scen för Sista på ön och Dragkampen: samma astronauter som i Laserstriden, ljus, skuggor och effekter. */
"use strict";
window.Scen3D = (function () {
  const SK = 11.4;
  let V = null, rend = null; const kroppar = {}, armar = {};
  const ladda = () => window.Strid3D.ladda().then(ok => { if (ok && !V) { V = window.Strid3D.verktyg(); const v = (x, y, z) => new V.T.Vector3(x, y, z);
    armar.knuff = V.siktarmar(V.D.Q, s => [["r", v(-.17, s.y + .02, .56), v(-1, -.5, 0)], ["l", v(.17, s.y + .02, .56), v(1, -.5, 0)]]);
    armar.rep = V.siktarmar(V.D.Q, s => [["r", v(-.03, s.y - .2, .4), v(-1, -.7, 0)], ["l", v(.03, s.y - .16, .56), v(1, -.7, 0)]]);
    armar.jubel = V.siktarmar(V.D.Q, s => [["r", v(-.6, s.y + .5, .1), v(-1, -.4, 0)], ["l", v(.6, s.y + .5, .1), v(1, -.4, 0)]]);
    armar.flax = V.siktarmar(V.D.Q, s => [["r", v(-.6, s.y + .2, .05), v(-.2, -1, 0)], ["l", v(.6, s.y + .2, .05), v(.2, -1, 0)]]);
    armar.bara = V.siktarmar(V.D.Q, s => [["r", v(-.19, s.y - .3, .44), v(-1, -.6, 0)], ["l", v(.19, s.y - .3, .44), v(1, -.6, 0)]]);
    armar.lyft = V.siktarmar(V.D.Q, s => [["r", v(-.2, s.y + .34, .34), v(-1, -.2, 0)], ["l", v(.2, s.y + .34, .34), v(1, -.2, 0)]]);
    armar.hang = V.siktarmar(V.D.Q, s => [["r", v(-.05, s.y + .62, .1), v(-1, .1, .2)], ["l", v(.05, s.y + .54, .1), v(1, .1, .2)]]);
    armar.sikta = V.D.arm; } return ok; });

  function bygg(ram, { svag, skuggyta = 60 }) {
    const { T, D, M, farg, ihop, lagg } = V, Q = D.Q, slask = [], eget = x => { slask.push(x); return x; };
    if (!rend) { rend = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" }); rend.setClearColor(0, 0); rend.shadowMap.type = T.PCFSoftShadowMap; }
    let skuggor = !svag; rend.shadowMap.enabled = skuggor;
    ram.insertBefore(rend.domElement, ram.firstChild); rend.domElement.className = "scen";
    const scen = new T.Scene(), kam = new T.PerspectiveCamera(32, 1, 5, 900);
    const himmel = new T.HemisphereLight("#e6dcff", "#5a3a90", 1.9); scen.add(himmel);
    const sol = new T.DirectionalLight("#fff0d6", 2.6); sol.position.set(-46, 90, 52); scen.add(sol, sol.target);
    sol.castShadow = skuggor; sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -skuggyta, right: skuggyta, top: skuggyta, bottom: -skuggyta, near: 10, far: 260 }); sol.shadow.bias = -.0012; sol.shadow.normalBias = .6;
    const sken = (f, o = 1) => new T.MeshBasicMaterial({ color: f, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });

    /* partiklar och effekter */
    const O = new T.Object3D(), F = new T.Color(), VIT = new T.Color("#ffffff"), MAXS = svag ? 80 : 220;
    const hop = (geo, mat, n) => { const m = new T.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.setColorAt(0, VIT); scen.add(m); slask.push(m); return m; };
    const smul = hop(eget(new T.IcosahedronGeometry(1, 0)), eget(new T.MeshLambertMaterial({ emissive: "#ffffff", emissiveIntensity: .12 })), MAXS); smul.count = 0;
    const blob = hop(D.skiva, eget(new T.MeshBasicMaterial({ color: "#0a0520", transparent: true, opacity: .34, depthWrite: false })), 16); blob.count = 0; blob.renderOrder = 2;
    let smulor = [], effekter = [], skak = 0;
    const gnistor = (x, y, z, f, n, v, upp = 1, s = .8, g = 60) => { const c = new T.Color(f); for (let i = 0; i < (svag ? Math.ceil(n / 2) : n) && smulor.length < MAXS; i++) { const a = Math.random() * 6.28, q = v * (.3 + Math.random() * .7); smulor.push({ x, y, z, vx: Math.cos(a) * q, vz: Math.sin(a) * q, vy: (5 + Math.random() * v * .8) * upp, l: 1, s: s * (.6 + Math.random()), g, c }); } };
    const tillf = (o, liv, fn) => { scen.add(o); effekter.push({ o, liv, t: 0, fn }); };
    const ring = (x, y, z, f, r, liv) => { const m = new T.Mesh(D.ring, sken(f, .9)); m.position.set(x, y, z); tillf(m, liv, u => { m.scale.setScalar(.5 + r * (1 - (1 - u) * (1 - u))); m.material.opacity = .9 * (1 - u); }); };
    const boll = (x, y, z, f, r, liv) => { const m = new T.Mesh(D.klot, sken(f, .6)); m.position.set(x, y, z); tillf(m, liv, u => { m.scale.setScalar(r * (.3 + .7 * Math.sqrt(u))); m.material.opacity = .6 * (1 - u); }); };

    /* astronauterna */
    const A3 = new T.Vector3(), q0 = new T.Quaternion(), q1 = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1), figurer = [];
    function figur(f, jag) {
      const { rot, ben } = V.gorBen(Q), geo = kroppar[f] || (kroppar[f] = V.astronaut(Q, f)), kropp = new T.SkinnedMesh(geo, D.lam);
      kropp.frustumCulled = false; kropp.castShadow = true; kropp.add(rot); kropp.bind(new T.Skeleton(ben));
      const lut = new T.Group(), grupp = new T.Group(); lut.add(kropp); grupp.add(lut); grupp.scale.setScalar(SK); scen.add(grupp);
      const markring = new T.Mesh(D.ring, eget(new T.MeshBasicMaterial({ color: jag ? "#ffffff" : f, transparent: true, opacity: jag ? .95 : .6, depthWrite: false }))); markring.position.y = .025; markring.scale.setScalar(jag ? .58 : .48); grupp.add(markring);
      const o = { grupp, lut, ben, markring, rot: new Float32Array(Q.n * 4), fas: Math.random(), lugn: Math.random(), fart: 0, arm: {}, traff: 1, kast: 1, fall: -1, rull: -1, bort() { scen.remove(grupp); figurer.splice(figurer.indexOf(o), 1); } };
      figurer.push(o); return o;
    }
    // Ger figuren ett vapen i händerna (samma som i Laserstriden), eller tar bort det.
    function vapen(o, i) { if (o.vapNr === i) return; o.vapNr = i; if (o.vap) { o.vap.removeFromParent(); o.vap = null; } if (i == null) return; o.vap = new T.Mesh(D.vapen[i], D.lam); D.arm.vapen.decompose(o.vap.position, o.vap.quaternion, o.vap.scale); o.vap.frustumCulled = false; o.ben[Q.nr.spine_03].add(o.vap); }
    // Solen följer med där man är på en lång bana, annars tar skuggorna slut.
    const sol0 = new T.Vector3(); let solSatt = false; function solfoljer(x, z) { if (!solSatt) { sol0.copy(sol.position); solSatt = true; } const q = skuggyta / 256; x = Math.round(x / q) * q; z = Math.round(z / q) * q; sol.position.set(sol0.x + x, sol0.y, sol0.z + z); sol.target.position.set(x, 0, z); }
    // Ställer kroppen: fart 0–1,6, gang = benens riktning (-1 bakåt), arm = { knuff, rep, jubel, flax } 0–1, hukar = böjda knän
    function stall(o, dt, { fart = 0, gang = 1, arm = {}, huka = 0, vrid = 0 }) {
      const R = o.rot, upp = i => !Q.ned[i];
      o.fart += (Math.min(1.6, fart) - o.fart) * Math.min(1, dt * 12);
      const spr = Math.max(0, Math.min(1, (o.fart - .6) * 1.4)), ga = Math.min(1, o.fart * 1.25);
      o.fas = (o.fas + dt * gang * (1.6 + spr * .8) * Math.max(.3, o.fart) + 1) % 1; o.lugn = (o.lugn + dt / 2.5) % 1;
      let h = lagg(Q, R, "idle", o.lugn, 1), k;
      if (ga > .02) { k = lagg(Q, R, "jogg", o.fas, ga); h = h.map((x, i) => x + (k[i] - x) * ga); if (spr) { k = lagg(Q, R, "sprint", o.fas, spr); h = h.map((x, i) => x + (k[i] - x) * spr); } }
      if (o.traff < 1) { o.traff += dt / .4; lagg(Q, R, "traff", Math.min(1, o.traff), .9 * Math.sin(Math.min(1, o.traff) * Math.PI), upp); }
      if (o.rull >= 0) { o.rull += dt / .45; if (o.rull >= 1) o.rull = -1; else { const w = Math.min(1, (1 - o.rull) * 5); k = lagg(Q, R, "rulla", .12 + o.rull * .74, w); h = h.map((x, i) => x + (k[i] - x) * w); } }
      if (o.fall >= 0) { o.fall += dt / 1.5; h = lagg(Q, R, "fall", Math.min(1, o.fall), 1); }
      for (let i = 0; i < Q.n; i++) o.ben[i].quaternion.set(R[i * 4], R[i * 4 + 1], R[i * 4 + 2], R[i * 4 + 3]).normalize();
      o.ben[0].position.set(h[0] * .8, -h[2] * .8, Q.hoft(h[1]) - huka * .16);
      if (huka) [["thigh_l", -.62], ["thigh_r", -.3], ["calf_l", .85], ["calf_r", .7]].forEach(([n, v]) => o.ben[Q.nr[n]].quaternion.multiply(q0.setFromAxisAngle(A3.set(1, 0, 0), v * huka * (n[0] === "t" ? 1 : 1))));
      if (vrid) { o.ben[0].quaternion.premultiply(q0.setFromAxisAngle(Z, -vrid)); const s = q1.setFromAxisAngle(Y, vrid / 3); [1, 2, 3].forEach(i => o.ben[i].quaternion.multiply(s)); }
      for (const n in armar) {
        const v = o.arm[n] = (o.arm[n] || 0) + ((arm[n] || 0) - (o.arm[n] || 0)) * Math.min(1, dt * 16);
        if (v > .01) for (const i in armar[n]) if (i !== "vapen") o.ben[i].quaternion.slerp(armar[n][i], v);
      }
    }
    const hand = (o, namn, v) => v.setFromMatrixPosition(o.ben[Q.nr[namn]].matrixWorld);

    /* kamera */
    let W = 1, H = 1; const V3 = new T.Vector3();
    function storlek(tathet, ner = 0) { W = Math.max(50, ram.clientWidth); H = Math.max(50, ram.clientHeight); rend.setPixelRatio(tathet); rend.setSize(W, H); kam.aspect = W / H; if (ner) kam.setViewOffset(W, H, 0, ner * H, W, H); else kam.clearViewOffset(); kam.updateProjectionMatrix(); }

    function rita(dt, skuggor_) {
      smulor = smulor.filter(p => (p.l -= dt * 1.3) > 0); let n = 0;
      for (const p of smulor) { p.vy -= p.g * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; O.position.set(p.x, p.y, p.z); O.rotation.set(p.l * 6, p.l * 5, 0); O.scale.setScalar(p.s * Math.min(1, p.l * 1.6)); O.updateMatrix(); smul.setMatrixAt(n, O.matrix); smul.setColorAt(n, p.c); n++; }
      smul.count = n; smul.instanceMatrix.needsUpdate = true; if (smul.instanceColor) smul.instanceColor.needsUpdate = true;
      for (let i = effekter.length; i--;) { const e = effekter[i]; e.t += dt; if (e.t >= e.liv) { scen.remove(e.o); if (e.o.material && e.o.material.dispose) e.o.material.dispose(); effekter.splice(i, 1); } else e.fn(e.t / e.liv); }
      let b = 0; O.rotation.set(0, 0, 0); if (!skuggor && skuggor_) for (const s of skuggor_) if (b < 16) { O.position.set(s[0], s[1], s[2]); O.scale.set(s[3], 1, s[3]); O.updateMatrix(); blob.setMatrixAt(b++, O.matrix); } blob.count = b; blob.instanceMatrix.needsUpdate = true;
      skak = Math.max(0, skak - dt * 2.6); const s = skak * skak; if (s) kam.position.add(A3.set((Math.random() - .5) * 5 * s, (Math.random() - .5) * 4 * s, (Math.random() - .5) * 5 * s));
      kam.updateMatrixWorld(true); rend.render(scen, kam);
    }
    return {
      T, scen, kam, sol, himmel, V, D, M, farg, ihop, eget, sken, hop, O, F, gnistor, ring, boll, tillf, figur, stall, hand, vapen, solfoljer, storlek, rita, svag,
      skaka(v) { skak = Math.max(skak, v); },
      utanSkuggor() { if (!skuggor) return false; skuggor = false; sol.castShadow = false; scen.traverse(x => { if (x.material) [].concat(x.material).forEach(m => { m.needsUpdate = true; }); }); rend.shadowMap.enabled = false; return true; },
      skarm(x, y, z) { V3.set(x, y, z).project(kam); return [(V3.x + 1) / 2 * W, (1 - V3.y) / 2 * H, V3.z < 1]; },
      bort() { slask.forEach(x => x.dispose && x.dispose()); if (rend.domElement.parentNode) rend.domElement.remove(); }
    };
  }
  // Startar i 3D när det går och sänker kvaliteten i steg om det hackar: först skuggorna, sedan upplösningen, sist enkel grafik.
  function kvalitet(tv) {
    const k = navigator.hardwareConcurrency || 4, apple = navigator.maxTouchPoints > 1 && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent), svag = !apple && ((navigator.deviceMemory || 8) <= 3 || k <= 4);
    return { svag, tathet: Math.min(window.devicePixelRatio || 1, tv ? 1.25 : svag ? 1.25 : 2) };
  }
  function vakt(q, { sank, enkel }) {
    let seg = 0, n = 0, matt = 0, steg = 0;
    return dt => {
      if (document.hidden || dt > .2 || window.STRID_LAS) return; seg += dt; n++;
      if (seg < 1.3) return; const fps = n / seg; seg = n = 0; if (++matt < 2) return;
      if (fps < 48 && steg < 1) { steg = 1; sank(q.tathet, true); } else if (fps < 42 && q.tathet > .7) { q.tathet *= .78; sank(q.tathet, true); } else if (fps < 20) enkel();
    };
  }
  return { ladda, bygg, kvalitet, vakt, SK };
})();
