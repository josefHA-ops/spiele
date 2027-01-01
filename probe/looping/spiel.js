/* Looping-Flitzer: Auswahl, Fahrt, Steuerung, Sterne und der eigene Geist. Erste Fassung für die Testversion (ohne Bestenliste). */
(()=>{
const $=s=>document.querySelector(s),cv=$('#feld'),cx=cv.getContext('2d');if(window.Themen)Themen.canvas(cx);
const ls={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const alleOffen=!!window.Testversion;   // Testversion: alle Strecken offen (ihr Speicher wird beim Beenden geleert)
let nr=0,z=null,s=null,laeuft=false,raf=0,alt=0,rest=0,spur=[],geist=null,kam=null,schritte=0,neigung=0;
const taste={gas:false,bremse:false,vor:false,zurueck:false};
let opt=ls.get('looping:opt')||{neigen:false,geist:true};
const stand=()=>ls.get('looping:stand')||{};
const sek=t=>t.toFixed(1).replace('.',',')+' s';
const sterne=n=>'★'.repeat(n)+'<i>'+'★'.repeat(3-n)+'</i>';
const zahlSterne=(e,i)=>e?[true,e.zeit<=Strecken.info(i).zeit,e.sauber].filter(Boolean).length:0;

function auswahl(){
  laeuft=false;cancelAnimationFrame(raf);const st=stand();
  $('#fahrt').hidden=true;$('#ende').hidden=true;$('#wahl').hidden=false;
  $('#liste').innerHTML=[...Array(Strecken.zahl).keys()].map(i=>{const offen=alleOffen||!i||st[i-1];
    return`<button data-n="${i}" ${offen?'':'disabled'}><b>${offen?i+1:'🔒'}</b><span>${sterne(zahlSterne(st[i],i))}</span></button>`}).join('');
  $('#summe').textContent=`★ ${Object.entries(st).reduce((a,[i,e])=>a+zahlSterne(e,+i),0)} von ${Strecken.zahl*3}`;
  $('#o-neigen').textContent=opt.neigen?'📱 Neigen':'👆 Tasten';$('#o-geist').textContent=opt.geist?'👻 Geist: an':'👻 Geist: aus';
}
function starte(i){
  nr=i;s=Strecken.bau(i);z=Physik.neu(s);spur=[];schritte=0;kam=null;geist=opt.geist?ls.get('looping:geist:'+i):null;
  $('#wahl').hidden=true;$('#ende').hidden=true;$('#fahrt').hidden=false;
  $('#name').textContent=`${i+1}. ${Strecken.info(i).name}`;document.body.classList.toggle('neigen',opt.neigen);
  for(const k in taste)taste[k]=false;
  groesse();weiter();
}
function weiter(){laeuft=true;$('#pause').hidden=true;alt=performance.now();rest=0;cancelAnimationFrame(raf);raf=requestAnimationFrame(bild)}
function pause(){if(!laeuft||z.ziel)return;laeuft=false;cancelAnimationFrame(raf);for(const k in taste)taste[k]=false;$('#pause').hidden=false}
function groesse(){const d=devicePixelRatio||1,r=cv.getBoundingClientRect();cv.width=r.width*d;cv.height=r.height*d;if(z&&!laeuft)male()}
const lehn=()=>opt.neigen&&Math.abs(neigung)>8?-Math.sign(neigung):(taste.zurueck?1:0)-(taste.vor?1:0);
function bild(t){
  if(!laeuft)return;rest+=Math.min(.1,(t-alt)/1000);alt=t;
  while(rest>=Physik.H&&!z.ziel){
    Physik.schritt(z,{gas:taste.gas,bremse:taste.bremse,lehn:lehn()});rest-=Physik.H;
    if(++schritte%4===0)spur.push([z.h.x,z.h.y,z.v.x,z.v.y].map(Math.round));
  }
  male();
  if(z.ziel)return fertig();
  raf=requestAnimationFrame(bild);
}
function male(){
  const d=devicePixelRatio||1,b=cv.width/d,h=cv.height/d;cx.setTransform(d,0,0,d,0,0);
  const m=Physik.mitte(z),f=Math.min(1,Math.max(.55,b/520)),ziel={x:m.x-b/f*.3,y:m.y-h/f*.58};
  if(!kam)kam=ziel;kam.x=ziel.x;kam.y+=(ziel.y-kam.y)*.08;
  LfBild.himmel(cx,b,h,kam.x);
  cx.save();cx.scale(f,f);cx.translate(-kam.x,-kam.y);
  LfBild.welt(cx,s,z,kam.x-100,kam.x+b/f+100);
  const g=geist&&geist[Math.min(geist.length-1,schritte>>2)];
  if(g)LfBild.rad(cx,{hx:g[0],hy:g[1],vx:g[2],vy:g[3]},.35);
  LfBild.rad(cx,{hx:z.h.x,hy:z.h.y,vx:z.v.x,vy:z.v.y},z.sturz?.6:1);
  cx.restore();
  $('#zeit').textContent=sek(z.t);
  cx.font='700 22px Atkinson Hyperlegible Next,system-ui,sans-serif';cx.textAlign='center';cx.fillStyle='#14243c';
  if(z.sturz)cx.fillText('Autsch! 💥',b/2,h*.28);
  const anteil=Math.max(0,Math.min(1,m.x/s.ziel));cx.fillStyle='#00000033';cx.fillRect(12,10,b-24,6);cx.fillStyle='#ffd54a';cx.fillRect(12,10,(b-24)*anteil,6);
}
function fertig(){
  laeuft=false;const st=stand(),i=nr,jetzt={zeit:z.t,sauber:!z.stuerze},a=st[i];
  const neuBest=!a||z.t<a.zeit;
  st[i]={zeit:a?Math.min(a.zeit,z.t):z.t,sauber:!!(a&&a.sauber)||jetzt.sauber};ls.set('looping:stand',st);
  if(neuBest)ls.set('looping:geist:'+i,spur);
  const n=zahlSterne(jetzt,i),grenze=Strecken.info(i).zeit,haken=ok=>ok?'✅':'❌';
  $('#erg').innerHTML=`<p class="gross">${sterne(n)}</p><p><b>${sek(z.t)}</b>${a&&neuBest?' · neue Bestzeit!':a?` · Bestzeit ${sek(a.zeit)}`:''}</p>
    <ul><li>✅ Im Ziel</li><li>${haken(z.t<=grenze)} Unter ${grenze} s</li><li>${haken(jetzt.sauber)} Ohne Sturz</li></ul>`;
  $('#naechste').hidden=i+1>=Strecken.zahl;
  setTimeout(()=>{$('#ende').hidden=false},500);
}

$('#liste').addEventListener('click',e=>{const b=e.target.closest('button');if(b)starte(+b.dataset.n)});
$('#o-geist').onclick=()=>{opt.geist=!opt.geist;ls.set('looping:opt',opt);auswahl()};
$('#o-neigen').onclick=async()=>{
  let an=!opt.neigen;
  const D=window.DeviceOrientationEvent;   // iPhone fragt erst um Erlaubnis
  if(an&&D&&D.requestPermission)an=await D.requestPermission().then(r=>r==='granted').catch(()=>false);
  opt.neigen=an;ls.set('looping:opt',opt);auswahl();
};
addEventListener('deviceorientation',e=>{neigung=e.gamma||0});
$('#halt').onclick=pause;$('#p-weiter').onclick=weiter;$('#p-neu').onclick=()=>starte(nr);$('#p-raus').onclick=auswahl;
$('#nochmal').onclick=()=>starte(nr);$('#naechste').onclick=()=>starte(nr+1);$('#zurliste').onclick=auswahl;$('#neustart').onclick=()=>starte(nr);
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
window.Looping={starte,stand,get z(){return z},taste};
})();
