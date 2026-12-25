/* Zahlenschieben: wischen, gleiche Zahlen verschmelzen; volles Feld ohne Zug beendet den Lauf. */
(()=>{
const $=s=>document.querySelector(s),R=window.SchiebRegeln;
let z=null,start=null;
const FARBE={2:['#e8eef6','#1d2b44'],4:['#d3e0f2','#1d2b44'],8:['#9fc4ee','#12233f'],16:['#6aa6e6','#fff'],32:['#3f86d6','#fff'],64:['#2563b8','#fff'],
  128:['#f4c542','#3a2a00'],256:['#f2b01e','#3a2a00'],512:['#ee9412','#fff'],1024:['#e5701a','#fff'],2048:['#d9482b','#fff']};
function render(neu=[],dazu=-1){
  $('#pk').textContent=z.p;const max=Math.max(...z.f);$('#max').textContent=`Größte Zahl: ${max}`;
  $('#brett').innerHTML=z.f.map((v,i)=>{if(!v)return'<div></div>';let[bg,fg]=FARBE[v]||['#7a2bbf','#fff'];if(window.Themen&&v<128){bg=Themen.ton(bg,'h')}
    return`<div class="s${neu.includes(i)?' neu':''}${i===dazu?' dazu':''}" style="background:${bg};color:${fg};font-size:${v>999?22:v>99?28:34}px">${v}${v===max&&v>=32?Figuren.svg('brezn'):''}</div>`}).join('');
}
function zug(d){
  if(!z||!Solo.laeuft)return;const e=R.schieb(z.f,d);if(!e.bewegt)return;
  z.f=e.feld;z.p+=e.punkte;const i=R.setz(z.f);Solo.punkte(z.p);
  const l=R.level(z.f);if(l>z.lv){z.lv=l;Solo.level(l)}
  render(e.neu,i);
  if(R.tot(z.f)){Solo.ereignis('Kein Zug mehr möglich');const p=z.p;z=null;setTimeout(()=>Solo.ende(p),Solo.viel?1200:300)}
}
/* Wischen auf der ganzen Seite (Josef 23.12.), nur nicht auf Knöpfen und Fenstern */
addEventListener('pointerdown',e=>{if(e.isPrimary===false)return;start=Solo.laeuft&&!(e.target.closest&&e.target.closest('button,a,input,textarea,#solo,#solo-pause,#ticket'))?[e.clientX,e.clientY]:null});
addEventListener('pointercancel',()=>{start=null});
addEventListener('pointerup',e=>{if(!start||e.isPrimary===false)return;const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;
  if(Math.max(Math.abs(dx),Math.abs(dy))<24)return;zug(Math.abs(dx)>Math.abs(dy)?(dx<0?0:1):(dy<0?2:3))});
addEventListener('keydown',e=>{const d=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].indexOf(e.key);if(d>=0&&z&&Solo.laeuft){e.preventDefault();zug(d)}});
Solo.spiel({id:'zahlenschieben',name:'Zahlenschieben',einheit:'Punkte',
  regeln:`<p>Wisch nach links, rechts, oben oder unten: Alle Kacheln rutschen. Zwei gleiche Zahlen werden zur doppelten Zahl.</p>
  <p>Nach jedem Zug kommt eine neue 2 oder 4 dazu. Ist das Feld voll und nichts geht mehr, ist der Lauf vorbei. In der Bestenliste zählt dein bestes Level.</p>
  <p>Punkte gibt es für jede verschmolzene Zahl.</p>`,
  start(stand){z=stand?JSON.parse(JSON.stringify(stand)):{lv:1,p:0,f:R.neu()};render()},
  stand(){return z},pause(){start=null},weiter(){}});
})();
