/* Gemeinsamer Ablauf aller Spiele (Plan Abschnitte 4–8):
   Spielvorbereitung (gleicher Bildschirm bei jedem Spiel, allein und am Tisch), Pause/Wiederkehr,
   Spielende mit „Nochmal“ / „Anderes Spiel“, kleines Menü statt Online-Kasten.
   Jedes Spiel beschreibt sich mit einem Steckbrief:
     Ablauf.spiel({
       id, net, name,                     // id = Datei-Name, net = Name im Online-Teil (net.js)
       min, max,                          // Spielerzahl (Zahl oder Funktion(regeln))
       einHandy,                          // so viele Menschen gehen an EINEM Handy (weiterreichen)
       cpu: {stufen:[…], standard, namen:[…]} | null,   // Computergegner
       teams: false | (regeln)=>bool,     // Teamspiel 2 gegen 2 (Plan Startablauf 4): Gastgeber wählt jedes Mal, wie Teams gebildet
                                          // werden (selbst einteilen / Zufall / jeder wählt selbst) und wie lange sie bleiben
       optionen: [{id, name, werte:[[wert,'Text'],…] | 'janein', standard, nur:(r)=>bool}],
       naechste: 'reihum'|'gewinner'|'verlierer'|null,  // wer beginnt das nächste Spiel; null = Gastgeber legt fest
       rundenText: 'Text für die Übersicht', zuschauen: true|false,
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

let S=null,tisch=null,phase='prep',setup=null,endeInfo=null,pause=[],prep=null,hostWeg=false,startRegel=null,frageReihe=false;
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
   wahl: wie Mitspieler gewählt werden, wenn zu viele da sind · quelle: gemerkt|standard|abstimmen
   stimmen: {id: regeln} · start: 'zufall' oder id */
function neuPrep(){
  const g=G(gemerkt()),cpuN=g.cpu?Math.max(0,g.min-1):0;
  const p={leute:[],dabei:[],cpus:[],reihe:[],wahl:null,quelle:'gemerkt',regeln:gemerkt(),stimmen:{},start:'zufall',gemeldet:[]};
  const alt=ls.get('ablauf-allein:'+S.id);
  if(!tisch){
    if(alt&&alt.leute){Object.assign(p,{leute:alt.leute,cpus:alt.cpus||[],reihe:alt.reihe||[],start:alt.start||'zufall'});p.leute[0].name=meinName()}
    else{p.leute=[{id:'L0',name:meinName()}];for(let i=0;i<cpuN;i++)p.cpus.push(cpuNeu(p,i))}
    p.dabei=p.leute.map(x=>x.id);
  }
  return p;
}
function cpuNeu(p,i){const c=G(p.regeln).cpu||{};const nm=(c.namen||['Computer'])[i%(c.namen||['Computer']).length];return {name:(c.namen||[]).length>1?nm:(i?nm+' '+(i+1):nm),stufe:c.standard??0}}
function spielerVon(p){
  const m=p.leute.filter(x=>p.dabei.includes(x.id)).map(x=>({id:x.id,name:x.name,art:'mensch',cid:tisch?x.id:null}));
  const c=p.cpus.map((x,i)=>({id:'c'+i,name:x.name,art:'cpu',stufe:x.stufe}));
  const all=[...m,...c];
  const ord=p.reihe.filter(id=>all.some(x=>x.id===id));
  all.forEach(x=>{if(!ord.includes(x.id))ord.push(x.id)});
  return ord.map(id=>all.find(x=>x.id===id));
}
function zuViele(p){return p.leute.length>G(p.regeln).max}
/* ---------- Teams (2 gegen 2) ---------- */
const teamSpiel=p=>!!(S.teams&&W(S.teams,p.regeln))&&spielerVon(p).length===4;
function teamsVon(p){if(!p.teams)p.teams={art:null,bleiben:null,zu:{}};return p.teams}
function losTeams(p){const t=teamsVon(p),ids=spielerVon(p).map(x=>x.id).sort(()=>Math.random()-.5);t.zu={};ids.forEach((id,i)=>t.zu[id]=i%2)}
function teamFehler(p){
  if(!teamSpiel(p))return'';const t=teamsVon(p),sp=spielerVon(p);
  if(!t.art)return'Teams: bitte wählen, wie die Teams gebildet werden.';
  const a=sp.filter(x=>t.zu[x.id]===0).length,b=sp.filter(x=>t.zu[x.id]===1).length;
  if(a!==2||b!==2)return'Teams: in jedes Team gehören genau 2 Spieler.';
  if(!t.bleiben)return'Teams: bitte wählen, wie lange die Teams bleiben.';
  return'';
}
/* Spielreihenfolge im Teamspiel: abwechselnd Team 1 / Team 2 – Partner sitzen sich gegenüber */
function teamReihe(p,sp){const t=teamsVon(p),A=sp.filter(x=>t.zu[x.id]===0),B=sp.filter(x=>t.zu[x.id]===1);return[A[0],B[0],A[1],B[1]]}
function pruefe(p){
  const g=G(p.regeln),sp=spielerVon(p);
  if(sp.length<g.min)return `Es braucht mindestens ${g.min} Spieler${g.cpu?' – Computer dazunehmen':''}.`;
  if(sp.length>g.max)return `Höchstens ${g.max} Spieler.`;
  if(!tisch&&p.leute.length>g.einHandy)return g.einHandy===1?'Hier hat jeder geheime Karten: an einem Handy spielt nur einer. Bitte die anderen Menschen entfernen (oder Computer nehmen).':`An einem Handy gehen höchstens ${g.einHandy} Menschen.`;
  if(tisch&&!sp.some(x=>x.art==='mensch'))return 'Mindestens ein Mensch muss mitspielen.';
  return teamFehler(p);
}
/* Menschen am Tisch (MQTT) in die Vorbereitung übernehmen */
function leuteSync(){
  if(!tisch||Net.role!=='host'||!prep)return;
  const now=[{id:Net.cid,name:meinName()},...Net.peers.map(x=>({id:x.cid,name:x.name}))];
  const neu=now.filter(x=>!prep.leute.some(y=>y.id===x.id));
  prep.leute=now;
  prep.dabei=prep.dabei.filter(id=>now.some(x=>x.id===id));
  const g=G(prep.regeln);
  if(!prep.wahl){neu.forEach(x=>{if(!prep.dabei.includes(x.id))prep.dabei.push(x.id)})}
  if(prep.leute.length>g.max&&!prep.wahl)prep.wahl='gastgeber';
  while(spielerVon(prep).length>g.max&&prep.cpus.length)prep.cpus.pop();
  if(prep.dabei.length>g.max)prep.dabei=prep.dabei.slice(0,g.max);
}

/* ---------- Oberfläche ---------- */
const CSS=`
#ablauf{position:fixed;inset:0;z-index:60;background:#0c2340;color:#fff;overflow:auto;padding:14px 14px 90px;font:17px/1.4 Fredoka,system-ui,sans-serif;-webkit-overflow-scrolling:touch}
#ablauf[hidden]{display:none}
#ablauf .in{max-width:520px;margin:auto}
#ablauf h2{margin:0 0 4px;font-size:28px}#ablauf h3{margin:0 0 8px;font-size:19px}
#ablauf .box{background:#ffffff14;border-radius:16px;padding:12px;margin:0 0 12px}
#ablauf p{margin:0 0 8px}#ablauf small,#ablauf .k{opacity:.8;font-size:14px}
#ablauf button{font:600 16px Fredoka,system-ui,sans-serif;cursor:pointer;border:0;border-radius:22px;min-height:44px;padding:0 14px;background:#ffffff26;color:#fff}
#ablauf button.an{background:#fff;color:#0c2340}
#ablauf button:disabled{opacity:.45;cursor:default}
#ablauf .los{display:block;width:100%;min-height:58px;font-size:22px;background:#2fb35a;margin-top:8px}
#ablauf .seg{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}#ablauf .seg button{flex:1 1 auto}
#ablauf .pl{display:flex;align-items:center;gap:8px;min-height:48px;border-bottom:1px solid #ffffff22}
#ablauf .pl:last-child{border:0}
#ablauf .pl .n{flex:1;min-width:0}
#ablauf .pl .n b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#ablauf .pl input{width:100%;min-height:40px;font:inherit;border-radius:10px;border:0;padding:0 8px;color:#0c2340}
#ablauf .pl button{min-height:40px;min-width:40px;padding:0 10px}
#ablauf .opt{margin:0 0 10px}#ablauf .opt>div:first-child{margin:0 0 4px;font-weight:600}
#ablauf .err{color:#ffd54a;font-weight:600}
#ablauf .ueb{background:#ffffff22;border-radius:16px;padding:12px;margin:12px 0 0}
#ablauf .ueb div{margin:0 0 4px}
#ab-menu{position:absolute;top:12px;right:12px;z-index:5;min-width:44px;min-height:40px;border-radius:20px;border:2px solid #ffffffb0;background:none;color:#fff;font:600 20px Fredoka,system-ui,sans-serif;cursor:pointer;padding:0 12px}
#ab-sheet{position:fixed;inset:0;z-index:95;background:#0008;display:flex;align-items:flex-end;justify-content:center;font:17px/1.4 Fredoka,system-ui,sans-serif}
#ab-sheet .in{background:#0c2340;color:#fff;width:100%;max-width:520px;border-radius:22px 22px 0 0;padding:18px 16px calc(16px + env(safe-area-inset-bottom))}
#ab-sheet h3{margin:0 0 10px;font-size:22px}#ab-sheet p{margin:0 0 10px}
#ab-sheet button{display:block;width:100%;min-height:54px;margin:0 0 8px;border-radius:27px;border:0;background:#fff;color:#0c2340;font:600 19px Fredoka,system-ui,sans-serif;cursor:pointer}
#ab-sheet button.alt{background:none;color:#fff;box-shadow:inset 0 0 0 2px #ffffffb0}
#ab-ende{position:fixed;left:10px;right:10px;bottom:calc(64px + env(safe-area-inset-bottom));z-index:65;max-width:520px;margin:auto;background:#0c2340;color:#fff;border-radius:18px;padding:12px;box-shadow:0 6px 24px #0007;font:17px/1.35 Fredoka,system-ui,sans-serif;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#ab-ende b{flex:1 1 100%}
#ab-ende button{flex:1 1 auto;min-height:48px;border-radius:24px;border:0;background:#fff;color:#0c2340;font:600 17px Fredoka,system-ui,sans-serif;cursor:pointer}
#ab-ende button.alt{background:none;color:#fff;box-shadow:inset 0 0 0 2px #ffffffb0}
#ab-pause,#ab-netz{position:fixed;inset:0;z-index:75;background:#000a;display:flex;align-items:center;justify-content:center;padding:16px;font:18px/1.4 Fredoka,system-ui,sans-serif}
#ab-pause>div,#ab-netz>div{background:#0c2340;color:#fff;border-radius:22px;padding:20px 16px;max-width:420px;width:100%}
#ab-pause h3,#ab-netz h3{margin:0 0 8px;font-size:24px}#ab-pause p,#ab-netz p{margin:0 0 12px}
#ab-pause button,#ab-netz button{display:block;width:100%;min-height:52px;margin:0 0 8px;border-radius:26px;border:0;background:#fff;color:#0c2340;font:600 18px Fredoka,system-ui,sans-serif;cursor:pointer}
#ab-pause button.alt,#ab-netz button.alt{background:none;color:#fff;box-shadow:inset 0 0 0 2px #ffffffb0}
.ab-weg{display:none!important}`;
let ov=null;
function ui(){
  if(ov)return;
  const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  ov=document.createElement('div');ov.id='ablauf';ov.hidden=true;document.body.appendChild(ov);
  ov.addEventListener('click',klick);ov.addEventListener('input',eingabe);ov.addEventListener('change',eingabe);
  const hd=document.querySelector('header');
  if(hd){hd.style.position='relative';const b=document.createElement('button');b.id='ab-menu';b.setAttribute('aria-label','Menü');b.textContent='☰';b.onclick=menue;hd.appendChild(b)}
}
function sheet(html,onB){
  let s=document.getElementById('ab-sheet');
  if(!html){if(s)s.remove();return}
  if(!s){s=document.createElement('div');s.id='ab-sheet';s.setAttribute('role','dialog');s.setAttribute('aria-modal','true');document.body.appendChild(s)}
  s.innerHTML=`<div class="in">${html}</div>`;
  s.onclick=e=>{if(e.target===s)return sheet(null);const b=e.target.closest('[data-s]');if(b)onB(b.dataset.s)};
}

/* ---------- Vorbereitung anzeigen ---------- */
function zeigePrep(){
  ui();ov.hidden=false;document.body.classList.add('ab-prep');
  const p=prep,host=isHost(),r=p.regeln,g=G(r),sp=spielerVon(p),fehler=pruefe(p);
  const darf=host;
  let h=`<div class="in"><h2>${esc(S.name)}</h2><p class="k">${tisch?(host?'Du bist Gastgeber: du stellst ein, die anderen sehen live mit.':'Der Gastgeber stellt ein – du siehst live mit.'):(g.cpu?'Allein: gegen den Computer'+(g.einHandy>1?' oder mehrere an diesem Handy (weiterreichen).':'.'):'Allein: mehrere an diesem Handy (weiterreichen).')}</p>`;
  /* Mitspieler */
  h+=`<div class="box"><h3>Mitspieler <small>(${g.min===g.max?g.min:g.min+'–'+g.max} Spieler)</small></h3>`;
  if(tisch&&zuViele(p)){
    h+=`<p class="k">Mehr Leute als Plätze. ${darf?'Wie wird ausgewählt?':''}</p>`;
    if(darf)h+=`<div class="seg">${[['gastgeber','Ich wähle aus'],['melden','Jeder meldet sich'],['zufall','Zufall']].map(([v,t])=>`<button data-a="wahl" data-v="${v}" class="${p.wahl===v?'an':''}">${t}</button>`).join('')}</div>`;
    else h+=`<p>${p.wahl==='melden'?'Wer zuerst tippt, spielt mit.':p.wahl==='zufall'?'Der Zufall entscheidet.':'Der Gastgeber wählt aus.'}</p>`;
    if(p.wahl==='zufall'&&darf)h+=`<button data-a="losen">Auslosen</button>`;
    if(p.wahl==='melden'&&!host){const ja=p.dabei.includes(Net.cid);h+=`<button data-a="melden" class="${ja?'an':''}" style="width:100%;margin:4px 0 8px">${ja?'Du spielst mit ✓ (antippen = doch nicht)':'Ich will mitspielen!'}</button>`}
  }
  h+=p.leute.map((x,i)=>{
    const ja=p.dabei.includes(x.id),me=tisch&&x.id===Net.cid;
    const tog=tisch&&zuViele(p)&&darf&&(p.wahl!=='zufall');
    return `<div class="pl"><span class="n">${!tisch&&darf&&i>0?`<input data-a="lname" data-i="${i}" maxlength="14" value="${esc(x.name)}" aria-label="Name Spieler ${i+1}">`:`<b>${esc(x.name)}${me?' (du)':''}</b>`}${tisch?`<small>${ja?'spielt mit':'schaut zu'}</small>`:''}</span>
      ${tog?`<button data-a="dabei" data-id="${esc(x.id)}" class="${ja?'an':''}">${ja?'✓ dabei':'dazu'}</button>`:''}
      ${!tisch&&darf&&i>0?`<button data-a="lweg" data-i="${i}" aria-label="Spieler entfernen">✕</button>`:''}</div>`}).join('');
  if(!tisch&&darf&&p.leute.length<Math.min(g.einHandy,g.max)&&(sp.length<g.max||p.cpus.length))h+=`<button data-a="ldazu" style="margin-top:6px">+ Mitspieler an diesem Handy</button>`;
  if(g.cpu){
    h+=p.cpus.map((c,i)=>`<div class="pl"><span class="n"><b>🤖 ${esc(c.name)}</b>${g.cpu.stufen?`<small>Computer · ${esc(g.cpu.stufen[c.stufe]||'')}</small>`:'<small>Computer</small>'}</span>
      ${darf&&g.cpu.stufen?`<button data-a="stufe" data-i="${i}">Stufe</button>`:''}${darf?`<button data-a="cweg" data-i="${i}" aria-label="Computer entfernen">✕</button>`:''}</div>`).join('');
    if(darf&&sp.length<g.max)h+=`<button data-a="cdazu" style="margin-top:6px">+ Computer</button>`;
  }
  h+=`</div>`;
  /* Teams (nur Teamspiel mit 4 Spielern) */
  if(teamSpiel(p)){
    const t=teamsVon(p),TN=['Team 1','Team 2'],TF=['#e5383b','#1e88e5'];
    h+=`<div class="box"><h3>Teams</h3>`;
    if(darf)h+=`<p class="k">Wie werden die Teams gebildet?</p><div class="seg">${[['selbst','Ich teile ein'],['zufall','Zufall'],...(tisch?[['waehlen','Jeder wählt selbst']]:[])].map(([v,x])=>`<button data-a="tart" data-v="${v}" class="${t.art===v?'an':''}">${x}</button>`).join('')}</div>`;
    else h+=`<p>${t.art==='zufall'?'Zufall':t.art==='waehlen'?'Jeder wählt sein Team selbst.':t.art==='selbst'?'Der Gastgeber teilt ein.':'Der Gastgeber wählt gleich, wie die Teams gebildet werden.'}</p>`;
    if(t.art){
      if(t.art==='zufall'&&darf)h+=`<button data-a="tlos" style="margin:0 0 6px">Neu auslosen</button>`;
      h+=sp.map(x=>{const z=t.zu[x.id],me=tisch&&x.cid===Net.cid;
        const kann=t.art==='selbst'&&darf||t.art==='waehlen'&&(me||(darf&&x.art==='cpu'));
        return`<div class="pl"><span class="n"><b style="color:${z!=null?TF[z]:'#fff'}">${esc(x.name)}${x.art==='cpu'?' 🤖':''}${me?' (du)':''}</b><small>${z!=null?TN[z]:'noch kein Team'}</small></span>
          ${kann?[0,1].map(k=>`<button data-a="team" data-id="${esc(x.id)}" data-v="${k}" class="${z===k?'an':''}">${TN[k]}</button>`).join(''):''}</div>`}).join('');
    }
    if(darf)h+=`<p class="k" style="margin-top:8px">Wie lange bleiben die Teams?</p><div class="seg">${[['spiel','Nur dieses Spiel'],['immer','Auch bei „Nochmal“']].map(([v,x])=>`<button data-a="tbleib" data-v="${v}" class="${t.bleiben===v?'an':''}">${x}</button>`).join('')}</div>`;
    else if(t.bleiben)h+=`<p class="k">${t.bleiben==='immer'?'Teams bleiben auch bei „Nochmal“.':'Teams gelten nur für dieses Spiel.'}</p>`;
    h+=`</div>`;
  }
  /* Regeln */
  const opts=sichtbar(r);
  if(opts.length){
    h+=`<div class="box"><h3>Regeln</h3>`;
    if(darf)h+=`<div class="seg">${[['gemerkt','Gemerkt'],['standard','Standard'],...(tisch?[['abstimmen','Abstimmen']]:[])].map(([v,t])=>`<button data-a="quelle" data-v="${v}" class="${p.quelle===v?'an':''}">${t}</button>`).join('')}</div>`;
    if(p.quelle==='abstimmen'){
      const n=Object.keys(p.stimmen).length,menschen=sp.filter(x=>x.art==='mensch').length;
      h+=`<p class="k">Alle Mitspieler stimmen ab: ${n} von ${menschen} haben abgestimmt.</p>`;
      const mine=p.stimmen[Net.cid];
      if(sp.some(x=>x.cid===Net.cid)){
        const v=Object.assign({},r,stimmeEntwurf||mine||{});
        h+=opts.map(o=>optHtml(o,v[o.id],'sopt')).join('')+`<button data-a="stimme" class="an" style="width:100%">${mine?'Stimme ändern':'Abstimmen'}</button>`;
      }
      if(darf)h+=`<button data-a="auswerten" style="width:100%;margin-top:8px">Abstimmung auswerten</button>`;
    }else h+=opts.map(o=>optHtml(o,r[o.id],darf?'opt':null)).join('');
    h+=`</div>`;
  }
  /* Reihenfolge */
  const team=teamSpiel(p),tf=team&&!teamFehler(p);
  if(sp.length>1){
    h+=`<div class="box"><h3>Spieler-Reihenfolge</h3>`;
    if(team)h+=tf?`<p>${teamReihe(p,sp).map(x=>esc(x.name)).join(' → ')}</p><p class="k">Teamspiel: abwechselnd, Partner sitzen sich gegenüber.</p>`:`<p class="k">Ergibt sich aus den Teams.</p>`;
    else if(frageReihe&&tisch&&darf&&p.reiheOk===undefined)h+=`<p>${sp.map(x=>esc(x.name)).join(' → ')}</p><p>Spieler-Reihenfolge ändern?</p><div class="seg"><button data-a="reiheok" data-v="0">Nein, so lassen</button><button data-a="reiheok" data-v="1">Ja, ändern</button></div>`;
    else h+=sp.map((x,i)=>`<div class="pl"><span class="n"><b>${i+1}. ${esc(x.name)}</b></span>${darf&&!(frageReihe&&tisch&&!p.reiheOk)?`<button data-a="hoch" data-id="${esc(x.id)}" ${i?'':'disabled'} aria-label="nach vorne">↑</button><button data-a="runter" data-id="${esc(x.id)}" ${i<sp.length-1?'':'disabled'} aria-label="nach hinten">↓</button>`:''}</div>`).join('');
    h+=`</div>`;
    /* Wer fängt an */
    h+=`<div class="box"><h3>Wer fängt an?</h3>${darf?`<div class="seg"><button data-a="start" data-v="zufall" class="${p.start==='zufall'?'an':''}">Zufall</button>${sp.map(x=>`<button data-a="start" data-v="${esc(x.id)}" class="${p.start===x.id?'an':''}">${esc(x.name)}</button>`).join('')}</div>`:`<p>${p.start==='zufall'?'Zufall':esc((sp.find(x=>x.id===p.start)||{}).name||'Zufall')}</p>`}
      ${S.rundenText?`<p class="k">Danach: ${esc(S.rundenText)}</p>`:''}</div>`;
  }
  /* Übersicht */
  h+=`<div class="ueb"><h3>Übersicht</h3><div><b>Spieler:</b> ${sp.map(x=>esc(x.name)+(x.art==='cpu'?' 🤖':'')).join(', ')||'–'}</div>
    ${tf?`<div><b>Teams:</b> ${[0,1].map(k=>sp.filter(x=>teamsVon(p).zu[x.id]===k).map(x=>esc(x.name)).join(' + ')).join(' gegen ')}</div>`:''}
    ${opts.length?`<div><b>Regeln:</b> ${opts.map(o=>esc(o.name)+': '+esc(wertText(o,r[o.id]))).join(' · ')}</div>`:''}
    ${sp.length>1?`<div><b>Beginnt:</b> ${p.start==='zufall'?'Zufall':esc((sp.find(x=>x.id===p.start)||{}).name||'Zufall')}</div>`:''}
    ${tisch&&p.leute.some(x=>!p.dabei.includes(x.id))?`<div><b>Schauen zu:</b> ${p.leute.filter(x=>!p.dabei.includes(x.id)).map(x=>esc(x.name)).join(', ')}</div>`:''}
    ${fehler?`<p class="err">${esc(fehler)}</p>`:''}
    ${!fehler&&darf&&p.quelle==='abstimmen'?'<p class="err">Erst die Abstimmung auswerten.</p>':''}
    ${!fehler&&darf&&frageReihe&&tisch&&p.reiheOk===undefined&&sp.length>1&&!team?'<p class="err">Bitte oben beantworten: Spieler-Reihenfolge ändern?</p>':''}
    ${darf?`<button class="los" data-a="los" ${fehler||(p.quelle==='abstimmen')||(frageReihe&&tisch&&p.reiheOk===undefined&&sp.length>1&&!team)?'disabled':''}>Los!</button>`:'<p class="k">Der Gastgeber tippt auf „Los“.</p>'}</div></div>`;
  const y=ov.scrollTop;ov.innerHTML=h;ov.scrollTop=y;
}
let stimmeEntwurf=null;
function optHtml(o,v,a){
  if(o.werte==='janein')return `<div class="opt"><div>${esc(o.name)}</div><div class="seg">${a?[[true,'Ja'],[false,'Nein']].map(([w,t])=>`<button data-a="${a}" data-o="${o.id}" data-v="${w}" class="${v===w?'an':''}">${t}</button>`).join(''):`<b>${v?'ja':'nein'}</b>`}</div></div>`;
  return `<div class="opt"><div>${esc(o.name)}</div><div class="seg">${a?o.werte.map(([w,t])=>`<button data-a="${a}" data-o="${o.id}" data-v="${esc(JSON.stringify(w))}" class="${v===w?'an':''}">${esc(t)}</button>`).join(''):`<b>${esc(wertText(o,v))}</b>`}</div></div>`;
}
function optWert(o,raw){return o.werte==='janein'?raw==='true':JSON.parse(raw)}
function aendern(f){f(prep);if(tisch)Net.send({t:'_prep',prep,frage:frageReihe});else ls.set('ablauf-allein:'+S.id,{leute:prep.leute,cpus:prep.cpus,reihe:prep.reihe,start:prep.start});zeigePrep()}
function klick(e){
  const b=e.target.closest('[data-a]');if(!b||b.disabled)return;
  const a=b.dataset.a,p=prep;
  if(!isHost()){   // Gast: nur melden und abstimmen
    if(a==='melden')return Net.send({t:'_melden',ja:!p.dabei.includes(Net.cid)});
    if(a==='sopt'){const o=S.optionen.find(x=>x.id===b.dataset.o);stimmeEntwurf=Object.assign({},p.regeln,stimmeEntwurf||p.stimmen[Net.cid]||{},{[o.id]:optWert(o,b.dataset.v)});return zeigePrep()}
    if(a==='stimme'){Net.send({t:'_stimme',r:Object.assign({},p.regeln,stimmeEntwurf||{})});return}
    if(a==='team')return Net.send({t:'_team',v:+b.dataset.v});
    return;
  }
  const sp=spielerVon(p),g=G(p.regeln);
  if(a==='wahl')return aendern(p=>{p.wahl=b.dataset.v;if(p.wahl==='melden')p.dabei=p.dabei.filter(id=>id===Net.cid)});
  if(a==='losen')return aendern(p=>{const ids=p.leute.map(x=>x.id).sort(()=>Math.random()-.5);p.dabei=ids.slice(0,g.max-p.cpus.length)});
  if(a==='melden'||a==='dabei')return aendern(p=>{const id=b.dataset.id||Net.cid;if(p.dabei.includes(id))p.dabei=p.dabei.filter(x=>x!==id);else if(spielerVon(p).length<g.max)p.dabei.push(id)});
  if(a==='ldazu')return aendern(p=>{if(spielerVon(p).length>=g.max)p.cpus.pop();const id='L'+Date.now().toString(36);p.leute.push({id,name:'Spieler '+(p.leute.length+1)});p.dabei.push(id)});
  if(a==='lweg')return aendern(p=>{const x=p.leute.splice(+b.dataset.i,1)[0];p.dabei=p.dabei.filter(i=>i!==x.id)});
  if(a==='cdazu')return aendern(p=>{p.cpus.push(cpuNeu(p,p.cpus.length))});
  if(a==='cweg')return aendern(p=>{p.cpus.splice(+b.dataset.i,1);p.reihe=p.reihe.filter(id=>!/^c\d/.test(id))});
  if(a==='stufe')return aendern(p=>{const c=p.cpus[+b.dataset.i],n=(g.cpu.stufen||[]).length||1;c.stufe=(c.stufe+1)%n});
  if(a==='quelle')return aendern(p=>{p.quelle=b.dataset.v;p.stimmen={};if(p.quelle==='gemerkt')p.regeln=gemerkt();if(p.quelle==='standard')p.regeln=standard()});
  if(a==='opt')return aendern(p=>{const o=S.optionen.find(x=>x.id===b.dataset.o);p.regeln=Object.assign({},p.regeln,{[o.id]:optWert(o,b.dataset.v)});
    const g2=G(p.regeln);while(spielerVon(p).length>g2.max&&p.cpus.length)p.cpus.pop();if(!g2.cpu)p.cpus=[];
    if(!tisch&&g2.cpu)while(spielerVon(p).length<g2.min)p.cpus.push(cpuNeu(p,p.cpus.length))});
  if(a==='sopt'){const o=S.optionen.find(x=>x.id===b.dataset.o);stimmeEntwurf=Object.assign({},p.regeln,stimmeEntwurf||p.stimmen[Net.cid]||{},{[o.id]:optWert(o,b.dataset.v)});return zeigePrep()}
  if(a==='stimme')return aendern(p=>{p.stimmen[Net.cid]=Object.assign({},p.regeln,stimmeEntwurf||{});stimmeEntwurf=null;auszaehlenWennFertig(p)});
  if(a==='auswerten')return aendern(p=>auszaehlen(p));
  if(a==='reiheok')return aendern(p=>{p.reiheOk=b.dataset.v==='1'});
  if(a==='hoch'||a==='runter')return aendern(p=>{const ids=spielerVon(p).map(x=>x.id),i=ids.indexOf(b.dataset.id),j=a==='hoch'?i-1:i+1;if(j<0||j>=ids.length)return;[ids[i],ids[j]]=[ids[j],ids[i]];p.reihe=ids});
  if(a==='start')return aendern(p=>{p.start=b.dataset.v});
  if(a==='tart')return aendern(p=>{const t=teamsVon(p);t.art=b.dataset.v;t.zu={};if(t.art==='zufall')losTeams(p)});
  if(a==='tlos')return aendern(p=>losTeams(p));
  if(a==='tbleib')return aendern(p=>{teamsVon(p).bleiben=b.dataset.v});
  if(a==='team')return aendern(p=>{const t=teamsVon(p),id=b.dataset.id,v=+b.dataset.v,sp=spielerVon(p);
    if(t.zu[id]===v)return;if(sp.filter(x=>x.id!==id&&t.zu[x.id]===v).length>=2)return;t.zu[id]=v});
  if(a==='los')return los();
}
function eingabe(e){
  const t=e.target;if(t.dataset.a!=='lname'||!isHost())return;
  prep.leute[+t.dataset.i].name=t.value.trim().slice(0,14)||'Spieler '+(+t.dataset.i+1);
  ls.set('ablauf-allein:'+S.id,{leute:prep.leute,cpus:prep.cpus,reihe:prep.reihe,start:prep.start});
  if(e.type==='change')zeigePrep();
}
function auszaehlenWennFertig(p){const m=spielerVon(p).filter(x=>x.art==='mensch');if(m.every(x=>p.stimmen[x.cid]))auszaehlen(p)}
function auszaehlen(p){   // je Option die meisten Stimmen; Gleichstand: bisheriger Wert bleibt
  const st=Object.values(p.stimmen);if(!st.length){p.quelle='gemerkt';return}
  const r=Object.assign({},p.regeln);
  sichtbar(r).forEach(o=>{const n=new Map();st.forEach(s=>{const k=JSON.stringify(s[o.id]);n.set(k,(n.get(k)||0)+1)});
    const max=Math.max(...n.values()),top=[...n.keys()].filter(k=>n.get(k)===max);
    if(!top.includes(JSON.stringify(r[o.id])))r[o.id]=JSON.parse(top[rnd(top.length)])});
  p.regeln=r;p.quelle='abgestimmt';p.stimmen={};
}

/* ---------- Spiel starten ---------- */
function los(){
  const p=prep;if(pruefe(p))return;
  let sp=spielerVon(p);const team=teamSpiel(p);
  if(team)sp=teamReihe(p,sp);
  let start=p.start==='zufall'?rnd(sp.length):Math.max(0,sp.findIndex(x=>x.id===p.start));
  ls.set('regeln-'+S.id,p.regeln);   // „Gemerkt“ = letzte Einstellung dieses Spiels
  if(tisch&&Net.role==='host')ls.set('ablauf-reihe:'+tisch,sp.map(x=>x.id));
  starte(Object.assign({spieler:sp,regeln:p.regeln,start,tisch:!!tisch,runde:1},team?{teams:sp.map(x=>teamsVon(p).zu[x.id]),teamBleiben:teamsVon(p).bleiben}:{}));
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
/* Nochmal: gleiche Spieler, Startspieler nach Steckbrief bzw. Festlegung des Gastgebers */
function nochmal(){
  const n=setup.spieler.length,regel=S.naechste||startRegel;
  if(!regel&&n>1)return sheet(`<h3>Wer beginnt ab jetzt?</h3><p>Das gilt dann für alle weiteren Spiele hier.</p>
    <button data-s="reihum">Reihum (der Nächste)</button><button data-s="verlierer">Der Verlierer</button><button data-s="gewinner">Der Gewinner</button><button class="alt" data-s="x">Abbrechen</button>`,
    s=>{if(s==='x')return sheet(null);startRegel=s;if(tisch)ls.set('ablauf-startregel:'+tisch+':'+S.id,s);sheet(null);nochmal()});
  const weiter=()=>{
    let st=(setup.start+1)%n;
    const ei=endeInfo||{};
    if(regel==='gewinner'&&ei.sieger&&ei.sieger.length)st=ei.sieger[0];
    if(regel==='verlierer'&&ei.verlierer&&ei.verlierer.length)st=ei.verlierer[0];
    starte(Object.assign({},setup,{start:st,runde:(setup.runde||1)+1}));
  };
  if(setup.teams){   // Teamspiel: Teams bleiben (dann gleich weiter) oder werden neu gebildet (zurück zur Vorbereitung)
    if(setup.teamBleiben==='immer')return weiter();
    if(prep&&prep.teams){prep.teams.zu={};if(prep.teams.art==='zufall')losTeams(prep)}
    return zurPrep(true);
  }
  if(tisch&&n>1)return sheet(`<h3>Spieler-Reihenfolge ändern?</h3><p>${setup.spieler.map(x=>esc(x.name)).join(' → ')}</p><button data-s="nein">Nein, weiter</button><button class="alt" data-s="ja">Ja, ändern</button>`,
    s=>{sheet(null);if(s==='nein')return weiter();zurPrep(true)});
  weiter();
}
function zurPrep(reiheAendern){
  phase='prep';setup=null;endeInfo=null;pause=[];
  if(!prep)prep=neuPrep();
  if(tisch){leuteSync();const alt=ls.get('ablauf-reihe:'+tisch);frageReihe=!!(alt&&alt.length);if(frageReihe){prep.reihe=alt;prep.reiheOk=reiheAendern?true:undefined}}
  ls.set(KEY(),{phase:'prep',tisch});
  zeigeEnde();pauseUi();
  if(tisch&&Net.role==='host')Net.send({t:'_prep',prep,frage:frageReihe});
  zeigePrep();
}

/* ---------- Spielende ---------- */
function ende(info){
  if(!setup)return;endeInfo=info||{};
  if(phase!=='ende')ergebnis(endeInfo);
  phase='ende';
  ls.set(KEY(),{setup,phase:'spiel',tisch});
  if(tisch)Net.send({t:'_ende',info:endeInfo});
  zeigeEnde();
}
/* Spielebuch (A8/B1): Ergebnis automatisch eintragen – nur Gastgeber bzw. allein, nicht gegen den Computer, mind. 2 Menschen.
   info: {sieger:[i], verlierer:[i], punkte:[…] (optional, mehr = besser), extra:{kniffel:[…], vergessen:[…]}}; teil = mehrere Ergebnisse pro Spiel (z. B. Neunerln-Runden) */
function ergebnis(info,teil){
  try{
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
function zeigeEnde(){
  let e=document.getElementById('ab-ende');
  if(phase!=='ende'){if(e)e.remove();return}
  ui();
  if(!e){e=document.createElement('div');e.id='ab-ende';document.body.appendChild(e)}
  const host=isHost();
  e.innerHTML=`<b>Spiel vorbei.</b>${host?`<button data-e="nochmal">Nochmal</button><button class="alt" data-e="${tisch?'tisch':'neu'}">${tisch?'Anderes Spiel':'Neu einstellen'}</button>`:`<span>Der Gastgeber entscheidet: nochmal oder ein anderes Spiel.</span>`}`;
  e.onclick=ev=>{const b=ev.target.closest('[data-e]');if(!b)return;
    if(b.dataset.e==='nochmal')nochmal();
    if(b.dataset.e==='neu')zurPrep();
    if(b.dataset.e==='tisch')zumTisch();};
}

/* U2 A: „Zum Tisch“ beendet das Spiel nicht mehr (auch beim Gastgeber nur Pause, Spielstand bleibt). Ist das Spiel schon vorbei,
   oder tippt der Gastgeber „Spiel beenden“, wird es für alle beendet und vom Tisch genommen. */
const heim=()=>(window.Auth&&Auth.heim?Auth.heim():location.href='./');
function zumTisch(){if(phase==='ende'&&tisch&&Net.role==='host')return beenden();heim()}
function beenden(){
  ls.set(KEY(),null);
  if(!tisch||Net.role!=='host')return heim();
  Net.leave();const t=window.Tisch&&Tisch.spielEnde?Tisch.spielEnde():null;
  Promise.race([Promise.resolve(t),new Promise(r=>setTimeout(r,1500))]).then(()=>setTimeout(heim,300));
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
    h=`<h3>Pause</h3><p><b>${namen}</b> ${pause.length>1?'sind':'ist'} gerade weg. Wir warten, bis ${pause.length>1?'alle':namen} zurück${pause.length>1?'kommen':'kommt'} – der Spielstand bleibt.</p>`;
    if(Net.role==='host'){
      const i=pause[0];
      if(G(setup.regeln).cpu&&S.cpuUebernimmt)h+=`<button data-p="cpu">Computer spielt für ${esc(setup.spieler[i].name)}</button>`;
      if(S.entfernen&&setup.spieler.length-1>=G(setup.regeln).min)h+=`<button data-p="weg">${esc(setup.spieler[i].name)} entfernen</button>`;
      h+=`<button class="alt" data-p="ende">Spiel beenden</button>`;
    }else h+=`<p class="k" style="opacity:.8">Der Gastgeber kann auch den Computer übernehmen lassen.</p>`;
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
function tischHaken(){if(window.Tisch&&Tisch.on){Tisch.on(()=>{if(document.getElementById('ab-pause'))pauseUi()});return}setTimeout(tischHaken,500)}   // U3: Pause-Fenster zeigt, wer allein spielt
function netz(){
  tischHaken();
  Net.on('join',p=>{
    if(Net.role!=='host')return;
    if(phase==='prep'){leuteSync();Net.send({t:'_prep',prep,frage:frageReihe});zeigePrep();return}
    Net.send({t:'_start',setup,still:true});
    if(phase==='ende')Net.send({t:'_ende',info:endeInfo});
    const i=setup.spieler.findIndex(x=>x.cid===p.cid);
    if(i>=0&&pause.includes(i)){pause=pause.filter(x=>x!==i);weiter()}
    else if(pause.length)Net.send({t:'_pause',pause});
  });
  Net.on('leave',p=>{
    if(Net.role!=='host'||!p)return;
    if(phase==='prep'){leuteSync();Net.send({t:'_prep',prep,frage:frageReihe});zeigePrep();return}
    const i=setup?setup.spieler.findIndex(x=>x.cid===p.cid&&x.art==='mensch'):-1;
    if(i>=0&&!pause.includes(i)){pause.push(i);Net.send({t:'_pause',pause});pauseUi()}
  });
  Net.on('msg',(d,from)=>{
    if(!d||typeof d.t!=='string'||d.t[0]!=='_')return;
    if(Net.role==='host'){
      if(phase!=='prep'||!prep)return;
      const cid=from&&from.cid;
      if(d.t==='_melden'&&prep.wahl==='melden'){aendern(p=>{const g=G(p.regeln);if(!d.ja)p.dabei=p.dabei.filter(x=>x!==cid);else if(!p.dabei.includes(cid)&&spielerVon(p).length<g.max)p.dabei.push(cid)})}
      if(d.t==='_team'&&prep.teams&&prep.teams.art==='waehlen'&&spielerVon(prep).some(x=>x.cid===cid)){aendern(p=>{const t=teamsVon(p),v=d.v===1?1:0;if(spielerVon(p).filter(x=>x.cid!==cid&&t.zu[x.id]===v).length<2)t.zu[cid]=v})}
      if(d.t==='_stimme'&&prep.quelle==='abstimmen'&&spielerVon(prep).some(x=>x.cid===cid)){aendern(p=>{p.stimmen[cid]=d.r;auszaehlenWennFertig(p)})}
      return;
    }
    if(d.t==='_prep'){prep=d.prep;frageReihe=d.frage;if(phase!=='prep'){phase='prep';setup=null;pause=[];zeigeEnde();pauseUi()}zeigePrep()}
    if(d.t==='_start'){const neu=!setup||!d.still;setup=d.setup;farbenAn(setup);if(neu||phase==='prep'){phase='spiel';endeInfo=null;stimmeEntwurf=null;if(ov)ov.hidden=true;document.body.classList.remove('ab-prep');zeigeEnde();if(S.gast)S.gast(setup)}pauseUi();zuschauer()}
    if(d.t==='_setup'){setup=d.setup;farbenAn(setup);zuschauer()}
    if(d.t==='_ende'){endeInfo=d.info;phase='ende';zeigeEnde()}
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
  const host=isHost();
  sheet(`<h3>${esc(S.name)}</h3>
    ${!tisch?`<button data-s="neu">Neu einstellen (Spielvorbereitung)</button>`:host?`<button data-s="neu">Spiel abbrechen – zurück zur Vorbereitung</button>`:''}
    ${tisch?'<button data-s="tisch">Zum Tisch (Spiel macht Pause)</button>':'<button data-s="alle">Alle Spiele</button>'}
    ${tisch&&host&&phase!=='prep'?'<button class="alt" data-s="beenden">Spiel beenden (für alle)</button>':''}
    ${window.Auth&&Auth.konto?'<button class="alt" data-s="ticket">Fehler melden / Idee</button>':''}
    <button class="alt" data-s="anim">Animationen: ${ls.get('animationen')==='wenig'?'wenig':'viel'} (antippen = ${ls.get('animationen')==='wenig'?'viel':'wenig'})</button>
    <button class="alt" data-s="x">Schließen</button><p class="k" style="opacity:.6;font-size:14px;text-align:center">Version ${Net.VER||''}</p>`,s=>{
    if(s==='x')return sheet(null);
    if(s==='ticket'){sheet(null);return import('./ticket.js').then(m=>m.oeffnen())}
    if(s==='anim'){ls.set('animationen',ls.get('animationen')==='wenig'?'viel':'wenig');return menue()}
    if(s==='beenden')return sheet(`<h3>Spiel für alle beenden?</h3><p>Der Spielstand geht verloren, alle kommen zurück an den Tisch.</p><button data-s="ja">Ja, beenden</button><button class="alt" data-s="x">Nein</button>`,t=>{sheet(null);if(t==='ja')beenden()});
    if(s==='alle')return (window.Auth&&Auth.heim?Auth.heim():location.href='./');if(s==='tisch')return zumTisch();
    if(s==='neu'){if(phase==='spiel')return sheet(`<h3>Wirklich abbrechen?</h3><p>Der Spielstand geht verloren.</p><button data-s="ja">Ja, abbrechen</button><button class="alt" data-s="x">Nein</button>`,t=>{sheet(null);if(t==='ja')zurPrep()});sheet(null);zurPrep()}
  });
}

/* ---------- Start ---------- */
/* U4: Spielzeit messen (zeit.js) – nur solange gespielt wird, nicht in Pause/Vorbereitung */
function zeitAn(){const q=()=>window.Zeit&&Zeit.quelle(()=>S&&phase==='spiel'&&!pause.length&&!hostWeg&&!(document.getElementById('ab-netz'))?S.id:null);
  if(window.Zeit)return q();const s=document.createElement('script');s.src='zeit.js';s.onload=q;document.head.appendChild(s)}
function spiel(steck){
  S=steck;ui();zeitAn();
  if(S.tipp&&!(S.optionen||[]).some(o=>o.id==='lernhilfe'))S.optionen=[...(S.optionen||[]),{id:'lernhilfe',name:'Lernhilfe ℹ️ (Tipps für alle)',werte:'janein',standard:true,nur:()=>!!tisch}];   /* am Tisch entscheidet der Gastgeber */
  // Tisch? tisch.js trägt "net-<spiel>" mit tisch:true ein. Alte Online-Verbindungen (ohne Tisch) gibt es nicht mehr.
  const n=ls.get('net-'+S.net);
  if(n&&!n.tisch){ls.set('net-'+S.net,null)}
  tisch=n&&n.tisch?(ls.get('tisch')||{}).code||'tisch':null;
  if(tisch){startRegel=ls.get('ablauf-startregel:'+tisch+':'+S.id);netz();Net.setup({game:S.net,el:null,name:meinName,max:12})}
  if(window.Live)Live.start();
  const sv=ls.get(KEY());
  if(isHost()){
    if(sv&&sv.phase==='spiel'&&sv.setup&&(sv.tisch||null)===(tisch||null)&&S.fortsetzen){   // Spielstand übersteht Neuladen
      setup=sv.setup;phase='spiel';farbenAn(setup);
      if(S.fortsetzen(setup))return;
      setup=null;phase='prep';
    }
    prep=neuPrep();zurPrep();
  }else{   // Gast: wartet auf die Vorbereitung vom Gastgeber
    ov.hidden=false;ov.innerHTML=`<div class="in"><h2>${esc(S.name)}</h2><div class="box"><p>Verbinde mit dem Gastgeber …</p></div></div>`;
  }
}
window.Ablauf={spiel,ende,ergebnis,
  get tippen(){return S&&S.tipp?i=>S.tipp(i):null},
  get setup(){return setup},get tisch(){return !!tisch},get host(){return isHost()},get pausiert(){return pause.length>0||hostWeg},get phase(){return phase},
  get ich(){return setup&&tisch?setup.spieler.findIndex(x=>x.cid===Net.cid):-1},
  darf(i){const x=setup&&setup.spieler[i];if(!x||x.art!=='mensch'||this.pausiert)return false;return tisch?x.cid===Net.cid:true},
  cpu(i){const x=setup&&setup.spieler[i];return !!x&&x.art==='cpu'},
  idx(cid){return setup?setup.spieler.findIndex(x=>x.cid===cid&&x.art==='mensch'):-1},
  name(i){return setup&&setup.spieler[i]?setup.spieler[i].name:''},
  on:(e,f)=>{(H[e]=H[e]||[]).push(f)}};
})();
