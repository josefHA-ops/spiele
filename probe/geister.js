/* Geister und Bruchlandungen (Josef 23.12.2026): beim Absturz wird ein kleines Bild der Figur gemerkt.
   So sieht man sie später wieder – auch wenn die neue Runde ein anderes Thema hat.
   Geist.foto(malen) → Bild als Text (malen zeichnet die Figur um 0/0), Geist.bild(text) → Image,
   Geist.schweben(cx,img,x,boden,t,i) → durchscheinender Geist knapp über dem Boden. */
(()=>{
const G=90,F=2;   // Ausschnitt 90×90 Spielpunkte, doppelt fein
function foto(malen){try{const c=document.createElement('canvas');c.width=c.height=G*F;const g=c.getContext('2d');g.scale(F,F);g.translate(G/2,G/2);malen(g);return c.toDataURL('image/webp',.8)}catch(e){return null}}
const merk=new Map(),hell=new Map();
function bild(s){if(!s)return null;let i=merk.get(s);if(!i){i=new Image();i.src=s;merk.set(s,i)}return i.complete&&i.width?i:null}
function geisterbild(img){let c=hell.get(img);if(c)return c;c=document.createElement('canvas');c.width=img.width;c.height=img.height;const g=c.getContext('2d');
  g.drawImage(img,0,0);g.globalCompositeOperation='source-atop';g.fillStyle='rgba(225,242,255,.62)';g.fillRect(0,0,c.width,c.height);hell.set(img,c);return c}
function schweben(cx,img,x,boden,t,i){const y=boden-34+Math.sin(t*2+i*1.7)*3;cx.save();cx.globalAlpha=.55;
  cx.drawImage(geisterbild(img),x-G/2,y-G/2,G,G);
  cx.globalAlpha=.7;cx.strokeStyle='#fff6b0';cx.lineWidth=2;cx.beginPath();cx.ellipse(x+6,y-27,9,3,0,0,7);cx.stroke();   // Heiligenschein
  cx.fillStyle='#e1f2ff';for(let k=0;k<3;k++){cx.globalAlpha=.45-k*.12;cx.beginPath();cx.arc(x-6-k*3+Math.sin(t*4+k)*2,y+20+k*6,4-k,0,7);cx.fill()}   // Schweif
  cx.restore()}
window.Geist={foto,bild,schweben,G};
})();
