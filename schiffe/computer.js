// Schiffe – Computergegner (wohin schießen)
(function (SV) {
  const { sunk } = SV;
function cpuPick(pl){
  const unk=i=>!pl.shots[i];
  const hits=[];for(let i=0;i<100;i++)if(pl.shots[i]===2&&!sunk(pl,pl.at[i]))hits.push(i);
  if(hits.length){
    let cand=[];
    if(hits.length>1){
      const sameRow=Math.floor(hits[0]/10)===Math.floor(hits[1]/10);
      const s=hits.slice().sort((a,b)=>a-b),a=s[0],b=s[s.length-1];
      if(sameRow){if(a%10>0)cand.push(a-1);if(b%10<9)cand.push(b+1)}else{if(a>=10)cand.push(a-10);if(b<90)cand.push(b+10)}
      cand=cand.filter(unk);}
    if(!cand.length)for(const h of hits){const r=h/10|0,c=h%10;[[r-1,c],[r+1,c],[r,c-1],[r,c+1]].forEach(([rr,cc])=>{if(rr>=0&&rr<10&&cc>=0&&cc<10&&unk(rr*10+cc))cand.push(rr*10+cc)})}
    if(cand.length)return cand[Math.random()*cand.length|0];
  }
  let c=[];for(let i=0;i<100;i++)if(unk(i)&&((i/10|0)+i%10)%2===0)c.push(i);
  if(!c.length)for(let i=0;i<100;i++)if(unk(i))c.push(i);
  return c[Math.random()*c.length|0];
}
  Object.assign(SV, { cpuPick });
})(window.SV = window.SV || {});
