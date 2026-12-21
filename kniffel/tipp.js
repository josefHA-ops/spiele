// Kniffel – Lernhilfe (was halten, welches Feld)
(function (KN) {
  const { FN, voll, sIdx, turnOf, scoreFor, tipp } = KN;
function lernTipp(i){
  const p=KN.parts[KN.akt];if(!p||!p.digital)return null;const t=turnOf(p);if(t<0||sIdx(p,t)!==i)return null;
  const w=p.w,sc=p.s[t],frei=k=>sc[k]===undefined;
  if(!w.rolls)return{t:'Würfle zuerst!',w:'Du hast pro Runde bis zu drei Würfe. Danach trägst du ein Feld ein oder streichst eins.'};
  const d=w.dice,cnt=[0,0,0,0,0,0,0];d.forEach(x=>cnt[x]++);const mx=Math.max(...cnt),n=cnt.lastIndexOf(mx);
  const best=tipp(p,t),bv=best?scoreFor(best,d):0,feld=best?`„${FN[best]}“ (${bv?bv+' Punkte':'streichen'})`:'';
  if(mx===5&&frei('kn'))return{t:'Kniffel! Trag die 50 Punkte ein!',w:'Fünf gleiche Würfel sind selten – sichere die 50 Punkte sofort.'};
  if(scoreFor('gs',d)&&frei('gs'))return{t:'Große Straße – trag die 40 Punkte ein!',w:'Eine Große Straße ist schwer zu würfeln. Nimm die sicheren 40 Punkte.'};
  if(w.rolls>=3)return{t:`Trag ${feld} ein.`,w:'Dieses Feld bringt dir mit diesem Wurf am meisten im Vergleich zu einem normalen Ergebnis.'};
  const reihe=[[2,3,4,5],[3,4,5,6],[1,2,3,4]].find(r=>r.every(x=>cnt[x]));
  if(reihe&&(frei('gs')||frei('ks'))){
    if(scoreFor('ks',d)&&frei('ks')&&!frei('gs'))return{t:'Kleine Straße liegt – trag 30 Punkte ein!',w:'Die Große Straße ist schon voll; mehr als 30 Punkte gibt es hier nicht.'};
    return{t:`Halte ${reihe.join('-')} und würfle den Rest für die Große Straße.`,w:'Vier in einer Reihe sind schon eine Kleine Straße (30). Mit einem passenden Würfel wird es die Große (40).'}}
  if(mx>=2)return{t:`Halte alle ${n}er und würfle den Rest.`,w:mx>=3?'Mit drei oder mehr Gleichen hast du Chancen auf Viererpasch, Full House oder sogar Kniffel.':'Gleiche Würfel sind die Basis für Pasch, Full House und die oberen Felder.'};
  return{t:'Halte die höchsten Würfel oder würfle alle neu.',w:'Ohne Paar lohnt sich meist ein neuer Versuch. Hohe Würfel helfen bei Chance und Pasch.'};
}
  Object.assign(KN, { lernTipp });
})(window.KN = window.KN || {});
