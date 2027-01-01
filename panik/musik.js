/* Låtarna i loop och alla ljudeffekter (effekter.bin) på alla skärmar. */
"use strict";
window.Musik = (function () {
  const GRUND = 0.5, MAX = 22, C = window.AudioContext || window.webkitAudioContext;
  let ac, ut, av = false, utanLat = false, radata = null, lista = null, dampning = 1, dampTill = 0, aktiva = 0;
  const klara = {}, senast = {}, slingor = {};
  try { av = localStorage.getItem("pp-panik-tyst") === "1"; } catch (e) {}
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {} // hörs även när en iPhone står på ljudlöst
  // Den vanliga låten hörs överallt utom i två spel som har en egen. Allt går genom samma spelare,
  // för en iPhone låter bara den spelare låta som startades av ett tryck.
  const LATAR = { vanlig: "latmusik.mp3?v=1", lacker: "lat-skeppet.mp3?v=1", grotta: "lat-grottan.mp3?v=1" }, hamtade = {};
  const lat = new Audio(LATAR.vanlig); let vald = "vanlig", inne = "vanlig", plats = 0, tona = 1, iTakt = false, nastaHopp = 0;
  lat.loop = true; lat.preload = "auto"; lat.volume = GRUND;
  const volym = () => { lat.volume = Math.max(0, Math.min(1, GRUND * dampning * tona)); };
  // Hämtar låten i förväg, så att bytet sker utan paus.
  const hamta = n => hamtade[n] || (hamtade[n] = fetch(LATAR[n]).then(r => r.ok ? r.blob() : Promise.reject(r.status)).then(b => URL.createObjectURL(new Blob([b], { type: "audio/mpeg" }))).catch(() => LATAR[n]));
  function byt(namn) {
    if (!LATAR[namn]) namn = "vanlig"; if (namn === vald) return; vald = namn;
    (namn === "vanlig" || utanLat ? Promise.resolve(LATAR[namn]) : hamta(namn)).then(url => {
      const steg = setInterval(() => {
        if (vald !== namn) return clearInterval(steg); tona = lat.paused ? 0 : tona - .09; if (tona > 0) return volym();
        clearInterval(steg); if (inne === "vanlig") plats = lat.currentTime || 0; inne = namn; lat.src = url; tona = 1; volym();
        if (namn === "vanlig" && plats) lat.addEventListener("loadedmetadata", () => { try { lat.currentTime = plats; } catch (e) {} }, { once: true });
        if (ac) start();
      }, 40);
    });
  }
  // Går den hämtade filen inte att spela används den vanliga adressen.
  lat.addEventListener("error", () => { if (String(lat.src).startsWith("blob:")) { lat.src = LATAR[inne]; if (ac) start(); } });

  /* effekterna ligger i en enda fil: först en innehållsförteckning, sedan ljuden på rad */
  fetch("effekter.bin?v=4").then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => { radata = b; packaUpp(); }).catch(() => {});
  const avkoda = b => new Promise((ja, nej) => { const p = ac.decodeAudioData(b, ja, nej); if (p && p.catch) p.catch(nej); });
  async function packaUpp() {
    if (!ac || !radata || lista) return;
    const n = new DataView(radata).getUint32(0, true); lista = JSON.parse(new TextDecoder().decode(new Uint8Array(radata, 4, n)));
    for (const namn in lista) for (const [fran, langd] of lista[namn].k) {
      try {
        const b = await avkoda(radata.slice(4 + n + fran, 4 + n + fran + langd)), d = b.getChannelData(0);
        let i = 0; while (i < d.length && Math.abs(d[i]) < 0.004) i++; // hoppar över tystnaden först, så att ljudet kommer direkt
        (klara[namn] = klara[namn] || []).push({ b, start: i / b.sampleRate });
      } catch (e) {}
    }
    radata = null;
  }

  function start() {
    if (!ac && C) {
      ac = new C({ latencyHint: "interactive" }); ut = ac.createGain(); ut.gain.value = 0.9;
      const k = ac.createDynamicsCompressor(); k.threshold.value = -10; k.ratio.value = 6; k.attack.value = 0.002; k.release.value = 0.16;
      const g = ac.createGain(), m = ac.createWaveShaper(), c = new Float32Array(1025); // mjukt tak, så att många smällar samtidigt inte sprakar
      for (let i = 0; i < 1025; i++) c[i] = Math.tanh((i / 512 - 1) * 4) * 0.95;
      m.curve = c; g.gain.value = 0.2; ut.connect(k); k.connect(g); g.connect(m); m.connect(ac.destination); packaUpp();
    }
    if (ac && ac.state !== "running") ac.resume();
    if (!av && !utanLat && lat.paused && !document.hidden) lat.play().catch(() => {});
  }
  ["pointerdown", "touchend", "click"].forEach(e => document.addEventListener(e, start, { capture: true, passive: true }));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { lat.pause(); if (ac) ac.suspend(); } else start();
  });
  // Alla vanliga knappar klickar. Reglagen på skeppet har egna ljud.
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("button"); if (b && !b.disabled && !b.closest(".styr") && b.id !== "ljud") spela("klick", { v: 0.55 }); }, true);

  // Musiken sänks en stund när något stort händer.
  function damp(niva, ms) { dampning = Math.min(dampning, niva); dampTill = Math.max(dampTill, performance.now() + ms); volym(); }
  setInterval(() => { if (dampning < 1 && performance.now() > dampTill) { dampning = Math.min(1, dampning + 0.07); volym(); } }, 60);

  const redo = () => ac && !av && ac.state === "running" && !document.hidden;
  function koppla(kalla, v, pan) {
    const g = ac.createGain(); g.gain.value = v; kalla.connect(g);
    if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-0.85, Math.min(0.85, pan)); g.connect(p); p.connect(ut); } else g.connect(ut);
    return g;
  }
  // spela("small", { v: styrka, pan: -1..1, takt: tonhöjd, gap: ms mellan två likadana, om: sekunder tills det hörs })
  function spela(namn, { v = 1, pan = 0, takt = 1, gap = 45, om = 0, stor = false } = {}) {
    const val = klara[namn], nu = performance.now();
    if (!redo() || !val || v < 0.02 || (!stor && aktiva >= MAX) || nu - (senast[namn] || -1e4) < gap) return false;
    senast[namn] = nu;
    const x = val[Math.floor(Math.random() * val.length)], k = ac.createBufferSource(); k.buffer = x.b;
    k.playbackRate.value = takt * (stor ? 1 : 0.96 + Math.random() * 0.08);
    koppla(k, v, pan); aktiva++; k.onended = () => { aktiva--; k.disconnect(); };
    k.start(ac.currentTime + om, x.start); return true;
  }
  // slinga("laser", "laserslinga", 0..1) håller ett ljud igång tills styrkan är 0.
  function slinga(nyckel, namn, v) {
    let s = slingor[nyckel]; if (!redo()) v = 0;
    if (!v) { if (s) { delete slingor[nyckel]; s.g.gain.setTargetAtTime(0, ac.currentTime, 0.04); s.k.stop(ac.currentTime + 0.3); } return; }
    if (!s) {
      const val = klara[namn]; if (!val) return;
      const x = val[0], p = lista[namn].p, k = ac.createBufferSource(); k.buffer = x.b; k.loop = true; k.loopStart = x.start + p * 0.5; k.loopEnd = x.start + p * 1.5;
      s = slingor[nyckel] = { k, g: koppla(k, 0.0001, 0), v: 0 }; k.start(ac.currentTime, x.start);
    }
    if (Math.abs(s.v - v) > 0.03) { s.v = v; s.g.gain.setTargetAtTime(v, ac.currentTime, 0.05); }
  }
  return {
    spela, slinga, damp, byt,
    // Låter låten följa spelets takt: sek är var i låten man ska vara, fart hur fort den går. null = som vanligt igen.
    takt(sek, fart) {
      if (sek === null) { if (iTakt) { iTakt = false; lat.playbackRate = 1; } return; } if (lat.paused || inne !== "vanlig" || !lat.duration) return; if (!iTakt) { iTakt = true; [["preservesPitch", false], ["mozPreservesPitch", false], ["webkitPreservesPitch", false]].forEach(([n, v]) => { if (n in lat) lat[n] = v; }); }
      const fel = ((sek % lat.duration) + lat.duration) % lat.duration - lat.currentTime, nu = performance.now(); if (Math.abs(fel) > .16 && nu > nastaHopp) { nastaHopp = nu + 1500; try { lat.currentTime = Math.max(0, sek % lat.duration) + .03; } catch (e) {} } const r = fart * (Math.abs(fel) < .012 || Math.abs(fel) > .2 ? 1 : 1 + Math.max(-.04, Math.min(.04, fel * .5))); if (Math.abs(lat.playbackRate - r) > .002) lat.playbackRate = r;
    },
    get lat() { return inne; },
    tystaSlingor() { for (const n in slingor) slinga(n, "", 0); },
    // När en TV visar spelet spelas låten bara där, annars hörs den i otakt från alla telefoner.
    baraEffekter(ja) { if (ja === utanLat) return; utanLat = ja; if (ja) lat.pause(); else start(); },
    get tyst() { return av; },
    vaxla() {
      av = !av; try { localStorage.setItem("pp-panik-tyst", av ? "1" : "0"); } catch (e) {}
      if (av) { lat.pause(); if (ac) for (const n in slingor) slinga(n, "", 0); } else start();
      return av;
    }
  };
})();
