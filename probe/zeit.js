/* Spielzeit (Nachtlauf U4, 20.12.2026): wer wie lange welches Spiel gespielt hat – Tisch-Spiele und Allein-Spiele.
   Wird von ablauf.js und solo.js nachgeladen; die geben mit Zeit.quelle(() => spielId | null) an, ob gerade gespielt wird.
   Gezählt wird nur mit Account, nur wenn die Seite sichtbar ist und das Spiel läuft (nicht in Pause), in 5-Sekunden-Schritten.
   Speicher: im Handy „zeit:<uid>“ = {spiel: Sekunden} (Gesamtstand dieses Geräts). Etwa einmal pro Minute (und beim Verlassen)
   wird der Gesamtstand nach Realtime Database zeit/<uid>/<gerät> geschrieben – immer der ganze Stand, nie hochgezählt:
   so geht nichts doppelt und nichts verloren, auch wenn ein Schreiben scheitert (offline, Regel noch nicht freigeschaltet).
   Anzeige: spielebuch.html, Rangliste → „Spielzeit“ (zählt alle Geräte eines Accounts zusammen). */
(()=>{
if(window.Zeit)return;
const ls={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const konto=()=>(window.Auth&&Auth.konto)||null;
const SCHRITT=5,SENDEN=60;
let quelle=null,offen=0,sendet=false;
const geraet=()=>{let g=ls.get('zeit-geraet');if(!g||!/^[a-z0-9]{4,12}$/.test(g)){g=Math.random().toString(36).slice(2,10);ls.set('zeit-geraet',g)}return g};
setInterval(()=>{
  const k=konto();if(!k||!k.uid||!quelle||document.visibilityState!=='visible')return;
  let id=null;try{id=quelle()}catch(e){}
  if(!id||!/^[a-z0-9-]{1,30}$/.test(id))return;
  const z=ls.get('zeit:'+k.uid)||{};z[id]=(z[id]||0)+SCHRITT;ls.set('zeit:'+k.uid,z);
  offen+=SCHRITT;if(offen>=SENDEN)senden();
},SCHRITT*1000);
async function senden(){
  const k=konto();if(!k||!k.uid||sendet)return;const z=ls.get('zeit:'+k.uid);if(!z)return;
  sendet=true;const vorher=offen;offen=0;
  try{
    const {F,R,auth}=await import('./fb.js');await auth.authStateReady();
    const u=auth.currentUser;if(!u||u.isAnonymous||u.uid!==k.uid)return;
    await F.update(R('zeit/'+u.uid+'/'+geraet()),z);
  }catch(e){offen+=vorher;console.warn('Spielzeit',e&&e.message)}   // später nochmal (z. B. offline)
  finally{sendet=false}
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&offen)senden()});
addEventListener('pagehide',()=>{if(offen)senden()});
setTimeout(()=>{const k=konto();if(k&&k.uid&&ls.get('zeit:'+k.uid))senden()},8000);   // Stand von früher (z. B. offline gespielt) nachreichen
window.Zeit={quelle(f){quelle=f},senden};
})();
