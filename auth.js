/* Zugang zur Spiele-App.
   Anmelden (Name+Passwort oder Google) passiert auf der Startseite mit Firebase (konto.js).
   Hier wird nur der gemerkte Account geprüft, damit jede Spielseite auch ohne Internet sofort startet.
   Gäste ohne Account kommen nur mit Code + Name in ein laufendes Online-Spiel. */
(()=>{
const LIB='https://unpkg.com/mqtt@5.10.1/dist/mqtt.min.js';
const BROKERS=['wss://broker.hivemq.com:8884/mqtt','wss://broker.emqx.io:8084/mqtt'];
const ls={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
try{localStorage.removeItem('auth')}catch(e){}   // alter Passwort-Sichtschutz (bis Version 22)
let konto=ls.get('konto');if(!konto||!konto.uid)konto=null;
const page=(location.pathname.split('/').pop()||'index.html').replace(/\?.*$/,'');
const game=page.replace('.html','');

function lookup(code){ /* welches Spiel gehört zum Code? */
  return new Promise(res=>{
    const done=v=>{clearTimeout(t);cl.forEach(c=>{try{c.end(true)}catch(e){}});res(v)},cl=[];
    const t=setTimeout(()=>done(null),9000);
    const go=()=>BROKERS.forEach(u=>{try{const c=window.mqtt.connect(u,{connectTimeout:8000,reconnectPeriod:0});cl.push(c);
      c.on('connect',()=>c.subscribe('jhsspiele/v2/lobby/'+code,{qos:1}));
      c.on('message',(tp,b)=>{try{const d=JSON.parse(b.toString());if(d&&d.game)done(d.game)}catch(e){}});
      c.on('error',()=>{})}catch(e){}});
    if(window.mqtt)go();else{const s=document.createElement('script');s.src=LIB;s.onload=go;s.onerror=()=>done(false);document.head.appendChild(s)}
  });
}

async function joinGuest(code,name){ /* Gast tritt per Code bei; gibt Fehlertext zurück oder springt ins Spiel */
  const gm=await lookup(code);
  if(gm===false)return 'Keine Internetverbindung.';
  if(!gm||!/^[a-z-]+$/.test(gm))return 'Kein Spiel mit diesem Code gefunden.';
  ls.set('net-name',name);ls.set('net-'+gm,{role:'guest',code});
  const url=(gm==='vier'?'vier-gewinnt':gm)+'.html';
  if(url===page)location.reload();else location.href=url;
  return '';
}

let ov=null;
function overlay(msg){ /* nur auf Spielseiten: Gast ohne Account */
  if(ov){ov.querySelector('[data-a-err]').textContent=msg||'';ov.hidden=false;return}
  ov=document.createElement('div');
  ov.setAttribute('style','position:fixed;inset:0;z-index:50;background:#17599f;color:#fff;overflow:auto;padding:24px 16px;font:18px/1.45 Fredoka,system-ui,sans-serif');
  const inp='display:block;width:100%;min-height:52px;font-size:20px;padding:0 12px;border:0;border-radius:12px;margin:4px 0 12px;color:#10233a;background:#fff';
  const btn='display:block;width:100%;min-height:56px;padding:0 22px;border-radius:28px;border:0;background:#fff;color:#17599f;font:600 20px Fredoka,system-ui,sans-serif;cursor:pointer;text-align:center;line-height:56px;text-decoration:none';
  ov.innerHTML=`<div style="max-width:440px;margin:auto">
   <h1 style="margin:0 0 4px;font-size:40px;line-height:1.05">Spiele</h1>
   <p style="margin:0 0 20px;opacity:.85">Als Gast mitspielen: Code vom Gastgeber eingeben.</p>
   <form data-a="guest" style="background:#ffffff1a;border-radius:18px;padding:16px">
    <label>Code<input data-a-code maxlength="4" autocomplete="off" autocapitalize="characters" style="${inp};text-transform:uppercase;letter-spacing:.2em;font-size:26px;text-align:center"></label>
    <label>Dein Name<input data-a-name maxlength="14" autocomplete="off" value="${esc(ls.get('net-name')||'')}" style="${inp}"></label>
    <p data-a-err style="margin:0 0 10px;font-weight:600;color:#ffd54a;min-height:1em">${esc(msg||'')}</p>
    <button style="${btn}">Mitspielen</button>
   </form>
   <p style="margin:22px 0 10px">Du hast einen Account?</p>
   <a href="./" style="${btn};background:transparent;color:#fff;box-shadow:inset 0 0 0 2px #ffffffb0">Zur Anmeldung</a></div>`;
  document.body.appendChild(ov);
  ov.addEventListener('submit',async e=>{
    e.preventDefault();const f=e.target;
    const code=f.querySelector('[data-a-code]').value.trim().toUpperCase(),name=f.querySelector('[data-a-name]').value.trim().slice(0,14);
    const er=f.querySelector('[data-a-err]');
    if(code.length!==4)return er.textContent='Bitte den 4-stelligen Code eingeben.';
    if(!name)return er.textContent='Bitte deinen Namen eingeben.';
    er.textContent='Suche Spiel …';
    er.textContent=await joinGuest(code,name);
  });
}
function hide(){if(ov)ov.hidden=true}
function gate(){
  if(konto)return;
  document.documentElement.classList.add('guest');
  if(page==='index.html')return;   // Startseite: Anmeldung macht konto.js
  const saved=ls.get('net-'+(game==='vier-gewinnt'?'vier':game));
  if(saved&&saved.role==='guest'&&window.Net){
    let was=false;
    Net.on('change',()=>{if(Net.role){if(Net.connected)was=true;hide()}else overlay(was?'Das Online-Spiel ist beendet.':'Beitreten hat nicht geklappt.')});
    return;
  }
  overlay('');
}
window.Auth={enabled:true,
  get user(){return konto&&(konto.display||konto.name)},   // Anzeigename
  get member(){return !!konto},
  get konto(){return konto},
  set(k){konto=k;ls.set('konto',k);document.documentElement.classList.remove('guest')},
  clear(){konto=null;try{localStorage.removeItem('konto')}catch(e){}},
  joinGuest,
  logout(){this.clear();location.href='./?abmelden=1'}};
if(document.body)gate();else document.addEventListener('DOMContentLoaded',gate);
})();
