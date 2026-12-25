// Kniffel – Eingabe (Antippen, Eingabe-Fenster für echte Würfel und Abweichung)
(function (KN) {
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const { UP, ALL, FN, turnOf, saveLocal, P, meineSpalte, eintragen, tu, toast, renderDice, render } = KN;
let sheetY=null;
function openSheet(html){if(sheetY===null)sheetY=scrollY;$('#sbox').innerHTML=html;$('#sheet').classList.add('open');const f=$('#sbox .btn');f&&f.focus({preventScroll:true})}
function close(){$('#sheet').classList.remove('open');if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
  const y=sheetY;sheetY=null;if(y!==null)setTimeout(()=>scrollTo(0,y),50)}
function werte(k,v){
  const def=ALL.find(r=>r[0]===k),up=UP.find(r=>r[0]===k);
  if(up){const f=up[2];return`<div class="grid">${[0,1,2,3,4,5].map(n=>`<button class="btn ${v===n*f?'main':''}" data-set="${n?n*f:'x'}">${n}× = ${n*f}</button>`).join('')}</div>`}
  if(def[2]==='sum')return`<div class="ngrid">${Array.from({length:26},(_,n)=>n+5).map(n=>`<button class="btn ${v===n?'main':''}" data-set="${n}">${n}</button>`).join('')}</div>`;
  return`<div class="row"><button class="btn main" data-set="${def[2]}" style="min-height:56px;font-size:22px">${def[2]} eintragen</button></div>`;
}
function cellSheet(c,k){
  const p=P(),v=p.s[c][k];KN.ctx={c,k,art:'set'};
  openSheet(`<h3>${FN[k]} · ${esc(p.names[c])}</h3>${werte(k,v)}<div class="row"><button class="btn" data-set="x">Streichen</button>${v!==undefined?'<button class="btn" data-set="clear">Feld leeren</button>':''}<button class="btn" data-close>Abbrechen</button></div>`);
}
function antragSheet(){
  const p=P(),k=p.w.pick;KN.ctx={art:'antrag'};
  openSheet(`<h3>Abweichung beantragen</h3><p>Was möchtest du bei <b>${FN[k]}</b> eintragen? Die anderen stimmen geheim ab – bei Mehrheit wird es eingetragen.</p>${werte(k,-1)}<div class="row"><button class="btn" data-close>Abbrechen</button></div>`);
}

document.addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t){if(e.target.id==='sheet')close();return}
  if(t.closest('#ablauf,#ab-sheet,#ab-ende,#ab-pause,#live-bar,#live-emos,#live-log'))return;
  const p=P();
  if(t.id==='back'){KN.cur=KN.akt;return render()}
  if(t.dataset.open){KN.cur=t.dataset.open;render();$('#game').scrollIntoView({behavior:'smooth'});return}
  if(t.id==='del'){if(confirm('Diese Partie löschen?')){delete KN.parts[KN.cur];saveLocal();KN.cur=KN.akt;render()}return}
  if(t.dataset.close!==undefined)return close();
  if(t.id==='un'){const u=KN.undo.pop();if(u){KN.parts[u.id]=u;saveLocal();render()}return}
  if(!p||KN.cur!==KN.akt)return;
  if(t.id==='roll')return tu('roll');
  if(t.dataset.die!==undefined)return tu('hold',{i:+t.dataset.die});
  if(t.id==='enter')return tu('enter');
  if(t.id==='strike')return tu('strike');
  if(t.id==='antrag')return antragSheet();
  if(t.dataset.vote!==undefined){const a=p.w.antrag;KN.stimmeAb[a.id]=1;tu('stimme',{ja:t.dataset.vote==='1',wer:Net.cid});renderDice();return}
  if(t.dataset.c!==undefined){
    const c=+t.dataset.c,k=t.dataset.k,mein=meineSpalte(p);
    if(mein!==-2&&c!==mein)return toast('Du trägst nur in deiner eigenen Spalte ein.');
    if(p.digital){const tt=turnOf(p);if(c!==tt||KN.cpuDran(p)>=0)return toast(`${p.names[tt]} ist dran.`);if(!p.w.rolls)return toast('Erst würfeln.');if(p.s[c][k]!==undefined)return toast('Feld ist schon ausgefüllt.');return tu('pick',{k,c})}
    return cellSheet(c,k);
  }
  if(t.dataset.set){
    const s=t.dataset.set,v=s==='x'||s==='clear'?s:Number(s);
    if(KN.ctx&&KN.ctx.art==='antrag'){close();return tu('antrag',{v:v==='x'?0:v})}
    if(KN.ctx&&KN.ctx.art==='set'){const {c,k}=KN.ctx;close();return tu('set',{c,k,v})}
  }
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
})(window.KN = window.KN || {});
