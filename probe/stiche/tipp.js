// Stiche – Lernhilfe (Tipp für Trumpf, Ansage und Karte)
(function (ST) {
  const { SN, isJ, isS, cname, wouldWin, forbiddenBid, botTrump, botBid, botCard } = ST;
function tipp(i){
  if(!ST.g)return null;
  if(ST.g.phase==='trump'&&ST.g.dealer===i){const f=botTrump(i);return{t:`Wähl ${SN[f]} als Trumpf.`,w:'Von dieser Farbe hast du die meisten und höchsten Karten – damit holst du die meisten Stiche.'}}
  if(ST.g.turn!==i)return null;
  if(ST.g.phase==='bid'){const b=botBid(i),f=forbiddenBid(i),st=ST.g.hands[i].filter(c=>isS(c)||(!isJ(c)&&(c.s===ST.g.ts&&c.r>=8||c.r>=12))).length;
    return{t:`Sag ${b} an.`,w:`Du hast ${st} starke Karte${st===1?'':'n'} (Zauberer, hohe Trümpfe, hohe Karten). Nicht jede holt sicher einen Stich.${f>=0?` Als Geber darfst du nicht ${f} sagen.`:''}`}}
  if(ST.g.phase!=='play')return null;
  const c=botCard(i),need=ST.g.bids[i]-ST.g.won[i];
  return{t:`Spiel ${cname(c)}.`,w:need>0?`Dir fehlen noch ${need} Stich${need>1?'e':''}${ST.g.trick.length?wouldWin(c)?' – diese Karte holt den Stich gerade.':' – den Stich holst du hier nicht, also gib eine schwache Karte.':' – spiel deine stärkste Karte aus.'}`:need===0?'Du hast deine Ansage erreicht. Jetzt keine Stiche mehr machen – gib Karten, die nicht stechen.':'Du hast schon mehr Stiche als angesagt. Versuche, keine weiteren zu machen.'};
}
  Object.assign(ST, { tipp });
})(window.ST = window.ST || {});
