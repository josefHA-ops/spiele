// Watten – Spielablauf: Geben, Tauschen, Aussteigen, Karte spielen, Stich, Spielende; Schrittsteuerung und Aktionen.
(function (WA) {
  const K = Karten, A = Ablauf;
  const { mult, R, ledVon, power, winner, legal, nextActive, tauschMax, foldGrund, canFold, zielErreicht, anwenden, sortHand, istUp } = WA;
  const { botDecide, botCard } = WA, { KRIT, kritIdx, istKrit } = KB;
const sag=(p,t)=>Live.sag&&Live.sag(p,t),warte=ms=>Math.max(ms,Live.sagRest?Live.sagRest()+300:0);
/* ---------- Ablauf ---------- */
function newGame(su){
  const n=su.spieler.length,r=su.regeln||{};
  WA.g={v:3,n,names:su.spieler.map(x=>x.name),human:su.spieler.map(x=>x.art==='mensch'),
     rules:{tausch:r.tausch!=='nein',ziel:r.ziel==='null'?'null':'genau',drueber:r.drueber==='bleibt'?'bleibt':'drauf'},
     score:Array(n).fill(+su.regeln.start||20),outRow:Array(n).fill(0),
     dealer:(su.start+n-1)%n,handNo:0,log:[]};   // wer anfängt, ist im 1. Spiel als Erster dran
  deal();WA.gSave();WA.render();step();
}
function deal(){
  const d=K.shuffle(K.deck()),n=WA.g.n;WA.g.handNo++;
  if(WA.g.handNo>1&&window.Themen)Themen.neueRunde();
  WA.g.hands=Array.from({length:n},()=>[]);
  const order=Array.from({length:n},(_,k)=>(WA.g.dealer+1+k)%n);
  for(const p of order)WA.g.hands[p].push(d.pop(),d.pop(),d.pop());
  for(const p of order)WA.g.hands[p].push(d.pop(),d.pop());
  WA.g.up=WA.g.hands[WA.g.dealer][3];WA.g.ts=WA.g.up.s;WA.g.upBeimGeber=true;   // 4. Karte des Gebers = Trumpf, er behält sie
  WA.g.stock=d;WA.g.folded=Array(n).fill(false);WA.g.decided=Array(n).fill(false);WA.g.won=Array(n).fill(0);WA.g.swapped=Array(n).fill(0);
  WA.g.trick=[];WA.g.letzter=null;WA.g.lastWin=-1;WA.g.phase='decide';WA.g.turn=(WA.g.dealer+1)%n;WA.g.msg='';WA.g.aussetzer=-1;
  WA.g.hands.forEach(sortHand);
}
function doExchange(p,idx){
  idx=idx.slice(0,tauschMax(p));
  idx.sort((a,b)=>b-a).forEach(i=>{const c=WA.g.hands[p].splice(i,1)[0];if(p===WA.g.dealer&&istUp(c))WA.g.upBeimGeber=false});
  const neu=[];for(let k=0;k<idx.length;k++){const c=WA.g.stock.pop();neu.push(c);WA.g.hands[p].push(c)}
  sortHand(WA.g.hands[p]);WA.g.swapped[p]=idx.length;
  WA.g.neu={p,karten:neu};                                        // nur für p (wird für die anderen nicht verschickt)
  if(idx.length)WA.g.tA={p,n:idx.length,id:((WA.g.tA&&WA.g.tA.id)||0)+1};   // Tausch-Animation bei allen
  Live.ereignis(idx.length?`${WA.g.names[p]} tauscht ${idx.length} ${idx.length===1?'Karte':'Karten'}`:`${WA.g.names[p]} spielt mit`);
  sag(p,idx.length?`Ich tausche ${idx.length}!`:'Ich spiel mit!');
  WA.g.outRow[p]=0;weiterEntscheiden(p);
}
function doFold(p){
  WA.g.folded[p]=true;WA.g.outRow[p]++;
  if(WA.g.n===2){   // zu zweit: aussetzen, dem Gegner werden 5 (Herz 10) abgezogen, Spiel sofort zu Ende
    const o=1-p,m=mult();WA.g.aussetzer=p;sag(p,'Ich setz aus!');Live.ereignis(`${WA.g.names[p]} setzt aus – ${WA.g.names[o]} bekommt −${5*m}`);
    return handEnde(WA.g.names.map((_,q)=>q===o?-5*m:null));
  }
  Live.ereignis(`${WA.g.names[p]} steigt aus`);sag(p,'Ich steig aus!');weiterEntscheiden(p);
}
function weiterEntscheiden(p){
  WA.g.decided[p]=true;
  if(p===WA.g.dealer){WA.g.phase='play';WA.g.turn=nextActive(WA.g.dealer);WA.g.leader=WA.g.turn;WA.g.msg='';return}
  WA.g.turn=(p+1)%WA.g.n;
}
function doPlay(p,c){
  const h=WA.g.hands[p],i=h.findIndex(x=>x.s===c.s&&x.r===c.r);h.splice(i,1);WA.g.trick.push({p,c});
  if(p===WA.g.dealer&&istUp(c))WA.g.upBeimGeber=false;
  Live.ereignis(`${WA.g.names[p]} spielt ${istKrit(c)?KRIT[kritIdx(c)].n+' ('+K.name(c)+')':K.name(c)}`);
  const act=WA.g.folded.filter(f=>!f).length;
  if(WA.g.trick.length<act){WA.g.turn=nextActive(p);return}
  const w=winner(WA.g.trick).p;WA.g.lastWin=w;WA.g.phase='trickdone';WA.g.msg=`${WA.g.names[w]} macht den Stich`;
}
function collect(){
  WA.g.letzter={t:WA.g.trick,p:WA.g.lastWin};   // zum Nachschauen
  WA.g.won[WA.g.lastWin]++;WA.g.turn=WA.g.lastWin;WA.g.trick=[];WA.g.lastWin=-1;WA.g.msg='';
  if(WA.g.hands[WA.g.turn].length){WA.g.phase='play';return}
  const m=mult();
  handEnde(WA.g.names.map((_,p)=>WA.g.folded[p]?null:(WA.g.won[p]?-WA.g.won[p]*m:5*m)));
}
function handEnde(res){
  const alt=WA.g.score.slice();res.forEach((d,p)=>{if(d!==null)anwenden(p,d)});
  WA.g.folded.forEach((f,p)=>{if(!f)WA.g.outRow[p]=0});
  WA.g.log.push({ts:WA.g.ts,up:WA.g.up,res,score:WA.g.score.slice(),alt,aus:WA.g.aussetzer});
  if(zielErreicht()){
    const z=R().ziel,min=Math.min(...WA.g.score);
    WA.g.winners=WA.g.names.map((_,p)=>p).filter(p=>z==='genau'?WA.g.score[p]===0:WA.g.score[p]===min);
    WA.g.phase='over';
    if(!WA.GAST()){WA.g.winners.forEach(p=>{const nm=WA.g.names[p];WA.cfg.wins[nm]=(WA.cfg.wins[nm]||0)+1});WA.saveCfg()}
  }else WA.g.phase='handend';
}
function nextHand(){WA.g.dealer=(WA.g.dealer+1)%WA.g.n;deal()}
function step(){
  clearTimeout(WA.timer);if(!WA.g||WA.GAST()||A.pausiert)return;
  if(WA.g.phase==='trickdone'){WA.timer=setTimeout(()=>{if(A.pausiert)return;collect();WA.gSave();WA.render();step()},2200);return}
  if((WA.g.phase==='decide'||WA.g.phase==='play')&&!WA.hum(WA.g.turn)){
    WA.timer=setTimeout(()=>{const p=WA.g.turn;if(WA.g.phase==='decide')botDecide(p);else doPlay(p,botCard(p));WA.gSave();WA.render();
      step()},warte(A.takt(WA.g.phase==='decide'?700:800)));
  }
}
function act(a,p,d){
  if(a==='swap'&&WA.g.phase==='decide'&&WA.g.turn===p){const idx=[...new Set(d.idx||[])].filter(i=>i>=0&&i<WA.g.hands[p].length);
    doExchange(p,idx)}
  else if(a==='fold'&&canFold(p))doFold(p);
  else if(a==='card'&&WA.g.phase==='play'&&WA.g.turn===p){const c=WA.g.hands[p].find(x=>x.s===d.c.s&&x.r===d.c.r);
    if(!c||!legal(WA.g.hands[p]).includes(c))return;doPlay(p,c)}
  else if(a==='next'&&WA.g.phase==='handend')nextHand();
  else return;
  WA.sel=[];WA.gSave();WA.render();step();
}
  Object.assign(WA, { newGame, deal, doExchange, doFold, doPlay, collect, handEnde, nextHand, step, act });
})(window.WA = window.WA || {});
