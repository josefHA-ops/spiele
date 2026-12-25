// Drei in Reih – Lernhilfe
(function (DR) {
  const { FELD, frei, sofort, besteZuege } = DR;
/* Lernhilfe ℹ️: gewinnen, blocken, Gabel (zwei Drohungen), Mitte, Ecke – das Feld wird gelb markiert */
function lernTipp(b,p,zeig){   // zeig(feld,text) markiert das Feld
  const o=3-p,bd=b.slice();
  let x=sofort(bd,p);if(x.length)return zeig(x[0],{t:`Gewinne jetzt: ${FELD[x[0]]}!`,w:'Damit hast du drei in einer Reihe.'});
  x=sofort(bd,o);
    if(x.length)return zeig(x[0],{t:`Blocke ${FELD[x[0]]}!`,w:x.length>1?'Dein Gegner hat zwei Stellen zum Gewinnen – blocke wenigstens eine.':'Sonst hat dein Gegner im nächsten Zug drei in einer Reihe.'});
  for(const i of frei(bd)){bd[i]=p;const n=sofort(bd,p).length;bd[i]=0;
    if(n>=2)return zeig(i,{t:`Bau eine Gabel: ${FELD[i]}!`,w:'Danach kannst du an zwei Stellen gewinnen – dein Gegner kann nur eine zumachen.'})}
  const gut=besteZuege(bd,p);
  if(gut.includes(4))return zeig(4,{t:'Nimm die Mitte!',w:'Durch die Mitte laufen vier Reihen – mehr als durch jedes andere Feld.'});
  const ecke=gut.find(i=>[0,2,6,8].includes(i));
  if(ecke!=null)return zeig(ecke,{t:`Nimm eine Ecke: ${FELD[ecke]}.`,w:'Ecken liegen in drei Reihen und sind schwer zu blocken.'});
  return zeig(gut[0],{t:`Guter Zug: ${FELD[gut[0]]}.`,w:'Mit diesem Feld kann dein Gegner keine Gabel mehr bauen.'});
}
  Object.assign(DR, { lernTipp });
})(window.DR = window.DR || {});
