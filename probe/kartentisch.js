/* Kartentisch – gemeinsame Tisch-Ansicht für Kartenspiele (Plan Spiele-Optimierung D1/F: „wie am echten Tisch“)
   Gegner oben im Halbkreis, Stich/Ablage in der Mitte, eigene Hand unten als Fächer, Karten fliegen.
   Benutzt von stiche.html und watten.html (Neunerln hat dieselbe Ansicht fest eingebaut).
   KT.gegner({n, me, dran, name(i), anzahl(i), info(i), farbe(i), aus(i)})  → HTML der Gegner-Reihe
   KT.faecher(el, karten, karte(c, i, style))                                → HTML des Fächers (eine Reihe, überlappend)
   KT.fit(felt)            Tisch füllt den Bildschirm (A7: kein Scrollen für den eigenen Zug)
   KT.vor(root) / KT.nach({stich:[spieler…], me, gewinner, klick})   vor/nach dem Neuzeichnen: neue Karte fliegt vom Spieler
                           in die Mitte, ein fertiger Stich fliegt zum Gewinner. */
(()=>{
const CSS=`.kt{display:flex;flex-direction:column;padding:8px 8px 6px!important;overflow:hidden;position:relative}
.kt-opps{position:relative;height:112px;flex:none}
.kt-opp{position:absolute;transform:translateX(-50%);text-align:center;border-radius:12px;padding:3px 2px 4px;background:#0003;border:2px solid transparent}
.kt-opp.dran{border-color:var(--f);box-shadow:0 0 12px var(--f);background:#0005}
.kt-opp.aus{opacity:.45}
.kt-opp .n{font-weight:600;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kt-opp .z{font-size:12px;opacity:.95;line-height:1.25}
.kt-mfan{height:28px;position:relative;margin:1px auto 0;width:60px}
.kt-mfan i{position:absolute;left:50%;bottom:0;width:16px;height:25px;margin-left:-8px;border-radius:3px;border:1px solid #fff;background:repeating-linear-gradient(45deg,#1f4e7a 0 3px,#2a6aa3 3px 6px);transform-origin:50% 120%}
.kt-mitte{flex:1 1 auto;display:flex;align-items:center;justify-content:center;position:relative;min-height:130px}
.kt-stich{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;gap:6px;max-width:100%}
.kt-stich figure{margin:0;text-align:center;font-size:12px;line-height:1.2}
.kt-stich figure.win>:first-child{box-shadow:0 0 0 4px var(--gold,#e0b12f),0 0 16px var(--gold,#e0b12f)}
.kt-letzter{position:absolute;right:0;top:0;z-index:5;min-height:44px;padding:0 10px;border:2px solid #fff6;border-radius:22px;background:#0006;color:#fff;font:600 13px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}
#kt-alt{position:fixed;inset:0;z-index:90;background:#000c;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:16px;color:#fff;font:600 18px Atkinson Hyperlegible Next,system-ui,sans-serif}
#kt-alt .kt-stich figure{font-size:14px}
#kt-alt>button{min-height:48px;min-width:160px;border:2px solid #fff;border-radius:24px;background:none;color:#fff;font:600 18px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}
.kt-zeile{text-align:center;font-weight:600;font-size:16px;min-height:24px;color:var(--gold,#e0b12f);margin:2px 0}
.kt-ich{display:flex;justify-content:center;gap:10px;font-size:14px;opacity:.95;margin-top:2px;flex-wrap:wrap}
.kt-fan{display:flex;justify-content:center;align-items:flex-end;height:118px;padding-top:16px;flex:none;position:relative;z-index:0}.kt-fan+.kt-fan{z-index:1}.kt-fan{pointer-events:none}.kt-fan>*{pointer-events:auto}
.kt-fan>*{transform-origin:50% 100%;transform:translateY(var(--y,0)) rotate(var(--r,0deg));transition:transform .15s}
.kt-fan>.can{transform:translateY(calc(var(--y,0px) - 14px)) rotate(var(--r,0deg))!important}
.kt-fan>.sel{transform:translateY(calc(var(--y,0px) - 22px)) rotate(var(--r,0deg))!important}
.kt-flug{position:fixed;z-index:60;pointer-events:none;margin:0}
.kt-kreis{position:relative;flex:none}
.kt-kreis svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}
.kt-sitz{position:absolute;transform:translateX(-50%);text-align:center;border-radius:14px;padding:3px 2px 4px;background:linear-gradient(#0005,#0005),var(--felt,#155c37);border:2px solid #fff3;line-height:1.1}
.kt-sitz.dran{border-color:var(--f);box-shadow:0 0 14px var(--f)}
.kt-sitz .n{font-weight:600;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--f)}
.kt-sitz.dran .n{color:#fff}
.kt-sitz .g{display:block;font:800 28px/1.1 Atkinson Hyperlegible Next,system-ui,sans-serif;margin:1px 0}
.kt-sitz .k{font-size:11px;opacity:.9;white-space:nowrap}
.kt-sitz .chip{position:absolute;top:-9px;right:-6px;background:#fff;color:#123;font:700 10px/1 system-ui,sans-serif;border-radius:8px;padding:2px 4px}
.kt-g-gut{color:#8ef0a4}.kt-g-drueber{color:#ff9a8f}.kt-g-frage{opacity:.45}
.kt-g-denkt{animation:ktdenk 1s ease-in-out infinite}@keyframes ktdenk{50%{opacity:.35}}`;
let st=null;
function css(){if(st)return;st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st)}
function gegner(o){
  css();const opp=[];
  for(let k=1;k<=o.n;k++){const i=((o.me<0?-1:o.me)+k+o.n)%o.n;if(i!==o.me)opp.push(i)}
  const k=opp.length,step=Math.min(30,92/Math.max(1,k)),bw=Math.min(innerWidth,1000)-40,w=Math.min(110,Math.floor(bw*step/100)-6),yMax=k>2?26:k===2?8:0;
  const hoch=58+(o.zeilen||1)*15+yMax;   /* Gegner nebeneinander, leicht im Bogen (Mitte oben, Ränder tiefer) */
  return`<div class="kt-opps" style="height:${hoch}px">${opp.map((i,j)=>{const d=(k-1)/2-j,x=50-d*step,   /* Josef 20.12.: im Uhrzeigersinn – der Nächste sitzt links */y=k>1?Math.round(yMax*(d/((k-1)/2))**2):0;
    const n=o.anzahl(i),m=Math.min(n,7),fan=Array.from({length:m},(_,q)=>`<i style="transform:rotate(${(q-(m-1)/2)*12}deg)"></i>`).join('');
    return`<div class="kt-opp${o.dran===i?' dran':''}${o.aus&&o.aus(i)?' aus':''}" data-seat="${i}" style="left:${x}%;top:${y}px;width:${w}px;--f:${o.farbe(i)}"><div class="n">${o.name(i)}</div><div class="kt-mfan">${fan}</div><div class="z">${o.info(i)}</div></div>`}).join('')}</div>`;
}
function faecher(el,karten,karte){
  css();const cs=getComputedStyle(el),W=(Math.min((el.clientWidth||360)-parseFloat(cs.paddingLeft||0)-parseFloat(cs.paddingRight||0),620)-16-44)/(document.documentElement.classList.contains('karten-gross')?1.2:1);   /* Karten extra groß (Mein Bereich): Fächer ist gezoomt */
  const cw=58,N=karten.length,teile=N>=8?[karten.slice(0,Math.ceil(N/2)),karten.slice(Math.ceil(N/2))]:[karten];
  let ab=0;   /* ab 8 Karten (wie Neunerln, Plan D1/I1): zwei Reihen übereinander, die vordere Reihe verdeckt nur den unteren Teil der hinteren */
  return teile.map((reihe,z)=>{const n=reihe.length,sp=n>1?Math.min(cw+6,(W-cw)/(n-1)):0,rot=n>1?Math.min(4,24/n):0,o0=ab;ab+=n;
    return`<div class="kt-fan"${z?' style="margin-top:-62px"':''}>${reihe.map((c,i)=>{const o=i-(n-1)/2;return karte(c,o0+i,`margin-left:${i?sp-cw:0}px;--r:${(o*rot).toFixed(1)}deg;--y:${(o*o*rot*.35).toFixed(1)}px;z-index:${i}`)}).join('')}</div>`}).join('');
}
function fit(t){if(!t)return;const top=t.getBoundingClientRect().top+scrollY;t.style.minHeight=Math.max(440,innerHeight-top-8)+'px'}
const viel=()=>!window.Live||Live.viel;
let alt=null,altStich=[];
function vor(root){alt=[...root.querySelectorAll('.kt-stich figure')].map(f=>({r:f.getBoundingClientRect(),h:f.outerHTML}))}
function quelle(p,me,klick){
  if(p===me&&klick)return klick;
  const s=document.querySelector(`.kt-opp[data-seat="${p}"]`);if(s)return s.getBoundingClientRect();
  const f=document.querySelector('.kt-fan');return f?f.getBoundingClientRect():null;
}
function nach(o){
  const neu=o.stich||[],vorher=altStich;altStich=neu.slice();
  const figs=document.querySelectorAll('.kt-stich figure');
  if(!viel()){alt=null;return}
  /* neue Karte fliegt vom Spieler in die Mitte */
  if(neu.length===vorher.length+1&&vorher.every((p,i)=>p===neu[i])){
    const f=figs[figs.length-1],von=quelle(neu[neu.length-1],o.me,o.klick);
    if(f&&von){const z=f.getBoundingClientRect(),dx=von.left+von.width/2-(z.left+z.width/2),dy=von.top+von.height/2-(z.top+z.height/2);
      f.animate([{transform:`translate(${dx}px,${dy}px) scale(.55) rotate(-15deg)`},{transform:'none'}],{duration:800,easing:'cubic-bezier(.2,.8,.3,1)'})}
  }
  /* Stich fertig und eingesammelt: Karten fliegen zum Gewinner */
  else if(!neu.length&&vorher.length&&alt&&alt.length&&o.gewinner!=null&&o.gewinner>=0){
    const ziel=o.gewinner===o.me?(document.querySelector('.kt-ich')||document.querySelector('.kt-fan')):document.querySelector(`.kt-opp[data-seat="${o.gewinner}"]`);
    if(ziel){const z=ziel.getBoundingClientRect();
      alt.forEach(({r,h},k)=>{const d=document.createElement('div');d.innerHTML=h;const f=d.firstElementChild;f.classList.add('kt-flug');
        f.style.left=r.left+'px';f.style.top=r.top+'px';f.style.width=r.width+'px';document.body.appendChild(f);
        const dx=z.left+z.width/2-(r.left+r.width/2),dy=z.top+z.height/2-(r.top+r.height/2);
        f.animate([{transform:'none',opacity:1},{transform:`translate(${dx}px,${dy}px) scale(.35)`,opacity:.2}],{duration:900,delay:k*60,easing:'ease-in',fill:'forwards'}).onfinish=()=>f.remove();
        setTimeout(()=>f.remove(),1200)})}
  }
  alt=null;
}
/* Ticket 10 (Josef 20.12.): Sitzkreis – Mitspieler im Bogen um den Tisch, im Uhrzeigersinn: der Nächste nach mir sitzt LINKS,
   dann oben, dann rechts, dann wieder ich (unten). Gestrichelter Pfeil-Bogen zeigt die Richtung.
   KT.kreis({n, me, dran, name(i), gross(i), klein(i), farbe(i), chip(i)}) → HTML; gross = große Zahl (z. B. Ansage oder „1/2“) */
function kreis(o){
  css();const opp=[];for(let k=1;k<=o.n;k++){const i=((o.me<0?-1:o.me)+k+o.n)%o.n;if(i!==o.me)opp.push(i)}
  const k=opp.length,bw=Math.min(innerWidth,1000)-40,w=Math.min(k<=2?88:96,Math.floor(bw/Math.max(k,2))-4),D=k>=4?58:k===3?50:34,hS=66,H=hS+D+6;
  const span=k>=4?46:k===3?42:k===2?38:30;
  const pos=opp.map((_,j)=>{const th=Math.PI*(1-(j+1)/(k+1)),x=50+Math.cos(th)*span;return{x,y:Math.round(D*((x-50)/span)**2)}});   /* j=0 (nach mir dran) links */
  /* Pfeil-Bogen: von unten links (von mir) durch alle Sitze nach unten rechts (zurück zu mir) */
  const pts=[{x:50-span*.45,y:H},...pos.map(p=>({x:p.x,y:p.y+hS/2})),{x:50+span*.45,y:H}];
  let pfad='';pts.forEach((p,i)=>{pfad+=(i?' L':'M')+p.x.toFixed(1)+' '+p.y});
  return`<div class="kt-kreis" style="height:${H}px"><svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${pfad}" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="4 4" opacity=".3" vector-effect="non-scaling-stroke"/></svg>
    ${pts.slice(1).map((p,i)=>{const a=pts[i],mx=(a.x+p.x)/2,my=(a.y+p.y)/2,wink=Math.atan2((p.y-a.y),(p.x-a.x)*bw/100)*180/Math.PI;
      return`<i class="kt-pf" style="position:absolute;left:${mx.toFixed(1)}%;top:${my.toFixed(0)}px;transform:translate(-50%,-50%) rotate(${wink.toFixed(0)}deg);font-style:normal;font-size:14px;opacity:.6;pointer-events:none">➤</i>`}).join('')}
    ${opp.map((i,j)=>`<div class="kt-sitz kt-opp${o.dran===i?' dran':''}" data-seat="${i}" style="left:${pos[j].x.toFixed(1)}%;top:${pos[j].y}px;width:${w}px;--f:${o.farbe(i)}">${o.chip&&o.chip(i)?`<span class="chip">${o.chip(i)}</span>`:''}<div class="n">${o.name(i)}</div><b class="g">${o.gross(i)}</b><div class="k">${o.klein(i)}</div></div>`).join('')}</div>`;
}
/* Letzter Stich (Josef 22.12.): Knopf oben rechts in der Tischmitte, zeigt nur den zuletzt genommenen Stich.
   KT.letzter(figurenHtml) → HTML des Knopfs; Antippen öffnet das Fenster, nochmal Antippen schließt. */
const letzter=figuren=>`<button type="button" class="kt-letzter">↩ Letzter Stich<template>${figuren}</template></button>`;
document.addEventListener('click',e=>{
  const zu=e.target.closest&&e.target.closest('#kt-alt');if(zu){e.stopPropagation();zu.remove();return}
  const b=e.target.closest&&e.target.closest('.kt-letzter');if(!b)return;
  e.stopPropagation();document.getElementById('kt-alt')?.remove();
  const d=document.createElement('div');d.id='kt-alt';d.setAttribute('role','dialog');
  d.innerHTML=`<div>Letzter Stich</div><div class="kt-stich">${b.querySelector('template').innerHTML}</div><button type="button">Schließen</button>`;
  document.body.appendChild(d);
},true);
window.KT={gegner,kreis,faecher,fit,vor,nach,css,letzter};
})();
