// Neunerln – Spielablauf: Geben, Karte legen, Ziehen, Klopfen/Vergessen, Zuschieben (Extrem), Rundenende; Schrittsteuerung und Aktionen.
(function (NN) {
  const K = Karten, A = Ablauf;
  const { SEVEN, EIGHT, NINE, TEN, KING, ACE, HERZ, top, canPlay, sortHand, kannKlopfen, kannRufen } = NN;
  const { botTurn } = NN;
const sag=(p,t)=>Live.sag&&Live.sag(p,t),warte=ms=>Math.max(ms,Live.sagRest?Live.sagRest()+300:0);
function drawOne(){
  if(!NN.g.stock.length){const t=NN.g.pile.pop();NN.g.stock=K.shuffle(NN.g.pile);NN.g.pile=[t]}
  return NN.g.stock.pop()||null;
}
function newGame(su){
  const n=su.spieler.length;
  NN.g={n,names:su.spieler.map(x=>x.name),human:su.spieler.map(x=>x.art==='mensch'),
     konter:su.regeln.konter!==false,extrem:!!su.regeln.extrem,
     strafe:+su.regeln.strafe||2,dealer:(su.start+n-1)%n,round:0,wins:Array(n).fill(0)};   // wer anfängt, legt in Runde 1 zuerst
  deal();NN.gSave();NN.render();step();
}
function deal(){
  const d=K.shuffle(K.deck());NN.g.round++;
  if(NN.g.round>1&&window.Themen)Themen.neueRunde();
  NN.g.hands=Array.from({length:NN.g.n},()=>d.splice(0,5));
  NN.g.pile=[d.pop()];NN.g.stock=d;NN.g.wish=null;NN.g.pen=0;NN.g.penK=false;NN.g.chain=false;NN.g.sub=null;NN.g.drew=false;
    NN.g.phase='play';
  NN.g.turn=(NN.g.dealer+1)%NN.g.n;NN.g.msg='';NN.g.last=null;NN.g.klopf=Array(NN.g.n).fill(false);NN.g.vg=null;
    NN.g.vgz=Array(NN.g.n).fill(0);NN.g.hands.forEach(sortHand);
}
/* Extrem: Überspringen mit Achter zählt als Runde des Übersprungenen (ohne Karten = gewonnen), mit Sau nicht */
function nextTurn(skip,eight){const sk=(NN.g.turn+1)%NN.g.n;NN.g.turn=(NN.g.turn+1+(skip?1:0))%NN.g.n;NN.g.drew=false;NN.g.drawn=null;
  if(NN.g.extrem&&skip&&eight&&sk!==NN.g.turn&&!NN.g.hands[sk].length)return win(sk);land()}
/* Extrem: wer keine Karten hat, gewinnt erst, wenn er wieder dran wäre und keiner ihn zurückgeholt hat */
function land(){if(NN.g.extrem&&NN.g.phase==='play'&&!NN.g.sub&&!NN.g.hands[NN.g.turn].length&&NN.g.pen===0)win(NN.g.turn)}
function win(p){NN.g.phase='roundend';NN.g.winner=p;NN.g.wins[p]++;NN.g.sub=null;NN.g.msg=`${NN.g.names[p]} hat keine Karten mehr!`;
  if(!NN.GAST()){const mx=Math.max(...NN.g.hands.map(h=>h.length));
    A.ergebnis({sieger:[p],verlierer:NN.g.hands.map((h,i)=>h.length===mx&&i!==p?i:-1).filter(i=>i>=0),
      extra:{vergessen:NN.g.vgz||[]}},NN.g.round)}
  if(!NN.GAST()){NN.cfg.wins[NN.g.names[p]]=(NN.cfg.wins[NN.g.names[p]]||0)+1;NN.saveCfg()}}
function doPlay(p,c,wish){
  const h=NN.g.hands[p],i=h.findIndex(x=>x.s===c.s&&x.r===c.r);h.splice(i,1);NN.g.pile.push(c);NN.g.last={p,c};NN.g.pc=(NN.g.pc||0)+1;
    letzte(p);
  NN.g.wish=c.r===NINE?wish:null;
  if(c.r===NINE)sag(p,`Ich wünsch mir ${K.SN[wish]}!`);
  let msg=`${NN.g.names[p]} legt ${K.name(c)}`;
  if(c.r===NINE)msg+=` und wünscht ${K.SN[wish]}`;
  if(NN.g.sub&&NN.g.sub.k==='resp'){   // Extrem: mit Zehner abgewehrt -> Päckchen weiterschieben
    NN.g.sub={k:'give',p,pack:NN.g.sub.pack,after:p};NN.g.turn=p;NN.g.drew=false;NN.g.drawn=null;
    NN.g.msg=`${NN.g.names[p]} wehrt mit ${K.name(c)} ab und schiebt weiter`;return}
  if(!h.length&&!NN.g.extrem&&c.r!==ACE)return win(p);
  if(!h.length&&c.r!==ACE)msg+=` – ${NN.g.names[p]} hat keine Karten mehr (gewinnt, wenn ihn keiner zurückholt)`;
  if(NN.g.extrem&&c.r===TEN){NN.g.sub={k:'give',p,pack:[],after:p};NN.g.drew=false;NN.g.drawn=null;
    NN.g.msg=msg+' – darf eine Karte verdeckt zuschieben';return}
  if(c.r===SEVEN){NN.g.pen+=2;NN.g.penK=false;sag(p,`Zieh ${NN.g.pen}!`);msg+=` – ${NN.g.names[(p+1)%NN.g.n]} muss ${NN.g.pen} ziehen`}
  if(NN.g.extrem&&c.s===HERZ&&c.r===KING){NN.g.pen+=4;NN.g.penK=true;NN.g.chain=true;sag(p,`Zieh ${NN.g.pen}!`);
    msg+=` – ${NN.g.names[(p+1)%NN.g.n]} muss ${NN.g.pen} ziehen`}
  /* Sau: man muss gleich noch eine Karte drauflegen – kann man nicht (auch wenn die Sau die letzte Karte war), muss man ziehen */
  if(c.r===ACE){NN.g.msg=msg+` – ${NN.g.names[p]} muss noch eine Karte drauflegen${h.length?'':' (keine mehr: ziehen)'}`;NN.g.drew=false;
    NN.g.drawn=null;return}
  const skip=c.r===EIGHT;   /* Achter: der Nächste setzt aus */
  if(skip){const q=(p+1)%NN.g.n;sag(p,!A.tisch&&NN.g.human[q]&&NN.g.human.filter(Boolean).length===1?'Du setzt aus!':`${NN.g.names[q]} setzt aus!`)}
  if(skip)msg+=NN.g.n===2?` – ${NN.g.names[(p+1)%NN.g.n]} setzt aus, ${NN.g.names[p]} ist nochmal dran`
    :` – ${NN.g.names[(p+1)%NN.g.n]} setzt aus`;
  NN.g.msg=msg;nextTurn(skip,skip);
}
/* Klopfen: wer nur noch eine Karte hat, muss klopfen.
   Vergisst er es, dürfen die anderen „Vergessen!“ rufen, bis der Nächste spielt. */
function letzte(p){if(NN.g.hands[p].length!==1||NN.g.klopf[p])return;if(!NN.g.human[p])return klopfen(p);NN.g.vg=p}
function klopfen(p){NN.g.klopf[p]=true;if(NN.g.vg===p)NN.g.vg=null;Live.ereignis(`${NN.g.names[p]} klopft`);
  Live.gross(`${NN.g.names[p]} klopft!`,{emoji:'👊',farbe:Live.farbe(p)})}
function vergessen(p){const v=NN.g.vg,k=NN.g.strafe||2;NN.g.vg=null;NN.g.klopf[v]=false;NN.g.vgz=NN.g.vgz||Array(NN.g.n).fill(0);
  NN.g.vgz[v]++;
  for(let i=0;i<k;i++){const c=drawOne();if(c)NN.g.hands[v].push(c)}sortHand(NN.g.hands[v]);
  NN.g.msg=`${NN.g.names[p]} ruft „Vergessen!“ – ${NN.g.names[v]} hat nicht geklopft und zieht ${k} Karte${k>1?'n':''}`;
  Live.ereignis(NN.g.msg);NN.altMsg=NN.g.msg;
  Live.gross(`Vergessen! ${NN.g.names[v]} zieht ${k}`,{emoji:'🙈',farbe:Live.farbe(p)})}
function endSub(){const a=NN.g.sub.after;NN.g.sub=null;NN.g.turn=(a+1)%NN.g.n;NN.g.drew=false;NN.g.drawn=null;land()}
function doGive(p,d){
  const s=NN.g.sub,h=NN.g.hands[p];
  const to=+d.to;if(!(to>=0&&to<NN.g.n)||to===p)return false;
  let fromStock=false;
  if(d.c){const i=h.findIndex(x=>x.s===d.c.s&&x.r===d.c.r);if(i<0)return false;s.pack.push(h.splice(i,1)[0]);letzte(p)}
  else{const x=drawOne();if(x){s.pack.push(x);fromStock=true}}   /* ohne eigene Karte: die oberste vom Stapel wird verdeckt zugeschoben */
  if(!s.pack.length){NN.g.msg=`${NN.g.names[p]} kann nichts zuschieben – Stapel leer`;endSub();return true}
  const n=s.pack.length;
    NN.g.msg=`${NN.g.names[p]} schiebt ${NN.g.names[to]} ${n} verdeckte Karte${n>1?'n':''} zu${fromStock?' (vom Stapel)':''}`;
  sag(p,`${n} Karte${n>1?'n':''} für ${!A.tisch&&NN.g.human[to]&&NN.g.human.filter(Boolean).length===1?'dich':NN.g.names[to]}!`);
  if(!h.length&&!NN.g.extrem){NN.g.hands[to].push(...s.pack);win(p);return true}
  if(!h.length)NN.g.msg+=` – ${NN.g.names[p]} hat keine Karten mehr`;
  NN.g.sub={k:'resp',p:to,from:p,pack:s.pack,after:s.after};NN.g.turn=to;return true;
}
function doTake(p){const s=NN.g.sub;sag(p,`Ich nehm ${s.pack.length}.`);NN.g.hands[p].push(...s.pack);sortHand(NN.g.hands[p]);
  NN.g.msg=`${NN.g.names[p]} hat keine Zehner und nimmt ${s.pack.length} Karte${s.pack.length>1?'n':''}`;endSub()}
function doDraw(p){
  if(NN.g.pen>0){const k=NN.g.pen;for(let i=0;i<k;i++){const c=drawOne();if(c)NN.g.hands[p].push(c)}NN.g.pen=0;NN.g.penK=false;
    NN.g.chain=false;sortHand(NN.g.hands[p]);sag(p,`Ich zieh ${k}.`);NN.g.msg=`${NN.g.names[p]} zieht ${k} Karten`;return}
  if(NN.g.drew){sag(p,'Ich passe.');NN.g.msg=`${NN.g.names[p]} passt`;nextTurn(false);return}
  const c=drawOne();if(c){NN.g.hands[p].push(c);sortHand(NN.g.hands[p])}
  NN.g.drew=true;NN.g.msg=`${NN.g.names[p]} zieht eine Karte`;
  if(!NN.g.hands[p].some(canPlay)){NN.g.msg+=c?' und passt':' – Stapel leer';sag(p,'Ich zieh 1 und passe.');nextTurn(false)}else{sag(p,'Ich zieh 1.');NN.g.drawn=c}
    /* Josef 20.12.: danach darf jede passende Karte gelegt werden */
}
/* Nächste Runde: der Verlierer beginnt = wer die meisten Karten übrig hat; bei Gleichstand der Erste davon nach dem Gewinner */
function nextRound(){
  const mx=Math.max(...NN.g.hands.map(h=>h.length));let v=(NN.g.winner+1)%NN.g.n;
  for(let k=1;k<=NN.g.n;k++){const q=(NN.g.winner+k)%NN.g.n;if(NN.g.hands[q].length===mx){v=q;break}}
  NN.g.dealer=(v+NN.g.n-1)%NN.g.n;deal();
}
function step(){
  clearTimeout(NN.timer);if(!NN.g||NN.GAST()||A.pausiert)return;
  if(NN.g.phase==='play'&&!NN.g.human[NN.g.turn]){NN.timer=setTimeout(()=>{botTurn(NN.g.turn);NN.gSave();NN.render();step()},warte(A.takt(800)))}
}
function act(a,p,d){
  if(NN.g.phase!=='play'&&a!=='next')return;
  if(a==='klopf'){if(!kannKlopfen(p))return;klopfen(p);NN.gSave();NN.render();return}
  if(a==='vergessen'){if(!kannRufen(p))return;vergessen(p);NN.gSave();NN.render();step();return}
  if(NN.g.vg!=null&&NN.g.vg!==p&&NN.g.turn===p&&(a==='card'||a==='draw'||a==='give'))NN.g.vg=null;   // der Nächste spielt: zu spät
  if(a==='card'&&NN.g.turn===p){const c=NN.g.hands[p].find(x=>x.s===d.c.s&&x.r===d.c.r);if(!c||!canPlay(c))return;
    if(c.r===NINE&&!(d.w>=0&&d.w<4))return;doPlay(p,c,c.r===NINE?d.w:null)}
  else if(a==='draw'&&NN.g.turn===p){if(NN.g.sub){if(NN.g.sub.k!=='resp')return;doTake(p)}else doDraw(p)}
  else if(a==='give'&&NN.g.sub&&NN.g.sub.k==='give'&&NN.g.sub.p===p){if(!doGive(p,d))return}
  else if(a==='next'&&NN.g.phase==='roundend')nextRound();
  else return;
  NN.gSave();NN.render();step();
}
  Object.assign(NN, { drawOne, newGame, deal, nextTurn, land, win, doPlay, letzte, klopfen,
    vergessen, endSub, doGive, doTake, doDraw, nextRound, step, act });
})(window.NN = window.NN || {});
