// Kritisch Watten – Lernhilfe
(function (KR) {
  const K=Karten;
  const {KRIT,kritIdx,istKrit}=KB;
  const {ziel, power, winner, legal, stark, botCard}=KR;
/* Lernhilfe ℹ️ (live.js): Tipp für Spieler i – gleiche Überlegung wie der Computer, ohne Zufall und ohne etwas auszuführen */
function tipp(i){
  if(!KR.g||KR.g.turn!==i)return null;
  const ph=KR.g.phase,h=KR.g.hands[i],KN=c=>K.name(c);
  if(ph==='abheben'||ph==='geber'){
    if(!KR.g.gezeigt)return{t:'Schau dir die unterste Karte an.',w:'Ist es eine Kritische, darfst du sie behalten – das sind die stärksten Karten im Spiel.'};
    return istKrit(KR.g.gezeigt.c)?{t:'Behalte die Kritische!',w:`${KRIT[kritIdx(KR.g.gezeigt.c)].n} ist eine der drei stärksten Karten. Denk dran, sie später auch auszuspielen.`}:{t:'Weiter – die Karte ist keine Kritische.',w:'Behalten lohnt sich nur bei Max, Belli oder Soacher.'}}
  if(ph==='schlag'){const n=h.filter(c=>!istKrit(c)),z=Array(8).fill(0);n.forEach(c=>z[c.r]+=2+c.r/8);let b=0;
    z.forEach((v,r)=>{if(v>z[b])b=r});if(!n.length)b=7;
    return{t:`Sag Schlag: ${K.RN[b]}.`,w:'Von diesem Wert hast du die meisten bzw. höchsten Karten – Schläge stechen alle normalen Karten.'}}
  if(ph==='trumpf'){const n=h.filter(c=>!istKrit(c)),z=Array(4).fill(0);n.forEach(c=>z[c.s]+=1+(c.r===KR.g.schlag?2:0)+c.r/10);let b=0;
    z.forEach((v,x)=>{if(v>z[b])b=x});
    return{t:`Sag Trumpf: ${K.SN[b]}.`,w:'In dieser Farbe bist du am stärksten. Hast du dazu den Schlag in Trumpf, ist das die Haube.'}}
  if(ph==='antwort'){const tm=KR.g.team[i],o=1-tm,st=stark(i),mit=KR.g.tricks[tm]>KR.g.tricks[o]||st>=1.5||KR.g.score[o]+KR.g.frage.alt>=ziel();
    return mit?{t:'Spiel mit!',w:KR.g.tricks[tm]>KR.g.tricks[o]?'Ihr liegt bei den Stichen vorne.':'Dein Blatt ist stark genug (Kritische, Schläge oder hohe Trümpfe).'}:{t:'Geh lieber.',w:'Mit schwachem Blatt kostet ein verlorenes ausgeschafftes Spiel mehr Punkte als Gehen.'}}
  if(ph!=='play')return null;
  const c=botCard(i),L=legal(h);
  if(!KR.g.trick.length)return{t:`Spiel ${KN(c)} aus.`,w:stark(i)>=1?'Du hast starke Karten – spiel die stärkste und hol dir den Stich.':'Dein Blatt ist schwach – spiel eine kleine Karte und spar die guten.'};
  const w=winner(KR.g.trick);
  if(KR.g.team[w.p]===KR.g.team[i]&&w.p!==i)return{t:`Gib ${KN(c)} klein zu.`,w:'Dein Partner holt den Stich schon – spar dir deine starken Karten.'};
  const led=KR.g.trick[0].c.s,holt=power(c,led)>power(w.c,led);
  return{t:`Spiel ${KN(c)}.`,w:holt?'Das ist die kleinste Karte, die den Stich holt.':L.length<h.length?'Bei angespieltem Trumpf musst du Trumpf geben (Kritische nicht). Den Stich holst du nicht – gib klein zu.':'Den Stich holst du nicht – gib deine kleinste Karte.'};
}
  Object.assign(KR, { tipp });
})(window.KR = window.KR || {});
