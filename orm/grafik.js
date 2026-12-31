// Ritar världen. Alla kulor och ormdelar går i ett fåtal ritanrop så att
// headsetet hinner med två bilder (ett per öga) i hög hastighet.
import * as T from "./three.min.js";
import { SKINN, MAX_DELAR } from "./varld.js";

const lin = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
const KULFARG = ["#ff5a7a", "#ffb52e", "#46d37a", "#36b4ff", "#a86bff", "#ffe14a"].map(lin);
const SKINFARG = SKINN.map(s => s.farger.map(lin));
const VIT = lin("#ffffff"), SVART = lin("#0d0e14"), GULD = lin("#ffc62b");

const V_KLOT = `
attribute vec4 iPos; attribute vec4 iFarg;
varying vec3 vN; varying vec3 vV; varying vec4 vF;
void main(){
  vec4 w = modelMatrix * vec4(position * iPos.w + iPos.xyz, 1.0);
  vN = mat3(modelMatrix) * position; vV = cameraPosition - w.xyz; vF = iFarg;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const F_KLOT = `
varying vec3 vN; varying vec3 vV; varying vec4 vF;
void main(){
  vec3 n = normalize(vN), v = normalize(vV);
  vec3 l = normalize(vec3(0.45, 1.0, 0.35));
  float w = 0.5 + 0.5 * dot(n, l);
  vec3 c = vF.rgb * mix(vec3(0.34, 0.36, 0.50), vec3(1.12, 1.08, 1.0), w * w);
  float r = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  c += (vF.rgb * 0.7 + 0.12) * r * 0.55;
  vec3 h = normalize(l + v);
  c += vec3(0.75) * pow(max(dot(n, h), 0.0), 70.0);
  c = mix(c, vF.rgb * 1.1 + 0.10 * (1.0 - r), vF.a);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

class Klot {
  constructor(max, bredd, hojd) {
    const bas = new T.SphereGeometry(1, bredd, hojd), g = new T.InstancedBufferGeometry();
    g.index = bas.index; g.setAttribute("position", bas.attributes.position);
    this.p = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(T.DynamicDrawUsage);
    this.f = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(T.DynamicDrawUsage);
    g.setAttribute("iPos", this.p); g.setAttribute("iFarg", this.f);
    this.max = max; this.n = 0; this.g = g;
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: V_KLOT, fragmentShader: F_KLOT }));
    this.mesh.frustumCulled = false;
  }
  borja() { this.n = 0; }
  till(x, y, z, r, c, glans = 0, ljus = 1) {
    if (this.n >= this.max || r <= 0.0004) return;
    const i = this.n++ * 4, p = this.p.array, f = this.f.array;
    p[i] = x; p[i + 1] = y; p[i + 2] = z; p[i + 3] = r;
    f[i] = c[0] * ljus; f[i + 1] = c[1] * ljus; f[i + 2] = c[2] * ljus; f[i + 3] = glans;
  }
  klar() {
    this.g.instanceCount = this.n;
    for (const a of [this.p, this.f]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; }
    this.mesh.visible = this.n > 0;
  }
}

// Platta rutor: skuggor på golvet och sken runt kulorna.
class Rutor {
  constructor(max, sken) {
    const bas = new T.PlaneGeometry(2, 2), g = new T.InstancedBufferGeometry();
    g.index = bas.index; g.setAttribute("position", bas.attributes.position);
    this.p = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(T.DynamicDrawUsage);
    this.f = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(T.DynamicDrawUsage);
    g.setAttribute("iPos", this.p); g.setAttribute("iFarg", this.f);
    this.max = max; this.n = 0; this.g = g;
    const blend = sken
      ? { blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }
      : {};
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({
      transparent: true, depthWrite: false, ...blend,
      vertexShader: `attribute vec4 iPos; attribute vec4 iFarg; varying vec2 vU; varying vec4 vF;
        void main(){ vU = position.xy; vF = iFarg;
        ${sken ? "vec4 m = viewMatrix * modelMatrix * vec4(iPos.xyz, 1.0); m.xy += position.xy * iPos.w;"
          : "vec4 m = viewMatrix * modelMatrix * vec4(iPos.xyz + vec3(position.x, 0.0, -position.y) * iPos.w, 1.0);"}
        gl_Position = projectionMatrix * m; }`,
      fragmentShader: `varying vec2 vU; varying vec4 vF;
        void main(){ float d = 1.0 - length(vU); if (d <= 0.0) discard; gl_FragColor = vec4(vF.rgb, vF.a * d * d);
        #include <colorspace_fragment>
        }`,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = sken ? 5 : 1;
  }
}
Rutor.prototype.borja = Klot.prototype.borja;
Rutor.prototype.klar = Klot.prototype.klar;
Rutor.prototype.till = function (x, y, z, r, c, a) {
  if (this.n >= this.max) return;
  const i = this.n++ * 4, p = this.p.array, f = this.f.array;
  p[i] = x; p[i + 1] = y; p[i + 2] = z; p[i + 3] = r;
  f[i] = c[0]; f[i + 1] = c[1]; f[i + 2] = c[2]; f[i + 3] = a;
};

function rundruta(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }

// En skylt som svävar i rummet, ritad på en canvas.
export class Skylt {
  constructor(px, py, bredd, sprite = false) {
    this.c = document.createElement("canvas"); this.c.width = px; this.c.height = py;
    this.x = this.c.getContext("2d");
    this.t = new T.CanvasTexture(this.c); this.t.colorSpace = T.SRGBColorSpace;
    this.t.generateMipmaps = !sprite; if (sprite) this.t.minFilter = T.LinearFilter;
    this.t.anisotropy = 4;
    if (sprite) {
      this.mesh = new T.Sprite(new T.SpriteMaterial({ map: this.t, transparent: true, depthWrite: false }));
      this.mesh.scale.set(bredd, bredd * py / px, 1);
    } else {
      this.mesh = new T.Mesh(new T.PlaneGeometry(bredd, bredd * py / px),
        new T.MeshBasicMaterial({ map: this.t, transparent: true, depthTest: false, depthWrite: false }));
    }
    this.mesh.renderOrder = sprite ? 8 : 20;
    this.sist = null;
  }
  rita(nyckel, fn) {
    if (nyckel === this.sist) return;
    this.sist = nyckel;
    this.x.clearRect(0, 0, this.c.width, this.c.height);
    fn(this.x, this.c.width, this.c.height); this.t.needsUpdate = true;
  }
}

function krona() {
  const n = 12, p = [], f = [], g = new T.BufferGeometry(), A = new T.Color("#ffcf3a"), B = new T.Color("#e08a12");
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, ha = i % 2 ? 0.55 : 1.15, hb = i % 2 ? 1.15 : 0.55;
    const P = (v, y, r) => [Math.cos(v) * r, y, Math.sin(v) * r];
    p.push(...P(a, 0, 1), ...P(b, 0, 1), ...P(b, hb, 1.2), ...P(a, 0, 1), ...P(b, hb, 1.2), ...P(a, ha, 1.2));
    const c = i % 3 ? A : B; for (let k = 0; k < 6; k++) f.push(c.r, c.g, c.b);
  }
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("color", new T.Float32BufferAttribute(f, 3));
  return new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
}

export class Grafik {
  constructor(scen) {
    this.rum = new T.Group(); scen.add(this.rum);
    this.kropp = new Klot(9 * MAX_DELAR, 18, 10);
    this.fina = new Klot(900, 18, 12);
    this.skugga = new Rutor(1200, false);
    this.sken = new Rutor(320, true);
    this.rum.add(this.skugga.mesh, this.kropp.mesh, this.fina.mesh, this.sken.mesh);
    this.krona = krona(); this.krona.visible = false; this.rum.add(this.krona);
    this.gnistor = []; this.namn = new Map(); this.ord = [];
    for (let i = 0; i < 4; i++) {
      const s = new Skylt(320, 96, 0.4, true); s.liv = 0; s.mesh.visible = false; s.mesh.material.depthTest = false; s.mesh.renderOrder = 12;
      this.rum.add(s.mesh); this.ord.push(s);
    }
    this.byggYta();
  }

  byggYta() {
    // Golvram: en mjukt rundad fyrkant som visar var spelet är.
    this.ram = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uHalv: { value: 1.5 }, uTid: { value: 0 }, uFarg: { value: new T.Color("#5dffd0") }, uStyrka: { value: 1 } },
      vertexShader: `varying vec2 vP; uniform float uHalv; void main(){ vP = position.xy * (uHalv * 2.0 + 0.5);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(vP.x, 0.0, -vP.y, 1.0); }`,
      fragmentShader: `varying vec2 vP; uniform float uHalv, uTid, uStyrka; uniform vec3 uFarg;
        void main(){ vec2 q = abs(vP) - (uHalv - 0.12); float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.12;
          float a = smoothstep(0.016, 0.006, abs(d)) + 0.35 * smoothstep(0.12, 0.0, abs(d));
          a *= 0.8 + 0.2 * sin((vP.x + vP.y) * 4.0 + uTid * 2.5);
          if (a < 0.01) discard; gl_FragColor = vec4(uFarg, clamp(a * uStyrka, 0.0, 1.0));
          #include <colorspace_fragment>
        }` }));
    this.ram.frustumCulled = false; this.ram.position.y = 0.006; this.ram.renderOrder = 2;
    // Väggar som bara syns där man kommer nära.
    this.vagg = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide,
      uniforms: { uA: { value: new T.Vector3() }, uB: { value: new T.Vector3() }, uFarg: { value: new T.Color("#5dffd0") } },
      vertexShader: `varying vec3 vP; varying vec3 vNo; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vNo = normal;
        vP = (position + vec3(0.0, 0.5, 0.0)) * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
        gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 vP; varying vec3 vNo; uniform vec3 uA, uB, uFarg;
        float nara(vec3 p, vec3 q){ return smoothstep(0.55, 0.12, distance(p, q)); }
        void main(){ if (abs(vNo.y) > 0.5) discard;
          float a = max(nara(vP, uA), nara(vP, uB)); if (a < 0.01) discard;
          vec2 u = vec2(abs(vNo.x) > 0.5 ? vP.z : vP.x, vP.y) * 8.0; vec2 g = abs(fract(u - 0.5) - 0.5);
          float l = smoothstep(0.07, 0.03, min(g.x, g.y));
          gl_FragColor = vec4(uFarg, a * (0.10 + 0.75 * l));
          #include <colorspace_fragment>
        }` }));
    this.vagg.frustumCulled = false; this.vagg.renderOrder = 6;
    this.rum.add(this.ram, this.vagg);
  }
  sattYta(v) {
    this.ram.material.uniforms.uHalv.value = v.halv;
    const h = v.yMax + 0.25; this.vagg.scale.set(v.halv * 2, h, v.halv * 2); this.vagg.position.y = h / 2;
  }

  namnskylt(o) {
    let s = this.namn.get(o.id);
    if (!s) { s = new Skylt(256, 64, 0.2, true); this.namn.set(o.id, s); this.rum.add(s.mesh); }
    s.rita(o.namn, (c, w, h) => {
      c.font = "600 34px Fredoka, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
      const b = Math.min(w - 4, c.measureText(o.namn).width + 32);
      c.fillStyle = "rgba(10,28,30,.72)"; rundruta(c, (w - b) / 2, 7, b, 50, 25); c.fill();
      c.fillStyle = "#fff"; c.fillText(o.namn, w / 2, h / 2 + 2);
    });
    return s;
  }
  ropa(text, x, y, z, farg = "#ffe14a") {
    const s = this.ord.reduce((a, b) => a.liv < b.liv ? a : b);
    s.liv = 1.4; s.mesh.position.set(x, y, z); s.mesh.visible = true;
    s.rita(text + farg, (c, w, h) => {
      let px = 54; c.font = `700 ${px}px Fredoka, sans-serif`;
      while (c.measureText(text).width > w - 24 && px > 20) c.font = `700 ${--px}px Fredoka, sans-serif`;
      c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
      c.lineWidth = 12; c.strokeStyle = "#0c2529"; c.strokeText(text, w / 2, h / 2 + 2);
      c.fillStyle = farg; c.fillText(text, w / 2, h / 2 + 2);
    });
  }
  spreng(x, y, z, farg, antal, kraft) {
    for (let i = 0; i < antal && this.gnistor.length < 260; i++) {
      const a = Math.random() * 6.28, b = Math.acos(Math.random() * 2 - 1), s = kraft * (0.3 + Math.random() * 0.7);
      this.gnistor.push({ x, y, z, vx: Math.sin(b) * Math.cos(a) * s, vy: Math.cos(b) * s, vz: Math.sin(b) * Math.sin(a) * s,
        l: 1, d: 1.6 + Math.random() * 1.4, r: 0.006 + Math.random() * 0.010, c: farg });
    }
  }
  sprengOrm(o) {
    const F = SKINFARG[o.skinn], n = Math.min(36, o.antalDelar);
    for (let i = 0; i < n; i++) { const s = Math.floor(i / n * o.antalDelar) * 3; this.spreng(o.delar[s], o.delar[s + 1], o.delar[s + 2], F[i % F.length], 4, 0.9); }
  }

  // oga: spelarens huvud i rummets koordinater. platt = vyn uppifrån på skärm.
  rita(v, oga, dt, { platt = false, jag = null, hand = null, visaNamn = true } = {}) {
    const K = this.kropp, H = this.fina, S = this.skugga, G = this.sken, t = v.tid;
    K.borja(); H.borja(); S.borja(); G.borja();
    let ledare = null;
    for (const o of v.ormar) if (o.levande && (!ledare || o.massa > ledare.massa)) ledare = o;

    for (const o of v.ormar) {
      const skylt = o === jag || !visaNamn ? null : this.namnskylt(o);
      if (skylt) skylt.mesh.visible = o.levande;
      if (!o.levande) continue;
      const F = SKINFARG[o.skinn], R = o.radie, D = o.delar, n = o.antalDelar;
      const blink = o.skydd > 0 && !o.bot ? 0.35 + 0.35 * Math.sin(t * 16) : 0;
      const varje = Math.max(1, Math.round(R * 1.25 / o.avstand));
      const skuggsteg = Math.max(2, Math.ceil(n / 40) * 2);
      for (let i = n - 1; i > 0; i--) {
        const x = D[i * 3], y = D[i * 3 + 1], z = D[i * 3 + 2];
        const svans = Math.min(1, (n - i) / 9);
        let r = R * (0.35 + 0.65 * Math.sqrt(svans)) * (i < 3 ? 1.04 : 1);
        if (o.kor) r *= 1 + 0.09 * Math.sin(i * 0.55 + t * 22);
        // Krymp det som är alldeles vid ansiktet, annars skymmer det sikten.
        if (!platt) { const d = Math.hypot(x - oga.x, y - oga.y, z - oga.z); if (d < 0.34) r *= Math.max(0, (d - 0.14) / 0.2); }
        const c = F[Math.floor(i / varje) % F.length];
        K.till(x, y, z, r, c, Math.max(blink, o.kor ? 0.35 : 0));
        if (i % skuggsteg === 0) S.till(x, 0.008, z, R * 2.1, SVART, 0.30 * Math.max(0.25, 1 - y * 0.35));
      }
      // Huvud med ögon som tittar dit ormen är på väg.
      const hx = o.x, hy = o.y, hz = o.z, hr = R * 1.22;
      H.till(hx, hy, hz, hr, F[0], blink);
      S.till(hx, 0.008, hz, hr * 2.2, SVART, 0.42);
      let sx = -o.dz, sz = o.dx, l = Math.hypot(sx, sz);
      if (l < 0.05) { sx = 1; sz = 0; l = 1; } sx /= l; sz /= l;
      const ux = sz * -o.dy, uy = Math.hypot(o.dx, o.dz) || 1, uz = sx * o.dy;   // ungefär uppåt
      const blunda = (t * 0.7 + o.faller + o.namn.length) % 3 < 0.09 ? 0.25 : 1;
      let bx = o.mal.x - hx, by = o.mal.y - hy, bz = o.mal.z - hz, bl = Math.hypot(bx, by, bz) || 1; bx /= bl; by /= bl; bz /= bl;
      for (const s of [-1, 1]) {
        const ex = hx + (o.dx * 0.55 + sx * s * 0.56 + ux * 0.5) * hr, ey = hy + (o.dy * 0.55 + uy * 0.56) * hr, ez = hz + (o.dz * 0.55 + sz * s * 0.56 + uz * 0.5) * hr;
        const er = hr * 0.43;
        H.till(ex, ey, ez, er * blunda, VIT, 0.25);
        const px = o.dx * 0.6 + bx * 0.45, py = o.dy * 0.6 + by * 0.45 + 0.28, pz = o.dz * 0.6 + bz * 0.45, pl = Math.hypot(px, py, pz) || 1;
        H.till(ex + px / pl * er * 0.52, ey + py / pl * er * 0.52, ez + pz / pl * er * 0.52, er * 0.62 * blunda, SVART, 0);
      }
      if (skylt) {
        const y = hy + hr + (o === ledare ? 0.13 : 0.06);
        if (platt) skylt.mesh.position.set(hx, hy + 0.05, hz - hr - 0.12); else skylt.mesh.position.set(hx, y, hz);
        skylt.mesh.scale.set(platt ? 0.36 : 0.2, platt ? 0.09 : 0.05, 1);
      }
      if (o === ledare) {
        const k = this.krona; k.visible = true; k.scale.setScalar(hr * 0.62);
        k.position.set(hx + ux * hr * 0.8, hy + hr * 0.98 + Math.sin(t * 3) * 0.004, hz + uz * hr * 0.8); k.rotation.y = t * 0.8;
      }
      if (o.kor && Math.random() < dt * 60) { const s = (n - 1) * 3; this.spreng(D[s], D[s + 1], D[s + 2], F[F.length - 1], 1, 0.15); }
    }
    if (!ledare) this.krona.visible = false;

    for (const k of v.kulor) {
      const upp = Math.min(1, k.alder * 3), gung = Math.sin(t * 2.4 + k.fas);
      const c = k.guld ? GULD : k.farg < 6 ? KULFARG[k.farg] : SKINFARG[k.farg - 6][(k.id) % SKINFARG[k.farg - 6].length];
      let r = (k.guld ? 0.034 : Math.min(0.03, 0.0145 + 0.0035 * k.varde)) * upp * (1 + 0.09 * gung);
      const y = k.y + (platt ? 0 : gung * 0.012);
      const d = platt ? 1 : Math.hypot(k.x - oga.x, y - oga.y, k.z - oga.z);
      if (d < 0.2) r *= Math.max(0, (d - 0.08) / 0.12);
      H.till(k.x, y, k.z, r, c, 0.55);
      G.till(k.x, y, k.z, r * (k.guld ? 5 : 3.2), c, k.guld ? 0.75 : 0.4);
      S.till(k.x, 0.007, k.z, r * 2.2, SVART, 0.22);
      if (k.guld) {
        const f = Math.sin(t * 40) * 0.5;
        for (const s of [-1, 1]) H.till(k.x + s * r * 1.15, y + r * (0.5 + f * 0.5), k.z, r * 0.62, VIT, 0.8);
        if (Math.random() < dt * 14) this.spreng(k.x, y, k.z, GULD, 1, 0.1);
      }
    }
    let j = 0;
    for (const p of this.gnistor) {
      p.l -= dt * p.d; if (p.l <= 0) continue;
      const b = Math.exp(-dt * 3); p.vx *= b; p.vy = p.vy * b - dt * 0.5; p.vz *= b;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      H.till(p.x, p.y, p.z, p.r * p.l, p.c, 0.7); this.gnistor[j++] = p;
    }
    this.gnistor.length = j;
    if (hand) { H.till(hand.x, hand.y, hand.z, 0.011 + 0.002 * Math.sin(t * 8), VIT, 1); G.till(hand.x, hand.y, hand.z, 0.05, KULFARG[3], 0.6); }
    for (const s of this.ord) if (s.liv > 0) {
      s.liv -= dt; s.mesh.position.y += dt * (platt ? 0 : 0.12); if (platt) s.mesh.position.z -= dt * 0.2;
      const st = (platt ? 0.7 : 0.34) * Math.min(1, (1.4 - s.liv) * 8); s.mesh.scale.set(st, st * 0.3, 1);
      s.mesh.material.opacity = Math.min(1, s.liv * 2.5); if (s.liv <= 0) s.mesh.visible = false;
    }
    K.klar(); H.klar(); S.klar(); G.klar();
    this.ram.material.uniforms.uTid.value = t;
    this.vagg.material.uniforms.uA.value.set(oga.x, oga.y - 0.2, oga.z);
    if (hand) this.vagg.material.uniforms.uB.value.set(hand.x, hand.y, hand.z); else this.vagg.material.uniforms.uB.value.set(99, 0, 0);
  }
  rensa() { this.gnistor.length = 0; for (const [, s] of this.namn) s.mesh.visible = false; for (const s of this.ord) { s.liv = 0; s.mesh.visible = false; } }
}
