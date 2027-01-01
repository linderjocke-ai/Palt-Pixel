(() => {
const { kanal, slump, el, esc } = window.Lank;
const NIVAER = [200, 400, 600, 800, 1000];
const app = document.getElementById("app");
const lager = document.getElementById("lager");

/* ---------- Sparat i webbläsaren ---------- */
const las = (k, d) => { try { const v = JSON.parse(localStorage.getItem("geni_" + k)); return v ?? d; } catch (e) { return d; } };
const spara = (k, v) => { try { localStorage.setItem("geni_" + k, JSON.stringify(v)); return true; } catch (e) { alert("Kunde inte spara, webbläsarens lagring är full. Ta bort någon stor bild."); return false; } };
const spelade = new Set(las("spelade", []));
let egnaSpel = las("egna", []);
let egnaFragor = las("extra", []);
let ljud = las("ljud", true);
let parti = las("parti", null);

const fid = q => { let h = 5381; for (const c of q.trim().toLowerCase()) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
const markera = q => { spelade.add(fid(q)); spara("spelade", [...spelade]); };
const blanda = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);

function bank() {
  const b = {};
  for (const [kat, nivaer] of Object.entries(window.GENI_BANK))
    b[kat] = nivaer.map(l => l.map(([q, a]) => ({ q, a })));
  for (const [kat, grupper] of Object.entries(window.GENI_ALDER || {}))
    b[kat] = NIVAER.map((_, i) => ["b", "t", "v"].flatMap(g => grupper[g][i].map(([q, a]) => ({ q, a, alder: g }))));
  for (const f of egnaFragor) {
    b[f.kat] = b[f.kat] || NIVAER.map(() => []);
    b[f.kat][f.niva].push({ q: f.q, a: f.a, egen: true });
  }
  return b;
}

function fardiga() {
  const mix = i => Object.entries(window.GENI_BANK).map(([namn, n]) => ({ namn, fragor: n.map(l => ({ q: l[i][0], a: l[i][1] })) }));
  return [
    { id: "slump", namn: "Slumpat från frågebanken", info: "Nya frågor varje gång", kategorier: Object.keys(bank()).map(namn => ({ namn, fragor: NIVAER.map(() => null) })) },
    { id: "m1", namn: "Nyårsmix 1", info: "Färdigt spel", kategorier: mix(0) },
    { id: "m2", namn: "Nyårsmix 2", info: "Färdigt spel", kategorier: mix(1) }
  ];
}

const ALDER = { b: "Barn", t: "Tonåring", v: "Vuxen" };
const SALLSKAP = [["blandat", "Blandat sällskap", "Frågor för alla åldrar i varje kategori"], ["b", "Barn", "Lite enklare och barnvänligt"], ["t", "Tonåringar", "Populärkultur och skolkunskaper"], ["v", "Vuxna", "Allmänbildning och nostalgi"]];
const passar = (f, grupp) => !grupp || !f.alder || f.alder === grupp;

// Väljer frågor så att redan spelade inte kommer tillbaka så länge det finns ospelade.
function byggPlan(spel, valda, sallskap = "blandat") {
  const b = bank(); let upprepade = 0;
  const kategorier = spel.kategorier.filter(k => valda.includes(k.namn)).map(k => {
    const tagna = new Set(k.fragor.filter(f => f && f.q).map(f => fid(f.q)));
    // I blandat sällskap får varje kategori frågor till alla tre åldersgrupperna
    const mix = blanda(["b", "t", "v", blanda(["b", "t"])[0], blanda(["t", "v"])[0]]);
    return { namn: k.namn, rutor: NIVAER.map((varde, i) => {
      const grupp = sallskap === "blandat" ? mix[i] : sallskap;
      let f = k.fragor[i] && k.fragor[i].q ? k.fragor[i] : null;
      if (!f || spelade.has(fid(f.q))) {
        const pool = (b[k.namn] ? b[k.namn][i] : []).filter(x => passar(x, grupp) && !tagna.has(fid(x.q)));
        const nya = pool.filter(x => !spelade.has(fid(x.q)));
        if (nya.length) f = blanda(nya)[0];
        else { f = f || blanda(pool)[0]; if (f && spelade.has(fid(f.q))) upprepade++; }
      }
      if (f) tagna.add(fid(f.q));
      return f ? { q: f.q, a: f.a, qm: f.qm, am: f.am, varde, spelad: false } : { varde, spelad: true };
    }) };
  });
  return { kategorier, upprepade };
}

/* ---------- Ljud ---------- */
let ac = null;
function ton(f, d = .14, typ = "triangle", styrka = .12, vanta = 0) {
  if (!ljud) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === "suspended") ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + vanta;
    o.type = typ; o.frequency.value = f; g.gain.setValueAtTime(styrka, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d);
  } catch (e) {}
}
const sfx = {
  ratt: () => [523, 659, 784].forEach((f, i) => ton(f, .22, "triangle", .13, i * .09)),
  fel: () => { ton(180, .25, "sawtooth", .1); ton(135, .35, "sawtooth", .1, .18); },
  buzz: () => { ton(330, .3, "square", .09); ton(440, .35, "square", .09, .08); }
};

/* ---------- Musik: i menyer, lobby och vid vinnaren. Tyst under spelomgången. ---------- */
const musik = new Audio("/geni-eller-gissning/musik.mp3");
musik.loop = true; musik.preload = "auto";
const VOLYM = .6;
let toning = null;
function musikLage() {
  const ska = ljud && (!!document.querySelector(".vinst") || !document.querySelector(".spel"));
  clearInterval(toning);
  if (ska) { musik.volume = VOLYM; if (musik.paused) musik.play().catch(tipsaOmMusik); }
  else if (!musik.paused) toning = setInterval(() => {
    if (musik.volume > .08) musik.volume -= .08; else { musik.pause(); clearInterval(toning); }
  }, 60);
}
function tipsaOmMusik(fel) {
  if (fel?.name !== "NotAllowedError" || document.querySelector(".musiktips")) return;
  document.body.appendChild(el(`<div class="musiktips">♪ Tryck var som helst för att starta musiken</div>`));
}
musik.addEventListener("playing", () => document.querySelector(".musiktips")?.remove());
// Webbläsare släpper fram ljud först efter ett tryck eller en tangent
["pointerdown", "keydown"].forEach(h => addEventListener(h, () => { if (musik.paused) setTimeout(musikLage, 0); }));

function ljudknapp() {
  const b = el(`<button class="ljudknapp" aria-label="Ljud på eller av">${ikon(ljud ? "ljud" : "tyst")}</button>`);
  b.onclick = () => { ljud = !ljud; spara("ljud", ljud); b.innerHTML = ikon(ljud ? "ljud" : "tyst"); musikLage(); };
  return b;
}
/* ---------- Helskärm ---------- */
// Vissa tv- och surfplattewebbläsare har bara de äldre webkit-namnen
const HEL = document.documentElement;
const kanHel = !!(HEL.requestFullscreen || HEL.webkitRequestFullscreen);
const arHel = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function vaxlaHel() {
  const f = arHel() ? (document.exitFullscreen || document.webkitExitFullscreen).bind(document)
    : (HEL.requestFullscreen || HEL.webkitRequestFullscreen).bind(HEL);
  Promise.resolve(f()).catch(() => {});
}
function helknapp() {
  if (!kanHel) return "";
  const b = el(`<button class="rund helknapp"></button>`);
  b.onclick = vaxlaHel; ritaHel(b);
  return b;
}
function ritaHel(b) {
  const t = arHel() ? "Lämna helskärm" : "Helskärm";
  b.innerHTML = ikon(arHel() ? "minska" : "helskarm"); b.title = t; b.setAttribute("aria-label", t);
}
["fullscreenchange", "webkitfullscreenchange"].forEach(h => document.addEventListener(h, () => document.querySelectorAll(".helknapp").forEach(ritaHel)));

const IKONER = {
  helskarm: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  minska: '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/>',
  spela: '<path d="M8 5v14l11-7z" fill="currentColor"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  bok: '<path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2zM4 20a2 2 0 0 0 2 1h13"/>',
  pil: '<path d="M9 6l6 6-6 6"/>',
  tillbaka: '<path d="M15 6l-6 6 6 6"/>',
  ljud: '<path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
  tyst: '<path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/>',
  stjarna: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  slump: '<path d="M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3"/>'
};
function ikon(n) { return `<svg class="ikon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKONER[n]}</svg>`; }
const LOGGA = `<div class="logga"><div class="marke">?</div><h1>Geni <em>eller</em> gissning?</h1></div>`;

/* ---------- Konfetti och fyrverkerier ---------- */
let festRam = null, festTimer = null;
function fest(langvarig) {
  stoppaFest();
  const c = document.getElementById("fest"), x = c.getContext("2d");
  const farger = ["#7c5cff", "#00d4ff", "#ffc93c", "#22c55e", "#f472b6", "#fff"], val = () => farger[Math.random() * farger.length | 0];
  c.width = innerWidth; c.height = innerHeight;
  const bitar = Array.from({ length: langvarig ? 180 : 90 }, () => ({ x: Math.random() * c.width, y: -Math.random() * c.height * (langvarig ? 1 : .4), w: 6 + Math.random() * 8, f: val(), vx: -1.5 + Math.random() * 3, vy: (langvarig ? 2 : 4) + Math.random() * 4, r: Math.random() * 6, vr: -.2 + Math.random() * .4 }));
  let gnistor = [], ruta = 0;
  const small = () => { const px = c.width * (.1 + Math.random() * .8), py = c.height * (.1 + Math.random() * .4), f = val(); for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283, v = 2 + Math.random() * 4; gnistor.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, liv: 1, f }); } };
  if (langvarig) { small(); festTimer = setInterval(small, 700); }
  (function rita() {
    x.clearRect(0, 0, c.width, c.height);
    bitar.forEach(p => { p.x += p.vx; p.y += p.vy; p.r += p.vr; if (langvarig && p.y > c.height + 20) p.y = -20; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.f; x.fillRect(-p.w / 2, -p.w / 2, p.w, p.w * 1.4); x.restore(); });
    gnistor.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .05; p.liv -= .014; x.globalAlpha = Math.max(p.liv, 0); x.fillStyle = p.f; x.beginPath(); x.arc(p.x, p.y, 3, 0, 6.3); x.fill(); });
    x.globalAlpha = 1; gnistor = gnistor.filter(p => p.liv > 0);
    if (!langvarig && ++ruta > 140) return x.clearRect(0, 0, c.width, c.height);
    festRam = requestAnimationFrame(rita);
  })();
}
function stoppaFest() {
  clearInterval(festTimer); cancelAnimationFrame(festRam);
  const c = document.getElementById("fest"); c.getContext("2d").clearRect(0, 0, c.width, c.height);
}

/* ---------- Telefonkoppling ---------- */
let lankSpelare = null, lankLedare = null;
function starta_lankar() {
  if (!parti.kod) parti.kod = slump(5);
  if (!parti.hemlig) parti.hemlig = slump(10);
  if (!lankSpelare) lankSpelare = kanal(parti.kod, franSpelare, sand);
  if (!lankLedare) lankLedare = kanal(parti.kod + "-" + parti.hemlig, franLedare, sand);
}
function stang_lankar() { lankSpelare?.stang(); lankLedare?.stang(); lankSpelare = lankLedare = null; }

function sand() {
  if (!parti) return;
  const lag = parti.lag.map(({ id, pid, namn, poang }) => ({ id, pid, namn, poang }));
  const f = parti.fraga, bas = { lag, svarssatt: parti.svarssatt, fas: parti.fas, tur: parti.lag[parti.tur]?.id };
  lankSpelare?.skicka({ ...bas, typ: "lage", fraga: f ? { varde: f.varde, kat: f.kat, forst: f.forst, fel: f.fel, klar: !!f.vann, visad: f.visad } : null });
  lankLedare?.skicka({ ...bas, typ: "lage", ledare: parti.ledare, fraga: f,
    plan: parti.kategorier.map(k => ({ namn: k.namn, rutor: k.rutor.map(r => ({ varde: r.varde, spelad: r.spelad })) })) });
}
setInterval(sand, 2500);

function franSpelare(m) {
  if (!parti || parti.svarssatt !== "buzzer" || !m.pid) return;
  let l = parti.lag.find(x => x.pid === m.pid);
  if (m.typ === "hej") {
    const namn = String(m.namn || "").trim().slice(0, 24);
    if (!namn) return;
    if (!l) {
      // Samma namn som ett förberett lag utan telefon kopplas till det laget
      l = parti.lag.find(x => !x.pid && x.namn.toLowerCase() === namn.toLowerCase());
      if (l) l.pid = m.pid;
      else if (parti.lag.length < 12) { parti.lag.push({ id: slump(6), pid: m.pid, namn, poang: 0 }); ton(660, .15); }
      andrat();
    } else sand();
  }
  if (m.typ === "buzz" && l && parti.fas === "spel") {
    const f = parti.fraga;
    if (f && !f.forst && !f.vann && !f.visad && !f.fel.includes(l.id)) { f.forst = l.id; sfx.buzz(); andrat(); }
  }
}
function franLedare(m) {
  if (!parti || !m.hid) return;
  if (!parti.ledare) { parti.ledare = m.hid; document.querySelectorAll(".dialog:not(.vinst)").forEach(d => d.remove()); andrat(); }
  if (parti.ledare !== m.hid) return sand();
  if (m.typ === "hej") return sand();
  if (m.typ === "oppna") oppna(m.k, m.r);
  if (parti.fraga && m.qid === parti.fraga.qid) {
    if (m.typ === "visa") visaSvar();
    if (m.typ === "ratt") dom(m.lag, true);
    if (m.typ === "fel") dom(m.lag, false);
    if (m.typ === "stang") stangFraga();
    if (m.typ === "paus") { parti.fraga.paus = !parti.fraga.paus; andrat(); }
  }
  if (m.typ === "vinnare") vinnare();
}

const adress = (sida, h) => location.origin + "/geni-eller-gissning/" + sida + "/#" + h;
function qrSvg(url) { const q = qrcode(0, "M"); q.addData(url); q.make(); return q.createSvgTag({ scalable: true, margin: 0 }); }

/* ---------- Dialog ---------- */
function dialog(innehall) {
  const d = el(`<div class="skarm dialog" style="z-index:130"><div class="ruta mitt" style="max-width:560px">${innehall}<div class="rad mitt"><button class="knapp gra" data-stang>Stäng</button></div></div></div>`);
  d.querySelector("[data-stang]").onclick = () => d.remove();
  document.body.appendChild(d);
  return d;
}
function visaLedarQR() {
  const url = adress("ledare", parti.kod + "-" + parti.hemlig);
  const d = dialog(`<h2>Spelledarens telefon</h2><p class="dim">Endast spelledaren skannar. Telefonen visar facit och kan styra spelet.</p>
    <div class="rad mitt"><div class="qrbox">${qrSvg(url)}</div></div>
    <p>${parti.ledare ? "✅ En telefon är kopplad." : "Väntar på telefon…"}</p>
    <div class="rad mitt"><button class="knapp liten gra" data-ny>Koppla en annan telefon</button></div>`);
  d.querySelector("[data-ny]").onclick = () => { lankLedare?.stang(); lankLedare = null; parti.hemlig = null; parti.ledare = null; starta_lankar(); andrat(); d.remove(); visaLedarQR(); };
}
function visaBuzzerQR() {
  dialog(`<h2>Spelarnas buzzer</h2><p class="dim">Skanna med telefon eller surfplatta, eller öppna ${esc(location.host)}/geni-eller-gissning/buzzer och skriv koden.</p>
    <div class="rad mitt"><div class="qrbox">${qrSvg(adress("buzzer", parti.kod))}</div></div><div class="kod">${parti.kod}</div>`);
}

/* ---------- Startmeny ---------- */
function rensa() { lager.innerHTML = ""; app.innerHTML = ""; document.querySelectorAll(".dialog").forEach(d => d.remove()); stoppaFest(); clearInterval(tidtagare); }
function sida(titel, bred) {
  rensa(); scrollTo(0, 0);
  const s = el(`<div class="sida ${bred ? "bred" : ""}"><header class="topp"><button class="rund" aria-label="Tillbaka">${ikon("tillbaka")}</button><h2>${esc(titel)}</h2></header></div>`);
  s.querySelector("button").onclick = meny;
  s.querySelector("header").append(helknapp(), ljudknapp());
  app.appendChild(s);
  musikLage();
  return s;
}
function meny() {
  rensa(); stang_lankar(); scrollTo(0, 0);
  const kort = (g, i, titel, text, extra = "") => `<button class="menykort ${extra}" data-g="${g}"><span class="bricka">${ikon(i)}</span><span class="text"><b>${titel}</b><small>${text}</small></span>${ikon("pil")}</button>`;
  const s = el(`<div class="start">${LOGGA}<p class="underrubrik">Frågesporten för hela sällskapet</p><nav>
    ${parti ? kort("fort", "spela", "Fortsätt spelet", esc(parti.namn), "fort") : ""}
    ${kort("nytt", "spela", "Starta nytt spel", "Välj frågor, lag och svarssätt", "huvud")}
    ${kort("skapa", "plus", "Skapa nya frågor", "Bygg egna spel och kategorier")}
    ${kort("bank", "bok", "Frågebank", Object.values(bank()).flat(2).length + " frågor att bläddra bland")}</nav></div>`);
  s.onclick = e => {
    const g = e.target.closest("[data-g]")?.dataset.g;
    if (g === "fort") fortsatt();
    if (g === "nytt") nyttSpel();
    if (g === "skapa") skapa();
    if (g === "bank") visaBank();
  };
  s.append(helknapp(), ljudknapp());
  app.appendChild(s);
  musikLage();
}

/* ---------- Nytt spel ---------- */
function nyttSpel() {
  const s = sida("Välj spel");
  const grupp = (rubrik, spel, tom) => {
    s.appendChild(el(`<h3>${rubrik}</h3>`));
    if (!spel.length) return s.appendChild(el(`<p class="tom">${tom}</p>`));
    const v = el(`<div class="spelval"></div>`);
    spel.forEach(sp => {
      const b = el(`<button class="spelkort"><span class="bricka">${ikon(sp.id === "slump" ? "slump" : "stjarna")}</span><b>${esc(sp.namn)}</b><small>${esc(sp.info || "Eget spel")}</small>
        <span class="chips">${sp.kategorier.map(k => `<i>${esc(k.namn)}</i>`).join("")}</span></button>`);
      b.onclick = () => installningar(sp); v.appendChild(b);
    });
    s.appendChild(v);
  };
  grupp("Färdiga spel", fardiga());
  grupp("Dina egna spel", egnaSpel, "Du har inga egna spel än. Skapa ett under ”Skapa nya frågor” i startmenyn.");
}

function installningar(spel) {
  const s = sida(spel.namn);
  const forval = ["Tv-serier & filmer", "Musik", "Sport", "Natur & djur", "Geografi & resor", "Blandat"];
  const valda = new Set(spel.id === "slump" ? forval : spel.kategorier.slice(0, 6).map(k => k.namn));
  let satt = las("satt", "tur");
  let sallskap = las("sallskap", "blandat");
  // Sällskapet styr bara vilka frågor som lottas fram, så valet visas för slumpade spel
  const slumpat = spel.id === "slump";
  const namn = las("lagnamn", ["Lag 1", "Lag 2", "Lag 3"]);
  let nr = 0; const steg = (t, extra = "") => s.appendChild(el(`<h3 class="steg"><span>${++nr}</span>${t}${extra}</h3>`));
  if (slumpat) {
    steg("Vilka ska spela?");
    const av = el(`<div class="val"></div>`);
    SALLSKAP.forEach(([id, t, info]) => {
      const b = el(`<button class="knapp ${sallskap === id ? "vald" : ""}" data-s="${id}">${t}<small>${info}</small></button>`);
      b.onclick = () => { sallskap = id; spara("sallskap", id); [...av.children].forEach(c => c.classList.toggle("vald", c === b)); };
      av.appendChild(b);
    });
    s.appendChild(av);
  }
  steg("Välj kategorier", " <small>högst 6</small>");
  const kv = el(`<div class="val kategorier"></div>`);
  spel.kategorier.forEach(k => {
    const ospelade = (bank()[k.namn] || []).flat().filter(f => !spelade.has(fid(f.q))).length;
    const b = el(`<button class="knapp ${valda.has(k.namn) ? "vald" : ""}">${window.Lank.katIkon(k.namn)}<span class="knamn">${valda.has(k.namn) ? "✓ " : ""}${esc(k.namn)}</span><small>${bank()[k.namn] ? ospelade + " ospelade i banken" : "egen kategori"}</small></button>`);
    b.onclick = () => {
      if (valda.has(k.namn)) valda.delete(k.namn); else if (valda.size < 6) valda.add(k.namn);
      const pa = valda.has(k.namn); b.classList.toggle("vald", pa); b.querySelector(".knamn").textContent = (pa ? "✓ " : "") + k.namn; start.disabled = !valda.size;
    };
    kv.appendChild(b);
  });
  s.appendChild(kv);
  steg("Hur ska spelarna svara?");
  const sv = el(`<div class="val"></div>`);
  [["tur", "Turbaserat", "Lagen väljer och svarar i tur och ordning"], ["buzzer", "Buzzer", "Telefon, surfplatta eller dator blir buzzer"], ["ropa", "Ropa namnet", "Först att ropa får svara"]].forEach(([id, t, info]) => {
    const b = el(`<button class="knapp ${satt === id ? "vald" : ""}" data-id="${id}"><img class="satticon" src="/geni-eller-gissning/ikoner/${id}.png" alt="">${t}<small>${info}</small></button>`);
    b.onclick = () => { satt = id; spara("satt", id); [...sv.children].forEach(c => c.classList.toggle("vald", c === b)); hint(); };
    sv.appendChild(b);
  });
  s.appendChild(sv);
  steg("Lag eller spelare");
  const not = el(`<p class="dim">Vid buzzer skriver spelarna sina namn på sina egna enheter. Du behöver inte lägga till dem här.</p>`);
  const hint = () => not.hidden = satt !== "buzzer";
  s.appendChild(not); hint();
  const lv = el(`<div class="val"></div>`);
  const ritaLag = () => {
    lv.innerHTML = "";
    namn.forEach((n, i) => {
      const r = el(`<div class="rad" style="flex-wrap:nowrap"><input type="text" maxlength="24" value="${esc(n)}"><button class="knapp liten gra" aria-label="Ta bort">✕</button></div>`);
      r.querySelector("input").oninput = e => namn[i] = e.target.value;
      r.querySelector("button").onclick = () => { namn.splice(i, 1); ritaLag(); };
      lv.appendChild(r);
    });
    const p = el(`<button class="knapp liten">+ Lägg till</button>`);
    p.onclick = () => { if (namn.length < 12) namn.push("Lag " + (namn.length + 1)); ritaLag(); };
    lv.appendChild(p);
  };
  ritaLag(); s.appendChild(lv);
  const start = el(`<button class="knapp guld stor">Till spelet →</button>`);
  start.onclick = () => {
    let lag = namn.map(n => n.trim()).filter(Boolean);
    spara("lagnamn", lag);
    // Vid buzzer skapas lagen när telefonerna går med, så standardnamnen hoppas över
    if (satt === "buzzer") lag = lag.filter(n => !/^Lag \d+$/.test(n));
    if (!lag.length && satt !== "buzzer") return alert("Lägg till minst ett lag.");
    const plan = byggPlan(spel, [...valda], slumpat ? sallskap : "blandat");
    if (plan.upprepade) alert(plan.upprepade + " fråga/frågor har spelats förut, eftersom det inte finns fler ospelade. Nollställ i Frågebank om du vill börja om.");
    stang_lankar();
    parti = { namn: spel.namn, kategorier: plan.kategorier, svarssatt: satt, fas: "lobby", tur: 0, fraga: null, ledare: null, kod: null, hemlig: null,
      lag: lag.map(n => ({ id: slump(6), namn: n, poang: 0 })) };
    spara("parti", parti); starta_lankar(); spara("parti", parti); lobby();
  };
  const rad = el(`<div class="startrad"></div>`); rad.appendChild(start); s.appendChild(rad);
}

function fortsatt() { starta_lankar(); parti.fas === "lobby" ? lobby() : spelplan(); if (parti.fraga) visaFraga(); }

function andrat() {
  spara("parti", parti);
  if (parti.fas === "lobby") lobby(); else { spelplan(); if (parti.fraga) visaFraga(); }
  sand();
}

function lobby() {
  const oppen = document.querySelector(".dialog");
  app.innerHTML = ""; lager.innerHTML = "";
  const buzzer = parti.svarssatt === "buzzer";
  const s = el(`<div class="sida bred mitt lobby">${LOGGA}
    <div class="rad mitt" style="align-items:stretch">
    ${buzzer ? `<div class="panel"><h2>Spelare: skanna här</h2><div class="rad mitt" style="margin:10px 0"><div class="qrbox">${qrSvg(adress("buzzer", parti.kod))}</div></div>
      <p class="dim">eller ${esc(location.host)}/geni-eller-gissning/buzzer</p><div class="kod">${parti.kod}</div></div>` : ""}
    <div class="panel" style="min-width:260px"><h2>Spelledare</h2><p class="dim" style="margin:8px 0 18px">Vill du ha facit i mobilen?<br>Låt inte spelarna se koden.</p>
      <button class="knapp" data-ql>Visa spelledarens QR-kod</button><p style="margin-top:18px">${parti.ledare ? "✅ Telefonen är kopplad" : ""}</p></div></div>
    <div class="rad mitt">${parti.lag.map(l => `<div class="lagkort"><div class="namn">${esc(l.namn)}${buzzer && l.pid ? " 📱" : ""}</div></div>`).join("") || `<p class="dim">Väntar på spelare…</p>`}</div>
    <div class="rad mitt" style="margin-top:16px"><button class="knapp gra" data-m>← Menyn</button><button class="knapp guld" data-s style="font-size:1.4rem" ${parti.lag.length ? "" : "disabled"}>Starta!</button></div></div>`);
  s.querySelector("[data-ql]").onclick = visaLedarQR;
  s.querySelector("[data-m]").onclick = meny;
  s.querySelector("[data-s]").onclick = () => { parti.fas = "spel"; oppen?.remove(); andrat(); };
  s.append(helknapp(), ljudknapp());
  app.appendChild(s);
  musikLage();
}

/* ---------- Spelplanen ---------- */
function spelplan() {
  app.innerHTML = ""; if (!parti.fraga) lager.innerHTML = "";
  const n = parti.kategorier.length;
  const s = el(`<div class="spel"><main class="plan" style="grid-template-columns:repeat(${n},minmax(120px,1fr))"></main><section class="lag"></section>
    <div class="fot"><div class="rad"><button class="knapp liten gra" data-g="meny">☰ Meny</button><button class="knapp liten gra" data-g="ledare">Spelledar-QR</button>${parti.svarssatt === "buzzer" ? `<button class="knapp liten gra" data-g="buzzer">Buzzer-QR</button>` : ""}</div>
    <strong>${parti.svarssatt === "tur" ? "Turen: " + esc(parti.lag[parti.tur]?.namn) : parti.svarssatt === "ropa" ? "Ropa ditt namn för att svara!" : "Tryck på din buzzer för att svara!"}</strong>
    <div class="rad hoger"><button class="knapp liten guld" data-g="vinnare">🏆 Utse vinnare</button></div></div></div>`);
  s.querySelector(".fot .hoger").prepend(helknapp());
  const plan = s.querySelector(".plan");
  parti.kategorier.forEach(k => plan.appendChild(el(`<div class="kat">${window.Lank.katIkon(k.namn)}<span>${esc(k.namn)}</span></div>`)));
  NIVAER.forEach((v, r) => parti.kategorier.forEach((k, i) => {
    const t = el(`<button class="tile" ${k.rutor[r].spelad ? "disabled" : ""}>${v}</button>`);
    t.onclick = () => oppna(i, r);
    plan.appendChild(t);
  }));
  const max = Math.max(0, ...parti.lag.map(l => l.poang));
  parti.lag.forEach((l, i) => {
    const c = el(`<div class="lagkort ${parti.svarssatt === "tur" && i === parti.tur ? "tur" : ""}"><div class="namn">${max > 0 && l.poang === max ? "👑 " : ""}${esc(l.namn)}</div>
      <div class="rad"><span class="poang">${l.poang}</span><span class="rad"><button class="knapp liten rod" data-d="-100">−100</button><button class="knapp liten gron" data-d="100">+100</button></span></div></div>`);
    c.querySelectorAll("[data-d]").forEach(b => b.onclick = () => { l.poang += +b.dataset.d; andrat(); });
    s.querySelector(".lag").appendChild(c);
  });
  s.querySelector(".fot").onclick = e => {
    const g = e.target.closest("[data-g]")?.dataset.g;
    if (g === "meny") meny();
    if (g === "ledare") visaLedarQR();
    if (g === "buzzer") visaBuzzerQR();
    if (g === "vinnare") vinnare();
  };
  app.appendChild(s);
  musikLage();
}

/* ---------- Frågan ---------- */
let tidtagare = null;
function oppna(k, r) {
  const ruta = parti.kategorier[k]?.rutor[r];
  if (!ruta || ruta.spelad || parti.fraga || parti.fas !== "spel") return;
  parti.fraga = { qid: slump(6), k, r, kat: parti.kategorier[k].namn, varde: ruta.varde, q: ruta.q, a: ruta.a, qm: ruta.qm, am: ruta.am, visad: false, forst: null, fel: [], vann: null, tid: 30, paus: false };
  markera(ruta.q); ton(520, .08);
  andrat();
}
function visaSvar() { if (parti.fraga) { parti.fraga.visad = true; andrat(); } }
function dom(lagId, ratt) {
  const f = parti.fraga, l = parti.lag.find(x => x.id === lagId);
  if (!f || !l || f.vann || f.fel.includes(lagId)) return;
  if (ratt) { l.poang += f.varde; f.vann = lagId; f.visad = true; sfx.ratt(); fest(false); }
  else { l.poang -= f.varde; f.fel.push(lagId); if (f.forst === lagId) f.forst = null; sfx.fel(); }
  andrat();
}
function stangFraga() {
  const f = parti.fraga; if (!f) return;
  parti.kategorier[f.k].rutor[f.r].spelad = true;
  parti.tur = parti.lag.length ? (parti.tur + 1) % parti.lag.length : 0;
  parti.fraga = null; stoppaFest(); clearInterval(tidtagare);
  andrat();
}
function media(u) {
  if (!u) return "";
  const yt = u.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{6,})/);
  if (yt) return `<iframe src="https://www.youtube.com/embed/${yt[1]}?rel=0" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
  if (!/^(https?:|data:)/i.test(u)) return "";
  if (u.startsWith("data:video") || /\.(mp4|webm|mov|ogg)(\?.*)?$/i.test(u)) return `<video src="${esc(u)}" controls playsinline></video>`;
  return `<img src="${esc(u)}" alt="">`;
}
function visaFraga() {
  const f = parti.fraga, namn = id => esc(parti.lag.find(l => l.id === id)?.namn);
  const notis = f.vann ? `🎉 ${namn(f.vann)} fick ${f.varde} poäng!` : f.forst ? `🔔 ${namn(f.forst)} svarar!` :
    parti.svarssatt === "tur" ? `${esc(parti.lag[parti.tur]?.namn)} svarar` : f.tid <= 0 ? "⏰ Tiden är ute!" : parti.svarssatt === "buzzer" ? "Tryck på buzzern!" : "Ropa ditt namn!";
  // Bygg bara om rutan när något ändrats, så att video inte börjar om
  let s = lager.querySelector(`[data-qid="${f.qid}"]`);
  if (!s) {
    s = el(`<div class="skarm" data-qid="${f.qid}"><div class="ruta"><div class="rad mellan"><strong class="rubrik-kat">${window.Lank.katIkon(f.kat)}<span>${esc(f.kat)} · ${f.varde} poäng</span></strong>
      <div class="rad"><button class="knapp liten gra" data-g="paus"></button><button class="knapp liten gra" data-g="stang">✕ Stäng</button></div></div>
      <div class="tid"><i></i></div><div class="notis"></div><div class="fraga">${esc(f.q)}</div><div class="media">${media(f.qm)}</div>
      <div class="rad mitt"><button class="knapp" data-g="visa">👁 Visa svar</button></div><div class="facit"></div><div class="domar"></div></div></div>`);
    s.onclick = e => {
      const b = e.target.closest("[data-g]"); if (!b) return;
      const g = b.dataset.g;
      if (g === "paus") { parti.fraga.paus = !parti.fraga.paus; andrat(); }
      if (g === "stang") stangFraga();
      if (g === "visa") visaSvar();
      if (g === "ratt" || g === "fel") dom(b.dataset.lag, g === "ratt");
    };
    lager.appendChild(s);
    startaTid();
  }
  s.querySelector(".notis").innerHTML = notis;
  s.querySelector('[data-g="paus"]').textContent = f.paus ? "▶ Starta tiden" : "⏸ Pausa";
  s.querySelector('[data-g="visa"]').hidden = f.visad;
  const facit = s.querySelector(".facit");
  if (f.visad && !facit.innerHTML) facit.innerHTML = `<div class="svar">${esc(f.a)}</div><div class="media">${media(f.am)}</div>`;
  const aktiv = f.forst || (parti.svarssatt === "tur" ? parti.lag[parti.tur]?.id : null);
  s.querySelector(".domar").innerHTML = parti.lag.map(l => `<div class="${l.id === aktiv ? "aktiv" : ""}"><strong><span>${esc(l.namn)}</span><span style="color:var(--gold)">${l.poang}</span></strong>
    <div class="rad"><button class="knapp liten gron" data-g="ratt" data-lag="${l.id}" ${f.vann || f.fel.includes(l.id) ? "disabled" : ""}>Rätt +${f.varde}</button><button class="knapp liten rod" data-g="fel" data-lag="${l.id}" ${f.vann || f.fel.includes(l.id) ? "disabled" : ""}>Fel −${f.varde}</button></div></div>`).join("");
  ritaTid();
}
function ritaTid() { const i = lager.querySelector(".tid i"); if (i && parti.fraga) i.style.width = parti.fraga.tid / 30 * 100 + "%"; }
function startaTid() {
  clearInterval(tidtagare);
  tidtagare = setInterval(() => {
    const f = parti?.fraga;
    if (!f) return clearInterval(tidtagare);
    if (f.paus || f.forst || f.visad || f.tid <= 0) return;
    f.tid--; ritaTid();
    if (f.tid <= 5 && f.tid > 0) ton(880, .05, "sine", .05);
    if (f.tid === 0) { sfx.fel(); andrat(); }
  }, 1000);
}

/* ---------- Vinnare ---------- */
const POKAL = `<svg class="trophy" viewBox="0 0 200 200" aria-hidden="true"><defs><linearGradient id="guld" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#f5c451"/><stop offset="1" stop-color="#b7791f"/></linearGradient></defs><path d="M52 34H24c0 34 14 52 40 56M148 34h28c0 34-14 52-40 56" fill="none" stroke="url(#guld)" stroke-width="13" stroke-linecap="round"/><path d="M48 20h104v36c0 38-23 66-52 66S48 94 48 56z" fill="url(#guld)"/><path d="M90 118h20l6 36H84z" fill="url(#guld)"/><rect x="66" y="150" width="68" height="14" rx="5" fill="url(#guld)"/><rect x="52" y="164" width="96" height="22" rx="6" fill="#5b3a1a"/><path d="M100 42l8 17 19 2-14 13 4 19-17-10-17 10 4-19-14-13 19-2z" fill="#fff8dc"/></svg>`;
function vinnare() {
  if (!parti?.lag.length || document.querySelector(".vinst")) return;
  const s = [...parti.lag].sort((a, b) => b.poang - a.poang), bast = s[0].poang, topp = s.filter(l => l.poang === bast);
  const v = el(`<div class="vinst dialog"><div class="rays"></div><div class="inner">${POKAL}<div class="vlabel">${topp.length > 1 ? "Delad seger!" : "Kvällens vinnare"}</div>
    <div class="vnamn">${topp.map(l => esc(l.namn)).join(" &amp; ")}</div><h2 style="color:var(--gold)">${bast} poäng</h2>
    <ol class="ranking">${s.map(l => { const p = s.findIndex(x => x.poang === l.poang) + 1; return `<li class="${p === 1 ? "first" : ""}"><span>${["🥇", "🥈", "🥉"][p - 1] || p + "."}</span><span>${esc(l.namn)}</span><span>${l.poang} p</span></li>`; }).join("")}</ol>
    <button class="knapp">Tillbaka till spelet</button></div></div>`);
  v.querySelector("button").onclick = () => { v.remove(); stoppaFest(); musikLage(); };
  document.body.appendChild(v); fest(true); musik.currentTime = 0; musikLage();
}

/* ---------- Frågebanken ---------- */
function visaBank(vald) {
  const b = bank(), kats = Object.keys(b);
  vald = vald || kats[0];
  const s = sida("Frågebank");
  const flikar = el(`<div class="rad"></div>`);
  kats.forEach(k => { const t = el(`<button class="knapp liten flik ${k === vald ? "guld" : "gra"}">${window.Lank.katIkon(k)}${esc(k)}</button>`); t.onclick = () => visaBank(k); flikar.appendChild(t); });
  s.appendChild(flikar);
  const nytt = el(`<button class="knapp liten gron">Nollställ ”spelad” i ${esc(vald)}</button>`);
  nytt.onclick = () => { b[vald].flat().forEach(f => spelade.delete(fid(f.q))); spara("spelade", [...spelade]); visaBank(vald); };
  s.appendChild(el(`<p class="dim">${b[vald].flat().length} frågor, ${b[vald].flat().filter(f => spelade.has(fid(f.q))).length} spelade. Svaren är dolda tills du trycker.</p>`));
  s.appendChild(nytt);
  NIVAER.forEach((v, i) => {
    s.appendChild(el(`<h3>${v} poäng</h3>`));
    b[vald][i].forEach(f => {
      const r = el(`<div class="panel rad mellan" style="flex-wrap:nowrap"><div><div>${esc(f.q)}</div><strong style="color:var(--gold)" hidden>${esc(f.a)}</strong>
        <div class="dim">${spelade.has(fid(f.q)) ? "✓ Spelad" : ""}${f.alder ? " " + ALDER[f.alder] : ""}${f.egen ? " · Din fråga" : ""}</div></div>
        <div class="rad" style="flex-wrap:nowrap"><button class="knapp liten gra" data-v>Svar</button>${f.egen ? `<button class="knapp liten rod" data-x>✕</button>` : ""}</div></div>`);
      r.querySelector("[data-v]").onclick = () => { const a = r.querySelector("strong"); a.hidden = !a.hidden; };
      r.querySelector("[data-x]")?.addEventListener("click", () => { if (!confirm("Ta bort frågan?")) return; egnaFragor = egnaFragor.filter(x => !(x.q === f.q && x.kat === vald)); spara("extra", egnaFragor); visaBank(); });
      s.appendChild(r);
    });
  });
}

/* ---------- Skapa frågor ---------- */
function skapa() {
  const s = sida("Skapa nya frågor");
  const m = el(`<div class="meny"><button class="knapp guld">Nytt eget spel</button><button class="knapp">Lägg till en fråga i banken</button></div>`);
  m.children[0].onclick = () => redigera(null);
  m.children[1].onclick = () => nyFraga();
  s.appendChild(m);
  if (egnaSpel.length) s.appendChild(el(`<h3>Dina spel</h3>`));
  egnaSpel.forEach(sp => {
    const r = el(`<div class="panel rad mellan"><strong>${esc(sp.namn)}</strong><div class="rad"><button class="knapp liten">Ändra</button><button class="knapp liten rod">Ta bort</button></div></div>`);
    const [a, x] = r.querySelectorAll("button");
    a.onclick = () => redigera(sp);
    x.onclick = () => { if (confirm(`Ta bort ”${sp.namn}”?`)) { egnaSpel = egnaSpel.filter(o => o !== sp); spara("egna", egnaSpel); skapa(); } };
    s.appendChild(r);
  });
  s.appendChild(el(`<h3>Flytta till en annan dator</h3>`));
  const io = el(`<div class="rad"><button class="knapp liten gra">⬇ Spara mina frågor som fil</button><label class="knapp liten gra">⬆ Läs in fil<input type="file" accept=".json" hidden></label></div>`);
  io.querySelector("button").onclick = () => {
    const a = el(`<a download="geni-eller-gissning.json"></a>`);
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ egna: egnaSpel, extra: egnaFragor })], { type: "application/json" }));
    a.click();
  };
  io.querySelector("input").onchange = async e => {
    try {
      const d = JSON.parse(await e.target.files[0].text());
      if (!Array.isArray(d.egna) || !Array.isArray(d.extra)) throw 0;
      egnaSpel = [...egnaSpel.filter(x => !d.egna.some(y => y.id === x.id)), ...d.egna];
      egnaFragor = [...egnaFragor.filter(x => !d.extra.some(y => y.q === x.q)), ...d.extra];
      spara("egna", egnaSpel); spara("extra", egnaFragor); skapa();
    } catch (err) { alert("Filen gick inte att läsa."); }
  };
  s.appendChild(io);
}
function nyFraga() {
  const s = sida("Ny fråga till banken");
  const f = el(`<div class="panel" style="display:flex;flex-direction:column;gap:12px">
    <label>Kategori (välj eller skriv en ny)<input type="text" list="kl" id="fk"><datalist id="kl">${Object.keys(bank()).map(k => `<option value="${esc(k)}">`).join("")}</datalist></label>
    <label>Poäng<select id="fn">${NIVAER.map((v, i) => `<option value="${i}">${v}</option>`).join("")}</select></label>
    <label>Fråga<textarea id="fq"></textarea></label><label>Svar<input type="text" id="fa"></label>
    <button class="knapp gron">Spara frågan</button><p class="notis"></p></div>`);
  f.querySelector("button").onclick = () => {
    const [kat, niva, q, a] = ["fk", "fn", "fq", "fa"].map(i => f.querySelector("#" + i).value.trim());
    if (!kat || !q || !a) return alert("Fyll i kategori, fråga och svar.");
    egnaFragor.push({ kat, niva: +niva, q, a }); spara("extra", egnaFragor);
    f.querySelector("#fq").value = f.querySelector("#fa").value = "";
    f.querySelector(".notis").textContent = "Sparad ✓";
  };
  s.appendChild(f);
}
function bildTillData(fil) {
  return new Promise((ok, nej) => {
    const img = new Image();
    img.onload = () => { const k = Math.min(1, 1000 / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = img.width * k; c.height = img.height * k; c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); ok(c.toDataURL("image/jpeg", .8)); };
    img.onerror = nej;
    img.src = URL.createObjectURL(fil);
  });
}
function redigera(original) {
  const spel = original ? JSON.parse(JSON.stringify(original)) : { id: slump(8), namn: "", kategorier: [{ namn: "", fragor: NIVAER.map(() => null) }] };
  const s = sida(original ? "Ändra spel" : "Nytt eget spel");
  const kropp = el(`<div style="display:flex;flex-direction:column;gap:14px"></div>`);
  const rita = () => {
    kropp.innerHTML = "";
    const n = el(`<label>Spelets namn<input type="text" value="${esc(spel.namn)}"></label>`);
    n.querySelector("input").oninput = e => spel.namn = e.target.value;
    kropp.appendChild(n);
    spel.kategorier.forEach((k, ki) => {
      const p = el(`<div class="panel" style="display:flex;flex-direction:column;gap:12px"><div class="rad" style="flex-wrap:nowrap"><input type="text" list="kl2" placeholder="Kategori ${ki + 1}" value="${esc(k.namn)}"><button class="knapp liten rod">Ta bort</button></div></div>`);
      p.querySelector("input").oninput = e => k.namn = e.target.value;
      p.querySelector("button").onclick = () => { spel.kategorier.splice(ki, 1); rita(); };
      NIVAER.forEach((v, i) => {
        const f = k.fragor[i] || {};
        const r = el(`<div><div class="rad mellan"><strong style="color:var(--gold)">${v}</strong><button class="knapp liten gra" data-b>Hämta från banken</button></div>
          <textarea placeholder="Fråga" data-f="q">${esc(f.q)}</textarea><input type="text" placeholder="Svar" data-f="a" value="${esc(f.a)}">
          <div class="rad" style="margin-top:6px;flex-wrap:nowrap"><input type="text" placeholder="Bild- eller YouTube-länk (valfritt)" data-f="qm" value="${esc(f.qm?.startsWith("data:") ? "(uppladdad bild)" : f.qm)}"><label class="knapp liten gra">Bild<input type="file" accept="image/*" hidden></label></div></div>`);
        const satt = (nyckel, varde) => { k.fragor[i] = k.fragor[i] || {}; k.fragor[i][nyckel] = varde; };
        r.querySelectorAll("[data-f]").forEach(inp => inp.oninput = () => satt(inp.dataset.f, inp.value));
        r.querySelector("input[type=file]").onchange = async e => { try { satt("qm", await bildTillData(e.target.files[0])); rita(); } catch (err) { alert("Bilden gick inte att läsa."); } };
        r.querySelector("[data-b]").onclick = () => {
          const tagna = new Set(k.fragor.filter(Boolean).map(x => x.q));
          const pool = (bank()[k.namn.trim()]?.[i] || []).filter(x => !tagna.has(x.q));
          if (!pool.length) return alert("Banken har inga fler frågor i den kategorin. Skriv ett kategorinamn från listan.");
          k.fragor[i] = { ...blanda(pool)[0] }; rita();
        };
        p.appendChild(r);
      });
      kropp.appendChild(p);
    });
    kropp.appendChild(el(`<datalist id="kl2">${Object.keys(bank()).map(k => `<option value="${esc(k)}">`).join("")}</datalist>`));
    const fot = el(`<div class="rad mitt"><button class="knapp" ${spel.kategorier.length >= 6 ? "disabled" : ""}>+ Kategori</button><button class="knapp gron">Spara spelet</button></div>`);
    const [plus, klar] = fot.children;
    plus.onclick = () => { spel.kategorier.push({ namn: "", fragor: NIVAER.map(() => null) }); rita(); };
    klar.onclick = () => {
      spel.namn = spel.namn.trim();
      spel.kategorier.forEach(k => { k.namn = k.namn.trim(); k.fragor = k.fragor.map(f => f && f.q?.trim() ? f : null); });
      const kats = spel.kategorier.filter(k => k.namn);
      if (!spel.namn || !kats.length) return alert("Ge spelet ett namn och minst en kategori.");
      if (new Set(kats.map(k => k.namn)).size < kats.length) return alert("Två kategorier har samma namn.");
      if (kats.some(k => !bank()[k.namn] && !k.fragor.some(Boolean))) return alert("En egen kategori saknar frågor.");
      spel.kategorier = kats;
      egnaSpel = [...egnaSpel.filter(o => o.id !== spel.id), spel];
      if (spara("egna", egnaSpel)) skapa();
    };
    kropp.appendChild(fot);
  };
  rita(); s.appendChild(kropp);
}

// Frågor som spelades i den tidigare versionen räknas också som spelade
try {
  const gammal = JSON.parse(localStorage.getItem("nyars_jeopardy_modern_v2"));
  gammal?.categories.forEach(c => c.clues.forEach(x => x.used && markera(x.q)));
} catch (e) {}

meny();
})();
