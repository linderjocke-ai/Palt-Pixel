// Blodmåne: kopplar ihop huset (hus.js), reglerna (spel.js), grafiken och headsetet.
import * as T from "./three.min.js";
import { Handled } from "./handled.js";
import { Spel, BUTIK, PILAR, VAPEN, HALSA_MAX } from "./spel.js";
import { tolka, lattsasRum } from "./hus.js";
import { Grafik, Skylt, byggVapen, byggSak, GEO } from "./grafik.js";
import * as L from "./ljud.js";

const $ = s => document.querySelector(s);
const LAGEN = [
  { id: "oandligt", lage: "oandligt", mal: 0, namn: "Oändliga nätter", text: "Spela tills de tar dig" },
  { id: "overlev5", lage: "overlev", mal: 5, namn: "Överlev 5 vågor", text: "Greven kommer sist" },
  { id: "overlev10", lage: "overlev", mal: 10, namn: "Överlev 10 vågor", text: "En lång natt" },
  { id: "overlev15", lage: "overlev", mal: 15, namn: "Överlev 15 vågor", text: "Bara för de orädda" },
];
const minne = {
  las(k, d) { try { return JSON.parse(localStorage.getItem("blodmane-" + k)) ?? d; } catch { return d; } },
  spara(k, v) { try { localStorage.setItem("blodmane-" + k, JSON.stringify(v)); } catch { /* privat läge */ } },
};
const rekord = id => minne.las("rekord", {})[id] || { poang: 0, vag: 0, vunnen: false };
const tal = n => Math.round(n).toLocaleString("sv-SE");
const rekordtext = id => { const r = rekord(id); return r.poang ? `${tal(r.poang)} p · ${r.vunnen ? "klarat!" : "våg " + r.vag}` : "–"; };
let blod = minne.las("blod", true);

function visaRekord() {
  $("#rekord").innerHTML = LAGEN.map(l => `<dt>${l.namn}</dt><dd>${rekordtext(l.id)}</dd>`).join("");
}
visaRekord();

// ---------- Scen ----------
const duk = $("#duk");
let ritare;
try { ritare = new T.WebGLRenderer({ canvas: duk, antialias: true, alpha: true, powerPreference: "high-performance" }); }
catch (fel) {
  $("#start").hidden = true;
  $("#tips").textContent = "Spelet behöver 3D-grafik, och den är avstängd i den här webbläsaren.";
  throw fel;
}
ritare.xr.enabled = true;
const scen = new T.Scene();
const kamera = new T.PerspectiveCamera(70, 1, 0.03, 60);
const grafik = new Grafik(scen);

const meny = new Skylt(1024, 1180, 1.15), hud = new Skylt(900, 250, 0.72), ropa = new Skylt(1024, 192, 0.95);
scen.add(meny.mesh, hud.mesh, ropa.mesh);
hud.mesh.renderOrder = 18; ropa.mesh.renderOrder = 19;
const pilar = [-1, 1].map(sida => {
  const s = new Skylt(128, 128, 0.07);
  s.rita("p", c => { c.fillStyle = "#ff2a2a"; c.strokeStyle = "#fff"; c.lineWidth = 8; c.beginPath();
    const p = sida < 0 ? [[16, 64], [96, 14], [96, 114]] : [[112, 64], [32, 14], [32, 114]]; p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); c.stroke(); });
  scen.add(s.mesh); return s;
});
// Rött skimmer i synfältets kant när man blir huggen.
const ont = new T.Mesh(new T.SphereGeometry(0.4, 24, 16), new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide,
  uniforms: { uA: { value: 0 }, uFram: { value: new T.Vector3(0, 0, -1) }, uF: { value: new T.Color("#b00018") } },
  vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: "varying vec3 vP; uniform float uA; uniform vec3 uFram, uF; void main(){ float k = 1.0 - dot(normalize(vP), uFram); gl_FragColor = vec4(uF, smoothstep(0.06, 0.6, k) * uA);\n#include <colorspace_fragment>\n}" }));
ont.renderOrder = 30; ont.visible = false; ont.frustumCulled = false; scen.add(ont);

// ---------- Händer ----------
const hander = [0, 1].map(() => {
  const g = new T.Group(); g.visible = false; scen.add(g);
  const skylt = new Skylt(384, 96, 0.17, 22); scen.add(skylt.mesh);
  const sikte = new T.Mesh(GEO.lada, new T.MeshBasicMaterial({ color: "#ff5a4a", transparent: true, opacity: 0.3, depthWrite: false })); sikte.visible = false; scen.add(sikte);
  const streng = [0, 1].map(() => { const m = new T.Mesh(GEO.lada, new T.MeshBasicMaterial({ color: "#f3ecd8" })); m.visible = false; scen.add(m); return m; });
  return { g, skylt, sikte, streng, modell: null, nyckel: "", skyltTid: 0, pos: new T.Vector3(), stral: new T.Vector3(), rikt: new T.Vector3(0, 0, -1), kvat: new T.Quaternion(), aktiv: false, kalla: null, nyp: false, var_a: false, var_b: false, var_s: false, spets: null };
});
const prick = new T.Mesh(new T.SphereGeometry(0.009, 10, 8), new T.MeshBasicMaterial({ color: "#fff", depthTest: false })); prick.renderOrder = 25; prick.visible = false; scen.add(prick);

const handled = new Handled(scen, Skylt);

// ---------- Läge ----------
let vapentips = false;
let spel = null, hus = null, val = null, session = null, refrum = null, ar = true;
let vy = "meny";                                   // meny | spel | paus | slut
let vytid = 0, ropTid = 0, ajTid = 0, gammaltRekord = 0, slagit = false, nyttRekord = false, skannar = false, harSkannat = false;
const huvud = new T.Vector3(0, 1.6, 0), fram = new T.Vector3(0, 0, -1), huvudKvat = new T.Quaternion();
const tmp = new T.Vector3(), tmp2 = new T.Vector3(), tmpQ = new T.Quaternion(), mat4 = new T.Matrix4();
let rumsdata = { plan: [], nat: [] }, rumsTid = 0;

function sattVy(v) { vy = v; vytid = 0; meny.nyckel = null; panelVinkel = null; }

// ---------- Huset ----------
// Läser av väggar, dörrar, fönster och möbler som headsetet känner till.
function lasRum(ram) {
  const samla = (mangd, fn) => { const ut = []; mangd?.forEach(o => { const p = fn(o); if (p) ut.push(p); }); return ut; };
  const matris = rymd => { const pose = ram.getPose(rymd, refrum); return pose ? mat4.fromArray(pose.transform.matrix) : null; };
  const plan = samla(ram.detectedPlanes, p => {
    const m = matris(p.planeSpace); if (!m) return null;
    const punkter = [...p.polygon].map(q => { const v = new T.Vector3(q.x, q.y, q.z).applyMatrix4(m); return { x: v.x, y: v.y, z: v.z }; });
    const e = m.elements;
    return { label: p.semanticLabel || (p.orientation === "vertical" ? "wall" : ""), punkter, normal: { x: e[4], y: e[5], z: e[6] } };
  });
  const nat = samla(ram.detectedMeshes, n => {
    const m = matris(n.meshSpace); if (!m) return null;
    if (n.semanticLabel === "global mesh") return null;
    const v = n.vertices, punkter = [];
    for (let i = 0; i < v.length; i += 3) { const q = new T.Vector3(v[i], v[i + 1], v[i + 2]).applyMatrix4(m); punkter.push({ x: q.x, y: q.y, z: q.z }); }
    return { label: n.semanticLabel || "other", punkter };
  });
  rumsdata = { plan, nat };
}
const golvNu = () => session?.golvniva ?? 0;
const nyttHus = () => {
  const h = tolka(rumsdata, huvud);
  return h.skannat ? h : lattsasRum(huvud, Math.atan2(-fram.x, -fram.z), golvNu());
};
const husText = () => {
  const h = tolka(rumsdata, huvud);
  if (!h.skannat) return "Inget skannat rum hittat – du får ett övningsrum";
  const antal = t => h.oppningar.filter(o => o.typ === t).length;
  return `Ditt hem: ${h.vaggar.length} väggar · ${antal("dorr")} dörrar · ${antal("fonster")} fönster · ${h.mobler.length} möbler`;
};
async function skanna() {
  if (!session?.initiateRoomCapture || harSkannat) { rop("Skanna i headsetet: Inställningar, Fysiskt utrymme", 4); return; }
  harSkannat = true; skannar = true;
  try { await session.initiateRoomCapture(); } catch { rop("Det gick inte att starta skanningen", 3); }
  skannar = false;
}

// ---------- Rundan ----------
function borja(l) {
  val = l; L.vack(); L.spela.klick(); L.spela.klockan(3);
  grafik.rensa();
  hus = nyttHus(); grafik.sattHus(hus);
  spel = new Spel({ hus, huvud, lage: l.lage, mal: l.mal });
  gammaltRekord = rekord(l.id).poang; slagit = false; nyttRekord = false;
  for (const h of hander) { h.skyltTid = 5; h.spets = null; }
  sattVy("spel");
  rop(l.lage === "overlev" ? `Överlev ${l.mal} vågor…` : "De kommer…", 3);
  vapentips = true;
}
function sparaRekord() {
  const alla = minne.las("rekord", {}), r = rekord(val.id), vunnen = spel.fas === "vunnet";
  nyttRekord = spel.poang > r.poang;
  alla[val.id] = { poang: Math.max(r.poang, spel.poang), vag: Math.max(r.vag, spel.vag), vunnen: r.vunnen || vunnen };
  minne.spara("rekord", alla);
}
function paus() { if (vy === "spel") { sattVy("paus"); L.lage(false, 0); L.laserbrum(0); } }
function tillMeny() {
  if (spel && !spel.klart && spel.poang > 0) sparaRekord();   // avbruten runda räknas också
  spel = null; grafik.rensa(); L.lage(false, 0); L.laserbrum(0); sattVy("meny"); ropTid = 0;
}
function rop(text, tid = 1.6, farg = "#ffb4a8") {
  ropTid = tid;
  ropa.rita(text + farg, (c, w, h) => {
    c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; let px = 100;
    do c.font = `700 ${px--}px Fredoka, sans-serif`; while (c.measureText(text).width > w - 40);
    c.lineWidth = 20; c.strokeStyle = "#0c0305"; c.strokeText(text, w / 2, h / 2 + 4); c.fillStyle = farg; c.fillText(text, w / 2, h / 2 + 4);
  });
}
function vibb(h, styrka, ms) { try { hander[h]?.kalla?.gamepad?.hapticActuators?.[0]?.pulse(styrka, ms); } catch { /* utan vibration */ } }
const vibbAlla = (s, ms) => { vibb(0, s, ms); vibb(1, s, ms); };

// Blod, eller grått damm om man slagit av det.
const blodfarg = f => !blod ? "#6f6878" : /vampyr|greve|fladder/.test(f.typ) ? "#b3001b" : "#5f7a1e";
function blodstank(f, pos, antal, flackar = 0) {
  grafik.puff(pos, blodfarg(f), antal, { kraft: 1.4, storlek: 0.022, upp: 0.4 });
  if (blod) for (let i = 0; i < flackar; i++) grafik.flack(f.x + (Math.random() - 0.5) * 0.6, f.z + (Math.random() - 0.5) * 0.6, blodfarg(f), 0.09);
}

function hantera() {
  for (const h of spel.hamtaHandelser()) {
    switch (h.typ) {
      case "vag": L.spela.klockan(h.boss ? 3 : 1); rop(h.sista ? "Sista vågen: Greven kommer" : h.boss ? `Våg ${h.vag}: Greven kommer` : `Våg ${h.vag}`, 2.4, h.boss ? "#ff4040" : "#ffb4a8"); break;
      case "vagklar": L.spela.klar(); sattVy("butik"); break;
      case "ingang": L.spela[h.sort === "dorr" ? "dorr" : h.sort === "fonster" ? "fonster" : "spricka"](h.pos); if (h.sort === "fonster") grafik.skarvor(h.pos, "#bcd8ff", 22, 0.04); else if (h.sort !== "dorr") grafik.puff(h.pos, "#b8ab9a", 40, { kraft: 1.2, storlek: 0.025 }); break;
      case "fodd": { const f = h.fiende; if (/vampyr|greve/.test(f.typ)) L.spela.vas(h.pos); else if (f.typ === "fladder") L.spela.skrik(h.pos); else L.spela.stonn(h.pos, f.typ === "bjasse" ? 0.6 : 1); break; }
      case "laddar": { const f = h.fiende; if (/vampyr|greve/.test(f.typ)) L.spela.vas(f); else if (f.typ === "fladder") L.spela.skrik(f); else L.spela.morr(f); break; }
      case "traff": blodstank(h.fiende, h.pos, 10, Math.random() < 0.25 ? 1 : 0); if (h.sort === "is") L.spela.is(h.pos); break;
      case "dod": {
        const f = h.fiende, vampyr = /vampyr|greve/.test(f.typ);
        const mitt = { x: f.x, y: f.y + f.hojd * 0.6, z: f.z };
        L.spela.splat(mitt);
        if (vampyr) {
          // Vampyrer blir till aska.
          for (let i = 0; i < 5; i++) grafik.puff({ x: f.x, y: f.y + f.hojd * i / 5, z: f.z }, i % 2 ? "#3a343f" : "#8a8290", 22, { kraft: 0.6, storlek: 0.035, liv: 1.4, tyngd: 1 });
          grafik.puff(mitt, "#ff6a1a", 20, { kraft: 1, tyngd: -1 });
        } else blodstank(f, mitt, 36, 3);
        if (h.del === "huvud" && f.typ !== "fladder") grafik.huvudFlyger(f, { x: f.x, y: f.y + f.hojd, z: f.z });
        if (f.typ === "greve") { grafik.smallBoll(mitt, 1.1, "#c0102a"); vibbAlla(1, 500); }
        if (h.faktor > 1 && spel.kombo % 4 === 0) rop(`Massaker x${h.faktor}!`, 1.1, "#ff5a4a");
        break;
      }
      case "hugg": L.spela.hugg(h.pos, h.sort); vibb(h.hand, h.sort === "laser" ? 0.5 : 0.9, 70); break;
      case "grepp": L.spela.klick(); vibb(h.hand, 0.5, 40); break;
      case "slit": L.spela.slit(h.pos); blodstank(h.fiende, h.pos, 45, 4); vibb(h.hand, 1, 200); rop("Armen är din!", 1.4); break;
      case "sylta": { const p = h.pos; L.spela.splat(p); grafik.puff(p, blod ? "#7a1018" : "#6f6878", 70, { kraft: 2, storlek: 0.035 }); if (blod) for (let i = 0; i < 4; i++) grafik.flack(p.x + Math.random() * 0.4 - 0.2, p.z + Math.random() * 0.4 - 0.2, "#6a0e14", 0.12); vibb(h.hand, 1, 250); rop("Armen blev slarvsylta", 1.6); break; }
      case "skott": L.spela[h.vapen](); vibb(h.hand, h.vapen === "hagel" ? 1 : 0.4, h.vapen === "hagel" ? 90 : 30); { const m = hander[h.hand]; grafik.puff(tmp.copy(m.pos).addScaledVector(m.rikt, h.vapen === "hagel" ? 0.45 : 0.2), "#ffd27a", 6, { kraft: 0.6, liv: 0.15, tyngd: 0, storlek: 0.02 }); } break;
      case "spar": grafik.linje(h.fran, h.till, "#ffe2a8", 0.004, 0.06); if (h.vagg) grafik.puff(h.till, "#d8cdb8", 5, { kraft: 0.5, liv: 0.4 }); break;
      case "tomt": L.spela.tomt(); rop("Tomt! Vrid handleden och byt vapen", 1.8); break;
      case "kast": L.spela.kast(); break;
      case "spann": L.spela.spann(); break;
      case "pilskott": L.spela.pil(h.pil); vibb(0, 0.6, 60); vibb(1, 0.6, 60); break;
      case "pilbyte": L.spela.klick(); for (const m of hander) m.skyltTid = 2.5; break;
      case "byte": L.spela.klick(); hander[h.hand].skyltTid = 2.5; break;
      case "small": L.spela.small(h.pos); grafik.smallBoll(h.pos, h.radie); vibbAlla(0.8, 200); break;
      case "blixt": L.spela.blixt(h.till); grafik.blixt(h.fran, h.till); break;
      case "krasch": L.spela.krasch(h.pos); if (h.sak !== "arm") grafik.skarvor(h.pos, h.sak === "flaska" ? "#4a9a5a" : h.sak === "lampa" || h.sak === "glas" ? "#bfe8e0" : h.sak === "ljusstake" ? "#c9a227" : h.sak === "dosa" ? "#30343c" : "#5a7ab0", 12); break;
      case "duns": L.spela.duns(h.pos); grafik.puff(h.pos, "#d8cdb8", 6, { kraft: 0.4, liv: 0.4 }); break;
      case "dimma": grafik.puff(h.pos, "#3a2a48", 30, { kraft: 0.6, storlek: 0.06, tyngd: -0.4 }); break;
      case "avvisad": grafik.puff(h.pos, "#26d9ff", 12); break;
      case "aj": L.spela.aj(); ajTid = 0.7; vibbAlla(1, 300); break;
      case "skoldtraff": L.spela.skoldtraff(); rop("Skölden tog hugget", 1, "#9fc4ff"); vibbAlla(0.6, 120); break;
      case "kop": L.spela.kop(); break;
      case "slut": sparaRekord(); L.lage(false, 0); L.laserbrum(0); L.spela[h.vunnet ? "vinst" : "forlust"](); sattVy("slut"); ropTid = 0; visaRekord(); break;
    }
  }
  if (spel && !slagit && gammaltRekord && spel.poang > gammaltRekord && !spel.klart) { slagit = true; rop("Nytt rekord!", 2, "#ffd76a"); }
}

// ---------- Menyer och butik ----------
let knappar = [], pekad = null, panelVinkel = null, hudVinkel = null;
const typsnitt = (c, v, px) => { c.font = `${v} ${px}px Fredoka, sans-serif`; };
function platta(c, x, y, w, h, r, farg) { c.fillStyle = farg; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
function text(c, t, x, y, px, farg = "#fff", v = 600, maxb = 940, just = "center") {
  c.textAlign = just; c.textBaseline = "middle"; c.fillStyle = farg; typsnitt(c, v, px);
  while (c.measureText(t).width > maxb && px > 14) typsnitt(c, v, --px);
  c.fillText(t, x, y);
}
function butikLage(v) {
  if (v.en && spel.har[v.id]) return { av: true, pris: "Har" };
  if (v.krav && !spel.har[v.krav]) return { av: true, pris: v.krav === "bage" ? "Kräver båge" : "Kräver hagel" };
  if ((v.id === "plaster" && spel.halsa >= HALSA_MAX) || (v.id === "skold" && spel.skold >= 3)) return { av: true, pris: "Full" };
  return { av: spel.mynt < v.pris, pris: v.pris + " mynt" };
}
function knappLista() {
  const rad = (id, y, titel, farg, gor, h = 120) => ({ id, x: 162, y, w: 700, h, titel, farg, gor });
  if (vy === "meny") return [
    ...LAGEN.map((l, i) => ({ id: l.id, x: 48, y: 190 + i * 132, w: 928, h: 118, titel: l.namn, under: l.text, hoger: rekordtext(l.id), farg: "#e8485a", gor: () => borja(l) })),
    { id: "blod", x: 48, y: 760, w: 456, h: 100, titel: blod ? "Blod: på" : "Blod: av", under: "Tryck för att byta", farg: "#b9a8d8", gor: () => { blod = !blod; minne.spara("blod", blod); } },
    { id: "skanna", x: 520, y: 760, w: 456, h: 100, titel: "Skanna mitt hem", under: "Om dörrar eller möbler saknas", farg: "#b9a8d8", gor: skanna },
    { id: "ut", x: 352, y: 1050, w: 320, h: 90, titel: "Avsluta", farg: "#8a8296", gor: () => session?.end() },
  ];
  if (vy === "butik") return [
    ...BUTIK.map((v, i) => { const l = butikLage(v); return { id: v.id, x: 32 + (i % 2) * 486, y: 190 + Math.floor(i / 2) * 118, w: 474, h: 106, titel: v.namn, under: v.text, hoger: l.pris, av: l.av, farg: "#e9dcc0", gor: () => { if (spel.kop(v.id)) meny.nyckel = null; } }; }),
    { id: "nasta", x: 112, y: 1040, w: 800, h: 112, titel: `Nästa våg (${spel.vag + 1})`, farg: "#e8485a", gor: () => { spel.nasta(); sattVy("spel"); } },
  ];
  if (vy === "paus") return [rad("fortsatt", 430, "Fortsätt", "#e8485a", () => sattVy(spel.fas === "butik" ? "butik" : "spel")), rad("meny", 600, "Till menyn", "#b9a8d8", tillMeny)];
  if (vy === "slut" && vytid > 1.5) return [rad("igen", 720, "Spela igen", "#e8485a", () => borja(val)), rad("meny", 880, "Till menyn", "#b9a8d8", tillMeny)];
  return [];
}
function ritaMeny() {
  meny.mesh.visible = vy !== "spel" && !(vy === "slut" && vytid < 1) && !skannar;
  if (!meny.mesh.visible) return;
  knappar = knappLista();
  const info = vy === "meny" ? husText() : "";
  meny.rita([vy, pekad, blod, info, spel?.mynt, spel?.halsa, spel?.skold, knappar.map(k => k.hoger).join(), ...LAGEN.map(l => rekordtext(l.id))].join("|"), (c, w, h) => {
    platta(c, 4, 4, w - 8, h - 8, 60, "rgba(18,6,10,.95)");
    c.strokeStyle = "#7a1020"; c.lineWidth = 8; c.beginPath(); c.roundRect(10, 10, w - 20, h - 20, 54); c.stroke();
    if (vy === "meny") {
      text(c, "Blodmåne", w / 2, 100, 120, "#ff4a4a", 700);
      text(c, info, w / 2, 725, 34, "#e9dcc0", 500);
      ["Avtryckare: skjut.  Svinga: hugg.", "Greppknappen: ta saker och zombiearmar, släpp för att kasta.", "Båge: håll avtryckaren vid bågen, dra bak, släpp.", "Vrid handleden: vapenmeny.  Tryck in spaken: paus."]
        .forEach((t, i) => text(c, t, w / 2, 900 + i * 36, 29, "#c9bfd6", 500));
    } else if (vy === "butik") {
      text(c, "Butiken", w / 2, 72, 80, "#ff4a4a", 700);
      text(c, `${spel.mynt} mynt · hälsa ${spel.halsa} · sköld ${spel.skold}`, w / 2, 145, 40, "#e9dcc0", 600);
    } else if (vy === "paus") { text(c, "Paus", w / 2, 180, 120, "#fff", 700); text(c, `${tal(spel.poang)} poäng · våg ${spel.vag}`, w / 2, 300, 48); }
    else if (spel) {
      text(c, spel.fas === "vunnet" ? "Du överlevde natten" : "De tog dig", w / 2, 130, 90, spel.fas === "vunnet" ? "#ffd76a" : "#ff4a4a", 700);
      text(c, tal(spel.poang), w / 2, 320, 180, "#fff", 700);
      text(c, nyttRekord ? "Nytt rekord!" : `Rekord ${tal(rekord(val.id).poang)}`, w / 2, 480, 66, nyttRekord ? "#ffd76a" : "#c9bfd6", 700);
      text(c, `Våg ${spel.vag} · ${spel.dodade} monster besegrade`, w / 2, 590, 44, "#e9dcc0", 500);
    }
    for (const k of knappar) {
      c.globalAlpha = k.av ? 0.38 : 1;
      platta(c, k.x, k.y, k.w, k.h, 30, k.farg);
      if (pekad === k.id && !k.av) { c.strokeStyle = "#fff"; c.lineWidth = 12; c.beginPath(); c.roundRect(k.x, k.y, k.w, k.h, 30); c.stroke(); }
      const m = "#170408";
      if (vy === "butik" && k.hoger !== undefined) {
        text(c, k.titel, k.x + 22, k.y + 36, 38, m, 700, 270, "left"); text(c, k.under, k.x + 22, k.y + 78, 27, m, 500, 270, "left"); text(c, k.hoger, k.x + k.w - 20, k.y + 55, 32, m, 700, 165, "right");
      } else if (k.hoger !== undefined) {
        text(c, k.titel, k.x + 30, k.y + 42, 50, m, 700, 560, "left"); text(c, k.under, k.x + 30, k.y + 88, 30, m, 500, 520, "left");
        text(c, "Rekord", k.x + k.w - 30, k.y + 36, 26, m, 500, 300, "right"); text(c, k.hoger, k.x + k.w - 30, k.y + 78, 36, m, 700, 330, "right");
      } else if (k.under) { text(c, k.titel, k.x + k.w / 2, k.y + 36, 40, m, 700, k.w - 30); text(c, k.under, k.x + k.w / 2, k.y + 74, 26, m, 500, k.w - 30); }
      else text(c, k.titel, k.x + k.w / 2, k.y + k.h / 2 + 2, 48, m, 700, k.w - 30);
      c.globalAlpha = 1;
    }
  });
}
function traffaMeny(h) {
  if (!meny.mesh.visible || !h.aktiv) return null;
  const m = meny.mesh; m.updateMatrixWorld();
  const o = m.worldToLocal(tmp.copy(h.pos)), p = m.worldToLocal(tmp2.copy(h.pos).add(h.rikt));
  const dz = p.z - o.z; if (Math.abs(dz) < 1e-5) return null;
  const t = -o.z / dz; if (t < 0) return null;
  const x = o.x + (p.x - o.x) * t, y = o.y + (p.y - o.y) * t;
  if (Math.abs(x) > meny.b / 2 || Math.abs(y) > meny.h / 2) return null;
  const px = (x / meny.b + 0.5) * meny.c.width, py = (0.5 - y / meny.h) * meny.c.height;
  return { t, knapp: knappar.find(k => px >= k.x && px <= k.x + k.w && py >= k.y && py <= k.y + k.h) || null };
}
function ritaHud() {
  hud.mesh.visible = !!spel && vy === "spel";
  if (!hud.mesh.visible) return;
  const vagtext = spel.lage === "overlev" ? `Våg ${Math.max(1, spel.vag)} av ${spel.mal}` : `Våg ${Math.max(1, spel.vag)}`;
  hud.rita([spel.halsa, spel.skold, spel.poang, spel.mynt, vagtext, gammaltRekord].join(), (c, w) => {
    platta(c, 4, 4, w - 8, 190, 36, "rgba(18,6,10,.82)");
    platta(c, 36, 34, 420, 46, 23, "rgba(255,255,255,.16)");
    if (spel.halsa > 0) platta(c, 36, 34, Math.max(46, 420 * spel.halsa / HALSA_MAX), 46, 23, spel.halsa > 35 ? "#d6283c" : "#ff6a3a");
    text(c, "Hälsa " + spel.halsa, 246, 59, 32, "#fff", 700, 400);
    text(c, `${spel.mynt} mynt` + (spel.skold ? ` · sköld ${spel.skold}` : ""), 40, 135, 38, "#ffd76a", 700, 430, "left");
    text(c, tal(spel.poang), w - 36, 64, 70, "#fff", 700, 380, "right");
    text(c, vagtext + (gammaltRekord ? ` · rekord ${tal(Math.max(gammaltRekord, spel.poang))}` : ""), w - 36, 138, 34, "#c9bfd6", 600, 420, "right");
  });
}

// ---------- Vapnen i händerna ----------
function handInnehall(i) {
  const h = spel?.hander[i];
  if (!h || vy !== "spel") return { nyckel: "" };
  if (h.haller) {
    const x = h.haller;
    if (x.typ === "bomb") return { nyckel: "bomb-i-handen", bygg: () => byggVapen("bomb") };
    return x.typ === "arm" ? { nyckel: "arm", bygg: () => byggSak("arm") } : { nyckel: "sak-" + x.sort, bygg: () => byggSak(x.sort) };
  }
  if (h.spanner) return { nyckel: "" };
  return { nyckel: h.vapen, bygg: () => byggVapen(h.vapen) };
}
function ritaHander(dt) {
  let brum = 0;
  hander.forEach((m, i) => {
    const inne = handInnehall(i);
    if (inne.nyckel !== m.nyckel) {
      if (m.modell) m.g.remove(m.modell);
      m.nyckel = inne.nyckel; m.modell = inne.bygg?.() || null; if (m.modell) m.g.add(m.modell);
    }
    m.g.visible = m.aktiv && !!m.modell;
    m.g.position.copy(m.pos); m.g.quaternion.copy(m.kvat);
    const h = spel?.hander[i], iSpel = !!h && vy === "spel" && m.aktiv;
    // Armen mosas för varje slag.
    if (iSpel && h.haller?.typ === "arm" && m.modell?.userData.mos) {
      const skadad = 1 - h.haller.liv / 6;
      m.modell.userData.mos.forEach((b, k) => { b.visible = k < skadad * 18; });
      m.modell.children.slice(0, -18).forEach((b, k) => { b.visible = !(skadad > 0.3 && k > 3 && (k * 7) % 11 < skadad * 10); });
      if (skadad > 0 && Math.random() < dt * skadad * 20) grafik.puff(tmp.copy(m.pos).addScaledVector(m.rikt, 0.35), blod ? "#7a1018" : "#6f6878", 1, { kraft: 0.2 });
    }
    // Siktlinje för skjutvapen och kast.
    const siktar = iSpel && !h.haller && !h.spanner && (h.vapen === "pistol" || h.vapen === "hagel" || h.vapen === "stjarna");
    // Spänd båge: sträng och pil, och en linje dit pilen går.
    const bage = iSpel && h.vapen === "bage" && !h.haller;
    const drar = bage ? spel.hander[1 - i] : null, spand = drar?.spanner;
    m.streng.forEach((s, k) => {
      s.visible = !!bage; if (!bage) return;
      const topp = tmp.set(0, k ? -0.37 : 0.37, 0.09).applyQuaternion(m.kvat).add(m.pos);
      const mittpunkt = spand ? tmp2.copy(hander[1 - i].pos) : tmp2.set(0, 0, 0.09).applyQuaternion(m.kvat).add(m.pos);
      s.position.copy(topp).add(mittpunkt).multiplyScalar(0.5); s.scale.set(0.003, 0.003, topp.distanceTo(mittpunkt)); s.lookAt(mittpunkt);
    });
    let rikt = m.rikt, langd = 0.6;
    if (spand && m.aktiv && hander[1 - i].aktiv) { rikt = tmp.copy(m.pos).sub(hander[1 - i].pos).normalize(); langd = 0.5 + spand.drag * 2; }
    m.sikte.visible = siktar || !!spand;
    if (m.sikte.visible) {
      m.sikte.material.color.set(spand ? PILAR[spel.pil].farg : "#ff5a4a");
      m.sikte.position.copy(m.pos).addScaledVector(rikt, langd / 2 + 0.1); m.sikte.scale.set(0.003, 0.003, langd);
      m.sikte.lookAt(tmp2.copy(m.pos).addScaledVector(rikt, langd + 0.2));
    }
    if (spand) grafik.puff(tmp2.copy(m.pos).addScaledVector(rikt, 0.12), PILAR[spel.pil].farg, Math.random() < dt * 30 ? 1 : 0, { kraft: 0.05, liv: 0.3, tyngd: 0 });
    // Ammunition ovanför handen en stund efter byte.
    m.skyltTid -= dt;
    m.skylt.mesh.visible = iSpel && (m.skyltTid > 0 || (h.vapen !== "svard" && h.vapen !== "laser" && !h.haller));
    if (m.skylt.mesh.visible) {
      const antal = h.vapen === "pistol" ? spel.ammo.pistol : h.vapen === "hagel" ? spel.ammo.hagel : h.vapen === "stjarna" ? spel.ammo.stjarna : h.vapen === "bomb" ? spel.ammo.bomb : h.vapen === "bage" ? spel.pilAntal(spel.pil) : null;
      const namn = h.vapen === "bage" ? PILAR[spel.pil].namn : VAPEN[h.vapen].namn;
      const t = antal === null ? namn : m.skyltTid > 0 ? `${namn} ${antal}` : `${antal}`;
      m.skylt.rita(t, (c, w, hh) => { typsnitt(c, 700, 56); const b = Math.min(w, c.measureText(t).width + 50); platta(c, (w - b) / 2, 8, b, 80, 40, "rgba(18,6,10,.85)"); text(c, t, w / 2, hh / 2 + 2, 56, antal === 0 ? "#ff6a5a" : "#fff", 700, w - 30); });
      m.skylt.mesh.position.copy(m.pos); m.skylt.mesh.position.y += 0.09; m.skylt.mesh.quaternion.copy(huvudKvat);
    }
    if (iSpel && !h.haller && h.vapen === "laser") brum = Math.max(brum, 0.035);
    // Svisch när man svingar.
    if (h?.spets && iSpel) {
      if (m.spets && dt > 0) {
        const fart = Math.hypot(h.spets.p.x - m.spets.x, h.spets.p.y - m.spets.y, h.spets.p.z - m.spets.z) / dt;
        if (fart > 3 && vytid - (m.svisch || 0) > 0.3) { m.svisch = vytid; L.spela.sving(); }
        if (h.spets.sort === "laser") { if (fart > 3) { brum = 0.09; grafik.linje(m.spets, h.spets.p, "#26d9ff", 0.012, 0.12); } }
      }
      m.spets = h.spets.p;
    } else m.spets = null;
  });
  L.laserbrum(brum);
}

// ---------- Placering runt spelaren ----------
function foljVinkel(nu, mal, dt, dod) {
  if (nu === null) return mal;
  const d = Math.atan2(Math.sin(mal - nu), Math.cos(mal - nu));
  return Math.abs(d) > dod ? nu + (d - Math.sign(d) * dod * 0.8) * Math.min(1, dt * 4) : nu;
}
function placera(dt) {
  const v = Math.atan2(-fram.x, -fram.z);
  const vid = (m, vinkel, a, y, lut) => { m.position.set(huvud.x - Math.sin(vinkel) * a, y, huvud.z - Math.cos(vinkel) * a); m.rotation.set(lut, vinkel, 0, "YXZ"); };
  panelVinkel = foljVinkel(panelVinkel, v, dt, 0.55);
  vid(meny.mesh, panelVinkel, 1.4, Math.max(golvNu() + 0.75, huvud.y - 0.12), 0);
  hudVinkel = foljVinkel(hudVinkel, v, dt, 0.35);
  vid(hud.mesh, hudVinkel, 1.1, Math.max(golvNu() + 0.3, huvud.y - 0.66), -0.5);
  vid(ropa.mesh, hudVinkel, 1.6, huvud.y + 0.25, 0);
  // Pilar som visar att något kommer utanför synfältet.
  let v_ = false, h_ = false;
  if (spel && vy === "spel") for (const f of spel.fiender) {
    tmp.set(f.x - huvud.x, f.y + f.hojd * 0.7 - huvud.y, f.z - huvud.z);
    if (tmp.length() > 3) continue;
    tmp.applyQuaternion(tmpQ.copy(huvudKvat).invert()).normalize();
    if (tmp.z > -0.55) { if (tmp.x < 0) v_ = true; else h_ = true; }
  }
  pilar.forEach((p, i) => {
    p.mesh.visible = (i ? h_ : v_) && Math.sin(vytid * 10) > -0.6;
    p.mesh.position.set(i ? 0.27 : -0.27, -0.02, -0.65).applyQuaternion(huvudKvat).add(huvud); p.mesh.quaternion.copy(huvudKvat);
  });
  ont.visible = ajTid > 0; ont.position.copy(huvud); ont.material.uniforms.uA.value = ajTid * 1.3; ont.material.uniforms.uFram.value.copy(fram);
}

// ---------- Headset ----------
function tryck(e) {
  const h = hander.find(h => h.kalla === e.inputSource); if (!h) return;
  L.vack();
  if (e.inputSource.hand) h.nyp = true;
  if (vy !== "spel") { const t = traffaMeny(h); if (t?.knapp && !t.knapp.av) { h.nyp = false; L.spela.klick(); t.knapp.gor(); vibb(hander.indexOf(h), 0.5, 40); } }
}
function slapp(e) { const h = hander.find(h => h.kalla === e.inputSource); if (h) h.nyp = false; }

async function startaXR() {
  L.vack(); $("#tips").textContent = "";
  let s;
  try { s = await navigator.xr.requestSession(ar ? "immersive-ar" : "immersive-vr", { optionalFeatures: ["local-floor", "hand-tracking", "plane-detection", "mesh-detection"] }); }
  catch (fel) {
    $("#tips").textContent = fel?.name === "NotAllowedError" || fel?.name === "SecurityError"
      ? "Webbläsaren behöver tillåtelse. Tryck på knappen igen och välj Tillåt."
      : "Det gick inte att starta just nu. Ladda om sidan och försök igen.";
    return;
  }
  session = s; spel = null; harSkannat = false; rumsdata = { plan: [], nat: [] };
  let typ = "local-floor";
  try { await s.requestReferenceSpace("local-floor"); } catch { typ = "local"; }
  ritare.xr.setReferenceSpaceType(typ);
  await ritare.xr.setSession(s);
  ritare.xr.setFoveation?.(0.6);
  refrum = ritare.xr.getReferenceSpace();
  s.golvniva = typ === "local" ? -1.5 : 0;
  // Nattmörkret: rummet syns, men nedtonat och blåaktigt.
  ritare.setClearColor("#050216", ar ? 0.42 : 1);
  sattVy("meny");
  s.addEventListener("selectstart", tryck); s.addEventListener("selectend", slapp);
  s.addEventListener("visibilitychange", () => { if (s.visibilityState !== "visible") paus(); });
  s.addEventListener("end", () => {
    if (spel && !spel.klart && spel.poang > 0) sparaRekord();
    session = null; spel = null; L.lage(false, 0); L.laserbrum(0); grafik.rensa(); visaRekord();
    for (const h of hander) { h.g.visible = h.sikte.visible = h.skylt.mesh.visible = false; h.streng.forEach(x => { x.visible = false; }); h.aktiv = false; h.kalla = null; h.nyp = false; }
    for (const m of [meny.mesh, hud.mesh, ropa.mesh, prick, ont, ...pilar.map(p => p.mesh)]) m.visible = false;
    ritare.setClearColor("#000000", 0);
  });
}

function lasHeadset(ram) {
  const pose = ram.getViewerPose(refrum); if (!pose) return false;
  const p = pose.transform.position, q = pose.transform.orientation;
  huvud.set(p.x, p.y, p.z); huvudKvat.set(q.x, q.y, q.z, q.w); fram.set(0, 0, -1).applyQuaternion(huvudKvat);
  return true;
}
function lasHander(ram) {
  for (const h of hander) h.aktiv = false;
  let i = 0;
  for (const s of session.inputSources) {
    if (s.targetRayMode !== "tracked-pointer") continue;
    const h = hander[s.handedness === "left" ? 0 : s.handedness === "right" ? 1 : i % 2]; i++;
    const rp = ram.getPose(s.targetRaySpace, refrum); if (!rp) continue;
    const gp = s.gripSpace && ram.getPose(s.gripSpace, refrum);
    const a = (gp || rp).transform.position, b = rp.transform.orientation;
    h.kalla = s; h.aktiv = true;
    h.pos.set(a.x, a.y, a.z); h.stral.copy(rp.transform.position); h.kvat.set(b.x, b.y, b.z, b.w); h.rikt.set(0, 0, -1).applyQuaternion(h.kvat);
  }
}
// Vapenmenyn på handleden.
function vapenmeny() {
  const tryckt = hander.map(h => !!(h.aktiv && (h.kalla?.gamepad?.buttons[0]?.pressed || h.nyp)));
  const innan = handled.hand;
  const val = handled.uppdatera(vy === "spel" ? spel : null, hander, tryckt, huvud, fram, huvudKvat);
  if (handled.hand >= 0 && innan < 0) { L.spela.klick(); vibb(handled.hand, 0.4, 30); }
  if (!val) return;
  if (val.typ === "pil") spel.valjPil(val.v); else spel.valj(val.hand, val.v);
  vibb(val.hand, 0.6, 50);
}
// Läser knapparna och ger spelet vad varje hand gör.
function indata() {
  return hander.map((h, i) => {
    const gp = h.kalla?.gamepad, b = n => !!(h.aktiv && gp?.buttons[n]?.pressed);
    const a = b(4), bb = b(5), st = b(3), x = h.aktiv ? gp?.axes?.[2] || 0 : 0, sx = Math.abs(x) > 0.7 ? Math.sign(x) : Math.abs(x) < 0.3 ? 0 : h.var_x || 0;
    if (st && !h.var_s) vy === "spel" ? paus() : vy === "paus" && sattVy(spel?.fas === "butik" ? "butik" : "spel");
    if (vy === "spel" && spel) {
      if (a && !h.var_a) spel.byt(i, 1);
      if (sx && sx !== h.var_x) spel.byt(i, sx);
      if (bb && !h.var_b && spel.har.bage) spel.bytPil(1);
    }
    h.var_a = a; h.var_b = bb; h.var_s = st; h.var_x = sx;
    const tyst = handled.tyst(i);
    return { aktiv: h.aktiv, pos: h.pos, rikt: h.rikt, trigger: !tyst && (b(0) || (h.aktiv && h.nyp)), grip: b(1) || (h.aktiv && h.nyp) && !tyst };
  });
}
function styrMeny() {
  prick.visible = false; pekad = null;
  if (!meny.mesh.visible) return;
  for (const h of hander) {
    const t = traffaMeny(h); if (!t) continue;
    prick.visible = true; prick.position.copy(h.pos).addScaledVector(h.rikt, t.t);
    h.sikte.visible = true; h.sikte.material.color.set("#ffffff");
    h.sikte.position.copy(h.pos).addScaledVector(h.rikt, t.t / 2); h.sikte.scale.set(0.002, 0.002, t.t); h.sikte.lookAt(prick.position);
    if (t.knapp) pekad = t.knapp.id;
  }
}

// ---------- Bild för bild ----------
let forra = 0;
function bild(ms, ram) {
  let dt = Math.min(0.05, (ms - forra) / 1000 || 0.016); forra = ms;
  if (!session || !ram || !ritare.xr.isPresenting || !lasHeadset(ram)) return;
  if (session.visibilityState !== "visible") dt = 0;
  vytid += dt;
  lasHander(ram);
  // Rummet läses av i menyerna. Under en runda ligger det fast.
  if ((!spel || spel.klart) && (rumsTid -= dt) <= 0) { rumsTid = 0.7; lasRum(ram); }
  vapenmeny();
  const inp = indata();
  if (spel) {
    spel.huvud.x = huvud.x; spel.huvud.y = huvud.y; spel.huvud.z = huvud.z;
    if (vy === "spel") spel.steg(dt, inp);
    hantera();
  }
  if (spel) L.lage(vy === "spel" && spel.fas === "strid", vy === "spel" ? spel.halsa < 25 ? 2 : spel.halsa < 50 ? 1 : 0 : 0);
  if (ajTid > 0) ajTid -= dt;
  if (ropTid > 0) ropTid -= dt;
  if (vapentips && vy === "spel" && ropTid <= 0) { vapentips = false; rop("Vrid handleden för att byta vapen", 4, "#e9dcc0"); }
  ropa.mesh.visible = ropTid > 0 && (vy === "spel" || vy === "meny");
  L.lyssnare(huvud, fram);
  ritaHander(dt);
  grafik.rita(spel, vy === "spel" ? dt : vy === "slut" || vy === "butik" ? dt * 0.5 : 0);
  ritaMeny(); styrMeny(); ritaHud(); placera(dt);
  ritare.render(scen, kamera);
}
ritare.setAnimationLoop(bild);

// ---------- Startsidan ----------
$("#start").onclick = startaXR;
(async () => {
  const stod = async m => { try { return !!(await navigator.xr?.isSessionSupported(m)); } catch { return false; } };
  ar = await stod("immersive-ar");
  if (ar || await stod("immersive-vr")) { $("#start").hidden = false; $("#utan").hidden = true; }
  document.fonts?.load("700 40px Fredoka");
})();
// För provkörning.
window.bm = { handled, get spel() { return spel; }, get vy() { return vy; }, get hus() { return hus; }, get knappar() { return knappar; }, meny, hud, ropa, hander };
