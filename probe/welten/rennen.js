// Welten-Baukasten – Flucht je Thema (Hindernisse, Figur) und Fang (Hintergrund, Figur mit Korb). Japan: japan/flucht.js.
(()=>{
if(!window.Themen||!Themen.an||!window.Welt||!Welt.szene)return;
const {E,P,L,R,malen}=Welt.szene,[stein,stamm,latte,vogel]=Welt.spec.hind;
const hinten=(cx,WB,WH,BODEN,off,t)=>malen(cx,WB,WH,BODEN,off,t);
const rand=cx=>{cx.strokeStyle='#000000a0';cx.lineWidth=1.6;cx.stroke()};   // Hindernisse auf jedem Hintergrund gut sichtbar
function fels(cx,x,y,b,h){E(cx,x+b/2,y+h*.55,b/2,h*.55,stein);rand(cx);E(cx,x+b*.38,y+h*.34,b*.2,h*.18,'#ffffff60',-.4);E(cx,x+b*.62,y+h*.72,b*.18,h*.14,'#00000040')}
function rolle(cx,x,y,b,h){const r=h/2;cx.fillStyle=stamm;cx.beginPath();cx.roundRect(x,y,b,h,r*.7);cx.fill();rand(cx);for(let k=x+16;k<x+b-8;k+=18)R(cx,k,y+2,3,h-4,'#00000038');
  R(cx,x+5,y+4,b-10,3,'#ffffff60');E(cx,x+r*.6,y+r,r*.55,r*.8,'#f0dfae');E(cx,x+r*.6,y+r,r*.25,r*.4,stamm)}
function zaun(cx,h){const{x,y,b,h:hh}=h,n=Math.max(2,Math.round(b/12));for(let i=0;i<n;i++){const px=x+i*b/n;P(cx,[[px+1,y+hh],[px+1,y+7],[px+b/n/2,y],[px+b/n-1,y+7],[px+b/n-1,y+hh]],latte);rand(cx)}
  for(const f of [.32,.7])R(cx,x-2,y+hh*f,b+4,4,'#00000070')}
function tier(cx,h,t){const g=Math.min(h.b,h.h)*1.15;E(cx,h.x+h.b/2,h.y+h.h-3,h.b/2,4,'#00000050');Themen.male(cx,'wurm',h.x+h.b/2,h.y+h.h/2+Math.abs(Math.sin(t*8))*-3,g)}
function schwarm(cx,h,t){const fl=Math.sin(t*16)*7,n=Math.max(1,Math.round(h.b/34)),w=h.b/n;
  for(let i=0;i<n;i++){const x=h.x+i*w,y=h.y+(i%2)*3,f=i%2?-fl:fl,m=y+h.h/2;E(cx,x+w/2,m,w*.42,h.h*.32,vogel);rand(cx);E(cx,x+w*.2,m-2,6,5.5,vogel);
    P(cx,[[x+w*.06,m-4],[x-6,m-1],[x+w*.08,m+2]],'#ffb000');E(cx,x+w*.18,m-4,2,2,'#fff');E(cx,x+w*.16,m-4,1,1,'#111');P(cx,[[x+w*.35,m-2],[x+w*.68,y-6+f],[x+w*.74,m-2]],vogel);rand(cx)}}
function hindernis(cx,h,t){const{x,y,b}=h;
  if(h.typ==='stein')fels(cx,x,y,b,h.h);
  else if(h.typ==='doppel'){const s=Math.min(30,b*.42);for(let k=x+s-4;k<x+b-s;k+=10)E(cx,k+6,y+h.h-6,7,6,stein);fels(cx,x,y,s,h.h);fels(cx,x+b-s,y,s,h.h)}
  else if(h.typ==='stamm')rolle(cx,x,y,b,h.h);else if(h.typ==='zaun'||h.typ==='holz')zaun(cx,h);else if(h.typ==='vogel')schwarm(cx,h,t);else tier(cx,h,t)}
function gedenkstein(cx,x,boden){cx.fillStyle='#a9adb3';cx.beginPath();cx.roundRect(x-7,boden-19,14,19,7);cx.fill();rand(cx);R(cx,x-1,boden-15,2,9,'#444');R(cx,x-4,boden-12,8,2,'#444')}
Welt.flucht=Welt.flucht||{hinten,hindernis,held:Welt.held,gedenkstein};
})();
