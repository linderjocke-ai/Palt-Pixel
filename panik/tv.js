/* TV-läget: ritar spelet på storskärm. Spelarna styr från sina telefoner. */
"use strict";
window.Tv = function (app, H) {
  const { gubbe, raket, bombbild, esc, effekt, konfetti, pip } = H;
  let ritad = "", forra = null;
  const satt = (nyckel, html, efter) => { if (nyckel === ritad) return; ritad = nyckel; app.innerHTML = html; if (efter) efter(); };
  const adress = location.host + location.pathname.replace(/\/$/, "");
  const namn = (S, id) => esc((S.spelare.find(p => p.id === id) || {}).namn || "?");
  const rad = (S, extra, klass) => `<div class="tvrad">${S.spelare.map((p, i) => `<div class="sp ${klass ? klass(p) : ""}${p.borta ? " borta" : ""}" style="--c:${p.farg};--i:${i}">${gubbe(p.farg)}<b>${esc(p.namn)}</b><small>${extra ? extra(p) : "&nbsp;"}</small></div>`).join("")}</div>`;
  const hjartan = (S, p) => `<span class="liv">${"♥".repeat(Math.max(0, S.bomb.liv[p.id] || 0)) || "ute"}</span>`;

  function qr(kod) {
    const q = window.qrcode(0, "M");
    q.addData(location.origin + location.pathname + "?rum=" + kod); q.make();
    return q.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
  }

  return function rita(S) {
    const P = S.panik, B = S.bomb;
    if (S.fas === "lobby") {
      const ledare = S.ledare ? namn(S, S.ledare) : "";
      return satt("lobby" + S.ledare + JSON.stringify(S.spelare), `<h1>Panik <em>&amp;</em> Pang</h1>
        <div class="tvlobby"><div class="qr">${qr(S.kod)}</div>
        <div><p>Skanna koden, eller gå till<br><strong>${esc(adress)}</strong><br>och skriv</p><div class="kod">${esc(S.kod)}</div></div></div>
        ${S.spelare.length ? rad(S) : ""}
        <p>${S.spelare.length < 2 ? "Väntar på spelare …" : `<strong>${ledare}</strong> väljer spel på sin telefon`}</p>`);
    }
    if (S.fas === "slut") {
      const s = S.slut, v = s.vinnare && S.spelare.find(p => p.id === s.vinnare);
      forra = null;
      return satt("slut" + S.nr, `${s.spel === "panik"
        ? `${raket.replace("raket", "raket trasig")}<div class="pang">${s.poang} poäng</div><h2>Skeppet gick sönder på nivå ${s.niva}</h2>`
        : `${v ? gubbe(v.farg, "vinnare") : ""}<div class="pang">${v ? esc(v.namn) : "Ingen"} vann!</div>`}
        ${rad(S)}<p><strong>${namn(S, S.ledare)}</strong> väljer vad som händer nu</p>`, () => { if (s.spel === "bomb") konfetti(); });
    }
    if (S.spel === "panik") {
      if (P.paus) { forra = null; return satt("paus" + P.niva, `${raket}<div class="pang">Nivå ${P.niva}</div><h2>Läs era order högt!</h2><div class="nedrakning"><b>3</b><b>2</b><b>1</b></div>`, () => pip(520, .3)); }
      if (forra) {
        if (P.skrov < forra.skrov) { app.classList.remove("skaka"); void app.offsetWidth; app.classList.add("skaka"); effekt('<div class="slag"></div>', 500); pip(90, .5, "sawtooth"); }
        else if (P.poang > forra.poang) { effekt('<div class="plus">+1</div>'); pip(990, .12); }
      }
      forra = { skrov: P.skrov, poang: P.poang };
      if (P.meteor) {
        const klara = P.meteor.klara;
        return satt("meteor" + klara.join(), `<div class="larm"><div class="meteorer"><i></i><i></i><i></i></div><h2>METEORREGN!</h2><p>Alla måste höja skölden</p>
          ${rad(S, p => klara.includes(p.id) ? "Skölden uppe" : "…", p => klara.includes(p.id) ? "klar" : "")}</div>`, () => { if (!klara.length) pip(220, .7, "sawtooth"); });
      }
      satt("panik" + P.niva + S.spelare.map(p => p.id + p.borta).join(), `<div class="tvtopp"><h2 id="tvniva"></h2><div class="skrov" id="tvskrov"></div></div>
        <div id="skepp">${raket}</div><div class="mal"><i id="tvmal"></i></div><h2 id="tvpoang"></h2>${rad(S, p => p.vantar ? "nästa omgång" : "")}`);
      app.querySelector("#tvniva").textContent = `Nivå ${P.niva}`;
      app.querySelector("#tvpoang").textContent = `${P.poang} poäng`;
      app.querySelector("#tvskrov").textContent = "◆".repeat(P.skrov) + "◇".repeat(5 - P.skrov);
      app.querySelector("#tvmal").style.width = (P.klara / P.mal * 100) + "%";
      app.querySelector("#skepp").classList.toggle("illa", P.skrov <= 2);
      return;
    }
    if (B.paus && B.sprang) return satt("pang" + B.runda, `<div class="small"><i></i><i></i><i></i></div><div class="pang stor">PANG!</div><h2>${namn(S, B.sprang)} sprängdes</h2>${rad(S, p => hjartan(S, p))}`, () => { pip(70, .9, "sawtooth"); pip(45, 1.2, "square"); });
    if (B.paus) return satt("redo", `${bombbild()}<div class="pang">Redo?</div><h2>Lös uppgiften på telefonen och kasta bomben vidare</h2>`);
    satt("bomb" + B.hallare + JSON.stringify(B.liv) + S.spelare.map(p => p.borta).join(), `<h2>${namn(S, B.hallare)} har bomben!</h2>
      <div class="tvbomb">${rad(S, p => hjartan(S, p), p => p.id === B.hallare ? "har" : "")}</div>`, () => {
      const kort = app.querySelector(".sp.har");
      if (kort) kort.insertAdjacentHTML("afterbegin", bombbild("liten"));
      pip(300, .2, "square");
    });
  };
};
