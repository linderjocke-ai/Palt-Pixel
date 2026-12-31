/* Mjuk och direkt rörelse trots nätet. Den egna figuren flyttas i telefonen på en gång och rättas sedan in mot spelledaren.
   De andra ritas mellan två kända lägen. Används av Tre mot en och Sista på ön. */
"use strict";
window.Mjuk = function (H) {
  let skev = null, lucka = 50, sistTid = 0, forra = null, fx = 0, fy = 0, hist = [];
  const snap = {};
  function mellan(s, t) {
    while (s.length > 2 && s[1].t <= t) s.shift();
    const a = s[0], b = s[1]; if (!b) return a;
    const u = Math.max(0, Math.min(1.6, (t - a.t) / Math.max(1, b.t - a.t)));
    return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
  }
  return {
    // Kallas en gång per bild. Säger om nya lägen har kommit och vid vilken tid de andra ska ritas.
    ny(pos, nu) {
      const ny = !!pos && pos !== forra, T = H.vard ? 0 : H.posTid(); forra = pos;
      if (ny && T) { const s = nu - T; skev = skev === null || s < skev || s - skev > 4000 ? s : skev + (s - skev) * .03; if (T > sistTid && sistTid && T - sistTid < 600) lucka += (T - sistTid - lucka) * .15; sistTid = T; }
      this.T = T; this.rt = nu - (skev || 0) - Math.max(35, Math.min(260, lucka * 1.35 + 10)); return ny;
    },
    lagg(id, x, y) { const s = snap[id] = snap[id] || []; if (!s.length || this.T > s[s.length - 1].t) s.push({ t: this.T, x, y }); if (s.length > 12) s.shift(); },
    las(id) { const s = snap[id]; return s && s.length ? mellan(s, this.rt) : null; },
    glom(id) { delete snap[id]; },
    // Spelledaren har räknat fram till min klocka "klocka" och tycker att jag stod på x, y då.
    jamfor(g, x, y, klocka) {
      if (!klocka) { fx = x - g.x; fy = y - g.y; return; }
      let b = null; for (let i = hist.length; i--;) if (hist[i][0] <= klocka) { b = hist[i]; break; }
      if (!b) return;
      const ex = x - b[1], ey = y - b[2], l = Math.hypot(ex, ey);
      if (l > 24) { g.x = x; g.y = y; fx = fy = 0; hist = []; } else if (l < .5) fx = fy = 0; else { fx = ex; fy = ey; hist.forEach(h => { h[1] += ex; h[2] += ey; }); }
    },
    // Rättelsen läggs på lite i taget, så att det aldrig rycker.
    ratta(dt) { const m = 1 - Math.exp(-dt * 9), r = [fx * m, fy * m]; fx -= r[0]; fy -= r[1]; return r; },
    minns(nu, g) { hist.push([nu, g.x, g.y]); if (hist.length > 90) hist.shift(); },
    nolla() { fx = fy = 0; hist = []; }
  };
};
