/* Zahlenschieben: 4 × 4, gleiche Zahlen verschmelzen. */
(()=>{
/* Reihen in Schieberichtung: 0 links, 1 rechts, 2 hoch, 3 runter */
const reihen=d=>[0,1,2,3].map(a=>[0,1,2,3].map(b=>{const x=d%2?3-b:b;return d<2?a*4+x:x*4+a}));
function schieb(f,d){
  const n=f.slice();let punkte=0,neu=[],bewegt=false;
  for(const r of reihen(d)){
    const w=r.map(i=>f[i]).filter(x=>x),aus=[];
    for(let i=0;i<w.length;i++){if(w[i]===w[i+1]){aus.push(w[i]*2);punkte+=w[i]*2;neu.push(r[aus.length-1]);i++}else aus.push(w[i])}
    r.forEach((i,k)=>{const v=aus[k]||0;if(n[i]!==v){n[i]=v;bewegt=true}});
  }
  return{feld:n,punkte,neu,bewegt};
}
function setz(f){const frei=f.map((x,i)=>x?-1:i).filter(i=>i>=0);if(!frei.length)return -1;const i=frei[Math.random()*frei.length|0];f[i]=Math.random()<.9?2:4;return i}
const tot=f=>[0,1,2,3].every(d=>!schieb(f,d).bewegt);
const neu=()=>{const f=Array(16).fill(0);setz(f);setz(f);return f};
/* Level steigt mit der größten Zahl: 64 → 2, 128 → 3, 256 → 4 … */
const level=f=>Math.max(1,Math.log2(Math.max(...f,32))-4);
window.SchiebRegeln={schieb,setz,tot,neu,level};
})();
