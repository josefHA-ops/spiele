// Kniffel – Computergegner. Leicht: behält die häufigste Zahl, nimmt das Feld mit den meisten Punkten. Mittel: wählt das Feld klüger und rechnet manchmal voraus.
// Schwer: rechnet zusätzlich beim Halten alle Würfe voraus.
(function (KN) {
  const { UP, ALL, voll, turnOf, scoreFor } = KN;
/* Was ein Feld „normalerweise“ bringt: wer es jetzt vergibt, verzichtet darauf */
const WERT={e1:2,e2:5,e3:8,e4:11,e5:14,e6:18,p3:21,p4:15,fh:22,ks:27,gs:30,kn:14,ch:23};
function feldWert(sc,k,d){
  const s=scoreFor(k,d);let v=s-WERT[k]*.8;const up=UP.find(r=>r[0]===k);
  if(up){const oben=UP.reduce((a,[x])=>a+(typeof sc[x]==='number'?sc[x]:0),0);
    if(oben<63){v+=(s-3*up[2])*.9;if(oben+s>=63)v+=35}}                       // Bonus oben im Blick behalten
  if(k==='kn'&&s)v+=30;
  return v;
}
function besteFeld(sc,d){let best=null,bv=-1e9;for(const [k] of ALL){if(sc[k]!==undefined)continue;const v=feldWert(sc,k,d);if(v>bv){bv=v;best=k}}return[best,bv]}
/* alle Würfe mit n Würfeln, sortiert, mit Häufigkeit */
const wuerfe=[[['',1]]];
for(let n=1;n<=5;n++){const m=new Map();for(const [a,h] of wuerfe[n-1])for(let z=1;z<=6;z++){const k=[...a,z].sort().join('');m.set(k,(m.get(k)||0)+h)}wuerfe[n]=[...m]}
const teile=d=>{const r=new Map();for(let m=0;m<32;m++){const b=d.filter((_,i)=>m>>i&1).sort().join('');if(!r.has(b))r.set(b,m)}return r};   // Halte-Möglichkeiten
function bestesHalten(sc,dice,tiefe){
  const wm=new Map(),em=new Map();
  const wert=(d,n)=>{const k=d+n;let v=wm.get(k);if(v===undefined){
    v=besteFeld(sc,[...d].map(Number))[1];if(n)for(const b of teile([...d]).keys())v=Math.max(v,erwartet(b,n));wm.set(k,v)}return v};
  const erwartet=(b,n)=>{const k=b+':'+n;let v=em.get(k);if(v===undefined){let s=0,h=0;
    for(const [a,w] of wuerfe[5-b.length]){s+=wert([...b,...a].sort().join(''),n-1)*w;h+=w}v=s/h;em.set(k,v)}return v};
  let best=31,bv=-1e9;
  for(const [b,m] of teile(dice.map(String))){const v=b.length===5?besteFeld(sc,dice)[1]:erwartet(b,tiefe);if(v>bv){bv=v;best=m}}
  return best;
}
/* Entscheidung: {halten:[0/1 …]} = nochmal würfeln, {feld} = eintragen */
function cpuZug(sc,dice,rolls,stufe){
  if(rolls<3){
    let maske;
    if(stufe===0||(stufe===1&&Math.random()<.5)){const c=[0,0,0,0,0,0,0];dice.forEach(x=>c[x]++);const mx=Math.max(...c),n=c.lastIndexOf(mx);maske=dice.reduce((a,x,i)=>a|((mx>1&&x===n)?1<<i:0),0);if(mx===5)maske=31}
    else maske=bestesHalten(sc,dice,stufe===1?1:3-rolls);
    if(maske!==31)return{halten:dice.map((_,i)=>maske>>i&1)};
  }
  if(stufe===0){let best=null,bv=-1;for(const [k] of ALL){if(sc[k]!==undefined)continue;const v=scoreFor(k,dice);if(v>bv){bv=v;best=k}}return{feld:best}}
  return{feld:besteFeld(sc,dice)[0]};
}
/* ---------- Zugsteuerung (nur Gastgeber bzw. allein) ---------- */
const A=Ablauf;let timer=0,plan=null;   // plan: die Entscheidung je Wurf, wird nur einmal getroffen
const cpuDran=p=>{if(!p||!p.digital||voll(p))return -1;const c=turnOf(p);return c>=0&&A.cpu((p.ord||[])[c]??c)?c:-1};
function cpuMaybe(){
  if(timer||(A.tisch&&!A.host)||A.pausiert||cpuDran(KN.P())<0)return;
  timer=setTimeout(()=>{timer=0;
    const p=KN.P(),c=cpuDran(p);if(c<0||A.pausiert)return;
    const w=p.w;if(!w.rolls)return KN.act('roll',c);
    const i=(p.ord||[])[c]??c,stufe=(A.setup&&A.setup.spieler[i]&&A.setup.spieler[i].stufe)||0;
    if(w.pick){const v=scoreFor(w.pick,w.dice);return KN.act(v?'enter':'strike',c)}
    const key=p.id+'|'+w.wurf;
    if(!plan||plan.key!==key)plan={key,z:cpuZug(p.s[c],w.dice,w.rolls,stufe)};
    const z=plan.z;
    if(z.feld)return KN.act('pick',c,{k:z.feld});
    if(z.halten.some((h,x)=>h!==(w.held[x]?1:0)))return KN.act('halten',c,{h:z.halten});   // alle auf einmal, dann würfeln
    KN.act('roll',c);
  },A.takt(Live.viel?750:350));
}
  Object.assign(KN, { cpuZug, cpuDran, cpuMaybe });
})(window.KN = window.KN || {});
