// Welt Japan – Kartenblatt: Welle (blau), Bambus (grün), Sakura (rot), Fächer (gold). Muss vor karten.js geladen werden.
(()=>{
if(!window.Themen||Themen.id!=='japan')return;
const W=window.Welt=window.Welt||{};
const SN=['Welle','Bambus','Sakura','Fächer'],FARBE=['#12509c','#1c7a35','#cc1f45','#a86a00'];
const blatt=a=>`<path transform="rotate(${a} 12 13)" d="M12 11.5C8.6 9 7.8 4.6 9.6 2.2L12 4l2.4-1.8c1.8 2.4 1 6.800-2.400 9.300z" fill="#e8385c" stroke="#8a0f2c" stroke-width=".9" stroke-linejoin="round"/>`;
const ICON=[
  // Welle
  '<circle cx="12" cy="12" r="10.500" fill="#1565c0" stroke="#0a3466" stroke-width="1.200"/><path d="M2.500 15.500c2.500-7 8-10.500 13-9 3 1 4 4 2 5.500-1.500 1.100-3.500.300-3.200-1.200-3.300.5-4.300 4.200-1.800 6 2 1.500 6 1.500 9-.8" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/>',
  // Bambus
  '<g fill="#3fa64a" stroke="#0f4d1c" stroke-width="1"><rect x="8" y="1.500" width="5.500" height="6.500" rx="1.500"/><rect x="8" y="8.700" width="5.500" height="6.500" rx="1.500"/><rect x="8" y="15.900" width="5.500" height="6.600" rx="1.500"/><path d="M13.500 8c2-4 5-5 8.500-4.500-1.500 3-4.500 5-8.500 4.500zM8 15.200c-2-3.500-4.500-4.500-7-4 1.200 2.800 3.800 4.500 7 4z"/></g>',
  // Sakura
  blatt(0)+blatt(72)+blatt(144)+blatt(216)+blatt(288)+'<circle cx="12" cy="13" r="2.600" fill="#ffd54a" stroke="#8a0f2c" stroke-width=".8"/>',
  // Fächer
  '<path d="M12 20.500L1.500 9.500C4 5 8 3 12 3s8 2 10.500 6.500z" fill="#ffbf1f" stroke="#6e4500" stroke-width="1.300" stroke-linejoin="round"/><path d="M12 20.500V3.500M12 20.500L6 5M12 20.500L18 5M12 20.500L2.500 8.500M12 20.500l9.500-12" stroke="#6e4500" stroke-width=".8"/><circle cx="12" cy="20.500" r="2" fill="#c4121d"/>'
];
W.karten={SN,ICON};
const st=document.createElement('style');   // feste Kartenfarbe je Zeichen + japanische Rückseite (Wellen auf Indigo)
st.textContent=FARBE.map((f,i)=>`html[data-thema] .kc.f${i}{--kf:${f}}html[data-thema] .pc.s${i}{color:${f}}`).join('')+
  `.pc .i svg{width:19px;height:19px;display:block}.pc .s svg{width:32px;height:32px;display:block}
html[data-thema] .kc.rueck,html[data-thema] .kt-mfan i{background:radial-gradient(circle at 50% 100%,#1d3461 0 3px,#f3ead8 3px 4px,#1d3461 4px 7px,#f3ead8 7px 8px,#1d3461 8px) 0 0/14px 9px;border-color:#f2b63c}
html[data-thema] .kc.rueck::after{content:"⛩️"}`;
document.addEventListener('DOMContentLoaded',()=>document.head.appendChild(st));
/* Die Zeichen heißen überall so wie auf den Karten (Regeln, Ansagen, Tipps) */
const ALT={Eichel:0,Gras:1,Herz:2,Schellen:3,Kreuz:0,Pik:1,Karo:3},RE=/Eichel|Gras(?![a-zäöü])|Herz(?!en)|Schellen|Kreuz(?!ung)|Pik(?![a-zäöü])|Karo/g;
const um=n=>{if(n.nodeType===3){const v=n.nodeValue.replace(RE,m=>SN[ALT[m]]);if(v!==n.nodeValue)n.nodeValue=v}
  else if(n.nodeType===1&&n.tagName!=='SCRIPT'&&n.tagName!=='STYLE'){const a=n.getAttribute('aria-label');if(a){const v=a.replace(RE,m=>SN[ALT[m]]);if(v!==a)n.setAttribute('aria-label',v)}n.childNodes.forEach(um)}};
document.addEventListener('DOMContentLoaded',()=>{um(document.body);
  new MutationObserver(l=>l.forEach(m=>{if(m.type==='characterData')um(m.target);else m.addedNodes.forEach(um)})).observe(document.body,{childList:true,subtree:true,characterData:true})});
})();
