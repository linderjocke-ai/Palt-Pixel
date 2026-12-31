// Alla ljud görs direkt i webbläsaren, inga filer behövs.
let ctx = null, ut = null, brus = null, vind = null, vindG = null;
export let pa = true;

export function vackLjud() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    const k = ctx.createDynamicsCompressor();
    ut = ctx.createGain(); ut.gain.value = pa ? 0.7 : 0;
    ut.connect(k); k.connect(ctx.destination);
    brus = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = brus.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Turbons sus ligger alltid på och höjs när det behövs.
    vind = ctx.createBufferSource(); vind.buffer = brus; vind.loop = true;
    const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 900; f.Q.value = 0.8;
    vindG = ctx.createGain(); vindG.gain.value = 0;
    vind.connect(f); f.connect(vindG); vindG.connect(ut); vind.start();
  }
  if (ctx.state === "suspended") ctx.resume();
}
export function sattLjud(v) { pa = v; if (ut) ut.gain.value = v ? 0.7 : 0; }
export function sus(v) { if (vindG) vindG.gain.setTargetAtTime(v ? 0.16 : 0, ctx.currentTime, 0.08); }

// Var i rummet lyssnaren är, så att smällar hörs från rätt håll.
export function lyssnare(p, f) {
  if (!ctx) return;
  const l = ctx.listener;
  if (l.positionX) {
    l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z;
    l.forwardX.value = f.x; l.forwardY.value = f.y; l.forwardZ.value = f.z;
    l.upX.value = 0; l.upY.value = 1; l.upZ.value = 0;
  } else { l.setPosition(p.x, p.y, p.z); l.setOrientation(f.x, f.y, f.z, 0, 1, 0); }
}
function plats(p) {
  if (!p) return ut;
  const n = ctx.createPanner();
  n.panningModel = "HRTF"; n.distanceModel = "inverse"; n.refDistance = 0.7; n.rolloffFactor = 1.1;
  if (n.positionX) { n.positionX.value = p.x; n.positionY.value = p.y; n.positionZ.value = p.z; } else n.setPosition(p.x, p.y, p.z);
  n.connect(ut); return n;
}
function ton(f, start, langd, vol, typ = "sine", till = f, mal = ut) {
  const t = ctx.currentTime + start, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = typ; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, till), t + langd);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + langd);
  o.connect(g); g.connect(mal); o.start(t); o.stop(t + langd + 0.02);
}
function small(langd, vol, frekv, mal = ut) {
  const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = brus; f.type = "lowpass"; f.frequency.setValueAtTime(frekv, t); f.frequency.exponentialRampToValueAtTime(80, t + langd);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + langd);
  s.connect(f); f.connect(g); g.connect(mal); s.start(t, Math.random() * 0.5, langd + 0.05);
}

const SKALA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
let rad = 0, senast = 0;
export function at(guld) {
  if (!ctx) return;
  const nu = ctx.currentTime;
  if (guld) { [0, 4, 7, 12, 16].forEach((n, i) => ton(660 * 2 ** (n / 12), i * 0.06, 0.28, 0.16, "triangle")); return; }
  if (nu - senast < 0.035) return;
  rad = nu - senast < 0.7 ? Math.min(rad + 1, SKALA.length - 1) : 0; senast = nu;
  ton(420 * 2 ** (SKALA[rad] / 12), 0, 0.11, 0.15, "triangle", 560 * 2 ** (SKALA[rad] / 12));
}
export function pang(p) { if (!ctx) return; const m = plats(p); small(0.35, 0.5, 2600, m); ton(230, 0, 0.3, 0.3, "sine", 55, m); }
export function fangad() { if (!ctx) return; [0, 7, 12].forEach((n, i) => ton(523 * 2 ** (n / 12), 0.05 + i * 0.08, 0.3, 0.17, "square")); }
export function dog() { if (!ctx) return; small(0.6, 0.6, 1800); [0, -3, -7, -12].forEach((n, i) => ton(392 * 2 ** (n / 12), i * 0.13, 0.32, 0.2, "sawtooth", 370 * 2 ** (n / 12))); }
export function tick() { if (ctx) ton(520, 0, 0.12, 0.2, "triangle"); }
export function kor() { if (!ctx) return; ton(780, 0, 0.4, 0.22, "triangle", 1040); small(0.25, 0.2, 5000); }
export function nyttRekord() { if (ctx) [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => ton(523 * 2 ** (n / 12), 0.5 + i * 0.1, 0.3, 0.16, "triangle")); }
