/* Spelledarens del av Stoppa klockan, Klottret och Tre mot en. */
"use strict";
// Rörelsen i Tre mot en. Samma räkning hos spelledaren och i telefonen, så att den egna figuren kan svara direkt.
window.Jakt = {
  FART: 26, MFART: [0, 28.5, 24.5, 27, 30, 33.5],
  fart(J, monster, rusar) { return (monster ? this.MFART[J.antal] : this.FART) * (rusar ? 2.1 : 1); },
  flytta(f, dx, dy, J, M) {
    f.x += dx; f.y += dy;
    for (const h of J.hinder) {
      const a = f.x - h[0], b = f.y - h[1], d = Math.hypot(a, b) || 0.01, min = h[2] + f.r * 0.85;
      if (d < min) { f.x = h[0] + a / d * min; f.y = h[1] + b / d * min; }
    }
    f.x = Math.max(f.r, Math.min(M.b - f.r, f.x)); f.y = Math.max(f.r + 4, Math.min(M.h - f.r, f.y));
  }
};
window.NyaSpel = function (A) {
  const { S, nu, aktiva, slump, blanda, avsluta, rang } = A;
  const hel = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

  /* ---------- Stoppa klockan ---------- */
  const stopp = {
    start() { S.stopp = { runda: 0, antal: 3, poang: {}, fas: "" }; stopp.nasta(); },
    nasta() {
      const K = S.stopp; K.runda++;
      const typ = ["vanlig", "takt", "ljuger"][K.runda - 1];
      K.typ = typ; K.tider = {}; K.givna = {}; K.fas = "redo"; K.slutar = nu() + (K.runda === 1 ? 3500 : 4500);
      K.takt = typ === "takt" ? slump([0.6, 1.6]) : 1;
      K.mal = typ === "vanlig" ? hel(12, 18) / 2 : typ === "takt" ? hel(8, 12) : hel(8, 12);
      K.syns = typ === "takt" ? 4000 : typ === "vanlig" ? 3000 : 2000;
    },
    ta(m) {
      const K = S.stopp;
      if (m.t !== "stopp" || K.fas !== "gar" || m.runda !== K.runda || K.tider[m.id] != null) return false;
      const t = Number(m.tid);
      if (!(t >= 0 && t < 120)) return false;
      K.tider[m.id] = Math.round(t * 100) / 100;
      return true;
    },
    tick(t) {
      const K = S.stopp;
      if (K.fas === "redo" && t > K.slutar) { K.fas = "gar"; K.start = t; K.slutar = t + (K.mal + 6) / K.takt * 1000; return true; }
      if (K.fas === "gar" && (t > K.slutar || aktiva().every(p => K.tider[p.id] != null))) {
        const r = rang(S.spelare.filter(p => K.tider[p.id] != null).map(p => ({ id: p.id, v: -Math.round(Math.abs(K.tider[p.id] - K.mal) * 100) })));
        const n = aktiva().length;
        r.forEach(x => {
          K.givna[x.id] = Math.max(1, n - x.plats + 1) + (-x.v <= 10 ? 2 : 0);
          K.poang[x.id] = (K.poang[x.id] || 0) + K.givna[x.id];
        });
        K.fas = "visa"; K.slutar = t + 8500; return true;
      }
      if (K.fas === "visa" && t > K.slutar) {
        if (K.runda < K.antal) stopp.nasta();
        else {
          const r = rang(aktiva().map(p => ({ id: p.id, v: K.poang[p.id] || 0, text: (K.poang[p.id] || 0) + " poäng" })));
          avsluta({ spel: "stopp", placering: r });
        }
        return true;
      }
      return false;
    }
  };

  /* ---------- Klottret ---------- */
  const ORD = ["En älg på skidor", "En palt som dansar", "Tomten på semester", "En ko i rymden", "En arg tvättmaskin", "En katt som kör bil", "En banan på gym", "En trött haj", "En pirat på toaletten", "Ett spöke som är rädd", "En snögubbe på stranden", "En hund med för stor hatt", "En kråka som äter glass", "En robot som är kär", "En groda med lösmustasch", "Ett troll hos frisören", "En giraff i en hiss", "En fisk på cykel", "En ost på flykt", "En räv som spelar gitarr", "En björn i badkar", "Ett får som sover", "En drake med förkylning", "En korv på dejt", "En igelkott med ballong", "En elefant på studsmatta", "En pingvin i solstol", "En gris med vingar", "En häst i högklackat", "En orm med halsduk", "En kung på sparkcykel", "En fiskmås som stjäl en pizza", "Ett ägg som får panik", "En snigel som vinner ett lopp", "En dinosaurie som borstar tänderna", "En kaktus som vill kramas", "En utomjording på fika", "En raket som missar", "En nyårsfest på månen", "En sur citron"];
  const REGEL = ["ettstreck", "blind", "farg"];
  const TID = 20000;
  let anvanda = [];
  const klotter = {
    start() { S.klotter = { runda: 0, antal: 2, duell: aktiva().length === 2, poang: {}, basta: null, fas: "" }; klotter.nasta(); },
    nasta() {
      const K = S.klotter; K.runda++;
      if (anvanda.length > ORD.length - 4) anvanda = [];
      K.ord = slump(ORD.filter(o => !anvanda.includes(o))); anvanda.push(K.ord);
      K.regel = K.runda === 1 ? "vanlig" : slump(REGEL);
      K.farg = hel(0, 5); K.bilder = {}; K.roster = [{}, {}]; K.ordning = []; K.givna = {};
      K.fas = "ord"; K.slutar = nu() + (K.runda === 1 ? 4000 : 5500);
    },
    duglig(b) {
      if (!Array.isArray(b) || b.length > 80) return null;
      let langd = 0;
      const ut = [];
      for (const s of b) {
        if (!Array.isArray(s) || typeof s[2] !== "string" || !/^([0-9a-z]{4})+$/.test(s[2])) return null;
        langd += s[2].length;
        ut.push([Math.max(0, Math.min(5, s[0] | 0)), s[1] ? 1 : 0, s[2]]);
      }
      return langd > 9000 ? null : ut;
    },
    ta(m) {
      const K = S.klotter;
      if (m.runda !== K.runda) return false;
      if (m.t === "bild" && (K.fas === "rita" || K.fas === "samla")) {
        K.bilder[m.id] = klotter.duglig(m.bild) || []; return true;
      }
      if (m.t === "rost" && K.fas === "rosta" && m.varv === K.varv) {
        if (K.roster[K.varv][m.id] || m.pa === m.id || !K.ordning.includes(m.pa) || !K.ordning.includes(m.id)) return false;
        // Är det bara två som ritar sätter man betyg 1–5 på den andras bild i stället för att rösta.
        const duell = K.ordning.length === 2;
        if (duell && !(m.betyg >= 1 && m.betyg <= 5)) return false;
        K.roster[K.varv][m.id] = duell ? Math.round(m.betyg) : m.pa; return true;
      }
      return false;
    },
    tick(t) {
      const K = S.klotter, slut = t > K.slutar;
      if (K.fas === "ord" && slut) { K.fas = "rita"; K.slutar = t + TID; return true; }
      if (K.fas === "rita" && slut) { K.fas = "samla"; K.slutar = t + 3500; return true; }
      if (K.fas === "samla" && (slut || aktiva().every(p => K.bilder[p.id]))) {
        K.ordning = blanda(aktiva().map(p => p.id));
        K.ordning.forEach(id => { K.bilder[id] = K.bilder[id] || []; });
        K.fas = "rosta"; K.varv = 0; K.slutar = t + 25000; return true;
      }
      if (K.fas === "rosta" && (slut || aktiva().every(p => !K.ordning.includes(p.id) || K.roster[K.varv][p.id]))) {
        if (K.varv === 0) { K.varv = 1; K.slutar = t + 25000; return true; }
        K.ordning.forEach(id => {
          const n = K.roster.map(r => K.ordning.length === 2 ? r[K.ordning.find(x => x !== id)] || 0 : Object.values(r).filter(x => x === id).length);
          K.givna[id] = n; K.poang[id] = (K.poang[id] || 0) + n[0] + n[1];
          if (K.bilder[id].length && n[0] + n[1] > (K.basta ? K.basta.n : 0)) K.basta = { n: n[0] + n[1], id, ord: K.ord, bild: K.bilder[id] };
        });
        K.fas = "visa"; K.slutar = t + 10000; return true;
      }
      if (K.fas === "visa" && slut) {
        if (K.runda < K.antal) klotter.nasta();
        else avsluta({ spel: "klotter", basta: K.basta, placering: rang(aktiva().map(p => ({ id: p.id, v: K.poang[p.id] || 0, text: K.duell ? (K.poang[p.id] || 0) + " poäng" : (K.poang[p.id] || 0) === 1 ? "1 röst" : (K.poang[p.id] || 0) + " röster" }))) });
        return true;
      }
      return false;
    }
  };

  /* ---------- Tre mot en ---------- */
  const M = window.Info.arena;
  const BANOR = [
    [[31, 27, 7], [89, 27, 7], [31, 63, 7], [89, 63, 7]],
    [[60, 19, 8], [60, 71, 8], [27, 45, 7], [93, 45, 7]],
    [[37, 23, 6], [86, 26, 8], [33, 65, 8], [82, 68, 6]]
  ];
  const HORN = [[9, 13], [111, 80], [111, 13], [9, 80], [9, 45], [111, 45]];
  // Fler astronauter ger ett snabbare monster och fler kristaller, så att det blir jämnt.
  const MAL = [0, 8, 8, 12, 17, 21], TINA = [0, 2500, 4500, 9000, 0, 0];
  let fys = {}, senastStrid = 0, varit = [], kristallNr = 0;
  const avst = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const jakt = {
    get fys() { return fys; },
    start() {
      const ids = aktiva().map(p => p.id);
      let kvar = ids.filter(i => !varit.includes(i));
      if (!kvar.length) { varit = []; kvar = ids; }
      const monster = slump(kvar); varit.push(monster);
      const astro = ids.filter(i => i !== monster), t = nu();
      fys = {};
      const horn = blanda(HORN.slice(0, 4)).concat(HORN.slice(4));
      fys[monster] = { x: 60, y: 45, r: 7, monster: true };
      astro.forEach((id, i) => { fys[id] = { x: horn[i][0], y: horn[i][1], r: 4.2 }; });
      for (const f of Object.values(fys)) Object.assign(f, { ix: 0, iy: 0, sett: 0, rusar: 0, vila: 0, stopp: 0, skydd: 0, frusen: false, rad: 0, fast: 0, ganger: 0 });
      S.jakt = { omgang: ++S.nr, monster, hinder: slump(BANOR), kristaller: [], samlade: 0, mal: MAL[astro.length], antal: astro.length, frusna: [], stat: {}, start: t + 4500, slutar: t + 4500 + 70000 };
      ids.forEach(i => { S.jakt.stat[i] = { k: 0, r: 0, f: 0 }; });
      for (let i = 0; i < 4; i++) jakt.nyKristall();
      senastStrid = t;
    },
    nyKristall() {
      const J = S.jakt;
      for (let i = 0; i < 60; i++) {
        const p = { x: hel(8, M.b - 8), y: hel(8, M.h - 8) };
        if (J.hinder.some(h => Math.hypot(h[0] - p.x, h[1] - p.y) < h[2] + 6)) continue;
        if (J.kristaller.some(k => Math.hypot(k[0] - p.x, k[1] - p.y) < 24) && i < 40) continue;
        if (Object.values(fys).some(f => avst(f, p) < 16) && i < 50) continue;
        J.kristaller.push([p.x, p.y, ++kristallNr]); return;
      }
    },
    ta(m) {
      const f = fys[m.id], t = nu();
      if (!f) return false;
      if (m.t === "ror") {
        const l = Math.hypot(m.x, m.y);
        if (!isFinite(l)) return false;
        f.ix = l > 0.2 ? m.x / l : 0; f.iy = l > 0.2 ? m.y / l : 0; f.sett = t; if (m.n > 0) { f.n = m.n; f.nTid = t; }
      } else if (m.t === "rusa" && t > f.vila && t > S.jakt.start && !f.frusen) {
        f.rusar = t + M.rusa; f.vila = t + (f.monster ? M.vilaMonster : M.vilaAstro);
      }
      return false;
    },
    // Ett steg i simuleringen, körs cirka 30 gånger i sekunden.
    steg() {
      const J = S.jakt, t = nu(), dt = Math.min(0.1, (t - senastStrid) / 1000);
      senastStrid = t;
      if (t < J.start) return false;
      let andrat = false;
      const med = aktiva().map(p => p.id).filter(i => fys[i]);
      const astro = med.filter(i => i !== J.monster), mon = fys[J.monster];
      for (const id of Object.keys(fys)) {
        const f = fys[id];
        if (f.frusen || t < f.stopp || !med.includes(id) || t - f.sett > 2500) continue;
        const v = window.Jakt.fart(J, f.monster, t < f.rusar);
        window.Jakt.flytta(f, f.ix * v * dt, f.iy * v * dt, J, M);
      }
      for (const id of astro) {
        const f = fys[id];
        if (f.frusen) {
          const hjalp = astro.find(o => o !== id && !fys[o].frusen && avst(fys[o], f) < 10.5);
          f.rad = hjalp ? f.rad + dt / 0.6 : Math.max(0, f.rad - dt);
          if (f.rad >= 1 || (TINA[J.antal] && t > f.fast + TINA[J.antal])) {
            f.frusen = false; f.rad = 0; f.skydd = t + 1800; andrat = true;
            if (hjalp) J.stat[hjalp].r++;
          }
          continue;
        }
        const i = J.kristaller.findIndex(k => Math.hypot(k[0] - f.x, k[1] - f.y) < f.r + 3.6);
        if (i >= 0) { J.kristaller.splice(i, 1); J.samlade++; J.stat[id].k++; jakt.nyKristall(); andrat = true; }
        if (med.includes(J.monster) && t > f.skydd && t > mon.stopp && avst(f, mon) < f.r + mon.r - 1.5) {
          f.frusen = true; f.fast = t; f.rad = 0; f.ganger++; mon.stopp = t + 1300; mon.rusar = 0; J.stat[J.monster].f++; andrat = true;
        }
      }
      J.frusna = astro.filter(i => fys[i].frusen);
      const vann = !med.includes(J.monster) || J.samlade >= J.mal ? "astro"
        : !astro.length || (astro.length > 1 ? J.frusna.length === astro.length : fys[astro[0]].ganger >= 3) || t > J.slutar ? "monster" : null;
      if (vann) { jakt.klart(vann, t > J.slutar); return true; }
      return andrat;
    },
    klart(vann, tid) {
      const J = S.jakt, n = (a, en, fler) => a + " " + (a === 1 ? en : fler);
      const rader = aktiva().filter(p => J.stat[p.id]).map(p => {
        const s = J.stat[p.id], ar = p.id === J.monster;
        return { id: p.id, v: ar === (vann === "monster") ? 1 : 0, text: ar ? n(s.f, "fångst", "fångster") : n(s.k, "kristall", "kristaller") + (s.r ? ", " + n(s.r, "räddning", "räddningar") : "") };
      });
      avsluta({ spel: "jakt", vann, tid, monster: J.monster, samlade: J.samlade, mal: J.mal, placering: rang(rader),
        stjarnor: p => p.id === J.monster ? (vann === "monster" ? 5 : 1) : (vann === "astro" ? 3 : 1) });
    },
    tick() { return false; },
    pos() {
      const t = nu();
      return Object.keys(fys).map(id => {
        const f = fys[id];
        return [id, Math.round(f.x * 10) / 10, Math.round(f.y * 10) / 10, (f.frusen ? 1 : 0) | (t < f.skydd ? 2 : 0) | (t < f.rusar ? 4 : 0) | (t < f.stopp ? 8 : 0), Math.round(f.rad * 10), f.n ? Math.round(f.n + t - f.nTid) : 0];
      });
    }
  };
  return { stopp, klotter, jakt };
};
