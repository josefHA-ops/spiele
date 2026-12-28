/* KARTEN-GRAFIK – die EINZIGE Stelle für das Aussehen aller Spielkarten (Plan Spiele-Optimierung I2).
   Eigenes Karten-Design später: nur card() / stich() und das CSS unten austauschen.
   Bayerisches Blatt (32 Karten) für Watten, Kritisch Watten und Neunerln; dazu stich() für das Stiche-Blatt.
   Karte = {s: Farbe 0-3, r: Wert 0-7}
   Farben: 0 Eichel, 1 Gras, 2 Herz, 3 Schellen
   Werte:  0=7, 1=8, 2=9, 3=10, 4=Unter, 5=Ober, 6=König, 7=Ass (Sau) */
(()=>{
const WK=window.Welt&&Welt.karten;   // eigenes Blatt des Themas
const SN=WK?WK.SN:['Eichel','Gras','Herz','Schellen'];
const RL=['7','8','9','10','U','O','K','A'],RN=['Siebener','Achter','Neuner','Zehner','Unter','Ober','König','Sau'];
const ICON=WK?WK.ICON:[
  // Eichel: brauner Hut mit Karos, helle Frucht (Änderungsliste Nr. 18: Farben sollen sich auf einen Blick unterscheiden)
  '<path d="M6.6 11.5c-.3 5.6 2.6 10.3 5.4 10.3s5.700-4.700 5.400-10.300z" fill="#d9952f" stroke="#4a2a0a" stroke-width="1.2"/><path d="M4.200 11.8c0-4.600 3.500-7 7.800-7s7.800 2.400 7.800 7z" fill="#6b3f12" stroke="#3a2006" stroke-width="1.2"/><path d="M7 10.500l4-4.500M11 11l4.500-5M15.500 11l2.500-3M17 10.500l-4-4.500M13 11l-4.500-5M8.500 11L6 8" stroke="#c9995a" stroke-width=".7"/><path d="M12 4.800c0-2 1-2.800 2.500-3" fill="none" stroke="#3a2006" stroke-width="1.700" stroke-linecap="round"/>',
  // Gras: breites grünes Blatt mit Stiel
  '<path d="M12 1.800C5.500 5.500 1.800 11 5 15.500c1.800 2.500 4.800 3 7 1.700 2.200 1.300 5.200.8 7-1.700 3.200-4.500-.5-10-7-13.700z" fill="#2e9e3a" stroke="#0f4d1c" stroke-width="1.200" stroke-linejoin="round"/><path d="M12 5v17M12 11L8 8M12 11l4-3M12 15l-4.500-3M12 15l4.500-3" fill="none" stroke="#e4f7d8" stroke-width="1.100" stroke-linecap="round"/>',
  // Herz
  '<path d="M12 21.500C5 16 2 12.500 2 8.500 2 5.300 4.500 3 7.400 3c2 0 3.700 1.200 4.600 2.900C12.900 4.200 14.600 3 16.600 3 19.500 3 22 5.300 22 8.500c0 4-3 7.500-10 13z" fill="#e0252f" stroke="#7d0a12" stroke-width="1.200" stroke-linejoin="round"/><path d="M5 9c0-1.800 1.200-3 2.800-3.200" fill="none" stroke="#ffc9cc" stroke-width="1.500" stroke-linecap="round"/>',
  // Schellen: goldene Schelle mit Öse, Band und Schlitz
  '<circle cx="12" cy="4" r="2.200" fill="none" stroke="#6e4500" stroke-width="1.500"/><circle cx="12" cy="14" r="8.500" fill="#ffbf1f" stroke="#6e4500" stroke-width="1.300"/><path d="M3.800 12.200h16.400" stroke="#6e4500" stroke-width="2"/><path d="M12 17.500v4.800" stroke="#4a2e00" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="17" r="2" fill="#4a2e00"/><path d="M6.500 10c1-2.200 3-3.200 4.500-3.200" fill="none" stroke="#fff3c4" stroke-width="1.300" stroke-linecap="round"/>'
];
const svg=(s,cls='')=>`<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[s]}</svg>`;
/* Ecke links oben: Wert groß + Farbe – bleibt auch im engen Fächer sichtbar; rechts unten die Farbe groß */
function card(c,tag='div',attrs='',cls=''){
  return`<${tag} class="kc f${c.s}${cls}" ${attrs}><span class="kr">${RL[c.r]}</span>${svg(c.s,'ki')}${svg(c.s,'ks')}</${tag}>`;
}
/* Narr und Zauberer als Karikatur (Josef 28.12.: Vorschlag 3, mit deutlichen Konturen) */
const NARR=`<svg class="fig" viewBox="0 0 100 130" aria-hidden="true"><g stroke-linejoin="round" stroke-linecap="round" stroke="#141a24" stroke-width="2.6"><path d="M50 48C36 22 10 24 6 50C18 40 28 46 34 58Z" fill="#7e57c2" /><path d="M50 48C64 22 90 24 94 50C82 40 72 46 66 58Z" fill="#26a69a" /><path d="M36 52C38 24 46 8 50 4C54 8 62 24 64 52Z" fill="#ef5350" /><circle cx="6" cy="52" r="6" fill="#ffca28" /><circle cx="94" cy="52" r="6" fill="#ffca28" /><circle cx="50" cy="6" r="6" fill="#ffca28" /><path d="M42 106h16l6 18q-14 8-28 0Z" fill="#7e57c2" /><path d="M50 106h8l6 18q-7 5-14 4Z" fill="#26a69a" /><circle cx="50" cy="76" r="34" fill="#ffcc99" /><circle cx="17" cy="78" r="6" fill="#ffcc99" /><circle cx="83" cy="78" r="6" fill="#ffcc99" /><circle cx="30" cy="86" r="7" fill="#ff8a80" opacity=".6" stroke="none"/><circle cx="70" cy="86" r="7" fill="#ff8a80" opacity=".6" stroke="none"/><circle cx="37" cy="70" r="8" fill="#fff" /><circle cx="38" cy="72" r="4.5" stroke="none" fill="#22303c" /><circle cx="39.5" cy="70" r="1.5" stroke="none" fill="#fff" /><path d="M56 70q8-9 15 0" fill="none" stroke="#22303c" stroke-width="3.5" stroke-linecap="round"/><circle cx="50" cy="82" r="7" fill="#e53935" /><circle cx="48" cy="80" r="2" stroke="none" fill="#ffab91" /><path d="M30 90Q50 116 70 90Z" fill="#8e2430" /><path d="M34 91h32q-3 6-16 6t-16-6Z" fill="#fff" /><path d="M44 103q8-6 14 1q-6 6-14-1" fill="#ff7b8a" /><path d="M22 104q10 12 18 2q10 12 20 0q8 10 18-2q-28 10-56 0Z" fill="#ffca28" /></g></svg>`,
 ZAUB=`<svg class="fig" viewBox="0 0 100 130" aria-hidden="true"><g stroke-linejoin="round" stroke-linecap="round" stroke="#141a24" stroke-width="2.6"><path d="M22 52C34 34 42 14 70 4C82 2 86 12 78 18C76 12 70 12 66 16C68 30 72 42 80 52Z" fill="#5e35b1" /><path d="M48 22l2.4 5.6l6 0.4l-4.8 3.84l1.6 6l-5.2 -3.44l-5.2 3.44l1.6 -6l-4.8 -3.84l6 -0.4z" fill="#ffca28" stroke="none"/><path d="M64 37l1.5 3.5l3.75 0.25l-3 2.4l1 3.75l-3.25 -2.15l-3.25 2.15l1 -3.75l-3 -2.4l3.75 -0.25z" fill="#ffca28" stroke="none"/><circle cx="50" cy="72" r="30" fill="#ffcc99" /><circle cx="20" cy="74" r="6" fill="#ffcc99" /><circle cx="80" cy="74" r="6" fill="#ffcc99" /><ellipse cx="50" cy="51" rx="42" ry="8" fill="#4527a0"/><path d="M20 80C12 100 30 100 30 112C34 126 48 118 50 130C52 118 66 126 70 112C70 100 88 100 80 80C70 94 30 94 20 80Z" fill="#eceff1" /><circle cx="38" cy="68" r="8" fill="#fff" /><circle cx="39" cy="70" r="4.5" stroke="none" fill="#22303c" /><circle cx="40.5" cy="68" r="1.5" stroke="none" fill="#fff" /><circle cx="62" cy="68" r="8" fill="#fff" /><circle cx="63" cy="70" r="4.5" stroke="none" fill="#22303c" /><circle cx="64.5" cy="68" r="1.5" stroke="none" fill="#fff" /><path d="M25 62q12-12 24-1q-12-3-24 1ZM51 61q12-11 24 1q-12-4-24-1Z" fill="#fff" /><circle cx="50" cy="82" r="8" fill="#f4a27a" /><path d="M50 89C38 80 26 92 16 88C24 104 44 100 50 92C56 100 76 104 84 88C74 92 62 80 50 89Z" fill="#fff" /><path d="M44 100q6 6 12 0q-6 2-12 0" fill="#8e2430" /></g></svg>`;
/* Stiche-Blatt: Farben 0–3 = ♣♠♥♦ mit Wert 1–13, Farbe 4 = Narr (N, niedrigste), 5 = Zauberer (Z, höchste) */
const SU=WK?WK.ICON.map((_,i)=>`<svg viewBox="0 0 24 24" width="1em" height="1em" style="vertical-align:-.15em">${WK.ICON[i]}</svg>`):['♣','♠','♥','♦'];
function stich(c,tag='div',attrs='',cls=''){
  const j=c.s===4,sp=c.s===5,r=j?'N':sp?'Z':String(c.r);
  return`<${tag} class="pc${j?' jj':sp?' ss':' s'+c.s}${cls}" ${attrs}><span class="r">${r}</span>${j||sp?(j?NARR:ZAUB):`<span class="i">${SU[c.s]}</span><span class="s">${SU[c.s]}</span>`}</${tag}>`;
}
const name=c=>`${SN[c.s]}-${RN[c.r]}`;
function deck(){const d=[];for(let s=0;s<4;s++)for(let r=0;r<8;r++)d.push({s,r});return d}
function shuffle(a){const u=new Uint32Array(a.length);crypto.getRandomValues(u);for(let i=a.length-1;i>0;i--){const j=u[i]%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
const CSS=`.kc{width:58px;height:86px;border-radius:8px;background:#fffdf7;color:#1a1a1a;border:1px solid #0003;position:relative;display:block;padding:0;box-shadow:0 2px 0 #0003;flex:none}
.kc .kr{position:absolute;left:5px;top:4px;font:800 23px/1 system-ui,sans-serif;letter-spacing:-1px;color:var(--kf)}
.kc.f0{--kf:#6b3f12}.kc.f1{--kf:#12691f}.kc.f2{--kf:#c4121d}.kc.f3{--kf:#8a5600}
.kc::before{content:"";position:absolute;inset:2px;border:1.5px solid var(--kf,transparent);border-radius:6px;opacity:.55;pointer-events:none}
.kc .ki{position:absolute;left:4px;top:28px;width:20px;height:20px}
.kc .ks{position:absolute;right:4px;bottom:5px;width:37px;height:37px}
.kc.sm{width:42px;height:62px}.kc.sm .kr{font-size:16px}.kc.sm .ki{top:19px;width:14px;height:14px}.kc.sm .ks{width:24px;height:24px;right:3px;bottom:3px}.kc.sm::before{inset:1px;border-width:1px}
button.kc{cursor:pointer}button.kc:disabled{cursor:default;opacity:.45;filter:grayscale(.5)}
button.kc.can{transform:translateY(-6px)}button.kc.sel{transform:translateY(-12px);box-shadow:0 0 0 3px #f5b700}
.pc{width:58px;height:84px;border-radius:8px;background:#fff;color:#111;border:1px solid #0003;display:block;padding:0;font-weight:800;line-height:1;box-shadow:0 2px 0 #0003;position:relative;flex:none;font-family:system-ui,sans-serif}
.pc .r{position:absolute;left:4px;top:3px;font-size:24px;letter-spacing:-1px}
.pc .i{position:absolute;left:5px;top:28px;font-size:19px}
.pc .s{position:absolute;right:5px;bottom:4px;font-size:32px}
.pc.s0{color:#12691f}.pc.s1{color:#111}.pc.s2{color:#c4121d}.pc.s3{color:#1356b8}   /* 4 Farben: ♣ grün, ♠ schwarz, ♥ rot, ♦ blau */
.pc.jj,.pc.ss{background:#fdf8ec;color:#1b2330;border:0;box-shadow:inset 0 0 0 3px var(--rand),0 2px 0 #0003}.pc.jj{--rand:#1e5f9e}.pc.ss{--rand:#d08c00}
.pc .fig{position:absolute;left:3px;bottom:3px;width:calc(100% - 6px);height:74%}.pc.jj .r,.pc.ss .r{color:var(--rand)}
button.pc{cursor:pointer}`;
const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
/* „Neu gemischt“ (Josef 28.12.: Kartenwirbel), für jedes Spiel, dessen Stapel mittendrin neu gemischt wird: Karten.wirbel(Tischmitte) */
function wirbel(ueber){
  if(!ueber)return;document.getElementById('kt-wirbel')?.remove();
  if(!document.getElementById('kt-wirbel-css')){const s=document.createElement('style');s.id='kt-wirbel-css';s.textContent=`
#kt-wirbel{position:fixed;width:0;height:0;z-index:70;pointer-events:none}
#kt-wirbel i{position:absolute;left:-29px;top:-43px;width:58px;height:86px;border-radius:8px;border:3px solid #fff;box-sizing:border-box;background:repeating-linear-gradient(45deg,#1d4f8f 0 6px,#2c66ad 6px 12px);box-shadow:0 2px 5px #0006;animation:kt-wirbel 2s ease-in-out both}
#kt-wirbel b{position:absolute;top:58px;left:0;transform:translateX(-50%);background:#ffc400;color:#3a2b00;border-radius:20px;padding:6px 16px;font:800 19px/1.2 system-ui,sans-serif;white-space:nowrap;animation:kt-marke 2.6s both}
@keyframes kt-wirbel{0%{transform:none;opacity:0}8%{opacity:1}30%,35%{transform:rotate(var(--w)) translateY(-66px) scale(.75)}65%{transform:rotate(calc(var(--w) + 360deg)) translateY(-66px) scale(.75)}92%{opacity:1}100%{transform:rotate(360deg);opacity:0}}
@keyframes kt-marke{0%,30%{opacity:0}45%,88%{opacity:1}100%{opacity:0}}`;document.head.appendChild(s)}
  const r=ueber.getBoundingClientRect(),d=document.createElement('div');d.id='kt-wirbel';d.setAttribute('role','status');
  d.style.left=r.left+r.width/2+'px';d.style.top=r.top+r.height/2+'px';
  d.innerHTML=[0,1,2,3,4,5,6,7].map(i=>`<i style="--w:${i*45}deg"></i>`).join('')+'<b>Neu gemischt</b>';
  document.body.appendChild(d);setTimeout(()=>d.remove(),2700);
}
window.Karten={SN,RL,RN,svg,card,stich,SU,name,deck,shuffle,wirbel};
})();
