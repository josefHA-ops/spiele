// Stiche – Computergegner (Trumpf wählen, ansagen, Karte spielen)
(function (ST) {
  const { isJ, isS, spec, legal, wouldWin, forbiddenBid } = ST;
const strength=c=>isS(c)?1000:isJ(c)?-1:(c.s===ST.g.ts?100:0)+c.r;
function botTrump(p){const v=[0,0,0,0];ST.g.hands[p].forEach(c=>{if(!spec(c))v[c.s]+=1+c.r/13});return v.indexOf(Math.max(...v))}
function botBid(p){
  const h=ST.g.hands[p],r=ST.g.round;let e=0;
  for(const c of h){if(isS(c))e+=.95;else if(isJ(c))continue;else if(c.s===ST.g.ts)e+=c.r>=11?.9:c.r>=8?.6:.35;else if(c.r===13)e+=.75;else if(c.r===12)e+=r<=6?.45:.3;else if(c.r===11&&r>=8)e+=.15}
  e*=Math.min(1,4/ST.g.n+.1);
  let b=Math.max(0,Math.min(r,Math.round(e)));
  if(b===forbiddenBid(p))b=b>0?b-1:b+1;
  return Math.min(r,b);
}
function botCard(p){
  const L=legal(ST.g.hands[p]),need=ST.g.bids[p]-ST.g.won[p],by=(a,b)=>strength(a)-strength(b);
  const win=L.filter(wouldWin).sort(by),lose=L.filter(c=>!wouldWin(c)).sort(by),all=L.slice().sort(by);
  if(need>0){if(!ST.g.trick.length)return all[all.length-1];return win.length?win[0]:all[0]}
  if(!ST.g.trick.length)return all[0];
  return lose.length?lose[lose.length-1]:all[all.length-1];
}
  Object.assign(ST, { strength, botTrump, botBid, botCard });
})(window.ST = window.ST || {});
