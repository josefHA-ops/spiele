/* Einzelspieler-Spiele: gemeinsamer Rahmen für Wurm, Flucht, Segler, Kisten-Packer.
   Ab Version 50 (Punkt 4, 20.12.): keine Stufen mehr – jedes Spiel startet leicht und wird mit jedem Level schwerer.
   Solo.spiel({id, name, einheit:'Punkte', regeln:'<p>…</p>', start(stand), stand(), pause(), weiter()})
     start(null) = neuer Lauf, start(stand) = gespeicherten Lauf fortsetzen (stand = was stand() geliefert hat).
     stand() → alles, was das Spiel zum Fortsetzen braucht (wird laufend im Handy gespeichert, muss JSON sein).
   Solo.level(n)          neues Level → Anzeige „Level n“ + kurze Ansage.
   Solo.punkte(n)         aktueller Punktestand (für Pause-Fenster, „Weiterspielen“ und Wertung bei „Aufhören“).
   Solo.ende(punkte)      Lauf vorbei → Ergebnis, Rekord, Bestenliste, „Nochmal“.
   sprung(rekord)         optional: {lv, p, text} = ab hier darf man starten (text = Knopf), sonst null → start(null, {lv,p}).
   Grübel-Spiele (stufen.js): Level und Punkte bleiben (stufe:<id>), start(null, {lv,p,n}) beginnt dort; Solo.punkte(p, n) merkt n mit.
   Tagesaufgabe (#aufgabe<Level>): eigener Lauf auf genau diesem Level, zählt nur für die Aufgabe; Solo.geloest() = Rätsel fertig.
   gruss(konto)           optional: kleiner Gruß im Ergebnis-Fenster (HTML), ohne Wirkung auf die Punkte.
   Solo.ereignis(text)    Ereigniszeile.  Solo.laeuft: true, solange gespielt wird (nicht in Pause/Countdown).
   Pause: Knopf ⏸ in der Leiste; automatisch, wenn die App verlassen wird, der Bildschirm ausgeht oder ein Anruf kommt.
   Das Spielfeld ist in der Pause verdeckt, „Weiter“ startet mit 3-2-1: durchsichtige Zahl, das Feld ist dabei schon zu sehen (Josef 25.12.).
   Solo.tot(stelle, bild) gleich beim Sturz aufrufen: ab da lässt sich der gespeicherte Lauf nicht mehr weiterspielen, nur noch werten.
   Speichern: solo-lauf:<id> im Handy (übersteht Schließen und Neustart). Beim Öffnen: „Weiterspielen“ oder „Neues Spiel“.
   Ein Lauf zählt genau einmal für die Bestenliste (beim Ende, bei „Aufhören“ oder wenn er durch „Neues Spiel“ verworfen wird).
   Bestenliste: eine je Spiel, mit Account in Firestore bestenliste/<spiel>_<uid> (nur eigener, nur besserer Wert),
   ohne Account nur auf diesem Handy (best:<spiel>). Offline erreichte Rekorde werden später nachgeschickt (best-aus2).
   Rekord-Hinweis (Josef 21.12., Nr. 7): unter der Leiste „Nächster: Steffi 42“ (auch „Dein Rekord“); beim Überholen kurzes Blinken, dann der
   Nächste; als neue Nummer 1 goldenes Band. Pause und Start zeigen alle Rekorde; am Ende sind neu Überholte markiert.
   Solo.tote() / Solo.tot(wert, bild): letzte 20 Fehlversuche (Stelle im Spiel) auf dem Handy, damit ein Spiel „hier bist du schon gescheitert“ zeichnen kann.
   Kein Ton. „Animationen wenig“ (Mein Bereich) gibt es als Solo.viel. */
(()=>{
const ls={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const CSS=`
#solo{position:fixed;inset:0;z-index:60;background:#0c2340;color:#fff;overflow:auto;padding:14px 14px 30px;font:17px/1.4 Atkinson Hyperlegible Next,system-ui,sans-serif}
#solo[hidden]{display:none}
#solo .in{max-width:520px;margin:auto}
#solo .kopf{display:flex;align-items:center;gap:10px;margin:0 0 10px}
#solo .kopf a{color:#fff;text-decoration:none;font-size:30px;line-height:1;padding:4px 10px 4px 0}
#solo h2{margin:0;font-size:28px}
#solo .kopf .pb{margin-left:auto;flex:none;width:46px;height:46px;padding:0;border:0;border-radius:50%;background:none;cursor:pointer}
#solo .box{background:#ffffff14;border-radius:16px;padding:12px;margin:0 0 12px}
#solo h3{margin:0 0 8px;font-size:19px}
#solo .regel summary{display:flex;align-items:center;justify-content:center;min-height:48px;margin:0 0 12px;border-radius:24px;background:#ffd54a;color:#2a1d00;font-weight:700;font-size:19px;list-style:none;cursor:pointer}
#solo .regel summary::-webkit-details-marker{display:none}
#solo .los{display:block;width:100%;min-height:60px;margin:4px 0 12px;border-radius:30px;border:0;background:#2fb35a;color:#fff;font:700 24px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}
#solo .los small{display:block;font:500 15px Atkinson Hyperlegible Next,system-ui,sans-serif;opacity:.9;margin-top:-4px}
#solo a.los{display:flex;align-items:center;justify-content:center;text-decoration:none}
#solo .alt{display:block;width:100%;min-height:48px;margin:0 0 12px;border-radius:24px;border:2px solid #ffffff80;background:none;color:#fff;font:600 18px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}
#solo ol{margin:0;padding:0;list-style:none}
#solo li{display:flex;gap:8px;padding:6px 4px;border-bottom:1px solid #ffffff1f}#solo li:last-child{border:0}
#solo li b{width:28px;text-align:right;opacity:.7}#solo li span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#solo li i{font-style:normal;font-weight:700}
#solo li small{opacity:.7;align-self:center}
#solo li.ich{color:#ffd54a}
#solo li .an-mini{min-height:36px;margin:-6px 0;padding:0 10px;border:0;border-radius:18px;background:#e0a100;color:#fff;font:700 14px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer;align-self:center}
#solo .k{opacity:.75;font-size:15px;margin:4px 0 0}
#solo .erg{text-align:center;font-size:20px}#solo .erg b{display:block;font-size:56px;line-height:1.1}
#solo .rekord{color:#ffd54a;font-weight:700;font-size:22px;text-align:center;margin:0 0 6px}
#solo details p{margin:6px 0}
#solo .seg{display:flex;gap:8px}#solo .seg button{flex:1;min-height:52px;border-radius:14px;border:2px solid #ffffff60;background:none;color:#fff;font:600 17px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}
#solo .seg button.an{background:#ffd54a;border-color:#ffd54a;color:#2a1d00}
#solo-ev{display:flex;align-items:center;gap:8px;min-height:46px;padding:3px 6px 3px 8px;background:#0c2340;color:#fff;font:500 15px/20px Atkinson Hyperlegible Next,system-ui,sans-serif}
#solo-ev .lv{flex:none;background:#ffd54a;color:#2a1d00;border-radius:14px;padding:3px 10px;font-weight:700}
#solo-ev .tx{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#solo-ev .ps{flex:none;min-height:40px;min-width:48px;border-radius:20px;border:2px solid #fff;background:#ffffff26;color:#fff;font:700 17px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}
#solo-ev .ps[hidden]{display:none}
#solo-pause{position:fixed;inset:0;z-index:62;background:#0c2340;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:20px;text-align:center;font:18px/1.4 Atkinson Hyperlegible Next,system-ui,sans-serif}
#solo-pause h2{margin:0;font-size:34px}#solo-pause p{margin:0;opacity:.9}
#solo-pause button{min-height:60px;min-width:220px;padding:0 30px;border-radius:30px;border:0;background:#2fb35a;color:#fff;font:700 24px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}
#solo-pause button.alt{min-height:48px;background:none;border:2px solid #ffffff80;font-size:18px}
#solo-pause.zaehlt{background:none}
#solo-pause .cd{font-size:190px;font-weight:700;line-height:1;opacity:.38;-webkit-text-stroke:3px #0c2340;paint-order:stroke fill}
#solo-ev .lv{font-size:13px;padding:2px 8px}
#solo-ev .mn{flex:none;min-height:40px;min-width:44px;border-radius:20px;border:2px solid #ffffffb0;background:none;color:#fff;font:600 20px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}
#solo-lvl{position:fixed;inset:0;z-index:57;pointer-events:none;box-shadow:inset 0 0 0 6px #ffd54a,inset 0 0 28px 10px #ffb300b0;opacity:0}
#solo-ziel{display:flex;align-items:center;justify-content:center;gap:8px;min-height:26px;padding:0 8px;background:#0c2340;color:#cfe3ff;font:600 14px/22px Atkinson Hyperlegible Next,system-ui,sans-serif;border-top:1px solid #ffffff1f}
#solo-ziel b{color:#fff}#solo-ziel.ueb{background:#ffd54a;color:#2a1d00;animation:soloBl .45s 3}#solo-ziel.nr1{background:#ffd54a;color:#2a1d00;font-size:16px;font-weight:700}
@keyframes soloBl{50%{opacity:.35}}
#solo li.ueb i::before{content:'überholt ';font:500 12px Atkinson Hyperlegible Next,system-ui,sans-serif;opacity:.8;color:#7be08f}
#solo-pause .rg{width:100%;max-width:340px;max-height:34vh;overflow:auto;text-align:left;background:#ffffff14;border-radius:14px;padding:6px 10px;font-size:16px}
#solo-pause .rg{list-style:none;margin:0}#solo-pause .rg li{display:flex;gap:8px;padding:4px 0;border-bottom:1px solid #ffffff1f}#solo-pause .rg li span{flex:1}#solo-pause .rg li i{font-style:normal;font-weight:700}
#solo-pause .rg li.du{color:#ffd54a;font-weight:700}
#solo-pause .tk{min-height:44px;font-size:16px;border:0;background:none;text-decoration:underline;min-width:0}
`;
let ziele=[],zNext=0,zEig=0,zBlink=0,zBand=0,markVon=null,S=null,ov=null,laeuft=false,pausiert=false,liste=null,ladeT=0,lvl=1,pkt=0,lauf=null,speicherT=0,cdT=0;
const konto=()=>(window.Auth&&Auth.konto)||null;
/* Ticket 20: Varianten (z. B. Wurm „Wand = tot“ / „Durch die Wand“) mit getrennter Bestenliste und eigenem gespeicherten Lauf.
   Steckbrief: varianten:{titel, liste:[[id,'Text'],…]} – die erste Variante behält die bisherige Liste (Kennung = Spiel-Id). */
const varIds=()=>S&&S.varianten?S.varianten.liste.map(x=>x[0]):[];
const variante=()=>{if(!S||!S.varianten)return null;const v=ls.get('solo-var:'+S.id);return varIds().includes(v)?v:varIds()[0]};
const listId=()=>{const v=variante();return !v||v===varIds()[0]?S.id:S.id+'-'+v};
const bestKey=()=>'best:'+listId(),laufKey=()=>'solo-lauf:'+listId();
const viel=()=>true;   // Josef 25.12.: immer viele Animationen
const nachLv=()=>Stufen.LEVEL.includes(S.id),bleibt=()=>Stufen.BLEIBT.includes(S.id);
const lvZeigen=()=>!S.ohneLevel;   // Merkfolge: keine Level-Angabe (Josef 30.12.)
const zeigW=w=>nachLv()?(w<Stufen.BASIS?w+' Punkte':Stufen.text(w)):w;           // Wert aus Bestenliste/Rekord anzeigen
const jetztW=()=>nachLv()?Stufen.wert(lvl,pkt):pkt; // Wert des laufenden Spiels
let aufg=0;                                         // Level der Tagesaufgabe, solange dieser Lauf läuft
const AUF=()=>{const m=/^#aufgabe(\d+)$/.exec(location.hash);return m&&nachLv()?+m[1]:0};
/* Gemerkter Stand der Grübel-Spiele: nie zurück, nur vorwärts */
const stufeKey=()=>'stufe:'+S.id;
const stufe=()=>ls.get(stufeKey())||{lv:1,p:0,n:0};
function merke(lv,p,n){
  if(!bleibt()||aufg)return;const a=stufe(),neu={lv:Math.max(a.lv,lv|0),p:Math.max(a.p,p|0),n:Math.max(a.n||0,n|0)};
  if(neu.lv!==a.lv||neu.p!==a.p||neu.n!==(a.n||0)){ls.set(stufeKey(),neu)}
}
const neuerLauf=()=>{const s=bleibt()?stufe():{lv:1,p:0};beginne(null,neueId(),s.lv,s.p)};
/* Leichte Level überspringen (Josef 24.12., Segler): je nach eigenem Rekord, auch vom anderen Handy */
function sprung(){
  if(!S.sprung)return null;const k=konto(),e=k&&Array.isArray(liste)&&liste.find(x=>x.uid===k.uid);
  return S.sprung(Math.max(ls.get(bestKey())||0,e?e.punkte|0:0));
}
const sprungHtml=()=>{const s=sprung();return s?`<button class="alt" data-x="sprung">${esc(s.text)}</button>`:''};
const sprungPlatz=nochmal=>S.sprung?`<div id="solo-sprung"${nochmal?' data-nochmal':''}>${sprungHtml()}</div>`:'';
function sprungLauf(){const s=sprung();if(!s)return neuerLauf();beginne(null,neueId(),s.lv,s.p,s)}
function verwerfen(){   // gespeicherter Lauf zählt (einmal) mit seinem Stand für die Bestenliste
  const g=ls.get(laufKey());ls.set(laufKey(),null);
  if(g){werten(g.id,Math.max(0,g.punkte|0),g.level||1);if(konto())nachsenden().catch(()=>{})}
}
function aufgabeStarten(){aufg=AUF();beginne(null,neueId(),bleibt()?aufg:1,0)}
const neueId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function ui(){
  if(ov)return;
  const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  ov=document.createElement('div');ov.id='solo';document.body.appendChild(ov);
  const ev=document.createElement('div');ev.id='solo-ev';
  ev.innerHTML='<span class="lv">Level 1</span><span class="tx">–</span><button class="ps" hidden aria-label="Pause">⏸</button><button class="mn" aria-label="Menü: Fehler melden / Idee">☰</button>';
  const h=document.querySelector('header');if(h)h.after(ev);else document.body.prepend(ev);
  ev.querySelector('.ps').onclick=()=>pause();
  ev.querySelector('.mn').onclick=()=>{if(laeuft)pause();ticket()};   /* Ticket 19: wie in den Online-Spielen, Antippen pausiert */
  ov.addEventListener('click',klick);
}
function psKnopf(){const b=document.querySelector('#solo-ev .ps');if(b)b.hidden=!laeuft}
function listeHtml(){
  const k=konto(),eig=ls.get(bestKey());
  const ein=nachLv()?'':' '+esc(S.einheit);
  if(!k)return`<p>${eig?`Dein Rekord auf diesem Handy: <b>${zeigW(eig)}</b>${ein}`:'Noch kein Rekord auf diesem Handy.'}</p>`;
  if(liste===null)return'<p class="k">Lade Bestenliste …</p>';
  if(liste==='fehler')return`<p>${eig?`Dein Rekord: <b>${zeigW(eig)}</b>${ein}`:''}</p><p class="k">Die Bestenliste braucht Internet.</p>`;
  if(!liste.length)return'<p class="k">Noch keine Einträge – sei der Erste!</p>';
  const platz=e=>1+liste.filter(x=>x.punkte>e.punkte).length;   // Josef 20.12.: gleiche Punkte = gleicher Platz
  return`<ol>${liste.map(e=>`<li class="${e.uid===k.uid?'ich':markVon&&e.uid!==k.uid&&e.punkte<markVon.bis&&e.punkte>=markVon.von?'ueb':''}"><b>${platz(e)}.</b><span>${esc(e.name)}</span>${nachLv()?`<small>${Stufen.punkte(e.punkte)} P.</small><i>Level ${Stufen.lv(e.punkte)}</i>`:`${e.level?`<small>Level ${e.level}</small>`:''}<i>${e.punkte}</i>`}${e.uid===k.uid?`<button class="an-mini" data-x="angeben" data-w="${e.punkte}" data-p="${platz(e)}" aria-label="Mit diesem Rekord angeben">Angeben</button>`:''}</li>`).join('')}</ol>`;
}
const listeBox=()=>`<div class="box"><h3>Bestenliste${konto()?'':' '+I.knopf('Mit Account erscheinst du in der Bestenliste.')}</h3><div id="solo-liste">${listeHtml()}</div></div>`;
function varHtml(){
  if(!S.varianten)return'';const v=variante();
  return`<div class="box var"><h3>${esc(S.varianten.titel||'Spielart')} ${I.knopf('Jede Spielart hat ihre eigene Bestenliste.')}</h3><div class="seg">${S.varianten.liste.map(([id,t])=>`<button data-v="${esc(id)}" class="${id===v?'an':''}" aria-pressed="${id===v}">${esc(t)}</button>`).join('')}</div></div>`;
}
function startHtml(){
  const g=ls.get(laufKey());
  return`<div class="in"><div class="kopf"><a href="./" aria-label="Alle Spiele">‹</a><h2>${esc(S.name)}</h2><button class="pb" data-x="bilder" aria-label="Profilbilder"><svg viewBox="0 0 40 40" width="100%" height="100%"><circle cx="20" cy="20" r="20" fill="#ffd54a"/><circle cx="20" cy="16" r="7" fill="#6b4a2f"/><path d="M7 35q3-12 13-12t13 12q-13 9-26 0z" fill="#6b4a2f"/></svg></button></div>
  ${varHtml()}
  ${g&&g.stand?`<button class="los" data-x="weiter">Weiterspielen<small>${lvZeigen()?`Level ${g.level||1} · `:''}${g.punkte||0} ${esc(S.einheit)}</small></button><button class="alt" data-x="neu">Neues Spiel</button>`
    :`<button class="los" data-x="los">Los!${bleibt()&&stufe().lv>1?`<small>Level ${stufe().lv}</small>`:''}</button>`}
  ${sprungPlatz()}
  <details class="regel"><summary>📖 Regeln</summary><div class="box">${S.regeln||''}</div></details>

  ${listeBox()}${S.extra||''}
  </div>`;
}
function zeigeStart(){const g=ls.get(laufKey());if(g&&!g.stand)verwerfen();ui();laeuft=false;markVon=null;zielAus();psKnopf();ov.hidden=false;ov.innerHTML=startHtml();ladeListe();import('./profilbild/frei.js').then(P=>P.laden()).catch(e=>console.warn('Profilbilder',e))}
async function ladeListe(){
  const k=konto();if(!k)return;
  const t=++ladeT;liste=null;malListe();
  try{
    await nachsenden();
    const {F,db,auth,R}=await import('./fb.js');await auth.authStateReady();
    if(!auth.currentUser||auth.currentUser.isAnonymous)throw new Error('ohne Anmeldung');
    const r=await F.getDocs(F.query(F.collection(db,'bestenliste'),F.where('spiel','==',listId())));if(t!==ladeT)return;
    let mem={};try{mem=(await F.get(R('members'))).val()||{}}catch(x){}   // Ticket 9: Accounts ohne Google-Anmeldung nicht zeigen
    liste=r.docs.map(d=>d.data()).filter(e=>!mem[e.uid]||mem[e.uid].g||e.uid===auth.currentUser.uid).filter(e=>!Stufen.alt(e.spiel,e.punkte)).map(e=>nachLv()?{...e,punkte:Stufen.zahl(e)}:e).sort((a,b)=>b.punkte-a.punkte||Stufen.seit(a)-Stufen.seit(b));
    const ich=nachLv()&&liste.find(e=>e.uid===auth.currentUser.uid);   // anderes Handy / Stand von früher übernehmen
    if(ich){if(ich.punkte>(ls.get(bestKey())||0))ls.set(bestKey(),ich.punkte);merke(Stufen.lv(ich.punkte),Stufen.punkte(ich.punkte));
      if(!ov.hidden&&!laeuft){const s=ov.querySelector('[data-x=los]:not([data-nochmal])');if(s&&bleibt()&&stufe().lv>1)s.innerHTML=`Los!<small>Level ${stufe().lv}</small>`}}
  }catch(e){console.warn('Bestenliste',e);if(t===ladeT)liste='fehler'}
  malListe();
}
function malListe(){const el=document.getElementById('solo-liste');if(el)el.innerHTML=listeHtml();
  const sp=document.getElementById('solo-sprung');if(sp)sp.innerHTML=sprungHtml()}
/* Rekord in die Bestenliste (mit Account); offline → Ausgang, später nachsenden */
async function eintragen(e){
  const {F,db,auth}=await import('./fb.js');await auth.authStateReady();
  const u=auth.currentUser,k=konto();if(!u||u.isAnonymous||!k||k.uid!==u.uid)return false;
  const ref=F.doc(db,'bestenliste',e.spiel+'_'+u.uid);
  const alt=await F.getDoc(ref);if(alt.exists()&&(Stufen.LEVEL.includes(e.spiel)?Stufen.zahl(alt.data()):alt.data().punkte)>=e.punkte)return true;
  await F.setDoc(ref,{spiel:e.spiel,uid:u.uid,name:String(k.display||k.name||'?').slice(0,20),punkte:e.punkte,level:Math.max(1,Math.min(999,e.level|0)),t:F.serverTimestamp()});
  return true;
}
let sendet=Promise.resolve();   // nacheinander, sonst schicken zwei Aufrufe denselben Eintrag
const nachsenden=()=>sendet=sendet.then(senden,senden);
async function senden(){
  const aus=ls.get('best-aus2')||[];if(!aus.length)return;
  const weg=new Set();for(const e of aus){try{if(await eintragen(e))weg.add(JSON.stringify(e))}catch(x){}}
  const rest=(ls.get('best-aus2')||[]).filter(e=>!weg.has(JSON.stringify(e)));   // inzwischen Vorgemerktes bleibt
  ls.set('best-aus2',rest.length?rest:null);
}
/* Profilbilder freischalten (profilbild/frei.js) */
const freischalten=(l,p)=>{const id=S.id;import('./profilbild/frei.js').then(P=>P.solo(id,l,p)).catch(e=>console.warn('Profilbilder',e))};
/* Ein Lauf wird genau einmal gewertet (Lauf-Kennung in solo-gezaehlt) */
function werten(id,punkte,level){
  const a0=ls.get(bestKey())||0,alt=nachLv()&&a0&&a0<Stufen.BASIS?Stufen.wert(1,a0):a0,gez=ls.get('solo-gezaehlt')||[];
  if(id&&gez.includes(id))return{rekord:false,alt};
  if(id){gez.push(id);ls.set('solo-gezaehlt',gez.slice(-30))}
  freischalten(level,punkte);
  if(nachLv()){merke(level,punkte);punkte=Stufen.wert(level,punkte)}
  const rekord=punkte>alt;
  if(rekord)ls.set(bestKey(),punkte);
  if(rekord&&konto()){const aus=ls.get('best-aus2')||[];aus.push({spiel:listId(),punkte,level});ls.set('best-aus2',aus)}
  return{rekord,alt};
}
/* Grübel-Spiele: die Bestenliste zeigt das aktuelle Level schon während des Laufs */
function vormerken(lv,p){
  const w=Stufen.wert(lv,p),aus=(ls.get('best-aus2')||[]).filter(e=>e.spiel!==listId()||e.punkte>w);
  aus.push({spiel:listId(),punkte:w,level:lv});ls.set('best-aus2',aus);
}
function melden(){if(!nachLv()||aufg||!konto())return;vormerken(lvl,pkt);nachsenden().catch(()=>{})}
/* Beim Öffnen: schon geschaffte Level (auch aus einem gespeicherten Lauf von früher) gleich in die Bestenliste (Josef 23.12.) */
function nachtragen(){
  if(!nachLv())return;const g=ls.get(laufKey());if(g&&g.level)merke(g.level,g.punkte,g.stand&&g.stand.n);
  const s=bleibt()?stufe():g&&{lv:g.level,p:g.punkte};
  if(s&&s.lv>1&&konto())vormerken(s.lv,s.p);
}
function schluss(ok,spaeter){   // Ende eines Aufgaben-Laufs
  const n=aufg;laeuft=false;pausiert=false;psKnopf();clearInterval(speicherT);clearTimeout(cdT);document.getElementById('solo-pause')?.remove();
  if(ok)import('./challenge.js').then(C=>C.meld(S.id,n,'allein')).catch(e=>console.warn('Tagesaufgabe',e));
  const zeigen=()=>{ov.hidden=false;
    ov.innerHTML=`<div class="in"><div class="kopf"><a href="./" aria-label="Alle Spiele">‹</a><h2>${esc(S.name)}</h2></div>
    <div class="box erg"><p class="rekord">${ok?'🎯 Aufgabe geschafft!':'Nicht geschafft'}</p>Level ${n}</div>
    ${ok?'<a class="los" href="./">Zur Startseite</a>':'<button class="los" data-x="aufgabe">Nochmal</button>'}</div>`;
    if(ok&&window.Live&&Live.konfetti&&viel())Live.konfetti();
  };
  if(spaeter)return zeigen;
  setTimeout(zeigen,viel()?900:200);
}
function geloest(){if(aufg&&laeuft)schluss(true)}
/* spaeter: Lauf ist gewertet, das Ergebnisfenster kommt erst, wenn das Spiel die gelieferte Funktion aufruft (Lösung ansehen) */
function ende(punkte,spaeter){
  if(aufg)return schluss(false,spaeter);
  punkte=Math.max(0,Math.round(+punkte||0));laeuft=false;pausiert=false;psKnopf();clearInterval(speicherT);clearTimeout(cdT);
  document.getElementById('solo-pause')?.remove();
  const {rekord,alt}=werten(lauf,punkte,lvl);ls.set(laufKey(),null);lauf=null;zielAus();const w=nachLv()?Stufen.wert(lvl,punkte):punkte;markVon=rekord?{von:alt||0,bis:w}:null;
  merke(lvl,punkte);
  ereignis(`Vorbei – ${nachLv()?'Level '+lvl:punkte+' '+S.einheit}${rekord&&alt?' – neuer Rekord!':''}`);
  const zeigen=()=>{
    ov.hidden=false;
    ov.innerHTML=`<div class="in"><div class="kopf"><a href="./" aria-label="Alle Spiele">‹</a><h2>${esc(S.name)}</h2></div>
    <div class="box erg">${rekord&&alt?'<p class="rekord">Neuer Rekord!</p>':''}${nachLv()?`<b>Level ${lvl}</b>${punkte} Punkte`:`<b>${punkte}</b>${esc(S.einheit)}${lvZeigen()?` · Level ${lvl}`:''}`}${S.gruss?S.gruss(konto()):''}${!rekord&&alt?`<p class="k">Dein Rekord: ${zeigW(alt)}</p>`:''}</div>
    <button class="los" data-x="los" data-nochmal>${bleibt()?`Weiter auf Level ${lvl}`:'Nochmal'}</button>${sprungPlatz(true)}<div id="an-platz"></div>
    ${listeBox()}</div>`;
    ladeListe();
    if(konto())import('./angeben.js').then(async A=>{const r=await A.pruefen({spiel:S.id,art:'solo',sid:listId(),w,eigenAlt:alt||null,einheit:S.einheit});const p=document.getElementById('an-platz');if(p&&r){p.innerHTML=A.banner(r);A.verbinden(p,r)}}).catch(e=>console.warn('Angeben',e));   /* Plan Y */
    if(rekord&&window.Live&&Live.konfetti&&viel())Live.konfetti();
  };
  if(spaeter)return zeigen;
  setTimeout(zeigen,viel()?700:150);
}
/* laufend speichern (alle 2 s, bei jedem Level und jeder Pause) */
function speichern(){
  if(!laeuft||!S.stand||!lauf||aufg||ausId===lauf)return;
  try{const st=S.stand();if(st)ls.set(laufKey(),{id:lauf,level:lvl,punkte:pkt,stand:st,t:Date.now()})}catch(e){console.warn('Speichern',e)}
}
function beginne(stand,id,level,punkte,ab){
  ov.hidden=true;laeuft=true;pausiert=false;lauf=id;lvl=level||1;pkt=punkte||0;zeigLevel();psKnopf();
  clearInterval(speicherT);speicherT=setInterval(speichern,2000);zielStart();
  if(stand){pausiert=true;S.start(stand);ereignis('Gespeicherter Lauf geladen');countdown()}
  else{ereignis(aufg?'Tagesaufgabe':'Los geht’s!');S.start(null,bleibt()?(aufg?{lv:aufg,p:0,n:0}:stufe()):ab);speichern()}
}
function klick(e){
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.v){ls.set('solo-var:'+S.id,b.dataset.v);return zeigeStart()}
  const x=b.dataset.x;
  if(x==='angeben')return import('./angeben.js').then(A=>A.oeffnen({typ:'best',platz:+b.dataset.p,spiel:S.id,datei:location.pathname.split('/').pop(),name:S.name,w:+b.dataset.w,einheit:S.einheit,key:'solo|'+listId()+'|'+b.dataset.w}));   /* Plan Y7: später angeben */
  if(x==='zurueck')return zeigeStart();
  if(x==='bilder')return import('./profilbild/fenster.js').then(F=>F.oeffnen(S.id)).catch(e=>console.warn('Profilbilder',e));
  if(x==='los'){
    if('nochmal' in b.dataset&&window.Themen&&Themen.neueRunde()){try{sessionStorage.setItem('solo-gleich',S.id)}catch(e){}return}   // neues Thema: lädt neu, startet dann gleich
    return neuerLauf();
  }
  if(x==='sprung'){
    if(b.closest('[data-nochmal]')&&window.Themen&&Themen.neueRunde()){try{sessionStorage.setItem('solo-gleich',S.id+':sprung')}catch(e){}return}
    verwerfen();return sprungLauf();
  }
  if(x==='aufgabe')return aufgabeStarten();
  if(x==='weiter'){const g=ls.get(laufKey());if(!g||!g.stand)return zeigeStart();return beginne(g.stand,g.id,g.level,g.punkte)}
  if(x==='neu'){verwerfen();return neuerLauf()}
}
function ereignis(t){const el=document.querySelector('#solo-ev .tx');if(el)el.textContent=t}
function zeigLevel(){const el=document.querySelector('#solo-ev .lv');if(el){el.textContent='Level '+lvl;el.hidden=!lvZeigen()}}

/* Tagesaufgabe: Level zählt nur in einem heute begonnenen Lauf (die Lauf-Kennung beginnt mit der Startzeit) */
function aufgabe(n){
  if(bleibt()||!lauf||!konto()||new Date(parseInt(lauf.slice(0,-4),36)).toDateString()!==new Date().toDateString())return;
  import('./challenge.js').then(C=>C.meld(S.id,n,'allein')).catch(e=>console.warn('Tagesaufgabe',e));
}
function level(n){
  n=Math.max(1,n|0);if(n===lvl)return;lvl=n;
  if(aufg){if(bleibt()?n>aufg:n>=aufg)return geloest();zeigLevel();return}
  merke(n,pkt);setTimeout(melden,0);freischalten(n,pkt);aufgabe(n);zeigLevel();ereignis(`Level ${n} – jetzt wird’s schwerer!`);speichern();
  /* Ticket 19: kein Schild mehr mitten im Bild – der Bildschirmrand leuchtet kurz gold (bei „wenig“ ohne Pulsieren) */
  document.getElementById('solo-lvl')?.remove();
  const d=document.createElement('div');d.id='solo-lvl';d.setAttribute('aria-hidden','true');document.body.appendChild(d);
  d.animate(viel()?[{opacity:0},{opacity:1,offset:.15},{opacity:.45,offset:.4},{opacity:1,offset:.6},{opacity:0}]:[{opacity:.9},{opacity:0}],{duration:viel()?1400:900,fill:'forwards'}).onfinish=()=>d.remove();
  setTimeout(()=>d.remove(),1700);
}
/* Rekord-Hinweis im Spiel (Nr. 7): Ziele = alle anderen Rekorde + eigener Rekord, aufsteigend; „Nächster“ = kleinster über dem Stand */
function zielAus(){const e=document.getElementById('solo-ziel');if(e){e.remove();dispatchEvent(new Event('resize'))}ziele=[];clearTimeout(zBlink);clearTimeout(zBand)}
function zieleBauen(){
  const k=konto(),a=[];let eig=ls.get(bestKey())||0;
  if(k&&Array.isArray(liste)){for(const e of liste){if(e.uid===k.uid)eig=Math.max(eig,e.punkte|0);else if(e.punkte>0)a.push({n:e.name,p:e.punkte})}}
  if(eig>0)a.push({n:'Dein Rekord',p:eig,ich:true});zEig=eig;
  return a.sort((x,y)=>x.p-y.p);
}
function zielZeile(){let el=document.getElementById('solo-ziel');if(!el){el=document.createElement('div');el.id='solo-ziel';document.getElementById('solo-ev').after(el);dispatchEvent(new Event('resize'))}return el}   // Spielfeld an die neue Höhe anpassen
function zielStart(){zielAus();ziele=zieleBauen();zNext=0;while(zNext<ziele.length&&ziele[zNext].p<=jetztW())zNext++;zielZeigen()}
function zielZeigen(){
  if(!ziele.length){zielAus();return}
  const el=zielZeile(),n=ziele[zNext];el.className='';
  el.innerHTML=n?`Nächster: <b>${esc(n.n)}</b> ${zeigW(n.p)}${nachLv()?'':` <span>(noch ${n.p-pkt})</span>`}`:`<b>Du bist vorn!</b>`;
}
function zielPruefen(){
  if(!ziele.length||!laeuft)return;
  let ueb=null;
  while(zNext<ziele.length&&jetztW()>ziele[zNext].p){ueb=ziele[zNext];zNext++}
  if(!ueb){if(!zBlink&&!zBand)zielZeigen();return}
  const el=zielZeile(),vorn=zNext>=ziele.length;
  clearTimeout(zBlink);clearTimeout(zBand);
  if(vorn){el.className='nr1';el.textContent=ueb.ich?`Neuer Rekord! Du bist die Nummer 1!`:`Nummer 1! ${ueb.n} überholt!`;zBand=setTimeout(()=>{zBand=0;zielZeigen()},3500)}
  else{el.className='ueb';el.textContent=`Überholt: ${ueb.n}!`;zBlink=setTimeout(()=>{zBlink=0;zielZeigen()},viel()?1500:1000)}
}
/* alle Rekorde (Pause): andere + eigener Rekord + „Du jetzt“, absteigend */
function rangHtml(){
  const z2=zieleBauen().map(x=>({n:x.n,p:x.p}));z2.push({n:'Du (jetzt)',p:jetztW(),du:1});
  z2.sort((a,b)=>b.p-a.p||(a.du?1:0)-(b.du?1:0));   // Gleichstand: der bestehende Rekord bleibt oben (Josef 27.12.)
  return`<ol class="rg">${z2.map(e=>`<li class="${e.du?'du':''}"><span>${esc(e.n)}</span><i>${zeigW(e.p)}</i></li>`).join('')}</ol>`;
}
/* Letzte 20 Fehlversuche (Nr. 8): je Spiel/Spielart eine Liste von Stellen (Zahl), auf dem Handy */
const toteKey=()=>'solo-tote:'+listId();
/* je Eintrag {w: Stelle, b: Bild der Figur von damals}; alte Einträge waren nur die Zahl */
function tote(){return(ls.get(toteKey())||[]).map(x=>typeof x==='number'?{w:x}:x).filter(x=>x&&typeof x.w==='number')}
/* Sturz: gespeicherten Lauf ohne Spielstand ablegen – wer die App jetzt schließt, kann nicht kurz davor weiterspielen; gewertet wird beim nächsten Öffnen */
let ausId=null;
function gestuerzt(){if(!laeuft||!lauf||aufg)return;ausId=lauf;ls.set(laufKey(),{id:lauf,level:lvl,punkte:pkt,t:Date.now()})}
function tot(wert,bild){gestuerzt();if(!S||!isFinite(wert))return;const a=tote();a.push({w:Math.round(wert),...(bild&&{b:bild})});ls.set(toteKey(),a.slice(-20))}
function ticket(){if(!konto()){ereignis('Fehler melden geht mit Account (Startseite → Mein Bereich).');return}import('./ticket.js').then(m=>m.oeffnen()).catch(()=>ereignis('Gerade nicht möglich – bitte später nochmal.'))}
/* Pause: Spielfeld ganz verdeckt; „Weiter“ → 3-2-1 über dem sichtbaren, stehenden Feld */
const standText=()=>`${lvZeigen()?`Level ${lvl} · `:''}${pkt} ${esc(S.einheit)}`;
function fenster(){let d=document.getElementById('solo-pause');if(!d){d=document.createElement('div');d.id='solo-pause';document.body.appendChild(d)}return d}
function pause(){
  if(!laeuft)return;speichern();clearTimeout(cdT);
  if(!pausiert){pausiert=true;S.pause&&S.pause()}
  const d=fenster();d.className='';
  d.innerHTML=`<h2>Pause ${I.knopf('Dein Lauf ist gespeichert.')}</h2><p>${standText()}</p>${ziele.length&&!aufg?rangHtml():''}<button data-p="weiter">▶ Weiter</button><button class="alt" data-p="aufhoeren">${aufg?'Abbrechen':bleibt()?'Beenden':'Aufhören (zählt)'}</button>${konto()?'<button class="alt tk" data-p="ticket">Fehler melden / Idee</button>':''}`;
  d.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.p==='weiter')countdown();if(b.dataset.p==='aufhoeren'){if(!aufg&&!bleibt())return ende(pkt);aufg=0;d.remove();clearInterval(speicherT);history.replaceState(null,'',location.pathname);zeigeStart()}if(b.dataset.p==='ticket')ticket()};
}
function countdown(){
  const d=fenster();d.onclick=null;d.className='zaehlt';let n=3;clearTimeout(cdT);
  const zeig=()=>{if(n===0){d.remove();pausiert=false;S.weiter&&S.weiter();ereignis('Weiter geht’s!');return}
    d.innerHTML=`<div class="cd">${n}</div>`;n--;cdT=setTimeout(zeig,800)};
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
/* U4: Spielzeit messen (zeit.js) – nur solange wirklich gespielt wird */
function zeitAn(){const q=()=>window.Zeit&&Zeit.quelle(()=>S&&laeuft&&!pausiert?S.id:null);
  if(window.Zeit)return q();const s=document.createElement('script');s.src='zeit.js';s.onload=q;document.head.appendChild(s)}
/* Josef 20.12.: Flucht wurde mit Ticket 21 neu abgestimmt → alte Rekorde einmalig zurücksetzen (Bestenliste online leert der Admin).
   Auch nicht verschickte alte Rekorde (best-aus2) und ein gespeicherter Lauf mit den alten Regeln fallen weg. */
const RESET={'gams-flucht':'2026-12-20',merkfolge:'2026-12-30'};
function zuruecksetzen(id){
  const r=RESET[id];if(!r||ls.get('solo-reset:'+id)===r)return;
  localStorage.removeItem('best:'+id);localStorage.removeItem('solo-lauf:'+id);localStorage.removeItem('stufe:'+id);
  const aus=(ls.get('best-aus2')||[]).filter(e=>e&&e.spiel!==id);ls.set('best-aus2',aus.length?aus:null);
  ls.set('solo-reset:'+id,r);
}
function gleich(){let g;try{g=sessionStorage.getItem('solo-gleich');if(g!==S.id&&g!==S.id+':sprung')return;sessionStorage.removeItem('solo-gleich')}catch(e){return}
  g===S.id?neuerLauf():sprungLauf()}
function spiel(s){S=s;aufraeumen(s.id);zuruecksetzen(s.id);nachtragen();zeigeStart();zeitAn();setTimeout(AUF()?aufgabeStarten:gleich,0);
  if(konto())nachsenden().then(()=>{if(!laeuft&&!ov.hidden&&ov.querySelector('#solo-liste'))ladeListe()}).catch(()=>{})}
window.Solo={spiel,aufgabe,ende,ereignis,pause,level,speichern,geloest,get variante(){return variante()},punkte(p,n){pkt=Math.max(0,Math.round(+p||0));merke(lvl,pkt,n);zielPruefen()},tote,tot,
  get laeuft(){return laeuft&&!pausiert},get viel(){return viel()},get lv(){return lvl}};   // Level abfragen: Solo.lv (Solo.level(n) setzt es)
})();
