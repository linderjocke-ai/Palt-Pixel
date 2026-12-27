// Resedagboken: bilder och händelser sparas i webbläsaren på den här enheten
const DB='fjallfarden',ST='dagbok';let db=null,mem=[];
const open_=()=>new Promise(r=>{if(db)return r(db);try{const q=indexedDB.open(DB,1);q.onupgradeneeded=()=>q.result.createObjectStore(ST,{keyPath:'id',autoIncrement:true});q.onsuccess=()=>r(db=q.result);q.onerror=()=>r(null);q.onblocked=()=>r(null)}catch{r(null)}});
const run=async(m,f)=>{const d=await open_();if(!d)return null;return new Promise(r=>{try{const t=d.transaction(ST,m),q=f(t.objectStore(ST));t.oncomplete=()=>r(q?.result??true);t.onerror=t.onabort=()=>r(null)}catch{r(null)}})};
export const add=async e=>{e.at=Date.now();const k=await run('readwrite',s=>s.add(e));if(k===null){e.id=-(mem.length+1);mem.push(e);return false}return true};
export const all=async()=>[...(await run('readonly',s=>s.getAll())||[]),...mem].sort((a,b)=>b.at-a.at);
export const put=async e=>e.id<0?true:run('readwrite',s=>s.put(e));
export const del=async id=>{if(id<0){mem=mem.filter(e=>e.id!==id);return}await run('readwrite',s=>s.delete(id))};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const IC={kaffe:'☕',eld2:'🌊',foto:'📷',resa:'🏔️',rose:'🪨',eld:'🔥',fisk:'🐟',hjalp:'🤝',lager:'🏕️',horn:'🦌',bad:'🏊',ren:'🦌',bjorn:'🐻',rav:'🦊',haveri:'🔧'};
export async function render(el,stats,hint){const L=(await all()).filter(e=>e.kind!=='arv'&&e.kind!=='lista');const urls=[];
  el.innerHTML=`<div class="top"><h2>Resedagbok</h2><button data-b="karta">Kartan</button><button data-b="resa">Planera resan</button><button data-b="x">Stäng</button></div><div class="st">${stats.map(s=>`<span><b>${esc(s[1])}</b>${esc(s[0])}</span>`).join('')}</div>${L.length?'':'<p class="em">Här samlas dina bilder och det du är med om på resan. Kliv av hojen, välj Gör något och ta en bild.</p>'}<div class="li"></div>`;
  const li=el.querySelector('.li');let day='';L.sort((a,b)=>(b.kind==='resa')-(a.kind==='resa')||(a.kind==='resa'?a.dag-b.dag:b.at-a.at));for(const e of L){const d=e.kind==='resa'?'Från resan på riktigt':new Date(e.at).toLocaleDateString('sv-SE',{weekday:'long',day:'numeric',month:'long'});if(d!==day){day=d;const h=document.createElement('h3');h.textContent=d[0].toUpperCase()+d.slice(1);li.append(h)}
    const a=document.createElement('article');a.dataset.id=e.id;let im='';if(e.img){const u=URL.createObjectURL(e.img);urls.push(u);im=`<img src="${u}" alt="${esc(e.text)}" loading="lazy">`}
    a.innerHTML=`${im}<div class="tx"><span>${IC[e.kind]||'•'} ${esc(e.text)}</span><small>${esc(e.sub||'')}</small>${e.img?`<input type="text" maxlength="160" placeholder="Skriv en rad om bilden" value="${esc(e.note||'')}" aria-label="Anteckning"><div class="kn"><button data-b="save">Spara bilden</button><button data-b="del">Ta bort</button></div>`:''}</div>`;li.append(a);
    const inp=a.querySelector('input');if(inp){inp.onchange=()=>{e.note=inp.value;put(e)};inp.onkeydown=ev=>ev.stopPropagation()}
    a.onclick=async ev=>{const b=ev.target.closest('[data-b]')?.dataset.b;if(b==='del'){const q=ev.target.closest('button');if(!q.dataset.ok){q.dataset.ok=1;q.textContent='Ta bort på riktigt?';setTimeout(()=>{q.dataset.ok='';q.textContent='Ta bort'},3000);return}await del(e.id);a.remove()}
      if(b==='save'){const n=`fjallfarden-${new Date(e.at).toISOString().slice(0,16).replace(/[:T]/g,'-')}.jpg`,f=new File([e.img],n,{type:'image/jpeg'});if(navigator.canShare?.({files:[f]})&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({files:[f]});return}catch(x){if(x.name==='AbortError')return}}const l=document.createElement('a');l.href=URL.createObjectURL(e.img);l.download=n;l.click();setTimeout(()=>URL.revokeObjectURL(l.href),4000)}}}
  return()=>urls.forEach(u=>URL.revokeObjectURL(u))}
