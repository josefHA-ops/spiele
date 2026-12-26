/* Kauderwelsch (Idee 31, Josef 26.12.2026): Der Rundenboss sieht die Lösung, alle sehen den kaputten Satz.
   Wer den echten Satz als Erstes richtig sagt, bekommt vom Rundenboss den Punkt. Kein Zeitlimit.
   Beenden: „Spiel beenden“ → sobald jeder gleich oft Rundenboss war, bestätigt der Rundenboss im Fenster das Ende; bis dahin geht auch „Jetzt beenden“. */
(()=>{
const KEY='kauderwelsch-gesehen',BLOCK=50;
const LISTE={familie:laden('F',KAUDERWELSCH.familie),fsk18:laden('X',KAUDERWELSCH.fsk18)};
function laden(b,text){return text.split('\n').filter(Boolean).map((z,i)=>{const [kaputt,loesung,t1,t2]=z.split('|');return{id:b+(i+1),kaputt,loesung,tipps:[t1,t2]}})}

/* ---------- Wer kennt welchen Satz? {Kennung: Minute, wann zuletzt gesehen} – je Handy, wandert mit dem Account (EINST in start.js) ---------- */
const gesehen=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}};
const jetzt=()=>Math.floor(Date.now()/6e4);
let merkte=null;
function merke(id){if(merkte===id)return;merkte=id;const g=gesehen();g[id]=jetzt();try{localStorage.setItem(KEY,JSON.stringify(g))}catch(e){}}
const gaeste={};   // beim Gastgeber: cid → was dieser Gast schon kennt
/* Zuerst Sätze, die am Tisch keiner kennt (niedrigster Block, darin zufällig), sonst einen der am längsten nicht gesehenen */
function ziehen(z,api){
  const alle=LISTE[z.edition],kennt=[gesehen(),...z.war.map((_,i)=>gaeste[api.cid(i)]).filter(Boolean)];
  const zuletzt=s=>Math.max(0,...kennt.map(k=>k[s.id]||0)),neu=alle.map((s,i)=>({s,b:Math.floor(i/BLOCK)})).filter(x=>!zuletzt(x.s));
  const topf=neu.length?neu.filter(x=>x.b===neu[0].b).map(x=>x.s):alle.filter(s=>!z.satz||s.id!==z.satz.id).sort((a,b)=>zuletzt(a)-zuletzt(b)).slice(0,15);
  const s=topf[Math.random()*topf.length|0];
  z.war.forEach((_,i)=>{const g=gaeste[api.cid(i)];if(g)g[s.id]=jetzt()});
  z.satz={id:s.id,kaputt:s.kaputt};z.g={loesung:s.loesung,tipps:s.tipps};z.phase='raten';z.aus=null;z.fertig=0;
}

/* ---------- Ablauf ---------- */
const gleich=z=>z.war.every(x=>x===z.war[0]);
const nochSaetze=z=>{const m=Math.max(...z.war,1);return z.war.reduce((s,x)=>s+m-x,0)};
const naechster=z=>(z.boss+1)%z.war.length;
function aufgeloest(z,wer,api){
  z.war[z.boss]++;if(wer>=0)z.punkte[wer]++;
  z.aus={wer,loesung:z.g.loesung};z.phase='aus';z.fertig=z.endet&&gleich(z)?1:0;
  api.sag(wer>=0?`${api.nm(wer)} hat es erraten`:'Keiner hat es erraten');
}

/* ---------- Anzeige ---------- */
let frage=false,neuZeichnen=()=>{};   // frage: Fenster „Jetzt beenden“ offen, nur auf diesem Handy
const box=document.querySelector('#inhalt');
box.addEventListener('click',e=>{
  const b=e.target.closest('[data-l]');if(b){frage=b.dataset.l==='fragen';neuZeichnen();return}
  if(e.target.closest('[data-a]'))frage=false;
},true);
/* Ganze Seite nutzen, ohne Scrollen: Höhe bis zum unteren Rand, Schrift so groß, wie sie hineinpasst */
function einpassen(){
  const hoch=innerHeight-(box.getBoundingClientRect().top+scrollY)-12;
  box.style.minHeight='';box.style.setProperty('--zeichen',1);
  const kwb=box.querySelector('.kwb');if(!kwb)return;
  for(let g=kwb.querySelector('.voll')?2.4:1.7;g>=.8;g-=.05){box.style.setProperty('--zeichen',g.toFixed(2));if(kwb.offsetHeight<=hoch&&kwb.scrollWidth<=kwb.clientWidth)break}
  box.style.minHeight=hoch+'px';
}
addEventListener('resize',einpassen);
const kaputt=(z,esc,voll)=>`<div class="karte kw${voll?' voll':''}"><p>${esc(z.satz.kaputt)}</p></div>`;
const seite=(oben,unten)=>`<div class="kwb"><div class="kwo">${oben}</div><div class="kwu">${unten}</div></div>`;
const ticker=(z,api)=>`<p class="ticker">👑 ${z.war.map((x,i)=>`<span${i===z.boss?' class="an"':''}>${api.esc(api.nm(i))} ${x}</span>`).join(' ')}</p>`;
const fenster=(text,ja,nein)=>`<div class="kwf"><div class="karte" role="dialog" aria-modal="true"><p class="gross">${text}</p>${ja}${nein}</div></div>`;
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
const liste=(z,api)=>`<div class="liste kwl">${z.punkte.map((p,i)=>i).sort((a,b)=>z.punkte[b]-z.punkte[a]).map(i=>
  `<div class="zeile${z.aus&&z.aus.wer===i?' gut':''}"><b>${api.esc(api.nm(i))}</b><span>👑 ${z.war[i]}</span><span>${z.punkte[i]} P</span></div>`).join('')}</div>`;

function ansichtStart(z,ich,api){
  const {esc,nm}=api,darf=!api.tisch||ich===z.boss,du=api.tisch&&darf;
  return seite(`<div class="karte"><div class="fig">${Figuren.svg('zauberhut')}</div><p class="gross">${du?'Du bist':esc(nm(z.boss))+' ist'} der erste Rundenboss</p></div>`,
    darf?`<button class="knopf voll" data-a="los">${api.tisch?'Los':'Ich bin '+esc(nm(z.boss))+': Los'}</button>`:'');
}
/* Rundenboss: Lösung, kaputter Satz, Tipps, Knöpfe (Josef 26.12.). Am einen Handy hält er es selbst und liest vor. */
function ansichtRaten(z,ich,p,api){
  const {esc,nm}=api,boss=!api.tisch||ich===z.boss,geheim=api.tisch?p:z.g,ende=ticker(z,api)+beenden(z);
  if(!boss)return seite(`<p class="klein">Rundenboss: ${esc(nm(z.boss))}</p>`+kaputt(z,esc,true),ende);
  const da=!!geheim.loesung,rater=z.war.map((_,i)=>i).filter(i=>i!==z.boss);
  const wahl=rater.length===1?`<div class="reihe"><button class="knopf voll" data-a="wer" data-v="${rater[0]}">Erraten ✓</button><button class="knopf" data-a="keiner">Nicht geschafft</button></div>`
    :`<div class="wahl w3">${rater.map(i=>`<button class="knopf voll" data-a="wer" data-v="${i}">✓ ${esc(nm(i))}</button>`).join('')}
      <button class="knopf" style="grid-column:span ${3-rater.length%3}" data-a="keiner">Keiner erraten</button></div>`;
  return seite((da?`<p class="loesung">${esc(geheim.loesung)}</p>`:'')+kaputt(z,esc)+
    (da?`<div class="karte kwt"><p>💡 ${esc(geheim.tipps[0])}</p><p>💡 ${esc(geheim.tipps[1])}</p></div>`:''),wahl+ende);
}
function ansichtAus(z,ich,api){
  const {esc,nm}=api,ende=z.phase==='schluss',n=naechster(z);
  const satz=z.aus?`<div class="karte"><p class="klein">${esc(z.satz.kaputt)}</p><p class="gross">${esc(z.aus.loesung)}</p>
    <p class="klein">${z.aus.wer>=0?`Punkt für ${esc(nm(z.aus.wer))}`:'Keiner erraten'}</p></div>`:'';
  if(ende)return`<div class="karte"><span class="wort">${esc(sieger(z,nm))}</span></div>`+satz+liste(z,api);
  if(z.fertig)return seite(satz+liste(z,api),!api.tisch||ich===z.boss?
    fenster('Alle waren gleich oft Rundenboss. Spiel beenden?','<button class="knopf voll" data-a="fertig">Ja, beenden</button>','<button class="knopf" data-a="doch">Weiterspielen</button>')
    :`<p class="gross">Warte auf ${esc(nm(z.boss))} …</p>`);
  const darf=!api.tisch||ich===n;
  return seite(satz+liste(z,api),(darf?`<button class="knopf voll" data-a="weiter">${api.tisch?'Du bist Rundenboss: Weiter':`Ich bin ${esc(nm(n))}: Weiter`}</button>`
    :`<p class="gross">Nächster Rundenboss: ${esc(nm(n))}</p>`)+beenden(z));
}

Party.spiel({id:'kauderwelsch',name:'Kauderwelsch',min:2,max:8,feier:5000,
  so:['Der Rundenboss liest einen kaputten Satz vor. Laut klingt er wie ein echter. Am Tisch sehen ihn alle.','Der Rundenboss kennt die Lösung und zwei Tipps. Die liest er vor, wenn ihr hängt.',
    'Wer den echten Satz zuerst komplett sagt, bekommt vom Rundenboss den Punkt.','Nach jedem Satz ist der Nächste Rundenboss.',
    'Es gibt kein Zeitlimit. Nach „Spiel beenden“ geht es weiter, bis jeder gleich oft Rundenboss war. Dann bestätigt der Rundenboss das Ende.'],
  optionen:LISTE.fsk18.length?[{id:'edition',name:'Edition',werte:[['familie','Familie'],['fsk18','FSK 18']],standard:'familie'}]:[],
  neu(r,n,start){return{phase:'start',edition:r.edition==='fsk18'&&LISTE.fsk18.length?'fsk18':'familie',boss:start||0,war:Array(n).fill(0),satz:null,aus:null,endet:0,g:{}}},
  info:gesehen,gastInfo(cid,d){if(d&&typeof d==='object')gaeste[cid]=d},
  entfernt(z,i){z.war.splice(i,1);if(i<z.boss)z.boss--;if(z.boss>=z.war.length)z.boss=0},
  neustartRunde(z,api){if(z.phase==='start'||z.phase==='schluss')return;z.aus=null;ziehen(z,api)},
  geheim(z,i){return z.phase==='raten'&&i===z.boss?z.g:{}},
  dran(z){return z.phase==='aus'&&!z.fertig?naechster(z):z.boss},
  aktion(z,i,a,v,api){
    const boss=api.darf(i,z.boss);
    if(z.phase==='start'&&boss&&a==='los'){ziehen(z,api);return true}
    if(z.phase==='raten'&&boss&&a==='wer'){const w=Number(v);if(!(w>=0&&w<z.war.length)||w===z.boss)return false;aufgeloest(z,w,api);return true}
    if(z.phase==='raten'&&boss&&a==='keiner'){aufgeloest(z,-1,api);return true}
    if(z.phase==='aus'&&!z.fertig&&a==='weiter'&&api.darf(i,naechster(z))){z.boss=naechster(z);ziehen(z,api);return true}
    if(a==='endet'&&!z.endet&&['raten','aus'].includes(z.phase)){z.endet=1;if(z.phase==='aus'&&gleich(z))z.fertig=1;else api.sag('Letzte Runde läuft');return true}
    if(z.fertig&&boss&&(a==='fertig'||a==='doch')){z.fertig=0;if(a==='fertig')z.phase='schluss';else z.endet=0;return true}
    if(a==='sofort'&&z.endet&&!z.fertig&&['raten','aus'].includes(z.phase)){if(z.phase==='raten')z.aus=null;z.phase='schluss';return true}
    return false},
  ansicht(z,ich,p,api){
    neuZeichnen=api.zeichne;
    return z.phase==='start'?ansichtStart(z,ich,api):z.phase==='raten'?ansichtRaten(z,ich,p,api):ansichtAus(z,ich,api)},
  nach(z){if(z&&z.phase==='raten')merke(z.satz.id);einpassen()}
});
})();
