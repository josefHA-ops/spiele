// Mühle – Regeln (Brett, Mühlen, Setzen/Ziehen/Springen, Zugliste, Ergebnis)
(function (MU) {
  const A = Ablauf, G = () => A.tisch && !A.host;
const P=[[0,0],[3,0],[6,0],[1,1],[3,1],[5,1],[2,2],[3,2],[4,2],[0,3],[1,3],[2,3],[4,3],[5,3],[6,3],[2,4],[3,4],[4,4],[1,5],[3,5],[5,5],[0,6],[3,6],[6,6]];
const ADJ=[[1,9],[0,2,4],[1,14],[4,10],[1,3,5,7],[4,13],[7,11],[4,6,8],[7,12],[0,10,21],[3,9,11,18],[6,10,15],[8,13,17],[5,12,14,20],[2,13,23],[11,16],[15,17,19],[12,16],[10,19],[16,18,20,22],[13,19],[9,22],[19,21,23],[14,22]];
const MILLS=[[0,1,2],[3,4,5],[6,7,8],[9,10,11],[12,13,14],[15,16,17],[18,19,20],[21,22,23],[0,9,21],[3,10,18],[6,11,15],[1,4,7],[16,19,22],[8,12,17],[5,13,20],[2,14,23]];
const MOF=P.map((_,i)=>MILLS.filter(m=>m.includes(i)));
const XY=i=>[P[i][0]*100+50,P[i][1]*100+50];
const QUIET=100;
const cnt=(b,p)=>{let n=0;for(const x of b)if(x===p)n++;return n};
const phase=(g,p)=>g.tp[p-1]>0?'set':cnt(g.b,p)===3?'fly':'move';
const inMill=(b,i)=>MOF[i].some(m=>m.every(j=>b[j]===b[i]));
function removable(b,opp){const own=[];for(let i=0;i<24;i++)if(b[i]===opp)own.push(i);const free=own.filter(i=>!inMill(b,i));return free.length?free:own}
function dests(g,f){const p=g.turn,ph=phase(g,p);if(ph==='move')return ADJ[f].filter(j=>!g.b[j]);const e=[];for(let i=0;i<24;i++)if(!g.b[i])e.push(i);return e}
function moves(g){
  const p=g.turn,ph=phase(g,p),out=[];
  const add=(f,t)=>{const b=g.b.slice();if(f>=0)b[f]=0;b[t]=p;
    if(MOF[t].some(m=>m.every(j=>b[j]===p)))for(const r of removable(b,3-p))out.push({f,t,r});else out.push({f,t,r:-1})};
  if(ph==='set'){for(let t=0;t<24;t++)if(!g.b[t])add(-1,t)}
  else for(let i=0;i<24;i++)if(g.b[i]===p)for(const t of dests(g,i))add(i,t);
  return out;
}
function apply(g,m){const b=g.b.slice(),tp=g.tp.slice(),p=g.turn;if(m.f>=0)b[m.f]=0;else tp[p-1]--;b[m.t]=p;if(m.r>=0)b[m.r]=0;
  return{b,tp,turn:3-p,quiet:m.r>=0||m.f<0?0:g.quiet+1}}
/* Ergebnis aus Sicht des Spielers am Zug: -1 verloren, 0 remis, null läuft */
function result(g,ms){const p=g.turn;if(g.tp[p-1]===0&&cnt(g.b,p)<3)return -1;if(!(ms||moves(g)).length)return -1;if(g.quiet>=QUIET)return 0;return null}
  Object.assign(MU, { P, ADJ, MILLS, MOF, XY, QUIET, cnt, phase, inMill, removable, dests, moves, apply, result });
})(window.MU = window.MU || {});
