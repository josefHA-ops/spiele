// Neunerln – Lernhilfe ℹ️: Tipp für Spieler i (nach den Regeln aus regeln.js).
(function (NN) {
  const K = Karten;
  const { SEVEN, EIGHT, NINE, TEN, KING, ACE, HERZ, canPlay } = NN;
/* ---------- Steckbrief ---------- */
/* Lernhilfe ℹ️ (live.js): Tipp für Spieler i – nach den Regeln oben (canPlay, Klopfen, Siebener, Achter, Sau, Neuner) */
function tipp(i){
  if(!NN.g||NN.g.phase!=='play')return null;
  const h=NN.g.hands[i],nx=(i+1)%NN.g.n,KN=c=>K.name(c);
  if(NN.g.sub){
    if(NN.g.sub.k==='resp'&&NN.g.turn===i)return h.some(c=>c.r===TEN)?{t:'Wehre mit deiner Zehner ab!',
      w:'Mit einer Zehner schiebst du die verdeckten Karten weiter, statt sie selbst aufzunehmen.'}
      :{t:'Du hast keine Zehner – du musst die Karten aufnehmen.',
         w:'Abwehren geht nur mit einer Zehner.'};
    if(NN.g.sub.k==='give'&&NN.g.sub.p===i)return{t:'Schieb eine Karte zu – am besten an jemanden mit wenig Karten.',
      w:'So holst du einen Spieler, der fast fertig ist, wieder zurück.'};
    return null}
  if(NN.g.turn!==i)return null;
  if(h.length===1&&!NN.g.klopf[i])return{t:'Klopf sofort (👊)!',
    w:'Wer nur noch eine Karte hat, muss klopfen. Sonst rufen die anderen „Vergessen!“ und du musst Strafkarten ziehen.'};
  const L=h.filter(canPlay);
  if(h.length===2&&!NN.g.klopf[i]&&L.length)return{t:'Erst 👊 Klopfen, dann legen!',
    w:'Nach dem Legen hast du nur noch eine Karte. Klopfst du nicht, dürfen die anderen „Vergessen!“ rufen.'};
  if(NN.g.pen>0){
    if(L.length)return{t:`Kontere mit ${KN(L[0])}!`,
      w:NN.g.penK?'Den Herz-König gibst du nur mit der Herz-Siebener weiter – dann muss der Nächste 6 ziehen und darf nicht mehr kontern.'
        :'Mit einer Siebener schiebst du die Strafe weiter – der Nächste muss dann noch mehr ziehen.'};
    return{t:`Du musst ${NN.g.pen} Karten ziehen – tipp auf den Stapel.`,
      w:NN.g.penZu?'Auf dem Herz-König liegt die Herz-Siebener. Da hilft auch keine Siebener. Danach darfst du normal weiterspielen.':'Kontern geht nur mit einer passenden Siebener. Danach darfst du normal weiterspielen.'}}
  if(!L.length)return NN.g.drew?{t:'Nichts passt – tipp auf „Weiter“.',
    w:'Du hast schon gezogen. Jetzt ist der Nächste dran.'}
      :{t:'Nichts passt – zieh eine Karte vom Stapel.',
         w:'Danach darfst du jede passende Karte legen – die gezogene oder eine andere.'};
  const normal=L.filter(c=>c.r!==NINE),nNx=NN.g.hands[nx].length;
  if(nNx<=2&&nx!==i){
    const a=normal.find(c=>c.r===EIGHT);
      if(a&&NN.g.n>1)return{t:`Leg ${KN(a)} – ${NN.g.names[nx]} muss aussetzen!`,
        w:`${NN.g.names[nx]} hat nur noch ${nNx} Karte${nNx>1?'n':''}. Mit der Achter kommt er diese Runde nicht dran.`};
    const z=normal.find(c=>c.r===SEVEN);
      if(z)return{t:`Leg ${KN(z)} – ${NN.g.names[nx]} muss 2 ziehen!`,
        w:`${NN.g.names[nx]} ist fast fertig. Mit der Siebener bekommt er wieder mehr Karten.`}}
  const sau=normal.find(c=>c.r===ACE&&h.some(x=>x!==c&&(x.r===NINE||x.s===c.s||x.r===ACE)));
  if(sau){const n2=h.find(x=>x!==sau&&(x.s===sau.s||x.r===ACE))||h.find(x=>x!==sau&&x.r===NINE);
    return{t:`Leg ${KN(sau)} und gleich danach ${KN(n2)}!`,
      w:'Nach einer Sau musst du sofort noch eine Karte legen – so wirst du zwei Karten auf einmal los.'}}
  const nurSau=normal.filter(c=>c.r!==ACE);
  const zaehl=s2=>h.filter(x=>x.s===s2&&x.r!==NINE).length;
  if(nurSau.length){const c=nurSau.slice().sort((a,b)=>zaehl(b.s)-zaehl(a.s))[0];
    return{t:`Leg ${KN(c)}.`,
      w:L.some(x=>x.r===NINE)?'Heb dir die Neuner auf – sie passt immer und rettet dich später, wenn nichts anderes geht.'
        :'Von dieser Farbe hast du am meisten – so kannst du danach leichter weiterlegen.'}}
  const neun=L.find(c=>c.r===NINE);
  if(neun){const f=[0,1,2,3].sort((a,b)=>zaehl(b)-zaehl(a))[0];
    return{t:`Leg die Neuner und wünsch dir ${K.SN[f]}.`,
      w:`Von ${K.SN[f]} hast du am meisten Karten – die kannst du danach weiter ablegen.`}}
  return{t:`Leg ${KN(L[0])}.`,w:'Achtung: Nach einer Sau musst du noch eine Karte legen; kannst du nicht, musst du ziehen.'};
}
  NN.tipp = tipp;
})(window.NN = window.NN || {});
