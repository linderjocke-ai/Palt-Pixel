/* Palt & pixel – kontosidan */
(() => {
  "use strict";
  const K = window.PPKonto;
  const $ = (id) => document.getElementById(id);
  const visa = (id) => {
    $("laddar").hidden = true;
    ["ej-aktiv", "utloggad", "inloggad"].forEach((x) => { $(x).hidden = x !== id; });
  };
  const SATT = { google: "Google", azure: "Microsoft", apple: "Apple", email: "E-postlänk" };
  // Kom man precis tillbaka från inloggningen? Då ska man vidare, inte stanna här.
  const nyssInloggad = /[?&#](code|access_token|token_hash)=/.test(location.href);
  const datum = (d) => new Date(d).toLocaleDateString("sv-SE", { day: "numeric", month: "long", year: "numeric" });

  if (!K || !K.harKonto) { visa("ej-aktiv"); return; }

  document.querySelectorAll(".inlogg-knapp").forEach((b) => {
    if (!K.inloggning.includes(b.dataset.provider)) b.hidden = true;
  });
  if (!K.inloggning.includes("epost")) $("epost-form").hidden = true;

  // Namn på spelen hämtas från projects.json, så att nya spel syns rätt utan ändringar här
  const namnLofte = fetch("/projects.json").then((r) => r.json()).then((j) => {
    const lista = Array.isArray(j) ? j : j.projekt || j.projects || [];
    const m = {};
    lista.forEach((p) => { m[p.id] = { namn: p.namn || p.titel || p.title || p.id, sida: p.lank || "/" + p.id + "/" }; });
    return m;
  }).catch(() => ({}));

  K.klient().then(async (sb) => {
    if (!sb) { visa("ej-aktiv"); return; }

    const rita = async () => {
      const { data } = await sb.auth.getSession();
      const s = data.session;
      if (!s) { visa("utloggad"); return; }

      if (nyssInloggad) {
        let dit = "/";
        try {
          const t = sessionStorage.getItem("pp_tillbaka");
          if (t && /^\/[\w\-\/]*$/.test(t) && !t.startsWith("/konto")) dit = t;
          sessionStorage.removeItem("pp_tillbaka");
          sessionStorage.setItem("pp_valkommen", "1");
        } catch (e) { }
        location.replace(dit);
        return;
      }

      const u = s.user, epost = u.email || "";
      $("anvandare").textContent = epost || "okänd";
      $("avatar").textContent = (epost[0] || "?").toUpperCase();
      $("u-epost").textContent = epost || "–";
      const satt = (u.app_metadata && (u.app_metadata.provider || (u.app_metadata.providers || [])[0])) || "email";
      $("u-satt").textContent = SATT[satt] || satt;
      $("u-skapad").textContent = u.created_at ? datum(u.created_at) : "–";
      visa("inloggad");

      const lista = $("sparningar");
      const [{ data: rader }, namn] = await Promise.all([
        sb.from("sparningar").select("spel,sparad_at").order("sparad_at", { ascending: false }),
        namnLofte,
      ]);
      lista.replaceChildren();
      if (!rader || !rader.length) {
        const li = document.createElement("li");
        li.className = "tom";
        li.innerHTML = 'Inga sparade spel än. <a href="/spel/">Hitta ett spel</a> så sparas det här automatiskt.';
        lista.appendChild(li);
        return;
      }
      for (const r of rader) {
        const info = namn[r.spel] || { namn: r.spel, sida: "/" + r.spel + "/" };
        const li = document.createElement("li");
        const text = document.createElement("div");
        const b = document.createElement("strong"); b.textContent = info.namn;
        const t = document.createElement("span");
        t.textContent = "Sparat " + new Date(r.sparad_at).toLocaleString("sv-SE", { dateStyle: "medium", timeStyle: "short" });
        text.append(b, t);
        const a = document.createElement("a");
        a.className = "knapp knapp-liten"; a.href = info.sida; a.textContent = "Fortsätt spela";
        li.append(text, a);
        lista.appendChild(li);
      }
    };

    sb.auth.onAuthStateChange((h) => { if (h !== "INITIAL_SESSION") rita(); });
    rita();

    $("logga-ut").addEventListener("click", async () => {
      await sb.auth.signOut();
      try { localStorage.removeItem("pp_inloggad"); } catch (e) { }
      location.href = "/";
    });

    document.querySelectorAll(".inlogg-knapp").forEach((b) => {
      b.addEventListener("click", async () => {
        const provider = b.dataset.provider;
        const { error } = await sb.auth.signInWithOAuth({
          provider,
          options: { redirectTo: location.origin + "/konto/", scopes: provider === "azure" ? "email" : undefined }
        });
        if (error) K.toast("Det gick inte att logga in just nu. Försök igen om en stund.");
      });
    });

    const form = $("epost-form"), fel = $("epost-fel"), klar = $("epost-klar");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const epost = form.epost.value.trim();
      fel.hidden = true;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(epost)) {
        fel.textContent = "Skriv en e-postadress, till exempel namn@exempel.se.";
        fel.hidden = false;
        form.epost.focus();
        return;
      }
      const { error } = await sb.auth.signInWithOtp({ email: epost, options: { emailRedirectTo: location.origin + "/konto/" } });
      if (error) {
        fel.textContent = "Länken kunde inte skickas. Försök igen om en stund.";
        fel.hidden = false;
        return;
      }
      form.hidden = true;
      klar.textContent = "Kolla din e-post! Vi har skickat en länk till " + epost + ". Öppna den på den här enheten för att logga in.";
      klar.hidden = false;
    });
    form.epost.addEventListener("input", () => { fel.hidden = true; });
  });
})();
