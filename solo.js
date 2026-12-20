/* Einzelspieler-Spiele (20.12.): gemeinsamer Rahmen für Brezn-Wurm, Gams-Flucht, Alm-Segler, Kistl-Packer.
   Solo.spiel({id, name, farbe, stufen:['Leicht','Mittel','Schwer'], einheit:'Punkte', regeln:'<p>…</p>',
               start(stufe), pause(), weiter()})
     → Startfenster mit Stufe, Bestenliste und „Los!“. start(stufe) beginnt einen Lauf.
   Solo.ende(punkte)      Lauf vorbei → Ergebnis, neuer Rekord?, Bestenliste, „Nochmal“.
   Solo.ereignis(text)    Ereigniszeile oben (z. B. „5 Brezn gesammelt“).
   Solo.laeuft            true, solange ein Lauf läuft (Pause bei verstecktem Tab macht der Rahmen).
   Bestenliste: mit Account in Firestore bestenliste/<spiel>_<stufe>_<uid> (nur eigener, nur besserer Wert),
   ohne Account (Gast) nur auf diesem Handy. Offline erreichte Rekorde werden später nachgeschickt.
   Kein Ton. „Animationen wenig“ (Mein Bereich) gibt es als Solo.viel. */
(()=>{
const ls={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const CSS=`
#solo{position:fixed;inset:0;z-index:60;background:#0c2340;color:#fff;overflow:auto;padding:14px 14px 30px;font:17px/1.4 Fredoka,system-ui,sans-serif}
#solo[hidden]{display:none}
#solo .in{max-width:520px;margin:auto}
#solo .kopf{display:flex;align-items:center;gap:10px;margin:0 0 10px}
#solo .kopf a{color:#fff;text-decoration:none;font-size:30px;line-height:1;padding:4px 10px 4px 0}
#solo h2{margin:0;font-size:28px}
#solo .box{background:#ffffff14;border-radius:16px;padding:12px;margin:0 0 12px}
#solo h3{margin:0 0 8px;font-size:19px}
#solo .seg{display:flex;gap:6px}
#solo .seg button{flex:1;min-height:46px;border-radius:12px;border:2px solid #ffffff55;background:none;color:#fff;font:600 17px Fredoka,system-ui,sans-serif;cursor:pointer}
#solo .seg button.an{background:#fff;color:#0c2340;border-color:#fff}
#solo .los{display:block;width:100%;min-height:60px;margin:4px 0 12px;border-radius:30px;border:0;background:#2fb35a;color:#fff;font:700 24px Fredoka,system-ui,sans-serif;cursor:pointer}
#solo .alt{display:block;width:100%;min-height:48px;margin:0 0 10px;border-radius:24px;border:2px solid #ffffff80;background:none;color:#fff;font:600 18px Fredoka,system-ui,sans-serif;cursor:pointer}
#solo ol{margin:0;padding:0;list-style:none}
#solo li{display:flex;gap:8px;padding:6px 4px;border-bottom:1px solid #ffffff1f}#solo li:last-child{border:0}
#solo li b{width:28px;text-align:right;opacity:.7}#solo li span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#solo li i{font-style:normal;font-weight:700}
#solo li.ich{color:#ffd54a}
#solo .k{opacity:.75;font-size:15px;margin:4px 0 0}
#solo .erg{text-align:center;font-size:20px}#solo .erg b{display:block;font-size:56px;line-height:1.1}
#solo .rekord{color:#ffd54a;font-weight:700;font-size:22px;text-align:center;margin:0 0 6px}
#solo details p{margin:6px 0}
#solo-ev{min-height:30px;padding:4px 12px;background:#0c2340;color:#fff;font:500 15px/22px Fredoka,system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#solo-pause{position:fixed;inset:0;z-index:58;background:#000a;display:flex;align-items:center;justify-content:center}
#solo-pause button{min-height:64px;padding:0 34px;border-radius:32px;border:0;background:#2fb35a;color:#fff;font:700 24px Fredoka,system-ui,sans-serif;cursor:pointer}
`;
let S=null,ov=null,stufe=0,laeuft=false,pausiert=false,liste=null,ladeT=0;
const konto=()=>(window.Auth&&Auth.konto)||null;
const bestKey=()=>'best:'+S.id+':'+stufe;
function ui(){
  if(ov)return;
  const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  ov=document.createElement('div');ov.id='solo';document.body.appendChild(ov);
  const ev=document.createElement('div');ev.id='solo-ev';ev.textContent='–';
  const h=document.querySelector('header');if(h)h.after(ev);else document.body.prepend(ev);
  ov.addEventListener('click',klick);
}
function stufeHtml(){return`<div class="seg">${S.stufen.map((t,i)=>`<button data-st="${i}" class="${i===stufe?'an':''}">${esc(t)}</button>`).join('')}</div>`}
function listeHtml(){
  const k=konto(),eig=ls.get(bestKey());
  if(!k)return`<p>${eig?`Dein Rekord auf diesem Handy: <b>${eig}</b> ${esc(S.einheit)}`:'Noch kein Rekord auf diesem Handy.'}</p><p class="k">Mit Account erscheinst du in der Bestenliste der Familie.</p>`;
  if(liste===null)return'<p class="k">Lade Bestenliste …</p>';
  if(liste==='fehler')return`<p>${eig?`Dein Rekord: <b>${eig}</b> ${esc(S.einheit)}`:''}</p><p class="k">Die Bestenliste braucht Internet.</p>`;
  if(!liste.length)return'<p class="k">Noch keine Einträge – sei der Erste!</p>';
  return`<ol>${liste.slice(0,10).map((e,i)=>`<li class="${e.uid===k.uid?'ich':''}"><b>${i+1}.</b><span>${esc(e.name)}</span><i>${e.punkte}</i></li>`).join('')}</ol>`;
}
function startHtml(){
  return`<div class="in"><div class="kopf"><a href="./" aria-label="Alle Spiele">‹</a><h2>${esc(S.name)}</h2></div>
  <div class="box"><h3>Stufe</h3>${stufeHtml()}</div>
  <button class="los" data-x="los">Los!</button>
  <div class="box"><h3>Bestenliste · ${esc(S.stufen[stufe])}</h3><div id="solo-liste">${listeHtml()}</div></div>
  <div class="box"><details><summary>Regeln, wie die App spielt</summary>${S.regeln||''}</details></div></div>`;
}
function zeigeStart(){ui();laeuft=false;ov.hidden=false;ov.innerHTML=startHtml();ladeListe()}
async function ladeListe(){
  const k=konto();if(!k)return;
  const t=++ladeT;liste=null;malListe();
  try{
    await nachsenden();
    const {F,db,auth}=await import('./fb.js');await auth.authStateReady();
    if(!auth.currentUser||auth.currentUser.isAnonymous)throw new Error('ohne Anmeldung');
    const q=F.query(F.collection(db,'bestenliste'),F.where('spiel','==',S.id),F.where('stufe','==',stufe));
    const r=await F.getDocs(q);if(t!==ladeT)return;
    liste=r.docs.map(d=>d.data()).sort((a,b)=>b.punkte-a.punkte);
  }catch(e){console.warn('Bestenliste',e);if(t===ladeT)liste='fehler'}
  malListe();
}
function malListe(){const el=document.getElementById('solo-liste');if(el)el.innerHTML=listeHtml()}
/* Rekord in die Bestenliste (mit Account); offline → Ausgang, später nachsenden */
async function eintragen(e){
  const {F,db,auth}=await import('./fb.js');await auth.authStateReady();
  const u=auth.currentUser,k=konto();if(!u||u.isAnonymous||!k||k.uid!==u.uid)return false;
  const id=e.spiel+'_'+e.stufe+'_'+u.uid,ref=F.doc(db,'bestenliste',id);
  const alt=await F.getDoc(ref);if(alt.exists()&&alt.data().punkte>=e.punkte)return true;
  await F.setDoc(ref,{spiel:e.spiel,stufe:e.stufe,uid:u.uid,name:String(k.display||k.name||'?').slice(0,20),punkte:e.punkte,t:F.serverTimestamp()});
  return true;
}
async function nachsenden(){
  const aus=ls.get('best-aus')||[];if(!aus.length)return;
  const rest=[];for(const e of aus){try{if(!await eintragen(e))rest.push(e)}catch(x){rest.push(e)}}
  ls.set('best-aus',rest.length?rest:null);
}
function ende(punkte){
  punkte=Math.max(0,Math.round(+punkte||0));laeuft=false;
  const alt=ls.get(bestKey())||0,rekord=punkte>alt;
  if(rekord)ls.set(bestKey(),punkte);
  if(rekord&&konto()){const aus=ls.get('best-aus')||[];aus.push({spiel:S.id,stufe,punkte});ls.set('best-aus',aus)}
  ereignis(`Vorbei – ${punkte} ${S.einheit}${rekord&&alt?' – neuer Rekord!':''}`);
  setTimeout(()=>{
    ov.hidden=false;
    ov.innerHTML=`<div class="in"><div class="kopf"><a href="./" aria-label="Alle Spiele">‹</a><h2>${esc(S.name)}</h2></div>
    <div class="box erg">${rekord&&alt?'<p class="rekord">Neuer Rekord!</p>':''}<b>${punkte}</b>${esc(S.einheit)}${!rekord&&alt?`<p class="k">Dein Rekord: ${alt}</p>`:''}</div>
    <button class="los" data-x="los">Nochmal</button>
    <div class="box"><h3>Stufe</h3>${stufeHtml()}</div>
    <div class="box"><h3>Bestenliste · ${esc(S.stufen[stufe])}</h3><div id="solo-liste">${listeHtml()}</div></div></div>`;
    ladeListe();
    if(rekord&&window.Live&&Live.konfetti&&viel())Live.konfetti();
  },viel()?700:150);
}
function klick(e){
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.st!=null){stufe=+b.dataset.st;ls.set('solo-stufe:'+S.id,stufe);ov.querySelectorAll('[data-st]').forEach(x=>x.classList.toggle('an',+x.dataset.st===stufe));
    ov.querySelectorAll('h3').forEach(x=>{if(/Bestenliste/.test(x.textContent))x.textContent='Bestenliste · '+S.stufen[stufe]});ladeListe();return}
  if(b.dataset.x==='los'){ov.hidden=true;laeuft=true;pausiert=false;ereignis('Los geht’s!');S.start(stufe)}
}
function ereignis(t){const el=document.getElementById('solo-ev');if(el)el.textContent=t}
const viel=()=>ls.get('animationen')!=='wenig';
/* Pause: Tab versteckt → anhalten, Knopf „Weiter“ */
function pause(){if(!laeuft||pausiert)return;pausiert=true;S.pause&&S.pause();
  const d=document.createElement('div');d.id='solo-pause';d.innerHTML='<button>Weiter</button>';document.body.appendChild(d);
  d.querySelector('button').onclick=()=>{d.remove();pausiert=false;S.weiter&&S.weiter()}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')pause()});
function spiel(s){S=s;stufe=Math.min(+(ls.get('solo-stufe:'+s.id)??1),s.stufen.length-1);if(!(stufe>=0))stufe=1;zeigeStart();
  if(konto())nachsenden().catch(()=>{})}
window.Solo={spiel,ende,ereignis,pause,get laeuft(){return laeuft&&!pausiert},get viel(){return viel()},get stufe(){return stufe}};
})();
