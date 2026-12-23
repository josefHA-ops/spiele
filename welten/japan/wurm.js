// Welt Japan – Wurm: ein Glücksdrache über einem Steingarten; Futter = Dango, Leckerbissen = Drachenperle, Felsen = Steinlaternen
(()=>{
if(!window.Themen||Themen.id!=='japan')return;
const W=window.Welt=window.Welt||{};
const E=(cx,x,y,rx,ry,f,rot=0)=>{cx.fillStyle=f;cx.beginPath();cx.ellipse(x,y,rx,ry,rot,0,7);cx.fill()};
function feld(cx,B,H,c){
  for(let y=0;y<H;y++)for(let x=0;x<B;x++){cx.fillStyle=(x+y)%2?'#1d2a4a':'#212f52';cx.fillRect(x*c,y*c,c,c)}
  cx.strokeStyle='#ffffff2e';cx.lineWidth=1.5;                                                   // Wellenmuster im Kies
  for(let y=1;y<H;y+=4)for(let x=(y%8<4?1:3);x<B;x+=5)for(const r of [1.3,.85,.4]){cx.beginPath();cx.arc(x*c,y*c,r*c,Math.PI,0);cx.stroke()}
}
function futter(cx,x,y,c){cx.strokeStyle='#c99a62';cx.lineWidth=c*.09;cx.lineCap='round';cx.beginPath();cx.moveTo(x-c*.42,y+c*.42);cx.lineTo(x+c*.42,y-c*.42);cx.stroke();
  [[-.22,.22,'#f6a8c4'],[0,0,'#fff6e8'],[.22,-.22,'#9ed37c']].forEach(([a,b,f])=>{E(cx,x+a*c,y+b*c,c*.2,c*.2,f);E(cx,x+a*c-c*.06,y+b*c-c*.06,c*.05,c*.05,'#ffffffc0')})}
function extra(cx,x,y,c){const p=1+.08*Math.sin(performance.now()/130);E(cx,x,y,c*.52*p,c*.52*p,'#ffd54a40');E(cx,x,y,c*.34,c*.34,'#ffd54a');
  E(cx,x-c*.1,y-c*.1,c*.11,c*.11,'#fffbe6');cx.strokeStyle='#ff8a3d';cx.lineWidth=c*.08;cx.beginPath();cx.arc(x,y,c*.24,.2,2.4);cx.stroke()}
function fels(cx,x,y,c){cx.fillStyle='#b9b4ab';cx.fillRect(x+c*.3,y+c*.45,c*.4,c*.38);cx.fillRect(x+c*.16,y+c*.8,c*.68,c*.18);
  cx.fillStyle='#8f8a83';cx.beginPath();cx.moveTo(x+c*.02,y+c*.34);cx.lineTo(x+c*.5,y+c*.02);cx.lineTo(x+c*.98,y+c*.34);cx.closePath();cx.fill();
  cx.fillStyle='#ffcf66';cx.fillRect(x+c*.33,y+c*.36,c*.34,c*.3);cx.strokeStyle='#8f8a83';cx.lineWidth=c*.07;cx.strokeRect(x+c*.33,y+c*.36,c*.34,c*.3)}
/* Körper von hinten nach vorn: Schuppen, heller Bauch, Rückenzacken, Schwanzflamme; Kopf mit Geweih, Mähne und Barthaaren */
function drache(cx,glieder,c,[dx,dy]){
  const m=([x,y])=>[x*c+c/2,y*c+c/2],n=glieder.length,zeit=performance.now()/200;
  for(let i=n-1;i>0;i--){const [x,y]=m(glieder[i]),[vx,vy]=m(glieder[i-1]);
    const nah=Math.abs(vx-x)+Math.abs(vy-y)<c*1.5,r=c*(i>n-4?.3+(n-1-i)*.06:.48);
    if(nah){cx.strokeStyle='#c92f2a';cx.lineWidth=r*1.9;cx.lineCap='round';cx.beginPath();cx.moveTo(x,y);cx.lineTo(vx,vy);cx.stroke()}
    E(cx,x,y,r,r,'#c92f2a');E(cx,x,y,r*.55,r*.55,i%2?'#e8503c':'#f2b63c');
    if(nah){const lx=(vx-x)/c,ly=(vy-y)/c;cx.fillStyle='#f2b63c';cx.beginPath();cx.moveTo(x-ly*r,y+lx*r);cx.lineTo(x-ly*(r+c*.22)-lx*c*.2,y+lx*(r+c*.22)-ly*c*.2);cx.lineTo(x+lx*c*.3-ly*r,y+ly*c*.3+lx*r);cx.fill()}}
  if(n>1){const [x,y]=m(glieder[n-1]),[vx,vy]=m(glieder[n-2]),a=Math.atan2(y-vy,x-vx)+Math.sin(zeit)*.25;
    if(Math.abs(vx-x)+Math.abs(vy-y)<c*1.5)for(const [w,l,f] of [[-.6,.75,'#f2b63c'],[0,1,'#ff7a3d'],[.6,.75,'#f2b63c']])E(cx,x+Math.cos(a+w)*c*l*.45,y+Math.sin(a+w)*c*l*.45,c*l*.4,c*.11,f,a+w)}
  const [hx,hy]=m(glieder[0]);cx.save();cx.translate(hx,hy);cx.rotate(Math.atan2(dy,dx));cx.scale(c/20,c/20);
  cx.strokeStyle='#f6e3b0';cx.lineWidth=2.4;cx.lineCap='round';
  for(const s of [1,-1]){cx.beginPath();cx.moveTo(-2,s*6);cx.lineTo(-10,s*13);cx.moveTo(-7,s*10.5);cx.lineTo(-13,s*9.5);cx.stroke()}          // Geweih
  for(const s of [1,-1])for(const [x,y] of [[-9,5],[-11,0],[-7,9]])E(cx,x,y*s,4.5,2.6,'#f2b63c',s*.4);                                    // Mähne
  E(cx,1,0,11.5,9.5,'#d9382c');E(cx,9,0,7,6.5,'#e8503c');
  cx.lineWidth=1.3;for(const s of [1,-1]){const w=Math.sin(zeit*1.4+s)*3;cx.beginPath();cx.moveTo(12,s*4);cx.quadraticCurveTo(20,s*13+w,8,s*17+w);cx.stroke()}   // Barthaare
  for(const s of [1,-1]){E(cx,3,s*4.6,3.6,3.6,'#fff');E(cx,4.2,s*4.6,1.9,1.9,'#1a1a1a');E(cx,13,s*2.6,1.1,1.1,'#7a1410')}
  cx.restore();
}
W.wurm={feld,futter,extra,fels,drache};
})();
