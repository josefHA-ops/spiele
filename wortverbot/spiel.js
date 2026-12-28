/* Wortverbot: zwei Teams. Einer erklärt einen Begriff ohne die verbotenen Wörter, sein Team rät gegen die Uhr, die Gegner passen auf. */
(()=>{
const TEAM=['Rot','Blau'];
const alle=z=>[...Array(z.punkte.length).keys()];
const team=i=>i%2;
function erklaerer(z){const t=z.zug%2,m=alle(z).filter(i=>team(i)===t);return m[Math.floor(z.zug/2)%m.length]}
function karte(z,api){const [wort,verbot]=api.zieh('wortverbot',window.WORTVERBOT_KARTEN);z.g.karte={wort,verbot}}
function zugNeu(z,api){z.phase='bereit';z.erkl=erklaerer(z);z.dieser=0;z.g={karte:null};z.verboten=0;api.uhr(0)}
function punkte(z){z.punkte=z.punkte.map((_,i)=>z.stand[team(i)])}
function zugEnde(z,api,verboten){
  z.phase='zugende';z.verboten=verboten?1:0;api.uhr(0);z.g.karte=null;
  api.sag(`${verboten?'Verbotenes Wort':'Zeit um'}: Team ${TEAM[z.zug%2]} hat ${z.dieser} Punkt${z.dieser===1?'':'e'} geholt`)}
Party.spiel({id:'wortverbot',name:'Wortverbot',min:4,max:8,
  so:['Zwei Teams: Rot und Blau, abwechselnd in der Sitzreihenfolge.','Einer erklärt seinem Team den Begriff – ohne die verbotenen Wörter.','Erraten = 1 Punkt. Verbotenes Wort gesagt = der Zug ist vorbei. Zu schwer? Weiter.','Die Gegner sehen die Karte und passen auf.'],
  optionen:[{id:'sek',name:'Zeit je Zug',werte:[[45,'45 s'],[60,'60 s'],[90,'90 s']],standard:60},{id:'runden',name:'Züge je Team',werte:[[2,'2'],[3,'3'],[5,'5']],standard:3}],
  neu(r,n,start,api){const z={punkte:Array(n).fill(0),zug:0,zuege:(r.runden||3)*2,sek:r.sek||60,stand:[0,0]};zugNeu(z,api);delete z.punkte;return z},
  neustartRunde(z,api){zugNeu(z,api);punkte(z)},
  geheim(z,i){return{karte:z.g.karte&&(i===z.erkl||team(i)!==team(z.erkl))?z.g.karte:null}},
  halter(z){return z.phase==='bereit'||z.phase==='spielen'?{i:z.erkl,k:'z'+z.zug}:null},
  dran(z){return z.phase==='zugende'?-1:z.erkl},
  zeit(z,api){if(z.phase==='spielen')zugEnde(z,api)},
  aktion(z,i,a,v,api){
    if(a==='los'&&z.phase==='bereit'&&api.darf(i,z.erkl)){z.phase='spielen';karte(z,api);api.uhr(z.sek*1000);api.sag(`${api.nm(z.erkl)} erklärt für Team ${TEAM[z.zug%2]}`);return true}
    if(z.phase==='spielen'){
      const erkl=api.darf(i,z.erkl),gegner=i>=0&&team(i)!==team(z.erkl),t=team(z.erkl);
      if(a==='ja'&&erkl){z.stand[t]++;z.dieser++;api.sag(`Erraten: ${z.g.karte.wort}`)}
      else if(a==='nein'&&(erkl||gegner)){zugEnde(z,api,true);return true}
      else if(a==='skip'&&erkl)api.sag('Weiter zur nächsten Karte');
      else return false;
      punkte(z);karte(z,api);return true}
    if(a==='weiter'&&z.phase==='zugende'){if(z.zug+1>=z.zuege)z.phase='schluss';else{z.zug++;zugNeu(z,api)}return true}
    return false},
  ansicht(z,ich,p,api){
    const {esc,nm}=api,t=team(z.erkl),ichErkl=ich===z.erkl;
    const teams=`<div class="teams">${[0,1].map(k=>`<div class="t${k}"><b>${z.stand[k]}</b>${TEAM[k]}<br><small>${alle(z).filter(i=>team(i)===k).map(i=>esc(nm(i))).join(', ')}</small></div>`).join('')}</div>`;
    const kopf=`<div class="kopf"><span>Zug ${z.zug+1} von ${z.zuege}</span>${z.phase==='spielen'?`<span class="uhr"><span id="uhr">${api.rest}</span> s</span>`:''}</div>`;
    const blatt=k=>`<div class="karte"><span class="wort">${esc(k.wort)}</span><ul>${k.verbot.map(w=>`<li>${esc(w)}</li>`).join('')}</ul></div>`;
    if(z.phase==='bereit'){
      const darf=!api.tisch||ichErkl;
      return kopf+teams+`<p class="gross">${api.tisch&&ichErkl?'Du erklärst':esc(nm(z.erkl))+' erklärt'} für Team ${TEAM[t]}</p>${darf?'<button class="knopf voll" data-a="los">Los – Uhr starten</button>':''}`}
    if(z.phase==='spielen'){
      const k=p.karte;
      if(k&&(ichErkl||!api.tisch))return kopf+blatt(k)+`<button class="knopf voll" data-a="ja">Erraten ✓</button><div class="reihe"><button class="knopf" data-a="nein">Verboten ✗</button><button class="knopf" data-a="skip">Weiter</button></div>`;
      if(k)return kopf+blatt(k)+`<p class="klein">${esc(nm(z.erkl))} erklärt. Pass auf!</p><button class="knopf" data-a="nein">Verboten gesagt ✗</button>`;
      return kopf+`<div class="karte"><div class="fig">${Figuren.svg('gams')}</div><span class="wort">Rate!</span><p class="klein">${esc(nm(z.erkl))} erklärt für dein Team.</p></div>`+teams}
    const holt=`${z.verboten?'<p class="gross">Verbotenes Wort!</p>':''}<p class="gross">Team ${TEAM[t]}: ${z.dieser>0?'+':''}${z.dieser} in diesem Zug</p>`;
    return kopf+holt+teams+(z.phase==='schluss'?'':`<button class="knopf voll" data-a="weiter">${z.zug+1>=z.zuege?'Endstand':'Nächster Zug'}</button>`)}
});
})();
