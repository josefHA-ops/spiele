/* Laufen für die Flucht (Josef 23.12.2026): runder Schritt mit Knie statt Pendelbein, Körper wippt mit.
   Lauf.stand(z) → { a, b: Füße (dx, hub), wipp }; Lauf.bein(...) zeichnet Hüfte–Knie–Fuß. */
(()=>{
const SCHRITT=56;   // Strecke für einen Doppelschritt (ein Fuß: aufsetzen, abstoßen, nach vorn schwingen)
function fuss(p){p%=1;
  if(p<.5)return{dx:1-p*4,hub:0};                                  // am Boden: von vorn nach hinten
  const u=(p-.5)*2;return{dx:-Math.cos(u*Math.PI),hub:Math.sin(u*Math.PI)}}   // in der Luft wieder nach vorn
function stand(z){
  if(z.steht)return{a:{dx:.3,hub:0},b:{dx:-.3,hub:0},wipp:0};
  if(!z.boden){const steigt=(z.vy||0)<0;return{a:{dx:steigt?1.1:.8,hub:steigt?.9:.4},b:{dx:-1.1,hub:steigt?.2:.6},wipp:0}}
  const p=z.weg/SCHRITT;return{a:fuss(p),b:fuss(p+.5),wipp:-Math.abs(Math.sin(p*2*Math.PI))*2.2}}
function bein(cx,hx,hy,fx,fy,farbe,dick,schuh){
  const L=(fy-hy>0?Math.max(8,Math.hypot(fx-hx,fy-hy)):9),l=Math.max(8.5,L/2),mx=(hx+fx)/2,my=(hy+fy)/2;
  const d=Math.hypot(fx-hx,fy-hy)||1,k=Math.sqrt(Math.max(0,l*l-d*d/4));
  const kx=mx+(fy-hy)/d*k,ky=my-(fx-hx)/d*k;                        // Knie zeigt nach vorn
  cx.strokeStyle=farbe;cx.lineWidth=dick;cx.lineCap='round';cx.lineJoin='round';cx.beginPath();cx.moveTo(hx,hy);cx.lineTo(kx,ky);cx.lineTo(fx,fy);cx.stroke();
  cx.fillStyle=schuh;cx.beginPath();cx.ellipse(fx+2.5,fy,4.8,2.8,0,0,7);cx.fill()}
window.Lauf={stand,bein};
})();
