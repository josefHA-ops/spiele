/* Schätzmeister: Frage mit Zahl als Antwort, alle tippen geheim, am nächsten dran = 1 Punkt, genau getroffen = 2. */
(()=>{
const alle=z=>[...Array(z.punkte.length).keys()];
const ZEIT=25000;   // Josef 24.12.: 25 Sekunden (vorher 15); wer dann nicht getippt hat, hat die Frage verloren
/* Ablauf-Balken in den letzten 10 Sekunden; party.js führt ihn nach (.zbar) */
const balken=api=>`<div class="zbar"${api.restMs&&api.restMs<10000?'':' hidden'}><b>${api.rest}</b><span><i style="width:${Math.min(100,api.restMs/100)}%"></i></span></div>`;
const zahl=x=>x.toLocaleString('de-DE');
const mitEinheit=(x,e)=>e?zahl(x)+' '+e:String(x);   // Jahreszahlen ohne Punkt
const THEMEN=window.SCHAETZ_THEMEN,ALLE=THEMEN.flatMap(t=>t.fragen.map(f=>[...f,t.name]));   // „Alles gemischt“ = Shuffle über alle Themen
function runde(z,api){
  const t=THEMEN.find(x=>x.id===z.wahl),f=api.zieh('schaetz:'+(t?t.id:'alle'),t?t.fragen:ALLE),[frage,antwort,einheit]=f,n=z.punkte.length;
  Object.assign(z,{phase:'tipp',thema:t?t.name:f[3],frage,einheit,da:Array(n).fill(0),aus:null,g:{antwort,tipps:Array(n).fill(null)}});
  api.uhr(api.tisch?ZEIT:0);   // an einem Handy läuft die Zeit erst ab „Ich bin …“
}
function auswerten(z,api){
  const a=z.g.antwort,d=z.g.tipps.map(t=>t==null?Infinity:Math.abs(t-a)),min=Math.min(...d),gew=alle(z).filter(i=>min<Infinity&&d[i]===min);
  api.uhr(0);
  gew.forEach(i=>z.punkte[i]+=min===0?2:1);
  z.aus={antwort:a,tipps:z.g.tipps.slice(),gew};z.phase=z.runde>=z.runden?'schluss':'aus';z.bereit=Array(z.punkte.length).fill(0);   // letzte Frage: gleich Schluss
  api.sag(gew.length?`${gew.map(api.nm).join(' und ')} ${gew.length>1?'sind':'ist'} ${min===0?'genau richtig':'am nächsten dran'}`:'Alle zu spät – kein Punkt');
}
function weiterKnopf(z,ich,api){
  const text='Nächste Frage';
  if(!api.tisch)return`<button class="knopf voll" data-a="weiter">${text}</button>`;
  const stand=`${(z.bereit||[]).filter(x=>x).length} von ${z.punkte.length} bereit`;
  if(ich<0)return`<p class="klein">${stand}</p>`;
  if(z.bereit&&z.bereit[ich])return`<button class="knopf voll" disabled>Warte auf die anderen (${stand})</button>`;
  return`<button class="knopf voll" data-a="weiter">${text}</button><p class="klein">${stand}</p>`;
}
function sieger(z,nm){const best=Math.max(...z.punkte),g=alle(z).filter(i=>z.punkte[i]===best);return g.length===z.punkte.length?'Unentschieden!':`🎉 ${g.map(nm).join(' und ')} ${g.length>1?'gewinnen':'gewinnt'}!`}
Party.spiel({id:'schaetzmeister',name:'Schätzmeister',min:2,max:8,feier:6000,
  so:['Es kommt eine Frage mit einer Zahl als Antwort.','Jeder tippt geheim seine Schätzung ein – in 25 Sekunden, sonst ist die Frage verloren.','Wer am nächsten dran ist, bekommt 1 Punkt. Genau getroffen gibt 2 Punkte.','Nach der letzten Frage gewinnt, wer die meisten Punkte hat.'],
  optionen:[{id:'thema',name:'Thema',werte:[['alle','🔀 Alles gemischt'],...THEMEN.map(t=>[t.id,t.name])],standard:'alle'},
    {id:'runden',name:'Fragen',werte:[[5,'5'],[10,'10'],[15,'15']],standard:10}],
  neu(r,n,start,api){const z={punkte:Array(n).fill(0),runde:1,runden:r.runden||10,wahl:r.thema||'alle'};runde(z,api);delete z.punkte;return z},
  neustartRunde(z,api){runde(z,api)},
  uhrStart(z,api){if(z.phase==='tipp')api.uhr(api.tisch?ZEIT:0)},
  bereit(z,api){if(z.phase==='tipp')api.uhr(ZEIT)},
  zeit(z,api){
    if(z.phase!=='tipp')return;
    const h=api.tisch?null:this.halter(z);
    (api.tisch?alle(z):h?[h.i]:[]).forEach(i=>{z.da[i]=1});
    if(z.da.every(y=>y))auswerten(z,api);else api.sag('Zu spät!');
  },
  geheim(z,i){return{tipp:z.g.tipps[i]}},
  halter(z){if(z.phase!=='tipp')return null;const i=z.da.indexOf(0);return i<0?null:{i,k:z.runde+':'+i}},
  aktion(z,i,a,v,api){
    if(a==='tipp'&&z.phase==='tipp'&&i>=0&&!z.da[i]){
      const s=String(v).replace(/[.\s]/g,'').replace(',','.'),x=Number(s);if(!s||!isFinite(x))return false;
      z.g.tipps[i]=x;z.da[i]=1;if(!api.tisch)api.uhr(0);if(z.da.every(y=>y))auswerten(z,api);return true}
    if(a==='weiter'&&z.phase==='aus'){
      if(api.tisch){if(i<0||!z.bereit||z.bereit[i])return false;z.bereit[i]=1;if(!z.bereit.every(y=>y))return true}   // am Tisch: erst wenn alle bereit sind
      z.runde++;runde(z,api);window.Themen&&Themen.neueRunde();return true}
    return false},
  ansicht(z,ich,p,api){
    const {esc,nm}=api,kopf=`<div class="kopf"><span>Frage ${z.runde} von ${z.runden}</span>${z.phase==='tipp'&&api.rest?`<span class="uhr"><span id="uhr">${api.rest}</span> s</span>`:'<span></span>'}</div>
      <div class="karte">${z.phase==='tipp'?`<div class="fig">${Figuren.svg('zauberhut')}</div>`:''}<p class="klein">${esc(z.thema||'')}</p><p class="gross">${esc(z.frage)}</p>${z.einheit&&z.phase==='tipp'?`<p class="klein">in ${esc(z.einheit)}</p>`:''}</div>`;
    if(z.phase==='tipp'){
      if(ich>=0&&!z.da[ich])return kopf+balken(api)+`<div class="eingabe"><input data-k="zahl" inputmode="decimal" maxlength="12" placeholder="Deine Zahl" aria-label="Deine Schätzung"><button class="knopf voll" data-a="tipp" data-lies="zahl">OK</button></div>`;
      return kopf+balken(api)+`<p class="gross">${ich>=0&&p.tipp!=null?'Dein Tipp: '+esc(String(p.tipp))+' · ':''}${z.da.filter(x=>x).length} von ${z.punkte.length} haben getippt</p>`}
    const e=z.aus,weit=i=>e.tipps[i]==null?Infinity:Math.abs(e.tipps[i]-e.antwort),reihe=alle(z).sort((a,b)=>(weit(a)-weit(b))||0);
    return kopf+(z.phase==='schluss'?`<div class="karte"><span class="wort">${esc(sieger(z,nm))}</span></div>`:'')+`<p class="gross">Richtig ist <b>${esc(mitEinheit(e.antwort,z.einheit))}</b></p>
      <div class="liste">${reihe.map(i=>`<div class="zeile${e.gew.includes(i)?' gut':''}"><b>${esc(nm(i))}: ${e.tipps[i]==null?'zu spät':esc(z.einheit?zahl(e.tipps[i]):String(e.tipps[i]))}</b><span>${z.punkte[i]} P</span></div>`).join('')}</div>
      ${z.phase==='schluss'?'':weiterKnopf(z,ich,api)}`}
});
})();
