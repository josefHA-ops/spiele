/* Kugelknall: Feld und Regeln, ohne Zeichnen (auch ohne Bildschirm testbar).
   Feld = Reihen zu 10 bzw. 9 Kugeln (versetzt). Eine Kugel ist eine Farbnummer oder null. decke = um so viele Reihen ist die Decke runtergerutscht. */
(G=>{
const R=18,HOCH=R*Math.sqrt(3),SPALTEN=10;
const breit=r=>r%2?SPALTEN-1:SPALTEN;
const ort=(r,s,decke)=>({x:R+s*2*R+(r%2?R:0),y:R+(r+decke)*HOCH});
const nachbarn=(r,s)=>{const v=r%2?0:-1;
  return[[r,s-1],[r,s+1],[r-1,s+v],[r-1,s+v+1],[r+1,s+v],[r+1,s+v+1]].filter(([a,b])=>a>=0&&b>=0&&b<breit(a))};
function zufall(saat){let a=saat*2654435761>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=Math.imul(a^a>>>15,1|a);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}}
/* Schwerer durch mehr Farben, mehr Reihen und eine Decke, die schneller rutscht (Josef 1.1.2027) */
const stufe=n=>({farben:Math.min(6,3+Math.floor((n-1)/3)),reihen:Math.min(9,4+Math.floor((n-1)/2)),bis:Math.max(4,8-Math.floor((n-1)/4))});
const vorrat=(g,n)=>Math.round(g.flat().filter(f=>f!=null).length*Math.max(.46,.58-n*.01))+2;   // nachgerechnet mit einem Computer-Spieler
function feld(n){
  const {farben,reihen}=stufe(n),z=zufall(n),g=[];
  for(let r=0;r<reihen;r++){g.push([]);for(let s=0;s<breit(r);s++){
    const da=nachbarn(r,s).map(([a,b])=>g[a]&&g[a][b]).filter(f=>f!=null);
    g[r].push(da.length&&z()<.5?da[z()*da.length|0]:z()*farben|0);
  }}
  return g;
}
const wert=(g,r,s)=>g[r]?g[r][s]??null:null;
function gruppe(g,r,s,farbe){   // zusammenhängende Kugeln gleicher Farbe ab (r,s)
  const da=new Set([r+','+s]),offen=[[r,s]];
  while(offen.length){const [a,b]=offen.pop();for(const [c,d] of nachbarn(a,b))if(!da.has(c+','+d)&&wert(g,c,d)===farbe){da.add(c+','+d);offen.push([c,d])}}
  return[...da].map(k=>k.split(',').map(Number));
}
function haengend(g){   // alles, was nicht mehr an der Decke hängt
  const da=new Set(),offen=[];(g[0]||[]).forEach((f,s)=>{if(f!=null){da.add('0,'+s);offen.push([0,s])}});
  while(offen.length){const [a,b]=offen.pop();for(const [c,d] of nachbarn(a,b))if(!da.has(c+','+d)&&wert(g,c,d)!=null){da.add(c+','+d);offen.push([c,d])}}
  const ab=[];g.forEach((z,r)=>z.forEach((f,s)=>{if(f!=null&&!da.has(r+','+s))ab.push([r,s])}));
  return ab;
}
/* Freier Platz, der der Stelle (x,y) am nächsten ist und an der Decke oder an einer Kugel hängt */
function platz(g,x,y,decke){
  let best=null,d=1e9;
  for(let r=0;r<=g.length;r++)for(let s=0;s<breit(r);s++){
    if(wert(g,r,s)!=null||r&&!nachbarn(r,s).some(([a,b])=>wert(g,a,b)!=null))continue;
    const p=ort(r,s,decke),e=(p.x-x)**2+(p.y-y)**2;if(e<d){d=e;best=[r,s]}
  }
  return best;
}
/* Kugel art (Farbnummer, 'bombe' oder 'bunt') bei [r,s] ablegen → {geplatzt:[[r,s,farbe]], gefallen:[…]} */
function legen(g,r,s,art){
  while(g.length<=r)g.push(Array(breit(g.length)).fill(null));
  let weg=[];
  if(art==='bombe'){const m=ort(r,s,0);g[r][s]=-1;
    g.forEach((z,a)=>z.forEach((f,b)=>{const p=ort(a,b,0);if(f!=null&&Math.hypot(p.x-m.x,p.y-m.y)<R*4.2)weg.push([a,b])}))}
  else if(art==='bunt'){g[r][s]=-1;
    const farben=[...new Set(nachbarn(r,s).map(([a,b])=>wert(g,a,b)).filter(f=>f!=null&&f>=0))];
    for(const f of farben){const gr=gruppe(g,r,s,f);if(gr.length>=3)weg.push(...gr.slice(1))}
    if(weg.length)weg.push([r,s]);else g[r][s]=farben[0]??0}
  else{g[r][s]=art;const gr=gruppe(g,r,s,art);if(gr.length>=3)weg=gr}
  const geplatzt=[];
  for(const [a,b] of weg)if(g[a][b]!=null){geplatzt.push([a,b,g[a][b]]);g[a][b]=null}
  const gefallen=geplatzt.length?haengend(g).map(([a,b])=>{const f=g[a][b];g[a][b]=null;return[a,b,f]}):[];
  while(g.length&&g[g.length-1].every(f=>f==null))g.pop();
  return{geplatzt,gefallen};
}
/* Flugbahn ab (x,y) in Richtung w, Wände werfen zurück → {pts: Zwischenpunkte, x, y: erster Treffer} */
const trifft=(g,x,y,decke)=>y<=R+decke*HOCH||g.some((zeile,r)=>Math.abs(ort(r,0,decke).y-y)<2*R&&zeile.some((f,s)=>{
  if(f==null)return false;const o=ort(r,s,decke);return(o.x-x)**2+(o.y-y)**2<(R*1.7)**2}));
function bahn(g,x,y,w,decke){
  const B=SPALTEN*2*R,pts=[];let dx=Math.cos(w)*6,dy=Math.sin(w)*6;
  for(let i=0;i<300;i++){x+=dx;y+=dy;if(x<R){x=2*R-x;dx=-dx}if(x>B-R){x=2*(B-R)-x;dx=-dx}
    if(trifft(g,x,y,decke))break;if(i%3===2)pts.push([x,y])}
  return{pts,x,y};
}
const farbenDa=g=>[...new Set(g.flat().filter(f=>f!=null))];
G.Knall={R,HOCH,SPALTEN,breit,ort,nachbarn,stufe,feld,gruppe,haengend,platz,legen,farbenDa,zufall,trifft,bahn,vorrat};
})(typeof window!=='undefined'?window:globalThis);
