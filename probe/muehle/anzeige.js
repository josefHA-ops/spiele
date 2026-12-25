// Mühle – Anzeige (Brett zeichnen, Antippen)
(function (MU) {
  const A = Ablauf, G = () => A.tisch && !A.host;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const { MILLS, XY, cnt, phase, removable, dests, nm, meinZug, tap, view, undo } = MU;
let gezeigt='',gezeigtT=0;
const col=p=>p===1?'Weiß':'Schwarz';
function render(){
  Live.zug(MU.laeuft&&!MU.over?MU.s.turn-1:-1);
  const b=view(),p=MU.s.turn,ph=phase(MU.s,p);
  const chip=x=>`<span class="st ${x===1?'w':'b'}"></span>`;
  let t;
  if(!MU.laeuft)t='Warte auf den Start …';
  else if(MU.over===3)t='Unentschieden – 50 Züge ohne Mühle.';
  else if(MU.over)t=`${chip(MU.over)}${esc(nm(MU.over))} gewinnt!`;
  else if(MU.busy||A.cpu(p-1))t=`${chip(p)}${esc(nm(p))} überlegt …`;
  else if(MU.pend)t=`${chip(p)}Mühle! ${esc(nm(p))} nimmt einen Stein`;
  else if(A.tisch&&A.darf(p-1))t=`${chip(p)}Du ${ph==='set'?'setzt':ph==='fly'?'springst':'ziehst'}`;
  else t=`${chip(p)}${esc(nm(p))} ${ph==='set'?'setzt':ph==='fly'?'springt':'zieht'}`;
  $('#status').innerHTML=t;
  $('#tray').textContent=[1,2].map(q=>`${col(q)} (${nm(q)}): ${cnt(MU.s.b,q)} auf dem Brett${MU.s.tp[q-1]?`, ${MU.s.tp[q-1]} zu setzen`:''}`).join(' · ');
  let h='<rect x="50" y="50" width="600" height="600" class="ln"/><rect x="150" y="150" width="400" height="400" class="ln"/><rect x="250" y="250" width="200" height="200" class="ln"/><path d="M350 50V250M350 450V650M50 350H250M450 350H650" class="ln"/>';
  const neuK=MU.last?JSON.stringify(MU.last)+MU.s.b.join(''):'';if(neuK&&neuK!==gezeigt){gezeigt=neuK;gezeigtT=Date.now()}
  const alter=Date.now()-gezeigtT,frisch=!!neuK&&alter<1400,del=`style="animation-delay:-${alter}ms"`;
  for(const m of MILLS)if(b[m[0]]&&m.every(j=>b[j]===b[m[0]])){const[a,c]=[XY(m[0]),XY(m[2])];const np=MU.pend&&m.includes(MU.pend.t),nu=np||(frisch&&MU.last.r>=0&&m.includes(MU.last.t));h+=`<line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" class="mill${nu&&Live.viel?' neu':''}" ${np?'':del}/>`}
  /* Josef 20.12.: letzter Zug klar sichtbar – gestrichelter Weg von→nach, Stein gleitet hinüber */
  if(MU.last&&MU.last.f>=0&&b[MU.last.t]&&!MU.pend){const[a,c]=[XY(MU.last.f),XY(MU.last.t)];h+=`<path d="M${a[0]} ${a[1]}L${c[0]} ${c[1]}" class="weg"/><circle cx="${a[0]}" cy="${a[1]}" r="24" class="vonpt"/>`}
  const tg=meinZug()&&!MU.pend?(ph==='set'?b.map((v,i)=>v?-1:i).filter(i=>i>=0):MU.sel>=0?dests(MU.s,MU.sel):[]):[];
  const rm=MU.pend?removable(b,3-p):[];
  const kann=meinZug()&&!MU.pend&&ph!=='set'&&MU.sel<0?[...Array(24).keys()].filter(i=>b[i]===p&&dests(MU.s,i).length):[];
  for(let i=0;i<24;i++){const[x,y]=XY(i);
    h+=`<circle cx="${x}" cy="${y}" r="11" class="pt"/>`;
    if(MU.last&&MU.last.r===i&&!b[i])h+=`<circle cx="${x}" cy="${y}" r="30" class="rm" style="opacity:.5"/>`;
    if(b[i]){const an=frisch&&Live.viel&&MU.last.t===i?(MU.last.f>=0?(([fx,fy])=>` zieh" style="--dx:${fx-x}px;--dy:${fy-y}px;animation-delay:-${alter}ms`)(XY(MU.last.f)):` neu-set" ${del.slice(0,-1)}`):'';const stein=`<circle cx="${x}" cy="${y}" r="36" class="pc ${b[i]===1?'pw':'pb'}`;   // Themen: Figur auf dem Stein
      h+=window.Themen&&Themen.an?`<g class="st${an}">${stein}"/><text x="${x}" y="${y}" class="emo" font-size="40" text-anchor="middle" dominant-baseline="central" style="pointer-events:none">${Themen.zeichen(b[i]===1?'brezn':'zapfen')}</text></g>`:stein+`${an}"/>`}
    if(MU.last&&MU.last.t===i&&b[i]&&!MU.pend)h+=`<circle cx="${x}" cy="${y}" r="20" class="last" style="stroke:${b[i]===1?'#8a7a66':'#fff'}"/>`;
    if(tg.includes(i))h+=`<circle cx="${x}" cy="${y}" r="${ph==='set'?13:16}" class="tg${ph==='set'?' setz':''}"/>`;
    if(kann.includes(i))h+=`<circle cx="${x}" cy="${y}" r="44" class="kann"/>`;
    if(i===MU.sel)h+=`<circle cx="${x}" cy="${y}" r="44" class="sl"/>`;
    if(MU.tippPkt.includes(i)&&MU.tippZug===MU.s.turn)h+=`<circle cx="${x}" cy="${y}" r="50" class="tipphl"/>`;
    if(rm.includes(i))h+=`<circle cx="${x}" cy="${y}" r="44" class="rm"/>`;
    h+=`<circle cx="${x}" cy="${y}" r="48" class="hit" data-i="${i}" tabindex="-1"/>`;
  }
  if(frisch&&MU.last.r>=0&&!b[MU.last.r]){const[x,y]=XY(MU.last.r),farbe=MU.s.b[MU.last.t]===1?'pb':'pw';
    h+=`<g><circle cx="${x}" cy="${y}" r="36" class="pc ${farbe} geist" ${del}/><path d="M${x-22} ${y-22}L${x+22} ${y+22}M${x+22} ${y-22}L${x-22} ${y+22}" class="kreuz" ${del}/></g>`}
  $('#board').innerHTML=h;
  if(frisch){clearTimeout(render.t);render.t=setTimeout(()=>{if(Date.now()-gezeigtT>=1400)MU.render()},1450-alter)}
  $('#score').innerHTML=`<div><span>${esc(nm(1))} (Weiß)</span><b>${MU.sc[0]}</b></div><div><span>${esc(nm(2))} (Schwarz)</span><b>${MU.sc[1]}</b></div><div><span>Unentsch.</span><b>${MU.sc[2]}</b></div>`;
  $('#undo').disabled=(!MU.hist.length&&!MU.pend&&MU.sel<0)||MU.busy||(A.tisch&&!MU.pend&&MU.sel<0);
  $('#play').classList.toggle('over',!!MU.over);
}
$('#board').addEventListener('click',e=>{const t=e.target.closest('[data-i]');if(t)tap(+t.dataset.i)});
$('#undo').onclick=undo;
  Object.assign(MU, { render, col });
})(window.MU = window.MU || {});
