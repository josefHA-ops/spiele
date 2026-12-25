// Mühle – Computergegner (Bewertung und Suche)
(function (MU) {
  const A = Ablauf, G = () => A.tisch && !A.host;
  const { ADJ, MILLS, cnt, phase, moves, apply, result } = MU;
function evaluate(g){
  const p=g.turn,o=3-p;let v=(cnt(g.b,p)+g.tp[p-1]-cnt(g.b,o)-g.tp[o-1])*100;
  for(const m of MILLS){let a=0,c=0,e=0;for(const j of m){if(g.b[j]===p)a++;else if(g.b[j]===o)c++;else e++}
    if(a===2&&e===1)v+=12;if(c===2&&e===1)v-=12;if(a===3)v+=6;if(c===3)v-=6}
  if(!g.tp[p-1]&&!g.tp[o-1]){let mp=0,mo=0;for(let i=0;i<24;i++){if(g.b[i]===p)mp+=ADJ[i].filter(j=>!g.b[j]).length;else if(g.b[i]===o)mo+=ADJ[i].filter(j=>!g.b[j]).length}v+=(mp-mo)*3}
  return v;
}
function negamax(g,d,a,be){
  const ms=moves(g),r=result(g,ms);
  if(r===-1)return -100000-d;if(r===0)return 0;if(d===0)return evaluate(g);
  ms.sort((x,y)=>(y.r>=0)-(x.r>=0));
  let best=-1e9;
  for(const m of ms){const v=-negamax(apply(g,m),d-1,-be,-a);if(v>best)best=v;if(v>a)a=v;if(a>=be)break}
  return best;
}
function cpuMove(lvl){
  const ms=moves(MU.s),fly=phase(MU.s,1)==='fly'||phase(MU.s,2)==='fly',depth=Math.min([0,1,2,4][lvl],fly?2:4);
  if(lvl===1&&Math.random()<.4)return ms[Math.random()*ms.length|0];
  let best=-1e9,pick=[];
  for(const m of ms){const v=-negamax(apply(MU.s,m),depth-1,-1e9,1e9);if(v>best){best=v;pick=[m]}else if(v===best)pick.push(m)}
  return pick[Math.random()*pick.length|0];
}
  Object.assign(MU, { evaluate, negamax, cpuMove });
})(window.MU = window.MU || {});
