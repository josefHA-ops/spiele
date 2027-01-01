/* Looping-Flitzer: Zeichnen. Landschaft und Fahrerfigur kommen aus dem Welten-Baukasten der gewählten Welt. */
(()=>{
const linie=(c,pts,f,b)=>{c.strokeStyle=f;c.lineWidth=b;c.lineCap='round';c.lineJoin='round';c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()};
const kreis=(c,x,y,r,f)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,7);c.fill()};
const farben=()=>{const [gras,erde]=(window.Welt&&Welt.spec&&Welt.spec.boden)||['#4c8c3a','#7a5632'];return{gras,erde}};
function himmel(c,b,h,kx,t){
  const y=h*.74;
  if(window.Welt&&Welt.szene)Welt.szene.malen(c,b,h,y,kx*.4,t);else{c.fillStyle='#8fc7ee';c.fillRect(0,0,b,h)}
  const g=c.createLinearGradient(0,y-3,0,h);g.addColorStop(0,'#1f5a34');g.addColorStop(1,'#04140c');c.fillStyle=g;c.fillRect(0,y-3,b,h-y+3);   // Schlucht
}
function welt(c,s,z,von,bis){
  const {gras,erde}=farben(),sicht=(a,b)=>b>von&&a<bis;
  for(const lauf of s.boden){
    if(!sicht(lauf[0][0],lauf[lauf.length-1][0]))continue;
    c.fillStyle=erde;c.beginPath();c.moveTo(lauf[0][0],3000);for(const [x,y] of lauf)c.lineTo(x,y);c.lineTo(lauf[lauf.length-1][0],3000);c.fill();
    linie(c,lauf.map(([x,y])=>[x,y+4]),gras,10);
  }
  for(const t of s.turbos)if(sicht(t.x,t.x2)){
    linie(c,[[t.x,t.y+1],[t.x2,t.y+1]],'#ffb300',8);
    for(let x=t.x+14;x<t.x2-10;x+=34)linie(c,[[x,t.y-14],[x+12,t.y-8],[x,t.y-2]],'#ffe27a',4);
  }
  for(const p of s.saltos)if(sicht(p.x-60,p.x+60)){c.font='700 26px system-ui';c.textAlign='center';c.fillStyle='#fff';c.fillText('Salto ↺',p.x,p.y-130)}
  for(const l of s.loops)if(sicht(l.x-l.r,l.x+l.r)){
    c.strokeStyle='#9aba3a';c.lineWidth=9;c.beginPath();c.arc(l.x,l.y-l.r,l.r+3,0,7);c.stroke();
    c.strokeStyle='#5a7a1a';c.lineWidth=10;c.setLineDash([3,26]);c.beginPath();c.arc(l.x,l.y-l.r,l.r+3,0,7);c.stroke();c.setLineDash([]);
  }
  for(const w of z.wippen)if(sicht(w.x-w.halb,w.x+w.halb)){
    const [ax,ay,bx,by]=Physik.wippenEnden(w);
    c.fillStyle='#6d7a6a';c.beginPath();c.moveTo(w.x,w.y-w.h+4);c.lineTo(w.x-22,w.y);c.lineTo(w.x+22,w.y);c.fill();
    linie(c,[[ax,ay+4],[bx,by+4]],'#b08a48',9);
  }
  for(const b of z.bretter)if(sicht(b.x,b.x+b.b)&&b.fall<1.5){
    const ab=b.fall*b.fall*700,wackel=b.seit&&!b.fall?Math.sin(b.seit*60)*2:0;
    c.save();c.translate(b.x+b.b/2,b.y+5+ab+wackel);c.rotate(b.fall*2.5);c.fillStyle=b.seit?'#c9803a':'#a0672c';c.fillRect(-b.b/2+2,-5,b.b-4,10);c.restore();
  }
  for(const b of s.bretter)if(sicht(b.x,b.x+b.b))linie(c,[[b.x,b.y-26],[b.x+b.b/2,b.y-18],[b.x+b.b,b.y-26]],'#d8c08a',3);   // Seil der Hängebrücke
  for(const st of z.steine)if(st.an&&!st.weg){
    const r=34;c.save();c.translate(st.x,st.y-r);c.rotate(st.x/r);kreis(c,0,0,r,'#7d857a');kreis(c,-9,-10,9,'#9aa296');kreis(c,12,8,7,'#5f665d');linie(c,[[-20,12],[-4,4],[2,18]],'#4d544b',3);c.restore();
  }
  for(const t of s.tore)if(sicht(t.x-t.b,t.x+t.b)){   // Tor über der Wippe
    linie(c,[[t.x,t.y-600],[t.x,t.y-Physik.STEIN]],'#4a6a2a',5);
    block(c,t.x,t.y-Physik.STEIN,t.b,Physik.STEIN);
  }
  for(const st of s.stampfer)if(sicht(st.x-st.b,st.x+st.b)){
    const un=st.y-Physik.unten(st,z.uhr);
    linie(c,[[st.x,un-600],[st.x,un-Physik.STEIN]],'#4a6a2a',6);
    block(c,st.x,un-Physik.STEIN,st.b,Physik.STEIN);
    c.fillStyle='#00000040';c.fillRect(st.x-st.b/2,st.y-3,st.b,6);
  }
  s.punkte.forEach((p,i)=>{if(i)fahne(c,p.x,p.y,z.punkt>=i?'#ffd54a':'#e9edf5')});
  const zx=s.ziel,zy=Physik.hoehe(s,zx)??0;
  linie(c,[[zx,zy],[zx,zy-90]],'#333',5);
  for(let i=0;i<5;i++)for(let j=0;j<3;j++){c.fillStyle=(i+j)%2?'#222':'#fff';c.fillRect(zx+2+i*9,zy-90+j*9,9,9)}
}
function block(c,x,y,b,h){   // Steinblock mit gelb-schwarzer Unterkante: hier tut's weh
  c.fillStyle='#7d857a';c.fillRect(x-b/2,y,b,h);
  c.strokeStyle='#4d544b';c.lineWidth=3;for(let i=y+h-40;i>y;i-=32){c.beginPath();c.moveTo(x-b/2,i);c.lineTo(x+b/2,i);c.stroke()}
  c.strokeRect(x-b/2,y,b,h);
  const n=Math.round(b/12),w=b/n;for(let i=0;i<n;i++){c.fillStyle=i%2?'#222':'#ffd54a';c.fillRect(x-b/2+i*w,y+h-9,w,9)}
}
function fahne(c,x,y,f){linie(c,[[x,y],[x,y-46]],'#333',3);c.fillStyle=f;c.beginPath();c.moveTo(x,y-46);c.lineTo(x+24,y-38);c.lineTo(x,y-30);c.fill()}
/* p = {hx,hy,vx,vy}: die zwei Räder */
function rad(c,p,alpha){
  const dx=p.vx-p.hx,dy=p.vy-p.hy,w=Math.atan2(dy,dx),mx=(p.hx+p.vx)/2,my=(p.hy+p.vy)/2,a=Math.hypot(dx,dy)/2;
  c.save();c.globalAlpha=alpha;c.translate(mx,my);c.rotate(w);
  for(const x of [-a,a]){kreis(c,x,0,11,'#1c1c1c');kreis(c,x,0,6,'#c9d1dc');kreis(c,x,0,2,'#555')}
  linie(c,[[-a,0],[-6,-9],[10,-9],[a,0]],'#e5383b',5);linie(c,[[a,0],[13,-18],[8,-20]],'#555',3);
  linie(c,[[-16,-11],[-2,-12]],'#222',6);
  linie(c,[[-8,-13],[5,-9],[4,-1]],'#5a3a22',5);linie(c,[[-8,-14],[0,-26]],'#d9a03a',8);linie(c,[[-1,-24],[12,-19]],'#d9a03a',4);
  if(window.Themen&&Themen.an)Themen.male(c,'gams',1,-34,24,true);else kreis(c,1,-33,7,'#f2c29b');
  c.restore();
}
window.LfBild={himmel,welt,rad};
})();
