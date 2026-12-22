/* Minenfeld: Feldgröße je Level, Minen erst nach dem ersten Tipp verteilen (der ist immer frei). */
(()=>{
const groesse=l=>({w:l<3?7:8,h:l<3?8:l<5?9:10,m:Math.min(18,6+l*2-(l>3?1:0))});
const nachbarn=(i,w,h)=>{const r=i/w|0,c=i%w,a=[];for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++)if((x||y)&&r+y>=0&&r+y<h&&c+x>=0&&c+x<w)a.push((r+y)*w+c+x);return a};
function legen(f,start){
  const frei=new Set([start,...nachbarn(start,f.w,f.h)]),ort=[...Array(f.w*f.h).keys()].filter(i=>!frei.has(i));
  f.mine=Array(f.w*f.h).fill(0);
  for(let k=0;k<f.m&&ort.length;k++)f.mine[ort.splice(Math.random()*ort.length|0,1)[0]]=1;
}
const zahl=(f,i)=>nachbarn(i,f.w,f.h).filter(k=>f.mine[k]).length;
/* deckt i auf (und bei 0 die ganze leere Fläche); Ergebnis: Zahl neu offener Felder, -1 = Mine */
function auf(f,i){
  if(f.offen[i]||f.flagge[i])return 0;
  if(!f.mine)legen(f,i);
  if(f.mine[i])return -1;
  let n=0;const s=[i];
  while(s.length){const k=s.pop();if(f.offen[k]||f.mine[k])continue;f.offen[k]=1;f.flagge[k]=0;n++;if(!zahl(f,k))s.push(...nachbarn(k,f.w,f.h))}
  return n;
}
const neu=l=>{const g=groesse(l);return{...g,mine:null,offen:Array(g.w*g.h).fill(0),flagge:Array(g.w*g.h).fill(0)}};
const fertig=f=>!!f.mine&&f.offen.filter(x=>x).length===f.w*f.h-f.mine.filter(x=>x).length;
window.MinenRegeln={neu,auf,zahl,fertig,nachbarn};
})();
