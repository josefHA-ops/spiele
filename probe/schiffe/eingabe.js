// Schiffe – Eingabe (Antippen beim Aufstellen und Schießen)
(function (SV) {
  const { cellsFor, fits, put, randomize, setupDone, playerShot, nextPlayer, render } = SV;
document.addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t)return;
  if(t.id==='pass')return nextPlayer();
  if(SV.G.phase==='setup'){
    const pl=SV.G.P[SV.G.who];
    if(t.id!=='clr'&&SV.G.clrFrage)SV.G.clrFrage=false;   // Rückfrage „Alle entfernen“ gilt nur für den nächsten Tipp
    if(t.dataset.ship){SV.G.sel=+t.dataset.ship;return render()}
    if(t.id==='rot'){SV.G.hor=!SV.G.hor;return render()}
    if(t.id==='rnd'){randomize(pl);SV.G.sel=-1;return render()}
    /* 21.12.: „Zurück“ nimmt nur das zuletzt gesetzte Schiff weg; alles auf einmal nur über „Alle entfernen“ mit Rückfrage */
    if(t.id==='undo'){const r=pl.reihe||[];let si=r.length?r[r.length-1]:-1;if(si<0)si=pl.ships.map((s,k)=>s.cells.length?k:-1).filter(k=>k>=0).pop()??-1;
      if(si>=0){put(pl,si,null);SV.G.sel=si}return render()}
    if(t.id==='clr'){if(!SV.G.clrFrage){SV.G.clrFrage=true;return render()}
      SV.G.clrFrage=false;pl.at.fill(-1);pl.ships.forEach(s=>s.cells=[]);pl.reihe=[];SV.G.sel=0;return render()}
    if(t.id==='ready')return setupDone();
    if(t.dataset.b==='setup'){const i=+t.dataset.i;
      if(pl.at[i]>=0){const si=pl.at[i];put(pl,si,null);SV.G.sel=si;return render()}
      if(SV.G.sel<0)return;
      const c=cellsFor(i,pl.ships[SV.G.sel].len,SV.G.hor);
      if(!fits(pl,c,SV.G.sel)){t.classList.add('bad');setTimeout(()=>t.classList.remove('bad'),400);return}
      put(pl,SV.G.sel,c);SV.G.sel=pl.ships.findIndex(s=>!s.cells.length);return render()}
  }
  if(SV.G.phase==='play'&&t.dataset.b==='enemy')playerShot(+t.dataset.i);
});
})(window.SV = window.SV || {});
