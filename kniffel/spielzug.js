// Kniffel – Spielablauf (Partie anlegen, Würfeln, Halten, Eintragen, Abstimmen)
(function (KN) {
  const A = Ablauf, GAST = () => A.tisch && !A.host;
  const L = Live;
  const { FN, copy, calc, voll, turnOf, scoreFor, leerW } = KN;
function sorted(){return Object.values(KN.parts).sort((a,b)=>b.created-a.created)}
function loadLocal(){try{KN.parts=JSON.parse(localStorage.getItem('kniffel-partien')||'{}')||{}}catch(e){KN.parts={}}}
function saveLocal(){try{localStorage.setItem('kniffel-partien',JSON.stringify(KN.parts))}catch(e){}}
const P=()=>KN.parts[KN.akt];
const meineSpalte=p=>{if(!p)return -1;if(A.tisch)return p.cids?p.cids.indexOf(Net.cid):-1;return -2};   // -2: allein, alle Spalten an diesem Handy
function newPart(su){
  const n=su.spieler.length,ord=su.spieler.map((_,i)=>(su.start+i)%n);
  const last=sorted()[0];
  const p={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),nr:(last?.nr||0)+1,created:Date.now(),
    names:ord.map(i=>su.spieler[i].name),s:ord.map(()=>({})),ord,digital:su.regeln.modus!=='echt',tipps:su.regeln.tipps!==false,w:leerW()};
  if(A.tisch)p.cids=ord.map(i=>su.spieler[i].cid||null);
  KN.akt=p.id;KN.cur=p.id;KN.gemeldet=null;KN.undo=[];try{localStorage.setItem('kniffel-akt',p.id)}catch(e){}
  KN.wurfGesehen=0;store(p);L.ereignis(`Neue Partie: ${p.names.join(', ')} – ${p.names[0]} beginnt`);
}
function store(p){
  KN.parts[p.id]=p;saveLocal();KN.render();
  if(A.tisch&&A.host)Net.send({t:'part',p});
  if(p.id===KN.akt&&voll(p)&&KN.gemeldet!==p.id&&!GAST()){KN.gemeldet=p.id;fertig(p)}
  if(p.id===KN.akt&&KN.cpuMaybe)KN.cpuMaybe();
}
function fertig(p){
  const e=p.s.map(calc).map(x=>x.end),o=p.ord||p.names.map((_,i)=>i),mx=Math.max(...e),mn=Math.min(...e);
  L.ereignis(`Partie vorbei: ${p.names.filter((_,i)=>e[i]===mx).join(' & ')} gewinnt mit ${mx}`);
  const pt=[],kn=[];o.forEach((si,i)=>{pt[si]=e[i];kn[si]=p.s[i].kn===50?1:0});
  A.ende({sieger:o.filter((_,i)=>e[i]===mx),verlierer:o.filter((_,i)=>e[i]===mn),punkte:pt,extra:{kniffel:kn}});
}

/* ---------- Spielzüge: nur Gastgeber bzw. allein. c = Spalte des Handelnden ---------- */
function act(a,c,d){
  const p=P();if(!p||voll(p)||A.pausiert)return;
  const q=copy(p),w=q.w,nm=q.names[c];
  if(q.digital){
    const t=turnOf(q);
    if(a==='stimme'){if(!w.antrag||c===w.antrag.c||w.antrag.wer.includes(d.wer))return;w.antrag.wer.push(d.wer);w.antrag[d.ja?'ja':'nein']++;return entscheide(q)}
    if(c!==t||w.antrag)return;
    if(a==='roll'){if(w.rolls>=3)return;const r=new Uint32Array(5);crypto.getRandomValues(r);
      w.dice=w.dice.map((x,i)=>w.held[i]&&w.rolls?x:r[i]%6+1);if(!w.rolls)w.held=[0,0,0,0,0];w.rolls++;w.wurf++;w.pick=null;
      L.ereignis(`${nm} würfelt (${w.rolls}. Wurf): ${w.dice.join(' ')}`);return store(q)}
    if(a==='hold'){const i=d.i;if(!(w.rolls>0&&w.rolls<3&&i>=0&&i<5))return;w.held[i]=w.held[i]?0:1;
      L.ereignis(`${nm} ${w.held[i]?'hält':'lässt los'}: ${w.dice[i]}`);return store(q)}
    if(a==='halten'){if(!(w.rolls>0&&w.rolls<3&&A.cpu((q.ord||[])[c]??c)))return;w.held=d.h.map(x=>x?1:0);   // nur Computer
      const g=w.dice.filter((_,i)=>w.held[i]);L.ereignis(g.length?`${nm} hält: ${g.join(' ')}`:`${nm} hält nichts`);return store(q)}
    if(a==='pick'){if(!w.rolls||!FN[d.k]||q.s[c][d.k]!==undefined)return;w.pick=w.pick===d.k?null:d.k;
      if(w.pick)L.ereignis(`${nm} wählt ${FN[d.k]} (${scoreFor(d.k,w.dice)})`);return store(q)}
    if(a==='enter'||a==='strike'){const k=w.pick;if(!k||!w.rolls||q.s[c][k]!==undefined)return;
      const v=a==='strike'?0:scoreFor(k,w.dice);return eintragen(q,c,k,v)}
    if(a==='antrag'){if(!A.tisch||!w.pick||!w.rolls)return;const v=+d.v;if(!(v>=0&&v<=50))return;
      if(!andere(q,c).length)return;
      w.antrag={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),c,k:w.pick,v,ja:0,nein:0,wer:[]};L.ereignis(`${nm} beantragt eine Abweichung: ${FN[w.pick]} ${v} (Wurf ergibt ${scoreFor(w.pick,w.dice)})`);return store(q)}
    return;
  }
  /* echte Würfel: jeder trägt in seine Spalte (allein: in jede) */
  if(a==='set'){const k=d.k;if(!FN[k])return;KN.undo.push(copy(p));if(KN.undo.length>30)KN.undo.shift();
    if(d.v==='clear')delete q.s[c][k];else q.s[c][k]=d.v;
    q.w.last={c,k};L.ereignis(d.v==='clear'?`${nm} leert ${FN[k]}`:d.v==='x'?`${nm} streicht ${FN[k]}`:`${nm} trägt ${FN[k]} ein: ${d.v}`);
    if(k==='kn'&&d.v===50)L.gross(`KNIFFEL! ${nm}`,{emoji:'🎲',konfetti:true});
    store(q)}
}
function andere(q,c){return(q.cids||[]).filter((x,i)=>x&&i!==c)}   // Mitspieler (Handys), die abstimmen
function entscheide(q){
  const w=q.w,a=w.antrag,n=andere(q,a.c).length,nm=q.names[a.c];
  if(a.ja*2>n){w.antrag=null;L.ereignis(`Abweichung genehmigt (${a.ja} von ${n})`);return eintragen(q,a.c,a.k,a.v)}
  if(a.nein*2>=n){w.antrag=null;L.ereignis(`Abweichung abgelehnt – ${nm} trägt nur ein, was gewürfelt ist`);return store(q)}
  store(q);
}
function eintragen(q,c,k,v){
  const w=q.w,nm=q.names[c];
  q.s[c][k]=v>0?v:'x';
  L.ereignis(v>0?`${nm} trägt ${FN[k]} ein: ${v}`:`${nm} streicht ${FN[k]}`);
  if(k==='kn'&&v===50)L.gross(`KNIFFEL! ${nm}`,{emoji:'🎲',konfetti:true});
  q.w=Object.assign(leerW(),{wurf:w.wurf,last:{c,k,v:v>0?v:0,d:w.dice.slice()}});
  store(q);
}
function tu(a,d={}){   // eigener Klick → beim Gastgeber ausführen
  const p=P();if(!p)return;
  let c=meineSpalte(p);
  if(c===-2)c=d.c??(p.digital?turnOf(p):0);   // allein: Spalte des Spielers am Zug bzw. angetippte Spalte
  if(c<0&&a!=='stimme')return;
  if(p.digital&&!A.tisch&&KN.cpuDran(p)>=0)return;   // der Computer ist dran
  if(GAST())Net.send({t:'act',a,...d});else act(a,c,d);
}
function fortsetzen(){
  const p=KN.akt&&KN.parts[KN.akt];if(!p||!p.w||(A.tisch&&!p.cids))return false;
  KN.cur=KN.akt;KN.wurfGesehen=p.w.wurf;KN.render();if(A.tisch)Net.send({t:'part',p});
  if(voll(p)){KN.gemeldet=p.id;fertig(p)}else KN.cpuMaybe();return true;
}
  Object.assign(KN, { fortsetzen, sorted, loadLocal, saveLocal, P, meineSpalte, andere, newPart, store, fertig, act, entscheide, eintragen, tu });
})(window.KN = window.KN || {});
