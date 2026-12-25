// Kritisch Watten – Anzeige (Tisch zeichnen, Antippen)
(function (KR) {
  const A=Ablauf;
  const GAST=()=>Ablauf.tisch&&!Ablauf.host;
  const K=Karten;
  const {esc,$}=KB;
  const {KRIT,kritIdx,istKrit}=KB;
  const {tName, gespannt, legal, partner, kannErhoehen, act}=KR;
/* ---------- Anzeige ---------- */
let klick=null;
const kc=KB.kc;
const TF=['#ff8a80','#82b1ff'];
function render(){
  const ph=KR.g?KR.g.phase:'';
  Live.zug(KR.g&&['abheben','geber','schlag','trumpf','play','antwort'].includes(ph)?KR.g.turn:-1);
  const el=$('#app'),online=A.tisch;
  if(!KR.g){const W=Object.entries(KR.cfg.wins);
    el.innerHTML=`<div class="card"><p class="sub">Warte auf den Start …</p>${W.length?`<p class="sub">Gewonnene Spiele: ${W.map(([k,v])=>`${esc(k)} ${v}`).join(' · ')}</p>`:''}</div>`;return}
  KT.vor(el);
  const me=KR.ME(),my=KR.g.hands[me]||[],dran=['abheben','geber','schlag','trumpf','play','antwort'].includes(ph)?KR.g.turn:-1;
  const rolle=i=>i===KR.g.dealer?'gibt':i===KR.g.cutter&&ph==='abheben'?'hebt ab':'';
  let h=`<div class="felt kt">`+KT.gegner({n:KR.g.n,me,dran,farbe:i=>Live.farbe(i),
    name:i=>esc(KR.g.names[i]),anzahl:i=>(KR.g.hands[i]||[]).length,zeilen:2,
    info:i=>`<span class="tm" style="color:${TF[KR.g.team[i]]}">${KR.g.n===4?(i===partner(me)?'Partner':'Gegner'):'Gegner'}</span><br>${rolle(i)||'Stiche '+KR.g.tricks[KR.g.team[i]]}`});
  const ich=me>=0?KR.g.team[me]:0;
  h+=`<div class="stand">${[0,1].map(t=>`<span class="t${t}">${esc(tName(t))}${me>=0&&KR.g.team[me]===t?' (du)':''}: <b>${KR.g.score[t]}</b>${gespannt(t)?' · gespannt':''}</span>`).join('')}</div>`;
  /* Mitte: Ansage + Stich */
  const ans=KR.g.schlag==null?'':`Schlag <b>${K.RN[KR.g.schlag]}</b>${KR.g.trumpf==null?'':` · Trumpf <b>${K.SN[KR.g.trumpf]}</b>`}`;
  h+=`<div class="kt-mitte"><div class="upbox">${KR.g.trumpf!=null&&KR.g.schlag!=null?kc({s:KR.g.trumpf,r:KR.g.schlag}):''}<div>${KR.g.trumpf!=null&&KR.g.schlag!=null?'Haube<br>':''}${ans||'Noch keine Ansage'}<br><span class="wert">Runde zählt ${KR.g.wert}</span></div></div><div class="mid">`;
  if(ph==='handend'||ph==='over'){
    const E=KR.g.ergebnis;
    h+=`<div class="ende"><b>${ph==='over'?'Spiel vorbei!':'Runde '+KR.g.handNo+' vorbei'}</b><div>${esc(tName(E.t))} +${E.pt}${E.wie==='Maschine'?' (Maschine)':E.wie==='Gehen'?' (Gegner ist gegangen)':''}</div>${E.straf?`<div>Strafe: ${esc(KR.g.names[E.straf.p])} hat die behaltene Kritische nicht gespielt → ${esc(tName(E.straf.t))} +2</div>`:''}<div>Stand ${KR.g.score[0]} : ${KR.g.score[1]}</div>`;
    if(ph==='over')h+=`<div class="sieg">${esc(tName(KR.g.siegTeam))} ${KR.g.n===4?'gewinnen':'gewinnt'}!</div>`;
    else h+=`<button class="btn" id="next" ${me<0?'disabled':''}>Nächste Runde</button>${window.Ablauf&&Ablauf.andersKnopf?Ablauf.andersKnopf('btn'):''}`;
    h+=`</div>`;
  }else if((ph==='abheben'||ph==='geber')&&KR.g.gezeigt&&KR.g.gezeigt.p===me){
    const c=KR.g.gezeigt.c,k=istKrit(c);
    h+=`<div class="ende"><div class="zeig">${kc(c)}</div><div>${k?`Eine Kritische: <b>${KRIT[kritIdx(c)].n}</b>!`:'Keine Kritische.'}</div><div class="acts">${k?`<button class="btn" data-cut="behalten">Behalten</button><button class="btn ghost" data-cut="zurueck">Zurücklegen</button>`:`<button class="btn" data-cut="weiter">Weiter</button>`}</div></div>`;
  }else h+=`<div class="kt-stich">${KR.g.trick.map(x=>`<figure class="${x.p===KR.g.lastWin?'win':''}">${kc(x.c)}<figcaption>${esc(KR.g.names[x.p])}</figcaption></figure>`).join('')}</div>`;
  if(KR.g.letzter&&(KR.g.phase!=='trickdone')&&(KR.g.trick.length||!['handend','roundend','over'].includes(KR.g.phase)))
    h+=KT.letzter(KR.g.letzter.t.map(x=>`<figure class="${x.p===KR.g.letzter.p?'win':''}">${kc(x.c)}<figcaption>${esc(KR.g.names[x.p])}</figcaption></figure>`).join(''));
  h+=`</div></div>`;
  let msg=KR.g.msg;const wer=i=>esc(KR.g.names[i]);
  if(!msg){
    if(ph==='abheben')msg=KR.g.turn===me?(KR.g.gezeigt?'':'Du hebst ab: unterste Karte ansehen?'):`${KR.g.names[KR.g.turn]} hebt ab …`;
    if(ph==='geber')msg=KR.g.turn===me?(KR.g.gezeigt?'':'Du gibst: unterste Karte vom Rest ansehen?'):`${KR.g.names[KR.g.turn]} (Geber) darf schauen …`;
    if(ph==='schlag')msg=KR.g.turn===me?'Sag den Schlag (einen Wert):':`${KR.g.names[KR.g.turn]} sagt den Schlag …`;
    if(ph==='trumpf')msg=KR.g.turn===me?'Sag den Trumpf (eine Farbe):':`${KR.g.names[KR.g.turn]} sagt den Trumpf …`;
    if(ph==='play')msg=KR.g.turn===me?(KR.g.trick.length?'Du bist dran':'Du spielst aus'):`${KR.g.names[KR.g.turn]} spielt …`;
    if(ph==='antwort')msg=KR.g.turn===me?`${KR.g.names[KR.g.frage.von]} schafft aus – ${KR.g.wert} Punkte. Mitspielen?`:`${KR.g.names[KR.g.frage.von]} schafft aus (${KR.g.wert}) – ${KR.g.names[KR.g.turn]} überlegt …`;
  }
  h+=`<div class="kt-zeile">${esc(msg||'')}</div>`;
  if(KR.g.turn===me&&me>=0){
    if((ph==='abheben'||ph==='geber')&&!KR.g.gezeigt)h+=`<div class="acts"><button class="btn" data-cut="schauen">Ansehen</button><button class="btn ghost" data-cut="nicht">Nicht schauen</button></div>`;
    if(ph==='schlag')h+=`<div class="ansage">${K.RN.map((x,r)=>`<button class="btn" data-schlag="${r}">${K.RL[r]==='A'?'Sau':K.RL[r]}</button>`).join('')}</div>`;
    if(ph==='trumpf')h+=`<div class="ansage">${K.SN.map((x,s)=>`<button class="btn" data-trumpf="${s}">${x}</button>`).join('')}</div>`;
    if(ph==='antwort')h+=`<div class="acts"><button class="btn" data-antw="1">Mitspielen (${KR.g.wert})</button><button class="btn ghost" data-antw="0">Gehen (${esc(tName(KR.g.team[KR.g.frage.von]))} +${gespannt(KR.g.team[me])?2:KR.g.frage.alt})</button></div>`;
    if(ph==='play'&&kannErhoehen(me))h+=`<div class="acts"><button class="btn ghost" id="raise">Ausschaffen: ${KR.g.wert+1}!</button></div>`;
  }
  if(me<0)h+=`<div class="kt-ich">Du schaust zu – beim nächsten Spiel bist du dabei.</div>`;
  else h+=`<div class="kt-ich${dran===me?' dran':''}"><span>${online?esc(KR.g.names[me])+' (du)':'Du'}${me===KR.g.dealer?' · gibst':''}${me===KR.g.cutter&&ph==='abheben'?' · hebst ab':''}</span><span>Stiche ${KR.g.tricks[ich]} : ${KR.g.tricks[1-ich]}</span><span>Runde ${KR.g.handNo} · Ziel ${KR.g.ziel}</span></div>`;
  const can=ph==='play'&&KR.g.turn===me?legal(my):[];
  h+=KT.faecher(el,my,(c,i,st)=>kc(c,'button',`data-card="${i}" style="${st}" ${can.includes(c)?'':'disabled'} aria-label="${K.name(c)}${istKrit(c)?' ('+KRIT[kritIdx(c)].n+')':''}"`,can.includes(c)?' can':''));
  h+=`</div>`;
  if(KR.g.log.length)h+=`<details class="card" style="margin-top:16px"><summary>Verlauf</summary><div style="overflow-x:auto"><table style="border-collapse:collapse;width:100%;text-align:center"><tr><th>Runde</th><th>Ansage</th>${[0,1].map(t=>`<th>${esc(tName(t))}</th>`).join('')}</tr>${KR.g.log.map((L,k)=>`<tr><td>${k+1}</td><td>${L.schlag==null?L.wie:K.RL[L.schlag]+' · '+K.SN[L.trumpf]}</td>${L.score.map((s,t)=>`<td><b>${s}</b> <small>${L.res[t]?'+'+L.res[t]:''}</small></td>`).join('')}</tr>`).join('')}</table></div></details>`;
  {const W=Object.entries(KR.cfg.wins);
    if(W.length&&!GAST())h+=`<p class="sub" style="text-align:center">Gewonnene Spiele: ${W.map(([k,v])=>`${esc(k)} ${v}`).join(' · ')}</p>`}
  const od=[...el.querySelectorAll('details')].map(d=>d.open);
  el.innerHTML=h;el.querySelectorAll('details').forEach((d,i)=>{if(od[i])d.open=true});
  KT.fit(el.querySelector('.kt'));
  KT.nach({stich:KR.g.trick.map(x=>x.p),me,gewinner:KR.g.trick.length?-1:KR.g.turn,klick});klick=null;
}

$('#app').addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t||!KR.g||A.pausiert)return;
  const me=KR.ME();if(me<0)return;let a=null,d={};
  if(t.dataset.card!==undefined){const c=(KR.g.hands[me]||[])[+t.dataset.card];if(!c)return;a='card';d.c={s:c.s,r:c.r};
    klick=t.getBoundingClientRect()}
  if(t.dataset.cut){a='cut';d.v=t.dataset.cut}
  if(t.dataset.schlag){a='schlag';d.v=+t.dataset.schlag}
  if(t.dataset.trumpf){a='trumpf';d.v=+t.dataset.trumpf}
  if(t.dataset.antw){a='antwort';d.v=t.dataset.antw==='1'}
  if(t.id==='raise')a='raise';
  if(t.id==='next')a='next';
  if(!a)return;
  if(GAST())Net.send({t:'act',a,...d});else act(a,me,d);
});
  Object.assign(KR, { render });
})(window.KR = window.KR || {});
