// Mühle – Lernhilfe (Tipp mit gelben Punkten)
(function (MU) {
  const A = Ablauf, G = () => A.tisch && !A.host;
  const { ADJ, MOF, phase, removable, moves, apply, negamax, view } = MU;
function zeigP(pk,r){MU.tippPkt=pk.filter(x=>x>=0);MU.tippZug=MU.s.turn;MU.render();return r}
function tipp(i){
  const p=i+1,o=3-p;if(MU.over||MU.s.turn!==p||!MU.laeuft)return null;
  const ph=phase(MU.s,p),wo=ph==='set'?'Setz auf den gelben Punkt':'Zieh den gelb markierten Stein auf den anderen gelben Punkt';
  if(MU.pend){const b=view(),rm=removable(b,o);
    const gefahr=rm.filter(j=>MOF[j].some(m=>m.filter(k=>b[k]===o).length===2&&m.some(k=>!b[k])));
    return zeigP([(gefahr[0]??rm[0])],{t:'Nimm den gelb markierten Stein weg!',w:gefahr.length?'Mit diesem Stein könnte dein Gegner sonst gleich eine Mühle schließen.':'Steine in einer Mühle sind geschützt – nimm einen freien Stein.'})}
  const ms=moves(MU.s),zu=ms.filter(m=>m.r>=0);
  if(zu.length)return zeigP([zu[0].f,zu[0].t],{t:`${wo} – das ist eine Mühle!`,w:'Mit einer Mühle darfst du deinem Gegner sofort einen Stein wegnehmen.'});
  const gegner=moves({...MU.s,turn:o}).filter(m=>m.r>=0).map(m=>m.t);
  const block=ms.filter(m=>gegner.includes(m.t));
  if(block.length)return zeigP([block[0].f,block[0].t],{t:`${wo} und blockiere!`,w:'Dort würde dein Gegner im nächsten Zug eine Mühle schließen.'});
  for(const m of ms){const g=apply(MU.s,m);if(moves({...g,turn:o}).some(x=>x.r>=0))continue;const n=new Set(moves({...g,turn:p}).filter(x=>x.r>=0).map(x=>x.t)).size;
    if(n>=2)return zeigP([m.f,m.t],{t:`${wo} – zwei Mühlen-Chancen!`,w:'Danach kannst du an zwei Stellen eine Mühle schließen; dein Gegner kann nur eine zumachen.'})}
  if(gegner.length)return zeigP([gegner[0]],{t:'Achtung: Dein Gegner droht eine Mühle (gelber Punkt).',w:'Du kannst den Punkt gerade nicht erreichen – pass auf, dass du nicht noch mehr Steine verlierst.'});
  const bew=ms.map(m=>({m,v:-negamax(apply(MU.s,m),1,-1e9,1e9)})),best=Math.max(...bew.map(x=>x.v));   /* bei gleich guten Zügen: Punkt mit den meisten Nachbarn (Kreuzung) */
  const pick=(bew.filter(x=>x.v>=best-4).sort((a,b)=>ADJ[b.m.t].filter(j=>!MU.s.b[j]).length-ADJ[a.m.t].filter(j=>!MU.s.b[j]).length)[0]||{}).m;
  if(!pick)return null;
  return zeigP([pick.f,pick.t],{t:`Guter Zug: ${wo}.`,w:ph==='set'?'Punkte mit vielen Nachbarn (Kreuzungen) geben deinen Steinen später viel Platz zum Ziehen.':'So bleibst du beweglich und gibst deinem Gegner keine Mühle.'});
}
  Object.assign(MU, { zeigP, tipp });
})(window.MU = window.MU || {});
