/* Umriss für die Hauptfigur (Josef 23.12.2026: „man sieht die Figur fast nicht“): wie ein Aufkleber außen hell,
   innen dunkel – so hebt sie sich in jedem Thema vom Hintergrund ab.
   Umriss.mal(cx,x,y,malen) → malen(g) zeichnet die Figur um 0/0, sie erscheint mit Rand bei x/y.
   Umriss.teller(cx,x,y,r,art) → heller Teller unter Sachen zum Einsammeln (art 'bonus' = gold, 'schlecht' = rot).
   Umriss.band(cx,punkte,c) → Rand um eine lange Figur aus Feldern (Wurm); punkte = Feldmitten, Kopf zuerst. */
(()=>{
const R=64,neu=()=>document.createElement('canvas'),figur=neu(),dunkel=neu(),hell=neu();
function mal(cx,x,y,malen){
  const m=cx.getTransform(),s=Math.hypot(m.a,m.b)||1,px=Math.ceil(2*R*s);
  for(const c of [figur,dunkel,hell])if(c.width!==px){c.width=c.height=px}
  const g=figur.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,px,px);g.setTransform(s,0,0,s,px/2,px/2);g.save();malen(g);g.restore();
  for(const [c,farbe] of [[dunkel,'#14141c'],[hell,'#fff']]){const h=c.getContext('2d');h.globalCompositeOperation='source-over';h.clearRect(0,0,px,px);
    h.drawImage(figur,0,0);h.globalCompositeOperation='source-in';h.fillStyle=farbe;h.fillRect(0,0,px,px)}
  for(const [c,weit] of [[hell,3.2],[dunkel,1.7]])for(let i=0;i<12;i++){const a=i*Math.PI/6;cx.drawImage(c,x-R+Math.cos(a)*weit,y-R+Math.sin(a)*weit,2*R,2*R)}
  cx.drawImage(figur,x-R,y-R,2*R,2*R);
}
const TELLER={gut:['#fff8e1','#14141c'],bonus:['#ffd54a','#14141c'],schlecht:['#ff6b57','#14141c']};
function teller(cx,x,y,r,art){
  const [innen,rand]=TELLER[art||'gut'];cx.save();cx.beginPath();cx.arc(x,y,r,0,7);cx.fillStyle=innen;cx.fill();
  cx.lineWidth=2;cx.strokeStyle=rand;cx.stroke();cx.restore();
}
function band(cx,punkte,c){
  cx.save();cx.lineCap='round';cx.lineJoin='round';
  for(const [breit,farbe] of [[1.3,'#fff'],[1.1,'#14141c']]){cx.strokeStyle=cx.fillStyle=farbe;cx.lineWidth=c*breit;cx.beginPath();
    punkte.forEach(([x,y],i)=>{const v=punkte[i-1];   // über den Rand gesprungen → neu ansetzen
      if(!v||Math.abs(v[0]-x)+Math.abs(v[1]-y)>c*1.5){cx.moveTo(x,y);cx.lineTo(x+.01,y)}else cx.lineTo(x,y)});
    cx.stroke();const [hx,hy]=punkte[0];cx.beginPath();cx.arc(hx,hy,c*breit*.56,0,7);cx.fill()}
  cx.restore();
}
window.Umriss={mal,teller,band};
})();
