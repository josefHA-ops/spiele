// Welten-Baukasten – Wurm je Thema: Schlange, Raupe, Drache, Zug, Roboter, Fischschwarm oder Perlenkette. Japan: japan/wurm.js.
(()=>{
if(!window.Themen||!Themen.an||!window.Welt||!Welt.szene||Welt.wurm)return;
/* Josef 24.12.: in Comic und Wüste ging alles im Boden unter → dort heller Boden, dunkler Wurm, dunkle Steine (Farben bleiben beim Thema) */
const KLAR={comic:{boden:['#f6f5ef','#e6e4da'],wurm:['#17171c','#d9262b'],fels:'#4a4f5c'},
  wueste:{boden:['#fbe9bd','#f3da9c'],wurm:['#8f2414','#1f6f6a'],fels:'#6b4526'}}[Themen.id];
const {E,P,L,R}=Welt.szene,[art]=Welt.spec.wurm,[a,b]=KLAR?KLAR.wurm:Welt.spec.wurm.slice(1),[gras,erde]=KLAR?KLAR.boden:Welt.spec.boden,
  [fels]=KLAR?[KLAR.fels]:Welt.spec.hind;
/* Spielfeld: Kachelboden in den Farben des Themas mit seiner Umgebung darauf (Teilchen und blasse Deko, deutlich blasser als das Futter) */
const [,teil]=Welt.spec.teilchen,HELL=Welt.spec.himmel[0];
function feld(cx,B,H,c){for(let y=0;y<H;y++)for(let x=0;x<B;x++)R(cx,x*c,y*c,c,c,(x+y)%2?erde:gras);
  if(!KLAR){R(cx,0,0,B*c,H*c,'#0004');const g=cx.createLinearGradient(0,0,0,H*c);g.addColorStop(0,HELL+'70');g.addColorStop(1,HELL+'00');R(cx,0,0,B*c,H*c,g)}
  for(let i=0;i<26;i++){const x=(i*7+3)%B,y=(i*11+1)%H;E(cx,x*c+c*.5,y*c+c*.5,c*.14,c*.08,(teil==='#000000'?'#ffffff':teil)+'55',i)}
  cx.save();cx.globalAlpha=.2;[[1,2,'kisten'],[12,5,'chips'],[4,9,'schiff'],[11,14,'kisten'],[2,16,'chips'],[8,3,'schiff']].forEach(([x,y,n])=>Themen.male(cx,n,x*c+c,y*c+c,c*1.7));cx.restore();
  cx.strokeStyle=fels;cx.lineWidth=3;cx.strokeRect(1.5,1.5,B*c-3,H*c-3)}
const futter=(cx,x,y,c)=>{E(cx,x,y,c*.52,c*.52,'#ffffff35');Themen.male(cx,'brezn',x,y,c*.95)};
const extra=(cx,x,y,c)=>{const p=1+.1*Math.sin(performance.now()/130);E(cx,x,y,c*.6*p,c*.6*p,'#ffd54a55');Themen.male(cx,'radieschen',x,y,c*.95)};
function felsen(cx,x,y,c){E(cx,x+c*.5,y+c*.57,c*.48,c*.42,fels);E(cx,x+c*.38,y+c*.38,c*.2,c*.13,'#ffffff60',-.4);E(cx,x+c*.6,y+c*.74,c*.3,c*.14,'#00000040')}
/* von hinten nach vorn; nah = Glieder liegen nebeneinander (nicht über den Rand gesprungen) */
function kriechen(cx,g,c,[dx,dy]){
  const m=([x,y])=>[x*c+c/2,y*c+c/2],n=g.length,zeit=performance.now()/220;
  for(let i=n-1;i>0;i--){const [x,y]=m(g[i]),[vx,vy]=m(g[i-1]),nah=Math.abs(vx-x)+Math.abs(vy-y)<c*1.5,w=Math.atan2(vy-y,vx-x),ende=i>n-4?.34+(n-1-i)*.05:.47,f=i%2?a:b;
    cx.save();cx.translate(x,y);cx.rotate(nah?w:0);
    if(art==='zug'){cx.fillStyle=f;cx.beginPath();cx.roundRect(-c*.46,-c*.4,c*.92,c*.8,c*.14);cx.fill();R(cx,-c*.26,-c*.22,c*.52,c*.44,'#fff3b0');R(cx,-c*.03,-c*.22,c*.06,c*.44,f);for(const s of [-1,1])for(const u of [-.26,.26])E(cx,u*c,s*c*.42,c*.12,c*.09,'#222')}
    else if(art==='roboter'){cx.fillStyle=f;cx.beginPath();cx.roundRect(-c*ende,-c*ende,c*ende*2,c*ende*2,c*.12);cx.fill();R(cx,-c*.14,-c*.14,c*.28,c*.28,'#10202c');E(cx,0,0,c*.07,c*.07,(i+(zeit|0))%3?'#5affc0':'#ff5a5a')}
    else if(art==='fische'){const s=Math.sin(zeit*2+i)*c*.08;P(cx,[[-c*.2,s],[-c*.52,-c*.3+s],[-c*.52,c*.3+s]],b);E(cx,0,s,c*.4,c*.3,a);E(cx,c*.2,-c*.07+s,c*.08,c*.08,'#fff');E(cx,c*.22,-c*.07+s,c*.04,c*.04,'#111')}
    else if(art==='raupe'){for(const s of [-1,1])E(cx,Math.sin(zeit*2+i)*c*.1,s*c*.4,c*.12,c*.1,'#2a1a14');E(cx,0,0,c*(ende+.04),c*(ende+.04),f);E(cx,0,0,c*.14,c*.14,i%2?b:a)}
    else if(art==='kette'){if(nah)L(cx,[[0,0],[c,0]],'#ffffffa0',c*.1);E(cx,0,0,c*ende*.95,c*ende*.95,f);E(cx,-c*.13,-c*.13,c*.11,c*.11,'#ffffffb0')}
    else{if(nah){cx.fillStyle=a;cx.fillRect(0,-c*ende,c,c*ende*2)}E(cx,0,0,c*ende,c*ende,a);
      if(art==='drache'){P(cx,[[-c*.22,-c*ende],[0,-c*(ende+.3)],[c*.2,-c*ende]],b);E(cx,0,c*.08,c*.22,c*.2,b)}else P(cx,[[-c*.24,0],[0,-c*.24],[c*.24,0],[0,c*.24]],b)}
    cx.restore()}
  const [hx,hy]=m(g[0]);cx.save();cx.translate(hx,hy);cx.rotate(Math.atan2(dy,dx));cx.scale(c/20,c/20);
  if(art==='zug'){cx.fillStyle=a;cx.beginPath();cx.roundRect(-10,-9,21,18,5);cx.fill();R(cx,-8,-6,7,12,b);E(cx,5,0,4,4,'#222');for(let i=0;i<3;i++)E(cx,-4-i*7,-Math.sin(zeit+i)*3,3+i,3+i,'#ffffff70');E(cx,11,-5,2,2,'#fff3a0');E(cx,11,5,2,2,'#fff3a0');cx.restore();return}
  if(art!=='fische'&&art!=='roboter'&&Math.sin(zeit*1.7)>0){L(cx,[[9,0],[15,0],[18,-3]],'#ff4a6a',1.6);L(cx,[[15,0],[18,3]],'#ff4a6a',1.6)}
  if(art==='drache'){for(const s of [-1,1]){P(cx,[[-2,s*6],[-13,s*14],[-7,s*3]],b);E(cx,13,s*3,1.2,1.2,'#400')}E(cx,3,0,11,8.5,a);E(cx,9,0,7,6,a)}
  else if(art==='roboter'){cx.fillStyle=a;cx.beginPath();cx.roundRect(-9,-10,21,20,4);cx.fill();L(cx,[[-6,-10],[-9,-15]],b,2);E(cx,-9,-15,2.5,2.5,'#ff5a5a')}
  else if(art==='raupe'){for(const s of [-1,1]){L(cx,[[4,s*6],[10,s*13]],'#2a1a14',1.6);E(cx,10,s*13,2.2,2.2,b)}E(cx,1,0,11,10,a)}
  else E(cx,1,0,12,10,a);
  for(const s of [-1,1]){E(cx,4,s*4.6,3.8,3.8,'#fff');E(cx,5.4,s*4.6,2,2,'#15151a')}
  cx.restore()}
Welt.wurm={hell:!!KLAR,feld,futter,extra,fels:felsen,drache:kriechen};
})();
