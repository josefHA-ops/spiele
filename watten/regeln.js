// Watten – Spielregeln (Stärke der Karten, was erlaubt ist, Aussteigen, Punkte). Keine Anzeige, kein Computer.
// Der Spielstand liegt in WA.g (wird von spielzug.js angelegt).
(function (WA) {
  const { KRIT, kritIdx, istKrit } = KB;
/* ---------- Regeln (Plan Spiele-Optimierung I3, Josef 17.12.: neues Regelwerk) ----------
   Jeder gegen jeden, kein Schlag. Rangfolge A > K > O > U > 10 > 9 > 8 > 7.
   Kritische (Josef 20.12., Ticket 6 – wie Kritisch Watten): Max (Herz-König) > Belli (Schellen-7) > Soacher (Eichel-7) über allem.
   Kritische darf man immer spielen; eine ausgespielte Kritische zählt als ausgespielter Trumpf.
   Trumpf = 4. Karte des Gebers (aufgedeckt, der Geber behält sie). Farbzwang + Stichzwang, kein Trumpfzwang.
   Start 20, je Stich −1, kein Stich +5, Herz-Trumpf doppelt. Ziel: 0 oder weniger bzw. genau 0 (Regel). */
const mult=()=>WA.g.ts===2?2:1;
const R=()=>WA.g.rules||{tausch:true,ziel:'genau',drueber:'drauf'};
const ledVon=c=>istKrit(c)?WA.g.ts:c.s;   // ausgespielte Kritische = Trumpf ausgespielt
function power(c,led){const k=kritIdx(c);if(k>=0)return 300-k;return(c.s===WA.g.ts?100:c.s===led?50:0)+c.r}
function winner(tr){const led=ledVon(tr[0].c);let w=tr[0];for(const x of tr.slice(1))if(power(x.c,led)>power(w.c,led))w=x;return w}
function legal(h){
  if(!WA.g.trick.length)return h;
  const led=ledVon(WA.g.trick[0].c),same=h.filter(c=>c.s===led&&!istKrit(c)),krit=h.filter(istKrit);
  if(!same.length)return h;                                   // Farbe nicht da: frei (kein Trumpfzwang)
  const cur=power(winner(WA.g.trick).c,led),hi=same.filter(c=>power(c,led)>cur);
  return [...(hi.length?hi:same),...krit];                    // Stichzwang: höhere Karte, wenn sie den Stich holt; Kritische immer erlaubt
}
const nextActive=p=>{for(let k=1;k<=WA.g.n;k++){const q=(p+k)%WA.g.n;if(!WA.g.folded[q])return q}return p};
const tauschMax=p=>R().tausch?Math.min(WA.g.n===2?5:WA.g.n===3?4:3,WA.g.stock.length):0;
  // Josef 20.12.: 5 / 4 / 3 je Spielerzahl, begrenzt durch den Stapel
/* Aussteigen: nie 3× hintereinander; zu zweit = aussetzen (Gegner −5, bei Herz −10); ab 3 nicht bei Herz und nur, wenn noch 2 spielen */
function foldGrund(p){
  if(p===WA.g.dealer)return'Der Geber darf nicht aussteigen.';
  if(WA.g.outRow[p]>=2)return'Du bist schon 2× hintereinander ausgestiegen.';
  if(WA.g.n>2){if(WA.g.ts===2)return'Bei Herz-Trumpf darf niemand aussteigen.';
    const stay=WA.g.names.filter((_,q)=>q!==p&&!WA.g.folded[q]).length;if(stay<2)return'Es müssen mindestens zwei mitspielen.'}
  return'';
}
const canFold=p=>WA.g.phase==='decide'&&WA.g.turn===p&&!foldGrund(p);
function zielErreicht(){const z=R().ziel;return z==='genau'?WA.g.score.some(s=>s===0):WA.g.score.some(s=>s<=0)}
function neuerStand(alt,d,r){const x=alt+d;return r.ziel==='genau'&&x<0?(r.drueber==='bleibt'?alt:-x):x}   // auch für den Schreibblock (block.js)
function anwenden(p,d){WA.g.score[p]=neuerStand(WA.g.score[p],d,R())}   // zu viel: Überschuss wieder drauf – oder Punkte bleiben stehen (Regel)
function sortHand(h){KB.sortHandKrit(h)}
const istUp=c=>WA.g.up&&c.s===WA.g.up.s&&c.r===WA.g.up.r;
  Object.assign(WA, { mult, R, ledVon, power, winner, legal, nextActive, tauschMax, foldGrund, canFold, zielErreicht, neuerStand, anwenden, sortHand, istUp });
})(window.WA = window.WA || {});
