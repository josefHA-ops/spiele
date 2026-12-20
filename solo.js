/* Einzelspieler-Spiele: gemeinsamer Rahmen für Brezn-Wurm, Gams-Flucht, Alm-Segler, Kistl-Packer.
   Ab Version 50 (Punkt 4, 20.12.): keine Stufen mehr – jedes Spiel startet leicht und wird mit jedem Level schwerer.
   Solo.spiel({id, name, einheit:'Punkte', regeln:'<p>…</p>', start(stand), stand(), pause(), weiter()})
     start(null) = neuer Lauf, start(stand) = gespeicherten Lauf fortsetzen (stand = was stand() geliefert hat).
     stand() → alles, was das Spiel zum Fortsetzen braucht (wird laufend im Handy gespeichert, muss JSON sein).
   Solo.level(n)          neues Level → Anzeige „Level n“ + kurze Ansage.
   Solo.punkte(n)         aktueller Punktestand (für Pause-Fenster, „Weiterspielen“ und Wertung bei „Aufhören“).
   Solo.ende(punkte)      Lauf vorbei → Ergebnis, Rekord, Bestenliste, „Nochmal“.
   Solo.ereignis(text)    Ereigniszeile.  Solo.laeuft: true, solange gespielt wird (nicht in Pause/Countdown).
   Pause: Knopf ⏸ in der Leiste; automatisch, wenn die App verlassen wird, der Bildschirm ausgeht oder ein Anruf kommt.
   Das Spielfeld ist in der Pause verdeckt, „Weiter“ startet mit 3-2-1.
   Speichern: solo-lauf:<id> im Handy (übersteht Schließen und Neustart). Beim Öffnen: „Weiterspielen“ oder „Neues Spiel“.
   Ein Lauf zählt genau einmal für die Bestenliste (beim Ende, bei „Aufhören“ oder wenn er durch „Neues Spiel“ verworfen wird).
   Bestenliste: eine je Spiel, mit Account in Firestore bestenliste/<spiel>_<uid> (nur eigener, nur besserer Wert),
   ohne Account nur auf diesem Handy (best:<spiel>). Offline erreichte Rekorde werden später nachgeschickt (best-aus2).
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
#solo .los{display:block;width:100%;min-height:60px;margin:4px 0 12px;border-radius:30px;border:0;background:#2fb35a;color:#fff;font:700 24px Fredoka,system-ui,sans-serif;cursor:pointer}
#solo .los small{display:block;font:500 15px Fredoka,system-ui,sans-serif;opacity:.9;margin-top:-4px}
#solo .alt{display:block;width:100%;min-height:48px;margin:0 0 12px;border-radius:24px;border:2px solid #ffffff80;background:none;color:#fff;font:600 18px Fredoka,system-ui,sans-serif;cursor:pointer}
#solo ol{margin:0;padding:0;list-style:none}
#solo li{display:flex;gap:8px;padding:6px 4px;border-bottom:1px solid #ffffff1f}#solo li:last-child{border:0}
#solo li b{width:28px;text-align:right;opacity:.7}#solo li span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#solo li i{font-style:normal;font-weight:700}
#solo li small{opacity:.7;align-self:center}
#solo li.ich{color:#ffd54a}
#solo .k{opacity:.75;font-size:15px;margin:4px 0 0}
#solo .erg{text-align:center;font-size:20px}#solo .erg b{display:block;font-size:56px;line-height:1.1}
#solo .rekord{color:#ffd54a;font-weight:700;font-size:22px;text-align:center;margin:0 0 6px}
#solo details p{margin:6px 0}
#solo-ev{display:flex;align-items:center;gap:8px;min-height:46px;padding:3px 6px 3px 8px;background:#0c2340;color:#fff;font:500 15px/20px Fredoka,system-ui,sans-serif}
#solo-ev .lv{flex:none;background:#ffd54a;color:#2a1d00;border-radius:14px;padding:3px 10px;font-weight:700}
#solo-ev .tx{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#solo-ev .ps{flex:none;min-height:40px;min-width:92px;border-radius:20px;border:2px solid #fff;background:#ffffff26;color:#fff;font:700 17px Fredoka,system-ui,sans-serif;cursor:pointer}
#solo-ev .ps[hidden]{display:none}
#solo-pause{position:fixed;inset:0;z-index:62;background:#0c2340;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:20px;text-align:center;font:18px/1.4 Fredoka,system-ui,sans-serif}
#solo-pause h2{margin:0;font-size:34px}#solo-pause p{margin:0;opacity:.9}
#solo-pause button{min-height:60px;min-width:220px;padding:0 30px;border-radius:30px;border:0;background:#2fb35a;color:#fff;font:700 24px Fredoka,system-ui,sans-serif;cursor:pointer}
#solo-pause button.alt{min-height:48px;background:none;border:2px solid #ffffff80;font-size:18px}
#solo-pause .cd{font-size:120px;font-weight:700;line-height:1}
#solo-lvl{position:fixed;left:50%;top:38%;z-index:57;transform:translate(-50%,-50%);background:#0c2340e6;color:#ffd54a;border:3px solid #ffd54a;border-radius:20px;padding:10px 26px;font:700 32px Fredoka,system-ui,sans-serif;pointer-events:none;white-space:nowrap}
`;
let S=null,ov=null,laeuft=false,pausiert=false,liste=null,ladeT=0,lvl=1,pkt=0,lauf=null,speicherT=0,cdT=0;
const konto=()=>(window.Auth&&Auth.konto)||null;
const bestKey=()=>'best:'+S.id,laufKey=()=>'solo-lauf:'+S.id;
const viel=()=>ls.get('animationen')!=='wenig';
const neueId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function ui(){
  if(ov)return;
  const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  ov=document.createElement('div');ov.id='solo';document.body.appendChild(ov);
  const ev=document.createElement('div');ev.id='solo-ev';
  ev.innerHTML='<span class="lv">Level 1</span><span class="tx">–</span><button class="ps" hidden aria-label="Pause">⏸ Pause</button>';
  const h=document.querySelector('header');if(h)h.after(ev);else document.body.prepend(ev);
  ev.querySelector('.ps').onclick=()=>pause();
  ov.addEventListener('click',klick);
}
function psKnopf(){const b=document.querySelector('#solo-ev .ps');if(b)b.hidden=!laeuft}
function listeHtml(){
  const k=konto(),eig=ls.get(bestKey());
  if(!k)return`<p>${eig?`Dein Rekord auf diesem Handy: <b>${eig}</b> ${esc(S.einheit)}`:'Noch kein Rekord auf diesem Handy.'}</p><p class="k">Mit Account erscheinst du in der Bestenliste der Familie.</p>`;
  if(liste===null)return'<p class="k">Lade Bestenliste …</p>';
  if(liste==='fehler')return`<p>${eig?`Dein Rekord: <b>${eig}</b> ${esc(S.einheit)}`:''}</p><p class="k">Die Bestenliste braucht Internet.</p>`;
  if(!liste.length)return'<p class="k">Noch keine Einträge – sei der Erste!</p>';
  return`<ol>${liste.slice(0,10).map((e,i)=>`<li class="${e.uid===k.uid?'ich':''}"><b>${i+1}.</b><span>${esc(e.name)}</span>${e.level?`<small>Level ${e.level}</small>`:''}<i>${e.punkte}</i></li>`).join('')}</ol>`;
}
const listeBox=()=>`<div class="box"><h3>Bestenliste</h3><div id="solo-liste">${listeHtml()}</div></div>`;
function startHtml(){
  const g=ls.get(laufKey());
  return`<div class="in"><div class="kopf"><a href="./" aria-label="Alle Spiele">‹</a><h2>${esc(S.name)}</h2></div>
  ${g&&g.stand?`<button class="los" data-x="weiter">Weiterspielen<small>Level ${g.level||1} · ${g.punkte||0} ${esc(S.einheit)}</small></button><button class="alt" data-x="neu">Neues Spiel</button>`
    :`<button class="los" data-x="los">Los!</button>`}
  <p class="k" style="margin:-4px 0 12px">Du startest leicht – mit jedem Level wird es schwerer.</p>
  ${listeBox()}
  <div class="box"><details><summary>Regeln, wie die App spielt</summary>${S.regeln||''}</details></div></div>`;
}
function zeigeStart(){ui();laeuft=false;psKnopf();ov.hidden=false;ov.innerHTML=startHtml();ladeListe()}
async function ladeListe(){
  const k=konto();if(!k)return;
  const t=++ladeT;liste=null;malListe();
  try{
    await nachsenden();
    const {F,db,auth,R}=await import('./fb.js');await auth.authStateReady();
    if(!auth.currentUser||auth.currentUser.isAnonymous)throw new Error('ohne Anmeldung');
    const r=await F.getDocs(F.query(F.collection(db,'bestenliste'),F.where('spiel','==',S.id)));if(t!==ladeT)return;
    let mem={};try{mem=(await F.get(R('members'))).val()||{}}catch(x){}   // Ticket 9: Accounts ohne Google-Anmeldung nicht zeigen
    liste=r.docs.map(d=>d.data()).filter(e=>!mem[e.uid]||mem[e.uid].g||e.uid===auth.currentUser.uid).sort((a,b)=>b.punkte-a.punkte);
  }catch(e){console.warn('Bestenliste',e);if(t===ladeT)liste='fehler'}
  malListe();
}
function malListe(){const el=document.getElementById('solo-liste');if(el)el.innerHTML=listeHtml()}
/* Rekord in die Bestenliste (mit Account); offline → Ausgang, später nachsenden */
async function eintragen(e){
  const {F,db,auth}=await import('./fb.js');await auth.authStateReady();
  const u=auth.currentUser,k=konto();if(!u||u.isAnonymous||!k||k.uid!==u.uid)return false;
  const ref=F.doc(db,'bestenliste',e.spiel+'_'+u.uid);
  const alt=await F.getDoc(ref);if(alt.exists()&&alt.data().punkte>=e.punkte)return true;
  await F.setDoc(ref,{spiel:e.spiel,uid:u.uid,name:String(k.display||k.name||'?').slice(0,20),punkte:e.punkte,level:Math.max(1,Math.min(999,e.level|0)),t:F.serverTimestamp()});
  return true;
}
async function nachsenden(){
  const aus=ls.get('best-aus2')||[];if(!aus.length)return;
  const rest=[];for(const e of aus){try{if(!await eintragen(e))rest.push(e)}catch(x){rest.push(e)}}
  ls.set('best-aus2',rest.length?rest:null);
}
/* Ein Lauf wird genau einmal gewertet (Lauf-Kennung in solo-gezaehlt) */
function werten(id,punkte,level){
  const alt=ls.get(bestKey())||0,gez=ls.get('solo-gezaehlt')||[];
  if(id&&gez.includes(id))return{rekord:false,alt};
  if(id){gez.push(id);ls.set('solo-gezaehlt',gez.slice(-30))}
  const rekord=punkte>alt;
  if(rekord)ls.set(bestKey(),punkte);
  if(rekord&&konto()){const aus=ls.get('best-aus2')||[];aus.push({spiel:S.id,punkte,level});ls.set('best-aus2',aus)}
  return{rekord,alt};
}
function ende(punkte){
  punkte=Math.max(0,Math.round(+punkte||0));laeuft=false;pausiert=false;psKnopf();clearInterval(speicherT);clearTimeout(cdT);
  document.getElementById('solo-pause')?.remove();
  const {rekord,alt}=werten(lauf,punkte,lvl);ls.set(laufKey(),null);lauf=null;
  ereignis(`Vorbei – ${punkte} ${S.einheit}${rekord&&alt?' – neuer Rekord!':''}`);
  setTimeout(()=>{
    ov.hidden=false;
    ov.innerHTML=`<div class="in"><div class="kopf"><a href="./" aria-label="Alle Spiele">‹</a><h2>${esc(S.name)}</h2></div>
    <div class="box erg">${rekord&&alt?'<p class="rekord">Neuer Rekord!</p>':''}<b>${punkte}</b>${esc(S.einheit)} · Level ${lvl}${!rekord&&alt?`<p class="k">Dein Rekord: ${alt}</p>`:''}</div>
    <button class="los" data-x="los">Nochmal</button>
    ${listeBox()}</div>`;
    ladeListe();
    if(rekord&&window.Live&&Live.konfetti&&viel())Live.konfetti();
  },viel()?700:150);
}
/* laufend speichern (alle 2 s, bei jedem Level und jeder Pause) */
function speichern(){
  if(!laeuft||!S.stand||!lauf)return;
  try{const st=S.stand();if(st)ls.set(laufKey(),{id:lauf,level:lvl,punkte:pkt,stand:st,t:Date.now()})}catch(e){console.warn('Speichern',e)}
}
function beginne(stand,id,level,punkte){
  ov.hidden=true;laeuft=true;pausiert=false;lauf=id;lvl=level||1;pkt=punkte||0;zeigLevel();psKnopf();
  clearInterval(speicherT);speicherT=setInterval(speichern,2000);
  if(stand){pausiert=true;S.start(stand);ereignis('Gespeicherter Lauf geladen');countdown()}
  else{ereignis('Los geht’s!');S.start(null);speichern()}
}
function klick(e){
  const b=e.target.closest('button');if(!b)return;
  const x=b.dataset.x;
  if(x==='los')return beginne(null,neueId(),1,0);
  if(x==='weiter'){const g=ls.get(laufKey());if(!g||!g.stand)return zeigeStart();return beginne(g.stand,g.id,g.level,g.punkte)}
  if(x==='neu'){   // alten Lauf verwerfen – er zählt (einmal) mit seinem Stand für die Bestenliste
    const g=ls.get(laufKey());ls.set(laufKey(),null);
    if(g){werten(g.id,Math.max(0,g.punkte|0),g.level||1);if(konto())nachsenden().catch(()=>{})}
    return beginne(null,neueId(),1,0);
  }
}
function ereignis(t){const el=document.querySelector('#solo-ev .tx');if(el)el.textContent=t}
function zeigLevel(){const el=document.querySelector('#solo-ev .lv');if(el)el.textContent='Level '+lvl}
function level(n){
  n=Math.max(1,n|0);if(n===lvl)return;lvl=n;zeigLevel();ereignis(`Level ${n} – jetzt wird’s schwerer!`);speichern();
  if(!viel())return;
  document.getElementById('solo-lvl')?.remove();
  const d=document.createElement('div');d.id='solo-lvl';d.textContent='Level '+n;document.body.appendChild(d);
  d.animate([{transform:'translate(-50%,-50%) scale(.5)',opacity:0},{transform:'translate(-50%,-50%) scale(1.1)',opacity:1,offset:.25},{transform:'translate(-50%,-50%) scale(1)',opacity:1,offset:.75},{transform:'translate(-50%,-50%) scale(1)',opacity:0}],{duration:1300,fill:'forwards'}).onfinish=()=>d.remove();
  setTimeout(()=>d.remove(),1600);
}
/* Pause: Spielfeld ganz verdeckt; „Weiter“ → 3-2-1 */
function fenster(){let d=document.getElementById('solo-pause');if(!d){d=document.createElement('div');d.id='solo-pause';document.body.appendChild(d)}return d}
function pause(){
  if(!laeuft)return;speichern();clearTimeout(cdT);
  if(!pausiert){pausiert=true;S.pause&&S.pause()}
  const d=fenster();
  d.innerHTML=`<h2>Pause</h2><p>Level ${lvl} · ${pkt} ${esc(S.einheit)}</p><p class="k">Dein Lauf ist gespeichert.</p><button data-p="weiter">▶ Weiter</button><button class="alt" data-p="aufhoeren">Aufhören (zählt)</button>`;
  d.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.p==='weiter')countdown();if(b.dataset.p==='aufhoeren')ende(pkt)};
}
function countdown(){
  const d=fenster();d.onclick=null;let n=3;clearTimeout(cdT);
  const zeig=()=>{if(n===0){d.remove();pausiert=false;S.weiter&&S.weiter();ereignis('Weiter geht’s!');return}
    d.innerHTML=`<p>Level ${lvl} · ${pkt} ${esc(S.einheit)}</p><div class="cd">${n}</div><p>Mach dich bereit …</p>`;n--;cdT=setTimeout(zeig,800)};
  zeig();
}
/* App verlassen, Bildschirm aus, Anruf → automatisch Pause */
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')pause()});
addEventListener('pagehide',()=>{if(laeuft)pause()});
addEventListener('blur',()=>{if(laeuft&&!pausiert)pause()});
/* Umstellung auf Version 50: alte Stufen-Rekorde und Stufenwahl entfernen (einmalig je Spiel) */
function aufraeumen(id){
  if(ls.get('solo-v2:'+id))return;
  for(let i=0;i<3;i++)localStorage.removeItem('best:'+id+':'+i);
  localStorage.removeItem('solo-stufe:'+id);localStorage.removeItem('best-aus');ls.set('solo-v2:'+id,1);
}
function spiel(s){S=s;aufraeumen(s.id);zeigeStart();if(konto())nachsenden().catch(()=>{})}
window.Solo={spiel,ende,ereignis,pause,level,punkte(n){pkt=Math.max(0,Math.round(+n||0))},
  get laeuft(){return laeuft&&!pausiert},get viel(){return viel()},get lv(){return lvl}};   // Level abfragen: Solo.lv (Solo.level(n) setzt es)
})();
