// Kritisch Watten – Geben, Abheben, Ansagen, Stich, Ausschaffen, Schrittsteuerung
(function (KR) {
  const A=Ablauf;
  const GAST=()=>Ablauf.tisch&&!Ablauf.host;
  const K=Karten;
  const {KRIT,kritIdx,istKrit}=KB;
  const {tName, ziel, gespannt, winner, legal, gegnerTeam, kannErhoehen, gleich, botCut, botSchlag, botTrumpf, botAntwort, botZug}=KR;
const sag=(p,t)=>Live.sag&&Live.sag(p,t),warte=ms=>Math.max(ms,Live.sagRest?Live.sagRest()+300:0);
/* ---------- Ablauf ---------- */
function newGame(su){
  const n=su.spieler.length,r=su.regeln||{};
  KR.g={v:1,n,names:su.spieler.map(x=>x.name),human:su.spieler.map(x=>x.art==='mensch'),
     team:su.teams?su.teams.slice():su.spieler.map((_,i)=>i%2),
     ziel:+r.ziel||15,score:[0,0],dealer:(su.start+n-1)%n,handNo:0,log:[]};
  if(n===4&&(KR.g.team[0]!==KR.g.team[2]||KR.g.team[1]!==KR.g.team[3]))KR.g.team=[0,1,0,1];
  if(KR.g.team[0]!==0)KR.g.team=KR.g.team.map(t=>1-t);   // Team 1 = Team des ersten Spielers
  deal();KR.gSave();KR.render();step();
}
function deal(){
  const n=KR.g.n;KR.g.handNo++;
  if(KR.g.handNo>1&&window.Themen)Themen.neueRunde();
  KR.g.deck=K.shuffle(K.deck());KR.g.hands=Array.from({length:n},()=>[]);
  KR.g.cutter=(KR.g.dealer+n-1)%n;KR.g.behalten=[null,null];KR.g.gezeigt=null;KR.g.geschaut=false;
  KR.g.schlag=null;KR.g.trumpf=null;KR.g.trick=[];KR.g.letzter=null;KR.g.lastWin=-1;KR.g.tricks=[0,0];KR.g.msg='';
  KR.g.wert=(gespannt(0)||gespannt(1))?3:2;KR.g.lastRaise=-1;KR.g.frage=null;KR.g.ergebnis=null;
  KR.g.phase='abheben';KR.g.turn=KR.g.cutter;
}
/* Abheben: a = 'schauen' | 'nicht' | 'behalten' | 'zurueck' */
function doCut(p,a){
  const wer=KR.g.turn===KR.g.cutter&&!KR.g.behalten[0]&&KR.g.phase==='abheben'?0:1;
  if(!KR.g.gezeigt){
    if(a==='nicht'){Live.ereignis(`${KR.g.names[p]} ${wer===0?'hebt ab, ohne zu schauen':'schaut nicht'}`);sag(p,'Ich schau nicht.');return cutWeiter(wer,false)}
    if(a==='schauen'){KR.g.gezeigt={p,c:KR.g.deck[0]};Live.ereignis(`${KR.g.names[p]} schaut die unterste Karte an`);sag(p,'Ich schau mal …');
      if(!istKrit(KR.g.gezeigt.c))KR.g.gezeigt.nix=true;return}
    return;
  }
  const c=KR.g.gezeigt.c;
  if(a==='behalten'&&istKrit(c)){KR.g.deck.shift();KR.g.hands[p].push(c);KR.g.behalten[wer]={p,c};
    Live.ereignis(`${KR.g.names[p]} behält eine Karte!`);sag(p,'Die behalt ich!')}
  else if(a!=='zurueck'&&a!=='weiter')return;
  else KR.g.deck.push(KR.g.deck.shift());   // Karte bleibt im Stapel (kommt nach unten weg)
  KR.g.gezeigt=null;cutWeiter(wer,true);
}
function cutWeiter(wer,geschaut){
  if(wer===0&&geschaut&&KR.g.cutter!==KR.g.dealer){KR.g.phase='geber';KR.g.turn=KR.g.dealer;return}
  austeilen();
}
function austeilen(){
  const n=KR.g.n,order=Array.from({length:n},(_,k)=>(KR.g.dealer+1+k)%n);
  for(const p of order)while(KR.g.hands[p].length<3)KR.g.hands[p].push(KR.g.deck.pop());
  for(const p of order)while(KR.g.hands[p].length<5)KR.g.hands[p].push(KR.g.deck.pop());
  KR.g.hands.forEach(sortHand);
  const m=KR.g.hands.findIndex(h=>KRIT.every(k=>h.some(c=>gleich(c,k))));
  if(m>=0){KR.g.msg=`${KR.g.names[m]} hat die Maschine – alle drei Kritischen!`;Live.gross('Maschine!');
    return rundeEnde(KR.g.team[m],2,'Maschine')}
  KR.g.phase='schlag';KR.g.turn=(KR.g.dealer+1)%n;
}
function sortHand(h){KB.sortHandKrit(h)}
function doSchlag(p,r){KR.g.schlag=r;sag(p,`Schlag: ${K.RN[r]}!`);Live.ereignis(`${KR.g.names[p]} sagt Schlag: ${K.RN[r]}`);
  KR.g.phase='trumpf';KR.g.turn=KR.g.dealer}
function doTrumpf(p,s){KR.g.trumpf=s;sag(p,`Trumpf: ${K.SN[s]}!`);Live.ereignis(`${KR.g.names[p]} sagt Trumpf: ${K.SN[s]}`);
  KR.g.phase='play';KR.g.turn=(KR.g.dealer+1)%KR.g.n;KR.g.leader=KR.g.turn}
function doPlay(p,c){
  const h=KR.g.hands[p],i=h.findIndex(x=>gleich(x,c));h.splice(i,1);KR.g.trick.push({p,c});
  Live.ereignis(`${KR.g.names[p]} spielt ${istKrit(c)?KRIT[kritIdx(c)].n+' ('+K.name(c)+')':K.name(c)}`);
  if(KR.g.trick.length<KR.g.n){KR.g.turn=(p+1)%KR.g.n;return}
  const w=winner(KR.g.trick).p;KR.g.lastWin=w;KR.g.phase='trickdone';KR.g.msg=`${KR.g.names[w]} macht den Stich`;
}
function collect(){
  const w=KR.g.lastWin,t=KR.g.team[w];KR.g.letzter={t:KR.g.trick,p:w};
  KR.g.tricks[t]++;KR.g.turn=w;KR.g.trick=[];KR.g.lastWin=-1;KR.g.msg='';
  if(KR.g.tricks[t]>=3)return rundeEnde(t,KR.g.wert,'Stiche');
  KR.g.phase='play';
}
/* Ausschaffen: Erhöhung um 1, das andere Team antwortet (der nächste Spieler dieses Teams) */
function doRaise(p){
  if(!kannErhoehen(p))return;const t=KR.g.team[p];
  KR.g.lastRaise=t;KR.g.frage={von:p,alt:KR.g.wert};KR.g.wert++;
  let q=(p+1)%KR.g.n;while(KR.g.team[q]===t)q=(q+1)%KR.g.n;
  KR.g.phase='antwort';KR.g.zurueck=p;KR.g.turn=q;
  sag(p,['','','Zwei!','Drei!','Vier!','Fünf!','Sechs!','Sieben!'][KR.g.wert]||KR.g.wert+'!');
  Live.ereignis(`${KR.g.names[p]} schafft aus: ${KR.g.wert} Punkte`);
}
function doAntwort(p,mit){
  if(KR.g.phase!=='antwort'||KR.g.turn!==p)return;
  const f=KR.g.frage;KR.g.frage=null;
  if(mit){sag(p,'Ich spiel mit!');Live.ereignis(`${KR.g.names[p]} spielt mit (${KR.g.wert})`);KR.g.phase='play';KR.g.turn=KR.g.zurueck;return}
  const t=KR.g.team[f.von],pt=gespannt(KR.g.team[p])?2:f.alt;
  KR.g.msg=`${KR.g.names[p]} geht – ${tName(t)} bekommt ${pt}`;Live.ereignis(KR.g.msg);sag(p,'Ich geh!');
  rundeEnde(t,pt,'Gehen');
}
function rundeEnde(t,pt,wie){
  KR.g.trick=[];KR.g.score[t]+=pt;
  const res=[0,0];res[t]+=pt;
  let straf=null;
  const b=KR.g.behalten[0];
  if(b&&wie!=='Maschine'&&KR.g.hands[b.p].some(c=>gleich(c,b.c))){   // Abheber hat die behaltene Kritische nicht ausgespielt
    const o=gegnerTeam(KR.g.team[b.p]);KR.g.score[o]+=2;res[o]+=2;straf={p:b.p,t:o};
    Live.ereignis(`Strafe: ${KR.g.names[b.p]} hat die behaltene Karte nicht gespielt – ${tName(o)} +2`);
  }
  KR.g.ergebnis={t,pt,wie,straf,res};
  KR.g.log.push({schlag:KR.g.schlag,trumpf:KR.g.trumpf,res,score:KR.g.score.slice(),wie});
  if(KR.g.score.some(s=>s>=ziel())){
    KR.g.siegTeam=KR.g.score[0]>=ziel()&&KR.g.score[0]>=KR.g.score[1]?0:1;KR.g.phase='over';
    if(!GAST()){KR.g.names.forEach((nm,p)=>{if(KR.g.team[p]===KR.g.siegTeam)KR.cfg.wins[nm]=(KR.cfg.wins[nm]||0)+1});KR.saveCfg()}
  }else KR.g.phase='handend';
}
function nextHand(){KR.g.dealer=(KR.g.dealer+1)%KR.g.n;deal()}

function step(){
  clearTimeout(KR.timer);if(!KR.g||GAST()||A.pausiert)return;
  if(KR.g.phase==='trickdone'){KR.timer=setTimeout(()=>{if(A.pausiert)return;collect();KR.gSave();KR.render();step()},2200);return}
  if(['abheben','geber','schlag','trumpf','play','antwort'].includes(KR.g.phase)&&!KR.hum(KR.g.turn)){
    KR.timer=setTimeout(()=>{const p=KR.g.turn,ph=KR.g.phase;
      if(ph==='abheben'||ph==='geber')botCut(p);else if(ph==='schlag')botSchlag(p);else if(ph==='trumpf')botTrumpf(p);else if(ph==='antwort')botAntwort(p);else botZug(p);
      KR.gSave();KR.render();step()},warte(A.takt(ph0()?650:800)));
  }
}
const ph0=()=>KR.g.phase!=='play';
function act(a,p,d){
  const ph=KR.g.phase,dran=KR.g.turn===p;
  if(a==='cut'&&(ph==='abheben'||ph==='geber')&&dran)doCut(p,d.v);
  else if(a==='schlag'&&ph==='schlag'&&dran&&d.v>=0&&d.v<8)doSchlag(p,+d.v);
  else if(a==='trumpf'&&ph==='trumpf'&&dran&&d.v>=0&&d.v<4)doTrumpf(p,+d.v);
  else if(a==='raise')doRaise(p);
  else if(a==='antwort')doAntwort(p,!!d.v);
  else if(a==='card'&&ph==='play'&&dran){const c=KR.g.hands[p].find(x=>gleich(x,d.c));if(!c||!legal(KR.g.hands[p]).includes(c))return;
    doPlay(p,c)}
  else if(a==='next'&&ph==='handend')nextHand();
  else return;
  KR.gSave();KR.render();step();
}
  Object.assign(KR, { newGame, deal, doCut, cutWeiter, austeilen, sortHand, doSchlag, doTrumpf, doPlay, collect, doRaise, doAntwort, rundeEnde, nextHand, step, act });
})(window.KR = window.KR || {});
