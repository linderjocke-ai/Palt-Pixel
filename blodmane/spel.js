// Blodmåne – spelreglerna: monster, vapen, butik och vågor. Ren logik utan grafik.
import { Karta, iLada } from "./hus.js";

export const FIENDER = {
  zombie:   { namn: "Zombie",    hp: 8,   fart: 0.42, hojd: 1.35, r: 0.22, skada: 12, mynt: 10,  kostar: 2,  fran: 1 },
  springare:{ namn: "Springare", hp: 6,   fart: 0.95, hojd: 1.20, r: 0.18, skada: 10, mynt: 14,  kostar: 3,  fran: 3 },
  bjasse:   { namn: "Bjässe",    hp: 32,  fart: 0.28, hojd: 1.60, r: 0.34, skada: 25, mynt: 45,  kostar: 7,  fran: 4 },
  vampyr:   { namn: "Vampyr",    hp: 10,  fart: 0.70, hojd: 1.48, r: 0.20, skada: 15, mynt: 22,  kostar: 4,  fran: 2, flyger: true },
  fladder:  { namn: "Fladdermus",hp: 1,   fart: 0.90, hojd: 0.05, r: 0.10, skada: 5,  mynt: 4,   kostar: 1,  fran: 2, flyger: true },
  greve:    { namn: "Greven",    hp: 90,  fart: 0.50, hojd: 1.70, r: 0.30, skada: 28, mynt: 220, kostar: 0,  fran: 99, flyger: true },
};
export const PILAR = {
  tra:  { namn: "Träpil",      farg: "#d9a066" },
  is:   { namn: "Ispil",       farg: "#8fe4ff" },
  eld:  { namn: "Eldpil",      farg: "#ff8a2a" },
  bomb: { namn: "Bombpil",     farg: "#ff4d4d" },
  el:   { namn: "Elpil",       farg: "#c6a4ff" },
};
export const VAPEN = {
  pistol: { namn: "Pistol" }, hagel: { namn: "Hagelgevär" }, bage: { namn: "Pilbåge" }, svard: { namn: "Svärd" },
  laser: { namn: "Lasersvärd" }, stjarna: { namn: "Kaststjärnor" }, bomb: { namn: "Bomber" },
};
export const BUTIK = [
  { id: "plaster", namn: "Förband",       text: "+40 hälsa",        pris: 60 },
  { id: "skold",   namn: "Sköld",         text: "tål 3 hugg",       pris: 90 },
  { id: "ammo",    namn: "Pistolskott",   text: "+36 skott",        pris: 40 },
  { id: "hagel",   namn: "Hagelgevär",    text: "med 12 skott",     pris: 250, en: true },
  { id: "patron",  namn: "Patroner",      text: "+12 till hagel",   pris: 60,  krav: "hagel" },
  { id: "bage",    namn: "Pilbåge",       text: "med 15 träpilar",  pris: 120, en: true },
  { id: "p_tra",   namn: "Träpilar",      text: "+15",              pris: 30,  krav: "bage" },
  { id: "p_is",    namn: "Ispilar",       text: "+6, fryser",       pris: 70,  krav: "bage" },
  { id: "p_eld",   namn: "Eldpilar",      text: "+6, bränner",      pris: 70,  krav: "bage" },
  { id: "p_bomb",  namn: "Bombpilar",     text: "+4, sprängs",      pris: 110, krav: "bage" },
  { id: "p_el",    namn: "Elpilar",       text: "+6, hoppar vidare",pris: 100, krav: "bage" },
  { id: "bomb",    namn: "Bomber",        text: "+3",               pris: 80 },
  { id: "stjarna", namn: "Kaststjärnor",  text: "+12",              pris: 50 },
  { id: "laser",   namn: "Lasersvärd",    text: "skär igenom allt", pris: 450, en: true },
];
const SAKER = ["flaska", "glas", "ljusstake", "lampa", "dosa", "vas", "bok"];
export const HALSA_MAX = 100;

const klam = (v, a, b) => v < a ? a : v > b ? b : v;
const V = (x = 0, y = 0, z = 0) => ({ x, y, z });
const plus = (a, b, s = 1) => V(a.x + b.x * s, a.y + b.y * s, a.z + b.z * s);
const minus = (a, b) => V(a.x - b.x, a.y - b.y, a.z - b.z);
const langd = a => Math.hypot(a.x, a.y, a.z);
const norm = a => { const l = langd(a) || 1; return V(a.x / l, a.y / l, a.z / l); };
const avst = (a, b) => langd(minus(a, b));
export function tillStracka(p, a, b) {
  const d = minus(b, a), l = d.x * d.x + d.y * d.y + d.z * d.z;
  const t = l > 0 ? klam(((p.x - a.x) * d.x + (p.y - a.y) * d.y + (p.z - a.z) * d.z) / l, 0, 1) : 0;
  return { d: avst(p, plus(a, d, t)), t };
}

export const huvudPos = f => V(f.x, f.y + (f.typ === "fladder" ? 0 : f.hojd + 0.02), f.z);
export const brostPos = f => V(f.x, f.y + f.hojd * 0.68, f.z);
// Zombiens armar sträcks framåt: axel och hand för sida -1 eller 1.
export function arm(f, sida) {
  const s = f.hojd / 1.35, sx = Math.cos(f.vand) * sida, sz = -Math.sin(f.vand) * sida, fx = Math.sin(f.vand), fz = Math.cos(f.vand);
  const b = f.typ === "bjasse" ? 0.3 : 0.2;
  const axel = V(f.x + sx * b * s, f.y + 0.98 * s, f.z + sz * b * s);
  return { axel, hand: V(axel.x + fx * 0.48 * s, axel.y - 0.04, axel.z + fz * 0.48 * s) };
}
// Träffar sträckan a–b monstret? "huvud", "kropp" eller null. Ger också var längs sträckan.
export function traffar(f, a, b, extra = 0) {
  const h = tillStracka(huvudPos(f), a, b);
  if (f.typ === "fladder") return h.d < f.r + 0.03 + extra ? { del: "kropp", t: h.t } : null;
  const stor = f.hojd / 1.35;
  if (h.d < 0.14 * stor + extra) return { del: "huvud", t: h.t };
  const n = 7;
  let bast = null;
  for (let i = 0; i < n; i++) {
    const p = V(f.x, f.y + 0.15 + (f.hojd - 0.3) * i / (n - 1), f.z), q = tillStracka(p, a, b);
    if (q.d < f.r * (i < 3 ? 0.75 : 1) + extra && (!bast || q.t < bast.t)) bast = { del: "kropp", t: q.t };
  }
  return bast;
}

export class Spel {
  constructor({ hus, huvud, lage = "oandligt", mal = 10, slump = Math.random }) {
    Object.assign(this, { hus, lage, mal, slump });
    this.huvud = V(huvud.x, huvud.y, huvud.z);
    this.karta = new Karta(hus, this.huvud);
    this.fiender = []; this.ingangar = []; this.skott = []; this.saker = []; this.handelser = [];
    this.tid = 0; this.vag = 0; this.fas = "vanta"; this.fasTid = 4; this.ko = []; this.koTid = 0; this.kartTid = 0;
    this.halsa = HALSA_MAX; this.skold = 0; this.mynt = 60; this.poang = 0; this.dodade = 0; this.kombo = 0; this.komboTid = 0; this.skydd = 0;
    this.har = { pistol: true, svard: true, hagel: false, bage: false, laser: false };
    this.ammo = { pistol: 60, hagel: 0, stjarna: 8, bomb: 2, tra: 0, is: 0, eld: 0, bomb_pil: 0, el: 0 };
    this.pil = "tra";
    this.hander = [0, 1].map(i => ({ vapen: i ? "pistol" : "svard", haller: null, kyl: 0, var_t: false, var_g: false, spanner: null,
      spar: [], pos: V(), rikt: V(0, 0, -1), aktiv: false, spets: null, tagArm: null }));
    this.nr = 1;
    this.fyllSaker();
  }

  get klart() { return this.fas === "vunnet" || this.fas === "forlorat"; }
  ut(typ, data = {}) { this.handelser.push({ typ, ...data }); }
  hamtaHandelser() { const h = this.handelser; this.handelser = []; return h; }
  pilAntal(p) { return this.ammo[p === "bomb" ? "bomb_pil" : p]; }

  // Lösa saker att kasta, utplacerade på husets möbler.
  fyllSaker() {
    const h = this.hus, ytor = h.mobler.filter(m => m.topp - h.golv > 0.3 && m.topp - h.golv < 1.35 && !/screen|bed|lamp|plant/.test(m.label));
    const nara = ytor.sort((a, b) => Math.hypot(a.x - this.huvud.x, a.z - this.huvud.z) - Math.hypot(b.x - this.huvud.x, b.z - this.huvud.z)).slice(0, 5);
    let n = this.saker.length;
    for (let forsok = 0; forsok < 60 && n < 9; forsok++) {
      let p;
      if (nara.length) {
        const m = nara[forsok % nara.length], c = Math.cos(m.yaw), s = Math.sin(m.yaw);
        const u = (this.slump() * 2 - 1) * Math.max(0, m.hx - 0.1), w = (this.slump() * 2 - 1) * Math.max(0, m.hz - 0.1);
        p = V(m.x + u * c - w * s, m.topp + 0.07, m.z + u * s + w * c);
      } else {
        const a = this.slump() * 6.28; p = V(this.huvud.x + Math.cos(a) * 0.9, h.golv + 0.07, this.huvud.z + Math.sin(a) * 0.9);
      }
      if (this.saker.some(s => avst(s, p) < 0.16)) continue;
      this.saker.push({ id: this.nr++, sort: SAKER[Math.floor(this.slump() * SAKER.length)], ...p }); n++;
    }
  }

  // ---------- Vågor ----------
  nyVag() {
    this.vag++;
    const n = this.vag, sista = this.lage === "overlev" && n === this.mal, boss = sista || n % 5 === 0;
    let budget = Math.round(4 + n * 3 + Math.max(0, n - 8) * 1.5);
    if (boss) budget = Math.round(budget * 0.35);
    const valbara = Object.keys(FIENDER).filter(k => FIENDER[k].fran <= n), ko = [];
    for (const k of valbara) if (FIENDER[k].fran === n && !boss) { ko.push(k); budget -= FIENDER[k].kostar; }
    while (budget > 0) {
      const m = valbara.filter(k => FIENDER[k].kostar <= budget);
      if (!m.length) { if (!ko.length) ko.push("zombie"); break; }
      const k = this.slump() < 0.35 && budget >= 2 ? "zombie" : m[Math.floor(this.slump() * m.length)];
      ko.push(k); budget -= FIENDER[k].kostar;
    }
    for (let i = ko.length - 1; i > 0; i--) { const j = Math.floor(this.slump() * (i + 1)); [ko[i], ko[j]] = [ko[j], ko[i]]; }
    if (boss) ko.unshift("greve");
    this.ko = ko; this.koTid = 0.5; this.fas = "strid";
    this.ut("vag", { vag: n, boss, sista });
  }
  oppna(typ) {
    const T = FIENDER[typ];
    const s = this.karta.ingang(this.huvud, this.slump, !!T.flyger, typ === "greve" ? "dorr" : null);
    this.ingangar.push({ id: this.nr++, ...s, vem: typ, t: 0, fodd: false });
    this.ut("ingang", { pos: s.yta, sort: s.typ });
  }
  fod(s) {
    const T = FIENDER[s.vem], g = this.hus.golv;
    let hp = T.hp;
    if (s.vem === "greve") hp = 40 + Math.ceil(this.vag / 5) * 35;
    else if (this.vag > 6 && s.vem !== "fladder") hp = Math.round(hp * (1 + (this.vag - 6) * 0.07));
    const bak = s.typ === "tak" ? 0 : 0.4;
    const start = V(s.inne.x - s.n.x * (0.45 + bak), g, s.inne.z - s.n.z * (0.45 + bak));
    if (s.typ === "tak") start.y = this.hus.tak + 0.1;
    else if (s.typ === "fonster") start.y = s.o.y0;
    else if (s.typ === "spricka" && T.flyger) start.y = g + 0.7;
    const f = { id: this.nr++, typ: s.vem, ...start, hp, max: hp, hojd: T.hojd, r: T.r, vand: Math.atan2(s.n.x, s.n.z),
      intag: { t: 0, tid: s.typ === "dorr" ? 1.4 : 1.9, fran: V(start.x, start.y, start.z), till: V(s.inne.x, g, s.inne.z), sort: s.typ },
      t: 0, fas: this.slump() * 6.28, sla: 0, vila: 0, skakad: 0, fryst: 0, brinner: 0, blink: 0, armar: [true, true], grepp: 0, hopp: 3, borta: false, traffTid: [0, 0] };
    if (s.vem === "fladder") { f.intag.till.y = g + 1.5; if (s.typ !== "tak") f.y = f.intag.fran.y = g + 1.3; }
    this.fiender.push(f);
    this.ut("fodd", { fiende: f, sort: s.typ, pos: s.yta });
    return f;
  }

  // ---------- Skada ----------
  skada(f, n, { del = "kropp", sort = "skott", pos } = {}) {
    if (f.borta) return;
    let s = n;
    if (del === "huvud") s *= 2;
    if (f.typ === "vampyr" || f.typ === "greve") s *= sort === "tra" ? 1.7 : sort === "eld" ? 1.4 : 1;
    f.hp -= s; f.blink = 0.1;
    this.ut("traff", { fiende: f, pos: pos || brostPos(f), sort, del });
    if (f.hp > 0) return;
    f.borta = true; this.dodade++;
    this.kombo++; this.komboTid = 4;
    const T = FIENDER[f.typ], faktor = Math.min(5, 1 + Math.floor(this.kombo / 4));
    this.mynt += T.mynt + (del === "huvud" ? 5 : 0);
    this.poang += (T.mynt * 10 + (del === "huvud" ? 50 : 0)) * faktor;
    this.ut("dod", { fiende: f, sort, del, faktor });
  }
  small(pos, radie, skada, sort = "bomb") {
    this.ut("small", { pos: V(pos.x, pos.y, pos.z), radie, sort });
    for (const f of [...this.fiender]) {
      const d = avst(brostPos(f), pos);
      if (!f.borta && d < radie + f.r) { this.skada(f, Math.ceil(skada * (d < radie * 0.5 ? 1 : 0.6)), { sort }); if (!f.borta && f.typ !== "greve") f.skakad = 0.9; }
    }
  }
  blixt(fran, forsta, skada) {
    const tagna = new Set([forsta]); let nu = forsta;
    this.skada(forsta, skada, { sort: "el" }); forsta.skakad = 1;
    for (let i = 0; i < 4; i++) {
      let bast = null, bd = 2.2;
      for (const f of this.fiender) { const d = avst(brostPos(f), brostPos(nu)); if (!f.borta && !tagna.has(f) && d < bd) { bd = d; bast = f; } }
      if (!bast) break;
      this.ut("blixt", { fran: brostPos(nu), till: brostPos(bast) });
      tagna.add(bast); this.skada(bast, skada, { sort: "el" }); bast.skakad = 1; nu = bast;
    }
  }
  skadaSpelare(n, vem) {
    if (this.klart || this.skydd > 0) return;
    this.skydd = 0.5; this.kombo = 0;
    if (this.skold > 0) { this.skold--; this.ut("skoldtraff"); return; }
    this.halsa = Math.max(0, this.halsa - n);
    this.ut("aj", { halsa: this.halsa });
    if (vem && (vem.typ === "vampyr" || vem.typ === "greve")) vem.hp = Math.min(vem.max, vem.hp + vem.max * 0.15);
    if (!this.halsa) { this.fas = "forlorat"; this.ut("slut", { vunnet: false }); }
  }

  // Hur långt når en raka linje innan den tar i en vägg eller möbel?
  fritt(a, d, max = 12) {
    let basta = max;
    for (const v of this.hus.vaggar) {
      const namnare = d.x * v.n.x + d.z * v.n.z;
      if (namnare >= -1e-4) continue;
      const t = ((v.a.x - a.x) * v.n.x + (v.a.z - a.z) * v.n.z) / namnare;
      if (t <= 0 || t >= basta) continue;
      const p = plus(a, d, t), ex = v.b.x - v.a.x, ez = v.b.z - v.a.z;
      const u = ((p.x - v.a.x) * ex + (p.z - v.a.z) * ez) / (ex * ex + ez * ez);
      if (u < 0 || u > 1 || p.y < v.y0 || p.y > v.y1) continue;
      if (this.hus.oppningar.some(o => Math.hypot(o.c.x - p.x, o.c.z - p.z) < o.b / 2 && Math.abs(o.c.y - p.y) < o.h / 2)) continue;
      basta = t;
    }
    if (d.y < 0) basta = Math.min(basta, Math.max(0, (this.hus.golv - a.y) / d.y));
    return basta;
  }

  // ---------- Vapen ----------
  lista() {
    return ["pistol", this.har.hagel && "hagel", this.har.bage && "bage", "svard", this.har.laser && "laser", "stjarna", "bomb"].filter(Boolean);
  }
  byt(i, steg) {
    const h = this.hander[i]; if (h.haller) return;
    const l = this.lista(), nu = l.indexOf(h.vapen);
    let v = l[(nu + steg + l.length) % l.length];
    // Bara en hand i taget kan hålla bågen.
    if (v === "bage" && this.hander[1 - i].vapen === "bage") v = l[(l.indexOf(v) + steg + l.length) % l.length];
    h.vapen = v; h.spanner = null;
    this.ut("byte", { hand: i, vapen: v });
  }
  // Val i handledsmenyn.
  valj(i, vapen) {
    const h = this.hander[i], annan = this.hander[1 - i];
    if (h.haller || !this.lista().includes(vapen)) return;
    // Bara en hand i taget kan hålla bågen: den andra får det här vapnet i stället.
    if (vapen === "bage" && annan.vapen === "bage") { annan.vapen = h.vapen === "bage" ? "svard" : h.vapen; annan.spanner = null; }
    h.vapen = vapen; h.spanner = null;
    this.ut("byte", { hand: i, vapen });
  }
  valjPil(pil) {
    if (!this.pilAntal(pil)) return;
    this.pil = pil; this.ut("pilbyte", { pil });
  }
  bytPil(steg) {
    const l = Object.keys(PILAR);
    let i = l.indexOf(this.pil);
    for (let k = 0; k < l.length; k++) { i = (i + steg + l.length) % l.length; if (this.pilAntal(l[i]) > 0) break; }
    this.pil = l[i]; this.ut("pilbyte", { pil: this.pil });
  }
  skjutKula(pos, rikt, skada, sort) {
    const d = norm(rikt), max = this.fritt(pos, d);
    const slut = plus(pos, d, max);
    let traff = null;
    for (const f of this.fiender) { const t = !f.borta && traffar(f, pos, slut, 0.025); if (t && (!traff || t.t < traff.t)) traff = { ...t, f }; }
    const b = traff ? plus(pos, d, max * traff.t) : slut;
    this.ut("spar", { fran: pos, till: b, vagg: !traff && max < 11, sort });
    if (traff) { this.skada(traff.f, skada, { del: traff.del, sort, pos: b }); if (!traff.f.borta && sort === "hagel") traff.f.skakad = 0.4; }
  }
  fran(pos, rikt) { return plus(pos, rikt, 0.12); }
  kasta(sort, pos, fart, extra = {}) {
    this.skott.push({ id: this.nr++, sort, ...V(pos.x, pos.y, pos.z), v: V(fart.x, fart.y, fart.z), t: 0, borta: false, ...extra });
  }
  // Fart vid släpp: handens rörelse, annars dit man siktar.
  kastfart(h, styrka = 4) {
    const a = h.spar[0], z = h.spar[h.spar.length - 1];
    let v = V();
    if (a && z && z.t - a.t > 0.02) v = V((z.p.x - a.p.x) / (z.t - a.t), (z.p.y - a.p.y) / (z.t - a.t), (z.p.z - a.p.z) / (z.t - a.t));
    const s = langd(v);
    if (s < 0.8) return plus(V(0, 0.7, 0), h.rikt, styrka);
    // Förstärk kastet och dra det lite mot närmaste monster i riktningen.
    let d = norm(v); const fart = klam(s * 1.7, 3, 9);
    let bast = null, bv = 0.45;
    for (const f of this.fiender) { const m = norm(minus(brostPos(f), h.pos)); const vk = Math.acos(klam(m.x * d.x + m.y * d.y + m.z * d.z, -1, 1)); if (vk < bv) { bv = vk; bast = m; } }
    if (bast) d = norm(V(d.x * 0.3 + bast.x * 0.7, d.y * 0.3 + bast.y * 0.7 + 0.06, d.z * 0.3 + bast.z * 0.7));
    return V(d.x * fart, d.y * fart, d.z * fart);
  }

  styrHand(i, inp, dt) {
    const h = this.hander[i];
    h.aktiv = !!inp?.aktiv;
    if (!h.aktiv) { h.var_t = h.var_g = false; h.spets = null; return; }
    h.pos = V(inp.pos.x, inp.pos.y, inp.pos.z); h.rikt = norm(inp.rikt); h.kyl -= dt;
    h.spar.push({ t: this.tid, p: h.pos });
    while (h.spar.length > 2 && this.tid - h.spar[0].t > 0.1) h.spar.shift();
    const T = inp.trigger, G = inp.grip, nyT = T && !h.var_t, nyG = G && !h.var_g;
    h.var_t = T; h.var_g = G;
    const annan = this.hander[1 - i];

    // 1. Håller något som greppats.
    if (h.haller) {
      const x = h.haller;
      if (x.typ === "sak" && !G) { this.kasta("sak", h.pos, this.kastfart(h), { sak: x.sort }); h.haller = null; this.ut("kast", { hand: i }); }
      else if (x.typ === "bomb" && !T && !G) { this.kasta("bomb", h.pos, this.kastfart(h)); h.haller = null; this.ut("kast", { hand: i }); }
      else if (x.typ === "arm") {
        if (!G) { this.kasta("sak", h.pos, this.kastfart(h, 3), { sak: "arm" }); h.haller = null; this.ut("kast", { hand: i }); }
        else this.hugg(i, 0.55, 5, "arm", dt);
      }
      return;
    }
    // 2. Drar loss en arm.
    if (h.tagArm) {
      const f = h.tagArm.f;
      if (!G || f.borta) { h.tagArm = null; f.grepp = 0; }
      else {
        f.grepp = 0.15;
        if (avst(h.pos, h.tagArm.vid) > 0.2) {
          const sida = h.tagArm.sida;
          f.armar[sida < 0 ? 0 : 1] = false; h.tagArm = null; h.haller = { typ: "arm", liv: 6, av: f.typ };
          this.ut("slit", { hand: i, fiende: f, pos: arm(f, sida).axel });
          this.skada(f, 5, { sort: "slit" }); if (!f.borta) f.skakad = 1.6;
        }
        return;
      }
    }
    // 3. Spänner bågen i den andra handen.
    if (h.spanner) {
      const drag = minus(annan.pos, h.pos), L = langd(drag);
      h.spanner.drag = klam(L / 0.45, 0, 1); h.spanner.pos = h.pos;
      if (!T && !G) {
        if (L > 0.12 && this.pilAntal(this.pil) > 0) {
          const d = norm(drag), fart = 5 + 13 * h.spanner.drag;
          this.ammo[this.pil === "bomb" ? "bomb_pil" : this.pil]--;
          this.kasta("pil", annan.pos, V(d.x * fart, d.y * fart, d.z * fart), { pil: this.pil, kraft: 0.4 + 0.6 * h.spanner.drag });
          this.ut("pilskott", { hand: i, pil: this.pil });
          if (!this.pilAntal(this.pil)) this.bytPil(1);
        }
        h.spanner = null;
      }
      return;
    }
    if (annan.aktiv && annan.vapen === "bage" && !annan.haller && (nyT || nyG) && avst(h.pos, annan.pos) < 0.25) {
      if (this.pilAntal(this.pil) > 0) { h.spanner = { drag: 0, pos: h.pos }; this.ut("spann", { hand: i }); }
      else this.ut("tomt", { hand: i });
      return;
    }
    // 4. Gripa: en arm, en lös sak.
    if (nyG) {
      for (const f of this.fiender) {
        if (f.borta || f.intag?.t < 0.5 || !/zombie|springare|bjasse/.test(f.typ)) continue;
        for (const sida of [-1, 1]) {
          if (!f.armar[sida < 0 ? 0 : 1]) continue;
          const a = arm(f, sida);
          if (tillStracka(h.pos, a.axel, a.hand).d < 0.16) { h.tagArm = { f, sida, vid: h.pos }; f.grepp = 0.15; this.ut("grepp", { hand: i }); return; }
        }
      }
      let bast = null, bd = 0.22;
      for (const s of this.saker) { const d = avst(h.pos, s); if (d < bd) { bd = d; bast = s; } }
      // Saker en bit bort går att dra till sig genom att sikta på dem.
      if (!bast) for (const s of this.saker) { const m = minus(s, h.pos), L = langd(m); if (L < 2.5 && (m.x * h.rikt.x + m.y * h.rikt.y + m.z * h.rikt.z) / L > 0.985) { bast = s; break; } }
      if (bast) { this.saker.splice(this.saker.indexOf(bast), 1); h.haller = { typ: "sak", sort: bast.sort }; this.ut("grepp", { hand: i }); return; }
    }
    // 5. Vapnet.
    // Handen som drar bågen skjuter inte samtidigt.
    if (annan.vapen === "bage" && avst(h.pos, annan.pos) < 0.25) return;
    const a = this.ammo;
    if (h.vapen === "pistol" && (nyT || (T && h.kyl <= -0.12)) && h.kyl <= 0) {
      if (a.pistol > 0) { a.pistol--; h.kyl = 0.2; this.ut("skott", { hand: i, vapen: "pistol" }); this.skjutKula(this.fran(h.pos, h.rikt), h.rikt, 3, "skott"); }
      else if (nyT) this.ut("tomt", { hand: i });
    } else if (h.vapen === "hagel" && nyT && h.kyl <= 0) {
      if (a.hagel > 0) {
        a.hagel--; h.kyl = 0.75; this.ut("skott", { hand: i, vapen: "hagel" });
        for (let k = 0; k < 7; k++) {
          const s = () => (this.slump() - 0.5) * 0.17;
          this.skjutKula(this.fran(h.pos, h.rikt), V(h.rikt.x + s(), h.rikt.y + s(), h.rikt.z + s()), 2, "hagel");
        }
      } else this.ut("tomt", { hand: i });
    } else if (h.vapen === "stjarna" && nyT && h.kyl <= 0) {
      if (a.stjarna > 0) { a.stjarna--; h.kyl = 0.18; this.kasta("stjarna", this.fran(h.pos, h.rikt), V(h.rikt.x * 11, h.rikt.y * 11 + 0.2, h.rikt.z * 11)); this.ut("kast", { hand: i }); }
      else this.ut("tomt", { hand: i });
    } else if (h.vapen === "bomb" && (nyT || nyG)) {
      if (a.bomb > 0) { a.bomb--; h.haller = { typ: "bomb" }; this.ut("grepp", { hand: i }); }
      else this.ut("tomt", { hand: i });
    } else if (h.vapen === "svard") this.hugg(i, 0.8, 6, "svard", dt);
    else if (h.vapen === "laser") this.hugg(i, 0.95, 14, "laser", dt);
  }
  // Närstrid: det räknas bara när man faktiskt svingar.
  hugg(i, längd, skada, sort, dt) {
    const h = this.hander[i], spets = plus(h.pos, h.rikt, längd), förra = h.spets;
    h.spets = { p: spets, sort };
    if (!förra || förra.sort !== sort || dt <= 0) return;
    const fart = avst(spets, förra.p) / dt;
    if (sort === "laser") for (const s of this.skott) if (s.sort === "orb" && !s.borta && tillStracka(s, h.pos, spets).d < 0.1) { s.borta = true; this.ut("avvisad", { pos: V(s.x, s.y, s.z) }); }
    if (fart < 1.4) return;
    for (const f of [...this.fiender]) {
      if (f.borta || f.traffTid[i] > this.tid) continue;
      let t = traffar(f, h.pos, spets, 0.02);
      // Hela svepet räknas, så att snabba hugg inte går igenom.
      if (!t) t = traffar(f, förra.p, spets, 0.02);
      if (!t) continue;
      f.traffTid[i] = this.tid + 0.35; f.skakad = Math.max(f.skakad, sort === "arm" ? 0.5 : 0.35);
      this.ut("hugg", { hand: i, sort, pos: brostPos(f) });
      this.skada(f, skada, { del: t.del, sort, pos: t.del === "huvud" ? huvudPos(f) : brostPos(f) });
      if (sort === "arm" && h.haller) {
        if (--h.haller.liv <= 0) { h.haller = null; h.spets = null; this.ut("sylta", { hand: i, pos: spets }); return; }
      }
    }
  }

  kop(id) {
    const v = BUTIK.find(b => b.id === id);
    if (!v || this.fas !== "butik" || this.mynt < v.pris || (v.en && this.har[id]) || (v.krav && !this.har[v.krav])) return false;
    if (id === "plaster" && this.halsa >= HALSA_MAX) return false;
    if (id === "skold" && this.skold >= 3) return false;
    this.mynt -= v.pris;
    const a = this.ammo;
    if (id === "plaster") this.halsa = Math.min(HALSA_MAX, this.halsa + 40);
    else if (id === "skold") this.skold = 3;
    else if (id === "ammo") a.pistol += 36;
    else if (id === "hagel") { this.har.hagel = true; a.hagel += 12; this.hander[1].vapen = "hagel"; }
    else if (id === "patron") a.hagel += 12;
    else if (id === "bage") { this.har.bage = true; a.tra += 15; this.hander[0].vapen = "bage"; }
    else if (id === "p_tra") a.tra += 15;
    else if (id === "p_is") { a.is += 6; this.pil = "is"; }
    else if (id === "p_eld") { a.eld += 6; this.pil = "eld"; }
    else if (id === "p_bomb") { a.bomb_pil += 4; this.pil = "bomb"; }
    else if (id === "p_el") { a.el += 6; this.pil = "el"; }
    else if (id === "bomb") a.bomb += 3;
    else if (id === "stjarna") a.stjarna += 12;
    else if (id === "laser") { this.har.laser = true; this.hander[0].vapen = this.hander[0].vapen === "bage" ? "bage" : "laser"; if (this.hander[0].vapen === "bage") this.hander[1].vapen = "laser"; }
    this.ut("kop", { id });
    return true;
  }
  nasta() { if (this.fas === "butik") { this.fas = "vanta"; this.fasTid = 2.5; } }

  // ---------- Tiden går ----------
  steg(dt, indata = []) {
    if (this.klart) return;
    dt = Math.min(dt, 0.05);
    this.tid += dt; this.skydd -= dt;
    if ((this.komboTid -= dt) <= 0) this.kombo = 0;
    if ((this.kartTid -= dt) <= 0) { this.kartTid = 0.5; this.karta.mal(this.huvud); }
    for (let i = 0; i < 2; i++) this.styrHand(i, indata[i], dt);

    if (this.fas === "vanta") { if ((this.fasTid -= dt) <= 0) this.nyVag(); }
    else if (this.fas === "strid") {
      const ute = this.fiender.length + this.ingangar.filter(s => !s.fodd).length;
      if (this.ko.length && ((this.koTid -= dt) <= 0 || !ute) && ute < Math.min(9, 2 + Math.ceil(this.vag * 0.8))) {
        this.oppna(this.ko.shift()); this.koTid = Math.max(0.8, 3 - this.vag * 0.18);
      }
    }
    for (const s of this.ingangar) { s.t += dt; if (!s.fodd && s.t >= 1) { s.fodd = true; this.fod(s); } }
    this.ingangar = this.ingangar.filter(s => s.t < 4);

    this.stegFiender(dt);
    this.stegSkott(dt);
    this.fiender = this.fiender.filter(f => !f.borta);
    this.skott = this.skott.filter(s => !s.borta);

    if (this.fas === "strid" && !this.ko.length && !this.fiender.length && !this.ingangar.some(s => !s.fodd)) this.vagKlar();
  }
  vagKlar() {
    const mynt = 60 + 20 * this.vag;
    this.mynt += mynt; this.poang += 300 * this.vag + this.halsa * 3; this.skott = [];
    if (this.lage === "overlev" && this.vag >= this.mal) {
      this.poang += this.halsa * 30 + 2000; this.fas = "vunnet"; this.ut("slut", { vunnet: true }); return;
    }
    for (const h of this.hander) { if (h.haller?.typ === "bomb") this.ammo.bomb++; h.haller = h.tagArm = h.spanner = h.spets = null; }
    this.fas = "butik"; this.fyllSaker();
    this.ut("vagklar", { vag: this.vag, mynt });
  }

  stegFiender(dt) {
    const h = this.huvud, g = this.hus.golv, fartfaktor = Math.min(1.7, 1 + (this.vag - 1) * 0.04);
    for (const f of this.fiender) {
      if (f.borta) continue;
      const T = FIENDER[f.typ];
      f.blink -= dt; f.skakad -= dt; f.grepp -= dt;
      if (f.brinner > 0) { f.brinner -= dt; if ((f.brandTid = (f.brandTid || 0) - dt) <= 0) { f.brandTid = 0.6; this.skada(f, 2, { sort: "eld" }); if (f.borta) continue; } }
      if (f.fryst > 0) { f.fryst -= dt; continue; }
      f.t += dt;
      if (f.intag) {
        const I = f.intag; I.t = Math.min(1, I.t + dt / I.tid);
        const k = I.sort === "tak" ? I.t * I.t : I.t;
        f.x = I.fran.x + (I.till.x - I.fran.x) * (I.sort === "tak" ? I.t : k);
        f.z = I.fran.z + (I.till.z - I.fran.z) * (I.sort === "tak" ? I.t : k);
        const lyft = I.sort === "fonster" || (I.sort === "spricka" && T.flyger) ? Math.sin(Math.min(1, I.t * 1.4) * Math.PI) * 0.25 : 0;
        f.y = I.fran.y + (I.till.y - I.fran.y) * (I.sort === "tak" ? k : Math.max(0, I.t * 2 - 1)) + lyft;
        if (I.t >= 1) f.intag = null;
        continue;
      }
      if (f.skakad > 0 || f.grepp > 0) continue;
      const dx = h.x - f.x, dz = h.z - f.z, d = Math.hypot(dx, dz) || 1;
      const nara = f.typ === "fladder" ? 0.28 : 0.5 + (f.typ === "bjasse" ? 0.15 : 0);
      // Vänd mot spelaren när de är nära, annars dit de går.
      let r = { x: dx / d, z: dz / d };
      if (f.typ === "greve" || f.typ === "vampyr") {
        if ((f.hopp -= dt) <= 0) {
          f.hopp = 3 + this.slump() * 3;
          const s = this.slump() < 0.5 ? -0.7 : 0.7, nx = f.x - r.z * s, nz = f.z + r.x * s;
          if (d > 1 && this.karta.avstand(nx, nz, true) < 25) { this.ut("dimma", { pos: brostPos(f) }); f.x = nx; f.z = nz; this.ut("dimma", { pos: brostPos(f) }); }
        }
      }
      if (d > nara) {
        r = this.karta.riktning(f.x, f.z, !!T.flyger, h);
        const v = T.fart * (f.typ === "fladder" ? 1 : fartfaktor) * (f.armar[0] || f.armar[1] ? 1 : 0.8);
        const svang = f.typ === "fladder" ? Math.sin(f.t * 5 + f.fas) * 0.6 : 0;
        f.x += (r.x - r.z * svang) * v * dt; f.z += (r.z + r.x * svang) * v * dt;
        f.sla = 0;
      }
      let onskad = g;
      if (f.typ === "fladder") onskad = h.y - 0.15 + Math.sin(f.t * 4 + f.fas) * 0.2;
      else if (T.flyger) {
        const over = this.hus.mobler.filter(m => iLada(m, f.x, f.z, 0.1)).reduce((a, m) => Math.max(a, m.topp), g);
        onskad = over + (over > g ? 0.08 : 0.06 + Math.sin(f.t * 2 + f.fas) * 0.04);
      }
      f.y += (onskad - f.y) * Math.min(1, dt * 3);
      let vand = Math.atan2(r.x, r.z) - f.vand; vand = Math.atan2(Math.sin(vand), Math.cos(vand)); f.vand += vand * Math.min(1, dt * 6);
      // Anfall: en tydlig uppladdning som går att hinna stoppa.
      f.vila -= dt;
      if (d <= nara + 0.08 && f.vila <= 0) {
        if (!f.sla) this.ut("laddar", { fiende: f });
        f.sla += dt;
        const handlos = !f.armar[0] && !f.armar[1];
        if (f.sla > (f.typ === "fladder" ? 0.25 : 0.8)) {
          f.sla = 0; f.vila = 1.2;
          this.skadaSpelare(Math.round(T.skada * (handlos ? 0.6 : 1)), f);
          if (f.typ === "fladder") f.borta = true;
        }
      }
    }
    // Håll isär dem.
    for (let i = 0; i < this.fiender.length; i++) for (let j = i + 1; j < this.fiender.length; j++) {
      const a = this.fiender[i], b = this.fiender[j];
      if (a.intag || b.intag || a.typ === "fladder" || b.typ === "fladder") continue;
      const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz), min = a.r + b.r;
      if (d < min && d > 1e-4) { const k = (min - d) / d * 0.3; a.x += dx * k; a.z += dz * k; b.x -= dx * k; b.z -= dz * k; }
    }
    // Greven kallar på fladdermöss.
    for (const f of [...this.fiender]) if (f.typ === "greve" && !f.intag && f.fryst <= 0) {
      if ((f.kall = (f.kall ?? 5) - dt) <= 0 && this.fiender.length < 10) {
        f.kall = 8;
        for (const s of [-1, 1]) {
          this.fiender.push({ ...f, id: this.nr++, typ: "fladder", x: f.x + s * 0.4, y: f.y + 1.4, z: f.z, hp: 1, max: 1, hojd: 0.05, r: 0.1, armar: [false, false], traffTid: [0, 0], intag: null, sla: 0, vila: 0, fas: this.slump() * 6 });
        }
        this.ut("dimma", { pos: brostPos(f) });
      }
    }
  }
  stegSkott(dt) {
    for (const s of this.skott) {
      if (s.borta) continue;
      const a = V(s.x, s.y, s.z);
      s.t += dt;
      s.v.y -= (s.sort === "stjarna" ? 1 : s.sort === "pil" ? 3 : 6) * dt;
      const b = plus(a, s.v, dt);
      let traff = null;
      for (const f of this.fiender) { const t = !f.borta && traffar(f, a, b, s.sort === "sak" || s.sort === "bomb" ? 0.08 : 0.04); if (t && (!traff || t.t < traff.t)) traff = { ...t, f }; }
      const steg = avst(a, b), fri = steg > 0 ? this.fritt(a, norm(s.v), steg + 0.02) : steg;
      const mobel = this.hus.mobler.find(m => b.y < m.topp && b.y > this.hus.golv && iLada(m, b.x, b.z) && !iLada(m, a.x, a.z));
      const stopp = fri < steg || b.y <= this.hus.golv + 0.02 || !!mobel;
      const p = traff ? plus(a, minus(b, a), traff.t) : b;
      s.x = p.x; s.y = Math.max(this.hus.golv + 0.02, p.y); s.z = p.z;
      if (s.sort === "bomb") {
        if (traff || stopp || s.t > 1.8) { s.borta = true; this.small(s, 1.4, 20); }
        continue;
      }
      if (!traff && !stopp && s.t < 4) continue;
      s.borta = true;
      if (s.sort === "pil") {
        if (s.pil === "bomb") this.small(s, 1.2, 18);
        else if (traff) {
          const f = traff.f, k = s.kraft;
          if (s.pil === "tra") this.skada(f, Math.ceil(9 * k), { del: traff.del, sort: "tra", pos: p });
          else if (s.pil === "is") { this.skada(f, Math.ceil(4 * k), { del: traff.del, sort: "is", pos: p }); if (!f.borta) f.fryst = f.typ === "greve" ? 1.5 : 4; }
          else if (s.pil === "eld") { f.brinner = 4; this.skada(f, Math.ceil(5 * k), { del: traff.del, sort: "eld", pos: p }); }
          else if (s.pil === "el") this.blixt(s, f, Math.ceil(7 * k));
        } else this.ut("duns", { pos: p, sort: "pil" });
      } else if (traff) {
        if (s.sort === "stjarna") this.skada(traff.f, 4, { del: traff.del, sort: "stjarna", pos: p });
        else { this.skada(traff.f, s.sak === "arm" ? 6 : 5, { del: traff.del, sort: "sak", pos: p }); if (!traff.f.borta) traff.f.skakad = 0.8; this.ut("krasch", { pos: p, sak: s.sak }); }
      } else if (s.sort === "sak") this.ut("krasch", { pos: p, sak: s.sak });
      else this.ut("duns", { pos: p, sort: s.sort });
    }
  }
}
