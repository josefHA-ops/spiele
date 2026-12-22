/* Schätzmeister: Frage mit Zahl als Antwort, alle tippen geheim, am nächsten dran = 1 Punkt, genau getroffen = 2. */
(()=>{
const alle=z=>[...Array(z.punkte.length).keys()];
const zahl=x=>x.toLocaleString('de-DE');
const mitEinheit=(x,e)=>e?zahl(x)+' '+e:String(x);   // Jahreszahlen ohne Punkt
function runde(z,api){
  const [frage,antwort,einheit]=api.zieh('schaetz',window.SCHAETZ_FRAGEN),n=z.punkte.length;
  Object.assign(z,{phase:'tipp',frage,einheit,da:Array(n).fill(0),aus:null,g:{antwort,tipps:Array(n).fill(null)}});
}
function auswerten(z,api){
  const a=z.g.antwort,d=z.g.tipps.map(t=>Math.abs(t-a)),min=Math.min(...d),gew=alle(z).filter(i=>d[i]===min);
  gew.forEach(i=>z.punkte[i]+=min===0?2:1);
  z.aus={antwort:a,tipps:z.g.tipps.slice(),gew};z.phase='aus';
  api.sag(`${gew.map(api.nm).join(' und ')} ${gew.length>1?'sind':'ist'} ${min===0?'genau richtig':'am nächsten dran'}`);
}
Party.spiel({id:'schaetzmeister',name:'Schätzmeister',min:2,max:8,
  so:['Es kommt eine Frage mit einer Zahl als Antwort.','Jeder tippt geheim seine Schätzung ein.','Wer am nächsten dran ist, bekommt 1 Punkt. Genau getroffen gibt 2 Punkte.','Nach der letzten Frage gewinnt, wer die meisten Punkte hat.'],
  optionen:[{id:'runden',name:'Fragen',werte:[[5,'5'],[10,'10'],[15,'15']],standard:10}],
  neu(r,n,start,api){const z={punkte:Array(n).fill(0),runde:1,runden:r.runden||10};runde(z,api);delete z.punkte;return z},
  neustartRunde(z,api){runde(z,api)},
  geheim(z,i){return{tipp:z.g.tipps[i]}},
  halter(z){if(z.phase!=='tipp')return null;const i=z.da.indexOf(0);return i<0?null:{i,k:z.runde+':'+i}},
  aktion(z,i,a,v,api){
    if(a==='tipp'&&z.phase==='tipp'&&i>=0&&!z.da[i]){
      const s=String(v).replace(/[.\s]/g,'').replace(',','.'),x=Number(s);if(!s||!isFinite(x))return false;
      z.g.tipps[i]=x;z.da[i]=1;if(z.da.every(y=>y))auswerten(z,api);return true}
    if(a==='weiter'&&z.phase==='aus'){if(z.runde>=z.runden)z.phase='schluss';else{z.runde++;runde(z,api)}return true}
    return false},
  ansicht(z,ich,p,api){
    const {esc,nm}=api,kopf=`<div class="kopf"><span>Frage ${z.runde} von ${z.runden}</span><span></span></div>
      <div class="karte">${z.phase==='tipp'?`<div class="fig">${Figuren.svg('zauberhut')}</div>`:''}<p class="gross">${esc(z.frage)}</p>${z.einheit&&z.phase==='tipp'?`<p class="klein">in ${esc(z.einheit)}</p>`:''}</div>`;
    if(z.phase==='tipp'){
      if(ich>=0&&!z.da[ich])return kopf+`<div class="eingabe"><input data-k="zahl" inputmode="decimal" maxlength="12" placeholder="Deine Zahl" aria-label="Deine Schätzung"><button class="knopf voll" data-a="tipp" data-lies="zahl">OK</button></div>`;
      return kopf+`<p class="gross">${ich>=0&&p.tipp!=null?'Dein Tipp: '+esc(String(p.tipp))+' · ':''}${z.da.filter(x=>x).length} von ${z.punkte.length} haben getippt</p>`}
    const e=z.aus,reihe=alle(z).sort((a,b)=>Math.abs(e.tipps[a]-e.antwort)-Math.abs(e.tipps[b]-e.antwort));
    return kopf+`<p class="gross">Richtig ist <b>${esc(mitEinheit(e.antwort,z.einheit))}</b></p>
      <div class="liste">${reihe.map(i=>`<div class="zeile${e.gew.includes(i)?' gut':''}"><b>${esc(nm(i))}: ${esc(z.einheit?zahl(e.tipps[i]):String(e.tipps[i]))}</b><span>${z.punkte[i]} P</span></div>`).join('')}</div>
      ${z.phase==='schluss'?'':`<button class="knopf voll" data-a="weiter">${z.runde>=z.runden?'Endstand':'Nächste Frage'}</button>`}`}
});
})();
