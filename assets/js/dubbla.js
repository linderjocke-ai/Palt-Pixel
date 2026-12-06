/*
 * Dubbla och halvera – övning i att dubbla tal (×2) och halvera tal (÷2).
 * Används på två ställen med samma kod:
 *   /dubbla/, /halvera/  – fristående app för elever (ingen inloggning)
 *   /matte/              – Matteträning, under Grundträning (resultaten loggas där)
 *
 *   Dubbla.mount(element, {
 *     lagring: 'dubbla',          // localStorage-nyckel för stjärnor och rekord
 *     lage: 'dubbla',             // 'dubbla' eller 'halvera'
 *     lasLage: false,             // true = dölj valet Dubbla/Halvera (Matteträning)
 *     ljud: false,                // uppläsning på från början?
 *     start: 7,                   // hoppa direkt till ett tal (för halvera = talet kedjan slutar på)
 *     tillbaka: {text, gor()},    // knapp högst upp på startsidan (valfritt)
 *     hemLank: {href, text},      // länk längst ner på startsidan (valfritt)
 *     onSteg(e)                   // {lage, start, max, fran, ok} efter varje steg
 *   })  -> { unmount() }
 *
 * Talen är BigInt, så kedjan kan bli hur lång som helst (nivån Oändligt).
 */
(function () {
  "use strict";

  var NIVAER = [
    { max: 20, namn: "Små tal", info: "upp till 20" },
    { max: 100, namn: "Mellan", info: "upp till 100" },
    { max: 1000, namn: "Stora tal", info: "upp till 1\u00a0000" },
    { max: null, namn: "Oändligt", info: "hur långt du vill", baraDubbla: true }
  ];
  var STARTTAL = [2, 3, 4, 5, 6, 7, 8, 9, 10];
  var PLATS = { 1: "tior", 2: "hundra", 3: "tusen", 4: "tiotusen", 5: "hundratusen", 6: "miljoner" };

  var IKON = {
    bak: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
    ljudPa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
    ljudAv: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 5 6M21 9l-5 6"/></svg>',
    bock: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    sudda: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 5H9l-6 7 6 7h12z"/><path d="m12 9 6 6M18 9l-6 6"/></svg>',
    igen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    fram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
  };

  var CSS = [
    ".dbl{--c:#1c5fd1;--c2:#e9f0fd;--c3:#c9dafb;--ok:#2b9a57;--ok2:#eaf7ee;--ok3:#bfe6cb;--varm:#f08c00;--ink:#1f2a37;--mut:#667085;--linje:#e4e7ee;--bg:#fbfaf6;",
    "position:fixed;inset:0;z-index:30;background:var(--bg);color:var(--ink);font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;display:flex;flex-direction:column;overflow:hidden;-webkit-user-select:none;user-select:none;touch-action:manipulation;font-variant-numeric:tabular-nums}",
    ".dbl.h{--c:#6f47e0;--c2:#f1ecfe;--c3:#dacffb}",
    ".dbl *{box-sizing:border-box}",
    ".dbl button{font:inherit;color:inherit;cursor:pointer;border:none;background:none;margin:0;-webkit-tap-highlight-color:transparent}",
    ".dbl svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;flex:none}",
    ".dbl-vy{flex:1;min-height:0;display:flex;flex-direction:column}",
    ".dbl-fx{position:fixed;inset:0;pointer-events:none;z-index:5;overflow:hidden}",

    /* Toppraden */
    ".dbl-top{flex:none;display:flex;align-items:center;gap:8px;padding:calc(10px + env(safe-area-inset-top,0px)) 14px 6px}",
    ".dbl-top .mitt{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:10px;font-weight:700;font-size:15px;color:var(--mut);white-space:nowrap}",
    ".dbl .dbl-btn{height:44px;padding:0 16px 0 12px;border-radius:999px;background:#fff;border:1px solid var(--linje);box-shadow:0 1px 2px rgba(16,24,40,.06);font-weight:700;font-size:15px;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;transition:transform .08s}",
    ".dbl .dbl-btn:active{transform:scale(.96)}",
    ".dbl .dbl-btn.ikon{width:44px;padding:0;justify-content:center;color:var(--mut)}",
    ".dbl .dbl-btn.gron{background:var(--ok);border-color:transparent;color:#fff;padding:0 16px}",
    ".dbl-prickrad{display:flex;gap:7px;align-items:center}",
    ".dbl-prickrad i{width:10px;height:10px;border-radius:50%;background:var(--linje);transition:background .2s,transform .2s}",
    ".dbl-prickrad i.gjord{background:var(--ok)}",
    ".dbl-prickrad i.nu{background:var(--varm);transform:scale(1.35)}",
    ".dbl-rek{display:inline-flex;align-items:center;gap:4px;background:#fff6db;color:#8a5a00;border-radius:999px;padding:3px 10px;font-size:13px;font-weight:800}",

    /* Startsidan */
    ".dbl-scroll{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch}",
    ".dbl-meny{max-width:680px;margin:0 auto;padding:4px 20px calc(36px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:26px}",
    ".dbl-flik{align-self:center;display:inline-flex;background:#eef0f5;border-radius:999px;padding:4px;gap:2px}",
    ".dbl-flik button{padding:10px 20px;border-radius:999px;font-weight:800;font-size:15px;color:var(--mut);transition:background .15s,color .15s}",
    ".dbl-flik button.pa{background:#fff;color:var(--c);box-shadow:0 1px 3px rgba(16,24,40,.12)}",
    ".dbl-hero{display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px}",
    ".dbl-hero h1{margin:0;font-size:clamp(40px,9vw,58px);line-height:1;letter-spacing:-.025em;font-weight:900}",
    ".dbl-hero p{margin:0;color:var(--mut);font-size:18px}",
    ".dbl-demo{display:flex;align-items:center;justify-content:center;gap:4px;margin-top:12px;height:56px}",
    ".dbl-demo .dbl-c{--f:22px;opacity:0;animation:dbldemo 5.2s infinite both}",
    ".dbl-demo .dbl-pil{opacity:0;animation:dbldemo 5.2s infinite both}",
    ".dbl-sek{display:flex;flex-direction:column;gap:12px}",
    ".dbl-sek h2{margin:0;font-size:17px;font-weight:800}",
    ".dbl-nivaer{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:10px}",
    ".dbl-nivaer button{display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:12px 14px;border-radius:16px;background:#fff;border:1.5px solid var(--linje);text-align:left;transition:border-color .15s,background .15s}",
    ".dbl-nivaer b{font-size:16px;font-weight:800}",
    ".dbl-nivaer span{font-size:13px;color:var(--mut);font-weight:600}",
    ".dbl-nivaer button.pa{border-color:var(--c);background:var(--c2);color:var(--c)}",
    ".dbl-nivaer button.pa span{color:var(--c)}",
    ".dbl-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:12px}",
    ".dbl-tile{position:relative;aspect-ratio:1/1;border-radius:22px;background:#fff;border:1.5px solid var(--linje);box-shadow:0 3px 0 var(--linje),0 10px 22px rgba(16,24,40,.05);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;transition:transform .1s,box-shadow .1s}",
    ".dbl-tile:active{transform:translateY(3px);box-shadow:0 0 0 var(--linje)}",
    ".dbl-tile .tal{font-size:44px;font-weight:900;color:var(--c);line-height:1;letter-spacing:-.02em}",
    ".dbl-tile .mal{font-size:13px;font-weight:700;color:var(--mut)}",
    ".dbl-tile.klar{background:var(--ok2);border-color:var(--ok3);box-shadow:0 3px 0 var(--ok3),0 10px 22px rgba(16,24,40,.05)}",
    ".dbl-badge{position:absolute;top:8px;right:8px;min-width:24px;height:24px;border-radius:999px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:800;padding:0 6px}",
    ".dbl-badge.ok{background:var(--ok);color:#fff}.dbl-badge.ok svg{width:15px;height:15px;stroke-width:3}",
    ".dbl-badge.stj{background:#fff6db;font-size:14px}",
    ".dbl-badge.rek{background:#fff6db;color:#8a5a00}",
    ".dbl-not{margin:0;text-align:center;color:var(--mut);font-size:14px}",
    ".dbl-hem{display:block;text-align:center;color:var(--mut);font-size:15px;text-decoration:none}",
    ".dbl-hem:hover{text-decoration:underline}",

    /* Kedjan */
    ".dbl-kyta{flex:1;min-height:80px;display:flex;align-items:center;justify-content:center;overflow:hidden;padding:6px 0}",
    ".dbl-kedja{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:12px 4px;width:100%}",
    ".dbl-c{--f:30px;font-size:var(--f);height:1.9em;min-width:2.3em;padding:0 .45em;border-radius:.5em;display:inline-flex;align-items:center;justify-content:center;font-weight:800;background:#fff;border:2px solid var(--linje);color:var(--ink);box-shadow:0 2px 0 var(--linje);white-space:nowrap}",
    ".dbl-c.forst{background:var(--c2);border-color:var(--c3);color:var(--c);box-shadow:0 2px 0 var(--c3)}",
    ".dbl-c.gjord{background:var(--ok2);border-color:var(--ok3);color:#1f7a44;box-shadow:0 2px 0 var(--ok3)}",
    ".dbl-c.ny{background:#fff8ec;border:2px dashed var(--varm);color:var(--varm);box-shadow:none;animation:dblpuls 1.4s infinite}",
    ".dbl-c.pop{animation:dblpop .4s ease-out}",
    ".dbl-pil{display:inline-flex;flex-direction:column;align-items:center;color:var(--c);font-weight:800;font-size:12px;line-height:1;padding:0 1px}",
    ".dbl-pil svg{width:18px;height:18px;stroke-width:2.6}",
    ".dbl-g{display:inline-flex;align-items:center;gap:4px}",
    ".dbl-fler{color:var(--mut);font-weight:900;font-size:22px;letter-spacing:2px;padding:0 4px}",

    /* Övningen */
    ".dbl-spel{flex:1;min-height:0;width:100%;max-width:960px;margin:0 auto;display:flex;flex-direction:column;gap:14px;padding:0 16px calc(16px + env(safe-area-inset-bottom,0px))}",
    ".dbl-panel{flex:none;display:flex;flex-direction:column;align-items:center;gap:12px}",
    ".dbl-uppg{width:100%;max-width:520px;background:#fff;border:1px solid var(--linje);border-radius:24px;box-shadow:0 10px 30px rgba(16,24,40,.07);padding:16px 18px;display:flex;flex-direction:column;align-items:center;gap:12px}",
    ".dbl-q{font-size:22px;font-weight:700;color:var(--mut)}",
    ".dbl-q b{color:var(--c);font-weight:900}",
    ".dbl-box{min-width:160px;max-width:100%;height:72px;border-radius:18px;border:3px solid var(--varm);background:#fff8ec;display:flex;align-items:center;justify-content:center;padding:0 18px;font-size:42px;font-weight:900;color:var(--ink);white-space:nowrap;overflow:hidden}",
    ".dbl-box .tom{width:3px;height:40px;border-radius:2px;background:var(--varm);animation:dblblink 1s steps(1) infinite}",
    ".dbl-box.fel{border-color:#e03131;background:#fff5f5;animation:dblskak .35s}",
    ".dbl-hint{width:100%;background:#fff7e8;border-radius:16px;padding:10px 14px;font-size:17px;line-height:1.5;color:#5c3900;text-align:center}",
    ".dbl-hint:empty{display:none}",
    ".dbl-hint .del{display:inline-block;background:#fff;border:1.5px solid #f3c46b;border-radius:10px;padding:0 8px;margin:2px;font-weight:800;color:var(--ink)}",
    ".dbl-hint b{color:var(--ok)}",
    ".dbl-prickar{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin:6px 0}",
    ".dbl-grupp{display:grid;grid-template-columns:repeat(5,16px);gap:5px;padding:7px;border-radius:12px;background:#fff}",
    ".dbl-grupp i{width:16px;height:16px;border-radius:50%;background:var(--c)}.dbl-grupp.b i{background:var(--varm)}",
    ".dbl-upp{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:20px;font-weight:800;line-height:1.3;background:#fff;border-radius:10px;padding:6px 12px;margin-top:6px;display:inline-block;text-align:right;white-space:pre;color:var(--ink)}",
    ".dbl-upp .linje{border-top:3px solid var(--ink);display:block;margin-top:2px}",
    ".dbl-kp{width:100%;max-width:300px;display:grid;grid-template-columns:repeat(3,1fr);gap:8px}",
    ".dbl-kp button{height:58px;border-radius:16px;background:#fff;border:1px solid var(--linje);box-shadow:0 2px 0 var(--linje);font-size:28px;font-weight:700;display:flex;align-items:center;justify-content:center;transition:transform .06s}",
    ".dbl-kp button:active{transform:translateY(2px);box-shadow:none;background:var(--c2)}",
    ".dbl-kp .ok{background:var(--ok);border-color:#23824a;box-shadow:0 2px 0 #1f7a44;color:#fff;font-size:22px;font-weight:800}",
    ".dbl-kp .ok:active{background:#23824a}",
    ".dbl-kp svg{width:28px;height:28px;color:var(--mut)}",
    "@media (min-width:760px){.dbl-panel{flex-direction:row;align-items:flex-start;justify-content:center;gap:20px}.dbl-uppg{min-height:100%}}",

    /* Bocken */
    ".dbl-bock{position:absolute;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:var(--ok);color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 18px rgba(43,154,87,.35);animation:dblbock .75s cubic-bezier(.2,.8,.3,1) forwards}",
    ".dbl-bock svg{width:30px;height:30px;stroke-width:3.4;stroke-dasharray:24;stroke-dashoffset:24;animation:dblrita .28s .06s ease-out forwards}",

    /* Klar */
    ".dbl-klar{flex:1;min-height:0;width:100%;max-width:820px;margin:0 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:8px 20px calc(20px + env(safe-area-inset-bottom,0px));text-align:center}",
    ".dbl-medalj{width:96px;height:96px;border-radius:50%;background:var(--c2);display:flex;align-items:center;justify-content:center;font-size:50px;animation:dblpop .5s ease-out;flex:none;margin-top:8px}",
    ".dbl-medalj.ok{background:var(--ok2);color:var(--ok)}.dbl-medalj.ok svg{width:52px;height:52px;stroke-width:3}",
    ".dbl-klar h2{margin:4px 0 0;font-size:30px;font-weight:900;letter-spacing:-.01em}",
    ".dbl-klar p{margin:0;color:var(--mut);font-size:18px}",
    ".dbl-klar .dbl-kyta{width:100%;flex:0 1 auto;max-height:42vh;margin:6px 0 10px}",
    ".dbl-knappar{flex:none;display:flex;flex-wrap:wrap;justify-content:center;gap:10px;width:100%}",
    ".dbl .dbl-knappar .dbl-btn{height:54px;font-size:17px;padding:0 22px}",
    ".dbl .dbl-knappar .dbl-btn.pri{background:var(--c);border-color:transparent;color:#fff}",
    ".dbl .dbl-knappar .dbl-btn.gron{background:var(--ok);color:#fff}",

    /* Animationer */
    "@keyframes dblpuls{50%{box-shadow:0 0 0 6px rgba(240,140,0,.16)}}",
    "@keyframes dblpop{0%{transform:scale(.6)}60%{transform:scale(1.1)}100%{transform:scale(1)}}",
    "@keyframes dblblink{50%{opacity:0}}",
    "@keyframes dblskak{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}",
    "@keyframes dblbock{0%{transform:scale(.3);opacity:0}22%{transform:scale(1.12);opacity:1}45%{transform:scale(1) translateY(-4px);opacity:1}100%{transform:scale(.85) translateY(-46px);opacity:0}}",
    "@keyframes dblrita{to{stroke-dashoffset:0}}",
    "@keyframes dbldemo{0%{opacity:0;transform:translateY(6px)}8%{opacity:1;transform:none}82%{opacity:1;transform:none}92%,100%{opacity:0}}",
    "@media (prefers-reduced-motion:reduce){.dbl *{animation-duration:.01s!important;animation-iteration-count:1!important}.dbl-demo .dbl-c,.dbl-demo .dbl-pil{opacity:1}}",

    /* Smal skärm */
    "@media (max-width:600px){.dbl-top{padding-left:10px;padding-right:10px;gap:6px}.dbl .dbl-btn{padding:0 12px 0 8px}.dbl-spel{padding:0 12px calc(12px + env(safe-area-inset-bottom,0px));gap:10px}.dbl-uppg{padding:12px 14px;gap:8px;border-radius:20px}.dbl-q{font-size:19px}.dbl-box{height:60px;font-size:34px;min-width:140px}.dbl-kp{gap:7px}.dbl-kp button{height:52px;font-size:25px}.dbl-hint{font-size:15px}.dbl-meny{gap:22px;padding-left:16px;padding-right:16px}.dbl-tiles{grid-template-columns:repeat(3,1fr);gap:10px}.dbl-nivaer.n4{grid-template-columns:repeat(2,1fr)}.dbl-nivaer button{padding:10px 12px}.dbl-tile .tal{font-size:40px}.dbl-kort-av{display:none}}",
    "@media (max-height:640px){.dbl-kp button{height:46px}.dbl-box{height:56px;font-size:32px}.dbl-spel{gap:8px}}"
  ].join("");

  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  // Hela kedjan för ett starttal. max = null betyder inget tak (kedjan förlängs under tiden).
  function kedja(start, max) {
    var k = [BigInt(start)];
    if (max == null) { k.push(k[0] * 2n); return k; }
    var tak = BigInt(max);
    while (k[k.length - 1] * 2n <= tak) k.push(k[k.length - 1] * 2n);
    return k;
  }
  // 128 -> [100, 20, 8]
  function delar(n) {
    var s = String(n), d = [];
    for (var i = 0; i < s.length; i++) {
      var v = BigInt(s[i]) * 10n ** BigInt(s.length - 1 - i);
      if (v) d.push(v);
    }
    return d;
  }
  // Halvering: delar som är lätta att halvera. 96 -> [80, 16], 128 -> [120, 8]
  function halvDelar(n) {
    var s = String(n).split("").map(Number), d = [];
    for (var i = 0; i < s.length; i++) {
      if (s[i] % 2 && i < s.length - 1) { s[i]--; s[i + 1] += 10; }
      var v = BigInt(s[i]) * 10n ** BigInt(s.length - 1 - i);
      if (v) d.push(v);
    }
    return d;
  }

  var svRost = null;
  function hittaRost() {
    try { var v = speechSynthesis.getVoices(); svRost = v.find(function (x) { return /^sv/i.test(x.lang); }) || null; } catch (e) {}
  }
  if ("speechSynthesis" in window) { hittaRost(); try { speechSynthesis.onvoiceschanged = hittaRost; } catch (e) {} }

  function mount(rot, opts) {
    opts = opts || {};
    if (!document.getElementById("dbl-stil")) {
      var st = document.createElement("style");
      st.id = "dbl-stil";
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    var NYCKEL = opts.lagring || "dubbla";
    var el = document.createElement("div");
    el.className = "dbl";
    el.innerHTML = '<div class="dbl-vy"></div><div class="dbl-fx"></div>';
    rot.appendChild(el);
    var vy = el.firstChild, fx = el.lastChild;

    var S = {
      vy: "start", niva: 1,
      lage: opts.lage === "halvera" ? "halvera" : "dubbla",
      ljud: !!opts.ljud,
      start: 0, k: [], i: 1, buf: "", fel: 0, felTotalt: 0, dolda: 0
    };
    try { var r0 = localStorage.getItem(NYCKEL + "-niva"), n0 = r0 == null ? -1 : Number(r0); if (n0 >= 0 && n0 < NIVAER.length) S.niva = n0; } catch (e) {}
    if (!opts.lasLage && !opts.lage) { try { if (localStorage.getItem(NYCKEL + "-lage") === "halvera") S.lage = "halvera"; } catch (e) {} }
    try { if (localStorage.getItem(NYCKEL + "-ljud") != null) S.ljud = localStorage.getItem(NYCKEL + "-ljud") === "1"; } catch (e) {}

    function H() { return S.lage === "halvera"; }
    function OAND() { return NIVAER[S.niva].max == null && !H(); }
    function fixaNiva() { if (H() && NIVAER[S.niva].baraDubbla) S.niva = 2; }
    function tema() { el.classList.toggle("h", H()); }
    fixaNiva(); tema();

    /* ---------- Sparat: stjärnor och rekord ---------- */
    function sk(max) { return H() ? "h" + max : String(max); }
    function lasStjarnor() { try { return JSON.parse(localStorage.getItem(NYCKEL) || "{}"); } catch (e) { return {}; } }
    function sparaStjarna(max, start, perfekt) {
      try {
        var s = lasStjarnor(), n = s[sk(max)] || (s[sk(max)] = {});
        n[start] = Math.max(n[start] || 0, perfekt ? 2 : 1);
        localStorage.setItem(NYCKEL, JSON.stringify(s));
      } catch (e) {}
    }
    function lasRekord() { try { return JSON.parse(localStorage.getItem(NYCKEL + "-rekord") || "{}"); } catch (e) { return {}; } }
    function sparaRekord(start, steg) {
      var r = lasRekord(), gammalt = r[start] || 0;
      if (steg > gammalt) { r[start] = steg; try { localStorage.setItem(NYCKEL + "-rekord", JSON.stringify(r)); } catch (e) {} return gammalt; }
      return -1;
    }

    /* ---------- Uppläsning ---------- */
    function sag(text) {
      if (!S.ljud || !("speechSynthesis" in window)) return;
      try {
        speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(text);
        u.lang = "sv-SE"; u.rate = 1;
        if (svRost) u.voice = svRost;
        speechSynthesis.speak(u);
      } catch (e) {}
    }
    function ljudKnapp() {
      if (!("speechSynthesis" in window)) return "";
      return '<button class="dbl-btn ikon" data-dact="ljud" aria-label="' + (S.ljud ? "Stäng av uppläsning" : "Läs upp") + '" title="' + (S.ljud ? "Stäng av uppläsning" : "Läs upp") + '">' + (S.ljud ? IKON.ljudPa : IKON.ljudAv) + "</button>";
    }
    function op() { return H() ? "÷2" : "×2"; }
    function fragaText() { return (H() ? "Hälften av " : "Dubbelt av ") + fran(); }

    /* ---------- Talkedjan (fyller ytan så långt det går) ---------- */
    function kortHTML(j, klass, bas) {
      var t = fmt(S.k[j]), f = t.length > 5 ? Math.max(13, Math.round(bas * 5.5 / t.length)) : bas;
      return '<span class="dbl-c ' + klass + '" style="--f:' + f + 'px">' + t + "</span>";
    }
    var PIL = function () { return '<span class="dbl-pil">' + '<svg viewBox="0 0 24 24"><path d="M4 12h15M13 6l6 6-6 6"/></svg>' + op() + "</span>"; };
    // sista = index för sista klara talet; medFraga = visa "?" efter.
    function kedjaHTML(dolda, sista, medFraga, popp, bas) {
      var h = kortHTML(0, "forst", bas), fran0 = 1 + dolda;
      if (dolda > 0) h += '<span class="dbl-fler">…</span>';
      for (var j = fran0; j <= sista; j++) h += '<span class="dbl-g">' + PIL() + kortHTML(j, "gjord" + (popp && j === sista ? " pop" : ""), bas) + "</span>";
      if (medFraga) h += '<span class="dbl-g">' + PIL() + '<span class="dbl-c ny" style="--f:' + bas + 'px">?</span></span>';
      return h;
    }
    function ritaKedja(medFraga, popp) {
      var yta = vy.querySelector(".dbl-kyta");
      if (!yta) return;
      var k = yta.firstChild, sista = medFraga ? S.i - 1 : S.k.length - 1;
      var bas = window.innerWidth < 600 ? 22 : 30;
      if (S.vy === "klar") bas = window.innerWidth < 600 ? 20 : 26;
      var d = Math.min(S.dolda, Math.max(0, sista - 1));
      for (;;) {
        k.innerHTML = kedjaHTML(d, sista, medFraga, popp, bas);
        if (k.offsetHeight <= yta.clientHeight - 4 || d >= sista - 1) break;
        d++;
      }
      // Får inte ens ett kort plats: krymp korten.
      while (k.offsetHeight > yta.clientHeight - 4 && bas > 14) { bas -= 2; k.innerHTML = kedjaHTML(d, sista, medFraga, popp, bas); }
      S.dolda = d;
    }

    /* ---------- Startsidan ---------- */
    function demoHTML() {
      var tal = H() ? [24, 12, 6, 3] : [3, 6, 12, 24], h = "";
      tal.forEach(function (t, i) {
        if (i) h += '<span class="dbl-pil" style="animation-delay:' + (i * 0.55 - 0.25) + 's"><svg viewBox="0 0 24 24"><path d="M4 12h15M13 6l6 6-6 6"/></svg>' + op() + "</span>";
        h += '<span class="dbl-c ' + (i ? "gjord" : "forst") + '" style="animation-delay:' + (i * 0.55) + 's">' + t + "</span>";
      });
      return h;
    }
    function visaStart() {
      S.vy = "start";
      tema();
      try { speechSynthesis.cancel(); } catch (e) {}
      var max = NIVAER[S.niva].max, stj = lasStjarnor()[sk(max)] || {}, rek = OAND() ? lasRekord() : {};
      vy.innerHTML =
        '<header class="dbl-top">' +
          (opts.tillbaka ? '<button class="dbl-btn" data-dact="tillbaka">' + IKON.bak + esc(opts.tillbaka.text) + "</button>" : "") +
          '<div class="mitt"></div>' + ljudKnapp() +
        "</header>" +
        '<div class="dbl-scroll"><div class="dbl-meny">' +
          (opts.lasLage ? "" : '<div class="dbl-flik" role="tablist">' +
            '<button role="tab" data-dlage="dubbla" class="' + (H() ? "" : "pa") + '">Dubbla ×2</button>' +
            '<button role="tab" data-dlage="halvera" class="' + (H() ? "pa" : "") + '">Halvera ÷2</button></div>') +
          '<div class="dbl-hero">' +
            "<h1>" + (H() ? "Halvera" : "Dubbla") + "</h1>" +
            "<p>" + (H() ? "Dela i två lika stora delar." : "Lika mycket en gång till.") + "</p>" +
            '<div class="dbl-demo" aria-hidden="true">' + demoHTML() + "</div>" +
          "</div>" +
          '<section class="dbl-sek"><h2>Hur stora tal?</h2><div class="dbl-nivaer n' + (H() ? 3 : 4) + '" style="--n:' + (H() ? 3 : 4) + '">' +
            NIVAER.map(function (n, i) {
              if (n.baraDubbla && H()) return "";
              return '<button data-dniva="' + i + '" class="' + (i === S.niva ? "pa" : "") + '"><b>' + (n.max == null ? "∞ " : "") + n.namn + "</b><span>" + n.info + "</span></button>";
            }).join("") +
          "</div></section>" +
          '<section class="dbl-sek"><h2>Välj ett tal</h2><div class="dbl-tiles">' +
            STARTTAL.map(function (t) {
              var k = kedja(t, max), stor = H() ? k[k.length - 1] : k[0];
              var mal = OAND() ? "∞" : fmt(H() ? k[0] : k[k.length - 1]);
              var s = OAND() ? 0 : (stj[t] || 0), r = rek[t] || 0;
              var badge = r ? '<span class="dbl-badge rek">🏆 ' + r + "</span>" : s === 2 ? '<span class="dbl-badge stj">⭐</span>' : s ? '<span class="dbl-badge ok">' + IKON.bock + "</span>" : "";
              var lang = String(stor).length;
              return '<button class="dbl-tile' + (s ? " klar" : "") + '" data-dstart="' + t + '" aria-label="' + (H() ? "Börja på " + stor + ", ner till " + t : "Börja med " + t) + '">' +
                '<span class="tal"' + (lang > 2 ? ' style="font-size:' + (lang > 3 ? 26 : 34) + 'px"' : "") + ">" + fmt(stor) + "</span>" +
                '<span class="mal">→ ' + mal + "</span>" + badge + "</button>";
            }).join("") +
          "</div>" +
          '<p class="dbl-not">' + (OAND() ? "Kedjan tar aldrig slut – tryck på Klar när du vill sluta. 🏆 visar ditt rekord." : "⭐ hela vägen utan fel &nbsp;·&nbsp; ✓ hela vägen") + "</p>" +
          "</section>" +
          (opts.hemLank ? '<a class="dbl-hem" href="' + esc(opts.hemLank.href) + '">' + esc(opts.hemLank.text) + "</a>" : "") +
        "</div></div>";
    }

    /* ---------- Övningen ---------- */
    function starta(t) {
      S.vy = "spel";
      S.start = t;
      S.k = kedja(t, NIVAER[S.niva].max);
      if (H()) S.k.reverse();
      S.i = 1; S.buf = ""; S.fel = 0; S.felTotalt = 0; S.dolda = 0;
      visaSpel(false);
    }
    function fran() { return S.k[S.i - 1]; }
    function ratt() { return S.k[S.i]; }

    function mittHTML() {
      if (OAND()) {
        var r = lasRekord()[S.start] || 0;
        return "<span>" + (S.i - 1) + " steg</span>" + (r ? '<span class="dbl-rek">🏆 ' + r + "</span>" : "");
      }
      var n = S.k.length - 1, h = '<span class="dbl-prickrad" aria-label="Steg ' + S.i + " av " + n + '">';
      for (var j = 1; j <= n; j++) h += "<i" + (j < S.i ? ' class="gjord"' : j === S.i ? ' class="nu"' : "") + "></i>";
      return h + "</span>";
    }
    function boxHTML() { return S.buf ? fmt(S.buf) : '<span class="tom"></span>'; }
    function boxStil() { var n = fmt(S.buf).length; return n > 6 ? "font-size:" + Math.max(16, Math.round(40 * 6 / n)) + "px" : ""; }

    function visaSpel(popp, hint) {
      vy.innerHTML =
        '<header class="dbl-top">' +
          '<button class="dbl-btn" data-dact="start">' + IKON.bak + "Byt tal</button>" +
          '<div class="mitt">' + mittHTML() + "</div>" +
          (OAND() ? '<button class="dbl-btn gron" data-dact="klar">' + IKON.bock + "Klar</button>" : "") +
          ljudKnapp() +
        "</header>" +
        '<div class="dbl-spel">' +
          '<div class="dbl-kyta"><div class="dbl-kedja"></div></div>' +
          '<div class="dbl-panel">' +
            '<div class="dbl-uppg">' +
              '<div class="dbl-q">' + (H() ? "Hälften av " : "Dubbelt av ") + "<b>" + fmt(fran()) + "</b></div>" +
              '<div class="dbl-box" style="' + boxStil() + '">' + boxHTML() + "</div>" +
              '<div class="dbl-hint">' + (hint || "") + "</div>" +
            "</div>" +
            '<div class="dbl-kp">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (d) { return '<button data-dk="' + d + '">' + d + "</button>"; }).join("") +
              '<button data-dk="bort" aria-label="Sudda">' + IKON.sudda + '</button><button data-dk="0">0</button><button class="ok" data-dk="ok">OK</button>' +
            "</div>" +
          "</div>" +
        "</div>";
      ritaKedja(true, popp);
      if (!hint) sag(fragaText());
    }
    function ritaBox() { var b = vy.querySelector(".dbl-box"); if (b) { b.innerHTML = boxHTML(); b.style.cssText = boxStil(); b.classList.remove("fel"); } }

    function bock() {
      var b = vy.querySelector(".dbl-box");
      if (!b) return;
      var r = b.getBoundingClientRect(), x = document.createElement("div");
      x.className = "dbl-bock";
      x.innerHTML = IKON.bock;
      x.style.left = Math.min(window.innerWidth - 30, r.right) + "px";
      x.style.top = (r.top + 4) + "px";
      fx.appendChild(x);
      setTimeout(function () { x.remove(); }, 800);
    }

    /* ---------- Ledtrådar ---------- */
    function halvLedtrad(n) {
      if (n <= 20n) {
        var a = "";
        for (var i = 0; i < Number(n) / 2; i++) a += "<i></i>";
        return n + " delat i två lika stora högar:" +
          '<div class="dbl-prickar"><div class="dbl-grupp">' + a + '</div><div class="dbl-grupp b">' + a + "</div></div>Hur många i en hög?";
      }
      var d = halvDelar(n), s0 = String(n), nollor0 = s0.match(/0*$/)[0].length;
      if (d.length === 1 && PLATS[nollor0]) {
        var fram = BigInt(s0.slice(0, s0.length - nollor0)), namn = PLATS[nollor0];
        return fmt(n) + " är <span class=\"del\">" + fmt(fram) + " " + namn + "</span>. Hälften av " + fmt(fram) + " är " + fmt(fram / 2n) + ".";
      }
      return fmt(n) + " = " + d.map(function (x) { return '<span class="del">' + fmt(x) + "</span>"; }).join(" + ") +
        "<br>Halvera delarna: " + d.map(function (x) { return '<span class="del">' + fmt(x / 2n) + "</span>"; }).join(" + ");
    }
    function uppstallning(n) {
      var a = fmt(n), w = Math.max(a.length, fmt(n * 2n).length) + 2;
      function hoger(t) { return " ".repeat(Math.max(0, w - t.length)) + t; }
      return "Ställ upp och räkna från höger:" +
        '<br><span class="dbl-upp">' + hoger(a) + "\n" + hoger("+ " + a) + '<span class="linje"></span>' + hoger("?") + "</span>";
    }
    function ledtrad(n) {
      if (H()) return halvLedtrad(n);
      if (n >= 10000n) return uppstallning(n);
      if (n <= 10n) {
        var g = "";
        for (var i = 0; i < Number(n); i++) g += "<i></i>";
        return "Två högar med " + n + ":" + '<div class="dbl-prickar"><div class="dbl-grupp">' + g + '</div><div class="dbl-grupp b">' + g + "</div></div>Hur många tillsammans?";
      }
      var d = delar(n);
      if (d.length === 1 && PLATS[String(n).length - 1]) {
        var s = String(n), siffra = Number(s[0]), namn = PLATS[s.length - 1];
        return fmt(n) + " är <span class=\"del\">" + siffra + " " + namn + "</span>. Dubbelt av " + siffra + " är " + (siffra * 2) + ".";
      }
      return fmt(n) + " = " + d.map(function (x) { return '<span class="del">' + fmt(x) + "</span>"; }).join(" + ") +
        "<br>Dubbla delarna: " + d.map(function (x) { return '<span class="del">' + fmt(x * 2n) + "</span>"; }).join(" + ");
    }

    /* ---------- Svar ---------- */
    function tryck(k) {
      if (S.vy !== "spel") return;
      if (k === "bort") { S.buf = S.buf.slice(0, -1); ritaBox(); return; }
      if (k === "ok") { kolla(); return; }
      if (S.buf.length >= (OAND() ? 60 : 4)) return;
      if (S.buf === "0") S.buf = "";
      S.buf += k;
      ritaBox();
    }
    function kolla() {
      var b = vy.querySelector(".dbl-box");
      if (!S.buf) { if (b) { b.classList.remove("fel"); void b.offsetWidth; b.classList.add("fel"); } return; }
      var max = NIVAER[S.niva].max;
      if (BigInt(S.buf) === ratt()) {
        if (S.fel === 0 && opts.onSteg) opts.onSteg({ lage: S.lage, start: S.start, max: max, fran: Number(fran()), ok: 1 });
        bock();
        S.i++; S.buf = ""; S.fel = 0;
        if (OAND() && S.i >= S.k.length) S.k.push(S.k[S.k.length - 1] * 2n);
        if (S.i >= S.k.length) visaKlar(); else visaSpel(true);
        return;
      }
      // Fel
      S.fel++; S.felTotalt++;
      if (S.fel === 1 && opts.onSteg) opts.onSteg({ lage: S.lage, start: S.start, max: max, fran: Number(fran()), ok: 0 });
      S.buf = "";
      if (S.fel === 1) {
        visaSpel(false, ledtrad(fran()));
        sag("Inte riktigt. Titta på ledtråden.");
      } else {
        visaSpel(false, (H() ? "Hälften av " : "Dubbelt av ") + fmt(fran()) + " är <b>" + fmt(ratt()) + "</b>. Skriv det!");
        sag((H() ? "Hälften av " : "Dubbelt av ") + fran() + " är " + ratt() + ".");
      }
      var nb = vy.querySelector(".dbl-box");
      if (nb) nb.classList.add("fel");
    }

    /* ---------- Klar ---------- */
    function klarSida(medalj, okMedalj, rubrik, text, knappar) {
      S.vy = "klar";
      S.dolda = 0;
      vy.innerHTML =
        '<header class="dbl-top"><button class="dbl-btn" data-dact="start">' + IKON.bak + "Byt tal</button>" +
        '<div class="mitt"></div>' + ljudKnapp() + "</header>" +
        '<div class="dbl-klar">' +
          '<div class="dbl-medalj' + (okMedalj ? " ok" : "") + '">' + medalj + "</div>" +
          "<h2>" + rubrik + "</h2><p>" + text + "</p>" +
          '<div class="dbl-kyta"><div class="dbl-kedja"></div></div>' +
          '<div class="dbl-knappar">' + knappar + "</div>" +
        "</div>";
      ritaKedja(false, false);
    }
    function visaKlar() {
      var perfekt = S.felTotalt === 0, max = NIVAER[S.niva].max;
      sparaStjarna(max, S.start, perfekt);
      var nasta = STARTTAL[STARTTAL.indexOf(S.start) + 1], nk = nasta && kedja(nasta, max);
      var nastaVisa = nasta && (H() ? nk[nk.length - 1] : nasta);
      var steg = S.k.length - 1;
      klarSida(perfekt ? "⭐" : IKON.bock, !perfekt,
        perfekt ? "Hela vägen utan fel!" : "Klart!",
        fmt(S.k[0]) + " → " + fmt(S.k[S.k.length - 1]) + " på " + steg + " steg",
        '<button class="dbl-btn" data-dact="igen">' + IKON.igen + "Samma igen</button>" +
        (nasta ? '<button class="dbl-btn gron" data-dstart="' + nasta + '">Nästa: ' + fmt(nastaVisa) + IKON.fram + "</button>" : "") +
        '<button class="dbl-btn pri" data-dact="start">Välj tal</button>');
      sag(perfekt ? "Hela vägen utan fel!" : "Klart!");
    }
    function visaKlarOand() {
      var steg = S.i - 1;
      if (steg < 1) { visaStart(); return; }
      S.k = S.k.slice(0, S.i);
      var gammalt = sparaRekord(S.start, steg), nytt = gammalt >= 0;
      klarSida("🏆", false,
        nytt ? (gammalt ? "Nytt rekord!" : "Ditt första rekord!") : "Bra kämpat!",
        steg + (steg === 1 ? " gång" : " gånger") + " dubbelt: " + fmt(S.k[0]) + " → " + fmt(S.k[S.k.length - 1]) +
          (nytt ? "" : " · rekord " + lasRekord()[S.start] + " steg"),
        '<button class="dbl-btn gron" data-dact="igen">' + IKON.igen + "Slå rekordet</button>" +
        '<button class="dbl-btn pri" data-dact="start">Välj tal</button>');
      sag(nytt ? "Nytt rekord! " + steg + " steg!" : "Bra kämpat!");
    }

    /* ---------- Händelser ---------- */
    function klick(e) {
      var b = e.target.closest("[data-dk],[data-dact],[data-dstart],[data-dniva],[data-dlage]");
      if (!b || !el.contains(b)) return;
      var d = b.dataset;
      if (d.dk) { tryck(d.dk); return; }
      if (d.dstart) { starta(Number(d.dstart)); return; }
      if (d.dlage) { S.lage = d.dlage; fixaNiva(); try { localStorage.setItem(NYCKEL + "-lage", S.lage); } catch (x) {} visaStart(); return; }
      if (d.dniva) { S.niva = Number(d.dniva); try { localStorage.setItem(NYCKEL + "-niva", String(S.niva)); } catch (x) {} visaStart(); return; }
      var a = d.dact;
      if (a === "start") visaStart();
      else if (a === "igen") starta(S.start);
      else if (a === "klar") visaKlarOand();
      else if (a === "tillbaka" && opts.tillbaka) { avmontera(); opts.tillbaka.gor(); }
      else if (a === "ljud") {
        S.ljud = !S.ljud;
        try { localStorage.setItem(NYCKEL + "-ljud", S.ljud ? "1" : "0"); } catch (x) {}
        if (!S.ljud) { try { speechSynthesis.cancel(); } catch (x) {} }
        b.innerHTML = S.ljud ? IKON.ljudPa : IKON.ljudAv;
        if (S.ljud && S.vy === "spel") sag(fragaText());
      }
    }
    function tangent(e) {
      if (S.vy !== "spel") return;
      var k = null;
      if (/^[0-9]$/.test(e.key)) k = e.key;
      else if (e.key === "Backspace") k = "bort";
      else if (e.key === "Enter") k = "ok";
      if (!k) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      tryck(k);
    }
    var rz = null;
    function storlek() {
      clearTimeout(rz);
      rz = setTimeout(function () { if (S.vy === "spel" || S.vy === "klar") { S.dolda = 0; ritaKedja(S.vy === "spel", false); } }, 120);
    }

    el.addEventListener("click", klick);
    window.addEventListener("keydown", tangent, true);
    window.addEventListener("resize", storlek);

    function avmontera() {
      window.removeEventListener("keydown", tangent, true);
      window.removeEventListener("resize", storlek);
      try { speechSynthesis.cancel(); } catch (x) {}
      el.remove();
    }

    if (opts.start && STARTTAL.indexOf(Number(opts.start)) >= 0) starta(Number(opts.start));
    else visaStart();

    return { unmount: avmontera };
  }

  window.Dubbla = { mount: mount, kedja: kedja };
})();
