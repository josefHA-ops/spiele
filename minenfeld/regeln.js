/* Minenfeld: Feldgröße je Level, Minen erst nach dem ersten Tipp verteilen (der ist immer frei).
   Jedes Feld ist ohne Raten lösbar (Josef 23.12.): es wird so lange neu gewürfelt, bis das Nachdenken in loesbar() reicht. */
(()=>{
const groesse=l=>({w:l<3?7:8,h:l<3?8:l<5?9:10,m:Math.min(18,6+l*2-(l>3?1:0))});
const nachbarn=(i,w,h)=>{const r=i/w|0,c=i%w,a=[];for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++)if((x||y)&&r+y>=0&&r+y<h&&c+x>=0&&c+x<w)a.push((r+y)*w+c+x);return a};
function wuerfeln(f,start){
  const frei=new Set([start,...nachbarn(start,f.w,f.h)]),ort=[...Array(f.w*f.h).keys()].filter(i=>!frei.has(i));
  f.mine=Array(f.w*f.h).fill(0);
  for(let k=0;k<f.m&&ort.length;k++)f.mine[ort.splice(Math.random()*ort.length|0,1)[0]]=1;
}
const zahl=(f,i)=>nachbarn(i,f.w,f.h).filter(k=>f.mine[k]).length;
/* Spielt das Feld vom ersten Tipp aus nur mit sicheren Schlüssen durch (ohne in f.mine zu spicken, außer beim Aufdecken).
   Jeder Hinweis = „unter diesen Feldern s liegen n Minen“: aus jeder offenen Zahl und aus der Gesamtzahl der Minen. */
function loesbar(mine,w,h,m,start){
  const f={w,h,m,mine,offen:Array(w*h).fill(0),flagge:Array(w*h).fill(0)},weg=new Set();   // weg = sicher erkannte Minen
  auf(f,start);
  while(!fertig(f)){
    const C=[{s:f.offen.map((o,i)=>o||weg.has(i)?-1:i).filter(i=>i>=0),n:m-weg.size}];
    f.offen.forEach((o,i)=>{if(!o)return;const nb=nachbarn(i,w,h),s=nb.filter(k=>!f.offen[k]&&!weg.has(k));
      if(s.length)C.push({s,n:zahl(f,i)-nb.filter(k=>weg.has(k)).length})});
    let weiter=false;
    const nimm=(s,n)=>{if(n!==0&&n!==s.length)return;for(const k of s){if(n){if(!weg.has(k)){weg.add(k);weiter=true}}else if(!f.offen[k]){auf(f,k);weiter=true}}};
    C.forEach(c=>nimm(c.s,c.n));
    /* erst wenn das nicht reicht: steckt ein Hinweis A ganz in B, gilt für den Rest B−A die Differenz (auch mehrfach) */
    const da=new Set(C.map(c=>c.s.join()));
    for(let a=1;!weiter&&a<C.length&&C.length<400;a++)for(const B of C.slice()){const A=C[a];
      if(A.s.length>=B.s.length||!A.s.every(x=>B.s.includes(x)))continue;
      const s=B.s.filter(x=>!A.s.includes(x)),k=s.join();if(da.has(k))continue;da.add(k);C.push({s,n:B.n-A.n});nimm(s,B.n-A.n)}
    if(!weiter)return false;
  }
  return true;
}
function legen(f,start){for(let v=0;v<500;v++){wuerfeln(f,start);if(loesbar(f.mine,f.w,f.h,f.m,start))return}}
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
window.MinenRegeln={neu,auf,zahl,fertig,nachbarn,loesbar};
})();
