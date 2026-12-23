// Welten-Baukasten – Landschaft (Himmel, Gestirn, Ferne, Teilchen, Boden) für alle Themen. Auch Bild in der Kopfzeile jeder Spielseite.
(()=>{
if(!window.Themen||!Themen.an||!window.Welt||!Welt.spec)return;
const S=Welt.spec;
const E=(cx,x,y,rx,ry,f,rot=0)=>{cx.fillStyle=f;cx.beginPath();cx.ellipse(x,y,Math.abs(rx),Math.abs(ry),rot,0,7);cx.fill()};
const P=(cx,pts,f)=>{cx.fillStyle=f;cx.beginPath();pts.forEach(([x,y],i)=>i?cx.lineTo(x,y):cx.moveTo(x,y));cx.closePath();cx.fill()};
const L=(cx,pts,f,b)=>{cx.strokeStyle=f;cx.lineWidth=b;cx.lineCap='round';cx.lineJoin='round';cx.beginPath();pts.forEach(([x,y],i)=>i?cx.lineTo(x,y):cx.moveTo(x,y));cx.stroke()};
const R=(cx,x,y,w,h,f)=>{cx.fillStyle=f;cx.fillRect(x,y,w,h)};
const mod=(a,n)=>((a%n)+n)%n;
function gestirn(cx,x,y,r,oben){const [art,f]=S.gestirn;if(art==='keine')return;
  E(cx,x,y,r*1.7,r*1.7,f+'30');E(cx,x,y,r,r,f);
  if(art==='mond')E(cx,x+r*.45,y-r*.25,r*.82,r*.82,oben);
  if(art==='planet'){E(cx,x-r*.3,y-r*.3,r*.3,r*.2,'#00000030');L(cx,[[x-r*1.7,y+r*.5],[x+r*1.7,y-r*.5]],'#f6d9a0',3)}
  if(art==='kugel'){L(cx,[[x,0],[x,y-r]],'#999',1.5);for(let i=-2;i<=2;i++){L(cx,[[x-r*.9,y+i*r*.38],[x+r*.9,y+i*r*.38]],'#8a90b080',1);L(cx,[[x+i*r*.38,y-r*.9],[x+i*r*.38,y+r*.9]],'#8a90b080',1)}}}
/* Ferne: ein Muster je 360 Breite, wandert langsam (off) und steht auf der Linie y */
const FERN={
 berge:(c,x,y,f)=>{for(const [a,h] of [[60,110],[190,150],[300,95]]){P(c,[[x+a-90,y],[x+a,y-h],[x+a+90,y]],f);P(c,[[x+a-22,y-h+36],[x+a,y-h],[x+a+22,y-h+36],[x+a+8,y-h+28],[x+a-4,y-h+40],[x+a-12,y-h+30]],'#ffffffd0')}},
 huegel:(c,x,y,f)=>{for(const [a,r,h] of [[60,110,70],[200,130,95],[320,90,55]])E(c,x+a,y,r,h,f);for(const a of [40,150,230,300]){R(c,x+a-2,y-62,4,16,'#00000050');E(c,x+a,y-66,11,13,'#00000030')}},
 meer:(c,x,y,f)=>{R(c,x,y-60,361,60,f);for(let i=0;i<12;i++){const a=x+(i*67)%340,b=y-52+(i*13)%48;L(c,[[a,b],[a+9,b-3],[a+18,b]],'#ffffff80',1.5)}
   P(c,[[x+232,y-44],[x+296,y-44],[x+284,y-32],[x+244,y-32]],'#6a3f22');R(c,x+262,y-96,3,52,'#4a2c18');P(c,[[x+265,y-94],[x+292,y-58],[x+265,y-54]],'#fbf5e6');P(c,[[x+261,y-86],[x+240,y-56],[x+261,y-54]],'#f0e6d0')},
 tafel:(c,x,y,f)=>{for(const [a,w,h] of [[30,70,90],[150,46,130],[240,90,70]]){P(c,[[x+a-16,y],[x+a,y-h],[x+a+w,y-h],[x+a+w+16,y]],f);R(c,x+a+2,y-h+12,w-4,4,'#00000030')}},
 wald:(c,x,y,f)=>{for(let i=0;i<10;i++){const a=x+i*36+10,h=70+(i*37%5)*16;R(c,a-3,y-h,6,h,'#3a2a1a');E(c,a,y-h,26,20,f);E(c,a+12,y-h+14,18,14,f)}R(c,x,y-34,361,34,f);
   for(let i=0;i<6;i++)L(c,[[x+i*61+20,y-130],[x+i*61+28,y-90],[x+i*61+22,y-70]],'#2a8a44',3)},
 korallen:(c,x,y,f)=>{for(let i=0;i<9;i++){const a=x+i*40+14,h=34+(i*29%4)*14,k=['#e8628a','#ff9a4a','#8a5ad8','#3ac8a0'][i%4];L(c,[[a,y],[a,y-h],[a-10,y-h-16]],k,7);L(c,[[a,y-h*.6],[a+12,y-h-4]],k,6)}
   for(let i=0;i<5;i++)L(c,[[x+i*75+30,y],[x+i*75+22,y-40],[x+i*75+34,y-70],[x+i*75+26,y-100]],'#2a9a6a80',5)},
 burg:(c,x,y,f)=>{E(c,x+180,y+10,200,46,f);for(const [a,w,h] of [[110,34,110],[144,70,76],[214,34,128],[290,22,70]]){R(c,x+a,y-h,w,h,f);for(let k=a;k<a+w-4;k+=10)R(c,x+k,y-h-7,6,7,f);
     P(c,[[x+a-3,y-h-7],[x+a+w/2,y-h-36],[x+a+w+3,y-h-7]],'#00000055');R(c,x+a+w/2-3,y-h+18,6,11,'#ffd76a')}},
 vulkan:(c,x,y,f)=>{P(c,[[x+60,y],[x+160,y-140],[x+200,y-140],[x+320,y]],f);P(c,[[x+160,y-140],[x+200,y-140],[x+192,y-112],[x+184,y-128],[x+172,y-90],[x+166,y-126]],'#ff6a1a');
   for(const [a,b,r] of [[180,158,15],[196,178,20],[216,204,24]])E(c,x+a,y-b,r,r*.8,'#6a5a5a90');E(c,x+40,y,80,40,f)},
 scheune:(c,x,y,f)=>{E(c,x+180,y+20,220,50,'#5a9a3a');R(c,x+70,y-70,76,56,f);P(c,[[x+64,y-70],[x+78,y-96],[x+108,y-108],[x+138,y-96],[x+152,y-70]],'#5a2a20');R(c,x+94,y-44,28,30,'#f4ecd8');L(c,[[x+94,y-44],[x+122,y-14]],f,3);L(c,[[x+122,y-44],[x+94,y-14]],f,3);
   R(c,x+160,y-84,24,70,'#c8ccd4');E(c,x+172,y-84,12,9,'#9aa0aa');for(let a=200;a<360;a+=18){R(c,x+a,y-36,4,22,'#f4ecd8')}R(c,x+200,y-30,160,4,'#f4ecd8')},
 zelt:(c,x,y,f)=>{for(const [a,w,h] of [[90,80,120],[250,60,86]]){P(c,[[x+a-w,y],[x+a-w,y-h*.4],[x+a,y-h],[x+a+w,y-h*.4],[x+a+w,y]],'#fbf0e0');for(let k=-2;k<=2;k+=2)P(c,[[x+a,y-h],[x+a+(k-.5)*w*.4,y-h*.4],[x+a+(k+.5)*w*.4,y-h*.4]],f);
     for(let k=-2;k<=2;k+=2)R(c,x+a+(k-.5)*w*.4,y-h*.4,w*.4,h*.4,f);L(c,[[x+a,y-h],[x+a,y-h-18]],'#333',2);P(c,[[x+a,y-h-18],[x+a+18,y-h-13],[x+a,y-h-8]],'#ffd23f')}
   for(let a=0;a<360;a+=20)E(c,x+a,y-150+Math.sin(a/40)*10,3,3,['#ffd23f','#4ae0ff','#ff5aa0'][a/20%3])},
 stadt:(c,x,y,f)=>{for(let i=0;i<9;i++){const w=30+(i*17%3)*6,h=60+(i*53%6)*18,a=x+i*40;R(c,a,y-h,w,h,f);for(let v=y-h+8;v<y-8;v+=13)for(let k=5;k<w-6;k+=10)if(Math.round(1000+(i*40+k)*7+(v-y)*3)%5<2)R(c,a+k,v,4,6,'#ffdc7a70')}},
 gitter:(c,x,y,f)=>{P(c,[[x,y],[x+60,y-70],[x+110,y-30],[x+180,y-100],[x+260,y-40],[x+310,y-76],[x+360,y]],'#1a0638');L(c,[[x,y],[x+60,y-70],[x+110,y-30],[x+180,y-100],[x+260,y-40],[x+310,y-76],[x+360,y]],f,2);
   for(const v of [6,16,30])L(c,[[x,y-v],[x+360,y-v]],f+'70',1);for(let a=0;a<=360;a+=30)L(c,[[x+a,y-36],[x+a,y]],f+'70',1)},
 dorf:(c,x,y,f)=>{E(c,x+180,y+26,230,66,'#7a9a4a');for(const [a,w,h] of [[30,44,62],[82,36,84],[130,54,52],[230,40,70],[280,50,56]]){R(c,x+a,y-h,w,h,'#f0d8b0');P(c,[[x+a-5,y-h],[x+a+w/2,y-h-24],[x+a+w+5,y-h]],f);R(c,x+a+8,y-h+10,9,12,'#4a7a9a');R(c,x+a+w-18,y-h+10,9,12,'#4a7a9a')}
   for(const a of [120,200,340])E(c,x+a,y-40,8,34,'#2c5a34')},
 duenen:(c,x,y,f)=>{E(c,x+80,y+16,150,72,f);E(c,x+270,y+22,140,54,f);P(c,[[x+180,y-52],[x+222,y-106],[x+264,y-52]],'#b86a28');P(c,[[x+222,y-106],[x+264,y-52],[x+236,y-52]],'#8a4a18');
   L(c,[[x+44,y-52],[x+48,y-96]],'#7a5a28',5);for(const a of [-1,-.4,.3,1])L(c,[[x+48,y-96],[x+48+a*26,y-106+Math.abs(a)*14]],'#3a8a4a',5)},
 pilzwald:(c,x,y,f)=>{for(const [a,h,r,k] of [[40,80,34,'#d9486a'],[130,130,46,'#8a4ac0'],[230,66,26,'#e88a3a'],[310,110,38,'#3a9ac0']]){R(c,x+a-7,y-h,14,h,'#e8dcc8');c.fillStyle=k;c.beginPath();c.ellipse(x+a,y-h,r,r*.66,0,Math.PI,7);c.fill();for(const [u,v] of [[-.45,-.25],[.2,-.4],[.55,-.15]])E(c,x+a+u*r,y-h+v*r,r*.1,r*.08,'#ffffffc0')}R(c,x,y-20,361,20,f)},
 tannen:(c,x,y,f)=>{for(let i=0;i<13;i++){const a=x+i*28+8,h=58+(i*41%5)*16;for(let k=0;k<3;k++)P(c,[[a-22+k*4,y-k*h*.24],[a,y-h*.5-k*h*.25],[a+22-k*4,y-k*h*.24]],f)}},
 eis:(c,x,y,f)=>{for(const [a,w,h] of [[20,70,80],[110,100,130],[260,80,66]]){P(c,[[x+a,y],[x+a+w*.3,y-h],[x+a+w*.55,y-h*.7],[x+a+w*.7,y-h*.95],[x+a+w,y]],f);P(c,[[x+a+w*.3,y-h],[x+a+w*.55,y-h*.7],[x+a+w*.4,y]],'#ffffffa0')}
   c.fillStyle='#f4faff';c.beginPath();c.ellipse(x+232,y,28,26,0,Math.PI,7);c.fill();E(c,x+232,y-6,8,10,'#2a4a6a')},
 fjord:(c,x,y,f)=>{P(c,[[x,y],[x,y-130],[x+50,y-160],[x+110,y-50],[x+150,y]],f);P(c,[[x+210,y],[x+270,y-120],[x+320,y-90],[x+360,y-130],[x+360,y]],f);R(c,x,y-34,361,34,'#2a6a8a');
   P(c,[[x+160,y-34],[x+222,y-34],[x+208,y-20],[x+174,y-20]],'#5a3418');R(c,x+190,y-76,3,42,'#3a2010');R(c,x+170,y-72,44,26,'#f4ecd8');for(const a of [174,190,206])R(c,x+a,y-72,8,26,'#c0302a')},
 savanne:(c,x,y,f)=>{E(c,x+180,y+30,240,50,'#a8802a');for(const [a,h] of [[60,80],[250,108]]){L(c,[[x+a,y],[x+a+4,y-h*.6],[x+a-18,y-h]],f,6);L(c,[[x+a+4,y-h*.6],[x+a+22,y-h]],f,5);E(c,x+a,y-h-4,48,13,'#4a5a1a')}
   L(c,[[x+160,y-14],[x+162,y-66],[x+174,y-84]],'#8a5a1a',6);E(c,x+176,y-87,9,6,'#8a5a1a');E(c,x+154,y-34,18,13,'#8a5a1a')},
 stollen:(c,x,y,f)=>{R(c,x,y-170,361,170,f);for(let i=0;i<22;i++)E(c,x+(i*83%350)+5,y-12-(i*47%150),9+i%3*4,7+i%2*3,'#00000035');
   for(let i=0;i<9;i++){const a=x+(i*131%340)+10,b=y-20-(i*59%130);P(c,[[a,b-6],[a+5,b],[a,b+6],[a-5,b]],['#4ae0ff','#ffd23f','#ff5a8a'][i%3])}
   for(const a of [40,220]){R(c,x+a,y-150,10,150,'#7a4e26');R(c,x+a+110,y-150,10,150,'#7a4e26');R(c,x+a-6,y-160,132,12,'#8a5a2c');E(c,x+a+60,y-136,7,9,'#ffd060')}},
 kloetze:(c,x,y,f)=>{for(const [a,b,k] of [[30,0,f],[76,0,'#2a7ad0'],[53,44,'#ffd23f'],[210,0,'#2ca05a'],[256,0,'#ffd23f'],[256,44,f],[256,88,'#2a7ad0']]){R(c,x+a,y-44-b,42,42,k);R(c,x+a+6,y-38-b,30,30,'#ffffff35')}
   P(c,[[x+130,y],[x+160,y-90],[x+190,y]],'#8a5ad0');E(c,x+160,y-94,9,9,f)}
};
function fern(cx,WB,y,off){const [art,f]=S.fern,zeichne=FERN[art];if(!zeichne)return;for(let x=-mod(off,360);x<WB;x+=360)zeichne(cx,x,y,f)}
function teilchen(cx,WB,H,t){const [art,f]=S.teilchen;if(art==='keine')return;
  for(let i=0;i<18;i++){const v=18+i%4*9,hoch=art==='blase'||art==='dampf',ruhig=art==='stern';
    const x=mod(i*89-t*(ruhig?4:14+i%3*9),WB+30)-15,y=mod(ruhig?i*53:i*53+t*v*(hoch?-1:art==='regen'?6:art==='staub'?.2:1),H);
    if(art==='blase'){cx.strokeStyle=f+'b0';cx.lineWidth=1.2;cx.beginPath();cx.arc(x,y,2+i%3*1.6,0,7);cx.stroke()}
    else if(art==='regen')L(cx,[[x,y],[x-3,y+11]],f+'90',1.2);
    else if(art==='dampf')E(cx,x,y,5+i%4*3,4+i%4*2,f+'55');
    else if(art==='stern'){const a=1.4+Math.sin(t*3+i)*.8;R(cx,x,y,a,a,f)}
    else if(art==='flocke')E(cx,x,y,1.4+i%3*.7,1.4+i%3*.7,f);
    else if(art==='konfetti'){cx.save();cx.translate(x,y);cx.rotate(t*3+i);R(cx,-3,-1.5,6,3,[f,'#ff5aa0','#4ae0ff','#7ae05a'][i%4]);cx.restore()}
    else if(art==='funke'){E(cx,x,y,3.5,3.5,f+'40');E(cx,x,y,1.3,1.3,f)}
    else if(art==='staub')E(cx,x,y,2.2,1.2,f+'90');
    else E(cx,x,y,3.8,2.2,f,i+t*2)}}
/* ganze Landschaft: bis zur Linie boden, darunter der Boden bis WH */
function malen(cx,WB,WH,boden,off,t,extra){
  const [o,u]=S.himmel,g=cx.createLinearGradient(0,0,0,boden);g.addColorStop(0,o);g.addColorStop(1,u);cx.fillStyle=g;cx.fillRect(0,0,WB,WH);
  gestirn(cx,WB-66,Math.min(66,boden*.3),Math.min(26,boden*.12),o);
  fern(cx,WB,boden,off*.2);if(extra)extra();teilchen(cx,WB,boden-6,t);
  R(cx,0,boden-3,WB,WH-boden+3,S.boden[1]);R(cx,0,boden-3,WB,8,S.boden[0]);
  for(let x=-mod(off,44);x<WB;x+=44){E(cx,x+8,boden+14,6,2.5,S.boden[0]);E(cx,x+28,boden+27,9,3,'#00000025')}
}
/* Reise (Josef 23.12.2026, Segler): endlose Landschaft in zwei Ebenen, viel langsamer als die Hindernisse; der Boden
   läuft gleich schnell wie sie. weg = zurückgelegte Strecke. Kacheln abwechselnd gespiegelt und verschieden hoch. */
const HOCH=[1,.78,1.12,.9,.66,1.04,.84];
function ebene(cx,WB,boden,weg,breit,hoch,dazu){const [art,f]=S.fern,zeichne=FERN[art];if(!zeichne)return;const W=360*breit,pos=weg+dazu;
  for(let k=Math.floor(pos/W);k*W-pos<WB;k++){const spiegel=k%2!==0;cx.save();cx.translate(k*W-pos+(spiegel?W:0),boden);
    cx.scale(spiegel?-breit:breit,hoch*HOCH[mod(k,HOCH.length)]);zeichne(cx,0,0,f);cx.restore()}}
function reise(cx,WB,WH,boden,weg,t){
  const [o,u]=S.himmel,g=cx.createLinearGradient(0,0,0,boden);g.addColorStop(0,o);g.addColorStop(1,u);cx.fillStyle=g;cx.fillRect(0,0,WB,WH);
  gestirn(cx,WB-66,Math.min(66,boden*.3),Math.min(26,boden*.12),o);
  if(!FERN[S.fern[0]])for(let i=0;i<40;i++){const x=mod(i*97-weg*(i%2?.05:.1),WB),y=(i*61)%(boden-20);R(cx,x,y,1.5+i%2,1.5+i%2,'#ffffffb0')}
  cx.save();cx.globalAlpha=.45;ebene(cx,WB,boden-48,weg*.07,.62,.62,140);cx.restore();
  cx.save();cx.globalAlpha=.78;ebene(cx,WB,boden,weg*.22,1,.92,0);cx.restore();      // etwas blasser: ruhiger, Figur bleibt vorn
  teilchen(cx,WB,boden-6,t);
  R(cx,0,boden-3,WB,WH-boden+3,S.boden[1]);R(cx,0,boden-3,WB,8,S.boden[0]);
  for(let x=-mod(weg,44);x<WB;x+=44){E(cx,x+8,boden+14,6,2.5,S.boden[0]);E(cx,x+28,boden+27,9,3,'#00000025')}
}
Welt.szene={malen,reise,E,P,L,R,mod};
/* Kopfzeile jeder Spielseite: ein Stück der Landschaft hinter dem Titel */
document.addEventListener('DOMContentLoaded',()=>{const h=document.querySelector('header');if(!h)return;
  const c=document.createElement('canvas');c.width=720;c.height=180;const x=c.getContext('2d');x.scale(1.5,1.5);x.save();x.translate(0,-70);malen(x,480,190,170,40,3);x.restore();
  h.style.setProperty('background-image',`linear-gradient(90deg,#000b,#0006 55%,#0001),url(${c.toDataURL()})`,'important');h.style.backgroundSize='cover';h.style.backgroundPosition='center'});
})();
