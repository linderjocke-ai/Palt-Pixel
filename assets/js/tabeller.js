/*
 * Multiplikationstabellerna – nöta tabellerna 1–10 tills de sitter.
 * Två lägen: Nöta (skriv svaret på knappsatsen) och Flashcards (vänd kortet, dra åt
 * vänster = kan, åt höger = kan inte än). Plus gångerrutan som visar hur det går.
 * Används i Matteträning (Grundträning) men fungerar också fristående.
 *
 *   Tabeller.mount(element, {
 *     lagring: 'mx-tabeller',      // localStorage-nyckel för valda tabeller (och historik om ingen ges)
 *     historik: [{f:'7x8', ok:1, ms:2300, t:...}],  // tidigare svar (valfritt; annars sparas lokalt)
 *     tabeller: [7, 8],            // starta övningen direkt med de här tabellerna (valfritt)
 *     tillbaka: {text, gor()},     // knapp högst upp (valfritt)
 *     onSvar(e)                    // {a, b, tabell, svar, ok, ms, lage:'nota'|'kort'} efter varje svar
 *   })  -> { unmount() }
 *
 * Tabellens färg: grön = alla 10 övade, minst 9 gröna och ingen röd; röd = minst 3 (eller var fjärde) röda;
 * gul annars; ingen färg förrän minst 4 av tabellens uppgifter är övade.
 *
 * Färgerna i rutan (per uppgift, de senaste svaren):
 *   grön  = rätt minst de två senaste gångerna och snabbt (högst 5 s)
 *   gul   = oftast rätt men långsamt eller ibland fel
 *   röd   = fel senast eller oftare fel än rätt
 *   grå   = inte övat än
 * 7 · 8 och 8 · 7 räknas som samma uppgift.
 */
(function () {
  "use strict";

  var RUNDA = 20;          // uppgifter per omgång
  var SNABB = 5000;        // ms – snabbare än så räknas som "sitter"
  var TAL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  var IKON = {
    bak: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
    sudda: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 5H9l-6 7 6 7h12z"/><path d="m12 9 6 6M18 9l-6 6"/></svg>',
    bock: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    kryss: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    spela: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14l11-7z"/></svg>'
  };

  var CSS = [
    ".tab{--c:#1c5fd1;--c2:#e9f0fd;--gron:#2b9a57;--gron2:#e7f6ec;--gul:#c98a00;--gul2:#fff4d1;--rod:#d64545;--rod2:#fdeaea;--gra:#a9b2bf;--ink:#1f2a37;--mut:#667085;--linje:#e4e7ee;--bg:#fbfaf6;",
    "position:fixed;inset:0;z-index:30;background:var(--bg);color:var(--ink);font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;display:flex;flex-direction:column;overflow:hidden;-webkit-user-select:none;user-select:none;touch-action:manipulation;font-variant-numeric:tabular-nums}",
    ".tab *{box-sizing:border-box}",
    ".tab button{font:inherit;color:inherit;cursor:pointer;border:none;background:none;margin:0;-webkit-tap-highlight-color:transparent}",
    ".tab svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;flex:none}",
    ".tab-top{flex:none;display:flex;align-items:center;gap:8px;padding:calc(10px + env(safe-area-inset-top,0px)) 14px 6px}",
    ".tab-top .mitt{flex:1;min-width:0;text-align:center;font-weight:800;font-size:15px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".tab .tab-btn{height:44px;padding:0 16px 0 12px;border-radius:999px;background:#fff;border:1px solid var(--linje);box-shadow:0 1px 2px rgba(16,24,40,.06);font-weight:700;font-size:15px;display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;transition:transform .08s}",
    ".tab .tab-btn:active{transform:scale(.96)}",
    ".tab .tab-btn.pri{background:var(--c);border-color:transparent;color:#fff;padding:0 22px}",
    ".tab .tab-btn.pri svg{fill:currentColor;stroke:none}",
    ".tab .tab-btn.stor{height:54px;font-size:18px}",
    ".tab .tab-btn[disabled]{opacity:.45;pointer-events:none}",
    ".tab-luft{width:44px;flex:none}",

    /* Startsidan */
    ".tab-scroll{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch}",
    ".tab-meny{max-width:760px;margin:0 auto;padding:4px 18px calc(30px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:18px}",
    ".tab-meny h1{margin:0;text-align:center;font-size:clamp(28px,6vw,40px);letter-spacing:-.02em;font-weight:900}",
    ".tab-meny h2{margin:0 0 8px;font-size:17px;font-weight:800}",
    ".tab-kort{background:#fff;border:1px solid var(--linje);border-radius:20px;padding:14px;box-shadow:0 1px 3px rgba(16,24,40,.05)}",
    ".tab-sum p{margin:6px 0;font-size:16px;line-height:1.45}",
    ".tab-sum .lbl{display:inline-block;border-radius:999px;padding:2px 10px;font-size:13px;font-weight:800;margin-right:6px}",
    ".lbl.g{background:var(--gron2);color:var(--gron)}.lbl.y{background:var(--gul2);color:#9a6a00}.lbl.r{background:var(--rod2);color:var(--rod)}.lbl.n{background:#eef0f4;color:var(--mut)}",
    ".tab-sum .rad{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}",

    /* Multiplikationsrutan */
    ".tab-ruta{display:grid;grid-template-columns:repeat(11,1fr);gap:3px;max-width:560px;margin:0 auto}",
    ".tab-ruta div,.tab-ruta button{aspect-ratio:1;display:flex;align-items:center;justify-content:center;border-radius:8px;font-weight:800;font-size:clamp(12px,2.6vw,18px);background:#f7f8fa}",
    ".tab-ruta .hu{background:#eef2f8;color:var(--ink);font-size:clamp(13px,2.8vw,19px)}",
    ".tab-ruta .hu.g{background:var(--gron2);color:var(--gron)}.tab-ruta .hu.y{background:var(--gul2);color:#9a6a00}.tab-ruta .hu.r{background:var(--rod2);color:var(--rod)}",
    ".tab-ruta .hn{background:transparent;color:var(--mut);font-size:16px}",
    /* Varje tal står i en färgad cirkel: grön = kan, gul = nästan, röd = öva mer */
    ".tab-ruta .c{background:transparent;position:relative}",
    ".tab-ruta .c::before{content:'';position:absolute;inset:6%;border-radius:50%;border:2.5px solid transparent;z-index:0}",
    ".tab-ruta .c.g{color:#1f7a44}.tab-ruta .c.g::before{background:#d3f2dd;border-color:var(--gron)}",
    ".tab-ruta .c.y{color:#8a5d00}.tab-ruta .c.y::before{background:#ffecb0;border-color:#f0b400}",
    ".tab-ruta .c.r{color:#b42323}.tab-ruta .c.r::before{background:#ffd9d9;border-color:var(--rod)}",
    ".tab-ruta .c.n{color:var(--gra);font-weight:600}.tab-ruta .c.n::before{border:1.5px dashed #d5dae2}",
    ".tab-ruta .c span{position:relative;z-index:1}",
    ".tab-leg{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 14px;margin-top:10px;font-size:13px;color:var(--mut)}",
    ".tab-leg b{display:inline-block;width:14px;height:14px;border-radius:50%;margin-right:5px;vertical-align:-2px;border:2.5px solid}",

    /* Välj tabeller */
    ".tab-val{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}",
    ".tab-val button{height:58px;border-radius:16px;background:#fff;border:2px solid var(--linje);font-size:22px;font-weight:900;position:relative;transition:background .12s,border-color .12s,transform .08s}",
    ".tab-val button:active{transform:scale(.95)}",
    ".tab-val button.pa{background:var(--c);border-color:var(--c);color:#fff}",
    ".tab-val button i{position:absolute;top:6px;right:7px;width:9px;height:9px;border-radius:50%}",
    ".tab-val button i.g{background:var(--gron)}.tab-val button i.y{background:#f0b400}.tab-val button i.r{background:var(--rod)}",
    ".tab-snabb{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}",
    ".tab-snabb .tab-btn{height:38px;font-size:14px;padding:0 14px}",
    ".tab-start{display:flex;justify-content:center;margin-top:14px}",
    ".tab-start .tab-btn{min-width:240px}",

    /* Övningen */
    ".tab-spel{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(10px,2.5vh,22px);padding:0 16px calc(14px + env(safe-area-inset-bottom,0px))}",
    ".tab-prog{width:min(420px,100%);height:8px;border-radius:6px;background:#e9edf3;overflow:hidden;flex:none}",
    ".tab-prog i{display:block;height:100%;background:var(--c);border-radius:6px;transition:width .25s}",
    ".tab-fraga{display:flex;align-items:center;justify-content:center;gap:.25em;font-size:clamp(44px,12vw,76px);font-weight:900;letter-spacing:-.01em;white-space:nowrap}",
    ".tab-svar{min-width:1.9em;height:1.25em;padding:0 .15em;border-radius:18px;border:3px solid var(--c);background:#fff;display:inline-flex;align-items:center;justify-content:center;color:var(--c);position:relative}",
    ".tab-svar.tom::after{content:'';width:3px;height:.8em;background:var(--c);animation:tabblink 1s steps(1) infinite}",
    ".tab-svar.ok{border-color:var(--gron);background:var(--gron2);color:var(--gron);animation:tabpop .28s ease-out}",
    ".tab-svar.fel{border-color:var(--rod);background:var(--rod2);color:var(--rod);animation:tabskak .32s}",
    ".tab-svar.facit{border-color:var(--gron);background:var(--gron2);color:var(--gron);animation:tabpop .25s ease-out}",
    ".tab-svar s{color:var(--rod);font-size:.5em;position:absolute;top:-.95em;left:50%;transform:translateX(-50%);text-decoration-thickness:3px}",
    ".tab-kp{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;width:min(340px,100%);flex:none}",
    ".tab-kp button{height:clamp(52px,8.5vh,70px);border-radius:18px;background:#fff;border:1px solid var(--linje);box-shadow:0 2px 0 #e2e6ee;font-size:clamp(24px,4vh,30px);font-weight:800;display:flex;align-items:center;justify-content:center;transition:transform .06s,background .06s}",
    ".tab-kp button:active,.tab-kp button.tryck{transform:translateY(2px);box-shadow:none;background:var(--c2)}",
    ".tab-kp .ok{background:var(--gron);border-color:transparent;color:#fff;box-shadow:0 2px 0 #1f7a44}",
    ".tab-kp .ok:active,.tab-kp .ok.tryck{background:#1f7a44}",
    ".tab-kp .sud{color:var(--mut)}",
    ".tab-kp svg{width:28px;height:28px}",
    ".tab-ratt{font-weight:800;color:var(--mut);font-size:15px;min-height:20px;flex:none}",

    /* Resultat efter omgången */
    ".tab-res{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;align-items:center;gap:14px;padding:10px 18px calc(24px + env(safe-area-inset-bottom,0px));text-align:center}",
    ".tab-res .stor{font-size:64px;font-weight:900;line-height:1;animation:tabpop .4s ease-out}",
    ".tab-res p{margin:0;color:var(--mut);font-size:17px}",
    ".tab-fel{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;max-width:520px}",
    ".tab-fel span{background:var(--rod2);color:var(--rod);border-radius:12px;padding:6px 12px;font-weight:800;font-size:18px}",
    ".tab-knappar{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-top:6px}",

    /* Hemsidan: tre stora val */
    ".tab-hem{max-width:620px;margin:0 auto;padding:4px 18px calc(30px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:14px}",
    ".tab-hem h1{margin:6px 0 4px;text-align:center;font-size:clamp(28px,6vw,40px);letter-spacing:-.02em;font-weight:900}",
    ".tab-hem .ing{margin:0 0 6px;text-align:center;color:var(--mut);font-size:16px}",
    ".tab-stor{display:flex;align-items:center;gap:16px;width:100%;padding:18px 20px;border-radius:24px;background:#fff;border:2px solid var(--linje);box-shadow:0 2px 0 #e2e6ee;text-align:left;transition:transform .08s}",
    ".tab-stor:active{transform:scale(.98)}",
    ".tab-stor .ik{flex:none;width:64px;height:64px;border-radius:18px;display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:900}",
    ".tab-stor .t{font-size:24px;font-weight:900;letter-spacing:-.01em}",
    ".tab-stor .s{font-size:15px;color:var(--mut);margin-top:2px;line-height:1.35}",
    ".tab-stor.fc .ik{background:#f1ecfe;color:#6f47e0}.tab-stor.fc{border-color:#dacffb}",
    ".tab-stor.no .ik{background:var(--c2);color:var(--c)}.tab-stor.no{border-color:#c9dafb}",
    ".tab-stor.ru .ik{background:var(--gron2);color:var(--gron)}.tab-stor.ru{border-color:#bfe6cb}",
    ".tab-mini{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}",
    ".tab-mini i{font-style:normal;width:24px;height:24px;border-radius:7px;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;background:#f1f3f6;color:var(--gra)}",
    ".tab-mini i.g{background:var(--gron2);color:var(--gron)}.tab-mini i.y{background:var(--gul2);color:#9a6a00}.tab-mini i.r{background:var(--rod2);color:var(--rod)}",
    ".tab-lage{align-self:center;display:inline-flex;align-items:center;gap:8px;border-radius:999px;padding:6px 14px;font-weight:800;font-size:15px}",
    ".tab-lage.fc{background:#f1ecfe;color:#6f47e0}.tab-lage.no{background:var(--c2);color:var(--c)}",

    /* Flashcards */
    ".tab-fc{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;padding:0 0 calc(16px + env(safe-area-inset-bottom,0px));position:relative;overflow:hidden}",
    ".tab-fc-rad{flex:1;min-height:0;width:100%;display:flex;align-items:stretch;justify-content:center;position:relative}",
    ".tab-sida{flex:none;width:clamp(74px,16vw,150px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;font-weight:900;font-size:clamp(16px,3.4vw,24px);text-align:center;line-height:1.15;transition:transform .12s,opacity .2s,background .2s;border-radius:0 24px 24px 0;opacity:.55;padding:8px}",
    ".tab-sida.h{border-radius:24px 0 0 24px}",
    ".tab-sida .pil{font-size:clamp(30px,6vw,44px);line-height:1}",
    ".tab-sida.v{color:var(--gron);background:linear-gradient(90deg,rgba(43,154,87,.14),rgba(43,154,87,0))}",
    ".tab-sida.h{color:var(--rod);background:linear-gradient(270deg,rgba(214,69,69,.14),rgba(214,69,69,0))}",
    ".tab-sida.aktiv{opacity:1}",
    ".tab-sida.nara{opacity:1;transform:scale(1.12)}",
    ".tab-sida.v.nara{background:linear-gradient(90deg,rgba(43,154,87,.32),rgba(43,154,87,0))}",
    ".tab-sida.h.nara{background:linear-gradient(270deg,rgba(214,69,69,.32),rgba(214,69,69,0))}",
    ".tab-hog{flex:1;min-width:0;position:relative;display:flex;align-items:center;justify-content:center;perspective:1200px}",
    ".tab-kort2{position:absolute;width:min(78%,380px);aspect-ratio:3/4;max-height:92%;border-radius:28px;background:#fff;border:2px solid var(--linje);transform:translateY(10px) scale(.94);opacity:.7}",
    ".tab-card{position:relative;width:min(78%,380px);aspect-ratio:3/4;max-height:92%;touch-action:none;cursor:grab;will-change:transform}",
    ".tab-card.flyg{transition:transform .32s ease-in,opacity .32s}",
    ".tab-card.tillbaka{transition:transform .22s ease-out}",
    ".tab-card.in{animation:tabkortin .22s ease-out}",
    ".tab-vand{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .38s cubic-bezier(.3,.7,.3,1)}",
    ".tab-card.vand .tab-vand{transform:rotateY(180deg)}",
    ".tab-yta{position:absolute;inset:0;border-radius:28px;backface-visibility:hidden;-webkit-backface-visibility:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;box-shadow:0 10px 30px rgba(16,24,40,.14);border:2px solid var(--linje);background:#fff}",
    ".tab-yta.fram{background:linear-gradient(160deg,#fff,#f6f2ff)}",
    ".tab-yta.bak{transform:rotateY(180deg);background:linear-gradient(160deg,#fff,#eefaf2)}",
    ".tab-yta .tal{font-size:clamp(46px,11vw,80px);font-weight:900;letter-spacing:-.01em;white-space:nowrap}",
    ".tab-yta .svar{font-size:clamp(64px,16vw,110px);font-weight:900;color:var(--gron);line-height:1}",
    ".tab-yta .lill{font-size:clamp(22px,5vw,30px);font-weight:800;color:var(--mut)}",
    ".tab-yta .tips{font-size:15px;color:var(--mut);font-weight:700;display:flex;align-items:center;gap:6px}",
    ".tab-stampel{position:absolute;top:22px;padding:6px 14px;border-radius:12px;border:4px solid;font-weight:900;font-size:24px;opacity:0;pointer-events:none;background:rgba(255,255,255,.9)}",
    ".tab-stampel.v{left:20px;color:var(--gron);border-color:var(--gron);transform:rotate(-12deg)}",
    ".tab-stampel.h{right:20px;color:var(--rod);border-color:var(--rod);transform:rotate(12deg)}",
    ".tab-fc-info{flex:none;text-align:center;color:var(--mut);font-weight:700;font-size:16px;padding:6px 16px 0;min-height:30px}",
    "@keyframes tabkortin{from{transform:translateY(14px) scale(.95);opacity:.6}to{transform:none;opacity:1}}",
    "@media (max-width:600px){.tab-sida{width:64px;font-size:14px;padding:4px}.tab-card,.tab-kort2{width:92%}.tab-stor{padding:14px 14px;gap:12px}.tab-stor .ik{width:54px;height:54px;font-size:28px}.tab-stor .t{font-size:21px}}",
    "@keyframes tabpop{0%{transform:scale(.8)}60%{transform:scale(1.08)}100%{transform:scale(1)}}",
    "@keyframes tabskak{20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}",
    "@keyframes tabblink{50%{opacity:0}}",
    "@media (prefers-reduced-motion:reduce){.tab *{animation-duration:.01s!important}}",
    "@media (max-width:600px){.tab-meny{padding-left:12px;padding-right:12px;gap:14px}.tab-kort{padding:12px;border-radius:16px}.tab-ruta{gap:2px}.tab-ruta div,.tab-ruta button{border-radius:6px}.tab-val{gap:6px}.tab-val button{height:50px;font-size:20px}}"
  ].join("");

  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function nyckel(a, b) { return Math.min(a, b) + "x" + Math.max(a, b); }
  function lista(t) { return t.length < 2 ? String(t[0]) : t.slice(0, -1).join(", ") + " och " + t[t.length - 1]; }

  // Status för en uppgift utifrån de senaste svaren: 'g' | 'y' | 'r' | 'n'
  function faktaStatus(svar) {
    if (!svar || !svar.length) return "n";
    var s = svar.slice(-4), ok = 0;
    s.forEach(function (x) { if (x.ok) ok++; });
    var sist = s[s.length - 1];
    if (!sist.ok) return "r";
    if (ok / s.length < 0.5) return "r";
    var tider = s.filter(function (x) { return x.ok && x.ms; }).map(function (x) { return x.ms; }).sort(function (a, b) { return a - b; });
    var median = tider.length ? tider[Math.floor(tider.length / 2)] : SNABB;
    var tvaRatt = s.length >= 2 && s[s.length - 2].ok;
    if (tvaRatt && median <= SNABB) return "g";
    return "y";
  }
  var POANG = { g: 1, y: 0.5, r: 0, n: 0 };

  function mount(rot, opts) {
    opts = opts || {};
    var LAG = opts.lagring || "tabeller";
    var egenHistorik = !opts.historik;

    if (!document.getElementById("tab-css")) {
      var st = document.createElement("style");
      st.id = "tab-css";
      st.textContent = CSS;
      document.head.appendChild(st);
    }

    function lasLokalt() { try { return JSON.parse(localStorage.getItem(LAG) || "{}"); } catch (e) { return {}; } }
    function sparaLokalt(o) { try { localStorage.setItem(LAG, JSON.stringify(o)); } catch (e) { } }
    var lokal = lasLokalt();

    // Historik per uppgift: { '7x8': [{ok, ms, t}, ...] }
    var hist = {};
    (opts.historik || lokal.historik || []).forEach(function (h) {
      if (!h || !h.f) return;
      var m = String(h.f).match(/^(\d+)x(\d+)$/);
      if (!m) return;
      var k = nyckel(+m[1], +m[2]);
      (hist[k] = hist[k] || []).push({ ok: h.ok ? 1 : 0, ms: h.ms || 0, t: h.t || 0 });
    });
    Object.keys(hist).forEach(function (k) { hist[k].sort(function (a, b) { return a.t - b.t; }); hist[k] = hist[k].slice(-8); });

    var valda = (opts.tabeller && opts.tabeller.length ? opts.tabeller : lokal.valda) || [];
    valda = valda.filter(function (t) { return TAL.indexOf(+t) >= 0; }).map(Number);

    var el = document.createElement("div");
    el.className = "tab";
    rot.appendChild(el);

    var vy = "meny", omg = null, las = false, timers = [];
    function vanta(fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; }

    function fs(a, b) { return faktaStatus(hist[nyckel(a, b)]); }
    function tabellStatus(t) {
      var p = 0, ovade = 0, roda = 0;
      TAL.forEach(function (n) { var s = fs(t, n); if (s !== "n") ovade++; if (s === "r") roda++; p += POANG[s]; });
      // Bedöms först när minst 4 av tabellens 10 uppgifter är övade.
      if (ovade < 4) return "n";
      if (roda >= 3 || roda / ovade >= 0.25) return "r";
      if (ovade === TAL.length && !roda && p >= 9) return "g";
      return "y";
    }

    /* ---------- Startsidan: tre stora val ---------- */
    var lage = lokal.lage || "nota";
    function topp(vanster, mitt) {
      return '<div class="tab-top">' + (vanster || '<span class="tab-luft"></span>') + '<div class="mitt">' + (mitt || "") + '</div><span class="tab-luft"></span></div>';
    }
    function tillbakaKnapp() { return opts.tillbaka ? '<button class="tab-btn" data-tact="tillbaka">' + IKON.bak + esc(opts.tillbaka.text) + "</button>" : ""; }
    function hemKnapp() { return '<button class="tab-btn" data-tact="hem">' + IKON.bak + "Tillbaka</button>"; }
    function ritaHem() {
      vy = "hem";
      var mini = TAL.map(function (t) { return '<i class="' + tabellStatus(t) + '">' + t + "</i>"; }).join("");
      el.innerHTML = topp(tillbakaKnapp()) +
        '<div class="tab-scroll"><div class="tab-hem">' +
        "<h1>Multiplikationstabellerna</h1><p class=\"ing\">Hur vill du träna?</p>" +
        '<button class="tab-stor fc" data-tact="lage" data-l="kort"><span class="ik">🃏</span><span><div class="t">Flashcards</div><div class="s">Tryck på kortet och se svaret. Dra åt vänster om du kan, åt höger om du inte kan än.</div></span></button>' +
        '<button class="tab-stor no" data-tact="lage" data-l="nota"><span class="ik">⚡</span><span><div class="t">Nöta</div><div class="s">Skriv svaret så snabbt du kan. 20 tal i rad.</div></span></button>' +
        '<button class="tab-stor ru" data-tact="ruta"><span class="ik">▦</span><span><div class="t">Min gångerruta</div><div class="s">Se vilka tabeller som går bra och vilka du behöver öva mer på.</div><div class="tab-mini">' + mini + "</div></span></button>" +
        "</div></div>";
    }
    function lageNamn(l) { return l === "kort" ? "🃏 Flashcards" : "⚡ Nöta"; }
    function ritaVal() {
      vy = "val";
      var stat = {}; TAL.forEach(function (t) { stat[t] = tabellStatus(t); });
      el.innerHTML = topp(hemKnapp()) +
        '<div class="tab-scroll"><div class="tab-meny">' +
        '<span class="tab-lage ' + (lage === "kort" ? "fc" : "no") + '">' + lageNamn(lage) + "</span>" +
        '<section class="tab-kort"><h2>Välj tabeller att träna på</h2>' +
        '<div class="tab-val">' + TAL.map(function (t) {
          return '<button data-tval="' + t + '" class="' + (valda.indexOf(t) >= 0 ? "pa" : "") + '" aria-pressed="' + (valda.indexOf(t) >= 0) + '">' + t +
            (stat[t] !== "n" ? '<i class="' + stat[t] + '"></i>' : "") + "</button>";
        }).join("") + "</div>" +
        '<div class="tab-snabb"><button class="tab-btn" data-tact="alla">Alla tabeller</button><button class="tab-btn" data-tact="ingen">Rensa valet</button></div>' +
        '<div class="tab-start"><button class="tab-btn pri stor" data-tact="starta"' + (valda.length ? "" : " disabled") + ">" + IKON.spela +
        (valda.length ? "Starta – " + (valda.length === TAL.length ? "alla tabeller" : lista(valda.slice().sort(function (a, b) { return a - b; })) + ":ans") : "Välj minst en tabell") + "</button></div></section>" +
        "</div></div>";
    }
    function ritaRuta() {
      vy = "ruta";
      var stat = {}; TAL.forEach(function (t) { stat[t] = tabellStatus(t); });
      var grupp = function (k) { return TAL.filter(function (t) { return stat[t] === k; }); };
      var bra = grupp("g"), pagang = grupp("y"), svaga = grupp("r"), ej = grupp("n");
      var ovaPa = svaga.length ? svaga : pagang;
      var sum;
      if (!bra.length && !pagang.length && !svaga.length) {
        sum = "<p>Här ser du snart hur det går. Träna med Flashcards eller Nöta, så fylls rutan med färger.</p>";
      } else {
        sum = (bra.length ? '<p><span class="lbl g">Kan bra</span>' + bra.map(function (t) { return t + ":ans"; }).join(", ") + "</p>" : "") +
          (svaga.length ? '<p><span class="lbl r">Behöver öva mer</span>' + svaga.map(function (t) { return t + ":ans"; }).join(", ") + "</p>" : "") +
          (pagang.length ? '<p><span class="lbl y">Nästan</span>' + pagang.map(function (t) { return t + ":ans"; }).join(", ") + "</p>" : "") +
          (ej.length ? '<p><span class="lbl n">Inte övat än</span>' + ej.map(function (t) { return t + ":ans"; }).join(", ") + "</p>" : "");
        var svart = [], sedda = {};
        ovaPa.forEach(function (t) { TAL.forEach(function (n) { var k = nyckel(t, n); if (fs(t, n) === "r" && !sedda[k] && svart.length < 6) { sedda[k] = 1; svart.push(t + " · " + n); } }); });
        if (svart.length) sum += '<p style="color:var(--mut);font-size:15px">Svårast just nu: ' + svart.join(", ") + "</p>";
        if (ovaPa.length) {
          var namn = lista(ovaPa) + ":ans tabell" + (ovaPa.length > 1 ? "er" : "");
          sum += '<p style="margin-top:12px;font-weight:800">Öva på ' + namn + ":</p>" +
            '<div class="rad"><button class="tab-btn pri stor" data-tact="ovaSvaga" data-l="kort">🃏 Flashcards</button><button class="tab-btn pri stor" data-tact="ovaSvaga" data-l="nota">⚡ Nöta</button></div>';
        }
      }
      var ruta = '<div class="hn">×</div>' + TAL.map(function (t) { return '<div class="hu ' + stat[t] + '">' + t + "</div>"; }).join("");
      TAL.forEach(function (r) {
        ruta += '<div class="hu ' + stat[r] + '">' + r + "</div>";
        TAL.forEach(function (c) { ruta += '<div class="c ' + fs(r, c) + '"><span>' + r * c + "</span></div>"; });
      });
      el.innerHTML = topp(hemKnapp(), "Min gångerruta") +
        '<div class="tab-scroll"><div class="tab-meny">' +
        '<section class="tab-kort tab-sum"><h2>Så går det</h2>' + sum + "</section>" +
        '<section class="tab-kort"><div class="tab-ruta">' + ruta + "</div>" +
        '<div class="tab-leg"><span><b style="background:#d3f2dd;border-color:var(--gron)"></b>Kan</span><span><b style="background:#ffecb0;border-color:#f0b400"></b>Nästan</span><span><b style="background:#ffd9d9;border-color:var(--rod)"></b>Öva mer</span><span><b style="border:1.5px dashed #c3c9d3"></b>Inte övat</span></div></section>' +
        "</div></div>";
    }
    function svagaTabeller() {
      var v = TAL.filter(function (x) { return tabellStatus(x) === "r"; });
      return v.length ? v : TAL.filter(function (x) { return tabellStatus(x) === "y"; });
    }

    /* ---------- Flashcards ---------- */
    var fc = null;
    function blanda(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
    function startaKort(tabeller) {
      valda = tabeller.slice().sort(function (a, b) { return a - b; });
      lokal.valda = valda; sparaLokalt(lokal);
      var sedda = {}, lek = [];
      valda.forEach(function (t) { TAL.forEach(function (n) { var k = nyckel(t, n); if (sedda[k]) return; sedda[k] = 1; var v = Math.random() < 0.5; lek.push({ t: t, n: n, a: v ? n : t, b: v ? t : n }); }); });
      fc = { tabeller: valda.slice(), lek: blanda(lek), antal: lek.length, kunde: 0, direkt: 0, ovade: [], forsok: {} };
      vy = "kort";
      nastaKort();
    }
    function nastaKort() {
      if (!fc.lek.length) { ritaKortResultat(); return; }
      fc.q = fc.lek[0]; fc.vand = false; fc.start = performance.now(); fc.vandTid = 0;
      ritaKort();
    }
    function ritaKort() {
      var q = fc.q, kvar = fc.lek.length;
      el.innerHTML = topp('<button class="tab-btn ikon" data-tact="hem" aria-label="Avsluta" style="width:44px;padding:0">' + IKON.kryss + "</button>",
        "🃏 " + (fc.tabeller.length === TAL.length ? "Alla tabeller" : lista(fc.tabeller) + ":ans") + " · " + kvar + " kort kvar") +
        '<div class="tab-fc">' +
        '<div class="tab-prog" style="margin:4px 0 8px"><i style="width:' + Math.round(100 * fc.kunde / fc.antal) + '%;background:var(--gron)"></i></div>' +
        '<div class="tab-fc-rad">' +
        '<button class="tab-sida v" data-tsida="v"><span class="pil">←</span>Kan</button>' +
        '<div class="tab-hog">' + (kvar > 1 ? '<div class="tab-kort2"></div>' : "") +
        '<div class="tab-card in" id="tabCard"><div class="tab-vand">' +
        '<div class="tab-yta fram"><div class="tal">' + q.a + " × " + q.b + " =</div><div class=\"tips\">👆 Tryck för att se svaret</div></div>" +
        '<div class="tab-yta bak"><div class="lill">' + q.a + " × " + q.b + " =</div><div class=\"svar\">" + q.a * q.b + "</div></div>" +
        '</div><div class="tab-stampel v">KAN</div><div class="tab-stampel h">KAN INTE ÄN</div></div>' +
        "</div>" +
        '<button class="tab-sida h" data-tsida="h"><span class="pil">→</span>Kan inte än</button>' +
        "</div>" +
        '<div class="tab-fc-info" id="tabInfo">Tänk ut svaret. Tryck sedan på kortet.</div>' +
        "</div>";
      kopplaKort();
    }
    function vandKort() {
      if (!fc || fc.vand) return;
      fc.vand = true; fc.vandTid = performance.now();
      var c = el.querySelector("#tabCard"); if (c) c.classList.add("vand");
      el.querySelectorAll(".tab-sida").forEach(function (x) { x.classList.add("aktiv"); });
      var inf = el.querySelector("#tabInfo"); if (inf) inf.innerHTML = "Kunde du? Dra kortet <b style=\"color:var(--gron)\">← åt vänster</b> eller <b style=\"color:var(--rod)\">åt höger →</b>";
    }
    function kopplaKort() {
      var c = el.querySelector("#tabCard"); if (!c) return;
      var x0 = 0, y0 = 0, dx = 0, dy = 0, drar = false, id = null;
      var stV = c.querySelector(".tab-stampel.v"), stH = c.querySelector(".tab-stampel.h");
      var sV = el.querySelector(".tab-sida.v"), sH = el.querySelector(".tab-sida.h");
      function satt() {
        c.style.transform = "translate(" + dx + "px," + dy * 0.25 + "px) rotate(" + dx / 18 + "deg)";
        var p = Math.max(-1, Math.min(1, dx / 110));
        stV.style.opacity = p < 0 ? -p : 0; stH.style.opacity = p > 0 ? p : 0;
        sV.classList.toggle("nara", p <= -0.9); sH.classList.toggle("nara", p >= 0.9);
      }
      c.addEventListener("pointerdown", function (e) {
        if (las) return;
        id = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = dy = 0; drar = true;
        c.classList.remove("tillbaka", "in");
        try { c.setPointerCapture(id); } catch (_) { }
      });
      c.addEventListener("pointermove", function (e) {
        if (!drar || e.pointerId !== id) return;
        dx = e.clientX - x0; dy = e.clientY - y0;
        if (!fc.vand) { dx = dx * 0.15; dy = dy * 0.15; } // kortet går inte att kasta förrän det är vänt
        satt();
      });
      function slapp(e) {
        if (!drar || (e && e.pointerId !== id)) return;
        drar = false;
        var flytt = Math.abs(dx) + Math.abs(dy);
        if (!fc.vand) { dx = dy = 0; c.classList.add("tillbaka"); satt(); if (flytt < 40) vandKort(); return; }
        if (Math.abs(dx) > 100) { kasta(dx < 0 ? "v" : "h"); return; }
        if (flytt < 8) { /* tryck på vänt kort: inget */ }
        dx = dy = 0; c.classList.add("tillbaka"); satt();
      }
      c.addEventListener("pointerup", slapp);
      c.addEventListener("pointercancel", slapp);
    }
    function kasta(sida) {
      if (!fc || !fc.vand || las) return;
      las = true;
      var c = el.querySelector("#tabCard"), q = fc.q, ok = sida === "v";
      if (c) {
        c.classList.remove("tillbaka", "in"); c.classList.add("flyg");
        c.style.transform = "translate(" + (ok ? -1 : 1) * (window.innerWidth) + "px,40px) rotate(" + (ok ? -24 : 24) + "deg)";
        c.style.opacity = "0";
        var s = c.querySelector(".tab-stampel." + sida); if (s) s.style.opacity = 1;
      }
      var ms = Math.round((fc.vandTid || performance.now()) - fc.start);
      var k = nyckel(q.t, q.n), post = { ok: ok ? 1 : 0, ms: ms, t: Date.now() };
      (hist[k] = hist[k] || []).push(post); hist[k] = hist[k].slice(-8);
      if (egenHistorik) { var h = lokal.historik || []; h.push({ f: q.a + "x" + q.b, ok: post.ok, ms: ms, t: post.t }); lokal.historik = h.slice(-3000); sparaLokalt(lokal); }
      if (opts.onSvar) { try { opts.onSvar({ a: q.a, b: q.b, tabell: q.t, svar: null, ok: ok, ms: ms, lage: "kort" }); } catch (e) { } }
      fc.lek.shift();
      fc.forsok[k] = (fc.forsok[k] || 0) + 1;
      if (ok) { fc.kunde++; if (fc.forsok[k] === 1) fc.direkt++; }
      else {
        // Kortet kommer tillbaka lite senare i leken.
        var pos = Math.min(fc.lek.length, 3 + Math.floor(Math.random() * 3));
        fc.lek.splice(pos, 0, { t: q.t, n: q.n, a: q.a, b: q.b });
        if (fc.ovade.indexOf(q.a + " · " + q.b + " = " + q.a * q.b) < 0) fc.ovade.push(q.a + " · " + q.b + " = " + q.a * q.b);
      }
      vanta(function () { las = false; nastaKort(); }, 300);
    }
    function ritaKortResultat() {
      vy = "res";
      el.innerHTML = topp("", "Leken klar") +
        '<div class="tab-res">' +
        '<div class="stor">🎉</div><p style="font-size:20px;color:var(--ink);font-weight:800">Du har gått igenom alla ' + fc.antal + " kort!</p>" +
        "<p>" + fc.direkt + " kunde du direkt." + (fc.ovade.length ? " De här fick du öva lite extra på:" : " Snyggt!") + "</p>" +
        (fc.ovade.length ? '<div class="tab-fel">' + fc.ovade.map(function (f) { return "<span>" + f + "</span>"; }).join("") + "</div>" : "") +
        '<div class="tab-knappar"><button class="tab-btn pri stor" data-tact="kortIgen">' + IKON.spela + "Kör leken igen</button>" +
        '<button class="tab-btn stor" data-tact="ruta">Min gångerruta</button><button class="tab-btn stor" data-tact="hem">Till start</button></div></div>';
    }

    /* ---------- Övningen ---------- */
    function valjUppgift() {
      var kand = [];
      omg.tabeller.forEach(function (t) {
        TAL.forEach(function (n) {
          var k = nyckel(t, n);
          if (omg.senaste.indexOf(k) >= 0) return;
          var s = fs(t, n), w = s === "r" ? 5 : s === "n" ? 3 : s === "y" ? 3 : 1;
          kand.push({ t: t, n: n, w: w });
        });
      });
      if (!kand.length) { omg.senaste = []; return valjUppgift(); }
      var sum = 0; kand.forEach(function (x) { sum += x.w; });
      var r = Math.random() * sum, v = kand[0];
      for (var i = 0; i < kand.length; i++) { r -= kand[i].w; if (r <= 0) { v = kand[i]; break; } }
      return v;
    }
    function nastaUppgift() {
      var v;
      // Ett tal som blev fel kommer tillbaka efter några uppgifter.
      var igen = omg.igen.filter(function (x) { return x.efter <= omg.nr; })[0];
      if (igen) { omg.igen.splice(omg.igen.indexOf(igen), 1); v = igen; }
      else v = valjUppgift();
      var k = nyckel(v.t, v.n);
      omg.senaste.push(k); if (omg.senaste.length > Math.min(4, omg.tabeller.length * 10 - 1)) omg.senaste.shift();
      var vand = Math.random() < 0.5;
      omg.q = { t: v.t, n: v.n, a: vand ? v.n : v.t, b: vand ? v.t : v.n, svar: v.t * v.n };
      omg.inmatat = ""; omg.start = performance.now(); las = false;
      ritaSpel();
    }
    function startaOmgang(tabeller) {
      valda = tabeller.slice().sort(function (a, b) { return a - b; });
      lokal.valda = valda; sparaLokalt(lokal);
      omg = { tabeller: valda.slice(), nr: 0, ratt: 0, fel: [], senaste: [], igen: [], q: null, inmatat: "" };
      vy = "spel";
      nastaUppgift();
    }
    function ritaSpel() {
      var q = omg.q;
      el.innerHTML =
        '<div class="tab-top"><button class="tab-btn ikon" data-tact="hem" aria-label="Avsluta" style="width:44px;padding:0">' + IKON.kryss + "</button>" +
        '<div class="mitt">' + (omg.tabeller.length === TAL.length ? "Alla tabeller" : lista(omg.tabeller) + ":ans tabell" + (omg.tabeller.length > 1 ? "er" : "")) + " · " + Math.min(omg.nr + 1, RUNDA) + " av " + RUNDA + "</div>" +
        '<span class="tab-luft"></span></div>' +
        '<div class="tab-spel">' +
        '<div class="tab-prog"><i style="width:' + Math.round(100 * omg.nr / RUNDA) + '%"></i></div>' +
        '<div class="tab-fraga"><span>' + q.a + "</span><span>×</span><span>" + q.b + "</span><span>=</span>" +
        '<span class="tab-svar tom" id="tabSvar"></span></div>' +
        '<div class="tab-ratt">' + (omg.nr ? "⭐ " + omg.ratt + " rätt" : "") + "</div>" +
        '<div class="tab-kp">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (d) { return '<button data-tk="' + d + '">' + d + "</button>"; }).join("") +
        '<button class="sud" data-tk="del" aria-label="Sudda">' + IKON.sudda + '</button><button data-tk="0">0</button><button class="ok" data-tk="ok" aria-label="Svara">' + IKON.bock + "</button></div>" +
        "</div>";
    }
    function visaInmatat() {
      var b = el.querySelector("#tabSvar");
      if (!b) return;
      b.textContent = omg.inmatat;
      b.className = "tab-svar" + (omg.inmatat ? "" : " tom");
    }
    function tryck(k) {
      if (vy !== "spel" || las || !omg || !omg.q) return;
      var knapp = el.querySelector('[data-tk="' + k + '"]');
      if (knapp) { knapp.classList.add("tryck"); setTimeout(function () { knapp.classList.remove("tryck"); }, 90); }
      if (k === "del") { omg.inmatat = omg.inmatat.slice(0, -1); visaInmatat(); return; }
      if (k === "ok") { if (omg.inmatat) svara(); return; }
      if (omg.inmatat.length >= 3) return;
      omg.inmatat += k;
      visaInmatat();
      // Svaret rättas direkt när rätt antal siffror är inskrivna.
      if (omg.inmatat.length >= String(omg.q.svar).length) svara();
    }
    function svara() {
      las = true;
      var q = omg.q, ms = Math.round(performance.now() - omg.start), svar = +omg.inmatat, ok = svar === q.svar;
      var k = nyckel(q.t, q.n);
      var post = { ok: ok ? 1 : 0, ms: ms, t: Date.now() };
      (hist[k] = hist[k] || []).push(post); hist[k] = hist[k].slice(-8);
      if (egenHistorik) {
        var h = lokal.historik || [];
        h.push({ f: q.a + "x" + q.b, ok: post.ok, ms: ms, t: post.t });
        lokal.historik = h.slice(-3000); sparaLokalt(lokal);
      }
      if (opts.onSvar) { try { opts.onSvar({ a: q.a, b: q.b, tabell: q.t, svar: svar, ok: ok, ms: ms, lage: "nota" }); } catch (e) { } }
      omg.nr++;
      var b = el.querySelector("#tabSvar");
      if (ok) {
        omg.ratt++;
        b.className = "tab-svar ok";
        vanta(nastaEllerSlut, 380);
      } else {
        omg.fel.push(q.a + " · " + q.b + " = " + q.svar);
        omg.igen.push({ t: q.t, n: q.n, efter: omg.nr + 2 });
        b.className = "tab-svar fel";
        vanta(function () {
          b.className = "tab-svar facit";
          b.innerHTML = q.svar + "<s>" + esc(omg.inmatat) + "</s>";
        }, 340);
        vanta(nastaEllerSlut, 1700);
      }
      var p = el.querySelector(".tab-prog i"); if (p) p.style.width = Math.round(100 * omg.nr / RUNDA) + "%";
    }
    function nastaEllerSlut() {
      if (omg.nr >= RUNDA) ritaResultat(); else nastaUppgift();
    }
    function ritaResultat() {
      vy = "res";
      var n = omg.ratt, txt = n === RUNDA ? "Alla rätt! 🏆" : n >= RUNDA * 0.8 ? "Snyggt! 🌟" : n >= RUNDA * 0.5 ? "Bra kämpat! 💪" : "Fortsätt nöta – det sitter snart! 💪";
      var fel = omg.fel.filter(function (x, i, a) { return a.indexOf(x) === i; });
      el.innerHTML =
        '<div class="tab-top"><span class="tab-luft"></span><div class="mitt">Omgången klar</div><span class="tab-luft"></span></div>' +
        '<div class="tab-res">' +
        '<div class="stor">' + n + " / " + RUNDA + "</div><p>" + txt + "</p>" +
        (fel.length ? "<p>Öva lite extra på:</p><div class=\"tab-fel\">" + fel.map(function (f) { return "<span>" + f + "</span>"; }).join("") + "</div>" : "") +
        '<div class="tab-knappar"><button class="tab-btn pri stor" data-tact="igen">' + IKON.spela + "Kör en omgång till</button>" +
        '<button class="tab-btn stor" data-tact="ruta">Min gångerruta</button><button class="tab-btn stor" data-tact="hem">Till start</button></div></div>';
    }

    /* ---------- Händelser ---------- */
    function klick(e) {
      var t = e.target.closest("[data-tk],[data-tact],[data-tval],[data-tsida]");
      if (!t || !el.contains(t)) return;
      if (t.dataset.tk != null) { tryck(t.dataset.tk); return; }
      if (t.dataset.tsida) { if (fc && fc.vand) kasta(t.dataset.tsida); else vandKort(); return; }
      if (t.dataset.tval != null) {
        var v = +t.dataset.tval, i = valda.indexOf(v);
        if (i >= 0) valda.splice(i, 1); else valda.push(v);
        valda.sort(function (a, b) { return a - b; });
        lokal.valda = valda; sparaLokalt(lokal); ritaVal(); return;
      }
      var a = t.dataset.tact;
      if (a === "starta" && valda.length) { if (lage === "kort") startaKort(valda); else startaOmgang(valda); }
      else if (a === "lage") { lage = t.dataset.l; lokal.lage = lage; sparaLokalt(lokal); ritaVal(); }
      else if (a === "ruta") { stoppa(); ritaRuta(); }
      else if (a === "hem") { stoppa(); ritaHem(); }
      else if (a === "alla") { valda = TAL.slice(); lokal.valda = valda; sparaLokalt(lokal); ritaVal(); }
      else if (a === "ingen") { valda = []; lokal.valda = valda; sparaLokalt(lokal); ritaVal(); }
      else if (a === "ovaSvaga") {
        var svaga = svagaTabeller();
        lage = t.dataset.l || "nota"; lokal.lage = lage; sparaLokalt(lokal);
        if (svaga.length) { if (lage === "kort") startaKort(svaga); else startaOmgang(svaga); }
      }
      else if (a === "igen") startaOmgang(omg.tabeller);
      else if (a === "kortIgen") startaKort(fc.tabeller);
      else if (a === "tillbaka" && opts.tillbaka) { avmontera(); opts.tillbaka.gor(); }
    }
    // Pekskärm: reagera direkt vid tryck (snabbare än click)
    function ner(e) {
      var t = e.target.closest("[data-tk]");
      if (!t || !el.contains(t)) return;
      e.preventDefault();
      tryck(t.dataset.tk);
    }
    function stoppa() { timers.forEach(clearTimeout); timers = []; las = false; }
    function tangent(e) {
      if (vy === "kort") {
        var m = { " ": "vand", Enter: "vand", ArrowUp: "vand", ArrowLeft: "v", ArrowRight: "h" }[e.key];
        if (!m) return;
        e.preventDefault(); e.stopPropagation();
        if (m === "vand") vandKort(); else if (fc.vand) kasta(m); else vandKort();
        return;
      }
      if (vy !== "spel") return;
      var k = null;
      if (/^[0-9]$/.test(e.key)) k = e.key;
      else if (e.key === "Backspace") k = "del";
      else if (e.key === "Enter") k = "ok";
      if (!k) return;
      e.preventDefault(); e.stopPropagation();
      tryck(k);
    }
    el.addEventListener("click", function (e) { if (e.target.closest("[data-tk]")) return; klick(e); });
    el.addEventListener("pointerdown", ner);
    window.addEventListener("keydown", tangent, true);

    function avmontera() {
      timers.forEach(clearTimeout);
      window.removeEventListener("keydown", tangent, true);
      if (el.parentNode) el.parentNode.removeChild(el);
    }

    if (opts.tabeller && opts.tabeller.length) startaOmgang(valda); else ritaHem();
    return { unmount: avmontera };
  }

  window.Tabeller = { mount: mount, faktaStatus: faktaStatus };
})();
