/* Bilderrätsel: die Zahlen am Rand sagen, wie viele Kästchen am Stück ausgemalt werden. Der dritte Fehler beendet den Lauf, dein Level bleibt. */
(()=>{
const $=s=>document.querySelector(s),R=window.BildRegeln;
let z=null,kreuz=false,malt=null,warte=false;
function neuesBild(){const b=R.neu(z.lv);Object.assign(z,{name:b.name,bild:b.bild,feld:b.bild.map(r=>r.map(()=>0))})}   // feld: 0 leer, 1 ausgemalt, 2 Kreuz
const voll=(bild,feld)=>bild.every((v,i)=>!v||feld[i]===1);
function render(){
  const H=z.bild.length,W=z.bild[0].length,S=R.spalten(z.bild),SF=R.spalten(z.feld);
  $('#pk').textContent=z.p;$('#fe').textContent=`Fehler ${z.fehler} von 3`;
  const g=$('#bild');g.style.setProperty('--w',W);
  let h='<div></div>'+S.map((s,c)=>`<div class="hs${voll(s,SF[c])?' ok':''}">${(R.hinweise(s).join('<br>'))||0}</div>`).join('');
  z.bild.forEach((r,y)=>{h+=`<div class="hz${voll(r,z.feld[y])?' ok':''}">${R.hinweise(r).join('\u2002')||0}</div>`+
    r.map((_,x)=>`<button data-x="${x}" data-y="${y}" class="f${z.feld[y][x]}${x%5===4&&x<W-1?' r':''}${y%5===4&&y<H-1?' u':''}" aria-label="Zeile ${y+1} Spalte ${x+1}"></button>`).join('')});
  g.innerHTML=h;
  $('#modus-m').classList.toggle('an',!kreuz);$('#modus-k').classList.toggle('an',kreuz);
}
function setze(x,y){
  if(!z||!Solo.laeuft||warte||z.feld[y][x]===1)return;
  if(kreuz){z.feld[y][x]=z.feld[y][x]===2?0:2;return render()}
  if(z.feld[y][x]===2)return;
  if(!z.bild[y][x]){z.feld[y][x]=2;z.fehler++;malt=null;render();$(`#bild [data-x="${x}"][data-y="${y}"]`).classList.add('falsch');Solo.ereignis('Da bleibt es leer');
    if(z.fehler>=3){const p=z.p;z=null;setTimeout(()=>Solo.ende(p),Solo.viel?900:200)}return}
  z.feld[y][x]=1;z.p++;
  if(z.bild.every((r,i)=>voll(r,z.feld[i]))){
    z.p+=10+z.lv*5;Solo.punkte(z.p);warte=true;malt=null;render();$('#bild').classList.add('geloest');
    Solo.ereignis(z.name?`Gelöst: ${z.name}!`:'Gelöst!');if(window.Live&&Solo.viel)Live.konfetti();
    setTimeout(()=>{if(!z)return;warte=false;$('#bild').classList.remove('geloest');z.lv++;neuesBild();Solo.level(z.lv);render()},1800);return}
  Solo.punkte(z.p);render();
}
const g=$('#bild');
const feldAn=e=>{const el=document.elementFromPoint(e.clientX,e.clientY);return el&&el.closest('#bild button')};
/* tippen oder mit dem Finger über mehrere Felder streichen */
g.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b)return;e.preventDefault();b.releasePointerCapture&&b.releasePointerCapture(e.pointerId);malt=b.dataset.x+','+b.dataset.y;setze(+b.dataset.x,+b.dataset.y)});
g.addEventListener('pointermove',e=>{if(!malt||!e.buttons)return;const b=feldAn(e);if(!b)return;const k=b.dataset.x+','+b.dataset.y;if(k===malt)return;malt=k;const x=+b.dataset.x,y=+b.dataset.y;if(!(kreuz&&z.feld[y][x]))setze(x,y)});
addEventListener('pointerup',()=>malt=null);
$('#modus-m').addEventListener('click',()=>{kreuz=false;z&&render()});
$('#modus-k').addEventListener('click',()=>{kreuz=true;z&&render()});
Solo.spiel({id:'bilderraetsel',name:'Bilderrätsel',einheit:'Punkte',
  regeln:`<p>Die Zahlen links und oben sagen, wie viele Kästchen in der Reihe am Stück ausgemalt werden. „3 1“ heißt: drei am Stück, mindestens eine Lücke, dann eins.</p>
  <p>Mit „Kreuz“ markierst du Felder, die leer bleiben. Malst du ein falsches Feld aus, zählt das als Fehler. Der dritte Fehler beendet den Lauf, dein Level bleibt.</p>
  <p>Jedes richtige Feld gibt 1 Punkt, jedes fertige Bild einen Bonus. Raten musst du nie.</p>`,
  start(stand,s){warte=false;kreuz=false;if(stand){z=JSON.parse(JSON.stringify(stand));if(z.bild.every((r,i)=>voll(r,z.feld[i]))){z.lv++;neuesBild()}}else{z={lv:s.lv,p:s.p,fehler:0};neuesBild()}render()},
  stand(){return z},pause(){malt=null},weiter(){}});
})();
