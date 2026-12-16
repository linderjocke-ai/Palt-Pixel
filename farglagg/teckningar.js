/* Teckningar till Räkna och färglägg.
   Varje teckning är en lista med delar i ritordning:
     { z: "id", f: "färg", s: 'tagg attribut' , g: "grupp" }   ett fält som ska färgläggas
     { x: '<svg-kod>', g: "grupp", fx: 1 }                       en dekoration (fx = syns först när bilden är klar)
   Delar i följd med samma g läggs i en grupp som får animationen i "grupper": [klass, transform-origin, fördröjning].
   viewBox är 0 0 600 560 och ramen ligger 4 enheter in. Fälten delas upp automatiskt i fler bitar när man väljer fler tal. */
(function () {
  const strålar = (cx, cy, r1, r2, n) => {
    let d = "";
    for (let i = 0; i < n; i++) {
      const v = (i / n) * Math.PI * 2;
      d += "M" + (cx + r1 * Math.cos(v)).toFixed(1) + " " + (cy + r1 * Math.sin(v)).toFixed(1) + " L" + (cx + r2 * Math.cos(v)).toFixed(1) + " " + (cy + r2 * Math.sin(v)).toFixed(1) + " ";
    }
    return d;
  };
  const stjärna = (cx, cy, R, r) => {
    const p = [];
    for (let i = 0; i < 10; i++) {
      const v = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r : R;
      p.push((cx + rr * Math.cos(v)).toFixed(1) + "," + (cy + rr * Math.sin(v)).toFixed(1));
    }
    return p.join(" ");
  };
  const solstrålar = (cx, cy, r) => ({ fx: 1, x: '<g class="a-snurra" style="transform-origin:' + cx + "px " + cy + 'px"><path d="' + strålar(cx, cy, r + 12, r + 34, 12) + '" fill="none" stroke="#E0A800" stroke-width="7" stroke-linecap="round"/></g>' });
  const moln = (x, y, s) => '<path class="a-moln" d="M' + x + " " + y + " a" + 20 * s + " " + 20 * s + " 0 0 1 " + 18 * s + " " + -30 * s + " a" + 28 * s + " " + 28 * s + " 0 0 1 " + 50 * s + " " + -6 * s + " a" + 22 * s + " " + 22 * s + " 0 0 1 " + 34 * s + " " + 22 * s + " a" + 16 * s + " " + 16 * s + " 0 0 1 " + -6 * s + " " + 14 * s + ' Z" fill="#FFFFFF" stroke="#2A2622" stroke-width="4" stroke-linejoin="round"/>';
  const fåglar = (y) => ({ fx: 1, x: '<g class="a-driva"><path d="M-80 ' + y + " q10 -10 20 0 q10 -10 20 0 M-40 " + (y + 26) + ' q8 -8 16 0 q8 -8 16 0" fill="none" stroke="#2A2622" stroke-width="4" stroke-linecap="round"/></g>' });
  const tindrande = (punkter) => ({ fx: 1, x: punkter.map((p, i) => '<polygon class="a-tindra" style="animation-delay:-' + (i * 0.37).toFixed(2) + 's" points="' + stjärna(p[0], p[1], p[2], p[2] * 0.45) + '" fill="#FFF6C9"/>').join("") });
  const rök = (x, y) => ({ fx: 1, x: [0, 1, 2].map((i) => '<circle class="a-puff" style="animation-delay:-' + i + 's" cx="' + x + '" cy="' + y + '" r="' + (11 + i * 2) + '" fill="#E4E1DA" stroke="#2A2622" stroke-width="3"/>').join("") });
  const hav = (y) => "M-60 " + y + " Q15 " + (y - 24) + " 90 " + y + " T240 " + y + " T390 " + y + " T540 " + y + " T690 " + y + " T840 " + y + " L840 560 L-60 560 Z";

  window.TECKNINGAR = [
    { id: "huset", namn: "Huset", items: [
      { z: "himmel", f: "ljusbla", s: 'rect x="4" y="4" width="592" height="400"' },
      fåglar(120),
      solstrålar(505, 92, 56),
      { z: "sol", f: "gul", s: 'circle cx="505" cy="92" r="56"', g: "sol" },
      { x: moln(140, 120, 1.2) },
      { z: "gras", f: "gron", s: 'path d="M4 400 Q150 372 300 392 T596 384 L596 556 L4 556 Z"' },
      { z: "skorsten", f: "rod", s: 'rect x="396" y="165" width="46" height="80"' },
      rök(419, 150),
      { z: "vagg", f: "orange", s: 'rect x="232" y="262" width="240" height="180"' },
      { z: "tak", f: "rod", s: 'polygon points="208,268 352,148 496,268"' },
      { z: "dorr", f: "brun", s: 'rect x="322" y="344" width="62" height="98" rx="4"' },
      { x: '<circle cx="372" cy="396" r="4" fill="#2A2622"/>' },
      { z: "fonster1", f: "gul", s: 'rect x="248" y="288" width="62" height="52"' },
      { z: "fonster2", f: "gul", s: 'rect x="394" y="288" width="62" height="52"' },
      { z: "stam", f: "brun", s: 'rect x="86" y="300" width="50" height="124"' },
      { z: "krona", f: "gron", s: 'path d="M60 290 C20 285 22 225 62 220 C55 175 110 160 130 190 C160 160 205 190 190 230 C225 245 210 300 170 296 C150 320 85 320 60 290 Z"', g: "krona" }
    ], grupper: { sol: ["a-pulsera", "505px 92px"], krona: ["a-svaja", "111px 300px"] } },

    { id: "batten", namn: "Segelbåten", items: [
      { z: "himmel", f: "ljusbla", s: 'rect x="4" y="4" width="592" height="380"' },
      fåglar(150),
      solstrålar(100, 96, 58),
      { z: "sol", f: "gul", s: 'circle cx="100" cy="96" r="58"', g: "sol" },
      { z: "hav", f: "bla", s: 'path d="' + hav(380) + '"', g: "hav" },
      { z: "segel1", f: "rod", s: 'polygon points="290,96 290,372 150,372"', g: "bat" },
      { z: "segel2", f: "orange", s: 'polygon points="310,124 310,372 432,372"', g: "bat" },
      { z: "flagga", f: "rod", s: 'polygon points="304,40 384,66 304,92"', g: "bat" },
      { x: '<rect x="291" y="36" width="18" height="352" fill="#2A2622"/>', g: "bat" },
      { z: "skrov", f: "brun", s: 'path d="M130 388 L470 388 L415 468 L185 468 Z"', g: "bat" },
      { z: "fonster1", f: "gul", s: 'circle cx="230" cy="416" r="20"', g: "bat" },
      { z: "fonster2", f: "gul", s: 'circle cx="370" cy="416" r="20"', g: "bat" }
    ], grupper: { sol: ["a-pulsera", "100px 96px"], hav: ["a-vag", "0 0"], bat: ["a-gupp", "300px 440px"] } },

    { id: "fisken", namn: "Fisken", items: [
      { z: "hav", f: "bla", s: 'rect x="4" y="4" width="592" height="552"' },
      { z: "sand", f: "gul", s: 'path d="M4 470 Q150 445 300 465 T596 460 L596 556 L4 556 Z"' },
      { z: "tang1", f: "gron", s: 'path d="M60 482 C38 430 88 392 62 340 C44 300 88 266 70 226 L104 230 C118 270 76 300 98 340 C124 392 80 430 100 480 Z"', g: "tang1" },
      { z: "tang2", f: "gron", s: 'path d="M492 478 C474 440 520 414 500 372 L540 374 C556 418 512 442 534 474 Z"', g: "tang2" },
      { z: "bubbla1", f: "ljusbla", s: 'circle cx="150" cy="130" r="26"', g: "bubblor" },
      { z: "bubbla2", f: "ljusbla", s: 'circle cx="110" cy="68" r="24"', g: "bubblor" },
      { z: "bubbla3", f: "ljusbla", s: 'circle cx="170" cy="30" r="20"', g: "bubblor" },
      { z: "fena", f: "rod", s: 'path d="M222 186 Q288 92 368 182 Z"', g: "fisk" },
      { z: "stjart", f: "rod", s: 'polygon points="420,262 528,170 528,354"', g: "fisk" },
      { z: "kropp", f: "orange", s: 'ellipse cx="290" cy="262" rx="150" ry="92"', g: "fisk" },
      { x: '<circle cx="200" cy="236" r="17" fill="#FFFFFF" stroke="#2A2622" stroke-width="4"/><circle cx="196" cy="236" r="7" fill="#2A2622"/><path d="M146 278 Q160 290 176 282" fill="none" stroke="#2A2622" stroke-width="4" stroke-linecap="round"/>', g: "fisk" }
    ], grupper: { tang1: ["a-svaja", "82px 480px"], tang2: ["a-svaja", "514px 476px", "-1.3s"], bubblor: ["a-bubbla", "0 0"], fisk: ["a-simma", "300px 262px"] } },

    { id: "fjarilen", namn: "Fjärilen", items: [
      { z: "himmel", f: "ljusbla", s: 'rect x="4" y="4" width="592" height="552"' },
      fåglar(90),
      { z: "gras", f: "gron", s: 'path d="M4 470 Q300 436 596 470 L596 556 L4 556 Z"' },
      { z: "vinge1", f: "lila", s: 'path d="M290 220 C200 70 50 96 84 202 C104 262 220 262 290 250 Z"', g: "vv" },
      { z: "vinge3", f: "rosa", s: 'path d="M290 266 C200 270 112 330 152 392 C192 446 270 384 292 302 Z"', g: "vv" },
      { z: "prick1", f: "gul", s: 'circle cx="152" cy="168" r="32"', g: "vv" },
      { z: "vinge2", f: "lila", s: 'path d="M310 220 C400 70 550 96 516 202 C496 262 380 262 310 250 Z"', g: "vh" },
      { z: "vinge4", f: "rosa", s: 'path d="M310 266 C400 270 488 330 448 392 C408 446 330 384 308 302 Z"', g: "vh" },
      { z: "prick2", f: "gul", s: 'circle cx="448" cy="168" r="32"', g: "vh" },
      { z: "kropp", f: "brun", s: 'ellipse cx="300" cy="262" rx="28" ry="112"' },
      { x: '<path d="M292 154 Q270 110 246 96 M308 154 Q330 110 354 96" fill="none" stroke="#2A2622" stroke-width="5" stroke-linecap="round"/><circle cx="244" cy="94" r="8" fill="#2A2622"/><circle cx="356" cy="94" r="8" fill="#2A2622"/>' }
    ], grupper: { vv: ["a-flaxa", "300px 262px"], vh: ["a-flaxa", "300px 262px"] } },

    { id: "raketen", namn: "Raketen", items: [
      { z: "rymd", f: "bla", s: 'rect x="4" y="4" width="592" height="552"' },
      tindrande([[60, 60, 9], [200, 40, 7], [400, 60, 8], [560, 250, 9], [60, 250, 7], [380, 300, 6], [140, 520, 8], [560, 40, 6]]),
      { z: "stjarna1", f: "gul", s: 'polygon points="' + stjärna(110, 110, 38, 17) + '"', g: "stjarnor" },
      { z: "stjarna2", f: "gul", s: 'polygon points="' + stjärna(490, 140, 40, 18) + '"', g: "stjarnor" },
      { z: "stjarna3", f: "gul", s: 'polygon points="' + stjärna(90, 410, 36, 16) + '"', g: "stjarnor" },
      { z: "planet", f: "gron", s: 'circle cx="470" cy="440" r="96"', g: "planet" },
      { x: '<circle cx="440" cy="410" r="16" fill="none" stroke="#2A2622" stroke-width="4"/><circle cx="500" cy="470" r="22" fill="none" stroke="#2A2622" stroke-width="4"/><circle cx="455" cy="490" r="9" fill="none" stroke="#2A2622" stroke-width="4"/>', g: "planet" },
      { z: "flamma", f: "gul", s: 'path d="M226 326 Q270 476 314 326 Z"', g: "raket" },
      { x: '<path class="a-flimmer" style="transform-origin:270px 330px" d="M246 330 Q270 420 294 330 Z" fill="#F28C28"/>', fx: 1, g: "raket" },
      { z: "fena1", f: "orange", s: 'path d="M222 240 L156 366 L216 332 Z"', g: "raket" },
      { z: "fena2", f: "orange", s: 'path d="M318 240 L384 366 L324 332 Z"', g: "raket" },
      { z: "kropp", f: "rod", s: 'path d="M270 66 C322 108 334 200 326 332 L214 332 C206 200 218 108 270 66 Z"', g: "raket" },
      { z: "fonster", f: "ljusbla", s: 'circle cx="270" cy="186" r="36"', g: "raket" }
    ], grupper: { stjarnor: ["a-pulsa", "0 0"], planet: ["a-snurra-lang", "470px 440px"], raket: ["a-raket", "270px 300px"] } },

    { id: "bilen", namn: "Bilen", items: [
      { z: "himmel", f: "ljusbla", s: 'rect x="4" y="4" width="592" height="320"' },
      solstrålar(95, 90, 48),
      { z: "sol", f: "gul", s: 'circle cx="95" cy="90" r="48"', g: "sol" },
      { x: moln(330, 110, 1.3) },
      { z: "gras", f: "gron", s: 'rect x="4" y="320" width="592" height="100"' },
      { z: "vag", f: "gra", s: 'rect x="4" y="420" width="592" height="136"' },
      { x: '<g class="a-vagstreck">' + Array.from({ length: 9 }, (_, i) => '<rect x="' + (-100 + i * 120) + '" y="482" width="60" height="10" rx="3" fill="#FFFFFF"/>').join("") + "</g>" },
      { z: "kaross", f: "rod", s: 'path d="M110 398 L110 335 Q112 312 140 306 L222 298 L272 236 Q282 224 302 224 L402 224 Q422 224 434 240 L480 298 L506 304 Q528 310 528 336 L528 398 Z"', g: "bil" },
      { z: "fonster1", f: "ljusbla", s: 'path d="M236 298 L284 246 L344 246 L344 298 Z"', g: "bil" },
      { z: "fonster2", f: "ljusbla", s: 'path d="M360 298 L360 246 L408 246 Q418 246 424 254 L460 298 Z"', g: "bil" },
      { x: '<path d="M352 300 L352 392" stroke="#2A2622" stroke-width="4"/><rect x="368" y="318" width="22" height="7" rx="3" fill="#2A2622"/><circle cx="512" cy="330" r="8" fill="#FFE58A" stroke="#2A2622" stroke-width="3"/>', g: "bil" },
      { z: "hjul1", f: "svart", s: 'circle cx="200" cy="400" r="44"', g: "hjul1" },
      { x: '<circle cx="200" cy="400" r="14" fill="#CFCFCF" stroke="#2A2622" stroke-width="4"/><path d="M200 386 L200 360 M200 414 L200 440 M186 400 L160 400 M214 400 L240 400" stroke="#CFCFCF" stroke-width="4"/>', g: "hjul1" },
      { z: "hjul2", f: "svart", s: 'circle cx="440" cy="400" r="44"', g: "hjul2" },
      { x: '<circle cx="440" cy="400" r="14" fill="#CFCFCF" stroke="#2A2622" stroke-width="4"/><path d="M440 386 L440 360 M440 414 L440 440 M426 400 L400 400 M454 400 L480 400" stroke="#CFCFCF" stroke-width="4"/>', g: "hjul2" }
    ], grupper: { sol: ["a-pulsera", "95px 90px"], bil: ["a-studs", "320px 400px"], hjul1: ["a-snurra-snabb", "200px 400px"], hjul2: ["a-snurra-snabb", "440px 400px"] } },

    { id: "ballongen", namn: "Luftballongen", items: [
      { z: "himmel", f: "ljusbla", s: 'rect x="4" y="4" width="592" height="552"' },
      solstrålar(510, 90, 46),
      { z: "sol", f: "gul", s: 'circle cx="510" cy="90" r="46"', g: "sol" },
      { x: moln(40, 300, 1.1) },
      { x: moln(440, 260, 1) },
      fåglar(200),
      { z: "kulle", f: "gron", s: 'path d="M4 470 Q150 400 300 460 T596 440 L596 556 L4 556 Z"' },
      { x: '<path d="M274 332 L272 362 M326 332 L328 362" stroke="#2A2622" stroke-width="4"/>', g: "ballong" },
      { z: "korg", f: "brun", s: 'rect x="266" y="362" width="68" height="46" rx="6"', g: "ballong" },
      { z: "vanster", f: "rod", s: 'path d="M300 60 C200 60 160 140 170 200 C180 260 250 300 272 332 L300 332 Z"', g: "ballong" },
      { z: "hoger", f: "orange", s: 'path d="M300 60 C400 60 440 140 430 200 C420 260 350 300 328 332 L300 332 Z"', g: "ballong" },
      { z: "mitt", f: "gul", s: 'path d="M300 60 C342 84 352 200 328 332 L272 332 C248 200 258 84 300 60 Z"', g: "ballong" }
    ], grupper: { sol: ["a-pulsera", "510px 90px"], ballong: ["a-ballong", "300px 300px"] } },

    { id: "ugglan", namn: "Ugglan", items: [
      { z: "himmel", f: "bla", s: 'rect x="4" y="4" width="592" height="552"' },
      tindrande([[70, 70, 9], [190, 40, 7], [360, 50, 8], [70, 300, 8], [560, 260, 7], [150, 180, 6]]),
      { fx: 1, x: '<circle class="a-pulsa" cx="480" cy="100" r="80" fill="#F7C531" opacity=".35"/>' },
      { z: "mane", f: "gul", s: 'circle cx="480" cy="100" r="56"' },
      { z: "ora1", f: "brun", s: 'polygon points="206,214 214,120 262,178"', g: "uggla" },
      { z: "ora2", f: "brun", s: 'polygon points="394,214 386,120 338,178"', g: "uggla" },
      { z: "kropp", f: "brun", s: 'ellipse cx="300" cy="300" rx="122" ry="142"', g: "uggla" },
      { z: "mage", f: "orange", s: 'ellipse cx="300" cy="354" rx="72" ry="80"', g: "uggla" },
      { z: "oga1", f: "gul", s: 'circle cx="254" cy="246" r="40"', g: "uggla" },
      { z: "oga2", f: "gul", s: 'circle cx="346" cy="246" r="40"', g: "uggla" },
      { x: '<polygon points="288,284 312,284 300,308" fill="#F28C28" stroke="#2A2622" stroke-width="4" stroke-linejoin="round"/>', g: "uggla" },
      { fx: 1, x: '<g class="a-blink" style="transform-origin:300px 248px"><circle cx="254" cy="248" r="15" fill="#2A2622"/><circle cx="346" cy="248" r="15" fill="#2A2622"/></g>', g: "uggla" },
      { z: "gren", f: "brun", s: 'path d="M4 432 L596 398 L596 440 L4 474 Z"' },
      { x: '<path d="M262 430 l-8 16 M276 429 l0 18 M290 428 l8 16 M310 427 l-8 16 M324 426 l0 18 M338 425 l8 16" stroke="#F28C28" stroke-width="6" stroke-linecap="round"/>' },
      { z: "lov1", f: "gron", s: 'path d="M470 404 C490 344 560 332 592 356 C562 392 520 412 470 404 Z"' },
      { z: "lov2", f: "gron", s: 'path d="M70 454 C40 404 74 362 126 372 C130 414 108 448 70 454 Z"' }
    ], grupper: { uggla: ["a-svaja", "300px 440px"] } },

    { id: "valen", namn: "Valen", items: [
      { z: "himmel", f: "ljusbla", s: 'rect x="4" y="4" width="592" height="300"' },
      solstrålar(120, 90, 50),
      { z: "sol", f: "gul", s: 'circle cx="120" cy="90" r="50"', g: "sol" },
      { x: moln(380, 110, 1.2) },
      fåglar(180),
      { z: "hav", f: "bla", s: 'path d="' + hav(300) + '"', g: "hav" },
      { z: "fiskstjart", f: "orange", s: 'polygon points="174,256 206,222 214,266"', g: "fisk" },
      { z: "fisk", f: "orange", s: 'ellipse cx="140" cy="272" rx="44" ry="22" transform="rotate(-25 140 272)"', g: "fisk" },
      { x: '<circle cx="114" cy="276" r="4" fill="#2A2622"/>', g: "fisk" },
      { z: "fontan", f: "ljusbla", s: 'path d="M282 334 C272 292 252 270 228 242 C260 250 286 266 300 288 C314 266 340 250 372 242 C348 270 328 292 318 334 Z"', g: "fontan" },
      { z: "stjart", f: "gra", s: 'path d="M462 412 C500 400 520 362 542 338 C546 378 562 398 592 408 C562 420 522 432 470 444 Z"', g: "val" },
      { z: "val", f: "gra", s: 'path d="M170 420 C170 340 260 322 340 330 C420 338 472 380 472 420 C472 462 420 482 330 482 L260 482 C200 482 170 462 170 420 Z"', g: "val" },
      { x: '<circle cx="232" cy="398" r="8" fill="#2A2622"/><path d="M188 432 Q240 454 302 440" fill="none" stroke="#2A2622" stroke-width="4" stroke-linecap="round"/>', g: "val" }
    ], grupper: { sol: ["a-pulsera", "120px 90px"], hav: ["a-vag", "0 0"], fisk: ["a-hopp", "150px 300px"], fontan: ["a-fontan", "300px 336px"], val: ["a-gupp", "330px 420px"] } },

    { id: "norrsken", namn: "Norrskenet", items: [
      { z: "himmel", f: "bla", s: 'rect x="4" y="4" width="592" height="552"' },
      tindrande([[60, 50, 8], [250, 40, 6], [520, 40, 8], [160, 110, 6], [420, 120, 7], [560, 180, 6]]),
      { z: "norrsken1", f: "gron", s: 'path d="M4 150 C120 80 220 200 330 120 C430 50 520 150 596 90 L596 160 C520 214 430 116 330 186 C220 262 120 146 4 214 Z"', g: "n1" },
      { z: "norrsken2", f: "gron", s: 'path d="M4 250 C140 206 250 286 380 226 C470 184 540 236 596 214 L596 260 C540 278 470 228 380 270 C250 328 140 252 4 296 Z"', g: "n2" },
      { z: "berg1", f: "lila", s: 'polygon points="4,430 150,236 300,430"' },
      { z: "sno1", f: "ljusbla", s: 'polygon points="150,236 120,276 138,268 150,286 162,268 180,276"' },
      { z: "berg2", f: "lila", s: 'polygon points="200,430 380,190 560,430"' },
      { z: "sno2", f: "ljusbla", s: 'polygon points="380,190 342,240 364,232 380,252 396,232 418,240"' },
      { z: "berg3", f: "lila", s: 'polygon points="450,430 560,286 670,430"' },
      { z: "mark", f: "ljusbla", s: 'path d="M4 412 Q300 384 596 412 L596 556 L4 556 Z"' },
      { x: '<rect x="440" y="352" width="18" height="44" fill="#8B5A2B" stroke="#2A2622" stroke-width="4"/>' },
      rök(449, 336),
      { z: "vagg", f: "rod", s: 'rect x="360" y="402" width="112" height="82"' },
      { z: "tak", f: "ljusbla", s: 'polygon points="344,408 416,350 488,408"' },
      { z: "fonster", f: "gul", s: 'rect x="378" y="424" width="34" height="30"' },
      { x: '<rect x="428" y="440" width="28" height="44" fill="#7A2E22" stroke="#2A2622" stroke-width="4"/>' }
    ], grupper: { n1: ["a-norrsken", "300px 150px"], n2: ["a-norrsken", "300px 250px", "-2.5s"] } },

    { id: "glassen", namn: "Glassen", items: [
      { z: "bakgrund", f: "rosa", s: 'rect x="4" y="4" width="592" height="552"' },
      tindrande([[90, 100, 14], [500, 90, 12], [120, 420, 12], [480, 430, 14], [70, 260, 9], [530, 250, 9]]),
      { z: "strut", f: "orange", s: 'polygon points="228,296 372,296 300,505"', g: "glass" },
      { z: "kula1", f: "gul", s: 'circle cx="252" cy="282" r="62"', g: "glass" },
      { z: "kula2", f: "brun", s: 'circle cx="348" cy="282" r="62"', g: "glass" },
      { z: "kula3", f: "gron", s: 'circle cx="300" cy="196" r="66"', g: "glass" },
      { x: '<path d="M300 94 Q312 70 334 58" fill="none" stroke="#2A2622" stroke-width="5" stroke-linecap="round"/>', g: "glass" },
      { z: "korsbar", f: "rod", s: 'circle cx="300" cy="116" r="24"', g: "glass" }
    ], grupper: { glass: ["a-svaja", "300px 505px"] } },

    { id: "flugsvampen", namn: "Flugsvampen", karta: ["BBBBBBBB", "BBRRRRBB", "BRYRRYRB", "RRRRYRRR", "BBBSSBBB", "BBBSSBBB", "GGGSSGGG", "GGGGGGGG"],
      farger: { B: "ljusbla", R: "rod", Y: "gul", S: "brun", G: "gron" } },
    { id: "julgranen", namn: "Julgranen", karta: ["BBBYYBBB", "BBBTTBBB", "BBTTRTBB", "BBTRTTBB", "BTTTTRTB", "BTRTTTTB", "TTTTRTTT", "BBBPPBBB", "BBBPPBBB"],
      farger: { B: "bla", Y: "gul", T: "gron", R: "rod", P: "brun" } },
    { id: "regnbagen", namn: "Regnbågen", karta: ["BBRRRRRBB", "BROOOOORB", "ROYYYYYOR", "ROYGGGYOR", "ROYGBGYOR", "ROYGBGYOR", "ROYGBGYOR"],
      farger: { B: "ljusbla", R: "rod", O: "orange", Y: "gul", G: "gron" } },
    { id: "hjartat", namn: "Hjärtat", karta: ["PPPPPPPP", "PRRPPRRP", "RORRRRRR", "RORRRRRR", "PRRRRRRP", "PPRRRRPP", "PPPRRPPP", "PPPPPPPP"],
      farger: { P: "rosa", R: "rod", O: "orange" } }
  ];
})();
