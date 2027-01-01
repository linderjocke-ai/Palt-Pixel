// Rymdrevan – spelreglerna. Ren logik utan grafik, så att den går att provköra utan headset.
// Alla mått är i meter. Origo är golvet under spelaren, -z är rakt fram.

export const LIV_MAX = 5;
export const BOMB_MAX = 5;
const BOMB_LADDNING = 9;      // sekunder per ny bomb (upp till tre)

export const FIENDER = {
  surr:   { hp: 1,  r: 0.10,  fart: 0.42, poang: 100,  skada: 1, kostar: 1, fran: 1 },
  skytt:  { hp: 3,  r: 0.14,  fart: 0.55, poang: 250,  skada: 1, kostar: 2, fran: 2 },
  delare: { hp: 4,  r: 0.17,  fart: 0.28, poang: 300,  skada: 1, kostar: 3, fran: 3 },
  klump:  { hp: 14, r: 0.25,  fart: 0.18, poang: 600,  skada: 2, kostar: 5, fran: 4 },
  blink:  { hp: 2,  r: 0.11,  fart: 0.36, poang: 350,  skada: 1, kostar: 2, fran: 6 },
  kryp:   { hp: 1,  r: 0.065, fart: 0.52, poang: 60,   skada: 1, kostar: 0, fran: 99 },
  boss:   { hp: 60, r: 0.42,  fart: 0.35, poang: 5000, skada: 2, kostar: 0, fran: 99 },
};

export const KRAFTER = {
  trippel: { namn: "Trippelskott", tid: 12, farg: "#37d6ff" },
  snabb:   { namn: "Snabbeld",     tid: 12, farg: "#ffd21f" },
  sprang:  { namn: "Sprängskott",  tid: 12, farg: "#ff8a2a" },
  dronare: { namn: "Hjälpdrönare", tid: 18, farg: "#9dff5a" },
  frys:    { namn: "Frys",         tid: 6,  farg: "#a8e8ff" },
  skold:   { namn: "Sköld",        tid: 0,  farg: "#6a8bff" },
  hjarta:  { namn: "Extra liv",    tid: 0,  farg: "#ff4d79" },
  bomber:  { namn: "Fler bomber",  tid: 0,  farg: "#c78bff" },
  nova:    { namn: "Supersmäll",   tid: 0,  farg: "#ffffff" },
};

const klam = (v, a, b) => v < a ? a : v > b ? b : v;
const avst = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
function norm(v) { const l = Math.hypot(v.x, v.y, v.z) || 1; return { x: v.x / l, y: v.y / l, z: v.z / l }; }
// Kortaste avståndet från punkten p till sträckan a–b (så att snabba skott inte går igenom).
function tillStracka(p, a, b) {
  const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = x * x + y * y + z * z;
  const t = l > 0 ? klam(((p.x - a.x) * x + (p.y - a.y) * y + (p.z - a.z) * z) / l, 0, 1) : 0;
  return Math.hypot(p.x - a.x - x * t, p.y - a.y - y * t, p.z - a.z - z * t);
}

export class Spel {
  // lage: "oandligt" eller "overlev" (då gäller antal vågor i "mal").
  // vinkel: hur stor del av varvet fienderna kommer från, i radianer åt varje håll.
  constructor({ lage = "oandligt", mal = 10, vinkel = 1.3, slump = Math.random } = {}) {
    Object.assign(this, { lage, mal, vinkel, slump });
    this.tid = 0; this.vag = 0; this.fas = "paus"; this.fasTid = 2.2;
    this.liv = LIV_MAX; this.skold = 0; this.skydd = 0;
    this.poang = 0; this.kombo = 0; this.komboTid = 0; this.traffade = 0;
    this.bomber = 3; this.bombTid = 0;
    this.huvud = { x: 0, y: 1.5, z: 0 };
    this.fiender = []; this.skott = []; this.klot = []; this.kastade = []; this.bubblor = []; this.revor = [];
    this.ko = []; this.koTid = 0;
    this.aktiva = { trippel: 0, snabb: 0, sprang: 0, dronare: 0, frys: 0 };
    this.bubbelTid = 14; this.drontid = 0; this.forstaBubbla = false;
    this.eld = [0, 0, 0];
    this.bubbelAvst = 0.6;           // hur långt framför spelaren power-ups stannar
    this.handelser = []; this.nr = 0;
  }

  get klart() { return this.fas === "vunnet" || this.fas === "forlorat"; }
  get komboFaktor() { return Math.min(5, 1 + Math.floor(this.kombo / 4)); }
  ut(typ, data = {}) { this.handelser.push({ typ, ...data }); }
  hamtaHandelser() { const h = this.handelser; this.handelser = []; return h; }

  // ---------- Vågor ----------
  nyVag() {
    this.vag++;
    const n = this.vag;
    const sista = this.lage === "overlev" && n === this.mal;
    const boss = sista || n % 5 === 0;
    let budget = Math.round(3 + n * 2.4 + Math.max(0, n - 8) * 1.2);
    if (boss) budget = Math.round(budget * 0.4);
    const valbara = Object.keys(FIENDER).filter(k => FIENDER[k].fran <= n);
    const ko = [];
    // Varje ny sorts fiende dyker upp direkt i sin första våg.
    for (const k of valbara) if (FIENDER[k].fran === n && !boss) { ko.push(k); budget -= FIENDER[k].kostar; }
    while (budget > 0) {
      const mojliga = valbara.filter(k => FIENDER[k].kostar <= budget);
      const k = this.slump() < 0.35 ? "surr" : mojliga[Math.floor(this.slump() * mojliga.length)];
      ko.push(k); budget -= FIENDER[k].kostar;
    }
    for (let i = ko.length - 1; i > 0; i--) { const j = Math.floor(this.slump() * (i + 1)); [ko[i], ko[j]] = [ko[j], ko[i]]; }
    if (boss) ko.unshift("boss");
    this.ko = ko; this.koTid = 0.4; this.fas = "strid";
    this.ut("vag", { vag: n, boss, sista });
  }

  get fartFaktor() { return Math.min(1.9, 1 + (this.vag - 1) * 0.045); }
  get spawnMellan() { return Math.max(0.45, 1.7 - this.vag * 0.09); }

  revPunkt(avstand) {
    const v = (this.slump() * 2 - 1) * this.vinkel;
    const h = this.huvud;
    return { x: h.x - Math.sin(v) * avstand, y: klam(h.y - 0.55 + this.slump() * 0.9, 0.45, 2.3), z: h.z - Math.cos(v) * avstand };
  }
  oppnaRev(typ) {
    const p = this.revPunkt(typ === "boss" ? 3.0 : 2.4 + this.slump() * 0.7);
    if (typ === "boss") p.y = klam(this.huvud.y + 0.1, 1, 2);
    this.revor.push({ id: this.nr++, ...p, typ, t: 0, fodd: false, r: FIENDER[typ].r * 1.6 + 0.12 });
    this.ut("rev", { pos: p, boss: typ === "boss" });
  }
  nyFiende(typ, p) {
    const T = FIENDER[typ];
    let hp = T.hp;
    if (typ === "boss") hp = 45 + Math.ceil(this.vag / 5) * 30;
    else if (this.vag > 10 && typ !== "surr" && typ !== "kryp") hp = Math.round(hp * (1 + (this.vag - 10) * 0.06));
    const f = { id: this.nr++, typ, x: p.x, y: p.y, z: p.z, r: T.r, hp, max: hp, t: 0, fas: this.slump() * 6.28,
      skjut: typ === "boss" ? 2.5 : 1.6 + this.slump() * 2, hopp: 1.5, minion: 5, blink: 0, sida: this.slump() < 0.5 ? -1 : 1, borta: false };
    this.fiender.push(f);
    return f;
  }

  // ---------- Vapen ----------
  narmastIKon(pos, rikt, maxVinkel) {
    let bast = null, bv = maxVinkel;
    for (const lista of [this.fiender, this.bubblor]) for (const f of lista) {
      if (f.borta) continue;
      const d = norm({ x: f.x - pos.x, y: f.y - pos.y, z: f.z - pos.z });
      const v = Math.acos(klam(d.x * rikt.x + d.y * rikt.y + d.z * rikt.z, -1, 1));
      if (v < bv) { bv = v; bast = d; }
    }
    return bast;
  }
  // Håll in avtryckaren: anropas varje bild, eldhastigheten sköts här.
  skjut(hand, pos, rikt) {
    if (this.klart || this.eld[hand] > 0) return false;
    this.eld[hand] = this.aktiva.snabb > 0 ? 0.10 : 0.22;
    let d = norm(rikt);
    const hjalp = this.narmastIKon(pos, d, 0.075);   // lite siktehjälp
    if (hjalp) d = norm({ x: d.x * 0.3 + hjalp.x * 0.7, y: d.y * 0.3 + hjalp.y * 0.7, z: d.z * 0.3 + hjalp.z * 0.7 });
    const vinklar = this.aktiva.trippel > 0 ? [-0.13, 0, 0.13] : [0];
    for (const a of vinklar) {
      const c = Math.cos(a), s = Math.sin(a);
      this.laggSkott(pos, { x: d.x * c + d.z * s, y: d.y, z: -d.x * s + d.z * c });
    }
    this.ut("skott", { hand, pos });
    return true;
  }
  laggSkott(pos, d, drone = false) {
    this.skott.push({ id: this.nr++, x: pos.x, y: pos.y, z: pos.z, dx: d.x, dy: d.y, dz: d.z, t: 0,
      sprang: this.aktiva.sprang > 0, drone, borta: false });
  }
  kasta(pos, fart) {
    if (this.klart || this.bomber <= 0) { this.ut("tomt"); return false; }
    this.bomber--;
    // Kastet förstärks lite och böjs mot en fiende i närheten av siktet.
    let v = { x: fart.x * 1.5, y: fart.y * 1.5, z: fart.z * 1.5 };
    const s = Math.hypot(v.x, v.y, v.z);
    if (s > 0.6) {
      const mal = this.narmastIKon(pos, norm(v), 0.6);
      if (mal) {
        const sn = klam(s, 3, 6), d = norm({ x: v.x / s * 0.25 + mal.x * 0.75, y: v.y / s * 0.25 + mal.y * 0.75 + 0.08, z: v.z / s * 0.25 + mal.z * 0.75 });
        v = { x: d.x * sn, y: d.y * sn, z: d.z * sn };
      }
    }
    this.kastade.push({ id: this.nr++, x: pos.x, y: pos.y, z: pos.z, vx: v.x, vy: v.y, vz: v.z, t: 0, borta: false });
    this.ut("kast", { pos });
    return true;
  }
  small(pos, radie, skada) {
    this.ut("small", { pos: { x: pos.x, y: pos.y, z: pos.z }, radie });
    for (const f of [...this.fiender]) if (!f.borta && avst(f, pos) < radie + f.r) this.traffa(f, skada);
    for (const k of this.klot) if (!k.borta && avst(k, pos) < radie) { k.borta = true; this.poang += 20; }
  }

  traffa(f, skada) {
    f.hp -= skada; f.blink = 0.12;
    if (f.hp > 0) { this.ut("traff", { fiende: f }); return; }
    f.borta = true; this.traffade++;
    this.kombo++; this.komboTid = 3.5;
    const p = FIENDER[f.typ].poang * this.komboFaktor;
    this.poang += p;
    this.ut("dod", { fiende: f, poang: p, faktor: this.komboFaktor });
    if (f.typ === "delare") for (let i = 0; i < 3; i++) {
      const a = i * 2.09 + f.fas;
      this.nyFiende("kryp", { x: f.x + Math.cos(a) * 0.22, y: f.y + Math.sin(a) * 0.18, z: f.z });
    }
    if (f.typ === "boss") { this.nyBubbla(f, "hjarta"); this.nyBubbla(f); }
    else if (!this.forstaBubbla || this.slump() < 0.09) this.nyBubbla(f);
  }

  // ---------- Power-ups ----------
  nyBubbla(fran, sort) {
    if (this.bubblor.length >= 3) return;
    this.forstaBubbla = true;
    const h = this.huvud;
    if (!sort) {
      const vikter = { trippel: 3, snabb: 3, sprang: 3, dronare: 2, frys: 2, skold: 2, bomber: 2, nova: 1, hjarta: this.liv < LIV_MAX ? 2.5 : 0 };
      let r = this.slump() * Object.values(vikter).reduce((a, b) => a + b, 0);
      for (const [k, v] of Object.entries(vikter)) { r -= v; if (r <= 0) { sort = k; break; } }
      sort = sort || "trippel";
    }
    // Stannar en armlängd framför spelaren, inom vinkeln.
    const v = klam((this.slump() * 2 - 1) * 0.7, -this.vinkel, this.vinkel);
    const a = this.bubbelAvst;
    const mal = { x: h.x - Math.sin(v) * a, y: h.y - 0.28, z: h.z - Math.cos(v) * a };
    const start = fran || { x: mal.x, y: mal.y + 0.7, z: mal.z };
    this.bubblor.push({ id: this.nr++, sort, x: start.x, y: start.y, z: start.z, mal, t: 0, r: 0.085, borta: false });
    this.ut("bubbla", { sort });
  }
  ta(b) {
    if (b.borta) return;
    b.borta = true;
    const K = KRAFTER[b.sort];
    if (K.tid) this.aktiva[b.sort] = K.tid;
    else if (b.sort === "skold") this.skold = 3;
    else if (b.sort === "hjarta") this.liv = Math.min(LIV_MAX, this.liv + 1);
    else if (b.sort === "bomber") this.bomber = Math.min(BOMB_MAX, this.bomber + 2);
    this.ut("kraft", { sort: b.sort, pos: { x: b.x, y: b.y, z: b.z } });
    if (b.sort === "nova") this.small(this.huvud, 6, 8);
  }
  // Handkontrollens läge: rör en bubbla för att ta den.
  hand(pos) { for (const b of this.bubblor) if (!b.borta && avst(b, pos) < b.r + 0.08) this.ta(b); }

  skada(n) {
    if (this.skydd > 0 || this.klart) return;
    this.skydd = 1.2; this.kombo = 0;
    if (this.skold > 0) { this.skold--; this.ut("skoldtraff"); return; }
    this.liv = Math.max(0, this.liv - n);
    this.ut("aj", { liv: this.liv });
    if (this.liv === 0) { this.fas = "forlorat"; this.ut("slut", { vunnet: false }); }
  }

  // ---------- Tiden går ----------
  steg(dt) {
    if (this.klart) return;
    dt = Math.min(dt, 0.05);
    this.tid += dt; this.skydd -= dt;
    for (let i = 0; i < this.eld.length; i++) this.eld[i] -= dt;
    for (const k in this.aktiva) if (this.aktiva[k] > 0) this.aktiva[k] = Math.max(0, this.aktiva[k] - dt);
    if ((this.komboTid -= dt) <= 0) this.kombo = 0;
    if (this.bomber < 3 && (this.bombTid += dt) >= BOMB_LADDNING) { this.bombTid = 0; this.bomber++; }

    if (this.fas === "paus") {
      if ((this.fasTid -= dt) <= 0) this.nyVag();
    } else if (this.fas === "strid") {
      const ute = this.fiender.length + this.revor.filter(r => !r.fodd).length;
      if (this.ko.length && ((this.koTid -= dt) <= 0 || ute === 0) && ute < Math.min(12, 3 + this.vag)) {
        this.oppnaRev(this.ko.shift()); this.koTid = this.spawnMellan;
      }
    }
    for (const r of this.revor) {
      r.t += dt;
      if (!r.fodd && r.t >= 0.8) { r.fodd = true; this.nyFiende(r.typ, r); }
    }
    this.revor = this.revor.filter(r => r.t < 1.6);

    const frys = this.aktiva.frys > 0 ? 0.15 : 1;
    this.stegFiender(dt * frys);
    this.stegSkott(dt);
    this.stegKlot(dt * frys);
    this.stegKastade(dt);
    this.stegBubblor(dt);
    this.stegDronare(dt);
    this.fiender = this.fiender.filter(f => !f.borta);
    this.skott = this.skott.filter(s => !s.borta);
    this.klot = this.klot.filter(k => !k.borta);
    this.kastade = this.kastade.filter(b => !b.borta);
    this.bubblor = this.bubblor.filter(b => !b.borta);

    if (this.fas === "strid" && !this.ko.length && !this.fiender.length && !this.revor.some(r => !r.fodd)) this.vagKlar();
  }
  vagKlar() {
    const bonus = 300 * this.vag + 100 * this.liv;
    this.poang += bonus; this.klot = [];
    if (this.lage === "overlev" && this.vag >= this.mal) {
      const livbonus = 1000 * this.liv;
      this.poang += livbonus; this.fas = "vunnet";
      this.ut("slut", { vunnet: true, bonus: bonus + livbonus });
      return;
    }
    this.fas = "paus"; this.fasTid = 3.5;
    this.ut("vagklar", { vag: this.vag, bonus });
  }

  skjutKlot(f, mal, fart, spridning = 0) {
    const d = norm({ x: mal.x - f.x, y: mal.y - f.y, z: mal.z - f.z });
    const c = Math.cos(spridning), s = Math.sin(spridning);
    this.klot.push({ id: this.nr++, x: f.x, y: f.y, z: f.z, r: 0.06,
      vx: (d.x * c + d.z * s) * fart, vy: d.y * fart, vz: (-d.x * s + d.z * c) * fart, t: 0, borta: false });
    this.ut("fskott", { pos: f });
  }
  stegFiender(dt) {
    const h = this.huvud, fart = this.fartFaktor;
    const brost = { x: h.x, y: h.y - 0.25, z: h.z };
    for (const f of this.fiender) {
      if (f.borta) continue;
      const T = FIENDER[f.typ];
      f.t += dt; f.blink -= dt;
      const till = { x: brost.x - f.x, y: brost.y - f.y, z: brost.z - f.z };
      const d = Math.hypot(till.x, till.y, till.z) || 1, u = { x: till.x / d, y: till.y / d, z: till.z / d };
      const platt = Math.hypot(u.x, u.z) || 1, sx = -u.z / platt, sz = u.x / platt;   // åt sidan
      let vx = 0, vy = 0, vz = 0;
      if (f.typ === "skytt" || f.typ === "boss") {
        const onskat = f.typ === "boss" ? 2.4 : 1.7;
        const n = klam((d - onskat) * 1.5, -1, 1);
        const s = Math.sin(f.t * 0.8 + f.fas) * (f.typ === "boss" ? 0.5 : 0.8);
        vx = u.x * n * T.fart + sx * s * T.fart; vz = u.z * n * T.fart + sz * s * T.fart;
        vy = (klam(h.y - 0.05 + Math.sin(f.t * 1.3 + f.fas) * 0.25, 0.5, 2.2) - f.y) * 0.8;
        if (dt > 0 && (f.skjut -= dt) <= 0) {
          const takt = Math.max(0.55, 1 - this.vag * 0.02);
          const klotfart = Math.min(1.6, 0.75 + this.vag * 0.03);
          if (f.typ === "boss") { for (const a of [-0.35, -0.12, 0.12, 0.35]) this.skjutKlot(f, h, klotfart, a); f.skjut = 3.2 * takt; }
          else { this.skjutKlot(f, h, klotfart); f.skjut = (3 + this.slump() * 1.5) * takt; }
        }
        if (f.typ === "boss" && dt > 0 && (f.minion -= dt) <= 0) {
          f.minion = 7;
          for (const s2 of [-1, 1]) this.nyFiende("kryp", { x: f.x + sx * s2 * 0.5, y: f.y, z: f.z + sz * s2 * 0.5 });
        }
      } else {
        const s = Math.sin(f.t * (f.typ === "klump" ? 1.2 : 2.6) + f.fas) * (f.typ === "klump" ? 0.15 : 0.55) * Math.min(1, d - 0.3);
        const v = T.fart * fart * (f.typ === "kryp" && f.t < 0.5 ? 0.2 : 1);
        vx = (u.x + sx * s) * v; vz = (u.z + sz * s) * v;
        vy = (u.y + Math.cos(f.t * 2.2 + f.fas) * 0.35 * Math.min(1, d - 0.3)) * v;
        if (f.typ === "blink" && dt > 0 && (f.hopp -= dt) <= 0) {
          f.hopp = 1.3 + this.slump();
          const hopp = (this.slump() < 0.5 ? -1 : 1) * 0.55;
          this.ut("hopp", { pos: { x: f.x, y: f.y, z: f.z } });
          f.x += sx * hopp; f.z += sz * hopp;
        }
      }
      f.x += vx * dt; f.y = klam(f.y + vy * dt, 0.15, 2.5); f.z += vz * dt;
      // Träffar spelaren (huvudet eller bröstet).
      if (f.typ !== "skytt" && f.typ !== "boss" && (avst(f, h) < f.r + 0.15 || avst(f, brost) < f.r + 0.17)) {
        f.borta = true; this.ut("krock", { fiende: f }); this.skada(T.skada);
      }
    }
    // Håll isär dem så att de inte klumpar ihop sig.
    for (let i = 0; i < this.fiender.length; i++) for (let j = i + 1; j < this.fiender.length; j++) {
      const a = this.fiender[i], b = this.fiender[j], d = avst(a, b), min = a.r + b.r;
      if (d < min && d > 1e-4) {
        const k = (min - d) / d * 0.25;
        a.x += (a.x - b.x) * k; a.y += (a.y - b.y) * k; a.z += (a.z - b.z) * k;
        b.x -= (a.x - b.x) * k; b.y -= (a.y - b.y) * k; b.z -= (a.z - b.z) * k;
      }
    }
  }
  stegSkott(dt) {
    for (const s of this.skott) {
      const a = { x: s.x, y: s.y, z: s.z };
      s.x += s.dx * 9 * dt; s.y += s.dy * 9 * dt; s.z += s.dz * 9 * dt; s.t += dt;
      if (s.t > 0.8 || s.y < 0) { s.borta = true; continue; }
      let traff = null;
      for (const f of this.fiender) if (!f.borta && tillStracka(f, a, s) < f.r + 0.03) { traff = f; break; }
      if (traff) {
        s.borta = true;
        if (s.sprang && !s.drone) this.small(traff, 0.35, 2); else this.traffa(traff, 1);
        continue;
      }
      for (const k of this.klot) if (!k.borta && tillStracka(k, a, s) < k.r + 0.05) {
        k.borta = true; s.borta = true; this.poang += 20; this.ut("klotbort", { pos: k }); break;
      }
      if (s.borta) continue;
      for (const b of this.bubblor) if (!b.borta && tillStracka(b, a, s) < b.r + 0.03) { s.borta = true; this.ta(b); break; }
    }
  }
  stegKlot(dt) {
    const h = this.huvud, brost = { x: h.x, y: h.y - 0.28, z: h.z };
    for (const k of this.klot) {
      const a = { x: k.x, y: k.y, z: k.z };
      k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt; k.t += dt;
      if (k.t > 7 || k.y < 0) k.borta = true;
      if (!k.borta && (tillStracka(h, a, k) < k.r + 0.11 || tillStracka(brost, a, k) < k.r + 0.13)) { k.borta = true; this.skada(1); }
    }
  }
  stegKastade(dt) {
    for (const b of this.kastade) {
      b.vy -= 3.5 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.t += dt;
      const pang = b.y < 0.07 || b.t > 2 || this.fiender.some(f => !f.borta && avst(f, b) < f.r + 0.09);
      if (pang) { b.borta = true; this.small(b, 0.85, 12); }
    }
  }
  stegBubblor(dt) {
    for (const b of this.bubblor) {
      b.t += dt;
      const k = Math.min(1, dt * 2.5);
      b.x += (b.mal.x - b.x) * k; b.y += (b.mal.y + Math.sin(b.t * 2) * 0.03 - b.y) * k; b.z += (b.mal.z - b.z) * k;
      if (b.t > 12) b.borta = true;
    }
    if ((this.bubbelTid -= dt) <= 0) { this.bubbelTid = 18 + this.slump() * 10; if (this.fas === "strid") this.nyBubbla(); }
  }
  dronPos() {
    const h = this.huvud, a = this.tid * 1.2;
    return { x: h.x + Math.cos(a) * 0.4, y: h.y + 0.12 + Math.sin(this.tid * 3) * 0.03, z: h.z - 0.25 + Math.sin(a) * 0.2 };
  }
  stegDronare(dt) {
    if (this.aktiva.dronare <= 0 || (this.drontid -= dt) > 0) return;
    const p = this.dronPos();
    let bast = null, bd = 9;
    for (const f of this.fiender) { const d = avst(f, p); if (!f.borta && d < bd) { bd = d; bast = f; } }
    if (!bast) return;
    this.drontid = 0.45;
    this.laggSkott(p, norm({ x: bast.x - p.x, y: bast.y - p.y, z: bast.z - p.z }), true);
    this.ut("dronskott", { pos: p });
  }
}
