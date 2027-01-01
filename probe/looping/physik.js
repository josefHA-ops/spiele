/* Looping-Flitzer: Physik. Zwei Räder mit fester Achse (Verlet), der Kopf darf nirgends anstoßen. Im Looping fährt das Rad wie auf Schienen.
   Physik.neu(strecke) → z · Physik.schritt(z, {gas,bremse,lehn: -1 vor … +1 zurück}) rechnet 1/120 s. Ohne Bildschirm testbar.
   z.meld = Ereignis dieses Schritts ('sturz' | 'aus' | 'punkt' | 'salto'). 5 Leben je Versuch, z.aus = keine mehr. */
(G=>{
const H=1/120,SCHWER=900,RAD=11,ACHSE=44,VMAX=520,VTURBO=780,LEBEN=5;
/* Nur Gas halten reicht nicht (Josef 1.1.2027): am Boden hebt Gas das Vorderrad, in der Luft dreht es die Maschine nach hinten.
   Sturz nur, wenn die Figur die Fahrbahn berührt (oder im Loch, am Fels) – wie schief die Räder aufsetzen, ist egal.
   Stark geneigt hat man viel mehr Kraft als leicht geneigt: damit rettet man sich noch. */
const HEBEN=500,DRIFT=110,MAXDREH=10;
const rad=(x,y)=>({x,y,ax:x,ay:y,boden:false,tx:1,ty:0});
function welt(z){   // bewegliche Teile auf Anfang
  z.wippen=z.s.wippen.map(w=>({...w,w:-Math.atan(w.h/w.halb),dreh:0}));
  z.bretter=z.s.bretter.map(b=>({...b,seit:0,fall:0}));
  z.steine=z.s.steine.map(s=>({...s,x:s.ab-420,y:0,an:false,weg:false,lauf:0}));
}
function setzen(z,p){
  z.h=rad(p.x-ACHSE/2,p.y-RAD);z.v=rad(p.x+ACHSE/2,p.y-RAD);z.schiene=null;z.sturz=0;z.turbo=0;z.dreh=0;z.luft=0;
  z.fertigLoops=z.s.loops.map(l=>l.x<p.x);welt(z);
  z.steine.forEach(s=>{if(s.ab<p.x)s.weg=true});
}
function neu(s){const z={s,t:0,uhr:0,stuerze:0,leben:LEBEN,saltos:0,punkt:0,ziel:false,aus:false,meld:null};setzen(z,s.punkte[0]);return z}
function mitte(z){
  const dx=z.v.x-z.h.x,dy=z.v.y-z.h.y,l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l;
  return{x:(z.h.x+z.v.x)/2,y:(z.h.y+z.v.y)/2,ux,uy,ox:uy,oy:-ux,w:Math.atan2(dy,dx)};
}
const kopf=z=>{const m=mitte(z);return{x:m.x+m.ox*30,y:m.y+m.oy*30}};
const wippenEnden=w=>{const c=Math.cos(w.w)*w.halb,s=Math.sin(w.w)*w.halb;return[w.x-c,w.y-w.h-s,w.x+c,w.y-w.h+s]};
/* Stampfer: wie hoch seine Unterkante gerade über der Fahrbahn hängt. Oben warten, fallen, unten liegen, wieder hoch. */
const HUB=120,STEIN=190;
function unten(st,uhr){
  const u=(uhr/st.periode+st.ph)%1;
  return HUB*(u<.45?1:u<.53?1-(u-.45)/.08:u<.72?0:(u-.72)/.28);
}
/* Figur (oder Rad) stößt an: Stampfer oder das Tor über der Wippe */
function anstoss(z){
  const k=kopf(z),punkte=[[k.x,k.y,9],[z.h.x,z.h.y,RAD],[z.v.x,z.v.y,RAD]];
  const trifft=(x,b,ob,un)=>punkte.some(([px,py,r])=>px+r>x-b/2&&px-r<x+b/2&&py+r>ob&&py-r<un);
  return z.s.stampfer.some(st=>{const un=st.y-unten(st,z.uhr);return trifft(st.x,st.b,un-STEIN,un)})
    ||z.s.tore.some(t=>trifft(t.x,t.b,t.y-STEIN,t.y));
}
/* Boden-Höhe an einer Stelle (null = Loch) */
function hoehe(s,x){
  for(const l of s.boden){if(x<l[0][0]||x>l[l.length-1][0])continue;
    for(let i=1;i<l.length;i++)if(x<=l[i][0]){const [ax,ay]=l[i-1],[bx,by]=l[i];return ay+(by-ay)*(x-ax)/(bx-ax||1)}}
  return null;
}
function naechster(z,x,y,r,fn){
  const teil=(ax,ay,bx,by,was)=>{
    const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1))),px=ax+dx*t,py=ay+dy*t,d=Math.hypot(x-px,y-py);
    if(d<r)fn(px,py,d,dx,dy,was);
  };
  for(const l of z.s.boden){
    if(l[0][0]>x+r||l[l.length-1][0]<x-r)continue;
    for(let i=1;i<l.length;i++)if(l[i][0]>=x-r&&l[i-1][0]<=x+r)teil(l[i-1][0],l[i-1][1],l[i][0],l[i][1]);
  }
  for(const w of z.wippen)if(Math.abs(w.x-x)<w.halb+r)teil(...wippenEnden(w),w);
  for(const b of z.bretter)if(!b.fall&&x+r>b.x&&x-r<b.x+b.b)teil(b.x,b.y,b.x+b.b,b.y,b);
}
function stoss(z,w){
  w.boden=false;
  naechster(z,w.x,w.y,RAD+.6,(px,py,d,dx,dy,was)=>{
    let nx=(w.x-px)/(d||1),ny=(w.y-py)/(d||1);if(!d){nx=0;ny=-1}
    w.boden=true;const l=Math.hypot(dx,dy)||1;w.tx=dx/l;w.ty=dy/l;
    if(was&&was.b&&!was.seit)was.seit=H;
    if(was&&was.halb)was.last=px-was.x;
    if(d>=RAD)return;
    const vx=w.x-w.ax,vy=w.y-w.ay,vn=vx*nx+vy*ny;
    w.x+=nx*(RAD-d);w.y+=ny*(RAD-d);
    const nvx=vx-Math.min(0,vn)*nx,nvy=vy-Math.min(0,vn)*ny;w.ax=w.x-nvx;w.ay=w.y-nvy;
  });
}
const schub=(w,x,y)=>{w.ax-=x*H*H;w.ay-=y*H*H};   // Beschleunigung in px/s²
const tempo=w=>((w.x-w.ax)*w.tx+(w.y-w.ay)*w.ty)/H;
function sturz(z){if(z.sturz)return;z.sturz=H;z.stuerze++;z.leben--;z.meld=z.leben?'sturz':'aus';if(!z.leben)z.aus=true}
function bewegen(z){
  for(const w of z.wippen){
    if(w.last!=null){w.dreh+=w.last*(w.tor?.055:.09)*H;w.last=null}
    w.w+=w.dreh*H;w.dreh*=.995;const a=Math.atan(w.h/w.halb);
    if(Math.abs(w.w)>a){w.w=Math.sign(w.w)*a;w.dreh=0}
  }
  for(const b of z.bretter)if(b.seit){b.seit+=H;if(b.seit>.45)b.fall=b.seit-.45}
  const x=mitte(z).x;
  for(const s of z.steine){
    if(s.weg)continue;
    if(!s.an){if(x>s.ab+120){s.an=true;s.x=x-420}else continue}
    s.lauf+=H;s.x+=Math.min(s.v,120+s.lauf*160)*H;s.y=hoehe(z.s,s.x)??s.y;
    if(s.x>x-40){sturz(z);s.weg=true}
    if(s.lauf>7)s.weg=true;
  }
}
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
    z.schiene=null;if(raus)z.fertigLoops[q.i]=true;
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
  if(z.s.turbos.some(t=>boden&&m.x>t.x&&m.x<t.x2&&Math.abs(m.y-t.y+RAD)<20))z.turbo=1.1;
  if(z.turbo>0)z.turbo-=H;
  if(e.bremse)z.turbo=0;   // Bremsen beendet den Turbo, sonst hält man vor dem Stampfer nie an
  if(boden)for(const w of [h,v]){
    if(!w.boden)continue;const t=tempo(w);
    const a=(z.turbo>0&&t<VTURBO?1100:e.gas&&t<VMAX?520:0)+(e.bremse?(t>20?-800:t>-110?-250:0):0)-t*.25;
    schub(w,w.tx*a,w.ty*a);
  }
  /* Lehnen (Josef 1.1.2027): je weiter geneigt, desto schneller dreht man – gleichmäßig bis sehr schnell bei voll (45°).
     In der Luft gibt die Neigung das Drehtempo vor, am Boden nur den Schubs dazu. */
  const dreh=(((v.x-v.ax)-(h.x-h.ax))*m.ox+((v.y-v.ay)-(h.y-h.ay))*m.oy)/H/ACHSE;   // + = Vorderrad hebt sich
  let a=0;
  if(e.lehn){
    const kraft=420+700*e.lehn*e.lehn;
    if(!boden)a=Math.max(-kraft,Math.min(kraft,(e.lehn*MAXDREH-dreh)*ACHSE*4));
    else if(Math.sign(e.lehn)*dreh<Math.abs(e.lehn)*6)a=e.lehn*kraft;
  }else if(!boden&&!e.gas)a=-dreh*55;
  if(e.gas){if(!boden){if(dreh<5)a+=DRIFT}else if(h.boden&&dreh<3)a+=HEBEN}
  if(a){schub(v,m.ox*a,m.oy*a);schub(h,-m.ox*a,-m.oy*a)}
  for(let i=0;i<3;i++){
    const dx=v.x-h.x,dy=v.y-h.y,l=Math.hypot(dx,dy)||1,k=(l-ACHSE)/l/2;
    h.x+=dx*k;h.y+=dy*k;v.x-=dx*k;v.y-=dy*k;stoss(z,h);stoss(z,v);
  }
  /* Salto: Drehung in der Luft zählen, bei der Landung gutschreiben */
  if(h.boden||v.boden){
    if(z.luft>.3){const n=Math.floor((Math.abs(z.dreh)+1)/(Math.PI*2));if(n){z.saltos+=n;z.t=Math.max(0,z.t-1.5*n);z.meld='salto'}}
    z.luft=0;z.dreh=0;
  }else{z.luft+=H;let d=mitte(z).w-m.w;d=Math.atan2(Math.sin(d),Math.cos(d));z.dreh+=d}
}
function schritt(z,e){
  z.meld=null;if(z.ziel||z.aus&&z.sturz>1.1)return;
  z.uhr+=H;
  if(!z.aus)z.t+=H;
  if(z.sturz){z.sturz+=H;if(z.sturz>1.1&&!z.aus)setzen(z,z.s.punkte[z.punkt]);return}
  bewegen(z);if(z.sturz)return;
  if(z.schiene)schiene(z,e);
  else{
    const vorher=mitte(z).x;frei(z,e);const m=mitte(z);
    z.s.loops.forEach((l,i)=>{
      if(z.fertigLoops[i]||vorher>=l.x||m.x<l.x||Math.abs(m.y-(l.y-RAD))>14||!(z.h.boden||z.v.boden))return;
      const t=(z.v.x-z.v.ax)/H;if(t>60)z.schiene={l,i,w:0,v:t};
    });
    const k=kopf(z);let an=false;naechster(z,k.x,k.y,8,()=>an=true);
    if(an||anstoss(z))sturz(z);
  }
  const m=mitte(z),l=z.s.boden.find(a=>a[a.length-1][0]>m.x-300),r=[...z.s.boden].reverse().find(a=>a[0][0]<m.x+300);
  const grund=hoehe(z.s,m.x)??Math.max(l?l[l.length-1][1]:0,r?r[0][1]:0);
  if(m.y>grund+220)sturz(z);
  const n=z.s.punkte[z.punkt+1];if(n&&!z.sturz&&m.x>n.x){z.punkt++;z.meld='punkt'}
  if(!z.sturz&&!z.schiene&&m.x>=z.s.ziel)z.ziel=true;
}
G.Physik={H,RAD,ACHSE,LEBEN,neu,schritt,mitte,kopf,hoehe,wippenEnden,unten,HUB,STEIN};
})(typeof window!=='undefined'?window:globalThis);
