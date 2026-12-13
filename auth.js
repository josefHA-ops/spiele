/* Einfacher Zugangsschutz (Sichtschutz, kein echter Server-Login).
   Mitglieder melden sich mit Name + Passwort an; gespeichert ist hier nur ein Fingerabdruck
   (PBKDF2-SHA-256), nie das Passwort selbst. Fingerabdrücke erzeugt passwort.html.
   Gäste kommen nur mit Code + Name in ein laufendes Online-Spiel. */
(()=>{
const USERS={
  // 'Name': 'pbkdf2$Iterationen$Salz$Fingerabdruck'  (aus passwort.html)
  'Josef':'pbkdf2$150000$FJA5r2JuNAHM8eKG3z++ng==$vv5QjirWRQofU+8YwUhGWYsIFcv18zbJitD1g6zmZgc=',
  'Steffi':'pbkdf2$150000$lz3leN0tbM3r9z1A0GCzrA==$dvtzBWezbj0SuCd+s0TKMhp8SXEXtn10nWI88EvDxuA=',
};
const LIB='https://unpkg.com/mqtt@5.10.1/dist/mqtt.min.js';
const BROKERS=['wss://broker.hivemq.com:8884/mqtt','wss://broker.emqx.io:8084/mqtt'];
const ls={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const b64e=u=>btoa(String.fromCharCode(...u)),b64d=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function pbkdf2(pw,salt,it){
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:b64d(salt),iterations:it,hash:'SHA-256'},key,256);
  return b64e(new Uint8Array(bits));
}
const enabled=Object.keys(USERS).length>0;
let user=null;{const a=ls.get('auth');if(a&&USERS[a.u]&&a.h===USERS[a.u])user=a.u}
const page=(location.pathname.split('/').pop()||'index.html').replace(/\?.*$/,'');
const game=page.replace('.html','');

async function login(name,pw){
  const k=Object.keys(USERS).find(u=>u.toLowerCase()===name.trim().toLowerCase());if(!k)return false;
  const[,it,salt,hash]=USERS[k].split('$');
  if(await pbkdf2(pw,salt,+it)!==hash)return false;
  ls.set('auth',{u:k,h:USERS[k]});return true;
}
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

let ov=null;
function overlay(msg){
  if(ov){ov.querySelector('[data-a-err]').textContent=msg||'';ov.hidden=false;return}
  ov=document.createElement('div');
  ov.setAttribute('style','position:fixed;inset:0;z-index:50;background:#17599f;color:#fff;overflow:auto;padding:24px 16px;font:17px/1.45 Fredoka,system-ui,sans-serif');
  const inp='display:block;width:100%;min-height:48px;font-size:18px;padding:0 12px;border:0;border-radius:10px;margin:4px 0 12px;color:#10233a;background:#fff';
  const btn='min-height:50px;padding:0 22px;border-radius:25px;border:0;background:#fff;color:#17599f;font:600 18px Fredoka,system-ui,sans-serif;cursor:pointer';
  ov.innerHTML=`<div style="max-width:420px;margin:auto">
   <h1 style="margin:0 0 4px;font-size:40px;line-height:1.05">Spiele</h1>
   <p style="margin:0 0 20px;opacity:.85">Als Gast mitspielen: Code vom Gastgeber eingeben.</p>
   <form data-a="guest" style="background:#ffffff1a;border-radius:16px;padding:16px">
    <label>Code<input data-a-code maxlength="4" autocomplete="off" autocapitalize="characters" style="${inp};text-transform:uppercase;letter-spacing:.2em;font-size:24px;text-align:center"></label>
    <label>Dein Name<input data-a-name maxlength="14" autocomplete="off" value="${esc(ls.get('net-name')||'')}" style="${inp}"></label>
    <button style="${btn}">Mitspielen</button>
    <p data-a-err style="margin:10px 0 0;font-weight:600;color:#ffd54a;min-height:1em">${esc(msg||'')}</p>
   </form>
   <details style="margin-top:22px"><summary style="cursor:pointer;font-weight:600;min-height:44px;display:flex;align-items:center">Anmelden (Josef &amp; Steffi)</summary>
   <form data-a="login" style="background:#ffffff1a;border-radius:16px;padding:16px;margin-top:6px">
    <label>Name<input data-a-user autocomplete="username" style="${inp}"></label>
    <label>Passwort<input data-a-pw type="password" autocomplete="current-password" style="${inp}"></label>
    <button style="${btn}">Anmelden</button>
    <p data-a-lerr style="margin:10px 0 0;font-weight:600;color:#ffd54a;min-height:1em"></p>
   </form></details></div>`;
  document.body.appendChild(ov);
  ov.addEventListener('submit',async e=>{
    e.preventDefault();const f=e.target;
    if(f.dataset.a==='login'){
      const ok=await login(f.querySelector('[data-a-user]').value,f.querySelector('[data-a-pw]').value);
      if(ok)location.reload();else f.querySelector('[data-a-lerr]').textContent='Name oder Passwort stimmt nicht.';
      return}
    const code=f.querySelector('[data-a-code]').value.trim().toUpperCase(),name=f.querySelector('[data-a-name]').value.trim().slice(0,14);
    const er=f.querySelector('[data-a-err]');
    if(code.length!==4)return er.textContent='Bitte den 4-stelligen Code eingeben.';
    if(!name)return er.textContent='Bitte deinen Namen eingeben.';
    er.textContent='Suche Spiel …';
    const gm=await lookup(code);
    if(gm===false)return er.textContent='Keine Internetverbindung.';
    if(!gm||!/^[a-z-]+$/.test(gm))return er.textContent='Kein Spiel mit diesem Code gefunden.';
    ls.set('net-name',name);ls.set('net-'+gm,{role:'guest',code});
    const url=(gm==='vier'?'vier-gewinnt':gm)+'.html';
    if(url===page)location.reload();else location.href=url;
  });
}
function hide(){if(ov)ov.hidden=true}
function gate(){
  if(!enabled||user)return;
  document.documentElement.classList.add('guest');
  const saved=ls.get('net-'+(game==='vier-gewinnt'?'vier':game));
  if(page!=='index.html'&&saved&&saved.role==='guest'&&window.Net){
    let was=false;
    Net.on('change',()=>{if(Net.role){if(Net.connected)was=true;hide()}else overlay(was?'Das Online-Spiel ist beendet.':'Beitreten hat nicht geklappt.')});
    return;
  }
  overlay('');
}
window.Auth={enabled,get user(){return user},get member(){return !enabled||!!user},
  logout(){localStorage.removeItem('auth');location.href='./'}};
if(document.body)gate();else document.addEventListener('DOMContentLoaded',gate);
})();
