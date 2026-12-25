// Stiche – Regeln (Karten, was erlaubt ist, wer den Stich macht, verbotene Ansage, Punkte)
(function (ST) {
const pts=(b,t)=>b===t?20+10*t:-10*Math.abs(b-t);
const SU=window.Welt&&Welt.karten?Karten.SU:['♣','♠','♥','♦'],SN=['Kreuz','Pik','Herz','Karo'],JS=4,SS=5;
const isJ=c=>c.s===JS,isS=c=>c.s===SS,spec=c=>c.s>=JS;
const rk=c=>isJ(c)?'N':isS(c)?'Z':String(c.r);
const cname=c=>isJ(c)?'Narr':isS(c)?'Zauberer':`${SN[c.s]} ${c.r}`;
const cardHTML=Karten.stich;   // Kartengrafik zentral in karten.js
const maxRounds=(n,len)=>Math.min(len,Math.floor(60/n));
function leadOf(tr){for(const x of tr){if(isS(x.c))return -2;if(!isJ(x.c))return x.c.s}return -1}
const led=()=>leadOf(ST.g.trick);
function legal(h){const l=led();if(l<0)return h;const f=h.filter(c=>c.s===l);return f.length?h.filter(c=>c.s===l||spec(c)):h}
function trickWinner(tr){
  const s=tr.find(x=>isS(x.c));if(s)return s;                 // erstes S gewinnt
  const nj=tr.filter(x=>!isJ(x.c));if(!nj.length)return tr[0];  // nur J: erstes J
  const tw=nj.filter(x=>x.c.s===ST.g.ts);if(tw.length)return tw.reduce((a,b)=>b.c.r>a.c.r?b:a);
  const l=leadOf(tr);return nj.filter(x=>x.c.s===l).reduce((a,b)=>b.c.r>a.c.r?b:a);
}
function wouldWin(c){return trickWinner([...ST.g.trick,{p:-9,c}]).p===-9}
function forbiddenBid(p){if(!ST.g.hook||p!==ST.g.dealer)return -1;const s=ST.g.bids.reduce((a,b)=>a+(b??0),0);const f=ST.g.round-s;return f>=0?f:-1}
  Object.assign(ST, { pts, SU, SN, JS, SS, isJ, isS, spec, rk, cname, cardHTML, maxRounds, leadOf, led, legal, trickWinner, wouldWin, forbiddenBid });
})(window.ST = window.ST || {});
