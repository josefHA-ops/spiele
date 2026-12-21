// Drei in Reih – Anzeige (Steine, Brett, Stand)
(function (DR) {
  const $=s=>document.querySelector(s),A=Ablauf;
  const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const { LINES, FELD }=DR;
/* Steine: 1 = Brezn (gold), 2 = Tannenzapfen (grün) */
const STEIN=['',
 '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 33c-8 0-14-5-14-12 0-5 4-9 9-9 4 0 6 3 5 6-1 4-7 6-9 9M20 33c8 0 14-5 14-12 0-5-4-9-9-9-4 0-6 3-5 6 1 4 7 6 9 9" fill="none" stroke="#f4b41a" stroke-width="5" stroke-linecap="round"/><g fill="#fff"><circle cx="11" cy="15" r="1"/><circle cx="29" cy="16" r="1"/><circle cx="21" cy="30" r="1"/></g></svg>',
 '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4l3 4h-6z" fill="#2e6b30"/><ellipse cx="20" cy="22" rx="11" ry="15" fill="#388e3c"/><g fill="none" stroke="#1f5a22" stroke-width="1.6"><path d="M11 15q9 5 18 0M10 21q10 6 20 0M11 27q9 5 18 0M14 33q6 3 12 0M20 8v28"/></g></svg>'];
let SNAME=['','Brezn','Tannenzapfen'];
if(window.Themen&&Themen.an)['brezn','zapfen'].forEach((n,i)=>{SNAME[i+1]=Themen.zeichen(n);
  STEIN[i+1]=`<svg viewBox="0 0 40 40" aria-hidden="true"><text x="20" y="21.5" font-size="31" text-anchor="middle" dominant-baseline="central">${Themen.zeichen(n)}</text></svg>`});
function zeichnen(z){   // z = Spielstand aus der Seite
  const { b,turn,hist,win,line,last,sc,laeuft,busy,tippF,nm,darf }=z;
  Live.zug(laeuft&&!win?turn-1:-1);
  const s=$('#status'),ich=A.tisch?darf(turn):!A.cpu(turn-1);
  if(!laeuft)s.innerHTML='Warte auf den Start …';
  else if(win===3)s.innerHTML='Unentschieden – alle Felder voll.';
  else if(win)s.innerHTML=`<span class="chip">${STEIN[win]}</span>${esc(nm(win))} gewinnt!`;
  else s.innerHTML=`<span class="chip">${STEIN[turn]}</span>${A.tisch&&darf(turn)?'Du bist dran':esc(nm(turn))+' '+(busy||A.cpu(turn-1)?'überlegt …':'ist dran')}`;
  const zu=!laeuft||win||busy||!ich;
  let h=b.map((v,i)=>`<button class="f${i===last&&Live.viel?' neu':''}${i===hist[hist.length-1]&&!win?' zuletzt':''}${i===tippF&&!win?' tipp':''}" data-i="${i}" ${v||zu?'disabled':''} aria-label="${FELD[i]}${v?': '+SNAME[v]:''}">${STEIN[v]}</button>`).join('');
  if(line.length){const xy=i=>[(i%3)*33.33+16.67,(i/3|0)*33.33+16.67],a=xy(line[0]),c=xy(line[2]);
    h+=`<svg id="strich" viewBox="0 0 100 100" preserveAspectRatio="none"><line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}"/></svg>`}
  $('#board').innerHTML=h;$('#board').classList.toggle('wenig',!Live.viel);
  $('#score').innerHTML=`<div><span>${esc(nm(1))}</span><b style="color:#c98a00">${sc[0]}</b></div><div><span>${esc(nm(2))}</span><b style="color:var(--tanne)">${sc[1]}</b></div><div><span>Unentsch.</span><b>${sc[2]}</b></div>`;
  $('#undo').hidden=A.tisch;$('#undo').disabled=!hist.length||busy;
}
  Object.assign(DR, { STEIN, SNAME, zeichnen });
})(window.DR = window.DR || {});
