/* Gränssnittet. Varje telefon ritar det tillstånd som spelledaren skickar. */
"use strict";
(function () {
  const app = document.getElementById("app");
  const statusrad = document.getElementById("status");
  const spara = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} };
  const las = k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const id = las("pp-panik-id") || Math.random().toString(36).slice(2, 10);
  spara("pp-panik-id", id);
  let namn = ""; try { namn = localStorage.getItem("pp-panik-namn") || ""; } catch (e) {}
  const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");

  let klient, kanal, vard = null, kod = "", S = null, senastSvar = 0, ritad = "", tidSlut = 0, tidTotal = 1, uppgift = null, forraSprang = 0, forraOrder = 0;

  /* ljud och vibration */
  let ljud;
  function pip(f, d = 0.09, typ = "triangle") {
    try {
      ljud = ljud || new (window.AudioContext || window.webkitAudioContext)();
      const o = ljud.createOscillator(), g = ljud.createGain();
      o.type = typ; o.frequency.value = f; g.gain.setValueAtTime(0.12, ljud.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ljud.currentTime + d);
      o.connect(g).connect(ljud.destination); o.start(); o.stop(ljud.currentTime + d);
    } catch (e) {}
  }
  const vibrera = m => { try { navigator.vibrate && navigator.vibrate(m); } catch (e) {} };
  let las_;
  async function hallVaken() { try { las_ = await navigator.wakeLock.request("screen"); } catch (e) {} }

  /* nätverk */
  function skickaTillVard(m) {
    m.id = id;
    if (vard) vard.ta(m);
    else if (kanal) kanal.send({ type: "broadcast", event: "till", payload: m });
  }
  const hej = ny => skickaTillVard({ t: "hej", namn, ny });

  function anslut(nyKod, arVard) {
    kod = nyKod;
    const K = window.PP_KONFIG;
    klient = klient || window.supabase.createClient(K.supabaseUrl, K.supabaseAnonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    kanal = klient.channel("panik-" + kod, { config: { broadcast: { self: false } } });
    if (arVard) {
      vard = window.Vard(kod, st => { kanal.send({ type: "broadcast", event: "lage", payload: st }); ta(st); });
      kanal.on("broadcast", { event: "till" }, ({ payload }) => vard.ta(payload));
    } else {
      kanal.on("broadcast", { event: "lage" }, ({ payload }) => ta(payload));
    }
    app.innerHTML = '<p class="laddar">Ansluter …</p>';
    senastSvar = Date.now();
    kanal.subscribe(st => { if (st === "SUBSCRIBED") hej(true); });
    hallVaken();
  }

  setInterval(() => {
    if (!kod) return;
    hej(false);
    const tyst = !vard && Date.now() - senastSvar > 5000;
    statusrad.hidden = !tyst;
    if (tyst) statusrad.textContent = S ? "Tappat kontakten. Värdens telefon måste vara tänd med spelet framme." : `Hittar inte rum ${kod}. Kolla koden.`;
    if (!S && tyst && !document.getElementById("avbryt")) {
      app.innerHTML += '<button class="tyst" id="avbryt">Tillbaka</button>';
      document.getElementById("avbryt").onclick = () => location.href = location.pathname;
    }
  }, 2000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && kod) { hallVaken(); hej(true); } });

  function ta(st) { S = st; senastSvar = Date.now(); statusrad.hidden = true; rita(); }

  /* skärmar */
  const jag = () => S.spelare.find(p => p.id === id);
  const arVard = () => S.spelare[0] && S.spelare[0].id === id;

  function start() {
    const fran = (new URLSearchParams(location.search).get("rum") || "").toUpperCase().slice(0, 4);
    app.innerHTML = `<h1>Panik <em>&amp;</em> Pang</h1><p>Två spel för 2–6 telefoner</p>
      <div class="kort"><input id="namn" maxlength="12" placeholder="Ditt namn" autocomplete="off" value="${esc(namn)}">
      ${fran ? "" : '<button id="skapa">Skapa ett rum</button><p>eller gå med i ett</p>'}
      <input id="kod" maxlength="4" placeholder="Rumskod" autocomplete="off" autocapitalize="characters" value="${esc(fran)}">
      <button class="bla" id="med">Gå med</button></div>
      <p>Den med bäst telefon skapar rummet.</p>`;
    const n = app.querySelector("#namn"), k = app.querySelector("#kod");
    const harNamn = () => {
      namn = n.value.trim();
      if (!namn) { n.focus(); n.classList.remove("fel"); void n.offsetWidth; n.classList.add("fel"); return false; }
      try { localStorage.setItem("pp-panik-namn", namn); } catch (e) {}
      pip(660); return true;
    };
    const skapa = app.querySelector("#skapa");
    if (skapa) skapa.onclick = () => {
      if (!harNamn()) return;
      const T = "ABCDEFGHJKLMNPRSTUVXZ";
      anslut(Array.from({ length: 4 }, () => T[Math.floor(Math.random() * T.length)]).join(""), true);
    };
    app.querySelector("#med").onclick = () => {
      const v = k.value.trim().toUpperCase();
      if (!harNamn()) return;
      if (v.length !== 4) { k.focus(); return; }
      anslut(v, false);
    };
  }

  const lista = extra => `<div class="spelare">${S.spelare.map(p => `<div class="sp${p.borta ? " borta" : ""}" style="--c:${p.farg}">${esc(p.namn)}<small>${extra ? extra(p) : p.id === id ? "du" : "&nbsp;"}</small></div>`).join("")}</div>`;
  const knapp = (sel, fn) => app.querySelectorAll(sel).forEach(b => b.onclick = () => fn(b));
  // Ritar bara om när något som syns har ändrats, snällt mot svaga telefoner.
  function satt(nyckel, html, efter) {
    if (nyckel === ritad) return false;
    ritad = nyckel; app.innerHTML = html; if (efter) efter(); return true;
  }

  function rita() {
    if (!jag()) return satt("full", `<h2>Rummet är fullt</h2>`);
    document.body.classList.toggle("har", S.fas === "spel" && S.spel === "bomb" && S.bomb.hallare === id && !S.bomb.paus);
    if (S.fas === "lobby") return lobby();
    if (S.fas === "slut") return slut();
    if (jag().vantar) return satt("vanta", `<h2>Spel pågår</h2><p>Du är med från nästa omgång.</p>`);
    S.spel === "panik" ? panik() : bomb();
  }

  function lobby() {
    const n = S.spelare.length;
    satt("lobby" + JSON.stringify(S.spelare) , `<h2>Rumskod</h2><div class="kod">${esc(S.kod)}</div>
      ${arVard() ? '<button class="tyst" id="dela">Dela länk</button>' : ""}${lista()}
      ${arVard() ? (n < 2 ? "<p>Väntar på fler …</p>" : `
        <button class="bla val" data-s="panik">Panik på skeppet<small>Ni mot skeppet. Ropa ut era order!</small></button>
        <button class="rod val" data-s="bomb">Bomben<small>Alla mot alla. Lös uppgiften, kasta vidare.</small></button>`)
        : "<p>Väntar på att värden startar …</p>"}`, () => {
      knapp("[data-s]", b => skickaTillVard({ t: "starta", spel: b.dataset.s }));
      knapp("#dela", async b => {
        const url = location.origin + location.pathname + "?rum=" + S.kod;
        try { if (navigator.share) await navigator.share({ url }); else { await navigator.clipboard.writeText(url); b.textContent = "Länken är kopierad"; } } catch (e) {}
      });
    });
  }

  /* --- Panik --- */
  function panik() {
    const P = S.panik;
    if (P.paus) return satt("paus" + P.niva, `<div class="pang">Nivå ${P.niva}</div><p>Läs din order högt. Någon av er har reglaget!</p>`, () => pip(520, .3));
    if (P.meteor) {
      const klar = P.meteor.klara.includes(id);
      tidSlut = Date.now() + P.meteor.kvar; tidTotal = 6000;
      return satt("meteor" + klar, `<div class="larm"><h2>METEORREGN!</h2><p>Alla måste höja skölden</p><div class="tid"><i></i></div>
        <button class="gron" id="skold" ${klar ? "disabled" : ""}>${klar ? "Uppe!" : "SKÖLD"}</button></div>`, () => {
        if (!klar) { pip(220, .5, "sawtooth"); vibrera([150, 80, 150]); }
        knapp("#skold", () => { pip(880); skickaTillVard({ t: "skold" }); });
      });
    }
    const mina = P.paneler[id] || [], o = P.order[id];
    satt("panik" + P.niva + mina.map(s => s.id).join(), `<div class="topp"><span id="niva"></span><span class="skrov" id="skrov"></span></div>
      <div class="mal"><i id="mal"></i></div>
      <div class="kort order"><strong id="order"></strong><div class="tid"><i></i></div></div>
      <div class="panel">${mina.map(s => `<div class="styr"><b>${esc(s.namn)}</b>${
        s.typ === "knapp" ? `<button data-k="${s.id}">Tryck</button>` :
        s.typ === "vaxel" ? `<button data-v="${s.id}"></button>` :
        `<div class="steg">${[0, 1, 2, 3].map(v => `<button data-g="${s.id}" data-n="${v}">${v + 1}</button>`).join("")}</div>`}</div>`).join("")}</div>`, () => {
      const skicka = (sid, varde) => { pip(440, .06); vibrera(20); skickaTillVard({ t: "styr", sid, varde }); };
      knapp("[data-k]", b => skicka(b.dataset.k, 1));
      knapp("[data-v]", b => skicka(b.dataset.v, b.classList.contains("av") ? 1 : 0));
      knapp("[data-g]", b => skicka(b.dataset.g, +b.dataset.n));
    });
    app.querySelector("#niva").textContent = `Nivå ${P.niva} · ${P.poang} poäng`;
    app.querySelector("#skrov").textContent = "◆".repeat(P.skrov) + "◇".repeat(5 - P.skrov);
    app.querySelector("#mal").style.width = (P.klara / P.mal * 100) + "%";
    app.querySelector("#order").textContent = o ? o.text : "…";
    if (o) { tidSlut = Date.now() + o.kvar; tidTotal = o.tid; if (o.nr !== forraOrder) { forraOrder = o.nr; pip(700, .08); } }
    for (const s of mina) {
      const v = app.querySelector(`[data-v="${s.id}"]`);
      if (v) { v.textContent = s.varde ? "PÅ" : "AV"; v.classList.toggle("av", !s.varde); }
      app.querySelectorAll(`[data-g="${s.id}"]`).forEach(b => b.classList.toggle("pa", +b.dataset.n === s.varde));
    }
  }
  (function tick() {
    const i = app.querySelector(".tid i");
    if (i) { const q = Math.max(0, Math.min(1, (tidSlut - Date.now()) / tidTotal)); i.style.transform = `scaleX(${q})`; i.classList.toggle("bratt", q < 0.3); }
    setTimeout(tick, 100);
  })();

  /* --- Bomben --- */
  const r = n => Math.floor(Math.random() * n);
  const blanda = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
  function nyUppgift() {
    const typ = r(4);
    if (typ === 0) return { fraga: "Tryck 1 till 6 i ordning", val: blanda([1, 2, 3, 4, 5, 6]), ordning: 1 };
    if (typ === 1) { const a = 3 + r(9), b = 2 + r(8), s = a + b; return { fraga: `${a} + ${b}`, val: blanda([s, s + 1, s - 1, s + 2, s - 2, s + 10]), ratt: s }; }
    if (typ === 2) {
      const [a, b] = blanda([["🌕", "🌙"], ["🐸", "🐢"], ["🐻", "🐶"], ["⭐", "🌟"], ["🍎", "🍅"]])[0], p = r(9);
      return { fraga: "Hitta den som inte hör dit", val: Array.from({ length: 9 }, (_, i) => i === p ? b : a), ratt: b };
    }
    const ord = ["RÖD", "BLÅ", "GRÖN", "GUL", "LILA", "SVART"], farg = ["#d6203f", "#1565d8", "#14804a", "#c98a00", "#8a2bd6", "#111"];
    const t = r(6), f = (t + 1 + r(5)) % 6;
    return { fraga: "Tryck på FÄRGEN, inte ordet", visa: `<div class="fraga" style="color:${farg[f]};background:#fff6e9;border-radius:12px">${ord[t]}</div>`, val: ord.slice(), ratt: ord[f] };
  }

  function bomb() {
    const B = S.bomb, namnet = x => esc((S.spelare.find(p => p.id === x) || {}).namn || "?");
    const liv = p => `<span class="liv">${"♥".repeat(Math.max(0, B.liv[p.id] || 0)) || "ute"}</span>`;
    if (B.paus && B.sprang) return satt("pang" + B.runda, `<div class="pang">PANG!</div><h2>${B.sprang === id ? "Du sprängdes" : namnet(B.sprang) + " sprängdes"}</h2>${lista(liv)}`, () => {
      pip(70, .8, "sawtooth"); if (B.sprang === id) vibrera(600);
      document.body.classList.remove("blixt"); void document.body.offsetWidth; document.body.classList.add("blixt");
    });
    if (B.paus) return satt("redo", `<div class="pang">Redo?</div><p>Har du bomben: lös uppgiften och kasta den vidare.</p>`);
    if (B.hallare !== id) return satt("annan" + B.hallare + JSON.stringify(B.liv), `<h2>${namnet(B.hallare)} har bomben</h2><p>${B.liv[id] > 0 ? "Håll tummarna …" : "Du är ute. Heja på!"}</p>${lista(liv)}`);
    const nyckel = "min" + B.uppg;
    if (ritad === nyckel || ritad === nyckel + "klar") return;
    uppgift = nyUppgift(); ritad = nyckel; pip(300, .2, "square"); vibrera(200);
    ritaUppgift();
  }
  function ritaUppgift() {
    const u = uppgift;
    app.innerHTML = `<div class="bomb"></div><h2>Du har bomben!</h2><div class="kort uppg"><p>${u.ordning || u.visa || isNaN(u.ratt) ? u.fraga : "Vad blir"}</p>
      ${u.visa || ""}${typeof u.ratt === "number" ? `<div class="fraga">${u.fraga}</div>` : ""}
      <div class="rutor">${u.val.map(v => `<button data-s="${v}">${v}</button>`).join("")}</div></div>`;
    let nasta = 1;
    knapp("[data-s]", b => {
      const ok = u.ordning ? +b.dataset.s === nasta : String(b.dataset.s) === String(u.ratt);
      if (!ok) {
        pip(120, .25, "sawtooth"); vibrera(150);
        const kort = app.querySelector(".uppg"), uid = ritad;
        kort.classList.add("fel"); kort.querySelectorAll("button").forEach(x => x.disabled = true);
        return setTimeout(() => { if (ritad === uid) { uppgift = nyUppgift(); ritaUppgift(); } }, 900);
      }
      pip(600 + nasta * 80);
      if (u.ordning && nasta < 6) { nasta++; b.classList.add("klar"); return; }
      kastaVy();
    });
  }
  function kastaVy() {
    const B = S.bomb, mal = S.spelare.filter(p => p.id !== id && !p.borta && B.liv[p.id] > 0);
    const uppg = B.uppg; ritad = "min" + uppg + "klar";
    app.innerHTML = `<div class="bomb"></div><h2>Snabbt! Kasta till:</h2>${mal.map(p => `<button style="background:${p.farg};font-size:1.6rem;padding:22px" data-t="${p.id}">${esc(p.namn)}</button>`).join("")}`;
    knapp("[data-t]", b => { pip(900, .15); skickaTillVard({ t: "kasta", till: b.dataset.t, uppg }); });
  }

  /* --- Slut --- */
  function slut() {
    const s = S.slut, v = s.vinnare && S.spelare.find(p => p.id === s.vinnare);
    satt("slut" + S.nr + arVard(), `${s.spel === "panik"
      ? `<div class="pang">${s.poang} poäng</div><h2>Skeppet gick sönder på nivå ${s.niva}</h2>`
      : `<div class="pang">${v ? esc(v.namn) : "Ingen"} vann!</div>
        <i class="fyrverkeri" style="left:18%;top:14%"></i><i class="fyrverkeri" style="left:78%;top:24%;color:#4cc9f0;animation-delay:.5s"></i><i class="fyrverkeri" style="left:46%;top:8%;color:#ff5470;animation-delay:1s"></i>`}
      ${lista()}${arVard() ? `<button class="gron" id="igen">Spela igen</button><button class="tyst" id="byt">Byt spel</button>` : "<p>Värden väljer vad som händer nu.</p>"}`, () => {
      pip(s.spel === "bomb" ? 880 : 160, .5);
      knapp("#igen", () => skickaTillVard({ t: "starta", spel: s.spel }));
      knapp("#byt", () => skickaTillVard({ t: "lobby" }));
    });
  }

  if (!window.supabase || !window.PP_KONFIG) app.innerHTML = "<p class='laddar'>Kunde inte ladda. Ladda om sidan.</p>";
  else start();
})();
