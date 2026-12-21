// Watten – Lernhilfe ℹ️: Tipp für Spieler i (nach den Regeln aus regeln.js).
(function (WA) {
  const { KRIT, kritIdx, istKrit } = KB, K = Karten;
  const { mult, R, legal, power, winner, ledVon, canFold, tauschMax } = WA;
/* ---------- Steckbrief ---------- */
/* Lernhilfe ℹ️ (live.js): Tipp für Spieler i – nach den Regeln oben (Trumpf = Farbe, Bedienen + Stichzwang, Zählen, Ziel) */
function tipp(i){
  if(!WA.g||WA.g.turn!==i||WA.g.folded[i])return null;
  const h=WA.g.hands[i],m=mult(),KN=c=>istKrit(c)?KRIT[kritIdx(c)].n:K.name(c),tr=h.filter(c=>c.s===WA.g.ts||istKrit(c)),hoch=c=>istKrit(c)||c.s===WA.g.ts||c.r>=6;
  if(WA.g.phase==='decide'){
    const mx=tauschMax(i),schwach=h.filter(c=>!istKrit(c)&&c.s!==WA.g.ts&&c.r<=2).slice(0,mx);
    if(mx&&schwach.length)return{t:`Tausch deine schwachen Karten: ${schwach.map(KN).join(', ')}.`,w:'Kleine Karten ohne Trumpf holen fast nie einen Stich. Neue Karten können Trümpfe oder Säue sein.'};
    if(canFold(i)&&WA.g.n>2&&!tr.length&&!h.some(c=>c.r===7))return{t:'Steig lieber aus – die Hand ist schwach.',w:'Ohne Trumpf und ohne Sau machst du wahrscheinlich keinen Stich, das wären +5. Ab 3 Spielern kostet Aussteigen nichts.'};
    return{t:'Spiel mit.',w:tr.length?`Du hast ${tr.length} Trumpf${tr.length>1?'e':''} oder Kritische – damit holst du Stiche.`:'Mitspielen lohnt sich, wenn du ein paar starke Karten hast.'}}
  if(WA.g.phase!=='play')return null;
  const L=legal(h),genau=R().ziel==='genau',will=!genau||WA.g.won[i]*m<WA.g.score[i];
  const holt=c=>{if(!WA.g.trick.length)return true;return winner([...WA.g.trick,{p:i,c}]).p===i};
  const nachKraft=a=>a.slice().sort((x,y)=>power(x,WA.g.trick.length?ledVon(WA.g.trick[0].c):ledVon(x))-power(y,WA.g.trick.length?ledVon(WA.g.trick[0].c):ledVon(y)));
  if(L.length===1&&L.length<h.length)return{t:`Du musst ${KN(L[0])} geben.`,w:'Wer die angespielte Farbe hat, muss sie geben – und eine höhere, wenn sie den Stich holt. Eine Kritische dürftest du immer geben.'};
  if(!will){const weg=nachKraft(L.filter(c=>!holt(c)));const c=weg[0]||nachKraft(L)[0];
    return{t:`Genug Stiche – wirf ${KN(c)} ab.`,w:`Mit ${WA.g.won[i]} Stich${WA.g.won[i]>1?'en':''} bist du auf 0. Jeder Stich mehr wäre zu viel.`}}
  if(!WA.g.won[i]&&h.length<=2){const c=nachKraft(L.filter(holt)).pop();
    if(c)return{t:`Hol dir jetzt einen Stich mit ${KN(c)}!`,w:`Ohne einen einzigen Stich bekommst du ${5*m} Punkte drauf.`}}
  if(!WA.g.trick.length){const c=nachKraft(L).pop();
    return{t:`Spiel ${KN(c)} aus.`,w:hoch(c)?'Eine starke Karte holt den Stich wahrscheinlich – du brauchst noch Stiche.':'Spiel deine stärkste Karte, solange du noch Stiche brauchst.'}}
  const sieg=nachKraft(L.filter(holt));
  if(sieg.length)return{t:`Stich mit ${KN(sieg[0])}.`,w:'Das ist die kleinste Karte, die den Stich gerade holt – die starken hebst du dir auf.'};
  return{t:`Wirf ${KN(nachKraft(L)[0])} ab.`,w:'Den Stich holst du nicht – gib deine schwächste Karte.'};
}
  WA.tipp = tipp;
})(window.WA = window.WA || {});
