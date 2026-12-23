// Stiche – Spielablauf (Geben, Ansagen, Stich, Runden, Schrittsteuerung, Aktionen)
(function (ST) {
  const A = Ablauf, GAST = () => A.tisch && !A.host;
  const { store } = KB;
  const { pts, SN, JS, SS, isJ, isS, cname, maxRounds, legal, trickWinner, forbiddenBid, botTrump, botBid, botCard } = ST;
let altMsg='';
const gSave=()=>{if(GAST())return;if(ST.g&&ST.g.msg&&ST.g.msg!==altMsg){altMsg=ST.g.msg;Live.ereignis(ST.g.msg)}store('sp-game',ST.g);if(A.tisch)Net.send({t:'game',g:ST.g});if(ST.g&&ST.g.phase==='over'&&!ST.g.gemeldet){ST.g.gemeldet=1;store('sp-game',ST.g);const T=totals(),mx=Math.max(...T),mn=Math.min(...T);A.ende({sieger:T.map((t,i)=>t===mx?i:-1).filter(i=>i>=0),verlierer:T.map((t,i)=>t===mn?i:-1).filter(i=>i>=0),punkte:T})}};
const hum=p=>ST.g.human[p];
const ME=()=>A.tisch?A.ich:(ST.g?ST.g.human.indexOf(true):0);
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
function deal(){
  const n=ST.g.n,r=ST.g.round,deck=[];for(let s=0;s<4;s++)for(let v=1;v<=13;v++)deck.push({s,r:v});
  for(let k=1;k<=4;k++){deck.push({s:JS,r:k});deck.push({s:SS,r:k})}shuffle(deck);
  ST.g.hands=Array.from({length:n},(_,p)=>deck.slice(p*r,p*r+r).sort((a,b)=>a.s-b.s||a.r-b.r));
  ST.g.trump=deck[n*r]||null;                       // letzte Runde: keine Karte übrig = kein Trumpf
  ST.g.ts=!ST.g.trump||isJ(ST.g.trump)?-1:isS(ST.g.trump)?-1:ST.g.trump.s;
  ST.g.bids=Array(n).fill(null);ST.g.won=Array(n).fill(0);ST.g.trick=[];ST.g.letzter=null;ST.g.turn=(ST.g.dealer+1)%n;ST.g.leader=ST.g.turn;ST.g.msg='';ST.g.lastWin=-1;
  ST.g.phase=ST.g.trump&&isS(ST.g.trump)?'trump':'bid';   // S aufgedeckt: Geber bestimmt Trumpf
}
function newGame(su){
  const n=su.spieler.length;
  ST.g={n,names:su.spieler.map(x=>x.name),human:su.spieler.map(x=>x.art==='mensch'),
    max:maxRounds(n,su.regeln.laenge||99),hook:!!su.regeln.hook,round:1,v2:1,dealer:(su.start+n-1)%n,hist:[]};   // wer anfängt, sagt in Runde 1 zuerst an
  deal();gSave();ST.renderSpiel();step();
}
/* zu bedienende Farbe: erste Farbkarte; S zuerst = alles frei; nur J bisher = noch frei */
function doTrump(p,s){ST.g.ts=s;ST.g.phase='bid';ST.g.msg=`${ST.g.names[p]} wählt ${SN[s]} als Trumpf`}
function doBid(p,b){ST.g.bids[p]=b;Live.ereignis(`${ST.g.names[p]} sagt ${b} an`);ST.g.turn=(p+1)%ST.g.n;if(ST.g.bids.every(x=>x!==null)){ST.g.phase='play';ST.g.turn=ST.g.leader;ST.g.msg=''}}
function doPlay(p,c){
  const h=ST.g.hands[p],i=h.findIndex(x=>x.s===c.s&&x.r===c.r);h.splice(i,1);ST.g.trick.push({p,c});
  Live.ereignis(`${ST.g.names[p]} spielt ${cname(c)}`);
  if(ST.g.trick.length<ST.g.n){ST.g.turn=(p+1)%ST.g.n;return}
  const w=trickWinner(ST.g.trick).p;ST.g.lastWin=w;ST.g.phase='trickdone';ST.g.msg=`${ST.g.names[w]} macht den Stich`;
}
function collect(){
  ST.g.letzter={t:ST.g.trick,p:ST.g.lastWin};
  ST.g.won[ST.g.lastWin]++;ST.g.leader=ST.g.lastWin;ST.g.turn=ST.g.lastWin;ST.g.trick=[];ST.g.lastWin=-1;ST.g.msg='';
  if(ST.g.hands[0].length){ST.g.phase='play';return}
  ST.g.hist.push(ST.g.bids.map((b,i)=>({b,t:ST.g.won[i],p:pts(b,ST.g.won[i])})));
  ST.g.phase=ST.g.round>=ST.g.max?'over':'roundend';
}
function nextRound(){if(window.Themen)Themen.neueRunde();ST.g.round++;ST.g.dealer=(ST.g.dealer+1)%ST.g.n;deal()}
function step(){
  clearTimeout(ST.timer);if(!ST.g||GAST()||A.pausiert)return;
  if(ST.g.phase==='trickdone'){ST.timer=setTimeout(()=>{if(A.pausiert)return;collect();gSave();ST.renderSpiel();step()},2200);return}
  if(ST.g.phase==='trump'&&!hum(ST.g.dealer)){ST.timer=setTimeout(()=>{doTrump(ST.g.dealer,botTrump(ST.g.dealer));gSave();ST.renderSpiel();step()},A.takt(700));return}
  if((ST.g.phase==='bid'||ST.g.phase==='play')&&!hum(ST.g.turn)){
    ST.timer=setTimeout(()=>{const p=ST.g.turn;if(ST.g.phase==='bid')doBid(p,botBid(p));else doPlay(p,botCard(p));gSave();ST.renderSpiel();step()},A.takt(ST.g.phase==='bid'?500:750));
  }
}
function totals(){return ST.g.names.map((_,i)=>ST.g.hist.reduce((a,r)=>a+r[i].p,0))}
function act(a,p,d){ /* Spielzug von Spieler p (host oder offline) */
  if(a==='trump'&&ST.g.phase==='trump'&&p===ST.g.dealer&&d.s>=0&&d.s<4)doTrump(p,d.s);
  else if(a==='bid'&&ST.g.phase==='bid'&&ST.g.turn===p&&d.b>=0&&d.b<=ST.g.round&&d.b!==forbiddenBid(p))doBid(p,d.b);
  else if(a==='card'&&ST.g.phase==='play'&&ST.g.turn===p){const c=ST.g.hands[p].find(x=>x.s===d.c.s&&x.r===d.c.r);if(!c||!legal(ST.g.hands[p]).includes(c))return;doPlay(p,c)}
  else if(a==='next'&&ST.g.phase==='roundend')nextRound();
  else return;
  gSave();ST.renderSpiel();step();
}
  Object.assign(ST, { gSave, hum, ME, shuffle, deal, newGame, doTrump, doBid, doPlay, collect, nextRound, step, totals, act });
})(window.ST = window.ST || {});
