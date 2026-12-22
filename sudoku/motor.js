// Sudokumotor: löser, skapar och förklarar pussel i 4×4, 6×6 och 9×9. n = storlek, w/h = zonens bredd/höjd.
const GEO = {};
function geo(n) {
  if (GEO[n]) return GEO[n];
  const [w, h] = { 4: [2, 2], 6: [3, 2], 9: [3, 3] }[n];
  const rows = [], cols = [], boxes = [];
  for (let i = 0; i < n; i++) { rows.push([]); cols.push([]); boxes.push([]); }
  const boxOf = i => Math.floor(Math.floor(i / n) / h) * (n / w) + Math.floor((i % n) / w);
  for (let i = 0; i < n * n; i++) { rows[Math.floor(i / n)].push(i); cols[i % n].push(i); boxes[boxOf(i)].push(i); }
  const units = [...boxes, ...rows, ...cols];
  const peers = Array.from({ length: n * n }, (_, i) => [...new Set(units.filter(u => u.includes(i)).flat())].filter(j => j !== i));
  return GEO[n] = { n, w, h, rows, cols, boxes, units, peers, boxOf };
}
function cands(b, i, G) {
  let used = 0;
  for (const p of G.peers[i]) used |= 1 << b[p];
  const out = [];
  for (let d = 1; d <= G.n; d++) if (!(used >> d & 1)) out.push(d);
  return out;
}
// Nästa logiska steg. Returnerar {i, d, type, unit, kind}.
function nextStep(b, n) {
  const G = geo(n), C = b.map((v, i) => v ? null : cands(b, i, G));
  const kind = k => k < n ? 'zon' : k < 2 * n ? 'rad' : 'kolumn';
  for (let k = 0; k < G.units.length; k++) {
    const empty = G.units[k].filter(i => !b[i]);
    if (empty.length === 1 && C[empty[0]].length) return { i: empty[0], d: C[empty[0]][0], type: 'sista', unit: G.units[k], kind: kind(k) };
  }
  for (let k = 0; k < G.units.length; k++) for (let d = 1; d <= n; d++) {
    const at = G.units[k].filter(i => C[i] && C[i].includes(d));
    if (at.length === 1) return { i: at[0], d, type: 'dold', unit: G.units[k], kind: kind(k) };
  }
  const i = C.findIndex(c => c && c.length === 1);
  return i < 0 ? null : { i, d: C[i][0], type: 'ensam' };
}
function logicSolves(g, n) {
  const b = g.slice(); let s;
  while ((s = nextStep(b, n))) b[s.i] = s.d;
  return b.every(Boolean);
}
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function solve(g, n, limit = 1, random = false) {
  const G = geo(n), b = g.slice(), out = [];
  (function go() {
    let best = -1, bc = null;
    for (let i = 0; i < b.length; i++) if (!b[i]) {
      const c = cands(b, i, G);
      if (!bc || c.length < bc.length) { best = i; bc = c; if (c.length < 2) break; }
    }
    if (best < 0) { out.push(b.slice()); return; }
    for (const d of random ? shuffle(bc) : bc) { b[best] = d; go(); b[best] = 0; if (out.length >= limit) return; }
  })();
  return out;
}
const TARGET = { barn4: [4, 7], barn6: [6, 18], extra: [9, 46], latt: [9, 36], medel: [9, 27] };
function generate(key) {
  const [n, want] = TARGET[key];
  for (let best = null, tries = 0; ; tries++) {
    const g = solve(Array(n * n).fill(0), n, 1, true)[0];
    let left = n * n;
    for (const i of shuffle([...g.keys()])) {
      if (left <= want) break;
      const d = g[i]; g[i] = 0;
      if (logicSolves(g, n)) left--; else g[i] = d;
    }
    if (!best || left < best.left) best = { g, left };
    if (left <= want || tries > 25) return best.g.join('');
  }
}
