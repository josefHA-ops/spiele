/* Schwindler: alle bis auf einen sehen dasselbe geheime Wort. Hinweise sagen, abstimmen, ertappter Schwindler darf noch raten. */
(()=>{
const W=window.SCHWINDLER_WOERTER;
const paare=W.flatMap(([t,l])=>l.map(w=>[t,w]));
const alle=z=>[...Array(z.punkte.length).keys()];
function runde(z,api){
  const [thema,wort]=api.zieh('schwindler',paare),n=z.punkte.length;
  Object.assign(z,{phase:'wort',thema,bereit:Array(n).fill(0),gew:Array(n).fill(0),gesagt:0,dran:(z.start+z.runde-1)%n,opt:null,aus:null,
    g:{wort,s:Math.random()*n|0,wahl:Array(n).fill(-1)}});
}
function auswerten(z,api){
  const n=z.punkte.length,zahl=Array(n).fill(0);z.g.wahl.forEach(w=>zahl[w]++);
  const max=Math.max(...zahl),erwischt=zahl[z.g.s]===max&&zahl.filter(x=>x===max).length===1;
  z.aus={s:z.g.s,wahl:z.g.wahl.slice(),erwischt};
  if(erwischt){const l=W.find(x=>x[0]===z.thema)[1].filter(w=>w!==z.g.wort);z.opt=api.misch([z.g.wort,...api.misch(l).slice(0,5)]);z.phase='raten';api.sag(`${api.nm(z.g.s)} ist erwischt und darf noch raten`)}
  else{z.punkte[z.g.s]+=2;z.aus.wort=z.g.wort;z.phase='aus';api.sag(`${api.nm(z.g.s)} war der Schwindler und kommt davon`)}
}
Party.spiel({id:'schwindler',name:'Schwindler',min:3,max:8,
  so:['Alle sehen dasselbe geheime Wort – nur der Schwindler nicht.','Reihum sagt jeder einen kurzen Hinweis zum Wort. Nicht zu deutlich!','Dann stimmt ihr ab, wer geschwindelt hat.','Ertappt? Errät der Schwindler jetzt das Wort, bekommt er trotzdem einen Punkt.','Nicht ertappt = 2 Punkte für den Schwindler. Ertappt und falsch geraten = 1 Punkt für alle anderen.'],
  optionen:[{id:'runden',name:'Runden',werte:[[3,'3'],[5,'5'],[7,'7']],standard:5},
    {id:'hinweise',name:'Hinweise je Person',werte:[[1,'1'],[2,'2'],[3,'3']],standard:2},
    {id:'thema',name:'Schwindler sieht das Thema',werte:'janein',standard:true}],
  neu(r,n,start,api){const z={punkte:Array(n).fill(0),runde:1,start,runden:r.runden||5,hinweise:r.hinweise||2,zeigThema:r.thema!==false};runde(z,api);delete z.punkte;return z},
  neustartRunde(z,api){runde(z,api)},
  geheim(z,i){return{s:i===z.g.s,wort:i===z.g.s?null:z.g.wort,wahl:z.g.wahl[i]}},
  halter(z){
    if(z.phase==='wort'){const i=z.bereit.indexOf(0);return i<0?null:{i,k:'w'+z.runde+':'+i}}
    if(z.phase==='wahl'){const i=z.gew.indexOf(0);return i<0?null:{i,k:'a'+z.runde+':'+i}}
    return null},
  dran(z){return z.phase==='hinweis'?z.dran:z.phase==='raten'?z.aus.s:-1},
  aktion(z,i,a,v,api){
    const n=z.punkte.length;
    if(a==='gemerkt'&&z.phase==='wort'&&i>=0&&!z.bereit[i]){z.bereit[i]=1;if(z.bereit.every(x=>x))z.phase='hinweis';return true}
    if(a==='gesagt'&&z.phase==='hinweis'&&api.darf(i,z.dran)){api.sag(`${api.nm(z.dran)} hat einen Hinweis gegeben`);z.gesagt++;z.dran=(z.dran+1)%n;if(z.gesagt>=n*z.hinweise)z.phase='wahl';return true}
    if(a==='wahl'&&z.phase==='wahl'&&i>=0&&!z.gew[i]){const w=+v;if(w===i||!(w>=0&&w<n))return false;z.g.wahl[i]=w;z.gew[i]=1;if(z.gew.every(x=>x))auswerten(z,api);return true}
    if(a==='rate'&&z.phase==='raten'&&api.darf(i,z.aus.s)){
      const ok=v===z.g.wort;if(ok)z.punkte[z.aus.s]++;else alle(z).forEach(k=>{if(k!==z.aus.s)z.punkte[k]++});
      z.aus.geraten=v;z.aus.wort=z.g.wort;z.phase='aus';api.sag(ok?`${api.nm(z.aus.s)} hat das Wort erraten`:'Falsch geraten – Punkte für alle anderen');return true}
    if(a==='weiter'&&z.phase==='aus'){if(z.runde>=z.runden){z.phase='schluss'}else{z.runde++;runde(z,api);window.Themen&&Themen.neueRunde()}return true}
    return false},
  ansicht(z,ich,p,api){
    const {esc,nm}=api,verdeckt=!z.zeigThema&&(z.phase==='wort'||z.phase==='hinweis'||z.phase==='wahl')&&(ich<0||p.s);
    const kopf=`<div class="kopf"><span>Runde ${z.runde} von ${z.runden}</span><span>Thema: ${verdeckt?'?':esc(z.thema)}</span></div>`;
    const stand=()=>`<div class="liste">${alle(z).map(i=>`<div class="zeile${z.phase==='hinweis'&&i===z.dran?' dran':''}"><b>${esc(nm(i))}${i===ich&&api.tisch?' (du)':''}</b><span>${z.punkte[i]} P</span></div>`).join('')}</div>`;
    const karte=()=>p.s?`<div class="karte"><div class="fig">${Figuren.svg('wurm')}</div><span class="wort">Du bist der Schwindler</span><p class="klein">Hör gut zu und tu so, als wüsstest du Bescheid.</p></div>`
      :`<div class="karte">Das geheime Wort:<span class="wort">${esc(p.wort||'…')}</span></div>`;
    if(z.phase==='wort'){
      if(ich<0)return kopf+'<p class="gross">Alle schauen sich ihr Wort an …</p>'+stand();
      return kopf+karte()+(z.bereit[ich]?'<p class="gross">Warte auf die anderen …</p>':'<button class="knopf voll" data-a="gemerkt">Gemerkt</button>')}
    if(z.phase==='hinweis'){
      const darf=!api.tisch||ich===z.dran;
      return kopf+`<p class="gross">${api.tisch&&ich===z.dran?'Du bist dran':esc(nm(z.dran))+' ist dran'}: sag einen Hinweis</p>`+
        (darf?'<button class="knopf voll" data-a="gesagt">Gesagt ✓</button>':'')+stand()+
        (api.tisch&&ich>=0?`<p class="klein">${p.s?'Du bist der Schwindler.':'Dein Wort: <b>'+esc(p.wort||'…')+'</b>'}</p>`:'')}
    if(z.phase==='wahl'){
      if(ich<0||z.gew[ich])return kopf+`<p class="gross">Abstimmung läuft … ${z.gew.filter(x=>x).length} von ${z.punkte.length}</p>`+stand();
      return kopf+`<p class="gross">Wer ist der Schwindler?</p><div class="wahl">${alle(z).filter(i=>i!==ich).map(i=>`<button class="knopf" data-a="wahl" data-v="${i}">${esc(nm(i))}</button>`).join('')}</div>`}
    if(z.phase==='raten'){
      const darf=!api.tisch||ich===z.aus.s;
      return kopf+`<p class="gross">Erwischt: <b>${esc(nm(z.aus.s))}</b>! ${darf?'Welches Wort war es?':'Jetzt wird geraten …'}</p>`+
        (darf?`<div class="wahl">${z.opt.map(w=>`<button class="knopf" data-a="rate" data-v="${esc(w)}">${esc(w)}</button>`).join('')}</div>`:'')}
    const e=z.aus,stimmen=k=>e.wahl.filter(w=>w===k).length;
    return kopf+`<div class="karte">${esc(nm(e.s))} war der Schwindler${e.erwischt?(e.geraten===e.wort?' – und hat das Wort erraten!':' – erwischt!'):' – nicht erwischt!'}<span class="wort">${esc(e.wort)}</span></div>
      <div class="liste">${alle(z).map(i=>`<div class="zeile${i===e.s?' gut':''}"><b>${esc(nm(i))}</b><span>${stimmen(i)} Stimme${stimmen(i)===1?'':'n'} · ${z.punkte[i]} P</span></div>`).join('')}</div>
      ${z.phase==='schluss'?'':`<button class="knopf voll" data-a="weiter">${z.runde>=z.runden?'Endstand':'Nächste Runde'}</button>`}`}
});
})();
