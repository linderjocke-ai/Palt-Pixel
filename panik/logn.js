/* Lögnen: en konstig men sann mening saknar ett ord. Alla hittar på, sedan gissar man vad som är sant. */
"use strict";
// [meningen, det sanna svaret, påhittade svar, andra sätt att skriva det sanna svaret]
window.Lognbank = [
  ["I Schweiz är det förbjudet att äga ett ensamt ___.", "marsvin", ["får", "gökur", "akvarium", "piano"], ["ett marsvin"]],
  ["Vombaten är ett djur i Australien. Dess bajs är format som ___.", "kuber", ["ringar", "spiraler", "hjärtan", "korvar"], ["tärningar", "fyrkanter", "en kub", "kub", "små kuber"]],
  ["Skottlands nationaldjur är ___.", "enhörningen", ["sjöodjuret", "grävlingen", "den röda katten", "igelkotten"], ["enhörning", "en enhörning"]],
  ["En bläckfisk har tre ___.", "hjärtan", ["magar", "hjärnor", "näsor", "ryggrader"], ["hjärta"]],
  ["År 1932 skickade Australien ut soldater med kulsprutor mot ___. Soldaterna förlorade.", "emuer", ["kaniner", "krokodiler", "gräshoppor", "kängurur"], ["emu", "stora fåglar", "fåglar", "emus"]],
  ["På 1830-talet såldes ketchup i USA som ___.", "medicin", ["hårfärg", "målarfärg", "läppstift", "myggmedel"], ["läkemedel"]],
  ["Hajar fanns på jorden innan det fanns ___.", "träd", ["salt i havet", "regn", "fiskar", "ben"], ["träden"]],
  ["Världens kortaste krig utkämpades 1896. Det varade i ungefär ___ minuter.", "38", ["4", "115", "12", "77"], ["trettioåtta", "38 minuter"]],
  ["En fjäril känner smak med sina ___.", "fötter", ["vingar", "ögon", "antenner", "knän"], ["fötterna", "ben", "tår"]],
  ["Mellan 1912 och 1948 kunde man vinna OS-medalj i ___.", "diktning", ["bakning", "snickeri", "kaninhoppning", "visselkonst"], ["dikt", "poesi", "litteratur", "konst", "att skriva dikter", "måleri"]],
  ["Det norska gardet har en general som är en ___.", "pingvin", ["älg", "get", "häst", "robot"], ["en pingvin"]],
  ["Tungan på en blåval väger ungefär lika mycket som ___.", "en elefant", ["en cykel", "ett piano", "en buss full med folk", "en traktor"], ["elefant", "elefanten"]],
  ["Världens första datormus var gjord av ___.", "trä", ["glas", "kork", "läder", "lera"], ["träet"]],
  ["År 1947 slutade en dator att fungera. Forskarna öppnade den och hittade ___.", "en nattfjäril", ["en smörgås", "en råtta", "en strumpa", "en tappad tand"], ["nattfjäril", "en fjäril", "fjäril", "en mal", "mal", "en insekt"]],
  ["För en botaniker är bananen egentligen ett ___.", "bär", ["gräs", "frö", "blad", "rotfrukt"], ["ett bär"]],
  ["Mannen som uppfann Pringles-burken ville bli begravd i ___.", "en Pringles-burk", ["en rymdraket", "en säck potatis", "ett kylskåp", "en gungstol"], ["pringlesburk", "en pringlesburk", "sin burk", "pringles-burken", "burken", "en chipsburk"]],
  ["En av dem som uppfann sockervaddsmaskinen arbetade som ___.", "tandläkare", ["frisör", "präst", "fårklippare", "brandman"], ["tandläkaren"]],
  ["Företaget i världen som gör flest ___ varje år är Lego.", "däck", ["hjälmar", "trappor", "dörrar", "segelbåtar"], ["hjul", "bildäck"]],
  ["Kleopatra levde närmare i tid till ___ än till bygget av den stora pyramiden.", "månlandningen", ["den första människan", "Trojanska kriget", "stenåldern", "den första båten"], ["den första månlandningen"]],
  ["De första kamelerna i världen levde i ___.", "Nordamerika", ["Norge", "Kina", "Australien", "Italien"], ["Amerika", "USA"]],
  ["Giraffens långa hals har exakt ___ halskotor.", "sju", ["tjugosex", "fjorton", "fyrtioen", "nitton"], ["7"]],
  ["Flodhästens svett är ___.", "röd", ["blå", "söt", "självlysande", "grön"], ["rött", "rosa", "röd och klibbig"]],
  ["En uggla kan inte röra sina ___.", "ögon", ["tår", "öron", "ögonlock", "knän"], ["ögonen", "ögonglober"]],
  ["Om det fanns ett tillräckligt stort badkar skulle planeten Saturnus ___ i det.", "flyta", ["koka", "explodera", "smälta", "krympa"], ["flyta omkring"]],
  ["I Islands telefonkatalog stod folk i ordning efter sitt ___.", "förnamn", ["yrke", "skostorlek", "stjärntecken", "husnummer"], ["förnamnet"]],
  ["I en italiensk stad finns en gratis fontän där det rinner ___.", "rödvin", ["olivolja", "varm choklad", "tomatsoppa", "kolsyrat vatten"], ["vin", "rött vin"]],
  ["Katter kan inte känna smaken av något ___.", "sött", ["salt", "kallt", "gammalt", "surt"], ["som är sött", "söta saker", "socker"]],
  ["Kolibrin är den enda fågeln som verkligen kan ___.", "flyga baklänges", ["sova i luften", "flyga utan fjädrar", "nysa", "simma upp och ner"], ["flyga bakåt", "backa"]],
  ["Under pälsen har isbjörnen ___ hud.", "svart", ["rosa", "blå", "randig", "genomskinlig"], ["mörk"]],
  ["Forskare har lärt bin att leta efter ___.", "bomber", ["försvunna barn", "guld", "borttappade nycklar", "vattenläckor"], ["sprängämnen", "minor", "bomb", "sprängmedel"]],
  ["Bubbelplast skulle från början bli ___.", "tapet", ["en madrass", "ett växthusgolv", "en badring", "en regnrock"], ["tapeter", "en tapet"]],
  ["Leran Play-Doh användes först till att ___.", "rengöra tapeter", ["laga tänder", "täta båtar", "mata grisar", "göra avtryck av fötter"], ["göra rent tapeter", "tvätta tapeter", "städa", "rengöra"]],
  ["När astronauter är länge i rymden blir de ___.", "längre", ["fräknigare", "färgblinda", "håriga", "snällare"], ["lite längre", "högre"]],
  ["Innan Nintendo gjorde tv-spel tillverkade företaget ___.", "spelkort", ["tandkräm", "symaskiner", "paraplyer", "tofflor"], ["kortlekar", "kortlek"]],
  ["När Samsung startade 1938 sålde företaget bland annat ___.", "torkad fisk", ["hästskor", "frimärken", "träben", "stearinljus"], ["fisk", "torr fisk", "nudlar"]],
  ["Innan Lamborghini gjorde sportbilar gjorde företaget ___.", "traktorer", ["gräddvispar", "barnvagnar", "orglar", "ubåtar"], ["traktor"]],
  ["En forskare fick ett pris för att ha fått ___ att sväva med magneter.", "en groda", ["sin svärmor", "en kopp te", "en pannkaka", "en hamster"], ["groda", "en levande groda", "grodor"]],
  ["På sommaren blir Eiffeltornet omkring 15 centimeter ___.", "högre", ["smalare", "lägre", "bredare", "snedare"], ["längre"]],
  ["Sverige har fler ___ än något annat land i världen.", "öar", ["bastur", "rondeller", "loppisar", "postlådor"], ["öar i havet"]],
  ["År 2006 förbjöd två stora flygbolag ___ på sina plan.", "surströmming", ["dragspel", "sockerdricka", "träskor", "sugrör"], ["surströmmingar"]],
  ["Koalans ___ är så likt människans att poliser skulle kunna ta fel.", "fingeravtryck", ["skratt", "fotspår", "hår", "blod"], ["fingeravtrycken"]],
  ["Om man rakade en tiger skulle man se att den har randig ___.", "hud", ["tunga", "mage", "svans", "skugga"], ["skinn"]],
  ["En krokodil kan inte ___.", "räcka ut tungan", ["blunda med ett öga", "svänga åt vänster", "höra musik", "äta glass"], ["sträcka ut tungan", "räcka tunga", "sticka ut tungan"]],
  ["På den japanska ön Tashirojima finns det fler ___ än människor.", "katter", ["cyklar", "statyer", "robotar", "badkar"], ["katt"]],
  ["Ett dygn på Venus är längre än ett ___ på Venus.", "år", ["regnväder", "kalas", "oväder", "berg"], ["venusår"]],
  ["Morötter var ofta ___ innan man odlade fram de orangea.", "lila", ["blå", "fyrkantiga", "giftiga", "håriga"], ["violetta"]],
  ["Råttor och hästar har en sak gemensamt: de kan inte ___.", "kräkas", ["rapa", "sova på rygg", "klia sig", "se grönt"], ["spy"]],
  ["I en kyrka i Tyskland spelas en orgellåt som är slut år ___.", "2640", ["2041", "2100", "2999", "2222"], []],
  ["Det första som såldes med streckkod i en affär var ett paket ___.", "tuggummi", ["blöjor", "havregryn", "spelkort", "frysta ärtor"], ["tuggummin"]],
  ["En astronaut har spelat ___ på månen.", "golf", ["trumpet", "schack", "dragspel", "basket"], ["lite golf"]],
  ["Dockan Barbie har ett efternamn. Hon heter Barbie ___.", "Roberts", ["Johnson", "Sunshine", "Malibu", "Andersson"], ["robert"]],
  ["I Frankrike heter Pippi Långstrump ___.", "Fifi Brindacier", ["Lulu Spaghetti", "Zizi Longue", "Mimi Carotte", "Pipette Dubois"], ["fifi"]],
  ["I Finland heter Kalle Anka ___.", "Aku Ankka", ["Pekka Kvakk", "Kalle Lintu", "Jukka Jokkinen", "Eero Ankkala"], ["aku", "aku anka"]],
  ["Björndjuret är mindre än en millimeter och har överlevt en resa i ___ utan skydd.", "rymden", ["en vulkan", "en tvättmaskin", "ett åskmoln", "en valmage"], ["yttre rymden"]],
  ["Kung Adolf Fredrik dog efter en enorm middag. Till efterrätt åt han ___.", "semlor", ["pannkakor", "sockerkaka", "blåbärspaj", "glasstårta"], ["hetvägg", "fjorton semlor", "14 semlor", "semla"]],
  ["Regalskeppet Vasa hann segla ungefär ___ meter innan det sjönk.", "1 300", ["90", "12 000", "400", "5 500"], ["1300", "1,3 km"]],
  ["Världens största öken finns i ___.", "Antarktis", ["Kina", "Mexiko", "Brasilien", "Mongoliet"], ["sydpolen", "på sydpolen"]],
  ["Havsuttrar håller ibland varandra i ___ när de sover.", "tassarna", ["svansarna", "morrhåren", "öronen", "nackskinnet"], ["handen", "händerna", "tassen", "tass", "hand"]]
];
window.LognVard = function (A) {
  const { S, nu, aktiva, slump, blanda, rang, avsluta } = A, BANK = window.Lognbank, ANTAL = 4, TID = { skriv: 55000, valj: 32000 };
  let anvanda = [], fraga = null, svar = [], skrivna = {};
  const ren = s => String(s).toLowerCase().replace(/[^a-zåäöéü0-9 ]/g, "").replace(/\s+/g, " ").trim(), karna = s => ren(s).replace(/^(en|ett|den|det|de|sin|sina) /, "");
  const sann = t => [fraga[1]].concat(fraga[3]).some(x => karna(x) === karna(t));
  const spel = {
    start() { S.logn = { runda: 0, antal: ANTAL, poang: {}, fas: "" }; aktiva().forEach(p => { S.logn.poang[p.id] = 0; }); spel.nasta(); },
    nasta() {
      const L = S.logn; if (anvanda.length > BANK.length - ANTAL - 1) anvanda = anvanda.slice(-10); const l = BANK.map((_, i) => i).filter(i => !anvanda.includes(i)), i = slump(l); anvanda.push(i); fraga = BANK[i]; svar = []; skrivna = {};
      L.runda++; L.fraga = fraga[0]; L.fas = "skriv"; L.klara = []; L.svar = []; L.val = {}; L.visa = null; L.slutar = nu() + TID.skriv + (L.runda === 1 ? 5000 : 0);
    },
    // Det här frågar botarna efter. Det skickas aldrig till telefonerna förrän svaren visas.
    botlogn: () => { const t = Object.values(skrivna).map(karna), l = fraga[2].filter(x => !t.includes(karna(x))); return slump(l.length ? l : fraga[2]); }, agare: i => svar[i] && svar[i].av, ratt: () => svar.findIndex(s => s.sant),
    ta(m) {
      const L = S.logn; if (m.runda !== L.runda) return false;
      if (m.t === "logn" && L.fas === "skriv" && !L.klara.includes(m.id)) { const t = String(m.text || "").replace(/\s+/g, " ").trim().slice(0, 40); if (!ren(t)) return false; if (sann(t)) { L.nej = L.nej || {}; L.nej[m.id] = (L.nej[m.id] || 0) + 1; return true; } skrivna[m.id] = t; L.klara.push(m.id); return true; }
      if (m.t === "gissa" && L.fas === "valj" && L.val[m.id] == null && svar[m.pa] && !svar[m.pa].av.includes(m.id)) { L.val[m.id] = m.pa; return true; }
      return false;
    },
    valj(t) {
      const L = S.logn, l = []; aktiva().forEach(p => { const x = skrivna[p.id]; if (!x) return; const q = l.find(s => karna(s.text) === karna(x)); if (q) q.av.push(p.id); else l.push({ text: x, av: [p.id] }); });
      l.push({ text: fraga[1], av: [], sant: true }); const mal = Math.max(4, Math.min(7, aktiva().length + 2)); blanda(fraga[2].slice()).forEach(x => { if (l.length < mal && !l.some(s => karna(s.text) === karna(x))) l.push({ text: x, av: [], spel: true }); });
      svar = blanda(l); L.svar = svar.map(s => s.text); L.egna = {}; svar.forEach((s, i) => s.av.forEach(id => { L.egna[id] = i; })); L.fas = "valj"; L.slutar = t + TID.valj;
    },
    visa(t) {
      const L = S.logn, valt = i => Object.keys(L.val).filter(id => L.val[id] === i); L.fas = "visa"; L.fick = {};
      const ge = (id, n) => { L.fick[id] = (L.fick[id] || 0) + n; L.poang[id] = (L.poang[id] || 0) + n; };
      // Lögnerna avslöjas en i taget, sist kommer sanningen.
      const ordning = svar.map((s, i) => i).filter(i => !svar[i].sant && valt(i).length).sort((a, b) => valt(a).length - valt(b).length).concat(svar.findIndex(s => s.sant));
      svar.forEach((s, i) => { const v = valt(i); if (s.sant) v.forEach(id => ge(id, 2)); else s.av.forEach(id => { const n = v.filter(x => x !== id).length; if (n) ge(id, n); }); });
      L.visa = ordning.map(i => ({ i, av: svar[i].av, valt: valt(i), sant: !!svar[i].sant })); L.steg = 0; L.byt = t + 2600; L.slutar = t + 2600 * ordning.length + 6500;
    },
    tick(t) {
      const L = S.logn, slut = t > L.slutar, alla = f => aktiva().length && aktiva().every(f);
      if (L.fas === "skriv" && (slut || alla(p => L.klara.includes(p.id)))) { spel.valj(t); return true; }
      if (L.fas === "valj" && (slut || alla(p => L.val[p.id] != null))) { spel.visa(t); return true; }
      if (L.fas === "visa") {
        if (L.steg < L.visa.length && t > L.byt) { L.steg++; L.byt = t + 2600; return true; }
        if (slut) { if (L.runda < ANTAL) spel.nasta(); else avsluta({ spel: "logn", placering: rang(aktiva().map(p => ({ id: p.id, v: L.poang[p.id] || 0, text: `${L.poang[p.id] || 0} poäng` }))) }); return true; }
      }
      return false;
    }
  };
  return spel;
};
window.LognVy = function (H, V) {
  const { app, id, esc, satt, knapp, ljud, vibrera, send } = H, { spelare, chips, markera, medlemmar, nedrakna } = V, Bild = window.Bild, har = () => H.tv || !H.S().tv, namn = (S, x) => esc(spelare(S, x).namn), rad = (S, l) => l.map(x => namn(S, x)).join(", ").replace(/, ([^,]*)$/, " och $1");
  const mening = (q, t) => esc(q).replace("___", t ? `<mark>${esc(t)}</mark>` : '<span class="lucka"></span>');
  function vy(S) {
    const L = S.logn, nyckel = "logn" + S.nr + "-" + L.runda + L.fas, topp = `<p class="runda">Mening ${L.runda} av ${L.antal}</p>`;
    if (L.fas === "skriv") {
      if (H.tv || !(id in L.poang)) { satt(nyckel + medlemmar(S), `${topp}<div class="lognfraga">${mening(L.fraga)}</div><p class="twist">Hitta på något som låter sant</p><div class="sekunder" id="sek"></div>${chips(S)}`, () => { if (har()) ljud("svep"); nedrakna(L.kvar, true); }); markera(L.klara, "klar"); return; }
      if (L.klara.includes(id)) { satt(nyckel + "klar" + medlemmar(S), `${topp}<div class="introbild">${Bild.logn()}</div><h2>Lögnen är inne!</h2>${chips(S)}`); markera(L.klara, "klar"); return; }
      satt(nyckel, `${topp}<div class="lognfraga">${mening(L.fraga)}</div><form id="lognform" autocomplete="off"><input id="logntext" maxlength="40" placeholder="Din lögn" aria-label="Din lögn" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="send"><button class="gron" type="submit">Skicka lögnen</button></form><p id="lognsvar">Hitta på ett svar som de andra går på. <span class="sekunder liten" id="sek"></span></p>`, () => {
        if (har()) ljud("svep"); nedrakna(L.kvar, false); const f = app.querySelector("#lognform"), i = app.querySelector("#logntext"); setTimeout(() => { try { i.focus({ preventScroll: true }); } catch (e) {} }, 350);
        f.onsubmit = e => { e.preventDefault(); const t = i.value.trim(); if (!t) { ljud("fel"); return i.focus(); } ljud("ratt"); vibrera(25); send({ t: "logn", runda: L.runda, text: t }); };
      });
      const n = L.nej && L.nej[id]; if (n && satt.nej !== nyckel + n) { satt.nej = nyckel + n; const i = app.querySelector("#logntext"), p = app.querySelector("#lognsvar"); ljud("fel"); vibrera(80); p.innerHTML = "<strong>Det där är faktiskt sant! Hitta på något annat.</strong>"; if (i) { i.value = ""; i.focus(); } }
      return;
    }
    if (L.fas === "valj") {
      const min = L.egna[id], med = id in L.poang, valt = L.val[id];
      satt(nyckel, `${topp}<div class="lognfraga">${mening(L.fraga)}</div><div class="lognsvar${L.svar.length > 5 ? " manga" : ""}">${L.svar.map((s, i) => `<${H.tv ? "div" : `button data-v="${i}" ${i === min || !med ? "disabled" : ""}`} class="lsv${i === min && !H.tv ? " egen" : ""}" style="--i:${i}"><span>${esc(s)}</span>${i === min && !H.tv ? "<small>din lögn</small>" : ""}</${H.tv ? "div" : "button"}>`).join("")}</div><p id="rostat"></p>${H.tv ? '<div class="sekunder" id="sek"></div>' : '<span class="sekunder liten" id="sek"></span>'}`, () => {
        if (har()) ljud("order"); nedrakna(L.kvar, false); knapp("[data-v]", b => { if (app.querySelector(".lsv.vald")) return; b.classList.add("vald"); ljud("ratt"); vibrera(25); app.querySelectorAll(".lsv").forEach(x => { x.disabled = true; }); send({ t: "gissa", runda: L.runda, pa: +b.dataset.v }); });
      });
      const n = Object.keys(L.val).length; app.querySelector("#rostat").textContent = !H.tv && med && valt == null ? "Vilket är sant?" : `${n} av ${S.spelare.filter(p => !p.borta && !p.vantar).length} har gissat`; return;
    }
    // Avslöjandet
    const v = L.visa[Math.min(L.steg, L.visa.length - 1)], text = L.svar[v.i], sist = L.steg >= L.visa.length;
    satt(nyckel + Math.min(L.steg, L.visa.length), () => {
      const gub = l => l.map(x => `<div class="lgub">${Bild.gubbe(spelare(S, x).farg, v.sant ? "vinnare" : "")}<b>${namn(S, x)}</b></div>`).join("");
      if (sist) return `${topp}<div class="lognfraga">${mening(L.fraga, L.svar[L.visa[L.visa.length - 1].i])}</div><div class="reslista lognpoang">${Object.keys(L.poang).sort((a, b) => L.poang[b] - L.poang[a]).map((x, i) => `<div class="res" style="--c:${spelare(S, x).farg};--i:${i}">${Bild.gubbe(spelare(S, x).farg)}<div><b>${namn(S, x)}</b></div>${L.fick[x] ? `<span class="stj">+${L.fick[x]}</span>` : ""}<span class="tot">${L.poang[x]}</span></div>`).join("")}</div>`;
      return `${topp}<div class="lognfraga">${mening(L.fraga)}</div><div class="avsloja ${v.sant ? "sant" : "falskt"}"><div class="lsv"><span>${esc(text)}</span></div><div class="lgubbar">${gub(v.valt)}</div><p class="stampel">${v.sant ? "SANT!" : "LÖGN!"}</p><p class="vem">${v.sant ? (v.valt.length ? `${rad(S, v.valt)} hade rätt` : "Ingen trodde på sanningen") : v.av.length ? `${rad(S, v.av)} lurade ${rad(S, v.valt)}` : `Spelet lurade ${rad(S, v.valt)}`}</p></div>`;
    }, () => { if (sist) { if (har()) { ljud("niva"); ljud("applad"); } return; } if (har()) { ljud("trumslag"); V.senare(950, () => ljud(v.sant ? "ratt" : "stopp")); } V.senare(950, () => { if (v.sant ? v.valt.includes(id) : v.av.includes(id)) { ljud("bonus"); vibrera([40, 40, 90]); } else if (v.valt.includes(id)) vibrera(160); }); });
  }
  return { vy };
};
