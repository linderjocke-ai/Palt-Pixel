// Rymdrevan: kopplar ihop spelreglerna (spel.js), grafiken och headsetet.
import * as T from "./three.min.js";
import { Spel, KRAFTER, LIV_MAX } from "./spel.js";
import { Grafik, Skylt, bubbelbild, hjarta } from "./grafik.js";
import * as L from "./ljud.js";

const $ = s => document.querySelector(s);
const LAGEN = [
  { id: "oandligt", lage: "oandligt", mal: 0, namn: "Oändliga vågor", text: "Spela tills du förlorar" },
  { id: "overlev5", lage: "overlev", mal: 5, namn: "Överlev 5 vågor", text: "Kort runda med en boss sist" },
  { id: "overlev10", lage: "overlev", mal: 10, namn: "Överlev 10 vågor", text: "Lagom utmaning" },
  { id: "overlev15", lage: "overlev", mal: 15, namn: "Överlev 15 vågor", text: "För proffs" },
];
const minne = {
  las(k, d) { try { return JSON.parse(localStorage.getItem("rymdrevan-" + k)) ?? d; } catch { return d; } },
  spara(k, v) { try { localStorage.setItem("rymdrevan-" + k, JSON.stringify(v)); } catch { /* privat läge */ } },
};
const rekord = id => minne.las("rekord", {})[id] || { poang: 0, vag: 0, vunnen: false };
const tal = n => Math.round(n).toLocaleString("sv-SE");
const rekordtext = id => { const r = rekord(id); return r.poang ? `${tal(r.poang)} p · ${r.vunnen ? "klarat!" : "våg " + r.vag}` : "–"; };
let runtom = minne.las("runtom", false);

// ---------- Scen ----------
const duk = $("#duk");
let ritare;
try { ritare = new T.WebGLRenderer({ canvas: duk, antialias: true, alpha: true, powerPreference: "high-performance" }); }
catch (fel) {
  $("#start").hidden = $("#skarm").hidden = true;
  $("#tips").textContent = "Spelet behöver 3D-grafik, och den är avstängd i den här webbläsaren. Prova en annan webbläsare.";
  throw fel;
}
ritare.setPixelRatio(Math.min(devicePixelRatio, 2));
ritare.xr.enabled = true;
const scen = new T.Scene();
const kamera = new T.PerspectiveCamera(65, 1, 0.03, 60);
const grafik = new Grafik(scen), rum = grafik.rum;

// Golvrutnät när man spelar på skärmen.
const golv = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShaderMaterial({ transparent: true,
  vertexShader: "varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: "varying vec2 vP; void main(){ vec2 g = abs(fract(vP * 2.0) - 0.5); float l = smoothstep(0.46, 0.5, max(g.x, g.y)); float a = l * max(0.0, 1.0 - length(vP) / 8.0); gl_FragColor = vec4(0.5, 0.3, 1.0, a * 0.8); }" }));
golv.rotation.x = -Math.PI / 2; golv.visible = false; scen.add(golv);

// ---------- Skyltar ----------
const meny = new Skylt(1024, 900, 1.2), hud = new Skylt(768, 224, 0.74), ropa = new Skylt(1024, 192, 0.95);
rum.add(meny.mesh, hud.mesh, ropa.mesh);
hud.mesh.renderOrder = 18; ropa.mesh.renderOrder = 19;
const pilar = [-1, 1].map(sida => {
  const s = new Skylt(128, 128, 0.07); s.rita("p", c => { c.fillStyle = "#ff2f5f"; c.strokeStyle = "#fff"; c.lineWidth = 8; c.beginPath();
    const p = sida < 0 ? [[16, 64], [96, 14], [96, 114]] : [[112, 64], [32, 14], [32, 114]]; p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); c.stroke(); });
  rum.add(s.mesh); return s;
});
// Rött skimmer i synfältets kant när man blir träffad.
const ont = new T.Mesh(new T.SphereGeometry(0.4, 24, 16), new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide,
  uniforms: { uA: { value: 0 }, uFram: { value: new T.Vector3(0, 0, -1) }, uF: { value: new T.Color("#ff1040") } },
  vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: "varying vec3 vP; uniform float uA; uniform vec3 uFram, uF; void main(){ float k = 1.0 - dot(normalize(vP), uFram); gl_FragColor = vec4(uF, smoothstep(0.08, 0.6, k) * uA);\n#include <colorspace_fragment>\n}" }));
ont.renderOrder = 30; ont.visible = false; ont.frustumCulled = false; rum.add(ont);

// ---------- Handkontroller ----------
const mat = f => new T.MeshBasicMaterial({ color: f });
const hander = [0, 1].map(() => {
  const g = new T.Group(); g.visible = false; rum.add(g);
  const del = (geo, farg, x, y, z) => { const m = new T.Mesh(geo, mat(farg)); m.position.set(x, y, z); g.add(m); return m; };
  del(new T.BoxGeometry(0.034, 0.04, 0.1), "#3b2a78", 0, 0, -0.02);
  del(new T.CylinderGeometry(0.014, 0.018, 0.08, 12), "#37f0ff", 0, 0.006, -0.09).rotation.x = Math.PI / 2;
  del(new T.TorusGeometry(0.02, 0.005, 8, 20), "#ffd21f", 0, 0.006, -0.128);
  const bomb = grafik.byggBomb(); bomb.visible = false; rum.add(bomb);
  const sikte = new T.Mesh(new T.BoxGeometry(0.003, 0.003, 1), new T.MeshBasicMaterial({ color: "#37f0ff", transparent: true, opacity: 0.35, depthWrite: false })); rum.add(sikte); sikte.visible = false;
  return { g, bomb, sikte, pos: new T.Vector3(), rikt: new T.Vector3(0, 0, -1), spar: [], grepp: false, nyp: false, knapp: false, kalla: null, aktiv: false };
});
const prick = new T.Mesh(new T.SphereGeometry(0.009, 10, 8), new T.MeshBasicMaterial({ color: "#fff", depthTest: false })); prick.renderOrder = 25; prick.visible = false; rum.add(prick);

// ---------- Läge ----------
let spel = null, val = null, sort = "start";   // start | skarm | xr
let vy = "meny";                               // meny | spel | paus | slut
let session = null, refrum = null, centrera = false, ar = true;
let vytid = 0, ropTid = 0, ajTid = 0, gammaltRekord = 0, slagit = false, nyttRekord = false, slutbonus = 0;
const huvud = new T.Vector3(0, 1.5, 0), fram = new T.Vector3(0, 0, -1), huvudKvat = new T.Quaternion(), rumInv = new T.Quaternion();
const tmp = new T.Vector3(), tmp2 = new T.Vector3(), tmpQ = new T.Quaternion();

function sattVy(v) { vy = v; vytid = 0; meny.nyckel = null; }
const vinkelNu = () => sort === "skarm" ? Math.min(0.9, Math.atan(Math.tan(kamera.fov * Math.PI / 360) * kamera.aspect) * 0.7) : runtom ? Math.PI : 1.25;

function borja(l) {
  val = l; L.vack(); L.spela.klick();
  if (sort === "xr") centrera = true;   // "framför dig" är dit man tittar när rundan börjar
  spel = new Spel({ lage: l.lage, mal: l.mal, vinkel: vinkelNu() });
  spel.huvud.x = huvud.x; spel.huvud.y = huvud.y; spel.huvud.z = huvud.z;
  if (sort === "skarm") spel.bubbelAvst = 1.3;
  gammaltRekord = rekord(l.id).poang; slagit = false; nyttRekord = false;
  grafik.gnistor.length = 0;
  sattVy("spel");
  rop(l.lage === "overlev" ? `Överlev ${l.mal} vågor!` : gammaltRekord ? `Slå ${tal(gammaltRekord)} poäng!` : "Gör dig redo!", 2);
  if (sort === "skarm") { $("#meny").hidden = true; document.body.className = ""; $("#hud").hidden = false; $("#ruta").hidden = true; }
}
function sparaRekord() {
  const alla = minne.las("rekord", {}), r = rekord(val.id), vunnen = spel.fas === "vunnet";
  nyttRekord = spel.poang > r.poang;
  alla[val.id] = { poang: Math.max(r.poang, spel.poang), vag: Math.max(r.vag, spel.vag), vunnen: r.vunnen || vunnen };
  minne.spara("rekord", alla);
}
function paus() { if (vy === "spel") { sattVy("paus"); L.stridsmusik(0); ruta(); } }
function fortsatt() { if (vy === "paus") { sattVy("spel"); $("#ruta").hidden = true; } }
function tillMeny() {
  // Avbruten runda räknas också för rekordet.
  if (spel && !spel.klart && spel.poang > 0) sparaRekord();
  spel = null; L.stridsmusik(0); sattVy("meny"); ropTid = 0;
  if (sort === "skarm") { $("#hud").hidden = $("#ruta").hidden = true; visaMeny(); }
}
function rop(text, tid = 1.6, farg = "#ffd21f") {
  ropTid = tid;
  ropa.rita(text + farg, (c, w, h) => {
    c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; let px = 104;
    do c.font = `700 ${px--}px Fredoka, sans-serif`; while (c.measureText(text).width > w - 40);
    c.lineWidth = 20; c.strokeStyle = "#16072f"; c.strokeText(text, w / 2, h / 2 + 4); c.fillStyle = farg; c.fillText(text, w / 2, h / 2 + 4);
  });
  $("#rop").textContent = text;
}
function vibb(h, styrka, ms) { try { hander[h]?.kalla?.gamepad?.hapticActuators?.[0]?.pulse(styrka, ms); } catch { /* utan vibration */ } }
const vibbAlla = (s, ms) => { vibb(0, s, ms); vibb(1, s, ms); if (sort === "skarm") navigator.vibrate?.(Math.round(ms * s * 0.4)); };

function hantera() {
  for (const h of spel.hamtaHandelser()) {
    switch (h.typ) {
      case "vag": L.spela.vag(h.boss); rop(h.sista ? "Sista vågen: bossen!" : h.boss ? `Våg ${h.vag}: Boss!` : `Våg ${h.vag}`, 2, h.boss ? "#ff4d79" : "#ffd21f"); break;
      case "vagklar": L.spela.klar(); rop(`Våg klar! +${tal(h.bonus)}`, 2, "#9dff5a"); break;
      case "rev": L.spela.rev(h.pos); break;
      case "skott": L.spela.skott(); vibb(h.hand, 0.25, 25); break;
      case "dronskott": L.spela.dronskott(); break;
      case "traff": L.spela.traff(h.fiende); grafik.gnistra(h.fiende, "#ffffff", 4, 0.8, 0.3); break;
      case "dod": {
        const f = h.fiende, stor = f.typ === "boss" || f.typ === "klump";
        L.spela[stor ? "small" : "dod"](f); grafik.gnistra(f, grafik.farg(f.typ), stor ? 70 : 22, stor ? 2.5 : 1.4); grafik.gnistra(f, "#fff3a0", 8, 1);
        if (h.faktor > 1 && spel.kombo % 4 === 0) rop(`Kombo x${h.faktor}!`, 1, "#37f0ff");
        if (f.typ === "boss") { grafik.smallBoll(f, 1.2); vibbAlla(1, 400); }
        break;
      }
      case "krock": grafik.gnistra(h.fiende, grafik.farg(h.fiende.typ), 20, 1); break;
      case "small": L.spela.small(h.pos); grafik.smallBoll(h.pos, h.radie); if (h.radie > 0.5) vibbAlla(0.7, 150); break;
      case "kast": L.spela.kast(); break;
      case "tomt": L.spela.tomt(); rop("Inga bomber än", 0.9, "#c78bff"); break;
      case "fskott": L.spela.fskott(h.pos); break;
      case "klotbort": L.spela.klotbort(h.pos); grafik.gnistra(h.pos, "#ff3fa0", 10, 0.8, 0.4); break;
      case "hopp": L.spela.hopp(h.pos); grafik.gnistra(h.pos, "#ff5ae0", 12, 0.6, 0.4); break;
      case "bubbla": L.spela.bubbla(); break;
      case "kraft": L.spela.kraft(); rop(KRAFTER[h.sort].namn + "!", 1.4, KRAFTER[h.sort].farg); grafik.gnistra(h.pos, KRAFTER[h.sort].farg, 30, 1); vibbAlla(0.5, 90); break;
      case "aj": L.spela.aj(); ajTid = 0.6; vibbAlla(1, 250); break;
      case "skoldtraff": L.spela.skoldtraff(); rop("Skölden tog smällen", 1, "#6a8bff"); vibbAlla(0.6, 120); break;
      case "slut":
        slutbonus = h.bonus || 0; sparaRekord(); L.stridsmusik(0); L.spela[h.vunnet ? "vinst" : "forlust"](); if (nyttRekord && gammaltRekord) L.spela.rekord();
        sattVy("slut"); ropTid = 0; if (sort === "skarm") ruta(); break;
    }
  }
  if (spel && !slagit && gammaltRekord && spel.poang > gammaltRekord && !spel.klart) { slagit = true; L.spela.rekord(); rop("Nytt rekord!", 2, "#9dff5a"); }
}

// ---------- Menyer i headsetet ----------
let knappar = [], pekad = null, panelVinkel = null, hudVinkel = null;
const typsnitt = (c, v, px) => { c.font = `${v} ${px}px Fredoka, sans-serif`; };
function platta(c, x, y, w, h, r, farg) { c.fillStyle = farg; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
function text(c, t, x, y, px, farg = "#fff", v = 600, maxb = 900, just = "center") {
  c.textAlign = just; c.textBaseline = "middle"; c.fillStyle = farg; typsnitt(c, v, px);
  while (c.measureText(t).width > maxb && px > 14) typsnitt(c, v, --px);
  c.fillText(t, x, y);
}
function knappLista() {
  if (vy === "meny") return [
    ...LAGEN.map((l, i) => ({ id: l.id, x: 48, y: 150 + i * 132, w: 928, h: 118, titel: l.namn, under: l.text, hoger: rekordtext(l.id), farg: "#37f0ff", gor: () => borja(l) })),
    { id: "runtom", x: 48, y: 690, w: 620, h: 96, titel: runtom ? "Fiender: runt om dig" : "Fiender: framför dig", under: "Tryck för att byta", farg: "#c78bff", gor: () => { runtom = !runtom; minne.spara("runtom", runtom); } },
    { id: "ut", x: 692, y: 690, w: 284, h: 96, titel: "Avsluta", farg: "#ff8aa8", gor: () => session?.end() },
  ];
  const rad = (id, y, titel, farg, gor) => ({ id, x: 162, y, w: 700, h: 120, titel, farg, gor });
  if (vy === "paus") return [rad("fortsatt", 330, "Fortsätt", "#9dff5a", fortsatt), rad("meny", 500, "Till menyn", "#c78bff", tillMeny)];
  if (vy === "slut" && vytid > 1.2) return [rad("igen", 570, "Spela igen", "#ffd21f", () => borja(val)), rad("meny", 720, "Till menyn", "#c78bff", tillMeny)];
  return [];
}
function ritaMeny() {
  meny.mesh.visible = vy !== "spel" && !(vy === "slut" && vytid < 0.8);
  if (!meny.mesh.visible) return;
  knappar = knappLista();
  meny.rita([vy, pekad, runtom, knappar.length, ...LAGEN.map(l => rekordtext(l.id))].join(), (c, w, h) => {
    platta(c, 4, 4, w - 8, h - 8, 60, "rgba(25,10,55,.95)");
    if (vy === "meny") { text(c, "Rymdrevan", w / 2, 82, 96, "#fff", 700);
      text(c, "Avtryckare: skjut    Grepp + kasta: bomb    Rör bubblor: kraft", w / 2, 840, 34, "#b9f8ff", 500, 940); }
    else if (vy === "paus") { text(c, "Paus", w / 2, 150, 110, "#fff", 700); text(c, `${tal(spel.poang)} poäng · våg ${spel.vag}`, w / 2, 252, 46); }
    else if (spel) {
      text(c, spel.fas === "vunnet" ? "Du överlevde!" : "Revan tog dig", w / 2, 90, 84, spel.fas === "vunnet" ? "#9dff5a" : "#ff8aa8", 700);
      text(c, tal(spel.poang), w / 2, 245, 170, "#fff", 700);
      text(c, nyttRekord ? "Nytt rekord!" : `Rekord ${tal(rekord(val.id).poang)}`, w / 2, 380, 62, nyttRekord ? "#ffd21f" : "#d9d0f0", 700);
      text(c, `Våg ${spel.vag} · ${spel.traffade} fiender besegrade`, w / 2, 465, 42, "#b9f8ff", 500);
      if (slutbonus) text(c, `varav bonus ${tal(slutbonus)}`, w / 2, 520, 32, "#b9f8ff", 500);
    }
    for (const k of knappar) {
      const pa = pekad === k.id;
      platta(c, k.x, k.y, k.w, k.h, 36, k.farg);
      if (pa) { c.strokeStyle = "#fff"; c.lineWidth = 12; c.beginPath(); c.roundRect(k.x, k.y, k.w, k.h, 36); c.stroke(); }
      if (k.hoger !== undefined) {
        text(c, k.titel, k.x + 30, k.y + 42, 50, "#120428", 700, 560, "left");
        text(c, k.under, k.x + 30, k.y + 88, 30, "#120428", 500, 520, "left");
        text(c, "Rekord", k.x + k.w - 30, k.y + 36, 26, "#120428", 500, 300, "right");
        text(c, k.hoger, k.x + k.w - 30, k.y + 78, 36, "#120428", 700, 330, "right");
      } else if (k.under) { text(c, k.titel, k.x + k.w / 2, k.y + 36, 40, "#120428", 700, k.w - 30); text(c, k.under, k.x + k.w / 2, k.y + 74, 26, "#120428", 500, k.w - 30); }
      else text(c, k.titel, k.x + k.w / 2, k.y + k.h / 2 + 2, 48, "#120428", 700, k.w - 30);
    }
  });
}
// Var på menyn pekar strålen?
function traffaMeny(h) {
  if (!meny.mesh.visible || !h.aktiv) return null;
  const m = meny.mesh; m.updateMatrixWorld();
  const o = m.worldToLocal(rum.localToWorld(tmp.copy(h.pos)));
  const p = m.worldToLocal(rum.localToWorld(tmp2.copy(h.pos).add(h.rikt)));
  const dz = p.z - o.z; if (Math.abs(dz) < 1e-5) return null;
  const t = -o.z / dz; if (t < 0) return null;
  const x = o.x + (p.x - o.x) * t, y = o.y + (p.y - o.y) * t;
  if (Math.abs(x) > meny.b / 2 || Math.abs(y) > meny.h / 2) return null;
  const px = (x / meny.b + 0.5) * meny.c.width, py = (0.5 - y / meny.h) * meny.c.height;
  return { t, knapp: knappar.find(k => px >= k.x && px <= k.x + k.w && py >= k.y && py <= k.y + k.h) || null };
}
function ritaHud() {
  hud.mesh.visible = !!spel && (vy === "spel");
  if (!hud.mesh.visible) return;
  const aktiva = Object.entries(spel.aktiva).filter(([, t]) => t > 0).map(([k, t]) => [k, Math.ceil(t)]);
  const vagtext = (spel.lage === "overlev" ? `Våg ${Math.max(1, spel.vag)} av ${spel.mal}` : `Våg ${Math.max(1, spel.vag)}`);
  hud.rita([spel.liv, spel.skold, spel.poang, spel.bomber, vagtext, aktiva.join(), gammaltRekord].join(), (c, w) => {
    platta(c, 4, 4, w - 8, 136, 40, "rgba(20,8,45,.82)");
    for (let i = 0; i < LIV_MAX; i++) { c.fillStyle = i < spel.liv ? "#ff4d79" : "rgba(255,255,255,.18)"; hjarta(c, 52 + i * 52, 52, 22); }
    if (spel.skold) text(c, "Sköld " + spel.skold, 40, 108, 36, "#9db2ff", 700, 200, "left");
    text(c, "Bomber " + spel.bomber, spel.skold ? 210 : 40, 108, 36, "#c78bff", 700, 200, "left");
    text(c, tal(spel.poang), w - 36, 56, 66, "#fff", 700, 400, "right");
    text(c, vagtext + (gammaltRekord ? ` · rekord ${tal(Math.max(gammaltRekord, spel.poang))}` : ""), w - 36, 110, 34, "#b9f8ff", 600, 390, "right");
    aktiva.forEach(([k, t], i) => { const K = KRAFTER[k], x = 16 + i * 150; platta(c, x, 150, 142, 66, 30, "rgba(20,8,45,.85)"); platta(c, x + 6, 156, 54, 54, 27, K.farg); text(c, K.namn[0], x + 33, 184, 36, "#120428", 700); text(c, t + " s", x + 100, 185, 34, "#fff", 700); });
  });
}
function foljVinkel(nu, mal, dt, dod) {
  if (nu === null) return mal;
  const d = Math.atan2(Math.sin(mal - nu), Math.cos(mal - nu));
  return Math.abs(d) > dod ? nu + (d - Math.sign(d) * dod * 0.8) * Math.min(1, dt * 4) : nu;
}
function placera(dt) {
  const v = Math.atan2(-fram.x, -fram.z);
  const vid = (m, vinkel, a, y, lut) => { m.position.set(huvud.x - Math.sin(vinkel) * a, y, huvud.z - Math.cos(vinkel) * a); m.rotation.set(lut, vinkel, 0, "YXZ"); };
  panelVinkel = foljVinkel(panelVinkel, v, dt, 0.5);
  vid(meny.mesh, panelVinkel, 1.35, Math.max(0.8, huvud.y - 0.08), 0);
  hudVinkel = foljVinkel(hudVinkel, v, dt, 0.35);
  vid(hud.mesh, hudVinkel, 1.15, Math.max(0.35, huvud.y - 0.62), -0.48);
  vid(ropa.mesh, hudVinkel, 1.7, huvud.y + 0.3, 0);
  // Pilar som visar att något kommer utanför synfältet.
  let v_ = false, h_ = false;
  if (spel && vy === "spel") for (const f of [...spel.fiender, ...spel.klot]) {
    tmp.set(f.x - huvud.x, f.y - huvud.y, f.z - huvud.z).applyQuaternion(tmpQ.copy(huvudKvat).invert()).normalize();
    if (tmp.z > -0.6) { if (tmp.x < 0) v_ = true; else h_ = true; }
  }
  pilar.forEach((p, i) => {
    p.mesh.visible = (i ? h_ : v_) && Math.sin(vytid * 9) > -0.6;
    p.mesh.position.set(i ? 0.27 : -0.27, -0.02, -0.65).applyQuaternion(huvudKvat).add(huvud); p.mesh.quaternion.copy(huvudKvat);
  });
  ont.visible = ajTid > 0; ont.position.copy(huvud); ont.material.uniforms.uA.value = ajTid * 1.3; ont.material.uniforms.uFram.value.copy(fram);
}

// ---------- Headset ----------
function tryck(e) {
  const h = hander.find(h => h.kalla === e.inputSource); if (!h) return;
  L.vack();
  if (e.inputSource.hand) h.nyp = true;
  if (vy !== "spel") { const t = traffaMeny(h); if (t?.knapp) { h.nyp = false; h.spar.length = 0; L.spela.klick(); t.knapp.gor(); vibb(hander.indexOf(h), 0.5, 40); } }
}
function slapp(e) { const h = hander.find(h => h.kalla === e.inputSource); if (h) h.nyp = false; }

async function startaXR() {
  L.vack(); $("#tips").textContent = "";
  let s;
  try { s = await navigator.xr.requestSession(ar ? "immersive-ar" : "immersive-vr", { optionalFeatures: ["local-floor", "hand-tracking"] }); }
  catch (fel) {
    $("#tips").textContent = fel?.name === "NotAllowedError" || fel?.name === "SecurityError"
      ? "Webbläsaren behöver tillåtelse. Tryck på knappen igen och välj Tillåt."
      : "Det gick inte att starta just nu. Ladda om sidan och försök igen.";
    return;
  }
  session = s; spel = null; sort = "xr";
  let typ = "local-floor";
  try { await s.requestReferenceSpace("local-floor"); } catch { typ = "local"; }
  ritare.xr.setReferenceSpaceType(typ);
  await ritare.xr.setSession(s);
  ritare.xr.setFoveation?.(0.6);
  refrum = ritare.xr.getReferenceSpace();
  refrum.addEventListener?.("reset", () => { centrera = true; });
  session.golv = typ === "local" ? -1.5 : 0;
  golv.visible = !ar; scen.background = ar ? null : new T.Color("#160b33");
  document.body.className = ""; $("#hud").hidden = $("#ruta").hidden = true;
  centrera = true; sattVy("meny");
  s.addEventListener("selectstart", tryck); s.addEventListener("selectend", slapp);
  s.addEventListener("visibilitychange", () => { if (s.visibilityState !== "visible") paus(); });
  s.addEventListener("end", () => {
    if (spel && !spel.klart && spel.poang > 0) sparaRekord();
    session = null; spel = null; L.stridsmusik(0);
    for (const h of hander) { h.g.visible = h.bomb.visible = h.sikte.visible = false; h.aktiv = false; h.kalla = null; h.nyp = h.grepp = false; }
    for (const m of [meny.mesh, hud.mesh, ropa.mesh, prick, ont, ...pilar.map(p => p.mesh)]) m.visible = false;
    visaStart();
  });
}

function lasHeadset(ram) {
  const pose = ram.getViewerPose(refrum); if (!pose) return false;
  const p = pose.transform.position, q = pose.transform.orientation;
  tmp.set(p.x, p.y, p.z); tmpQ.set(q.x, q.y, q.z, q.w);
  if (centrera) {
    // Spelytan läggs runt personen, vänd åt det håll hen tittar.
    tmp2.set(0, 0, -1).applyQuaternion(tmpQ);
    rum.position.set(tmp.x, session.golv, tmp.z); rum.rotation.set(0, Math.atan2(-tmp2.x, -tmp2.z), 0); rum.updateMatrixWorld(true);
    panelVinkel = hudVinkel = null; centrera = false;
  }
  rumInv.copy(rum.quaternion).invert();
  huvud.copy(tmp); rum.worldToLocal(huvud);
  huvudKvat.copy(rumInv).multiply(tmpQ); fram.set(0, 0, -1).applyQuaternion(huvudKvat);
  return true;
}
function lasHander(ram) {
  for (const h of hander) h.aktiv = false;
  let i = 0;
  for (const s of session.inputSources) {
    if (s.targetRayMode !== "tracked-pointer") continue;
    const h = hander[s.handedness === "left" ? 0 : s.handedness === "right" ? 1 : i % 2]; i++;
    const rp = ram.getPose(s.targetRaySpace, refrum); if (!rp) continue;
    const a = rp.transform.position, b = rp.transform.orientation;
    h.kalla = s; h.aktiv = true;
    h.pos.set(a.x, a.y, a.z); rum.worldToLocal(h.pos);
    tmpQ.set(b.x, b.y, b.z, b.w).premultiply(rumInv);
    h.rikt.set(0, 0, -1).applyQuaternion(tmpQ);
    h.g.position.copy(h.pos); h.g.quaternion.copy(tmpQ); h.g.visible = !s.hand;
  }
}
function styrSpel(nu) {
  for (let i = 0; i < 2; i++) {
    const h = hander[i], gp = h.kalla?.gamepad, b = n => !!(h.aktiv && gp?.buttons[n]?.pressed);
    const pausknapp = b(4) || b(5);
    if (pausknapp && !h.knapp) vy === "spel" ? paus() : fortsatt();
    h.knapp = pausknapp;
    const eld = b(0) || (h.aktiv && h.nyp), grepp = b(1);
    if (!h.aktiv) { h.g.visible = h.sikte.visible = h.bomb.visible = false; h.grepp = false; continue; }
    h.spar.push({ t: nu, x: h.pos.x, y: h.pos.y, z: h.pos.z });
    while (h.spar.length > 2 && nu - h.spar[0].t > 110) h.spar.shift();
    if (vy !== "spel" || !spel) { h.grepp = grepp; h.bomb.visible = h.sikte.visible = false; continue; }
    // Bomben: håll i greppet, kasta och släpp.
    if (h.grepp && !grepp) {
      const a = h.spar[0], z = h.spar[h.spar.length - 1], dt = Math.max(0.03, (z.t - a.t) / 1000);
      let v = { x: (z.x - a.x) / dt, y: (z.y - a.y) / dt, z: (z.z - a.z) / dt };
      // Släpper man utan att kasta flyger bomben dit man siktar.
      if (Math.hypot(v.x, v.y, v.z) < 0.7) v = { x: h.rikt.x * 2.6, y: h.rikt.y * 2.6 + 0.4, z: h.rikt.z * 2.6 };
      if (spel.kasta(h.pos, v)) vibb(i, 0.7, 60);
    }
    h.grepp = grepp;
    h.bomb.visible = grepp && spel.bomber > 0; h.bomb.position.copy(h.pos).addScaledVector(h.rikt, 0.03);
    if (eld && !grepp) spel.skjut(i, h.pos, h.rikt);
    spel.hand(h.pos);
    h.sikte.visible = !grepp; h.sikte.position.copy(h.pos).addScaledVector(h.rikt, 0.45); h.sikte.scale.z = 0.5;
    h.sikte.lookAt(rum.localToWorld(tmp.copy(h.pos)));
  }
}
function styrMeny() {
  prick.visible = false; pekad = null;
  if (!meny.mesh.visible) return;
  for (const h of [hander[0], hander[1]]) {
    const t = traffaMeny(h); if (!t) continue;
    prick.visible = true; prick.position.copy(h.pos).addScaledVector(h.rikt, t.t);
    h.sikte.visible = true; h.sikte.scale.z = t.t; h.sikte.position.copy(h.pos).addScaledVector(h.rikt, t.t / 2); h.sikte.lookAt(rum.localToWorld(tmp.copy(h.pos)));
    if (t.knapp) pekad = t.knapp.id;
  }
}

// ---------- Spel på skärmen ----------
const pek = { x: 0, y: 0, nere: false };
function visaStart() {
  sort = "start"; vy = "meny"; spel = null; document.body.className = "start"; golv.visible = false; scen.background = null;
  $("#meny").hidden = false; $("#forsta").hidden = false; $("#lagen").hidden = $("#hud").hidden = $("#ruta").hidden = true;
  $("#rekord").innerHTML = LAGEN.map(l => `<dt>${l.namn}</dt><dd>${rekordtext(l.id)}</dd>`).join("");
  rum.position.set(0, 0, 0); rum.quaternion.identity(); passa();
}
function visaMeny() {
  sort = "skarm"; vy = "meny"; document.body.className = "start"; $("#meny").hidden = false; $("#forsta").hidden = true; $("#lagen").hidden = false;
  $("#lagesknappar").innerHTML = "";
  for (const l of LAGEN) {
    const b = document.createElement("button"); b.type = "button";
    b.innerHTML = `${l.namn}<small>${l.text} · rekord ${rekordtext(l.id)}</small>`;
    b.onclick = () => { huvud.set(0, 1.5, 0); golv.visible = true; borja(l); };
    $("#lagesknappar").append(b);
  }
}
function ruta() {
  if (sort !== "skarm") return;
  const slut = vy === "slut", k = $("#ruta");
  k.querySelector("h2").textContent = !slut ? "Paus" : spel.fas === "vunnet" ? "Du överlevde!" : "Revan tog dig";
  k.querySelector("b").textContent = slut ? tal(spel.poang) : "";
  k.querySelector("p").textContent = !slut ? `${tal(spel.poang)} poäng · våg ${spel.vag}` : (nyttRekord ? "Nytt rekord!" : "Rekord " + tal(rekord(val.id).poang)) + ` · våg ${spel.vag}`;
  $("#ja").textContent = slut ? "Spela igen" : "Fortsätt";
  k.hidden = false;
}
const skarmrikt = new T.Vector3();
function skjutSkarm() {
  const t = Math.tan(kamera.fov * Math.PI / 360);
  skarmrikt.set(pek.x * t * kamera.aspect, pek.y * t, -1).normalize().applyQuaternion(kamera.quaternion);
  // Sikta på det som ligger närmast fingret, annars rakt dit man trycker.
  const d = spel.narmastIKon(kamera.position, skarmrikt, 0.12) || skarmrikt;
  const avstand = 2.4;
  const mal = { x: kamera.position.x + d.x * avstand, y: kamera.position.y + d.y * avstand, z: kamera.position.z + d.z * avstand };
  let narmast = null, bast = 0.12;
  for (const f of [...spel.fiender, ...spel.bubblor, ...spel.klot]) {
    const x = f.x - kamera.position.x, y = f.y - kamera.position.y, z = f.z - kamera.position.z, l = Math.hypot(x, y, z);
    const v = Math.acos(Math.min(1, (x * skarmrikt.x + y * skarmrikt.y + z * skarmrikt.z) / l));
    if (v < bast) { bast = v; narmast = f; }
  }
  const p = narmast || mal, fr = { x: 0.08, y: 1.3, z: -0.2 };
  return { fran: fr, rikt: { x: p.x - fr.x, y: p.y - fr.y, z: p.z - fr.z } };
}
const sattPek = e => { pek.x = e.clientX / innerWidth * 2 - 1; pek.y = 1 - e.clientY / innerHeight * 2; };
duk.addEventListener("pointerdown", e => {
  if (sort !== "skarm" || vy !== "spel") return;
  sattPek(e);
  if (e.button === 2) { kastaSkarm(); return; }
  pek.nere = true; duk.setPointerCapture(e.pointerId);
});
duk.addEventListener("pointermove", sattPek);
for (const n of ["pointerup", "pointercancel"]) duk.addEventListener(n, () => { pek.nere = false; });
duk.addEventListener("contextmenu", e => e.preventDefault());
function kastaSkarm() {
  if (!spel || vy !== "spel") return;
  const s = skjutSkarm(), l = Math.hypot(s.rikt.x, s.rikt.y, s.rikt.z);
  spel.kasta(s.fran, { x: s.rikt.x / l * 3, y: s.rikt.y / l * 3 + 0.2, z: s.rikt.z / l * 3 });
}
$("#bomb").addEventListener("pointerdown", e => { e.preventDefault(); kastaSkarm(); });
addEventListener("keydown", e => {
  if (sort !== "skarm") return;
  if (e.code === "Space" || e.code === "KeyB") { e.preventDefault(); if (!e.repeat) kastaSkarm(); }
  if (e.code === "Escape" || e.code === "KeyP") vy === "spel" ? paus() : fortsatt();
});
document.addEventListener("visibilitychange", () => { if (document.hidden && sort === "skarm") paus(); });
$("#stang").onclick = paus;
$("#ja").onclick = () => { $("#ruta").hidden = true; if (vy === "paus") fortsatt(); else borja(val); };
$("#hem").onclick = tillMeny;
$("#start").onclick = startaXR;
$("#skarm").onclick = () => { L.vack(); visaMeny(); };
$("#tillbaka").onclick = visaStart;

// ---------- Bild för bild ----------
function passa() {
  if (ritare.xr.isPresenting) return;
  ritare.setSize(innerWidth, innerHeight, false); kamera.aspect = innerWidth / innerHeight; kamera.updateProjectionMatrix();
  if (spel && sort === "skarm") spel.vinkel = vinkelNu();
}
addEventListener("resize", passa);

let forra = 0, hudTid = 0;
function bild(ms, ram) {
  let dt = Math.min(0.05, (ms - forra) / 1000 || 0.016); forra = ms;
  const xr = !!session && !!ram && ritare.xr.isPresenting;
  if (session && !xr) return;
  vytid += dt;
  if (xr) {
    if (!lasHeadset(ram)) { ritare.render(scen, kamera); return; }
    lasHander(ram);
    if (session.visibilityState !== "visible") dt = 0;
    if (spel) spel.vinkel = vinkelNu();
    styrSpel(ms);
  } else {
    rum.position.set(0, 0, 0); rum.quaternion.identity();
    huvud.set(0, 1.5, 0); fram.set(0, 0, -1); huvudKvat.identity();
    kamera.position.copy(huvud); kamera.rotation.set(-0.08, 0, 0);
  }
  if (spel) {
    spel.huvud.x = huvud.x; spel.huvud.y = huvud.y; spel.huvud.z = huvud.z;
    if (vy === "spel") {
      if (!xr && pek.nere) { const s = skjutSkarm(); spel.skjut(2, s.fran, s.rikt); }
      spel.steg(dt);
    }
    hantera();
    L.stridsmusik(vy !== "spel" || !spel || spel.fas !== "strid" ? 0 : spel.fiender.some(f => f.typ === "boss") ? 2 : 1);
  }
  if (ajTid > 0) ajTid -= dt;
  if (ropTid > 0) ropTid -= dt;
  ropa.mesh.visible = xr && ropTid > 0 && vy === "spel";
  L.lyssnare(huvud, fram);
  grafik.rita(spel, vy === "spel" ? dt : vy === "slut" ? dt * 0.3 : 0, huvud);
  if (xr) { ritaMeny(); styrMeny(); ritaHud(); placera(dt); }
  else if (spel && sort === "skarm" && (hudTid -= dt) <= 0) {
    hudTid = 0.1;
    $("#liv").textContent = "♥".repeat(spel.liv) + "♡".repeat(LIV_MAX - spel.liv);
    $("#poang").textContent = tal(spel.poang);
    $("#vagtext").textContent = spel.lage === "overlev" ? `Våg ${Math.max(1, spel.vag)} av ${spel.mal}` : `Våg ${Math.max(1, spel.vag)}` + (gammaltRekord ? ` · rekord ${tal(gammaltRekord)}` : "");
    $("#krafter").textContent = [spel.skold ? `Sköld ${spel.skold}` : "", ...Object.entries(spel.aktiva).filter(([, t]) => t > 0).map(([k, t]) => `${KRAFTER[k].namn} ${Math.ceil(t)} s`)].filter(Boolean).join("\n");
    $("#bomb b").textContent = spel.bomber;
  }
  if (!xr) { $("#rop").hidden = ropTid <= 0 || vy !== "spel"; document.body.classList.toggle("aj", ajTid > 0); }
  ritare.render(scen, kamera);
}
ritare.setAnimationLoop(bild);

visaStart();
(async () => {
  const b = $("#start"), stod = async t => { try { return await navigator.xr?.isSessionSupported(t); } catch { return false; } };
  if (await stod("immersive-ar")) ar = true;
  else if (await stod("immersive-vr")) ar = false;
  else { b.hidden = true; $("#tips").textContent = "Öppna paltpixel.se/rymdrevan i webbläsaren på Quest 3 för att spela i ditt eget rum."; return; }
  b.disabled = false; b.textContent = "Spela i headsetet";
})();
// För provkörning.
window.rr = { get spel() { return spel; }, get vy() { return vy; }, hander, meny, rum, get knappar() { return knappar; } };
