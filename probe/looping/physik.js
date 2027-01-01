/* Looping-Flitzer: Physik. Zwei Räder mit fester Achse (Verlet), der Kopf darf nirgends anstoßen. Im Looping fährt das Rad wie auf Schienen.
   Physik.neu(strecke) → z · Physik.schritt(z, {gas,bremse,lehn: -1 vor … +1 zurück}) rechnet 1/120 s. Ohne Bildschirm testbar. */
(G=>{
const H=1/120,SCHWER=900,RAD=11,ACHSE=44,VMAX=520;
const rad=(x,y)=>({x,y,ax:x,ay:y,boden:false,tx:1,ty:0});
function setzen(z,p){
  z.h=rad(p.x-ACHSE/2,p.y-RAD);z.v=rad(p.x+ACHSE/2,p.y-RAD);z.schiene=null;z.sturz=0;
  z.fertigLoops=z.s.loops.map(l=>l.x<p.x);
}
function neu(s){const z={s,t:0,stuerze:0,punkt:0,ziel:false};setzen(z,s.punkte[0]);return z}
function mitte(z){
  const dx=z.v.x-z.h.x,dy=z.v.y-z.h.y,l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l;
  return{x:(z.h.x+z.v.x)/2,y:(z.h.y+z.v.y)/2,ux,uy,ox:uy,oy:-ux,w:Math.atan2(dy,dx)};
}
const kopf=z=>{const m=mitte(z);return{x:m.x+m.ox*30,y:m.y+m.oy*30}};
function naechster(s,x,y,r,fn){
  for(const lauf of s.boden){
    if(lauf[0][0]>x+r||lauf[lauf.length-1][0]<x-r)continue;
    for(let i=1;i<lauf.length;i++){
      const [ax,ay]=lauf[i-1],[bx,by]=lauf[i];if(bx<x-r||ax>x+r)continue;
      const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1))),px=ax+dx*t,py=ay+dy*t,d=Math.hypot(x-px,y-py);
      if(d<r)fn(px,py,d,dx,dy);
    }
  }
}
function stoss(s,w){
  w.boden=false;
  naechster(s,w.x,w.y,RAD+.6,(px,py,d,dx,dy)=>{
    let nx=(w.x-px)/(d||1),ny=(w.y-py)/(d||1);if(!d){nx=0;ny=-1}
    w.boden=true;const l=Math.hypot(dx,dy)||1;w.tx=dx/l;w.ty=dy/l;
    if(d>=RAD)return;
    const vx=w.x-w.ax,vy=w.y-w.ay,vn=vx*nx+vy*ny;
    w.x+=nx*(RAD-d);w.y+=ny*(RAD-d);
    const nvx=vx-Math.min(0,vn)*nx,nvy=vy-Math.min(0,vn)*ny;w.ax=w.x-nvx;w.ay=w.y-nvy;
  });
}
const schub=(w,x,y)=>{w.ax-=x*H;w.ay-=y*H};   // Geschwindigkeit ändern
const tempo=w=>((w.x-w.ax)*w.tx+(w.y-w.ay)*w.ty)/H;
function sturz(z){if(!z.sturz){z.sturz=H;z.stuerze++}}
function schiene(z,e){
  const q=z.schiene,L=q.l,p=L.r-RAD;
  q.v+=(-SCHWER*Math.sin(q.w)+(e.gas?450:0)-(e.bremse?600*Math.sign(q.v):0)-q.v*.04)*H;
  q.w+=q.v/p*H;
  if(q.w>Math.PI/2&&q.w<Math.PI*1.5&&q.v*q.v/p+SCHWER*Math.cos(q.w)<0){   // zu langsam: fällt herunter
    z.schiene=null;z.fertigLoops[q.i]=true;sturz(z);return}
  const ab=ACHSE/2/p,setze=(w,wi)=>{const x=L.x+p*Math.sin(wi),y=L.y-L.r+p*Math.cos(wi);
    w.x=x;w.y=y;w.ax=x-q.v*Math.cos(wi)*H;w.ay=y+q.v*Math.sin(wi)*H};
  setze(z.h,q.w-ab);setze(z.v,q.w+ab);
  const raus=q.w>=Math.PI*2,zurueck=q.w<=0&&q.v<0;
  if(raus||zurueck){
    z.schiene=null;if(raus)z.fertigLoops[q.i]=true;else q.gesperrt=true;
    const x=L.x+(raus?4:-30);
    for(const [w,dx] of [[z.h,-ACHSE/2],[z.v,ACHSE/2]]){w.x=x+dx;w.y=L.y-RAD;w.ax=w.x-q.v*H;w.ay=w.y;w.tx=1;w.ty=0;w.boden=true}
  }
}
function frei(z,e){
  const {h,v}=z,m=mitte(z);
  for(const w of [h,v]){
    const x=w.x,y=w.y;w.x+=(w.x-w.ax)*.9995;w.y+=(w.y-w.ay)*.9995+SCHWER*H*H;w.ax=x;w.ay=y;
  }
  const boden=h.boden||v.boden;
  if(boden)for(const w of [h,v]){
    if(!w.boden)continue;const t=tempo(w);
    const a=(e.gas&&t<VMAX?520:0)+(e.bremse?(t>20?-800:t>-110?-250:0):0)-t*.25;
    schub(w,w.tx*a,w.ty*a);
  }
  /* Lehnen: in der Luft dreht man gut, am Boden nur wenig */
  const dreh=(((v.x-v.ax)-(h.x-h.ax))*m.ox+((v.y-v.ay)-(h.y-h.ay))*m.oy)/H/ACHSE;   // + = Vorderrad hebt sich
  let a=0;
  if(e.lehn){if(e.lehn*dreh<4.6)a=e.lehn*(boden?420:330)}else if(!boden)a=-dreh*45;
  if(a){schub(v,m.ox*a,m.oy*a);schub(h,-m.ox*a,-m.oy*a)}
  for(let i=0;i<3;i++){
    const dx=v.x-h.x,dy=v.y-h.y,l=Math.hypot(dx,dy)||1,k=(l-ACHSE)/l/2;
    h.x+=dx*k;h.y+=dy*k;v.x-=dx*k;v.y-=dy*k;stoss(z.s,h);stoss(z.s,v);
  }
}
function schritt(z,e){
  if(z.ziel)return;
  z.t+=H;
  if(z.sturz){z.sturz+=H;if(z.sturz>1.1)setzen(z,z.s.punkte[z.punkt]);return}
  if(z.schiene)schiene(z,e);
  else{
    const vorher=mitte(z).x;frei(z,e);const m=mitte(z);
    z.s.loops.forEach((l,i)=>{
      if(z.fertigLoops[i]||vorher>=l.x||m.x<l.x||Math.abs(m.y-(l.y-RAD))>14||!(z.h.boden||z.v.boden))return;
      const t=(z.v.x-z.v.ax)/H;if(t>60)z.schiene={l,i,w:0,v:t};
    });
    const k=kopf(z);let an=false;naechster(z.s,k.x,k.y,8,()=>an=true);
    if(an)sturz(z);
  }
  const m=mitte(z),grund=Math.max(...z.s.boden.flat().filter(p=>Math.abs(p[0]-m.x)<400).map(p=>p[1]));
  if(m.y>grund+260)sturz(z);
  const n=z.s.punkte[z.punkt+1];if(n&&!z.sturz&&m.x>n.x)z.punkt++;
  if(!z.sturz&&!z.schiene&&m.x>=z.s.ziel)z.ziel=true;
}
G.Physik={H,RAD,ACHSE,neu,schritt,mitte,kopf};
})(typeof window!=='undefined'?window:globalThis);
