// Gemensamma inställningar, klocka, poäng, statistik och pausläge för pusselspelen.
// Spelet anger vilka rader som gäller just där, så att ingen inställning saknar verkan.
const CSS = `.inst{position:fixed;inset:0;z-index:20;background:#f3f5f7;color:#16202a;overflow:auto;overscroll-behavior:contain;padding:0 max(1rem,env(safe-area-inset-right)) max(2rem,env(safe-area-inset-bottom)) max(1rem,env(safe-area-inset-left))}
.inst>*{max-width:34rem;margin-inline:auto}.inst header{position:sticky;top:0;z-index:1;background:inherit;display:grid;grid-template-columns:3rem 1fr 3rem;align-items:center;padding:max(.5rem,env(safe-area-inset-top)) 0 .5rem}
.inst h2{font-size:1.375rem;font-weight:800;text-align:center}.inst h3{font-size:1rem;font-weight:700;margin:1.25rem auto .5rem}.inst .stang{width:3rem;height:3rem;display:grid;place-items:center;border-radius:.75rem}
.inst .grupp{background:#fff;border-radius:1rem;padding:0 1rem;margin-bottom:.75rem}.inst .sw{padding:.75rem 0;border-bottom:1px solid #e3e7ea}.inst .sw:last-child{border:0}
.inst .sw button{width:100%;min-height:2rem;display:flex;justify-content:space-between;align-items:center;gap:1rem;text-align:left;font-weight:650;font-size:1.0625rem}.inst .sw p{font-size:.875rem;color:#56616b;margin:.125rem 4rem 0 0}
.inst .sw i{flex:none;width:3.25rem;height:1.875rem;border-radius:2rem;background:#a9b3bc;position:relative;transition:background .15s}.inst .sw i::after{content:"";position:absolute;top:.1875rem;left:.1875rem;width:1.5rem;height:1.5rem;border-radius:50%;background:#fff;transition:transform .15s}
.inst [aria-checked=true] i{background:var(--yta,#22303e)}.inst [aria-checked=true] i::after{transform:translateX(1.375rem)}.inst button:disabled{opacity:.6;cursor:default}
.inst .seg{display:grid;grid-template-columns:1fr 1fr;gap:.25rem;background:#dfe4e8;border-radius:.875rem;padding:.25rem}.inst .seg button{min-height:2.75rem;border-radius:.625rem;font-weight:700}.inst .seg [aria-pressed=true]{background:#fff;box-shadow:0 1px 3px #0003}
.inst table{width:100%;border-collapse:collapse;font-size:.9375rem;font-variant-numeric:tabular-nums}.inst th,.inst td{padding:.625rem .25rem;text-align:right;border-bottom:1px solid #e3e7ea}.inst th:first-child,.inst td:first-child{text-align:left}.inst thead th{font-size:.8125rem;color:#56616b;font-weight:600}.inst tr:last-child td{border:0}.inst .tom{padding:1rem 0}
[data-look=mork] .inst{background:#14191e;color:#eef2f5}[data-look=mork] .inst .grupp{background:#20272e}[data-look=mork] .inst .sw,[data-look=mork] .inst th,[data-look=mork] .inst td{border-color:#36404a}[data-look=mork] .inst .sw p,[data-look=mork] .inst thead th{color:#a9b4bd}[data-look=mork] .inst .seg{background:#20272e}[data-look=mork] .inst .seg [aria-pressed=true]{background:#46525e}[data-look=mork] .inst .sw i{background:#56616b}[data-look=mork] .inst [aria-checked=true] i{background:#4f9be8}
#matt{position:fixed;z-index:2;left:50%;top:calc(max(.5rem,env(safe-area-inset-top)) + 3.375rem);transform:translateX(-50%);display:flex;gap:1rem;height:1.75rem;align-items:center;padding:0 .875rem;border-radius:1rem;font-weight:700;font-size:.9375rem;font-variant-numeric:tabular-nums;white-space:nowrap}
.har-matt #medd{margin-top:2rem}#paus{position:fixed;inset:0;z-index:10;display:grid;place-content:center;justify-items:center;gap:1rem;background:#10181fb3;backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);color:#fff}#paus h2{font-size:2rem;font-weight:800}#paus button{min-height:3.25rem;padding:0 2rem;border-radius:.875rem;background:#fff;color:#16202a;font-weight:700;font-size:1.0625rem}
.flyg{position:fixed;z-index:3;left:0;top:0;pointer-events:none;font-weight:800;font-size:1.375rem;color:#fff;-webkit-text-stroke:.25rem #16202a;paint-order:stroke fill}
.hoger{display:flex;gap:.5rem}`;
const IK = { kugg: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.500"/><circle cx="8" cy="17" r="2.500"/>', paus: '<path d="M9 6v12M15 6v12"/>', bak: '<path d="M15 18l-6-6 6-6"/>' };
const ikon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${IK[n]}</svg>`;
export const tidtext = s => { s = Math.floor(s); const h = Math.floor(s / 3600); return (h ? h + ':' : '') + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };

// q: id, namn, nivaer [{id,namn}], rader (egna grupper), poang 'drag' | 'slut', drag (text om bästa drag eller null),
//    spelar() = ett spel pågår, andrad(nyckel) = en inställning ändrades, medd(text, ms), knapp = var kugghjulet ska sitta
export function installningar(q) {
  const las = (n, d) => { try { return JSON.parse(localStorage.getItem(q.id + '.' + n)) ?? d; } catch { return d; } }, skriv = (n, v) => { try { localStorage.setItem(q.id + '.' + n, JSON.stringify(v)); } catch { } };
  const GR = [
    [['ljud', 'Ljud', '', las('ljud', true)], ['vaken', 'Håll skärmen tänd', 'Skärmen släcks inte medan du spelar', true], ['tid', 'Tidtagning', 'Visa en klocka och en pausknapp', false]],
    ...(q.rader || []),
    [['smart', 'Smarta tips', 'Tipset visar eller förklarar draget. Avstängt: draget görs åt dig', true], ...(q.drag ? [['drag', 'Bästa drag', q.drag, false]] : [])],
    [['poang', 'Poäng', q.poang === 'slut' ? 'Räknas ihop när banan är klar' : 'Flera bra drag i rad ger mer', false], ['poangAnim', 'Animerade poäng', q.poang === 'slut' ? 'Visa poängen för varje katt' : 'Visa poängen för varje drag', true, 'poang'], ['statMed', 'Jämför med tidigare spel', 'Visa hur det gick jämfört med dina andra banor', false]],
  ];
  const opt = { look: 'ljus' }; for (const [k, , , std] of GR.flat()) opt[k] = std; const sparat = las('val', {}); for (const k in opt) if (typeof sparat[k] === typeof opt[k]) opt[k] = sparat[k];
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const sida = document.createElement('section'); sida.className = 'inst'; sida.hidden = true; sida.setAttribute('role', 'dialog'); sida.setAttribute('aria-label', 'Inställningar');
  sida.innerHTML = `<header><button class="stang" aria-label="Tillbaka">${ikon('bak')}</button><h2>Inställningar</h2></header><h3>Utseende</h3><div class="seg"><button data-v="ljus">Ljust</button><button data-v="mork">Mörkt</button></div><h3>Spelet</h3><div class="rader"></div><h3>Statistik</h3><div class="grupp stat"></div>`;
  const matt = document.createElement('div'); matt.id = 'matt'; matt.className = q.klass; matt.hidden = true; matt.innerHTML = '<span></span><span></span>';
  const paus = document.createElement('div'); paus.id = 'paus'; paus.hidden = true; paus.innerHTML = '<h2>Pausat</h2><button>Fortsätt</button>';
  const hoger = document.createElement('div'); hoger.className = 'hoger'; hoger.innerHTML = `<button class="${q.klass}" id="pausknapp" aria-label="Pausa" hidden>${ikon('paus')}</button><button class="${q.klass}" id="kugg" aria-label="Inställningar">${ikon('kugg')}</button>`; q.knapp.replaceWith(hoger);
  document.body.append(matt, paus, sida); const [pk, kugg] = hoger.children;
  const I = { opt, p: 0, kombo: 0, s: 0, get stilla() { return !sida.hidden || !paus.hidden; }, get matt() { return opt.tid || opt.poang; } };
  let las1 = null; const vaken = async () => { const vill = opt.vaken && q.spelar() && !document.hidden; try { if (vill && !las1) { las1 = await navigator.wakeLock.request('screen'); las1.addEventListener('release', () => { las1 = null; }); } else if (!vill && las1) await las1.release(); } catch { } };
  const rita = () => {
    for (const b of sida.querySelectorAll('[data-k]')) { const [k, , , , krav] = GR.flat().find(r => r[0] === b.dataset.k), tv = q.tvang?.(k, opt); b.setAttribute('aria-checked', !!(opt[k] || tv)); b.disabled = !!tv; b.parentElement.hidden = !!krav && !opt[krav]; }
    for (const b of sida.querySelectorAll('[data-v]')) b.setAttribute('aria-pressed', b.dataset.v === opt.look); document.documentElement.dataset.look = opt.look; I.hud();
  };
  const stat = () => {
    const s = las('stat', {}), l = q.nivaer.filter(n => s[n.id]?.klara), d = sida.querySelector('.stat'); if (!l.length) { d.innerHTML = '<p class="tom">Här ser du dina resultat när du har klarat din första bana.</p>'; return; }
    d.innerHTML = '<table><thead><tr><th>Nivå</th><th>Klarade</th><th>Utan hjälp</th><th>Bästa tid</th><th>Bästa poäng</th></tr></thead><tbody></tbody></table>'; d.querySelector('tbody').append(...l.map(n => { const x = s[n.id], r = document.createElement('tr'); for (const t of [n.namn, x.klara, x.rena || 0, x.bt ? tidtext(x.bt) : '–', x.bp || '–']) { const c = document.createElement('td'); c.textContent = t; r.append(c); } return r; }));
  };
  sida.querySelector('.rader').append(...GR.map(g => { const d = document.createElement('div'); d.className = 'grupp'; for (const [k, namn, text] of g) { const r = document.createElement('div'), b = document.createElement('button'), n = document.createElement('span'); r.className = 'sw'; b.dataset.k = k; b.setAttribute('role', 'switch'); n.textContent = namn; b.append(n, document.createElement('i')); r.append(b); if (text) { const p = document.createElement('p'); p.textContent = text; r.append(p); } b.onclick = () => I.satt(k, !opt[k]); d.append(r); } return d; }));
  for (const b of sida.querySelectorAll('[data-v]')) b.onclick = () => I.satt('look', b.dataset.v);
  let fokus; I.oppna = () => { fokus = document.activeElement; stat(); rita(); sida.hidden = false; sida.scrollTop = 0; sida.querySelector('.stang').focus({ preventScroll: true }); }; I.stang = () => { sida.hidden = true; fokus?.focus?.({ preventScroll: true }); q.andrad(''); };
  I.satt = (k, v) => { opt[k] = v; skriv('val', opt); rita(); vaken(); q.andrad(k); };
  sida.querySelector('.stang').onclick = I.stang; kugg.onclick = I.oppna; pk.onclick = () => { paus.hidden = false; paus.lastChild.focus(); }; paus.lastChild.onclick = () => { paus.hidden = true; };
  const tangent = e => { if (e.key === 'Escape' && !sida.hidden) I.stang(); }, syns = () => vaken(); addEventListener('keydown', tangent); document.addEventListener('visibilitychange', syns);
  let visad = ''; I.hud = () => { const pa = q.spelar() && I.matt; matt.hidden = !pa; pk.hidden = !(q.spelar() && opt.tid); document.body.classList.toggle('har-matt', !!pa); const a = opt.tid ? tidtext(I.s) : '', b = opt.poang ? I.p + ' poäng' : ''; if (visad !== a + b) { visad = a + b; matt.children[0].textContent = a; matt.children[1].textContent = b; matt.children[0].hidden = !a; matt.children[1].hidden = !b; } };
  I.ny = (s = 0, p = 0) => { I.s = s; I.p = p; I.kombo = 0; rita(); vaken(); };
  I.tick = dt => { if (q.spelar()) { const f = Math.floor(I.s); I.s += dt; if (Math.floor(I.s) !== f) I.hud(); } };
  I.traff = (bas, xy) => { // poäng för ett bra drag, mer för flera i rad
    I.kombo = Math.min(10, I.kombo + 1); const n = q.poang === 'slut' ? bas : bas * I.kombo; I.p += n; I.hud(); if (!opt.poang || !opt.poangAnim || !xy) return; const e = document.createElement('div'); e.className = 'flyg'; e.textContent = '+' + n; document.body.append(e);
    const [x, y] = xy, t = d => `translate(${Math.max(30, Math.min(innerWidth - 30, x))}px,${y + d}px) translate(-50%,-50%)`; e.animate([{ transform: t(0) + ' scale(.6)', opacity: 0 }, { transform: t(-14) + ' scale(1.1)', opacity: 1, offset: 0.2 }, { transform: t(-52), opacity: 0 }], { duration: 950, easing: 'ease-out' }).onfinish = () => e.remove();
  };
  I.miss = () => { I.kombo = 0; }; I.bast = text => { if (opt.drag && q.spelar()) q.medd(text, 2200); };
  I.klart = (niva, ren) => { // spara resultatet, ger en mening att visa i slutrutan
    const s = las('stat', {}), x = s[niva] ||= { klara: 0, rena: 0 }, sn = x.nt ? x.st / x.nt : 0, bt = x.bt || 0, bp = x.bp || 0, t = Math.max(1, Math.round(I.s)); x.klara++; if (ren) x.rena++; x.nt = (x.nt || 0) + 1; x.st = (x.st || 0) + t; x.bt = bt ? Math.min(bt, t) : t; x.bp = Math.max(bp, I.p); skriv('stat', s); vaken(); I.hud();
    let m = ''; if (opt.tid) m += ` Tid: ${tidtext(t)}.`; if (opt.poang) m += ` Poäng: ${I.p}.`;
    if (opt.statMed) m += !sn ? ' Det här är ditt första resultat att jämföra med på nivån.' : t < bt ? ` Ny bästa tid, ${tidtext(bt - t)} snabbare än förut!` : opt.poang && I.p > bp ? ` Nytt poängrekord! Förra var ${bp}.` : t < sn ? ` ${tidtext(sn - t)} snabbare än ditt snitt.` : ` Ditt snitt är ${tidtext(sn)}.`;
    return { klara: x.klara, text: m };
  };
  I.bort = () => { removeEventListener('keydown', tangent); document.removeEventListener('visibilitychange', syns); st.remove(); document.body.classList.remove('har-matt'); opt.vaken = false; vaken(); };
  document.documentElement.dataset.look = opt.look; return I;
}
