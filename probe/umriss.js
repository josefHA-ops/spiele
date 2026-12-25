/* Umriss für die Hauptfigur (Josef 23.12.2026: „man sieht die Figur fast nicht“): wie ein Aufkleber außen hell,
   innen dunkel – so hebt sie sich in jedem Thema vom Hintergrund ab.
   Umriss.mal(cx,x,y,malen) → malen(g) zeichnet die Figur um 0/0, sie erscheint mit Rand bei x/y.
   Umriss.schatten(cx,weit,malen) / Umriss.spur(cx,punkte,c) → weicher Schatten unter Sachen bzw. unter dem Wurm. */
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
/* weicher Schatten unter allem, was sich vom Boden abheben soll (Josef 24.12.: Themenfarben bleiben, nur etwas mehr Kontrast) */
function schatten(cx,weit,f){const m=cx.getTransform(),s=Math.hypot(m.a,m.b)||1;
  cx.save();cx.shadowColor='rgba(0,0,0,.9)';cx.shadowBlur=weit*s;cx.shadowOffsetY=2*s;f();cx.restore()}
/* derselbe Schatten unter einer langen Figur aus Feldern (Wurm); punkte = Feldmitten, Kopf zuerst */
function spur(cx,punkte,c){
  schatten(cx,c*.4,()=>{cx.strokeStyle='rgba(0,0,0,.35)';cx.lineWidth=c*.75;cx.lineCap=cx.lineJoin='round';cx.beginPath();
    punkte.forEach(([x,y],i)=>{const v=punkte[i-1];   // über den Rand gesprungen → neu ansetzen
      if(!v||Math.abs(v[0]-x)+Math.abs(v[1]-y)>c*1.5){cx.moveTo(x,y);cx.lineTo(x+.01,y)}else cx.lineTo(x,y)});
    cx.stroke()});
}
window.Umriss={mal,schatten,spur};
})();
