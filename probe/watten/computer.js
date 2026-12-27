// Watten – Computergegner: Hand einschätzen, tauschen/aussteigen, Karte wählen.
(function (WA) {
  const { mult, legal, power, winner, ledVon, foldGrund, tauschMax, istUp } = WA, { istKrit } = KB;
/* ---------- Computer ---------- */
function staerke(h){return h.reduce((a,c)=>a+(istKrit(c)?1.2:c.s===WA.g.ts?(c.r>=5?1:.55):c.r===7?.6:c.r===6?.25:0),0)}
function botDecide(p){
  const h=WA.g.hands[p],st=staerke(h),m=mult();
  if(!foldGrund(p)){
    if(WA.g.n===2){const o=1-p;if(st<.5&&WA.g.score[o]>5*m+2)return WA.doFold(p)}
    else if(st<.8)return WA.doFold(p);
  }
  const max=tauschMax(p);
  const weak=h.map((c,i)=>({c,i})).filter(x=>!istKrit(x.c)&&x.c.s!==WA.g.ts&&x.c.r<6&&!(p===WA.g.dealer&&istUp(x.c))).sort((a,b)=>a.c.r-b.c.r).slice(0,max).map(x=>x.i);
  WA.doExchange(p,weak);
}
function botCard(p){
  const L=legal(WA.g.hands[p]);
  const val=c=>power(c,WA.g.trick.length?ledVon(WA.g.trick[0].c):ledVon(c));
  if(!WA.g.trick.length)return L.slice().sort((a,b)=>val(b)-val(a))[0];
  const led=ledVon(WA.g.trick[0].c),cur=power(winner(WA.g.trick).c,led),by=(a,b)=>power(a,led)-power(b,led);
  const win=L.filter(c=>power(c,led)>cur).sort(by);
  return win.length?win[0]:L.slice().sort(by)[0];
}
  Object.assign(WA, { staerke, botDecide, botCard });
})(window.WA = window.WA || {});
