// Ormrummet: kopplar ihop världen (varld.js), grafiken och headsetet.
import * as T from "./three.min.js";
import { Varld, SKINN } from "./varld.js";
import { Grafik, Skylt } from "./grafik.js";
import * as L from "./ljud.js";

const $ = s => document.querySelector(s);
const minne = {
  las(k, d) { try { return JSON.parse(localStorage.getItem("orm-" + k)) ?? d; } catch { return d; } },
  spara(k, v) { try { localStorage.setItem("orm-" + k, JSON.stringify(v)); } catch { /* privat läge */ } },
};
const RUM = [["Liten", "2 × 2 m", 1, 4], ["Mellan", "3 × 3 m", 1.5, 6], ["Stor", "4 × 4 m", 2, 8]];
const NIVA = [["Snälla", "snall"], ["Vanliga", "vanlig"], ["Elaka", "elak"]];
const val = { skinn: minne.las("skinn", 0), rum: minne.las("rum", 1), niva: minne.las("niva", 1) };
const klam = (v, a, b) => Math.max(a, Math.min(b, v));
const ordning = n => n + (n === 1 || n === 2 ? ":a" : ":e");

// ---------- Scen ----------
const duk = $("#duk");
let ritare;
try { ritare = new T.WebGLRenderer({ canvas: duk, antialias: true, alpha: true, powerPreference: "high-performance" }); }
catch (fel) {
  $("#start").hidden = true; $(".val").hidden = true;
  $("#tips").textContent = "Spelet behöver 3D-grafik, och den är avstängd i den här webbläsaren. Prova en annan webbläsare.";
  throw fel;
}
ritare.setPixelRatio(Math.min(devicePixelRatio, 2));
ritare.xr.enabled = true;
const scen = new T.Scene();
const kamera = new T.PerspectiveCamera(45, 1, 0.05, 60);
const grafik = new Grafik(scen);
const rum = grafik.rum;

const golv = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShaderMaterial({
  uniforms: { uHalv: { value: 1.6 } },
  vertexShader: "varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, 0.0, -position.y, 1.0); }",
  fragmentShader: `varying vec2 vP; uniform float uHalv;
    void main(){ vec2 q = abs(vP); float inne = step(max(q.x, q.y), uHalv + 0.12);
      vec2 g = fract(vP * 2.5) - 0.5; float p = smoothstep(0.075, 0.055, length(g));
      vec3 c = mix(vec3(0.150, 0.560, 0.470), mix(vec3(0.225, 0.690, 0.560), vec3(0.330, 0.800, 0.670), p), inne);
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }` }));
golv.frustumCulled = false; golv.position.y = -0.002; scen.add(golv);

// Rymd: syns bara i headset som saknar kamera mot rummet.
const rymd = new T.Group(); rymd.visible = false; scen.add(rymd);
{
  const p = [], f = [], g = new T.BufferGeometry();
  for (let i = 0; i < 900; i++) {
    const a = Math.random() * 6.28, b = Math.acos(Math.random() * 1.6 - 0.6), r = 24;
    p.push(Math.sin(b) * Math.cos(a) * r, Math.cos(b) * r, Math.sin(b) * Math.sin(a) * r);
    const l = 0.3 + Math.random() * 0.7; f.push(l, l, l);
  }
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("color", new T.Float32BufferAttribute(f, 3));
  const m = new T.ShaderMaterial({ vertexShader: "attribute vec3 color; varying vec3 vC; void main(){ vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = 3.0; }",
    fragmentShader: "varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.0); }" });
  rymd.add(new T.Points(g, m));
}

// Skyltar i rummet
const panel = new Skylt(1024, 720, 0.82); panel.mesh.visible = false; rum.add(panel.mesh);
const tavla = new Skylt(512, 384, 0.44); tavla.mesh.visible = false; tavla.mesh.material.depthTest = true; tavla.mesh.renderOrder = 7; rum.add(tavla.mesh);
const matare = new Skylt(256, 96, 0.12, true); matare.mesh.visible = false; matare.mesh.renderOrder = 11; rum.add(matare.mesh);

// ---------- Läge ----------
let lage = "start";            // start | vantar | rakna | spel | dog
let sort = "meny";             // meny | skarm | rum | mobil | vr
let varld, jag = null, tidILage = 0, tidskala = 1, resultat = null, ledde = false;
let session = null, refrum = null, centrera = false;
const oga = new T.Vector3(0, 1.4, 0), fram = new T.Vector3(0, 0, -1), hand = new T.Vector3(0, 1.1, -0.4);
let ogaKvat = new T.Quaternion(), harHand = false, styrhand = null, kalla = null, turbo = false, knapp = "avtryckare";
const tmp = new T.Vector3(), tmp2 = new T.Vector3(), tmpQ = new T.Quaternion();

function sattLage(l) { lage = l; tidILage = 0; }
const rekordnyckel = () => "rekord-" + (sort === "skarm" ? "skarm" : "rum") + "-" + NIVA[val.niva][1];

function nyVarld(o) { grafik.rensa(); varld = new Varld(o); jag = null; grafik.sattYta(varld); golv.material.uniforms.uHalv.value = varld.halv; }
function menyVarld() {
  sort = "meny"; tidskala = 1; styrhand = null;
  nyVarld({ halv: 1.7, yMin: 0.12, yMax: 0.75, botar: 8, niva: "vanlig" });
  for (let i = 0; i < 500; i++) varld.steg(1 / 60);
  varld.hamtaHandelser();
  rum.position.set(0, 0, 0); rum.quaternion.identity();
  panel.mesh.visible = tavla.mesh.visible = matare.mesh.visible = false;
  golv.visible = true; rymd.visible = false; grafik.ram.visible = grafik.vagg.visible = false;
  document.body.className = "start"; $("#hud").hidden = $("#slut").hidden = true;
  sattLage("start"); passaFonster();
}

// ---------- Rundan ----------
function borjaRunda() {
  jag = varld.laggTillSpelare("jag", "Du", val.skinn);
  if (sort === "skarm") varld.starta(jag, 0, varld.yMin, 0, 0, 0, -1);
  else { tmp.set(hand.x - oga.x, 0, hand.z - oga.z); if (tmp.length() < 0.05) tmp.copy(fram); varld.starta(jag, hand.x, hand.y, hand.z, tmp.x, 0, tmp.z); }
  jag.troffar = 0; ledde = false; tidskala = 1; resultat = null; turbo = false; tryckta.clear();
  L.kor(); vibb(0.7, 120); sattLage("spel");
}
function slut(h) {
  const nyckel = rekordnyckel(), gammalt = minne.las(nyckel, 0), nytt = h.poang > gammalt;
  if (nytt) minne.spara(nyckel, h.poang);
  resultat = { poang: h.poang, av: h.av ? h.av.namn : null, rekord: Math.max(gammalt, h.poang), nytt: nytt && gammalt > 0, troffar: jag.troffar };
  tidskala = 0.22; L.dog(); L.sus(false); if (resultat.nytt) L.nyttRekord(); vibb(1, 350); sattLage("dog");
}
function vibb(styrka, ms) {
  try { kalla?.gamepad?.hapticActuators?.[0]?.pulse(styrka, ms); } catch { /* handkontroll utan vibration */ }
  if (sort === "skarm" || sort === "mobil") navigator.vibrate?.(Math.min(60, ms * styrka * 0.4));
}

function hantera() {
  for (const h of varld.hamtaHandelser()) {
    if (lage === "start") { if (h.typ === "dod") grafik.sprengOrm(h.orm); continue; }
    if (h.typ === "at" && h.orm === jag) {
      L.at(h.kula.guld); vibb(h.kula.guld ? 0.8 : 0.18, h.kula.guld ? 120 : 18);
      if (h.kula.guld) { grafik.ropa("+15", jag.x, jag.y + 0.16, jag.z); grafik.spreng(jag.x, jag.y, jag.z, [1, 0.7, 0.1], 24, 0.7); }
    } else if (h.typ === "dod") {
      grafik.sprengOrm(h.orm);
      if (h.orm === jag) slut(h);
      else {
        L.pang(h.orm);
        if (h.av === jag && lage === "spel") { L.fangad(); vibb(1, 180); grafik.ropa(h.orm.namn + " krockade!", h.orm.x, h.orm.y + 0.14, h.orm.z, "#ffffff"); }
      }
    }
  }
}

// ---------- Skyltarnas innehåll ----------
const BLACK = "#10292b", PAPPER = "#f4fffb", KORALL = "#ff5a4d";
function typ(c, vikt, px) { c.font = `${vikt} ${px}px Fredoka, sans-serif`; }
function platta(c, w, h) { c.fillStyle = PAPPER; c.beginPath(); c.roundRect(8, 8, w - 16, h - 16, 64); c.fill(); }
function uppmaning(c, w, y, text) {
  c.fillStyle = KORALL; c.beginPath(); c.roundRect(70, y, w - 140, 116, 58); c.fill();
  c.fillStyle = "#2b0703"; c.textAlign = "center"; let px = 48; typ(c, 700, px);
  while (c.measureText(text).width > w - 200) typ(c, 700, --px);
  c.fillText(text, w / 2, y + 60);
}
const TRYCK = { avtryckare: "Tryck på avtryckaren", hand: "Nyp ihop tummen och pekfingret", skarm: "Tryck på skärmen" };
function ritaPanel() {
  panel.mesh.visible = lage === "vantar" || lage === "rakna" || (lage === "dog" && tidILage > 1.1);
  if (!panel.mesh.visible) return;
  if (lage === "vantar") panel.rita("v" + knapp, (c, w, h) => {
    platta(c, w, h); c.textBaseline = "middle"; c.textAlign = "center"; c.fillStyle = BLACK;
    typ(c, 700, 104); c.fillText("Ormrummet", w / 2, 110);
    const rader = [[knapp === "skarm" ? "Ormen följer mobilen" : "Ormen följer din hand", "#2f7bff"],
      [{ avtryckare: "Håll in avtryckaren för turbo", hand: "Fortsätt nypa för turbo", skarm: "Håll fingret på skärmen för turbo" }[knapp], "#ffc81f"],
      ["Nudda inte de andra ormarna", KORALL]];
    c.textAlign = "left";
    rader.forEach(([t, f], i) => { const y = 238 + i * 96; c.fillStyle = f; c.beginPath(); c.arc(112, y, 27, 0, 7); c.fill(); c.fillStyle = BLACK; typ(c, 600, 50); c.fillText(t, 166, y + 3); });
    uppmaning(c, w, 552, TRYCK[knapp] + " för att börja");
  });
  else if (lage === "rakna") { const n = Math.max(1, Math.ceil(2.4 - tidILage / 0.8 + 0.6)); panel.rita("r" + n, (c, w, h) => {
    c.textAlign = "center"; c.textBaseline = "middle"; typ(c, 700, 440); c.lineWidth = 34; c.lineJoin = "round"; c.strokeStyle = BLACK; c.fillStyle = PAPPER;
    c.strokeText(n, w / 2, h / 2 + 20); c.fillText(n, w / 2, h / 2 + 20); }); }
  else { const r = resultat; panel.rita("d" + r.poang + knapp + (r.troffar), (c, w, h) => {
    platta(c, w, h); c.textBaseline = "middle"; c.textAlign = "center"; c.fillStyle = BLACK;
    typ(c, 600, 52); c.fillText(r.av ? "Du krockade med " + r.av : "Krock!", w / 2, 92);
    typ(c, 700, 230); c.fillText(r.poang, w / 2, 262);
    typ(c, 700, 54); c.fillStyle = r.nytt ? "#b3210f" : BLACK; c.fillText(r.nytt ? "Nytt rekord!" : "Rekord " + r.rekord, w / 2, 412);
    typ(c, 500, 44); c.fillStyle = BLACK; c.fillText(!r.troffar ? "Tips: lura en orm att krocka med dig" : r.troffar === 1 ? "1 orm krockade med dig" : r.troffar + " ormar krockade med dig", w / 2, 482);
    uppmaning(c, w, 552, TRYCK[knapp] + " för att spela igen");
  }); }
}
let tavlTid = 0;
function ritaTavla(dt) {
  const lista = varld.topplista(), plats = jag ? lista.indexOf(jag) + 1 : 0;
  if (jag && lage === "spel") {
    if (plats === 1 && !ledde && jag.massa > 30) { ledde = true; grafik.ropa("Du leder!", jag.x, jag.y + 0.2, jag.z); L.fangad(); }
    if (plats > 2) ledde = false;
  }
  if ((tavlTid -= dt) > 0) return; tavlTid = 0.3;
  const topp = lista.slice(0, 5), med = topp.includes(jag);
  if (jag && plats && !med) topp[4] = jag;
  if (sort === "skarm") {
    $("#poang b").textContent = jag ? Math.round(jag.massa) : ""; $("#poang span").textContent = plats ? ordning(plats) + " av " + lista.length : "";
    $("#lista").innerHTML = topp.map(o => `<li class="${o === jag ? "jag" : ""}">${o.namn} ${Math.round(o.massa)}</li>`).join("");
    return;
  }
  tavla.rita(topp.map(o => o.namn + Math.round(o.massa)).join(), (c, w, h) => {
    c.fillStyle = "rgba(16,41,43,.86)"; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 40); c.fill(); c.textBaseline = "middle";
    topp.forEach((o, i) => {
      const y = 50 + i * 71; if (o === jag) { c.fillStyle = "rgba(255,255,255,.18)"; c.beginPath(); c.roundRect(18, y - 33, w - 36, 66, 24); c.fill(); }
      c.fillStyle = SKINN[o.skinn].farger[0]; c.beginPath(); c.arc(56, y, 17, 0, 7); c.fill(); c.lineWidth = 3; c.strokeStyle = "rgba(255,255,255,.55)"; c.stroke();
      c.fillStyle = "#fff"; c.textAlign = "left"; typ(c, o === jag ? 700 : 500, 40); c.fillText(o.namn, 90, y + 2);
      c.textAlign = "right"; c.fillText(Math.round(o.massa), w - 40, y + 2);
    });
  });
  if (jag && plats) matare.rita(Math.round(jag.massa) + "-" + plats, (c, w, h) => {
    c.textAlign = "center"; c.textBaseline = "middle"; typ(c, 700, 58); c.lineWidth = 12; c.lineJoin = "round"; c.strokeStyle = BLACK; c.fillStyle = "#fff";
    const t = Math.round(jag.massa) + "  " + ordning(plats); c.strokeText(t, w / 2, h / 2); c.fillText(t, w / 2, h / 2); });
}
let panelVinkel = null;
function placeraSkyltar(dt) {
  const v = Math.atan2(-fram.x, -fram.z);
  if (panelVinkel === null) panelVinkel = v;
  let d = Math.atan2(Math.sin(v - panelVinkel), Math.cos(v - panelVinkel));
  if (Math.abs(d) > 0.45 || placeraSkyltar.ror) { placeraSkyltar.ror = Math.abs(d) > 0.04; panelVinkel += d * Math.min(1, dt * 5); }
  const m = panel.mesh, a = sort === "mobil" ? 1.5 : 1.15;
  m.position.set(oga.x - Math.sin(panelVinkel) * a, oga.y - 0.06, oga.z - Math.cos(panelVinkel) * a); m.rotation.set(0, panelVinkel, 0);
  tavla.mesh.visible = lage === "spel" || (lage === "dog" && tidILage < 1.1);
  const b = Math.min(varld.halv, 1.5);
  tavla.mesh.position.set(0, varld.yMax + 0.42, -b); tavla.mesh.rotation.y = Math.atan2(oga.x, oga.z + b);
  matare.mesh.visible = lage === "spel" && harHand;
  matare.mesh.position.set(hand.x, hand.y + 0.1, hand.z);
}

// ---------- Headset ----------
const tryckta = new Set();
function tryck(e) {
  const s = e.inputSource; tryckta.add(s);
  if (lage === "vantar" || (lage === "dog" && tidILage > 1.4)) {
    styrhand = s.targetRayMode === "screen" ? null : s.handedness; kalla = s;
    L.tick(); sattLage("rakna");
  }
}
function slapp(e) { tryckta.delete(e.inputSource); }

async function startaXR(typ_) {
  L.vackLjud(); $("#tips").textContent = "";
  let s;
  try {
    s = await navigator.xr.requestSession(typ_, { optionalFeatures: ["local-floor", "hand-tracking"] });
  } catch (fel) {
    $("#tips").textContent = fel?.name === "NotAllowedError" || fel?.name === "SecurityError"
      ? "Webbläsaren behöver tillåtelse. Tryck på knappen igen och välj Tillåt."
      : "Det gick inte att starta just nu. Ladda om sidan och försök igen.";
    return;
  }
  session = s;
  let rymdtyp = "local-floor";
  try { await s.requestReferenceSpace("local-floor"); } catch { rymdtyp = "local"; }
  ritare.xr.setReferenceSpaceType(rymdtyp);
  await ritare.xr.setSession(s);
  ritare.xr.setFoveation?.(0.5);
  refrum = ritare.xr.getReferenceSpace();
  refrum.addEventListener?.("reset", () => { centrera = true; });
  const mobil = s.interactionMode === "screen-space" || (!s.interactionMode && !/OculusBrowser|Quest/i.test(navigator.userAgent) && matchMedia("(pointer:coarse)").matches && typ_ === "immersive-ar");
  sort = typ_ === "immersive-vr" ? "vr" : mobil ? "mobil" : "rum";
  knapp = mobil ? "skarm" : "avtryckare";
  const [, , halv, botar] = RUM[val.rum];
  nyVarld({ halv, botar, niva: NIVA[val.niva][1], folj: true });
  startaXR.golv = rymdtyp === "local" ? -1.4 : 0;
  golv.visible = false; rymd.visible = sort === "vr"; grafik.ram.visible = grafik.vagg.visible = true;
  document.body.className = ""; centrera = true; panelVinkel = null; tryckta.clear();
  s.addEventListener("selectstart", tryck); s.addEventListener("selectend", slapp);
  s.addEventListener("squeezestart", e => tryckta.add(e.inputSource)); s.addEventListener("squeezeend", slapp);
  s.addEventListener("end", () => { session = null; refrum = null; kalla = null; L.sus(false); menyVarld(); });
  sattLage("vantar");
}

function lasHeadset(ram) {
  const pose = ram.getViewerPose(refrum); if (!pose) return false;
  const p = pose.transform.position, q = pose.transform.orientation;
  tmp.set(p.x, p.y, p.z); tmpQ.set(q.x, q.y, q.z, q.w);
  if (centrera) {
    // Spelytan läggs runt personen, vriden åt det håll hen tittar.
    tmp2.set(0, 0, -1).applyQuaternion(tmpQ); const v = Math.atan2(-tmp2.x, -tmp2.z);
    rum.position.set(tmp.x, startaXR.golv, tmp.z); rum.rotation.set(0, v, 0); rum.updateMatrixWorld(true);
    panelVinkel = null; centrera = false;
  }
  oga.copy(tmp); rum.worldToLocal(oga);
  ogaKvat.copy(rum.quaternion).invert().multiply(tmpQ); fram.set(0, 0, -1).applyQuaternion(ogaKvat);
  varld.kropp = varld.kropp || { x: 0, y: 0, z: 0 }; varld.kropp.x = oga.x; varld.kropp.y = oga.y; varld.kropp.z = oga.z;

  if (sort === "mobil") {
    hand.copy(oga).addScaledVector(fram, 0.6); harHand = true; turbo = tryckta.size > 0; return true;
  }
  let vald = null;
  for (const s of session.inputSources) {
    if (s.targetRayMode === "screen" || s.targetRayMode === "gaze") continue;
    if (!vald || s.handedness === styrhand || (!styrhand && s.handedness === "right")) vald = s;
  }
  harHand = false;
  if (vald) {
    kalla = vald; knapp = vald.hand ? "hand" : "avtryckare";
    const led = vald.hand && ram.getJointPose ? ram.getJointPose(vald.hand.get("index-finger-tip"), refrum) : null;
    const hp = led || ram.getPose(vald.targetRaySpace, refrum);
    if (hp) {
      const a = hp.transform.position, b = hp.transform.orientation;
      tmp.set(a.x, a.y, a.z);
      if (!led) tmp.add(tmp2.set(0, 0, -0.1).applyQuaternion(tmpQ.set(b.x, b.y, b.z, b.w)));
      hand.copy(tmp); rum.worldToLocal(hand); harHand = true;
    }
    turbo = tryckta.has(vald);
  }
  return true;
}

// ---------- Spel på skärmen ----------
const pek = { x: 0, y: -1, bas: null, id: null };
function startaSkarm() {
  L.vackLjud(); sort = "skarm";
  nyVarld({ halv: 2.6, yMin: 0.06, yMax: 0.09, botar: 8, niva: NIVA[val.niva][1], folj: false });
  for (let i = 0; i < 300; i++) varld.steg(1 / 60); varld.hamtaHandelser();
  golv.visible = true; grafik.ram.visible = true; grafik.vagg.visible = false;
  document.body.className = "spelar"; $("#hud").hidden = false; $("#slut").hidden = true;
  $("#turbo").hidden = !matchMedia("(pointer:coarse)").matches;
  pek.x = 0; pek.y = -1; borjaRunda(); passaFonster();
}
duk.addEventListener("pointerdown", e => {
  if (sort !== "skarm") return;
  if (e.pointerType === "mouse") { turbo = true; return; }
  if (pek.id !== null) return;
  pek.id = e.pointerId; pek.bas = [e.clientX, e.clientY]; const s = $("#styrspak"); s.hidden = false; s.style.left = e.clientX + "px"; s.style.top = e.clientY + "px";
});
addEventListener("pointermove", e => {
  if (sort !== "skarm") return;
  let dx, dy;
  if (e.pointerType === "mouse") { dx = e.clientX - innerWidth / 2; dy = e.clientY - innerHeight * 0.5; }
  else { if (e.pointerId !== pek.id) return; dx = e.clientX - pek.bas[0]; dy = e.clientY - pek.bas[1]; }
  const l = Math.hypot(dx, dy); if (l < 8) return; pek.x = dx / l; pek.y = dy / l;
  const m = Math.min(l, 42); $("#styrspak i").style.transform = `translate(${pek.x * m}px,${pek.y * m}px)`;
});
for (const n of ["pointerup", "pointercancel"]) addEventListener(n, e => {
  if (e.pointerType === "mouse") { turbo = false; return; }
  if (e.pointerId === pek.id) { pek.id = null; $("#styrspak").hidden = true; }
});
const tb = $("#turbo");
tb.addEventListener("pointerdown", e => { e.preventDefault(); turbo = true; tb.classList.add("pa"); });
for (const n of ["pointerup", "pointercancel", "pointerleave"]) tb.addEventListener(n, () => { turbo = false; tb.classList.remove("pa"); });
const piltan = new Set();
addEventListener("keydown", e => { if (sort !== "skarm") return; if (e.code === "Space") { turbo = true; e.preventDefault(); } piltan.add(e.code); });
addEventListener("keyup", e => { if (e.code === "Space") turbo = false; piltan.delete(e.code); });
duk.addEventListener("contextmenu", e => e.preventDefault());

// ---------- Bild för bild ----------
function passaFonster() {
  if (ritare.xr.isPresenting) return;
  ritare.setSize(innerWidth, innerHeight, false); kamera.aspect = innerWidth / innerHeight; kamera.updateProjectionMatrix();
}
addEventListener("resize", passaFonster);

function kameraPaSkarm(t, dt) {
  const smal = Math.max(1, 1.05 / kamera.aspect);
  if (sort === "meny") {
    // Ormarna ska synas bredvid eller ovanför menyn.
    const bred = innerWidth >= 900, a = t * 0.08 + 0.5, r = bred ? 3.6 : 4.4;
    kamera.position.set(Math.sin(a) * r, bred ? 2.3 : 3.1, Math.cos(a) * r); kamera.lookAt(0, 0.35, 0);
    if (bred) kamera.setViewOffset(innerWidth, innerHeight, -innerWidth * 0.21, 0, innerWidth, innerHeight);
    else kamera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.26 + scrollY * 0.5, innerWidth, innerHeight);
  } else {
    if (kamera.view) kamera.clearViewOffset();
    const z = (1.9 + Math.min(1.2, jag ? jag.radie * 12 : 0.4)) * Math.sqrt(smal);
    tmp.set(jag.x, 0, jag.z); if (tidILage < dt * 2 && lage === "spel") kameraPaSkarm.m = tmp.clone();
    const m = kameraPaSkarm.m; m.lerp(tmp, Math.min(1, dt * 7));
    kameraPaSkarm.z = (kameraPaSkarm.z || z) + (z - (kameraPaSkarm.z || z)) * Math.min(1, dt * 2);
    kamera.position.set(m.x, kameraPaSkarm.z, m.z + kameraPaSkarm.z * 0.5); kamera.lookAt(m.x, 0, m.z);
  }
  oga.copy(kamera.position); kamera.getWorldDirection(fram);
}

let forra = 0, rasta = 0;
function bild(ms, ram) {
  let dt = Math.min(0.1, (ms - forra) / 1000 || 0.016); forra = ms;
  const xr = !!session && !!ram && ritare.xr.isPresenting;
  if (session && !xr) return;
  if (xr) {
    if (!lasHeadset(ram)) { ritare.render(scen, kamera); return; }
    if (session.visibilityState !== "visible") dt = 0;    // menyn uppe: pausa
    if (lage === "vantar" || lage === "rakna") {
      // Ormarna håller sig mellan midja och ögon, oavsett om man står eller sitter.
      const h = klam(oga.y, 0.85, 1.9);
      varld.yMin += (h * 0.5 - varld.yMin) * Math.min(1, dt * 3); varld.yMax += (h - varld.yMax) * Math.min(1, dt * 3); grafik.sattYta(varld);
    }
  }
  tidILage += dt;
  if (lage === "rakna") {
    const f = Math.floor((tidILage - dt) / 0.8), n = Math.floor(tidILage / 0.8); if (n !== f && n < 3) L.tick();
    if (tidILage >= 2.4) borjaRunda();
  }
  if (jag && lage === "spel") {
    if (sort === "skarm") {
      const p = k => piltan.has(k) ? 1 : 0, x = p("ArrowRight") + p("KeyD") - p("ArrowLeft") - p("KeyA"), y = p("ArrowDown") + p("KeyS") - p("ArrowUp") - p("KeyW");
      if (x || y) { const l = Math.hypot(x, y); pek.x = x / l; pek.y = y / l; }
      jag.mal.x = jag.x + pek.x; jag.mal.y = varld.yMin; jag.mal.z = jag.z + pek.y;
    } else [jag.mal.x, jag.mal.y, jag.mal.z] = varld.inom(hand.x, hand.y, hand.z, 0.02);
    jag.turbo = turbo; L.sus(turbo && jag.massa > 12);
    if (turbo && jag.massa > 12 && (rasta += dt) > 0.09) { rasta = 0; vibb(0.12, 30); }
  }
  if (lage === "dog") {
    if (tidILage > 0.9) tidskala += (1 - tidskala) * Math.min(1, dt * 4);
    if (sort === "skarm" && tidILage > 1.1 && $("#slut").hidden) {
      const r = resultat, k = $("#slut"); k.querySelector("h2").textContent = r.av ? "Du krockade med " + r.av : "Krock!";
      k.querySelector("b").textContent = r.poang; k.querySelector("p").textContent = r.nytt ? "Nytt rekord!" : "Rekord " + r.rekord; k.hidden = false;
    }
  }
  if (dt > 0) varld.steg(dt * tidskala);
  hantera();
  if (!xr) kameraPaSkarm(ms / 1000, dt);
  else { ritaPanel(); placeraSkyltar(dt); }
  if (lage !== "start") ritaTavla(dt);
  grafik.rita(varld, oga, dt * tidskala, { platt: sort === "skarm", jag, hand: xr && harHand && lage !== "dog" ? hand : null, visaNamn: sort !== "meny" });
  if (sort !== "skarm") L.lyssnare(oga, fram); else L.lyssnare({ x: jag.x, y: 0.6, z: jag.z }, { x: 0, y: 0, z: -1 });
  ritare.render(scen, kamera);
}

// ---------- Startsidan ----------
function knapprad(el, lista, nyckel, fn) {
  el.innerHTML = "";
  lista.forEach((x, i) => {
    const b = document.createElement("button"); b.type = "button"; fn(b, x); b.setAttribute("aria-pressed", val[nyckel] === i);
    b.onclick = () => { val[nyckel] = i; minne.spara(nyckel, i); [...el.children].forEach((c, j) => c.setAttribute("aria-pressed", j === i)); };
    el.append(b);
  });
}
knapprad($("#rum"), RUM, "rum", (b, x) => { b.innerHTML = `${x[0]}<small>${x[1]}</small>`; });
knapprad($("#niva"), NIVA, "niva", (b, x) => { b.textContent = x[0]; });
knapprad($("#skinn"), SKINN, "skinn", (b, x) => {
  b.setAttribute("aria-label", x.namn); b.title = x.namn;
  const f = x.farger, i = document.createElement("i"); i.style.background = `repeating-linear-gradient(90deg, ${f.map((c, k) => `${c} ${k * 9}px ${(k + 1) * 9}px`).join(", ")})`; b.append(i);
});
$("#igen").onclick = () => { $("#slut").hidden = true; startaSkarm(); };
$("#hem").onclick = $("#stang").onclick = () => { L.sus(false); menyVarld(); };
$("#skarm").onclick = startaSkarm;

async function kollaStod() {
  const kan = async t => { try { return !!(await navigator.xr?.isSessionSupported(t)); } catch { return false; } };
  const ar = await kan("immersive-ar"), vr = !ar && await kan("immersive-vr"), b = $("#start");
  const headset = /OculusBrowser|Quest/i.test(navigator.userAgent) || !matchMedia("(pointer:coarse)").matches;
  b.disabled = false;
  if (ar) {
    b.textContent = headset ? "Starta i rummet" : "Spela med kameran"; b.onclick = () => startaXR("immersive-ar"); $("#skarm").hidden = headset;
    if (!headset) $("#tips").textContent = "Bäst i Quest 3: öppna paltpixel.se/orm i headsetets webbläsare. Här kan du provspela med mobilen.";
  } else if (vr) { b.textContent = "Starta i VR"; b.onclick = () => startaXR("immersive-vr"); }
  else {
    b.textContent = "Spela på skärmen"; b.onclick = startaSkarm; $("#ruta-rum").hidden = true;
    $("#tips").textContent = "Vill du ha ormarna i vardagsrummet? Öppna paltpixel.se/orm i webbläsaren i ett Quest 3.";
  }
}

Promise.all([500, 600, 700].map(v => document.fonts.load(v + " 40px Fredoka", "Åäö 123"))).catch(() => {}).then(() => {
  menyVarld(); kollaStod(); ritare.setAnimationLoop(bild);
  if (location.search.includes("test")) window.orm = { get varld() { return varld; }, get jag() { return jag; }, get lage() { return lage; }, hand, oga, ritare, startaXR };
});
navigator.xr?.addEventListener?.("devicechange", kollaStod);
