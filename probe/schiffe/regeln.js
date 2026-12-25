// Schiffe – Regeln (Flotte, Felder, Platzieren, Versenkt)
(function (SV) {
const FLEET=[[5,'Schlachtschiff'],[4,'Kreuzer'],[3,'Zerstörer'],[3,'Zerstörer'],[2,'U-Boot']];
const L='ABCDEFGHIJ',coord=i=>L[i%10]+(Math.floor(i/10)+1);
const newPl=name=>({name,ships:FLEET.map(([len,n])=>({len,n,cells:[]})),at:Array(100).fill(-1),shots:Array(100).fill(0)});
const nb=i=>{const r=i/10|0,c=i%10,o=[];for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const rr=r+dr,cc=c+dc;if((dr||dc)&&rr>=0&&rr<10&&cc>=0&&cc<10)o.push(rr*10+cc)}return o};
function cellsFor(i,len,hor){const r=i/10|0,c=i%10,o=[];for(let k=0;k<len;k++){const rr=hor?r:r+k,cc=hor?c+k:c;if(rr>9||cc>9)return null;o.push(rr*10+cc)}return o}
function fits(pl,cells,si){return cells&&cells.every(i=>[i,...nb(i)].every(j=>pl.at[j]<0||pl.at[j]===si))}
function put(pl,si,cells){const sh=pl.ships[si];sh.cells.forEach(i=>pl.at[i]=-1);sh.cells=cells||[];sh.cells.forEach(i=>pl.at[i]=si);
  pl.reihe=(pl.reihe||[]).filter(x=>x!==si);if(sh.cells.length)pl.reihe.push(si)}   // Reihenfolge des Setzens (für „Zurück“)
function randomize(pl){
  for(let tries=0;tries<200;tries++){
    pl.at.fill(-1);pl.ships.forEach(s=>s.cells=[]);pl.reihe=[];let ok=true;
    for(let si=0;si<pl.ships.length&&ok;si++){ok=false;
      for(let k=0;k<300;k++){const c=cellsFor(Math.random()*100|0,pl.ships[si].len,Math.random()<.5);if(fits(pl,c,si)){put(pl,si,c);ok=true;break}}}
    if(ok)return;
  }
}
const sunk=(pl,si)=>si>=0&&pl.ships[si].cells.every(i=>pl.shots[i]===2);
const allSunk=pl=>pl.ships.every((_,si)=>sunk(pl,si));
  Object.assign(SV, { FLEET, L, coord, newPl, nb, cellsFor, fits, put, randomize, sunk, allSunk });
})(window.SV = window.SV || {});
