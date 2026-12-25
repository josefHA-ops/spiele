// Stiche – Online am Tisch (Gastgeber hält den Spielstand)
(function (ST) {
  const A = Ablauf;
  const { act, renderSpiel, renderBlock, bSave } = ST;
function onlineAn(){
if(!A.tisch)return;
{
  Net.on('join',()=>{if(!A.host)return;if(ST.B)Net.send({t:'block',B:ST.B});if(ST.g)Net.send({t:'game',g:ST.g})});
  Net.on('msg',(d,from)=>{
    if(A.host&&d.t==='act'){
      const p=from?A.idx(from.cid):-1;if(p<0||A.pausiert)return;
      if(d.a==='block'&&ST.B){ST.B=d.B;bSave();return renderBlock()}
      if(ST.g)act(d.a,p,d);
      return}
    if(!A.host){
      if(d.t==='block'){ST.B=d.B;renderBlock()}
      if(d.t==='game'){ST.g=d.g;renderSpiel()}
    }
  });
}
}
  Object.assign(ST, { onlineAn });
})(window.ST = window.ST || {});
