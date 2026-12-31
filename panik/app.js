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

  let klient, kanal, vard = null, kod = "", S = null, senastSvar = 0, ritad = "", tidSlut = 0, tidTotal = 1, uppgift = null, forraOrder = 0, tv = null;

  /* ljud och vibration */
  const Musik = window.Musik;
  const pip = (f, d, typ) => Musik.pip(f, d, typ);
  const ljudknapp = document.getElementById("ljud");
  const visaLjud = () => { ljudknapp.classList.toggle("av", Musik.tyst); ljudknapp.setAttribute("aria-label", Musik.tyst ? "Slå på ljudet" : "Stäng av ljudet"); };
  ljudknapp.onclick = () => { Musik.vaxla(); visaLjud(); };
  visaLjud();

  /* figurer och effekter */
  const gubbe = (c, extra = "") => `<svg class="gubbe ${extra}" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6V2" stroke="${c}" stroke-width="3"/><circle cx="32" cy="3" r="3" fill="${c}"/><rect x="10" y="44" width="44" height="18" rx="9" fill="${c}"/><circle cx="32" cy="28" r="23" fill="#f4f1ff"/><rect x="14" y="16" width="36" height="25" rx="12" fill="#1b1440"/><g class="ogon" fill="${c}"><circle cx="24" cy="28" r="4"/><circle cx="40" cy="28" r="4"/></g><path d="M27 35q5 4 10 0" stroke="${c}" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M18 21q4-4 10-4" stroke="#fff8" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>`;
  const raket = `<svg class="raket" viewBox="0 0 80 130" aria-hidden="true"><path class="laga" d="M28 96Q40 135 52 96Z" fill="#ff9f43"/><path class="laga" d="M33 96Q40 118 47 96Z" fill="#ffe27a"/><path d="M22 66L4 102l22-9zM58 66l18 36-22-9z" fill="#ff5470"/><path d="M40 4C66 28 62 74 54 96H26C18 74 14 28 40 4z" fill="#f4f1ff"/><path d="M40 4c10 9 16 20 18 30H22C24 24 30 13 40 4z" fill="#ff5470"/><circle cx="40" cy="55" r="13" fill="#4cc9f0" stroke="#3b3170" stroke-width="5"/></svg>`;
  const bombbild = (extra = "") => `<svg class="bomb ${extra}" viewBox="0 0 120 120" aria-hidden="true"><path d="M76 30q6-22 28-18" stroke="#d9a35b" stroke-width="5" fill="none" stroke-linecap="round"/><g class="gnista"><path d="M104 0l4 8 9-3-5 8 8 5-10 1 1 10-7-7-7 7 1-10-10-1 8-5-5-8 9 3z" fill="#ffc53d"/><circle cx="104" cy="13" r="4" fill="#fff"/></g><rect x="62" y="22" width="24" height="18" rx="4" transform="rotate(35 74 31)" fill="#514a70"/><circle cx="54" cy="70" r="42" fill="#1d1830" stroke="#6d6590" stroke-width="3"/><path d="M24 58q6-18 26-21" stroke="#fff5" stroke-width="7" fill="none" stroke-linecap="round"/><g class="ogon" fill="#fff"><ellipse cx="42" cy="68" rx="8" ry="10"/><ellipse cx="68" cy="68" rx="8" ry="10"/></g><g fill="#1d1830"><circle cx="44" cy="70" r="4"/><circle cx="66" cy="70" r="4"/></g><ellipse cx="55" cy="92" rx="10" ry="7" fill="#ff5470"/></svg>`;
  function effekt(html, tid = 900) {
    const d = document.createElement("div"); d.className = "effekt"; d.innerHTML = html;
    document.body.appendChild(d); setTimeout(() => d.remove(), tid);
  }
  const konfetti = () => effekt(Array.from({ length: 36 }, (_, i) => `<i class="konf" style="left:${Math.random() * 100}%;background:${["#ffc53d", "#4cc9f0", "#3ddc97", "#ff5470", "#c77dff"][i % 5]};animation-delay:${Math.random() * .9}s"></i>`).join(""), 4200);
  function skakaOm() { app.classList.remove("skaka"); void app.offsetWidth; app.classList.add("skaka"); }
  const vibrera = m => { try { navigator.vibrate && navigator.vibrate(m); } catch (e) {} };
  let las_;
  async function hallVaken() { try { las_ = await navigator.wakeLock.request("screen"); } catch (e) {} }

  /* nätverk */
  function skickaTillVard(m) {
    m.id = id;
    if (vard) vard.ta(m);
    else if (kanal) kanal.send({ type: "broadcast", event: "till", payload: m });
  }
  const hej = ny => { if (!tv) skickaTillVard({ t: "hej", namn, ny }); };

  function anslut(nyKod, arVard, somTv) {
    kod = nyKod;
    const K = window.PP_KONFIG;
    klient = klient || window.supabase.createClient(K.supabaseUrl, K.supabaseAnonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    kanal = klient.channel("panik-" + kod, { config: { broadcast: { self: false } } });
    if (arVard) {
      vard = window.Vard(kod, st => { kanal.send({ type: "broadcast", event: "lage", payload: st }); ta(st); }, somTv);
      kanal.on("broadcast", { event: "till" }, ({ payload }) => vard.ta(payload));
    } else {
      kanal.on("broadcast", { event: "lage" }, ({ payload }) => ta(payload));
    }
    if (somTv) { document.body.classList.add("tv"); tv = window.Tv(app, { gubbe, raket, bombbild, esc, effekt, konfetti, pip }); }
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
    if (tyst) statusrad.textContent = S ? "Tappat kontakten. Spelet måste vara framme på TV:n eller värdens telefon." : `Hittar inte rum ${kod}. Kolla koden.`;
    if (!S && tyst && !document.getElementById("avbryt")) {
      app.innerHTML += '<button class="tyst" id="avbryt">Tillbaka</button>';
      document.getElementById("avbryt").onclick = () => location.href = location.pathname;
    }
  }, 2000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && kod) { hallVaken(); hej(true); } });

  function ta(st) { S = st; senastSvar = Date.now(); statusrad.hidden = true; rita(); }

  /* skärmar */
  const jag = () => S.spelare.find(p => p.id === id);
  const arVard = () => S.ledare === id;

  function start() {
    const fran = (new URLSearchParams(location.search).get("rum") || "").toUpperCase().slice(0, 4);
    app.innerHTML = `${raket}<h1>Panik <em>&amp;</em> Pang</h1><p>Två spel för 2–6 telefoner</p>
      <div class="kort"><input id="namn" maxlength="12" placeholder="Ditt namn" autocomplete="off" value="${esc(namn)}">
      ${fran ? "" : '<button id="skapa">Skapa ett rum</button><p>eller gå med i ett</p>'}
      <input id="kod" maxlength="4" placeholder="Rumskod" autocomplete="off" autocapitalize="characters" value="${esc(fran)}">
      <button class="bla" id="med">Gå med</button></div>
      ${fran ? "" : '<button class="gron" id="somtv">Visa spelet på TV</button>'}<p>Med TV: öppna sidan där och tryck på knappen ovanför. Utan TV: den bästa telefonen skapar rummet.</p>`;
    const n = app.querySelector("#namn"), k = app.querySelector("#kod");
    const harNamn = () => {
      namn = n.value.trim();
      if (!namn) { n.focus(); n.classList.remove("fel"); void n.offsetWidth; n.classList.add("fel"); return false; }
      try { localStorage.setItem("pp-panik-namn", namn); } catch (e) {}
      pip(660); return true;
    };
    const T = "ABCDEFGHJKLMNPRSTUVXZ";
    const nyKod = () => Array.from({ length: 4 }, () => T[Math.floor(Math.random() * T.length)]).join("");
    const skapa = app.querySelector("#skapa");
    if (skapa) skapa.onclick = () => { if (harNamn()) anslut(nyKod(), true); };
    const somTv = app.querySelector("#somtv");
    if (somTv) somTv.onclick = () => anslut(nyKod(), true, true);
    app.querySelector("#med").onclick = () => {
      const v = k.value.trim().toUpperCase();
      if (!harNamn()) return;
      if (v.length !== 4) { k.focus(); return; }
      anslut(v, false);
    };
  }

  const lista = extra => `<div class="spelare">${S.spelare.map((p, i) => `<div class="sp${p.borta ? " borta" : ""}" style="--c:${p.farg};--i:${i}">${gubbe(p.farg)}<b>${esc(p.namn)}</b><small>${extra ? extra(p) : p.id === id ? "du" : "&nbsp;"}</small></div>`).join("")}</div>`;
  const knapp = (sel, fn) => app.querySelectorAll(sel).forEach(b => b.onclick = () => fn(b));
  // Ritar bara om när något som syns har ändrats, snällt mot svaga telefoner.
  function satt(nyckel, html, efter) {
    if (nyckel === ritad) return false;
    ritad = nyckel; app.innerHTML = html; if (efter) efter(); return true;
  }

  let forraSkrov = 5, forraPoang = 0, fest = 0;
  function rita() {
    if (tv) return tv(S);
    Musik.baraEffekter(S.tv);
    if (S.panik && S.fas === "spel") {
      if (S.panik.skrov < forraSkrov) { skakaOm(); effekt('<div class="slag"></div>', 500); pip(90, .4, "sawtooth"); vibrera(250); }
      else if (S.panik.poang > forraPoang) { effekt('<div class="plus">+1</div>'); pip(990, .12); }
      forraSkrov = S.panik.skrov; forraPoang = S.panik.poang;
    } else { forraSkrov = 5; forraPoang = 0; }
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
    if (P.paus) return satt("paus" + P.niva, `${raket}<div class="pang">Nivå ${P.niva}</div><p>Läs din order högt. Någon av er har reglaget!</p><div class="nedrakning"><b>3</b><b>2</b><b>1</b></div>`, () => pip(520, .3));
    if (P.meteor) {
      const klar = P.meteor.klara.includes(id);
      tidSlut = Date.now() + P.meteor.kvar; tidTotal = 6000;
      return satt("meteor" + klar, `<div class="larm"><div class="meteorer"><i></i><i></i><i></i></div><h2>METEORREGN!</h2><p>Alla måste höja skölden</p><div class="tid"><i></i></div>
        <button class="gron" id="skold" ${klar ? "disabled" : ""}>${klar ? "Uppe!" : "SKÖLD"}</button></div>`, () => {
        if (!klar) { pip(220, .5, "sawtooth"); vibrera([150, 80, 150]); }
        knapp("#skold", () => { pip(880); skickaTillVard({ t: "skold" }); });
      });
    }
    const mina = P.paneler[id] || [], o = P.order[id];
    satt("panik" + P.niva + mina.map(s => s.id).join(), `<div class="topp"><span id="niva"></span><span class="skrov" id="skrov"></span></div>
      <div class="mal"><i id="mal"></i></div>
      <div class="kort order"><strong id="order"></strong><div class="tid"><i></i></div></div>
      <div class="panel">${mina.map((s, i) => `<div class="styr f${i}"><b>${esc(s.namn)}</b>${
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
    return { fraga: "Vilken FÄRG har bokstäverna?", visa: `<div class="fargord" style="color:${farg[f]}">${ord[t]}</div>`, val: ord.slice(), farger: farg, ratt: ord[f] };
  }

  function bomb() {
    const B = S.bomb, namnet = x => esc((S.spelare.find(p => p.id === x) || {}).namn || "?");
    const liv = p => `<span class="liv">${"♥".repeat(Math.max(0, B.liv[p.id] || 0)) || "ute"}</span>`;
    if (B.paus && B.sprang) return satt("pang" + B.runda, `<div class="small"><i></i><i></i><i></i></div><div class="pang stor">PANG!</div><h2>${B.sprang === id ? "Du sprängdes" : namnet(B.sprang) + " sprängdes"}</h2>${lista(liv)}`, () => {
      pip(70, .8, "sawtooth"); pip(45, 1.1, "square"); skakaOm(); if (B.sprang === id) vibrera(600);
      document.body.classList.remove("blixt"); void document.body.offsetWidth; document.body.classList.add("blixt");
    });
    if (B.paus) return satt("redo", `${bombbild()}<div class="pang">Redo?</div><p>Har du bomben: lös uppgiften och kasta den vidare.</p>`);
    if (B.hallare !== id) return satt("annan" + B.hallare + JSON.stringify(B.liv), `<div class="hallare">${gubbe((S.spelare.find(p => p.id === B.hallare) || {}).farg, "stor")}${bombbild("liten")}</div><h2>${namnet(B.hallare)} har bomben</h2><p>${B.liv[id] > 0 ? "Håll tummarna …" : "Du är ute. Heja på!"}</p>${lista(liv)}`);
    const nyckel = "min" + B.uppg;
    if (ritad === nyckel || ritad === nyckel + "klar") return;
    uppgift = nyUppgift(); ritad = nyckel; pip(300, .2, "square"); vibrera(200);
    ritaUppgift();
  }
  function ritaUppgift() {
    const u = uppgift;
    app.innerHTML = `${bombbild()}<h2>Du har bomben!</h2><div class="kort uppg"><p>${u.ordning || u.visa || isNaN(u.ratt) ? u.fraga : "Vad blir"}</p>
      ${u.visa || ""}${typeof u.ratt === "number" ? `<div class="fraga">${u.fraga}</div>` : ""}
      <div class="rutor">${u.val.map((v, i) => u.farger ? `<button class="prov" style="background:${u.farger[i]}" data-s="${v}" aria-label="${v}"></button>` : `<button data-s="${v}">${v}</button>`).join("")}</div></div>`;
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
    app.innerHTML = `${bombbild()}<h2>Snabbt! Kasta till:</h2>${mal.map(p => `<button class="kast" style="background-color:${p.farg}" data-t="${p.id}">${gubbe(p.farg)}${esc(p.namn)}</button>`).join("")}`;
    knapp("[data-t]", b => { pip(900, .15); pip(300, .3, "sine"); effekt(`<div class="flyger">${bombbild()}</div>`, 600); skickaTillVard({ t: "kasta", till: b.dataset.t, uppg }); });
  }

  /* --- Slut --- */
  function slut() {
    const s = S.slut, v = s.vinnare && S.spelare.find(p => p.id === s.vinnare);
    satt("slut" + S.nr + arVard(), `${s.spel === "panik"
      ? `${raket.replace("raket", "raket trasig")}<div class="pang">${s.poang} poäng</div><h2>Skeppet gick sönder på nivå ${s.niva}</h2>`
      : `${v ? gubbe(v.farg, "vinnare") : ""}<div class="pang">${v ? esc(v.namn) : "Ingen"} vann!</div>
        <i class="fyrverkeri" style="left:18%;top:14%"></i><i class="fyrverkeri" style="left:78%;top:24%;color:#4cc9f0;animation-delay:.5s"></i><i class="fyrverkeri" style="left:46%;top:8%;color:#ff5470;animation-delay:1s"></i>`}
      ${lista()}${arVard() ? `<button class="gron" id="igen">Spela igen</button><button class="tyst" id="byt">Byt spel</button>` : "<p>Värden väljer vad som händer nu.</p>"}`, () => {
      if (fest !== S.nr) { fest = S.nr; if (s.spel === "bomb") konfetti(); }
      knapp("#igen", () => skickaTillVard({ t: "starta", spel: s.spel }));
      knapp("#byt", () => skickaTillVard({ t: "lobby" }));
    });
  }

  if (!window.supabase || !window.PP_KONFIG) app.innerHTML = "<p class='laddar'>Kunde inte ladda. Ladda om sidan.</p>";
  else start();
})();
