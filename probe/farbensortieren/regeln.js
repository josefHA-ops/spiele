/* Farben sortieren: Gläser mit 4 Schichten. Jedes Rätsel wird vorab auf Lösbarkeit geprüft. */
(()=>{
const H=4,farben=l=>Math.min(10,2+l);
const fertigGlas=g=>g.length===H&&g.every(x=>x===g[0]);
const geloest=f=>f.every(g=>!g.length||fertigGlas(g));
function geht(f,a,b){const x=f[a],y=f[b];return a!==b&&x.length>0&&y.length<H&&!fertigGlas(x)&&(!y.length||y[y.length-1]===x[x.length-1])}
function giessen(f,a,b){if(!geht(f,a,b))return 0;let n=0;const c=f[a][f[a].length-1];while(f[a].length&&f[b].length<H&&f[a][f[a].length-1]===c){f[b].push(f[a].pop());n++}return n}
function loesbar(start,max=40000){
  const f=start.map(g=>g.slice()),weg=new Set();let n=0;
  const such=()=>{
    if(geloest(f))return true;if(++n>max)return false;
    const k=f.map(g=>g.join('.')).sort().join('|');if(weg.has(k))return false;weg.add(k);
    for(let a=0;a<f.length;a++){let leer=false;
      for(let b=0;b<f.length;b++){if(!geht(f,a,b))continue;if(!f[b].length){if(leer||f[a].every(x=>x===f[a][0]))continue;leer=true}
        const m=giessen(f,a,b),ok=such();for(let i=0;i<m;i++)f[a].push(f[b].pop());if(ok)return true}}
    return false};
  return such();
}
function neu(level){
  const n=farben(level);
  for(;;){
    const a=[];for(let c=0;c<n;c++)for(let i=0;i<H;i++)a.push(c);
    for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}
    const f=[...Array(n)].map((_,i)=>a.slice(i*H,i*H+H));f.push([],[]);
    if(!f.some(fertigGlas)&&loesbar(f))return f;
  }
}
window.FarbRegeln={neu,geht,giessen,geloest,fertigGlas,loesbar,farben};
})();
