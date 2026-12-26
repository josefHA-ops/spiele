// Watten – Online am Tisch: Gastgeber schickt den Stand ohne fremde Kartenwerte, jeder Gast bekommt seine Hand verschlüsselt.
(function (WA) {
  const A = Ablauf;
/* Online (Punkt 2, 20.12.): fremde Karten verlassen das Gerät des Gastgebers nie im Klartext.
   Alle bekommen den Tisch ohne Kartenwerte (nur Anzahl); jeder Gast seine eigene Hand verschlüsselt (geheim.js). */
const gastKey={};let seq=0;
function verdeckt(x){
  const r=JSON.parse(JSON.stringify(x));
  r.hands=x.hands.map(h=>h.map(()=>0));r.stock=x.stock.map(()=>0);delete r.neu;
  return r;
}
async function sendeSpiel(){
  if(!A.tisch||!A.host||!WA.g||!Geheim.geht)return;
  const n=++seq,hk=await Geheim.schluessel(),r=verdeckt(WA.g);r.seq=n;const x={};
  for(let p=0;p<WA.g.n;p++){const sp=A.setup&&A.setup.spieler[p];
    if(!sp||sp.art!=='mensch'||!sp.cid||sp.cid===Net.cid||!gastKey[sp.cid])continue;
    x[sp.cid]=await Geheim.zu(gastKey[sp.cid],{p,h:WA.g.hands[p],neu:WA.g.neu&&WA.g.neu.p===p?WA.g.neu.karten:[]})}
  if(n===seq)Net.send({t:'game',g:r,hk,x});   // nur den neuesten Stand schicken
}
let keyZeit=0;
async function keySenden(){if(!A.tisch||A.host||!Geheim.geht||Date.now()-keyZeit<1500)return;keyZeit=Date.now();
  Net.send({t:'key',k:await Geheim.schluessel()})}
/* ---------- Online: Gastgeber hält den Spielstand ---------- */
function onlineAn(){
  if(!A.tisch)return;
  let gSeq=0;
  Net.on('join',()=>{if(A.host&&WA.B)Net.send({t:'block',B:WA.B});else if(A.host&&WA.g)sendeSpiel();else keySenden()});
  const gastMsg=async(d,from,nochmal=0)=>{
    if(A.host&&d.t==='key'&&from&&from.cid&&d.k&&d.k.x&&d.k.y){gastKey[from.cid]={x:String(d.k.x),y:String(d.k.y)};sendeSpiel();return}
    if(d.B&&(A.host?d.t==='act'&&d.a==='block'&&WA.B&&from&&A.idx(from.cid)>=0&&!A.pausiert:d.t==='block'))return WA.blockVonTisch(d.B);
    if(A.host&&d.t==='act'&&WA.g){const p=from?A.idx(from.cid):-1;if(p>=0&&!A.pausiert)WA.act(d.a,p,d);return}
    if(!A.host&&d.t==='game'&&d.g){
      const s=d.g.seq||0;if(s&&s<=gSeq)return;
      if(A.ich<0&&!A.setup&&nochmal<20){setTimeout(()=>gastMsg(d,from,nochmal+1),300);return}   // nach Neuladen: Sitzplan kommt gleich
      const me=A.ich,box=d.x&&d.x[Net.cid];
      if(me>=0){
        const o=box&&d.hk?await Geheim.auf(d.hk,box):null;
        if(!o||o.p!==me||!Array.isArray(o.h)){keySenden();return}   // eigene Karten fehlen noch: Schlüssel (nochmal) schicken
        d.g.hands[me]=o.h;d.g.neu={p:me,karten:o.neu||[]};
      }
      if(s&&s<=gSeq)return;gSeq=s;
      if(!WA.g||d.g.handNo!==WA.g.handNo||d.g.phase!==WA.g.phase||d.g.turn!==WA.g.turn)WA.sel=[];
      WA.g=d.g;WA.render()}
  };
  Net.on('msg',(d,from)=>gastMsg(d,from));
}
  Object.assign(WA, { sendeSpiel, keySenden, onlineAn });
})(window.WA = window.WA || {});
