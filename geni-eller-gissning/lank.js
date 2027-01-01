// Koppling mellan tv:n och telefonerna (Supabase Realtime, broadcast).
window.Lank = (() => {
  let klient = null;
  function kanal(namn, vidMeddelande, vidAnsluten) {
    const K = window.PP_KONFIG;
    if (!window.supabase || !K || !K.supabaseUrl) return null;
    klient = klient || window.supabase.createClient(K.supabaseUrl, K.supabaseAnonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const k = klient.channel("geni-" + namn, { config: { broadcast: { self: false } } });
    k.on("broadcast", { event: "m" }, ({ payload }) => vidMeddelande(payload));
    k.subscribe(status => { if (status === "SUBSCRIBED" && vidAnsluten) vidAnsluten(); });
    return { skicka: data => k.send({ type: "broadcast", event: "m", payload: data }), stang: () => klient.removeChannel(k) };
  }
  const slump = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");
  const el = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; };
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  return { kanal, slump, el, esc };
})();

// Ikon per kategori. Kategorier utan egen bild får spelets frågetecken.
window.Lank.katIkon = namn => {
  const fil = { "Tv-serier & filmer": "film", "Musik": "musik", "Tv-spel": "tvspel", "VR": "vr", "YouTubers": "youtube", "Memes": "memes", "Manga & anime": "manga", "Geografi & resor": "geografi", "Historia": "historia", "Natur & djur": "natur", "Cuphead": "cuphead" }[namn];
  return fil ? `<img class="kikon" src="/geni-eller-gissning/ikoner/${fil}.png" alt="">` : `<span class="kikon">?</span>`;
};
