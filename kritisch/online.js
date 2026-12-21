// Kritisch Watten – Tisch (Gastgeber hält den Spielstand)
(function (KR) {
  const A=Ablauf;
  const {act, render}=KR;
/* ---------- Online: Gastgeber hält den Spielstand ---------- */
function onlineAn(){
if(A.tisch){
  Net.on('join',()=>{if(A.host&&KR.g)Net.send({t:'game',g:KR.g})});
  Net.on('msg',(d,from)=>{
    if(A.host&&d.t==='act'&&KR.g){const p=from?A.idx(from.cid):-1;if(p>=0&&!A.pausiert)act(d.a,p,d);return}
    if(!A.host&&d.t==='game'){KR.g=d.g;render()}
  });
}
}
  Object.assign(KR, { onlineAn });
})(window.KR = window.KR || {});
