/* Kugelknall: Feld und Regeln, ohne Zeichnen (auch ohne Bildschirm testbar).
   Feld = Reihen zu 10 bzw. 9 Kugeln (versetzt). Eine Kugel ist null, eine Farbnummer 0–5, Farbe+10 (Blitz:
   räumt die Reihe), Farbe+20 (Bombe: räumt rundherum) oder FIGUR (wird frei, wenn daneben etwas platzt oder sie fällt). decke = um so viele Reihen ist die Decke runtergerutscht. */
(G=>{
const R=18,HOCH=R*Math.sqrt(3),SPALTEN=10,FIGUR=30;
const L=G.KnallLevel;   // kugelknall/level.js
const farbe=f=>f==null||f<0||f===FIGUR?-1:f%10;
const breit=r=>r%2?SPALTEN-1:SPALTEN;
const ort=(r,s,decke)=>({x:R+s*2*R+(r%2?R:0),y:R+(r+decke)*HOCH});
const nachbarn=(r,s)=>{const v=r%2?0:-1;
  return[[r,s-1],[r,s+1],[r-1,s+v],[r-1,s+v+1],[r+1,s+v],[r+1,s+v+1]].filter(([a,b])=>a>=0&&b>=0&&b<breit(a))};
function zufall(saat){let a=saat*2654435761>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=Math.imul(a^a>>>15,1|a);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}}
/* Schwerer durch mehr Farben, dickere Muster, weniger Kugeln und eine Decke, die schneller rutscht (Josef 1.1.2027) */
const LEHRE=G.KnallLehre,lehre=n=>LEHRE[n-1];   // kugelknall/lehre.js: Level 1–10 zum Üben, ohne rutschende Decke
const stufe=n=>lehre(n)?{farben:3,bis:99}:{farben:Math.min(6,4+Math.floor((n-11)/6)),bis:Math.max(5,8-Math.floor((n-1)/7))};
const vorrat=n=>lehre(n)?30:L.KUGELN[L.nr(n)-1];
/* Hohe Level (Josef 1.1.2027): man sieht die unteren SICHT Reihen, von oben rutscht der Rest nach */
const SICHT=9;
const versatz=(g,decke)=>decke-Math.max(0,g.length-SICHT);
const voll=anzahl=>Array.from({length:anzahl},(_,i)=>'#'.repeat(i%2?10:9));   // gemischte Reihen, beginnt mit 9
const zusatz=n=>n<=10?0:Math.min(12,6+2*Math.floor((n-11)/8));
function muster(n){
  const u=lehre(n);if(u)return u.muster||[u.oben,...voll(u.voll),...u.unten];
  const m=L.muster(L.nr(n));return[m[0],...voll(zusatz(n)),...m.slice(1)];
}
function feld(n){
  const u=lehre(n);if(!u)n=L.nr(n);
  const {farben}=stufe(n),z=zufall(n+(u?0:(L.SAAT[n-1]||0)*100)),g=[],frei=[];
  const los=[...Array(farben).keys()];if(!u)for(let i=farben-1;i>0;i--){const j=z()*(i+1)|0;[los[i],los[j]]=[los[j],los[i]]}
  muster(n).forEach((zeile,r)=>{g.push([]);[...zeile].forEach((c,s)=>{
    if(c==='.')return g[r].push(null);if(c==='T')return g[r].push(FIGUR);
    if('XYZ'.includes(c))return g[r].push(10+'XYZ'.indexOf(c));if('ABC'.includes(c))return g[r].push(20+'ABC'.indexOf(c));
    if(c!=='#')return g[r].push(los['abc'.indexOf(c)%farben]);
    const da=nachbarn(r,s).map(([a,b])=>g[a]&&g[a][b]).filter(f=>farbe(f)>=0);
    /* kleine Gruppen, sonst räumt ein einziger Schuss das halbe Feld */
    let f=da.length&&z()<.35?farbe(da[z()*da.length|0]):z()*farben|0;
    for(let i=0;i<farben;i++){g[r][s]=f;if(gruppe(g,r,s,f).length<=3)break;f=(f+1)%farben}
    g[r][s]=f;if(r>1)frei.push([r,s]);   // ganz oben nicht, sonst fiele mit einem Blitz alles
  })});
  /* Kugeln mit Wirkung in den späteren Leveln: ab und zu, nur bei der Kettenreaktion viele */
  for(let i=u?0:L.art(n)==='kette'?12:2+(z()<.5);i>0&&frei.length;i--){
    const [r,s]=frei.splice(z()*frei.length|0,1)[0];g[r][s]+=z()<.5?10:20}
  return g;
}
/* Farben, mit denen man jetzt etwas platzen lassen kann */
function passend(g,decke){
  const plaetze=new Map(),da=[];
  for(let w=-3;w<-.14;w+=.045){const e=bahn(g,SPALTEN*R,450,w,decke),p=platz(g,e.x,e.y,decke);if(p)plaetze.set(p.join(),p)}
  for(const f of farbenDa(g))for(const [r,s] of plaetze.values()){
    const neu=!g[r];if(neu)g[r]=Array(breit(r)).fill(null);
    g[r][s]=f;const n=gruppe(g,r,s,f).length;g[r][s]=null;if(neu)g.length=r;
    if(n>=3){da.push(f);break}}
  return da;
}
/* Nächste Kugel (Josef 1.1.2027: nicht ewig auf die richtige Farbe warten): passt die in der Kanone (andere) nicht,
   passt die neue sicher, sonst passt sie meistens */
function zieh(g,decke,andere,zufall=Math.random){
  const alle=farbenDa(g);if(!alle.length)return 0;
  const gut=passend(g,decke),l=gut.length&&(!gut.includes(andere)||zufall()<.75)?gut:alle;
  return l[zufall()*l.length|0];
}
const figuren=g=>g.flat().filter(f=>f===FIGUR).length;
const wert=(g,r,s)=>g[r]?g[r][s]??null:null;
function gruppe(g,r,s,ziel){   // zusammenhängende Kugeln gleicher Farbe ab (r,s)
  const da=new Set([r+','+s]),offen=[[r,s]];
  while(offen.length){const [a,b]=offen.pop();for(const [c,d] of nachbarn(a,b))if(!da.has(c+','+d)&&farbe(wert(g,c,d))===ziel){da.add(c+','+d);offen.push([c,d])}}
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
/* Alles in weg abräumen: Blitze und Bomben darunter lösen weitere aus, Figuren daneben werden frei, Loses fällt.
   → {geplatzt:[[r,s,kugel]], gefallen:[…], wirkung:[[r,s,'blitz'|'bombe']]} */
function raeumen(g,weg){
  const geplatzt=[],wirkung=[],offen=[...weg];
  while(offen.length){const [a,b]=offen.pop(),f=wert(g,a,b);if(f==null)continue;
    geplatzt.push([a,b,f]);g[a][b]=null;if(f===FIGUR)continue;
    for(const [c,d] of nachbarn(a,b))if(wert(g,c,d)===FIGUR)offen.push([c,d]);
    if(f>=20){wirkung.push([a,b,'bombe']);offen.push(...rundherum(g,a,b,3.8))}
    else if(f>=10){wirkung.push([a,b,'blitz']);g[a].forEach((_,d)=>offen.push([a,d]))}
  }
  const gefallen=geplatzt.length?haengend(g).map(([a,b])=>{const f=g[a][b];g[a][b]=null;return[a,b,f]}):[];
  while(g.length&&g[g.length-1].every(f=>f==null))g.pop();
  return{geplatzt,gefallen,wirkung};
}
function rundherum(g,r,s,weit){const m=ort(r,s,0),da=[];
  g.forEach((z,a)=>z.forEach((f,b)=>{const p=ort(a,b,0);if(f!=null&&Math.hypot(p.x-m.x,p.y-m.y)<R*weit)da.push([a,b])}));return da}
/* Kugel art (Farbnummer, 'bombe' oder 'bunt') bei [r,s] ablegen */
function legen(g,r,s,art){
  while(g.length<=r)g.push(Array(breit(g.length)).fill(null));
  let weg=[];
  if(art==='bombe'){g[r][s]=-1;weg=rundherum(g,r,s,4.2)}
  else if(art==='bunt'){g[r][s]=-1;
    const farben=[...new Set(nachbarn(r,s).map(([a,b])=>farbe(wert(g,a,b))).filter(f=>f>=0))];
    for(const f of farben){const gr=gruppe(g,r,s,f);if(gr.length>=3)weg.push(...gr.slice(1))}
    if(weg.length)weg.push([r,s]);else g[r][s]=farben[0]??0}
  else{g[r][s]=art;const gr=gruppe(g,r,s,art);if(gr.length>=3)weg=gr}
  return raeumen(g,weg);
}
/* Feuerkugel an der Stelle (x,y): Kugeln, die sie gerade berührt */
const beruehrt=(g,x,y,decke)=>{const da=[];
  g.forEach((z,r)=>z.forEach((f,s)=>{if(f==null)return;const o=ort(r,s,decke);if((o.x-x)**2+(o.y-y)**2<(R*1.5)**2)da.push([r,s])}));return da};
/* Flugbahn ab (x,y) in Richtung w, Wände werfen zurück → {pts: Zwischenpunkte, x, y: erster Treffer} */
const TREFF=1.5;   // kleiner als zwei Kugeln breit: so passt ein Schuss durch enge Lücken (Josef 1.1.2027)
const trifft=(g,x,y,decke)=>y<=R+decke*HOCH||g.some((zeile,r)=>Math.abs(ort(r,0,decke).y-y)<2*R&&zeile.some((f,s)=>{
  if(f==null)return false;const o=ort(r,s,decke);return(o.x-x)**2+(o.y-y)**2<(R*TREFF)**2}));
function bahn(g,x,y,w,decke){
  const B=SPALTEN*2*R,pts=[];let dx=Math.cos(w)*6,dy=Math.sin(w)*6;
  for(let i=0;i<300;i++){x+=dx;y+=dy;if(x<R){x=2*R-x;dx=-dx}if(x>B-R){x=2*(B-R)-x;dx=-dx}
    if(trifft(g,x,y,decke))break;if(i%3===2)pts.push([x,y])}
  return{pts,x,y};
}
const farbenDa=g=>[...new Set(g.flat().map(farbe).filter(f=>f>=0))];
G.Knall={SICHT,versatz,muster,passend,zieh,FIGUR,farbe,figuren,raeumen,beruehrt,R,HOCH,SPALTEN,breit,ort,nachbarn,stufe,feld,gruppe,haengend,platz,legen,farbenDa,zufall,trifft,bahn,vorrat};
})(typeof window!=='undefined'?window:globalThis);
