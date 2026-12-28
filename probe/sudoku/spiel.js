/* Sudoku: Level für Level schwerer. Je Level 5 Herzen für Fehler und 3 Hilfen (Josef 22.12.); ohne Herzen endet der Lauf. */
(()=>{
const $=s=>document.querySelector(s),R=window.SudokuRegeln;
let z=null,wahl=-1,notiz=false;
const HERZEN=5,HILFEN=3;
function neuesRaetsel(){
  const r=R.neu(z.lv);
  Object.assign(z,{feld:r.feld,fest:r.feld.map(x=>x?1:0),loesung:r.loesung,notizen:{},herzen:HERZEN,hilfen:HILFEN});wahl=-1;
}
function render(){
  $('#pk').textContent=z.p;$('#fe').textContent='❤️'.repeat(z.herzen)+'🤍'.repeat(HERZEN-z.herzen);$('#fe').setAttribute('aria-label',`${z.herzen} Herzen`);
  $('#hilfe').textContent=`💡 Hilfe (${z.hilfen})`;$('#hilfe').disabled=!z.hilfen;
  const w=wahl>=0?z.feld[wahl]:0,r0=wahl/9|0,c0=wahl%9;
  $('#gitter').innerHTML=z.feld.map((x,i)=>{const r=i/9|0,c=i%9;
    const nah=wahl>=0&&(r===r0||c===c0||((r/3|0)===(r0/3|0)&&(c/3|0)===(c0/3|0)));
    return`<button data-i="${i}" class="${z.fest[i]?'fest':''}${nah?' nah':''}${i===wahl?' an':''}${w&&x===w?' gleich':''}">${x||(z.notizen[i]&&z.notizen[i].length?`<small>${[1,2,3,4,5,6,7,8,9].map(n=>`<i>${z.notizen[i].includes(n)?n:''}</i>`).join('')}</small>`:'')}</button>`}).join('');
  $('#zahlen').innerHTML=[1,2,3,4,5,6,7,8,9].map(n=>`<button class="knopf" data-n="${n}" ${z.feld.filter(x=>x===n).length>=9?'disabled':''}>${n}</button>`).join('');
  $('#notiz').classList.toggle('an',notiz);$('#notiz').textContent=notiz?'✏️ Merken: an':'✏️ Merken: aus';
  $('#zahlen').classList.toggle('merken',notiz);
}
function setze(n){
  if(!Solo.laeuft)return;
  if(wahl<0||z.feld[wahl])return Solo.ereignis('Erst ein leeres Feld antippen');
  if(notiz){const a=z.notizen[wahl]||[];z.notizen[wahl]=a.includes(n)?a.filter(x=>x!==n):[...a,n].sort();return render()}
  if(z.loesung[wahl]!==n){z.herzen--;render();$(`#gitter [data-i="${wahl}"]`).classList.add('falsch');Solo.ereignis(`${n} passt hier nicht`);
    if(z.herzen<=0){const p=z.p;z=null;setTimeout(()=>Solo.ende(p),Solo.viel?900:200)}
    else Solo.speichern();
    return}
  trage(n,2);
}
/* richtige Zahl eintragen; bei einer Hilfe gibt es keine Punkte */
function trage(n,punkte){
  z.feld[wahl]=n;delete z.notizen[wahl];z.p+=punkte;
  if(z.feld.every(x=>x)){
    z.p+=100+z.lv*20;Solo.punkte(z.p);z.lv++;neuesRaetsel();Solo.level(z.lv);Solo.ereignis(`Gelöst! Weiter mit Level ${z.lv}`);if(window.Live&&Solo.viel)Live.konfetti()}
  else Solo.punkte(z.p);
  render();Solo.speichern();
}
/* Hilfe: füllt das gewählte leere Feld, sonst das mit den wenigsten Möglichkeiten */
function hilfe(){
  if(!z||!Solo.laeuft||!z.hilfen)return;
  if(wahl<0||z.feld[wahl]){let am=10;z.feld.forEach((x,i)=>{if(x)return;const n=R.erlaubt(z.feld,i).length;if(n<am){am=n;wahl=i}})}
  z.hilfen--;trage(z.loesung[wahl],0);
}
$('#gitter').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!z||!Solo.laeuft)return;wahl=+b.dataset.i;render()});
$('#zahlen').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&z)setze(+b.dataset.n)});
$('#notiz').addEventListener('click',()=>{if(!z)return;notiz=!notiz;render();
  Solo.ereignis(notiz?'Zahlen werden jetzt nur klein gemerkt':'Zahlen werden wieder eingetragen')});
$('#hilfe').addEventListener('click',hilfe);
addEventListener('keydown',e=>{if(z&&/^[1-9]$/.test(e.key))setze(+e.key)});
Solo.spiel({id:'sudoku',name:'Sudoku',einheit:'Punkte',
  regeln:`<p>Trag die Zahlen 1 bis 9 so ein, dass jede in jeder Zeile, Spalte und jedem 3×3-Kästchen genau einmal vorkommt.</p>
  <p>Feld antippen, dann die Zahl. Mit „Merken: an“ schreibst du mögliche Zahlen klein ins Feld, nochmal antippen nimmt sie weg.</p>
  <p>Je Level hast du 5 Herzen: jeder Fehler kostet eines, ohne Herzen ist der Lauf vorbei, dein Level bleibt. Dazu 3 Hilfen, die dir eine Zahl eintragen.</p>
  <p>Jede richtige Zahl gibt 2 Punkte (mit Hilfe keine), jedes gelöste Rätsel 100 und mehr. Je Level sind weniger Zahlen vorgegeben.</p>`,
  start(stand,s){
    z=stand?JSON.parse(JSON.stringify(stand)):{lv:s.lv,p:s.p};wahl=-1;notiz=false;
    if(!stand)neuesRaetsel();else if(z.herzen==null){z.herzen=HERZEN;z.hilfen=HILFEN;delete z.fehler}   // Lauf von vor den Herzen
    render();
  },
  stand(){return z},pause(){},weiter(){}});
})();
