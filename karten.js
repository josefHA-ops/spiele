/* KARTEN-GRAFIK – die EINZIGE Stelle für das Aussehen aller Spielkarten (Plan Spiele-Optimierung I2).
   Eigenes Karten-Design später: nur card() / stich() und das CSS unten austauschen.
   Bayerisches Blatt (32 Karten) für Watten, Kritisch Watten und Neunerln; dazu stich() für das Stiche-Blatt.
   Karte = {s: Farbe 0-3, r: Wert 0-7}
   Farben: 0 Eichel, 1 Gras, 2 Herz, 3 Schellen
   Werte:  0=7, 1=8, 2=9, 3=10, 4=Unter, 5=Ober, 6=König, 7=Ass (Sau) */
(()=>{
const SN=['Eichel','Gras','Herz','Schellen'];
const RL=['7','8','9','10','U','O','K','A'],RN=['Siebener','Achter','Neuner','Zehner','Unter','Ober','König','Sau'];
const ICON=[
  // Eichel: Hut + Frucht
  '<ellipse cx="12" cy="14.5" rx="5.2" ry="6.5" fill="#b9802f"/><path d="M5.5 10.5c0-3.6 3-5.5 6.5-5.5s6.5 1.9 6.5 5.5z" fill="#5c3613"/><path d="M12 5V2.5" stroke="#5c3613" stroke-width="1.6" stroke-linecap="round"/>',
  // Gras: Blatt
  '<path d="M12 2.5C6 7 5 13.5 12 21.5 19 13.5 18 7 12 2.5z" fill="#2f8f3a"/><path d="M12 5v16M12 10l-3-2.5M12 10l3-2.5M12 14.5l-3.5-2.5M12 14.5l3.5-2.5" stroke="#d8f0d0" stroke-width="1" stroke-linecap="round"/>',
  // Herz
  '<path d="M12 21C5 15.5 2.5 12.2 2.5 8.6 2.5 5.7 4.8 3.5 7.5 3.5c2 0 3.5 1.1 4.5 2.7 1-1.6 2.5-2.7 4.5-2.7 2.7 0 5 2.2 5 5.1 0 3.6-2.5 6.9-9.5 12.4z" fill="#d42a2a"/>',
  // Schellen: Glocke
  '<circle cx="12" cy="12.5" r="8" fill="#e3a21a"/><path d="M4.4 10.5h15.2" stroke="#8a5a05" stroke-width="1.8"/><circle cx="12" cy="15.5" r="1.7" fill="#5a3a02"/><path d="M12 15.5v4" stroke="#5a3a02" stroke-width="1.2"/>'
];
const svg=(s,cls='')=>`<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[s]}</svg>`;
/* Ecke links oben: Wert groß + Farbe – bleibt auch im engen Fächer sichtbar; rechts unten die Farbe groß */
function card(c,tag='div',attrs='',cls=''){
  return`<${tag} class="kc${cls}" ${attrs}><span class="kr">${RL[c.r]}</span>${svg(c.s,'ki')}${svg(c.s,'ks')}</${tag}>`;
}
/* Stiche-Blatt: Farben 0–3 = ♣♠♥♦ mit Wert 1–13, Farbe 4 = Narr (N, niedrigste), 5 = Zauberer (Z, höchste) */
const SU=['♣','♠','♥','♦'];
function stich(c,tag='div',attrs='',cls=''){
  const j=c.s===4,sp=c.s===5,r=j?'N':sp?'Z':String(c.r);
  return`<${tag} class="pc${j?' jj':sp?' ss':c.s>=2?' red':''}${cls}" ${attrs}><span class="r">${r}</span>${j||sp?'':`<span class="i">${SU[c.s]}</span>`}<span class="s">${j?'Narr':sp?'Zauberer':SU[c.s]}</span></${tag}>`;
}
const name=c=>`${SN[c.s]}-${RN[c.r]}`;
function deck(){const d=[];for(let s=0;s<4;s++)for(let r=0;r<8;r++)d.push({s,r});return d}
function shuffle(a){const u=new Uint32Array(a.length);crypto.getRandomValues(u);for(let i=a.length-1;i>0;i--){const j=u[i]%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
const CSS=`.kc{width:58px;height:86px;border-radius:8px;background:#fffdf7;color:#1a1a1a;border:1px solid #0003;position:relative;display:block;padding:0;box-shadow:0 2px 0 #0003;flex:none}
.kc .kr{position:absolute;left:4px;top:3px;font:800 23px/1 system-ui,sans-serif;letter-spacing:-1px}
.kc .ki{position:absolute;left:3px;top:27px;width:20px;height:20px}
.kc .ks{position:absolute;right:4px;bottom:5px;width:34px;height:34px}
.kc.sm{width:42px;height:62px}.kc.sm .kr{font-size:16px}.kc.sm .ki{top:19px;width:14px;height:14px}.kc.sm .ks{width:22px;height:22px;right:3px;bottom:3px}
button.kc{cursor:pointer}button.kc:disabled{cursor:default;opacity:.45;filter:grayscale(.5)}
button.kc.can{transform:translateY(-6px)}button.kc.sel{transform:translateY(-12px);box-shadow:0 0 0 3px #f5b700}
.pc{width:58px;height:84px;border-radius:8px;background:#fff;color:#111;border:1px solid #0003;display:block;padding:0;font-weight:800;line-height:1;box-shadow:0 2px 0 #0003;position:relative;flex:none;font-family:system-ui,sans-serif}
.pc .r{position:absolute;left:4px;top:3px;font-size:24px;letter-spacing:-1px}
.pc .i{position:absolute;left:5px;top:28px;font-size:19px}
.pc .s{position:absolute;right:5px;bottom:4px;font-size:32px}
.pc.red{color:#d42a2a}
.pc.jj{background:#2f6fb0;color:#fff;border-color:#fff8}.pc.ss{background:#f0b429;color:#2a1a00;border-color:#fff8}
.pc.jj .s,.pc.ss .s{font-size:11px;font-weight:700;right:auto;left:3px;bottom:6px;letter-spacing:-.3px}
button.pc{cursor:pointer}`;
const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
window.Karten={SN,RL,RN,svg,card,stich,SU,name,deck,shuffle};
})();
