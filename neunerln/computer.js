// Neunerln – Computergegner: Farbe wählen, Karte legen, Zehner abwehren/zuschieben.
(function (NN) {
  const { SEVEN, EIGHT, NINE, TEN, KING, ACE, HERZ, canPlay } = NN;
/* ---------- Computer ---------- */
function bestSuit(h){const cnt=[0,0,0,0];h.forEach(c=>{if(c.r!==NINE)cnt[c.s]++});return cnt.indexOf(Math.max(...cnt))}
function botTurn(p){
  const h=NN.g.hands[p];
  if(NN.g.vg!=null&&NN.g.vg!==p)NN.vergessen(p);   /* der Computer merkt es immer */
  if(NN.g.sub){
    if(NN.g.sub.k==='resp'){const t=h.find(c=>c.r===TEN);return t?NN.doPlay(p,t,null):NN.doTake(p)}
    const cnt=[0,0,0,0];h.forEach(c=>cnt[c.s]++);
    const c=h.filter(c=>c.r!==NINE&&c.r!==TEN).sort((a,b)=>cnt[a.s]-cnt[b.s]||b.r-a.r)[0];
    const opp=[...Array(NN.g.n).keys()].filter(i=>i!==p).sort((a,b)=>NN.g.hands[a].length-NN.g.hands[b].length)[0];
    return NN.doGive(p,{c:c?{s:c.s,r:c.r}:null,to:opp});
  }
  let L=h.filter(canPlay);
  if(!L.length)return NN.doDraw(p);
  const next=NN.g.hands[(p+1)%NN.g.n].length,non9=L.filter(c=>c.r!==NINE);
  let pick;
  if(non9.length){
    const attack=non9.filter(c=>c.r===SEVEN||c.r===ACE||c.r===EIGHT||(NN.g.extrem&&c.s===HERZ&&c.r===KING));
    const out=NN.g.extrem&&NN.g.hands.some((x,i)=>i!==p&&!x.length),ten=non9.find(c=>c.r===TEN);
    if(out&&ten)pick=ten;   /* Extrem: Spieler ohne Karten mit Zehner zurückholen */
    else if(attack.length&&next<=2)pick=attack[0];
    else{const cnt=[0,0,0,0];h.forEach(c=>cnt[c.s]++);pick=non9.slice().sort((a,b)=>cnt[b.s]-cnt[a.s]||b.r-a.r)[0]}
  }else pick=L[0];
  const rest=h.filter(c=>c!==pick);
  NN.doPlay(p,pick,pick.r===NINE?bestSuit(rest.length?rest:h):null);
}
  Object.assign(NN, { bestSuit, botTurn });
})(window.NN = window.NN || {});
