/* Gemeinsamer Rahmen der Partyspiele (Schwindler, Wortverbot, Schnellzeichner, Schätzmeister, Kauderwelsch).
   Läuft über ablauf.js: am Tisch mit eigenen Handys oder an EINEM Handy zum Weitergeben.
   Party.spiel({
     id, name, min, max, so:[…], optionen:[…],
     neu(regeln, n, start)      → Spielzustand z (ohne punkte). z.g = Geheimes, verlässt nie das Gastgeber-Handy.
     aktion(z, i, a, v, api)    → true, wenn sich etwas geändert hat. i = wer tippt (-1 = am einen Handy, „irgendwer“).
     geheim(z, i)               → was nur Spieler i sehen darf (am Tisch verschlüsselt an sein Handy)
     ansicht(z, ich, p, api)    → HTML. ich = mein Platz (-1 = alle schauen drauf), p = geheim(z, ich)
     halter(z)                  → {i, k} = an einem Handy zuerst „Handy an … geben“ (k = Kennung der Übergabe) oder null
     dran(z)                    → Spieler, der gerade an der Reihe ist, sonst -1
     zeit(z, api)               Uhr abgelaufen · nach(z, ich, p, api) nach dem Zeichnen · funk(z, i, d) → true (laufende Daten, z. B. Striche)
     neustartRunde(z)           Spieler wurde rausgenommen: laufende Runde neu beginnen
     entfernt(z, i)             davor: eigene Listen je Spieler um Platz i kürzen (punkte macht der Rahmen)
     info() / gastInfo(cid, d)  Gast schickt beim Dazukommen etwas mit (z. B. bekannte Sätze) / Gastgeber nimmt es an
   })
   api: nm(i), tisch, n, darf(i, k) (darf der Tippende für Spieler k handeln?), uhr(ms), sag(text). Ende: z.phase='schluss'.
   Knöpfe: data-a="aktion" data-v="wert"; data-lies="k" nimmt den Inhalt von <input data-k="k">. */
(()=>{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const misch=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
/* Wörter/Fragen ohne Wiederholung ziehen: Gesehenes merkt sich das Handy des Gastgebers */
function zieh(name,liste){
  let weg=[];try{weg=JSON.parse(localStorage.getItem('party-weg:'+name))||[]}catch(e){}
  let frei=liste.map((_,i)=>i).filter(i=>!weg.includes(i));if(!frei.length){weg=[];frei=liste.map((_,i)=>i)}
  const i=frei[Math.random()*frei.length|0];weg.push(i);try{localStorage.setItem('party-weg:'+name,JSON.stringify(weg))}catch(e){}
  return liste[i];
}
function spiel(S){
  const A=Ablauf,KEY='party-'+S.id,G=()=>A.tisch&&!A.host;
  let z=null,laeuft=false,ende=0,offen='',mein=null,hk=null,seq=0,letzte=0,syncNr=0;
  const keys={},meldeSchluessel=k=>Net.send({t:'key',k,info:S.info?S.info():null});
  let feiert=null;
  const nm=i=>A.name(i)||('Spieler '+(i+1));
  const api={nm,esc,zieh,misch,get tisch(){return A.tisch},get n(){return z?z.punkte.length:0},
    cid:i=>A.setup.spieler[i]&&A.setup.spieler[i].cid,darf:(i,k)=>A.tisch?i===k:(i===-1||i===k),uhr:ms=>{ende=ms?Date.now()+ms:0},sag:t=>Live.ereignis(t),
    get rest(){return ende?Math.max(0,Math.ceil((ende-Date.now())/1000)):0},get restMs(){return ende?Math.max(0,ende-Date.now()):0},funk:d=>funk(d),zeichne:()=>render()};
  const save=()=>{if(!G()&&z)try{localStorage.setItem(KEY,JSON.stringify({z,rest:ende?ende-Date.now():0}))}catch(e){}};
  const offenZ=()=>{const o=Object.assign({},z);delete o.g;o.rest=ende?Math.max(0,ende-Date.now()):0;return o};
  async function sync(){
    if(!(A.tisch&&A.host)||!z)return;
    const nr=++syncNr,stand=JSON.parse(JSON.stringify(offenZ())),p={};
    const meins=await Geheim.schluessel();
    for(let i=0;i<z.punkte.length;i++){const c=A.setup.spieler[i]&&A.setup.spieler[i].cid;
      if(c&&c!==Net.cid&&keys[c])p[c]=await Geheim.zu(keys[c],S.geheim?S.geheim(z,i)||{}:{})}
    if(nr===syncNr)Net.send({t:'state',z:stand,p,hk:meins,nr:Date.now()});
  }
  function update(){save();render();sync();melden()}
  function melden(){
    if(!z||z.phase!=='schluss'||z.gemeldet||G()||feiert===z)return;
    if(S.feier&&!z.gefeiert){   // erst Auflösung + Sieger zeigen und feiern, dann „Nochmal“
      feiert=z;const best=Math.max(...z.punkte),g=z.punkte.map((p,i)=>p===best?i:-1).filter(i=>i>=0);
      if(g.length<z.punkte.length)Live.gross(`${g.map(nm).join(' und ')} ${g.length>1?'gewinnen':'gewinnt'}!`,{emoji:'🏆',konfetti:true});
      const x=z;setTimeout(()=>{feiert=null;if(z===x){z.gefeiert=1;melden()}},S.feier);return}
    z.gemeldet=1;save();
    const best=Math.max(...z.punkte),sieger=z.punkte.map((p,i)=>p===best?i:-1).filter(i=>i>=0);
    A.ende({sieger:sieger.length<z.punkte.length?sieger:[],verlierer:z.punkte.map((p,i)=>p===best?-1:i).filter(i=>i>=0),punkte:z.punkte.slice()});
    if(sieger.length<z.punkte.length)setTimeout(()=>Live.konfetti(),300);
  }
  function neuStart(su){
    const n=su.spieler.length;z=Object.assign({punkte:Array(n).fill(0)},S.neu(su.regeln||{},n,su.start,api));
    laeuft=true;offen='';mein=null;ende=0;if(S.uhrStart)S.uhrStart(z,api);Live.ereignis(S.name+' geht los!');update();
  }
  function tipp(a,v){
    if(!z||!laeuft||A.pausiert)return;
    if(G()){Net.send({t:'act',a,v});return}
    const w=wer(),i=A.tisch?A.ich:(w==null?-1:w);
    if(A.tisch&&i<0)return;
    if(S.aktion(z,i,a,v,api))update();
  }
  /* an einem Handy: wer hält es gerade? (nur wenn die Übergabe bestätigt ist) */
  function wer(){const h=!A.tisch&&S.halter&&z?S.halter(z):null;return h&&h.k===offen?h.i:null}
  function funk(d){
    if(G()){S.funk(z,A.ich,d);Net.send({t:'funk',d});return}
    if(S.funk(z,A.tisch?A.ich:-1,d)){save();if(A.tisch)Net.send({t:'funk',d,von:Net.cid})}
  }
  function render(){
    const box=$('#inhalt');
    if(!z){box.innerHTML='<p class="gross">Warte auf den Start …</p>';return}
    const h=!A.tisch&&S.halter?S.halter(z):null,tor=h&&h.k!==offen;
    const ich=A.tisch?A.ich:(h&&!tor?h.i:-1);
    Live.zug(laeuft&&z.phase!=='schluss'&&S.dran?S.dran(z):-1);
    const alt={},fokus=document.activeElement&&document.activeElement.dataset?document.activeElement.dataset.k:null;
    box.querySelectorAll('input[data-k]').forEach(x=>alt[x.dataset.k]=x.value);
    const p=ich>=0?(G()?mein||{}:(S.geheim?S.geheim(z,ich)||{}:{})):{};
    if(tor){box.innerHTML=`<div class="karte"><p class="gross">Handy an <b>${esc(nm(h.i))}</b> geben</p><p class="klein">Die anderen schauen weg.</p><button class="knopf voll" data-tor="${esc(h.k)}">Ich bin ${esc(nm(h.i))}</button></div>`}
    else box.innerHTML=S.ansicht(z,ich,p,api);
    box.querySelectorAll('input[data-k]').forEach(x=>{if(alt[x.dataset.k]!=null)x.value=alt[x.dataset.k];if(fokus===x.dataset.k)x.focus()});
    if(!tor&&['aus','zugende'].includes(z.phase))box.insertAdjacentHTML('beforeend',A.andersKnopf('knopf'));
    if(S.nach)S.nach(tor?null:z,ich,p,api);
  }
  $('#inhalt').addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b||b.disabled||A.pausiert)return;
    if(b.dataset.tor!=null){offen=b.dataset.tor;if(S.bereit){S.bereit(z,api);save()}return render()}
    if(!b.dataset.a)return;
    let v=b.dataset.v;if(b.dataset.lies){const f=$(`#inhalt input[data-k="${b.dataset.lies}"]`);v=f?f.value.trim():'';if(!v)return;f.value=''}
    tipp(b.dataset.a,v);
  });
  $('#inhalt').addEventListener('keydown',e=>{if(e.key!=='Enter'||!e.target.dataset.k)return;const b=$(`#inhalt button[data-lies="${e.target.dataset.k}"]`);if(b)b.click()});
  /* Uhr: läuft beim Gastgeber; Gäste zählen nur mit. Pause hält sie an. */
  setInterval(()=>{
    if(!ende)return;
    if(A.pausiert){ende+=250;return}
    const el=$('#uhr');if(el)el.textContent=api.rest;
    const zb=$('.zbar');if(zb){const ms=api.restMs;zb.hidden=!ms||ms>=10000;zb.querySelector('b').textContent=api.rest;zb.querySelector('i').style.width=Math.min(100,ms/100)+'%'}
    if(!G()&&laeuft&&z&&Date.now()>=ende){ende=0;if(S.zeit){S.zeit(z,api);update()}}
  },250);
  A.spiel({id:S.id,net:S.id,name:S.name,min:S.min,max:S.max,einHandy:S.max,cpu:null,so:S.so,optionen:S.optionen||[],naechste:'reihum',
    rundenText:'Wer anfängt, wechselt jedes Spiel.',
    start:neuStart,
    gast(){laeuft=true;z=null;mein=null;ende=0;render();Geheim.schluessel().then(meldeSchluessel)},
    fortsetzen(){try{const d=JSON.parse(localStorage.getItem(KEY));if(!d||!d.z||d.z.punkte.length!==A.setup.spieler.length)return false;
      z=d.z;laeuft=true;ende=d.rest>0?Date.now()+d.rest:0;offen='';if(S.uhrStart)S.uhrStart(z,api);render();sync();melden();return true}catch(e){return false}},
    entfernen(i){if(!z)return;z.punkte.splice(i,1);if(S.entfernt)S.entfernt(z,i);api.uhr(0);offen='';S.neustartRunde(z,api);update()},
    weiter(){render();sync()}});
  if(A.tisch){
    Net.on('join',()=>{if(A.host&&laeuft)sync()});
    Net.on('msg',async(d,from)=>{
      if(A.host){
        if(!from)return;
        if(d.t==='key'){keys[from.cid]=d.k;if(S.gastInfo)S.gastInfo(from.cid,d.info);sync();return}
        const i=A.idx(from.cid);if(i<0||!z||!laeuft||A.pausiert)return;
        if(d.t==='act'&&S.aktion(z,i,d.a,d.v,api))update();
        if(d.t==='funk'&&S.funk&&S.funk(z,i,d.d)){save();S.empfang&&S.empfang(z,d.d);Net.send({t:'funk',d:d.d,von:from.cid})}
      }else{
        if(d.t==='funk'){if(z&&d.von!==Net.cid){S.funk(z,-1,d.d,true);S.empfang&&S.empfang(z,d.d)}return}
        if(d.t!=='state'||d.nr<letzte)return;letzte=d.nr;
        const box=d.p&&d.p[Net.cid],geheim=box?await Geheim.auf(d.hk,box):null;
        if(d.nr<letzte)return;
        z=d.z;laeuft=true;ende=z.rest?Date.now()+z.rest:0;if(geheim)mein=geheim;
        if(!box&&A.ich>=0)Geheim.schluessel().then(meldeSchluessel);
        render();
      }
    });
    Net.on('change',()=>render());
  }
  render();
}
window.Party={spiel,misch};
})();
