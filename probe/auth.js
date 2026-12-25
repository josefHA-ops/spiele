/* Zugang zur Spiele-App.
   Anmelden (Name+Passwort oder Google) passiert auf der Startseite mit Firebase (konto.js).
   Hier wird nur der gemerkte Account geprüft, damit jede Spielseite auch ohne Internet sofort startet.
   Gäste ohne Account kommen nur über einen Tisch (Code auf der Startseite) in ein Spiel. */
(()=>{
const ls={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
try{localStorage.removeItem('auth')}catch(e){}   // alter Passwort-Sichtschutz (bis Version 22)
let konto=ls.get('konto');if(!konto||!konto.uid)konto=null;
const page=(location.pathname.split('/').pop()||'index.html').replace(/\?.*$/,'');
const game=page.replace('.html','');
/* „Zuletzt gespielt“ auf der Startseite (start.js): die letzten geöffneten Spiele dieses Handys, neuestes zuerst */
if(!['index','hilfe','spielebuch',''].includes(game))ls.set('zuletzt',[game,...(ls.get('zuletzt')||[]).filter(x=>x!==game)].slice(0,6));

function gate(){
  if(konto)return;
  document.documentElement.classList.add('guest');
  if(page==='index.html')return;   // Startseite: Anmeldung macht konto.js
  const saved=ls.get('net-'+(game==='vier-gewinnt'?'vier':game));
  if(saved&&saved.tisch)return;    // Gast an einem Tisch: darf mitspielen
  location.replace('./');          // sonst: zur Anmeldung bzw. zum Tisch-Code auf der Startseite
}
window.Auth={enabled:true,
  get user(){return konto&&(konto.display||konto.name)},   // Anzeigename
  get member(){return !!konto},
  get konto(){return konto},
  set(k){konto=k;ls.set('konto',k);document.documentElement.classList.remove('guest')},
  clear(){konto=null;try{localStorage.removeItem('konto')}catch(e){}},
  logout(){this.clear();location.href='./?abmelden=1'}};
/* Mein Bereich (mein.js): Einstellungen auf jeder Seite anwenden – Karten extra groß, Linkshänder, Bildschirm bleibt an */
let wl=null;
async function wach(){
  const an=ls.get('wach')!==false&&page!=='index.html'&&page!=='spielebuch.html'&&document.visibilityState==='visible';
  if(an&&!wl&&navigator.wakeLock){try{wl=await navigator.wakeLock.request('screen');wl.addEventListener('release',()=>{wl=null})}catch(e){}}
  else if(!an&&wl){wl.release().catch(()=>{});wl=null}
}
function einst(){const h=document.documentElement;h.classList.toggle('karten-gross',ls.get('karten-gross')===true);h.classList.toggle('links',ls.get('linkshaender')===true);wach()}
document.addEventListener('visibilitychange',wach);
addEventListener('storage',e=>{if(['karten-gross','linkshaender','wach'].includes(e.key))einst()});
einst();Auth.einst=einst;
/* „‹ Alle Spiele“: wenn man von der Startseite kam, einfach zurück (kein neuer Eintrag im Verlauf – Zurückwischen bleibt sauber) */
const vonStart=()=>{try{const r=document.referrer&&new URL(document.referrer);return !!(r&&r.origin===location.origin&&/\/(index\.html)?$/.test(r.pathname)&&history.length>1)}catch(x){return false}};
Auth.heim=()=>{if(page!=='index.html'&&vonStart())history.back();else location.href='./'};
document.addEventListener('click',e=>{
  const a=e.target.closest&&e.target.closest('a[href="./"]');if(!a||page==='index.html')return;
  if(vonStart()){e.preventDefault();history.back()}
});
/* v62: Update-Sperre. version.json (vom Service Worker nie gespeichert) sagt, welche Version aktuell ist.
   Ist sie neuer als diese App: erst still nachladen; klappt das nicht in 6 s, deckt ein Fenster die ganze App ab
   („Neue Version ist da – bitte aktualisieren“) – spielen geht erst nach dem Aktualisieren.
   Der Knopf holt die neue Version, löscht notfalls den Offline-Speicher (Anmeldung, Push und Spielstände bleiben) und lädt neu. */
const APP_VER = 166;let vT=0;
async function neueVersion(){
  if(Date.now()-vT<60000||!navigator.onLine)return;vT=Date.now();
  let v=0;try{v=(await (await fetch('version.json?t='+Date.now(),{cache:'no-store'})).json()).v|0}catch(x){return}
  if(v<=APP_VER)return;
  const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration().catch(()=>null);
  if(reg)reg.update().catch(()=>{});   // klappt das, lädt die Seite von selbst neu (controllerchange)
  setTimeout(sperre,6000);
}
function sperre(){
  if(document.getElementById('upd-sperre'))return;
  const d=document.createElement('div');d.id='upd-sperre';d.setAttribute('role','alertdialog');d.setAttribute('aria-modal','true');
  d.style.cssText='position:fixed;inset:0;z-index:99999;background:#0c2340;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:24px;text-align:center;font:600 22px Atkinson Hyperlegible Next,system-ui,sans-serif';
  d.innerHTML='<div>Neue Version ist da – bitte aktualisieren.</div><button type="button" data-u style="min-height:56px;min-width:220px;border:0;border-radius:16px;background:#f5c542;color:#1b1b1b;font:600 20px Atkinson Hyperlegible Next,system-ui,sans-serif;padding:0 22px">Aktualisieren</button>';
  d.querySelector('[data-u]').onclick=async e=>{
    e.target.textContent='Lädt …';e.target.disabled=true;
    try{const r=await navigator.serviceWorker.getRegistration();if(r)await r.update()}catch(x){}
    setTimeout(async()=>{try{const ks=await caches.keys();await Promise.all(ks.map(k=>caches.delete(k)))}catch(x){}location.reload()},3000);
  };
  document.body.appendChild(d);
}
Auth.neueVersion=()=>{vT=0;return neueVersion()};
setTimeout(neueVersion,2500);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')neueVersion()});
if(document.body)gate();else document.addEventListener('DOMContentLoaded',gate);
})();
