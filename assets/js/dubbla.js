/*
 * Dubbla – övning i att dubbla tal (×2).
 * Används på två ställen med samma kod:
 *   /dubbla/  – fristående app för elever (ingen inloggning)
 *   /matte/   – Matteträning, under Grundträning (resultaten loggas där)
 *
 *   Dubbla.mount(element, {
 *     lagring: 'dubbla',          // localStorage-nyckel för stjärnor
 *     ljud: false,                // uppläsning på från början?
 *     start: 7,                   // hoppa direkt till ett starttal (valfritt)
 *     tillbaka: {text, gor()},    // knapp högst upp på startsidan (valfritt)
 *     onSteg(e)                   // {start, max, fran, ok} efter varje steg
 *   })  -> { unmount() }
 */
(function () {
  "use strict";

  var NIVAER = [
    { max: 20, namn: "Upp till 20", kort: "Små tal" },
    { max: 100, namn: "Upp till 100", kort: "Mellan" },
    { max: 1000, namn: "Upp till 1 000", kort: "Stora tal" }
  ];
  var STARTTAL = [2, 3, 4, 5, 6, 7, 8, 9, 10];
  var BERÖM = ["Rätt!", "Snyggt!", "Precis!", "Bra!", "Jättebra!", "Rätt igen!"];

  var CSS = [
    ".dbl{position:fixed;inset:0;z-index:30;background:#fffdf6;color:#263238;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;display:flex;flex-direction:column;overflow:hidden;-webkit-user-select:none;user-select:none;touch-action:manipulation}",
    ".dbl *{box-sizing:border-box}",
    ".dbl button{font:inherit;color:inherit;cursor:pointer;border:none;background:none;-webkit-tap-highlight-color:transparent}",
    ".dbl-bar{flex:none;display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top,0px)) 14px 10px;border-bottom:1px solid #e3eaf2;background:rgba(255,253,246,.95)}",
    ".dbl-bar .rubrik{flex:1;font-weight:800;font-size:18px;text-align:center}",
    ".dbl .dbl-knapp{min-height:44px;padding:0 14px;border-radius:12px;background:#fff;border:2px solid #d9e4ee;font-weight:700;font-size:16px;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}",
    ".dbl .dbl-knapp.ikon{width:48px;padding:0;justify-content:center;font-size:20px}",
    ".dbl-yta{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:14px;gap:14px}",
    /* Startsida */
    ".dbl-start{overflow-y:auto;justify-content:flex-start}",
    ".dbl-kort{width:100%;max-width:640px;margin:auto;display:flex;flex-direction:column;gap:10px}",
    ".dbl h1{margin:0;font-size:clamp(30px,6vw,44px);display:flex;align-items:center;gap:12px}",
    ".dbl h1 .x2{background:#1c5fd1;color:#fff;border-radius:14px;padding:2px 12px;font-size:.7em}",
    ".dbl-ingress{margin:0;font-size:18px;color:#5f6f7a;line-height:1.4}",
    ".dbl-etikett{font-weight:800;font-size:16px;margin-top:8px;color:#263238}",
    ".dbl-niva{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}",
    ".dbl-niva button{border:2px solid #d9e4ee;background:#fff;border-radius:14px;padding:10px 6px;font-weight:800;font-size:16px;line-height:1.2}",
    ".dbl-niva button small{display:block;font-weight:600;font-size:13px;color:#5f6f7a}",
    ".dbl-niva button.pa{background:#1c5fd1;border-color:#1c5fd1;color:#fff}.dbl-niva button.pa small{color:#dbe7ff}",
    ".dbl-tal{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:10px}",
    ".dbl-tal button{position:relative;height:96px;border-radius:18px;background:#fff;border:3px solid #9ec5fe;font-size:44px;font-weight:900;color:#1c5fd1;box-shadow:0 3px 0 #9ec5fe;transition:transform .1s}",
    ".dbl-tal button:active{transform:translateY(2px);box-shadow:0 1px 0 #9ec5fe}",
    ".dbl-tal button .st{position:absolute;right:6px;top:4px;font-size:18px}",
    ".dbl-tal button.klar{border-color:#8ce99a;box-shadow:0 3px 0 #8ce99a;background:#f4fdf6}",
    ".dbl-hem{display:block;text-align:center;margin-top:10px;color:#5f6f7a;font-size:15px}",
    /* Övningen */
    ".dbl-steg{font-weight:700;color:#5f6f7a;font-size:15px}",
    ".dbl-prog{flex:none;height:8px;background:#e6edf3}.dbl-prog i{display:block;height:100%;background:#2b9a57;transition:width .4s}",
    ".dbl-kedja{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px 4px;max-width:1000px}",
    ".dbl-c{min-width:var(--cw,84px);height:var(--ch,70px);padding:0 10px;border-radius:16px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:var(--cf,34px);background:#e8fbee;border:3px solid #8ce99a;color:#1f7a44}",
    ".dbl-c.forst{background:#e3edff;border-color:#9ec5fe;color:#1c5fd1}",
    ".dbl-c.ny{background:#fff8ec;border:3px dashed #f08c00;color:#f08c00;animation:dblpuls 1.2s infinite}",
    ".dbl-c.pop{animation:dblpop .45s}",
    ".dbl-pil{display:flex;flex-direction:column;align-items:center;font-size:13px;font-weight:800;color:#f08c00;line-height:1}",
    ".dbl-pil b{font-size:22px}",
    ".dbl-nedre{display:flex;gap:16px;align-items:stretch;justify-content:center;width:100%;max-width:900px}",
    ".dbl-fraga{flex:1;min-width:0;max-width:460px;background:#fff;border:2px solid #e6edf3;border-radius:20px;padding:14px 16px;display:flex;flex-direction:column;gap:10px;box-shadow:0 6px 24px rgba(30,50,80,.08)}",
    ".dbl-q{font-size:22px;line-height:1.35}.dbl-q b{color:#1c5fd1}",
    ".dbl-svarrad{display:flex;align-items:center;gap:10px;font-size:28px;font-weight:800;flex-wrap:wrap}",
    ".dbl-box{min-width:110px;height:64px;border:3px solid #f08c00;border-radius:14px;background:#fff8ec;display:inline-flex;align-items:center;justify-content:center;padding:0 12px;font-size:38px;font-weight:900;color:#1c5fd1}",
    ".dbl-box .tom{width:3px;height:36px;background:#f08c00;animation:dblblink 1s steps(1) infinite}",
    ".dbl-fb{min-height:26px;font-size:20px;font-weight:800}.dbl-fb.ok{color:#2b9a57}.dbl-fb.fel{color:#c92a2a}",
    ".dbl-hint{background:#fff4e0;border-radius:14px;padding:10px 12px;font-size:18px;line-height:1.45;color:#5c3900}",
    ".dbl-hint:empty{display:none}",
    ".dbl-hint .del{display:inline-block;background:#fff;border:2px solid #f3c46b;border-radius:10px;padding:1px 8px;margin:2px 2px;font-weight:800;color:#263238}",
    ".dbl-prickar{display:flex;gap:14px;flex-wrap:wrap;margin:4px 0}",
    ".dbl-grupp{display:grid;grid-template-columns:repeat(5,18px);gap:5px;padding:6px;border-radius:10px;background:#fff}",
    ".dbl-grupp i{width:18px;height:18px;border-radius:50%;background:#1c5fd1}.dbl-grupp.b i{background:#f08c00}",
    ".dbl-kp{flex:none;width:260px;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;align-content:center}",
    ".dbl-kp button{height:62px;border-radius:14px;background:#f1f4f8;border:2px solid #dfe6ee;font-size:30px;font-weight:800}",
    ".dbl-kp button:active{background:#dfe9ff}",
    ".dbl-kp .ok{background:#2b9a57;border-color:#1f7a44;color:#fff;font-size:22px}",
    ".dbl-kp .bort{font-size:24px}",
    ".dbl-skak{animation:dblskak .4s}",
    /* Klar */
    ".dbl-klar{text-align:center;align-items:center}",
    ".dbl-klar .stor{font-size:64px;line-height:1;animation:dblpop .6s}",
    ".dbl-klar h2{margin:0;font-size:30px}",
    ".dbl-klar p{margin:0;font-size:19px;color:#5f6f7a}",
    ".dbl-rad{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;width:100%;max-width:640px}",
    ".dbl .dbl-rad .dbl-knapp{flex:1;min-height:56px;justify-content:center;font-size:18px}",
    ".dbl .dbl-knapp.gron{background:#2b9a57;border-color:#1f7a44;color:#fff}",
    ".dbl .dbl-knapp.bla{background:#1c5fd1;border-color:#164ea9;color:#fff}",
    "@keyframes dblpuls{50%{box-shadow:0 0 0 7px rgba(240,140,0,.18)}}",
    "@keyframes dblpop{0%{transform:scale(.7)}60%{transform:scale(1.12)}100%{transform:scale(1)}}",
    "@keyframes dblblink{50%{opacity:0}}",
    "@keyframes dblskak{20%,60%{transform:translateX(-7px)}40%,80%{transform:translateX(7px)}}",
    /* Smal skärm (mobil, liten Chromebook-ruta) */
    "@media (max-width:720px){.dbl-nedre{flex-direction:column;align-items:center;gap:10px}.dbl-fraga{width:100%;max-width:none;padding:10px 12px;gap:6px}.dbl-kp{width:100%;max-width:420px;grid-template-columns:repeat(6,1fr);gap:6px}.dbl-kp button{height:50px;font-size:24px}.dbl-kp button:nth-child(n+6){order:2}.dbl-kp button.bort{order:1}.dbl-kp button:nth-child(11){order:3}.dbl-kp button.ok{order:4}.dbl-q{font-size:19px}.dbl-box{height:54px;font-size:32px}.dbl-yta{padding:10px;gap:10px}}",
    "@media (max-height:620px){.dbl-kp button{height:48px;font-size:24px}.dbl-yta{gap:8px;padding:8px}}"
  ].join("");

  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  // Hela kedjan för ett starttal: dubbla så länge svaret ryms under taket.
  function kedja(start, max) {
    var k = [start];
    while (k[k.length - 1] * 2 <= max) k.push(k[k.length - 1] * 2);
    return k;
  }
  // 128 -> [100, 20, 8]
  function delar(n) {
    var s = String(n), d = [];
    for (var i = 0; i < s.length; i++) {
      var v = Number(s[i]) * Math.pow(10, s.length - 1 - i);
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
    rot.appendChild(el);

    var S = {
      vy: "start",
      niva: 1,
      ljud: !!opts.ljud,
      start: 0, k: [], i: 1, buf: "", fel: 0, felTotalt: 0, last: false
    };
    try { var r0 = localStorage.getItem(NYCKEL + "-niva"), n0 = r0 == null ? -1 : Number(r0); if (n0 >= 0 && n0 < NIVAER.length) S.niva = n0; } catch (e) {}
    try { if (localStorage.getItem(NYCKEL + "-ljud") != null) S.ljud = localStorage.getItem(NYCKEL + "-ljud") === "1"; } catch (e) {}

    function lasStjarnor() { try { return JSON.parse(localStorage.getItem(NYCKEL) || "{}"); } catch (e) { return {}; } }
    function sparaStjarna(max, start, perfekt) {
      try {
        var s = lasStjarnor(), n = s[max] || (s[max] = {});
        n[start] = Math.max(n[start] || 0, perfekt ? 2 : 1);
        localStorage.setItem(NYCKEL, JSON.stringify(s));
      } catch (e) {}
    }

    function sag(text) {
      if (!S.ljud || !("speechSynthesis" in window)) return;
      try {
        speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(text);
        u.lang = "sv-SE"; u.rate = 0.95;
        if (svRost) u.voice = svRost;
        speechSynthesis.speak(u);
      } catch (e) {}
    }
    function ljudKnapp() {
      if (!("speechSynthesis" in window)) return "";
      return '<button class="dbl-knapp ikon" data-dact="ljud" title="' + (S.ljud ? "Stäng av uppläsning" : "Läs upp") + '" aria-label="Uppläsning">' + (S.ljud ? "🔊" : "🔇") + "</button>";
    }

    /* ---------- Startsidan ---------- */
    function visaStart() {
      S.vy = "start";
      var max = NIVAER[S.niva].max, stj = lasStjarnor()[max] || {};
      var tillbaka = opts.tillbaka ? '<button class="dbl-knapp" data-dact="tillbaka">← ' + esc(opts.tillbaka.text) + "</button>" : "<span></span>";
      el.innerHTML =
        '<div class="dbl-bar">' + tillbaka + '<div class="rubrik"></div>' + ljudKnapp() + "</div>" +
        '<div class="dbl-yta dbl-start"><div class="dbl-kort">' +
        '<h1>Dubbla <span class="x2">×2</span></h1>' +
        '<p class="dbl-ingress">Dubbelt betyder lika mycket en gång till. Välj ett tal och dubbla det – sedan dubblar du svaret, och så vidare.</p>' +
        '<div class="dbl-etikett">Hur stora tal?</div>' +
        '<div class="dbl-niva">' + NIVAER.map(function (n, i) {
          return '<button data-dniva="' + i + '" class="' + (i === S.niva ? "pa" : "") + '">' + n.kort + "<small>" + n.namn + "</small></button>";
        }).join("") + "</div>" +
        '<div class="dbl-etikett">Välj ett tal att börja med</div>' +
        '<div class="dbl-tal">' + STARTTAL.map(function (t) {
          var s = stj[t] || 0;
          return '<button data-dstart="' + t + '" class="' + (s ? "klar" : "") + '" aria-label="Börja med ' + t + '">' + t +
            (s ? '<span class="st">' + (s === 2 ? "⭐" : "✓") + "</span>" : "") + "</button>";
        }).join("") + "</div>" +
        '<p class="dbl-ingress" style="font-size:15px;margin-top:6px">⭐ = hela vägen utan fel · ✓ = hela vägen</p>' +
        (opts.hemLank ? '<a class="dbl-hem" href="' + esc(opts.hemLank.href) + '">' + esc(opts.hemLank.text) + "</a>" : "") +
        "</div></div>";
    }

    /* ---------- Övningen ---------- */
    function starta(t) {
      S.vy = "spel";
      S.start = t;
      S.k = kedja(t, NIVAER[S.niva].max);
      S.i = 1; S.buf = ""; S.fel = 0; S.felTotalt = 0; S.last = false;
      visaSpel(true);
    }
    function fran() { return S.k[S.i - 1]; }
    function ratt() { return S.k[S.i]; }

    function kedjaHTML(ny) {
      var antal = S.k.length, cw = 84, ch = 70, cf = 34;
      if (antal > 7) { cw = 70; ch = 58; cf = 28; }
      if (window.innerWidth < 720) { cw = antal > 6 ? 52 : 62; ch = antal > 6 ? 44 : 52; cf = antal > 6 ? 20 : 24; }
      var h = "";
      for (var j = 0; j <= S.i && j < S.k.length; j++) {
        if (j > 0) h += '<div class="dbl-pil"><b>→</b>×2</div>';
        if (j < S.i) h += '<div class="dbl-c' + (j === 0 ? " forst" : "") + (ny && j === S.i - 1 && j > 0 ? " pop" : "") + '">' + fmt(S.k[j]) + "</div>";
        else h += '<div class="dbl-c ny">?</div>';
      }
      return '<div class="dbl-kedja" style="--cw:' + cw + "px;--ch:" + ch + "px;--cf:" + cf + 'px">' + h + "</div>";
    }
    function boxHTML() { return S.buf ? fmt(S.buf) : '<span class="tom"></span>'; }

    function visaSpel(nyFraga, fb, fbKlass, hint) {
      var antal = S.k.length - 1, gjort = S.i - 1;
      el.innerHTML =
        '<div class="dbl-bar"><button class="dbl-knapp" data-dact="start">← Byt tal</button>' +
        '<div class="rubrik dbl-steg">Steg ' + S.i + " av " + antal + "</div>" + ljudKnapp() + "</div>" +
        '<div class="dbl-prog"><i style="width:' + Math.round(gjort / antal * 100) + '%"></i></div>' +
        '<div class="dbl-yta">' + kedjaHTML(nyFraga) +
        '<div class="dbl-nedre"><div class="dbl-fraga">' +
        '<div class="dbl-q">Vad är <b>dubbelt av ' + fmt(fran()) + "</b>?</div>" +
        '<div class="dbl-svarrad"><span>' + fmt(fran()) + " + " + fmt(fran()) + ' =</span><span class="dbl-box">' + boxHTML() + "</span></div>" +
        '<div class="dbl-fb ' + (fbKlass || "") + '">' + (fb || "") + "</div>" +
        '<div class="dbl-hint">' + (hint || "") + "</div>" +
        "</div>" +
        '<div class="dbl-kp">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (d) { return '<button data-dk="' + d + '">' + d + "</button>"; }).join("") +
        '<button class="bort" data-dk="bort" aria-label="Sudda">⌫</button><button data-dk="0">0</button><button class="ok" data-dk="ok">OK</button></div>' +
        "</div></div>";
      if (nyFraga) sag("Vad är dubbelt av " + fran() + "?");
    }

    function ritaBox() { var b = el.querySelector(".dbl-box"); if (b) b.innerHTML = boxHTML(); }

    function ledtrad(n) {
      if (n <= 10) {
        var grupp = function (b) { var s = ""; for (var i = 0; i < n; i++) s += "<i></i>"; return '<div class="dbl-grupp' + (b ? " b" : "") + '">' + s + "</div>"; };
        return "Titta! Två högar med " + n + " i varje:" + '<div class="dbl-prickar">' + grupp(false) + grupp(true) + "</div>Hur många blir det tillsammans?";
      }
      var d = delar(n);
      if (d.length === 1) {
        var s = String(n), siffra = Number(s[0]), rest = s.slice(1);
        var namn = rest.length === 1 ? "tior" : "hundra";
        return "Tänk på " + n + " som <span class=\"del\">" + siffra + " " + namn + "</span>. Dubbelt av " + siffra + " är " + (siffra * 2) + ". Hur många " + namn + " blir det då?";
      }
      return "Dela upp talet: " + fmt(n) + " = " + d.map(function (x) { return '<span class="del">' + fmt(x) + "</span>"; }).join(" + ") +
        "<br>Dubbla varje del: " + d.map(function (x) { return '<span class="del">' + fmt(x * 2) + "</span>"; }).join(" + ") +
        "<br>Lägg ihop delarna.";
    }

    function tryck(k) {
      if (S.vy !== "spel" || S.last) return;
      if (k === "bort") { S.buf = S.buf.slice(0, -1); ritaBox(); return; }
      if (k === "ok") { kolla(); return; }
      if (S.buf.length >= 4) return;
      if (S.buf === "0") S.buf = "";
      S.buf += k;
      ritaBox();
    }

    function kolla() {
      if (!S.buf) {
        var fb0 = el.querySelector(".dbl-fb");
        if (fb0) { fb0.className = "dbl-fb fel"; fb0.textContent = "Skriv ditt svar med siffrorna först."; }
        return;
      }
      var svar = Number(S.buf), r = ratt();
      if (svar === r) {
        if (S.fel === 0 && opts.onSteg) opts.onSteg({ start: S.start, max: NIVAER[S.niva].max, fran: fran(), ok: 1 });
        S.last = true;
        var bx = el.querySelector(".dbl-box"), fb = el.querySelector(".dbl-fb"), h = el.querySelector(".dbl-hint");
        if (bx) { bx.style.borderColor = "#2b9a57"; bx.style.background = "#e8fbee"; bx.style.color = "#1f7a44"; }
        var ord = BERÖM[Math.floor(Math.random() * BERÖM.length)];
        if (fb) { fb.className = "dbl-fb ok"; fb.textContent = ord + " Dubbelt av " + fmt(fran()) + " är " + fmt(r) + "."; }
        if (h) h.innerHTML = "";
        sag(ord);
        setTimeout(function () {
          S.last = false; S.i++; S.buf = ""; S.fel = 0;
          if (S.i >= S.k.length) visaKlar(); else visaSpel(true);
        }, 1100);
        return;
      }
      // Fel
      S.fel++; S.felTotalt++;
      if (S.fel === 1 && opts.onSteg) opts.onSteg({ start: S.start, max: NIVAER[S.niva].max, fran: fran(), ok: 0 });
      var fr = el.querySelector(".dbl-fraga");
      if (fr) { fr.classList.remove("dbl-skak"); void fr.offsetWidth; fr.classList.add("dbl-skak"); }
      S.buf = "";
      if (S.fel === 1) {
        visaSpel(false, "Inte riktigt. Här är en ledtråd:", "fel", ledtrad(fran()));
        sag("Inte riktigt. Titta på ledtråden.");
      } else {
        visaSpel(false, "Svaret är " + fmt(ratt()) + ". Skriv " + fmt(ratt()) + " och tryck OK.", "fel",
          fmt(fran()) + " + " + fmt(fran()) + " = <b>" + fmt(ratt()) + "</b>");
        sag("Dubbelt av " + fran() + " är " + ratt() + ". Skriv " + ratt() + ".");
      }
    }

    /* ---------- Klar ---------- */
    function visaKlar() {
      S.vy = "klar";
      var perfekt = S.felTotalt === 0, max = NIVAER[S.niva].max;
      sparaStjarna(max, S.start, perfekt);
      var nasta = STARTTAL[STARTTAL.indexOf(S.start) + 1];
      el.innerHTML =
        '<div class="dbl-bar"><button class="dbl-knapp" data-dact="start">← Byt tal</button><div class="rubrik"></div>' + ljudKnapp() + "</div>" +
        '<div class="dbl-prog"><i style="width:100%"></i></div>' +
        '<div class="dbl-yta dbl-klar">' +
        '<div class="stor">' + (perfekt ? "⭐" : "🎉") + "</div>" +
        "<h2>" + (perfekt ? "Hela vägen utan fel!" : "Du dubblade hela vägen!") + "</h2>" +
        "<p>Från " + fmt(S.start) + " till " + fmt(S.k[S.k.length - 1]) + " i " + (S.k.length - 1) + " steg.</p>" +
        kedjaHTML(false).replace('<div class="dbl-c ny">?</div>', "") +
        '<div class="dbl-rad">' +
        '<button class="dbl-knapp" data-dact="igen">↻ Samma tal igen</button>' +
        (nasta ? '<button class="dbl-knapp gron" data-dstart="' + nasta + '">Fortsätt med ' + nasta + " →</button>" : "") +
        '<button class="dbl-knapp bla" data-dact="start">Välj ett annat tal</button>' +
        "</div></div>";
      // Visa hela kedjan (kedjaHTML visar bara fram till S.i)
      sag(perfekt ? "Hela vägen utan fel! Bra jobbat!" : "Du dubblade hela vägen! Bra jobbat!");
    }

    /* ---------- Händelser ---------- */
    function klick(e) {
      var b = e.target.closest("[data-dk],[data-dact],[data-dstart],[data-dniva]");
      if (!b || !el.contains(b)) return;
      var d = b.dataset;
      if (d.dk) { tryck(d.dk); return; }
      if (d.dstart) { starta(Number(d.dstart)); return; }
      if (d.dniva) { S.niva = Number(d.dniva); try { localStorage.setItem(NYCKEL + "-niva", String(S.niva)); } catch (x) {} visaStart(); return; }
      var a = d.dact;
      if (a === "start") { try { speechSynthesis.cancel(); } catch (x) {} visaStart(); }
      else if (a === "igen") starta(S.start);
      else if (a === "tillbaka" && opts.tillbaka) { avmontera(); opts.tillbaka.gor(); }
      else if (a === "ljud") {
        S.ljud = !S.ljud;
        try { localStorage.setItem(NYCKEL + "-ljud", S.ljud ? "1" : "0"); } catch (x) {}
        if (!S.ljud) { try { speechSynthesis.cancel(); } catch (x) {} }
        b.textContent = S.ljud ? "🔊" : "🔇";
        if (S.ljud && S.vy === "spel") sag("Vad är dubbelt av " + fran() + "?");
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
    function storlek() { clearTimeout(rz); rz = setTimeout(function () { if (S.vy === "spel" && !S.last) { var k = el.querySelector(".dbl-kedja"); if (k) k.outerHTML = kedjaHTML(false); } }, 150); }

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
