// Blodmåne – vapenmenyn på handleden. Vrid en handled och titta på den, peka med andra handen
// och tryck på avtryckaren. Vapnet hamnar i handen som pekar (bågen i handen med menyn).
import * as T from "./three.min.js";
import { PILAR, VAPEN } from "./spel.js";

const B = 800, KOL = 4, KW = 190, KH = 156, PW = 154, PH = 92, TOPP = 76;
const KORT = { pistol: "Pistol", hagel: "Hagel", bage: "Pilbåge", svard: "Svärd", laser: "Laser", stjarna: "Stjärnor", bomb: "Bomber" };
const PILKORT = { tra: "Trä", is: "Is", eld: "Eld", bomb: "Bomb", el: "El" };

// Enkla ikoner, ritade runt (0,0), ungefär 80 bildpunkter breda.
function ikon(c, v) {
  c.lineCap = "round"; c.lineJoin = "round"; c.lineWidth = 11; c.strokeStyle = c.fillStyle = "#170408";
  const streck = (...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
  if (v === "pistol") { streck([-32, -14], [34, -14]); streck([-20, -8], [-30, 24]); streck([-6, -8], [-6, 8], [10, -8]); }
  else if (v === "hagel") { streck([-40, -12], [42, -12]); streck([-40, 2], [42, 2]); streck([-40, -6], [-48, 26], [-22, 6]); }
  else if (v === "bage") { c.beginPath(); c.arc(-14, 0, 38, -1.25, 1.25); c.stroke(); c.lineWidth = 5; streck([-2, -36], [-2, 36]); streck([-36, 0], [36, 0]); streck([24, -10], [36, 0], [24, 10]); }
  else if (v === "svard") { streck([-14, 14], [32, -32]); streck([-28, 0], [0, 28]); streck([-16, 16], [-32, 32]); }
  else if (v === "laser") { c.strokeStyle = "#0a7c96"; c.lineWidth = 14; streck([-10, 10], [34, -34]); c.strokeStyle = "#170408"; c.lineWidth = 17; streck([-14, 14], [-32, 32]); }
  else if (v === "stjarna") { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 12 : 38; c.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } c.fill(); }
  else { c.beginPath(); c.arc(-4, 8, 26, 0, 7); c.fill(); streck([10, -12], [20, -26], [32, -24]); }
}

export class Handled {
  constructor(scen, Skylt) {
    this.skylt = new Skylt(B, 2 * KH + PH + TOPP + 24, 0.34, 26); scen.add(this.skylt.mesh);
    this.linje = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: "#ffffff", depthTest: false, transparent: true, opacity: 0.6 }));
    this.prick = new T.Mesh(new T.SphereGeometry(0.006, 8, 6), new T.MeshBasicMaterial({ color: "#ffffff", depthTest: false }));
    this.linje.renderOrder = this.prick.renderOrder = 27; this.linje.frustumCulled = false; scen.add(this.linje, this.prick);
    this.hand = -1; this.knappar = []; this.pekad = null; this.nere = [false, false]; this.last = [false, false];
    this.a = new T.Vector3(); this.b = new T.Vector3();
    this.stang();
  }
  stang() { this.hand = -1; this.pekad = null; this.skylt.mesh.visible = this.linje.visible = this.prick.visible = false; }

  // Är handleden vriden och tittar man på den?
  vill(h, huvud, fram) {
    if (!h.aktiv) return false;
    const oppen = this.hand >= 0;
    const vrid = Math.abs(this.a.set(1, 0, 0).applyQuaternion(h.kvat).y);
    const blick = this.b.copy(h.pos).sub(huvud); const avstand = blick.length(); blick.normalize();
    return vrid > (oppen ? 0.45 : 0.72) && blick.dot(fram) > (oppen ? 0.6 : 0.78) && avstand < 0.8;
  }
  lista(spel) {
    const ut = spel.lista().map((v, i) => {
      const n = v === "pistol" ? spel.ammo.pistol : v === "hagel" ? spel.ammo.hagel : v === "stjarna" ? spel.ammo.stjarna : v === "bomb" ? spel.ammo.bomb : null;
      return { typ: "vapen", v, x: 14 + (i % KOL) * (KW + 4), y: TOPP + Math.floor(i / KOL) * (KH + 4), w: KW, h: KH, namn: KORT[v] || VAPEN[v].namn, antal: n };
    });
    if (spel.har.bage) Object.keys(PILAR).forEach((p, i) => ut.push({ typ: "pil", v: p, x: 12 + i * (PW + 2), y: TOPP + 2 * (KH + 4) + 8, w: PW, h: PH, namn: PILKORT[p], antal: spel.pilAntal(p) }));
    return ut;
  }

  // hander: appens händer med pos, stral (siktets start), rikt, kvat, aktiv. tryckt: avtryckaren per hand.
  // Svarar med det som valdes, eller null.
  uppdatera(spel, hander, tryckt, huvud, fram, huvudKvat) {
    const nyT = tryckt.map((t, i) => t && !this.nere[i]);
    this.nere = [...tryckt];
    for (const i of [0, 1]) if (!tryckt[i]) this.last[i] = false;
    if (!spel) { this.stang(); return null; }
    if (this.hand >= 0 && !this.vill(hander[this.hand], huvud, fram) && !this.pekad) this.stang();
    if (this.hand < 0) this.hand = [0, 1].find(i => this.vill(hander[i], huvud, fram) && !tryckt[i]) ?? -1;
    if (this.hand < 0) return null;
    const w = hander[this.hand], p = 1 - this.hand, h = hander[p], m = this.skylt.mesh;
    if (!w.aktiv) { this.stang(); return null; }
    m.visible = true; m.position.copy(w.pos); m.position.y += 0.06 + this.skylt.h / 2; m.quaternion.copy(huvudKvat);
    this.knappar = this.lista(spel);

    // Vad pekar andra handen på?
    let traff = null;
    this.pekad = null; this.linje.visible = this.prick.visible = false;
    if (h.aktiv) {
      m.updateMatrixWorld();
      const o = m.worldToLocal(this.a.copy(h.stral)), q = m.worldToLocal(this.b.copy(h.stral).add(h.rikt));
      const dz = q.z - o.z, t = Math.abs(dz) > 1e-5 ? -o.z / dz : -1;
      if (t > -0.08 && t < 1) {
        const x = o.x + (q.x - o.x) * t, y = o.y + (q.y - o.y) * t;
        if (Math.abs(x) < this.skylt.b / 2 && Math.abs(y) < this.skylt.h / 2) {
          const px = (x / this.skylt.b + 0.5) * this.skylt.c.width, py = (0.5 - y / this.skylt.h) * this.skylt.c.height;
          traff = this.knappar.find(k => px >= k.x && px <= k.x + k.w && py >= k.y && py <= k.y + k.h) || null;
          this.pekad = p + ":" + (traff ? traff.typ + traff.v : "");
          this.a.copy(h.stral).addScaledVector(h.rikt, Math.max(0, t));
          this.prick.visible = true; this.prick.position.copy(this.a);
          this.linje.visible = t > 0.01; this.linje.position.copy(h.stral).add(this.a).multiplyScalar(0.5);
          this.linje.scale.set(0.0018, 0.0018, Math.max(0.001, t)); this.linje.lookAt(this.a);
        }
      }
    }
    this.rita(spel, traff, p);

    // Så länge man pekar på menyn skjuter eller hugger inte den handen.
    if (this.pekad) this.last[p] = this.last[p] || tryckt[p];
    if (!traff || !nyT[p] || traff.antal === 0 && traff.typ === "pil") return null;
    return { ...traff, hand: traff.v === "bage" ? this.hand : p };
  }
  // Ska handen tystas den här bildrutan?
  tyst(i) { return this.last[i] || (this.hand === 1 - i && !!this.pekad); }

  rita(spel, traff, p) {
    const vald = k => k.typ === "pil" ? spel.pil === k.v : spel.hander[p].vapen === k.v || spel.hander[1 - p].vapen === "bage" && k.v === "bage";
    const nyckel = [traff?.typ, traff?.v, ...this.knappar.map(k => [k.v, k.antal, vald(k)])].join();
    this.skylt.rita(nyckel, (c, w, h) => {
      const ruta = (x, y, bb, hh, r, farg) => { c.fillStyle = farg; c.beginPath(); c.roundRect(x, y, bb, hh, r); c.fill(); };
      const skriv = (t, x, y, px, farg) => { c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = farg; c.font = `700 ${px}px Fredoka, sans-serif`; c.fillText(t, x, y); };
      ruta(2, 2, w - 4, (spel.har.bage ? h : h - PH - 12) - 4, 40, "rgba(18,6,10,.92)");
      skriv("Välj med andra handen", w / 2, 40, 38, "#e9dcc0");
      for (const k of this.knappar) {
        const tom = k.antal === 0, pekar = traff && traff.typ === k.typ && traff.v === k.v;
        c.globalAlpha = tom ? 0.45 : 1;
        ruta(k.x, k.y, k.w, k.h, 26, vald(k) ? "#ffd76a" : k.typ === "pil" ? PILAR[k.v].farg : "#e9dcc0");
        if (pekar) { c.strokeStyle = "#ff2a3a"; c.lineWidth = 12; c.beginPath(); c.roundRect(k.x + 5, k.y + 5, k.w - 10, k.h - 10, 22); c.stroke(); }
        if (k.typ === "vapen") {
          c.save(); c.translate(k.x + k.w / 2, k.y + 58); ikon(c, k.v); c.restore();
          skriv(k.antal === null ? k.namn : `${k.namn} ${k.antal}`, k.x + k.w / 2, k.y + k.h - 28, 32, "#170408");
        } else { skriv(k.namn, k.x + k.w / 2, k.y + 30, 34, "#170408"); skriv(String(k.antal), k.x + k.w / 2, k.y + 68, 30, "#170408"); }
        c.globalAlpha = 1;
      }
    });
  }
}
