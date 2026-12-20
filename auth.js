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
  const an=ls.get('wach')===true&&page!=='index.html'&&page!=='spielebuch.html'&&document.visibilityState==='visible';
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
if(document.body)gate();else document.addEventListener('DOMContentLoaded',gate);
})();
