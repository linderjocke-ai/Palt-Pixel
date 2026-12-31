/* Spelledaren. Körs bara i den telefon som skapade rummet; alla andra får tillståndet skickat till sig. */
"use strict";
window.Vard = function (kod, skicka, tv) {
  const FARGER = ["#ffc53d", "#4cc9f0", "#3ddc97", "#ff5470", "#c77dff", "#ff9f43"];
  const NAMN_A = ["Turbo", "Plasma", "Kvant", "Mega", "Laser", "Palt", "Nebulosa", "Gravitations", "Reserv", "Snö", "Norrskens", "Fika"];
  const NAMN_B = ["pumpen", "spaken", "generatorn", "kvarnen", "ventilen", "kanonen", "tratten", "vispen", "kompassen", "bastun", "tutan", "kylen"];
  const slump = a => a[Math.floor(Math.random() * a.length)];
  const blanda = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const S = { tv: !!tv, ledare: null, kod, fas: "lobby", spel: null, spelare: [], panik: null, bomb: null, slut: null, nr: 0 };
  const sedd = {};
  const nu = () => Date.now();
  const hitta = id => S.spelare.find(p => p.id === id);
  const aktiva = () => S.spelare.filter(p => !p.borta && !p.vantar);

  /* ---------- Panik på skeppet ---------- */
  function startaPanik() {
    const fore = blanda(NAMN_A.slice()), efter = blanda(NAMN_B.slice());
    let n = 0;
    const paneler = {};
    for (const p of S.spelare) {
      paneler[p.id] = blanda(["knapp", "vaxel", "steg", "knapp"]).map(typ => {
        const namn = fore[n % fore.length] + efter[(n + Math.floor(n / efter.length)) % efter.length];
        return { id: "s" + n++, typ, namn, varde: 0 };
      });
    }
    S.panik = { paneler, order: {}, skrov: 5, niva: 1, klara: 0, mal: 6, poang: 0, meteor: null, tillMeteor: 7, paus: nu() + 3500 };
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
    if (S.panik.skrov <= 0) avsluta({ spel: "panik", niva: S.panik.niva, poang: S.panik.poang });
  }
  function klarad() {
    const P = S.panik;
    P.poang++; P.klara++; P.tillMeteor--;
    if (P.klara >= P.mal) {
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
      if (o.styr === sid && (s.typ === "knapp" || o.mal === varde)) { delete P.order[oid]; klarad(); }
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
    S.bomb = { liv: {}, hallare: null, slut: 0, paus: 0, sprang: null, runda: 0, uppg: 0 };
    S.spelare.forEach(p => S.bomb.liv[p.id] = 3);
    nyBomb(slump(aktiva()).id);
    S.bomb.paus = nu() + 3000; S.bomb.slut += 3000;
  }
  const levande = () => aktiva().filter(p => S.bomb.liv[p.id] > 0);
  function nyBomb(id) {
    const B = S.bomb;
    B.hallare = id; B.runda++; B.uppg = ++S.nr; B.sprang = null;
    B.slut = nu() + 16000 + Math.random() * 24000;
  }
  function kasta(id, till) {
    const B = S.bomb;
    if (!B || B.paus || B.hallare !== id || till === id) return;
    if (!levande().some(p => p.id === till)) return;
    B.hallare = till; B.uppg = ++S.nr;
  }
  function tickBomb() {
    const B = S.bomb, t = nu(), kvar = levande();
    if (kvar.length < 2) { avsluta({ spel: "bomb", vinnare: kvar[0] ? kvar[0].id : null }); return true; }
    if (B.paus) {
      if (t < B.paus) return false;
      B.paus = 0;
      if (B.sprang) { const ids = kvar.map(p => p.id); nyBomb(ids.includes(B.sprang) ? B.sprang : slump(ids)); }
      return true;
    }
    if (!kvar.some(p => p.id === B.hallare)) { B.hallare = slump(kvar).id; B.uppg = ++S.nr; return true; }
    if (t > B.slut) {
      B.liv[B.hallare]--; B.sprang = B.hallare; B.paus = t + 3500;
      return true;
    }
    return false;
  }

  /* ---------- Gemensamt ---------- */
  function avsluta(slut) { S.fas = "slut"; S.slut = slut; }
  function publicera() {
    const forsta = S.tv ? S.spelare.find(p => !p.borta) : S.spelare[0];
    S.ledare = forsta ? forsta.id : null;
    const t = nu(), k = JSON.parse(JSON.stringify(S));
    // Skicka återstående tid i stället för klockslag, telefonernas klockor går olika.
    if (k.panik) {
      for (const o of Object.values(k.panik.order)) o.kvar = o.slut - t;
      if (k.panik.meteor) k.panik.meteor.kvar = k.panik.meteor.slut - t;
    }
    if (k.bomb) delete k.bomb.slut;
    skicka(k);
  }
  function ta(m) {
    let p = hitta(m.id);
    if (m.t === "hej") {
      if (!p) {
        if (S.spelare.length >= 6) return;
        const namn = String(m.namn || "Spelare").slice(0, 12);
        const farg = FARGER.find(f => !S.spelare.some(x => x.farg === f));
        p = { id: m.id, namn, farg, borta: false, vantar: S.fas === "spel" };
        S.spelare.push(p);
      }
      const ny = p.borta; p.borta = false; sedd[m.id] = nu();
      if (ny || m.ny) publicera();
      return;
    }
    if (!p) return;
    sedd[m.id] = nu(); p.borta = false;
    const forsta = S.tv ? S.spelare.find(x => !x.borta) : S.spelare[0];
    const vard = !!forsta && forsta.id === m.id;
    if (m.t === "starta" && vard && S.fas !== "spel" && aktivaEllerNya().length >= 2) {
      S.spelare = aktivaEllerNya(); S.spelare.forEach(x => x.vantar = false);
      S.fas = "spel"; S.spel = m.spel; S.slut = null; S.panik = null; S.bomb = null;
      m.spel === "panik" ? startaPanik() : startaBomb();
    } else if (m.t === "lobby" && vard) {
      S.fas = "lobby"; S.panik = null; S.bomb = null; S.slut = null; S.spelare.forEach(x => x.vantar = false);
    } else if (S.fas === "spel" && m.t === "styr") styr(m.id, m.sid, m.varde);
    else if (S.fas === "spel" && m.t === "skold" && S.panik && S.panik.meteor) {
      if (!S.panik.meteor.klara.includes(m.id)) S.panik.meteor.klara.push(m.id);
    } else if (S.fas === "spel" && m.t === "kasta" && S.bomb && m.uppg === S.bomb.uppg) kasta(m.id, m.till);
    else return;
    publicera();
  }
  const aktivaEllerNya = () => S.spelare.filter(p => !p.borta);
  let senast = 0;
  setInterval(() => {
    const t = nu();
    let andrat = false;
    S.spelare.forEach((p, i) => { if ((i || S.tv) && !p.borta && t - sedd[p.id] > 9000) { p.borta = true; andrat = true; } });
    if (S.fas === "lobby") { const f = S.spelare.length; S.spelare = S.spelare.filter((p, i) => (!i && !S.tv) || !p.borta); if (f !== S.spelare.length) andrat = true; }
    if (S.fas === "spel") andrat = (S.spel === "panik" ? tickPanik() : tickBomb()) || andrat;
    if (andrat || t - senast > 1200) { senast = t; publicera(); }
  }, 200);
  return { ta };
};
