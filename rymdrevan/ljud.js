// Alla ljud görs direkt i webbläsaren, inga filer behövs.
let ctx = null, ut = null, brus = null;
export function vack() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    const k = ctx.createDynamicsCompressor(); ut = ctx.createGain(); ut.gain.value = 0.7; ut.connect(k); k.connect(ctx.destination);
    brus = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = brus.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    musik();
  }
  if (ctx.state === "suspended") ctx.resume();
}
export function lyssnare(p, f) {
  if (!ctx) return; const l = ctx.listener;
  if (l.positionX) { l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z; l.forwardX.value = f.x; l.forwardY.value = f.y; l.forwardZ.value = f.z; l.upY.value = 1; }
  else { l.setPosition(p.x, p.y, p.z); l.setOrientation(f.x, f.y, f.z, 0, 1, 0); }
}
// Ljud med en plats hörs från rätt håll.
function mal(p) {
  if (!p) return ut;
  const n = ctx.createPanner(); n.panningModel = "HRTF"; n.refDistance = 1; n.rolloffFactor = 0.8;
  if (n.positionX) { n.positionX.value = p.x; n.positionY.value = p.y; n.positionZ.value = p.z; } else n.setPosition(p.x, p.y, p.z);
  n.connect(ut); return n;
}
function ton(f, start, langd, vol, typ = "sine", till = f, m = ut) {
  const t = ctx.currentTime + start, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = typ; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, till), t + langd);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + langd);
  o.connect(g); g.connect(m); o.start(t); o.stop(t + langd + 0.02);
}
function smak(langd, vol, frekv, m = ut, start = 0) {
  const t = ctx.currentTime + start, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = brus; f.type = "lowpass"; f.frequency.setValueAtTime(frekv, t); f.frequency.exponentialRampToValueAtTime(60, t + langd);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + langd);
  s.connect(f); f.connect(g); g.connect(m); s.start(t, Math.random() * 0.4, langd + 0.05);
}
const halv = n => 2 ** (n / 12);
// En lugn puls i bakgrunden som går fortare och tätare under strid.
let intensitet = 0;
export function stridsmusik(v) { intensitet = v; }
function musik() {
  let i = 0;
  setInterval(() => {
    if (!intensitet || ctx.state !== "running") return;
    const bas = [0, 0, -4, -4, -7, -7, -2, -2][Math.floor(i / 8) % 8];
    if (i % 2 === 0) ton(55 * halv(bas), 0, 0.22, 0.16, "triangle");
    if (i % 4 === 0) ton(90, 0, 0.14, 0.22, "sine", 40);
    if (intensitet > 1 || i % 2) ton(220 * halv(bas + [0, 7, 12, 10][i % 4]), 0, 0.09, 0.035, "square");
    i++;
  }, 180);
}
export const spela = {
  skott() { if (!ctx) return; ton(880, 0, 0.09, 0.09, "square", 180); },
  dronskott() { if (ctx) ton(1300, 0, 0.07, 0.05, "square", 600); },
  traff(p) { if (ctx) ton(340, 0, 0.07, 0.25, "square", 160, mal(p)); },
  dod(p) { if (!ctx) return; const m = mal(p); smak(0.25, 0.6, 3000, m); ton(520, 0, 0.22, 0.3, "triangle", 70, m); },
  small(p) { if (!ctx) return; const m = mal(p); smak(0.9, 1, 1800, m); ton(120, 0, 0.6, 0.6, "sine", 30, m); },
  kast() { if (ctx) smak(0.25, 0.25, 4000); },
  tomt() { if (ctx) ton(150, 0, 0.08, 0.2, "square", 120); },
  rev(p) { if (ctx) ton(90, 0, 0.8, 0.35, "sawtooth", 480, mal(p)); },
  hopp(p) { if (ctx) ton(900, 0, 0.18, 0.2, "sine", 2200, mal(p)); },
  fskott(p) { if (ctx) ton(260, 0, 0.35, 0.3, "sawtooth", 520, mal(p)); },
  klotbort(p) { if (ctx) ton(1200, 0, 0.1, 0.2, "triangle", 1800, mal(p)); },
  bubbla() { if (ctx) [12, 19].forEach((n, i) => ton(440 * halv(n), i * 0.09, 0.25, 0.1)); },
  kraft() { if (ctx) [0, 4, 7, 12, 16].forEach((n, i) => ton(523 * halv(n), i * 0.06, 0.25, 0.16, "triangle")); },
  aj() { if (!ctx) return; smak(0.4, 0.7, 700); ton(200, 0, 0.35, 0.35, "sawtooth", 60); },
  skoldtraff() { if (ctx) ton(1500, 0, 0.3, 0.25, "triangle", 500); },
  vag(boss) { if (!ctx) return; if (boss) [0, 1, 0, 1].forEach((n, i) => ton(110 * halv(n), i * 0.3, 0.28, 0.3, "sawtooth")); else [0, 7].forEach((n, i) => ton(392 * halv(n), i * 0.14, 0.25, 0.18, "square")); },
  klar() { if (ctx) [0, 4, 7, 12].forEach((n, i) => ton(523 * halv(n), i * 0.1, 0.3, 0.17, "triangle")); },
  vinst() { if (ctx) [0, 4, 7, 12, 7, 12, 16, 19, 24].forEach((n, i) => ton(440 * halv(n), i * 0.12, 0.35, 0.18, "triangle")); },
  forlust() { if (ctx) [0, -3, -7, -12].forEach((n, i) => ton(330 * halv(n), i * 0.22, 0.45, 0.2, "sawtooth", 300 * halv(n))); },
  rekord() { if (ctx) [12, 16, 19, 24].forEach((n, i) => ton(523 * halv(n), 0.6 + i * 0.09, 0.3, 0.14, "triangle")); },
  klick() { if (ctx) ton(620, 0, 0.08, 0.18, "triangle", 900); },
};
