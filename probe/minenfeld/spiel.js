/* Minenfeld: Zahlen zeigen, wie viele Minen daneben liegen. Eine Mine beendet den Lauf. */
(()=>{
const $=s=>document.querySelector(s),R=window.MinenRegeln;
let z=null,flaggen=false,lang=0,warLang=false;
function render(knall){
  const f=z.f;$('#pk').textContent=z.p;$('#rest').textContent=`Minen: ${f.m-f.flagge.filter(x=>x).length}`;
  const g=$('#feld');g.style.setProperty('--w',f.w);g.style.setProperty('--h',f.h);
  g.innerHTML=f.offen.map((o,i)=>{
    if(knall!=null&&f.flagge[i]&&!f.mine[i])return`<button aria-label="falsche Flagge">❌</button>`;
    if(knall!=null&&f.mine[i])return`<button class="mine${i===knall?' knall':''}" aria-label="Mine">${Figuren.svg('radieschen')}</button>`;
    if(o){const n=R.zahl(f,i);return`<button class="offen n${n}" data-i="${i}">${n||''}</button>`}
    return`<button data-i="${i}" aria-label="${f.flagge[i]?'Flagge':'verdeckt'}">${f.flagge[i]?'🚩':''}</button>`}).join('');
  zeigKnoepfe(knall!=null);
  $('#modus-a').classList.toggle('an',!flaggen);$('#modus-f').classList.toggle('an',flaggen);
}
/* nach der Mine bleibt das Feld zum Ansehen stehen, erst „Weiter“ führt zum Ergebnis (Josef 31.12.) */
let ergebnis=null;
function zeigKnoepfe(vorbei){$('#modus-a').hidden=$('#modus-f').hidden=vorbei;$('#weiter').hidden=!vorbei}
function tipp(i,flag){
  if(!z||z.aus||!Solo.laeuft)return;const f=z.f;
  if(flag){if(!f.offen[i]){f.flagge[i]^=1;render()}return}
  /* auf eine offene Zahl tippen: sind genug Flaggen daneben, gehen die übrigen Nachbarn auf */
  let liste=[i];
  if(f.offen[i]){const nb=R.nachbarn(i,f.w,f.h);if(!R.zahl(f,i)||nb.filter(k=>f.flagge[k]).length!==R.zahl(f,i))return;liste=nb}
  for(const k of liste){
    const n=R.auf(f,k);
    if(n<0){z.aus=1;render(k);Solo.ereignis('Peng – eine Mine!');ergebnis=Solo.ende(z.p,true);return}
    z.p+=n;
  }
  if(R.fertig(f)){z.p+=20+z.lv*10;z.lv++;z.f=R.neu(z.lv);Solo.punkte(z.p);Solo.level(z.lv);Solo.ereignis(`Feld geräumt! Weiter mit Level ${z.lv}`);if(window.Live&&Solo.viel)Live.konfetti()}
  else Solo.punkte(z.p);
  render();
}
const feld=$('#feld');
feld.addEventListener('pointerdown',e=>{const b=e.target.closest('button[data-i]');warLang=false;clearTimeout(lang);if(b)lang=setTimeout(()=>{warLang=true;tipp(+b.dataset.i,true);navigator.vibrate&&navigator.vibrate(30)},400)});
for(const e of ['pointerup','pointercancel','pointerleave'])feld.addEventListener(e,()=>clearTimeout(lang));
feld.addEventListener('click',e=>{const b=e.target.closest('button[data-i]');if(b&&!warLang)tipp(+b.dataset.i,flaggen&&!z.f.offen[+b.dataset.i]);warLang=false});
feld.addEventListener('contextmenu',e=>{e.preventDefault();const b=e.target.closest('button[data-i]');if(b&&!warLang){tipp(+b.dataset.i,true)}});
$('#weiter').addEventListener('click',()=>{ergebnis&&ergebnis();ergebnis=null});
$('#modus-a').addEventListener('click',()=>{flaggen=false;z&&render()});
$('#modus-f').addEventListener('click',()=>{flaggen=true;z&&render()});
Solo.spiel({id:'minenfeld',name:'Minenfeld',einheit:'Punkte',
  regeln:`<p>Deck alle Felder ohne Mine auf. Eine Zahl sagt, wie viele Minen direkt daneben liegen. Der erste Tipp ist immer sicher, und du musst nie raten.</p>
  <p>Mit „Flagge“ (oder lange drücken) markierst du eine vermutete Mine. Eine aufgedeckte Mine beendet den Lauf, dein Level bleibt.</p>
  <p>Jedes sichere Feld gibt 1 Punkt, jedes geräumte Minenfeld einen Bonus. Je Level wird das Feld voller und kniffliger.</p>`,
  start(stand,s){z=stand?JSON.parse(JSON.stringify(stand)):{lv:s.lv,p:s.p,f:R.neu(s.lv)};flaggen=false;render()},
  stand(){return z&&!z.aus?z:null},pause(){clearTimeout(lang)},weiter(){}});
})();
