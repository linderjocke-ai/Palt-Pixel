// Ormrummet – spelreglerna. Ren logik utan grafik, så att samma värld kan
// ritas i headsetet och skickas till telefoner (steg två).
// Alla mått är i meter. Origo är mitt på golvet i spelytan.

const STEG = 0.015;          // avstånd mellan sparade punkter i ormens spår
const MAX_PUNKTER = 700;
export const MAX_DELAR = 150;
const MAX_KULOR = 260;

export const SKINN = [
  { namn: "Korall",  farger: ["#ff5a4d", "#ff5a4d", "#ffd9c9"] },
  { namn: "Citron",  farger: ["#ffc81f", "#ffc81f", "#3a2a00"] },
  { namn: "Blixten", farger: ["#2f7bff", "#2f7bff", "#bfe3ff"] },
  { namn: "Lakrits", farger: ["#23242b", "#23242b", "#ff3f8e"] },
  { namn: "Kiwi",    farger: ["#58c322", "#58c322", "#e9ffb8"] },
  { namn: "Viol",    farger: ["#8d4bff", "#8d4bff", "#ffb8f3"] },
  { namn: "Polka",   farger: ["#f7f7f7", "#f7f7f7", "#ff2f45"] },
  { namn: "Regnbåge", farger: ["#ff4b4b", "#ff9d2e", "#ffe03a", "#4fd14a", "#35a7ff", "#9a5bff"] },
];

const NAMN = ["Slingran", "Nudel", "Krulle", "Väsarn", "Spagetti", "Snodden",
  "Lakritsen", "Gummi", "Snirkel", "Palten", "Knorr", "Trasslet"];

export const NIVAER = {
  snall:  { aggr: 0.02, fart: 0.50, miss: 0.16, tank: 0.24, mjuk: 0.03 },
  vanlig: { aggr: 0.12, fart: 0.62, miss: 0.08, tank: 0.16, mjuk: 0.014 },
  elak:   { aggr: 0.40, fart: 0.80, miss: 0.03, tank: 0.10, mjuk: 0.004 },
};

const klam = (v, a, b) => v < a ? a : v > b ? b : v;

export const langdAv = m => 0.4 + 0.02 * Math.min(m, 160) + 0.22 * Math.sqrt(Math.max(0, m - 160));
export const radieAv = m => Math.min(0.026 + 0.0036 * Math.sqrt(m), 0.095);

class Orm {
  constructor(id, namn, skinn, bot) {
    this.id = id; this.namn = namn; this.skinn = skinn; this.bot = bot;
    this.x = this.y = this.z = 0;
    this.dx = 0; this.dy = 0; this.dz = -1;
    this.mal = { x: 0, y: 1, z: 0 };
    this.turbo = false;
    this.levande = false;
    this.massa = 10;
    this.spar = new Float32Array(MAX_PUNKTER * 3);
    this.start = 0; this.antal = 0; this.rest = 0;
    this.delar = new Float32Array(MAX_DELAR * 3);
    this.antalDelar = 0; this.avstand = 0.02;
    this.skydd = 0; this.fods = 0;
    this.tankTid = 0; this.vaja = 0; this.blind = 0; this.kula = null; this.jaktTid = 0;
    this.tappat = 0; this.faller = 0;
    this.troffar = 0;
  }
  get radie() { return radieAv(this.massa); }

  foda(x, y, z, dx, dy, dz, massa) {
    this.x = x; this.y = y; this.z = z;
    const l = Math.hypot(dx, dy, dz) || 1;
    this.dx = dx / l; this.dy = dy / l; this.dz = dz / l;
    this.massa = massa; this.levande = true; this.turbo = false;
    this.antal = 0; this.start = 0; this.rest = 0;
    this.fods = 0; this.troffar = 0; this.kula = null; this.jaktTid = 0; this.vaja = 0; this.blind = 0; this.tankTid = 0;
    this.mal.x = x + this.dx * 0.4; this.mal.y = y; this.mal.z = z + this.dz * 0.4;
    this.spara(x, y, z);
    this.byggDelar();
  }
  spara(x, y, z) {
    this.start = (this.start + MAX_PUNKTER - 1) % MAX_PUNKTER;
    const i = this.start * 3;
    this.spar[i] = x; this.spar[i + 1] = y; this.spar[i + 2] = z;
    if (this.antal < MAX_PUNKTER) this.antal++;
  }
  flytta(s) {
    const x0 = this.x, y0 = this.y, z0 = this.z;
    this.x += this.dx * s; this.y += this.dy * s; this.z += this.dz * s;
    return [x0, y0, z0];
  }
  loggaSpar(x0, y0, z0) {
    const lx = this.x - x0, ly = this.y - y0, lz = this.z - z0;
    const s = Math.hypot(lx, ly, lz);
    if (s < 1e-6) return;
    let d = STEG - this.rest;
    while (d <= s) {
      const k = d / s;
      this.spara(x0 + lx * k, y0 + ly * k, z0 + lz * k);
      d += STEG;
    }
    this.rest = s - (d - STEG);
  }
  byggDelar() {
    const r = this.radie;
    // Nyfödda ormar växer ut ur huvudet i stället för att dyka upp färdiga.
    const L = Math.min(langdAv(this.massa), this.rest + (this.antal - 1) * STEG);
    this.avstand = Math.max(r * 0.55, langdAv(this.massa) / MAX_DELAR);
    const n = Math.min(MAX_DELAR, 1 + Math.floor(L / this.avstand));
    const D = this.delar, S = this.spar;
    D[0] = this.x; D[1] = this.y; D[2] = this.z;
    for (let i = 1; i < n; i++) {
      const d = i * this.avstand;
      let ax, ay, az, bx, by, bz, k;
      if (d <= this.rest) {
        const b = this.start * 3;
        ax = this.x; ay = this.y; az = this.z;
        bx = S[b]; by = S[b + 1]; bz = S[b + 2];
        k = this.rest > 0 ? d / this.rest : 0;
      } else {
        const q = (d - this.rest) / STEG, j = Math.floor(q);
        const a = ((this.start + j) % MAX_PUNKTER) * 3;
        const b = ((this.start + Math.min(j + 1, this.antal - 1)) % MAX_PUNKTER) * 3;
        ax = S[a]; ay = S[a + 1]; az = S[a + 2];
        bx = S[b]; by = S[b + 1]; bz = S[b + 2];
        k = q - j;
      }
      D[i * 3] = ax + (bx - ax) * k; D[i * 3 + 1] = ay + (by - ay) * k; D[i * 3 + 2] = az + (bz - az) * k;
    }
    this.antalDelar = n;
  }
}

export class Varld {
  // folj: true = huvudet hinner ikapp handen (headset), false = jämn fart (skärm)
  constructor({ halv = 1.5, yMin = 0.7, yMax = 1.5, botar = 6, niva = "vanlig", folj = true, slump = Math.random } = {}) {
    Object.assign(this, { halv, yMin, yMax, folj, slump });
    this.niva = NIVAER[niva] || NIVAER.vanlig;
    this.tid = 0;
    this.ormar = [];
    this.kulor = [];
    this.handelser = [];
    this.kropp = null;        // spelarens riktiga huvud: ormarna håller sig undan
    this.kulNr = 0;
    this.malKulor = yMax - yMin < 0.25 ? 170 : Math.round(klam(16 * halv * halv, 26, 110));
    this.guldTid = 8;
    const namn = NAMN.slice().sort(() => slump() - 0.5);
    for (let i = 0; i < botar; i++) {
      const o = new Orm("b" + i, namn[i % namn.length], i % SKINN.length, true);
      o.faller = i * 0.25;
      this.ormar.push(o);
    }
    for (let i = 0; i < this.malKulor; i++) this.nyKula();
  }

  slumpPunkt(m = 0.12) {
    const h = this.halv - m, r = this.slump;
    const y = this.yMax - this.yMin < 0.25 ? (this.yMin + this.yMax) / 2
      : this.yMin + 0.06 + r() * (this.yMax - this.yMin - 0.12);
    return [(r() * 2 - 1) * h, y, (r() * 2 - 1) * h];
  }
  nyKula(p, varde = 1, farg = null, guld = false) {
    if (this.kulor.length >= MAX_KULOR) return null;
    if (!p) {
      for (let i = 0; i < 8; i++) {
        p = this.slumpPunkt();
        const k = this.kropp;
        if (!k || Math.hypot(p[0] - k.x, p[2] - k.z) > 0.45) break;
      }
    }
    const kula = { id: this.kulNr++, x: p[0], y: p[1], z: p[2], vx: 0, vy: 0, vz: 0, varde, guld,
      farg: farg ?? Math.floor(this.slump() * 6), alder: 0, borta: false, fas: this.slump() * 6.28 };
    this.kulor.push(kula);
    return kula;
  }

  laggTillSpelare(id, namn, skinn) {
    let o = this.ormar.find(o => o.id === id);
    if (!o) { o = new Orm(id, namn, skinn, false); this.ormar.push(o); }
    o.namn = namn; o.skinn = skinn;
    // Motståndarna byter kläder om de råkar ha samma mönster.
    const lediga = SKINN.map((_, i) => i).filter(i => i !== skinn);
    let n = 0;
    for (const b of this.ormar) if (b.bot) b.skinn = lediga[n++ % lediga.length];
    return o;
  }
  starta(o, x, y, z, dx, dy, dz) {
    [x, y, z] = this.inom(x, y, z);
    o.foda(x, y, z, dx, dy, dz, 10);
    o.skydd = 3;
    // Ingen motståndare får ligga precis där spelaren börjar.
    for (const b of this.ormar) if (b !== o && b.levande) {
      for (let i = 0; i < b.antalDelar; i += 2) {
        if (Math.hypot(b.delar[i * 3] - x, b.delar[i * 3 + 1] - y, b.delar[i * 3 + 2] - z) < 0.35) {
          b.levande = false; b.faller = 1 + this.slump(); break;
        }
      }
    }
  }
  inom(x, y, z, m = 0) {
    const h = this.halv - m;
    return [klam(x, -h, h), klam(y, this.yMin, this.yMax), klam(z, -h, h)];
  }

  topplista() {
    return this.ormar.filter(o => o.levande).sort((a, b) => b.massa - a.massa);
  }

  fodBot(o) {
    let bast = null, bastA = -1;
    for (let i = 0; i < 10; i++) {
      const p = this.slumpPunkt(0.2);
      let a = 9;
      for (const s of this.ormar) if (s.levande) a = Math.min(a, Math.hypot(s.x - p[0], s.y - p[1], s.z - p[2]) * (s.bot ? 1.5 : 1));
      if (this.kropp) a = Math.min(a, Math.hypot(this.kropp.x - p[0], this.kropp.z - p[2]));
      if (a > bastA) { bastA = a; bast = p; }
    }
    const v = this.slump() * 6.28;
    o.foda(bast[0], bast[1], bast[2], Math.cos(v), 0, Math.sin(v), 10 + Math.floor(Math.pow(this.slump(), 2) * 70));
    o.skydd = 1;
    o.jaktlust = 0.5 + this.slump();
    this.handelser.push({ typ: "fodd", orm: o });
  }

  tank(o, dt) {
    const N = this.niva, r = this.slump;
    o.tankTid -= dt; o.vaja -= dt; o.blind -= dt; o.jaktTid -= dt;
    if (o.tankTid > 0) return;
    o.tankTid = N.tank * (0.7 + r() * 0.6);

    // 1. Se efter hinder framåt. Ibland tittar de åt fel håll – då kan man fånga dem.
    if (o.blind <= 0) {
      const fram = 0.19 + o.radie * 1.5, px = o.x + o.dx * fram, py = o.y + o.dy * fram, pz = o.z + o.dz * fram;
      let narm = 1e9, nx = 0, ny = 0, nz = 0;
      for (const b of this.ormar) {
        if (b === o || !b.levande) continue;
        const g = o.radie + b.radie + 0.11;
        for (let i = 0; i < b.antalDelar; i++) {
          const ex = px - b.delar[i * 3], ey = py - b.delar[i * 3 + 1], ez = pz - b.delar[i * 3 + 2];
          const d = Math.hypot(ex, ey, ez) - g;
          if (d < 0 && d < narm) { narm = d; nx = ex; ny = ey; nz = ez; }
        }
      }
      if (narm < 1e9) {
        if (r() < N.miss) { o.blind = 0.7; }
        else {
          const l = Math.hypot(nx, ny, nz) || 1;
          const tunn = this.yMax - this.yMin < 0.25;
          if (tunn) ny = 0;
          // Snett bort från hindret, inte rakt bakåt.
          [o.mal.x, o.mal.y, o.mal.z] = this.inom(o.x + nx / l * 0.6 + o.dx * 0.15, o.y + ny / l * 0.6, o.z + nz / l * 0.6 + o.dz * 0.15, 0.05);
          o.vaja = 0.3; o.turbo = false; o.kula = null;
          return;
        }
      }
    }
    // 2. Håll avstånd till den riktiga människan.
    if (this.kropp) {
      const ex = o.x - this.kropp.x, ez = o.z - this.kropp.z, d = Math.hypot(ex, ez);
      if (d < 0.42 && o.y > this.kropp.y - 0.9) {
        const l = d || 1;
        [o.mal.x, o.mal.y, o.mal.z] = this.inom(o.x + ex / l * 0.7, o.y, o.z + ez / l * 0.7, 0.05);
        o.vaja = 0.3; o.turbo = false; return;
      }
    }
    if (o.vaja > 0) return;

    // 3. Jaga: sikta framför bytets huvud.
    if (o.jaktTid > 0 && o.byte && o.byte.levande) {
      const b = o.byte, d = Math.hypot(b.x - o.x, b.y - o.y, b.z - o.z), f = klam(d * 0.6, 0.2, 0.55);
      [o.mal.x, o.mal.y, o.mal.z] = this.inom(b.x + b.dx * f, b.y + b.dy * f, b.z + b.dz * f);
      o.turbo = o.massa > 25 && d < 0.9;
      return;
    }
    o.turbo = false;
    if (r() < N.aggr * (o.jaktlust || 1) * N.tank * 4) {
      let bast = null, bd = 1.6;
      for (const b of this.ormar) {
        if (b === o || !b.levande || b.skydd > 0) continue;
        const d = Math.hypot(b.x - o.x, b.y - o.y, b.z - o.z) * (b.bot ? 1.4 : 1);
        if (d < bd) { bd = d; bast = b; }
      }
      if (bast) { o.byte = bast; o.jaktTid = 1.5 + r() * 2; return; }
    }
    // 4. Annars: leta mat.
    if (!o.kula || o.kula.borta || r() < 0.06) {
      let bast = null, bp = -1;
      for (let i = 0; i < 16 && this.kulor.length; i++) {
        const k = this.kulor[Math.floor(r() * this.kulor.length)];
        const ex = k.x - o.x, ey = k.y - o.y, ez = k.z - o.z, d = Math.hypot(ex, ey, ez) || 1;
        if (this.kropp && Math.hypot(k.x - this.kropp.x, k.z - this.kropp.z) < 0.4) continue;
        const p = (k.varde + 0.5) / (d + 0.25) * (1.2 + (ex * o.dx + ey * o.dy + ez * o.dz) / d);
        if (p > bp) { bp = p; bast = k; }
      }
      o.kula = bast;
    }
    if (o.kula) { o.mal.x = o.kula.x; o.mal.y = o.kula.y; o.mal.z = o.kula.z; }
    else [o.mal.x, o.mal.y, o.mal.z] = this.slumpPunkt();
  }

  styr(o, dt) {
    let mx = o.mal.x - o.x, my = o.mal.y - o.y, mz = o.mal.z - o.z;
    const avst = Math.hypot(mx, my, mz);
    let fart, sving;
    if (o.bot) { fart = this.niva.fart; sving = 5; }
    else if (this.folj) { fart = klam(0.42 + avst * 2.1, 0.5, 1.7); sving = 5 + fart * 5; }
    else { fart = 0.72; sving = 5.5; }
    const turbo = o.turbo && o.massa > 12;
    o.kor = turbo;
    if (turbo) {
      fart *= o.bot ? 1.45 : 1.6;
      o.massa -= dt * (3 + o.massa * 0.025);
      o.tappat += dt * (3 + o.massa * 0.025) * 0.6;
      if (o.tappat >= 1 && o.antalDelar > 3) {
        o.tappat -= 1;
        const s = (o.antalDelar - 1) * 3;
        this.nyKula([o.delar[s], o.delar[s + 1], o.delar[s + 2]], 1, 6 + o.skinn);
      }
    }
    o.fart = fart;
    sving = Math.min(sving, fart / (1.9 * o.radie));   // tjocka ormar svänger i vidare bågar
    if (avst > 0.004) {
      mx /= avst; my /= avst; mz /= avst;
      const c = klam(o.dx * mx + o.dy * my + o.dz * mz, -1, 1), v = Math.acos(c), max = sving * dt;
      if (v > max) {
        // Sväng i det plan som riktning och mål spänner upp.
        let ax = mx - o.dx * c, ay = my - o.dy * c, az = mz - o.dz * c;
        let l = Math.hypot(ax, ay, az);
        if (l < 1e-4) { ax = -o.dz; ay = 0; az = o.dx; l = Math.hypot(ax, az) || 1; if (l < 1e-4) { ax = 1; l = 1; } }
        const s = Math.sin(max) / l, k = Math.cos(max);
        o.dx = o.dx * k + ax * s; o.dy = o.dy * k + ay * s; o.dz = o.dz * k + az * s;
      } else { o.dx = mx; o.dy = my; o.dz = mz; }
      const l = Math.hypot(o.dx, o.dy, o.dz) || 1; o.dx /= l; o.dy /= l; o.dz /= l;
    }
    const [x0, y0, z0] = o.flytta(fart * dt);
    [o.x, o.y, o.z] = this.inom(o.x, o.y, o.z, o.radie * 0.6);
    o.loggaSpar(x0, y0, z0);
    o.byggDelar();
  }

  doda(o, av) {
    if (!o.levande) return;
    o.levande = false; o.kor = false;
    if (av) av.troffar++;
    const poang = Math.round(o.massa);
    const antal = Math.min(38, 5 + Math.floor(o.massa * 0.33)), varde = Math.max(1, Math.round(o.massa * 0.5 / antal));
    for (let i = 0; i < antal; i++) {
      const s = Math.floor(i / antal * o.antalDelar) * 3, j = () => (this.slump() - 0.5) * 0.09;
      const k = this.nyKula(this.inom(o.delar[s] + j(), o.delar[s + 1] + j(), o.delar[s + 2] + j(), 0.03), varde, 6 + o.skinn);
      if (k) { k.vx = j() * 7; k.vy = this.yMax - this.yMin < 0.25 ? 0 : j() * 7; k.vz = j() * 7; }
    }
    if (o.bot) o.faller = 2 + this.slump() * 2.5;
    this.handelser.push({ typ: "dod", orm: o, av, poang });
  }

  steg(dt) {
    dt = Math.min(dt, 0.1);
    const n = Math.max(1, Math.ceil(dt / 0.017));
    for (let i = 0; i < n; i++) this.delsteg(dt / n);
  }
  delsteg(dt) {
    this.tid += dt;
    for (const o of this.ormar) {
      if (!o.levande) {
        if (o.bot && (o.faller -= dt) <= 0) this.fodBot(o);
        continue;
      }
      o.skydd -= dt; o.fods += dt;
      if (o.bot) this.tank(o, dt);
      this.styr(o, dt);
    }
    // Krockar: ett huvud mot någon annans kropp.
    const doda = [];
    for (const o of this.ormar) {
      if (!o.levande || o.skydd > 0) continue;
      yttre: for (const b of this.ormar) {
        if (b === o || !b.levande || (!b.bot && b.skydd > 0)) continue;
        // Lite snällt mot människor: man nuddar inte, men de andra fastnar lätt.
        const g = o.radie * 0.7 + b.radie * 0.8 + (o.bot && !b.bot ? 0.012 : !o.bot ? -this.niva.mjuk : 0);
        const g2 = g * g;
        for (let i = 0; i < b.antalDelar; i++) {
          const ex = o.x - b.delar[i * 3], ey = o.y - b.delar[i * 3 + 1], ez = o.z - b.delar[i * 3 + 2];
          if (ex * ex + ey * ey + ez * ez < g2) {
            if (i < 3 && o.massa > b.massa) continue;   // huvud mot huvud: den mindre förlorar
            doda.push([o, b]); break yttre;
          }
        }
      }
    }
    for (const [o, b] of doda) this.doda(o, b);

    // Kulor
    for (const k of this.kulor) {
      k.alder += dt;
      if (k.guld) {
        // Guldflugan surrar runt och är värd mycket.
        const t = this.tid * 1.3 + k.fas;
        k.vx += (Math.cos(t * 1.7) * 0.5 - k.vx) * dt * 3;
        k.vz += (Math.sin(t * 1.3) * 0.5 - k.vz) * dt * 3;
        if (this.yMax - this.yMin > 0.25) k.vy += (Math.sin(t * 2.3) * 0.35 - k.vy) * dt * 3;
        if (k.alder > 25) k.borta = true;
      } else { const b = Math.exp(-dt * 3); k.vx *= b; k.vy *= b; k.vz *= b; }
      k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt;
      [k.x, k.y, k.z] = this.inom(k.x, k.y, k.z, 0.03);
      if (k.alder < 0.35) continue;
      for (const o of this.ormar) {
        if (!o.levande) continue;
        const ex = o.x - k.x, ey = o.y - k.y, ez = o.z - k.z, d = Math.hypot(ex, ey, ez), r = o.radie;
        if (d < r + 0.035) {
          k.borta = true; o.massa += k.varde;
          this.handelser.push({ typ: "at", orm: o, kula: k });
          break;
        }
        const dra = r + (o.bot ? 0.07 : 0.14);
        if (d < dra) { const s = Math.min(1, dt * 11) ; k.x += ex * s; k.y += ey * s; k.z += ez * s; }
      }
    }
    let j = 0;
    for (const k of this.kulor) if (!k.borta) this.kulor[j++] = k;
    this.kulor.length = j;
    if (this.kulor.length < this.malKulor && this.slump() < dt * 14) this.nyKula();
    if ((this.guldTid -= dt) <= 0) {
      this.guldTid = 14 + this.slump() * 12;
      if (!this.kulor.some(k => k.guld)) this.nyKula(null, 15, 5, true);
    }
  }
  hamtaHandelser() { const h = this.handelser; this.handelser = []; return h; }
}
