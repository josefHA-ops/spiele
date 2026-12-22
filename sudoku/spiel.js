/* Sudoku: Level für Level schwerer; der dritte Fehler beendet den Lauf. */
(()=>{
const $=s=>document.querySelector(s),R=window.SudokuRegeln;
let z=null,wahl=-1,notiz=false;
function neuesRaetsel(){const r=R.neu(z.lv);Object.assign(z,{feld:r.feld,fest:r.feld.map(x=>x?1:0),loesung:r.loesung,notizen:{},fehler:z.fehler||0});wahl=-1}
function render(){
  $('#pk').textContent=z.p;$('#fe').textContent=`Fehler ${z.fehler} von 3`;
  const w=wahl>=0?z.feld[wahl]:0,r0=wahl/9|0,c0=wahl%9;
  $('#gitter').innerHTML=z.feld.map((x,i)=>{const r=i/9|0,c=i%9;
    const nah=wahl>=0&&(r===r0||c===c0||((r/3|0)===(r0/3|0)&&(c/3|0)===(c0/3|0)));
    return`<button data-i="${i}" class="${z.fest[i]?'fest':''}${nah?' nah':''}${i===wahl?' an':''}${w&&x===w?' gleich':''}">${x||(z.notizen[i]?`<small>${z.notizen[i].join('')}</small>`:'')}</button>`}).join('');
  $('#zahlen').innerHTML=[1,2,3,4,5,6,7,8,9].map(n=>`<button class="knopf" data-n="${n}" ${z.feld.filter(x=>x===n).length>=9?'disabled':''}>${n}</button>`).join('');
  $('#notiz').classList.toggle('an',notiz);
}
function setze(n){
  if(!Solo.laeuft||wahl<0||z.fest[wahl]||z.feld[wahl])return;
  if(notiz){const a=z.notizen[wahl]||[];z.notizen[wahl]=a.includes(n)?a.filter(x=>x!==n):[...a,n].sort();return render()}
  if(z.loesung[wahl]!==n){z.fehler++;const el=$(`#gitter [data-i="${wahl}"]`);render();$(`#gitter [data-i="${wahl}"]`).classList.add('falsch');Solo.ereignis(`${n} passt hier nicht`);
    if(z.fehler>=3){const p=z.p;z=null;setTimeout(()=>Solo.ende(p),Solo.viel?900:200)}return}
  z.feld[wahl]=n;delete z.notizen[wahl];z.p+=2;
  if(z.feld.every(x=>x)){z.p+=100+z.lv*20;Solo.punkte(z.p);z.lv++;neuesRaetsel();Solo.level(z.lv);Solo.ereignis(`Gelöst! Weiter mit Level ${z.lv}`);if(window.Live&&Solo.viel)Live.konfetti()}
  else Solo.punkte(z.p);
  render();
}
$('#gitter').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!z||!Solo.laeuft)return;wahl=+b.dataset.i;render()});
$('#zahlen').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&z)setze(+b.dataset.n)});
$('#notiz').addEventListener('click',()=>{if(!z)return;notiz=!notiz;render()});
$('#radier').addEventListener('click',()=>{if(z&&wahl>=0&&!z.fest[wahl]){delete z.notizen[wahl];render()}});
addEventListener('keydown',e=>{if(z&&/^[1-9]$/.test(e.key))setze(+e.key)});
Solo.spiel({id:'sudoku',name:'Sudoku',einheit:'Punkte',
  regeln:`<p>Trag die Zahlen 1 bis 9 so ein, dass jede in jeder Zeile, Spalte und jedem 3×3-Kästchen genau einmal vorkommt.</p>
  <p>Feld antippen, dann die Zahl. Mit „Notiz“ merkst du dir mögliche Zahlen klein im Feld. Der dritte Fehler beendet den Lauf.</p>
  <p>Jede richtige Zahl gibt 2 Punkte, jedes gelöste Rätsel 100 und mehr. Je Level sind weniger Zahlen vorgegeben.</p>`,
  start(stand){z=stand?JSON.parse(JSON.stringify(stand)):{lv:1,p:0,fehler:0};wahl=-1;notiz=false;if(!stand)neuesRaetsel();render()},
  stand(){return z},pause(){},weiter(){}});
})();
