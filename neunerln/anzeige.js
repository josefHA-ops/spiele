// Neunerln – Anzeige: Tisch zeichnen (Gegner im Halbkreis, Stapel, Fächer), Kartenflug, Tippen auf Karten und Knöpfe.
(function (NN) {
  const { esc, $ } = KB, K = Karten, A = Ablauf;
  const { SEVEN, EIGHT, NINE, TEN, KING, ACE, HERZ, top, canPlay, sortHand, kannKlopfen, kannRufen } = NN;
  let gesehen = null, klickRect = null, pending9 = -1, pendingGive = -1;
/* ---------- Anzeige: Tisch-Ansicht (Gegner oben im Halbkreis, Stapel Mitte, eigene Hand als Fächer) ---------- */
let gemischt=null;
function render(){
  Live.zug(NN.g&&NN.g.phase==='play'?(NN.g.sub&&NN.g.sub.k==='resp'?NN.g.sub.p:NN.g.turn):-1);
  const el=$('#app');
  if(!NN.g){const W=Object.entries(NN.cfg.wins);
    el.innerHTML=`<div class="card"><p class="sub">Warte auf den Start …</p>${W.length?`<p class="sub">Gewonnene Runden: ${W.map(([k,v])=>`${esc(k)} ${v}`).join(' · ')}</p>`:''}</div>`;return}
  const me=NN.ME(),my=me>=0?NN.g.hands[me]:[],myTurn=me>=0&&NN.g.phase==='play'&&NN.g.turn===me,dranIdx=NN.g.phase==='play'?(NN.g.sub&&NN.g.sub.k==='resp'?NN.g.sub.p:NN.g.turn):-1;
  /* Gegner im Halbkreis: von links nach rechts in Spielreihenfolge nach mir */
  const opp=[];for(let k=1;k<=NN.g.n;k++){const i=((me<0?-1:me)+k+NN.g.n)%NN.g.n;if(i!==me)opp.push(i)}
  const oppH=opp.map((i,j)=>{const th=Math.PI*(1-(j+1)/(opp.length+1)),x=50+Math.cos(th)*40,   /* Uhrzeigersinn: Nächster links */y=(1-Math.sin(th))*44;
    const n=NN.g.hands[i].length,m=Math.min(n,7),fan=Array.from({length:m},(_,q)=>`<i style="transform:rotate(${(q-(m-1)/2)*12}deg)"></i>`).join('');
    return`<div class="opp${dranIdx===i?' dran':''}" data-seat="${i}" style="left:${x}%;top:${y}px;--f:${Live.farbe(i)}"><div class="n" style="color:${dranIdx===i?'#fff':''}">${esc(NN.g.names[i])}</div><div class="mfan">${fan}</div><div class="z"><b>${n}</b> ${n===1?'Karte':'Karten'}${NN.g.wins[i]?` · ★${NN.g.wins[i]}`:''}${NN.g.klopf&&NN.g.klopf[i]&&n<=2?' · 👊':''}</div>${NN.g.sub&&NN.g.sub.k==='resp'&&NN.g.sub.p===i?`<span class="verd">+${NN.g.sub.pack.length} verdeckt</span>`:''}</div>`}).join('');
  const mussZiehen=myTurn&&pending9<0&&!NN.g.sub&&!NN.g.drew&&!my.some(canPlay);   /* 6.7: Stapel leuchtet, wenn man ziehen muss */
  const gebe=myTurn&&NN.g.sub&&NN.g.sub.k==='give',stapelOk=gebe&&(NN.g.stock.length>0||NN.g.pile.length>1);
    /* Ticket 8: beim Zuschieben Stapel antippen = oberste Stapelkarte wird geschoben */
  let mitte=`<button class="stock${mussZiehen?' muss':''}${gebe&&pendingGive===-2?' gew':''}" id="draw" ${(myTurn&&pending9<0&&!gebe)||stapelOk?'':'disabled'} aria-label="${gebe?'Karte vom Stapel zuschieben':'Karte ziehen'} (${NN.g.stock.length} im Stapel)">${NN.g.stock.length}</button>
    <div id="pile">${K.card(top())}${NN.g.wish!==null?`<div class="wunsch" aria-label="gewünscht: ${K.SN[NN.g.wish]}">${K.svg(NN.g.wish)}</div><div class="wtext">${K.SN[NN.g.wish]}<br>gewünscht</div>`:''}${NN.g.pen>0?`<div class="strafe">+${NN.g.pen}</div>`:''}</div>`;
  if(NN.g.phase==='roundend')mitte=`<div class="rundrang">${A.rangliste({namen:NN.g.names,werte:NN.g.hands.map(h=>h.length),wenig:true,ich:me,
    mitte:i=>NN.g.wins[i]?`★${NN.g.wins[i]}`:'',text:i=>`${NN.g.hands[i].length} ${NN.g.hands[i].length===1?'Karte':'Karten'}`})}</div>`+
    `<div id="pile">${K.card(top())}</div>`;   /* Ticket 33: Rangliste statt Stapel */
  let zeile='';
  if(NN.g.phase==='play'){
    if(me<0)zeile='Du schaust zu.';
    else if(myTurn){
      if(pending9>=0)zeile='Welche Farbe wünschst du dir?';
      else if(NN.g.sub&&NN.g.sub.k==='give')zeile=pendingGive===-1?(NN.g.sub.pack.length?`${NN.g.sub.pack.length} verdeckte Karte${NN.g.sub.pack.length>1?'n':''} weiterschieben – eigene Karte oder Stapel antippen`:'Verdeckt zuschieben: eigene Karte oder Stapel antippen'):(pendingGive===-2?'Karte vom Stapel – jetzt Empfänger wählen':'Deine Karte – jetzt Empfänger wählen');
      else if(NN.g.sub)zeile=`${NN.g.names[NN.g.sub.from]} schiebt dir ${NN.g.sub.pack.length} verdeckte Karte${NN.g.sub.pack.length>1?'n':''} zu – mit Zehner abwehren oder nehmen`;
      else if(NN.g.pen>0)zeile=my.some(canPlay)?`${NN.g.penK?'Mit Herz-Siebener weitergeben':'Mit Siebener kontern'} – oder ${NN.g.pen} ziehen (Stapel)`:`Du musst ${NN.g.pen} Karten ziehen – Stapel antippen`;
      else if(!my.length)zeile='Keine Karte mehr – Stapel antippen';
      else if(NN.g.last&&NN.g.last.p===me&&NN.g.last.c.r===ACE&&!NN.g.drew)zeile='Auf die Sau muss noch eine Karte – legen oder ziehen';
      else if(NN.g.drew)zeile='Passende Karte legen oder „Weiter“';
      else if(!my.some(canPlay))zeile='Keine passende Karte – Stapel antippen zum Ziehen';
      else zeile='Karte legen oder Stapel antippen';
    }else zeile=`${NN.g.names[dranIdx]} ist dran …`;
  }
  let acts='';
  const giving=myTurn&&NN.g.sub&&NN.g.sub.k==='give';
  if(NN.g.phase==='roundend')acts=`<div class="banner">${esc(NN.g.names[NN.g.winner])} gewinnt die Runde!</div><div class="acts"><button class="btn" id="next" ${me<0?'disabled':''}>Nächste Runde</button>${window.Ablauf&&Ablauf.andersKnopf?Ablauf.andersKnopf('btn'):''}</div>`;
  else if(myTurn&&pending9>=0)acts=`<div class="acts">${[0,1,2,3].map(s=>`<button class="suit" data-wish="${s}" aria-label="${K.SN[s]}">${K.svg(s)}</button>`).join('')}<button class="btn" id="cancel9">Zurück</button></div>`;
  else{
    let b='';
    if(giving){const wahl=pendingGive!==-1||!(NN.g.stock.length>0||NN.g.pile.length>1||my.length);
      b+=NN.g.names.map((nm,i)=>i===me?'':`<button class="btn" data-give="${i}" ${wahl?'':'disabled'}>An ${esc(nm)}</button>`).join('')}
    else if(myTurn&&NN.g.sub)b+=`<button class="btn" id="take">Karten nehmen</button>`;
    else if(myTurn&&NN.g.drew&&NN.g.pen===0)b+=`<button class="btn" id="pass">Weiter</button>`;
    if(kannKlopfen(me))b+=`<button class="btn klopf" id="klopf">👊 Klopfen</button>`;
    if(kannRufen(me))b+=`<button class="btn vergessen" id="vergessen">Vergessen! (${esc(NN.g.names[NN.g.vg])})</button>`;
    acts=`<div class="acts">${b}</div>`;
  }
  const L=giving?my.slice():myTurn&&pending9<0?my.filter(canPlay):[];
  /* Fächer (Plan D1, geändert 17.12.): bis 7 Karten ein Fächer, ab der 8. Karte zwei Reihen übereinander */
  const cs=getComputedStyle(el),W=(Math.min((el.clientWidth||360)-parseFloat(cs.paddingLeft||0)-parseFloat(cs.paddingRight||0),620)-16-44)/(document.documentElement.classList.contains('karten-gross')?1.2:1),cw=64,n=my.length;
  const reihen=n>=8?[my.slice(0,Math.ceil(n/2)),my.slice(Math.ceil(n/2))]:[my];let ab=0;
  const fan=reihen.map((R,z)=>{const m=R.length,sp=m>1?Math.min(cw+6,(W-cw)/(m-1)):0,rot=m>1?Math.min(4,24/m):0,o0=ab;ab+=m;
    return`<div class="fan${z?' f2':''}">${R.map((c,j)=>{const i=o0+j,o=j-(m-1)/2;return K.card(c,'button',`data-card="${i}" ${L.includes(c)?'':'disabled'} aria-label="${K.name(c)}" style="margin-left:${j?sp-cw:0}px;--r:${(o*rot).toFixed(1)}deg;--y:${(o*o*rot*.35).toFixed(1)}px;z-index:${j}"`,(L.includes(c)?' can':'')+(i===pending9||(giving&&i===pendingGive)?' sel':''))}).join('')}</div>`}).join('');
  el.innerHTML=`<div class="felt tisch${reihen.length>1?' zwei':''}" id="tisch"><div class="opps">${oppH}</div><div class="mitte">${mitte}</div><div class="zeile">${esc(zeile)}</div>${acts}
    ${me>=0?`<div class="ich"><span style="color:${Live.farbe(me)};font-weight:700">● ${esc(NN.g.names[me])}</span><span>${n} ${n===1?'Karte':'Karten'}${NN.g.wins[me]?` · ★${NN.g.wins[me]}`:''}${NN.g.klopf&&NN.g.klopf[me]&&n<=2?' · 👊 geklopft':''}</span></div>${fan}`:''}</div>`;
  fit();fliegen(me);
  const misch=NN.g.gemischt||0;if(misch>gemischt&&gemischt!==null&&K.wirbel)K.wirbel($('#tisch .mitte'));gemischt=misch;
}
/* A7: Tisch füllt den Bildschirm, nichts muss gescrollt werden */
function fit(){const t=$('#tisch');if(!t)return;const top=t.getBoundingClientRect().top+scrollY;
  t.style.height=Math.max(430,innerHeight-top-8)+'px'}
addEventListener('resize',()=>{clearTimeout(fit.t);fit.t=setTimeout(render,150)});
/* D2: nur die gespielte Karte fliegt vom Spieler auf den Stapel */
function fliegen(me){
  const k=NN.g.pc||0;if(gesehen===null||k===gesehen||!NN.g.last){gesehen=k;klickRect=null;return}
  gesehen=k;const ziel=document.querySelector('#pile .kc');if(!ziel||!Live.viel){klickRect=null;return}
  let von=null;
  if(NN.g.last.p===me&&klickRect)von=klickRect;
  else{const s=document.querySelector(`.opp[data-seat="${NN.g.last.p}"]`);
    if(s)von=s.getBoundingClientRect();else{const f=document.querySelector('.fan');if(f)von=f.getBoundingClientRect()}}
  klickRect=null;if(!von)return;
  const z=ziel.getBoundingClientRect(),dx=von.left+von.width/2-(z.left+z.width/2),dy=von.top+von.height/2-(z.top+z.height/2);
  ziel.animate([{transform:`translate(${dx}px,${dy}px) scale(.55) rotate(-20deg)`},{transform:'none'}],{duration:480,easing:'cubic-bezier(.2,.8,.3,1)'});
}
function send(a,d){const me=NN.ME();pending9=-1;pendingGive=-1;if(NN.GAST())Net.send({t:'act',a,...d});else NN.act(a,me,d)}
$('#app').addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t||!NN.g||A.pausiert||NN.ME()<0)return;
  const me=NN.ME();
  if(t.dataset.card!==undefined&&NN.g.sub&&NN.g.sub.k==='give'){const i=+t.dataset.card;pendingGive=pendingGive===i?-1:i;return render()}
  if(t.id==='draw'&&NN.g.sub&&NN.g.sub.k==='give'){pendingGive=pendingGive===-2?-1:-2;return render()}
  if(t.dataset.give!==undefined){const c=NN.g.hands[me][pendingGive];return send('give',{to:+t.dataset.give,c:c?{s:c.s,r:c.r}:null})}
  if(t.id==='take')return send('draw',{});
  if(t.id==='klopf')return send('klopf',{});
  if(t.id==='vergessen')return send('vergessen',{});
  if(t.dataset.card!==undefined){const c=NN.g.hands[me][+t.dataset.card];if(!c)return;
    if(c.r===NINE){pending9=+t.dataset.card;return render()}
    klickRect=t.getBoundingClientRect();return send('card',{c:{s:c.s,r:c.r}})}
  if(t.dataset.wish!==undefined){const c=NN.g.hands[me][pending9];if(!c)return;
    {const b=document.querySelector(`.fan [data-card="${pending9}"]`);
    if(b)klickRect=b.getBoundingClientRect()}return send('card',{c:{s:c.s,r:c.r},w:+t.dataset.wish})}
  if(t.id==='cancel9'){pending9=-1;return render()}
  if(t.id==='draw'||t.id==='pass')return send('draw',{});
  if(t.id==='next')return send('next',{});
});
  NN.render = render;
  NN.zuruecksetzen = () => { pending9 = -1; pendingGive = -1 };
})(window.NN = window.NN || {});
