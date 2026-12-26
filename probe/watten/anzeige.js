// Watten – Anzeige: Tisch zeichnen, Tausch- und Ranglisten-Animation, Tippen auf Karten und Knöpfe.
(function (WA) {
  const { esc, $, kc, KRIT, kritIdx, istKrit } = KB, K = Karten, A = Ablauf;
  const { mult, R, legal, canFold, foldGrund, tauschMax, istUp } = WA;
  let tSeen = null, neuStart = 0, animLog = null;
/* ---------- Anzeige ---------- */
function render(){
  Live.zug(WA.g&&(WA.g.phase==='decide'||WA.g.phase==='play')?WA.g.turn:-1);
  const el=$('#app'),online=A.tisch;
  if(WA.B)return WA.blockZeigen(el);   // nur mitschreiben (block.js)
  if(!WA.g){const W=Object.entries(WA.cfg.wins);
    el.innerHTML=`<div class="card"><p class="sub">Warte auf den Start …</p>${W.length?`<p class="sub">Gewonnene Spiele: ${W.map(([k,v])=>`${esc(k)} ${v}`).join(' · ')}</p>`:''}</div>`;return}
  KT.vor(el);
  const me=WA.ME(),my=WA.g.hands[me]||[],ph=WA.g.phase,m=mult();
  const dran=ph==='decide'||ph==='play'?WA.g.turn:-1;
  const stand=i=>WA.g.folded[i]?(WA.g.n===2?'setzt aus':'ausgestiegen'):ph==='decide'?(WA.g.decided[i]?(R().tausch?`getauscht: ${WA.g.swapped[i]}`:'spielt mit'):i===WA.g.dealer?'gibt':'…'):`<b>Stiche ${WA.g.won[i]}</b>`;
  let h=`<div class="felt kt">`+KT.gegner({n:WA.g.n,me,dran,farbe:i=>Live.farbe(i),
    name:i=>esc(WA.g.names[i]),anzahl:i=>(WA.g.hands[i]||[]).length,aus:i=>WA.g.folded[i],zeilen:2,
    info:i=>`${stand(i)}<br><small>${WA.g.score[i]} Punkte</small>`});
  /* Mitte: Trumpfkarte groß (4. Karte des Gebers), daneben der Stich */
  h+=`<div class="kt-mitte"><div class="upbox">${kc(WA.g.up)}<div>Trumpf <b>${K.SN[WA.g.ts]}</b>${m>1?'<br><b class="dop">Herz: doppelt!</b>':''}<br><small>${WA.g.upBeimGeber?`liegt bei ${me===WA.g.dealer?'dir':esc(WA.g.names[WA.g.dealer])}`:'gespielt/getauscht'}</small></div></div><div class="mid">`;
  if(ph==='handend'||ph==='over'){
    const L=WA.g.log[WA.g.log.length-1];
    const alt=L.alt||L.score.map((x,i)=>x-(L.res[i]||0)),ord=WA.g.names.map((_,i)=>i).sort((a,b)=>WA.g.score[a]-WA.g.score[b]||a-b);
    const platz=i=>1+WA.g.score.filter(x=>x<WA.g.score[i]).length;   // wenig Punkte = vorne (Ziel 0)
    h+=`<div class="ende"><b>${ph==='over'?'Spiel vorbei!':'Spiel '+WA.g.handNo+' vorbei'}</b>${L.aus>=0?`<div>${esc(WA.g.names[L.aus])} hat ausgesetzt</div>`:''}<div class="rangl">${ord.map(i=>`<div class="rang${platz(i)===1?' erst':''}" data-p="${i}"><span>${platz(i)}.</span><span class="nm">${esc(WA.g.names[i])}${i===me?' (du)':''}</span><span class="df">${L.res[i]===null?(L.aus===i?'setzt aus':WA.g.n===2?'±0':'ausgestiegen'):(L.res[i]>0?'+':'')+L.res[i]}</span><b class="sc" data-von="${alt[i]}">${WA.g.score[i]}</b></div>`).join('')}</div>`;
    if(ph==='over')h+=`<div class="sieg">${WA.g.winners.map(p=>esc(WA.g.names[p])).join(' & ')} ${WA.g.winners.length>1?'gewinnen':'gewinnt'}!</div>`;
    else h+=`<button class="btn" id="next" ${me<0?'disabled':''}>Nächstes Spiel</button>${window.Ablauf&&Ablauf.andersKnopf?Ablauf.andersKnopf('btn'):''}`;
    h+=`</div>`;
  }else h+=`<div class="kt-stich">${WA.g.trick.map(x=>`<figure class="${x.p===WA.g.lastWin?'win':''}">${kc(x.c)}<figcaption>${esc(WA.g.names[x.p])}</figcaption></figure>`).join('')}</div>`;
  if(WA.g.letzter&&(WA.g.phase!=='trickdone')&&(WA.g.trick.length||!['handend','roundend','over'].includes(WA.g.phase)))
    h+=KT.letzter(WA.g.letzter.t.map(x=>`<figure class="${x.p===WA.g.letzter.p?'win':''}">${kc(x.c)}<figcaption>${esc(WA.g.names[x.p])}</figcaption></figure>`).join(''));
  h+=`</div></div>`;
  let msg=WA.g.msg;
  if(!msg){
    if(ph==='decide')msg=WA.g.turn===me?(R().tausch?`Bis zu ${tauschMax(me)} Karten zum Tauschen antippen – oder mitspielen`:'Mitspielen oder aussteigen?'):`${WA.g.names[WA.g.turn]} überlegt …`;
    if(ph==='play')msg=WA.g.turn===me?(WA.g.trick.length?'Du bist dran':'Du spielst aus'):`${WA.g.names[WA.g.turn]} spielt …`;
  }
  h+=`<div class="kt-zeile">${esc(msg||'')}</div>`;
  const ex=ph==='decide'&&WA.g.turn===me;
  if(ex){
    const fg=foldGrund(me),o=1-me;
    h+=`<div class="acts"><button class="btn" id="swap">${WA.sel.length?`${WA.sel.length} ${WA.sel.length===1?'Karte':'Karten'} tauschen`:R().tausch?'Ohne Tauschen spielen':'Mitspielen'}</button>${fg?'':`<button class="btn ghost" id="fold">${WA.g.n===2?`Aussetzen (${esc(WA.g.names[o])} −${5*m})`:'Aussteigen'}</button>`}</div>${fg?`<div class="kt-zeile" style="font-size:14px;color:#fff;opacity:.85">${esc(fg)}</div>`:''}`;
  }
  if(me<0)h+=`<div class="kt-ich">Du schaust zu – beim nächsten Spiel bist du dabei.</div>`;
  else h+=`<div class="kt-ich${dran===me?' dran':''}${WA.g.folded[me]?' aus':''}">${WA.g.folded[me]?`<span>${stand(me)}</span>`:ph==='decide'?`<span>${me===WA.g.dealer?'Du gibst':'Du'}${WA.g.decided[me]?' · '+stand(me):''}</span>`:`<span>Deine Stiche <b class="pt">${WA.g.won[me]}</b></span>`}</div>`;   // Ticket 5: unten nur die eigenen Stiche
  const can=ph==='play'&&WA.g.turn===me?legal(my):[];
  const nk=Date.now()-neuStart<2600&&WA.g.neu&&WA.g.neu.p===me?WA.g.neu.karten:[],istNeu=c=>nk.some(x=>x&&x.s===c.s&&x.r===c.r);
  h+=KT.faecher(el,my,(c,i,st)=>{const on=(ex&&R().tausch)||can.includes(c);
    return kc(c,'button',`data-card="${i}" style="${st}${istNeu(c)?`;animation-delay:${neuStart-Date.now()}ms`:''}" ${on?'':'disabled'} aria-label="${K.name(c)}${istKrit(c)?' ('+KRIT[kritIdx(c)].n+')':''}${istUp(c)&&me===WA.g.dealer?' (Trumpfkarte)':''}"`,(ex&&WA.sel.includes(i)?' sel':'')+(can.includes(c)?' can':'')+(istNeu(c)?' neu':''))});
  h+=`</div>`;
  if(WA.g.log.length)h+=`<details class="card" style="margin-top:16px"><summary>Verlauf</summary><div style="overflow-x:auto"><table style="border-collapse:collapse;width:100%;text-align:center"><tr><th>Spiel</th>${WA.g.names.map(x=>`<th>${esc(x)}</th>`).join('')}</tr>${WA.g.log.map((L,k)=>`<tr><td>${k+1} · ${K.SN[L.ts]}</td>${L.score.map((s,i)=>`<td><b>${s}</b> <small>${L.res[i]===null?'–':(L.res[i]>0?'+':'')+L.res[i]}</small></td>`).join('')}</tr>`).join('')}</table></div></details>`;
  {const W=Object.entries(WA.cfg.wins);
    if(W.length&&!WA.GAST())h+=`<p class="sub" style="text-align:center">Gewonnene Spiele: ${W.map(([k,v])=>`${esc(k)} ${v}`).join(' · ')}</p>`}
  const od=[...el.querySelectorAll('details')].map(d=>d.open);
  el.innerHTML=h;el.querySelectorAll('details').forEach((d,i)=>{if(od[i])d.open=true});
  KT.fit(el.querySelector('.kt'));
  KT.nach({stich:WA.g.trick.map(x=>x.p),me,gewinner:WA.g.trick.length?-1:WA.g.turn,klick:WA.klick});WA.klick=null;
  tauschZeigen(me);rangZeigen();
}
/* Tausch für alle sichtbar (Punkt 2): Ansage „Name tauscht 2“; bei „Animationen viel“ fliegen die abgelegten Karten
   verdeckt zum Stapel und die neuen verdeckt zum Spieler. Nur wer getauscht hat, sieht seine neuen Karten kurz leuchten. */
function tauschZeigen(me){
  const t=WA.g.tA,id=t?t.id:0;
  if(tSeen===null||!t||id===tSeen){tSeen=id;return}
  tSeen=id;
  const kt=document.querySelector('.kt');if(!kt)return;
  const ich=t.p===me,mitte=(document.querySelector('.kt-mitte')||kt).getBoundingClientRect();
  const a=document.createElement('div');a.className='wa-ansage';a.textContent=`${ich?'Du tauschst':WA.g.names[t.p]+' tauscht'} ${t.n}`;
  a.style.top=(mitte.top+mitte.height/2)+'px';document.body.appendChild(a);
  if(Live.viel)a.animate([{transform:'translate(-50%,-50%) scale(.6)',opacity:0},{transform:'translate(-50%,-50%) scale(1)',opacity:1}],{duration:250,easing:'ease-out'});
  setTimeout(()=>{a.animate([{opacity:1},{opacity:0}],{duration:300,fill:'forwards'}).onfinish=()=>a.remove()},1500);
    setTimeout(()=>a.remove(),2200);
  if(!Live.viel)return;
  if(ich&&WA.g.neu&&WA.g.neu.p===me&&WA.g.neu.karten.length){neuStart=Date.now();render();setTimeout(()=>{if(WA.g)render()},2700)}
  const sp=ich?document.querySelector('.kt-fan'):document.querySelector(`.kt-opp[data-seat="${t.p}"]`),st=document.querySelector('.upbox .kc');
  if(!sp||!st)return;
  const P=sp.getBoundingClientRect(),S=st.getBoundingClientRect();
  const flieg=(von,nach,k,delay)=>{const d=document.createElement('div');d.className='kc rueck kt-flug';
    d.style.left=(von.x-29)+'px';d.style.top=(von.y-43)+'px';document.body.appendChild(d);
    const an=d.animate([{transform:'scale(.6) rotate(-10deg)',opacity:0},{opacity:1,offset:.15},{transform:`translate(${nach.x-von.x}px,${nach.y-von.y}px) rotate(${(k-1)*8}deg)`,opacity:.9}],{duration:520,delay,easing:'cubic-bezier(.3,.7,.3,1)',fill:'both'});
    an.onfinish=()=>d.remove();setTimeout(()=>d.remove(),delay+1200)};
  const pm={x:P.left+P.width/2,y:P.top+P.height/2},sm={x:S.left+S.width/2,y:S.top+S.height/2},weg={x:sm.x+(sm.x<innerWidth/2?-90:90),y:sm.y+20};
  for(let k=0;k<t.n;k++){flieg(pm,weg,k,k*70);flieg(sm,pm,k,600+k*70)}
}
/* Nach jedem Spiel (Ticket 5): Punktestand als Rangliste, Punkte zählen vom alten zum neuen Stand, Plätze rutschen an ihre neue Stelle */
function rangZeigen(){
  const L=WA.g.log[WA.g.log.length-1],rows=[...document.querySelectorAll('.kt .rang')];
  if(!rows.length||!L){if(animLog===null)animLog='';return}
  const key=WA.g.log.length+':'+WA.g.handNo;if(animLog===key)return;
  const erst=animLog===null;animLog=key;if(erst||!Live.viel)return;   // beim Öffnen der Seite nicht nochmal abspielen
  const alt=L.alt||L.score.map((x,i)=>x-(L.res[i]||0)),altOrd=WA.g.names.map((_,i)=>i).sort((a,b)=>alt[a]-alt[b]||a-b),hoehe=rows[0].offsetHeight+6;
  rows.forEach((r,neuPos)=>{const p=+r.dataset.p,vorher=altOrd.indexOf(p),sc=r.querySelector('.sc'),von=+sc.dataset.von,bis=WA.g.score[p];
    if(vorher!==neuPos)r.animate([{transform:`translateY(${(vorher-neuPos)*hoehe}px)`},{transform:`translateY(${(vorher-neuPos)*hoehe}px)`,offset:.35},{transform:'none'}],{duration:1500,easing:'ease-in-out'});
    if(von!==bis){const t0=performance.now();sc.textContent=von;
      const lauf=now=>{if(!sc.isConnected)return;const f=Math.min(1,(now-t0-300)/900);sc.textContent=f<=0?von:Math.round(von+(bis-von)*f);
        if(f<1)requestAnimationFrame(lauf)};requestAnimationFrame(lauf)}});
}
$('#app').addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t||!WA.g||A.pausiert)return;
  const me=WA.ME();if(me<0)return;let a=null,d={};
  if(t.dataset.card!==undefined){const i=+t.dataset.card;
    if(WA.g.phase==='decide'&&WA.g.turn===me){const mx=tauschMax(me);
      WA.sel=WA.sel.includes(i)?WA.sel.filter(x=>x!==i):WA.sel.length<mx?[...WA.sel,i]:WA.sel;return render()}
    const c=(WA.g.hands[me]||[])[i];if(!c)return;a='card';d.c={s:c.s,r:c.r};WA.klick=t.getBoundingClientRect()}
  if(t.id==='swap'){a='swap';d.idx=WA.sel.slice()}
  if(t.id==='fold')a='fold';
  if(t.id==='next')a='next';
  if(!a)return;
  if(WA.GAST()){Net.send({t:'act',a,...d});WA.sel=[]}else WA.act(a,me,d);
});
  WA.render = render;
})(window.WA = window.WA || {});
