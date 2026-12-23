// Welten-Baukasten – Segler: Flieger und Tore je Thema (Landschaft aus szene.js). Japan hat eigene (japan/segler.js).
(()=>{
if(!window.Themen||!Themen.an||!window.Welt||!Welt.szene||Welt.segler)return;
const {E,P,L,R,reise}=Welt.szene,[art,a,b]=Welt.spec.flug,[stil,c1,c2]=Welt.spec.tor;
const fluegel=(cx,f,dy)=>P(cx,[[-6,-2],[1,-15-dy],[7,-1]],f);
const auge=(cx,x,y)=>{E(cx,x,y,2.6,2.6,'#fff');E(cx,x+.8,y,1.4,1.4,'#111')};
const FLIEGER={
 papier:cx=>{P(cx,[[16,0],[-14,-11],[-7,0],[-14,10]],a);P(cx,[[16,0],[-7,0],[-14,10]],b);L(cx,[[16,0],[-7,0]],'#fff',1.3)},
 vogel:(cx,f)=>{E(cx,0,1,12,7,a);P(cx,[[-9,0],[-19,-6],[-18,5]],b);E(cx,9,-3,6,6,a);P(cx,[[14,-5],[21,-2],[14,0]],b);auge(cx,11,-5);fluegel(cx,b,f)},
 eule:(cx,f)=>{E(cx,-1,1,11,9,a);E(cx,0,4,7,5,b);E(cx,8,-4,8,7,a);for(const s of [5,12]){E(cx,s,-5,3.6,3.6,'#ffd23f');E(cx,s,-5,1.7,1.7,'#111')}P(cx,[[7,-2],[10,3],[11,-2]],'#e8a030');P(cx,[[3,-9],[4,-15],[8,-10]],a);fluegel(cx,a,f)},
 schmetterling:(cx,f)=>{const k=1-Math.abs(f)/14;for(const [x,y,r] of [[2,-9,9],[-8,-6,7]]){E(cx,x,y*k,r*.8,r*k,a);E(cx,x,y*k,r*.35,r*.4*k,b)}E(cx,0,1,13,3,'#3a2a3a');auge(cx,11,0);L(cx,[[12,-2],[17,-9]],'#3a2a3a',1)},
 fledermaus:(cx,f)=>{P(cx,[[-3,0],[-19,-9-f],[-13,-2],[-9,-7-f/2],[-5,-1],[0,-10-f],[5,0]],b);E(cx,2,2,9,7,a);E(cx,9,-2,6,5.5,a);P(cx,[[6,-6],[7,-13],[10,-7]],a);auge(cx,11,-3)},
 drache:(cx,f)=>{P(cx,[[-10,0],[-22,-4+f/3],[-18,4]],a);E(cx,0,1,12,7,a);E(cx,1,4,8,3,b);E(cx,12,-5,7,5.5,a);P(cx,[[9,-9],[7,-16],[13,-9]],b);auge(cx,13,-6);P(cx,[[-6,-2],[-3,-18-f],[2,-9],[8,-13-f],[7,-1]],b)},
 rakete:(cx,f)=>{P(cx,[[-12,-5],[-24-Math.abs(f),0],[-12,5]],'#ffb000');P(cx,[[-11,-3],[-18-Math.abs(f)/2,0],[-11,3]],'#fff3a0');P(cx,[[-8,-6],[-16,-13],[-2,-6]],b);P(cx,[[-8,6],[-16,13],[-2,6]],b);E(cx,0,0,15,7.5,a);P(cx,[[9,-6],[19,0],[9,6]],b);E(cx,3,0,3.6,3.6,'#3ab0e0')},
 ufo:(cx,f)=>{E(cx,0,-4,8,8,'#bfeaff');E(cx,0,-3,3,4,'#5ae07a');E(cx,0,2,19,6.5,a);for(const x of [-12,-4,4,12])E(cx,x,3,2,2,(x+f>0)?b:'#fff3a0')},
 ballon:(cx)=>{E(cx,0,-8,12,13,a);E(cx,0,-8,5,13,b);L(cx,[[-7,2],[-4,9]],'#6a4a2a',1);L(cx,[[7,2],[4,9]],'#6a4a2a',1);R(cx,-5,8,10,7,'#8a5a30')},
 flugzeug:(cx,f)=>{P(cx,[[-10,-2],[-18,-11],[-6,-3]],b);E(cx,0,0,17,5.5,a);P(cx,[[-3,1],[-10,12],[5,2]],b);for(const x of [-2,3,8])E(cx,x,-1.5,1.4,1.4,'#245a8a');E(cx,18,0,1.6,6+f/3,'#55555590')},
 drohne:(cx,f)=>{R(cx,-9,-3,18,10,a);E(cx,4,2,3,3,b);L(cx,[[-9,-2],[-15,-8]],'#555',2);L(cx,[[9,-2],[15,-8]],'#555',2);for(const x of [-15,15])E(cx,x,-9,7,1.6+Math.abs(f)/8,'#33405590')},
 besen:(cx,f)=>{L(cx,[[-12,5],[18,1]],a,3);P(cx,[[-9,5],[-22,0+f/4],[-21,11]],b);E(cx,0,-3,6,7,'#3a2a7a');E(cx,3,-12,4.5,4.5,'#e8b48a');P(cx,[[-3,-14],[1,-25],[9,-14]],'#3a2a7a');L(cx,[[-4,-3],[-14,-6+f/3]],'#c0302a',3)},
 teppich:(cx,f)=>{cx.fillStyle=a;cx.beginPath();cx.moveTo(-18,3);cx.quadraticCurveTo(-8,-2+f/2,0,3);cx.quadraticCurveTo(9,8-f/2,18,2);cx.lineTo(18,7);cx.quadraticCurveTo(9,13-f/2,0,8);cx.quadraticCurveTo(-8,3+f/2,-18,8);cx.fill();
   L(cx,[[-16,5],[16,4]],b,1.5);E(cx,0,-4,5,7,'#f4ecd8');E(cx,2,-13,4.5,4.5,'#b87a4a');E(cx,2,-17,5,3,b)},
 fisch:(cx,f)=>{P(cx,[[-9,0],[-20,-8+f/3],[-20,8+f/3]],b);E(cx,0,0,14,9,a);P(cx,[[-4,-7],[2,-15],[6,-7]],b);L(cx,[[-2,-7],[-4,7]],'#ffffffb0',2.5);auge(cx,8,-2)}
};
const hintergrund=(cx,WB,WH,FH,t,weg)=>reise(cx,WB,WH,FH,weg,t);
function flieger(cx,t){(FLIEGER[art]||FLIEGER.papier)(cx,Math.sin(t*11)*6)}
/* Pfosten eines Tors, in seiner Art gemustert; der Abschluss (kranz) markiert die Öffnung deutlich */
function tor(cx,x,y1,y2,SB){if(y2<=y1)return;const h=y2-y1,px=x+4,w=SB-8;
  R(cx,px-1.5,y1,w+3,h,'#00000070');R(cx,px,y1,w,h,c1);cx.save();cx.beginPath();cx.rect(px,y1,w,h);cx.clip();
  const je=(d,f)=>{for(let y=y1-(y1%d);y<y2;y+=d)f(y)};
  if(stil==='zucker'||stil==='mast')je(28,y=>P(cx,[[px,y],[px+w,y+20],[px+w,y+32],[px,y+12]],c2));
  else if(stil==='bambus')je(34,y=>{R(cx,px,y,w,5,c2);E(cx,px+w-4,y+14,9,3,'#4f9a58',.6)});
  else if(stil==='kaktus')je(16,y=>{for(const u of [8,20,32])L(cx,[[px+u,y],[px+u+3,y-3]],'#fff6',1.3);R(cx,px+13,y,3,16,c2)});
  else if(stil==='stein'||stil==='saeule'){for(let u=px+7;u<px+w-3;u+=10)R(cx,u,y1,3,h,c2);je(52,y=>R(cx,px,y,w,4,c2))}
  else if(stil==='eis')je(30,y=>{P(cx,[[px,y],[px+w*.6,y+14],[px,y+24]],'#ffffffa0');L(cx,[[px+w,y],[px+w*.5,y+28]],c2,2)});
  else if(stil==='rohr'){R(cx,px+6,y1,7,h,'#ffffff70');je(46,y=>{R(cx,px,y,w,8,'#0003');for(const u of [6,w-6])E(cx,px+u,y+4,2,2,c2)})}
  else if(stil==='neon'){R(cx,px+4,y1,w-8,h,'#0c0620');je(22,y=>R(cx,px+9,y,w-18,9,c2))}
  else if(stil==='koralle')je(24,y=>{E(cx,px+2,y,8,8,c2);E(cx,px+w-2,y+12,9,9,c2);E(cx,px+w/2,y+6,3,3,'#fff6')});
  else if(stil==='kloetze')je(40,y=>{R(cx,px,y,w,20,c2);E(cx,px+w/2,y+10,6,6,'#ffd23f')});
  else{for(let u=px+9;u<px+w;u+=12)R(cx,u,y1,2.5,h,c2);je(48,y=>E(cx,px+w*.55,y+18,4,6,c2))}
  R(cx,px+w-8,y1,8,h,'#00000030');cx.restore()}
function kranz(cx,x,y,SB,oben){const oy=oben?y-10:y;cx.fillStyle=c2;cx.beginPath();cx.roundRect(x-4,oy,SB+8,10,3);cx.fill();cx.strokeStyle='#000000a0';cx.lineWidth=1.5;cx.stroke();
  R(cx,x,oy+4,SB,2.5,c1)}
function bruch(cx,x,y,w){cx.save();cx.translate(x,y);cx.rotate(w);P(cx,[[-9,3],[-3,-6],[2,0],[9,-3],[5,4]],a);P(cx,[[-3,-6],[0,-1],[2,0]],b);cx.restore()}
Welt.segler={hintergrund,tor,kranz,flieger,bruch};
})();
