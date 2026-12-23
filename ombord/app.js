import { NIVAER, SLINGA, BREDD, LANGD, Spel, nyBana, tips, fri, krock, ruta } from './motor.js';
import { Varld, bana as slinga } from './varld.js';
import { installningar } from '../pussel/inst.js';
const $ = i => document.getElementById(i), PI = Math.PI;
const las = (n, d) => { try { return JSON.parse(localStorage.getItem('ombord.' + n)) ?? d; } catch { return d; } };
const skriv = (n, v) => { try { v === null ? localStorage.removeItem('ombord.' + n) : localStorage.setItem('ombord.' + n, JSON.stringify(v)); } catch { } };

let V; try { V = new Varld($('duk')); } catch (e) { console.error(e); $('start').innerHTML = '<h1>Alla ombord</h1><p>Spelet behöver 3D-grafik (WebGL), och den är avstängd i den här webbläsaren. Prova en annan webbläsare.</p>'; throw e; }
let S, angra = [], lage = 'demo', hjalp = 0, bilar = new Map(), rader = new Map(), ombord = [], rorelser = [], lamnar = [], takt = 2, ack = 0, fast = 0, visad = null, demoT = 0;
const stat = las('stat', {});
const I = installningar({ id: 'ombord', nivaer: NIVAER, poang: 'drag', drag: 'Visa ett meddelande när ett fordon gör många andra fria', klass: 'skylt', knapp: $('ljud'), spelar: () => lage === 'spel', medd: (t, ms) => medd(t, ms), andrad(k) { if (k === 'look') { V.morkt(I.opt.look === 'mork'); V.rita(0); } if (k === 'ljud') ljud('full'); mata(); hud(); } });
V.morkt(I.opt.look === 'mork'); $('installn').onclick = I.oppna;

// ---- Ljud, helt syntetiskt
let ac, brus;
function ljud(typ) {
  if (!I.opt.ljud || lage === 'demo') return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const t = ac.currentTime;
    const ton = (f, f2, d, v, form = 'sine', vid = 0) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = form; o.frequency.setValueAtTime(f, t + vid); o.frequency.exponentialRampToValueAtTime(f2, t + vid + d); g.gain.setValueAtTime(0.0001, t + vid); g.gain.exponentialRampToValueAtTime(v, t + vid + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + vid + d); o.connect(g).connect(ac.destination); o.start(t + vid); o.stop(t + vid + d + 0.02); };
    const sus = (f, f2, d, v) => { if (!brus) { brus = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = brus.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = brus; b.type = 'bandpass'; b.Q.value = 0.8; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + d * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b).connect(g).connect(ac.destination); s.start(t); s.stop(t + d); };
    if (typ === 'kor') { sus(260, 900, 0.55, 0.16); ton(70, 130, 0.45, 0.09, 'triangle'); }
    if (typ === 'duns') { ton(150, 60, 0.16, 0.25, 'triangle'); sus(500, 180, 0.12, 0.12); }
    if (typ === 'pa') { const f = 520 + Math.random() * 160; ton(f, f * 1.35, 0.07, 0.045); }
    if (typ === 'full') { ton(660, 660, 0.18, 0.09); ton(880, 880, 0.3, 0.09, 'sine', 0.11); }
    if (typ === 'vinst') [523, 659, 784, 1047].forEach((f, i) => ton(f, f, 0.42, 0.1, 'triangle', i * 0.12));
    if (typ === 'stopp') { ton(300, 220, 0.25, 0.1, 'triangle'); ton(220, 160, 0.4, 0.1, 'triangle', 0.2); }
  } catch { }
}

// ---- Lägga upp en bana på scenen
function mata() {
  if (!S) return; const h = lage !== 'demo', w = innerWidth, H = innerHeight, rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  let topp = (I.matt ? 5.5 : 3.75) * rem, bot = 4.25 * rem;
  if (!h) { topp = 0; bot = 0; if (w <= H) bot = Math.max(0, $('start').offsetHeight * 0.62); }
  V.mata(S.b, w, H, topp, bot) && stallAlla();
}
function stallAlla() {
  rorelser = rorelser.filter(r => { if (r.klart && r.typ !== 'studs') r.klart(); return false; }); for (const l of lamnar) V.bilar.remove(l); lamnar = [];
  for (const [id, g] of bilar) {
    const p = S.park.find(p => p.id === id);
    if (p) { V.stall(g, V.L.slot(p.plats), V.L.sz, -PI / 2); g.pil.visible = false; p.framme = true; } else { V.stall(g, V.L.cx + g.v.x, V.L.cz + g.v.z, g.v.a); g.pil.visible = true; }
  }
}
function visaBana(b, l) {
  S = new Spel(b, l); V.tomBilar(); bilar.clear(); rader.clear(); ombord = []; rorelser = []; lamnar = []; fast = 0; visad = null; V.ring.visible = false;
  for (const v of b.fordon) if (!S.borta[v.id] || S.park.some(p => p.id === v.id)) bilar.set(v.id, V.nyBil(v));
  V.nyckel = ''; mata(); hud();
}
function borja(id, b) {
  lage = 'laddar'; angra = []; hjalp = 0; $('start').hidden = $('slut').hidden = true; $('topp').hidden = $('botten').hidden = false;
  $('titel').children[0].textContent = NIVAER.find(n => n.id === id).namn; $('titel').children[1].textContent = 'Parkerar fordonen …';
  setTimeout(() => { lage = 'spel'; I.ny(); visaBana(b || nyBana(id, 1100)); spara(); }, 40);
  if (!stat.sett) medd('Tryck på ett fordon. Det kör åt pilens håll om vägen är fri.', 6000);
}
function fortsatt() { const s = las('spel'); lage = 'spel'; angra = s.angra; hjalp = s.hjalp; $('start').hidden = true; $('topp').hidden = $('botten').hidden = false; I.ny(s.s || 0, s.p || 0); visaBana(s.bana, s.lage); }
function spara() { if (lage === 'spel') skriv('spel', { v: 1, bana: S.b, lage: S.lage(), angra, hjalp, s: I.s, p: I.p }); }

function hud() {
  if (lage === 'demo') return; const n = NIVAER.find(n => n.id === S.b.niva), k = S.borta.filter(x => !x).length;
  $('titel').children[0].textContent = n.namn; $('titel').children[1].textContent = k ? `${k} fordon kvar` : 'Sista påstigning'; $('angra').disabled = !angra.length; $('tips').disabled = !k; I.hud();
}
let mt; function medd(t, ms = 2600) { $('medd').textContent = t; $('medd').classList.add('pa'); clearTimeout(mt); mt = setTimeout(() => $('medd').classList.remove('pa'), ms); }

// ---- Köra
const ror = (g, langd, fn, klart, typ) => { const r = { g, t: 0, langd, fn, klart, typ }; rorelser.push(r); return r; };
const mjukt = t => t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
function kor(v) {
  const g = bilar.get(v.id); if (rorelser.some(r => r.g === g)) return;
  V.ring.visible = false; visad = null;
  if (!fri(v, S.borta)) return krocka(v, g);
  if (S.ledig() < 0) { medd('Alla platser är upptagna. Vänta tills ett fordon är fullt.'); studsa(g); ljud('duns'); return; }
  if (lage === 'spel') { angra.push({ ...S.lage(), _p: I.p }); if (!stat.sett) { stat.sett = 1; skriv('stat', { ...las('stat', {}), sett: 1 }); $('medd').classList.remove('pa'); } }
  const oppna = () => S.b.fordon.filter(f => !S.borta[f.id] && fri(f, S.borta)).length, innan = oppna();
  const p = S.kor(v), vag = V.vagTill(v, p.plats); ljud('kor'); if (lage === 'spel' && oppna() - innan + 1 >= 3) I.bast(`Bästa draget! ${oppna() - innan + 1} fordon blev fria.`); hud(); spara();
  let d = 0, fart = 3, puff = 0;
  ror(g, 1e9, (t, dt) => {
    const kvar = vag.langd - d; if (kvar < 6 && kvar > 4 && lamnar.some(l => l.plats === p.plats)) fart = 0.01;
    fart = Math.min(fart + dt * 42, 21, 3 + kvar * 4.5); d += fart * dt; const [x, z, a] = vag.vid(d); V.stall(g, x, z, a);
    if ((puff += dt) > 0.05 && d < 5) { puff = 0; V.puff(x - Math.cos(a) * LANGD[v.k] / 2, z - Math.sin(a) * LANGD[v.k] / 2); }
    if (kvar < 2) g.pil.visible = false; return d >= vag.langd - 0.01;
  }, () => { V.stall(g, V.L.slot(p.plats), V.L.sz, -PI / 2); g.pil.visible = false; p.framme = true; });
}
function studsa(g) { const a = g.rotation.y; ror(g, 0.3, t => { g.rotation.y = a + Math.sin(t * PI * 4) * 0.07 * (1 - t); }, () => { g.rotation.y = a; }, 'studs'); }
function krocka(v, g) {
  I.miss();
  const hin = v.hinder.filter(i => !S.borta[i]).map(i => S.b.fordon[i]); let s = 0, traff = null;
  for (; s < 30 && !traff; s += 0.05) { const r = { ...ruta(v), x: v.x + Math.cos(v.a) * s, z: v.z + Math.sin(v.a) * s }; traff = hin.find(h => krock(r, ruta(h))); }
  s = Math.max(0.06, s - 0.1); const x = V.L.cx + v.x, z = V.L.cz + v.z; let slag = 0;
  ror(g, 0.3 + s * 0.09, t => {
    if (t >= 0.45 && !slag) { slag = 1; ljud('duns'); const h = traff && bilar.get(traff.id); if (h && !rorelser.some(r => r.g === h)) studsa(h); }
    const d = s * (t < 0.45 ? (t / 0.45) ** 2 : 1 - mjukt((t - 0.45) / 0.55)); V.stall(g, x + Math.cos(v.a) * d, z + Math.sin(v.a) * d, v.a);
  }, () => V.stall(g, x, z, v.a), 'studs');
}
function aka(p) { // fullt: backa ut och åk iväg
  const g = bilar.get(p.id); bilar.delete(p.id); g.plats = p.plats; lamnar.push(g); const { ba, fram } = V.vagUt(p.plats);
  ror(g, 0.5, () => { }, () => {
    ljud('full'); if (lage === 'spel') I.traff(20, V.skarm(g.position.x, 1, g.position.z)); ror(g, 0.55, t => { const [x, z, a] = ba.vid(ba.langd * mjukt(t)); V.stall(g, x, z, a + PI); }, () => {
      g.plats = -1; let d = 0, f = 2; ror(g, 1e9, (t, dt) => { f = Math.min(f + dt * 30, 22); d += f * dt; const [x, z, a] = fram.vid(d); V.stall(g, x, z, a); return d >= fram.langd - 0.01; }, () => { V.bilar.remove(g); lamnar = lamnar.filter(l => l !== g); });
    });
  });
}

// ---- Tryck
$('duk').addEventListener('pointerdown', e => {
  if (lage !== 'spel' || I.stilla) return; let bast = null, bd = 1e9;
  for (const [id, g] of bilar) {
    if (S.borta[id]) continue; const [mx, mz] = V.mark(e.clientX, e.clientY, g.hojd * 0.6), v = g.v, dx = mx - V.L.cx - v.x, dz = mz - V.L.cz - v.z, c = Math.cos(v.a), s = Math.sin(v.a);
    const u = Math.max(0, Math.abs(dx * c + dz * s) - LANGD[v.k] / 2), w = Math.max(0, Math.abs(-dx * s + dz * c) - BREDD / 2), d = Math.hypot(u, w) + Math.hypot(dx, dz) * 0.01;
    if (d < bd) { bd = d; bast = v; }
  }
  if (bast && bd < 0.35) kor(bast);
});
function gorAngra() { if (!angra.length) return; const l = angra.pop(); hjalp++; $('slut').hidden = true; $('botten').hidden = false; lage = 'spel'; I.p = l._p || 0; I.miss(); visaBana(S.b, l); spara(); }
function gorOm() { const b = S.b; hjalp = 0; angra = []; $('slut').hidden = true; $('botten').hidden = false; lage = 'spel'; I.ny(); visaBana(b); spara(); }
$('angra').onclick = gorAngra; $('om').onclick = gorOm;
$('tips').onclick = () => { const v = tips(S.b, S.rakna()); hjalp++; I.miss(); if (v && !I.opt.smart && S.ledig() >= 0) return kor(v); if (!v) return medd('Hittar ingen väg vidare härifrån. Ångra ett steg och prova igen.', 4000); visad = v; medd(S.ledig() < 0 ? 'Vänta tills en plats blir ledig och kör sedan det markerade fordonet.' : 'Prova det markerade fordonet.'); };
$('hem').onclick = () => { spara(); tillStart(); };

function slut(titel, text, knappar) { $('sluttitel').textContent = titel; $('sluttext').textContent = text; $('slutknappar').replaceChildren(...knappar.map(([t, f], i) => { const b = document.createElement('button'); b.textContent = t; b.onclick = f; if (!i) b.className = 'forst'; return b; })); $('slut').hidden = false; $('botten').hidden = true; $('medd').classList.remove('pa'); $('slutknappar').firstChild.focus({ preventScroll: true }); }
function vinst() {
  lage = 'klar'; const n = S.b.niva, s = I.klart(n, !hjalp); skriv('spel', null); ljud('vinst');
  const namn = NIVAER.find(x => x.id === n).namn;
  slut('Alla är ombord!', `${hjalp ? '' : 'Utan tips och utan att ångra. '}Du har klarat ${s.klara} ${s.klara === 1 ? 'bana' : 'banor'} på ${namn}.${s.text}`, [['Ny bana', () => borja(n)], ['Byt nivå', tillStart]]);
}
function forlust() { lage = 'fast'; ljud('stopp'); slut('Fullt på hållplatsen', 'Ingen i slingan ska med något av fordonen som står inne.', [['Ångra senaste', gorAngra], ['Börja om banan', gorOm], ['Ny bana', () => borja(S.b.niva)]]); }

function tillStart() {
  lage = 'demo'; $('topp').hidden = $('botten').hidden = $('slut').hidden = true; $('medd').classList.remove('pa'); $('start').hidden = false;
  I.hud(); const s = las('spel'), stat = las('stat', {}), rad = (nr, t, info, f, k = '') => { const li = document.createElement('li'), b = document.createElement('button'); b.className = k; for (const x of [nr, t, info]) { const e = document.createElement('span'); e.textContent = x; b.append(e); } b.onclick = f; li.append(b); return li; };
  $('val').replaceChildren(...(s?.v === 1 ? [rad('▶', 'Fortsätt', NIVAER.find(n => n.id === s.bana.niva).namn, fortsatt, 'fort')] : []), ...NIVAER.map((n, i) => rad(i + 1, n.namn, stat[n.id]?.klara ? `${stat[n.id].klara} klarade` : '', () => borja(n.id))));
  visaBana(nyBana('latt', 60)); demoT = 1;
}

// ---- Bildslingan
const skyltar = Array.from({ length: 5 }, () => { const b = document.createElement('b'); b.hidden = true; $('skyltar').append(b); return b; });
function folk(dt, nu) {
  const l = [], f = ack, mj = 1 - Math.exp(-dt * 13); const satt = (rad, k) => { let r = rader.get(rad); if (!r) rader.set(rad, r = Array.from({ length: 4 }, () => ({ h: Math.random() * 5 | 0, f: Math.random() * 6, o: (Math.random() - 0.5) * 0.07 }))); r.sedd = nu; for (let j = 0; j < 4; j++) { const p = r[j], [x, z, a] = k(j, p.o); if (p.x === undefined) { p.x = x; p.z = z; } const dx = x - p.x, dz = z - p.z; p.x += dx * mj; p.z += dz * mj; p.a = a; const g = Math.min(1, Math.hypot(dx, dz) * 4); l.push({ x: p.x, z: p.z, y: Math.abs(Math.sin(nu * 9 + p.f)) * 0.07 * g, a, c: S.b.rader[rad], h: p.h, s: 1 }); } };
  for (let i = 0; i < SLINGA; i++) { const rad = S.slinga[i]; if (rad < 0) continue; const u = (S.plats(i) + f) / SLINGA; satt(rad, (j, o) => slinga(u + o / 14, (j - 1.5) * 0.335 + o)); }
  const n = [0, 0], mx = [V.koMax(0), V.koMax(1)];
  const bok = S.bokade(), rest = S.b.rader.length - S.qi;
  for (let i = 0; i < bok.length + rest && (n[0] <= mx[0] || n[1] <= mx[1]); i++) { const q = i < bok.length ? bok[i] : S.qi + i - bok.length, s = S.sida[q], k = n[s]++; if (k > mx[s]) continue; const [x, z, a] = V.koplats(s, k + 0.3); satt(q, (j, o) => [x - Math.sin(a) * (j - 1.5) * 0.335 + o, z + Math.cos(a) * (j - 1.5) * 0.335, a]); }
  for (const [k, r] of rader) if (r.sedd !== nu) rader.delete(k);
  ombord = ombord.filter(o => { o.t += dt * 2.3; if (o.t >= 1) { o.g.studs = 1; return false; } const t = Math.max(0, o.t), e = mjukt(t), x = o.x + (o.g.position.x + o.dx - o.x) * e, z = o.z + (o.g.position.z - 0.9 - o.z) * e; l.push({ x, z, y: Math.sin(t * PI) * 1.1 + e * 0.5, a: o.a, c: o.c, h: o.h, s: t > 0.75 ? 1 - (t - 0.75) * 2.8 : 1 }); return true; });
  V.ritaFolk(l);
}
let forr = 0, senastLjud = 0;
function steg(dt, nu) {
  if (I.stilla) return; I.tick(dt);
  if (lage !== 'klar') {
    takt += ((S.arbetar() ? 7.5 : 1.8) - takt) * Math.min(1, dt * 5); ack += dt * (lage === 'fast' ? 1.2 : takt);
    while (ack >= 1) {
      ack--; for (const h of S.tick()) {
        if (h.t === 'pa') { const g = bilar.get(h.p.id), r = rader.get(h.rad); (r || []).forEach((p, j) => ombord.push({ x: p.x, z: p.z, a: PI / 2, h: p.h, c: h.p.c, g, t: -j * 0.09, dx: (j - 1.5) * 0.12 })); rader.delete(h.rad); if (nu - senastLjud > 0.07) { senastLjud = nu; ljud('pa'); } }
        if (h.t === 'full') { aka(h.p); spara(); }
      }
    }
  }
  for (const r of rorelser.slice()) { r.t += dt / (r.langd > 1e8 ? 1 : r.langd); const k = r.fn(Math.min(1, r.t), dt); if (r.langd > 1e8 ? k : r.t >= 1) { rorelser.splice(rorelser.indexOf(r), 1); r.klart?.(); } }
  for (const g of V.bilar.children) { if (g.studs > 0) { g.studs = Math.max(0, g.studs - dt * 6); } const s = 1 + Math.sin((g.studs || 0) * PI) * 0.05; g.scale.set(1, s, 1); }
  folk(dt, nu);
  skyltar.forEach((el, i) => {
    const p = S.park.find(p => p.plats === i && p.framme), g = p && bilar.get(p.id); if (!g) { if (!el.hidden) el.hidden = true; return; }
    const [x, y] = V.skarm(g.position.x, g.hojd, g.position.z + 0.15), f = Math.max(11, V.px * 0.46); el.hidden = false; el.textContent = p.kvar * 4; el.style.fontSize = f + 'px'; el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
  });
  if (visad && bilar.has(visad.id) && !S.borta[visad.id]) { const g = bilar.get(visad.id), s = LANGD[visad.k] / 2 + 0.25 + Math.sin(nu * 5) * 0.08; V.ring.visible = true; V.ring.position.set(g.position.x, 0.12, g.position.z); V.ring.scale.set(s, 1, s); g.position.y = Math.abs(Math.sin(nu * 5)) * 0.16; } else { V.ring.visible = false; }
  for (const g of V.bilar.children) if (!visad || g.v.id !== visad.id) g.position.y = 0;
  if (lage === 'spel') {
    if (S.klar() && !lamnar.length) vinst(); else if (S.fast()) { if ((fast += dt) > 0.9) forlust(); } else fast = 0;
  }
  if (lage === 'demo' && (demoT -= dt) < 0) {
    demoT = 1.1; if (S.klar()) { if (!lamnar.length) visaBana(nyBana('latt', 40)); } else if (S.ledig() >= 0 && !rorelser.some(r => r.typ !== 'studs' && !lamnar.includes(r.g))) { const v = tips(S.b, S.rakna(), 25); if (v) kor(v); else if (!S.arbetar()) visaBana(nyBana('latt', 40)); }
  }
  V.rita(dt);
}
function bild(ms) { const nu = ms / 1000, dt = Math.min(0.05, nu - forr || 0.016); forr = nu; steg(dt, nu); if (!window.__stopp) requestAnimationFrame(bild); }
addEventListener('resize', mata); addEventListener('pagehide', spara); document.addEventListener('visibilitychange', () => document.hidden && spara());
tillStart(); document.fonts?.ready.then(mata);
window.__spel = { steg, get S() { return S; }, kor, borja, tips: () => tips(S.b, S.rakna()), V, I, vinst, get lage() { return lage; } };
requestAnimationFrame(bild);

// Spelbart utan internet efter första besöket
if ('serviceWorker' in navigator && location.pathname.startsWith('/ombord')) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { $('offline').hidden = false; }).catch(() => { });
