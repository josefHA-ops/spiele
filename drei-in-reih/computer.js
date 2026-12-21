// Drei in Reih – Computergegner
(function (DR) {
  const { linie, frei } = DR;
/* Computer: Schwer = Minimax (verliert nie), Mittel = gewinnen/blocken, sonst halb gut, Leicht = meist zufällig */
function mm(bd,p,me){const w=linie(bd,3-p);if(w)return (3-p)===me?10:-10;const f=frei(bd);if(!f.length)return 0;
  let best=p===me?-99:99;for(const i of f){bd[i]=p;const v=mm(bd,3-p,me);bd[i]=0;best=p===me?Math.max(best,v):Math.min(best,v)}return best}
function besteZuege(bd,p){let best=-99,r=[];for(const i of frei(bd)){bd[i]=p;const v=mm(bd,3-p,p);bd[i]=0;if(v>best){best=v;
  r=[i]}else if(v===best)r.push(i)}return r}
const sofort=(bd,p)=>frei(bd).filter(i=>{bd[i]=p;const w=linie(bd,p);bd[i]=0;return !!w});
const zufall=a=>a[Math.random()*a.length|0];
function cpuMove(b,p,stufe){
  const f=frei(b),bd=b.slice();
  if(stufe===0){if(Math.random()<.2){const x=sofort(bd,p)[0]??sofort(bd,3-p)[0];if(x!=null)return x}return zufall(f)}
  if(stufe===1){const x=sofort(bd,p)[0]??sofort(bd,3-p)[0];if(x!=null)return x;return Math.random()<.5?zufall(besteZuege(bd,p)):zufall(f)}
  return zufall(besteZuege(bd,p));
}
  Object.assign(DR, { mm, besteZuege, sofort, zufall, cpuMove });
})(window.DR = window.DR || {});
