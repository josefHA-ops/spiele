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
.kt-zeile{text-align:center;font-weight:600;font-size:16px;min-height:24px;color:var(--gold,#e0b12f);margin:2px 0}
.kt-ich{display:flex;justify-content:center;gap:10px;font-size:14px;opacity:.95;margin-top:2px;flex-wrap:wrap}
.kt-fan{display:flex;justify-content:center;align-items:flex-end;height:118px;padding-top:16px;flex:none}
.kt-fan>*{transform-origin:50% 100%;transform:translateY(var(--y,0)) rotate(var(--r,0deg));transition:transform .15s}
.kt-fan>.can{transform:translateY(calc(var(--y,0px) - 14px)) rotate(var(--r,0deg))!important}
.kt-fan>.sel{transform:translateY(calc(var(--y,0px) - 22px)) rotate(var(--r,0deg))!important}
.kt-flug{position:fixed;z-index:60;pointer-events:none;margin:0}`;
let st=null;
function css(){if(st)return;st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st)}
function gegner(o){
  css();const opp=[];
  for(let k=1;k<=o.n;k++){const i=((o.me<0?-1:o.me)+k+o.n)%o.n;if(i!==o.me)opp.push(i)}
  const k=opp.length,step=Math.min(30,92/Math.max(1,k)),bw=Math.min(innerWidth,1000)-40,w=Math.min(110,Math.floor(bw*step/100)-6),yMax=k>2?26:k===2?8:0;
  const hoch=58+(o.zeilen||1)*15+yMax;   /* Gegner nebeneinander, leicht im Bogen (Mitte oben, Ränder tiefer) */
  return`<div class="kt-opps" style="height:${hoch}px">${opp.map((i,j)=>{const d=(k-1)/2-j,x=50+d*step,y=k>1?Math.round(yMax*(d/((k-1)/2))**2):0;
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
      f.animate([{transform:`translate(${dx}px,${dy}px) scale(.55) rotate(-15deg)`},{transform:'none'}],{duration:450,easing:'cubic-bezier(.2,.8,.3,1)'})}
  }
  /* Stich fertig und eingesammelt: Karten fliegen zum Gewinner */
  else if(!neu.length&&vorher.length&&alt&&alt.length&&o.gewinner!=null&&o.gewinner>=0){
    const ziel=o.gewinner===o.me?(document.querySelector('.kt-ich')||document.querySelector('.kt-fan')):document.querySelector(`.kt-opp[data-seat="${o.gewinner}"]`);
    if(ziel){const z=ziel.getBoundingClientRect();
      alt.forEach(({r,h},k)=>{const d=document.createElement('div');d.innerHTML=h;const f=d.firstElementChild;f.classList.add('kt-flug');
        f.style.left=r.left+'px';f.style.top=r.top+'px';f.style.width=r.width+'px';document.body.appendChild(f);
        const dx=z.left+z.width/2-(r.left+r.width/2),dy=z.top+z.height/2-(r.top+r.height/2);
        f.animate([{transform:'none',opacity:1},{transform:`translate(${dx}px,${dy}px) scale(.35)`,opacity:.2}],{duration:600,delay:k*40,easing:'ease-in',fill:'forwards'}).onfinish=()=>f.remove();
        setTimeout(()=>f.remove(),1200)})}
  }
  alt=null;
}
window.KT={gegner,faecher,fit,vor,nach,css};
})();
