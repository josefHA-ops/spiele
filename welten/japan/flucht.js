// Welt Japan – Flucht: ein kleiner Ninja-Fuchs rennt am Fuji vorbei; Hindernisse: Moosfelsen, Bambusstämme, Bambuszaun, Krähen, Tanuki
(()=>{
if(!window.Themen||Themen.id!=='japan')return;
const W=window.Welt=window.Welt||{};
const E=(cx,x,y,rx,ry,f,rot=0)=>{cx.fillStyle=f;cx.beginPath();cx.ellipse(x,y,rx,ry,rot,0,7);cx.fill()};
const P=(cx,pts,f)=>{cx.fillStyle=f;cx.beginPath();pts.forEach(([x,y],i)=>i?cx.lineTo(x,y):cx.moveTo(x,y));cx.closePath();cx.fill()};
const L=(cx,pts,f,b)=>{cx.strokeStyle=f;cx.lineWidth=b;cx.lineCap='round';cx.lineJoin='round';cx.beginPath();pts.forEach(([x,y],i)=>i?cx.lineTo(x,y):cx.moveTo(x,y));cx.stroke()};
/* Tageszeiten wechseln alle 2 Level: Morgen, Abend, Nacht */
const HIMMEL=[['#9fd0ee','#ffe4ec','#7d8fc4','#5d8a4e'],['#53377a','#ffb07a','#7a5590','#4c6a46'],['#0d1438','#35407a','#3b4478','#2f4a44']];
function torii(cx,x,fuss,g){cx.fillStyle='#c73a2e';cx.fillRect(x-20*g,fuss-56*g,6*g,56*g);cx.fillRect(x+14*g,fuss-56*g,6*g,56*g);
  cx.fillRect(x-25*g,fuss-46*g,50*g,5*g);P(cx,[[x-32*g,fuss-62*g],[x,fuss-58*g],[x+32*g,fuss-62*g],[x+30*g,fuss-54*g],[x-30*g,fuss-54*g]],'#2a1512')}
function hinten(cx,WB,WH,BODEN,off,t,lv){
  const n=Math.floor((lv-1)/2)%3,[oben,unten,berg,gras]=HIMMEL[n];
  const g=cx.createLinearGradient(0,0,0,BODEN);g.addColorStop(0,oben);g.addColorStop(1,unten);cx.fillStyle=g;cx.fillRect(0,0,WB,WH);
  E(cx,296,58,26,26,n===2?'#fff3c4':'#ff5a4d');if(n===2){E(cx,307,52,22,22,oben);for(let i=0;i<30;i++){cx.fillStyle='#ffffffb0';cx.fillRect((i*83)%WB,(i*47)%150,1.6,1.6)}}
  const fx=260-((off*.04)%520);for(const x of [fx,fx+520]){P(cx,[[x-170,BODEN],[x-22,110],[x,102],[x+22,110],[x+170,BODEN]],berg);
    P(cx,[[x-52,148],[x-22,110],[x,102],[x+22,110],[x+52,148],[x+34,140],[x+22,154],[x+6,138],[x-10,156],[x-24,140],[x-38,150]],'#f6f0ff')}
  for(let x=-((off*.3)%520);x<WB+80;x+=520){torii(cx,x+120,BODEN-4,1);
    for(let i=0;i<5;i++){const bx=x+300+i*16,h=92+((i*37)%5)*12;L(cx,[[bx,BODEN],[bx+3,BODEN-h]],'#3f7a48',5);
      for(let y=BODEN-20;y>BODEN-h;y-=24)L(cx,[[bx-3,y],[bx+6,y-1]],'#2c5a34',2);E(cx,bx+12,BODEN-h+6,11,3,'#4f9a58',-.5);E(cx,bx-7,BODEN-h+22,10,3,'#4f9a58',.5)}}
  for(let i=0;i<14;i++){const x=((i*97-off*.5-t*14)%(WB+40)+WB+40)%(WB+40)-20,y=(i*41+t*(22+i%4*7))%(BODEN-12);E(cx,x,y,3.4,2,'#ffd3e1',i+t*3)}
  cx.fillStyle=gras;cx.fillRect(0,BODEN-4,WB,7);cx.fillStyle='#6b4a3a';cx.fillRect(0,BODEN+3,WB,WH-BODEN);
  cx.fillStyle='#b9a68c';for(let x=-(off%54);x<WB;x+=54){cx.fillRect(x,BODEN+8,30,7);cx.fillRect(x+27,BODEN+19,22,6)}       // Trittsteine
}
function fels(cx,x,y,b,h){E(cx,x+b/2,y+h*.56,b/2,h*.56,'#6f7780');E(cx,x+b*.42,y+h*.34,b*.26,h*.2,'#98a1aa',-.3);E(cx,x+b*.6,y+h*.16,b*.3,h*.16,'#5f9a48')}
function bambus(cx,x,y,b,h){const r=h/2;cx.fillStyle='#8fbf4d';cx.beginPath();cx.roundRect(x,y,b,h,r*.6);cx.fill();cx.fillStyle='#b9dc74';cx.fillRect(x+3,y+4,b-6,4);
  cx.fillStyle='#4f7a2a';for(let k=x+18;k<x+b-8;k+=24)cx.fillRect(k,y,4,h);E(cx,x+5,y+r,4.5,r*.8,'#e9d9a0');E(cx,x+b*.7,y-3,9,3,'#4f9a58',-.5)}
function zaun(cx,h){const{x,y,b,h:hh}=h,n=Math.max(2,Math.round(b/10));for(let i=0;i<n;i++){const px=x+i*b/n;cx.fillStyle='#d8b56a';cx.fillRect(px+1,y,b/n-2,hh);
    cx.fillStyle='#a8843f';cx.fillRect(px+1,y+hh*.45,b/n-2,3);E(cx,px+b/n/2,y,b/n/2-1,3,'#f0dca4')}
  for(const f of [.25,.72]){cx.fillStyle='#3a2a1a';cx.fillRect(x-2,y+hh*f,b+4,4)}}
function tanuki(cx,h,t){const{x,y,b,h:hh}=h,m=x+b/2,w=Math.min(b,40);E(cx,m+w*.45,y+hh*.62,w*.2,hh*.16,'#5a3d2a',-.7);
  E(cx,m,y+hh*.66,w/2,hh*.36,'#8a6244');E(cx,m,y+hh*.72,w*.3,hh*.26,'#ecd9b4');E(cx,m,y+hh*.28,w*.4,hh*.24,'#8a6244');
  for(const s of [-1,1]){E(cx,m+s*w*.3,y+hh*.08,4,5,'#5a3d2a');E(cx,m+s*w*.17,y+hh*.28,w*.14,hh*.09,'#3b2619',s*.4);E(cx,m+s*w*.15,y+hh*.27,1.8,1.8,'#fff')}
  E(cx,m,y+hh*.36,2.6,2,'#1a1a1a');const k=Math.sin(t*9)*3;P(cx,[[m-8,y+4],[m,y-9+k],[m+8,y+4]],'#d9b35a')}   // Strohhut
function kraehen(cx,h,t){const fl=Math.sin(t*16)*7,n=Math.max(1,Math.round(h.b/34)),w=h.b/n;
  for(let i=0;i<n;i++){const x=h.x+i*w,y=h.y+(i%2)*3,f=i%2?-fl:fl;E(cx,x+w/2,y+h.h/2,w*.42,h.h*.3,'#1d1b2a');E(cx,x+w*.2,y+h.h*.42,6,5.5,'#1d1b2a');
    P(cx,[[x+w*.08,y+h.h*.36],[x-5,y+h.h*.5],[x+w*.1,y+h.h*.55]],'#f2b63c');E(cx,x+w*.18,y+h.h*.38,1.6,1.6,'#ff5a4d');
    P(cx,[[x+w*.35,y+h.h*.45],[x+w*.68,y-5+f],[x+w*.72,y+h.h*.45]],'#34314a');P(cx,[[x+w*.85,y+h.h*.4],[x+w+4,y+h.h*.3],[x+w*.9,y+h.h*.65]],'#1d1b2a')}}
function hindernis(cx,h,t){const{x,y,b}=h;
  if(h.typ==='stein')fels(cx,x,y,b,h.h);else if(h.typ==='doppel'){const s=Math.min(30,b*.42);fels(cx,x,y,s,h.h);fels(cx,x+b-s,y,s,h.h);
    for(let k=x+s-4;k<x+b-s;k+=10)E(cx,k+6,y+h.h-6,7,6,'#828a93')}
  else if(h.typ==='stamm')bambus(cx,x,y,b,h.h);else if(h.typ==='zaun'||h.typ==='holz')zaun(cx,h);else if(h.typ==='vogel')kraehen(cx,h,t);else tanuki(cx,h,t)}
/* Ninja-Fuchs: Beine dehnen sich (Steffi!), Schal flattert, Ducken = flach nach vorne */
function held(cx,z,t,GF){const x=GF.GX,b=GF.GB,y=z.y,d=z.duck,h=d?GF.GHD:GF.GH,lauf=z.boden?Math.sin(z.weg/7):.7;
  const rumpf=d?y+h*.55:y+h*.52,kx=x+b+(d?3:-1),ky=d?y+h*.42:y+9;
  const fuss=(a,s)=>{const fx=a+s*9*lauf,fy=y+h-1+(z.boden?-Math.max(0,s*lauf)*4:7);L(cx,[[a,rumpf+3],[(a+fx)/2+s*2,(rumpf+fy)/2+3],[fx,fy]],'#c85a18',4.5);E(cx,fx+2,fy,4.5,2.8,'#2a1a14')};
  if(!d){fuss(x+6,-1);fuss(x+b-7,1)}else for(const a of [x+4,x+b-4])E(cx,a+lauf*4,y+h-2,6,3,'#2a1a14');
  const s=Math.sin(t*11)*4;                                                                      // Schwanz + Schal
  E(cx,x-7,rumpf-(d?1:7),13,d?5.5:8,'#e8721f',d?.1:.55+s*.03);E(cx,x-15,rumpf-(d?2:13),6,d?3.5:4.5,'#fff3e2',.55);
  L(cx,[[kx-7,ky+6],[x+2,rumpf-13+s],[x-18,rumpf-10-s]],'#d9382c',4);
  E(cx,x+b/2,rumpf,b/2+3,d?h*.34:h*.2,'#e8721f',d?0:-.12);E(cx,x+b/2+5,rumpf+(d?3:4),b*.3,d?h*.18:h*.11,'#fff3e2');
  P(cx,[[kx-9,ky-4],[kx-8,ky-17],[kx-1,ky-7]],'#e8721f');P(cx,[[kx+1,ky-7],[kx+6,ky-17],[kx+9,ky-3]],'#e8721f');P(cx,[[kx-7,ky-7],[kx-7,ky-13],[kx-3,ky-8]],'#3b2619');
  E(cx,kx,ky,10,8.5,'#e8721f');P(cx,[[kx+3,ky-1],[kx+17,ky+3],[kx+3,ky+8]],'#fff3e2');E(cx,kx+16,ky+3,2.2,2,'#1a1a1a');
  cx.fillStyle='#25304f';cx.fillRect(kx-10,ky-5,20,4.5);L(cx,[[kx-10,ky-3],[kx-17,ky-7+s*.6]],'#25304f',2.5);E(cx,kx+4,ky-.5,1.9,2.2,'#1a1a1a')}
function gedenkstein(cx,x,boden){E(cx,x,boden-19,7,7,'#a9adb3');cx.fillStyle='#9a9ea4';cx.beginPath();cx.roundRect(x-8,boden-14,16,14,5);cx.fill();
  P(cx,[[x-7,boden-13],[x+7,boden-13],[x,boden-4]],'#d9382c')}                                  // kleine Jizo-Figur
W.flucht={hinten,hindernis,held,gedenkstein};
})();
