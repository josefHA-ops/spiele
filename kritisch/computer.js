// Kritisch Watten – Computergegner
(function (KR) {
  const {istKrit}=KB;
  const {ziel, power, winner, legal, partner, kannErhoehen}=KR;
/* ---------- Computer ---------- */
function botCut(p){
  if(!KR.g.gezeigt)return KR.doCut(p,'schauen');
  return KR.doCut(p,istKrit(KR.g.gezeigt.c)?'behalten':'weiter');
}
function botSchlag(p){
  const h=KR.g.hands[p].filter(c=>!istKrit(c)),z=Array(8).fill(0);h.forEach(c=>z[c.r]+=2+c.r/8);
  let best=0;z.forEach((v,r)=>{if(v>z[best])best=r});return KR.doSchlag(p,h.length?best:7);
}
function botTrumpf(p){
  const h=KR.g.hands[p].filter(c=>!istKrit(c)),z=Array(4).fill(0);h.forEach(c=>z[c.s]+=1+(c.r===KR.g.schlag?2:0)+c.r/10);
  let best=0;z.forEach((v,s)=>{if(v>z[best])best=s});return KR.doTrumpf(p,best);
}
const stark=p=>KR.g.hands[p].filter(c=>power(c,-1)>=200).length+KR.g.hands[p].filter(c=>c.s===KR.g.trumpf&&power(c,-1)<200&&c.r>=5).length*.5;
function botAntwort(p){
  const t=KR.g.team[p],o=1-t,st=stark(p)+(KR.g.n===4?stark(partner(p))*.5:0);
  const mit=KR.g.tricks[t]>KR.g.tricks[o]||st>=1.5||KR.g.score[o]+KR.g.frage.alt>=ziel()||Math.random()<.25;
  KR.doAntwort(p,mit);
}
function botCard(p){
  const L=legal(KR.g.hands[p]),t=KR.g.team[p];
  if(!KR.g.trick.length){const s=L.slice().sort((a,b)=>power(b,b.s)-power(a,a.s));return stark(p)>=1?s[0]:s[s.length-1]}
  const led=KR.g.trick[0].c.s,w=winner(KR.g.trick),cur=power(w.c,led),by=(a,b)=>power(a,led)-power(b,led);
  if(KR.g.team[w.p]===t)return L.slice().sort(by)[0];             // Partner sticht schon: klein zugeben
  const win=L.filter(c=>power(c,led)>cur).sort(by);
  return win.length?win[0]:L.slice().sort(by)[0];
}
function botZug(p){
  if(kannErhoehen(p)&&KR.g.wert<5){const t=KR.g.team[p];
    if(stark(p)>=2.5||(KR.g.tricks[t]===2&&KR.g.tricks[1-t]<2&&stark(p)>=1)){if(Math.random()<.6)return KR.doRaise(p)}}
  KR.doPlay(p,botCard(p));
}
  Object.assign(KR, { botCut, botSchlag, botTrumpf, stark, botAntwort, botCard, botZug });
})(window.KR = window.KR || {});
