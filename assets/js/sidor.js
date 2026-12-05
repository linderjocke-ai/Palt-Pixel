/* Palt & pixel – gemensamt för listsidor, projektsidor och startsidan */
(() => {
  "use strict";
  const lugn = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const kanHovra = matchMedia("(hover: hover)").matches;

  /* Tillbaka: gå till föregående sida om den låg på paltpixel, annars till länkens mål. */
  document.querySelectorAll("[data-tillbaka]").forEach((a) => {
    a.addEventListener("click", (e) => {
      let frånOss = false;
      try { frånOss = document.referrer && new URL(document.referrer).origin === location.origin && document.referrer !== location.href; } catch (_) {}
      if (frånOss && history.length > 1) { e.preventDefault(); history.back(); }
    });
  });

  const SEL = ".bildkort:has(video[data-klipp]), .utvaldkort:has(video[data-klipp]), .kort:has(video[data-klipp]), .utvald:has(video[data-klipp])";

  /* Kort: spela upp ett kort klipp när muspekaren vilar på kortet. */
  function starta(kort) {
    const v = kort.querySelector("video[data-klipp]");
    if (!v || lugn) return;
    if (!v.src) v.src = v.dataset.klipp;
    v.currentTime = 0;
    const p = v.play();
    if (p) p.then(() => kort.classList.add("spelar-klipp")).catch(() => {});
  }
  function stoppa(kort) {
    const v = kort.querySelector("video[data-klipp]");
    kort.classList.remove("spelar-klipp");
    if (v) v.pause();
  }
  if (kanHovra) {
    document.addEventListener("pointerover", (e) => {
      const k = e.target.closest && e.target.closest(SEL);
      if (k && !k.contains(e.relatedTarget)) starta(k);
    });
    document.addEventListener("pointerout", (e) => {
      const k = e.target.closest && e.target.closest(SEL);
      if (k && !k.contains(e.relatedTarget)) stoppa(k);
    });
  }
  document.addEventListener("focusin", (e) => { const k = e.target.closest && e.target.closest(SEL); if (k && kanHovra) starta(k); });
  document.addEventListener("focusout", (e) => { const k = e.target.closest && e.target.closest(SEL); if (k) stoppa(k); });

  /* Filter på listsidorna: ämne, genre, mobil och sökord. Valen syns i adressen. */
  const filterRuta = document.querySelector("[data-filtrera]");
  const listan = document.querySelector("[data-lista]");
  if (filterRuta && listan) {
    const kort = [...listan.children];
    const sok = filterRuta.querySelector("[data-sok]");
    const antal = filterRuta.querySelector("[data-antal]");
    const tomt = document.querySelector("[data-tomt]");
    const chips = [...filterRuta.querySelectorAll("[data-filter]")];
    const url = new URL(location.href);
    const fran = { amne: url.searchParams.getAll("amne"), genre: url.searchParams.getAll("genre"), mobil: url.searchParams.getAll("mobil") };
    chips.forEach((c) => { if ((fran[c.dataset.filter] || []).includes(c.dataset.varde)) c.setAttribute("aria-pressed", "true"); });
    sok.value = url.searchParams.get("q") || "";
    const valda = (g) => chips.filter((c) => c.dataset.filter === g && c.getAttribute("aria-pressed") === "true").map((c) => c.dataset.varde);
    const uppdatera = () => {
      const amne = valda("amne"), genre = valda("genre"), mobil = valda("mobil").length > 0;
      const ord = sok.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      let synliga = 0;
      kort.forEach((k) => {
        const ka = k.dataset.amne.split("|");
        const ok = (!amne.length || amne.some((a) => ka.includes(a)))
          && (!genre.length || genre.includes(k.dataset.genre))
          && (!mobil || k.dataset.mobil === "ja")
          && ord.every((o) => k.dataset.sok.includes(o));
        k.hidden = !ok;
        if (ok) synliga++;
      });
      antal.textContent = synliga === kort.length ? `${kort.length} st` : `${synliga} av ${kort.length}`;
      tomt.hidden = synliga > 0;
      const ny = new URL(location.href);
      ["amne", "genre", "mobil", "q"].forEach((n) => ny.searchParams.delete(n));
      amne.forEach((a) => ny.searchParams.append("amne", a));
      genre.forEach((g) => ny.searchParams.append("genre", g));
      if (mobil) ny.searchParams.set("mobil", "ja");
      if (sok.value.trim()) ny.searchParams.set("q", sok.value.trim());
      history.replaceState(null, "", ny);
    };
    chips.forEach((c) => c.addEventListener("click", () => { c.setAttribute("aria-pressed", c.getAttribute("aria-pressed") === "true" ? "false" : "true"); uppdatera(); }));
    sok.addEventListener("input", uppdatera);
    document.querySelector("[data-rensa]")?.addEventListener("click", () => { chips.forEach((c) => c.setAttribute("aria-pressed", "false")); sok.value = ""; uppdatera(); });
    uppdatera();
  }

  /* Kopiera länk på appsidan */
  document.querySelectorAll("[data-kopiera]").forEach((b) => {
    b.addEventListener("click", async () => {
      const text = b.innerHTML;
      try { await navigator.clipboard.writeText(b.dataset.kopiera); b.textContent = "Länken är kopierad"; }
      catch (e) { window.prompt("Kopiera länken:", b.dataset.kopiera); }
      setTimeout(() => { b.innerHTML = text; }, 2200);
    });
  });

  /* Banderollen på projektsidan */
  const film = document.querySelector(".banderoll-video");
  const paus = document.querySelector("[data-paus]");
  if (film && paus) {
    const satt = () => {
      const pausad = film.paused;
      paus.setAttribute("aria-label", pausad ? "Spela filmen" : "Pausa filmen");
      paus.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">${pausad ? '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>' : '<path d="M9 6v12M15 6v12"/>'}</svg>`;
    };
    if (lugn) { film.removeAttribute("autoplay"); film.pause(); }
    paus.addEventListener("click", () => { film.paused ? film.play() : film.pause(); });
    film.addEventListener("play", satt);
    film.addEventListener("pause", satt);
    satt();
  }
})();
