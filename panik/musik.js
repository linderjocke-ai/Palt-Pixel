/* Låten (latmusik.mp3) spelas i loop på alla skärmar. Ljudeffekterna görs direkt i webbläsaren. */
"use strict";
window.Musik = (function () {
  let ac, av = false, utanLat = false;
  try { av = localStorage.getItem("pp-panik-tyst") === "1"; } catch (e) {}
  const lat = new Audio("latmusik.mp3?v=1");
  lat.loop = true; lat.preload = "auto"; lat.volume = 0.6;
  function start() {
    if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (C) ac = new C(); }
    if (ac && ac.state === "suspended") ac.resume();
    if (!av && !utanLat && lat.paused && !document.hidden) lat.play().catch(() => {});
  }
  ["pointerdown", "touchend", "click"].forEach(e => document.addEventListener(e, start, { capture: true, passive: true }));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { lat.pause(); if (ac) ac.suspend(); } else start();
  });
  return {
    pip(f, l = 0.09, typ = "triangle") {
      if (!ac || av || ac.state !== "running") return;
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.type = typ; o.frequency.value = f;
      g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + l);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + l);
    },
    // När en TV visar spelet spelas låten bara där, annars hörs den i otakt från alla telefoner.
    baraEffekter(ja) { if (ja === utanLat) return; utanLat = ja; if (ja) lat.pause(); else start(); },
    get tyst() { return av; },
    vaxla() {
      av = !av; try { localStorage.setItem("pp-panik-tyst", av ? "1" : "0"); } catch (e) {}
      if (av) lat.pause(); else start();
      return av;
    }
  };
})();
