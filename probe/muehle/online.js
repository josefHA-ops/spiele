// Mühle – Online am Tisch (Gastgeber hält den Spielstand)
(function (MU) {
  const A = Ablauf, G = () => A.tisch && !A.host;
  const { moves, sync, commit } = MU;
function onlineAn(){
if(A.tisch){
  Net.on('join',()=>{if(A.host&&MU.laeuft)sync()});
  Net.on('msg',(d,from)=>{
    if(A.host&&d.t==='act'&&d.a==='move'&&MU.laeuft&&!MU.over&&!A.pausiert&&from&&A.idx(from.cid)===MU.s.turn-1){const m=moves(MU.s).find(x=>x.f===d.m.f&&x.t===d.m.t&&x.r===d.m.r);if(m)commit(m)}
    if(!A.host&&d.t==='state'){MU.s=d.s;MU.over=d.over;MU.last=d.last;MU.sc=d.score;MU.laeuft=true;MU.sel=-1;MU.pend=null;MU.render()}
  });
  Net.on('change',()=>MU.render());
}
}
  Object.assign(MU, { onlineAn });
})(window.MU = window.MU || {});
