/* Looping-Flitzer: Zeichnen. Farben im Alm-Ton; Themen.canvas färbt sie beim Zeichnen ins gewählte Thema um. */
(()=>{
const linie=(c,pts,f,b)=>{c.strokeStyle=f;c.lineWidth=b;c.lineCap='round';c.lineJoin='round';c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()};
const kreis=(c,x,y,r,f)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,7);c.fill()};
function himmel(c,b,h,kx){
  const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#5b9be0');g.addColorStop(1,'#d6ecff');c.fillStyle=g;c.fillRect(0,0,b,h);
  kreis(c,b-52,58,24,'#ffe27a');
  for(const [f,par,y,ho] of [['#9db9d8',.08,.66,120],['#6fa873',.18,.76,80]]){
    c.fillStyle=f;c.beginPath();c.moveTo(0,h);const o=kx*par;
    for(let x=0;x<=b+20;x+=20)c.lineTo(x,h*y-Math.abs(Math.sin((x+o)/110))*ho*.6-Math.sin((x+o)/47)*8);
    c.lineTo(b,h);c.fill();
  }
}
function welt(c,s,z,von,bis){
  for(const lauf of s.boden){
    if(lauf[0][0]>bis||lauf[lauf.length-1][0]<von)continue;
    c.fillStyle='#7a5632';c.beginPath();c.moveTo(lauf[0][0],1200);for(const [x,y] of lauf)c.lineTo(x,y);c.lineTo(lauf[lauf.length-1][0],1200);c.fill();
    linie(c,lauf.map(([x,y])=>[x,y+4]),'#4c8c3a',10);
  }
  for(const l of s.loops){
    c.strokeStyle='#c0392b';c.lineWidth=8;c.beginPath();c.arc(l.x,l.y-l.r,l.r+3,0,7);c.stroke();
    c.strokeStyle='#ffd54a';c.lineWidth=2;c.setLineDash([10,12]);c.beginPath();c.arc(l.x,l.y-l.r,l.r+3,0,7);c.stroke();c.setLineDash([]);
  }
  s.punkte.forEach((p,i)=>{if(i)fahne(c,p.x,p.y,z.punkt>=i?'#ffd54a':'#e9edf5')});
  const zx=s.ziel,zy=s.boden[s.boden.length-1].find(p=>p[0]>=zx)?.[1]??0;
  linie(c,[[zx,zy],[zx,zy-90]],'#333',5);
  for(let i=0;i<5;i++)for(let j=0;j<3;j++){c.fillStyle=(i+j)%2?'#222':'#fff';c.fillRect(zx+2+i*9,zy-90+j*9,9,9)}
}
function fahne(c,x,y,f){linie(c,[[x,y],[x,y-46]],'#555',3);c.fillStyle=f;c.beginPath();c.moveTo(x,y-46);c.lineTo(x+24,y-38);c.lineTo(x,y-30);c.fill()}
/* p = {hx,hy,vx,vy}: die zwei Räder */
function rad(c,p,alpha){
  const dx=p.vx-p.hx,dy=p.vy-p.hy,w=Math.atan2(dy,dx),mx=(p.hx+p.vx)/2,my=(p.hy+p.vy)/2,a=Math.hypot(dx,dy)/2;
  c.save();c.globalAlpha=alpha;c.translate(mx,my);c.rotate(w);
  for(const x of [-a,a]){kreis(c,x,0,11,'#1c1c1c');kreis(c,x,0,6,'#c9d1dc');kreis(c,x,0,2,'#555')}
  linie(c,[[-a,0],[-6,-9],[10,-9],[a,0]],'#e5383b',5);linie(c,[[a,0],[13,-18],[8,-20]],'#555',3);
  linie(c,[[-16,-11],[-2,-12]],'#222',6);
  /* Fahrer: Bein, Rücken, Arm, Kopf */
  linie(c,[[-8,-13],[5,-9],[4,-1]],'#2c3e66',5);linie(c,[[-8,-14],[0,-26]],'#1976d2',8);linie(c,[[-1,-24],[12,-19]],'#1976d2',4);
  if(window.Themen&&Themen.an)Themen.male(c,'gams',1,-34,24,true);
  else{kreis(c,1,-32,7,'#f2c29b');kreis(c,1,-35,7,'#e5383b');c.fillStyle='#fff';c.fillRect(3,-34,6,2)}
  c.restore();
}
window.LfBild={himmel,welt,rad};
})();
