// Kniffel – Anzeige (Würfel, Block, Siege und Partien zeichnen)
(function (KN) {
  const A = Ablauf, GAST = () => A.tisch && !A.host;
  const L = Live;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const { UP, LOW, FN, calc, sIdx, turnOf, scoreFor, tipp, leerW, winner, sorted, meineSpalte, andere, fertig, eintragen } = KN;
const PIPS={1:[[2,2]],2:[[1,1],[3,3]],3:[[1,1],[2,2],[3,3]],4:[[1,1],[3,1],[1,3],[3,3]],5:[[1,1],[3,1],[2,2],[1,3],[3,3]],6:[[1,1],[3,1],[1,2],[3,2],[1,3],[3,3]]};
const die=n=>`<svg class="die" viewBox="0 0 24 24" aria-hidden="true"><rect x="1.5" y="1.5" width="21" height="21" rx="4" fill="none" stroke="currentColor" stroke-width="2"/>${PIPS[n].map(([x,y])=>`<circle cx="${x*6}" cy="${y*6}" r="2" fill="currentColor"/>`).join('')}</svg>`;
const dieSvg=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${PIPS[n].map(([x,y])=>`<circle cx="${x*6}" cy="${y*6}" r="2.3" fill="currentColor"/>`).join('')}</svg>`;
function toast(t){const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',2500)}
function fmtDate(ms){return new Date(ms).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'})}
/* Ticket 34: was zuletzt eingetragen wurde – erst groß mit den Würfeln (nur bei Mitspielern), danach klein bis zum nächsten Eintrag */
const GROSS_MS=2200;
let letzterEintrag,grossBis=0,grossT=0;
function neuerEintrag(p){
  const l=p.w.last,key=p.id+(l?'|'+l.c+'|'+l.k:'');
  if(letzterEintrag!==undefined&&key!==letzterEintrag&&l&&l.d){
    const mein=meineSpalte(p),menschen=p.names.filter((_,i)=>!A.cpu(sIdx(p,i))).length;
    const selbst=mein===l.c||(mein===-2&&menschen===1&&!A.cpu(sIdx(p,l.c)));
    clearTimeout(grossT);grossBis=0;
    if(!selbst){grossBis=Date.now()+GROSS_MS;grossT=setTimeout(render,GROSS_MS+20)}
  }
  if(!l||!l.d)grossBis=0;   // neue Partie: nichts mehr groß zeigen
  letzterEintrag=key;
}
const zuletzt=p=>{const l=p.w.last;
  return l&&l.d?`<p class="zul">Zuletzt: ${esc(p.names[l.c])} · ${FN[l.k]} · <b>${l.v||'gestrichen'}</b></p>`:''};
function grossHtml(p,darf){
  const l=p.w.last;
  return`<div class="wer" style="--f:${L.farbe(sIdx(p,l.c))}"><b>${esc(p.names[l.c])}</b> ${l.v?'trägt ein':'streicht'}</div>
  <div class="dz">${l.d.map(d=>`<button disabled aria-label="Würfel: ${d}">${dieSvg(d)}</button>`).join('')}</div>
  <p class="eintrag" role="status">${FN[l.k]} <b>${l.v||'—'}</b></p><div class="dact">${darf?'<button class="btn main" id="roll">Würfeln</button>':''}</div>`;
}
function renderDice(){
  const box=$('#dicebox'),p=KN.parts[KN.cur];
  if(!p||!p.digital||KN.cur!==KN.akt){box.innerHTML='';box.hidden=true;return}
  box.hidden=false;
  const t=turnOf(p),w=p.w;neuerEintrag(p);
  if(t<0){box.innerHTML=`<div class="wer">Partie fertig</div>${zuletzt(p)}`;return}
  const mein=meineSpalte(p),darf=(mein===-2||mein===t)&&!w.antrag&&!A.pausiert&&KN.cpuDran(p)<0;
  if(Date.now()<grossBis&&!w.antrag&&!(darf&&w.rolls)){box.innerHTML=grossHtml(p,darf);return}
  const anim=w.wurf!==KN.wurfGesehen&&L.viel;KN.wurfGesehen=w.wurf;
  const f=L.farbe(sIdx(p,t));
  const v=w.pick?scoreFor(w.pick,w.dice):0;
  let knopf='';
  if(darf){
    if(w.pick)knopf=`<button class="btn main" id="enter" ${v?'':'hidden'}>Eintragen (${v})</button><button class="btn" id="strike">Streichen</button>${A.tisch&&andere(p,t).length?'<button class="btn klein" id="antrag">Abweichung beantragen</button>':''}`;
    else knopf=`<button class="btn main" id="roll" ${w.rolls>=3?'disabled':''}>${w.rolls?w.rolls>=3?'Feld im Block antippen':`Nochmal (${w.rolls+1}/3)`:'Würfeln'}</button>`;
  }
  const tk=p.tipps&&w.rolls&&darf&&!w.pick?tipp(p,t):null;
  let info;
  if(w.antrag){const a=w.antrag,n=andere(p,a.c).length,ich=A.tisch&&Net.cid!==p.cids[a.c]&&p.cids.includes(Net.cid);
    info=`<div class="antrag"><b>${esc(p.names[a.c])}</b> möchte bei <b>${FN[a.k]}</b> ${a.v} eintragen (Wurf ergibt ${scoreFor(a.k,w.dice)}).<br>Abstimmung (geheim): ${a.ja+a.nein} von ${n} haben abgestimmt.
      ${ich&&!w.antrag.wer.includes(Net.cid)&&!KN.stimmeAb[a.id]?'<div class="row"><button class="btn main" data-vote="1">Genehmigen</button><button class="btn" data-vote="0">Ablehnen</button></div>':''}</div>`}
  else info=`<p class="note">${!w.rolls?(darf?'Würfeln!':'wartet aufs Würfeln …'):w.pick?`${esc(FN[w.pick])}: ${v?v+' Punkte':'0 Punkte – nur Streichen'}`:darf?`Würfel antippen = halten. Dann ein Feld in deiner Spalte antippen.${tk?` <b class="tipp">Tipp: ${FN[tk]} (${scoreFor(tk,w.dice)})</b>`:''}`:`Würfel ${w.held.some(x=>x)?'gehalten: '+w.dice.filter((_,i)=>w.held[i]).join(' '):'– noch nichts gehalten'}`}</p>`;
  box.innerHTML=`<div class="wer" style="--f:${f}"><b>${esc(p.names[t])}</b> ${w.rolls?`· ${w.rolls}. Wurf von 3`:''}</div>
  <div class="dz">${w.dice.map((d,i)=>`<button data-die="${i}" class="${w.held[i]?'h':''}${anim&&!w.held[i]?' r':''}" ${darf&&w.rolls&&w.rolls<3&&!w.pick?'':'disabled'} aria-pressed="${!!w.held[i]}" aria-label="Würfel ${i+1}: ${w.rolls?d:'noch nicht geworfen'}">${w.rolls?dieSvg(d):''}</button>`).join('')}</div>
  ${info}${w.antrag?'':zuletzt(p)}<div class="dact">${knopf}</div>`;
}
KN.stimmeAb={};
function render(){
  const g=$('#game'),p=KN.parts[KN.cur];
  renderDice();
  if(!p){g.innerHTML=`<div class="empty"><p>${GAST()?'Warte auf den Start …':'Neue Partie: Menü ☰ oben rechts.'}</p></div>`;renderSide();L.zug(-1);return}
  const live=KN.cur===KN.akt,t=p.digital?turnOf(p):-1,w=p.w||leerW(),mein=meineSpalte(p);
  L.zug(live&&t>=0?sIdx(p,t):-1);
  const R=p.s.map(calc),maxEnd=Math.max(...R.map(r=>r.end)),lead=R.some(r=>r.end>0)?maxEnd:-1;
  const lk=w.last?KN.cur+'|'+w.last.c+'|'+w.last.k:'',blitz=!!lk&&render.lk!==undefined&&render.lk!==lk;render.lk=lk;   /* Ticket 13: nur wenn neu eingetragen */
  const tk=live&&p.digital&&p.tipps&&w.rolls&&!w.pick&&(mein===-2||mein===t)&&KN.cpuDran(p)<0?tipp(p,t):null;
  const head=`<thead><tr><th class="lab">${live?'':'<button id="back" class="zur">‹ laufende Partie</button>'}</th>${p.names.map((n,i)=>`<th class="${R[i].end===lead&&p.names.length>1?'lead':''}${i===t?' turn':''}" style="--f:${L.farbe(sIdx(p,i))}"><span>${esc(n)}</span></th>`).join('')}</tr></thead>`;
  const cell=(k,i)=>{const sc=p.s[i],v=sc[k],last=w.last&&w.last.c===i&&w.last.k===k;
    const vor=live&&p.digital&&i===t&&w.rolls&&v===undefined;
    const cls=[v==='x'?'x':'',last?'neu':'',last&&blitz?'blitz':'',vor&&w.pick===k?'pick':'',tk===k&&i===t?'tip':''].join(' ');
    return`<td><button data-c="${i}" data-k="${k}" class="${cls}" aria-label="${FN[k]} ${esc(p.names[i])}">${vor?`<span class="g">${scoreFor(k,w.dice)}</span>`:v===undefined?'':v==='x'?'—':v}</button></td>`};
  const row=([k,l,,sub],icon)=>`<tr><th class="lab">${icon?`<span class="dice">${die(icon)}<span>${l}</span></span>`:`${l}<small>${sub}</small>`}</th>${p.s.map((_,i)=>cell(k,i)).join('')}</tr>`;
  const sum=(l,f)=>`<tr class="sum"><th class="lab">${l}</th>${R.map(f).join('')}</tr>`;
  g.innerHTML=`<table>${head}<tbody>
  ${UP.map((r,i)=>row([r[0],r[1],0,''],i+1)).join('')}
  ${sum('Bonus ab 63<small>plus 35</small>',r=>`<td>${r.bonus?35:r.upDone?'—':`<small>noch ${63-r.up}</small>`}</td>`)}
  ${sum('gesamt oben',r=>`<td>${r.upT}</td>`)}
  <tr class="luecke" aria-hidden="true"><th></th>${R.map(()=>'<td></td>').join('')}</tr>
  ${LOW.map(r=>row(r)).join('')}
  ${sum('gesamt unten',r=>`<td>${r.low}</td>`)}
  <tr class="end"><th class="lab" style="color:#fff">Endsumme</th>${R.map(r=>`<td>${r.end}</td>`).join('')}</tr>
  </tbody></table>${!p.digital&&!A.tisch&&live?`<div class="row" style="padding:6px"><button class="btn" id="un" ${KN.undo.length?'':'disabled'}>Rückgängig</button></div>`:''}`;
  fitTable();renderSide();
}
/* Würfel + Block auf einen Bildschirm (Plan A7): Zeilenhöhe an den Platz unter dem Würfelkasten anpassen */
function fitTable(){
  const tb=document.querySelector('#game table'),R=document.documentElement.style;if(!tb)return;
  const w=innerWidth;if(fitTable.w!==w){fitTable.w=w;fitTable.h=0}
  fitTable.h=Math.max(fitTable.h||0,innerHeight,window.visualViewport?visualViewport.height:0);
  const top=tb.getBoundingClientRect().top+scrollY,extra=$('#un')?56:0,H=fitTable.h-top-extra-8;
  let rh=Math.min(48,(H-10)/19);
  for(let i=0;i<5;i++){R.setProperty('--rh',Math.max(24,rh).toFixed(1)+'px');const h=tb.getBoundingClientRect().height;   /* 20.12.: mind. 24 px, sonst zu klein zum Antippen – dann scrollt der Block */
    if(h<=H||rh<=24)break;rh=rh*H/h-.3}
}
addEventListener('resize',()=>{if($('#sheet').classList.contains('open'))return;clearTimeout(fitTable.t);fitTable.t=setTimeout(fitTable,150)});
function renderSide(){
  const list=sorted(),w={};
  list.forEach(p=>{const x=winner(p);if(x&&x!=='unentschieden')w[x]=(w[x]||0)+1});
  const names=[...new Set(list.flatMap(p=>p.names))];
  $('#side').innerHTML=`<h2>Siege ${I.knopf('Gewertet wird eine Partie, wenn alle 13 Felder jedes Spielers ausgefüllt oder gestrichen sind.')}</h2>
  <div class="wins">${names.length?names.map(n=>`<div>${esc(n)}<b>${w[n]||0}</b></div>`).join(''):'<p class="note" style="margin:0">Noch keine fertige Partie.</p>'}</div>
  <h2>Partien</h2>
  <div class="list">${list.map(p=>{const R=p.s.map(calc),x=winner(p);return`<button data-open="${esc(p.id)}" class="${p.id===KN.cur?'on':''}">Partie ${p.nr} · ${fmtDate(p.created)}<br><span>${p.names.map((n,i)=>`${esc(n)} ${R[i].end}`).join(' · ')}${x?` · ${x==='unentschieden'?'Unentschieden':esc(x)+' gewinnt'}`:' · läuft'}</span></button>`}).join('')}</div>
  ${KN.cur&&KN.cur!==KN.akt&&!A.tisch?`<p class="note"><button class="btn" id="del" style="border-color:#d0342c;color:#d0342c">Diese Partie löschen</button></p>`:''}`;
}
  Object.assign(KN, { toast, fmtDate, renderDice, render, fitTable, renderSide });
})(window.KN = window.KN || {});
