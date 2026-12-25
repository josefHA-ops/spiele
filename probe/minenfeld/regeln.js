/* Minenfeld: Feldgröße je Level, Minen erst nach dem ersten Tipp verteilen (der ist immer frei).
   Jedes Feld ist ohne Raten lösbar (Josef 23.12.): es wird so lange neu gewürfelt, bis das Nachdenken in loesbar() reicht. */
(()=>{
/* Langsam steigend (Josef 23.12.): je Level etwas mehr Minen (m) und mehr Stellen, an denen man zwei Zahlen zusammen denken muss (k).
   Breiter als 8 Felder geht auf dem Handy nicht. Ab Level 12 bleibt es gleich. */
const STUFEN=[[8,0],[9,1],[11,1],[12,2],[14,2],[15,2],[16,3],[17,3],[18,3],[18,4],[19,4],[19,5]];
const groesse=l=>{const [m,k]=STUFEN[Math.min(l,STUFEN.length)-1];return{w:l<3?7:8,h:l<3?8:l<5?9:10,m,k}};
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
  let hart=0;   // Ergebnis: -1 = nur mit Raten, sonst Zahl der Durchgänge, in denen eine Zahl allein nicht gereicht hat
  const f={w,h,m,mine,offen:Array(w*h).fill(0),flagge:Array(w*h).fill(0)},weg=new Set();   // weg = sicher erkannte Minen
  auf(f,start);
  while(!fertig(f)){
    const C=[{s:f.offen.map((o,i)=>o||weg.has(i)?-1:i).filter(i=>i>=0),n:m-weg.size}];
    f.offen.forEach((o,i)=>{if(!o)return;const nb=nachbarn(i,w,h),s=nb.filter(k=>!f.offen[k]&&!weg.has(k));
      if(s.length)C.push({s,n:zahl(f,i)-nb.filter(k=>weg.has(k)).length})});
    let weiter=false;
    const nimm=(s,n)=>{if(n!==0&&n!==s.length)return;for(const k of s){if(n){if(!weg.has(k)){weg.add(k);weiter=true}}else if(!f.offen[k]){auf(f,k);weiter=true}}};
    C.forEach(c=>nimm(c.s,c.n));
    if(!weiter)hart++;
    /* erst wenn das nicht reicht: steckt ein Hinweis A ganz in B, gilt für den Rest B−A die Differenz (auch mehrfach) */
    const da=new Set(C.map(c=>c.s.join()));
    for(let a=1;!weiter&&a<C.length&&C.length<400;a++)for(const B of C.slice()){const A=C[a];
      if(A.s.length>=B.s.length||!A.s.every(x=>B.s.includes(x)))continue;
      const s=B.s.filter(x=>!A.s.includes(x)),k=s.join();if(da.has(k))continue;da.add(k);C.push({s,n:B.n-A.n});nimm(s,B.n-A.n)}
    if(!weiter)return -1;
  }
  return hart;
}
/* würfelt, bis das Feld ohne Raten lösbar und schwer genug ist; notfalls (nach 0,3 s bzw. 600 Versuchen) das schwerste lösbare – der erste Tipp soll zügig reagieren (Josef 23.12.) */
function legen(f,start){
  let best=null,bk=-1;const k=f.k||0,bis=Date.now()+300;
  for(let v=0;!best&&v<3000||v<600&&Date.now()<bis;v++){
    wuerfeln(f,start);const x=loesbar(f.mine,f.w,f.h,f.m,start);
    if(x>bk){bk=x;best=f.mine;if(x>=k)break}
  }
  if(best)f.mine=best;
}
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
