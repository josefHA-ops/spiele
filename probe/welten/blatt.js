// Welten – gemeinsames Kartenblatt für alle Themen: feste Farbe je Zeichen, Kartenrücken, Namen der Zeichen überall im Text.
// Braucht vorher Welt.karten (japan/karten.js oder zeichen.js); muss vor karten.js geladen werden.
(()=>{
const K=window.Welt&&Welt.karten;if(!K)return;
const {SN}=K,FARBE=['#12509c','#1c7a35','#cc1f45','#8a5a00'];
const st=document.createElement('style');
st.textContent=FARBE.map((f,i)=>`html[data-thema] .kc.f${i}{--kf:${f}}html[data-thema] .pc.s${i}{color:${f}}`).join('')+
  '.pc .i svg{width:19px;height:19px;display:block}.pc .s svg{width:32px;height:32px;display:block}'+(K.rueck||'')+(K.zeichen?`html[data-thema] .kc.rueck::after{content:"${K.zeichen}"}`:'');
document.addEventListener('DOMContentLoaded',()=>document.head.appendChild(st));
const ALT={Eichel:0,Gras:1,Herz:2,Schellen:3,Kreuz:0,Pik:1,Karo:3},RE=/Eichel|Gras(?![a-zäöü])|Herz(?!en)|Schellen|Kreuz(?!ung)|Pik(?![a-zäöü])|Karo/g;
const neu=s=>s.replace(RE,m=>SN[ALT[m]]);
const um=n=>{if(n.nodeType===3){const v=neu(n.nodeValue);if(v!==n.nodeValue)n.nodeValue=v}
  else if(n.nodeType===1&&n.tagName!=='SCRIPT'&&n.tagName!=='STYLE'){const a=n.getAttribute('aria-label');if(a&&neu(a)!==a)n.setAttribute('aria-label',neu(a));n.childNodes.forEach(um)}};
document.addEventListener('DOMContentLoaded',()=>{um(document.body);
  new MutationObserver(l=>l.forEach(m=>{if(m.type==='characterData')um(m.target);else m.addedNodes.forEach(um)})).observe(document.body,{childList:true,subtree:true,characterData:true})});
})();
