// Kniffel – Regeln (Felder, Punkte zählen, Würfelwerte, Tipp-Feld, Sieger)
(function (KN) {
const UP=[['e1','Einser',1],['e2','Zweier',2],['e3','Dreier',3],['e4','Vierer',4],['e5','Fünfer',5],['e6','Sechser',6]];
const LOW=[['p3','Dreierpasch','sum','alle Augen'],['p4','Viererpasch','sum','alle Augen'],['fh','Full House',25,'25 Punkte'],['ks','Kleine Straße',30,'30 Punkte'],['gs','Große Straße',40,'40 Punkte'],['kn','Kniffel',50,'50 Punkte'],['ch','Chance','sum','alle Augen']];
const ALL=[...UP,...LOW],FN=Object.fromEntries(ALL.map(r=>[r[0],r[1]]));
const num=v=>typeof v==='number'?v:0;
const copy=o=>JSON.parse(JSON.stringify(o));
function calc(sc){
  const up=UP.reduce((a,[k])=>a+num(sc[k]),0),bonus=up>=63?35:0,low=LOW.reduce((a,[k])=>a+num(sc[k]),0);
  const upDone=UP.every(([k])=>sc[k]!==undefined),filled=ALL.filter(([k])=>sc[k]!==undefined).length;
  return{up,bonus,upDone,upT:up+bonus,low,end:up+bonus+low,filled};
}
const voll=p=>p.s.every(sc=>calc(sc).filled>=13);
const sIdx=(p,c)=>(p.ord||[])[c]??c;
function turnOf(p){const f=p.s.map(sc=>calc(sc).filled),m=Math.min(...f);return m>=13?-1:f.indexOf(m)}
function scoreFor(k,dice){
  const cnt=[0,0,0,0,0,0,0];dice.forEach(d=>cnt[d]++);const sum=dice.reduce((a,b)=>a+b,0),mx=Math.max(...cnt);
  const has=s=>s.every(n=>cnt[n]);
  const up=UP.find(r=>r[0]===k);if(up)return cnt[up[2]]*up[2];
  return{p3:mx>=3?sum:0,p4:mx>=4?sum:0,fh:cnt.includes(3)&&cnt.includes(2)?25:0,
    ks:has([1,2,3,4])||has([2,3,4,5])||has([3,4,5,6])?30:0,gs:has([1,2,3,4,5])||has([2,3,4,5,6])?40:0,kn:mx===5?50:0,ch:sum}[k];
}
/* Tipp: Feld mit dem größten Vorteil gegenüber einem „normalen“ Ergebnis */
const SCHNITT={e1:2,e2:5,e3:8,e4:11,e5:14,e6:17,p3:16,p4:9,fh:17,ks:21,gs:15,kn:8,ch:22};
function tipp(p,c){
  const sc=p.s[c],w=p.w;let best=null,bv=-1e9;
  for(const [k] of ALL){if(sc[k]!==undefined)continue;const v=scoreFor(k,w.dice),g=v-SCHNITT[k]+(k==='kn'&&v?100:0);if(g>bv){bv=g;best=k}}
  return best;
}
const leerW=()=>({dice:[1,1,1,1,1],held:[0,0,0,0,0],rolls:0,wurf:0,pick:null,last:null,antrag:null});
function winner(p){
  const r=p.s.map(calc);if(r.some(x=>x.filled<13)||p.names.length<2)return null;
  const max=Math.max(...r.map(x=>x.end));const w=r.map((x,i)=>x.end===max?i:-1).filter(i=>i>=0);
  return w.length===1?p.names[w[0]]:'unentschieden';
}
  Object.assign(KN, { UP, LOW, ALL, FN, num, copy, calc, voll, sIdx, turnOf, scoreFor, SCHNITT, tipp, leerW, winner });
})(window.KN = window.KN || {});
