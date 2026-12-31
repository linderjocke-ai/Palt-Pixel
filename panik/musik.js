/* Egen musik och ljudeffekter, spelas upp direkt i webbläsaren (inga ljudfiler att ladda). */
"use strict";
window.Musik = (function () {
  let ac, ut, mus, brus, spar = "meny", steg = 0, nasta = 0, extra = 0, av = false;
  try { av = localStorage.getItem("pp-panik-tyst") === "1"; } catch (e) {}
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  // Fyra takter per spår: grundton för ackordet, moll eller dur, och en melodi i åttondelar (0 = paus).
  const SPAR = {
    meny: { bpm: 104, ackord: [[48, 4], [45, 3], [41, 4], [43, 4]], trummor: 1,
      mel: [76,0,79,0,84,0,79,76, 0,72,76,0,81,0,76,0, 77,0,81,0,84,81,77,0, 79,0,74,0,79,83,86,0] },
    panik: { bpm: 132, ackord: [[45, 3], [45, 3], [41, 4], [40, 4]], trummor: 2,
      mel: [81,0,81,76,0,81,0,84, 83,0,81,0,76,0,79,0, 77,0,77,72,0,77,0,81, 80,0,83,0,86,0,83,80] },
    bomb: { bpm: 148, ackord: [[38, 3], [38, 3], [34, 4], [33, 4]], trummor: 3,
      mel: [74,0,0,74,0,0,77,0, 74,0,0,81,0,0,80,0, 70,0,0,70,0,0,74,0, 73,0,76,0,79,0,81,0] },
    fest: { bpm: 122, ackord: [[41, 4], [43, 4], [45, 3], [48, 4]], trummor: 2,
      mel: [81,81,0,84,0,81,77,0, 83,83,0,86,0,83,79,0, 84,0,81,0,84,0,88,0, 91,0,88,84,91,0,0,0] }
  };
  function start() {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      ac = new C();
      ut = ac.createGain(); ut.connect(ac.destination);
      mus = ac.createGain(); mus.gain.value = 0.55; mus.connect(ut);
      brus = ac.createBuffer(1, ac.sampleRate * 0.2, ac.sampleRate);
      const d = brus.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      setInterval(planera, 60);
    }
    if (ac.state === "suspended" && !document.hidden) ac.resume();
  }
  function ton(f, t, l, typ, vol, mal, till) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = typ; o.frequency.setValueAtTime(f, t);
    if (till) o.frequency.exponentialRampToValueAtTime(till, t + l);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + l);
    o.connect(g); g.connect(mal); o.start(t); o.stop(t + l);
  }
  function smatter(t, l, vol, fr) {
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    s.buffer = brus; f.type = "highpass"; f.frequency.value = fr;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + l);
    s.connect(f); f.connect(g); g.connect(mus); s.start(t); s.stop(t + l);
  }
  function planera() {
    if (ac.state !== "running") return;
    const S = SPAR[spar], atton = 30 / (S.bpm + extra);
    if (nasta < ac.currentTime) nasta = ac.currentTime + 0.05;
    while (nasta < ac.currentTime + 0.25) {
      if (!av) {
        const i = steg % 32, [grund, ters] = S.ackord[i >> 3], p = i % 8, t = nasta;
        ton(hz(grund + (p % 4 === 2 ? 12 : p % 4 === 3 ? 7 : 0)), t, atton * 0.9, "triangle", 0.22, mus);
        if (p % 2) ton(hz(grund + 24 + [0, ters, 7, 12][(p >> 1) % 4]), t, atton * 0.6, "square", 0.025, mus);
        if (S.mel[i]) ton(hz(S.mel[i]), t, atton * 1.4, "square", 0.045, mus);
        if (p % (S.trummor === 1 ? 4 : 2) === 0) ton(150, t, 0.12, "sine", 0.3, mus, 45);
        if (p === 2 || p === 6) smatter(t, 0.09, 0.09, 1500);
        if (S.trummor > 1) smatter(t, 0.03, 0.04, 7000);
        if (S.trummor === 3) ton(p % 2 ? 1400 : 1900, t, 0.025, "square", 0.04, mus);
      }
      steg++; nasta += atton;
    }
  }
  ["pointerdown", "touchend", "click"].forEach(e => document.addEventListener(e, start, { capture: true, passive: true }));
  document.addEventListener("visibilitychange", () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  return {
    spela(namn, snabbare = 0) { extra = snabbare; if (namn !== spar) { spar = namn; steg = 0; } },
    pip(f, l = 0.09, typ = "triangle") { if (ac && !av && ac.state === "running") ton(f, ac.currentTime, l, typ, 0.18, ut); },
    get tyst() { return av; },
    vaxla() { av = !av; try { localStorage.setItem("pp-panik-tyst", av ? "1" : "0"); } catch (e) {} start(); return av; }
  };
})();
