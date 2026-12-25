/* Bilderrätsel (Zahlen am Rand → Bild ausmalen): Zahlen berechnen und prüfen, ob es ohne Raten lösbar ist. */
(()=>{
const hinweise=l=>{const a=[];let n=0;for(const x of l){if(x)n++;else if(n){a.push(n);n=0}}if(n)a.push(n);return a};
const zeilen=b=>b.map(z=>[...z].map(c=>c==='#'?1:0));
const spalten=g=>g[0].map((_,c)=>g.map(z=>z[c]));
/* alle Möglichkeiten einer Reihe zu ihren Zahlen */
function moeglich(h,n){
  if(!h.length)return[Array(n).fill(0)];
  const [k,...rest]=h,braucht=rest.reduce((s,x)=>s+x+1,0),aus=[];
  for(let i=0;i<=n-k-braucht;i++){const vorn=[...Array(i).fill(0),...Array(k).fill(1)];
    if(!rest.length)aus.push([...vorn,...Array(n-i-k).fill(0)]);
    else for(const r of moeglich(rest,n-i-k-1))aus.push([...vorn,0,...r])}
  return aus;
}
/* löst nur mit sicheren Schlüssen; true = komplett eindeutig */
function eindeutig(g){
  const H=g.length,W=g[0].length,f=[...Array(H)].map(()=>Array(W).fill(null));
  const Z=g.map(z=>moeglich(hinweise(z),W)),S=spalten(g).map(s=>moeglich(hinweise(s),H));
  for(let neu=true;neu;){neu=false;
    for(let r=0;r<H;r++){Z[r]=Z[r].filter(m=>m.every((v,c)=>f[r][c]===null||f[r][c]===v));for(let c=0;c<W;c++)if(f[r][c]===null&&Z[r].every(m=>m[c]===Z[r][0][c])){f[r][c]=Z[r][0][c];neu=true}}
    for(let c=0;c<W;c++){S[c]=S[c].filter(m=>m.every((v,r)=>f[r][c]===null||f[r][c]===v));for(let r=0;r<H;r++)if(f[r][c]===null&&S[c].every(m=>m[r]===S[c][0][r])){f[r][c]=S[c][0][r];neu=true}}
  }
  return f.every(z=>z.every(v=>v!==null));
}
/* Nach den gezeichneten Bildern: zufällige, ohne Raten lösbare Muster */
function zufall(n){for(;;){const g=[...Array(n)].map(()=>[...Array(n)].map(()=>Math.random()<.58?1:0));if(eindeutig(g))return g}}
function neu(level){
  const b=window.BILDER[level-1];
  if(b)return{name:b[0],bild:zeilen(b.slice(1))};
  return{name:'',bild:zufall(10)};
}
window.BildRegeln={neu,hinweise,spalten,zeilen,eindeutig};
})();
