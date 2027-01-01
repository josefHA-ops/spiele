/* Kugelknall: die Feuerkugel sichtbar machen (Josef 1.1.2027: man muss sehen, was passiert).
   Beim Verdienen fliegen die drei Flammen in die Kanone, geladen lodert die Kugel, die Ziellinie geht durch die
   Kugeln und markiert, was verbrennt, im Flug zieht sie eine Feuerspur. */
(G=>{
const K=G.Knall,R=K.R,B=K.SPALTEN*2*R,BRENNT=7,LADEN=.9;   // höchstens BRENNT Kugeln; LADEN = Dauer der Lade-Animation
/* Weg ab (x,y) in Richtung w, ohne etwas zu ändern → {pts, treffer:[[r,s]]} */
function weg(g,x,y,w,decke){
  const pts=[],da=new Map();let dx=Math.cos(w)*6,dy=Math.sin(w)*6;
  for(let i=0;i<300&&da.size<BRENNT&&y>R+decke*K.HOCH;i++){
    x+=dx;y+=dy;if(x<R){x=2*R-x;dx=-dx}if(x>B-R){x=2*(B-R)-x;dx=-dx}
    for(const [r,s] of K.beruehrt(g,x,y,decke))if(da.size<BRENNT)da.set(r+','+s,[r,s]);
    if(i%3===2)pts.push([x,y])}
  return{pts,treffer:[...da.values()]};
}
function flamme(cx,x,y,g){cx.font=`${g}px system-ui`;cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle='#000';cx.fillText('🔥',x,y)}
function glut(cx,x,y,r,t){   // Leuchten rund um die Kugel
  const a=r*(1.9+Math.sin(t*12)*.18),v=cx.createRadialGradient(x,y,r*.6,x,y,a);
  v.addColorStop(0,'#ffd23fee');v.addColorStop(.55,'#ff7a1a99');v.addColorStop(1,'#ff3b0000');
  cx.fillStyle=v;cx.beginPath();cx.arc(x,y,a,0,7);cx.fill();
}
const lodern=(cx,x,y,r,t)=>{for(let i=0;i<3;i++)flamme(cx,x+(i-1)*r*.75,y-r*(1.05+.25*Math.abs(Math.sin(t*9+i*2)))+(i===1?-4:3),r*.85)};
/* Ziellinie: orange durch alles durch, was verbrennen würde, bekommt eine Flamme */
function ziel(cx,g,k,w,decke,t){
  const {pts,treffer}=weg(g,k.x,k.y,w,decke);
  for(const [x,y] of pts){cx.fillStyle='#ff9d1f';cx.beginPath();cx.arc(x,y,4,0,7);cx.fill();cx.strokeStyle='#000000a0';cx.lineWidth=1;cx.stroke()}
  for(const [r,s] of treffer){const o=K.ort(r,s,decke);cx.strokeStyle='#ffb21f';cx.lineWidth=3;cx.beginPath();cx.arc(o.x,o.y,R,0,7);cx.stroke();
    flamme(cx,o.x,o.y,R*(1+Math.sin(t*10+s)*.12))}
}
/* Lade-Animation: die drei Flammen (Startplätze von) fliegen in die Kanone k, dann ein Feuerring. p = Sekunden seit dem Verdienen */
function laden(cx,von,k,p){
  const a=Math.min(1,p/.55);
  if(a<1)von.forEach(([x,y])=>flamme(cx,x+(k.x-x)*a*a,y+(k.y-y)*a*a-Math.sin(a*Math.PI)*45,16+a*14));
  else{const b=(p-.55)/(LADEN-.55);cx.globalAlpha=Math.max(0,1-b);cx.strokeStyle='#ff8c1a';cx.lineWidth=7;cx.beginPath();cx.arc(k.x,k.y,R+b*70,0,7);cx.stroke();
    for(let i=0;i<8;i++){const w=i*Math.PI/4;flamme(cx,k.x+Math.cos(w)*(R+b*60),k.y+Math.sin(w)*(R+b*60),18)}cx.globalAlpha=1}
}
/* Eine verbrennende Kugel: wird kleiner, die Flamme steigt auf. t = Sekunden, male(x,y,r) zeichnet die Kugel */
function verbrennt(cx,p,male){
  const a=Math.min(1,p.t/.6);
  if(a<.6){glut(cx,p.x,p.y,R*(1-a),p.t);male(p.x,p.y,R*(1-a*1.4))}
  cx.globalAlpha=1-a*a;flamme(cx,p.x,p.y-a*34,R*(1.5-a*.5));cx.globalAlpha=1;
}
G.KnallFeuer={BRENNT,LADEN,weg,glut,lodern,ziel,laden,verbrennt};
})(typeof window!=='undefined'?window:globalThis);
