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

  const VERSION = 21;
  let klient, kanal, vard = null, kod = "", S = null, senastSvar = 0, ritad = "", tidSlut = 0, tidTotal = 1, uppgift = null, forraOrder = 0, tv = null, vyer = null, stada = [], pos = null;

  /* ljud och vibration */
  const Musik = window.Musik;
  const ljud = Musik.spela;
  const ljudknapp = document.getElementById("ljud");
  const visaLjud = () => { ljudknapp.classList.toggle("av", Musik.tyst); ljudknapp.setAttribute("aria-label", Musik.tyst ? "Slå på ljudet" : "Stäng av ljudet"); };
  ljudknapp.onclick = () => { Musik.vaxla(); visaLjud(); };
  visaLjud();

  /* figurer och effekter */
  const Bild = window.Bild, Info = window.Info, gubbe = Bild.gubbe, raket = Bild.raket(), bombbild = Bild.bomb;
  function effekt(html, tid = 900) {
    const d = document.createElement("div"); d.className = "effekt"; d.innerHTML = html;
    document.body.appendChild(d); setTimeout(() => d.remove(), tid);
  }
  const konfetti = () => effekt(Array.from({ length: 36 }, (_, i) => `<i class="konf" style="left:${Math.random() * 100}%;background:${["#ffc53d", "#4cc9f0", "#3ddc97", "#ff5470", "#c77dff"][i % 5]};animation-delay:${Math.random() * .9}s"></i>`).join(""), 4200);
  function skakaOm() { app.classList.remove("skaka"); void app.offsetWidth; app.classList.add("skaka"); }
  const vibrera = m => { try { navigator.vibrate && navigator.vibrate(m); } catch (e) {} };
  let las_;
  async function hallVaken() { try { las_ = await navigator.wakeLock.request("screen"); } catch (e) {} }

  /* helskärm på TV:n */
  // Sidan går till helskärm av samma tryck som startar TV-läget. Försvinner helskärmen finns knappen kvar att trycka på.
  const rot = document.documentElement, helknapp = document.getElementById("hel"), begar = rot.requestFullscreen || rot.webkitRequestFullscreen, lamna = document.exitFullscreen || document.webkitExitFullscreen;
  const arHel = () => !!(document.fullscreenElement || document.webkitFullscreenElement), utanRam = () => navigator.standalone === true || ["fullscreen", "standalone"].some(d => window.matchMedia(`(display-mode: ${d})`).matches);
  const arPad = navigator.maxTouchPoints > 1 && /Mac|iPad/.test(navigator.platform || "");
  function helskarm(pa) {
    if (pa === arHel() || (pa && (!begar || utanRam()))) return;
    try { const r = pa ? begar.call(rot, { navigationUI: "hide" }) : lamna.call(document); if (r && r.catch) r.catch(() => {}); } catch (e) {}
  }
  function visaHel() {
    const pa = arHel(); helknapp.hidden = !tv || !begar || (!pa && utanRam());
    helknapp.setAttribute("aria-label", pa ? "Lämna helskärm" : "Visa i helskärm"); document.body.classList.toggle("hel", pa); document.body.classList.toggle("padhel", pa && arPad); // iPaden lägger ett kryss uppe till vänster
  }
  helknapp.onclick = () => helskarm(!arHel());
  ["fullscreenchange", "webkitfullscreenchange"].forEach(h => document.addEventListener(h, () => { visaHel(); setTimeout(() => window.dispatchEvent(new Event("resize")), 250); }));
  // På TV:n göms knappar och muspekare när ingen har rört något på en stund.
  let vila = null;
  const vaken = () => { if (!tv) return; document.body.classList.remove("vilar"); clearTimeout(vila); vila = setTimeout(() => document.body.classList.add("vilar"), 3000); };
  ["pointermove", "pointerdown", "keydown"].forEach(h => document.addEventListener(h, vaken, { passive: true }));

  /* nätverk */
  // Snabba styrsignaler går i en egen kanal per telefon, så att de inte skickas ut till alla andra.
  let egen = null, egenKlar = false;
  const uppkanaler = {}, uppklara = {};

  // Direktkoppling mellan telefonerna och spelledaren. Går den inte att öppna används servern i stället.
  const kopplingar = {};
  let direkt = null, forsok = 0, posTid = 0;
  const oppen = k => !!k && k.dc && k.dc.readyState === "open";
  const samlat = pc => new Promise(r => { if (pc.iceGatheringState === "complete") return r(); const t = setTimeout(r, 2500); pc.addEventListener("icegatheringstatechange", () => { if (pc.iceGatheringState === "complete") { clearTimeout(t); r(); } }); });
  const nyPc = () => new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
  const las_json = f => e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } f(m); };
  async function oppnaDirekt() {
    if (vard || !window.RTCPeerConnection || oppen(direkt) || forsok > 5) return;
    forsok++;
    try {
      if (direkt) direkt.pc.close();
      const pc = nyPc(), dc = pc.createDataChannel("spel"), sc = pc.createDataChannel("snabb", { ordered: false, maxRetransmits: 0 }); direkt = { pc, dc, sc };
      dc.onopen = () => { forsok = 0; };
      dc.onmessage = sc.onmessage = las_json(taPos);
      await pc.setLocalDescription(await pc.createOffer()); await samlat(pc);
      skickaTillVard({ t: "rtc", sdp: pc.localDescription.sdp });
    } catch (e) { direkt = null; }
  }
  async function svaraDirekt(m) {
    if (!window.RTCPeerConnection || !/^[a-z0-9]{1,12}$/.test(m.id) || Object.keys(kopplingar).length > 12) return;
    try {
      if (kopplingar[m.id]) kopplingar[m.id].pc.close();
      const k = kopplingar[m.id] = { pc: nyPc(), dc: null };
      k.pc.ondatachannel = e => { const c = e.channel; if (c.label === "snabb") k.sc = c; else k.dc = c; c.onmessage = las_json(x => { x.id = m.id; tag(x); }); };
      await k.pc.setRemoteDescription({ type: "offer", sdp: m.sdp }); await k.pc.setLocalDescription(await k.pc.createAnswer()); await samlat(k.pc);
      kanal.send({ type: "broadcast", event: "rtc", payload: { till: m.id, sdp: k.pc.localDescription.sdp } });
    } catch (e) { delete kopplingar[m.id]; }
  }
  // Lägen och styrning går i en kanal där gamla paket får försvinna. Ett tappat paket stoppar då inte de som kommer efter.
  const snabbt = (k, s) => { try { const c = k.sc && k.sc.readyState === "open" ? k.sc : k.dc; if (c.bufferedAmount < 12000) c.send(s); } catch (e) {} };
  const sakert = (k, s) => { try { k.dc.send(s); } catch (e) {} };
  const sistNr = {};
  function tag(m) {
    if (m.t === "ping") { const k = kopplingar[m.id]; if (k && oppen(k)) snabbt(k, JSON.stringify({ pong: m.s })); return; }
    if (m.nr) { if (m.nr <= (sistNr[m.id] || 0)) return; sistNr[m.id] = m.nr; } // styrning som kommer i fel ordning
    vard.ta(m);
  }
  let ping = null;
  setInterval(() => { if (oppen(direkt)) snabbt(direkt, JSON.stringify({ t: "ping", s: performance.now() })); else ping = null; }, 1500);
  function taPos(m) {
    if (m.pong) { const d = performance.now() - m.pong; ping = ping === null ? d : ping + (d - ping) * .3; return; }
    if (m.p && !((m.t || 0) < posTid && posTid - m.t < 5000)) { pos = m.p; posTid = m.t || 0; }
    if (vyer && m.h) m.h.forEach(vyer.handelse);
  }
  // Spelledaren skickar ut positioner: ofta till dem med direktkoppling, glesare via servern till resten.
  let handDirekt = [], handNat = [], santDirekt = 0, santNat = 0;
  function sandPos(p, h) {
    const t = Date.now(), n = S ? S.spelare.filter(x => !x.bot).length : 1, saknar = S && S.spelare.some(x => x.id !== id && !x.bot && !x.borta && !oppen(kopplingar[x.id]));
    h.forEach(e => { handDirekt.push(e); if (saknar) handNat.push(e); });
    if (handDirekt.length) { const s = JSON.stringify({ t, h: handDirekt }); handDirekt = []; for (const k of Object.values(kopplingar)) if (oppen(k)) sakert(k, s); }
    if (t - santDirekt > 24) { const s = JSON.stringify({ t, p }); santDirekt = t; for (const k of Object.values(kopplingar)) if (oppen(k)) snabbt(k, s); }
    if (!saknar) handNat = [];
    else if (t - santNat > (n > 4 ? 200 : 160)) { santNat = t; kanal.send({ type: "broadcast", event: "pos", payload: { t, p, h: handNat } }); handNat = []; }
  }
  let nr = 0, forraSpak = "";
  function skickaTillVard(m, snabb) {
    m.id = id;
    if (vard) return vard.ta(m);
    const spak = m.t === "ror" || m.t === "spak";
    if (spak || m.t === "val") m.nr = nr = Math.max(nr + 1, Date.now());
    if (snabb && oppen(direkt)) {
      // Att man börjar, stannar eller skjuter måste fram. Resten av styrningen skickas så ofta att ett tappat paket inte märks.
      const s = JSON.stringify(m), lage = !(m.x || m.y) + "|" + (m.s || 0);
      if (!spak || lage !== forraSpak) sakert(direkt, s); if (spak) { snabbt(direkt, s); forraSpak = lage; }
    }
    else if (snabb && egenKlar && S && S.upp && S.upp.includes(id)) egen.send({ type: "broadcast", event: "till", payload: m });
    else if (kanal) kanal.send({ type: "broadcast", event: "till", payload: m });
  }
  const hej = ny => { if (!tv) skickaTillVard({ t: "hej", namn, ny }, !ny); };

  function anslut(nyKod, arVard, somTv) {
    kod = nyKod;
    const K = window.PP_KONFIG;
    klient = klient || window.supabase.createClient(K.supabaseUrl, K.supabaseAnonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    kanal = klient.channel("panik-" + kod, { config: { broadcast: { self: false } } });
    if (arVard) {
      vard = window.Vard(kod, st => {
        for (const p of st.spelare) if (p.id !== id && !p.bot && !uppkanaler[p.id]) {
          uppkanaler[p.id] = klient.channel("panik-" + kod + "-" + p.id, { config: { broadcast: { self: false } } })
            .on("broadcast", { event: "till" }, ({ payload }) => { if (payload.id === p.id) tag(payload); })
            .subscribe(x => { uppklara[p.id] = x === "SUBSCRIBED"; });
        }
        st.upp = Object.keys(uppklara).filter(x => uppklara[x]); st.direkt = st.spelare.filter(p => p.id === id || p.bot || oppen(kopplingar[p.id])).map(p => p.id); st.v = VERSION;
        kanal.send({ type: "broadcast", event: "lage", payload: st }); ta(st);
      }, somTv, sandPos, e => { if (vyer) vyer.handelse(e); });
      kanal.on("broadcast", { event: "till" }, ({ payload }) => payload.t === "rtc" ? svaraDirekt(payload) : tag(payload));
    } else {
      kanal.on("broadcast", { event: "lage" }, ({ payload }) => ta(payload));
      kanal.on("broadcast", { event: "pos" }, ({ payload }) => { if (!oppen(direkt)) taPos(payload); });
      kanal.on("broadcast", { event: "rtc" }, ({ payload }) => { if (payload.till === id && direkt && direkt.pc.signalingState === "have-local-offer") direkt.pc.setRemoteDescription({ type: "answer", sdp: payload.sdp }).catch(() => {}); });
      setInterval(() => { if (S && !document.hidden) oppnaDirekt(); }, 9000); setTimeout(oppnaDirekt, 1500);
      egen = klient.channel("panik-" + kod + "-" + id, { config: { broadcast: { self: false } } });
      egen.subscribe(x => { egenKlar = x === "SUBSCRIBED"; });
    }
    vyer = window.Vyer({
      app, id: somTv ? "tv" : id, tv: !!somTv, vard: arVard, esc, satt, knapp, ljud, damp: Musik.damp, slinga: Musik.slinga, takten: Musik.takt, vibrera, effekt, konfetti, send: skickaTillVard, skaka: skakaOm,
      S: () => S, pos: () => { const p = vard ? vard.pos() : pos; return p && p.length && (S.sam ? p[0][0] === S.sam.spel : p[0].length === (S.strid ? 9 : S.on ? 10 : S.drag ? 4 : 6)) ? p : null; }, // annars gamla positioner från förra spelet
      posTid: () => posTid, takt: () => vard || oppen(direkt) ? 32 : S.spelare.filter(p => !p.bot).length > 4 ? 200 : 125, vidStad: f => stada.push(f), ritaOm: () => rita()
    });
    if (somTv) { document.body.classList.add("tv"); tv = window.Tv(app, { gubbe, raket, bombbild, esc, effekt, konfetti, ljud, damp: Musik.damp, H3, satt, folkrad, valda }); visaHel(); vaken(); }
    app.innerHTML = '<p class="laddar">Ansluter …</p>';
    senastSvar = Date.now();
    setTimeout(() => window.Strid3D.ladda(), 2500);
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

  // I menyn syns vem som har snabb koppling till spelledaren och vem som går omvägen via servern.
  const kom = {};
  function visaNat() {
    const seg = S.spelare.filter(p => { kom[p.id] = kom[p.id] || Date.now(); return !p.borta && !(S.direkt || []).includes(p.id); });
    S.spelare.forEach(p => { const e = app.querySelector(`[data-p="${p.id}"] small`); if (!e) return; if (p.bot) { e.textContent = "bot"; return; } const s = seg.includes(p), vantar = s && Date.now() - kom[p.id] < 12000; e.textContent = vantar ? "kopplar …" : s ? "via servern" : "snabb"; e.className = vantar ? "" : s ? "nseg" : "nsnabb"; });
    const h = app.querySelector("#nathjalp"), n = seg.filter(p => Date.now() - kom[p.id] > 12000);
    if (h) h.innerHTML = n.length ? `${n.map(p => esc(p.namn)).join(" och ")} går via servern och får segare styrning. Samma wifi som spelledaren brukar lösa det.` : "";
  }
  let forraAntal = 0;
  function ta(st) {
    S = st; senastSvar = Date.now(); statusrad.hidden = true; rita(); if (S.fas === "lobby") visaNat();
    if (S.v > VERSION) { statusrad.hidden = false; statusrad.textContent = "Det finns en ny version. Ladda om sidan."; }
    const n = S.spelare.filter(p => !p.borta).length; if (S.fas === "lobby" && n > forraAntal && (tv || !S.tv)) ljud("in"); forraAntal = n;
    // Bakgrundsljud som hör till läget: bomben tickar och larmet går.
    const har = S.fas === "spel" && (tv || !S.tv), B = S.fas === "spel" && S.spel === "bomb" && S.bomb && !S.bomb.paus, M = S.fas === "spel" && S.spel === "panik" && S.panik && S.panik.meteor;
    Musik.slinga("bomb", "bombtick", B ? (S.bomb.hallare === id ? 1.5 : har ? 1 : 0) : 0);
    Musik.slinga("larm", "larm", M && har ? 1 : 0);
  }
  // 3, 2, 1 i takt med siffrorna på skärmen
  function H3() { [0, 1.1, 2.2].forEach(om => setTimeout(() => ljud("rakna"), om * 1000 + 60)); setTimeout(() => ljud("ga"), 3360); }

  /* skärmar */
  const jag = () => S.spelare.find(p => p.id === id);
  const arVard = () => S.ledare === id;

  function start() {
    const fran = (new URLSearchParams(location.search).get("rum") || "").toUpperCase().slice(0, 4);
    app.innerHTML = `${raket}<h1>Panik <em>&amp;</em> Pang</h1><p>Partyspel för 1–6 spelare, med eller utan botar</p>
      <div class="kort"><input id="namn" maxlength="12" placeholder="Ditt namn" autocomplete="off" value="${esc(namn)}">
      ${fran ? "" : '<button id="skapa">Skapa ett rum</button><p>eller gå med i ett</p>'}
      <input id="kod" maxlength="4" placeholder="Rumskod" autocomplete="off" autocapitalize="characters" value="${esc(fran)}">
      <button class="bla" id="med">Gå med</button></div>
      ${fran ? "" : '<button class="gron" id="somtv">Visa spelet på TV</button><p>Med TV: öppna sidan där och tryck på knappen ovanför. Utan TV: den bästa telefonen skapar rummet.</p><button class="tyst" id="trailer">Se trailern</button>'}`;
    const n = app.querySelector("#namn"), k = app.querySelector("#kod");
    const harNamn = () => {
      namn = n.value.trim();
      if (!namn) { n.focus(); n.classList.remove("fel"); void n.offsetWidth; n.classList.add("fel"); return false; }
      try { localStorage.setItem("pp-panik-namn", namn); } catch (e) {}
      ljud("redo"); return true;
    };
    const T = "BCDFGHJKLMNPRSTVXZ";
    const nyKod = () => Array.from({ length: 4 }, () => T[Math.floor(Math.random() * T.length)]).join("");
    const skapa = app.querySelector("#skapa");
    if (skapa) skapa.onclick = () => { if (harNamn()) anslut(nyKod(), true); };
    const tr = app.querySelector("#trailer");
    if (tr) tr.onclick = () => {
      const d = document.createElement("div"); d.className = "bio"; d.innerHTML = '<video src="trailer.mp4?v=1" controls autoplay playsinline></video><button class="tyst">Stäng</button>';
      Musik.baraEffekter(true); document.body.appendChild(d); // låten pausas, den finns ju i filmen
      const stang = () => { d.remove(); Musik.baraEffekter(false); }; d.querySelector("button").onclick = stang; d.querySelector("video").onended = stang;
    };
    const somTv = app.querySelector("#somtv");
    if (somTv) somTv.onclick = () => { helskarm(true); anslut(nyKod(), true, true); };
    app.querySelector("#med").onclick = () => {
      const v = k.value.trim().toUpperCase();
      if (!harNamn()) return;
      if (v.length !== 4) { k.focus(); return; }
      anslut(v, false);
    };
  }

  const lista = extra => `<div class="spelare">${S.spelare.map((p, i) => `<div data-p="${p.id}" class="sp${p.borta ? " borta" : ""}" style="--c:${p.farg};--i:${i}">${gubbe(p.farg)}<b>${esc(p.namn)}</b><small>${extra ? extra(p) : p.id === id ? "du" : "&nbsp;"}</small></div>`).join("")}</div>`;
  const knapp = (sel, fn) => app.querySelectorAll(sel).forEach(b => b.onclick = () => fn(b));
  // Ritar bara om när något som syns har ändrats, snällt mot svaga telefoner.
  function satt(nyckel, html, efter) {
    if (nyckel === ritad) return false;
    stada.forEach(f => f()); stada = [];
    ritad = nyckel; app.innerHTML = typeof html === "function" ? html() : html; if (efter) efter(); return true;
  }

  const HELSKARM = ["strid", "on", "drag", "bar", "rep", "forsvar", "lacker", "grotta", "farg", "boll", "lava", "forkl", "frys", "takt", "sabo"]; // ritas över hela skärmen
  let forraSkrov = 5, forraPoang = 0;
  function rita() {
    const nya = { intro: () => vyer.intro(S), slut: () => vyer.resultat(S), final: () => vyer.final(S) };
    if (S.fas === "spel" && vyer[S.spel]) nya.spel = () => vyer[S.spel](S);
    document.body.classList.toggle("lugn", S.fas === "spel" && (S.spel === "jakt" || HELSKARM.includes(S.spel)));
    document.body.classList.toggle("strid", S.fas === "spel" && HELSKARM.includes(S.spel));
    Musik.byt((S.fas === "intro" || S.fas === "spel") && (S.spel === "lacker" || S.spel === "grotta" || S.spel === "sabo") ? (S.spel === "sabo" ? "lacker" : S.spel) : "vanlig");
    if (tv) return nya[S.fas] ? nya[S.fas]() : tv(S);
    Musik.baraEffekter(S.tv);
    document.body.classList.toggle("kan-avsluta", arVard() && (S.fas === "intro" || S.fas === "spel"));
    if (S.panik && S.fas === "spel") {
      if (S.panik.skrov < forraSkrov) { skakaOm(); effekt('<div class="slag"></div>', 500); if (!S.tv) { ljud("skrov", { stor: true }); Musik.damp(.5, 500); } vibrera(250); }
      else if (S.panik.poang > forraPoang) { effekt('<div class="plus">+1</div>'); if (!S.tv) ljud("plus"); }
      forraSkrov = S.panik.skrov; forraPoang = S.panik.poang;
    } else { forraSkrov = 5; forraPoang = 0; }
    if (!jag()) return S.spelare.filter(p => !p.bot).length < 6 ? satt("ansluter", '<p class="laddar">Ansluter …</p>') : satt("full", `<h2 class="laddar">Rummet är fullt</h2><p>Högst sex kan spela samtidigt.</p>`);
    document.body.classList.toggle("har", S.fas === "spel" && S.spel === "bomb" && S.bomb.hallare === id && !S.bomb.paus);
    if (S.fas === "lobby") return lobby();
    if (nya[S.fas] && S.fas !== "spel") return nya[S.fas]();
    if (jag().vantar) return satt("vanta", `<div class="vantar">${gubbe(jag().farg, "vinnare")}<h2>Spelet har börjat</h2><p>Du är med från nästa spel. Heja på de andra så länge!</p></div>`);
    if (nya.spel) return nya.spel();
    S.spel === "panik" ? panik() : bomb();
  }

  // Spelarkorten ritas om bara när någon kommer eller går, och bara nya kort hoppar fram.
  let folkNyckel = "", sedda = [];
  function folkrad(e) {
    const ny = S.ledare + JSON.stringify(S.spelare); if (ny === folkNyckel && e.firstChild) return; folkNyckel = ny;
    e.innerHTML = S.spelare.map((p, i) => `<div data-p="${p.id}" class="sp${p.borta ? " borta" : ""}${sedda.includes(p.id) ? " sedd" : ""}" style="--c:${p.farg};--i:${i}">${gubbe(p.farg)}<b>${esc(p.namn)}</b><small>&nbsp;</small></div>`).join("");
    sedda = S.spelare.map(p => p.id);
  }
  // De spel som är valda visas för alla, i den ordning de ska spelas.
  let valdNyckel = "";
  function valda(e) {
    const ny = S.val.join(); if (ny === valdNyckel && e.dataset.klar) return; valdNyckel = ny; e.dataset.klar = 1;
    e.classList.toggle("manga", S.val.length > 12); // många spel: bara bilderna, annars ryms de inte på TV:n
    e.innerHTML = S.val.map((k, i) => `<span style="--f:${Info.spel[k].farg}"><em>${i + 1}</em><i>${Info.spel[k].bild()}</i><b>${Info.spel[k].namn}</b></span>`).join("");
  }

  let val = [], valTid = 0, botMal = 0, botTid = 0;
  // Hela valet skickas varje gång, så att det sista trycket alltid gäller.
  const skickaVal = () => { skickaTillVard({ t: "val", spel: val, botar: antalBotar() }); visaVal(); };
  function sattVal(ny) { val = ny; valTid = Date.now(); skickaVal(); }
  // Räknar direkt i telefonen, så att snabba tryck inte tappas i väntan på svar.
  const antalBotar = () => Date.now() - botTid < 900 ? botMal : S.spelare.filter(p => p.bot).length;
  function visaVal() {
    const b = app.querySelector("#kor"), n = S.spelare.filter(p => !p.borta).length; if (!b) return;
    app.querySelectorAll("[data-s]").forEach(x => { const i = val.indexOf(x.dataset.s); x.classList.toggle("vald", i >= 0); x.setAttribute("aria-pressed", i >= 0); x.querySelector("em").textContent = i >= 0 ? i + 1 : ""; });
    b.disabled = !val.length || n < 2;
    b.innerHTML = n < 2 ? "Lägg till botar eller vänta på fler" : !val.length ? "Tryck på spelen ni vill spela" : val.length === 1 ? `Starta ${Info.spel[val[0]].namn}` : `Starta ${val.length} spel<small>Flest stjärnor står överst på prispallen</small>`;
    app.querySelector("#alla").textContent = val.length === Info.ordning.length ? "Rensa" : "Välj alla";
    const fri = 6 - S.spelare.filter(p => !p.bot).length, botar = antalBotar(); app.querySelector("#botantal").textContent = botar; app.querySelector("#farre").disabled = !botar; app.querySelector("#fler").disabled = botar >= fri;
  }
  function lobby() {
    const led = S.spelare.find(p => p.id === S.ledare);
    satt("lobby" + S.ledare, `<div class="kodrad"><div><small>Rumskod</small><div class="kod">${esc(S.kod)}</div></div>${arVard() ? '<button class="liten" id="dela">Dela länk</button>' : ""}</div>
      <div class="trangt"><div class="spelare" id="folk"></div></div>
      ${arVard() ? `<div class="botrad">${Bild.robot}<div><b>Botar</b><small>Fyller på upp till sex</small></div><button id="farre" aria-label="Ta bort en bot">−</button><em id="botantal">0</em><button id="fler" aria-label="Lägg till en bot">+</button></div>
        <div class="valrad"><h2>Välj spel</h2><button class="liten" id="alla">Välj alla</button></div>
        ${[["Tillsammans", true], ["Mot varandra", false]].map(([rub, s]) => `<h3 class="valgrupp">${rub}</h3><div class="spelval">${Info.ordning.filter(k => !!Info.spel[k].sam === s).map(k => { const I = Info.spel[k]; return `<button data-s="${k}" style="--f:${I.farg}"><i>${I.bild()}</i><b>${I.namn}</b><small>${I.kort}</small><em></em></button>`; }).join("")}</div>`).join("")}
        <p id="nathjalp"></p><div class="startrad"><button class="gron" id="kor"></button></div>`
        : `<p>${led ? esc(led.namn) : "Värden"} väljer spel …</p><div class="valda" id="valda"></div><p id="nathjalp"></p>`}`, () => {
      folkNyckel = valdNyckel = ""; valTid = 0;
      // Ett tryck tar med spelet, ett till tar bort det. Siffran visar när det spelas.
      knapp("[data-s]", b => { const k = b.dataset.s, med = val.includes(k); ljud(med ? "pop" : "plock", { takt: med ? .8 : 1 + val.length * .06 }); vibrera(15); sattVal(med ? val.filter(x => x !== k) : val.concat(k)); });
      knapp("#alla", () => { ljud("pop"); sattVal(val.length === Info.ordning.length ? [] : val.concat(blanda(Info.ordning.filter(x => !val.includes(x))))); });
      const botar = d => { ljud("pop", { takt: d > 0 ? 1.15 : .85 }); botMal = Math.max(0, antalBotar() + d); botTid = Date.now(); skickaVal(); };
      knapp("#farre", () => botar(-1)); knapp("#fler", () => botar(1));
      knapp("#kor", b => { ljud("redo"); b.disabled = true; setTimeout(visaVal, 1500); skickaTillVard({ t: "mix", spel: val, botar: antalBotar() }); });
      knapp("#dela", async b => {
        const url = location.origin + location.pathname + "?rum=" + S.kod;
        try { if (navigator.share) await navigator.share({ url }); else { await navigator.clipboard.writeText(url); b.textContent = "Länken är kopierad"; } } catch (e) {}
      });
    });
    folkrad(app.querySelector("#folk"));
    if (arVard()) { if (Date.now() - valTid > 1500) val = S.val.slice(); visaVal(); } else valda(app.querySelector("#valda"));
  }

  /* --- Panik --- */
  function panik() {
    const P = S.panik;
    if (P.paus) return satt("paus" + P.niva, `${raket}<div class="pang">Nivå ${P.niva}</div><p>Läs din order högt. Någon av er har reglaget!</p><div class="nedrakning"><b>3</b><b>2</b><b>1</b></div>`, () => { if (!S.tv) { ljud("niva"); H3(); } });
    if (P.meteor) {
      const klar = P.meteor.klara.includes(id);
      tidSlut = Date.now() + P.meteor.kvar; tidTotal = 6000;
      return satt("meteor" + klar, `<div class="larm"><div class="meteorer"><i></i><i></i><i></i></div><h2>METEORREGN!</h2><p>Alla måste höja skölden</p><div class="tid"><i></i></div>
        <button class="gron" id="skold" ${klar ? "disabled" : ""}>${klar ? "Uppe!" : "SKÖLD"}</button></div>`, () => {
        if (!klar) vibrera([150, 80, 150]);
        knapp("#skold", () => { ljud("skold2"); skickaTillVard({ t: "skold" }); });
      });
    }
    const mina = P.paneler[id] || [], o = P.order[id];
    satt("panik" + P.niva + mina.map(s => s.id).join(), `<div class="topp"><span id="niva"></span><span class="skrov" id="skrov"></span></div>
      <div class="mal"><i id="mal"></i></div>
      <div class="kort order"><strong id="order"></strong><div class="tid"><i></i></div></div>
      ${S.spelare.some(p => p.bot) ? '<div class="rop" id="rop"></div>' : ""}
      <div class="panel">${mina.map((s, i) => `<div class="styr f${i}"><b>${esc(s.namn)}</b>${
        s.typ === "knapp" ? `<button data-k="${s.id}">Tryck</button>` :
        s.typ === "vaxel" ? `<button data-v="${s.id}"></button>` :
        `<div class="steg">${[0, 1, 2, 3].map(v => `<button data-g="${s.id}" data-n="${v}">${v + 1}</button>`).join("")}</div>`}</div>`).join("")}</div>`, () => {
      const skicka = (sid, varde, vad) => { ljud(vad); vibrera(20); skickaTillVard({ t: "styr", sid, varde }); };
      knapp("[data-k]", b => skicka(b.dataset.k, 1, "knapp"));
      knapp("[data-v]", b => skicka(b.dataset.v, b.classList.contains("av") ? 1 : 0, "spak"));
      knapp("[data-g]", b => skicka(b.dataset.g, +b.dataset.n, "steg"));
    });
    app.querySelector("#niva").textContent = `Nivå ${P.niva} · ${P.poang} poäng`;
    app.querySelector("#skrov").textContent = "◆".repeat(P.skrov) + "◇".repeat(5 - P.skrov);
    app.querySelector("#mal").style.width = (P.klara / P.mal * 100) + "%";
    app.querySelector("#order").textContent = o ? o.text : "…";
    if (o) { tidSlut = Date.now() + o.kvar; tidTotal = o.tid; if (o.nr !== forraOrder) { forraOrder = o.nr; ljud("order"); } }
    // Botarna kan inte ropa. Gäller deras order någon människas reglage syns den som en pratbubbla för alla.
    const ro = app.querySelector("#rop");
    if (ro) {
      const bot = x => (S.spelare.find(p => p.id === x) || {}).bot, manskliga = Object.keys(P.paneler).filter(x => !bot(x)).flatMap(x => P.paneler[x].map(s => s.id));
      const l = Object.entries(P.order).filter(([av, x]) => bot(av) && manskliga.includes(x.styr)).sort((a, b) => a[1].nr - b[1].nr).slice(0, 2), ny = l.map(x => x[1].nr).join();
      if (ro.dataset.nu !== ny) { const fore = (ro.dataset.nu || "").split(","); ro.dataset.nu = ny; ro.innerHTML = l.map(([av, x]) => { const p = S.spelare.find(q => q.id === av); return `<div class="${fore.includes(String(x.nr)) ? "sedd" : ""}" style="--c:${p.farg}">${gubbe(p.farg)}<span><small>${esc(p.namn)} ropar</small>${esc(x.text)}</span></div>`; }).join(""); if (l.some(x => !fore.includes(String(x[1].nr)))) ljud("pop"); }
    }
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
      if (!S.tv || B.sprang === id) { ljud("storsmall", { stor: true, v: S.tv ? .6 : 1 }); Musik.damp(.25, 1300); } skakaOm(); if (B.sprang === id) vibrera(600);
      document.body.classList.remove("blixt"); void document.body.offsetWidth; document.body.classList.add("blixt");
    });
    if (B.paus) return satt("redo", `${bombbild()}<div class="pang">Redo?</div><p>Har du bomben: lös uppgiften och kasta den vidare.</p>`);
    if (B.hallare !== id) return satt("annan" + B.hallare + JSON.stringify(B.liv), `<div class="hallare">${gubbe((S.spelare.find(p => p.id === B.hallare) || {}).farg, "stor")}${bombbild("liten")}</div><h2>${namnet(B.hallare)} har bomben</h2><p>${B.liv[id] > 0 ? "Håll tummarna …" : "Du är ute. Heja på!"}</p>${lista(liv)}`);
    const nyckel = "min" + B.uppg;
    if (ritad === nyckel || ritad === nyckel + "klar") return;
    uppgift = nyUppgift(); ritad = nyckel; ljud("fickbomb"); vibrera(200);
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
        ljud("fel"); vibrera(150);
        const kort = app.querySelector(".uppg"), uid = ritad;
        kort.classList.add("fel"); kort.querySelectorAll("button").forEach(x => x.disabled = true);
        return setTimeout(() => { if (ritad === uid) { uppgift = nyUppgift(); ritaUppgift(); } }, 900);
      }
      ljud(u.ordning && nasta < 6 ? "plock" : "ratt", { takt: u.ordning && nasta < 6 ? 1 + nasta * .1 : 1 });
      if (u.ordning && nasta < 6) { nasta++; b.classList.add("klar"); return; }
      kastaVy();
    });
  }
  function kastaVy() {
    const B = S.bomb, mal = S.spelare.filter(p => p.id !== id && !p.borta && B.liv[p.id] > 0);
    const uppg = B.uppg; ritad = "min" + uppg + "klar";
    app.innerHTML = `${bombbild()}<h2>Snabbt! Kasta till:</h2>${mal.map(p => `<button class="kast" style="background-color:${p.farg}" data-t="${p.id}">${gubbe(p.farg)}${esc(p.namn)}</button>`).join("")}`;
    knapp("[data-t]", b => { ljud("kast", { v: 1.3 }); effekt(`<div class="flyger">${bombbild()}</div>`, 600); skickaTillVard({ t: "kasta", till: b.dataset.t, uppg }); });
  }

  /* --- Avsluta ett pågående spel --- */
  const fraga = document.getElementById("fraga");
  document.getElementById("avsluta").onclick = () => { fraga.hidden = false; };
  document.getElementById("nej").onclick = () => { fraga.hidden = true; };
  document.getElementById("ja").onclick = () => { fraga.hidden = true; skickaTillVard({ t: "lobby" }); };

  if (!window.supabase || !window.PP_KONFIG) app.innerHTML = "<p class='laddar'>Kunde inte ladda. Ladda om sidan.</p>";
  else start();
})();
