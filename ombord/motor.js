// Spelmotor: banor, regler, svårighetsmätning och tips. Ingen grafik här.
// Fordon: {id,k:sort 0-2,c:färg,x,z:mitt på parkeringen,a:riktning i radianer}. Resenärer går i rader om 4.
export const SLINGA = 26;
export const LANGD = [1.9, 2.5, 3.3], BREDD = 0.92, RADER = [4, 7, 10];
// fonster = hur många fordon framåt resenärerna blandas ihop. mal = hur ofta en spelare som bara tar närmaste färg klarar banan.
export const NIVAER = [
  { id: 'xlatt', namn: 'Extra lätt', w: 6.5, h: 6.5, antal: 10, farger: 4, platser: 5, sned: 0, fonster: 3, mal: [0.97, 1] },
  { id: 'latt', namn: 'Lätt', w: 7, h: 7.5, antal: 16, farger: 5, platser: 5, sned: 0, fonster: 12, mal: [0.8, 1] },
  { id: 'medel', namn: 'Medel', w: 8, h: 9, antal: 23, farger: 6, platser: 5, sned: 0, fonster: 30, mal: [0.4, 0.75] },
  { id: 'svar', namn: 'Svår', w: 8.5, h: 10.5, antal: 29, farger: 6, platser: 4, sned: 0.2, fonster: 30, mal: [0.12, 0.35] },
  { id: 'expert', namn: 'Expert', w: 9, h: 11.5, antal: 34, farger: 7, platser: 4, sned: 0.35, fonster: 30, mal: [0.01, 0.08] },
];
const slump = Math.random, heltal = n => Math.floor(slump() * n), val = a => a[heltal(a.length)];
const blanda = a => { for (let i = a.length - 1; i > 0; i--) { const j = heltal(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };

// Krockar två roterade rektanglar? r = {x,z,a,l:halv längd,b:halv bredd}
export function krock(p, q) {
  const dx = q.x - p.x, dz = q.z - p.z;
  const A = [[Math.cos(p.a), Math.sin(p.a)], [Math.cos(q.a), Math.sin(q.a)]];
  for (const [ux, uz] of [A[0], [-A[0][1], A[0][0]], A[1], [-A[1][1], A[1][0]]]) {
    const e = (r, [cx, cz]) => r.l * Math.abs(ux * cx + uz * cz) + r.b * Math.abs(-ux * cz + uz * cx);
    if (Math.abs(ux * dx + uz * dz) >= e(p, A[0]) + e(q, A[1]) - 1e-6) return false;
  }
  return true;
}
export const ruta = (v, extra = 0) => ({ x: v.x, z: v.z, a: v.a, l: LANGD[v.k] / 2 + extra, b: BREDD / 2 + extra });
export function vag(v, a = v.a, s = 30) {
  return { x: v.x + Math.cos(a) * s / 2, z: v.z + Math.sin(a) * s / 2, a, l: (s + LANGD[v.k]) / 2, b: BREDD / 2 - 0.03 };
}

function parkera(n) {
  const ut = [];
  for (let i = 0; i < n.antal; i++) {
    const k = [0, 0, 0, 1, 1, 1, 1, 2, 2, 2][heltal(10)], sned = slump() < n.sned;
    let bast = null, bp = 1e9;
    for (let f = 0; f < 420; f++) {
      let a = slump() < 0.62 ? 0 : Math.PI / 2;
      if (sned) a = (slump() < 0.5 ? 1 : -1) * (0.4 + slump() * 0.75);
      const v = { id: i, k, a, x: Math.round((slump() - 0.5) * n.w * 4) / 4, z: Math.round((slump() - 0.5) * n.h * 4) / 4 };
      const hx = Math.abs(Math.cos(a)) * LANGD[k] / 2 + Math.abs(Math.sin(a)) * BREDD / 2;
      const hz = Math.abs(Math.sin(a)) * LANGD[k] / 2 + Math.abs(Math.cos(a)) * BREDD / 2;
      if (Math.abs(v.x) + hx > n.w / 2 || Math.abs(v.z) + hz > n.h / 2) continue;
      const p = Math.hypot(v.x / n.w, v.z / n.h) + slump() * 0.05;
      if (p >= bp) continue;
      const r = ruta(v, 0.05);
      if (ut.some(o => krock(r, ruta(o, 0.05)))) continue;
      bast = v; bp = p;
    }
    if (bast) ut.push(bast);
  }
  return ut.length >= n.antal * 0.6 ? ut.map((v, id) => ({ ...v, id })) : null;
}

// Plocka bort fordon ett i taget och ge vart och ett en riktning som var fri just då: alltid lösbart.
function rikta(alla) {
  const stopp = alla.map(v => [0, Math.PI].map(d => { const r = vag(v, v.a + d); return alla.filter(o => o !== v && krock(r, ruta(o))); }));
  let kvar = new Set(alla); const bort = new Set();
  while (kvar.size) {
    let bast = null, bp = -1;
    for (const v of kvar) for (const d of [0, 1]) {
      const s = stopp[v.id][d]; if (s.some(o => kvar.has(o))) continue;
      const p = Math.min(s.filter(o => bort.has(o)).length, 3) + slump() * 2;
      if (p > bp) { bp = p; bast = { v, d }; }
    }
    if (!bast) { kvar.delete(val([...kvar])); continue; } // låst knut: ta bort ett fordon helt
    bast.v.a += bast.d * Math.PI; bast.v.hinder = stopp[bast.v.id][bast.d]; kvar.delete(bast.v); bort.add(bast.v);
  }
  const ut = [...bort]; ut.forEach(v => { v.hinder = v.hinder.filter(o => bort.has(o)); });
  const nr = new Map(blanda(ut.slice()).map((v, i) => [v, i]));
  ut.forEach(v => { v.hinder = v.hinder.map(o => nr.get(o)); }); ut.forEach(v => { v.id = nr.get(v); });
  return ut.sort((a, b) => a.id - b.id);
}

export const fri = (v, borta) => v.hinder.every(i => borta[i]);

// ---- Räkneläge: spelets tillstånd när allt lugnat ner sig. Oberoende av hur snabbt man trycker.
function lugna(b, s) {
  for (let mer = true; mer;) {
    mer = false;
    while (s.antal < SLINGA && s.qi < b.rader.length) { s.i[b.rader[s.qi++]]++; s.antal++; mer = true; }
    for (let p = 0; p < s.park.length; p++) {
      const q = s.park[p], n = Math.min(q.kvar, s.i[q.c]);
      if (!n) continue;
      q.kvar -= n; s.i[q.c] -= n; s.antal -= n; mer = true;
      if (!q.kvar) { s.park.splice(p--, 1); }
    }
  }
  return s;
}
const kopia = s => ({ i: s.i.slice(), antal: s.antal, qi: s.qi, park: s.park.map(p => ({ ...p })), borta: s.borta.slice(), n: s.n });
const starta = b => lugna(b, { i: Array(8).fill(0), antal: 0, qi: 0, park: [], borta: b.fordon.map(() => 0), n: 0 });
function kor(b, s, v) { s.borta[v.id] = 1; s.n++; s.park.push({ c: v.c, kvar: RADER[v.k] }); lugna(b, s); }
function valj(b, s, slarv) {
  let bast = null, bp = -1e9;
  for (const v of b.fordon) {
    if (s.borta[v.id] || !fri(v, s.borta)) continue;
    let finns = s.i[v.c]; for (const q of s.park) if (q.c === v.c) finns = -2;
    const p = Math.min(finns, RADER[v.k]) / RADER[v.k] * 3 + (finns >= RADER[v.k] ? 2 : 0) + slump() * slarv;
    if (p > bp) { bp = p; bast = v; }
  }
  return bast;
}
function spelaKlart(b, s, slarv) {
  let forsta = null;
  while (s.n < b.fordon.length) {
    if (s.park.length >= b.platser) return null;
    const v = valj(b, s, slarv); forsta ??= v; kor(b, s, v);
  }
  return s.park.length ? null : forsta;
}
export function andel(b, g = 60) { let v = 0; for (let i = 0; i < g; i++) if (spelaKlart(b, starta(b), 0.8)) v++; return v / g; }
export function tips(b, s, ms = 350) {
  const t = performance.now(); lugna(b, s);
  for (let i = 0; performance.now() - t < ms; i++) { const v = spelaKlart(b, kopia(s), 0.3 + (i % 12) * 0.5); if (v) return v; }
  return null;
}

export function kandidat(n) {
  let f = parkera(n); f = f && rikta(f); if (!f) return null;
  const farger = blanda([0, 1, 2, 3, 4, 5, 6]).slice(0, n.farger);
  blanda(f.slice()).forEach((v, i) => { v.c = farger[i % farger.length]; });
  // En tänkt utkörningsordning. Resenärerna kommer ungefär i den ordningen, mer blandat ju svårare nivå.
  const borta = f.map(() => 0), ordn = [];
  while (ordn.length < f.length) { const v = val(f.filter(v => !borta[v.id] && fri(v, borta))); borta[v.id] = 1; ordn.push({ v, kvar: RADER[v.k] }); }
  const rader = [];
  while (ordn.length) {
    const p = heltal(Math.min(n.fonster, ordn.length)), q = ordn[p], r = Math.min(q.kvar, 2 + heltal(4));
    for (let i = 0; i < r; i++) rader.push(q.v.c);
    if (!(q.kvar -= r)) ordn.splice(p, 1);
  }
  return { niva: n.id, platser: n.platser, w: n.w, h: n.h, fordon: f, rader };
}
export function nyBana(id, ms = 700) {
  const n = NIVAER.find(x => x.id === id), t = performance.now(); let bast = null, bp = 9;
  while (performance.now() - t < ms || !bast) {
    const b = kandidat(n); if (!b) continue;
    const a = andel(b, 50); if (!a) continue;
    const d = a < n.mal[0] ? n.mal[0] - a : a > n.mal[1] ? a - n.mal[1] : 0;
    if (d < bp) { bp = d; bast = b; b.andel = a; } if (!d) break;
  }
  return bast;
}

// ---- Spelet i realtid. Grafiken lyssnar på händelserna.
// Slingan: talet är raden som går där, -1 en tom lucka, -2-n en lucka som vänstra kön strax fyller med rad n.
// Varje lucka möter först högra kön och sedan vänstra. Den får nästa rad i tur redan vid den högra,
// så ingen lucka går ett varv till så länge någon väntar.
const VID = [1, 2, 3, 4, 5], HOGER = 13, VANSTER = 20;
export class Spel {
  constructor(bana, lage) {
    this.b = bana; this.h = []; this.sida = [];
    bana.rader.forEach((c, i) => { this.sida[i] = i % 2; }); // varannan rad från höger, varannan från vänster
    if (lage) this.satt(lage); else {
      this.steg = 0; this.borta = bana.fordon.map(() => 0); this.park = [];
      this.slinga = Array.from({ length: SLINGA }, (_, i) => i < bana.rader.length ? i : -1); this.qi = Math.min(SLINGA, bana.rader.length);
    }
  }
  lage() { return { steg: this.steg, borta: this.borta.slice(), park: this.park.map(({ id, kvar, plats }) => ({ id, kvar, plats })), slinga: this.slinga.slice(), qi: this.qi }; }
  satt(l) { this.steg = l.steg; this.borta = l.borta.slice(); this.slinga = l.slinga.slice(); this.qi = l.qi; this.park = l.park.map(p => ({ ...p, c: this.b.fordon[p.id].c, framme: true })); }
  plats(i) { return (i + this.steg) % SLINGA; }
  ledig() { for (let i = 0; i < this.b.platser; i++) if (!this.park.some(p => p.plats === i)) return i; return -1; }
  kor(v) { const plats = this.ledig(); if (plats < 0) return null; const p = { id: v.id, c: v.c, kvar: RADER[v.k], plats, framme: false }; this.borta[v.id] = 1; this.park.push(p); return p; }
  tick() { // slingan flyttar sig ett steg
    this.steg++; const ut = [], tagna = {};
    for (let i = 0; i < SLINGA; i++) {
      const rad = this.slinga[i], l = this.plats(i);
      if (rad >= 0 && VID.includes(l)) {
        const c = this.b.rader[rad], p = this.park.find(p => p.c === c && p.kvar);
        if (p && p.framme && !tagna[p.id]) {
          tagna[p.id] = 1; p.kvar--; this.slinga[i] = -1; ut.push({ t: 'pa', rad, p });
          if (!p.kvar) { this.park.splice(this.park.indexOf(p), 1); ut.push({ t: 'full', p }); }
        }
      } else if (rad === -1 && l === HOGER && this.qi < this.b.rader.length) { const n = this.qi++; this.slinga[i] = this.sida[n] ? n : -2 - n; }
      else if (rad < -1 && l === VANSTER) this.slinga[i] = -2 - rad;
    }
    return ut;
  }
  arbetar() { return this.fylls() || this.park.some(p => this.slinga.some(r => r >= 0 && this.b.rader[r] === p.c)); }
  fylls() { return this.slinga.some(r => r < -1 || (r === -1 && this.qi < this.b.rader.length)); }
  bokade() { return this.slinga.filter(r => r < -1).map(r => -2 - r).sort((a, b) => a - b); }
  klar() { return !this.park.length && this.borta.every(Boolean); }
  fast() { return this.park.length === this.b.platser && this.park.every(p => p.framme) && !this.arbetar(); }
  rakna() {
    const i = Array(8).fill(0); let antal = 0; for (const r of this.slinga) if (r !== -1) { i[this.b.rader[r < 0 ? -2 - r : r]]++; antal++; }
    return { i, antal, qi: this.qi, park: this.park.map(p => ({ c: p.c, kvar: p.kvar })), borta: this.borta.slice(), n: this.borta.filter(Boolean).length };
  }
}
