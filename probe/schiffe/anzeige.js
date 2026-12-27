// Schiffe – Anzeige (Meer zeichnen, Flotte, Effekte)
(function (SV) {
  const A = Ablauf, GAST = () => A.tisch && !A.host;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const { L, coord, sunk, ON, ME, ZU, nm } = SV;
function boardHTML(pl,o){
  let h=`<div class="bd${o.small?' sm':''}${o.cls?' '+o.cls:''}" ${o.style?`style="${o.style}"`:''} role="group" aria-label="${o.label}"><span class="lb"></span>${[...L].map(l=>`<span class="lb">${l}</span>`).join('')}`;
  for(let r=0;r<10;r++){h+=`<span class="lb">${r+1}</span>`;
    for(let c=0;c<10;c++){const i=r*10+c,si=pl.at[i],v=pl.shots[i];let k='c';
      if(v===2)k+=sunk(pl,si)?' versenkt':' hit';else if(v)k+=' miss'+(v===3?' auto':'');else if(si>=0&&o.reveal)k+=' ship';
      if(o.last===i)k+=' last';if(o.prev&&o.prev.includes(i))k+=o.bad?' bad':' prev';
      h+=`<button class="${k}" data-b="${o.id}" data-i="${i}" aria-label="${coord(i)}${v===2?' Treffer':v?' Wasser':''}" ${o.click&&(!v||o.id==='setup')?'':'disabled'}></button>`}}
  return h+'</div>';
}
function fleetHTML(pl,sel,setup){
  return`<div class="fleet">${pl.ships.map((s,si)=>`<button data-ship="${si}" aria-label="${s.n}" ${setup?'':'disabled'} aria-pressed="${si===sel}" class="${!setup&&sunk(pl,si)?'sunkx':''}${setup&&s.cells.length?' done':''}"><i>${'<b></b>'.repeat(s.len)}</i>${s.n}</button>`).join('')}</div>`;
}
function cover(t,sub,btn,next){
  const d=document.createElement('div');d.className='cover';d.innerHTML=`<div><h2>${t}</h2><p>${sub}</p><button class="btn" id="cv">${btn}</button></div>`;
  $('#app').innerHTML='';document.body.appendChild(d);d.querySelector('#cv').focus();
  d.querySelector('#cv').onclick=()=>{d.remove();next()};
}
function render(){
  Live.zug(SV.G.phase==='play'&&SV.G.map?SV.G.map[SV.G.cur]:-1);
  const a=$('#app');
  if(SV.G.phase==='start'){a.innerHTML='<p class="msg">Warte auf den Start …</p>';return}
  if(SV.G.phase==='setup'){
    if(ZU()){a.innerHTML=`<p class="msg">${esc(nm(0))} und ${esc(nm(1))} verteilen ihre Flotten …</p>`;return}
    if(ON())SV.G.who=ME();
    const pl=SV.G.P[SV.G.who],all=pl.ships.every(s=>s.cells.length);
    if(ON()&&SV.G.ready[SV.G.who]){a.innerHTML=`<p class="msg">Flotte steht. Warte auf ${esc(nm(1-SV.G.who))} …</p>${boardHTML(pl,{id:'own',reveal:true,label:'Eigenes Meer'})}`;return}
    a.innerHTML=`<div class="setup"><p class="msg">${esc(nm(SV.G.who))}: Flotte verteilen</p><p class="sub">Schiff wählen, dann Feld antippen (Anfang links bzw. oben). Gesetztes Schiff antippen = aufnehmen.</p>
    ${fleetHTML(pl,SV.G.sel,true)}
    <div class="row"><button class="btn" id="rot">${SV.G.hor?'Waagrecht ↔':'Senkrecht ↕'}</button><button class="btn" id="rnd">Zufällig</button><button class="btn" id="undo" ${pl.ships.some(s=>s.cells.length)?'':'disabled'}>↶ Zurück</button></div>
    ${boardHTML(pl,{id:'setup',cls:'platz',reveal:true,click:true,label:'Eigenes Meer'})}
    <div class="row"><button class="btn${SV.G.clrFrage?' frage':''}" id="clr" ${pl.ships.some(s=>s.cells.length)?'':'disabled'}>${SV.G.clrFrage?'Wirklich alle? Nochmal tippen':'Alle entfernen'}</button><button class="btn main" id="ready" ${all?'':'disabled'} style="flex:1">Fertig</button></div></div>`;
    fitBoard();return;
  }
  const me=ON()?ME():SV.G.phase==='over'?0:SV.G.mode==='cpu'?0:SV.G.cur,opp=1-me,P=SV.G.P,over=SV.G.phase==='over';
  const canShoot=!over&&!SV.G.busy&&!SV.G.waiting&&!A.pausiert&&(!ON()||(!ZU()&&SV.G.cur===me));
  /* E1: groß ist immer das Feld, auf das gerade geschossen wird; nach einem Schuss bleibt es kurz stehen, damit man das Ergebnis sieht */
  if(gesehenSn===null)gesehenSn=SV.G.sn||0;
  if(SV.G.sn!==snAlt){snAlt=SV.G.sn;snZeit=Date.now()}
  const frisch=SV.G.sn&&SV.G.sn!==gesehenSn&&SV.G.lsh!=null;
  let big=over?opp:1-SV.G.cur;
  if(!over&&SV.G.lsh!=null&&SV.G.lsh!==SV.G.cur&&Date.now()-snZeit<2000){big=1-SV.G.lsh;clearTimeout(render.t);render.t=setTimeout(render,2050-(Date.now()-snZeit))}
  const shooter=1-big,f=Live.farbe(SV.G.map?SV.G.map[shooter]:shooter),mini=1-big;
  const zu=ZU();   /* Ticket 15: Zuschauer sieht immer die Sicht des Schützen, aber ohne Boote */
  const bigTitel=over?`Meer von ${esc(nm(big))}`:zu?`<b>${esc(nm(shooter))}</b> schießt auf <b>${esc(nm(big))}</b>`:big===me&&SV.G.mode!=='2p'?`<b>${esc(nm(shooter))}</b> schießt auf dein Meer`:`${SV.G.mode==='2p'||shooter===me?'Du schießt':`<b>${esc(nm(shooter))}</b> schießt`} auf das Meer von ${esc(nm(big))}`;
  a.innerHTML=`<div class="spielfeld" style="--f:${f}"><p class="ftitel">${over?`<b>${esc(nm(SV.G.win))} gewinnt!</b>`:bigTitel}</p>
   ${boardHTML(P[big],{id:big===opp?'enemy':'own',cls:'gross',click:canShoot&&big===opp,reveal:over||(big===me&&!ZU()),last:SV.G.last,label:big===opp?'Gegnerisches Meer':'Eigenes Meer'})}
   <div class="unten"><div class="mini"><h4>${mini===me&&!ZU()?'Dein Meer':'Meer von '+esc(nm(mini))}</h4>${boardHTML(P[mini],{id:'mini',reveal:over||(mini===me&&!ZU()),label:'Mini-Karte'})}</div>
    <div class="info"><h4>Flotte von ${esc(nm(zu?big:opp))}</h4>${fleetHTML(P[zu?big:opp])}
    ${SV.G.waiting?`<button class="btn main" id="pass" style="width:100%">Weiter – Handy an ${esc(nm(1-SV.G.cur))}</button>`:''}
    <p class="score">Stand: ${esc(nm(0))} <b>${SV.sc[0]}</b> : <b>${SV.sc[1]}</b> ${esc(nm(1))}</p></div></div></div>`;
  fitBoard();
  if(frisch)effekt(P[big]);
}
let gesehenSn=null,snAlt=null,snZeit=0;
/* A7: großes Feld so groß wie möglich, ohne dass gescrollt werden muss */
function fitBoard(){
  document.body.classList.toggle('setzen',!!document.querySelector('.bd.platz'));
  const b=document.querySelector('.bd.gross');if(!b)return;   /* Ticket 14: Platzierfeld wird nicht mehr verkleinert */
  b.style.width='';
  for(let k=0;k<3;k++){const over=document.documentElement.scrollHeight-innerHeight;if(over<=1)break;b.style.width=Math.max(150,b.offsetWidth-over-2)+'px'}
}
addEventListener('resize',()=>{clearTimeout(fitBoard.t);fitBoard.t=setTimeout(fitBoard,150)});
/* E3: Treffer = Explosion, Versenkt = Schiff sinkt + „Versenkt!“, Wasser = kleiner Platscher (nur bei „viel“) */
function effekt(pl){
  gesehenSn=SV.G.sn;
  const i=SV.G.last,cell=document.querySelector(`.bd.gross [data-i="${i}"]`);if(!cell)return;
  const si=pl.at[i],treffer=pl.shots[i]===2,versenkt=treffer&&sunk(pl,si);
  if(!treffer&&!Live.viel)return;
  const r=cell.getBoundingClientRect(),d=document.createElement('div');
  d.style.left=(r.left+r.width/2)+'px';d.style.top=(r.top+r.height/2)+'px';
  if(treffer){d.className='fx boom';d.textContent='💥'}else d.className='fx platsch';
  document.body.appendChild(d);setTimeout(()=>d.remove(),900);
  if(versenkt){pl.ships[si].cells.forEach(c=>{const e=document.querySelector(`.bd.gross [data-i="${c}"]`);if(e)e.classList.add('sinkt')});
    setTimeout(()=>Live.pop(`${esc(pl.ships[si].n)} versenkt!`,{emoji:'🚢'}),250)}
}
  Object.assign(SV, { boardHTML, fleetHTML, cover, render, fitBoard, effekt });
})(window.SV = window.SV || {});
