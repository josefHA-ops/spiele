/* Farben sortieren: in Gläsern umschütten, bis jedes nur eine Farbe hat. Steckt man fest: Pause → „Beenden“ → „Neues Spiel“. */
(()=>{
const $=s=>document.querySelector(s),R=window.FarbRegeln;
/* feste, gut unterscheidbare Farben (bewusst nicht vom Thema umgefärbt) */
const FARBEN=['#e5383b','#1e88e5','#f7c600','#2e9d4a','#8e44ad','#ef7d00','#ff8fc2','#35c6c0','#8a5a30','#9aa3ad'];
let z=null,wahl=-1;
const kopie=f=>f.map(g=>g.slice());
function neuesRaetsel(){z.f=R.neu(z.lv);z.start=kopie(z.f);z.verlauf=[];wahl=-1}
function render(){
  $('#pk').textContent=z.p;$('#zuege').textContent=`Umgeschüttet: ${z.verlauf.length}`;
  const n=z.f.length,sp=n<=5?n:Math.ceil(n/2);$('#glaeser').style.setProperty('--sp',sp);
  $('#glaeser').innerHTML=z.f.map((g,i)=>`<button class="glas${i===wahl?' an':''}" data-i="${i}" aria-label="Glas ${i+1}"><span class="kron">${R.fertigGlas(g)?Figuren.svg('brezn'):''}</span><span class="inhalt">${g.map(c=>`<i style="background:${FARBEN[c]}"></i>`).join('')}</span></button>`).join('');
  $('#zurueck').disabled=!z.verlauf.length;$('#neu').disabled=!z.verlauf.length;
}
function tipp(i){
  if(!z||!Solo.laeuft)return;
  if(wahl<0){if(z.f[i].length&&!R.fertigGlas(z.f[i]))wahl=i;return render()}
  if(wahl===i){wahl=-1;return render()}
  const vorher=kopie(z.f);
  if(!R.giessen(z.f,wahl,i)){wahl=z.f[i].length&&!R.fertigGlas(z.f[i])?i:-1;return render()}
  z.verlauf.push(vorher);if(z.verlauf.length>60)z.verlauf.shift();wahl=-1;
  if(R.geloest(z.f)){const n=R.farben(z.lv);z.p+=n*10;Solo.punkte(z.p);z.lv++;render();Solo.ereignis('Alles sortiert!');if(window.Live&&Solo.viel)Live.konfetti();
    const jetzt=z;setTimeout(()=>{if(z!==jetzt)return;neuesRaetsel();Solo.level(z.lv);render()},1200);return}
  render();
}
$('#glaeser').addEventListener('click',e=>{const b=e.target.closest('.glas');if(b&&!R.geloest(z.f))tipp(+b.dataset.i)});
$('#zurueck').addEventListener('click',()=>{if(!z||!z.verlauf.length||!Solo.laeuft||R.geloest(z.f))return;z.f=z.verlauf.pop();wahl=-1;render()});
$('#neu').addEventListener('click',()=>{if(!z||!Solo.laeuft||R.geloest(z.f))return;z.f=kopie(z.start);z.verlauf=[];wahl=-1;render()});
Solo.spiel({id:'farbensortieren',name:'Farben sortieren',einheit:'Punkte',
  regeln:`<p>Tipp ein Glas an und dann das Ziel: Die oberste Farbe wird umgeschüttet. Das geht nur auf die gleiche Farbe oder in ein leeres Glas.</p>
  <p>Fertig bist du, wenn jedes Glas nur eine Farbe hat. Mit „Zurück“ nimmst du Züge zurück, „Von vorne“ stellt das Rätsel neu hin.</p>
  <p>Jedes gelöste Rätsel gibt Punkte, je Level kommt eine Farbe dazu (bis 10). Steckst du fest: ⏸ → „Beenden“ → „Neues Spiel“.</p>`,
  start(stand,s){if(stand){z=JSON.parse(JSON.stringify(stand));if(R.geloest(z.f))neuesRaetsel()}else{z={lv:s.lv,p:s.p};neuesRaetsel()}wahl=-1;render()},
  stand(){return z},pause(){},weiter(){}});
})();
