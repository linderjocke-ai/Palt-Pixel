// Bygger startsidan, listsidorna (/spel/, /appar/, /alla/) och en sida per projekt (/projekt/<id>/) från projects.json.
// Stilen liknar en appbutik: riktiga skärmbilder, ikoner och tydliga Öppna-knappar.
// Projekt med "dold": true visas inte på sidan men ligger kvar på sina egna adresser.
// Kör: node verktyg/bygg-sidor.mjs
import fs from "fs";
import path from "path";
const ROT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const alla = JSON.parse(fs.readFileSync(path.join(ROT, "projects.json"), "utf8")).projekt;
const projekt = alla.filter((p) => !p.dold);
const V = "8";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const TYP = { spel: "Spel", app: "App" };
const PLATTFORM = { frontlinjen: "Webbläsare – bäst på dator eller surfplatta", julkalender: "Dator, Chromebook och storskärm", godmorgon: "Storskärm, dator och Chromebook", farglagg: "Dator, Chromebook och surfplatta" };
const AMNEN = ["Svenska", "Matematik", "Geografi och SO", "NO och teknik", "Programmering", "Språk", "För läraren", "Fritid"];
const GENRER = ["Pussel", "Ordspel", "Quiz", "Bygg och mys", "Strategi", "Reaktion"];

const IKON = {
  tillbaka: '<path d="M15 18l-6-6 6-6"/>',
  spela: '<path d="M7 4.5v15l12.5-7.5z" fill="currentColor" stroke="none"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  sok: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  nomob: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M3 3l18 18"/>',
  lank: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  pil: '<path d="m9 18 6-6-6-6"/>',
};
const ikon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKON[n]}</svg>`;
const verbFor = (p) => (p.lank ? (p.typ === "spel" ? "Spela" : "Öppna") : "Snart");
const amnen = (p) => p.amne || [];
const kategori = (p) => [TYP[p.typ], p.typ === "spel" ? p.spelgenre : amnen(p)[0]].filter(Boolean).join(" · ");
const appikon = (p, storlek = 64) => `<img class="appikon" src="${esc(p.ikonbild)}" alt="" width="${storlek}" height="${storlek}" loading="lazy" decoding="async" style="--s:${storlek}px">`;
const inteMobil = (p) => (p.mobil === false ? `<span class="inte-mobil">${ikon("nomob")}Inte för mobil</span>` : "");
const knapp = (p, klass = "pill") => (p.lank ? `<a class="${klass}" href="${esc(p.lank)}">${verbFor(p)}<span class="sr"> ${esc(p.namn)}</span></a>` : `<span class="${klass} av">Snart</span>`);
const data = (p) => `data-typ="${p.typ}" data-amne="${esc(amnen(p).join("|"))}" data-genre="${esc(p.spelgenre || "")}" data-mobil="${p.mobil === false ? "nej" : "ja"}" data-sok="${esc([p.namn, p.ingress, p.genre, ...amnen(p), p.spelgenre].join(" ").toLowerCase())}"`;

function huvud(titel, beskrivning, bild, extra = "") {
  return `<!doctype html>
<html lang="sv">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(titel)}</title>
  <meta name="description" content="${esc(beskrivning)}">
  <meta property="og:title" content="${esc(titel)}">
  <meta property="og:description" content="${esc(beskrivning)}">
  <meta property="og:image" content="${esc(bild)}">
  <meta name="theme-color" content="#F7F5F0">
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/assets/css/typsnitt.css?v=${V}">
  <link rel="stylesheet" href="/assets/css/ljus.css?v=${V}">
  <link rel="stylesheet" href="/assets/css/butik.css?v=${V}">${extra}
</head>`;
}

export function sidhuvud(aktiv) {
  const l = (href, text, id) => `<a href="${href}"${aktiv === id ? ' aria-current="page"' : ""}>${text}</a>`;
  return `
<body class="butik">
  <a class="hoppa" href="#innehall">Hoppa till innehållet</a>
  <header class="sidhuvud">
    <div class="sidhuvud-inre">
      <a class="marke" href="/" aria-label="Palt & pixel, till startsidan">
        <img src="/assets/logo.svg" alt="" width="40" height="32"><span>Palt <em>&amp;</em> pixel</span>
      </a>
      <nav class="meny" aria-label="Huvudmeny">
        ${l("/", "Upptäck", "start")}
        ${l("/spel/", "Spel", "spel")}
        ${l("/appar/", "Appar", "app")}
        ${l("/om/", "Om", "om")}
      </nav>
      <form class="sok-topp" action="/alla/" role="search">
        <label class="sr" for="sok-topp">Sök spel och appar</label>
        ${ikon("sok")}<input id="sok-topp" name="q" type="search" placeholder="Sök spel och appar" autocomplete="off">
      </form>
      <a class="logga-in" href="/konto/" id="konto-lank">Logga in</a>
    </div>
  </header>`;
}

const fot = `
  <footer class="butik-fot">
    <div class="butik-fot-inre">
      <a class="marke" href="/"><img src="/assets/logo.svg" alt="" width="34" height="27"><span>Palt <em>&amp;</em> pixel</span></a>
      <p>Gjort av en lärare från Piteå, verksam i Umeå. Gratis, utan reklam och utan spårning.</p>
      <nav aria-label="Mer">
        <a href="/alla/">Allt</a>
        <a href="/om/">Om och kontakt</a>
        <a href="/integritet/">Integritet</a>
      </nav>
    </div>
  </footer>
  <script src="/assets/js/konfig.js"></script>
  <script src="/assets/js/konto.js?v=${V}"></script>
  <script src="/assets/js/sidor.js?v=${V}" defer></script>
</body>
</html>
`;

// Kort med en riktig skärmbild överst (klippet spelas när man håller muspekaren över)
export function bildkort(p, rubrik = "h3") {
  return `<article class="bildkort" ${data(p)}>
          <a class="bildkort-bild" href="${esc(p.sida)}" tabindex="-1" aria-hidden="true">
            <img src="${esc(p.poster)}" alt="" loading="lazy" decoding="async">
            ${p.klipp ? `<video muted loop playsinline preload="none" data-klipp="${esc(p.klipp)}"></video>` : ""}
          </a>
          <div class="bildkort-rad">
            ${appikon(p, 52)}
            <div class="rad-text">
              <${rubrik} class="rad-namn"><a href="${esc(p.sida)}">${esc(p.namn)}</a></${rubrik}>
              <span class="rad-kat">${esc(kategori(p))}</span>
              ${inteMobil(p)}
            </div>
            ${knapp(p)}
          </div>
          <p class="bildkort-text">${esc(p.ingress)}</p>
        </article>`;
}

// En rad i en lista: ikon, namn, kategori och knapp
function listrad(p, rubrik = "h3") {
  return `<li class="listrad" ${data(p)}>
          ${appikon(p, 64)}
          <div class="rad-text">
            <${rubrik} class="rad-namn"><a href="${esc(p.sida)}">${esc(p.namn)}</a></${rubrik}>
            <span class="rad-kat">${esc(kategori(p))}</span>
            ${inteMobil(p)}
          </div>
          ${knapp(p)}
        </li>`;
}

function utvaldkort(p, etikett, rubrik, text) {
  return `<article class="utvaldkort">
        <img src="${esc(p.poster)}" alt="" loading="eager" decoding="async">
        ${p.klipp ? `<video muted loop playsinline preload="none" data-klipp="${esc(p.klipp)}"></video>` : ""}
        <div class="utvaldkort-text">
          <span class="etikett">${esc(etikett)}</span>
          <h2><a href="${esc(p.sida)}">${esc(rubrik)}</a></h2>
          <p>${esc(text)}</p>
          <div class="utvaldkort-rad">
            ${appikon(p, 44)}
            <div class="rad-text"><span class="rad-namn">${esc(p.namn)}</span><span class="rad-kat">${esc(kategori(p))}${p.mobil === false ? " · Inte för mobil" : ""}</span></div>
            ${knapp(p, "pill pill-vit")}
          </div>
        </div>
      </article>`;
}

function del(rubrik, under, lankText, lank, innehall, id) {
  return `<section class="del" aria-labelledby="${id}">
      <div class="del-huvud">
        <h2 id="${id}">${rubrik}</h2>
        ${under ? `<span>${under}</span>` : ""}
        ${lank ? `<a href="${lank}">${lankText}${ikon("pil")}</a>` : ""}
      </div>
      ${innehall}
    </section>`;
}

function filter(medGenre) {
  const chip = (grupp, varde, text = varde) => `<button type="button" class="chip" data-filter="${grupp}" data-varde="${esc(varde)}" aria-pressed="false">${esc(text)}</button>`;
  return `<div class="filter" data-filtrera>
      <label class="sok-falt"><span class="sr">Sök</span>${ikon("sok")}<input type="search" placeholder="Sök på namn eller ämne" data-sok></label>
      <div class="chip-rad" role="group" aria-label="Ämne"><span class="chip-etikett">Ämne</span>${AMNEN.map((a) => chip("amne", a)).join("")}</div>
      ${medGenre ? `<div class="chip-rad" role="group" aria-label="Genre"><span class="chip-etikett">Genre</span>${GENRER.map((g) => chip("genre", g)).join("")}</div>` : ""}
      <div class="chip-rad"><span class="chip-etikett">Visa</span><button type="button" class="chip" data-filter="mobil" data-varde="ja" aria-pressed="false">Bara sådant som passar mobil</button><span class="antal" data-antal aria-live="polite"></span></div>
    </div>`;
}

function lista(id, rubrik, ingress, urval, medGenre) {
  const html = huvud(`${rubrik} – Palt & pixel`, ingress, urval[0]?.poster || "/assets/video/julkalender-trailer.jpg")
    + sidhuvud(id) + `
  <main id="innehall" class="butik-sida">
    <div class="sid-topp">
      <h1>${rubrik}</h1>
      <p class="ingress">${ingress}</p>
    </div>
    ${filter(medGenre)}
    <div class="kortrutnat" data-lista>
        ${urval.map((p) => bildkort(p, "h2")).join("\n        ")}
    </div>
    <div class="tomt" data-tomt hidden>
      <p>Inget passar de valen.</p>
      <button type="button" class="pill" data-rensa>Visa allt</button>
    </div>
  </main>` + fot;
  skriv(`${id === "app" ? "appar" : id}/index.html`, html);
}

function projektsida(p) {
  const lika = projekt.filter((q) => q.id !== p.id).sort((a, b) => (b.typ === p.typ) - (a.typ === p.typ)).slice(0, 4);
  const info = [
    ["Typ", TYP[p.typ]],
    ["Ämne", p.typ === "spel" && p.spelgenre ? `${amnen(p).join(", ")} · ${p.spelgenre}` : amnen(p).join(", ")],
    ["Passar för", p.spelare],
    ["Fungerar på", PLATTFORM[p.id] || "Dator, Chromebook, surfplatta och mobil"],
    ["Pris", "Gratis"],
  ];
  const bilder = [
    p.video ? `<video class="galleri-bred" controls playsinline preload="none" poster="${esc(p.poster)}" src="${esc(p.video)}" aria-label="Film om ${esc(p.namn)}"></video>` : `<img class="galleri-bred" src="${esc(p.poster)}" alt="Bild från ${esc(p.namn)}" loading="lazy">`,
    p.skarmbild ? `<img class="${p.format === "stod" ? "galleri-stod" : "galleri-bred"}" src="${esc(p.skarmbild)}" alt="Skärmbild från ${esc(p.namn)}" loading="lazy">` : "",
    p.bild ? `<img class="galleri-bild" src="/${esc(p.bild.replace(/^\//, ""))}" alt="${esc(p.alt || "Skärmbild från " + p.namn)}" loading="lazy">` : "",
  ].join("\n        ");
  const html = huvud(`${p.namn} – Palt & pixel`, p.ingress, p.poster)
    + sidhuvud(p.typ) + `
  <main id="innehall" class="butik-sida appsida">
    <a class="bakat" href="${p.typ === "spel" ? "/spel/" : "/appar/"}" data-tillbaka>${ikon("tillbaka")}${p.typ === "spel" ? "Spel" : "Appar"}</a>
    <section class="app-topp">
      ${appikon(p, 140)}
      <div class="app-topp-text">
        <h1>${esc(p.namn)}</h1>
        <p class="ingress">${esc(p.ingress)}</p>
        ${inteMobil(p)}
        <div class="knapprad">
          ${p.lank ? `<a class="pill pill-stor" href="${esc(p.lank)}">${p.typ === "spel" ? ikon("spela") : ""}${verbFor(p)} ${esc(p.namn)}</a>` : `<span class="pill pill-stor av">Kommer snart</span>`}
          <button type="button" class="pill pill-mjuk" data-kopiera="${esc("https://paltpixel.se" + (p.lank || p.sida))}">${ikon("lank")}Kopiera länk</button>
        </div>
      </div>
    </section>

    <dl class="inforad">
      ${info.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join("\n      ")}
    </dl>

    <section class="galleri" aria-label="Bilder och film">
      <div class="galleri-rad">
        ${bilder}
      </div>
    </section>

    <div class="app-kropp">
      <section class="om-appen">
        <h2>Om ${esc(p.namn)}</h2>
        ${p.beskrivning.map((t) => `<p>${esc(t)}</p>`).join("\n        ")}
        <h2>Det här finns</h2>
        <ul class="bockar">
          ${p.hojdpunkter.map((t) => `<li>${ikon("check")}<span>${esc(t)}</span></li>`).join("\n          ")}
        </ul>
      </section>
      <section class="fler" aria-labelledby="fler-rubrik">
        <h2 id="fler-rubrik">Fler som liknar den här</h2>
        <ul class="lista">
        ${lika.map((q) => listrad(q)).join("\n        ")}
        </ul>
      </section>
    </div>
  </main>` + fot;
  skriv(`projekt/${p.id}/index.html`, html);
}

function startsida() {
  const utvald = projekt.find((p) => p.utvald) || projekt[0];
  const nytt = projekt.find((p) => p.nytt && p !== utvald) || projekt.find((p) => p !== utvald);
  const spel = projekt.filter((p) => p.typ === "spel");
  const klassen = projekt.filter((p) => /klassen|eleven/i.test(p.malgrupp || ""));
  const ovriga = projekt.filter((p) => !klassen.includes(p));
  const html = huvud("Palt & pixel – spel och appar för skolan", "Spel och appar för skolan – och för dig. Gratis, utan reklam och direkt i webbläsaren.", utvald.poster,
    `\n  <link rel="preload" as="image" href="/assets/img/palton.svg">`)
    + sidhuvud("start") + `
  <main id="innehall">
    <section class="hero">
      <img class="hero-bild" src="/assets/img/palton.svg" alt="" width="1440" height="600">
      <div class="hero-kort">
        <h1>Spel och appar för skolan <span>– och för dig.</span></h1>
        <p>Gratis, utan reklam och direkt i webbläsaren. På datorn, Chromebooken och storskärmen.</p>
        <form class="hero-sok" action="/alla/" role="search">
          <label class="sr" for="hero-sok">Vad letar du efter?</label>
          ${ikon("sok")}<input id="hero-sok" name="q" type="search" placeholder="Vad letar du efter?" autocomplete="off">
        </form>
      </div>
    </section>

    <div class="butik-sida start">
      <nav class="chip-rad amnen" aria-label="Ämnen">
        <a class="chip" href="/alla/" aria-current="page">Allt</a>
        ${AMNEN.filter((a) => projekt.some((p) => amnen(p).includes(a))).map((a) => `<a class="chip" href="/alla/?amne=${encodeURIComponent(a)}">${esc(a)}</a>`).join("\n        ")}
      </nav>

      <section class="utvalt" aria-label="Utvalt">
        ${utvaldkort(utvald, "Utvalt i december", utvald.namn === "Julkalendern" ? "Gör december till en gemensam berättelse" : utvald.namn, utvald.ingress)}
        ${nytt ? utvaldkort(nytt, "Nytt", nytt.namn, nytt.ingress) : ""}
      </section>

      ${del("Spel", "Korta pauser och lite tävling", "Alla spel", "/spel/", `<div class="kortrutnat">
        ${spel.map((p) => bildkort(p)).join("\n        ")}
      </div>`, "spel-rubrik")}

      <div class="tva-listor">
        ${del("För klassen", "Till storskärmen och elevernas datorer", "Alla appar", "/appar/", `<ul class="lista">
        ${klassen.map((p) => listrad(p)).join("\n        ")}
        </ul>`, "klassen-rubrik")}
        ${del("För dig och arbetslaget", "Till fikarummet, rasten och köket", "", "", `<ul class="lista">
        ${ovriga.map((p) => listrad(p)).join("\n        ")}
        </ul>`, "dig-rubrik")}
      </div>
    </div>
  </main>` + fot;
  skriv("index.html", html);
}


// Elevsidan (/elev/): stora bilder för de egna eleverna. Innehållet styrs av elev.json.
function elevsida() {
  const elev = JSON.parse(fs.readFileSync(path.join(ROT, "elev.json"), "utf8"));
  let ljud = {};
  try { ljud = JSON.parse(fs.readFileSync(path.join(ROT, "elev", "ljud", "index.json"), "utf8")); } catch (e) { /* inga inspelningar än */ }
  const lyssna = (text, etikett) => ljud[text]
    ? `<button type="button" class="lyssna" data-ljud="/elev/ljud/${ljud[text]}" aria-label="${esc(etikett)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg></button>`
    : "";
  const html = `<!doctype html>
<html lang="sv">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>För eleverna – Palt & pixel</title>
  <meta name="robots" content="noindex">
  <meta name="theme-color" content="#FFF8EC">
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/assets/css/typsnitt.css?v=${V}">
  <link rel="stylesheet" href="/assets/css/elev.css?v=${V}">
</head>
<body>
  <header class="elev-topp">
    <div class="elev-marke"><img src="/assets/logo.svg" alt="" width="34" height="27"><span>Palt &amp; pixel</span></div>
    <div class="elev-halsning">
      <h1>${esc(elev.rubrik)}</h1>
      ${lyssna(elev.lasupp, "Lyssna")}
    </div>
  </header>
  <main class="elev-rutnat">
    ${elev.saker.map((s) => `<article class="elev-kort" style="--farg:${esc(s.farg || "#FFE9A8")}">
      <a href="${esc(s.lank)}" class="elev-lank">
        <img src="${esc(s.bild)}" alt="" loading="eager" decoding="async">
        <span class="elev-namn">${esc(s.namn)}</span>
        <span class="elev-text">${esc(s.text)}</span>
      </a>
      ${lyssna(s.lasupp, "Lyssna: " + s.namn)}
    </article>`).join("\n    ")}
  </main>
  <script>
    try { sessionStorage.setItem("pp_elev", "1"); } catch (e) {}
    let spelar = null;
    document.querySelectorAll("[data-ljud]").forEach((b) => b.addEventListener("click", (e) => {
      e.preventDefault();
      if (spelar) { spelar.pause(); document.querySelectorAll(".lyssna.spelar").forEach((x) => x.classList.remove("spelar")); }
      spelar = new Audio(b.dataset.ljud);
      b.classList.add("spelar");
      spelar.addEventListener("ended", () => b.classList.remove("spelar"));
      spelar.play().catch(() => b.classList.remove("spelar"));
    }));
  </script>
</body>
</html>
`;
  skriv("elev/index.html", html);
}

function skriv(fil, html) {
  const ut = path.join(ROT, fil);
  fs.mkdirSync(path.dirname(ut), { recursive: true });
  fs.writeFileSync(ut, html);
  console.log("skrev", fil);
}

startsida();
elevsida();
lista("spel", "Spel", "Lugna spel, kluringar och quiz – för klassen, fikarummet eller dig själv.", projekt.filter((p) => p.typ === "spel"), true);
lista("app", "Appar", "Verktyg och appar för klassrummet och vardagen.", projekt.filter((p) => p.typ === "app"), false);
lista("alla", "Allt", "Alla spel och appar på ett ställe.", projekt, true);
projekt.forEach(projektsida);
// Dolda projekt får ingen egen sida
for (const p of alla.filter((q) => q.dold)) {
  const dir = path.join(ROT, "projekt", p.id);
  if (fs.existsSync(dir)) { fs.rmSync(dir, { recursive: true }); console.log("tog bort", `projekt/${p.id}/`); }
}
