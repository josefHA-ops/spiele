// Kniffel – Online am Tisch (Gastgeber hält die Partie)
(function (KN) {
  const A = Ablauf, GAST = () => A.tisch && !A.host;
  const { saveLocal, P, act, render } = KN;
function onlineAn(){
if(A.tisch){
  Net.on('join',()=>{if(A.host&&P())Net.send({t:'part',p:P()})});
  Net.on('msg',(d,from)=>{
    if(A.host&&d.t==='act'){const p=P();if(!p||!from)return;const c=p.cids?p.cids.indexOf(from.cid):-1;
      if(d.a==='stimme'){if(p.cids&&p.cids.includes(from.cid))act('stimme',c,{ja:d.ja,wer:from.cid});return}
      if(c>=0)act(d.a,c,d);return}
    if(!A.host&&d.t==='part'){KN.parts[d.p.id]=d.p;saveLocal();if(KN.akt!==d.p.id){KN.akt=d.p.id;KN.cur=d.p.id}render()}
  });
}
}
  Object.assign(KN, { onlineAn });
})(window.KN = window.KN || {});
