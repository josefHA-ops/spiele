/* Gemeinsamer Ablauf aller Spiele (Plan Abschnitte 4–8):
   Spielvorbereitung (gleicher Bildschirm bei jedem Spiel, allein und am Tisch), Pause/Wiederkehr,
   Spielende mit „Nochmal“ / „Anderes Spiel“, kleines Menü statt Online-Kasten.
   Jedes Spiel beschreibt sich mit einem Steckbrief:
     Ablauf.spiel({
       id, net, name,                     // id = Datei-Name, net = Name im Online-Teil (net.js)
       min, max,                          // Spielerzahl (Zahl oder Funktion(regeln))
       einHandy,                          // so viele Menschen gehen an EINEM Handy (weiterreichen)
       cpu: {stufen:[…], standard, namen:[…]} | null,   // Computergegner
       teams: false | (regeln)=>bool,     // Teamspiel 2 gegen 2: zwei Spalten Rot | Blau, am Anfang ausgelost, jeder schiebt seinen Namen selbst
       optionen: [{id, name, werte:[[wert,'Text'],…] | 'janein', standard, nur:(r)=>bool, vorne:true (steht gleich bei „Wer spielt mit?“), knopf:'🐣' (janein als großer An/Aus-Knopf)}],
       naechste: 'reihum'|'gewinner'|'verlierer'|null,  // wer beginnt das nächste Spiel; null = Gastgeber legt fest
       so: ['Stichpunkt', …],            // „So geht das Spiel“ auf der Startseite (4–6 kurze Punkte, Alltagssprache)
       wichtig: 'Text',                   // freiwillig: auffälliger gelber Kasten ganz oben in den Regeln
       rundenText: 'Text (nur noch Merkhilfe)', zuschauen: true|false,
       start(setup), gast(setup), fortsetzen(setup)→bool, cpuUebernimmt(i), entfernen(i), weiter()
     })
   setup = {spieler:[{id,name,art:'mensch'|'cpu',stufe,cid}], regeln, start:Index, tisch:bool, teams:[0|1 je Spieler] (nur Teamspiel)}
   Die Spieler stehen in Spielreihenfolge (Teamspiel: abwechselnd, Partner gegenüber); start = wer anfängt. */
(()=>{
const ls={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const W=(v,r)=>typeof v==='function'?v(r||{}):v;
const rnd=n=>Math.floor(Math.random()*n);
const konto=()=>window.Auth&&Auth.konto;
const meinName=()=>{const k=konto();return (k&&(k.display||String(k.name||'').split(' ')[0]))||ls.get('net-name')||'Ich'};

let S=null,tisch=null,phase='prep',setup=null,endeInfo=null,pause=[],prep=null,hostWeg=false,startRegel=null;
const H={};const emit=(e,...a)=>(H[e]||[]).forEach(f=>{try{f(...a)}catch(x){console.error(x)}});
const isHost=()=>!tisch||Net.role==='host';
const KEY=()=>'ablauf:'+S.id;

/* ---------- Grenzen und Regeln ---------- */
const G=r=>({min:W(S.min,r),max:W(S.max,r),einHandy:W(S.einHandy??1,r),cpu:W(S.cpu,r)||null});
function standard(){const r={};(S.optionen||[]).forEach(o=>r[o.id]=o.standard);return r}
function gemerkt(){const m=ls.get('regeln-'+S.id);return Object.assign(standard(),!m&&S.alteRegeln?S.alteRegeln():{},m||{})}   // alteRegeln: Einstellungen aus Version 25 übernehmen
const sichtbar=r=>(S.optionen||[]).filter(o=>!o.nur||o.nur(r));
const wertText=(o,v)=>o.werte==='janein'?(v?'ja':'nein'):((o.werte.find(w=>w[0]===v)||[,String(v)])[1]);

/* ---------- Vorbereitung: Zustand ----------
   leute: Menschen [{id,name}] (allein: Spieler an diesem Handy; Tisch: alle Handys im Spiel)
   dabei: ids der mitspielenden Menschen · cpus: [{name,stufe}] · reihe: Reihenfolge (ids, Computer = 'c0','c1',…)
   teams: {zu:{id:0|1}} (nur Teamspiel) · start: 'zufall' oder id · Computer mit auto:true hat der Tisch selbst dazugenommen */
function neuPrep(){
  if(AUFGABE!=null&&!tisch)return aufgabePrep();
  const g=G(gemerkt()),cpuN=g.cpu?Math.max(S.cpuStandard||0,g.min-1):0;   // cpuStandard: Computer gleich dabei, auch wenn man allein spielen kann
  const p={leute:[],dabei:[],cpus:[],reihe:[],regeln:gemerkt(),start:'zufall'};
  const alt=ls.get('ablauf-allein:'+S.id);
  if(!tisch){
    if(alt&&alt.leute){Object.assign(p,{leute:alt.leute,cpus:alt.cpus||[],reihe:alt.reihe||[],start:alt.start||'zufall'});p.leute[0].name=meinName();cpuNamenPruefen(p);p.leute.forEach((x,i)=>{if(i&&/^Spieler \d+$/.test(x.name||''))x.name=''})}
    else{p.leute=[{id:'L0',name:meinName()}];for(let i=0;i<cpuN;i++)p.cpus.push(cpuNeu(p,i))}
    p.dabei=p.leute.map(x=>x.id);
  }
  if(!tisch)auffuellen(p);
  return p;
}
/* Tagesaufgabe (Josef 23.12.): Link „…html#aufgabe<Stärke>“ → Aufstellung gegen den Computer fertig vorbelegt, Kartenspiele stark gekürzt.
   Die gemerkten Regeln und Mitspieler bleiben unverändert (regeln.aufgabe = kurzes Spiel). */
const AUFGABE=(()=>{const m=/^#aufgabe(\d)$/.exec(location.hash);return m?+m[1]:null})();
const KURZ={kritisch:{ziel:3},watten:{art:'karten',start:5},maexle:{leben:3},stiche:{art:'karten',laenge:3},kniffel:{modus:'digital'}};
function aufgabePrep(){
  const regeln={...gemerkt(),...KURZ[S.id],aufgabe:1},g=G(regeln);
  const p={leute:[{id:'L0',name:meinName()}],dabei:['L0'],cpus:[],reihe:[],regeln,start:'zufall'};
  for(let i=0;i<Math.max(1,g.min-1);i++)p.cpus.push({...cpuNeu(p,i),stufe:AUFGABE});
  cpuNamenPruefen(p);auffuellen(p);return p;   // auffuellen teilt im Teamspiel auch gleich Rot | Blau ein
}
/* Josef 21.12.2026: diese Namen nie als automatische Computernamen (auch nicht aus alten gespeicherten Aufstellungen) */
const CPU_VERBOTEN=/^(josef|sepp|elisabeth|natalie|steffi|alex|melanie|ben|gabrielle|franz|lukas|tony|philipp|jonas|alois|sandra|anton|done)( \d+)?$/i;
function cpuNamenPruefen(p){const nm=(G(p.regeln).cpu||{}).namen||[];(p.cpus||[]).forEach(c=>{if(!CPU_VERBOTEN.test(c.name||''))return;const frei=nm.find(n=>!CPU_VERBOTEN.test(n)&&!p.cpus.some(x=>x.name===n));c.name=frei||'Computer'})}
function cpuNeu(p,i){const c=G(p.regeln).cpu||{};const nm=(c.namen||['Computer'])[i%(c.namen||['Computer']).length];return {name:(c.namen||[]).length>1?nm:(i?nm+' '+(i+1):nm),stufe:c.standard??0}}
function spielerVon(p){
  const m=p.leute.filter(x=>p.dabei.includes(x.id)).map(x=>({id:x.id,name:x.name||'Spieler '+(p.leute.indexOf(x)+1),art:'mensch',cid:tisch?x.id:null}));
  const c=p.cpus.map((x,i)=>({id:'c'+i,name:x.name,art:'cpu',stufe:x.stufe}));
  const all=[...m,...c];
  const ord=p.reihe.filter(id=>all.some(x=>x.id===id));
  all.forEach(x=>{if(!ord.includes(x.id))ord.push(x.id)});
  return ord.map(id=>all.find(x=>x.id===id));
}
function zuViele(p){return p.leute.length>G(p.regeln).max}
/* ---------- Teams (2 gegen 2, Josef 21.12.: zwei Spalten Rot | Blau, jeder schiebt seinen Namen selbst) ---------- */
const teamSpiel=p=>!!(S.teams&&W(S.teams,p.regeln))&&spielerVon(p).length===4;
function teamsVon(p){if(!p.teams||!p.teams.zu)p.teams={zu:{}};return p.teams}
function teamsFuellen(p){   // wer noch keine Seite hat, kommt per Zufall auf die kleinere
  const t=teamsVon(p),sp=spielerVon(p);
  Object.keys(t.zu).forEach(id=>{if(!sp.some(x=>x.id===id))delete t.zu[id]});
  sp.filter(x=>t.zu[x.id]==null).sort(()=>Math.random()-.5).forEach(x=>{const a=sp.filter(y=>t.zu[y.id]===0).length,b=sp.filter(y=>t.zu[y.id]===1).length;t.zu[x.id]=a<b?0:b<a?1:rnd(2)});
}
function losTeams(p){teamsVon(p).zu={};teamsFuellen(p)}
function teamsAusgleichen(p){   // beim Start: ungleiche Seiten gleicht der Zufall aus → Namen der Gewechselten
  const t=teamsVon(p),sp=spielerVon(p),weg=[];
  for(let k=0;k<4;k++){const A=sp.filter(x=>t.zu[x.id]===0),B=sp.filter(x=>t.zu[x.id]===1);if(Math.abs(A.length-B.length)<2)break;
    const gr=A.length>B.length?A:B,x=gr[rnd(gr.length)];t.zu[x.id]=1-t.zu[x.id];weg.push(x.name)}
  return weg;
}
/* Spielreihenfolge im Teamspiel: abwechselnd Rot / Blau – Partner sitzen sich gegenüber */
function teamReihe(p,sp){const t=teamsVon(p),A=sp.filter(x=>t.zu[x.id]===0),B=sp.filter(x=>t.zu[x.id]===1);return[A[0],B[0],A[1],B[1]]}
/* Am Tisch, aber noch nicht im Spiel verbunden (Josef 25.12.2026): auf diese Leute warten statt den Computer hinzusetzen.
   „Los!“ ist solange gesperrt; nach WARTE_MS kommt der Knopf „Ohne … starten“. Leere Liste = alle da. '' = Tischdaten laden noch.
   „da“ zählt hier nicht: beim Wechsel ins Spiel lädt die Seite neu, dann gilt man kurz als weg. */
const WARTE_MS=10000,DATEN_MS=4000;let ohneWarten=false,prepSeit=0,fehltSeit={},warteUhr=0,warteBild='';
function fehlende(p,g){
  if(p.dabei.length>=g.max)return[];   // kein Platz mehr frei
  const T=window.Tisch,d=T&&T.data;
  if(!d||!d.leute)return Date.now()-prepSeit<DATEN_MS?['']:[];
  const kurz=n=>String(n||'').slice(0,16),andere=Object.entries(d.leute).filter(([id,l])=>id!==T.uid&&l&&!l.solo).map(([,l])=>kurz(l.name));
  const da=Net.peers.map(x=>kurz(x.name)),weg=andere.filter(n=>{const i=da.indexOf(n);if(i<0)return true;da.splice(i,1);return false});
  return weg.slice(0,Math.max(0,andere.length-Net.peers.length));   // Anzahl zählt mit, falls jemand im Spiel anders heißt
}
const wartetLange=p=>(p.warte||[]).every(n=>n&&Date.now()-(fehltSeit[n]||Date.now())>=WARTE_MS);
function warteStand(){   // bei jeder Änderung am Tisch und jede Sekunde, solange gewartet wird
  if(!tisch||Net.role!=='host'||phase!=='prep'||!prep)return;
  auffuellen(prep);
  const seit={};(prep.warte||[]).forEach(n=>{if(n)seit[n]=fehltSeit[n]||Date.now()});fehltSeit=seit;
  clearTimeout(warteUhr);if((prep.warte||[]).length)warteUhr=setTimeout(warteStand,1000);
  const neu=JSON.stringify([prep.warte,wartetLange(prep)]);if(neu!==warteBild){warteBild=neu;Net.send({t:'_prep',prep});zeigePrep()}
}
/* Zu wenige Spieler → Computer füllt auf, zu viele → Computer bzw. zuletzt Dazugekommene schauen zu („Los!“ nie gesperrt) */
function auffuellen(p){
  const g=G(p.regeln);
  if(!g.cpu)p.cpus=[];
  if(tisch)p.cpus=p.cpus.filter(c=>!c.auto);   // am Tisch: automatisch dazugenommene Computer jedes Mal neu bestimmen
  while(spielerVon(p).length>g.max&&p.cpus.length)p.cpus.pop();
  while(tisch&&spielerVon(p).length>g.max&&p.dabei.length>1)p.dabei.pop();
  if(!tisch&&p.leute.length>g.einHandy){p.leute=p.leute.slice(0,Math.max(1,g.einHandy));p.dabei=p.dabei.filter(id=>p.leute.some(x=>x.id===id))}   // z. B. Stiche zurück auf Kartenspiel: geheime Karten, nur einer am Handy
  if(!g.cpu&&!tisch)while(p.leute.length<Math.min(g.min,g.einHandy)){const id='L'+Date.now().toString(36)+p.leute.length;p.leute.push({id,name:''});p.dabei.push(id)}   // z. B. Stiche „Nur Block“: Mitspieler am Handy statt Computer
  if(tisch&&Net.role==='host')p.warte=ohneWarten?[]:fehlende(p,g);
  if(g.cpu&&!(p.warte||[]).length)while(spielerVon(p).length<g.min&&p.cpus.length<8)p.cpus.push(Object.assign(cpuNeu(p,p.cpus.length),tisch?{auto:true}:{}));
  if(teamSpiel(p))teamsFuellen(p);
}
function pruefe(p){
  const g=G(p.regeln),sp=spielerVon(p);
  if(sp.length<g.min)return `Es braucht mindestens ${g.min} Spieler.`;
  if(sp.length>g.max)return `Höchstens ${g.max} Spieler.`;
  if(!tisch&&p.leute.length>g.einHandy)return g.einHandy===1?'Hier hat jeder geheime Karten: an einem Handy spielt nur einer. Bitte die anderen entfernen.':`An einem Handy gehen höchstens ${g.einHandy} Menschen.`;
  if(tisch&&!sp.some(x=>x.art==='mensch'))return 'Mindestens ein Mensch muss mitspielen.';
  return '';
}
/* Menschen am Tisch in die Vorbereitung übernehmen: Neue spielen mit, solange Platz ist (sonst schauen sie zu) */
function leuteSync(){
  if(!tisch||Net.role!=='host'||!prep)return;
  const now=[{id:Net.cid,name:meinName()},...Net.peers.map(x=>({id:x.cid,name:x.name}))];
  const neu=now.filter(x=>!prep.leute.some(y=>y.id===x.id));
  prep.leute=now;
  prep.dabei=prep.dabei.filter(id=>now.some(x=>x.id===id));
  const g=G(prep.regeln);
  neu.forEach(x=>{if(prep.dabei.includes(x.id))return;if(spielerVon(prep).length>=g.max&&prep.cpus.length)prep.cpus.pop();if(spielerVon(prep).length<g.max)prep.dabei.push(x.id)});
  auffuellen(prep);
}

/* ---------- Oberfläche ---------- */
const CSS=`
#ablauf{position:fixed;inset:0;z-index:60;background:#0c2340;color:#fff;overflow:auto;padding:14px 14px 90px;font:17px/1.4 Atkinson Hyperlegible Next,system-ui,sans-serif;-webkit-overflow-scrolling:touch}
#ablauf[hidden]{display:none}
#ablauf .in{max-width:520px;margin:auto}
#ablauf h2{margin:0 0 4px;font-size:28px}#ablauf h3{margin:0 0 8px;font-size:19px}
#ablauf .box{background:#ffffff14;border-radius:16px;padding:12px;margin:0 0 12px}
#ablauf p{margin:0 0 8px}#ablauf small,#ablauf .k{opacity:.8;font-size:14px}
#ablauf button{font:600 16px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer;border:0;border-radius:22px;min-height:44px;padding:0 14px;background:#ffffff26;color:#fff}
#ablauf button.an{background:#fff;color:#0c2340}
#ablauf button:disabled{opacity:.45;cursor:default}
#ablauf .los{display:block;width:100%;min-height:58px;font-size:22px;background:#2fb35a;margin-top:8px}
#ablauf .seg{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}#ablauf .seg button{flex:1 1 auto}
#ablauf .pl{display:flex;align-items:center;gap:8px;min-height:48px;padding:0;background:none;border:0;border-bottom:1px solid #ffffff22;border-radius:0}
#ablauf .pl:last-child{border:0}
#ablauf .pl .n{flex:1;min-width:0}
#ablauf .pl .n b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#ablauf .pl input{width:100%;min-height:40px;font:inherit;border-radius:10px;border:0;padding:0 8px;color:#0c2340}
#ablauf .pl button{min-height:40px;min-width:40px;padding:0 10px}
#ablauf .opt{margin:0 0 10px}#ablauf .opt>div:first-child{margin:0 0 4px;font-weight:600}
#ablauf .err{color:#ffd54a;font-weight:600}
#ablauf .ab-kopf{display:flex;align-items:center;gap:8px;margin:0 0 10px}#ablauf .ab-kopf h2{margin:0}
#ablauf .ab-zur{min-width:48px;min-height:48px;padding:0;font-size:30px;line-height:1;background:#ffffff1f}
#ablauf .ab-wer{font-size:19px;margin:0 0 4px}
#ablauf .pl{font-size:18px}#ablauf .pl .n span,#ablauf .ab-st{opacity:.8;font-size:16px}
#ablauf .pl button{font-size:17px}
#ablauf .ab-cpu{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;background:none;padding:0;text-align:left;border-radius:10px}
#ablauf .ab-cpu b{font-size:18px}
#ablauf .pl input{font-size:18px}#ablauf .pl input::placeholder{color:#7a8797}
#ablauf .ab-schalter{display:flex;width:100%;min-height:58px;margin:0 0 14px;padding:0 10px 0 16px;box-sizing:border-box;align-items:center;justify-content:space-between;border:3px solid #ff8a3d;border-radius:18px;background:#ff8a3d33;color:#fff;font-weight:700;font-size:20px}
#ablauf .ab-schalter i{font-style:normal;font-size:17px;padding:4px 14px;border-radius:14px;background:#0005}#ablauf .ab-schalter.ist{background:#ff8a3d;color:#241000}#ablauf .ab-schalter.ist i{background:#241000;color:#fff}
#ablauf .ab-dazu{display:block;width:100%;margin:8px 0 0;min-height:48px;font-size:18px;background:none;box-shadow:inset 0 0 0 2px #ffffff80}
#ablauf .ab-ohne{display:block;width:100%;min-height:52px;margin-top:10px;background:#ffffff26;color:#fff}
#ablauf .ab-warte{margin:14px 0 4px;font-size:18px;text-align:center;opacity:.9}
#ablauf .ab-regelz{display:flex;width:100%;justify-content:space-between;align-items:center;margin:10px 0 0;min-height:48px;padding:0 4px;background:none;color:#ffffffb8;font-weight:500;font-size:17px}
#ablauf .ab-regelz span:last-child{color:#fff;font-weight:600}
#ablauf .ab-so{margin:10px 0 0;border-top:1px solid #ffffff26;padding-top:4px}
#ablauf .ab-so summary{min-height:48px;display:flex;align-items:center;font-weight:600;font-size:17px;cursor:pointer;list-style:none}
#ablauf .ab-so summary::-webkit-details-marker{display:none}#ablauf .ab-so summary::before{content:'▸';margin-right:8px;transition:transform .15s}
#ablauf .ab-so[open] summary::before{transform:rotate(90deg)}
#ablauf .ab-so ul{margin:0 0 8px;padding-left:22px;font-size:17px}#ablauf .ab-so li{margin:0 0 6px}
#ablauf .ab-klein{display:block;margin:10px auto 0;background:none;font-weight:500;font-size:16px;text-decoration:underline;color:#ffffffc0}
#ablauf .ab-teams{display:flex;gap:8px;margin:4px 0 6px}
#ablauf .ab-seite{flex:1;min-width:0;border-radius:14px;padding:8px 6px;min-height:150px}
#ablauf .ab-seite.s0{background:#e5383b2e;box-shadow:inset 0 0 0 2px #e5383b}#ablauf .ab-seite.s1{background:#1e88e52e;box-shadow:inset 0 0 0 2px #1e88e5}
#ablauf .ab-sk{text-align:center;font-weight:700;font-size:18px;margin:0 0 6px}
#ablauf .ab-chip{display:block;width:100%;margin:0 0 8px;min-height:48px;padding:0 6px;background:#fff;color:#0c2340;font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;touch-action:pan-y}
#ablauf .ab-chip:disabled{opacity:1;background:#ffffffd0}
#ablauf .opt>div:first-child{font-size:18px}
#ab-menu{position:absolute;top:12px;right:12px;z-index:5;min-width:44px;min-height:40px;border-radius:20px;border:2px solid #ffffffb0;background:none;color:#fff;font:600 20px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer;padding:0 12px}
#ab-hilfe{position:absolute;top:50%;transform:translateY(-50%);right:62px;z-index:5;width:60px;height:46px;padding:0;border-radius:14px;border:0;background:#ffd54a;color:#2a1d00;font:700 13px/1.25 Atkinson Hyperlegible Next,system-ui,sans-serif;white-space:pre-line;cursor:pointer}
header.ab-mit h1{font-size:19px!important;line-height:1.1!important;white-space:normal!important;padding-right:112px}
#ablauf .ab-pb{flex:none;width:44px;height:44px;min-height:44px;padding:0;margin:0;border:0;border-radius:50%;background:none;cursor:pointer;line-height:0}
#ablauf .ab-pb svg{width:44px;height:44px}
#ablauf .ab-kopf h2{flex:1;min-width:0}#ablauf .ab-hilfe{flex:none;width:62px;min-height:46px;padding:0;border:0;border-radius:14px;background:#ffd54a;color:#2a1d00;font:700 13px/1.25 Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}
#ab-sheet .in{max-height:86vh;overflow:auto}#ab-sheet .ab-rt{font-size:17px;margin:0 0 12px}#ab-sheet .ab-rt ul{padding-left:22px}#ab-sheet .ab-rt li{margin:0 0 6px}
#ab-sheet{position:fixed;inset:0;z-index:95;background:#0008;display:flex;align-items:flex-end;justify-content:center;font:17px/1.4 Atkinson Hyperlegible Next,system-ui,sans-serif}
#ab-sheet .in{background:#0c2340;color:#fff;width:100%;max-width:520px;border-radius:22px 22px 0 0;padding:18px 16px calc(16px + env(safe-area-inset-bottom))}
#ab-sheet h3{margin:0 0 10px;font-size:22px}#ab-sheet p{margin:0 0 10px}
#ab-sheet button{display:block;width:100%;min-height:54px;margin:0 0 8px;border-radius:27px;border:0;background:#fff;color:#0c2340;font:600 19px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}
#ab-sheet button.alt{background:none;color:#fff;box-shadow:inset 0 0 0 2px #ffffffb0}
#ab-sheet .ab-wichtig{background:#ffd23f;color:#10233a;border:3px solid #ff7a00;border-radius:16px;padding:12px 14px;margin:0 0 14px;font-weight:700;font-size:20px;line-height:1.3}
#ab-ende{position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:65;max-width:520px;margin:auto;background:#fff;color:#0c2340;border-radius:20px;padding:12px 14px;box-shadow:0 6px 28px #0009;font:17px/1.35 Atkinson Hyperlegible Next,system-ui,sans-serif;display:flex;flex-direction:column;gap:8px}
#ab-ende b{font-size:21px;text-align:center}
#ab-ende p{margin:0;text-align:center}#ab-ende .ab-w{font-size:16px}#ab-ende .ab-w span{color:#1f8a43;font-weight:600}
#ab-ende{max-height:calc(100dvh - 20px);overflow-y:auto}
.ab-rang{display:flex;flex-direction:column;gap:3px;text-align:left;width:100%}
.ab-rang>div{display:grid;grid-template-columns:28px 1fr auto auto;gap:6px;align-items:center;padding:2px 8px;border-radius:8px;background:#7f7f7f22}
.ab-rang>.erst{background:#f0b42944}.ab-rang>.ich .nm{font-weight:700}
.ab-rang .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ab-rang small{font-size:13px;opacity:.85}
#ab-ende .ab-rang b,.ab-rang b{display:inline;margin:0;font-size:18px;text-align:right}
#ab-ende .ab-neu{background:#e8f1ff;border-radius:12px;padding:6px 8px;font-weight:600}
#ab-ende button{min-height:48px;border-radius:24px;border:0;background:#e3e8ef;color:#0c2340;font:600 18px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}
#ab-ende button.gr{background:#2fb35a;color:#fff;min-height:56px;font-size:21px}#ab-ende button.gr.an{background:#1f8a43}
#ab-ende button.kl{background:none;min-height:44px;font-weight:500;font-size:17px;text-decoration:underline}
#ab-pause,#ab-netz{position:fixed;inset:0;z-index:75;background:#000a;display:flex;align-items:center;justify-content:center;padding:16px;font:18px/1.4 Atkinson Hyperlegible Next,system-ui,sans-serif}
#ab-pause>div,#ab-netz>div{background:#0c2340;color:#fff;border-radius:22px;padding:20px 16px;max-width:420px;width:100%}
#ab-pause h3,#ab-netz h3{margin:0 0 8px;font-size:24px}#ab-pause p,#ab-netz p{margin:0 0 12px}
#ab-pause button,#ab-netz button{display:block;width:100%;min-height:52px;margin:0 0 8px;border-radius:26px;border:0;background:#fff;color:#0c2340;font:600 18px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}
#ab-pause button.alt,#ab-netz button.alt{background:none;color:#fff;box-shadow:inset 0 0 0 2px #ffffffb0}
.ab-weg{display:none!important}`;
let ov=null;
function ui(){
  if(ov)return;
  const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  ov=document.createElement('div');ov.id='ablauf';ov.hidden=true;document.body.appendChild(ov);
  ov.addEventListener('click',klick);ov.addEventListener('pointerdown',wischStart);ov.addEventListener('pointerup',wischEnde);ov.addEventListener('input',eingabe);ov.addEventListener('change',eingabe);
  const hd=document.querySelector('header');
  if(hd){hd.style.position='relative';const b=document.createElement('button');b.id='ab-menu';b.setAttribute('aria-label','Menü');b.textContent='☰';b.onclick=menue;hd.appendChild(b);
    const r=document.createElement('button');r.id='ab-hilfe';r.textContent='📖\nRegeln';r.onclick=spielregeln;hd.appendChild(r);hd.classList.add('ab-mit')}
  import('./profilbild/frei.js').then(P=>P.laden()).catch(e=>console.warn('Profilbilder',e));
}
function sheet(html,onB){
  let s=document.getElementById('ab-sheet');
  if(!html){if(s)s.remove();return}
  if(!s){s=document.createElement('div');s.id='ab-sheet';s.setAttribute('role','dialog');s.setAttribute('aria-modal','true');document.body.appendChild(s)}
  s.innerHTML=`<div class="in">${html}</div>`;
  s.onclick=e=>{if(e.target===s)return sheet(null);const b=e.target.closest('[data-s]');if(b)onB(b.dataset.s)};
}

/* Profilbilder dieses Spiels (Josef 28.12.): derselbe gelbe Knopf neben „Regeln“ in jedem Spiel */
const PB='<svg viewBox="0 0 40 40" width="100%" height="100%"><circle cx="20" cy="20" r="20" fill="#ffd54a"/><circle cx="20" cy="16" r="7" fill="#6b4a2f"/><path d="M7 35q3-12 13-12t13 12q-13 9-26 0z" fill="#6b4a2f"/></svg>';
const profilbilder=()=>import('./profilbild/fenster.js').then(F=>F.oeffnen(S.id)).catch(e=>console.warn('Profilbilder',e));
/* Spielregeln (Josef 23.12.: gut sichtbarer Knopf): ausführlicher Text der Seite, sonst die Kurzfassung */
function spielregeln(){
  const lang=[...document.querySelectorAll('details')].find(d=>/^Regeln/.test((d.querySelector('summary')||{}).textContent||''));
  let t=lang?[...lang.children].filter(x=>x.tagName!=='SUMMARY').map(x=>x.outerHTML).join(''):'';
  if(!t&&S.so)t=`<ul>${S.so.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
  sheet(`<h3>📖 ${esc(S.name)} – Regeln</h3>${S.wichtig?`<p class="ab-wichtig">⚠️ ${esc(S.wichtig)}</p>`:''}<div class="ab-rt">${t}</div><button data-s="x">Zurück</button>`,()=>sheet(null));
}

/* ---------- Vorbereitung anzeigen (Josef 21.12., Auftrag B: einfacher Spielstart) ----------
   Startseite: Spielname + Zurück · „Wer spielt mit?“ · großer „Los!“ · graue Regel-Zeile „ändern ›“ · zugeklappt „So geht das Spiel“.
   Regel-Seite (hinter „ändern ›“): alle Einstellungen, Reihenfolge, „Wer fängt an?“, „Fertig“ und „Auf Standard zurücksetzen“.
   Geänderte Regeln merkt sich die App sofort pro Spiel (regeln-<id>, im Account gesichert). */
let seite='start',wisch=null,wischSperre=0;
const istStandard=r=>sichtbar(r).every(o=>JSON.stringify(r[o.id])===JSON.stringify(standard()[o.id]));
const hostName=p=>(p.leute[0]&&p.leute[0].name)||'Der Gastgeber';
function zeigePrep(){
  ui();ov.hidden=false;document.body.classList.add('ab-prep');
  if(seite==='regeln')return zeigeRegeln();
  const p=prep,host=isHost(),darf=host,r=p.regeln,g=G(r),sp=spielerVon(p),warte=(tisch&&p.warte)||[],fehler=warte.length?'':pruefe(p),team=teamSpiel(p);
  let h=`<div class="in"><div class="ab-kopf"><button class="ab-zur" data-a="heim" aria-label="Zurück">‹</button><h2>${esc(S.name)}</h2><button class="ab-pb" data-a="bilder" aria-label="Profilbilder">${PB}</button><button class="ab-hilfe" data-a="hilfe">📖<br>Regeln</button></div>`;
  h+=sichtbar(r).filter(o=>o.vorne).map(o=>optHtml({...o,name:''},r[o.id],darf?'opt':null)).join('');   // vorne: gleich hier wählbar statt unter „Regeln ändern“
  h+=`<h3 class="ab-wer">Wer spielt mit?${team?' '+I.knopf('Namen antippen oder rüberschieben = Seite wechseln.'):''}</h3>`;
  if(team){
    const t=teamsVon(p);
    h+=`<div class="ab-teams">${[0,1].map(k=>`<div class="ab-seite s${k}" data-seite="${k}"><div class="ab-sk">${['Rot','Blau'][k]}</div>${sp.filter(x=>t.zu[x.id]===k).map(x=>{
      const me=tisch?x.cid===Net.cid:x.id==='L0',kann=!tisch?darf:(me||(darf&&x.art==='cpu'));
      return`<button class="ab-chip" data-a="seite" data-id="${esc(x.id)}" ${kann?'':'disabled'} aria-label="${esc(x.name)} auf die andere Seite">${x.art==='cpu'?'🤖 ':''}${esc(x.name)}${me?' (du)':''}${kann?' <span aria-hidden="true">⇄</span>':''}</button>`}).join('')}</div>`).join('')}</div>`;
    if(tisch)h+=p.leute.filter(x=>!p.dabei.includes(x.id)).map(x=>personZeile(p,x,darf)).join('');
  }else{
    h+=p.leute.map((x,i)=>tisch?personZeile(p,x,darf):(i===0?`<div class="pl"><span class="n"><b>${esc(x.name)} (du)</b></span></div>`
      :`<div class="pl"><span class="n">${darf?`<input data-a="lname" data-i="${i}" maxlength="14" value="${esc(x.name)}" placeholder="Name (z. B. Oma)" aria-label="Name Spieler ${i+1}">`:`<b>${esc(x.name||'Spieler '+(i+1))}</b>`}</span>${darf?`<button data-a="lweg" data-i="${i}" aria-label="Spieler entfernen">✕</button>`:''}</div>`)).join('');
    h+=p.cpus.map((c,i)=>{const st=g.cpu&&g.cpu.stufen;
      return`<div class="pl">${darf&&st?`<button class="n ab-cpu" data-a="stufe" data-i="${i}" aria-label="${esc(c.name)}: Stufe wechseln"><b>🤖 ${esc(c.name)}</b><span>${esc(st[c.stufe]||'')} ⟳</span></button>`
        :`<span class="n"><b>🤖 ${esc(c.name)}</b>${st?`<span>${esc(st[c.stufe]||'')}</span>`:''}</span>`}${darf&&sp.length>g.min?`<button data-a="cweg" data-i="${i}" aria-label="Computer entfernen">✕</button>`:''}</div>`}).join('');
    if(warte.length)h+=warte.map(n=>`<div class="pl ab-wartet"><span class="n"><b>${n?`Warte auf ${esc(n)} …`:'Verbinde mit dem Tisch …'}</b></span></div>`).join('');
    const mPlatz=!tisch&&p.leute.length<Math.min(g.einHandy,g.max)&&(sp.length<g.max||p.cpus.length);
    if(darf&&((g.cpu&&sp.length<g.max)||mPlatz))h+=`<button class="ab-dazu" data-a="dazu">+ Mitspieler</button>`;
  }
  h+=darf?`<button class="los" data-a="los" ${fehler||warte.length?'disabled':''}>Los!</button>${warte.length&&wartetLange(p)?`<button class="ab-ohne" data-a="ohne">Ohne ${esc(warte.join(' und '))} starten</button>`:''}${fehler?`<p class="err">${esc(fehler)}</p>`:''}`:`<p class="ab-warte">${esc(hostName(p))} startet gleich.</p>`;
  if(sichtbar(r).length||sp.length>1)h+=`<button class="ab-regelz" data-a="regeln"><span>${tisch&&!host?(istStandard(r)?'Standard-Regeln':'Regeln von '+esc(hostName(p))):(ls.get('regeln-'+S.id)&&!istStandard(r)?'Regeln wie letztes Mal':'Standard-Regeln')}</span><span>${darf?'ändern ›':'ansehen ›'}</span></button>`;
  h+=`</div>`;
  const y=ov.scrollTop;ov.innerHTML=h;ov.scrollTop=y;
  const h2=ov.querySelector('.ab-kopf h2');for(let f=28;h2&&f>17&&h2.scrollWidth>h2.clientWidth;)h2.style.fontSize=--f+'px';   // lange Namen passen neben die Knöpfe
}
function personZeile(p,x,darf){   // am Tisch: Gastgeber tippt an, wer mitspielt und wer zuschaut
  const ja=p.dabei.includes(x.id),me=x.id===Net.cid;
  return`<div class="pl"><span class="n"><b>${esc(x.name)}${me?' (du)':''}</b></span>${darf?`<button data-a="dabei" data-id="${esc(x.id)}" class="${ja?'an':''}">${ja?'spielt mit ✓':'schaut zu'}</button>`:`<span class="ab-st">${ja?'spielt mit':'schaut zu'}</span>`}</div>`;
}
function zeigeRegeln(){
  const p=prep,darf=isHost(),r=p.regeln,sp=spielerVon(p),team=teamSpiel(p),opts=sichtbar(r).filter(o=>!o.vorne);
  let h=`<div class="in"><div class="ab-kopf"><button class="ab-zur" data-a="fertig" aria-label="Zurück">‹</button><h2>Regeln</h2></div>`;
  h+=opts.map(o=>optHtml(o,r[o.id],darf?'opt':null)).join('');
  if(sp.length>2&&!team){
    h+=`<div class="opt"><div>Reihenfolge</div>${sp.map((x,i)=>`<div class="pl"><span class="n"><b>${i+1}. ${esc(x.name)}</b></span>${darf?`<button data-a="hoch" data-id="${esc(x.id)}" ${i?'':'disabled'} aria-label="nach vorne">↑</button><button data-a="runter" data-id="${esc(x.id)}" ${i<sp.length-1?'':'disabled'} aria-label="nach hinten">↓</button>`:''}</div>`).join('')}</div>`;
  }
  if(sp.length>1){
    const sv=sp.some(x=>x.id===p.start)?p.start:'zufall';
    h+=`<div class="opt"><div>Wer fängt an?</div><div class="seg">${darf?[['zufall','Zufall'],...sp.map(x=>[x.id,x.name])].map(([v,t])=>`<button data-a="start" data-v="${esc(v)}" class="${sv===v?'an':''}">${esc(t)}</button>`).join(''):`<b>${sv==='zufall'?'Zufall':esc((sp.find(x=>x.id===sv)||{}).name||'Zufall')}</b>`}</div></div>`;
  }
  h+=`<button class="los" data-a="fertig">${darf?'Fertig':'Zurück'}</button>`;
  if(darf)h+=`<button class="ab-klein" data-a="standard">Auf Standard zurücksetzen</button>`;
  h+=`</div>`;
  ov.innerHTML=h;
}
function optHtml(o,v,a){
  if(o.knopf){const t=S.optionen.find(x=>x.id===o.id).name;return a?`<button class="ab-schalter ${v?'ist':''}" data-a="${a}" data-o="${o.id}" data-v="${!v}" aria-pressed="${!!v}"><span>${o.knopf} ${esc(t)}</span><i>${v?'An':'Aus'}</i></button>`:v?`<p class="ab-schalter ist"><span>${o.knopf} ${esc(t)}</span></p>`:''}
  if(o.werte==='janein')return `<div class="opt"><div>${esc(o.name)}</div><div class="seg">${a?[[true,'Ja'],[false,'Nein']].map(([w,t])=>`<button data-a="${a}" data-o="${o.id}" data-v="${w}" class="${v===w?'an':''}">${t}</button>`).join(''):`<b>${v?'Ja':'Nein'}</b>`}</div></div>`;
  return `<div class="opt"><div>${esc(o.name)}</div><div class="seg">${a?o.werte.map(([w,t])=>`<button data-a="${a}" data-o="${o.id}" data-v="${esc(JSON.stringify(w))}" class="${v===w?'an':''}">${esc(t)}</button>`).join(''):`<b>${esc(wertText(o,v))}</b>`}</div></div>`;
}
function optWert(o,raw){return o.werte==='janein'?raw==='true':JSON.parse(raw)}
function merkeAllein(){if(!tisch&&!prep.regeln.aufgabe)ls.set('ablauf-allein:'+S.id,{leute:prep.leute,cpus:prep.cpus,reihe:prep.reihe,start:prep.start})}
function aendern(f){f(prep);auffuellen(prep);if(tisch)Net.send({t:'_prep',prep});else merkeAllein();zeigePrep()}
function seiteWechseln(id){
  const p=prep,x=spielerVon(p).find(y=>y.id===id);if(!x)return;
  if(!isHost()){if(tisch&&x.cid===Net.cid)Net.send({t:'_team',v:1-teamsVon(p).zu[id]});return}
  if(tisch&&x.art!=='cpu'&&x.cid!==Net.cid)return;
  aendern(p=>{const t=teamsVon(p);t.zu[id]=1-(t.zu[id]||0)});
}
function klick(e){
  const b=e.target.closest('[data-a]');if(!b||b.disabled)return;
  const a=b.dataset.a,p=prep;
  if(a==='heim')return heim();
  if(a==='bilder')return profilbilder();
  if(a==='hilfe')return spielregeln();   // auch für Mitspieler (Josef 25.12.)
  if(a==='regeln'){seite='regeln';ov.scrollTop=0;return zeigePrep()}
  if(a==='fertig'){seite='start';ov.scrollTop=0;return zeigePrep()}
  if(a==='seite'){if(Date.now()<wischSperre)return;return seiteWechseln(b.dataset.id)}
  if(!isHost())return;
  const g=G(p.regeln);
  if(a==='dabei')return aendern(p=>{const id=b.dataset.id;if(p.dabei.includes(id))p.dabei=p.dabei.filter(x=>x!==id);else{if(spielerVon(p).length>=g.max&&p.cpus.length)p.cpus.pop();if(spielerVon(p).length<g.max)p.dabei.push(id)}});
  if(a==='dazu'){
    const mensch=!tisch&&p.leute.length<Math.min(g.einHandy,g.max)&&(spielerVon(p).length<g.max||p.cpus.length),cpu=!!g.cpu&&spielerVon(p).length<g.max;
    const neuMensch=()=>aendern(p=>{if(spielerVon(p).length>=g.max)p.cpus.pop();const id='L'+Date.now().toString(36);p.leute.push({id,name:''});p.dabei.push(id)});   // voll: Person ersetzt einen Computer
    const neuCpu=()=>aendern(p=>{p.cpus.push(cpuNeu(p,p.cpus.length))});
    if(mensch&&cpu)return sheet(`<h3>Wer spielt mit?</h3><button data-s="cpu">🤖 Computer</button><button data-s="mensch">Person an diesem Handy</button><button class="alt" data-s="x">Abbrechen</button>`,
      s=>{sheet(null);if(s==='cpu')neuCpu();if(s==='mensch'){neuMensch();setTimeout(()=>{const f=ov.querySelectorAll('input[data-a=lname]');if(f.length)f[f.length-1].focus()},50)}});
    return mensch?neuMensch():cpu?neuCpu():null;
  }
  if(a==='lweg')return aendern(p=>{const x=p.leute.splice(+b.dataset.i,1)[0];p.dabei=p.dabei.filter(i=>i!==x.id)});
  if(a==='cweg')return aendern(p=>{p.cpus.splice(+b.dataset.i,1);p.reihe=p.reihe.filter(id=>!/^c\d/.test(id))});
  if(a==='stufe')return aendern(p=>{const c=p.cpus[+b.dataset.i],n=(g.cpu.stufen||[]).length||1;c.stufe=(c.stufe+1)%n;c.auto=false});
  if(a==='opt')return aendern(p=>{const o=S.optionen.find(x=>x.id===b.dataset.o);p.regeln=Object.assign({},p.regeln,{[o.id]:optWert(o,b.dataset.v)});ls.set('regeln-'+S.id,p.regeln)});
  if(a==='standard')return aendern(p=>{p.regeln=standard();ls.set('regeln-'+S.id,null);p.start='zufall';p.reihe=[]});
  if(a==='hoch'||a==='runter')return aendern(p=>{const ids=spielerVon(p).map(x=>x.id),i=ids.indexOf(b.dataset.id),j=a==='hoch'?i-1:i+1;if(j<0||j>=ids.length)return;[ids[i],ids[j]]=[ids[j],ids[i]];p.reihe=ids});
  if(a==='start')return aendern(p=>{p.start=b.dataset.v});
  if(a==='los')return los();
  if(a==='ohne'){ohneWarten=true;return los()}
}
/* Rüberschieben eines Namens (Teamspiel): waagrecht wischen = Seite wechseln */
function wischStart(e){const c=e.target.closest('.ab-chip');wisch=c&&!c.disabled?{id:c.dataset.id,x:e.clientX}:null}
function wischEnde(e){if(!wisch)return;const w=wisch;wisch=null;if(Math.abs(e.clientX-w.x)>35){wischSperre=Date.now()+400;seiteWechseln(w.id)}}
function eingabe(e){
  const t=e.target;if(t.dataset.a!=='lname'||!isHost())return;
  prep.leute[+t.dataset.i].name=t.value.trim().slice(0,14);
  merkeAllein();
  if(e.type==='change')zeigePrep();
}
/* ---------- Spiel starten ---------- */
function los(){
  const p=prep;auffuellen(p);if((p.warte||[]).length||pruefe(p))return zeigePrep();
  let sp=spielerVon(p);const team=teamSpiel(p),gewechselt=team?teamsAusgleichen(p):[];
  if(team)sp=teamReihe(p,sp);
  let start=p.start==='zufall'?rnd(sp.length):Math.max(0,sp.findIndex(x=>x.id===p.start));
  if(!p.regeln.aufgabe)ls.set('regeln-'+S.id,p.regeln);   // „Gemerkt“ = letzte Einstellung dieses Spiels
  if(tisch&&Net.role==='host')ls.set('ablauf-reihe:'+tisch,sp.map(x=>x.id));
  seite='start';
  starte(Object.assign({spieler:sp,regeln:p.regeln,start,tisch:!!tisch,runde:1},team?{teams:sp.map(x=>teamsVon(p).zu[x.id])}:{}));
  if(gewechselt.length&&window.Live)Live.ereignis(`Seiten ausgeglichen: ${gewechselt.join(', ')} ${gewechselt.length>1?'wechseln':'wechselt'} das Team`);
}
/* Ticket 12: Spielerfarben – Profilfarbe hat Vorrang; gleiche Profilfarbe: wer zuerst am Tisch war, behält sie; sonst freie Farbe */
const SPF=['#e5383b','#1e88e5','#2e9d4a','#e0a100','#8e44ad','#ef6c00'];
function farbenFuer(sp){
  const leute=(tisch&&window.Tisch&&Tisch.data&&Tisch.data.leute)||{},pf=(ls.get('profil')||{}).f,ok=f=>/^#[0-9a-f]{6}$/i.test(f||'');
  const wer=sp.map((x,i)=>{let f=null,ab=Infinity;
    if(x.art==='mensch'){if(!tisch){if(x.id==='L0'){f=pf;ab=0}}
      else{const e=Object.values(leute).find(l=>l&&l.name===x.name);if(e){f=e.f;ab=typeof e.ab==='number'?e.ab:Infinity}}}
    return{i,f:ok(f)?f.toLowerCase():null,ab}});
  const out=sp.map(()=>null),weg=new Set();
  [...wer].sort((a,b)=>a.ab-b.ab||a.i-b.i).forEach(w=>{if(w.f&&!weg.has(w.f)){out[w.i]=w.f;weg.add(w.f)}});
  out.forEach((f,i)=>{if(!f){const frei=SPF.find(c=>!weg.has(c))||SPF[i%6];out[i]=frei;weg.add(frei)}});
  return out;
}
const farbenAn=su=>{if(window.Live)Live.farben=su&&Array.isArray(su.farben)&&su.farben.length?su.farben:null};
function starte(su){
  su=Object.assign({},su,{farben:farbenFuer(su.spieler),lauf:Date.now().toString(36)+Math.random().toString(36).slice(2,8)});   // Kennung dieses Spiels (Spielebuch)
  setup=su;phase='spiel';endeInfo=null;pause=[];farbenAn(setup);
  ls.set(KEY(),{setup,phase,tisch});
  if(window.Live&&(su.runde||1)===1)Live.neu();
  sheet(null);zeigeEnde();if(ov)ov.hidden=true;document.body.classList.remove('ab-prep');
  if(tisch)Net.send({t:'_start',setup});
  S.start(setup);pauseUi();
}
/* Nochmal (Auftrag C, Josef 21.12.): keine Rückfragen. Wer anfängt, ergibt sich aus dem Spiel (reihum, Gewinner, Verlierer; sonst reihum).
   Am Tisch: wer „Ich hör auf“ gedrückt hat oder weg ist, fällt raus (zu wenige → Computer springt ein); Neue nur mit „Nochmal mit …“. */
let wunsch={},aufhoerer={};   // Tisch, beim Gastgeber: cid → Name („👍 Ich will nochmal“ / „Ich hör auf“)
function amTisch(){return tisch?new Set([Net.cid,...Net.peers.map(x=>x.cid)]):null}
function neueLeute(){   // am Tisch, aber nicht im letzten Spiel und nicht „hör auf“
  if(!tisch||!setup)return[];
  return Net.peers.filter(x=>!setup.spieler.some(y=>y.cid===x.cid)&&!aufhoerer[x.cid]).map(x=>({cid:x.cid,name:x.name}));
}
function naechsteSpieler(mitNeuen){   // → {spieler, geaendert, ersatz:[Namen, für die der Computer einspringt]}
  const g=G(setup.regeln),da=amTisch();let sp=setup.spieler.map(x=>Object.assign({},x)),geaendert=false;const ersatz=[];
  if(tisch){
    for(let i=sp.length-1;i>=0;i--){const x=sp[i];if(x.art!=='mensch'||(da.has(x.cid)&&!aufhoerer[x.cid]))continue;
      geaendert=true;
      if(setup.teams||sp.length-1<g.min){if(!g.cpu)return null;ersatz.push(x.name);sp[i]={id:'c'+i+'x',name:x.name,art:'cpu',stufe:(g.cpu&&g.cpu.standard)||0}}
      else sp.splice(i,1)}
    if(mitNeuen)for(const n of neueLeute()){
      const ci=sp.findIndex(x=>x.art==='cpu');const neu={id:n.cid,name:n.name,art:'mensch',cid:n.cid};
      if(ci>=0){sp[ci]=neu;geaendert=true}else if(!setup.teams&&sp.length<g.max){sp.push(neu);geaendert=true}}
    if(!sp.some(x=>x.art==='mensch'))return null;
  }
  return{spieler:sp,geaendert,ersatz};
}
function nochmal(mitNeuen){
  const n=setup.spieler.length,regel=S.naechste||startRegel||'reihum';
  const nx=naechsteSpieler(mitNeuen);
  if(!nx)return zurPrep();
  wunsch={};
  if(nx.geaendert){   // andere Besetzung: neue Serie, Teams bleiben an ihren Plätzen
    const teams=setup.teams?nx.spieler.map((_,i)=>setup.teams[i]):undefined;
    return starte(Object.assign({},setup,{spieler:nx.spieler,start:rnd(nx.spieler.length),runde:1},teams?{teams}:{}));
  }
  let st=(setup.start+1)%n;
  const ei=endeInfo||{};
  if(regel==='gewinner'&&ei.sieger&&ei.sieger.length)st=ei.sieger[0];
  if(regel==='verlierer'&&ei.verlierer&&ei.verlierer.length)st=ei.verlierer[0];
  starte(Object.assign({},setup,{start:st,runde:(setup.runde||1)+1}));
}
function neuStarten(){   // mitten im Spiel: gleiche Leute, gleiche Regeln, von vorne (Spielstand der Serie bleibt)
  if(!setup)return;wunsch={};
  starte(Object.assign({},setup,{runde:(setup.runde||1)+1}));
}
function zurPrep(){
  if(setup&&setup.teams&&prep){const t=teamsVon(prep);setup.spieler.forEach((x,i)=>{const id=x.art==='mensch'&&tisch?x.cid:x.id;if(id)t.zu[id]=setup.teams[i]})}
  phase='prep';setup=null;wunsch={};aufhoerer={};seite='start';ohneWarten=false;prepSeit=Date.now();fehltSeit={};endeInfo=null;pause=[];
  if(!prep)prep=neuPrep();
  if(tisch){leuteSync();const alt=ls.get('ablauf-reihe:'+tisch);if(alt&&alt.length)prep.reihe=alt}
  ls.set(KEY(),{phase:'prep',tisch});
  zeigeEnde();pauseUi();
  if(tisch&&Net.role==='host')Net.send({t:'_prep',prep});
  zeigePrep();warteStand();
}

/* ---------- Spielende ---------- */
function ende(info){
  if(!setup)return;endeInfo=info||{};
  if(phase!=='ende'){ergebnis(endeInfo);rekordPruefen(endeInfo)}
  phase='ende';
  ls.set(KEY(),{setup,phase:'spiel',tisch,fertig:true});
  if(tisch)Net.send({t:'_ende',info:endeInfo});
  zeigeEnde();
}
/* Spielebuch (A8/B1): Ergebnis automatisch eintragen – nur Gastgeber bzw. allein, nicht gegen den Computer, mind. 2 Menschen.
   info: {sieger:[i], verlierer:[i], punkte:[…] (optional, mehr = besser), extra:{kniffel:[…], vergessen:[…]}}; teil = mehrere Ergebnisse pro Spiel (z. B. Neunerln-Runden) */
/* Tagesaufgabe: Sieg eines einzelnen Menschen gegen den Computer (an diesem Handy) */
function aufgabe(info){
  const sp=setup?setup.spieler:[],ich=sp.findIndex(x=>x.art==='mensch'),sg=info.sieger||[];
  if(tisch||!window.Auth||!Auth.konto||sp.length<2||sp.filter(x=>x.art==='mensch').length!==1||!sg.includes(ich))return;
  if(!setup.teams&&sg.length>1)return;   // unentschieden
  const staerke=Math.min(...sp.filter(x=>x.art==='cpu').map(x=>x.stufe|0));
  import('./challenge.js').then(C=>C.meld(S.id,staerke,'computer')).catch(e=>console.warn('Tagesaufgabe',e));
}
function ergebnis(info,teil){
  try{
    aufgabe(info);
    if(!setup||(tisch&&!isHost())||!window.Auth||!Auth.konto)return;
    const sp=setup.spieler;if(sp.length<2||sp.some(x=>x.art!=='mensch'))return;
    const leute=(window.Tisch&&Tisch.data&&Tisch.data.leute)||{};
    const uidVon=x=>{if(!tisch)return x.id==='L0'?Auth.konto.uid:null;
      const e=Object.entries(leute).find(([,l])=>l&&!l.gast&&l.name===x.name);return e?e[0]:null};
    const sieger=(info.sieger||[]).filter(i=>i>=0&&i<sp.length);
    const pt=Array.isArray(info.punkte)&&info.punkte.length===sp.length?info.punkte.map(v=>typeof v==='number'?v:null):null;
    let platz;
    if(pt&&pt.every(v=>v!==null))platz=pt.map(v=>1+pt.filter(w=>w>v).length);
    else{const verl=(info.verlierer||[]);platz=sp.map((_,i)=>sieger.includes(i)?1:(verl.includes(i)&&sp.length>2?sp.length:2));if(!sieger.length)platz=sp.map(()=>1)}
    const e={id:(setup.lauf||Date.now().toString(36))+(teil!=null?'-'+teil:''),spiel:S.id,name:S.name,datum:Date.now(),quelle:'app',
      sp:sp.map((x,i)=>({n:String(x.name).slice(0,30),u:uidVon(x),p:platz[i],pt:pt?pt[i]:null})),s:sieger,x:info.extra||{}};
    const l=ls.get('buch-ausgang')||[];if(!l.some(x=>x.id===e.id)&&!(ls.get('buch-gesendet')||[]).includes(e.id)){l.push(e);ls.set('buch-ausgang',l.slice(-50));ls.set('buch-gesendet',(ls.get('buch-gesendet')||[]).concat(e.id).slice(-30))}
    import('./buch.js').then(m=>m.senden()).catch(()=>{});
  }catch(err){console.warn('Spielebuch',err)}
}
/* Rangliste (Ticket 33, Josef 25.12.): {namen, werte, wenig (weniger = besser), platz:[…] (sonst aus den Werten), ich, mitte(i), text(i)} */
function rangliste(o){
  const besser=(a,b)=>o.wenig?a<b:a>b,platz=o.platz||o.werte.map(v=>1+o.werte.filter(w=>besser(w,v)).length);
  return `<div class="ab-rang">${o.namen.map((_,i)=>i).sort((a,b)=>platz[a]-platz[b]||a-b).map(i=>
    `<div class="${platz[i]===1?'erst':''}${i===o.ich?' ich':''}"><span>${['🥇','🥈','🥉'][platz[i]-1]||platz[i]+'.'}</span>`+
    `<span class="nm">${esc(o.namen[i])}</span><small>${o.mitte?o.mitte(i):''}</small><b>${o.text?o.text(i):o.werte[i]}</b></div>`).join('')}</div>`;
}
/* Rangliste im Ende-Fenster: aus info.punkte oder info.rang {werte, wenig, platz, einheit}; ohne Punkte (Mühle …) keine */
function endeRang(){
  const ei=endeInfo||{},sp=setup?setup.spieler:[],r=ei.rang||(ei.punkte?{werte:ei.punkte}:null);
  if(!r||!Array.isArray(r.werte)||r.werte.length!==sp.length||r.werte.some(v=>typeof v!=='number'))return '';
  let g=sp.map((_,i)=>[i]);   // Zeilen; im Teamspiel eine je Team
  if(setup.teams)g=[0,1].map(k=>g.flat().filter(i=>setup.teams[i]===k));
  const ich=tisch?sp.findIndex(x=>x.cid===Net.cid):-1,werte=g.map(x=>r.werte[x[0]]);
  return rangliste({namen:g.map(x=>x.map(i=>sp[i].name).join(' & ')),werte,wenig:r.wenig,platz:setup.teams?null:r.platz,
    ich:g.findIndex(x=>x.includes(ich)),text:i=>werte[i]+(r.einheit?' '+esc(r.einheit):'')});
}
function siegerText(){
  const ei=endeInfo||{},sp=setup?setup.spieler:[];
  if(setup&&setup.teams&&ei.sieger&&ei.sieger.length){const k=setup.teams[ei.sieger[0]];return `🎉 ${k===0?'Rot':'Blau'} gewinnt!`}
  const n=(ei.sieger||[]).filter(i=>sp[i]).map(i=>sp[i].name);
  return n.length===1?`🎉 ${esc(n[0])} gewinnt!`:n.length>1?`🎉 ${n.map(esc).join(' und ')} gewinnen!`:'Spiel vorbei.';
}
/* Plan Y (21.12.): eigener Rekord am Spielende → Banner „Angeben“ oben im Ende-Fenster (Knöpfe bleiben unten an ihrer Stelle).
   Nur mit Account, nur gegen Menschen (mind. 2), einmal je Partie. */
let anBanner='',anRek=null,anLauf=ls.get('an-lauf');
function rekordPruefen(info){
  try{
    if(!setup||!window.Auth||!Auth.konto)return;
    const sp=setup.spieler,lauf=(setup.lauf||'')+'|'+JSON.stringify(info.sieger||[]);if(anLauf===lauf)return;anLauf=lauf;ls.set('an-lauf',lauf);anBanner='';anRek=null;
    if(sp.length<2||sp.some(x=>x.art!=='mensch'))return;
    const ich=tisch?sp.findIndex(x=>x.cid===Net.cid):sp.findIndex(x=>x.id==='L0');if(ich<0)return;
    import('./angeben.js').then(async A=>{const L=await A.nachSpiel(S.id,info,ich);if(!L.length||phase!=='ende')return;anRek=L[0];anBanner=A.banner(L[0]);zeigeEnde()}).catch(e=>console.warn('Angeben',e));
  }catch(e){console.warn('Angeben',e)}
}
function zeigeEnde(){
  let e=document.getElementById('ab-ende');
  if(phase!=='ende'){if(e)e.remove();return}
  ui();
  if(!e){e=document.createElement('div');e.id='ab-ende';e.setAttribute('role','dialog');document.body.appendChild(e)}
  const host=isHost(),team=!!(setup&&setup.teams);
  let h=`<b>${siegerText()}</b>${endeRang()}${anBanner||''}`;
  if(host){
    const w=Object.values(wunsch),neu=neueLeute(),nx=tisch&&setup?naechsteSpieler(false):null,g=setup?G(setup.regeln):{};
    if(tisch&&w.length)h+=`<p class="ab-w">Wollen nochmal: <span>${w.map(x=>esc(x)+' 👍').join(' ')}</span></p>`;
    if(tisch&&Object.keys(aufhoerer).length)h+=`<p class="ab-w">Schaut zu: ${Object.values(aufhoerer).map(esc).join(', ')}</p>`;
    const mit=neu.length&&setup?naechsteSpieler(true):null,rein=mit?neu.filter(x=>mit.spieler.some(y=>y.cid===x.cid)):[];
    if(rein.length){
      const nm=rein.map(x=>esc(x.name)).join(' und '),ers=nx&&nx.ersatz.length?` (🤖 für ${nx.ersatz.map(esc).join(', ')})`:'';
      h+=`<p class="ab-neu">${nm} ${rein.length>1?'sind':'ist'} neu am Tisch</p><button class="gr" data-e="mit">Nochmal mit ${nm}</button>${nx?`<button data-e="nochmal">Nochmal ohne ${nm}${ers}</button>`:''}`;
    }else if(tisch&&!nx)h+=`<button class="gr" data-e="neu">Mitspieler wählen</button>`;
    else{
      const ers=nx&&nx.ersatz.length?` (🤖 für ${nx.ersatz.map(esc).join(', ')})`:'';
      h+=`<button class="gr" data-e="nochmal">${team?'Teams bleiben – Los':'Nochmal'}${ers}</button>`;
    }
    h+=`<button data-e="neu">${team?'Teams ändern':'Mitspieler oder Regeln ändern'}</button>`;
    h+=`<button class="kl" data-e="${tisch?'tisch':'fertig'}">${tisch?'Anderes Spiel':'Fertig'}</button>`;
  }else{
    const ja=!!wunschIch,aus=!!aufhoerIch;
    h+=`<p>${esc((window.Tisch&&Tisch.data&&Tisch.data.hostName)||'Der Gastgeber')} entscheidet, wie es weitergeht.</p>`;
    if(aus)h+=`<p class="ab-w">Du schaust beim nächsten Spiel zu.</p><button data-e="doch">Doch mitspielen</button>`;
    else h+=`<button class="gr${ja?' an':''}" data-e="will">${ja?'👍 Du willst nochmal':'👍 Ich will nochmal'}</button><button class="kl" data-e="hoerauf">Ich hör auf (schau zu)</button>`;
  }
  e.innerHTML=h;
  if(anRek&&window.Angeben)Angeben.verbinden(e,anRek);
  e.onclick=ev=>{const b=ev.target.closest('[data-e]');if(!b)return;const x=b.dataset.e;
    if(x==='nochmal')nochmal(false);
    if(x==='mit')nochmal(true);
    if(x==='neu')zurPrep();
    if(x==='tisch')zumTisch();
    if(x==='fertig')heim();
    if(x==='will'){wunschIch=!wunschIch;Net.send({t:'_wunsch',ja:wunschIch});zeigeEnde()}
    if(x==='hoerauf'){aufhoerIch=true;wunschIch=false;Net.send({t:'_aufhoeren',ja:true});zeigeEnde()}
    if(x==='doch'){aufhoerIch=false;Net.send({t:'_aufhoeren',ja:false});zeigeEnde()}};
}
let wunschIch=false,aufhoerIch=false;   // Gast: eigene Wahl am Spielende

/* U2 A: „Zum Tisch“ beendet das Spiel nicht mehr (auch beim Gastgeber nur Pause, Spielstand bleibt). Ist das Spiel schon vorbei,
   oder tippt der Gastgeber „Spiel beenden“, wird es für alle beendet und vom Tisch genommen. */
const heim=()=>(window.Auth&&Auth.heim?Auth.heim():location.href='./');
function zumTisch(){if(phase==='ende'&&tisch&&Net.role==='host')return beenden();heim()}
function beenden(){
  ls.set(KEY(),null);
  if(!tisch||Net.role!=='host')return heim();
  Net.leave();const t=window.Tisch&&Tisch.spielEnde?Tisch.spielEnde():null;
  Promise.race([Promise.resolve(t),new Promise(r=>setTimeout(r,3000))]).then(()=>setTimeout(heim,300));
}
/* ---------- Pause / Wiederkehr ---------- */
function pauseUi(){
  let d=document.getElementById('ab-pause');
  const zeig=phase!=='prep'&&(pause.length||(tisch&&Net.role==='guest'&&hostWeg));
  if(!zeig){if(d)d.remove();return}
  ui();
  if(!d){d=document.createElement('div');d.id='ab-pause';d.setAttribute('role','dialog');document.body.appendChild(d)}
  let h;
  if(Net.role==='guest'&&hostWeg)h=`<h3>Pause</h3><p>Der Gastgeber ist gerade weg. Sobald er zurück ist, geht es weiter – der Spielstand bleibt.</p><button class="alt" data-p="tisch">Zum Tisch</button>`;
  else{
    const namen=pause.map(i=>esc(setup.spieler[i].name)).join(', ');
    h=`<h3>${namen} ${pause.length>1?'sind':'ist'} weg</h3><p>Das Spiel wartet. ${pause.length>1?'Kommen sie':'Kommt '+namen} zurück, geht's weiter – der Spielstand bleibt.</p>`;
    if(Net.role==='host'){
      const i=pause[0];
      if(G(setup.regeln).cpu&&S.cpuUebernimmt)h+=`<button data-p="cpu">Computer spielt für ${esc(setup.spieler[i].name)}</button>`;
      if(S.entfernen&&setup.spieler.length-1>=G(setup.regeln).min)h+=`<button class="alt" data-p="weg">${esc(setup.spieler[i].name)} rausnehmen</button>`;
      h+=`<button class="alt" data-p="ende">Spiel beenden</button>`;
    }else h=h.replace('</h3>',' '+I.knopf('Der Gastgeber kann auch den Computer übernehmen lassen.')+'</h3>');
  }
  /* U3: solange allein spielen + wer gerade allein spielt */
  const TT=window.Tisch,wer=Net.role==='guest'&&hostWeg?[(TT&&TT.data&&TT.data.hostName)||'']:pause.map(i=>setup.spieler[i].name);
  const soloL=Object.values((TT&&TT.data&&TT.data.leute)||{}).filter(l=>l&&l.solo).map(l=>`${esc(l.name)} spielt ${esc(l.solo)}`);
  if(soloL.length)h+=`<p class="k" style="opacity:.85">🎮 ${soloL.join(' · ')}</p>`;
  if(tisch&&TT&&TT.alleinSpielen&&TT.code)h+=`<button class="alt" data-p="allein">🎮 Solange allein spielen</button>`;
  d.innerHTML=`<div>${h}</div>`;
  d.onclick=e=>{const b=e.target.closest('[data-p]');if(!b)return;const i=pause[0];
    if(b.dataset.p==='allein')return sheet(`<h3>Solange allein spielen</h3><p>Sobald ${esc(wer.join(', '))} zurück ist, geht es automatisch hierher zurück. Dein Lauf wird gespeichert.</p>${TT.SOLO.map(s=>`<button data-s="${esc(s.id)}">${esc(s.name)}</button>`).join('')}<button class="alt" data-s="x">Doch nicht</button>`,s=>{sheet(null);if(s!=='x')TT.alleinSpielen(s,wer,location.pathname.split('/').pop()||'./')});
    if(b.dataset.p==='tisch')(window.Auth&&Auth.heim?Auth.heim():location.href='./');
    if(b.dataset.p==='cpu'){setup.spieler[i]=Object.assign({},setup.spieler[i],{art:'cpu',cid:null,stufe:(G(setup.regeln).cpu.standard)||0,name:setup.spieler[i].name});pause=pause.filter(x=>x!==i);neuesSetup();S.cpuUebernimmt(i);weiter()}
    if(b.dataset.p==='weg'){const idx=i;setup.spieler.splice(idx,1);pause=pause.filter(x=>x!==idx).map(x=>x>idx?x-1:x);if(setup.start>=setup.spieler.length)setup.start=0;neuesSetup();S.entfernen(idx);weiter()}
    if(b.dataset.p==='ende'){pause=[];zurPrep()}};
}
function neuesSetup(){ls.set(KEY(),{setup,phase:phase==='ende'?'spiel':phase,tisch});if(tisch)Net.send({t:'_setup',setup})}
function weiter(){if(tisch)Net.send({t:'_pause',pause});pauseUi();if(!pause.length&&S.weiter)S.weiter()}

/* U2 D: Gast wartet auf den Gastgeber – nicht aufgeben, „Nochmal versuchen“ anbieten */
function netzFehler(){
  let d=document.getElementById('ab-netz');
  if(!(tisch&&Net.role==='guest'&&Net.state==='error')){if(d)d.remove();return}
  ui();
  if(!d){d=document.createElement('div');d.id='ab-netz';d.setAttribute('role','dialog');document.body.appendChild(d)}
  d.innerHTML=`<div><h3>Warte auf den Gastgeber</h3><p>${esc(Net.fehler)}</p><button data-n="nochmal">Nochmal versuchen</button><button class="alt" data-n="tisch">Zum Tisch</button></div>`;
  d.onclick=e=>{const b=e.target.closest('[data-n]');if(!b)return;if(b.dataset.n==='nochmal')Net.nochmal();if(b.dataset.n==='tisch')heim()};
}
/* ---------- Online (nur am Tisch) ---------- */
function tischHaken(){if(window.Tisch&&Tisch.on){warteStand();Tisch.on(()=>{warteStand();if(document.getElementById('ab-pause'))pauseUi()});return}setTimeout(tischHaken,500)}   // U3: Pause-Fenster zeigt, wer allein spielt
function netz(){
  tischHaken();
  Net.on('join',p=>{
    if(Net.role!=='host')return;
    if(phase==='prep'){leuteSync();Net.send({t:'_prep',prep});zeigePrep();return warteStand()}
    Net.send({t:'_start',setup,still:true});
    if(phase==='ende'){Net.send({t:'_ende',info:endeInfo});zeigeEnde()}
    const i=setup.spieler.findIndex(x=>x.cid===p.cid);
    if(i>=0&&pause.includes(i)){pause=pause.filter(x=>x!==i);weiter()}
    else if(pause.length)Net.send({t:'_pause',pause});
  });
  Net.on('leave',p=>{
    if(Net.role!=='host'||!p)return;
    if(phase==='prep'){leuteSync();Net.send({t:'_prep',prep});zeigePrep();return warteStand()}
    if(phase==='ende'){delete wunsch[p.cid];zeigeEnde();return}   // nach Spielende: „Nochmal“ geht mit denen, die noch da sind
    const i=setup?setup.spieler.findIndex(x=>x.cid===p.cid&&x.art==='mensch'):-1;
    if(i>=0&&!pause.includes(i)){pause.push(i);Net.send({t:'_pause',pause});pauseUi()}
  });
  Net.on('msg',(d,from)=>{
    if(!d||typeof d.t!=='string'||d.t[0]!=='_')return;
    if(Net.role==='host'){
      const cid=from&&from.cid;
      if(d.t==='_wunsch'&&cid){const n=(Net.peers.find(x=>x.cid===cid)||{}).name||'';if(d.ja)wunsch[cid]=n;else delete wunsch[cid];return zeigeEnde()}
      if(d.t==='_aufhoeren'&&cid){const n=(Net.peers.find(x=>x.cid===cid)||{}).name||'';if(d.ja){aufhoerer[cid]=n;delete wunsch[cid]}else delete aufhoerer[cid];if(prep&&phase==='prep'){leuteSync();aendern(p=>{if(d.ja)p.dabei=p.dabei.filter(x=>x!==cid)})}return zeigeEnde()}
      if(phase!=='prep'||!prep)return;
      if(d.t==='_team'&&teamSpiel(prep)){const x=spielerVon(prep).find(y=>y.cid===cid&&y.art==='mensch');if(x)aendern(p=>{teamsVon(p).zu[x.id]=d.v===1?1:0})}
      return;
    }
    if(d.t==='_prep'){prep=d.prep;aufhoerIch=false;if(phase!=='prep'){phase='prep';setup=null;pause=[];zeigeEnde();pauseUi()}zeigePrep()}
    if(d.t==='_start'){const neu=!setup||!d.still;setup=d.setup;farbenAn(setup);if(neu||phase==='prep'){phase='spiel';endeInfo=null;if(ov)ov.hidden=true;document.body.classList.remove('ab-prep');zeigeEnde();if(S.gast)S.gast(setup)}pauseUi();zuschauer()}
    if(d.t==='_setup'){setup=d.setup;farbenAn(setup);zuschauer()}
    if(d.t==='_ende'){endeInfo=d.info;const neu=phase!=='ende';phase='ende';wunschIch=false;if(neu)rekordPruefen(endeInfo||{});zeigeEnde()}
    if(d.t==='_pause'){pause=d.pause||[];pauseUi()}
  });
  Net.on('change',()=>{
    if(Net.role==='guest'){const w=Net.state==='lost'||Net.state==='connecting';if(w!==hostWeg){hostWeg=w;pauseUi()}}
    netzFehler();
    if(!Net.role&&tisch){   // Online-Spiel vorbei (Gastgeber hat beendet oder Beitreten ging nicht)
      zuschauerWeg();
      ui();ov.hidden=false;ov.innerHTML=`<div class="in"><h2>${esc(S.name)}</h2><div class="box"><p>${esc(Net.fehler||'Die Verbindung zum Spiel ist weg.')}</p><button data-x="tisch" style="width:100%">Zum Tisch</button></div></div>`;
      ov.querySelector('[data-x]').onclick=()=>(window.Auth&&Auth.heim?Auth.heim():location.href='./');
    }
  });
}
function zuschauer(){   // Spiele, bei denen man nicht zuschauen kann (z. B. Schiffe): Hinweis
  if(!tisch||S.zuschauen!==false||Net.role==='host')return zuschauerWeg();
  if(setup&&!setup.spieler.some(x=>x.cid===Net.cid)){ui();ov.hidden=false;ov.innerHTML=`<div class="in"><h2>${esc(S.name)}</h2><div class="box"><p>Diese Runde schaust du zu. Beim nächsten Spiel bist du dabei.</p><button data-x style="width:100%">Zum Tisch</button></div></div>`;ov.querySelector('[data-x]').onclick=()=>(window.Auth&&Auth.heim?Auth.heim():location.href='./')}
  else zuschauerWeg();
}
function zuschauerWeg(){if(ov&&phase!=='prep')ov.hidden=true}

/* ---------- Menü (statt Online-Kasten) ---------- */
function menue(){
  const host=isHost(),laeuft=phase==='spiel'||phase==='ende';
  sheet(`<h3>${esc(S.name)}</h3>
    ${host&&laeuft?`<button data-s="neustart">↻ Neu starten</button>`:''}
    ${host?`<button data-s="neu">Mitspieler oder Regeln ändern</button>`:''}
    ${tisch?'<button data-s="tisch">Zum Tisch (Spiel macht Pause)</button>':`<button class="alt" data-s="alle">Aufhören</button>`}
    ${tisch&&host&&phase!=='prep'?'<button class="alt" data-s="beenden">Spiel beenden (für alle)</button>':''}
    ${window.Auth&&Auth.konto?'<button class="alt" data-s="ticket">Fehler melden / Idee</button>':''}
    <button class="alt" data-s="x">Zurück zum Spiel</button><p class="k" style="opacity:.6;font-size:14px;text-align:center">Version ${Net.VER||''}</p>`,s=>{
    if(s==='x')return sheet(null);
    if(s==='ticket'){sheet(null);return import('./ticket.js').then(m=>m.oeffnen())}
    if(s==='beenden')return sheet(`<h3>Spiel für alle beenden?</h3><p>Der Spielstand geht verloren, alle kommen zurück an den Tisch.</p><button data-s="ja">Ja, beenden</button><button class="alt" data-s="x">Nein</button>`,t=>{sheet(null);if(t==='ja')beenden()});
    if(s==='alle'){sheet(null);return heim()}   // Aufhören: Spiel bleibt gespeichert, beim nächsten Öffnen geht es weiter
    if(s==='tisch')return zumTisch();
    if(s==='neustart'){if(phase==='spiel')return sheet(`<h3>Nochmal von vorne?</h3><p>Dieses Spiel ist dann weg.</p><button data-s="ja">Ja, neu starten</button><button class="alt" data-s="x">Nein, weiterspielen</button>`,t=>{sheet(null);if(t==='ja')neuStarten()});sheet(null);return nochmal(false)}
    if(s==='neu'){if(phase==='spiel')return sheet(`<h3>Spiel abbrechen?</h3><p>Dieses Spiel ist dann weg. Danach kannst du Mitspieler und Regeln ändern.</p><button data-s="ja">Ja, abbrechen</button><button class="alt" data-s="x">Nein, weiterspielen</button>`,t=>{sheet(null);if(t==='ja')zurPrep()});sheet(null);zurPrep()}
  });
}

/* ---------- Start ---------- */
/* U4: Spielzeit messen (zeit.js) – nur solange gespielt wird, nicht in Pause/Vorbereitung */
function zeitAn(){const q=()=>window.Zeit&&Zeit.quelle(()=>S&&phase==='spiel'&&!pause.length&&!hostWeg&&!(document.getElementById('ab-netz'))?S.id:null);
  if(window.Zeit)return q();const s=document.createElement('script');s.src='zeit.js';s.onload=q;document.head.appendChild(s)}
function spiel(steck){
  S=steck;ui();zeitAn();
  if(S.tipp&&!(S.optionen||[]).some(o=>o.id==='lernhilfe'))S.optionen=[...(S.optionen||[]),{id:'lernhilfe',name:'Lernhilfe ℹ️',werte:'janein',standard:true,nur:()=>!!tisch}];   /* am Tisch entscheidet der Gastgeber */
  // Tisch? tisch.js trägt "net-<spiel>" mit tisch:true ein. Alte Online-Verbindungen (ohne Tisch) gibt es nicht mehr.
  const n=ls.get('net-'+S.net);
  if(n&&!n.tisch){ls.set('net-'+S.net,null)}
  tisch=n&&n.tisch?(ls.get('tisch')||{}).code||'tisch':null;
  if(tisch){startRegel=ls.get('ablauf-startregel:'+tisch+':'+S.id);netz();Net.setup({game:S.net,el:null,name:meinName,max:12,da:()=>!!(prep||setup)})}
  if(window.Live)Live.start();
  const sv=ls.get(KEY());
  if(isHost()){
    /* Tagesaufgabe: ein fertiges oder anderes Spiel nicht einfach fortsetzen */
    const kurzNeu=AUFGABE!=null&&!tisch&&sv&&sv.setup&&!(sv.setup.regeln||{}).aufgabe;
    if(kurzNeu&&!sv.fertig&&sv.phase==='spiel')sheet(`<h3>Du hast ein angefangenes Spiel</h3><button data-s="neu">🎯 Kurze Aufgabe starten (altes Spiel weg)</button><button class="alt" data-s="alt">Altes Spiel weiterspielen</button>`,
      s=>{sheet(null);if(s==='alt'){history.replaceState(history.state,'',location.pathname);location.reload()}else{ls.set(KEY(),null);location.reload()}});
    if(AUFGABE!=null&&!tisch&&sv&&sv.fertig)ls.set(KEY(),null);
    else if(!kurzNeu&&sv&&sv.phase==='spiel'&&sv.setup&&(sv.tisch||null)===(tisch||null)&&S.fortsetzen){   // Spielstand übersteht Neuladen
      setup=sv.setup;phase='spiel';farbenAn(setup);
      if(S.fortsetzen(setup))return;
      setup=null;phase='prep';
    }
    prep=neuPrep();zurPrep();
  }else{   // Gast: wartet auf die Vorbereitung vom Gastgeber
    ov.hidden=false;ov.innerHTML=`<div class="in"><h2>${esc(S.name)}</h2><div class="box"><p>Verbinde mit dem Gastgeber …</p></div></div>`;
  }
}
/* Rundenende (Josef 22.12.): am Tisch kann der Gastgeber von hier das Spiel wechseln – das laufende macht Pause */
const andersKnopf=cls=>tisch&&Net.role==='host'?`<button class="${cls}" data-anders>Anderes Spiel</button>`:'';
document.addEventListener('click',e=>{if(e.target.closest('[data-anders]'))zumTisch()});
window.Ablauf={spiel,ende,ergebnis,rangliste,andersKnopf,takt:ms=>ms*2,   // Josef 23.12.: Züge des Computers halb so schnell
  get tippen(){return S&&S.tipp?i=>S.tipp(i):null},
  get setup(){return setup},get tisch(){return !!tisch},get host(){return isHost()},get pausiert(){return pause.length>0||hostWeg},get phase(){return phase},
  get ich(){return setup&&tisch?setup.spieler.findIndex(x=>x.cid===Net.cid):-1},
  darf(i){const x=setup&&setup.spieler[i];if(!x||x.art!=='mensch'||this.pausiert)return false;return tisch?x.cid===Net.cid:true},
  cpu(i){const x=setup&&setup.spieler[i];return !!x&&x.art==='cpu'},
  idx(cid){return setup?setup.spieler.findIndex(x=>x.cid===cid&&x.art==='mensch'):-1},
  name(i){return setup&&setup.spieler[i]?setup.spieler[i].name:''},
  on:(e,f)=>{(H[e]=H[e]||[]).push(f)}};
})();
