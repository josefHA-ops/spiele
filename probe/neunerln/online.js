// Neunerln – Online am Tisch: Gastgeber schickt den Stand, Gäste schicken ihre Aktionen.
(function (NN) {
  const A = Ablauf;
function onlineAn(){
  if(!A.tisch)return;
  Net.on('join',()=>{if(A.host&&NN.g)Net.send({t:'game',g:NN.g})});
  Net.on('msg',(d,from)=>{
    if(A.host&&d.t==='act'&&NN.g){const p=from?A.idx(from.cid):-1;if(p>=0&&!A.pausiert)NN.act(d.a,p,d);return}
    if(!A.host&&d.t==='game'){NN.g=d.g;NN.zuruecksetzen();NN.render()}
  });
}
  NN.onlineAn = onlineAn;
})(window.NN = window.NN || {});
