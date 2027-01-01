/* Looping-Flitzer: die Strecken, je Welt 5 mit rund 60 Sekunden und 3 Zwischenspeichern (punkt). zeit = Sekunden für den Zeit-Stern.
   Bausteine unten in T. Prüfen, ob alles zu schaffen ist: tests/lf_fahrt.js (Werkzeug-Ordner der Spiele-App). */
(G=>{
function bau(teile){
  let x=0,y=0,lauf=[[-300,0],[0,0]];
  const s={boden:[lauf],loops:[],punkte:[{x:60,y:0}],turbos:[],wippen:[],bretter:[],steine:[],saltos:[],stampfer:[],tore:[]};
  const p=(nx,ny)=>{x=nx;y=ny;lauf.push([x,y])};
  const weich=(L,h,f)=>{const x0=x,y0=y,n=Math.ceil(L/20);for(let i=1;i<=n;i++)p(x0+L*i/n,y0-h*f(i/n))};
  const neuerLauf=()=>{lauf=[[x,y]];s.boden.push(lauf)};
  const T={
    flach:L=>p(x+L,y),
    rampe:(L,h)=>weich(L,h,t=>(1-Math.cos(Math.PI*t))/2),
    schanze:(L,h)=>weich(L,h,t=>t*t),
    huegel:(L,h)=>weich(L,h,t=>(1-Math.cos(2*Math.PI*t))/2),
    wellen:(n,L,h)=>{for(let i=0;i<n;i++)T.huegel(L,h)},
    luecke:L=>{x+=L;neuerLauf()},
    loop:r=>{T.flach(r+60);s.loops.push({x,y,r});T.flach(r+80)},
    turbo:L=>{s.turbos.push({x,x2:x+L,y});T.flach(L)},
    wippe:h=>{T.flach(120);s.wippen.push({x:x+150,y,halb:150,h,tor:true});   // Tor: erst durch, wenn die Wippe unten ist
      s.tore.push({x:x+265,y:y-.27*h-76,b:24});T.flach(420)},
    stampfer:periode=>{T.flach(260);s.stampfer.push({x,y,b:56,periode,ph:s.stampfer.length*.37%1});T.flach(220)},
    bruecke:n=>{for(let i=0;i<n;i++)s.bretter.push({x:x+i*44,y,b:44});x+=n*44;neuerLauf()},
    stein:v=>s.steine.push({ab:x,v}),
    salto:()=>{T.turbo(160);T.flach(60);s.saltos.push({x:x+90,y});T.schanze(200,95);y+=95;neuerLauf();T.flach(900)},
    punkt:()=>{T.flach(200);s.punkte.push({x:x-150,y});T.flach(100)}
  };
  for(const [n,...a] of teile)T[n](...a);
  s.ziel=x+80;T.flach(600);
  return s;
}
/* Wiederkehrende Stücke */
const hopser=(h,w)=>[['flach',380],['schanze',160,h],['luecke',w],['flach',420]];
const huegel=(n,h)=>[['flach',200],['wellen',n,320,h],['flach',200]];
const berg=h=>[['flach',200],['rampe',500,h],['flach',250],['rampe',600,-h],['flach',200]];
const tal=h=>[['flach',200],['rampe',450,-h],['flach',200],['rampe',550,h],['flach',200]];
const looping=r=>[['flach',200],['turbo',200],['flach',250],['loop',r],['flach',200]];
const steinjagd=v=>[['flach',400],['stein',v],['wellen',3,300,35],['turbo',180],['rampe',500,-80],['flach',300],['rampe',500,80],['flach',300]];
const salto=()=>[['flach',200],['salto'],['flach',200]];
const wippe=h=>[['flach',150],['wippe',h],['flach',150]];
const bruecke=n=>[['flach',300],['bruecke',n],['flach',300]];
const punkt=[['punkt']];
/* Stampfer: kleinere Zahl = schneller. Nach dem Turbo muss man dafür richtig bremsen. */
const stampfer=p=>[['stampfer',p]];
const doppel=p=>[['stampfer',p],['stampfer',p]];
const vollbremsung=p=>[['flach',200],['turbo',220],['flach',320],['stampfer',p]];
const W=[{id:'dschungel',name:'Dschungel',strecken:[
 {name:'Lianenpfad',zeit:85,t:[huegel(3,40),berg(90),stampfer(4.2),bruecke(5),huegel(2,60),punkt,hopser(35,80),tal(100),wippe(45),huegel(4,35),punkt,
   salto(),huegel(3,50),vollbremsung(4),bruecke(6),berg(120),punkt,looping(90),stampfer(3.8),huegel(3,60),hopser(40,110),tal(80),huegel(3,40),berg(100),huegel(3,45)]},
 {name:'Affenbrücke',zeit:82,t:[bruecke(7),huegel(3,50),stampfer(3.8),hopser(40,110),berg(130),punkt,wippe(50),bruecke(9),tal(120),vollbremsung(3.8),looping(90),punkt,
   huegel(4,55),hopser(45,140),salto(),bruecke(8),stampfer(3.5),punkt,steinjagd(250),wippe(45),huegel(3,60),berg(110),stampfer(3.6),bruecke(6),huegel(2,50)]},
 {name:'Rollender Fels',zeit:84,t:[huegel(2,50),stampfer(3.6),steinjagd(270),hopser(45,130),punkt,looping(90),stampfer(3.4),steinjagd(290),bruecke(8),doppel(3.8),punkt,
   salto(),wippe(55),tal(130),vollbremsung(3.5),steinjagd(300),punkt,berg(150),hopser(50,160),looping(100),stampfer(3.3),bruecke(7),huegel(4,55),salto()]},
 {name:'Tempelruine',zeit:84,t:[looping(90),stampfer(3.3),wippe(55),hopser(45,150),hopser(45,150),punkt,salto(),looping(100),doppel(3.5),bruecke(10),huegel(3,70),vollbremsung(3.2),punkt,
   wippe(55),wippe(60),steinjagd(310),hopser(50,170),punkt,looping(90),['loop',100],stampfer(3.1),salto(),tal(150),bruecke(9),doppel(3.3),huegel(3,65)]},
 {name:'Tigersprung',zeit:92,t:[hopser(50,170),bruecke(10),stampfer(3),salto(),berg(170),vollbremsung(3.1),punkt,steinjagd(330),looping(100),doppel(3.2),hopser(55,200),wippe(60),punkt,
   huegel(4,70),stampfer(2.8),salto(),bruecke(12),doppel(3),steinjagd(320),punkt,looping(90),['loop',100],hopser(55,210),hopser(55,210),tal(160),vollbremsung(2.9),salto()]},
]}];
/* je Abschnitt noch ein Stück dazu, damit eine Fahrt rund 60 Sekunden dauert */
const MEHR=[[huegel(4,45),bruecke(5)],[berg(120),huegel(3,60)],[tal(110),huegel(4,50)],[huegel(3,55),berg(110)],[huegel(4,60),tal(120)]];
for(const w of W)w.strecken.forEach((st,i)=>{
  let n=0;const t=[];
  for(const a of st.t){if(a===punkt)t.push(...MEHR[i][n++%2]);t.push(a)}
  st.t=t.flatMap(a=>typeof a[0]==='string'?[a]:a);
});
G.Strecken={welten:W,bau:(w,i)=>bau(W[w].strecken[i].t),info:(w,i)=>W[w].strecken[i]};
})(typeof window!=='undefined'?window:globalThis);
