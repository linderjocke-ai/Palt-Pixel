// Innan resan är slut: listan med det föraren vill hinna. Fem saker åt gången av tolv, spelet bockar av dem själv
export const SAKER=[
['hjul','Köra på bakhjulet','Luta dig bakåt och gasa på låg växel.','Det var bara några meter. Det kändes som en kilometer. Ingen såg det, men jag vet.'],
['fisk','Steka en egen fisk över öppen eld','Fiska vid en sjö, samla ris och gör upp eld.','Lite bränd på ena sidan och lite rå på den andra. Den godaste fisk jag har ätit.'],
['bjorn','Fota en björn','Håll avstånd och ha kameran redo.','Den finns på bild. Liten, suddig och alldeles verklig.'],
['ren','Komma nära en ren utan att den springer','Kliv av en bit bort och smyg.','Vi stod och tittade på varandra en lång stund. Sedan åt den vidare, som om jag hörde dit.'],
['norr','Sova under norrskenet','Slå läger och titta upp.','Jag tänkte sova. Det gick inte. Det gjorde ingenting.'],
['rose','Bygga ett röse högre än knäna','Lägg på en sten i taget.','Högre än knäna. Nästa som går här kommer att undra vem som byggde det.'],
['hej','Få tjugo förare att hälsa tillbaka','Hälsa på dem du möter.','Tjugo främlingar har lyft handen åt mig. Det är fler än jag hälsar på hemma.'],
['horn','Hitta ett renhorn','Gå en bit från vägen och håll ögonen öppna.','Det låg bara där i ljungen. Renen behövde det inte längre.'],
['vilse','Köra vilse med flit','Kör ut i terrängen, långt från vägen.','Ingen väg, inga hjulspår. Jag visste precis var jag var: här.'],
['bada','Bada i en fjällsjö','Gå till en sjö och ta ett dopp.','Elva sekunder. Jag räknade. Det räknas.'],
['hjalp','Hjälpa någon som fått stopp','Stanna när någon står vid vägkanten.','Vi pratade knappt. Vi lagade ett däck tillsammans i stället.'],
['stilla','Sitta stilla tills djuren kommer fram','Sätt dig långt från vägen och vänta.','Jag gjorde ingenting. Till slut kom de ändå. Kanske just därför.'],
];
const by=k=>SAKER.find(s=>s[0]===k),MAX=5;
export function makeLista(X){const {$}=X,KEY='fjall-lista',L={v:[],d:{},fragad:0,n:1};try{Object.assign(L,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(L))}catch{}},klara=()=>L.v.filter(k=>L.d[k]).length,kvar=()=>SAKER.filter(s=>!L.d[s[0]]&&!L.v.includes(s[0]));
let slut=0;
/* bocka av. Det som inte står på listan räknas också */
function bocka(k,img,vanta=900){if(L.d[k])return false;const s=by(k),paa=L.v.includes(k);L.d[k]={at:Date.now(),h:X.hm(),plats:X.plats()};save();setTimeout(()=>{X.toast(`✓ ${s[1]}`,paa?`${klara()} av ${L.v.length} på listan`:'Stod inte ens på listan');X.tick('ok')},vanta);X.tanke('klart');
 Promise.resolve(img===undefined?X.bild():img).then(b=>{if(b)X.spara({kind:'lista',k,img:b,text:s[1],note:'',sub:X.plats()})}).catch(()=>{});if(paa&&klara()===L.v.length)slut=6;return true}
const rad=s=>{const d=L.d[s[0]],v=L.v.includes(s[0]);return`<button data-l="${s[0]}" aria-pressed="${v}" ${d?'disabled':''} class="${d?'kl':''}"><i>${d?'✓':v?'●':''}</i><span>${s[1]}<small>${d?'Klar':s[2]}</small></span></button>`};
function valj(done){const pe=$('#page');X.page({sup:L.n>1?'Ny tom sida i dagboken':'Sista tomma sidan i dagboken',t:'Innan resan är slut',txt:'Fem saker jag ska hinna med.',extra:`<div class="lv">${SAKER.map(rad).join('')}</div>`,ok:'Klart',done(){pe.removeEventListener('click',on);L.fragad=1;save();done?.()}});
 {const o=pe.querySelector('[data-p=ok]'),b=document.createElement('div');b.className='lvb';b.innerHTML='<button class="lsl" data-l="slump">Välj åt mig</button>';o.before(b);b.append(o)}
 const upp=()=>{for(const b of pe.querySelectorAll('.lv button')){const k=b.dataset.l,v=L.v.includes(k);b.setAttribute('aria-pressed',v);if(!L.d[k])b.firstChild.textContent=v?'●':''}const o=pe.querySelector('[data-p=ok]'),n=L.v.filter(k=>!L.d[k]).length;o.textContent=n?`Klart, ${n} ${n===1?'sak':'saker'}`:'Hoppa över';const f=L.v.length>=MAX;pe.querySelector('.lv').classList.toggle('full',f);const s=pe.querySelector('.lsl');s.hidden=f||!kvar().length};
 const on=e=>{const b=e.target.closest('[data-l]');if(!b)return;const k=b.dataset.l;if(k==='slump'){const q=kvar();while(L.v.length<MAX&&q.length)L.v.push(q.splice(Math.floor(Math.random()*q.length),1)[0][0])}else if(L.v.includes(k))L.v=L.v.filter(q=>q!==k);else if(L.v.length>=MAX){pe.querySelector('.ark p').textContent='Fem räcker. Tryck på en du vill stryka först.';return}else L.v.push(k);pe.querySelector('.ark p').textContent='Fem saker jag ska hinna med.';save();upp()};
 pe.addEventListener('click',on);upp();pe.scrollTop=0}
function klar(){const ny=kvar().length>0;X.page({sup:'Innan resan är slut',t:'Allt är avbockat',txt:`${L.v.map(k=>'✓ '+by(k)[1]).join('\n')}\nNu finns det inget jag måste göra. Det är nog då resan börjar på riktigt.`,ok:ny?'Skriv en ny lista':'Kör vidare',done(){if(ny){L.v=[];L.n++;save();setTimeout(()=>valj(),60)}}})}
/* sidorna i dagboken */
async function sidor(){const B=(await X.alla()).filter(e=>e.kind==='lista'),el=document.createElement('section');el.className='arv lst';const u=[];const url=b=>{const q=URL.createObjectURL(b);u.push(q);return q},fr=k=>k==='hej'&&!L.d.hej?` <em>${Math.min(20,X.hej())} av 20</em>`:'';
 const gj=Object.keys(L.d).filter(by).sort((a,b)=>L.d[b].at-L.d[a].at);
 el.innerHTML=`<div class="bl"><b>Innan resan är slut</b>${L.v.length?`<ul>${L.v.map(k=>`<li class="${L.d[k]?'kl':''}"><i>${L.d[k]?'✓':''}</i><span>${by(k)[1]}${fr(k)}${L.d[k]?'':`<small>${by(k)[2]}</small>`}</span></li>`).join('')}</ul>`:'<p>Sidan är tom än. Vad vill du hinna med?</p>'}<button data-b="lista">${L.v.length?'Ändra listan':'Skriv listan'}</button></div>${gj.length?`<div class="upp">${gj.map(k=>{const e=B.find(q=>q.k===k);return`<div class="bl"><b>${by(k)[1]}</b>${e?`<img src="${url(e.img)}" alt="Bild från när du klarade det" loading="lazy">`:''}<p>${by(k)[3]}</p><small>${new Date(L.d[k].at).toLocaleDateString('sv-SE',{day:'numeric',month:'long'})} · ${L.d[k].plats}</small></div>`}).join('')}</div>`:''}`;return[el,()=>u.forEach(q=>URL.revokeObjectURL(q))]}
function step(dt){if(slut>0&&X.lugn()){slut-=dt;if(slut<=0){slut=0;klar()}}}
return{L,bocka,valj,klar,sidor,step,har:k=>!!L.d[k],get tom(){return!L.fragad&&!L.v.length}}}
