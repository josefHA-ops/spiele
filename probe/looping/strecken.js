/* Looping-Flitzer: die Strecken. Bausteine: flach(Länge) · rampe(Länge, Höhe: + = rauf) · huegel(Länge, Höhe) · wellen(Anzahl, Länge, Höhe)
   · luecke(Länge) · loop(Radius) · punkt() = Wiedereinstieg nach einem Sturz. zeit = Sekunden für den Zeit-Stern (mit fahrt.js gemessen). */
(G=>{
function bau(teile){
  let x=0,y=0,lauf=[[-200,0],[0,0]];const boden=[lauf],loops=[],punkte=[{x:60,y:0}];
  const p=(nx,ny)=>{x=nx;y=ny;lauf.push([x,y])};
  const weich=(L,h,f)=>{const x0=x,y0=y,n=Math.ceil(L/20);for(let i=1;i<=n;i++)p(x0+L*i/n,y0-h*f(i/n))};
  const T={
    flach:L=>p(x+L,y),
    rampe:(L,h)=>weich(L,h,t=>(1-Math.cos(Math.PI*t))/2),
    schanze:(L,h)=>weich(L,h,t=>t*t),
    huegel:(L,h)=>weich(L,h,t=>(1-Math.cos(2*Math.PI*t))/2),
    wellen:(n,L,h)=>{for(let i=0;i<n;i++)T.huegel(L,h)},
    luecke:L=>{x+=L;lauf=[[x,y]];boden.push(lauf)},
    loop:r=>{T.flach(r+20);loops.push({x,y,r});T.flach(r+40)},
    punkt:()=>punkte.push({x:x-30,y})
  };
  for(const [n,...a] of teile)T[n](...a);
  const ziel=x+80;T.flach(500);
  return{boden,loops,punkte,ziel};
}
const S=[
 {name:'Erste Fahrt',zeit:5,t:[['flach',500],['huegel',300,50],['flach',200],['rampe',300,80],['flach',200],['rampe',300,-80],['flach',300]]},
 {name:'Buckelpiste',zeit:7,t:[['flach',300],['wellen',4,220,35],['flach',200],['huegel',360,90],['flach',200],['punkt'],['wellen',3,180,30],['flach',300]]},
 {name:'Erster Sprung',zeit:6,t:[['flach',600],['schanze',160,40],['luecke',90],['flach',500],['punkt'],['huegel',300,70],['flach',200],['schanze',160,45],['luecke',120],['flach',500]]},
 {name:'Erster Looping',zeit:6,t:[['flach',700],['loop',80],['flach',300],['punkt'],['wellen',2,240,40],['flach',400]]},
 {name:'Bergauf',zeit:8,t:[['flach',300],['rampe',400,150],['flach',200],['punkt'],['rampe',300,100],['flach',150],['rampe',500,-250],['flach',400],['loop',80],['flach',300]]},
 {name:'Weitsprung',zeit:6,t:[['rampe',400,-140],['flach',300],['schanze',200,60],['luecke',180],['flach',500],['punkt'],['schanze',180,55],['luecke',160],['rampe',300,-60],['flach',400]]},
 {name:'Doppel-Looping',zeit:7,t:[['flach',700],['loop',80],['flach',200],['loop',90],['flach',300],['punkt'],['huegel',300,80],['flach',300]]},
 {name:'Treppen',zeit:7,t:[['flach',400],['schanze',120,30],['luecke',80],['flach',260],['schanze',120,30],['luecke',90],['flach',260],['punkt'],['schanze',120,30],['luecke',100],['flach',300],['wellen',3,200,45],['flach',300]]},
 {name:'Schlucht',zeit:8,t:[['flach',700],['loop',85],['flach',300],['punkt'],['schanze',200,60],['luecke',220],['flach',600],['punkt'],['wellen',4,190,40],['flach',300]]},
 {name:'Meisterstück',zeit:12,t:[['rampe',400,-100],['flach',400],['loop',90],['flach',300],['punkt'],['schanze',180,55],['luecke',200],['flach',500],['punkt'],['wellen',3,200,50],['flach',600],['loop',80],['flach',200],['schanze',160,40],['luecke',120],['flach',400]]},
];
G.Strecken={zahl:S.length,info:i=>S[i],bau:i=>bau(S[i].t)};
})(typeof window!=='undefined'?window:globalThis);
