// Spelreglerna för Robotvägen: hur Pixel rör sig och kortaste vägen till palten.
(function (global) {
  const DX = [0, 1, 0, -1];
  const DY = [-1, 0, 1, 0];
  const HINDER = "#T~";

  function lasBana(bana) {
    const rader = bana.karta;
    const h = rader.length, b = rader[0].length;
    let start = null, mal = null;
    for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) {
      const c = rader[y][x];
      if (c === "S") start = { x, y, d: bana.riktning };
      if (c === "P") mal = { x, y };
    }
    return { b, h, start, mal, rader, kort: bana.kort.split(""), lage: bana.lage };
  }

  function fri(k, x, y) {
    if (x < 0 || y < 0 || x >= k.b || y >= k.h) return false;
    return !HINDER.includes(k.rader[y][x]);
  }

  // Utför ett kort. Svarar med nytt läge, eller krock: true om Pixel inte kan gå dit.
  const KARTA = { U: 0, R: 1, D: 2, L: 3 };

  function steg(k, lag, kort) {
    const { x, y } = lag;
    if (kort in KARTA) {
      // Kartpil: Pixel vänder sig åt pilens håll och går ett steg.
      const d = KARTA[kort], nx = x + DX[d], ny = y + DY[d];
      if (!fri(k, nx, ny)) return { lag: { x, y, d }, krock: true, mot: { x: nx, y: ny } };
      return { lag: { x: nx, y: ny, d } };
    }
    const d = lag.d;
    if (kort === "V") return { lag: { x, y, d: (d + 3) % 4 } };
    if (kort === "H") return { lag: { x, y, d: (d + 1) % 4 } };
    const s = kort === "F" ? 1 : -1;
    const nx = x + DX[d] * s, ny = y + DY[d] * s;
    if (!fri(k, nx, ny)) return { lag, krock: true, mot: { x: nx, y: ny } };
    return { lag: { x: nx, y: ny, d } };
  }

  function framme(k, lag) { return lag.x === k.mal.x && lag.y === k.mal.y; }

  // Kortaste kortföljden från ett läge till palten (bredden först).
  function losning(k, fran) {
    const nyckel = (l) => l.x + "," + l.y + "," + l.d;
    const kö = [fran], fore = new Map([[nyckel(fran), null]]);
    while (kö.length) {
      const l = kö.shift();
      if (framme(k, l)) {
        const vag = [];
        let n = nyckel(l);
        while (fore.get(n)) { const [f, kort] = fore.get(n); vag.unshift(kort); n = f; }
        return vag;
      }
      for (const kort of k.kort) {
        const r = steg(k, l, kort);
        if (r.krock) continue;
        const n = nyckel(r.lag);
        if (!fore.has(n)) { fore.set(n, [nyckel(l), kort]); kö.push(r.lag); }
      }
    }
    return null;
  }

  global.Motor = { lasBana, steg, framme, losning, DX, DY };
  if (typeof module !== "undefined") module.exports = global.Motor;
})(typeof window !== "undefined" ? window : globalThis);
