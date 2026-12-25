// Neunerln – Spielregeln: was gelegt werden darf, Klopfen/Rufen erlaubt? Keine Anzeige, kein Computer.
// Der Spielstand liegt in NN.g (wird von spielzug.js angelegt).
(function (NN) {
  const SEVEN = 0, EIGHT = 1, NINE = 2, TEN = 3, KING = 6, ACE = 7, HERZ = 2;
/* ---------- Regeln ---------- */
const top=()=>NN.g.pile[NN.g.pile.length-1];
function canPlay(c){
  if(NN.g.sub)return NN.g.sub.k==='resp'&&c.r===TEN;            // Extrem: nur mit einer Zehner abwehren
  if(NN.g.pen>0){if(NN.g.penZu)return false;                     // Herz-Siebener lag auf dem Herz-König: 6 ziehen, kein Kontern (Josef 25.12.)
    if(NN.g.penK)return c.s===HERZ&&c.r===SEVEN;    // Herz-König nur mit Herz-Siebener weitergeben
    return NN.g.konter&&c.r===SEVEN}
  if(c.r===NINE)return true;
  const t=top();
  if(NN.g.wish!==null)return c.s===NN.g.wish;
  return c.s===t.s||c.r===t.r;
}
function sortHand(h){h.sort((a,b)=>a.s-b.s||a.r-b.r)}
/* D4: Klopfen bei der letzten Karte */
const kannKlopfen=p=>p>=0&&NN.g&&NN.g.phase==='play'&&!(NN.g.klopf&&NN.g.klopf[p])
  &&(NN.g.hands[p].length===1||(NN.g.hands[p].length===2&&NN.g.turn===p&&!NN.g.sub));
const kannRufen=p=>p>=0&&NN.g&&NN.g.phase==='play'&&NN.g.vg!=null&&NN.g.vg!==p;
  Object.assign(NN, { SEVEN, EIGHT, NINE, TEN, KING, ACE, HERZ, top, canPlay, sortHand, kannKlopfen, kannRufen });
})(window.NN = window.NN || {});
