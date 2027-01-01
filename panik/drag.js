/* Dragkampen: två lag drar i ett rep över ett svart hål. Skaka telefonen eller dra på skärmen. */
"use strict";
window.Drag = { L: 21, RYCK: 6500, TAKT: 700, tid: 32 };
window.DragVard = function (A) {
  const { S, nu, aktiva, rang, avsluta, strid } = A, K = window.Drag, h2 = v => Math.round(v * 100) / 100;
  let fys = {}, x = 0, v = 0, senast = 0, handelser = [], puls = [0, 0], tomt = 0;
  const handelse = e => { handelser.push(e); if (A.vidHandelse) A.vidHandelse(e); };
  function runda(forsta) {
    const D = S.drag, t = nu(); D.runda++; D.fas = "spel"; D.vann = null; x = v = 0; puls = [0, 0]; D.start = t + (forsta ? 4300 : 3400); D.slutar = D.start + K.tid * 1000; D.gyllene = false;
    Object.values(fys).forEach(f => { f.k = 0; f.sett = 0; f.energi = 1; f.trott = false; f.ryck = 0; f.vila = 0; });
  }
  const drag = {
    start() {
      strid.sakraLag(); fys = {}; handelser = [];
      S.drag = { omgang: ++S.nr, runda: 0, vinster: [0, 0], mal: 2, stat: {}, plats: {} };
      const n = [0, 0]; aktiva().forEach(p => { const l = S.lag[p.id]; fys[p.id] = { lag: l }; S.drag.plats[p.id] = n[l]++; S.drag.stat[p.id] = { ork: 0, ryck: 0 }; });
      senast = nu(); runda(true);
    },
    ta(m) {
      const f = fys[m.id], t = nu(), D = S.drag; if (!f) return false;
      if (m.t === "dra") { const k = +m.k; if (k >= 0) { f.k = Math.min(1, k); f.sett = t; } }
      else if (m.t === "ryck" && D.fas === "spel" && t > D.start && t > f.vila) {
        // Rycker någon till i laget nästan samtidigt blir båda rycken mycket starkare.
        const ihop = Object.keys(fys).filter(i => i !== m.id && fys[i].lag === f.lag && t - fys[i].ryck < K.TAKT), ensam = !Object.keys(fys).some(i => i !== m.id && fys[i].lag === f.lag);
        f.ryck = t; f.vila = t + K.RYCK; const antal = Math.max(1, aktiva().filter(p => fys[p.id] && fys[p.id].lag === f.lag).length);
        v += (f.lag ? 1 : -1) * (ihop.length ? 17 : ensam ? 11 : 9) / Math.sqrt(antal) * (f.trott ? .6 : 1); D.stat[m.id].ryck++; handelse(["r", m.id, ihop.length ? 1 : 0]);
      }
      return false;
    },
    steg() {
      const D = S.drag, t = nu(), dt = Math.min(.1, (t - senast) / 1000); senast = t;
      if (D.fas === "paus") { if (t < D.vantar) return false; if (Math.max(...D.vinster) >= D.mal) { drag.klart(D.vinster[0] > D.vinster[1] ? 0 : 1); return true; } runda(false); return true; }
      if (t < D.start) return false;
      const med = aktiva().map(p => p.id).filter(i => fys[i]), lag = [0, 1].map(l => med.filter(i => fys[i].lag === l));
      if (!lag[0].length || !lag[1].length) { tomt = tomt || t; if (med.length && t - tomt > 6000) { drag.klart(lag[0].length ? 0 : 1); return true; } D.slutar += dt * 1000; return false; } tomt = 0; // en telefon som slocknar får en chans att komma tillbaka
      for (const id of med) {
        const f = fys[id]; if (t - f.sett > 900) f.k = 0;
        // Den som drar för fullt hela tiden blir trött. Det lönar sig att hushålla.
        f.energi = Math.max(0, Math.min(1, f.energi + (f.k > .45 && !f.trott ? -(f.k - .25) * .19 : (1 - f.k * .7) * .24) * dt));
        if (f.energi <= 0) f.trott = true; if (f.trott && f.energi > .45) f.trott = false;
        f.kraft = f.k * (f.trott ? .35 : 1); D.stat[id].ork += f.kraft * dt;
      }
      const P = lag.map(l => l.reduce((a, i) => a + fys[i].kraft, 0) / l.length), slutet = t > D.slutar - 10000 ? 1.5 : 1;
      v += ((P[1] - P[0]) * 25 * slutet - v * 1.25 - x * .11) * dt; x += v * dt;
      let vann = x >= K.L ? 1 : x <= -K.L ? 0 : null;
      if (vann === null && t > D.slutar) { if (Math.abs(x) > 1.2) vann = x > 0 ? 1 : 0; else if (!D.gyllene) { D.gyllene = true; D.slutar = t + 20000; return true; } else vann = x > 0 ? 1 : 0; }
      if (vann === null) return false;
      D.vinster[vann]++; D.vann = vann; D.fas = "paus"; D.vantar = t + 5200; handelse(["w", vann]); return true;
    },
    klart(vann) {
      const D = S.drag, rader = aktiva().filter(p => fys[p.id]).map(p => ({ id: p.id, lag: fys[p.id].lag, o: D.stat[p.id].ork, v: (fys[p.id].lag === vann ? 1000 : 0) + Math.round(D.stat[p.id].ork * 10), text: `drog med ${Math.round(D.stat[p.id].ork * 12)} ton` }));
      const mest = Math.max(...rader.map(r => r.o)); rader.forEach(r => { delete r.o; });
      avsluta({ spel: "drag", vann, poang: D.vinster, basta: rader.filter(r => D.stat[r.id].ork === mest).map(r => r.id), placering: rang(rader), stjarnor: q => (q.lag === vann ? 4 : 1) + (D.stat[q.id].ork === mest ? 1 : 0) });
    },
    tick() { return false; },
    tomHandelser() { const h = handelser; handelser = []; return h; },
    // Först repets läge och fart, sedan [id, kraft, ork, trött]
    pos() { return [["rep", h2(x), h2(v), 0]].concat(Object.keys(fys).map(id => { const f = fys[id]; return [id, h2(f.kraft || 0), h2(f.energi == null ? 1 : f.energi), f.trott ? 1 : 0]; })); }
  };
  return drag;
};

/* Skakningar och drag på skärmen blir en styrka mellan 0 och 1. */
window.Skak = (function () {
  let ryck = 0, mest = 0, lp = null, pa = false, sett = false, fraga = false;
  function las(e) {
    const a = e.accelerationIncludingGravity || e.acceleration; if (!a || a.x == null) return;
    sett = true; if (!lp) lp = [a.x, a.y, a.z];
    const d = Math.hypot(a.x - lp[0], a.y - lp[1], a.z - lp[2]); lp = [lp[0] + (a.x - lp[0]) * .12, lp[1] + (a.y - lp[1]) * .12, lp[2] + (a.z - lp[2]) * .12];
    ryck = Math.max(ryck, Math.max(0, d - 1.6) / 11); mest = Math.max(mest, d);
  }
  return {
    // Iphone och iPad kräver att man trycker först, därför frågas det när man säger att man är redo.
    fraga() {
      if (fraga) return; fraga = true;
      const D = window.DeviceMotionEvent; if (!D) return;
      const lyssna = () => { if (!pa) { pa = true; window.addEventListener("devicemotion", las); } };
      if (typeof D.requestPermission === "function") D.requestPermission().then(s => { if (s !== "granted") fraga = false; lyssna(); }).catch(() => { fraga = false; lyssna(); }); else lyssna();
    },
    // Hur mycket telefonen har rört sig sedan man frågade senast. Används för att se om den hålls stilla.
    rorelse() { const v = mest; mest = 0; return v; },
    kanske: () => pa, funkar: () => sett,
    styrka(dt) { const v = Math.min(1, ryck); ryck *= Math.exp(-dt * 3.2); return v; }
  };
})();
