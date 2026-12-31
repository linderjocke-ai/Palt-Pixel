/* Laserstriden i 3D: banan, astronauterna med skelett, vapen och effekter. Rörelserna kommer från Sprid ljuset (skelett.js). */
"use strict";
window.Strid3D = (function () {
  const K = window.Strid, SK = 11.4;
  let T = null, laddar = null, rend = null, delat = null;
  const kan = () => { try { return !!document.createElement("canvas").getContext("webgl2") && !!window.Skelett; } catch (e) { return false; } };
  function ladda() {
    if (!laddar) laddar = kan() ? import("./three.module.min.js").then(m => { T = m; delat = null; return true; }).catch(() => false) : Promise.resolve(false);
    return laddar;
  }

  /* ---------- Skelett och rörelser ---------- */
  const SKALA = { calf_l: .76, calf_r: .76, foot_l: .76, foot_r: .76, spine_01: .9, spine_02: .9, spine_03: .9, neck_01: .85, Head: .7, lowerarm_l: .84, lowerarm_r: .84, hand_l: .84, hand_r: .84 };
  const NED = { thigh_l: 1, thigh_r: 1, calf_l: 1, calf_r: 1, foot_l: 1, foot_r: 1, ball_l: 1, ball_r: 1, pelvis: 1 };
  function gorSkelett() {
    const D = window.Skelett, bin = atob(D.data), ut = new Int16Array(bin.length / 2);
    for (let i = 0; i < ut.length; i++) ut[i] = bin.charCodeAt(i * 2) | bin.charCodeAt(i * 2 + 1) << 8;
    const nr = {}; D.ben.forEach((b, i) => { nr[b[0]] = i; });
    const hoft = y => 0.1 + (y - 0.1) * 0.76;
    return { D, ut, nr, hoft, n: D.ben.length, ned: D.ben.map(b => !!NED[b[0]]) };
  }
  function gorBen(Q) {
    const rot = new T.Bone(); rot.quaternion.fromArray(Q.D.rot);
    const ben = Q.D.ben.map(b => { const x = new T.Bone(), s = SKALA[b[0]] || 1; x.position.fromArray(b[2]).multiplyScalar(s); x.quaternion.fromArray(b[3]); return x; });
    ben.forEach((x, i) => { const f = Q.D.ben[i][1]; (f < 0 ? rot : ben[f]).add(x); });
    ben[0].position.set(0, 0.05, Q.hoft(0.991)); rot.updateMatrixWorld(true);
    return { rot, ben };
  }
  // Läser ett klipp vid tiden t (0–1) och blandar in det i skelettets lokala rotationer.
  function lagg(Q, ut, klipp, t, vikt, urval) {
    const k = Q.D.klipp[klipp], f = Math.max(0, Math.min(k.n - 1.001, t * (k.n - 1))), a = f | 0, u = f - a, A = k.o + a * Q.n * 4, B = A + Q.n * 4, d = Q.ut;
    for (let i = 0; i < Q.n; i++) {
      if (urval && !urval(i)) continue;
      const o = i * 4; let s = 0;
      for (let j = 0; j < 4; j++) s += d[A + o + j] * d[B + o + j];
      const m = s < 0 ? -1 : 1; let x = d[A + o] * (1 - u) + d[B + o] * u * m, y = d[A + o + 1] * (1 - u) + d[B + o + 1] * u * m, z = d[A + o + 2] * (1 - u) + d[B + o + 2] * u * m, w = d[A + o + 3] * (1 - u) + d[B + o + 3] * u * m;
      const p = ut[o] * x + ut[o + 1] * y + ut[o + 2] * z + ut[o + 3] * w, l = (p < 0 ? -1 : 1) / Math.hypot(x, y, z, w); x *= l; y *= l; z *= l; w *= l;
      ut[o] += (x - ut[o]) * vikt; ut[o + 1] += (y - ut[o + 1]) * vikt; ut[o + 2] += (z - ut[o + 2]) * vikt; ut[o + 3] += (w - ut[o + 3]) * vikt;
    }
    const h = k.h, H = a * 3;
    return [h[H] * (1 - u) + h[H + 3] * u, h[H + 1] * (1 - u) + h[H + 4] * u, h[H + 2] * (1 - u) + h[H + 5] * u];
  }

  /* ---------- Formerna ---------- */
  const farg = (h, s = 1) => { const c = new T.Color(h); return [c.r * s, c.g * s, c.b * s]; };
  function ihop(delar, medBen) {
    let n = 0; const g = delar.map(d => { const x = d.geo.index ? d.geo.toNonIndexed() : d.geo; if (d.m) x.applyMatrix4(d.m); n += x.attributes.position.count; return x; });
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), I = medBen && new Uint16Array(n * 4), W = medBen && new Float32Array(n * 4);
    let o = 0;
    g.forEach((x, k) => {
      const c = x.attributes.position.count, f = delar[k].f; P.set(x.attributes.position.array, o * 3); N.set(x.attributes.normal.array, o * 3);
      for (let i = 0; i < c; i++) { C[(o + i) * 3] = f[0]; C[(o + i) * 3 + 1] = f[1]; C[(o + i) * 3 + 2] = f[2]; if (medBen) { I[(o + i) * 4] = delar[k].b; W[(o + i) * 4] = 1; } }
      o += c;
    });
    const ut = new T.BufferGeometry();
    ut.setAttribute("position", new T.BufferAttribute(P, 3)); ut.setAttribute("normal", new T.BufferAttribute(N, 3)); ut.setAttribute("color", new T.BufferAttribute(C, 3));
    if (medBen) { ut.setAttribute("skinIndex", new T.BufferAttribute(I, 4)); ut.setAttribute("skinWeight", new T.BufferAttribute(W, 4)); }
    return ut;
  }
  const M = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
  const klot = (r, a = 14, b = 10) => new T.SphereGeometry(r, a, b);
  const lada = (x, y, z) => new T.BoxGeometry(x, y, z);
  const ror = (a, b, l, s = 10) => new T.CylinderGeometry(a, b, l, s);
  function lem(a, b, r) {
    const v = new T.Vector3().subVectors(b, a), l = v.length();
    return { geo: new T.CapsuleGeometry(r, l * 0.82, 3, 9), m: new T.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()), new T.Vector3(1, 1, 1)) };
  }
  function astronaut(Q, lagfarg) {
    const { ben } = gorBen(Q), p = n => new T.Vector3().setFromMatrixPosition(ben[Q.nr[n]].matrixWorld);
    const LAG = farg(lagfarg), VIT = farg("#f4f1ff"), MORK = farg("#2a2350"), GRA = farg("#a79fd0"), GLO = farg(lagfarg, 3.2), D = [];
    const till = (namn, geo, m, f) => D.push({ geo, m, f, b: Q.nr[namn] });
    const h = p("pelvis"), s2 = p("spine_02"), s3 = p("spine_03"), nk = p("neck_01"), hv = p("Head"), hy = hv.y + 0.2;
    till("pelvis", klot(1, 12, 8), M(h.x, h.y + 0.02, 0, .19, .15, .16), LAG);
    till("spine_01", ror(.185, .185, .075, 14), M(0, p("spine_01").y, -.01), MORK);
    till("spine_02", klot(1), M(0, s2.y + .02, 0, .2, .17, .165), VIT);
    till("spine_03", klot(1), M(0, s3.y + .03, 0, .245, .2, .19), LAG);
    till("spine_03", lada(.2, .12, .05), M(0, s3.y + .02, .175, 1, 1, 1, -.12), MORK);
    till("spine_03", lada(.05, .045, .03), M(-.05, s3.y + .03, .2, 1, 1, 1, -.12), farg("#ffe27a", 2.6));
    till("spine_03", lada(.05, .045, .03), M(.05, s3.y + .03, .2, 1, 1, 1, -.12), GLO);
    till("spine_03", new T.CapsuleGeometry(.12, .14, 3, 8), M(.1, s3.y - .02, -.2), VIT);
    till("spine_03", new T.CapsuleGeometry(.12, .14, 3, 8), M(-.1, s3.y - .02, -.2), VIT);
    till("spine_03", lada(.24, .07, .1), M(0, s3.y + .05, -.27), LAG);
    till("spine_03", ror(.05, .075, .07, 8), M(.1, s3.y - .23, -.2), GLO);
    till("spine_03", ror(.05, .075, .07, 8), M(-.1, s3.y - .23, -.2), GLO);
    till("neck_01", new T.TorusGeometry(.14, .045, 6, 14), M(0, nk.y + .02, 0, 1, 1, 1, Math.PI / 2), GRA);
    // Hjälmen lutas lite uppåt, så att ansiktet syns från kameran.
    const luta = new T.Matrix4().makeTranslation(0, hy, 0).multiply(new T.Matrix4().makeRotationX(-.34)), hj = (geo, m, f) => till("Head", geo, m.premultiply(luta), f);
    hj(klot(.3, 22, 16), M(0, 0, 0), VIT);
    hj(new T.SphereGeometry(.312, 18, 9, Math.PI / 2 - 1.02, 2.04, 1.08, .92), M(0, 0, 0), GRA);
    hj(new T.SphereGeometry(.318, 18, 9, Math.PI / 2 - .92, 1.84, 1.17, .74), M(0, 0, 0), farg("#15103a"));
    hj(new T.TorusGeometry(.292, .042, 6, 22, Math.PI * .98), M(0, 0, 0, 1, 1, 1, 0, Math.PI / 2, 0).multiply(new T.Matrix4().makeRotationZ(.42)), LAG);
    [-1, 1].forEach(k => {
      hj(klot(.056, 10, 8), M(k * .105, .035, .3, 1, 1.35, .5), GLO);
      hj(ror(.11, .11, .08, 12), M(k * .3, -.01, 0, 1, 1, 1, 0, 0, Math.PI / 2), LAG);
    });
    hj(ror(.013, .013, .15, 5), M(.2, .3, -.06, 1, 1, 1, 0, 0, -.35), GRA);
    hj(klot(.045, 8, 6), M(.232, .39, -.06), GLO);
    ["l", "r"].forEach(k => {
      const a = p("upperarm_" + k), b = p("lowerarm_" + k), c = p("hand_" + k), v = Math.sign(c.x);
      till("upperarm_" + k, klot(.115, 10, 8), M(a.x, a.y, a.z), LAG);
      let l = lem(a, b, .072); till("upperarm_" + k, l.geo, l.m, VIT);
      l = lem(b, c, .078); till("lowerarm_" + k, l.geo, l.m, VIT);
      till("lowerarm_" + k, ror(.092, .092, .07, 10), M(c.x - v * .07, c.y, c.z, 1, 1, 1, 0, 0, Math.PI / 2), LAG);
      till("hand_" + k, klot(.09, 10, 8), M(c.x + v * .05, c.y, c.z), MORK);
      const t = p("thigh_" + k), u = p("calf_" + k), f = p("foot_" + k), bo = p("ball_" + k);
      l = lem(t, u, .105); till("thigh_" + k, l.geo, l.m, LAG);
      till("calf_" + k, klot(.1, 10, 8), M(u.x, u.y, u.z + .015), MORK);
      l = lem(u, f, .09); till("calf_" + k, l.geo, l.m, VIT);
      till("foot_" + k, klot(1, 10, 8), M(f.x, .085, (f.z + bo.z) / 2 + .02, .108, .09, .19), MORK);
      till("foot_" + k, ror(.115, .115, .05, 10), M(f.x, f.y + .06, f.z), LAG);
    });
    return ihop(D, true);
  }
  // Vapnen byggs längs z-axeln, greppet i origo.
  function vapenform(id) {
    const V = farg("#efeaff"), G = farg("#6a5fa8"), S = farg("#241d4a"), F = K.vapen.find(v => v.id === id).farg, L = farg(F, 2.4), l = farg(F), D = [], t = (geo, m, f) => D.push({ geo, m, f }), z = Math.PI / 2;
    if (id === "bomb") { t(klot(.17, 12, 10), M(0, .06, .06), S); t(new T.TorusGeometry(.172, .024, 6, 16), M(0, .06, .06), L); t(ror(.05, .05, .08, 8), M(0, .24, .06), G); t(klot(.04, 6, 6), M(0, .31, .06), farg("#ffe27a", 3)); return ihop(D); }
    t(lada(.1, .17, .09), M(0, -.09, -.06, 1, 1, 1, .25), S);
    if (id === "blaster") { t(lada(.13, .15, .42), M(0, .03, .12), V); t(ror(.05, .062, .2, 10), M(0, .04, .4, 1, 1, 1, z), G); t(lada(.137, .04, .26), M(0, .05, .1), farg("#4cc9f0", 2)); t(klot(.045, 8, 6), M(0, .04, .5), farg("#ffffff", 2)); }
    if (id === "auto") { t(lada(.14, .16, .5), M(0, .03, .12), S); [0, 1, 2].forEach(i => { const a = i * 2.09; t(ror(.032, .032, .42, 7), M(Math.cos(a) * .045, .04 + Math.sin(a) * .045, .52, 1, 1, 1, z), V); }); t(ror(.13, .13, .12, 14), M(0, -.12, .16, 1, 1, 1, 0, 0, z), l); t(lada(.146, .035, .3), M(0, .07, .1), L); }
    if (id === "salva") { t(lada(.1, .13, .68), M(0, .03, .2), V); t(ror(.032, .032, .42, 8), M(0, .05, .68, 1, 1, 1, z), S); t(ror(.05, .05, .24, 8), M(0, .15, .1, 1, 1, 1, z), S); t(klot(.045, 8, 6), M(0, .15, .23), L); [0, 1, 2].forEach(i => t(lada(.106, .05, .04), M(0, .03, .1 + i * .12), L)); }
    if (id === "hagel") { t(lada(.15, .15, .4), M(0, .02, .08), farg("#9a5b2e")); t(ror(.055, .055, .5, 9), M(.056, .06, .42, 1, 1, 1, z), S); t(ror(.055, .055, .5, 9), M(-.056, .06, .42, 1, 1, 1, z), S); t(ror(.07, .07, .05, 9), M(.056, .06, .65, 1, 1, 1, z), L); t(ror(.07, .07, .05, 9), M(-.056, .06, .65, 1, 1, 1, z), L); }
    if (id === "laser") { t(ror(.1, .13, .46, 12), M(0, .04, .1, 1, 1, 1, z), V); t(ror(.045, .075, .34, 10), M(0, .04, .5, 1, 1, 1, z), S); [0, 1, 2].forEach(i => t(new T.TorusGeometry(.1 - i * .014, .018, 6, 14), M(0, .04, .36 + i * .11), L)); t(klot(.06, 10, 8), M(0, .04, .69), L); }
    if (id === "blixt") { t(lada(.15, .17, .34), M(0, .03, .06), G); t(ror(.03, .03, .44, 8), M(0, .04, .42, 1, 1, 1, z), V); [0, 1, 2, 3].forEach(i => t(new T.TorusGeometry(.105 - i * .015, .02, 6, 12), M(0, .04, .28 + i * .09), i % 2 ? V : L)); t(klot(.075, 10, 8), M(0, .04, .67), L); }
    return ihop(D);
  }
  // Räknar ut hur armarna ska böjas för att hålla vapnet, i förhållande till bröstkorgen.
  function siktarmar(Q, mal_) {
    const { ben, rot } = gorBen(Q), ut = {}, W = i => { const q = new T.Quaternion(); ben[i].getWorldQuaternion(q); return q; }, P = i => new T.Vector3().setFromMatrixPosition(ben[i].matrixWorld);
    const s3 = P(Q.nr.spine_03), grepp = new T.Vector3(-.1, s3.y - .06, .37);
    (mal_ ? mal_(s3) : [["r", grepp.clone().add(new T.Vector3(-.01, -.07, -.09)), new T.Vector3(-.75, -1, -.2)], ["l", grepp.clone().add(new T.Vector3(.075, -.03, .13)), new T.Vector3(.9, -1, 0)]]).forEach(([k, mal, pol]) => {
      const u = Q.nr["upperarm_" + k], n = Q.nr["lowerarm_" + k], h = Q.nr["hand_" + k], S = P(u), E = P(n), H = P(h), a = S.distanceTo(E), b = E.distanceTo(H);
      const r = mal.clone().sub(S), d = Math.min(r.length(), (a + b) * .995); r.normalize();
      const x = (a * a - b * b + d * d) / (2 * d), y = Math.sqrt(Math.max(0, a * a - x * x)), pp = pol.clone().addScaledVector(r, -pol.dot(r)).normalize();
      const E2 = S.clone().addScaledVector(r, x).addScaledVector(pp, y), H2 = S.clone().addScaledVector(r, d);
      const vrid = (fran, till, q) => new T.Quaternion().setFromUnitVectors(fran.normalize(), till.normalize()).multiply(q);
      const q1 = vrid(E.clone().sub(S), E2.clone().sub(S), W(u)), q2 = vrid(H.clone().sub(E), H2.clone().sub(E2), W(n));
      ut[u] = W(Q.nr["clavicle_" + k]).invert().multiply(q1); ut[n] = q1.clone().invert().multiply(q2);
    });
    ut.vapen = ben[Q.nr.spine_03].matrixWorld.clone().invert().multiply(new T.Matrix4().makeTranslation(grepp.x, grepp.y, grepp.z));
    void rot; return ut;
  }

  function gemensamt() {
    if (delat) return delat;
    const Q = gorSkelett();
    delat = {
      Q, arm: siktarmar(Q), kropp: K.lag.map(l => astronaut(Q, l.farg)), vapen: K.vapen.map(v => vapenform(v.id)),
      lam: new T.MeshLambertMaterial({ vertexColors: true }), klot: klot(1, 20, 14), ring: new T.RingGeometry(.8, 1, 28).rotateX(-Math.PI / 2), skiva: new T.CircleGeometry(1, 18).rotateX(-Math.PI / 2),
      ror: new T.CylinderGeometry(1, 1, 1, 10, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5), pelare: new T.CylinderGeometry(1, 1, 1, 18, 1, true).translate(0, .5, 0), bilder: {}
    };
    return delat;
  }

  /* ---------- En match ---------- */
  function bygg(ram, S, vy) {
    const D = gemensamt(), Q = D.Q, J = S.strid, vagg = K.banor[J.karta], svag = vy.svag, tv = vy.tv;
    if (!rend) { rend = new T.WebGLRenderer({ antialias: !svag, alpha: true, powerPreference: "high-performance" }); rend.setClearColor(0, 0); }
    ram.insertBefore(rend.domElement, ram.firstChild); rend.domElement.className = "scen";
    const scen = new T.Scene(), kam = new T.PerspectiveCamera(13, 1, 50, 4000), slask = [];
    scen.add(new T.HemisphereLight("#dcd6ff", "#4a3488", 2.1));
    const sol = new T.DirectionalLight("#fff3dc", 2.3); sol.position.set(-60, 120, 70); scen.add(sol);
    const eget = x => { slask.push(x); return x; };
    const sken = (f, o = 1) => new T.MeshBasicMaterial({ color: f, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
    const glod = (f, o = 1) => eget(sken(f, o));

    /* banan */
    (function bana() {
      const c = document.createElement("canvas"), z = svag ? 6 : 8; c.width = K.B * z; c.height = K.H * z;
      const g = c.getContext("2d"); g.scale(z, z);
      const gr = g.createLinearGradient(0, 0, K.B, 0); gr.addColorStop(0, "#6b4030"); gr.addColorStop(.2, "#3b2d78"); gr.addColorStop(.8, "#322d7c"); gr.addColorStop(1, "#1f5a86");
      g.fillStyle = gr; g.fillRect(0, 0, K.B, K.H);
      for (let x = 0; x < K.B; x += 10) for (let y = 0; y < K.H; y += 10) { const n = (x * 7 + y * 13) % 17; g.fillStyle = n < 5 ? "#ffffff0b" : n > 13 ? "#0000001a" : "#0000"; g.fillRect(x + .3, y + .3, 9.4, 9.4); }
      g.strokeStyle = "#0b083055"; g.lineWidth = .45; g.beginPath(); for (let x = 0; x <= K.B; x += 10) { g.moveTo(x, 0); g.lineTo(x, K.H); } for (let y = 0; y <= K.H; y += 10) { g.moveTo(0, y); g.lineTo(K.B, y); } g.stroke();
      [0, 1].forEach(l => {
        const f = K.lag[l].farg, x = l ? K.B - 18 : 0; g.globalAlpha = .26; g.fillStyle = f; g.fillRect(x, 0, 18, K.H);
        g.globalAlpha = .5; for (let y = -10; y < K.H; y += 9) { g.beginPath(); const a = l ? x : x + 15; g.moveTo(a, y); g.lineTo(a + 3, y + 4); g.lineTo(a + 3, y + 8); g.lineTo(a, y + 4); g.fill(); } g.globalAlpha = 1;
      });
      g.strokeStyle = "#b8a9ff77"; g.lineWidth = .9; g.beginPath(); g.arc(K.B / 2, K.H / 2, 24, 0, 7); g.moveTo(K.B / 2, 0); g.lineTo(K.B / 2, K.H / 2 - 24); g.moveTo(K.B / 2, K.H / 2 + 24); g.lineTo(K.B / 2, K.H); g.stroke();
      g.shadowColor = "#06041ccc"; g.shadowBlur = 3.2 * z; g.fillStyle = "#0a0726"; vagg.forEach(v => { g.shadowOffsetX = 1.4 * z; g.shadowOffsetY = -.6 * z; g.fillRect(v[0], v[1], v[2], v[3]); });
      const tx = eget(new T.CanvasTexture(c)); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = svag ? 1 : 4;
      const golv = new T.Mesh(eget(new T.PlaneGeometry(K.B, K.H).rotateX(-Math.PI / 2)), eget(new T.MeshBasicMaterial({ map: tx }))); golv.position.set(K.B / 2, 0, K.H / 2); scen.add(golv);
      const d = [], S1 = farg("#5243a8"), S2 = farg("#9484f0"), LJ = farg("#b9a9ff", .95);
      const platta = (x, y, w, h, hojd, r, f, y0) => {
        const s = new T.Shape(); s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
        d.push({ geo: new T.ExtrudeGeometry(s, { depth: hojd, bevelEnabled: false, curveSegments: 3 }), m: new T.Matrix4().makeRotationX(Math.PI / 2).premultiply(new T.Matrix4().makeTranslation(0, y0 + hojd, 0)), f });
      };
      vagg.forEach(([x, y, w, h]) => { platta(x, y, w, h, 5.4, 1.3, S1, 0); platta(x - .35, y - .35, w + .7, h + .7, 1.1, 1.5, S2, 5.4); if (Math.min(w, h) > 4) platta(x + 1.5, y + 1.5, w - 3, h - 3, .25, .6, LJ, 6.45); });
      platta(-2.4, -2.4, K.B + 4.8, K.H + 4.8, 4, 4, farg("#2b2166"), -4.6);
      [[-2.4, -2.4, K.B + 4.8, 1.7], [-2.4, K.H + .7, K.B + 4.8, 1.7]].forEach(q => platta(q[0], q[1], q[2], q[3], 1.8, .7, farg("#7d6ce0"), -.6));
      [0, 1].forEach(l => platta(l ? K.B + .7 : -2.4, -2.4, 1.7, K.H + 4.8, 1.8, .7, farg(K.lag[l].farg, 1.5), -.6));
      scen.add(new T.Mesh(eget(ihop(d)), D.lam));
    })();

    /* återanvända former: skott, gnistor, fläckar, skuggor */
    const O = new T.Object3D(), F = new T.Color(), VIT = new T.Color("#ffffff");
    const hop = (geo, mat, n) => { const m = new T.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.setColorAt(0, VIT); scen.add(m); slask.push(m); return m; };
    const MAXS = svag ? 60 : 160, MAXF = svag ? 50 : 110;
    const bult = hop(eget(new T.CapsuleGeometry(.62, 3.4, 2, 6).rotateX(Math.PI / 2)), eget(new T.MeshBasicMaterial()), 90), gloria = hop(eget(new T.CapsuleGeometry(1.5, 4.6, 2, 7).rotateX(Math.PI / 2)), glod("#ffffff", .32), 90);
    const smul = hop(eget(new T.IcosahedronGeometry(1, 0)), eget(new T.MeshBasicMaterial()), MAXS);
    const flack = hop(D.skiva, eget(new T.MeshBasicMaterial({ transparent: true, opacity: .42, depthWrite: false })), MAXF); flack.renderOrder = 1;
    const skugga = hop(D.skiva, eget(new T.MeshBasicMaterial({ color: "#05031a", transparent: true, opacity: .42, depthWrite: false })), 24); skugga.renderOrder = 2;
    let smulor = [], flackNr = 0, skak = 0, tid = 0;
    const effekter = [], fig = {}, kraft = {}, blixtar = [];
    const tillf = (o, liv, fn) => { scen.add(o); effekter.push({ o, liv, t: 0, fn }); };
    function gnistor(x, y, h, f, n, v, upp = 1, s = .7) { const c = new T.Color(f); for (let i = 0; i < (svag ? Math.ceil(n / 2) : n) && smulor.length < MAXS; i++) { const a = Math.random() * 6.28, q = v * (.3 + Math.random() * .7); smulor.push({ x, y: h, z: y, vx: Math.cos(a) * q, vz: Math.sin(a) * q, vy: (4 + Math.random() * v * .8) * upp, l: 1, s: s * (.6 + Math.random()), c }); } }
    function farglagg(x, y, f, n, r, st) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, d = Math.random() * r; O.position.set(x + Math.cos(a) * d, .06 + (flackNr % 40) * .0015, y + Math.sin(a) * d); O.rotation.set(0, 0, 0); O.scale.setScalar(st * (.3 + Math.random())); O.updateMatrix(); const k = flackNr++ % MAXF; flack.setMatrixAt(k, O.matrix); flack.setColorAt(k, F.set(f)); flack.count = Math.min(MAXF, flackNr); } flack.instanceMatrix.needsUpdate = true; if (flack.instanceColor) flack.instanceColor.needsUpdate = true; }
    function ring(x, y, f, r, liv, h = .5) { const m = new T.Mesh(D.ring, sken(f, .9)); m.position.set(x, h, y); tillf(m, liv, u => { m.scale.setScalar(.5 + r * (1 - (1 - u) * (1 - u))); m.material.opacity = .9 * (1 - u); }); }
    function boll(x, y, h, f, r, liv) { const m = new T.Mesh(D.klot, sken(f, .6)); m.position.set(x, h, y); tillf(m, liv, u => { m.scale.setScalar(r * (.3 + .7 * Math.sqrt(u))); m.material.opacity = .6 * (1 - u); }); }
    function pelare(x, y, f, r, liv) { const m = new T.Mesh(D.pelare, sken(f, .5)); m.position.set(x, 0, y); tillf(m, liv, u => { m.scale.set(r * (1 - u * .8), 46, r * (1 - u * .8)); m.material.opacity = .55 * (1 - u); }); }

    /* astronauterna */
    const A3 = new T.Vector3(), E3 = new T.Euler(), q0 = new T.Quaternion(), q1 = new T.Quaternion(), Y = new T.Vector3(0, 1, 0);
    function nyFig(g) {
      const { rot, ben } = gorBen(Q), kropp = new T.SkinnedMesh(D.kropp[g.lag], D.lam); kropp.frustumCulled = false; kropp.add(rot); kropp.bind(new T.Skeleton(ben));
      const grupp = new T.Group(); grupp.add(kropp); grupp.scale.setScalar(SK); scen.add(grupp);
      const vapen = new T.Mesh(D.vapen[0], D.lam); D.arm.vapen.decompose(vapen.position, vapen.quaternion, vapen.scale); vapen.frustumCulled = false; ben[Q.nr.spine_03].add(vapen);
      const bubbla = new T.Mesh(D.klot, glod("#4cc9f0", .25)); bubbla.position.y = .68; bubbla.scale.set(.72, .82, .72); bubbla.visible = false; grupp.add(bubbla);
      const markring = new T.Mesh(D.ring, eget(new T.MeshBasicMaterial({ color: K.lag[g.lag].farg, transparent: true, opacity: .8, depthWrite: false }))); markring.position.y = .02; markring.scale.setScalar(g.jag ? .55 : .46); grupp.add(markring);
      const stral = [new T.Mesh(D.ror, glod("#ff4fd8", .45)), new T.Mesh(D.ror, eget(new T.MeshBasicMaterial({ color: "#ffffff" })))]; stral.forEach(s => { s.visible = false; scen.add(s); });
      return { grupp, ben, vapen, vapenSkala: vapen.scale.x, bubbla, markring, stral, rot: new Float32Array(Q.n * 4), fas: Math.random(), kick: 0, traff: 1, kast: 1, fall: -1, rull: -1, upp: 1, fart: 0, hoft: 0, v: -1, m: 1 };
    }
    // Hela kroppen räknas ut här: benen följer farten, höften springriktningen, överkroppen siktet.
    function animera(g, o, dt) {
      const fart = Math.hypot(g.vx, g.vy), R = o.rot, ned = i => Q.ned[i], upp = i => !Q.ned[i];
      o.fart += (Math.min(1.6, fart / K.FART) - o.fart) * Math.min(1, dt * 12);
      let rel = 0, bak = 1;
      if (fart > 3) { rel = Math.atan2(Math.sin(Math.atan2(g.vy, g.vx) - g.a), Math.cos(Math.atan2(g.vy, g.vx) - g.a)); if (Math.abs(rel) > 1.75) { rel -= Math.sign(rel) * Math.PI; bak = -1; } }
      o.hoft += (rel - o.hoft) * Math.min(1, dt * 10);
      const spr = Math.max(0, Math.min(1, (o.fart - .5) * 1.5)), ga = Math.min(1, o.fart * 1.25);
      o.fas = (o.fas + dt * bak * (1.6 + spr * .75) * Math.max(.55, o.fart) + 1) % 1; o.lugn = ((o.lugn || 0) + dt / 2.5) % 1;
      let h = lagg(Q, R, "idle", o.lugn, 1), k;
      if (ga > .02) { k = lagg(Q, R, "jogg", o.fas, ga); h = h.map((x, i) => x + (k[i] - x) * ga); if (spr) { k = lagg(Q, R, "sprint", o.fas, spr); h = h.map((x, i) => x + (k[i] - x) * spr); } }
      let arm = 1;
      if (o.traff < 1) { o.traff += dt / .34; lagg(Q, R, "traff", Math.min(1, o.traff), .75 * Math.sin(Math.min(1, o.traff) * Math.PI), upp); arm = .7; }
      if (o.kast < 1) { o.kast += dt / .42; lagg(Q, R, "kast", Math.min(1, o.kast), 1, upp); arm = 0; }
      if (o.rull >= 0) { o.rull += dt / (K.rulla.tid / 1000 * 1.15); if (o.rull >= 1) o.rull = -1; else { const w = Math.min(1, (1 - o.rull) * 5); k = lagg(Q, R, "rulla", .12 + o.rull * .74, w); h = h.map((x, i) => x + (k[i] - x) * w); arm = 1 - w; o.hoft = 0; } }
      if (o.fall >= 0) { o.fall += dt / 1.5; k = lagg(Q, R, "fall", Math.min(1, o.fall), 1); h = k; arm = 0; o.hoft *= .8; }
      o.arm = (o.arm == null ? 1 : o.arm) + (arm - (o.arm == null ? 1 : o.arm)) * Math.min(1, dt * 16);
      for (let i = 0; i < Q.n; i++) o.ben[i].quaternion.set(R[i * 4], R[i * 4 + 1], R[i * 4 + 2], R[i * 4 + 3]).normalize();
      o.ben[0].position.set(h[0] * .8, -h[2] * .8, Q.hoft(h[1]));
      // Höften vrids mot springriktningen och ryggraden vrids tillbaka mot siktet.
      if (Math.abs(o.hoft) > .01) {
        o.ben[0].quaternion.premultiply(q0.setFromAxisAngle(A3.set(0, 0, 1), -o.hoft));
        const s = q1.setFromAxisAngle(Y, o.hoft / 3); [1, 2, 3].forEach(i => o.ben[i].quaternion.multiply(s));
      }
      for (const i in D.arm) if (i !== "vapen") o.ben[i].quaternion.slerp(D.arm[i], o.arm);
      if (o.arm > .5) [Q.nr.clavicle_l, Q.nr.clavicle_r].forEach(i => o.ben[i].quaternion.slerp(q0.fromArray(Q.D.ben[i][3]), o.arm * .8));
      o.kick = Math.max(0, o.kick - dt * 7);
      if (o.kick) o.ben[3].quaternion.multiply(q0.setFromEuler(E3.set(-.16 * o.kick, 0, 0)));
      o.vapen.position.copy(o.vapen.hem || (o.vapen.hem = o.vapen.position.clone())); o.vapen.translateZ(-.09 * o.kick);
    }

    function rita(dt, figurer, skott) {
      tid += dt; let ns = 0;
      const blob = (x, y, r) => { if (ns < 24) { O.position.set(x, .12, y); O.rotation.set(0, 0, 0); O.scale.set(r, 1, r); O.updateMatrix(); skugga.setMatrixAt(ns++, O.matrix); } };
      for (const id in figurer) {
        const g = figurer[id], o = fig[id] || (fig[id] = nyFig(g)), f = g.f, ute = f & 1;
        if (ute && o.fall < 0) o.fall = 0; if (!ute && o.fall >= 0) { o.fall = -1; o.upp = 0; }
        if ((f & 32) && o.rull < 0 && !ute) o.rull = 0;
        o.upp = Math.min(1, o.upp + dt * 2.6);
        animera(g, o, dt);
        const borta = o.fall > 1.25 ? Math.max(0, 1 - (o.fall - 1.25) * 3) : 1, st = borta * (o.upp < 1 ? 1 + .35 * Math.sin(o.upp * Math.PI) - (1 - o.upp) : 1);
        o.grupp.position.set(g.x, 0, g.y); o.grupp.rotation.y = Math.atan2(Math.cos(g.a), Math.sin(g.a)); o.grupp.scale.setScalar(Math.max(.001, SK * st)); o.grupp.visible = st > .02;
        if (o.v !== g.v) { if (o.v >= 0 && g.v) ring(g.x, g.y, K.vapen[g.v].farg, 9, .4); o.v = g.v; o.vapen.geometry = D.vapen[g.v]; }
        o.vapen.scale.setScalar(o.vapenSkala * (f & 8 ? 1.45 : 1.12)); o.vapen.visible = !ute && o.kast >= .6;
        if (!ute) blob(g.x, g.y, 4.4 * st);
        // sköldar
        const sk = f & 128 ? 2 : f & 512 ? 1 : f & 2 ? 3 : 0, b = o.bubbla; b.visible = !!sk && !ute;
        if (sk) { b.material.color.set(sk === 2 ? "#e6d4ff" : sk === 1 ? "#4cc9f0" : "#ffffff"); b.material.opacity = (sk === 2 ? .27 : sk === 1 ? .22 : .1) + Math.sin(tid * 9) * .05; b.rotation.y = tid * 2; }
        o.markring.material.opacity = f & 8 ? .7 + Math.sin(tid * 14) * .3 : g.jag ? 1 : .6; o.markring.material.color.set(f & 8 ? "#ff4d4d" : g.jag ? "#ffffff" : K.lag[g.lag].farg);
        if (!ute && Math.random() < dt * 30) { if (f & 4) gnistor(g.x, g.y, 1.5, "#3ddc97", 1, 5, .4); if (f & 16) gnistor(g.x, g.y, 4, "#ffb03a", 1, 5, 1.6, .9); if (f & 256) gnistor(g.x, g.y, 8, "#9ff6ff", 1, 9, .5, .5); if (f & 8) gnistor(g.x, g.y, 3, "#ff6a5a", 1, 5, 1); }
        // laserstrålen
        const l = !ute && K.vapen[g.v].id === "laser" ? g.ex : 0; o.stral.forEach((s, i) => { s.visible = l > 0; if (l > 0) { const r = (i ? .42 : 1.5) * (f & 8 ? 1.6 : 1) * (.85 + Math.random() * .3); s.position.set(g.x + Math.cos(g.a) * 6.5, 7, g.y + Math.sin(g.a) * 6.5); s.rotation.y = o.grupp.rotation.y; s.scale.set(r, r, Math.max(.1, l - 6.5)); } });
        if (l > 0) { o.kick = .5; if (Math.random() < dt * 40) gnistor(g.x + Math.cos(g.a) * l, g.y + Math.sin(g.a) * l, 7, "#ff9be9", 2, 14); }
      }
      for (const id in fig) if (!figurer[id]) { const o = fig[id]; scen.remove(o.grupp); o.stral.forEach(s => scen.remove(s)); delete fig[id]; }
      let n = 0;
      for (const k in skott) {
        const s = skott[k]; if (n >= 90) break;
        O.position.set(s.x, 7, s.y); O.rotation.set(0, Math.atan2(s.vx, s.vy), 0); O.scale.setScalar(s.v === 1 ? .8 : s.v === 3 ? .62 : 1); O.updateMatrix();
        bult.setMatrixAt(n, O.matrix); gloria.setMatrixAt(n, O.matrix); F.set(K.lag[s.lag].farg); gloria.setColorAt(n, F); bult.setColorAt(n, F.lerp(VIT, .55)); n++;
      }
      [bult, gloria].forEach(m => { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
      smulor = smulor.filter(p => (p.l -= dt * 1.8) > 0); n = 0;
      for (const p of smulor) { p.vy -= 55 * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; if (p.y < .4) { p.y = .4; p.vy *= -.4; } O.position.set(p.x, p.y, p.z); O.rotation.set(p.l * 6, p.l * 5, 0); O.scale.setScalar(p.s * p.l); O.updateMatrix(); smul.setMatrixAt(n, O.matrix); smul.setColorAt(n, p.c); n++; }
      smul.count = n; smul.instanceMatrix.needsUpdate = true; if (smul.instanceColor) smul.instanceColor.needsUpdate = true;
      for (let i = effekter.length; i--;) { const e = effekter[i]; e.t += dt; if (e.t >= e.liv) { scen.remove(e.o); if (e.o.material && e.o.material.dispose) e.o.material.dispose(); if (e.klar) e.klar(); effekter.splice(i, 1); } else { e.fn(e.t / e.liv); if (e.skugga) blob(e.o.position.x, e.o.position.z, 2.2); } }
      for (const k in kraft) { const e = kraft[k]; e.t += dt; const s = Math.min(1, e.t * 4); e.bild.position.y = 7 + Math.sin(tid * 3 + e.fas) * 1.1; e.bild.scale.setScalar(8.6 * s); e.ring.scale.setScalar(5 + Math.sin(tid * 4 + e.fas) * .5); blob(e.x, e.y, 3); }
      skugga.count = ns; skugga.instanceMatrix.needsUpdate = true;
      skak = Math.max(0, skak - dt * 3); kam.position.copy(kampos); kam.position.x += flytt[0]; kam.position.z += flytt[1]; if (skak) kam.position.add(A3.set((Math.random() - .5) * 5 * skak, 0, (Math.random() - .5) * 5 * skak));
      rend.render(scen, kam);
    }

    /* blixtar ritas som sicksackband */
    function blixt(p, f) {
      const delar = [];
      for (let i = 0; i + 3 < p.length; i += 2) delar.push([p[i], p[i + 1], p[i + 2], p[i + 3]]);
      const steg = 7, n = delar.length * steg * 2, geo = new T.BufferGeometry(), P = new Float32Array(n * 18); geo.setAttribute("position", new T.BufferAttribute(P, 3));
      const m = new T.Mesh(geo, sken("#d6fbff", 1)); m.frustumCulled = false;
      const nytt = () => {
        let o = 0;
        for (const [x1, y1, x2, y2] of delar) for (let s = 0; s < 2; s++) {
          const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; let ax = x1, ay = y1; const b = s ? .28 : .6;
          for (let i = 1; i <= steg; i++) { const u = i / steg, j = i === steg ? 0 : (Math.random() - .5) * 5.5, bx = x1 + dx * u + nx * j, by = y1 + dy * u + ny * j; [[ax - nx * b, ay - ny * b], [ax + nx * b, ay + ny * b], [bx + nx * b, by + ny * b], [ax - nx * b, ay - ny * b], [bx + nx * b, by + ny * b], [bx - nx * b, by - ny * b]].forEach(q => { P[o++] = q[0]; P[o++] = 7.5; P[o++] = q[1]; }); ax = bx; ay = by; }
        }
        geo.attributes.position.needsUpdate = true;
      };
      nytt(); let r = 0; tillf(m, .24, u => { if (++r % 2) nytt(); m.material.opacity = 1 - u * u; }); effekter[effekter.length - 1].klar = () => geo.dispose();
      for (let i = 2; i + 1 < p.length; i += 2) { gnistor(p[i], p[i + 1], 7, "#bff6ff", 9, 20); boll(p[i], p[i + 1], 7, "#7df9ff", 5, .22); }
      void f;
    }

    function handelse(e, figurer) {
      const o = i => fig[i];
      if (e[0] === "s") {
        const skytt = Object.keys(figurer).find(i => figurer[i].lag === e[6] && Math.hypot(figurer[i].x - e[2], figurer[i].y - e[3]) < 9);
        if (skytt && o(skytt)) o(skytt).kick = e[7] === 1 ? .55 : 1;
        boll(e[2], e[3], 7, "#fff0b8", e[7] === 3 ? 3.4 : 2.4, .09);
      } else if (e[0] === "t") {
        gnistor(e[2], e[3], 7, e[5] ? "#ffffff" : K.lag[e[4]].farg, e[1] ? 9 : 4, 20);
        if (e[5]) { ring(e[2], e[3], e[5] === 2 ? "#e6d4ff" : "#9fe8ff", 6, .3, 7); return; }
        farglagg(e[2], e[3], K.lag[e[4]].farg, 2, 3, 1.1);
        const i = Object.keys(figurer).find(k => figurer[k].lag !== e[4] && Math.hypot(figurer[k].x - e[2], figurer[k].y - e[3]) < 9);
        if (i && o(i) && o(i).traff > .7) o(i).traff = 0;
      } else if (e[0] === "l") blixt(e[2], e[1]);
      else if (e[0] === "g") {
        const b = new T.Mesh(D.vapen[6], D.lam), liv = K.bombtid / 1000, m = new T.Mesh(D.ring, sken("#ff5470", .9)); b.scale.setScalar(11);
        m.position.set(e[4], .4, e[5]); tillf(m, liv, u => { m.scale.setScalar(14 - 7 * u); m.material.opacity = .35 + .5 * Math.abs(Math.sin(u * 14)); });
        scen.add(b); effekter.push({ o: { get position() { return b.position; }, isObject3D: true }, skugga: true, liv, t: 0, fn: u => { b.position.set(e[2] + (e[4] - e[2]) * u, 8 * (1 - u) + 74 * u * (1 - u), e[3] + (e[5] - e[3]) * u); b.rotation.set(u * 9, 0, u * 5); }, klar: () => scen.remove(b) });
        if (o(e[7])) o(e[7]).kast = 0;
      } else if (e[0] === "e") {
        boll(e[1], e[2], 2, "#ff8a2b", e[3], .4); boll(e[1], e[2], 2, "#ffe9a8", e[3] * .5, .2); ring(e[1], e[2], "#ff7a3d", e[3] * 1.35, .5);
        gnistor(e[1], e[2], 3, "#ffc53d", 26, 40, 1.4, 1.2); gnistor(e[1], e[2], 3, "#ff5470", 14, 30, 1.2, 1); farglagg(e[1], e[2], "#120b2e", 6, e[3] * .5, 4); skak = Math.max(skak, .8);
      } else if (e[0] === "u") {
        const l = figurer[e[2]] ? figurer[e[2]].lag : 0; gnistor(e[3], e[4], 7, K.lag[l].farg, 30, 34, 1.2, 1.1); gnistor(e[3], e[4], 7, "#ffe27a", 12, 26); ring(e[3], e[4], K.lag[l].farg, 17, .5); farglagg(e[3], e[4], K.lag[l].farg, 8, 7, 2.3); skak = Math.max(skak, .4);
      } else if (e[0] === "h") { const g = figurer[e[1]]; pelare(e[2], e[3], g ? K.lag[g.lag].farg : "#ffffff", 7, .8); ring(e[2], e[3], "#ffffff", 9, .5); }
      else if (e[0] === "b") { const g = figurer[e[1]]; if (g) { const f = (K.bonus[e[2]] || K.vapen.find(v => v.id === e[2])).farg; ring(g.x, g.y, f, 12, .5); pelare(g.x, g.y, f, 5, .5); gnistor(g.x, g.y, 5, f, 12, 16, 1.5); } }
      else if (e[0] === "x") { const g = figurer[e[1]]; if (g) { gnistor(g.x, g.y, 7, "#9fe8ff", 18, 26); ring(g.x, g.y, "#4cc9f0", 11, .35, 7); } }
    }
    function bild(typ) {
      if (D.bilder[typ]) return D.bilder[typ];
      const c = document.createElement("canvas"); c.width = c.height = 128; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
      const i = new Image(); i.onload = () => { c.getContext("2d").drawImage(i, 0, 0, 128, 128); t.needsUpdate = true; };
      i.src = "data:image/svg+xml," + encodeURIComponent(vy.ikon(typ).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" '));
      return D.bilder[typ] = t;
    }
    function bonusar(lista) {
      const kvar = lista.map(p => p[3]);
      Object.keys(kraft).forEach(n => { if (!kvar.includes(+n)) { scen.remove(kraft[n].bild); scen.remove(kraft[n].ring); delete kraft[n]; } });
      lista.forEach(p => {
        if (kraft[p[3]]) return;
        const f = (K.bonus[p[2]] || K.vapen.find(v => v.id === p[2])).farg, b = new T.Sprite(eget(new T.SpriteMaterial({ map: bild(p[2]), depthTest: false }))), r = new T.Mesh(D.ring, glod(f, .75)); b.renderOrder = 5;
        b.position.set(p[0], 7, p[1]); r.position.set(p[0], .3, p[1]); scen.add(b); scen.add(r); kraft[p[3]] = { bild: b, ring: r, t: 0, fas: p[3], x: p[0], y: p[1] }; pelare(p[0], p[1], f, 4, .7);
      });
    }

    /* kameran: hela banan ska alltid synas i ytan mellan marginalerna */
    const kampos = new T.Vector3(); let W = 1, HO = 1, L = vy.lage(), flytt = [0, 0], spel = [0, 0];
    function storlek(l, tathet) {
      L = l; W = Math.max(50, ram.clientWidth); HO = Math.max(50, ram.clientHeight);
      rend.setPixelRatio(tathet); rend.setSize(W, HO); kam.aspect = W / HO; kam.updateProjectionMatrix();
      const f = L.fram, lut = L.hog ? .5 : .62, C = new T.Vector3(K.B / 2, 0, K.H / 2), v = new T.Vector3(), yta = [W - L.marg.v - L.marg.h, HO - L.marg.t - L.marg.b];
      const horn = [], h = L.hoger, bredd = L.hog ? K.H : K.B, djup = L.hog ? K.B : K.H; spel = [0, 0]; flytt = [0, 0];
      if (L.utsnitt) {
        // Kameran visar en del av banan och följer spelaren. spel = hur långt den får flytta sig åt varje håll.
        const k = L.hog ? yta[0] / L.utsnitt : yta[1] / L.utsnitt / Math.cos(lut), b = Math.min(bredd + 6, yta[0] / k), d = Math.min(djup + 6, yta[1] / k / Math.cos(lut));
        spel = [Math.max(0, (bredd + 6 - b) / 2), Math.max(0, (djup + 6 - d) / 2)];
        [-1, 1].forEach(i => [-1, 1].forEach(j => horn.push([C.x + h[0] * b / 2 * i + f[0] * d / 2 * j, 0, C.z + h[1] * b / 2 * i + f[1] * d / 2 * j])));
      } else { [-2, K.B + 2].forEach(x => [-2, K.H + 2].forEach(y => { horn.push([x, 0, y]); })); [0, K.B].forEach(x => [0, K.H].forEach(y => horn.push([x, 10, y]))); }
      const satt = d => { kampos.set(C.x - f[0] * Math.sin(lut) * d, Math.cos(lut) * d, C.z - f[1] * Math.sin(lut) * d); kam.position.copy(kampos); kam.up.set(f[0], 0, f[1]); kam.lookAt(C); kam.updateMatrixWorld(true); let a = 9, b = -9, c = 9, e = -9; horn.forEach(h => { v.set(h[0], h[1], h[2]).project(kam); a = Math.min(a, v.x); b = Math.max(b, v.x); c = Math.min(c, v.y); e = Math.max(e, v.y); }); return [a, b, c, e]; };
      let lo = 100, hi = 3600, r; for (let i = 0; i < 26; i++) { const d = (lo + hi) / 2; r = satt(d); if ((r[1] - r[0]) / 2 * W > yta[0] || (r[3] - r[2]) / 2 * HO > yta[1]) lo = d; else hi = d; }
      r = satt(hi);
      kam.projectionMatrix.elements[8] -= (L.marg.v + yta[0] / 2) / W * 2 - 1 - (r[0] + r[1]) / 2; kam.projectionMatrix.elements[9] -= 1 - (L.marg.t + yta[1] / 2) / HO * 2 - (r[2] + r[3]) / 2;
      kam.projectionMatrixInverse.copy(kam.projectionMatrix).invert();
    }
    const V3 = new T.Vector3();
    return {
      rita, handelse, bonusar, storlek, namn: "3d",
      kamera(x, y) {
        const dx = x - K.B / 2, dy = y - K.H / 2, a = Math.max(-spel[0], Math.min(spel[0], dx * L.hoger[0] + dy * L.hoger[1])), b = Math.max(-spel[1], Math.min(spel[1], dx * L.fram[0] + dy * L.fram[1]));
        flytt = [L.hoger[0] * a + L.fram[0] * b, L.hoger[1] * a + L.fram[1] * b]; kam.position.copy(kampos); kam.position.x += flytt[0]; kam.position.z += flytt[1]; kam.updateMatrixWorld(true);
      },
      skarm(x, y, h) { V3.set(x, h, y).project(kam); return [(V3.x + 1) / 2 * W, (1 - V3.y) / 2 * HO]; },
      bort() { slask.forEach(x => x.dispose && x.dispose()); if (rend.domElement.parentNode) rend.domElement.remove(); }
    };
  }
  // Delarna som de andra 3D-spelen bygger sina scener av (scen3d.js).
  const verktyg = () => ({ T, D: gemensamt(), astronaut, gorBen, lagg, siktarmar, ihop, M, farg, klot, lada, ror });
  return { kan, ladda, bygg, verktyg };
})();
