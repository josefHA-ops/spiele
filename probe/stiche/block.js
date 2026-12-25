// Stiche – Wizard-Block (nur Punkte eintragen, echte Karten)
(function (ST) {
  const A = Ablauf, GAST = () => A.tisch && !A.host;
  const { esc, $, load, store } = KB;
ST.B=null;let bGemeldet=false;
const BR0={hook:false,zero:false,c:20,p:10,always:false};
function bR(){return Object.assign({},BR0,ST.B&&ST.B.rules)}
function bPts(b,t){const R=bR();return b===t?R.c+t*R.p:(R.always?t*R.p:0)-Math.abs(b-t)*R.p}
function bStart(su){const n=su.spieler.length,R=su.regeln;bGemeldet=false;
  ST.B={players:su.spieler.map(x=>x.name),rounds:[],first:(su.start+n-1)%n,rules:{hook:!!R.hook,zero:!!R.zero,c:R.c||20,p:R.p||10,always:!!R.always}};bNewRound();bSave()}
function bDealer(k){return((ST.B.first||0)+k-1)%ST.B.players.length}
function bForbidden(k){const R=bR();if(!R.hook)return -1;const d=bDealer(k),s=ST.B.cur.bids.reduce((a,b,i)=>i===d?a:a+b,0),f=k-s;return f<0||(f===0&&R.zero)?-1:f}
const bMax=n=>Math.floor(60/n);
function bSave(){if(GAST()){Net.send({t:'act',a:'block',B:ST.B});return}store('wb-game',ST.B);if(A.tisch)Net.send({t:'block',B:ST.B});bEnde()}
function bEnde(){if(!ST.B||ST.B.rounds.length<bMax(ST.B.players.length)){bGemeldet=false;return}if(bGemeldet)return;bGemeldet=true;
  const T=bTotals(),mx=Math.max(...T),mn=Math.min(...T);A.ende({sieger:T.map((t,i)=>t===mx?i:-1).filter(i=>i>=0),verlierer:T.map((t,i)=>t===mn?i:-1).filter(i=>i>=0),punkte:T})}
function bTotals(){return ST.B.players.map((_,i)=>ST.B.rounds.reduce((a,r)=>a+bPts(r.bids[i],r.tricks[i]),0))}
function bNewRound(){const k=ST.B.rounds.length+1;ST.B.cur={bids:ST.B.players.map(()=>0),tricks:ST.B.players.map(()=>0),step:'bid'};return k}
function renderBlock(){const el=$('#block'),od=el.querySelector('details');bDraw(el);const nd=el.querySelector('details');if(od&&od.open&&nd)nd.open=true}
function bDraw(el){
  if(!ST.B){el.innerHTML=`<div class="card"><p class="sub">Warte auf den Start …</p></div>`;return}
  const n=ST.B.players.length,max=bMax(n),k=ST.B.rounds.length+1,done=ST.B.rounds.length>=max,T=bTotals(),best=Math.max(...T);
  let h='';
  if(done){const w=ST.B.players.filter((_,i)=>T[i]===best);h+=`<div class="banner">${w.map(esc).join(' & ')} ${w.length>1?'gewinnen':'gewinnt'} mit ${best} Punkten!</div>`}
  else{
    const dealer=bDealer(k),order=Array.from({length:n},(_,j)=>(dealer+1+j)%n),c=ST.B.cur,bid=c.step==='bid',fb=bid?bForbidden(k):-1,bad=fb>=0&&c.bids[dealer]===fb;
    const sb=c.bids.reduce((a,b)=>a+b,0),st=c.tricks.reduce((a,b)=>a+b,0);
    h+=`<div class="card"><h2>Runde ${k} von ${max} · ${k} ${k===1?'Karte':'Karten'}</h2><p class="sub">${esc(ST.B.players[dealer])} gibt · ${esc(ST.B.players[order[0]])} sagt zuerst an${k===max?' · letzte Runde, kein Trumpf':''}</p>
    <div class="sub" style="margin:0;font-weight:600">${bid?'Ansagen':'Gemachte Stiche'}</div>
    ${order.map(i=>`<div class="prow"><div class="nm">${esc(ST.B.players[i])}${bid?(i===dealer&&fb>=0?`<small class="${bad?'warn':''}">darf nicht ${fb} sagen</small>`:''):`<small>angesagt: ${c.bids[i]}</small>`}</div><div class="stp"><button data-st="${i}:-1" aria-label="weniger">−</button><b>${bid?c.bids[i]:c.tricks[i]}</b><button data-st="${i}:1" aria-label="mehr">+</button></div></div>`).join('')}
    <p>${bid?`Ansagen zusammen: <b>${sb}</b> bei ${k} Stichen – ${sb>k?'überboten':sb<k?'unterboten':(bR().hook?'<span class="warn">geht genau auf – nicht erlaubt</span>':'<span class="warn">geht genau auf</span>')}`:`Stiche zusammen: <b>${st}</b> von ${k} ${st===k?'<span class="ok">✓</span>':'<span class="warn">– muss genau '+k+' sein</span>'}`}</p>
    <div class="row">${bid?`<button class="btn main" id="bnext" ${bad?'disabled':''}>Ansagen fertig – Stiche eintragen</button>`:`<button class="btn" id="bback">Zurück zu Ansagen</button><button class="btn main" id="bscore" ${st===k?'':'disabled'}>Runde werten</button>`}</div></div>`;
  }
  h+=`<div class="card"><h2>Punktestand</h2><div class="scroll"><table><thead><tr><th>R.</th>${ST.B.players.map((p,i)=>`<th class="${T[i]===best&&ST.B.rounds.length?'lead':''}">${esc(p)}</th>`).join('')}</tr></thead><tbody>`;
  const run=ST.B.players.map(()=>0);
  ST.B.rounds.forEach((r,ri)=>{h+=`<tr><td>${ri+1}</td>${ST.B.players.map((_,i)=>{const p=bPts(r.bids[i],r.tricks[i]);run[i]+=p;return`<td class="${r.bids[i]===r.tricks[i]?'hit':'miss'}"><b>${run[i]}</b><small>${r.bids[i]}/${r.tricks[i]} · ${p>0?'+':''}${p}</small></td>`}).join('')}</tr>`});
  if(!ST.B.rounds.length)h+=`<tr><td colspan="${n+1}" style="color:var(--muted)">Noch keine Runde gewertet.</td></tr>`;
  h+=`</tbody></table></div><p class="sub" style="margin-top:8px">Klein darunter: angesagt/gemacht · Punkte der Runde</p>
  <div class="row">${ST.B.rounds.length?'<button class="btn" id="bundo">Letzte Runde korrigieren</button>':''}</div></div>`;
  el.innerHTML=h;
}
$('#block').addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t||!ST.B||A.pausiert)return;
  if(A.tisch&&A.ich<0)return;   // Zuschauer tragen nichts ein
  if(t.dataset.st){const[i,d]=t.dataset.st.split(':').map(Number),k=ST.B.rounds.length+1,a=ST.B.cur.step==='bid'?ST.B.cur.bids:ST.B.cur.tricks;a[i]=Math.max(0,Math.min(k,a[i]+d));bSave();return renderBlock()}
  if(t.id==='bnext'){ST.B.cur.step='trick';ST.B.cur.tricks=ST.B.cur.bids.slice();bSave();return renderBlock()}
  if(t.id==='bback'){ST.B.cur.step='bid';bSave();return renderBlock()}
  if(t.id==='bscore'){ST.B.rounds.push({bids:ST.B.cur.bids,tricks:ST.B.cur.tricks});bNewRound();bSave();return renderBlock()}
  if(t.id==='bundo'){const r=ST.B.rounds.pop();ST.B.cur={bids:r.bids,tricks:r.tricks,step:'trick'};bSave();return renderBlock()}
});
  function bLaden(){
  ST.B=load('wb-game',null);if(!ST.B)return false;
  bGemeldet=false;renderBlock();if(A.tisch)Net.send({t:'block',B:ST.B});bEnde();return true;
}
  Object.assign(ST, { bStart, renderBlock, bSave, bLaden });
})(window.ST = window.ST || {});
