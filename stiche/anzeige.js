// Stiche – Anzeige (Tisch zeichnen, Tippen auf Karten und Knöpfe)
(function (ST) {
  const A = Ablauf, GAST = () => A.tisch && !A.host;
  const { esc, $ } = KB;
  const { SU, SN, cname, cardHTML, led, legal, forbiddenBid, ME, totals, act } = ST;
let klick=null;
function renderSpiel(){
  if(ST.tab==='spiel')Live.zug(ST.g&&(ST.g.phase==='bid'||ST.g.phase==='play')?ST.g.turn:ST.g&&ST.g.phase==='trump'?ST.g.dealer:-1);
  const el=$('#spiel'),online=A.tisch;
  if(!ST.g){el.innerHTML=`<div class="card"><p class="sub">Warte auf den Start …</p></div>`;return}
  KT.vor(el);
  const T=totals(),n=ST.g.n,ph=ST.g.phase,me=ME(),my=ST.g.hands[me]||[];
  const dran=ph==='bid'||ph==='play'?ST.g.turn:ph==='trump'?ST.g.dealer:-1;
  /* Ticket 10: Sitzkreis im Uhrzeigersinn; beim Ansagen große Ansage-Zahl, im Spiel groß „gemacht/angesagt“ (z. B. 1/2) */
  const ansage=ph==='trump'||ph==='bid';
  const gross=i=>{const b=ST.g.bids[i];
    if(b==null)return dran===i&&ph==='bid'?'<span class="kt-g-denkt">…</span>':'<span class="kt-g-frage">?</span>';
    if(ansage)return`${b}`;
    const w=ST.g.won[i];return`<span class="${w===b?'kt-g-gut':w>b?'kt-g-drueber':''}">${w}/${b}</span>`};
  const klein=i=>ansage?(ST.g.bids[i]==null?'sagt noch an':'angesagt'):`${T[i]} P.`;
  let h=`<div class="felt kt">`+KT.kreis({n,me,dran,farbe:i=>Live.farbe(i),name:i=>esc(ST.g.names[i]),gross,klein,
    chip:i=>i===ST.g.dealer?'gibt':(ph==='play'||ph==='trickdone')&&i===ST.g.leader&&ST.g.trick.length?'raus':''});
  /* Mitte: Trumpf groß links, daneben Stich bzw. Ansage-/Trumpfauswahl */
  const trTxt=ST.g.ts>=0?`<b class="${ST.g.ts>=2?'rot':''}">${SU[ST.g.ts]} ${SN[ST.g.ts]}</b>`:ph==='trump'?'<b>Geber wählt</b>':'<b>kein Trumpf</b>';
  const gross16=ph==='bid'&&ST.g.turn===me&&ST.g.round>9;   /* viele Ansagen: Trumpf oben, darunter 3 Reihen große Knöpfe */
  h+=`<div class="kt-mitte${gross16?' breit':''}"><div class="trbox">${ST.g.trump?cardHTML(ST.g.trump):'<div class="pc leer">–</div>'}<div>Trumpf<br>${trTxt}</div></div><div class="mid">`;
  if(ph==='trump'&&ST.g.dealer===me)h+=`<div class="suits">${SU.map((s,i)=>`<button data-trump="${i}" aria-label="${SN[i]}" style="color:${i>=2?'#d42a2a':'#111'}">${s}</button>`).join('')}</div>`;
  else if(ph==='bid'&&ST.g.turn===me){const f=forbiddenBid(me);h+=`<div class="bids${ST.g.round>9?" viele":""}" style="--spalten:${Math.max(6,Math.ceil((ST.g.round+1)/3))}">${Array.from({length:ST.g.round+1},(_,b)=>`<button data-bid="${b}" ${b===f?'disabled title="geht nicht auf"':''}>${b}</button>`).join('')}</div>`}
  else if(ph==='roundend'||ph==='over'){
    const last=ST.g.hist[ST.g.hist.length-1];
    h+=`<div class="ende"><b>${ph==='over'?'Spiel vorbei!':'Runde vorbei'}</b>${A.rangliste({namen:ST.g.names,werte:T,ich:me,
      mitte:i=>`${last[i].b}/${last[i].t} <span class="${last[i].p>0?'hit':'miss'}">${last[i].p>0?'+':''}${last[i].p}</span>`})}`;
    if(ph==='over'){const best=Math.max(...T);h+=`<div class="sieg">${ST.g.names.filter((_,i)=>T[i]===best).map(esc).join(' & ')} gewinnt mit ${best} Punkten</div>`}
    if(ph!=='over')h+=`<button class="btn main" id="snext" ${me<0?'disabled':''}>Nächste Runde</button>${window.Ablauf&&Ablauf.andersKnopf?Ablauf.andersKnopf('btn'):''}`;
    h+=`</div>`;
  }
  else h+=`<div class="kt-stich">${ST.g.trick.map(x=>`<figure class="${x.p===ST.g.lastWin?'win':''}">${cardHTML(x.c)}<figcaption>${esc(ST.g.names[x.p])}</figcaption></figure>`).join('')}</div>`;
  if(ST.g.letzter&&(ST.g.phase!=='trickdone')&&(ST.g.trick.length||!['handend','roundend','over'].includes(ST.g.phase)))
    h+=KT.letzter(ST.g.letzter.t.map(x=>`<figure class="${x.p===ST.g.letzter.p?'win':''}">${cardHTML(x.c)}<figcaption>${esc(ST.g.names[x.p])}</figcaption></figure>`).join(''));
  h+=`</div></div>`;
  const msg=ST.g.msg||(ph==='trump'?(ST.g.dealer===me?'Zauberer aufgedeckt – du bestimmst Trumpf':`${ST.g.names[ST.g.dealer]} bestimmt Trumpf …`):ph==='bid'?(ST.g.turn===me?'Deine Ansage: wie viele Stiche machst du?':`${ST.g.names[ST.g.turn]} sagt an …`):ph==='play'?(ST.g.turn===me?(ST.g.trick.length?(led()>=0?'Du bist dran – Farbe bedienen (Zauberer und Narr gehen immer)':'Du bist dran – alles erlaubt'):'Du spielst aus'):`${ST.g.names[ST.g.turn]} spielt …`):'');
  h+=`<div class="kt-zeile">${esc(msg)}</div>`;
  if(me<0)h+=`<div class="kt-ich">Du schaust zu – beim nächsten Spiel bist du dabei. · Runde ${ST.g.round}/${ST.g.max}</div>`;
  else h+=`<div class="kt-ich st-ich${dran===me?' dran':''}" style="--f:${Live.farbe(me)}"><span class="st-wer">${online?esc(ST.g.names[me])+' (du)':'Du'}${me===ST.g.dealer?' · gibst':''}</span><b class="st-g">${gross(me)}</b><span>${ansage?(ST.g.bids[me]==null?'Ansage':'angesagt'):'Stiche'}</span><span>${T[me]} P.</span><span>Runde ${ST.g.round}/${ST.g.max}</span></div>`;
  const can=ph==='play'&&ST.g.turn===me?legal(my):[];
  h+=KT.faecher(el,my,(c,i,st)=>cardHTML(c,'button',`data-card="${i}" style="${st}" ${can.includes(c)?'':'disabled'} aria-label="${cname(c)}"`,can.includes(c)?' can':''))+`</div>`;
  h+=`<details class="card"><summary>Punkte-Tabelle</summary><div class="scroll"><table><thead><tr><th>R.</th>${ST.g.names.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${(()=>{const run=ST.g.names.map(()=>0);return ST.g.hist.map((r,ri)=>`<tr><td>${ri+1}</td>${r.map((x,i)=>{run[i]+=x.p;return`<td class="${x.p>0?'hit':'miss'}"><b>${run[i]}</b><small>${x.b}/${x.t} · ${x.p>0?'+':''}${x.p}</small></td>`}).join('')}</tr>`).join('')||`<tr><td colspan="${n+1}">Noch keine Runde fertig.</td></tr>`})()}</tbody></table></div></details>
  <details class="card"><summary>Regeln</summary><ul style="font-size:15px;padding-left:20px;margin:4px 0">
<li>60 Karten: 4 Farben mit 1–13, dazu 4× <b>Zauberer</b> (höchste Karte) und 4× <b>Narr</b> (niedrigste Karte).</li>
<li>Runde 1: jeder 1 Karte, Runde 2: 2 Karten usw. Alle Runden: 20 bei 3 Spielern, 15 bei 4, 12 bei 5, 10 bei 6.</li>
<li>Die oberste Karte vom Rest bestimmt Trumpf. Narr aufgedeckt: kein Trumpf. Zauberer aufgedeckt: der Geber wählt Trumpf. Letzte Runde: kein Trumpf.</li>
<li>Jeder sagt an, wie viele Stiche er macht. Farbe muss bedient werden – Zauberer und Narr darf man aber immer legen.</li>
<li>Den Stich bekommt der erste Zauberer, sonst der höchste Trumpf, sonst die höchste Karte der angespielten Farbe. Nur Narren im Stich: der erste Narr.</li>
<li>Kommt ein Zauberer zuerst, ist alles frei. Kommt ein Narr zuerst, bestimmt die nächste Karte die Farbe.</li>
<li>Genau getroffen: 20 + 10 je Stich. Daneben: −10 je Stich Abweichung.</li></ul></details>`;
  const od=[...el.querySelectorAll('details')].map(d=>d.open);
  el.innerHTML=h;el.querySelectorAll('details').forEach((d,i)=>{if(od[i])d.open=true});
  KT.fit(el.querySelector('.kt'));
  KT.nach({stich:ST.g.trick.map(x=>x.p),me,gewinner:ST.g.trick.length?-1:ST.g.leader,klick});klick=null;
}
$('#spiel').addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t)return;
  if(!ST.g||A.pausiert)return;
  const me=ME(),guest=GAST();if(me<0)return;
  let a=null,d={};
  if(t.id==='snext')a='next';
  if(t.dataset.bid!==undefined){a='bid';d.b=+t.dataset.bid}
  if(t.dataset.trump!==undefined){a='trump';d.s=+t.dataset.trump}
  if(t.dataset.card!==undefined){const c=(ST.g.hands[me]||[])[+t.dataset.card];if(!c)return;a='card';d.c={s:c.s,r:c.r};klick=t.getBoundingClientRect()}
  if(!a)return;
  if(guest)Net.send({t:'act',a,...d});else act(a,me,d);
});
  Object.assign(ST, { renderSpiel });
})(window.ST = window.ST || {});
