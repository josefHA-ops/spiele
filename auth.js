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
if(document.body)gate();else document.addEventListener('DOMContentLoaded',gate);
})();
