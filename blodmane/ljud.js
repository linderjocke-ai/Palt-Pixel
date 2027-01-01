// Blodmåne – alla ljud görs direkt i webbläsaren, inga filer behövs.
let ctx = null, ut = null, brus = null, grot = null, laserG = null;
export function vack() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    const k = ctx.createDynamicsCompressor(); ut = ctx.createGain(); ut.gain.value = 0.8; ut.connect(k); k.connect(ctx.destination);
    brus = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = brus.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    bakgrund();
  }
  if (ctx.state === "suspended") ctx.resume();
}
export function lyssnare(p, f) {
  if (!ctx) return; const l = ctx.listener;
  if (l.positionX) { l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z; l.forwardX.value = f.x; l.forwardY.value = f.y; l.forwardZ.value = f.z; l.upY.value = 1; }
  else { l.setPosition(p.x, p.y, p.z); l.setOrientation(f.x, f.y, f.z, 0, 1, 0); }
}
// Ljud med en plats hörs från rätt håll – man hör var de kommer in.
function mal(p) {
  if (!p) return ut;
  const n = ctx.createPanner(); n.panningModel = "HRTF"; n.refDistance = 1; n.rolloffFactor = 0.9;
  if (n.positionX) { n.positionX.value = p.x; n.positionY.value = p.y; n.positionZ.value = p.z; } else n.setPosition(p.x, p.y, p.z);
  n.connect(ut); return n;
}
function ton(f, start, langd, vol, typ = "sine", till = f, m = ut, upp = 0.008) {
  const t = ctx.currentTime + start, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = typ; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, till), t + langd);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(upp, langd * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + langd);
  o.connect(g); g.connect(m); o.start(t); o.stop(t + langd + 0.02);
}
function fras(langd, vol, frekv, m = ut, { start = 0, typ = "lowpass", till = 80, q = 1, upp = 0.005 } = {}) {
  const t = ctx.currentTime + start, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = brus; f.type = typ; f.Q.value = q; f.frequency.setValueAtTime(frekv, t); f.frequency.exponentialRampToValueAtTime(till, t + langd);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(upp, langd * 0.5)); g.gain.exponentialRampToValueAtTime(0.0001, t + langd);
  s.connect(f); f.connect(g); g.connect(m); s.start(t, Math.random(), langd + 0.05);
}
// Vind, ett mörkt dån och hjärtslag när det går illa.
let puls = 0, strid = false;
export function lage(s, h) { strid = s; puls = h; if (grot) grot.gain.setTargetAtTime(s ? 0.09 : 0.05, ctx.currentTime, 0.5); }
export function laserbrum(v) { if (laserG) laserG.gain.setTargetAtTime(v, ctx.currentTime, 0.06); }
function bakgrund() {
  grot = ctx.createGain(); grot.gain.value = 0.05; grot.connect(ut);
  for (const f of [46, 46.7, 69.3]) { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; const l = ctx.createBiquadFilter(); l.type = "lowpass"; l.frequency.value = 150; o.connect(l); l.connect(grot); o.start(); }
  const vind = ctx.createBufferSource(), vf = ctx.createBiquadFilter(), vg = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
  vind.buffer = brus; vind.loop = true; vf.type = "bandpass"; vf.frequency.value = 380; vf.Q.value = 4; vg.gain.value = 0.05;
  lfo.frequency.value = 0.09; lg.gain.value = 190; lfo.connect(lg); lg.connect(vf.frequency); vind.connect(vf); vf.connect(vg); vg.connect(ut); vind.start(); lfo.start();
  laserG = ctx.createGain(); laserG.gain.value = 0; laserG.connect(ut);
  for (const f of [92, 93.5]) { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; o.connect(laserG); o.start(); }
  let i = 0;
  setInterval(() => {
    if (ctx.state !== "running") return;
    i++;
    if (puls && i % (puls > 1 ? 3 : 4) === 0) { ton(62, 0, 0.14, 0.45, "sine", 40); ton(55, 0.17, 0.14, 0.3, "sine", 36); }
    if (strid && i % 27 === 13) ton(880 + Math.random() * 200, 0, 2.4, 0.018, "sine", 700, ut, 1);
  }, 220);
}
export const spela = {
  stonn(p, d = 1) { if (!ctx) return; const m = mal(p), f = (70 + Math.random() * 45) * d; ton(f, 0, 0.9, 0.22, "sawtooth", f * 0.7, m, 0.25); fras(0.8, 0.14, 500, m, { typ: "bandpass", till: 300, q: 5, upp: 0.3 }); },
  vas(p) { if (!ctx) return; const m = mal(p); fras(0.7, 0.35, 6000, m, { typ: "highpass", till: 2500, upp: 0.15 }); ton(420, 0, 0.5, 0.08, "sawtooth", 900, m, 0.1); },
  skrik(p) { if (ctx) ton(1300, 0, 0.18, 0.12, "square", 2100, mal(p)); },
  morr(p) { if (ctx) { const m = mal(p); ton(55, 0, 1.2, 0.4, "sawtooth", 38, m, 0.3); fras(1.2, 0.3, 400, m, { upp: 0.3 }); } },
  spricka(p) { if (!ctx) return; const m = mal(p); for (let i = 0; i < 6; i++) fras(0.12, 0.6, 2500, m, { start: i * 0.13 + Math.random() * 0.05 }); ton(50, 0, 1, 0.4, "sine", 30, m); },
  dorr(p) { if (!ctx) return; const m = mal(p); ton(180, 0, 0.9, 0.09, "sawtooth", 310, m, 0.2); ton(193, 0.2, 0.7, 0.07, "sawtooth", 150, m, 0.2); fras(0.15, 0.8, 300, m, { start: 0.95 }); },
  fonster(p) { if (!ctx) return; const m = mal(p); fras(0.5, 0.6, 8000, m, { typ: "highpass", till: 3000 }); for (let i = 0; i < 9; i++) ton(1800 + Math.random() * 3000, Math.random() * 0.35, 0.18, 0.06, "sine", 1200, m); },
  pistol() { if (!ctx) return; fras(0.14, 0.7, 5000); ton(220, 0, 0.1, 0.3, "square", 50); },
  hagel() { if (!ctx) return; fras(0.45, 1, 3500); ton(110, 0, 0.35, 0.6, "sawtooth", 30); },
  tomt() { if (ctx) ton(900, 0, 0.04, 0.12, "square", 700); },
  sving() { if (ctx) fras(0.18, 0.2, 700, ut, { typ: "bandpass", till: 2600, q: 2, upp: 0.08 }); },
  hugg(p, sort) { if (!ctx) return; const m = mal(p); if (sort === "laser") { ton(320, 0, 0.25, 0.25, "sawtooth", 80, m); fras(0.3, 0.3, 5000, m, { typ: "highpass", till: 1500 }); } else { fras(0.14, 0.7, 900, m); ton(130, 0, 0.14, 0.4, "triangle", 50, m); if (sort === "svard") ton(2400, 0, 0.15, 0.05, "triangle", 1800, m); } },
  splat(p) { if (!ctx) return; const m = mal(p); fras(0.35, 0.7, 1400, m, { till: 200 }); ton(160, 0, 0.25, 0.25, "sine", 40, m); },
  slit(p) { if (!ctx) return; const m = mal(p); fras(0.5, 0.9, 1800, m, { typ: "bandpass", till: 300, q: 3 }); for (let i = 0; i < 4; i++) ton(90, i * 0.07, 0.06, 0.4, "square", 60, m); },
  kast() { if (ctx) fras(0.22, 0.18, 1500, ut, { typ: "bandpass", till: 600, q: 2, upp: 0.06 }); },
  krasch(p) { if (!ctx) return; const m = mal(p); fras(0.25, 0.5, 6000, m, { typ: "highpass", till: 2000 }); for (let i = 0; i < 4; i++) ton(1500 + Math.random() * 2000, i * 0.04, 0.12, 0.08, "sine", 900, m); },
  duns(p) { if (ctx) fras(0.08, 0.3, 700, mal(p)); },
  small(p) { if (!ctx) return; const m = mal(p); fras(1.1, 1.1, 1600, m, { till: 50 }); ton(95, 0, 0.8, 0.7, "sine", 26, m); },
  spann() { if (ctx) ton(90, 0, 0.5, 0.1, "sawtooth", 160, ut, 0.3); },
  pil(sort) { if (!ctx) return; ton(240, 0, 0.18, 0.25, "triangle", 90); fras(0.2, 0.2, 3000, ut, { typ: "bandpass", till: 900 }); if (sort === "is") ton(2000, 0, 0.3, 0.06, "sine", 2600); if (sort === "eld") fras(0.5, 0.25, 900); if (sort === "el") ton(700, 0, 0.2, 0.08, "square", 1400); },
  is(p) { if (ctx) [0, 5, 9].forEach((n, i) => ton(1500 * 2 ** (n / 12), i * 0.05, 0.3, 0.07, "sine", 1400, mal(p))); },
  blixt(p) { if (!ctx) return; const m = mal(p); for (let i = 0; i < 5; i++) { ton(300 + Math.random() * 1500, i * 0.035, 0.05, 0.18, "square", 100, m); } fras(0.25, 0.4, 7000, m, { typ: "highpass", till: 3000 }); },
  aj() { if (!ctx) return; fras(0.35, 0.8, 600); ton(150, 0, 0.4, 0.4, "sawtooth", 55); },
  skoldtraff() { if (ctx) { ton(1200, 0, 0.35, 0.25, "triangle", 300); fras(0.15, 0.4, 5000); } },
  kop() { if (ctx) [0, 7, 12].forEach((n, i) => ton(880 * 2 ** (n / 12), i * 0.07, 0.18, 0.12, "triangle")); },
  klick() { if (ctx) ton(520, 0, 0.07, 0.15, "triangle", 700); },
  klockan(n = 3) { if (!ctx) return; for (let i = 0; i < n; i++) for (const [f, v] of [[196, 0.3], [392.5, 0.1], [523, 0.07], [98, 0.2]]) ton(f, i * 0.85, 1.8, v, "sine", f * 0.995); },
  klar() { if (ctx) [0, 3, 7, 12].forEach((n, i) => ton(330 * 2 ** (n / 12), i * 0.14, 0.6, 0.14, "triangle")); },
  vinst() { if (ctx) [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => ton(262 * 2 ** (n / 12), i * 0.16, 0.9, 0.15, "triangle")); },
  forlust() { if (ctx) [0, -1, -6, -12].forEach((n, i) => ton(220 * 2 ** (n / 12), i * 0.35, 0.9, 0.25, "sawtooth", 200 * 2 ** (n / 12))); },
};
