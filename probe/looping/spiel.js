/* Looping-Flitzer: Auswahl, Start mit Bestenliste und Geist, Fahrt mit 5 Leben, Sterne. Erste Fassung für die Testversion. */
(()=>{
const $=s=>document.querySelector(s),cv=$('#feld'),cx=cv.getContext('2d');
const ls={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const alleOffen=!!window.Testversion;   // Testversion: alle Strecken offen (ihr Speicher wird beim Beenden geleert)
const W=0,welt=Strecken.welten[W],kennung=i=>welt.id+'b-'+(i+1);   // b = Strecken mit Stampfern: neue Bestenliste, alte Geister passen nicht mehr
let nr=0,z=null,s=null,laeuft=false,raf=0,alt=0,rest=0,spur=[],geister=[],kam=null,schritte=0,neigung=0,seite=1,los=false,ansage=['',0],endeT=0;
const taste={gas:false,bremse:false,vor:false,zurueck:false};
const stand=()=>ls.get('looping:welt:'+welt.id)||{};
const sek=t=>t.toFixed(1).replace('.',',')+' s';
const sterne=n=>'★'.repeat(n)+'<i>'+'★'.repeat(3-n)+'</i>';
const zahlSterne=(e,i)=>e?[true,e.zeit<=welt.strecken[i].zeit,e.sauber].filter(Boolean).length:0;
const text=t=>String(t).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const zeige=id=>{for(const m of ['wahl','start','fahrt'])$('#'+m).hidden=m!==id};
const halt=()=>{laeuft=false;cancelAnimationFrame(raf);clearTimeout(endeT)};

function auswahl(){
  halt();const st=stand();zeige('wahl');$('#ende').hidden=true;
  $('#welt').textContent='🌴 '+welt.name;
  $('#liste').innerHTML=welt.strecken.map((x,i)=>{const offen=alleOffen||!i||st[i-1];
    return`<button data-n="${i}" ${offen?'':'disabled'}><b>${offen?i+1:'🔒'}</b><em>${x.name}</em><span class="gross klein">${sterne(zahlSterne(st[i],i))}</span></button>`}).join('');
  $('#summe').textContent=`★ ${Object.entries(st).reduce((a,[i,e])=>a+zahlSterne(e,+i),0)} von ${welt.strecken.length*3}`;
}
/* Vor dem Start: Bestzeiten dieser Strecke. Geister (Josef 1.1.2027): immer der Erste und der direkt vor mir.
   Bin ich Erster, fahre ich gegen mich selbst; ohne eigene Zeit ist „vor mir“ der Letzte. */
let zeiten=[];
function gegner(){
  if(!zeiten.length)return[];
  const ich=zeiten.findIndex(x=>x.ich),vor=ich<0?zeiten.length-1:ich-1;
  return vor>0?[zeiten[0],zeiten[vor]]:[zeiten[0]];
}
function dazu(eintrag){   // eigene Zeit in die Liste, nur wenn sie besser ist
  const alt=zeiten.find(x=>x.ich);if(alt&&alt.zeit<=eintrag.zeit)return;
  zeiten=[...zeiten.filter(x=>!x.ich),eintrag].sort((a,b)=>a.zeit-b.zeit);
}
function vorStart(i){
  halt();nr=i;zeige('start');zeiten=[];
  $('#s-name').textContent=`${i+1}. ${welt.strecken[i].name}`;
  $('#s-info').innerHTML=`Stern für die Zeit: unter <b>${welt.strecken[i].zeit} s</b><br>${Physik.LEBEN} Leben · 3 Fahnen zum Wiedereinstieg<br>📱 Handy quer · neigen zum Lehnen`;
  const eigen=ls.get('looping:geist:'+kennung(i));if(eigen)dazu({ich:true,name:'Ich',zeit:eigen.zeit,spur:eigen.spur});
  liste();
  if(window.LfNetz)LfNetz.liste(kennung(i)).then(r=>{
    if(nr!==i||$('#start').hidden||!r.length)return;
    zeiten=r;if(eigen)dazu({ich:true,name:'Ich',zeit:eigen.zeit,spur:eigen.spur});liste();
  }).catch(e=>console.warn('Bestzeiten',e));
}
function liste(){
  const g=gegner();
  $('#s-liste').innerHTML=zeiten.length?zeiten.map((x,i)=>i<3||x.ich||g.includes(x)
    ?`<div class="${x.ich?'an':''}"><span>${i+1}. ${text(x.ich?'Ich':x.name)}${g.includes(x)?' 👻':''}</span><span>${sek(x.zeit)}</span></div>`:'').join('')
    :'<p>Noch keine Zeit auf dieser Strecke.</p>';
}
function starte(i){
  halt();nr=i;s=Strecken.bau(W,i);z=Physik.neu(s);spur=[];schritte=0;kam=null;ansage=['',0];
  geister=gegner().map(x=>({name:x.ich?'Ich':x.name,spur:typeof x.spur==='string'?JSON.parse(x.spur):x.spur}));
  zeige('fahrt');$('#ende').hidden=true;los=false;
  for(const k in taste)taste[k]=false;
  groesse();weiter();
}
function weiter(){laeuft=true;$('#pause').hidden=true;alt=performance.now();rest=0;cancelAnimationFrame(raf);raf=requestAnimationFrame(bild)}
function pause(){if(!laeuft||z.ziel)return;laeuft=false;cancelAnimationFrame(raf);for(const k in taste)taste[k]=false;$('#pause').hidden=false}
function groesse(){   // offsetWidth statt getBoundingClientRect: das Bild ist ggf. gedreht
  const f=$('#fahrt');f.classList.toggle('dreh',innerWidth<innerHeight);f.classList.toggle('andersrum',seite<0);
  const d=devicePixelRatio||1;cv.width=cv.offsetWidth*d;cv.height=cv.offsetHeight*d;if(z&&!laeuft)male()}
/* Lehnen nur durch Drehen des Handys wie ein Lenkrad (Josef 1.1.2027); Pfeiltasten bleiben für den Laptop.
   Links herum = Vorderrad hoch. 3° Spiel in der Mitte, dann gleichmäßig bis voll bei 45°. */
/* Lagesensor (deviceorientation): meldet auf Android und iPhone dasselbe. Der Beschleunigungssensor tut das nicht, und woran
   man ein iPhone erkennen wollte (requestPermission), hat inzwischen auch Chrome: das Bild stand dann auf dem Kopf (Josef 1.1.2027). */
const D=window.DeviceOrientationEvent,fragt=!!D&&typeof D.requestPermission==='function',RAD=Math.PI/180;
addEventListener('deviceorientation',e=>{
  if(e.beta==null||e.gamma==null)return;
  const x=-Math.cos(e.beta*RAD)*Math.sin(e.gamma*RAD),y=Math.sin(e.beta*RAD);   // Richtung „oben“ im Gerät
  if(x*x+y*y<.1)return;   // liegt flach
  if(Math.abs(x)>.5&&Math.sign(x)!==seite){seite=Math.sign(x);if(!$('#fahrt').hidden)groesse()}
  const w=Math.atan2(-seite*y,seite*x)/RAD;
  neigung=Math.abs(w)>80?0:neigung*.6+w*.4;   // über 80°: Handy wird hochkant gehalten
});
const lehn=()=>(taste.zurueck?1:0)-(taste.vor?1:0)||Math.sign(neigung)*Math.max(0,Math.min(1,(Math.abs(neigung)-3)/42));
const MELD={sturz:'Autsch! 💥',aus:'Keine Leben mehr 💔',punkt:'Zwischengespeichert 🚩'};
const bonus=n=>(n*1.5).toFixed(1).replace('.',',').replace(',0','')+' s';   // jeder Salto zieht 1,5 s ab
function bild(t){
  if(!laeuft)return;los=los||taste.gas;rest=los?rest+Math.min(.1,(t-alt)/1000):0;alt=t;
  while(rest>=Physik.H&&!z.ziel){
    const davor=z.saltos;Physik.schritt(z,{gas:taste.gas,bremse:taste.bremse,lehn:lehn()});rest-=Physik.H;
    if(z.meld){const n=z.saltos-davor;ansage=[n?`${n>1?n+'-fach-':''}Salto! −${bonus(n)} 🤸`:MELD[z.meld],schritte+200]}
    if(++schritte%8===0){const m=Physik.mitte(z);spur.push([m.x,m.y,m.w*100].map(Math.round))}
  }
  male();
  if(z.ziel)return fertig();
  if(z.aus&&z.sturz>1.1)return verloren();
  raf=requestAnimationFrame(bild);
}
/* Geist an einer beliebigen Stelle seiner Spur (x, y, Winkel); nach einem Sturz springt er wirklich, dann nicht gleiten */
function zwischen(spur,stelle){
  if(!spur.length)return null;
  const i=Math.max(0,Math.min(spur.length-1,Math.floor(stelle))),a=spur[i],b=spur[i+1]||a;
  const t=Math.hypot(b[0]-a[0],b[1]-a[1])>250?0:Math.max(0,Math.min(1,stelle-i)),wa=a[2]/100,dw=b[2]/100-wa;
  return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,wa+Math.atan2(Math.sin(dw),Math.cos(dw))*t];
}
function male(){
  const d=devicePixelRatio||1,b=cv.width/d,h=cv.height/d;cx.setTransform(d,0,0,d,0,0);
  const m=Physik.mitte(z),f=Math.min(1,Math.max(.55,Math.min(b/560,h/400))),ziel={x:m.x-b/f*.28,y:m.y-h/f*.56};
  if(!kam)kam=ziel;kam.x=ziel.x;kam.y+=(ziel.y-kam.y)*.08;
  LfBild.himmel(cx,b,h,kam.x,z.t);
  cx.save();cx.scale(f,f);cx.translate(-kam.x,-kam.y);
  LfBild.welt(cx,s,z,kam.x-100,kam.x+b/f+100);
  const stelle=schritte/8-1+(laeuft&&los?rest/Physik.H/8:0);   // zwischen zwei Aufzeichnungen gleiten, sonst ruckt der Geist
  for(const geist of geister){
    const g=zwischen(geist.spur,stelle);if(!g)continue;
    const w=g[2],dx=Math.cos(w)*22,dy=Math.sin(w)*22;LfBild.rad(cx,{hx:g[0]-dx,hy:g[1]-dy,vx:g[0]+dx,vy:g[1]+dy},.4);
    cx.font='700 15px Atkinson Hyperlegible Next,system-ui,sans-serif';cx.textAlign='center';cx.fillStyle='#fff';cx.fillText(geist.name,g[0],g[1]-52);
  }
  LfBild.rad(cx,{hx:z.h.x,hy:z.h.y,vx:z.v.x,vy:z.v.y},z.sturz?.6:1);
  cx.restore();
  $('#zeit').textContent=sek(z.t);$('#salti').textContent=`🤸 ${z.saltos}`+(z.saltos?` · −${bonus(z.saltos)}`:'');$('#leben').textContent='♥'.repeat(z.leben)+'♡'.repeat(Physik.LEBEN-z.leben);
  const anteil=Math.max(0,Math.min(1,m.x/s.ziel));cx.fillStyle='#00000055';cx.fillRect(12,10,b-24,8);cx.fillStyle='#ffd54a';cx.fillRect(12,10,(b-24)*anteil,8);
  for(const p of s.punkte.slice(1)){cx.fillStyle='#fff';cx.fillRect(12+(b-24)*p.x/s.ziel-1,8,3,12)}
  if(!los)ansage=['📱 Quer halten – Gas geben zum Start',1];
  if(schritte<ansage[1]){cx.font='700 22px Atkinson Hyperlegible Next,system-ui,sans-serif';cx.textAlign='center';cx.lineWidth=5;cx.strokeStyle='#000a';cx.lineJoin='round';
    cx.strokeText(ansage[0],b/2,h*.24);cx.fillStyle='#fff';cx.fillText(ansage[0],b/2,h*.24)}
}
function ende(html,weiterGeht){
  laeuft=false;$('#erg').innerHTML=html;$('#naechste').hidden=!weiterGeht;endeT=setTimeout(()=>{$('#ende').hidden=false},500);
}
const verloren=()=>ende(`<p class="gross">💔</p><p><b>Keine Leben mehr</b></p><p>Du warst bei ${Math.round(Physik.mitte(z).x/s.ziel*100)} %</p>`,false);
function fertig(){
  const st=stand(),i=nr,zeit=Math.round(z.t*10)/10,sauber=!z.stuerze,a=st[i],eigen=ls.get('looping:geist:'+kennung(i));
  const neuBest=!a||zeit<a.zeit;
  st[i]={zeit:a?Math.min(a.zeit,zeit):zeit,sauber:!!(a&&a.sauber)||sauber};ls.set('looping:welt:'+welt.id,st);
  if(!eigen||zeit<eigen.zeit)ls.set('looping:geist:'+kennung(i),{zeit,spur});
  dazu({ich:true,name:'Ich',zeit,spur});
  if(window.LfNetz)LfNetz.melde(kennung(i),z.t,spur).catch(e=>console.warn('Bestzeit melden',e));
  const grenze=welt.strecken[i].zeit,haken=ok=>ok?'✅':'❌',durch=welt.strecken.every((x,n)=>st[n]);
  ende(`<p class="gross">${sterne(zahlSterne({zeit,sauber},i))}</p><p><b>${sek(zeit)}</b>${a&&neuBest?' · neue Bestzeit!':a?` · Bestzeit ${sek(a.zeit)}`:''}</p>
    <ul><li>✅ Im Ziel</li><li>${haken(zeit<=grenze)} Unter ${grenze} s</li><li>${haken(sauber)} Ohne Sturz</li>${z.saltos?`<li>🤸 ${z.saltos} ${z.saltos>1?'Saltos':'Salto'}: −${bonus(z.saltos)}</li>`:''}</ul>${durch&&i===4?'<p>🌴 Dschungel geschafft!</p>':''}`,i+1<welt.strecken.length);
}

$('#liste').addEventListener('click',e=>{const b=e.target.closest('button');if(b)vorStart(+b.dataset.n)});
async function losfahren(){   // iPhone fragt beim ersten Antippen um Erlaubnis für den Bewegungssensor
  if(fragt&&!await D.requestPermission().then(r=>r==='granted').catch(()=>false)){$('#s-info').innerHTML='Bitte <b>Bewegung erlauben</b>, sonst kann man nicht lehnen.';return}
  starte(nr);
}
$('#los').onclick=losfahren;$('#zurueck').onclick=auswahl;
$('#halt').onclick=pause;$('#p-weiter').onclick=weiter;$('#p-neu').onclick=()=>starte(nr);$('#p-raus').onclick=auswahl;
$('#nochmal').onclick=()=>starte(nr);$('#naechste').onclick=()=>vorStart(nr+1);$('#zurliste').onclick=auswahl;$('#neustart').onclick=()=>starte(nr);
for(const b of document.querySelectorAll('[data-k]')){
  const k=b.dataset.k,an=v=>e=>{e.preventDefault();taste[k]=v;b.classList.toggle('an',v)};
  b.addEventListener('pointerdown',an(true));for(const ev of ['pointerup','pointercancel','lostpointercapture','pointerleave'])b.addEventListener(ev,an(false));
  b.addEventListener('contextmenu',e=>e.preventDefault());
}
const PFEIL={ArrowUp:'gas',ArrowDown:'bremse',ArrowLeft:'zurueck',ArrowRight:'vor'};
for(const [ev,v] of [['keydown',true],['keyup',false]])addEventListener(ev,e=>{if(PFEIL[e.key]){e.preventDefault();taste[PFEIL[e.key]]=v}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
addEventListener('resize',()=>{if(!$('#fahrt').hidden)groesse()});
auswahl();
window.Looping={zwischen,starte,vorStart,stand,lehn,get z(){return z},get s(){return s},get geister(){return geister.map(g=>g.name)},taste};
})();
