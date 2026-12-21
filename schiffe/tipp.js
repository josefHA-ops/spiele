// Schiffe – Lernhilfe (wohin schießen)
(function (SV) {
  const { coord, sunk } = SV;
function tipp(i){
  if(SV.G.phase!=='play'||!SV.G.map||SV.G.map[SV.G.cur]!==i||SV.G.busy||SV.G.waiting)return null;
  const pl=SV.G.P&&SV.G.P[1-SV.G.cur];if(!pl)return null;
  const unk=j=>!pl.shots[j],offen=[];
  for(let j=0;j<100;j++)if(pl.shots[j]===2&&!(pl.at&&pl.at[j]>=0&&sunk(pl,pl.at[j])))offen.push(j);
  const orth=j=>{const r=j/10|0,c=j%10;return[[r-1,c],[r+1,c],[r,c-1],[r,c+1]].filter(([a,b])=>a>=0&&a<10&&b>=0&&b<10).map(([a,b])=>a*10+b)};
  for(const h of offen){   // zwei Treffer nebeneinander: in der Linie weiter
    for(const d of [1,10]){if(!offen.includes(h+d)||(d===1&&h%10===9))continue;
      let a=h,b=h+d;while(offen.includes(a-d)&&!(d===1&&a%10===0))a-=d;while(offen.includes(b+d)&&!(d===1&&b%10===9))b+=d;
      const z=[];if(d===1){if(a%10>0)z.push(a-1);if(b%10<9)z.push(b+1)}else{if(a>=10)z.push(a-10);if(b<90)z.push(b+10)}
      const f=z.filter(unk);if(f.length)return{t:`Schieß auf ${f.map(coord).join(' oder ')}!`,w:'Zwei Treffer nebeneinander zeigen die Richtung des Schiffs – probier die beiden Enden der Linie.'}}}
  for(const h of offen){const f=orth(h).filter(unk);if(f.length)return{t:`Treffer auf ${coord(h)}: probier ${f.map(coord).join(', ')}.`,w:'Schiffe liegen immer waagerecht oder senkrecht – eines der direkten Nachbarfelder gehört dazu.'}}
  const c=[];for(let j=0;j<100;j++)if(unk(j)&&((j/10|0)+j%10)%2===0)c.push(j);
  const mitte=c.sort((x,y)=>Math.abs(4.5-(x/10|0))+Math.abs(4.5-x%10)-(Math.abs(4.5-(y/10|0))+Math.abs(4.5-y%10)))[0];
  if(mitte!=null)return{t:`Such im Schachbrett-Muster, z. B. ${coord(mitte)}.`,w:'Jedes Schiff ist mindestens 2 Felder lang. Wer jedes zweite Feld beschießt, findet alle Schiffe mit halb so vielen Schüssen.'};
  return null;
}
  Object.assign(SV, { tipp });
})(window.SV = window.SV || {});
