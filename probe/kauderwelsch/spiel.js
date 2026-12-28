/* Kauderwelsch (Idee 31, Josef 26.12.2026): Der Rundenboss sieht die Lösung, alle sehen den kaputten Satz.
   Wer den echten Satz als Erstes richtig sagt, bekommt vom Rundenboss den Punkt.
   Knopf „Ich hab’s!“ (Josef 27.12.2026): nur mit eigenen Handys am Tisch und ab zwei Ratenden. Der Erste hat 3 Sekunden für den ganzen Satz,
   der Satz ist so lange bei den anderen verdeckt. Danach ist er 5 Sekunden gesperrt. Den Punkt gibt weiter nur der Rundenboss, auch später.
   Beenden: „Spiel beenden“ → sobald jeder gleich oft Rundenboss war, bestätigt der Rundenboss im Fenster das Ende; bis dahin geht auch „Jetzt beenden“. */
(()=>{
const KEY='kauderwelsch-gesehen2',BLOCK=50,SAGEN=3000,SPERRE=5000;
const LISTE=Object.fromEntries(['familie','fsk18','leicht_familie','leicht_fsk18'].map(k=>[k,KAUDERWELSCH[k].split('\n').filter(Boolean).map(z=>{const [id,kaputt,loesung,t1,t2]=z.split('|');return{id,kaputt,loesung,tipps:[t1,t2]}})]));

/* ---------- Wer kennt welchen Satz? {Kennung: Minute, wann zuletzt gesehen} – je Handy, wandert mit dem Account (EINST in start.js) ---------- */
const gesehen=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}};
const jetzt=()=>Math.floor(Date.now()/6e4);
let merkte=null;
function merke(id){if(merkte===id)return;merkte=id;const g=gesehen();g[id]=jetzt();try{localStorage.setItem(KEY,JSON.stringify(g))}catch(e){}}
const gaeste={};   // beim Gastgeber: cid → was dieser Gast schon kennt
/* Zuerst Sätze, die am Tisch keiner kennt (niedrigster Block, darin zufällig), sonst einen der am längsten nicht gesehenen */
function ziehen(z,api){
  const alle=LISTE[(z.leicht?'leicht_':'')+z.edition],kennt=[gesehen(),...z.war.map((_,i)=>gaeste[api.cid(i)]).filter(Boolean)];
  const zuletzt=s=>Math.max(0,...kennt.map(k=>k[s.id]||0)),neu=alle.map((s,i)=>({s,b:Math.floor(i/BLOCK)})).filter(x=>!zuletzt(x.s));
  const topf=neu.length?neu.filter(x=>x.b===neu[0].b).map(x=>x.s):alle.filter(s=>!z.satz||s.id!==z.satz.id).sort((a,b)=>zuletzt(a)-zuletzt(b)).slice(0,15);
  const s=topf[Math.random()*topf.length|0];
  z.war.forEach((_,i)=>{const g=gaeste[api.cid(i)];if(g)g[s.id]=jetzt()});
  z.satz={id:s.id,kaputt:s.kaputt};z.g={loesung:s.loesung,tipps:s.tipps};z.phase='raten';z.aus=null;z.fertig=0;
  z.ruf=null;z.zuletzt=-1;z.fehl=Array(z.war.length).fill(0);z.g.bis={};api.uhr(0);
}

/* Schwierigkeit der Sätze: nur im Admin-Account (users/<uid>/daten/kauderwelsch) je Satz Sekunden und erraten ja/nein. Keine Namen, keine Mitspieler. Nach dem Neuladen mitten im Satz ohne Sekunden (s: null). */
let mess={id:'',t:0},vorher='';
function messen(z){
  const k=window.Auth&&Auth.konto;if(!k||!k.admin||!z)return;
  if(z.phase==='raten'&&mess.id!==z.satz.id)mess={id:z.satz.id,t:vorher?Date.now():0};
  if(z.phase==='aus'&&vorher==='raten'&&mess.id===z.satz.id){
    let d={};try{d=JSON.parse(localStorage.getItem('kauderwelsch-messung'))||{}}catch(e){}
    d[(z.leicht?'L':'')+mess.id]={s:mess.t?Math.round((Date.now()-mess.t)/1000):null,e:z.aus.wer>=0,t:Date.now()};
    try{localStorage.setItem('kauderwelsch-messung',JSON.stringify(d))}catch(e){}
    import(new URL('fb.js',location.href)).then(async({F,db,auth})=>{await auth.authStateReady();const u=auth.currentUser;if(u&&u.uid===k.uid)await F.setDoc(F.doc(db,'users',u.uid,'daten','kauderwelsch'),{m:d},{merge:true})}).catch(()=>{});
  }
  vorher=z.phase;
}

/* ---------- Ablauf ---------- */
const gleich=z=>z.war.every(x=>x===z.war[0]);
const nochSaetze=z=>{const m=Math.max(...z.war,1);return z.war.reduce((s,x)=>s+m-x,0)};
const naechster=z=>(z.boss+1)%z.war.length;
/* „Ich hab’s!“ läuft beim Gastgeber: ruf = wer gerade reden darf, zuletzt = wer zuletzt geredet hat, fehl = Sperren je Spieler */
const mitKnopf=(z,api)=>api.tisch&&z.war.length>2;
function rufEnde(z){if(z.ruf==null)return;z.fehl[z.ruf]++;z.g.bis[z.ruf]=Date.now()+SPERRE;z.ruf=null}
function aufgeloest(z,wer,api){
  z.ruf=null;api.uhr(0);
  z.war[z.boss]++;if(wer>=0)z.punkte[wer]++;
  z.aus={wer,loesung:z.g.loesung};z.phase='aus';z.fertig=z.endet&&gleich(z)?1:0;
  api.sag(wer>=0?`${api.nm(wer)} hat es erraten`:'Keiner hat es erraten');
}

/* ---------- Anzeige ---------- */
let frage=false,neuZeichnen=()=>{};   // frage: Fenster „Jetzt beenden“ offen, nur auf diesem Handy
/* Eigene Sperre: jedes Handy zählt seine 5 Sekunden selbst (die Uhren der Handys gehen verschieden) */
let sperre={id:'',fehl:0,bis:0},wecker=0;
function gesperrt(z,ich){
  const f=z.fehl?z.fehl[ich]||0:0;if(sperre.id!==z.satz.id)sperre={id:z.satz.id,fehl:0,bis:0};
  if(f>sperre.fehl){sperre.fehl=f;sperre.bis=Date.now()+SPERRE+200}
  const rest=Math.max(0,sperre.bis-Date.now());clearTimeout(wecker);if(rest)wecker=setTimeout(()=>neuZeichnen(),rest%1000+20);
  return Math.ceil(rest/1000);
}
const box=document.querySelector('#inhalt');
box.addEventListener('click',e=>{
  const b=e.target.closest('[data-l]');if(b){frage=b.dataset.l==='fragen';neuZeichnen();return}
  if(e.target.closest('[data-a]'))frage=false;
},true);
/* Ganze Seite nutzen, ohne Scrollen: Höhe bis zum unteren Rand, Schrift so groß, wie sie hineinpasst */
function einpassen(){
  const hoch=innerHeight-(box.getBoundingClientRect().top+scrollY)-12,anders=box.querySelector(':scope>[data-anders]'),frei=hoch-(anders?anders.offsetHeight:0);
  box.style.minHeight='';box.style.setProperty('--zeichen',1);
  const kwb=box.querySelector('.kwb');if(!kwb)return;
  for(let g=kwb.querySelector('.blase.voll')?2.2:1.7;g>=.6;g-=.05){box.style.setProperty('--zeichen',g.toFixed(2));if(kwb.offsetHeight<=frei&&kwb.scrollWidth<=kwb.clientWidth)break}
  box.style.minHeight=hoch+'px';
}
addEventListener('resize',einpassen);
const FARBEN=['#e5383b','#1e88e5','#2e9d4a','#8e44ad','#e67700','#00838f','#c2185b','#5d4037'];
const punkt=(i,api)=>`<i class="wer" style="background:${FARBEN[i%8]}">${api.esc([...api.nm(i)][0]||'?')}</i>`;
/* Bühne: Sprechblase, darunter der Schreihals und daneben Text oder Tipps */
const blase=(inhalt,art='')=>`<div class="blase ${art}">${inhalt}</div>`;
const figur=(daneben,art='')=>`<div class="unten ${art}">${Schreihals()}<div>${daneben}</div></div>`;
const seite=(oben,unten,art='')=>`<div class="kwb ${art}"><div class="kwo">${oben}</div><div class="kwu">${unten}</div></div>`;
const ticker=(z,api)=>`<p class="ticker">${z.war.map((x,i)=>`<span${i===z.boss?' class="an"':''}>${i===z.boss?'👑 ':''}${api.esc(api.nm(i))} ${x}</span>`).join(' ')}</p>`;
const fenster=(text,ja,nein)=>`<div class="kwf"><div class="zettel" role="dialog" aria-modal="true"><p class="gross">${text}</p>${ja}${nein}</div></div>`;
function beenden(z){
  if(!z.endet)return'<button class="knopf schmal" data-a="endet">Spiel beenden</button>';
  const n=nochSaetze(z);
  return`<button class="knopf schmal" data-l="fragen">Jetzt beenden <small>(sonst noch ${n===1?'1 Satz':n+' Sätze'})</small></button>`+
    (frage?fenster('Wirklich sofort beenden?','<button class="knopf voll" data-a="sofort">Ja, beenden</button>','<button class="knopf" data-l="nein">Weiterspielen</button>'):'');
}
function sieger(z,nm){
  const best=Math.max(...z.punkte),g=z.punkte.map((p,i)=>p===best?i:-1).filter(i=>i>=0);
  return g.length===z.punkte.length?'Unentschieden!':`🎉 ${g.map(nm).join(' und ')} ${g.length>1?'gewinnen':'gewinnt'}!`;
}
const liste=(z,api)=>`<div class="kwl${z.punkte.length>4?' zwei':''}">${z.punkte.map((p,i)=>i).sort((a,b)=>z.punkte[b]-z.punkte[a]).map(i=>
  `<div${z.aus&&z.aus.wer===i?' class="gut"':''}>${punkt(i,api)}<b>${api.esc(api.nm(i))}</b><span>${z.punkte[i]}</span></div>`).join('')}</div>`;

/* Vor dem ersten Satz (Josef 27.12.2026): wer Rundenboss ist und wer rät; los geht es, wenn der Rundenboss auf „Starten“ tippt */
function ansichtStart(z,ich,api){
  const {esc,nm}=api,darf=!api.tisch||ich===z.boss,rater=z.war.map((_,i)=>i).filter(i=>i!==z.boss),chef=esc(nm(z.boss));
  const wer=i=>`<span>${punkt(i,api)}${esc(nm(i))}</span>`;
  const text=api.tisch&&ich>=0?(darf?'Du bist Rundenboss!':'Du musst raten!'):`${chef} fängt an`;
  return seite(blase(`<p class="rolle">👑 Rundenboss</p><p class="leute chef">${wer(z.boss)}</p><p class="rolle">${rater.length>1?'Raten müssen':'Raten muss'}</p>
    <p class="leute">${rater.map(wer).join('')}</p>`,'voll start')+figur(`<p class="ruf">${text}</p>`,'gross anfang'),
    darf?`<button class="knopf voll" data-a="los">${api.tisch?'Starten':`Ich bin ${chef}: Starten`}</button>`:`<p class="leise">Warte auf ${chef} …</p>`,z.war.length>4?'viele':'');
}
/* Rundenboss: Lösung, kaputter Satz, Tipps, Knöpfe (Josef 26.12.). Am einen Handy hält er es selbst und liest vor. */
function ansichtRaten(z,ich,p,api){
  const {esc,nm}=api,boss=!api.tisch||ich===z.boss,geheim=api.tisch?p:z.g,ende=ticker(z,api)+beenden(z),satz=`<p class="satz">${esc(z.satz.kaputt)}</p>`;
  const ruf=z.ruf!=null,uhr=`<b id="uhr" class="uhr">${api.rest||SAGEN/1000}</b>`;
  if(!boss&&ruf)return ich===z.ruf?seite(blase(satz,'voll')+figur(`${uhr}<p class="ruf">Sag den ganzen Satz!</p>`,'gross dran'),ende)
    :seite(blase(`<p class="satz">${esc(nm(z.ruf))}</p>`,'voll')+figur(`${uhr}<p class="ruf">sagt den Satz</p>`,'gross dran'),ende);
  const zu=!boss&&mitKnopf(z,api)&&ich>=0?gesperrt(z,ich):0;
  const knopf=mitKnopf(z,api)&&ich>=0?`<button class="knopf voll habs" data-a="habs"${zu?' disabled':''}>${zu?`Kurze Sperre: ${zu}`:'Ich hab’s!'}</button>`:'';
  if(!boss)return seite(blase(satz,'voll')+figur(`<p class="ruf">Was heißt das?</p><p class="leise">${esc(nm(z.boss))} ist Rundenboss</p>`,'gross'),knopf+ende);
  const da=!!geheim.loesung,rater=z.war.map((_,i)=>i).filter(i=>i!==z.boss);
  const wahl=rater.length===1?`<div class="reihe"><button class="knopf voll" data-a="wer" data-v="${rater[0]}">✓ Erraten</button><button class="knopf" data-a="keiner">Nicht geschafft</button></div>`
    :`<div class="wahl w${rater.length===2?2:3}">${rater.map(i=>`<button class="knopf name${i===z.zuletzt?' zuletzt':''}" data-a="wer" data-v="${i}">${punkt(i,api)}<b>${esc(nm(i))}</b></button>`).join('')}
      <button class="knopf" style="grid-column:${rater.length===2?'1/-1':'span '+(3-rater.length%3)}" data-a="keiner">Keiner erraten</button></div>`;
  return seite((da?`<div class="loesung"><small>Lösung</small>${esc(geheim.loesung)}</div>`:'')+blase(satz)+
    figur(ruf?`${uhr}<p class="ruf">${esc(nm(z.ruf))} sagt den Satz</p>`:da?geheim.tipps.map((t,i)=>`<p class="tipp"><b>Tipp ${i+1}</b> ${esc(t)}</p>`).join(''):'',ruf?'dran':''),wahl+ende,z.war.length>4?'viele':'');
}
function ansichtAus(z,ich,api){
  const {esc,nm}=api,ende=z.phase==='schluss',n=naechster(z);
  const satz=z.aus?blase(`<p class="alt">${esc(z.satz.kaputt)}</p><p class="satz">${esc(z.aus.loesung)}</p>`,'voll'):'';
  const ruf=t=>figur(`<p class="ruf">${t}</p>`),viele=z.war.length>4?'viele':'';
  if(ende)return seite(satz+ruf(esc(sieger(z,nm)))+liste(z,api),'',viele);
  const oben=satz+ruf(z.aus.wer>=0?`Punkt für ${esc(nm(z.aus.wer))}!`:'Keiner erraten')+liste(z,api);
  if(z.fertig)return seite(oben,!api.tisch||ich===z.boss?
    fenster('Alle waren gleich oft Rundenboss. Spiel beenden?','<button class="knopf voll" data-a="fertig">Ja, beenden</button>','<button class="knopf" data-a="doch">Weiterspielen</button>')
    :`<p class="leise">Warte auf ${esc(nm(z.boss))} …</p>`,viele);
  const darf=!api.tisch||ich===n;
  return seite(oben,(darf?`<button class="knopf voll" data-a="weiter">${api.tisch?'Du bist Rundenboss: Weiter':`Ich bin ${esc(nm(n))}: Weiter`}</button>`
    :`<p class="leise">Nächster Rundenboss: ${esc(nm(n))}</p>`)+beenden(z),viele);
}

Party.spiel({id:'kauderwelsch',name:'Kauderwelsch',min:2,max:8,feier:5000,
  so:['Der Rundenboss liest einen kaputten Satz vor. Laut klingt er wie ein echter. Am Tisch sehen ihn alle.','Der Rundenboss kennt die Lösung und zwei Tipps. Die liest er vor, wenn ihr hängt.',
    'Wer den echten Satz zuerst komplett sagt, bekommt vom Rundenboss den Punkt.','Fehlt nur ein kleines Wort, entscheidet der Rundenboss. Danach ist der Nächste dran.','Leichter Modus: Sätze, die man schneller heraushört.',
    'Mit eigenen Handys, ab 3 Spielern: Wer es weiß, drückt „Ich hab’s!“ und hat 3 Sekunden für den ganzen Satz. Sonst kurze Sperre.',
    'Zum Überlegen gibt es kein Zeitlimit. Nach „Spiel beenden“ geht es weiter, bis jeder gleich oft Rundenboss war. Dann bestätigt der Rundenboss das Ende.'],
  optionen:(LISTE.fsk18.length?[{id:'edition',name:'Edition',werte:[['familie','Familie'],['fsk18','FSK 18']],standard:'familie',vorne:true}]:[]).concat({id:'leicht',name:'Leichter Modus',werte:'janein',standard:false,vorne:true,knopf:'🐣'}),
  neu(r,n,start){return{phase:'start',edition:r.edition==='fsk18'&&LISTE.fsk18.length?'fsk18':'familie',leicht:r.leicht?1:0,boss:start||0,war:Array(n).fill(0),satz:null,aus:null,endet:0,g:{}}},
  info:gesehen,gastInfo(cid,d){if(d&&typeof d==='object')gaeste[cid]=d},
  entfernt(z,i){z.war.splice(i,1);if(i<z.boss)z.boss--;if(z.boss>=z.war.length)z.boss=0},
  neustartRunde(z,api){if(z.phase==='start'||z.phase==='schluss')return;z.aus=null;ziehen(z,api)},
  geheim(z,i){return z.phase==='raten'&&i===z.boss?{loesung:z.g.loesung,tipps:z.g.tipps}:{}},
  uhrStart(z,api){if(z.ruf!=null&&!api.rest)rufEnde(z)},
  zeit(z){rufEnde(z)},
  dran(z){return z.phase==='aus'&&!z.fertig?naechster(z):z.boss},
  aktion(z,i,a,v,api){
    const boss=api.darf(i,z.boss);
    if(z.phase==='start'&&boss&&a==='los'){ziehen(z,api);return true}
    if(a==='habs'){if(z.phase!=='raten'||!mitKnopf(z,api)||i<0||i===z.boss||z.ruf!=null||Date.now()<(z.g.bis[i]||0))return false;
      z.ruf=z.zuletzt=i;api.uhr(SAGEN);return true}
    if(z.phase==='raten'&&boss&&a==='wer'){const w=Number(v);if(!(w>=0&&w<z.war.length)||w===z.boss)return false;aufgeloest(z,w,api);return true}
    if(z.phase==='raten'&&boss&&a==='keiner'){aufgeloest(z,-1,api);return true}
    if(z.phase==='aus'&&!z.fertig&&a==='weiter'&&api.darf(i,naechster(z))){z.boss=naechster(z);ziehen(z,api);return true}
    if(a==='endet'&&!z.endet&&['raten','aus'].includes(z.phase)){z.endet=1;if(z.phase==='aus'&&gleich(z))z.fertig=1;else api.sag('Letzte Runde läuft');return true}
    if(z.fertig&&boss&&(a==='fertig'||a==='doch')){z.fertig=0;if(a==='fertig')z.phase='schluss';else z.endet=0;return true}
    if(a==='sofort'&&z.endet&&!z.fertig&&['raten','aus'].includes(z.phase)){if(z.phase==='raten')z.aus=null;z.ruf=null;api.uhr(0);z.phase='schluss';return true}
    return false},
  ansicht(z,ich,p,api){
    neuZeichnen=api.zeichne;
    return z.phase==='start'?ansichtStart(z,ich,api):z.phase==='raten'?ansichtRaten(z,ich,p,api):ansichtAus(z,ich,api)},
  nach(z){messen(z);if(z&&z.phase==='raten')merke(z.satz.id);einpassen()}
});
})();
