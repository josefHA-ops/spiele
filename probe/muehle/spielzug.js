// Mühle – Spielablauf (neues Spiel, Zug ausführen, Antippen, Zurück)
(function (MU) {
  const A = Ablauf, G = () => A.tisch && !A.host;
  const KEY = 'mu-spiel';
  const { MOF, phase, removable, dests, apply, result, cpuMove } = MU;
const save=()=>{if(!G())try{localStorage.setItem(KEY,JSON.stringify({s:MU.s,hist:MU.hist,over:MU.over,last:MU.last,sc:MU.sc}))}catch(e){}};
const nm=p=>A.name(p-1)||(p===1?'Weiß':'Schwarz');
const meinZug=()=>MU.laeuft&&!MU.over&&!MU.busy&&(A.tisch?A.darf(MU.s.turn-1):!A.cpu(MU.s.turn-1)&&!A.pausiert);
function sync(){if(A.tisch&&A.host)Net.send({t:'state',s:MU.s,over:MU.over,last:MU.last,score:MU.sc})}
function newGame(su){if(su.runde===1)MU.sc=[0,0,0];MU.s={b:Array(24).fill(0),tp:[9,9],turn:su.start+1,quiet:0};MU.hist=[];MU.sel=-1;MU.pend=null;MU.over=0;MU.busy=false;MU.last=null;MU.laeuft=true;save();MU.render();sync();cpuMaybe()}
function fertig(){A.ende(MU.over===3?{}:{sieger:[MU.over-1],verlierer:[2-MU.over],extra:{zuege:Math.ceil(MU.hist.length/2)}})}
function commit(m){
  if(G()){Net.send({t:'act',a:'move',m});MU.sel=-1;MU.pend=null;MU.render();return}
  {const n=nm(MU.s.turn);Live.ereignis(`${n} ${m.f<0?'setzt auf':'zieht auf'} Punkt ${m.t+1}${m.r>=0?' – Mühle! nimmt einen Stein':''}`);
   if(m.r>=0)Live.gross('Mühle!',{emoji:'⭐',klein:`${n} nimmt einen Stein`})}
  MU.hist.push(MU.s);MU.s=apply(MU.s,m);MU.last=m;MU.sel=-1;MU.pend=null;
  const r=result(MU.s);
  if(r===-1){MU.over=3-MU.s.turn;MU.sc[MU.over-1]++}
  else if(r===0){MU.over=3;MU.sc[2]++}
  save();MU.render();sync();if(MU.over)fertig();else cpuMaybe();
}
function cpuMaybe(){
  if(G()||!MU.laeuft||MU.busy||MU.over||!A.cpu(MU.s.turn-1)||A.pausiert)return;
  MU.busy=true;MU.render();
  setTimeout(()=>{MU.busy=false;if(MU.over||!A.cpu(MU.s.turn-1)||A.pausiert)return MU.render();commit(cpuMove((A.setup.spieler[MU.s.turn-1].stufe||0)+1))},A.takt(500));
}
function tap(i){
  if(!meinZug())return;
  const p=MU.s.turn,ph=phase(MU.s,p);
  if(MU.pend){const b=view();if(removable(b,3-p).includes(i))commit({...MU.pend,r:i});return}
  const go=(f,t)=>{const b=MU.s.b.slice();if(f>=0)b[f]=0;b[t]=p;
    if(MOF[t].some(m=>m.every(j=>b[j]===p))){MU.pend={f,t};MU.sel=-1;MU.render()}else commit({f,t,r:-1})};
  if(ph==='set'){if(!MU.s.b[i])go(-1,i);return}
  if(MU.s.b[i]===p){MU.sel=MU.sel===i?-1:i;MU.render();return}
  if(MU.sel>=0&&dests(MU.s,MU.sel).includes(i))go(MU.sel,i);
}
function view(){if(!MU.pend)return MU.s.b;const b=MU.s.b.slice();if(MU.pend.f>=0)b[MU.pend.f]=0;b[MU.pend.t]=MU.s.turn;return b}
function undo(){
  if(MU.busy)return;
  if(MU.pend||MU.sel>=0){MU.pend=null;MU.sel=-1;MU.render();return}
  if(!MU.hist.length)return;
  if(A.tisch)return;
  if(MU.over){MU.sc[MU.over===3?2:MU.over-1]--;MU.over=0}
  MU.s=MU.hist.pop();
  while(A.cpu(MU.s.turn-1)&&MU.hist.length)MU.s=MU.hist.pop();
  MU.last=null;save();MU.render();cpuMaybe();
}
function laden(){
  try{const d=JSON.parse(localStorage.getItem(KEY));if(!d||!d.s)return false;
    MU.s=d.s;MU.hist=d.hist;MU.over=d.over;MU.last=d.last;MU.sc=d.sc;
    MU.laeuft=true;MU.render();sync();if(MU.over)fertig();else cpuMaybe();return true}catch(e){return false}
}
  Object.assign(MU, { laden, save, nm, meinZug, sync, newGame, fertig, commit, cpuMaybe, tap, view, undo });
})(window.MU = window.MU || {});
