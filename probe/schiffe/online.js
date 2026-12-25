// Schiffe – Online am Tisch (Gastgeber hält den Spielstand)
(function (SV) {
  const A = Ablauf, GAST = () => A.tisch && !A.host;
  const { put, save, ME, ZU, sync, maybeStart, hostShot, render } = SV;
function onlineAn(){
if(A.tisch){
  Net.on('join',()=>{if(A.host&&SV.G.P)sync()});
  Net.on('msg',(d,from)=>{
    const i=from?A.idx(from.cid):-1;
    if(A.host&&d.t==='act'&&i>=0){
      if(d.a==='fleet'&&SV.G.mode==='online'&&SV.G.phase==='setup'){const pl=SV.G.P[i];d.ships.forEach((c,si)=>put(pl,si,c));SV.G.ready[i]=true;maybeStart();save();render();sync()}
      if(d.a==='shot')hostShot(i,d.i);
      return}
    if(!A.host&&d.t==='state'){
      const m=ME(),keep=!ZU()&&SV.G.mode==='online'&&SV.G.phase==='setup'&&d.G.phase==='setup'&&!d.G.ready[m]&&SV.G.P?{p:SV.G.P[m],sel:SV.G.sel,hor:SV.G.hor}:null;
      SV.G=d.G;SV.sc=d.score;
      if(keep){SV.G.P[m]=keep.p;SV.G.sel=keep.sel;SV.G.hor=keep.hor}else if(SV.G.phase==='setup'){SV.G.sel=0;SV.G.hor=true}
      render()}
  });
}
}
  Object.assign(SV, { onlineAn });
})(window.SV = window.SV || {});
