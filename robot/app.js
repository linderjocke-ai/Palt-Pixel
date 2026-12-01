// Kodstigen – Pixels paltjakt. Värld 1 (Gården), värld 2 (Skogen) och värld 3 (Älven).
(() => {
  const M = window.Motor, BANOR = window.BANOR, VARLDAR = window.VARLDAR;
  const varld = (i) => BANOR[i].varld || 1;
  // Programläge: "program" och "laga" (färdigt program med fel). "gissa": eleven trycker där Pixel hamnar.
  const prog = () => ["program", "laga"].includes(BANOR[nr].lage);
  const gissa = () => BANOR[nr].lage === "gissa";
  const iVarld = (v) => BANOR.map((b, i) => i).filter((i) => varld(i) === v);
  const $ = (id) => document.getElementById(id);
  const NAMN = { F: "Framåt", B: "Bakåt", V: "Sväng vänster", H: "Sväng höger", U: "Upp", D: "Ner", L: "Vänster", R: "Höger" };
  const TANGENT = { ArrowUp: "FU", ArrowDown: "BD", ArrowLeft: "VL", ArrowRight: "HR" };
  const morkText = (c) => c === "V" || c === "H";
  // Allt som Pixel säger. Texterna finns inspelade i ljud/ (se verktyg/robot-rost.py).
  const FRAS = {
    krock: "Oj! Där kan Pixel inte gå. Prova en annan pil.",
    full: "Nu är programraden full. Tryck på Kör!",
    tomt: "Lägg några pilar i raden först. Tryck på pilarna!",
    krockProgram: "Oj! Pixel krockade. Byt eller ta bort pilen som blinkar och prova igen.",
    krockLaga: "Oj! Pixel krockade vid pilen som blinkar. Felet kan finnas lite tidigare i programmet.",
    inteFram: "Pixel kom inte ända fram. Lägg till fler pilar och tryck på Kör igen.",
    slut: "Pilarna är slut men Pixel är inte framme. Lägg till fler pilar!",
    tipsKrock: "Pilen som blinkar gör att Pixel krockar. Tryck på den för att ta bort den.",
    tipsKlar: "Ditt program fungerar redan! Tryck på Kör.",
    tipsNasta: "Prova med pilen som lyser.",
    tipsOm: "Prova att ta bort några pilar och börja om.",
    mums: "Mums! Pixel hittade palten!",
    gissaFel: "Inte där. Följ pilarna en i taget och gissa igen.",
    gissaRatt: "Rätt! Där gömde sig palten. Titta!",
    tipsGissa: "Peka på Pixel med fingret. Flytta fingret en pil i taget.",
  };
  const MAX_KORT = 20;
  const NYCKEL = "robotvagen-v1";
  const allaOppna = new URLSearchParams(location.search).has("alla");

  // ---------- Sparat ----------
  let sparat = { stjarnor: {}, ljud: true, snabb: false };
  try { Object.assign(sparat, JSON.parse(localStorage.getItem(NYCKEL)) || {}); } catch (e) {}
  const spara = () => { try { localStorage.setItem(NYCKEL, JSON.stringify(sparat)); } catch (e) {} };

  // ---------- Ljud ----------
  let ac = null;
  function ton(frekvens, tid = 0.09, typ = "sine", start = 0, volym = 0.12) {
    if (!sparat.ljud) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const t = ac.currentTime + start, o = ac.createOscillator(), g = ac.createGain();
      o.type = typ; o.frequency.value = frekvens;
      g.gain.setValueAtTime(volym, t); g.gain.exponentialRampToValueAtTime(0.001, t + tid);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + tid + 0.02);
    } catch (e) {}
  }
  const ljud = {
    kort: () => ton(660, 0.06, "triangle"),
    steg: () => { ton(320, 0.05, "square", 0, 0.05); ton(360, 0.05, "square", 0.12, 0.05); },
    sving: () => ton(520, 0.12, "triangle", 0, 0.08),
    krock: () => { ton(180, 0.18, "sawtooth", 0, 0.07); ton(140, 0.22, "sawtooth", 0.1, 0.06); },
    klart: () => [523, 659, 784, 1047].forEach((f, i) => ton(f, 0.18, "triangle", i * 0.11, 0.12)),
  };

  // ---------- Uppläsning ----------
  // Inspelad röst (Piper, svenska NST) i ljud/. Saknas en inspelning används webbläsarens röst.
  let inspelat = {}, rost = null, spelar = null;
  fetch("ljud/index.json").then((r) => r.json()).then((j) => { inspelat = j; $("lyssna").hidden = false; }).catch(() => {});
  function hittaRost() {
    const r = (speechSynthesis.getVoices() || []).filter((v) => /^sv/i.test(v.lang));
    rost = r.find((v) => /google/i.test(v.name)) || r[0] || null;
    if (rost) $("lyssna").hidden = false;
  }
  $("lyssna").hidden = true;
  if ("speechSynthesis" in window) { hittaRost(); speechSynthesis.onvoiceschanged = hittaRost; }
  function lasUpp(text) {
    if (spelar) { spelar.pause(); spelar = null; }
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    if (inspelat[text]) { spelar = new Audio("ljud/" + inspelat[text]); spelar.play().catch(() => {}); return; }
    if (!rost) return;
    const u = new SpeechSynthesisUtterance(text); u.voice = rost; u.lang = rost.lang; u.rate = 0.95;
    speechSynthesis.speak(u);
  }

  // ---------- Hjälp ----------
  const vanta = (ms) => new Promise((r) => setTimeout(r, ms));
  const fart = () => (sparat.snabb ? 280 : 520);
  function pil(k) {
    const t = { F: "", U: "", B: ' transform="rotate(180 24 24)"', D: ' transform="rotate(180 24 24)"', L: ' transform="rotate(-90 24 24)"', R: ' transform="rotate(90 24 24)"', H: "", V: ' transform="translate(48 0) scale(-1 1)"' }[k];
    const id = k === "V" || k === "H" ? "pil-H" : "pil-F";
    return `<svg viewBox="0 0 48 48" aria-hidden="true"><use href="#${id}" fill="currentColor"${t}/></svg>`;
  }

  // ---------- Läge ----------
  let nr = 0, k = null, lag = null, rot = 0, program = [], drag = [], kor = false, stegNr = null, ruta = 80, klar = false;
  let korningar = 0, gissningar = 0;

  // ---------- Startsidan ----------
  // Första banan i varje värld är alltid öppen, så att läraren kan börja i vilken värld som helst.
  function oppen(i) { return allaOppna || i === 0 || varld(i) !== varld(i - 1) || (sparat.stjarnor[i - 1] || 0) > 0 || (sparat.stjarnor[i] || 0) > 0; }
  function nastaBana() { const i = BANOR.findIndex((_, i) => !sparat.stjarnor[i]); return i < 0 ? 0 : i; }

  let visadVarld = null;
  function visaStart() {
    $("spel").hidden = true; $("start").hidden = false; $("tillKarta").hidden = true;
    $("bannamn").textContent = ""; $("klart").hidden = true;
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    const n = nastaBana();
    if (visadVarld === null) visadVarld = k ? varld(nr) : varld(n);
    ritaVarld(n);
    const j = iVarld(varld(n)).indexOf(n) + 1;
    $("spelaKnapp").textContent = Object.keys(sparat.stjarnor).length ? `Fortsätt – värld ${varld(n)}, bana ${j} ▶` : "Spela ▶";
  }
  function ritaVarld(n = nastaBana()) {
    const v = VARLDAR.find((w) => w.nr === visadVarld);
    $("flikar").innerHTML = VARLDAR.map((w) => {
      const klara = iVarld(w.nr).filter((i) => sparat.stjarnor[i]).length;
      return `<button class="flik ${w.nr === visadVarld ? "vald" : ""}" data-v="${w.nr}" aria-pressed="${w.nr === visadVarld}" aria-label="Värld ${w.nr}: ${w.namn}">${w.nr}. ${w.namn}<span>${klara}/${iVarld(w.nr).length}</span></button>`;
    }).join("");
    $("varldText").textContent = v.text;
    const lagen = new Set(iVarld(visadVarld).map((i) => BANOR[i].lage));
    $("forklaring").innerHTML = [
      ["direkt", "f1", "Pixel går direkt"], ["program", "f2", "Lägg alla pilar, tryck på Kör"],
      ["gissa", "f3", "Var hamnar Pixel?"], ["laga", "f4", "Laga programmet"],
    ].filter(([l]) => lagen.has(l)).map(([, c, t]) => `<span class="${c}">${t}</span>`).join("");
    $("banval").innerHTML = iVarld(visadVarld).map((i, j) => {
      const b = BANOR[i], s = sparat.stjarnor[i] || 0;
      const stj = "<b>★</b>".repeat(s) + "★".repeat(3 - s);
      const typ = { direkt: "prova", gissa: "gissa", laga: "laga" }[b.lage] || "";
      return `<button class="banknapp ${typ} ${i === n ? "nasta" : ""}" data-i="${i}" ${oppen(i) ? "" : "disabled"} aria-label="Bana ${j + 1}: ${b.namn}">${j + 1}<span class="stj">${stj}</span></button>`;
    }).join("");
  }
  $("flikar").addEventListener("click", (e) => { const f = e.target.closest(".flik"); if (f) { visadVarld = +f.dataset.v; ritaVarld(); } });
  $("banval").addEventListener("click", (e) => { const b = e.target.closest(".banknapp"); if (b && !b.disabled) startaBana(+b.dataset.i); });
  $("spelaKnapp").onclick = () => startaBana(nastaBana());
  $("tillKarta").onclick = visaStart;

  // ---------- Banan ----------
  function startaBana(i) {
    nr = i; const bana = BANOR[i]; k = M.lasBana(bana);
    program = bana.program ? bana.program.split("") : []; drag = []; kor = false; stegNr = null; klar = false;
    korningar = 0; gissningar = 0;
    if (bana.lage === "gissa") {
      // Målet är rutan där Pixels program slutar.
      let l = { ...k.start };
      for (const c of program) l = M.steg(k, l, c).lag;
      k.mal = { x: l.x, y: l.y };
    }
    $("start").hidden = true; $("spel").hidden = false; $("tillKarta").hidden = false; $("klart").hidden = true;
    const v = varld(i), iv = iVarld(v);
    visadVarld = v;
    $("bannamn").textContent = `Värld ${v} · Bana ${iv.indexOf(i) + 1} av ${iv.length} · ${bana.namn}`;
    $("brada").classList.toggle("skog", v === 2);
    history.replaceState(null, "", "#bana-" + (i + 1));
    const direkt = bana.lage === "direkt";
    const gi = bana.lage === "gissa";
    $("kor").hidden = $("angra").hidden = $("ettSteg").hidden = direkt || gi;
    $("borjaOm").hidden = !direkt;
    $("mitt").classList.toggle("utan-palett", gi);
    $("brada").classList.toggle("alv", v === 3);
    $("palett").innerHTML = k.kort.map((c) => `<button class="kort ${c}" data-k="${c}">${pil(c)}<span>${NAMN[c]}</span></button>`).join("");
    ritaBrada();
    $("rutnat").classList.toggle("gissa", gi);
    $("palten").classList.toggle("gomd", gi);
    stallPaStart();
    prata(bana.text);
    ritaProgram();
    if (i === 0) $("palett").firstElementChild.classList.add("tips");
  }

  function ritaBrada() {
    const n = $("rutnat"); let html = "";
    for (let y = 0; y < k.h; y++) for (let x = 0; x < k.b; x++) {
      const c = k.rader[y][x];
      const cls = ["ruta", (x + y) % 2 ? "alt" : "", c === "~" ? "vatten" : "", c === "P" ? "mal" : ""].join(" ");
      let bild = "";
      if (c === "T") bild = '<use href="#trad"/>';
      if (c === "#") bild = '<use href="#sten"/>';
      if (c === "~") bild = '<use href="#vagor"/>';
      if (c === "=") bild = '<use href="#bro"/>';
      html += `<div class="${cls}" data-x="${x}" data-y="${y}" style="left:calc(var(--ruta)*${x});top:calc(var(--ruta)*${y})"><div>${bild ? `<svg viewBox="-40 -40 80 80" style="border-radius:12px">${bild}</svg>` : ""}</div></div>`;
    }
    html += `<div class="palt" id="palten"><svg viewBox="-40 -40 80 80" style="width:100%;height:100%"><use href="#palt"/></svg></div>`;
    html += `<div class="pixel" id="pixel"><div class="kropp"><svg viewBox="-50 -50 100 100"><use href="#pixel-uppifran"/></svg></div></div>`;
    n.innerHTML = html;
    storlek();
  }

  function storlek() {
    if (!k) return;
    const y = $("bradyta").getBoundingClientRect();
    ruta = Math.max(40, Math.min(110, Math.floor(Math.min((y.width - 30) / k.b, (y.height - 50) / k.h))));
    const n = $("rutnat");
    n.style.setProperty("--ruta", ruta + "px");
    n.style.width = ruta * k.b + "px"; n.style.height = ruta * k.h + "px";
    const p = $("palten"); if (p) p.style.transform = `translate(${k.mal.x * ruta}px, ${k.mal.y * ruta}px)`;
    placera(true);
  }
  addEventListener("resize", storlek);

  function placera(direkt = false, dx = 0, dy = 0) {
    const p = $("pixel"); if (!p || !lag) return;
    p.style.setProperty("--fart", direkt ? "0s" : fart() / 1000 + "s");
    p.style.transform = `translate(${(lag.x + dx) * ruta}px, ${(lag.y + dy) * ruta}px)`;
    p.firstElementChild.style.transform = `rotate(${rot}deg)`;
  }

  function stallPaStart() {
    lag = { ...k.start }; rot = lag.d * 90; stegNr = null;
    $("palten").classList.remove("uppaten");
    document.querySelectorAll(".ruta.gissad").forEach((r) => r.classList.remove("gissad")); $("pixel").classList.remove("hopp");
    placera(true);
  }

  // ---------- Pratbubblan ----------
  let pratTyp = "";
  function prata(text, typ = "") {
    $("pratText").textContent = text;
    const p = $("prat"); p.classList.remove("oj", "bra"); if (typ) p.classList.add(typ); pratTyp = typ;
  }
  $("lyssna").onclick = () => lasUpp($("pratText").textContent);

  // ---------- Rörelse ----------
  async function utfor(kort) {
    const r = M.steg(k, lag, kort);
    if ("UDLR".includes(kort) && r.lag.d !== lag.d) {
      // Kartpil: Pixel vänder sig först åt pilens håll.
      const diff = (r.lag.d - lag.d + 4) % 4;
      rot += diff === 3 ? -90 : diff * 90;
      lag = { ...lag, d: r.lag.d }; placera(); ljud.sving();
      await vanta(fart() * 0.7);
    }
    if (r.krock) {
      ljud.krock();
      const dx = (r.mot.x - lag.x) * 0.28, dy = (r.mot.y - lag.y) * 0.28;
      placera(false, dx, dy); await vanta(fart() * 0.5);
      $("pixel").classList.add("stuts"); placera(false);
      const t = document.querySelector(`.ruta[data-x="${r.mot.x}"][data-y="${r.mot.y}"]`);
      if (t) { t.classList.remove("krock"); void t.offsetWidth; t.classList.add("krock"); }
      await vanta(fart() * 0.9); $("pixel").classList.remove("stuts");
      return "krock";
    }
    if (kort === "V") rot -= 90;
    if (kort === "H") rot += 90;
    (kort === "V" || kort === "H" ? ljud.sving : ljud.steg)();
    lag = r.lag; placera();
    await vanta(fart() + 60);
    return M.framme(k, lag) ? "framme" : "ok";
  }

  // ---------- Direktläget ----------
  let ko = Promise.resolve();
  function direktKort(kort) {
    ko = ko.then(async () => {
      if (klar) return;
      document.querySelectorAll(".kort.tips").forEach((e) => e.classList.remove("tips"));
      const r = await utfor(kort);
      if (r === "krock") { prata(FRAS.krock, "oj"); return; }
      drag.push(kort); ritaProgram();
      if (pratTyp === "oj") prata(BANOR[nr].text);
      if (r === "framme") vinst(drag.length);
    });
  }

  // ---------- Programläget ----------
  function laggTill(kort) {
    if (kor || klar) return;
    if (program.length >= MAX_KORT) { prata(FRAS.full, "oj"); return; }
    ljud.kort();
    document.querySelectorAll(".kort.tips").forEach((e) => e.classList.remove("tips"));
    program.push(kort); andrat();
  }
  function andrat() {
    if (lag.x !== k.start.x || lag.y !== k.start.y || lag.d !== k.start.d || stegNr !== null) stallPaStart();
    stegNr = null;
    if (pratTyp) prata(BANOR[nr].text);
    ritaProgram();
  }

  function ritaProgram(nu = -1, fel = -1, klara = -1) {
    const p = $("program");
    const direkt = BANOR[nr].lage === "direkt", last = direkt || gissa();
    const lista = direkt ? drag : program;
    p.classList.toggle("smal", lista.length > 12);
    if (!lista.length) {
      p.innerHTML = `<span class="tom">${direkt ? "Här syns stegen som Pixel har gått." : "Tryck på pilarna eller dra dem hit."}</span>`;
      return;
    }
    p.innerHTML = lista.map((c, i) => {
      const cls = ["pkort", c, i === nu ? "nu" : "", i === fel ? "fel" : "", i < klara ? "klar" : ""].join(" ");
      return last
        ? `<div class="${cls}" style="color:${morkText(c) ? "#3A2A00" : "#fff"}">${pil(c)}</div>`
        : `<button class="${cls}" data-i="${i}" aria-label="${NAMN[c]}, tryck för att ta bort" style="color:${morkText(c) ? "#3A2A00" : "#fff"}">${pil(c)}</button>`;
    }).join("");
  }
  $("program").addEventListener("click", (e) => {
    if (bortKlick) return;
    const b = e.target.closest("button.pkort"); if (!b || kor || klar) return;
    program.splice(+b.dataset.i, 1); ljud.sving(); andrat();
  });


  // ---------- Dra och släpp ----------
  // Korten i programraden kan dras till en ny plats, eller dras bort ur raden för att tas bort.
  // Korten i paletten kan dras in på en viss plats i raden.
  let dr = null, bortKlick = false;

  function startaDrag(e) {
    if (e.button > 0 || kor || klar || !prog()) return;
    const ur = e.target.closest("#program button.pkort");
    const ny = e.target.closest("#palett .kort");
    const el = ur || ny; if (!el) return;
    dr = { el, kalla: ur ? "program" : "palett", index: ur ? +ur.dataset.i : -1, kort: ur ? program[+ur.dataset.i] : ny.dataset.k,
           x0: e.clientX, y0: e.clientY, aktiv: false, mal: -1, ute: false };
  }

  function malPlats(x, y) {
    const rad = $("program").getBoundingClientRect();
    const inne = x > rad.left - 40 && x < rad.right + 40 && y > rad.top - 50 && y < rad.bottom + 50;
    if (!inne) return -1;
    const kort = [...$("program").querySelectorAll(".pkort:not(.plats)")];
    let i = 0;
    for (const k of kort) { const r = k.getBoundingClientRect(); if (x > r.left + r.width / 2) i++; }
    return i;
  }

  function ritaDrag() {
    const lista = program.slice();
    if (dr.kalla === "program") lista.splice(dr.index, 1);
    const p = $("program");
    const bitar = lista.map((c) => `<div class="pkort ${c}" style="color:${morkText(c) ? "#3A2A00" : "#fff"}">${pil(c)}</div>`);
    if (dr.mal >= 0) bitar.splice(dr.mal, 0, '<div class="pkort plats"></div>');
    p.classList.toggle("smal", lista.length + 1 > 12);
    p.classList.toggle("tar-emot", dr.mal >= 0);
    p.innerHTML = bitar.join("") || '<span class="tom">Släpp kortet här.</span>';
  }

  function flyttaDrag(e) {
    if (!dr) return;
    const dx = e.clientX - dr.x0, dy = e.clientY - dr.y0;
    if (!dr.aktiv) {
      if (Math.hypot(dx, dy) < 8) return;
      if (dr.kalla === "palett" && program.length >= MAX_KORT) { dr = null; prata(FRAS.full, "oj"); return; }
      dr.aktiv = true;
      const r = dr.el.getBoundingClientRect();
      const g = document.createElement("div");
      g.className = "pkort " + dr.kort + " spoke";
      g.style.color = morkText(dr.kort) ? "#3A2A00" : "#fff";
      g.innerHTML = pil(dr.kort);
      document.body.appendChild(g);
      dr.spoke = g; dr.dx = 29; dr.dy = 30;
      document.querySelectorAll(".kort.tips").forEach((t) => t.classList.remove("tips"));
      if (stegNr !== null || lag.x !== k.start.x || lag.y !== k.start.y || lag.d !== k.start.d) stallPaStart();
      if (pratTyp) prata(BANOR[nr].text);
      dr.mal = dr.kalla === "program" ? dr.index : -1; ritaDrag();
    }
    e.preventDefault();
    dr.spoke.style.transform = `translate(${e.clientX - dr.dx}px, ${e.clientY - dr.dy}px) rotate(-4deg) scale(1.12)`;
    const mal = malPlats(e.clientX, e.clientY);
    dr.ute = mal < 0;
    dr.spoke.classList.toggle("bort", dr.ute && dr.kalla === "program");
    if (mal !== dr.mal) { dr.mal = mal; ritaDrag(); }
  }

  function slappDrag() {
    if (!dr) return;
    const d = dr; dr = null;
    if (!d.aktiv) return;
    d.spoke.remove();
    $("program").classList.remove("tar-emot");
    bortKlick = true; setTimeout(() => (bortKlick = false), 0);
    if (d.kalla === "program") {
      program.splice(d.index, 1);
      if (d.mal >= 0) { program.splice(d.mal, 0, d.kort); ljud.kort(); } else ljud.sving();
    } else if (d.mal >= 0) { program.splice(d.mal, 0, d.kort); ljud.kort(); }
    andrat();
  }

  document.addEventListener("pointerdown", startaDrag);
  document.addEventListener("pointermove", flyttaDrag, { passive: false });
  document.addEventListener("pointerup", slappDrag);
  document.addEventListener("pointercancel", () => { if (dr && dr.aktiv) { dr.spoke.remove(); dr = null; ritaProgram(); } dr = null; });

  function laser(pa) {
    kor = pa;
    ["kor", "angra", "ettSteg"].forEach((id) => ($(id).disabled = pa));
  }

  async function korProgram() {
    if (kor || klar) return;
    if (!program.length) { prata(FRAS.tomt, "oj"); pulsaPalett(); return; }
    korningar++;
    laser(true); stallPaStart(); placera(true); await vanta(120);
    for (let i = 0; i < program.length; i++) {
      ritaProgram(i, -1, i);
      const r = await utfor(program[i]);
      if (r === "krock") {
        ritaProgram(-1, i);
        prata(BANOR[nr].lage === "laga" ? FRAS.krockLaga : FRAS.krockProgram, "oj");
        laser(false); return;
      }
      if (r === "framme") { ritaProgram(-1, -1, i + 1); laser(false); vinst(i + 1); return; }
    }
    ritaProgram();
    prata(FRAS.inteFram, "oj");
    laser(false);
  }

  async function ettSteg() {
    if (kor || klar) return;
    if (!program.length) { prata(FRAS.tomt, "oj"); pulsaPalett(); return; }
    if (stegNr === null || stegNr >= program.length) { korningar++; stallPaStart(); stegNr = 0; if (pratTyp) prata(BANOR[nr].text); }
    laser(true);
    const i = stegNr; ritaProgram(i, -1, i);
    const r = await utfor(program[i]);
    laser(false);
    if (r === "krock") { ritaProgram(-1, i); prata(BANOR[nr].lage === "laga" ? FRAS.krockLaga : FRAS.krockProgram, "oj"); stegNr = null; return; }
    if (r === "framme") { ritaProgram(-1, -1, i + 1); vinst(i + 1); return; }
    stegNr = i + 1;
    if (stegNr >= program.length) { ritaProgram(); prata(FRAS.slut, "oj"); }
    else ritaProgram(stegNr, -1, stegNr);
  }

  function pulsaPalett() { const f = $("palett").firstElementChild; if (f) { f.classList.add("tips"); setTimeout(() => f.classList.remove("tips"), 3000); } }

  // ---------- Gissa var Pixel hamnar ----------
  $("rutnat").addEventListener("click", async (e) => {
    if (!gissa() || kor || klar) return;
    const r = e.target.closest(".ruta"); if (!r) return;
    const x = +r.dataset.x, y = +r.dataset.y;
    if ("#T~".includes(k.rader[y][x])) return;
    gissningar++;
    if (x !== k.mal.x || y !== k.mal.y) {
      ljud.krock(); r.classList.remove("gissad"); void r.offsetWidth; r.classList.add("gissad");
      prata(FRAS.gissaFel, "oj"); return;
    }
    laser(true); kor = true; ljud.kort();
    $("palten").classList.remove("gomd");
    prata(FRAS.gissaRatt, "bra");
    await vanta(700);
    for (let i = 0; i < program.length; i++) { ritaProgram(i, -1, i); await utfor(program[i]); }
    ritaProgram(-1, -1, program.length);
    kor = false; laser(false); vinst(program.length);
  });

  // ---------- Tips ----------
  function tips() {
    if (kor || klar) return;
    document.querySelectorAll(".kort.tips").forEach((e) => e.classList.remove("tips"));
    if (gissa()) { prata(FRAS.tipsGissa, "bra"); return; }
    let fran = lag;
    if (prog()) {
      let l = { ...k.start };
      for (let i = 0; i < program.length; i++) {
        const r = M.steg(k, l, program[i]);
        if (r.krock) { ritaProgram(-1, i); prata(FRAS.tipsKrock, "oj"); return; }
        l = r.lag;
        if (M.framme(k, l)) { prata(FRAS.tipsKlar, "bra"); $("kor").classList.add("tips"); setTimeout(() => $("kor").classList.remove("tips"), 3000); return; }
      }
      fran = l;
    }
    const vag = M.losning(k, fran);
    if (!vag) { prata(FRAS.tipsOm, "oj"); return; }
    const knapp = $("palett").querySelector(`[data-k="${vag[0]}"]`);
    if (knapp) { knapp.classList.add("tips"); setTimeout(() => knapp.classList.remove("tips"), 4000); }
    prata(FRAS.tipsNasta, "bra");
  }
  $("tips").onclick = tips;

  // ---------- Klart ----------
  function vinst(antal) {
    klar = true;
    const bast = (M.losning(k, k.start) || []).length;
    const over = antal - bast;
    const lage = BANOR[nr].lage, direkt = lage === "direkt";
    const s = lage === "gissa" ? Math.max(1, 4 - gissningar)
      : lage === "laga" ? (korningar <= 2 ? 3 : korningar === 3 ? 2 : 1)
      : direkt ? (over <= 2 ? 3 : over <= 6 ? 2 : 1) : (over <= 0 ? 3 : over <= 2 ? 2 : 1);
    sparat.stjarnor[nr] = Math.max(sparat.stjarnor[nr] || 0, s); spara();
    $("palten").classList.add("uppaten"); $("pixel").classList.add("hopp"); ljud.klart();
    prata(FRAS.mums, "bra");
    setTimeout(() => {
      $("stjarnor").innerHTML = [0, 1, 2].map((i) => `<span class="${i < s ? "fa" : ""}">★</span>`).join("");
      $("klartRubrik").textContent = ["", "Mums!", "Bra jobbat!", "Perfekt!"][s];
      $("klartText").textContent = lage === "gissa"
        ? (gissningar === 1 ? "Du gissade rätt på första försöket!" : `Du gissade rätt på försök ${gissningar}.`)
        : lage === "laga"
        ? (s === 3 ? "Du lagade Pixels program!" : "Du lagade programmet! Kan du göra det med färre försök nästa gång?")
        : s === 3
        ? (direkt ? "Pixel hittade palten!" : `Pixel hittade palten med bara ${antal} kort.`)
        : `Pixel hittade palten! Det går att klara med ${bast} ${direkt ? "steg" : "kort"} – vill du prova?`;
      const sista = nr === BANOR.length - 1;
      const nyVarld = !sista && varld(nr + 1) !== varld(nr);
      $("nasta").textContent = sista ? "Alla banor ▶" : nyVarld ? `Värld ${varld(nr + 1)} ▶` : "Nästa bana ▶";
      $("klart").hidden = false; $("nasta").focus();
    }, 1100);
  }
  $("nasta").onclick = () => (nr === BANOR.length - 1 ? visaStart() : startaBana(nr + 1));
  $("igen").onclick = () => startaBana(nr);

  // ---------- Knappar ----------
  $("palett").addEventListener("click", (e) => {
    if (bortKlick) return;
    const b = e.target.closest(".kort"); if (!b) return;
    BANOR[nr].lage === "direkt" ? direktKort(b.dataset.k) : laggTill(b.dataset.k);
  });
  $("kor").onclick = korProgram;
  $("ettSteg").onclick = ettSteg;
  $("angra").onclick = () => { if (!kor && !klar && program.length) { program.pop(); ljud.sving(); andrat(); } };
  $("borjaOm").onclick = () => { ko = ko.then(() => { if (klar) return; drag = []; stallPaStart(); prata(BANOR[nr].text); ritaProgram(); }); };

  const ritaLjud = () => { $("ljud").textContent = sparat.ljud ? "🔊" : "🔇"; };
  const ritaFart = () => { $("fart").textContent = sparat.snabb ? "🐇" : "🐢"; $("fart").title = sparat.snabb ? "Snabbt – tryck för lugnt" : "Lugnt – tryck för snabbt"; };
  $("ljud").onclick = () => { sparat.ljud = !sparat.ljud; spara(); ritaLjud(); };
  $("fart").onclick = () => { sparat.snabb = !sparat.snabb; spara(); ritaFart(); };
  ritaLjud(); ritaFart();

  document.addEventListener("keydown", (e) => {
    if (!$("klart").hidden) { if (e.key === "Enter") { e.preventDefault(); $("nasta").click(); } return; }
    if ($("spel").hidden || !k) return;
    const kort = (TANGENT[e.key] || "").split("").find((c) => k.kort.includes(c));
    if (gissa()) return;
    if (kort) { e.preventDefault(); BANOR[nr].lage === "direkt" ? direktKort(kort) : laggTill(kort); }
    else if ((e.key === " " || e.key === "Enter") && prog() && !e.target.closest("button")) { e.preventDefault(); korProgram(); }
    else if (e.key === "Backspace" && prog()) { e.preventDefault(); $("angra").click(); }
  });

  // ---------- Start ----------
  function franAdress() {
    const m = location.hash.match(/bana-(\d+)/);
    if (m && BANOR[+m[1] - 1]) { if (+m[1] - 1 !== nr || $("spel").hidden) startaBana(+m[1] - 1); } else visaStart();
  }
  addEventListener("hashchange", franAdress);
  franAdress();
})();
