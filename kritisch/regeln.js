// Kritisch Watten – Regeln (Rangfolge, Zwang, wer sticht)
(function (KR) {
const {KRIT,kritIdx,istKrit}=KB;
const gleich=(a,b)=>a&&b&&a.s===b.s&&a.r===b.r;
const TN=()=>KR.g.n===2?KR.g.names.map(x=>x):[0,1].map(t=>KR.g.names.filter((_,p)=>KR.g.team[p]===t).join(' + '));
const tName=t=>TN()[t];
const ziel=()=>KR.g.ziel;
const gespannt=t=>ziel()>=5&&KR.g.score[t]>=ziel()-2;   // kurze Tagesaufgabe (Ziel 3): kein Gespannt
function power(c,led){
  const k=kritIdx(c);if(k>=0)return 300-k;
  const schlag=KR.g.schlag!=null&&c.r===KR.g.schlag,trumpf=KR.g.trumpf!=null&&c.s===KR.g.trumpf;
  if(schlag&&trumpf)return 250;           // Haube
  if(schlag)return 200;                   // Schläge untereinander gleich: der zuerst gespielte gewinnt
  if(trumpf)return 100+c.r;
  return c.s===led?50+c.r:c.r-10;
}
const istTrumpfArt=c=>!istKrit(c)&&(c.r===KR.g.schlag||c.s===KR.g.trumpf);
function winner(tr){const led=tr[0].c.s;let w=tr[0];for(const x of tr.slice(1))if(power(x.c,led)>power(w.c,led))w=x;return w}
function legal(h){
  if(!KR.g.trick.length)return h;
  const f=KR.g.trick[0].c;
  if(!istTrumpfArt(f))return h;                     // Farbzwang nur bei Trumpf
  const tr=h.filter(istTrumpfArt);
  return tr.length?h.filter(c=>istTrumpfArt(c)||istKrit(c)):h;   // Kritische unterliegen nie einem Zwang
}
const partner=p=>KR.g.n===4?(p+2)%4:-1;
const gegnerTeam=t=>1-t;
/* Erhöhen (Ausschaffen): nur wer dran ist, nicht gespannt, nicht zweimal hintereinander dasselbe Team */
const kannErhoehen=p=>KR.g.phase==='play'&&KR.g.turn===p&&!gespannt(KR.g.team[p])&&KR.g.lastRaise!==KR.g.team[p];
  Object.assign(KR, { tName, ziel, gespannt, power, istTrumpfArt, winner, legal, partner, gegnerTeam, kannErhoehen, gleich, TN });
})(window.KR = window.KR || {});
