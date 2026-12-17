/* Gemensamt för övningarna på paltpixel.se/elev: uppläsning, stjärnor, jubel och tillbaka-knappen. */
(() => {
  const HOGTALARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';

  // Inspelade texter (Piper NST) finns i /elev/ljud/. Saknas en text används webbläsarens svenska röst.
  let inspelat = {};
  const laddat = fetch("/elev/ljud/index.json").then((r) => r.json()).then((j) => { inspelat = j; }).catch(() => {});
  let spelar = null, knappNu = null;
  function stopp() {
    if (spelar) { spelar.pause(); spelar = null; }
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    if (knappNu) { knappNu.classList.remove("spelar"); knappNu = null; }
  }
  async function lasUpp(text, knapp) {
    stopp();
    await laddat;
    if (knapp) { knappNu = knapp; knapp.classList.add("spelar"); }
    const klar = () => { if (knapp) knapp.classList.remove("spelar"); };
    if (inspelat[text]) {
      spelar = new Audio("/elev/ljud/" + inspelat[text]);
      spelar.addEventListener("ended", klar);
      spelar.play().catch(klar);
      return;
    }
    if (!("speechSynthesis" in window)) return klar();
    const u = new SpeechSynthesisUtterance(text);
    const rost = speechSynthesis.getVoices().find((v) => /^sv/i.test(v.lang));
    if (rost) u.voice = rost;
    u.lang = "sv-SE"; u.rate = 0.9; u.onend = klar;
    speechSynthesis.speak(u);
  }

  // Alla knappar med data-las="text" läser upp sin text
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-las]");
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    lasUpp(b.dataset.las, b.classList.contains("lyssna") ? b : null);
  });
  function lyssnaKnapp(text, liten = false, etikett = "Lyssna") {
    return `<button type="button" class="lyssna${liten ? " liten" : ""}" data-las="${text.replace(/"/g, "&quot;")}" aria-label="${etikett}">${HOGTALARE}</button>`;
  }

  function stjarnor(antal, max) {
    return Array.from({ length: max }, (_, i) => `<span class="${i < antal ? "fa" : ""}">★</span>`).join("");
  }

  function jubel() {
    const farger = ["#F3B315", "#E5484D", "#3FA45B", "#3B82F6", "#F28C28", "#A66BD6"];
    for (let i = 0; i < 70; i++) {
      const k = document.createElement("div");
      k.className = "konfetti";
      k.style.left = Math.random() * 100 + "vw";
      k.style.background = farger[i % farger.length];
      k.style.animationDelay = Math.random() * 0.6 + "s";
      k.style.animationDuration = 1.4 + Math.random() * 1.2 + "s";
      document.body.appendChild(k);
      setTimeout(() => k.remove(), 3400);
    }
  }

  function klart({ rubrik, text, knappText, knappGor, lasText }) {
    const r = document.createElement("div");
    r.className = "o-klart";
    r.innerHTML = `<div class="o-klart-ruta" role="dialog" aria-live="polite">
      <div class="stora">★★★</div><h2>${rubrik}</h2><p>${text}</p>
      <div class="o-klart-knappar"><button type="button" class="o-stor">${knappText}</button></div></div>`;
    document.body.appendChild(r);
    r.querySelector(".o-stor").addEventListener("click", () => { r.remove(); knappGor(); });
    r.querySelector(".o-stor").focus();
    jubel();
    if (lasText) lasUpp(lasText);
  }

  // Tillbaka-knappen leder alltid till elevsidan
  try { sessionStorage.setItem("pp_elev", "1"); } catch (e) {}

  window.Ovning = { lasUpp, stopp, lyssnaKnapp, stjarnor, jubel, klart, HOGTALARE };
})();
