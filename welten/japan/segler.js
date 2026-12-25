// Welt Japan – Segler: Abendhimmel mit Sonne, Fuji, Pagode und Kirschblüten; Tore aus rotem Lack; Flieger = Papierkranich
(()=>{
if(!window.Themen||Themen.id!=='japan')return;
const W=window.Welt=window.Welt||{};
const P=(cx,pts,f)=>{cx.fillStyle=f;cx.beginPath();pts.forEach(([x,y],i)=>i?cx.lineTo(x,y):cx.moveTo(x,y));cx.closePath();cx.fill()};
const E=(cx,x,y,rx,ry,f,rot=0)=>{cx.fillStyle=f;cx.beginPath();cx.ellipse(x,y,rx,ry,rot,0,7);cx.fill()};
const lauf=(off,tempo,breite)=>-((off*tempo)%breite);
function wolke(cx,x,y,g){[[0,0,22,7],[16,-5,16,7],[32,0,24,7]].forEach(([a,b,rx,ry])=>E(cx,x+a*g,y+b*g,rx*g,ry*g,'#ffffffa8'))}
function pagode(cx,x,fuss){cx.fillStyle='#3a1f3f';
  for(let i=0;i<3;i++){const y=fuss-22-i*20,b=23-i*5;cx.fillRect(x-b*.55,y,b*1.1,20);
    P(cx,[[x-b-7,y+3],[x-b*.5,y-6],[x+b*.5,y-6],[x+b+7,y+3],[x+b,y+4],[x-b,y+4]],'#3a1f3f');cx.fillStyle='#ffd27a';cx.fillRect(x-3,y+8,6,7);cx.fillStyle='#3a1f3f'}
  cx.fillRect(x-1,fuss-90,2,16)}
function kirschbaum(cx,x,fuss,g){cx.strokeStyle='#4a2a22';cx.lineWidth=4*g;cx.beginPath();cx.moveTo(x,fuss);cx.quadraticCurveTo(x-4*g,fuss-18*g,x+3*g,fuss-30*g);cx.stroke();
  [[-12,-30,13],[4,-42,15],[16,-30,12],[0,-28,12]].forEach(([a,b,r])=>E(cx,x+a*g,fuss+b*g,r*g,r*.8*g,'#f4a6c0'));
  [[-8,-36],[8,-46],[18,-33],[-2,-30]].forEach(([a,b])=>E(cx,x+a*g,fuss+b*g,3*g,3*g,'#ffd9e5'))}
function hintergrund(cx,WB,WH,FH,t,weg){
  const g=cx.createLinearGradient(0,0,0,FH);g.addColorStop(0,'#35245f');g.addColorStop(.5,'#c45b86');g.addColorStop(1,'#ffc58a');cx.fillStyle=g;cx.fillRect(0,0,WB,WH);
  E(cx,268,150,52,52,'#ff5a4d');for(const [y,h] of [[168,3],[180,4],[192,5]]){cx.fillStyle='#e9937f';cx.fillRect(210,y,120,h)}   // untergehende Sonne
  wolke(cx,lauf(t,6,460)+400,60,1);wolke(cx,lauf(t+40,9,460)+420,112,.7);
  P(cx,[[-10,FH-40],[120,150],[142,142],[160,150],[300,FH-40]],'#5b4a86');                                          // Fuji mit Schneekappe
  P(cx,[[91,190],[120,150],[142,142],[160,150],[192,190],[175,182],[163,196],[148,180],[132,198],[118,182],[104,192]],'#f6f0ff');
  for(let x=lauf(weg,.08,190)-20;x<WB+100;x+=190)E(cx,x+60,FH-18,120,46,'#4a2f63');                                     // Hügel
  for(let x=lauf(weg,.22,420);x<WB+60;x+=420){pagode(cx,x+300,FH-30);kirschbaum(cx,x+90,FH-14,1);kirschbaum(cx,x+135,FH-8,.7)}
  for(let i=0;i<16;i++){const x=((i*89-t*(30+i%3*14))%(WB+40)+WB+40)%(WB+40)-20,y=(i*53+t*(18+i%4*6))%FH;E(cx,x,y,3.6,2.1,'#ffd3e1',i+t*2)}   // Blütenblätter
  cx.fillStyle='#2f4a5e';cx.fillRect(0,FH,WB,WH-FH);cx.strokeStyle='#8fd0d0';cx.lineWidth=1.2;                        // Teich mit Wellen
  for(let y=0;y<2;y++)for(let x=lauf(weg,1,24)-12;x<WB+24;x+=24){cx.beginPath();cx.arc(x+y*12,FH+12+y*11,10,Math.PI,0);cx.stroke()}
  cx.fillStyle='#8e2a22';cx.fillRect(0,FH,WB,3);
}
/* Tor-Pfosten: roter Lack mit dunklen Ringen; an der Öffnung ein geschwungener Balken wie beim Torii.
   Alles genau auf der Trefferfläche x … x+SB, nichts ragt in die Lücke (Josef 25.12.) */
function tor(cx,x,y1,y2,SB){if(y2<=y1)return;cx.fillStyle='#d9382c';cx.fillRect(x,y1,SB,y2-y1);
  cx.fillStyle='#ff7a63';cx.fillRect(x+6,y1,6,y2-y1);cx.fillStyle='#8e1d18';cx.fillRect(x+SB-11,y1,11,y2-y1);
  cx.fillStyle='#2a1512';for(let y=y1+34;y<y2-20;y+=46)cx.fillRect(x,y,SB,5)}
function kranz(cx,x,y,SB,oben){const d=oben?-1:1;cx.fillStyle='#2a1512';cx.beginPath();cx.moveTo(x,y);cx.lineTo(x+SB,y);
  cx.lineTo(x+SB,y+d*11);cx.quadraticCurveTo(x+SB/2,y+d*7,x,y+d*11);cx.closePath();cx.fill();cx.fillStyle='#f2b63c';cx.fillRect(x+3,y+d*4-1.5,SB-6,3)}
/* Papierkranich: Flügel schlagen */
function flieger(cx,t){const f=Math.sin(t*9)*7;
  P(cx,[[-4,0],[-2,-15-f],[9,-1]],'#d9d3e8');P(cx,[[-12,1],[2,-4],[12,0],[2,6]],'#ffffff');
  P(cx,[[-12,1],[-19,-10],[-6,-1]],'#eae4f6');P(cx,[[9,-1],[17,-11],[14,1]],'#ffffff');P(cx,[[17,-11],[24,-7],[16,-7]],'#e5484d');
  P(cx,[[-6,0],[0,-17-f],[6,1]],'#ffffff');P(cx,[[-2,-8-f*.5],[0,-17-f],[2,-7-f*.5]],'#e5484d');
  cx.strokeStyle='#6d5a8c';cx.lineWidth=.7;cx.beginPath();cx.moveTo(-12,1);cx.lineTo(12,0);cx.moveTo(0,-17-f);cx.lineTo(1,2);cx.stroke()}
function bruch(cx,x,y,a){cx.save();cx.translate(x,y);cx.rotate(a);P(cx,[[-8,3],[-2,-6],[3,0],[9,-3],[5,4]],'#f1ecf8');P(cx,[[-2,-6],[1,-1],[3,0]],'#e5484d');cx.restore()}
W.segler={hintergrund,tor,kranz,flieger,bruch};
})();
