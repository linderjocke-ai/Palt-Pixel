// Gemensamt skal för pusselspelen: 3D-scen, nivåval, sparning, ångra, tips, ljud och slutrutor.
// Ett spel är ett objekt med: id, namn, ingress, farger, nivaer, lut, nyBana(nivåId) och skapa(v), se pilar.js.
import * as T from './three.module.min.js';
import { installningar } from './inst.js';
export { T };
const PI = Math.PI;
export const FARG = { r: '#d3322c', y: '#f7b915', b: '#1f63cf', g: '#2c9a50', p: '#7d48bd', k: '#f28bb4', t: '#35bfc6', o: '#ee7a22', s: '#2a333c', w: '#f6f3ea' };
export const slump = Math.random, heltal = n => Math.floor(slump() * n), val = a => a[heltal(a.length)];
export const blanda = a => { for (let i = a.length - 1; i > 0; i--) { const j = heltal(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };
export const ut = t => 1 - (1 - t) ** 3, inut = t => t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, studs = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const IK = { bak: 'M15 18l-6-6 6-6', angra: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', tips: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.500c.7.7 1 1.300 1 2.500h6c0-1.200.3-1.800 1-2.500A6 6 0 0 0 12 3z', om: 'M3 12a9 9 0 1 0 3-6.700L3 8M3 3v5h5' };
export const ikon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IK[d] || d}"/></svg>`;

const mat = {};
export function M(farg, q = {}) { const k = farg + JSON.stringify(q); return mat[k] ||= new T.MeshPhysicalMaterial({ color: FARG[farg] || farg, roughness: q.ro ?? 0.42, clearcoat: q.cc ?? 0.5, clearcoatRoughness: 0.2, map: q.map || null }); }
export function rrekt(l, b, r) { const s = new T.Shape(), x = l / 2, y = b / 2; r = Math.min(r, x - 0.001, y - 0.001); s.absarc(x - r, -y + r, r, -PI / 2, 0); s.absarc(x - r, y - r, r, 0, PI / 2); s.absarc(-x + r, y - r, r, PI / 2, PI); s.absarc(-x + r, -y + r, r, PI, PI * 1.5); return s; }
const geo = {};
export function lada(l, h, b, r = 0.1, f = 0.05) { // rundad låda med botten på y = 0, delas mellan lika lådor
  return geo[[l, h, b, r, f]] ||= (() => { f = Math.min(f, h / 2.1); const g = new T.ExtrudeGeometry(rrekt(l - 2 * f, b - 2 * f, r), { depth: Math.max(0.001, h - 2 * f), bevelSize: f, bevelThickness: f, bevelSegments: 3, curveSegments: 5 }); g.rotateX(-PI / 2); g.translate(0, f, 0); return g; })();
}

export function starta(spel, { hem = '/', hemText = 'Palt & pixel' } = {}) {
  const las = (n, d) => { try { return JSON.parse(localStorage.getItem(spel.id + '.' + n)) ?? d; } catch { return d; } };
  const skriv = (n, x) => { try { x === null ? localStorage.removeItem(spel.id + '.' + n) : localStorage.setItem(spel.id + '.' + n, JSON.stringify(x)); } catch { } };
  const klader = m => { for (const [k, f] of Object.entries({ ...spel.farger, ...(m ? spel.morka : {}) })) document.documentElement.style.setProperty('--' + k, f); }; klader(false);
  document.body.innerHTML = `<canvas id="duk" aria-label="Spelplan"></canvas>
<div class="rad" id="topp" hidden><button class="yta" id="hem" aria-label="Till nivåerna">${ikon('bak')}</button><div class="yta" id="titel"><strong></strong><span></span></div><button id="kuggplats"></button></div>
<div class="rad" id="botten" hidden>${spel.utanAngra ? '' : `<button class="yta" id="angra">${ikon('angra')}Ångra</button>`}${(spel.knappar || []).map(k => `<button class="yta" id="${k.id}">${ikon(k.ikon)}${k.text}</button>`).join('')}<button class="yta" id="tips">${ikon('tips')}Tips</button><button class="yta" id="om">${ikon('om')}Om igen</button></div>
<div id="medd" role="status"></div>
<main class="ruta yta" id="start"><h1></h1><p></p><ul class="val" id="val"></ul><div class="fot"><a id="till">${ikon('bak')}<span></span></a><button id="installn">Inställningar</button></div><p id="offline" hidden>Fungerar utan internet</p></main>
<section class="ruta yta" id="slut" role="dialog" aria-labelledby="st" hidden><h2 id="st"></h2><p id="stx"></p><div class="knappar" id="sk"></div></section>`;
  const $ = i => document.getElementById(i); if ($('botten').children.length > 3 && innerWidth < 640) $('botten').classList.add('trang');
  $('start').children[0].textContent = spel.namn; $('start').children[1].textContent = spel.ingress; $('till').href = typeof hem === 'string' ? hem : '#'; $('till').lastChild.textContent = hemText; if (typeof hem === 'function') $('till').onclick = e => { e.preventDefault(); dod = true; I?.bort(); hem(); };
  let dod = false, r, I;
  try { r = new T.WebGLRenderer({ canvas: $('duk'), antialias: true, powerPreference: 'high-performance' }); } catch { $('start').innerHTML = '<h1></h1><p>Spelet behöver 3D-grafik (WebGL), och den är avstängd i den här webbläsaren. Prova en annan webbläsare.</p>'; $('start').firstChild.textContent = spel.namn; return; }
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.setClearColor(spel.farger.bak);
  const S = new T.Scene(), kam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 140), LUT = spel.lut * PI / 180, si = Math.sin(LUT), co = Math.cos(LUT);
  const hemi = new T.HemisphereLight('#ffffff', spel.himmel || '#a9adb8', 1.45); S.add(hemi); const sol = new T.DirectionalLight('#fff3df', 2.25); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0008; sol.shadow.normalBias = 0.02; sol.shadow.radius = 4; S.add(sol, sol.target);
  { const m = new T.Scene(); m.background = new T.Color('#97a0aa'); for (const [x, y, z, l, q, i] of [[0, 9, 2, 9, 3, 3], [-8, 5, 6, 3, 8, 2], [6, 5, -6, 3, 3, 1.4]]) { const b = new T.Mesh(new T.BoxGeometry(l, 0.2, q), new T.MeshBasicMaterial({ color: new T.Color(i, i, i) })); b.position.set(x, y, z); b.lookAt(0, 0, 0); m.add(b); } S.environment = new T.PMREMGenerator(r).fromScene(m, 0.03).texture; S.environmentIntensity = 0.45; }
  const golv = new T.Mesh(new T.PlaneGeometry(300, 300).rotateX(-PI / 2), new T.MeshStandardMaterial({ color: spel.farger.bak, roughness: 1 })); golv.receiveShadow = true; S.add(golv);

  // ---- Ljud
  let ac;
  const ton = (f, f2, d, v = 0.1, form = 'sine', vid = 0) => { const t = ac.currentTime + vid, o = ac.createOscillator(), g = ac.createGain(); o.type = form; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02); };
  const LJUD = { tryck: () => ton(420, 560, 0.07, 0.07), sus: () => { ton(300, 900, 0.22, 0.05, 'triangle'); }, nej: () => { ton(190, 90, 0.18, 0.2, 'triangle'); }, bort: () => { ton(520, 520, 0.09, 0.07); ton(780, 780, 0.12, 0.07, 'sine', 0.07); }, trippel: () => [523, 659, 784].forEach((f, i) => ton(f, f * 1.01, 0.16, 0.08, 'triangle', i * 0.06)), mjau: () => { ton(620, 880, 0.12, 0.05, 'triangle'); ton(880, 520, 0.2, 0.05, 'triangle', 0.11); }, vinst: () => [523, 659, 784, 1047].forEach((f, i) => ton(f, f, 0.42, 0.1, 'triangle', i * 0.12)), stopp: () => { ton(300, 220, 0.25, 0.1, 'triangle'); ton(220, 160, 0.4, 0.1, 'triangle', 0.2); } };
  const ljud = n => { if (!I.opt.ljud || lage === 'demo') return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); LJUD[n](); } catch { } };

  // ---- Tillstånd
  let lage = 'demo', bana, angra = [], hjalp = 0, tw = [], gen = 0, vaken = 0, nu = 0, px = 1, syn, demoT = 1; const stat = las('stat', {});
  const v = {
    grupp: new T.Group(), lagg(g, m, x = 0, y = 0, z = 0, till) { const o = new T.Mesh(g, typeof m === 'string' ? M(m) : m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; (till || v.grupp).add(o); return o; },
    tw(d, fn, klart, vid = 0) { const o = { t: -vid, d, fn, klart }; tw.push(o); return o; }, vakna(s = 0.1) { vaken = Math.max(vaken, nu + s); },
    fore() { if (lage === 'spel') { angra.push({ ...G.lage(), _p: I.p }); if (angra.length > 200) angra.shift(); } }, andrad() { hud(); spara(); v.vakna(); },
    klar(vid = 0.5) { if (lage === 'spel') { lage = 'klar'; v.tw(vid, () => { }, vinst); } else if (lage === 'demo') { lage = 'demoslut'; v.tw(1.2, () => { }, () => { lage = 'demo'; visa(spel.nyBana(spel.nivaer[1].id)); }); } },
    fast(t, x, vid = 0.5, ejAngra = spel.utanAngra) { if (lage === 'spel') { lage = 'fast'; v.tw(vid, () => { }, () => { ljud('stopp'); slut(t, x, [...(ejAngra ? [] : [['Ångra senaste', gorAngra]]), ['Börja om banan', gorOm], ['Ny bana', () => borja(bana.niva)]]); }); } else if (lage === 'demo') v.klar(); },
    medd, ljud, las, skriv, get opt() { return I.opt; }, get mork() { return I.opt.look === 'mork'; }, r, hud: () => hud(), get sek() { return I.s; }, traff: (n, x, y, z) => { if (lage === 'spel' || lage === 'klar') I.traff(n, v.skarm(x, y, z)); }, miss: () => I.miss(), bast: t => { if (lage === 'spel') I.bast(t); }, sattOpt: (k, x) => I.satt(k, x), get demo() { return lage === 'demo' || lage === 'demoslut'; }, get tid() { return nu; }, get px() { return px; },
    skarm(x, y, z) { const p = new T.Vector3(x, y, z).project(kam); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; },
  };
  S.add(v.grupp);
  const ljus = () => { const m = I.opt.look === 'mork'; klader(m); const b = (m && spel.morka || spel.farger).bak; r.setClearColor(b); golv.material.color.set(b); hemi.intensity = m ? 1.05 : 1.45; sol.intensity = m ? 1.7 : 2.25; };
  I = installningar({ id: spel.id, nivaer: spel.nivaer, rader: spel.rader, poang: spel.poang, drag: spel.drag, tvang: spel.tvang, klass: 'yta', knapp: $('kuggplats'), spelar: () => lage === 'spel', medd: (t, ms) => medd(t, ms),
    andrad(k) { if (!bana) return; if (k === 'look') { ljus(); visa(bana, G.lage(), true); } else if (k) { G.vaxla?.(k); if (k === 'ljud') ljud('bort'); } mata(); hud(); v.vakna(0.3); } });
  ljus(); const G = spel.skapa(v); $('installn').onclick = I.oppna;
  let mt; function medd(t, ms = 3000) { if (v.demo) return; $('medd').textContent = t; $('medd').classList.add('pa'); clearTimeout(mt); mt = setTimeout(() => $('medd').classList.remove('pa'), ms); }
  const spara = () => { if (lage === 'spel' && bana) skriv('spel', { v: 1, bana, lage: G.lage(), angra, hjalp, s: I.s, p: I.p }); };
  const namn = id => spel.nivaer.find(n => n.id === id).namn;
  function hud() { if (v.demo) return; $('titel').children[0].textContent = namn(bana.niva); $('titel').children[1].textContent = G.info(); if ($('angra')) $('angra').disabled = !angra.length; for (const k of spel.knappar || []) $(k.id).setAttribute('aria-pressed', !!I.opt[k.id]); I.hud(); }
  function visa(b, l, behall) { bana = b; tw = []; gen++; v.grupp.clear(); G.bygg(b, l || null); if (!behall && !v.demo) I.kombo = 0; mata(); hud(); v.vakna(0.5); }
  function borja(id) {
    lage = 'laddar'; angra = []; hjalp = 0; $('start').hidden = $('slut').hidden = true; $('topp').hidden = $('botten').hidden = false; $('titel').children[0].textContent = namn(id); $('titel').children[1].textContent = 'Skapar en bana …';
    setTimeout(() => { const b = spel.nyBana(id); b.niva = id; lage = 'spel'; I.ny(); visa(b); spara(); if (!stat.sett) { medd(spel.forsta, 7000); stat.sett = 1; skriv('stat', { ...las('stat', {}), sett: 1 }); } }, 40);
  }
  function fortsatt() { const s = las('spel'); lage = 'spel'; angra = s.angra; hjalp = s.hjalp; $('start').hidden = true; $('topp').hidden = $('botten').hidden = false; I.ny(s.s || 0, s.p || 0); visa(s.bana, s.lage); }
  const ater = () => { $('slut').hidden = true; $('botten').hidden = false; lage = 'spel'; };
  function gorAngra() { if (!angra.length) return; const l = angra.pop(); hjalp++; ater(); I.p = l._p || 0; visa(bana, l); spara(); }
  function gorOm() { ater(); angra = []; hjalp = 0; I.ny(); visa(bana); spara(); }
  if ($('angra')) $('angra').onclick = gorAngra; $('om').onclick = gorOm; $('tips').onclick = () => { if (lage === 'spel') { hjalp++; I.miss(); if (I.opt.smart) G.tips(); else G.drag(); v.vakna(); } }; $('hem').onclick = () => { spara(); tillStart(); };
  for (const k of spel.knappar || []) $(k.id).onclick = () => { I.satt(k.id, !I.opt[k.id]); if (I.opt[k.id] && k.text1 && !las('sett-' + k.id)) { skriv('sett-' + k.id, 1); medd(k.text1, 6000); } };
  function slut(t, x, kn) { $('st').textContent = t; $('stx').textContent = x; $('sk').replaceChildren(...kn.map(([t, f], i) => { const b = document.createElement('button'); b.textContent = t; b.onclick = f; if (!i) b.className = 'forst'; return b; })); $('slut').hidden = false; $('botten').hidden = true; $('medd').classList.remove('pa'); $('sk').firstChild.focus({ preventScroll: true }); }
  function vinst() {
    const n = bana.niva, s = I.klart(n, !hjalp); skriv('spel', null); ljud('vinst');
    slut(spel.vinst, `${hjalp ? '' : spel.utanAngra ? 'Utan tips. ' : 'Utan tips och utan att ångra. '}Du har klarat ${s.klara} ${s.klara === 1 ? 'bana' : 'banor'} på ${namn(n)}.${s.text}`, [['Ny bana', () => borja(n)], ['Byt nivå', tillStart]]);
  }
  function tillStart() {
    lage = 'demo'; $('topp').hidden = $('botten').hidden = $('slut').hidden = true; $('medd').classList.remove('pa'); $('start').hidden = false;
    I.hud(); const s = las('spel'), stat = las('stat', {}), rad = (a, b, c, f, k = '') => { const li = document.createElement('li'), kn = document.createElement('button'); kn.className = k; for (const x of [a, b, c]) { const e = document.createElement('span'); e.textContent = x; kn.append(e); } kn.onclick = f; li.append(kn); return li; };
    $('val').replaceChildren(...(s?.v === 1 ? [rad('▶', 'Fortsätt', namn(s.bana.niva), fortsatt, 'fort')] : []), ...spel.nivaer.map((n, i) => rad(i + 1, n.namn, stat[n.id]?.klara ? `${stat[n.id].klara} klarade` : '', () => borja(n.id))));
    const b = spel.nyBana(spel.nivaer[1].id); b.niva = spel.nivaer[1].id; visa(b); demoT = 0.8;
  }

  // ---- Kamera
  function mata() {
    if (!bana) return; const w = innerWidth, h = innerHeight, rem = parseFloat(getComputedStyle(document.documentElement).fontSize); let t = (I.matt ? 5.75 : 4) * rem, b = 4.5 * rem, hoger = 0;
    if (v.demo) { t = rem; b = rem; if (w > h || w >= 900) hoger = Math.min(w * 0.55, $('start').offsetWidth + 1.5 * rem); else b = Math.max(0, Math.min(h * 0.6, $('start').offsetHeight * 0.85)); }
    const R = G.ram, H = h - t - b, W = w - hoger; px = Math.min(W / (R.x1 - R.x0), H / ((R.z1 - R.z0) * si)); if (spel.maxPx) px = Math.min(px, spel.maxPx * rem / 16);
    const mx = (R.x0 + R.x1) / 2 + hoger / 2 / px, mz = (R.z0 + R.z1) / 2 - (t - b) / 2 / px / si, hw = w / 2 / px, hh = h / 2 / px;
    kam.left = -hw; kam.right = hw; kam.top = hh; kam.bottom = -hh; kam.position.set(mx, 60 * si, mz + 60 * co); if (spel.lut > 89) kam.up.set(0, 0, -1); kam.lookAt(mx, 0, mz); kam.updateProjectionMatrix(); kam.updateMatrixWorld();
    syn = { x0: mx - hw, z0: mz - hh / si }; r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setSize(w, h, false);
    const cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2, d = Math.max(R.x1 - R.x0, R.z1 - R.z0) * 0.62 + 2; sol.target.position.set(cx, 0, cz); sol.position.set(cx - 10, 26, cz - 8); sol.target.updateMatrixWorld(); const c = sol.shadow.camera; c.left = c.bottom = -d; c.right = c.top = d; c.near = 1; c.far = 80; c.updateProjectionMatrix(); v.vakna();
  }
  const punkt = e => (y = 0) => [syn.x0 + e.clientX / px, syn.z0 + e.clientY / px / si + y * co / si];
  const duk = $('duk'); duk.addEventListener('pointerdown', e => { if (lage !== 'spel' || I.stilla) return; try { duk.setPointerCapture(e.pointerId); } catch { } G.ned?.(punkt(e), e); v.vakna(); });
  duk.addEventListener('pointermove', e => { if (lage === 'spel' && e.buttons) { G.flytt?.(punkt(e), e); v.vakna(); } });
  for (const n of ['pointerup', 'pointercancel']) duk.addEventListener(n, e => { if (lage === 'spel') { G.upp?.(punkt(e), e); v.vakna(); } });

  function steg(dt, t) {
    nu = t; if (I.stilla) { if (vaken >= nu) r.render(S, kam); return; } I.tick(dt); const l = tw, g = gen; tw = []; const kvar = []; for (const o of l) { o.t += dt; if (o.t < 0) { kvar.push(o); continue; } const k = Math.min(1, o.t / o.d); o.fn(k, dt); if (k < 1) kvar.push(o); else { o.klart?.(); if (gen !== g) { kvar.length = 0; break; } } }
    if (l.length) vaken = Math.max(vaken, nu + 0.05); tw = kvar.concat(tw); G.tick?.(dt, t);
    if (lage === 'demo' && (demoT -= dt) < 0) { demoT = spel.demoTakt || 1; G.demo(); }
    if (vaken >= nu) r.render(S, kam);
  }
  let forr = 0; const bild = ms => { if (dod) { r.dispose(); r.forceContextLoss(); return; } const t = ms / 1000, dt = Math.min(0.05, t - forr || 0.016); forr = t; steg(dt, t); if (!window.__stopp) requestAnimationFrame(bild); };
  const ram = () => { if (!dod) mata(); }; addEventListener('resize', ram); addEventListener('pagehide', spara); document.addEventListener('visibilitychange', () => document.hidden && spara());
  window.__spel = { steg, G, v, I, borja, spel, get lage() { return lage; }, get bana() { return bana; }, S, kam, r, mata };
  tillStart(); document.fonts?.ready.then(ram); requestAnimationFrame(bild);
  if (typeof hem === 'string' && 'serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { $('offline').hidden = false; }).catch(() => { });
}
