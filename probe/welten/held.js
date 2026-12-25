// Welten-Baukasten – Hauptfigur (Mensch, Tier oder Roboter) mit Beinen, die sich beim Rennen dehnen
(()=>{
if(!window.Themen||!Themen.an||!window.Welt||!Welt.szene)return;
const {E,P,L,R}=Welt.szene,[art,haut,kleid,kopf,kf]=Welt.spec.held;
function kopfschmuck(cx,x,y){
  const hut=(b,h)=>{R(cx,x-b,y-9,b*2,3.5,kf);R(cx,x-b*.6,y-9-h,b*1.2,h,kf)};
  if(kopf==='cap'){E(cx,x,y-7,9,5,kf);R(cx,x,y-7,14,3,kf)}
  else if(kopf==='pirat'){P(cx,[[x-13,y-7],[x,y-19],[x+13,y-7]],kf);E(cx,x,y-11,2.6,2.6,'#fff')}
  else if(kopf==='cowboy'){hut(14,9)}else if(kopf==='hut'){hut(12,8);R(cx,x-7,y-11,14,2,'#222')}
  else if(kopf==='sombrero'){E(cx,x,y-8,19,3.5,kf);P(cx,[[x-7,y-8],[x,y-21],[x+7,y-8]],kf);R(cx,x-6,y-12,12,2.5,'#e5484d')}
  else if(kopf==='helm'){cx.strokeStyle='#e9edf5';cx.lineWidth=2.5;E(cx,x,y,13,13,kf+'55');cx.beginPath();cx.arc(x,y,13,0,7);cx.stroke()}
  else if(kopf==='ritter'){E(cx,x,y-4,10.5,9,kf);R(cx,x-1,y-4,12,3,'#222');L(cx,[[x,y-13],[x-8,y-19],[x-15,y-15]],'#e5484d',4)}
  else if(kopf==='wikinger'){E(cx,x,y-6,10,6,kf);for(const s of [-1,1])P(cx,[[x+s*8,y-8],[x+s*17,y-18],[x+s*11,y-4]],'#f4ecd8');E(cx,x+2,y+8,8,7,'#c8782a')}
  else if(kopf==='koch'){R(cx,x-7,y-16,14,9,kf);for(const s of [-6,0,6])E(cx,x+s,y-17,5,5,kf)}
  else if(kopf==='zauber'){P(cx,[[x-12,y-7],[x-4,y-28],[x+10,y-7]],kf);E(cx,x-1,y-15,2,2,'#ffd23f')}
  else if(kopf==='narr'){for(const [a,b] of [[-13,-15],[0,-22],[13,-15]]){P(cx,[[x-7,y-6],[x+a,y+b],[x+7,y-6]],kf);E(cx,x+a,y+b,2.6,2.6,'#ffd23f')}}
  else if(kopf==='turban'){E(cx,x,y-8,11,7,kf);E(cx,x+2,y-13,6,4,kf);E(cx,x+8,y-8,2,2,'#ffd23f')}
  else if(kopf==='federn'){R(cx,x-9,y-8,18,3,'#7a4a24');for(const [a,f] of [[-7,kf],[0,'#ffd23f'],[7,'#2ca05a']])E(cx,x+a,y-15,2.6,8,f,a*.05)}
  else if(kopf==='maske'){R(cx,x-9,y-4,19,6,kf);E(cx,x+4,y-1,2,2,'#fff')}
  else if(kopf==='grubenhelm'){E(cx,x,y-6,11,7,kf);R(cx,x-11,y-6,22,2.5,kf);E(cx,x+9,y-9,3.5,3.5,'#fff6c0')}
  else if(kopf==='blume'){for(let i=0;i<5;i++)E(cx,x-6+Math.cos(i*1.26)*4,y-9+Math.sin(i*1.26)*4,3,3,kf);E(cx,x-6,y-9,2,2,'#ffd23f')}
  else if(kopf==='afro'){for(const [a,b] of [[-8,-4],[-5,-11],[3,-12],[9,-7],[-10,3]])E(cx,x+a,y+b,6,6,kf)}
  else if(kopf==='antenne'){L(cx,[[x,y-8],[x+3,y-18]],'#555',2);E(cx,x+3,y-19,3,3,kf)}
}
function ohren(cx,x,y,t){
  if(kopf==='spitz')for(const s of [-1,1])P(cx,[[x+s*9,y-3],[x+s*8,y-17],[x+s*1,y-8]],kf);
  else if(kopf==='rund')for(const s of [-1,1]){E(cx,x+s*8,y-8,4.5,4.5,kf);E(cx,x+s*8,y-8,2,2,'#e8a0a0')}
  else if(kopf==='lang')for(const s of [-1,1])E(cx,x+s*4-3,y-16,3,10,kf,s*.18-.35+Math.sin(t*12)*.06);
  else if(kopf==='horn'){P(cx,[[x+1,y-7],[x+9,y-22],[x+7,y-6]],kf);for(const s of [0,1,2])E(cx,x-6-s*2,y-5+s*5,4,4,['#ff7ab0','#a060f0','#60c0f0'][s]);P(cx,[[x-7,y-4],[x-5,y-14],[x-1,y-7]],haut)}
  else if(kopf==='zacken')for(const s of [0,1,2])P(cx,[[x-9+s*6,y-6],[x-7+s*6,y-14],[x-3+s*6,y-8]],kf);
  else if(kopf==='flosse')P(cx,[[x-8,y-5],[x-4,y-18],[x+5,y-7]],kf);
}
/* z = Spielzustand (y, duck, boden, weg), t = Zeit; wie in der Flucht: Kasten x..x+GB, Höhe GH bzw. GHD */
function held(cx,z,t,GF){
  const x=GF.GX,b=GF.GB,d=z.duck,h=d?GF.GHD:GF.GH,boden=z.y+h-1,S=Lauf.stand(z),lauf=S.a.dx,y=z.y+(d?0:S.wipp);
  const rumpf=d?y+h*.56:y+h*.55,kx=x+b+(d?2:-3),ky=d?y+h*.4:y+10,bein=art==='t'?haut:art==='r'?'#5a6470':'#33405c';
  const fuss=(f,farbe)=>Lauf.bein(cx,x+b/2,rumpf+4,x+b/2+f.dx*13,boden-f.hub*9+(z.boden?0:3),farbe,5,'#241a14');
  if(!d){fuss(S.b,bein);cx.save();cx.globalAlpha=.3;fuss(S.b,'#000');cx.restore();                       // hinteres Bein dunkler
    if(art!=='t')L(cx,[[x+b/2,ky+13],[x+b/2-7*lauf-2,ky+19],[x+b/2-13*lauf,ky+17-Math.max(0,-lauf)*3]],kleid,3.5);   // hinterer Arm
    fuss(S.a,bein)}else for(const [a,f] of [[x+4,S.a],[x+b-6,S.b]])E(cx,a+f.dx*5,boden-1-f.hub*3,6,3,'#241a14');
  if(art==='t'){E(cx,x-4,rumpf-(d?1:6),11,d?4.5:6,kopf==='flosse'?kf:haut,d?.1:.6+Math.sin(t*11)*.1);E(cx,x+b/2,rumpf,b/2+3,d?h*.34:h*.21,haut,d?0:-.1);E(cx,x+b/2+5,rumpf+3,b*.3,d?h*.18:h*.12,kleid)}
  else{const rw=d?b/2+3:b*.34;cx.fillStyle=kleid;cx.beginPath();cx.roundRect(x+b/2-rw,d?y+h*.3:ky+7,rw*2,d?h*.55:rumpf-ky+2,6);cx.fill();
    L(cx,[[x+b/2+2,d?rumpf:ky+13],[x+b/2+11+lauf*4,(d?rumpf:ky+20)],[x+b/2+15+lauf*7,(d?rumpf+4:ky+15)]],kleid,4);E(cx,x+b/2+16+lauf*7,d?rumpf+4:ky+15,3,3,haut)}
  if(art==='r'){cx.fillStyle=haut;cx.beginPath();cx.roundRect(kx-10,ky-9,21,18,4);cx.fill();R(cx,kx-4,ky-4,14,6,'#10202c');E(cx,kx+5,ky-1,2.2,2.2,kf);E(cx,x+b/2,rumpf-3,3,3,kf);kopfschmuck(cx,kx,ky)}
  else if(art==='t'){ohren(cx,kx,ky,t);E(cx,kx,ky,11,9.5,haut);E(cx,kx+8,ky+3,6.5,4.5,kleid);E(cx,kx+13,ky+1.5,2.4,2,'#1a1a1a');E(cx,kx+4,ky-2,2,2.4,'#1a1a1a');E(cx,kx+4.6,ky-2.8,.7,.7,'#fff')}
  else{E(cx,kx,ky,9.5,9.5,haut);E(cx,kx+5,ky-1,1.7,2,'#1a1a1a');L(cx,[[kx+3,ky+5],[kx+7,ky+4]],'#7a3020',1.3);kopfschmuck(cx,kx,ky)}
}
Welt.held=held;
})();
