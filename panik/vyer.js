/* Skärmarna för regler, Stoppa klockan, Klottret, Tre mot en, resultat och prispall. Samma kod för telefon och TV. */
"use strict";
window.Vyer = function (H) {
  const { app, id, esc, satt, knapp, ljud, vibrera, effekt, konfetti, send, vidStad } = H;
  const har = () => H.tv || !H.S().tv; // ljud som bara ska höras från TV:n när en sådan är med
  const rakna = (ms, steg, forst) => { [0, 1, 2].forEach(i => senare(forst + i * steg, () => { if (har()) ljud("rakna"); })); senare(ms, () => { if (har()) ljud("ga"); }); };
  const Info = window.Info, Bild = window.Bild;
  const spelare = (S, x) => S.spelare.find(p => p.id === x) || { namn: "?", farg: "#b3a9da" };
  const namn = (S, x) => esc(spelare(S, x).namn);
  const tal = t => t.toFixed(2).replace(".", ",");
  const heltal = t => (t % 1 ? String(t).replace(".", ",") : String(t));
  const upprepa = (ms, fn) => { fn(); const i = setInterval(fn, ms); vidStad(() => clearInterval(i)); };
  const senare = (ms, fn) => { const i = setTimeout(fn, ms); vidStad(() => clearTimeout(i)); };
  const chips = (S, text, klass) => `<div class="${H.tv ? "tvrad" : "spelare"}">${S.spelare.map((p, i) => `<div data-p="${p.id}" class="sp ${klass ? klass(p) : ""}${p.borta ? " borta" : ""}" style="--c:${p.farg};--i:${i}">${Bild.gubbe(p.farg)}<b>${esc(p.namn)}</b><small>${text ? text(p) : "&nbsp;"}</small></div>`).join("")}</div>`;
  // Markerar vilka som är klara utan att rita om skärmen.
  const markera = (klara, text) => app.querySelectorAll("[data-p]").forEach(e => {
    const k = klara.includes(e.dataset.p);
    if (k && !e.classList.contains("klar")) { e.classList.add("klar"); e.querySelector("small").textContent = text; if (H.tv) ljud("pop"); }
  });
  const medlemmar = S => S.spelare.map(p => p.id + p.borta).join();

  const strid = window.StridVy(H, { spelare, senare, upprepa });
  const on = window.OnVy(H, { spelare, senare, upprepa }), drag = window.DragVy(H, { spelare, senare, upprepa, strid }), sam = window.SamVy(H, { spelare, senare, upprepa }), LAGSPEL = ["strid", "drag", "boll"], lognvy = window.LognVy ? window.LognVy(H, { spelare, senare, chips, markera, medlemmar, nedrakna: (k, l) => nedrakna(k, l) }) : {};
  // Händelser från spelledaren går till det spel som är igång.
  const handelse = e => { const S = H.S(); (S && S.on ? on : S && S.drag ? drag : S && S.sam ? sam : strid).handelse(e); };

  /* ---------- Regler före spelet ---------- */
  function intro(S) {
    const I = Info.spel[S.spel], jag = S.intro.redo.includes(id);
    const lagspel = LAGSPEL.includes(S.spel) && S.lag;
    satt("intro" + S.nr + medlemmar(S) + (lagspel ? JSON.stringify(S.lag) + S.ledare : ""), `<section class="introd${lagspel ? " medlag" : ""}" style="--f:${I.farg}">
      ${S.mix ? `<div class="delar">${S.mix.lista.map((x, i) => `<i class="${i < S.mix.i ? "gjord" : i === S.mix.i ? "nu" : ""}"></i>`).join("")}</div>` : ""}
      <div class="introbild">${I.bild()}</div><h1>${I.namn}</h1>
      <ol class="regler">${I.regler.map((r, i) => `<li style="--i:${i}">${r}</li>`).join("")}</ol>
      ${H.tv ? '<p id="redotext"></p>' : '<button class="gron stor-knapp" id="redo">Jag är redo</button><button class="tvinga" id="tvinga" hidden></button>'}
      ${lagspel ? `${strid.lagkort(S)}${H.tv ? "" : `<div class="lagknappar">${strid.iLag(S, S.lag[id]).filter(p => !p.borta).length > 1 ? '<button class="liten" id="bytlag">Byt lag</button>' : ""}${S.ledare === id ? `<button class="liten" id="slumpa">Slumpa lagen</button>${S.spelare.some(p => p.bot) ? '<button class="liten" id="motbotar">Vi mot botarna</button>' : ""}` : ""}</div><button class="tyst" id="grafik"></button>`}` : chips(S)}</section>`, () => {
      if (har()) ljud("svep");
      knapp("#bytlag", () => { ljud("pop"); send({ t: "lag" }); });
      const gr = app.querySelector("#grafik"), grText = () => { gr.textContent = strid.arEnkel() ? "Enkel grafik är på. Byt till 3D" : "Hackar det? Byt till enkel grafik"; };
      if (gr) { grText(); gr.onclick = () => { strid.enkel(!strid.arEnkel()); grText(); }; }
      knapp("#motbotar", () => { ljud("pop"); send({ t: "motbotar" }); });
      knapp("#slumpa", () => { ljud("pop"); send({ t: "slumpa" }); });
      knapp("#redo", b => { if (S.spel === "drag" || S.spel === "frys" || S.spel === "takt") window.Skak.fraga(); ljud("redo"); vibrera(20); b.disabled = true; b.textContent = "Väntar på de andra …"; send({ t: "redo" }); });
    });
    const b = app.querySelector("#redo");
    if (b && jag) { b.disabled = true; b.textContent = "Väntar på de andra …"; }
    const inne = S.spelare.filter(p => !p.borta), redo = inne.filter(p => S.intro.redo.includes(p.id)).length, tv = app.querySelector("#tvinga"), rt = app.querySelector("#redotext");
    if (rt) rt.textContent = `${redo} av ${inne.length} är redo`;
    if (tv) {
      tv.hidden = !(redo >= I.min && redo < inne.length && jag && (S.ledare === id || S.intro.alla));
      tv.innerHTML = `Starta nu med ${redo} spelare<small>De andra är med från nästa spel</small>`;
      tv.onclick = () => { ljud("redo"); tv.disabled = true; setTimeout(() => { tv.disabled = false; }, 1500); send({ t: "tvinga" }); };
    }
    markera(S.intro.redo, "redo");
  }

  /* ---------- Stoppa klockan ---------- */
  const TWIST = { vanlig: "Klockan syns i 3 sekunder. Sedan räknar du själv.", takt: "Nu går klockan i fel fart. Lär dig takten innan den försvinner!", ljuger: "Nu börjar klockan ljuga efter 2 sekunder. Lita på dig själv!" };
  function stopp(S) {
    const K = S.stopp, nyckel = "stopp" + S.nr + "-" + K.runda + K.fas;
    if (K.fas === "redo") return satt(nyckel, `<p class="runda">Runda ${K.runda} av ${K.antal}</p><div class="klockram">${Bild.klocka()}</div>
      <h2>Stoppa på</h2><div class="maltid">${heltal(K.mal)}<small> sekunder</small></div><p class="twist">${TWIST[K.typ]}</p>`, () => { if (har()) ljud("svep"); });
    if (K.fas === "gar") {
      satt(nyckel, `<p class="runda">Stoppa på <strong>${heltal(K.mal)}</strong> sekunder</p><div class="siffror" id="siffror">0,00</div>
        ${H.tv ? chips(S) : '<button class="stoppknapp" id="stopp">STOPP</button><p id="stopptext">&nbsp;</p>'}`, () => {
        const fran = performance.now() - K.gatt, vis = app.querySelector("#siffror");
        let stannad = false, lognNr = 0, forraSek = 0;
        if (har()) ljud("ga");
        upprepa(55, () => {
          const ms = performance.now() - fran;
          if (stannad) return;
          if (ms < K.syns) { const sek = Math.floor(ms / 1000 * K.takt); if (sek > forraSek && har()) ljud("tick", { v: 1.4 }); forraSek = sek; vis.textContent = tal(ms / 1000 * K.takt); }
          else if (K.typ === "ljuger") {
            vis.classList.add("ljuger");
            if (++lognNr % 6 === 1) vis.textContent = tal(Math.random() * K.mal * 1.4);
          } else { vis.textContent = "?,??"; vis.classList.add("dold"); }
        });
        const b = app.querySelector("#stopp");
        if (b) b.onpointerdown = () => {
          if (stannad) return;
          stannad = true;
          send({ t: "stopp", runda: K.runda, tid: (performance.now() - fran) / 1000 * K.takt });
          ljud("stopp", { stor: true }); vibrera(80);
          b.disabled = true; b.textContent = "Stoppat!"; vis.textContent = "?,??"; vis.classList.add("dold");
          app.querySelector("#stopptext").textContent = "Var det bra? Vi får se …";
        };
      });
      return markera(Object.keys(K.tider), "stoppat");
    }
    // Resultatet visas som ett lopp där alla stannar där de tryckte.
    satt(nyckel, () => {
      const max = Math.min(K.mal * 1.6, Math.max(K.mal * 1.25, ...Object.values(K.tider).map(t => t * 1.05)));
      const rader = S.spelare.filter(p => !p.vantar);
      const basta = rader.filter(p => K.tider[p.id] != null).sort((a, b) => Math.abs(K.tider[a.id] - K.mal) - Math.abs(K.tider[b.id] - K.mal))[0];
      return `<p class="runda">Rätt tid: <strong>${heltal(K.mal)}</strong> sekunder</p>
        <div class="lopp">${rader.map(p => {
          const t = K.tider[p.id], x = t == null ? 1 : Math.min(1, t / max);
          return `<div class="lrad" style="--c:${p.farg}"><span class="lnamn">${esc(p.namn)}</span>
            <div class="bana"><i class="mallinje" style="left:${K.mal / max * 100}%"></i><div class="lopare" style="transform:translateX(${x * 100}%);animation-duration:${3 * x}s">${Bild.gubbe(p.farg)}</div></div>
            <span class="svar"><b>${t == null ? "–" : tal(t)}</b><small>${t == null ? "för sent" : "+" + (K.givna[p.id] || 0) + " poäng"}</small></span></div>`;
        }).join("")}</div>
        <div class="avslojande"><h2>${basta ? `${esc(basta.namn)} var närmast!` : "Ingen stoppade klockan!"}</h2>
        <p>${rader.slice().sort((a, b) => (K.poang[b.id] || 0) - (K.poang[a.id] || 0)).map(p => `<span style="color:${p.farg}">${esc(p.namn)} ${K.poang[p.id] || 0}</span>`).join(" &nbsp; ")}</p></div>`;
    }, () => {
      if (!har()) return;
      const max = Math.min(K.mal * 1.6, Math.max(K.mal * 1.25, ...Object.values(K.tider).map(t => t * 1.05)));
      S.spelare.filter(p => K.tider[p.id] != null).forEach(p => senare(3000 * Math.min(1, K.tider[p.id] / max), () => ljud("pop", { gap: 0 })));
      senare(3100, () => { ljud(Object.keys(K.tider).length ? "seger" : "fel"); if (Object.keys(K.tider).length) ljud("applad", { v: .8 }); H.damp(.55, 1500); });
    });
  }

  /* ---------- Klottret ---------- */
  const REGEL = { vanlig: "Ni har 20 sekunder på er.", ettstreck: "Extra regel: ett enda streck! Lyfter du fingret är du klar.", blind: "Extra regel: du ser inte vad du ritar!", farg: "Extra regel: alla får bara en färg." };
  const FRAGA = ["Vilken är snyggast?", "Vilken är roligast?"];
  function vag(s) {
    const p = [];
    for (let i = 0; i + 3 < s.length; i += 4) p.push([parseInt(s.substr(i, 2), 36), parseInt(s.substr(i + 2, 2), 36)]);
    if (!p.length) return "";
    let d = `M${p[0][0]} ${p[0][1]}`;
    if (p.length === 1) return d + `l.1 .1`;
    for (let i = 1; i < p.length - 1; i++) d += `Q${p[i][0]} ${p[i][1]} ${(p[i][0] + p[i + 1][0]) / 2} ${(p[i][1] + p[i + 1][1]) / 2}`;
    const sist = p[p.length - 1];
    return d + `L${sist[0]} ${sist[1]}`;
  }
  const teckning = b => `<svg class="teckning" viewBox="0 0 1000 1000">${(b || []).map(s => `<path d="${vag(s[2])}" stroke="${Info.pennor[s[0]] || "#1b1440"}" stroke-width="${s[1] ? 58 : 24}"/>`).join("")}${b && b.length ? "" : '<text x="500" y="520" text-anchor="middle">tomt papper</text>'}</svg>`;
  let ritning = null;
  const lamnaIn = () => {
    if (!ritning || ritning.skickad) return;
    ritning.skickad = true;
    send({ t: "bild", runda: ritning.runda, bild: ritning.streck.filter(s => s[2]) });
  };
  const galleri = (S, K, inne) => {
    const n = K.ordning.length, kol = H.tv ? (n > 4 ? 3 : n) : 2;
    const sida = H.tv ? Math.min(innerWidth * 0.9 / kol - 24, innerHeight * (n > 4 ? 0.3 : 0.52)) : 0;
    return `<div class="galleri" style="grid-template-columns:repeat(${kol},${H.tv ? sida + "px" : "1fr"})">${K.ordning.map((x, i) => inne(x, i)).join("")}</div>`;
  };
  function klotter(S) {
    const K = S.klotter, nyckel = "klotter" + S.nr + "-" + K.runda + K.fas;
    if (K.fas === "ord") return satt(nyckel, `<p class="runda">Runda ${K.runda} av ${K.antal}</p><div class="introbild">${Bild.penna()}</div>
      <h2>Rita</h2><div class="ritord">${esc(K.ord)}</div><p class="twist${K.regel === "vanlig" ? "" : " extra"}">${REGEL[K.regel]}</p>`, () => { if (har()) ljud("svep"); });
    if (K.fas === "rita") {
      if (H.tv) {
        return satt(nyckel + medlemmar(S), `<p class="runda">Rita på telefonen</p><div class="ritord">${esc(K.ord)}</div>
          ${K.regel === "vanlig" ? "" : `<p class="twist extra">${REGEL[K.regel]}</p>`}<div class="sekunder" id="sek"></div><div class="ritar">${chips(S)}</div>`, () => nedrakna(K.kvar, true));
      }
      if (ritning && ritning.nyckel === nyckel && ritning.skickad) return satt(nyckel + "klar", `<div class="introbild">${Bild.penna()}</div><h2>Pennan ner!</h2>`);
      return satt(nyckel, `<div class="ritrad"><b>${esc(K.ord)}</b><span class="sekunder" id="sek"></span></div>
        <div class="papper" id="papper"><canvas id="duk"></canvas>${K.regel === "blind" ? '<span class="blindtext">Du ritar i blindo</span><i id="prick"></i>' : ""}</div>
        <div class="pennor">${K.regel === "farg" ? "" : Info.pennor.map((c, i) => `<button class="pennval${i ? "" : " vald"}" style="background:${c}" data-f="${i}" aria-label="Färg ${i + 1}"></button>`).join("")}</div>
        <div class="verktyg"><button id="tjock">Tjock penna</button>${K.regel === "ettstreck" ? "" : '<button id="angra">Ångra</button>'}</div>`, () => { startaRitning(K, nyckel); nedrakna(K.kvar, false); senare(K.kvar, () => { lamnaIn(); H.ritaOm(); }); });
    }
    if (K.fas === "samla") { lamnaIn(); return satt(nyckel, `<div class="introbild">${Bild.penna()}</div><h2>Pennan ner!</h2>`, () => { if (har()) ljud("klocka"); vibrera(120); }); }
    if (K.fas === "rosta") {
      const roster = K.roster[K.varv], min = roster[id], med = K.ordning.includes(id);
      if (K.ordning.length === 2 && med && !H.tv) {
        const andra = K.ordning.find(x => x !== id);
        satt(nyckel + K.varv, `<p class="runda">${esc(K.ord)}</p><h2>${K.varv ? "Hur rolig är bilden?" : "Hur snygg är bilden?"}</h2>
          <div class="tavla ensam">${teckning(K.bilder[andra])}<b>${namn(S, andra)}</b></div><div class="betyg">${[1, 2, 3, 4, 5].map(n => `<button data-b="${n}" aria-label="${n} av 5">★</button>`).join("")}</div><p id="rostat"></p>`, () => {
          ljud("order");
          knapp("[data-b]", b => {
            const n = +b.dataset.b; ljud("plock", { takt: .8 + n * .13 }); vibrera(25);
            app.querySelectorAll("[data-b]").forEach(x => { x.disabled = true; x.classList.toggle("pa", +x.dataset.b <= n); });
            send({ t: "rost", runda: K.runda, varv: K.varv, pa: andra, betyg: n });
          });
        });
        app.querySelector("#rostat").textContent = min ? "Väntar på den andra …" : "Tryck på en stjärna";
        return;
      }
      satt(nyckel + K.varv, `<p class="runda">${esc(K.ord)}</p><h2>${K.ordning.length === 2 ? (K.varv ? "Hur roliga är bilderna?" : "Hur snygga är bilderna?") : FRAGA[K.varv]}</h2>
        ${galleri(S, K, (x, i) => `<${H.tv ? "div" : `button data-r="${x}" ${x === id || !med ? "disabled" : ""}`} class="tavla${x === id && !H.tv ? " min" : ""}" style="--i:${i}">${teckning(K.bilder[x])}<b>${x === id && !H.tv ? "Din" : "ABCDEF"[i]}</b></${H.tv ? "div" : "button"}>`)}
        <p id="rostat"></p>`, () => {
        if (har()) ljud("order");
        knapp("[data-r]", b => {
          if (app.querySelector(".tavla.vald")) return;
          b.classList.add("vald"); ljud("ratt"); vibrera(25);
          app.querySelectorAll(".tavla").forEach(x => { x.disabled = true; });
          send({ t: "rost", runda: K.runda, varv: K.varv, pa: b.dataset.r });
        });
      });
      const n = Object.keys(roster).length;
      app.querySelector("#rostat").textContent = !H.tv && !min && med ? "Tryck på din favorit" : `${n} av ${K.ordning.length} har röstat`;
      return;
    }
    satt(nyckel, () => {
      const summa = x => K.givna[x] ? K.givna[x][0] + K.givna[x][1] : 0, flest = Math.max(1, ...K.ordning.map(summa));
      return `<h2 class="undan">${esc(K.ord)}</h2>${galleri(S, K, (x, i) => `<div class="tavla${summa(x) === flest ? " bast" : ""}" style="--i:${i};--c:${spelare(S, x).farg}">${teckning(K.bilder[x])}<b>${namn(S, x)}</b><small>${K.givna[x] ? `Snygg ${K.givna[x][0]} · Rolig ${K.givna[x][1]}` : ""}</small></div>`)}`;
    }, () => { if (har()) { ljud("applad"); ljud("niva"); H.damp(.6, 1300); } });
  }
  function nedrakna(kvar, medLjud) {
    const slut = Date.now() + kvar, e = app.querySelector("#sek");
    let forra = null;
    upprepa(150, () => {
      const s = Math.max(0, Math.ceil((slut - Date.now()) / 1000));
      if (s === forra) return;
      forra = s; e.textContent = s; e.classList.toggle("bratt", s <= 5);
      if (s <= 5 && s && (medLjud || har())) ljud("sista");
    });
  }
  function startaRitning(K, nyckel) {
    const papper = app.querySelector("#papper"), duk = app.querySelector("#duk"), prick = app.querySelector("#prick");
    const sida = Math.floor(Math.min(app.clientWidth - 28, innerHeight - 250));
    const skala = Math.min(2, window.devicePixelRatio || 1);
    papper.style.width = papper.style.height = sida + "px";
    duk.width = duk.height = sida * skala;
    const c = duk.getContext("2d"), blind = K.regel === "blind", q = sida * skala / 1000;
    ritning = { nyckel, runda: K.runda, streck: [], skickad: false };
    let farg = K.regel === "farg" ? K.farg : 0, tjock = 0, p = null, s = null, antal = 0;
    c.lineCap = c.lineJoin = "round";
    const stil = x => { c.strokeStyle = c.fillStyle = Info.pennor[x[0]]; c.lineWidth = (x[1] ? 58 : 24) * q; };
    const koda = v => ("0" + Math.max(0, Math.min(999, Math.round(v))).toString(36)).slice(-2);
    const punkt = e => { const r = duk.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 1000, (e.clientY - r.top) / r.height * 1000]; };
    let forra, mitt;
    duk.onpointerdown = e => {
      if (p !== null || ritning.skickad || (K.regel === "ettstreck" && ritning.streck.length)) return;
      e.preventDefault(); p = e.pointerId;
      try { duk.setPointerCapture(p); } catch (x) {}
      forra = mitt = punkt(e); s = [farg, tjock, koda(forra[0]) + koda(forra[1])]; ritning.streck.push(s); antal++;
      stil(s);
      if (!blind) { c.beginPath(); c.arc(forra[0] * q, forra[1] * q, c.lineWidth / 2, 0, 7); c.fill(); }
      if (prick) { prick.hidden = false; prick.style.transform = `translate(${forra[0] / 1000 * sida}px,${forra[1] / 1000 * sida}px)`; }
    };
    duk.onpointermove = e => {
      if (e.pointerId !== p || ritning.skickad || antal > 2000) return;
      const n = punkt(e);
      if (Math.abs(n[0] - forra[0]) + Math.abs(n[1] - forra[1]) < 10) return;
      const m = [(forra[0] + n[0]) / 2, (forra[1] + n[1]) / 2];
      if (!blind) { c.beginPath(); c.moveTo(mitt[0] * q, mitt[1] * q); c.quadraticCurveTo(forra[0] * q, forra[1] * q, m[0] * q, m[1] * q); c.stroke(); }
      if (prick) prick.style.transform = `translate(${n[0] / 1000 * sida}px,${n[1] / 1000 * sida}px)`;
      s[2] += koda(n[0]) + koda(n[1]); antal++; forra = n; mitt = m;
    };
    duk.onpointerup = duk.onpointercancel = e => {
      if (e.pointerId !== p) return;
      p = null;
      // Ett oavsiktligt tryck ska inte förstöra rundan med bara ett streck.
      if (K.regel === "ettstreck" && s[2].length < 24) { ritning.streck.pop(); c.clearRect(0, 0, duk.width, duk.height); return; }
      if (!blind) { c.beginPath(); c.moveTo(mitt[0] * q, mitt[1] * q); c.lineTo(forra[0] * q, forra[1] * q); c.stroke(); }
    };
    knapp("[data-f]", b => { farg = +b.dataset.f; app.querySelectorAll("[data-f]").forEach(x => x.classList.toggle("vald", x === b)); ljud("plock", { takt: .85 + farg * .08 }); });
    knapp("#tjock", b => { tjock = tjock ? 0 : 1; b.classList.toggle("vald", !!tjock); b.textContent = tjock ? "Smal penna" : "Tjock penna"; });
    knapp("#angra", () => {
      if (p !== null) return;
      ritning.streck.pop(); c.clearRect(0, 0, duk.width, duk.height);
      if (!blind) ritning.streck.forEach(x => { stil(x); c.save(); c.scale(q, q); c.lineWidth = x[1] ? 58 : 24; c.stroke(new Path2D(vag(x[2]))); c.restore(); });
    });
  }

  /* ---------- Tre mot en ---------- */
  let bana = null, forraFrusna = [], forraSamlade = 0;
  function byggBana(plats, S, bredd) {
    const J = S.jakt, A = Info.arena, k = bredd / A.b, fig = {}, sten = {};
    plats.style.width = bredd + "px"; plats.style.height = bredd * A.h / A.b + "px";
    const satt_ = (e, x, y, d) => { e.style.width = e.style.height = d * k + "px"; e.style.transform = `translate(${(x - d / 2) * k}px,${(y - d / 2) * k}px)`; };
    J.hinder.forEach(h => { const e = document.createElement("div"); e.className = "hinder"; e.innerHTML = Bild.sten; satt_(e, h[0], h[1], h[2] * 2.15); plats.appendChild(e); });
    let senast = performance.now(), igang = true;
    const M = window.Mjuk(H), JK = window.Jakt, borjar = performance.now() + Math.max(0, J.nedrakning || 0);
    function rita() {
      if (!igang) return;
      const nu = performance.now(), dt = Math.min(0.1, (nu - senast) / 1000); senast = nu;
      const pos = H.pos(), ny = M.ny(pos, nu), mjuk = 1 - Math.exp(-dt * 45);
      for (const [pid, x, y, f, rad, klocka] of pos || []) {
        let g = fig[pid];
        const mon = pid === J.monster, p = spelare(S, pid);
        if (!g) {
          const e = document.createElement("div");
          e.className = "fig" + (mon ? " arMonster" : "") + (pid === id ? " jag" : "");
          e.style.setProperty("--c", p.farg);
          e.innerHTML = `<div class="kropp">${mon ? Bild.monster(p.farg) : Bild.gubbe(p.farg)}<i class="slem"><u></u></i></div><span>${esc(p.namn)}</span>`;
          const d = mon ? 19 : 12; e.style.width = e.style.height = d * k + "px";
          plats.appendChild(e); g = fig[pid] = { e, d, x, y, r_: 0, f: -1, r: -1, u: e.querySelector("u") };
        }
        if (H.vard) { g.x += (x - g.x) * mjuk; g.y += (y - g.y) * mjuk; }
        else if (pid === id && !(f & 9)) {
          // Den egna figuren går direkt i telefonen, med samma regler som hos spelledaren.
          if (ny) M.jamfor(g, x, y, klocka);
          const v = nu > borjar ? JK.fart(J, mon, nu < spak.rusar) : 0, [rx, ry] = M.ratta(dt), q = { x: g.x, y: g.y, r: mon ? 7 : 4.2 };
          JK.flytta(q, spak.x * v * dt + rx, spak.y * v * dt + ry, J, A); g.x = q.x; g.y = q.y; M.minns(nu, g); M.glom(pid);
        } else {
          if (ny) M.lagg(pid, x, y);
          const p = M.las(pid) || { x, y }; if (pid === id) { M.nolla(); g.x += (x - g.x) * mjuk; g.y += (y - g.y) * mjuk; } else { g.x = p.x; g.y = p.y; }
        }
        g.e.style.transform = `translate(${(g.x - g.d / 2) * k}px,${(g.y - g.d / 2) * k}px)`;
        if (g.f !== f) { g.f = f; g.e.classList.toggle("frusen", !!(f & 1)); g.e.classList.toggle("skyddad", !!(f & 2)); g.e.classList.toggle("rusar", !!(f & 4)); g.e.classList.toggle("yr", !!(f & 8)); }
        if (g.r !== rad) { g.r = rad; g.u.style.transform = `scaleX(${rad / 10})`; }
      }
      requestAnimationFrame(rita);
    }
    vidStad(() => { igang = false; bana = null; });
    requestAnimationFrame(rita);
    return {
      kristaller(lista) {
        const kvar = lista.map(q => q[2]);
        Object.keys(sten).forEach(n => { if (!kvar.includes(+n)) { const e = sten[n]; delete sten[n]; e.classList.add("tagen"); setTimeout(() => e.remove(), 350); } });
        lista.forEach(q => { if (!sten[q[2]]) { const e = document.createElement("div"); e.className = "kristall"; e.innerHTML = `<i>${Bild.kristall}</i>`; satt_(e, q[0], q[1], 7); plats.appendChild(e); sten[q[2]] = e; } });
      }
    };
  }
  const spak = { x: 0, y: 0, rusar: 0 };
  function byggSpak() {
    const zon = app.querySelector("#zon"), bas = app.querySelector("#bas"), knopp = app.querySelector("#knopp"), rusa = app.querySelector("#rusa");
    let p = null, cx = 0, cy = 0, sant = 0, sista = "0,0";
    function skicka(tvinga) {
      const nyckel = spak.x.toFixed(2) + "," + spak.y.toFixed(2), t = performance.now(), gar = spak.x || spak.y;
      if (nyckel === sista ? !(gar && t - sant > 400) : !tvinga && t - sant < H.takt()) return;
      sant = t; sista = nyckel; send({ t: "ror", x: +spak.x.toFixed(2), y: +spak.y.toFixed(2), n: Math.round(t) }, true);
    }
    upprepa(16, () => skicka(false));
    zon.onpointerdown = e => {
      if (p !== null) return;
      e.preventDefault(); p = e.pointerId;
      try { zon.setPointerCapture(p); } catch (x) {}
      const r = zon.getBoundingClientRect(); cx = e.clientX; cy = e.clientY;
      bas.style.transform = `translate(${cx - r.left}px,${cy - r.top}px)`; bas.classList.add("pa"); knopp.style.transform = "";
    };
    zon.onpointermove = e => {
      if (e.pointerId !== p) return;
      const dx = e.clientX - cx, dy = e.clientY - cy, l = Math.hypot(dx, dy), m = Math.min(l, 44);
      knopp.style.transform = l ? `translate(${dx / l * m}px,${dy / l * m}px)` : "";
      if (l < 12) { spak.x = spak.y = 0; } else {
        const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 8)) * (Math.PI / 8);
        spak.x = Math.cos(a); spak.y = Math.sin(a);
      }
    };
    zon.onpointerup = zon.onpointercancel = e => {
      if (e.pointerId !== p) return;
      p = null; spak.x = spak.y = 0; bas.classList.remove("pa"); knopp.style.transform = ""; skicka(true);
    };
    rusa.onpointerdown = e => {
      e.preventDefault();
      if (rusa.classList.contains("vilar")) return;
      send({ t: "rusa" }, true); spak.rusar = performance.now() + Info.arena.rusa; ljud(H.S().jakt && H.S().jakt.monster === id ? "morr" : "rusa"); vibrera(30);
      rusa.classList.add("vilar"); setTimeout(() => rusa.classList.remove("vilar"), +rusa.dataset.vila);
    };
    vidStad(() => { spak.x = spak.y = spak.rusar = 0; });
  }
  function jakt(S) {
    const J = S.jakt, mon = J.monster === id, m = spelare(S, J.monster);
    const matare = `<div class="matare"><div class="kristallrad"><i>${Bild.kristall}</i><b id="jk"></b></div><div class="sekunder" id="sek"></div></div>`;
    satt("jakt" + J.omgang, `${H.tv
      ? `<div class="jaktv"><div>${matare}</div><div class="arena" id="arena"></div><div class="jstatus" id="jstatus"></div></div>`
      : `${matare}<div class="arena" id="arena"></div>
        <p class="roll" id="roll"></p>
        <div class="styrning${mon ? " mon" : ""}"><div class="zon" id="zon"><span>Dra för att gå</span><div class="bas" id="bas"><i id="knopp"></i></div></div>
        <button id="rusa" data-vila="${mon ? Info.arena.vilaMonster : Info.arena.vilaAstro}">${mon ? "Rusa" : "Spring"}</button></div>`}
      <div class="jaktstart" id="jaktstart">${Bild.monster(m.farg)}<h1>${mon ? "Du är monstret!" : esc(m.namn) + " är monstret!"}</h1>
        <p>${mon ? "Fånga alla innan de har samlat kristallerna." : `Samla ${J.mal} kristaller tillsammans. Fly när monstret kommer!`}</p><div class="nedrakning sen"><b>3</b><b>2</b><b>1</b></div></div>`, () => {
      forraFrusna = []; forraSamlade = 0;
      {
        const e = app.querySelector("#arena");
        bana = byggBana(e, S, H.tv ? Math.min(innerHeight * 0.86 * 4 / 3, innerWidth * 0.62) : Math.min(app.clientWidth - 28, innerHeight * 0.44 * 4 / 3));
      }
      if (!H.tv) byggSpak();
      nedraknaJakt(J);
      if (har() || mon) { ljud("monster", { stor: true }); H.damp(.5, 900); } if (mon) vibrera([100, 60, 100, 60, 300]);
      rakna(Math.max(0, J.nedrakning), 1070, Math.max(0, J.nedrakning - 3250));
      senare(Math.max(0, J.nedrakning), () => { const e = app.querySelector("#jaktstart"); if (e) e.classList.add("bort"); });
    });
    if (bana) bana.kristaller(J.kristaller);
    app.querySelector("#jk").textContent = `${J.samlade}/${J.mal}`;
    if (J.samlade > forraSamlade && (H.tv || !S.tv)) ljud("kristall");
    const nya = J.frusna.filter(x => !forraFrusna.includes(x));
    if (J.frusna.length < forraFrusna.length && (har() || forraFrusna.includes(id) && !J.frusna.includes(id))) ljud("loss");
    if (nya.length) {
      if (har()) { ljud("fast", { stor: true }); H.skaka(); } else if (nya.includes(id) || mon) ljud("fast");
      if (nya.includes(id)) vibrera([200, 80, 200]);
      if (mon) vibrera(120);
    }
    forraFrusna = J.frusna; forraSamlade = J.samlade;
    const jag = J.frusna.includes(id), r = app.querySelector("#roll");
    if (r) {
      r.textContent = mon ? `Fånga dem! ${J.frusna.length} av ${J.antal} fast` : jag ? "Du sitter fast! Ropa på hjälp!" : J.frusna.length ? "En kompis sitter fast. Rör vid den!" : "Samla kristaller!";
      r.classList.toggle("fast", jag);
      app.querySelector(".styrning").classList.toggle("fast", jag);
    }
    const st = app.querySelector("#jstatus");
    if (st) st.innerHTML = S.spelare.filter(p => J.stat[p.id]).map(p => `<div class="jrad${J.frusna.includes(p.id) ? " fast" : ""}${p.borta ? " borta" : ""}" style="--c:${p.farg}">${p.id === J.monster ? Bild.monster(p.farg) : Bild.gubbe(p.farg)}<div><b>${esc(p.namn)}</b><small>${p.id === J.monster ? "monstret" : J.frusna.includes(p.id) ? "sitter fast!" : J.stat[p.id].k + (J.stat[p.id].k === 1 ? " kristall" : " kristaller")}</small></div></div>`).join("");
  }
  function nedraknaJakt(J) {
    const slut = Date.now() + J.kvar, e = app.querySelector("#sek"); let forra = null;
    upprepa(200, () => {
      const s = Math.min(70, Math.max(0, Math.ceil((slut - Date.now()) / 1000)));
      if (s === forra) return;
      forra = s; e.textContent = s; e.classList.toggle("bratt", s <= 10);
      if (s <= 10 && s && har()) ljud("sista");
    });
  }

  /* ---------- Resultat ---------- */
  function rubrik(S) {
    const s = S.slut, vinnare = s.placering.filter(x => x.plats === 1);
    if (s.spel === "panik") return [s.raddat ? "Skeppet är räddat!" : "Skeppet gick sönder", `Nivå ${s.niva} · ${s.poang} poäng tillsammans`, Bild.raket(s.raddat ? "" : "trasig")];
    if (s.sam) return [s.vann ? "Ni klarade det!" : { bar: "Ägget gick sönder", rep: "Repet höll inte", forsvar: "Reaktorn föll", lacker: "Skeppet sprack", grotta: "Mörkret vann" }[s.spel], esc(s.text), `<div class="samres">${Bild[s.spel === "rep" ? "knutna" : s.spel](s.vann ? "vann" : "forlorat")}</div>`];
    if (s.spel === "strid") return [`${strid.lagNamn(s.vann)} vann!`, `${s.poang[s.vann]}–${s.poang[1 - s.vann]}${s.basta.length ? " · Bästa skytt: " + s.basta.map(x => namn(S, x)).join(", ") : ""}`, `<div class="vinnarrad">${s.placering.filter(x => x.lag === s.vann).map(() => Bild.gubbe(strid.LAG[s.vann].farg, "vinnare")).join("")}</div>`];
    if (s.spel === "drag") return [`${strid.lagNamn(s.vann)} vann!`, `${s.poang[s.vann]}–${s.poang[1 - s.vann]} i dragkamp · Starkast: ${s.basta.map(x => namn(S, x)).join(", ")}`, `<div class="vinnarrad">${s.placering.filter(x => x.lag === s.vann).map(() => Bild.gubbe(strid.LAG[s.vann].farg, "vinnare")).join("")}</div>`];
    if (s.spel === "boll") return [`${strid.lagNamn(s.vann)} vann!`, `${s.poang[s.vann]}–${s.poang[1 - s.vann]}${s.basta.length ? " · Flest mål: " + s.basta.map(x => namn(S, x)).join(", ") : ""}`, `<div class="vinnarrad">${s.placering.filter(x => x.lag === s.vann).map(() => Bild.gubbe(strid.LAG[s.vann].farg, "vinnare")).join("")}</div>`];
    if (s.spel === "sabo") { const m = spelare(S, s.sabotor); return [s.vann ? "Besättningen vann!" : `${esc(m.namn)} vann!`, esc(s.text), `<div class="vinnarrad">${s.vann ? s.placering.filter(x => x.id !== s.sabotor).map(x => Bild.gubbe(spelare(S, x.id).farg, "vinnare")).join("") : Bild.gubbe(m.farg, "vinnare")}</div>`]; }
    if (s.spel === "jakt") {
      const m = spelare(S, s.monster);
      return s.vann === "monster" ? [`${esc(m.namn)} vann!`, s.tid ? `Tiden tog slut. Astronauterna fick ${s.samlade} av ${s.mal} kristaller.` : "Monstret fångade alla astronauter.", Bild.monster(m.farg, "vinnare")]
        : ["Astronauterna vann!", "Monstret får gå hungrigt hem.", `<div class="vinnarrad">${vinnare.map(x => Bild.gubbe(spelare(S, x.id).farg, "vinnare")).join("")}</div>`];
    }
    const bild = s.spel === "klotter" && s.basta ? `<div class="masterverk">${teckning(s.basta.bild)}<small>”${esc(s.basta.ord)}” av ${namn(S, s.basta.id)}</small></div>` : `<div class="vinnarrad">${vinnare.slice(0, 3).map(x => Bild.gubbe(spelare(S, x.id).farg, "vinnare")).join("")}</div>`;
    return [vinnare.length === 1 ? `${namn(S, vinnare[0].id)} vann!` : vinnare.length === 2 ? `${namn(S, vinnare[0].id)} och ${namn(S, vinnare[1].id)} vann!` : "Delad seger!", esc(s.text || ""), bild];
  }
  function resultat(S) {
    const s = S.slut, X = S.mix, led = S.ledare === id;
    satt("slut" + S.nr + S.ledare, () => {
      const [rub, under, bild] = rubrik(S);
      return `<section class="resultat">${X ? `<p class="runda">Spel ${X.i + 1} av ${X.lista.length} klart</p>` : ""}
        <div class="resbild">${bild}</div><div class="pang${rub.length > 14 ? " lang" : ""}">${rub}</div>${under ? `<p>${under}</p>` : ""}
        <div class="reslista">${s.placering.map((x, i) => { const p = LAGSPEL.includes(s.spel) ? { namn: spelare(S, x.id).namn, farg: strid.LAG[x.lag].farg } : spelare(S, x.id); return `<div class="res" style="--c:${p.farg};--i:${i}"><em>${x.plats}</em>${s.spel === "jakt" && x.id === s.monster ? Bild.monster(p.farg) : Bild.gubbe(p.farg)}<div><b>${esc(p.namn)}</b><small>${x.text || ""}</small></div>${X ? `<span class="stj">+${x.stj}<i>★</i></span><span class="tot">${X.poang[x.id] || 0}</span>` : ""}</div>`; }).join("")}</div>
        ${H.tv ? `<p>${X ? (X.nasta ? `Nästa spel: <strong>${Info.spel[X.nasta].namn}</strong>` : "Dags för prispallen!") : `<strong>${namn(S, S.ledare)}</strong> väljer vad som händer nu`}</p>`
          : led ? (X ? `<button class="gron" id="nasta">${X.nasta ? "Nästa: " + Info.spel[X.nasta].namn : "Till prispallen"}</button>` : `<button class="gron" id="igen">Spela ${esc(Info.spel[s.spel].namn)} igen</button><button class="tyst" id="byt">Välj annat spel</button>`)
          : `<p>${namn(S, S.ledare)} väljer vad som händer nu.</p>`}</section>`;
    }, () => {
      if (H.firat !== S.nr) { H.firat = S.nr; if (s.sam ? s.vann : s.spel !== "panik" || s.raddat) { konfetti(); if (har()) { ljud("seger", { stor: true }); ljud("jubel", { stor: true }); H.damp(.35, 3000); } } else if (har()) { ljud("forlust", { stor: true }); H.damp(.3, 1800); } }
      knapp("#nasta", () => send({ t: "nasta" }));
      knapp("#igen", () => send({ t: "starta", spel: s.spel }));
      knapp("#byt", () => send({ t: "lobby" }));
    });
  }

  /* ---------- Prispallen ---------- */
  function final(S) {
    satt("final" + S.nr + S.ledare, () => {
      const alla = S.spelare.filter(p => p.id in S.mix.poang).map(p => ({ p, v: S.mix.poang[p.id] })).sort((a, b) => b.v - a.v);
      alla.forEach(x => { x.plats = 1 + alla.filter(y => y.v > x.v).length; });
      const topp = [alla[1], alla[0], alla[2]].filter(Boolean), forst = alla.filter(x => x.plats === 1);
      return `<section class="final"><p class="runda">Prispallen</p><div class="pang lang">${forst.length === 1 ? esc(forst[0].p.namn) + " vann allt!" : forst.map(x => esc(x.p.namn)).join(" och ") + " delar segern!"}</div>
        <div class="pall">${topp.map(x => `<div class="steget p${x.plats}" style="--c:${x.p.farg}">${Bild.gubbe(x.p.farg, x.plats === 1 ? "vinnare" : "")}<b>${esc(x.p.namn)}</b><div class="block"><em>${x.plats}</em><span>${x.v} ★</span></div></div>`).join("")}</div>
        <div class="reslista">${alla.slice(3).map(x => `<div class="res" style="--c:${x.p.farg};--i:0"><em>${x.plats}</em>${Bild.gubbe(x.p.farg)}<div><b>${esc(x.p.namn)}</b></div><span class="tot">${x.v} ★</span></div>`).join("")}</div>
        ${H.tv ? `<p><strong>${namn(S, S.ledare)}</strong> väljer vad som händer nu</p>` : S.ledare === id ? '<button class="gron" id="mer">Kör samma spel igen</button><button class="tyst" id="byt">Till menyn</button>' : `<p>${namn(S, S.ledare)} väljer vad som händer nu.</p>`}</section>`;
    }, () => {
      if (H.firat !== S.nr) {
        H.firat = S.nr;
        if (har()) { H.damp(.12, 9000); senare(150, () => ljud("virvel", { stor: true })); [400, 1300].forEach(t => senare(t, () => ljud("trumslag", { stor: true, v: .8 }))); senare(2200, () => { ljud("trumslag", { stor: true }); ljud("fanfar", { stor: true }); ljud("fyrverkeri", { stor: true }); }); }
        senare(2300, konfetti); senare(4200, konfetti);
      }
      knapp("#mer", () => send({ t: "mix" }));
      knapp("#byt", () => send({ t: "lobby" }));
    });
  }
  return { intro, stopp, klotter, jakt, resultat, final, strid: strid.vy, on: on.vy, drag: drag.vy, bar: sam.vy, rep: sam.vy, forsvar: sam.vy, lacker: sam.vy, grotta: sam.vy, farg: sam.vy, boll: sam.vy, lava: sam.vy, forkl: sam.vy, frys: sam.vy, takt: sam.vy, sabo: sam.vy, logn: lognvy.vy, handelse };
};
