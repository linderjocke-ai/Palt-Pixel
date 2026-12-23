/* Sudoku på paltpixel.se. Motorn (lösa, skapa, förklara) ligger i motor.js.
   Allt sparas i localStorage under "sudoku." och följer med kontot via /assets/js/konto.js. */
{
const NIVA = { barn4: 'Barn 4 × 4', barn6: 'Barn 6 × 6', extra: 'Extra lätt', latt: 'Lätt', medel: 'Medel' };
const GRUNDPOANG = { barn4: 10, barn6: 15, extra: 20, latt: 30, medel: 50 };
const MAXFEL = 3;
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const mem = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('sudoku.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('sudoku.' + k, JSON.stringify(v)); } catch {} },
};

/* ---------- Inställningar ---------- */
const RADER = [
  [['ljud', 'Ljud', '', true], ['klarAnim', 'Animation när en siffra är klar', '', true], ['autolas', 'Automatiskt skärmlås', 'Avstängt: skärmen släcks inte medan du spelar', false], ['tid', 'Tidtagning', '', true]],
  [['poang', 'Poäng', '', true], ['poangAnim', 'Animerade poäng', 'Visa poängen för varje drag', true], ['statMed', 'Statistikmeddelande', 'Visa hur det gick jämfört med dina tidigare spel', true]],
  [['smart', 'Smarta ledtrådar', 'Ledtråden förklarar hur du kan tänka. Avstängt: siffran fylls i direkt', true], ['forst', 'Siffra först', 'Håll in en siffra för att låsa den och tryck sedan på flera rutor', false]],
  [['grans', 'Felgräns', `Spelet är slut efter ${MAXFEL} fel`, false], ['auto', 'Kontrollera fel automatiskt', 'Markera siffror som inte stämmer med lösningen. Alltid på när felgränsen är på', false], ['live', 'Visa rätt och fel direkt', 'Färga en rad, kolumn eller zon när den är full', false], ['dubbel', 'Markera dubbletter', 'Markera siffror som upprepas i en rad, kolumn eller zon', false]],
  [['omrade', 'Markera områden', 'Markera raden, kolumnen och zonen för vald ruta', true], ['samma', 'Markera samma siffra', 'Välj en ruta med en siffra så markeras alla likadana', true], ['dolj', 'Dölj använda siffror', 'Dölj siffror som är färdigplacerade', true], ['rensa', 'Ta bort anteckningar automatiskt', 'Ta bort en siffra ur anteckningarna när den placeras', true]],
  [['kombo', 'Markera kombinationer', 'Visa en effekt när du fyller en rad, kolumn eller zon', true], ['drag', 'Bästa drag', 'Visa ett meddelande efter ett riktigt bra drag', true]],
];
const opt = { look: 'sepia' };
for (const [k, , , std] of RADER.flat()) opt[k] = std;
Object.assign(opt, mem.get('val', {}));
if (!['sepia', 'ljus', 'mork'].includes(opt.look)) opt.look = 'sepia';
const autoPa = () => opt.auto || opt.grans;

/* ---------- Tillstånd ----------
   S = pågående spel: l nivå, g start, v siffror, m anteckningar, p poäng per ruta, s sekunder, h ledtrådar, f fel, t starttid, r rört */
const giltig = s => s && NIVA[s.l] && typeof s.g === 'string' && s.g.length === TARGET[s.l][0] ** 2 && /^\d+$/.test(s.g) && typeof s.v === 'string' && /^\d+$/.test(s.v) && s.v.length === s.g.length && [s.m, s.p].every(a => Array.isArray(a) && a.length === s.g.length);
let S = mem.get('spel', null); if (!giltig(S)) S = null;
let historik = mem.get('historik', []); if (!Array.isArray(historik)) historik = [];
let n, G, start, sol, val, notes, sel = -1, undo = [], noteMode = false, wrong = new Set(), hintNow = null, paused = false, las = 0, senast = 0, takt = [], cells = [], vy = 'start', forra = 'start';

function ladda() {
  n = Math.sqrt(S.g.length); G = geo(n); start = [...S.g].map(Number); sol = solve(start, n)[0];
  val = [...S.v].map((c, i) => start[i] || Math.min(n, +c)); notes = S.m;
  sel = -1; undo = []; noteMode = false; wrong = new Set(); hintNow = null; paused = false; las = 0; senast = Date.now(); takt = [];
}
function spara() { if (S) { S.v = val.join(''); S.m = notes; } mem.set('spel', S); }
const logga = r => { historik.push({ l: S.l, t: S.t, e: Date.now(), r, s: S.s, p: summa(), f: S.f, h: S.h }); if (historik.length > 3000) historik.shift(); mem.set('historik', historik); };
const summa = () => S ? S.p.reduce((a, p, i) => a + (p && val[i] ? p : 0), 0) : 0;
function nyttSpel(l, g) {
  if (S?.r) logga('a');
  g = g || generate(l);
  S = { l, g, v: g, m: Array(g.length).fill(0), p: Array(g.length).fill(null), s: 0, h: 0, f: 0, t: Date.now(), r: 0 };
  ladda(); spara(); say(); build();
  if (vy === 'spel') draw(); else ga('spel');
}

/* ---------- Vyer ---------- */
const VYER = ['start', 'spel', 'installningar', 'statistik'];
function ga(till) { const h = till === 'start' ? '' : till; if (location.hash.slice(1) === h) visa(); else location.hash = h; }
function visa() {
  let v = location.hash.slice(1) || 'start';
  if (!VYER.includes(v) || (v === 'spel' && !S)) v = 'start';
  if (v !== vy && (vy === 'start' || vy === 'spel')) forra = vy;
  stoppaVag();
  if (vy === 'spel') { hintNow = null; spara(); }
  vy = v;
  for (const id of VYER) $(id).hidden = id !== v;
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  if (v === 'spel') { if (!cells.length) build(); senast = Date.now(); draw(); ratta(); }
  if (v === 'start') ritaStart();
  if (v === 'statistik') ritaStat();
  if (v === 'installningar') { $('restart').hidden = !S; $('restart').textContent = 'Börja om pusslet'; switches(); }
  vaken();
}
function ritaStart() {
  $('fortsatt').hidden = !S; $('nytt').className = 'big' + (S ? '' : ' go');
  if (S) $('fortsattText').textContent = (opt.tid ? fmt(S.s) + ' – ' : '') + NIVA[S.l];
  const g = S ? [...S.g] : [...'530070000600195000098000060800060003400803001700020006060000280000419005000080079'], v = S ? val : g, z = Math.sqrt(g.length), q = geo(z);
  const M = $('mini'); M.style.setProperty('--n', z); M.style.gridTemplate = `repeat(${z},minmax(0,1fr))/repeat(${z},minmax(0,1fr))`;
  M.replaceChildren(...g.map((c, i) => el('i', ((Math.floor(Math.floor(i / z) / q.h) + Math.floor(i % z / q.w)) % 2 ? 'alt ' : '') + (+c ? '' : 'o'), +v[i] || '')));
}

/* ---------- Brädet ---------- */
function build() {
  const B = $('board');
  B.style.setProperty('--n', n); $('bw').style.setProperty('--n', n); B.style.gridTemplate = `repeat(${n},minmax(0,1fr))/repeat(${n},minmax(0,1fr))`;
  cells = val.map((_, i) => { const b = el('button'); b.tabIndex = -1; b.onclick = () => { if (hintNow) endHint(); sel = i; if (las && !start[i]) put(las); else draw(); }; return b; });
  B.replaceChildren(...cells);
  const pad = $('pad'); pad.className = 'pad k' + n;
  pad.replaceChildren(...Array.from({ length: n }, (_, k) => {
    const b = el('button', '', k + 1); let t, hallen = false;
    b.onpointerdown = () => { hallen = false; if (opt.forst) t = setTimeout(() => { hallen = true; las = las === k + 1 ? 0 : k + 1; sel = -1; draw(); say(las ? `${las} är låst. Tryck på rutorna där den ska stå.` : ''); }, 400); };
    b.onpointerup = b.onpointerleave = b.onpointercancel = () => clearTimeout(t);
    b.oncontextmenu = e => e.preventDefault();
    b.onclick = () => { if (hallen) return void (hallen = false); if (las) { las = las === k + 1 ? 0 : k + 1; say(las ? `${las} är låst. Tryck på rutorna där den ska stå.` : ''); return draw(); } put(k + 1); };
    return b;
  }));
}
const dubbletter = () => { const d = new Set(); for (const u of G.units) for (const i of u) if (val[i] && u.some(j => j !== i && val[j] === val[i])) d.add(i); return d; };
function draw() {
  if (!S || vy !== 'spel') return;
  const err = new Set(wrong), seen = new Set(), okc = new Set(), badc = new Set(), dup = opt.dubbel ? dubbletter() : new Set();
  const siffra = las || (sel >= 0 ? val[sel] : 0);
  if (opt.omrade && sel >= 0) for (const j of G.peers[sel]) seen.add(j);
  if (opt.live) for (const u of G.units) if (u.every(i => val[i])) { const bra = u.every(i => val[i] === sol[i]); for (const i of u) (bra ? okc : badc).add(i); }
  if (autoPa()) val.forEach((v, i) => { if (v && v !== sol[i]) err.add(i); });
  cells.forEach((c, i) => {
    const k = [], r = Math.floor(i / n), q = i % n;
    if ((Math.floor(r / G.h) + Math.floor(q / G.w)) % 2) k.push('alt');
    if (start[i]) k.push('g');
    if (q === n - 1) k.push('er'); else if (q % G.w === G.w - 1) k.push('r');
    if (r === n - 1) k.push('eb'); else if (r % G.h === G.h - 1) k.push('b');
    if (hintNow) { if (hintNow.zone.has(i)) k.push('hz'); if (hintNow.by.has(i)) k.push('hb'); if (hintNow.i === i) k.push('hs'); }
    else {
      if (seen.has(i)) k.push('zone');
      if (opt.samma && siffra && val[i] === siffra) k.push('same');
      if (okc.has(i)) k.push('ok'); else if (badc.has(i)) k.push('bad');
      if (i === sel) k.push('sel');
      if (err.has(i)) k.push('err'); else if (dup.has(i)) k.push('dup');
    }
    c.className = k.join(' ');
    if (val[i] || !notes[i]) c.textContent = val[i] || '';
    else { const t = el('span', 'nt' + (n === 4 ? ' t2' : '')); for (let d = 1; d <= n; d++) t.append(el('i', '', notes[i] >> d & 1 ? d : '')); c.replaceChildren(t); }
    c.setAttribute('aria-label', `Rad ${r + 1}, kolumn ${q + 1}: ${val[i] || 'tom'}${err.has(i) ? ', fel' : ''}`);
  });
  [...$('pad').children].forEach((b, k) => { const slut = fardig(k + 1); b.className = (slut ? opt.dolj ? 'gone ' : 'full ' : '') + (las === k + 1 ? 'lock' : ''); });
  $('note').setAttribute('aria-pressed', noteMode);
  $('info').textContent = NIVA[S.l];
  $('fel').hidden = !opt.grans; $('fel').textContent = `Fel ${S.f}/${MAXFEL}`; $('fel').className = S.f ? 'varn' : '';
  $('poang').hidden = !opt.poang; $('poang').textContent = tal(summa()) + ' p';
  $('pause').hidden = !paused; $('board').style.visibility = paused ? 'hidden' : '';
  $('hp').hidden = !hintNow;
  switches(); clock();
}
const tal = x => Math.round(x).toLocaleString('sv-SE');
const fardig = d => val.filter(v => v === d).length === n && G.units.every(u => u.filter(j => val[j] === d).length === 1);
let sayT;
function say(text, stay) {
  clearTimeout(sayT); $('msg').textContent = text || '';
  if (text && !stay) sayT = setTimeout(() => say(), 3500);
}

/* ---------- Ljud och effekter ---------- */
let ljudK;
function ton(...toner) {
  if (!opt.ljud) return;
  try {
    ljudK ??= new (window.AudioContext || window.webkitAudioContext)(); if (ljudK.state === 'suspended') ljudK.resume();
    toner.forEach(([f, d = .12, typ = 'sine'], i) => {
      const t = ljudK.currentTime + i * .08, o = ljudK.createOscillator(), g = ljudK.createGain();
      o.type = typ; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g).connect(ljudK.destination); o.start(t); o.stop(t + d + .02);
    });
  } catch {}
}
const lugn = matchMedia('(prefers-reduced-motion:reduce)');
// Tryckvåg: varje ruta blir en egen bricka som hoppar upp i tur och ordning från rutan där siffran lades.
// Brickorna ligger i ett eget lager, så att brädet kan ritas om under tiden. Returnerar hur länge vågen håller på (ms).
function vag(rutor, fran, siffra) {
  const bw = $('bw').getBoundingClientRect(), av = i => Math.hypot(Math.floor(i / n) - Math.floor(fran / n), i % n - fran % n);
  const rad = [...rutor].sort((a, b) => av(a) - av(b) || a - b), steg = rad.length > 30 ? 0 : 22;
  const start = rad.map((i, k) => av(i) * 75 + k * steg), slut = Math.max(...start) + 620;
  rad.forEach((i, k) => {
    const c = cells[i].getBoundingClientRect(), e = el('span', 'bricka' + (siffra ? ' siffra' : ''), val[i]);
    Object.assign(e.style, { left: c.left - bw.left + 1 + 'px', top: c.top - bw.top + 1 + 'px', width: c.width - 2 + 'px', height: c.height - 2 + 'px', fontSize: c.height * .54 + 'px' });
    $('bw').append(e);
    const skugga = h => `0 ${c.height * h}px ${c.height * h * 1.3}px rgb(0 0 0 / .32)`, hopp = lugn.matches ? [{ opacity: 0 }, { opacity: 1 }] : [
      { opacity: 0, transform: 'translateY(0) scale(.9)', boxShadow: skugga(0), easing: 'cubic-bezier(.2,.8,.4,1)' },
      { opacity: 1, offset: .12, transform: 'translateY(-14%) scale(1.02)', boxShadow: skugga(.08), easing: 'cubic-bezier(.2,.8,.4,1)' },
      { opacity: 1, offset: .4, transform: 'translateY(-46%) scale(1.2)', boxShadow: skugga(.34), easing: 'cubic-bezier(.6,0,.8,.4)' },
      { opacity: 1, offset: .68, transform: 'translateY(0) scale(1.06,.92)', boxShadow: skugga(0), easing: 'ease-out' },
      { opacity: 1, offset: .84, transform: 'translateY(-9%) scale(1.02)', boxShadow: skugga(.06), easing: 'ease-in' },
      { opacity: 1, transform: 'translateY(0) scale(1)', boxShadow: skugga(0) }];
    e.animate(hopp, { duration: 600, delay: start[k], fill: 'forwards' });
    // Brickorna ligger kvar tills hela vågen gått fram och tonar sedan bort i samma ordning
    e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, delay: slut + start[k] * .35, fill: 'forwards' }).onfinish = () => e.remove();
  });
  return slut;
}
const stoppaVag = () => document.querySelectorAll('.bricka').forEach(e => e.remove());
function plus(i, p) {
  const c = cells[i].getBoundingClientRect(), b = $('bw').getBoundingClientRect(), e = el('span', 'plus', '+' + tal(p));
  e.style.left = Math.min(Math.max(c.left - b.left + c.width / 2, 24), b.width - 24) + 'px'; e.style.top = c.top - b.top + c.height * .2 + 'px'; $('bw').append(e);
  setTimeout(() => e.remove(), 900);
  if (!lugn.matches) e.animate([{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0', offset: .25 }, { opacity: 0, translate: '0 -26px' }], { duration: 900, easing: 'ease-out', fill: 'forwards' });
}

/* ---------- Spela ---------- */
function put(d, ledtrad) {
  if (!S || paused) return;
  if (hintNow) endHint();
  if (sel < 0) return say('Tryck på en tom ruta först.');
  if (start[sel]) return say('Den siffran hör till pusslet.');
  const i = sel;
  if (!d && !val[i] && !notes[i]) return;
  if (autoPa() && val[i] && val[i] === sol[i] && !ledtrad) return say('Den siffran är redan rätt.');
  const kandidater = !val[i] && d ? cands(val, i, G).length : 0;
  const logik = d && !noteMode && autoPa() && d === sol[i] && !G.units.some(u => u.includes(i) && u.filter(j => !val[j]).length === 1);
  undo.push([val.slice(), notes.slice()]); if (undo.length > 300) undo.shift();
  say(); wrong.delete(i); S.r = 1;
  const satt = d && !noteMode && val[i] !== d;
  if (noteMode && d) { val[i] = 0; notes[i] ^= 1 << d; ton([520, .05]); }
  else if (satt) { val[i] = d; notes[i] = 0; if (opt.rensa) for (const j of G.peers[i]) notes[j] &= ~(1 << d); }
  else { val[i] = 0; if (!d) notes[i] = 0; ton([300, .06]); }
  if (satt) efter(i, d, ledtrad, kandidater, logik);
  spara(); draw();
  if (S && satt) ratta();
}
function efter(i, d, ledtrad, kandidater, logik) {
  const nu = Date.now();
  if (autoPa() && d !== sol[i]) {
    S.f++; S.p[i] = 0; ton([196, .18, 'triangle'], [165, .25, 'triangle']);
    if (opt.grans && S.f >= MAXFEL) setTimeout(forlust, 350);
    return;
  }
  // En grupp räknas som klar när den är full utan dubbletter. Det avslöjar inget som spelaren inte redan ser.
  const klara = G.units.filter(u => u.includes(i) && new Set(u.map(j => val[j])).size === n && u.every(j => val[j]));
  const plats = val.flatMap((v, j) => v === d ? [j] : []), siffraKlar = fardig(d);
  if (S.p[i] === null) {
    const bas = GRUNDPOANG[S.l]; S.p[i] = ledtrad ? 0 : bas + Math.max(0, Math.round(bas - (nu - senast) / 1000)) + klara.length * bas;
    if (opt.poang && opt.poangAnim && S.p[i]) plus(i, S.p[i]);
  }
  takt = ledtrad ? [] : [...takt.filter(t => nu - t < 20000), nu]; senast = nu;
  const fullt = val.every(Boolean), visas = klara.filter(u => !(autoPa() || opt.live) || u.every(j => val[j] === sol[j]));
  // Är hela brädet fullt tar segervågen i klart() över
  if (!fullt && visas.length && opt.kombo) vag(new Set(visas.flat()), i);
  else if (!fullt && siffraKlar && opt.klarAnim) vag(plats, i, true);
  if (siffraKlar && las === d) las = 0;
  ton(...(klara.length || siffraKlar ? [[523], [659], [784, .22]] : [[587, .09]]));
  if (opt.drag && !ledtrad) {
    if (klara.length > 1) say(klara.length > 2 ? 'Mästerligt! Tre områden på en gång.' : 'Snyggt! Två områden på en gång.');
    else if (logik && kandidater >= 4) say('Skarpt sett! Den var svår att hitta.');
    else if (takt.length >= 5) { say('Vilket flyt! Fem siffror på 20 sekunder.'); takt = []; }
  }
}
// Rättar av sig självt så fort alla rutor är ifyllda
function ratta() {
  if (!S || !val.every(Boolean) || (opt.grans && S.f >= MAXFEL)) return;
  const fel = val.flatMap((v, i) => v !== sol[i] ? [i] : []);
  if (!fel.length) return klart();
  if (!autoPa()) for (const i of fel) if (!wrong.has(i)) { S.f++; S.p[i] = 0; }
  wrong = new Set(fel); ton([196, .18, 'triangle'], [165, .25, 'triangle']); spara(); draw();
  say(fel.length === 1 ? 'En siffra är fel. Den är röd.' : `${fel.length} siffror är fel. De är röda.`, true);
}
function ruta(rubrik, siffror, text, ett, gorEtt, tva, gorTva) {
  $('slutRubrik').textContent = rubrik; $('slutText').textContent = text;
  $('slutSiffror').replaceChildren(...siffror.map(([a, b]) => { const d = el('div'); d.append(el('dt', '', a), el('dd', '', b)); return d; }));
  $('slutEtt').textContent = ett; $('slutTva').textContent = tva;
  $('slutEtt').onclick = () => { $('slut').close(); gorEtt(); }; $('slutTva').onclick = () => { $('slut').close(); gorTva(); };
  $('slut').showModal();
}
function siffror() { const a = []; if (opt.tid) a.push(['Tid', fmt(S.s)]); if (opt.poang) a.push(['Poäng', tal(summa())]); if (S.h) a.push(['Ledtrådar', S.h]); return a; }
function klart() {
  const l = S.l, tid = S.s, forr = historik.filter(x => x.l === l && x.r === 'v'), bast = Math.min(...forr.filter(x => x.s).map(x => x.s)), sif = siffror();
  logga('v'); stoppaVag(); const vanta = vag(cells.keys(), sel < 0 ? (cells.length - 1) / 2 : sel); ton([523], [659], [784], [1047, .5]);
  let text = '';
  if (opt.statMed) {
    const alla = historik.filter(x => x.l === l), vunna = forr.length + 1;
    text = opt.tid && forr.length && tid < bast ? `Nytt rekord på ${NIVA[l]}! Förra bästa tiden var ${fmt(bast)}.` : vunna === 1 ? `Ditt första lösta pussel på ${NIVA[l]}.` : `Du har löst ${vunna} av ${alla.length} pussel på ${NIVA[l]}.`;
  }
  S = null; spara(); cells = cells.map(c => { const k = c; k.onclick = null; return k; });
  setTimeout(() => ruta('Rätt löst!', sif, text, 'Nytt spel', valjNiva, 'Till startskärmen', () => ga('start')), vanta + 250);
}
function forlust() {
  if (!S) return;
  const { l, g } = S, sif = siffror(); logga('f'); S = null; spara();
  ruta('Spelet är slut', sif, `Du har gjort ${MAXFEL} fel.`, 'Försök igen', () => nyttSpel(l, g), 'Nytt spel', valjNiva);
}
// Stängs rutan utan val (Esc eller bakåt) finns inget spel kvar: tillbaka till start
$('slut').addEventListener('close', () => setTimeout(() => { if (!S && vy === 'spel' && !document.querySelector('dialog[open]')) ga('start'); }));
function valjNiva() {
  $('nivaText').hidden = !S?.r; if (S?.r) $('nivaText').textContent = `Ditt pågående spel på ${NIVA[S.l]} avslutas.`;
  $('nivaer').replaceChildren(...Object.entries(NIVA).map(([k, t]) => { const b = el('button', 'big', t); b.onclick = () => { $('niva').close(); nyttSpel(k); }; return b; }));
  $('niva').showModal();
}
$('niva').addEventListener('close', () => setTimeout(() => { if (!S && vy === 'spel') ga('start'); }));

/* ---------- Ledtråd ---------- */
function endHint() { hintNow = null; draw(); }
function panel(h, x, no, yes, onYes) { $('ht').textContent = h; $('hx').textContent = x; $('hn').textContent = no; $('hy').textContent = yes; $('hy').onclick = onYes; draw(); $('hp').scrollTop = 0; }
const listing = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' och ' + a.at(-1);
function fyll(i, d) { hintNow = null; S.h++; const nm = noteMode; noteMode = false; sel = i; put(d, true); noteMode = nm; draw(); }
function hint() {
  if (!S || paused) return;
  say(); las = 0;
  if (!opt.smart) {
    let i = sel >= 0 && val[sel] !== sol[sel] ? sel : val.findIndex((v, j) => v && v !== sol[j]);
    if (i < 0) i = nextStep(val, n)?.i ?? -1;
    return i < 0 ? ratta() : fyll(i, sol[i]);
  }
  const bad = val.flatMap((v, i) => v && v !== sol[i] ? [i] : []);
  hintNow = { i: -1, zone: new Set(), by: new Set() };
  if (bad.length) return panel('Något är fel på brädet', 'Det behöver rättas innan en ledtråd hjälper dig vidare. Vill du se var?', 'Jag letar själv', 'Visa felet', () => { wrong = new Set(bad); hintNow = null; draw(); });
  const s = nextStep(val, n);
  if (!s) { hintNow = null; draw(); return ratta(); }
  const { i, d } = s, by = new Set();
  let h, x; const the = { zon: 'zonen', rad: 'raden', kolumn: 'kolumnen' }[s.kind];
  hintNow.i = i; sel = i;
  if (s.type === 'sista') { h = 'Bara en ruta är tom här'; x = `Alla andra siffror finns redan i ${the}. Det är ${d} som saknas.`; hintNow.zone = new Set(s.unit); }
  else if (s.type === 'dold') {
    h = `Var kan ${d} stå i den markerade ${the}?`;
    hintNow.zone = new Set(s.unit); const why = { rad: new Set(), kolumn: new Set(), zon: 0 };
    // Välj så få förklaringar som möjligt: den siffra som stänger flest rutor först.
    let rest = s.unit.filter(j => j !== i && !val[j]);
    const src = val.flatMap((v, j) => v === d ? [j] : []);
    while (rest.length) {
      let top = null;
      for (const j of src) for (const [k, u, m] of [['rad', G.rows[Math.floor(j / n)], Math.floor(j / n) + 1], ['kolumn', G.cols[j % n], j % n + 1], ['zon', G.boxes[G.boxOf(j)], 0]]) {
        const hit = rest.filter(c => u.includes(c)).length; if (hit && (!top || hit > top.hit)) top = { j, k, u, m, hit };
      }
      if (!top) break;
      by.add(top.j); if (top.k === 'zon') why.zon++; else why[top.k].add(top.m);
      rest = rest.filter(c => !top.u.includes(c));
    }
    const num = a => [...a].sort((a, b) => a - b), at = [...num(why.rad).map(k => 'rad ' + k), ...num(why.kolumn).map(k => 'kolumn ' + k)];
    if (why.zon) at.push(why.zon > 1 ? 'zonerna bredvid' : 'zonen bredvid');
    x = `${d} finns redan i ${listing(at)}. Då finns bara en ruta kvar för ${d}.`;
  } else { h = `Bara ${d} passar i rutan`; x = 'Alla andra siffror finns redan i samma rad, kolumn eller zon.'; hintNow.zone = new Set(G.peers[i]); }
  hintNow.by = by;
  panel(h, x, 'Jag fyller i själv', `Fyll i ${d}`, () => fyll(i, d));
}

/* ---------- Tid och skärmlås ---------- */
const fmt = s => [...(s >= 3600 ? [Math.floor(s / 3600)] : []), String(Math.floor(s / 60) % 60).padStart(2, '0'), String(s % 60).padStart(2, '0')].join(':');
function clock() { $('clock').hidden = !opt.tid; $('time').textContent = fmt(S.s); $('pp').setAttribute('d', paused ? 'M9 6.500v11l8-5.500z' : 'M9 7v10M15 7v10'); $('clock').setAttribute('aria-label', paused ? 'Fortsätt' : 'Pausa'); }
setInterval(() => { if (S && vy === 'spel' && opt.tid && !paused && !document.hidden && !document.querySelector('dialog[open]')) { S.s++; clock(); if (S.s % 15 === 0) spara(); } }, 1000);
const pause = v => { paused = v; senast = Date.now(); draw(); };
let lasning = null;
async function vaken() {
  const vill = vy === 'spel' && !opt.autolas && !document.hidden;
  try { if (vill && !lasning) { lasning = await navigator.wakeLock.request('screen'); lasning.addEventListener('release', () => lasning = null); } else if (!vill && lasning) await lasning.release(); } catch {}
}
document.addEventListener('visibilitychange', () => { if (document.hidden && S) spara(); vaken(); });
addEventListener('pagehide', () => { if (S) spara(); });

/* ---------- Inställningssidan ---------- */
$('rader').replaceChildren(...RADER.map(gr => {
  const d = el('div', 'grupp');
  for (const [k, namn, text] of gr) { const r = el('div', 'rad'), b = el('button', 'sw'); b.setAttribute('role', 'switch'); b.dataset.val = k; b.append(el('b', '', namn), el('i')); r.append(b); if (text) r.append(el('p', '', text)); d.append(r); }
  return d;
}));
function switches() {
  for (const b of document.querySelectorAll('.sw')) {
    const k = b.dataset.val, tvang = k === 'auto' && opt.grans, on = tvang || !!opt[k];
    b.setAttribute('aria-checked', on); b.disabled = tvang; const e = b.querySelector('em'); if (e) e.textContent = on ? 'PÅ' : 'AV';
  }
  for (const b of $('look').children) b.setAttribute('aria-pressed', b.dataset.v === opt.look);
  document.documentElement.dataset.look = opt.look;
  document.querySelector('meta[name=theme-color]').content = { sepia: '#F9F8F3', ljus: '#FFFFFF', mork: '#191A1C' }[opt.look];
}
for (const b of document.querySelectorAll('.sw')) b.onclick = () => {
  const k = b.dataset.val; opt[k] = !opt[k]; mem.set('val', opt);
  if (k === 'forst') las = 0; if (k === 'tid') paused = false; if (k === 'ljud') ton([587, .1]);
  switches(); draw(); vaken();
};
$('look').onclick = e => { const v = e.target.dataset.v; if (v) { opt.look = v; mem.set('val', opt); switches(); } };
$('restart').onclick = e => {
  if (e.target.textContent !== 'Ja, sudda allt och börja om') return void (e.target.textContent = 'Ja, sudda allt och börja om');
  nyttSpel(S.l, S.g);
};

/* ---------- Statistik ---------- */
let statN = 'latt', statT = 'allt';
const TIDER = { dag: 'I dag', vecka: 'Vecka', manad: 'Månad', ar: 'År', allt: 'Alltid' };
function franTid(t) {
  const d = new Date(); d.setHours(0, 0, 0, 0);
  if (t === 'allt') return 0;
  if (t === 'vecka') d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  if (t === 'manad') d.setDate(1);
  if (t === 'ar') d.setMonth(0, 1);
  return +d;
}
function ritaStat() {
  const flik = (o, val, satt) => Object.entries(o).map(([k, t]) => { const b = el('button', '', t); b.setAttribute('aria-pressed', k === val); b.onclick = () => { satt(k); ritaStat(); }; return b; });
  $('statNiva').replaceChildren(...flik(NIVA, statN, k => statN = k)); $('statTid').replaceChildren(...flik(TIDER, statT, k => statT = k));
  $('statNiva').querySelector('[aria-pressed=true]').scrollIntoView({ inline: 'center', block: 'nearest' });
  const fr = franTid(statT), a = historik.filter(x => x.l === statN && x.e >= fr), v = a.filter(x => x.r === 'v');
  const pagar = S && S.r && S.l === statN && S.t >= fr ? 1 : 0, tider = v.map(x => x.s).filter(Boolean), po = v.map(x => x.p), snitt = q => q.reduce((x, y) => x + y, 0) / q.length;
  let svit = 0, bast = 0; for (const x of a) { svit = x.r === 'v' ? svit + 1 : 0; bast = Math.max(bast, svit); }
  const nej = '–', bitar = [
    ['Spel', [['Startade spel', a.length + pagar || nej], ['Lösta spel', v.length || nej], ['Andel lösta', a.length ? Math.round(v.length / a.length * 100) + ' %' : nej], ['Lösta utan fel', v.filter(x => !x.f).length || nej]]],
    ['Tid', [['Bästa tid', tider.length ? fmt(Math.min(...tider)) : nej], ['Genomsnittlig tid', tider.length ? fmt(Math.round(snitt(tider))) : nej]]],
    ['Poäng', [['Högsta poäng', po.length ? tal(Math.max(...po)) : nej], ['Genomsnittlig poäng', po.length ? tal(snitt(po)) : nej]]],
    ['Sviter', [['Nuvarande svit', svit || nej], ['Längsta svit', bast || nej]]],
  ];
  $('statInnehall').replaceChildren(...bitar.flatMap(([h, r]) => { const dl = el('dl', 'stat'); for (const [t, x] of r) { const d = el('div'); d.append(el('dt', '', t), el('dd', '', x)); dl.append(d); } return [el('h3', '', h), dl]; }));
}

/* ---------- Knappar ---------- */
for (const b of document.querySelectorAll('[data-till]')) b.onclick = () => { const t = b.dataset.till; if (t === 'statistik') statN = S?.l || historik.at(-1)?.l || statN; ga(t === 'bakat' ? forra : t); };
$('fortsatt').onclick = () => ga('spel'); $('nytt').onclick = valjNiva; $('avbryt').onclick = () => $('niva').close();
$('niva').onclick = e => { if (e.target === $('niva')) $('niva').close(); };
$('undo').onclick = () => { if (!S || paused) return; const u = undo.pop(); if (!u) return say('Det finns inget att ångra.'); [val, notes] = u; wrong.clear(); say(); spara(); draw(); };
$('erase').onclick = () => put(0);
$('hint').onclick = hint; $('hn').onclick = endHint;
$('note').onclick = () => { noteMode = !noteMode; draw(); };
$('clock').onclick = () => pause(!paused); $('pause').onclick = () => pause(false);
addEventListener('hashchange', visa);
addEventListener('keydown', e => {
  if (vy !== 'spel' || !S || document.querySelector('dialog[open]')) return;
  const k = e.key;
  if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') { e.preventDefault(); return $('undo').click(); }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const mv = { ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 }[k];
  if (mv) { e.preventDefault(); hintNow = null; if (sel < 0) sel = 0; else { const t = sel + mv; if (t >= 0 && t < n * n && (Math.abs(mv) === n || Math.floor(t / n) === Math.floor(sel / n))) sel = t; } draw(); }
  else if (k >= '1' && k <= String(n)) put(+k);
  else if (k === 'Backspace' || k === 'Delete' || k === '0') { e.preventDefault(); put(0); }
  else if (k.toLowerCase() === 'a') $('note').click();
  else if (k.toLowerCase() === 'l') hint();
});

if (S) ladda();
switches(); visa();
}
