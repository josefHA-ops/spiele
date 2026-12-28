/* Sudoku: Rätsel erzeugen. Immer genau eine Lösung. */
(()=>{
let rnd=Math.random;
const misch=a=>{for(let i=a.length-1;i>0;i--){const j=rnd()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const gruppe=()=>misch([0,1,2]).flatMap(g=>misch([0,1,2]).map(x=>g*3+x));
function loesung(){const r=gruppe(),c=gruppe(),z=misch([1,2,3,4,5,6,7,8,9]);return r.flatMap(y=>c.map(x=>z[(y*3+(y/3|0)+x)%9]))}
function erlaubt(g,i){
  const r=i/9|0,c=i%9,weg=new Set();
  for(let k=0;k<9;k++){weg.add(g[r*9+k]);weg.add(g[k*9+c]);weg.add(g[((r/3|0)*3+(k/3|0))*9+(c/3|0)*3+k%3])}
  return [1,2,3,4,5,6,7,8,9].filter(n=>!weg.has(n));
}
function anzahl(g,max=2){   // Lösungen zählen (höchstens max)
  let best=-1,wahl=null;
  for(let i=0;i<81;i++)if(!g[i]){const e=erlaubt(g,i);if(!wahl||e.length<wahl.length){best=i;wahl=e;if(e.length<2)break}}
  if(best<0)return 1;
  let n=0;for(const z of wahl){g[best]=z;n+=anzahl(g,max-n);g[best]=0;if(n>=max)break}
  return n;
}
/* Ohne Raten (Josef 27.12.): es reicht „hier passt nur eine Zahl“ oder „die Zahl passt in Zeile, Spalte, Kästchen nur hier“ */
const EINHEITEN=[...Array(9).keys()].flatMap(u=>{const k=[...Array(9).keys()];
  return[k.map(i=>u*9+i),k.map(i=>i*9+u),k.map(i=>((u/3|0)*3+(i/3|0))*9+(u%3)*3+i%3)]});
function logisch(feld){
  const g=feld.slice();
  for(let neu=true;neu;){neu=false;
    const m=g.map((x,i)=>x?[]:erlaubt(g,i));
    for(let i=0;i<81&&!neu;i++)if(!g[i]&&m[i].length===1){g[i]=m[i][0];neu=true}
    for(const e of EINHEITEN){if(neu)break;
      for(let n=1;n<=9;n++){const wo=e.filter(i=>!g[i]&&m[i].includes(n));if(wo.length===1){g[wo[0]]=n;neu=true;break}}}
  }
  return g.every(x=>x);
}
/* Level 1: 44 Zahlen vorgegeben, je Level 2 weniger, mindestens 28 */
const vorgaben=level=>Math.max(28,46-level*2);
function neu(level){
  const l=loesung(),g=l.slice();let voll=81;
  for(const i of misch([...Array(81).keys()])){if(voll<=vorgaben(level))break;const w=g[i];g[i]=0;if(!logisch(g))g[i]=w;else voll--}
  return{loesung:l,feld:g};
}
window.SudokuRegeln={neu,anzahl,erlaubt,vorgaben,logisch};
})();
