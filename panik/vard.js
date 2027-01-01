/* Spelledaren. Körs bara i den telefon som skapade rummet; alla andra får tillståndet skickat till sig. */
"use strict";
window.Vard = function (kod, skicka, tv, skickaPos, vidHandelse) {
  const FARGER = ["#ffc53d", "#4cc9f0", "#3ddc97", "#ff5470", "#c77dff", "#ff9f43"];
  const NAMN_A = ["Turbo", "Plasma", "Kvant", "Mega", "Laser", "Palt", "Nebulosa", "Gravitations", "Reserv", "Snö", "Norrskens", "Fika"];
  const NAMN_B = ["pumpen", "spaken", "generatorn", "kvarnen", "ventilen", "kanonen", "tratten", "vispen", "kompassen", "bastun", "tutan", "kylen"];
  const slump = a => a[Math.floor(Math.random() * a.length)];
  const blanda = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const S = { tv: !!tv, ledare: null, kod, fas: "lobby", spel: null, val: [], spelare: [], mix: null, intro: null, slut: null, nr: 0,
    panik: null, bomb: null, stopp: null, klotter: null, jakt: null, strid: null, on: null, drag: null, sam: null, logn: null, lag: null };
  const sedd = {};
  const nu = () => Date.now();
  const hitta = id => S.spelare.find(p => p.id === id);
  const aktiva = () => S.spelare.filter(p => !p.borta && !p.vantar);
  // Sorterar på v, högst först. Lika värde ger delad plats.
  const rang = rader => rader.map(r => Object.assign({}, r, { plats: 1 + rader.filter(x => x.v > r.v).length })).sort((a, b) => a.plats - b.plats);

  /* ---------- Panik på skeppet ---------- */
  function startaPanik() {
    const fore = blanda(NAMN_A.slice()), efter = blanda(NAMN_B.slice());
    let n = 0;
    const paneler = {};
    for (const p of aktiva()) {
      paneler[p.id] = blanda(["knapp", "vaxel", "steg", "knapp"]).map(typ => {
        const namn = fore[n % fore.length] + efter[(n + Math.floor(n / efter.length)) % efter.length];
        return { id: "s" + n++, typ, namn, varde: 0 };
      });
    }
    S.panik = { bidrag: {}, paneler, order: {}, skrov: 5, niva: 1, klara: 0, mal: 6, poang: 0, meteor: null, tillMeteor: 7, paus: nu() + 3500 };
  }
  const tidPerOrder = () => Math.max(7000, 15000 - (S.panik.niva - 1) * 1500);
  function nyOrder(id) {
    const P = S.panik;
    const upptagna = new Set(Object.values(P.order).map(o => o.styr));
    const alla = [];
    for (const p of aktiva()) for (const s of P.paneler[p.id] || []) if (!upptagna.has(s.id)) alla.push({ s, agare: p.id });
    if (!alla.length) return;
    const andras = alla.filter(x => x.agare !== id);
    const { s } = slump(andras.length && Math.random() < 0.85 ? andras : alla);
    let mal = 1, text = `Tryck på ${s.namn}!`;
    if (s.typ === "vaxel") { mal = s.varde ? 0 : 1; text = `${mal ? "Slå PÅ" : "Stäng AV"} ${s.namn}!`; }
    if (s.typ === "steg") { mal = slump([0, 1, 2, 3].filter(v => v !== s.varde)); text = `Ställ ${s.namn} på ${mal + 1}!`; }
    const tid = tidPerOrder();
    P.order[id] = { nr: ++S.nr, styr: s.id, mal, text, tid, slut: nu() + tid };
  }
  function skada() {
    S.panik.skrov--;
    if (S.panik.skrov <= 0) panikSlut(false);
  }
  function panikSlut(raddat) {
    const P = S.panik, flest = Math.max(1, ...Object.values(P.bidrag)), klarade = raddat ? P.niva : P.niva - 1;
    const placering = rang(aktiva().map(p => ({ id: p.id, v: P.bidrag[p.id] || 0, text: (P.bidrag[p.id] || 0) + " order fixade" })));
    avsluta({ spel: "panik", raddat, niva: P.niva, poang: P.poang, placering,
      stjarnor: p => 1 + Math.min(3, klarade) + ((P.bidrag[p.id] || 0) === flest ? 1 : 0) });
  }
  function klarad(id) {
    const P = S.panik;
    P.bidrag[id] = (P.bidrag[id] || 0) + 1;
    P.poang++; P.klara++; P.tillMeteor--;
    if (P.klara >= P.mal) {
      if (S.mix && P.niva >= 3) return panikSlut(true);
      P.niva++; P.klara = 0; P.mal = 6 + P.niva; P.skrov = Math.min(5, P.skrov + 1);
      P.order = {}; P.meteor = null; P.paus = nu() + 3500;
    }
  }
  function styr(id, sid, varde) {
    const P = S.panik;
    if (!P || P.paus || P.meteor) return;
    const s = (P.paneler[id] || []).find(x => x.id === sid);
    if (!s) return;
    s.varde = s.typ === "knapp" ? 0 : varde;
    for (const [oid, o] of Object.entries(P.order)) {
      if (o.styr === sid && (s.typ === "knapp" || o.mal === varde)) { delete P.order[oid]; klarad(id); if (S.fas !== "spel") return; }
    }
  }
  function tickPanik() {
    const P = S.panik, t = nu();
    if (P.paus) { if (t < P.paus) return false; P.paus = 0; P.order = {}; aktiva().forEach(p => nyOrder(p.id)); return true; }
    if (P.meteor) {
      const alla = aktiva().every(p => P.meteor.klara.includes(p.id));
      if (!alla && t < P.meteor.slut) return false;
      P.meteor = null; P.tillMeteor = 8;
      if (!alla) skada(); else P.poang += 2;
      if (S.fas === "spel") aktiva().forEach(p => { if (P.order[p.id]) P.order[p.id].slut = t + P.order[p.id].tid; });
      return true;
    }
    if (P.tillMeteor <= 0) { P.meteor = { slut: t + 6000, klara: [] }; return true; }
    let andrat = false;
    for (const p of S.spelare) {
      const o = P.order[p.id];
      if (p.borta || p.vantar) { if (o) { delete P.order[p.id]; andrat = true; } continue; }
      if (o && !agarenKvar(o.styr)) { delete P.order[p.id]; andrat = true; }
      else if (o && t > o.slut) { delete P.order[p.id]; skada(); andrat = true; if (S.fas !== "spel") return true; }
      if (!P.order[p.id]) { nyOrder(p.id); andrat = true; }
    }
    return andrat;
  }
  const agarenKvar = sid => aktiva().some(p => (S.panik.paneler[p.id] || []).some(s => s.id === sid));

  /* ---------- Bomben ---------- */
  function startaBomb() {
    S.bomb = { ute: [], liv: {}, hallare: null, slut: 0, paus: 0, sprang: null, runda: 0, uppg: 0 };
    // Är ni många får var och en två liv i stället för tre, annars blir det väldigt långt.
    aktiva().forEach(p => S.bomb.liv[p.id] = aktiva().length > 4 ? 2 : 3);
    nyBomb(slump(aktiva()).id);
    S.bomb.paus = nu() + 3000; S.bomb.slut += 3000;
  }
  const levande = () => aktiva().filter(p => S.bomb.liv[p.id] > 0);
  function nyBomb(id) {
    const B = S.bomb;
    B.hallare = id; B.runda++; B.uppg = ++S.nr; B.sprang = null;
    // Är bara botar kvar går det undan, så att de som åkt ut slipper vänta.
    const n = levande(), fort = n.every(p => p.bot); B.slut = nu() + (fort ? 2500 + Math.random() * 3500 : n.length > 3 ? 13000 + Math.random() * 17000 : 16000 + Math.random() * 24000);
  }
  function kasta(id, till) {
    const B = S.bomb;
    if (!B || B.paus || B.hallare !== id || till === id) return;
    if (!levande().some(p => p.id === till)) return;
    B.hallare = till; B.uppg = ++S.nr;
  }
  function tickBomb() {
    const B = S.bomb, t = nu(), kvar = levande();
    if (kvar.length < 2) { 
      const platsen = p => p.borta ? -1 : B.liv[p.id] > 0 ? 100 : B.ute.indexOf(p.id);
      avsluta({ spel: "bomb", placering: rang(S.spelare.filter(p => p.id in B.liv).map(p => ({ id: p.id, v: platsen(p), text: B.liv[p.id] > 0 && !p.borta ? "♥".repeat(B.liv[p.id]) + " kvar" : "sprängd" }))) });
      return true;
    }
    if (B.paus) {
      if (t < B.paus) return false;
      B.paus = 0;
      if (B.sprang) { const ids = kvar.map(p => p.id); nyBomb(ids.includes(B.sprang) ? B.sprang : slump(ids)); }
      return true;
    }
    if (!kvar.some(p => p.id === B.hallare)) { B.hallare = slump(kvar).id; B.uppg = ++S.nr; return true; }
    if (t > B.slut) {
      B.liv[B.hallare]--; if (B.liv[B.hallare] <= 0) B.ute.push(B.hallare);
      B.sprang = B.hallare; B.paus = t + 3500;
      return true;
    }
    return false;
  }

  /* ---------- Gemensamt ---------- */
  const STJARNOR = [5, 3, 2, 1, 1, 1];
  const vidBot = e => { botar.handelse(e); if (vidHandelse) vidHandelse(e); };
  const nya = window.NyaSpel({ S, nu, aktiva, slump, blanda, rang, avsluta: r => avsluta(r) });
  const strid = window.StridVard({ S, nu, aktiva, slump, blanda, rang, vidHandelse: vidBot, avsluta: r => avsluta(r) });
  const on = window.OnVard({ S, nu, aktiva, slump, blanda, rang, vidHandelse: vidBot, avsluta: r => avsluta(r) });
  const drag = window.DragVard({ S, nu, aktiva, rang, strid, vidHandelse: vidBot, avsluta: r => avsluta(r) });
  const sam = window.SamVard({ S, nu, aktiva, slump, blanda, rang, vidHandelse: vidBot, avsluta: r => avsluta(r) });
  const LAGSPEL = ["strid", "drag", "boll"], logn = window.LognVard ? window.LognVard({ S, nu, aktiva, slump, blanda, rang, avsluta: r => avsluta(r) }) : null;
  const SPEL = {
    panik: { start: startaPanik, tick: tickPanik, ta(m) {
      if (m.t === "styr") { styr(m.id, m.sid, m.varde); return true; }
      if (m.t === "skold" && S.panik.meteor && !S.panik.meteor.klara.includes(m.id)) { S.panik.meteor.klara.push(m.id); return true; }
      return false;
    } },
    bomb: { start: startaBomb, tick: tickBomb, ta(m) { if (m.t !== "kasta" || m.uppg !== S.bomb.uppg) return false; kasta(m.id, m.till); return true; } },
    stopp: nya.stopp, klotter: nya.klotter, jakt: nya.jakt, strid, on, drag, bar: sam.bar, rep: sam.rep, forsvar: sam.forsvar, lacker: sam.lacker, grotta: sam.grotta,
    farg: sam.farg, boll: sam.boll, lava: sam.lava, forkl: sam.forkl, frys: sam.frys, takt: sam.takt, sabo: sam.sabo, logn
  };
  const kvarvarande = () => S.spelare.filter(p => !p.borta);
  const kanSpela = spel => window.Info.spel[spel] && kvarvarande().length >= window.Info.spel[spel].min;

  /* ---------- Botar ---------- */
  // Botarna är vanliga spelare hos spelledaren. De skickar samma signaler som en telefon, men direkt.
  const BOTNAMN = blanda(["Bulten", "Muttern", "Kugge", "Volta", "Skruvis", "Blipp", "Plåtis", "Gnista", "Bleckis", "Robban", "Pling", "Fjäder"]);
  let botNr = 0, botAndrat = false;
  const botar = window.Botar({ S, nu, aktiva, slump, blanda, SPEL, spela(m) { if (S.fas === "spel" && SPEL[S.spel].ta(m)) botAndrat = true; } });
  const folk = () => S.spelare.filter(p => !p.bot);
  const ledigFarg = () => FARGER.find(f => !S.spelare.some(x => x.farg === f));
  function sattBotar(n) {
    n = Math.max(0, Math.min(6 - folk().length, Math.round(n) || 0));
    while (S.spelare.filter(p => p.bot).length > n) S.spelare.splice(S.spelare.map(p => !!p.bot).lastIndexOf(true), 1);
    while (S.spelare.filter(p => p.bot).length < n) S.spelare.push({ id: "bot" + ++botNr + Math.random().toString(36).slice(2, 6), namn: BOTNAMN[botNr % BOTNAMN.length], farg: ledigFarg(), borta: false, vantar: false, bot: true });
  }
  // Den som väljer spel är alltid en människa.
  const forst = () => S.tv ? S.spelare.find(p => !p.borta && !p.bot) : S.spelare[0];
  const valda = l => Array.isArray(l) ? window.Info.ordning.filter(x => l.includes(x)).sort((a, b) => l.indexOf(a) - l.indexOf(b)) : [];

  function avsluta(r) {
    const stj = r.stjarnor; delete r.stjarnor;
    S.fas = "slut"; S.nr++; S.slut = r;
    if (S.mix) {
      r.placering.forEach(x => {
        x.stj = stj ? stj(x) : STJARNOR[x.plats - 1] || 1;
        S.mix.poang[x.id] = (S.mix.poang[x.id] || 0) + x.stj;
      });
      S.mix.nasta = nastaSpel();
    }
  }
  function rensa() { S.panik = S.bomb = S.stopp = S.klotter = S.jakt = S.strid = S.on = S.drag = S.sam = S.logn = S.intro = S.slut = null; }
  function nastaSpel() { for (let i = S.mix.i + 1; i < S.mix.lista.length; i++) if (kanSpela(S.mix.lista[i])) return S.mix.lista[i]; return null; }
  function forbered(spel, medIntro) {
    S.spelare = kvarvarande().filter(p => !p.gar); S.spelare.forEach(x => { x.vantar = false; });
    rensa(); S.spel = spel; S.nr++;
    if (LAGSPEL.includes(spel)) strid.sakraLag();
    if (medIntro) { S.fas = "intro"; S.intro = { redo: S.spelare.filter(p => p.bot).map(p => p.id), alla: false, frittFran: nu() + 12000, slutar: nu() + 60000 }; } else starta();
  }
  // Startar med dem som har tryckt att de är redo. De andra hoppar in från nästa spel.
  const redoNu = () => S.intro ? kvarvarande().filter(p => S.intro.redo.includes(p.id)) : [];
  function startaMedRedo() {
    if (redoNu().length < window.Info.spel[S.spel].min || !redoNu().some(p => !p.bot)) return false;
    S.spelare.forEach(p => { p.vantar = !S.intro.redo.includes(p.id); });
    starta(); return true;
  }
  function starta() { S.intro = null; S.fas = "spel"; SPEL[S.spel].start(); }
  function tillLobby() { rensa(); S.fas = "lobby"; S.mix = null; S.spel = null; S.lag = null; S.spelare = S.spelare.filter(p => !p.gar); S.spelare.forEach(x => { x.vantar = false; }); }

  function publicera() {
    const forsta = forst();
    S.ledare = forsta ? forsta.id : null;
    if (S.fas === "intro" && LAGSPEL.includes(S.spel) && kanSpela(S.spel)) strid.sakraLag();
    const t = nu(), k = JSON.parse(JSON.stringify(S));
    // Skicka återstående tid i stället för klockslag, telefonernas klockor går olika.
    if (k.panik) {
      for (const o of Object.values(k.panik.order)) o.kvar = o.slut - t;
      if (k.panik.meteor) k.panik.meteor.kvar = k.panik.meteor.slut - t;
    }
    if (k.bomb) delete k.bomb.slut;
    if (k.stopp) { k.stopp.gatt = t - k.stopp.start; }
    if (k.jakt) k.jakt.nedrakning = k.jakt.start - t;
    [k.strid, k.on, k.drag, k.sam].forEach(x => { if (x) x.nedrakning = x.start - t; });
    [k.stopp, k.klotter, k.logn, k.jakt, k.strid, k.on, k.drag, k.sam, k.intro].forEach(x => { if (x) { x.kvar = x.slutar - t; delete x.slutar; delete x.start; delete x.frittFran; } });
    skicka(k);
  }
  function ta(m) {
    let p = hitta(m.id);
    if (m.t === "hej") {
      if (!p) {
        if (folk().length >= 6 || !/^[a-z0-9]{1,12}$/.test(m.id)) return;
        const namn = String(m.namn || "Spelare").slice(0, 12);
        // Är det fullt får en bot lämna sin plats: direkt i menyn, annars när spelet är slut.
        if (S.fas === "lobby" && S.spelare.length >= 6) sattBotar(S.spelare.filter(x => x.bot).length - 1);
        const bot = S.spelare.length >= 6 ? S.spelare.filter(x => x.bot && !x.gar).pop() : null; if (bot) bot.gar = true;
        const farg = bot ? bot.farg : ledigFarg();
        p = { id: m.id, namn, farg, borta: false, vantar: S.fas === "spel" };
        S.spelare.push(p);
      }
      const ny = p.borta; p.borta = false; sedd[m.id] = nu();
      if (ny || m.ny) publicera();
      return;
    }
    if (!p) return;
    sedd[m.id] = nu(); p.borta = false;
    const forsta = forst();
    const vard = !!forsta && forsta.id === m.id;
    const ledig = S.fas === "lobby" || S.fas === "slut" || S.fas === "final";
    if (m.t === "starta" && vard && ledig && kanSpela(m.spel)) {
      const igen = S.fas === "slut" && S.spel === m.spel && !LAGSPEL.includes(m.spel) && !S.spelare.some(x => x.vantar);
      S.mix = null; forbered(m.spel, !igen);
    } else if (m.t === "val" && vard && S.fas === "lobby") { S.val = valda(m.spel); sattBotar(m.botar); }
    else if (m.t === "mix" && vard && ledig) {
      // Bara de valda spelen är med, i den ordning de valdes. Ett ensamt spel blir en vanlig omgång utan prispall.
      const l = valda(m.spel).length ? valda(m.spel) : S.val; if (S.fas === "lobby") { S.val = l; if (m.botar != null) sattBotar(m.botar); }
      const lista = l.filter(kanSpela);
      if (!lista.length) return;
      if (lista.length === 1) { S.mix = null; forbered(lista[0], true); return publicera(); }
      S.mix = { lista, i: 0, poang: {}, nasta: null };
      forbered(lista[0], true);
    } else if (m.t === "nasta" && vard && S.fas === "slut" && S.mix) {
      const n = nastaSpel();
      if (n) { S.mix.i = S.mix.lista.indexOf(n); forbered(n, true); } else { rensa(); S.fas = "final"; S.nr++; }
    } else if (m.t === "lobby" && vard) tillLobby();
    else if (m.t === "redo" && S.fas === "intro") { if (!S.intro.redo.includes(m.id)) S.intro.redo.push(m.id); }
    else if (m.t === "tvinga" && S.fas === "intro" && (vard || (S.intro.alla && S.intro.redo.includes(m.id)))) { if (!startaMedRedo()) return; }
    else if (m.t === "lag" && S.fas === "intro" && S.lag) { if (!strid.bytLag(m.id)) return; }
    else if (m.t === "motbotar" && vard && S.fas === "intro" && S.lag) { if (!strid.motBotar()) return; }
    else if (m.t === "slumpa" && vard && S.fas === "intro" && S.lag) strid.slumpaLag();
    else if (S.fas === "spel" && !p.vantar) { if (!SPEL[S.spel].ta(m)) return; }
    else return;
    publicera();
  }
  let senast = 0;
  setInterval(() => { if (S.fas !== "spel") return; botar.tick(); if (botAndrat) { botAndrat = false; senast = nu(); publicera(); } }, 40);
  setInterval(() => {
    const t = nu();
    let andrat = false;
    S.spelare.forEach((p, i) => { if ((i || S.tv) && !p.bot && !p.borta && t - sedd[p.id] > 9000) { p.borta = true; andrat = true; } });
    if (S.fas === "lobby") { const f = S.spelare.length; S.spelare = S.spelare.filter((p, i) => (!i && !S.tv) || !p.borta); if (f !== S.spelare.length) andrat = true; }
    if (S.fas === "intro" && (t > S.intro.slutar || (aktiva().length && aktiva().every(p => S.intro.redo.includes(p.id))))) {
      if (t > S.intro.slutar && startaMedRedo()) { /* de som är redo kör */ } else if (kanSpela(S.spel)) starta(); else tillLobby();
      andrat = true;
    }
    // Har den som väljer spel lagt ifrån sig telefonen får vem som helst av de redo starta.
    if (S.fas === "intro" && !S.intro.alla && t > S.intro.frittFran) { S.intro.alla = true; andrat = true; }
    if (S.fas === "spel") andrat = SPEL[S.spel].tick(t) || andrat;
    if (andrat || t - senast > (S.klotter ? 2200 : 1200)) { senast = t; publicera(); }
  }, 200);
  setInterval(() => {
    const R = S.fas !== "spel" ? null : S.jakt ? nya.jakt : S.strid ? strid : S.on ? on : S.drag ? drag : S.sam ? sam[S.sam.spel] : null;
    if (!R) return;
    if (R.steg()) { senast = nu(); publicera(); }
    // Banan syns på alla skärmar, även när en TV är med: då kan den egna figuren svara direkt i telefonen.
    if (skickaPos) skickaPos(R.pos(), R.tomHandelser ? R.tomHandelser() : []);
  }, 16);
  return { ta, prova: botar.prova, pos: () => (S.strid ? strid : S.on ? on : S.drag ? drag : S.sam ? sam[S.sam.spel] : nya.jakt).pos() };
};
