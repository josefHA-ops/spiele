/* Online-Verbindung zwischen Handys (WebRTC über PeerJS).
   Der Ersteller ("host") hält den Spielstand und schickt ihn an alle anderen ("guest").
   Verwendung in einem Spiel:
     Net.setup({game:'vier', el:container, name:()=>'J', max:1})
     Net.on('join', info)      // host: jemand ist beigetreten {cid,name,seat}
     Net.on('leave', info)     // host: jemand ist weg
     Net.on('msg', (data, from)) // Nachricht erhalten (from = {cid,name,seat} beim host)
     Net.on('change')          // Verbindungsstatus hat sich geändert
     Net.send(data)            // host: an alle; guest: an host
     Net.role                  // null | 'host' | 'guest'
*/
(()=>{
const PFX='jhs-spiele-',LIB='https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
const ls={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let cid=ls.get('net-cid');if(!cid){cid=Math.random().toString(36).slice(2,10);ls.set('net-cid',cid)}
const H={},emit=(e,...a)=>(H[e]||[]).forEach(f=>{try{f(...a)}catch(x){console.error(x)}});
let opt=null,peer=null,conns=[],seats={},state='off',err='',code='',retryT=null;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rand=()=>{const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<4;i++)s+=A[Math.random()*A.length|0];return s};
function lib(){return new Promise((res,rej)=>{if(window.Peer)return res();const s=document.createElement('script');s.src=LIB;s.onload=res;s.onerror=()=>rej(new Error('lib'));document.head.appendChild(s)})}
function set(st,e){state=st;err=e||'';ui();emit('change')}
function save(){ls.set('net-'+opt.game,Net.role?{role:Net.role,code}:null)}
function errText(e){const t=e&&e.type;
  if(t==='peer-unavailable')return'Kein Spiel mit diesem Code gefunden. Code richtig? Ist das andere Handy noch im Spiel?';
  if(t==='network'||t==='server-error'||t==='socket-error'||t==='socket-closed')return'Keine Verbindung zum Internet.';
  if(t==='browser-incompatible')return'Dieser Browser kann das leider nicht.';
  return'Verbindung hat nicht geklappt.'}
function kill(){clearTimeout(retryT);try{peer&&peer.destroy()}catch(e){}peer=null;conns=[]}

async function host(again){
  kill();Net.role='host';if(!again||!code)code=rand();save();set('connecting');
  try{await lib()}catch(e){return set('error','Ohne Internet geht Online-Spielen nicht.')}
  peer=new Peer(PFX+opt.game+'-'+code);
  peer.on('open',()=>set(conns.length?'connected':'waiting'));
  peer.on('error',e=>{
    if(e.type==='unavailable-id'){retryT=setTimeout(()=>host(true),3000);return set('connecting')}
    if(e.type==='peer-unavailable')return;
    set('error',errText(e));retryT=setTimeout(()=>host(true),5000)});
  peer.on('disconnected',()=>{try{peer.reconnect()}catch(e){}});
  peer.on('connection',c=>{
    c.on('data',d=>{
      if(d&&d.t==='hello'){
        let s=seats[d.cid];
        if(s===undefined){const used=Object.values(seats);s=1;while(used.includes(s))s++;
          if(s>(opt.max||1)){c.send({t:'full'});setTimeout(()=>c.close(),300);return}
          seats[d.cid]=s}
        conns=conns.filter(x=>x.cid!==d.cid);c.cid=d.cid;c.name=String(d.name||'Gast').slice(0,16);c.seat=s;conns.push(c);
        c.send({t:'seat',seat:s,code});set('connected');emit('join',info(c));return}
      if(c.cid)emit('msg',d,info(c));
    });
    c.on('close',()=>{if(!conns.includes(c))return;conns=conns.filter(x=>x!==c);set(conns.length?'connected':'waiting');emit('leave',info(c))});
  });
}
const info=c=>({cid:c.cid,name:c.name,seat:c.seat});
async function join(c){
  kill();Net.role='guest';code=c;save();set('connecting');
  try{await lib()}catch(e){return set('error','Ohne Internet geht Online-Spielen nicht.')}
  peer=new Peer();
  peer.on('open',()=>{
    const cn=peer.connect(PFX+opt.game+'-'+code,{reliable:true});
    cn.on('open',()=>{conns=[cn];cn.send({t:'hello',cid,name:myName()})});
    cn.on('data',d=>{
      if(d&&d.t==='seat'){Net.seat=d.seat;set('connected');emit('join',{seat:d.seat});return}
      if(d&&d.t==='full'){Net.role=null;save();kill();return set('error','Das Spiel ist schon voll.')}
      emit('msg',d,null)});
    cn.on('close',()=>{if(Net.role!=='guest')return;set('lost');retryT=setTimeout(()=>join(code),3000)});
  });
  peer.on('error',e=>{set('error',errText(e));if(Net.role==='guest'&&e.type!=='peer-unavailable')retryT=setTimeout(()=>join(code),4000);
    if(e.type==='peer-unavailable'){Net.role=null;save()}});
}
function leave(){if(Net.role==='host')Net.send({t:'bye'});kill();Net.role=null;Net.seat=0;seats={};save();set('off');emit('leave',null)}

function myName(){const n=ls.get('net-name');return (n&&String(n).trim())||(opt&&opt.name&&opt.name())||'Gast'}
function ui(){
  const el=opt&&opt.el;if(!el)return;
  const btn='class="btn"',main='class="btn main"';
  let h='';
  if(!Net.role){
    h=`<label style="display:flex;align-items:center;gap:8px;margin:0 0 10px;color:inherit">Dein Name <input data-net-name maxlength="14" value="${esc(myName())}" autocomplete="off" style="flex:1;max-width:220px;min-height:44px;font-size:17px;padding:0 10px;border:2px solid currentColor;border-radius:10px;background:transparent;color:inherit;opacity:.9;margin:0"></label>
    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
      <button ${main} data-net="host">Online-Spiel erstellen</button>
      <span style="display:flex;gap:6px;flex:1 1 200px"><input data-net-code maxlength="4" placeholder="Code" autocapitalize="characters" autocomplete="off"
       style="width:96px;min-height:46px;font-size:20px;letter-spacing:.15em;text-transform:uppercase;text-align:center;border:2px solid currentColor;border-radius:10px;background:transparent;color:inherit;opacity:.9">
      <button ${btn} data-net="join">Beitreten</button></span></div>
      ${state==='error'?`<p style="margin:8px 0 0;color:#d0342c;font-weight:600">${esc(err)}</p>`:''}
      <p style="margin:8px 0 0;opacity:.7;font-size:15px">Jeder spielt auf seinem Handy. Braucht Internet (WLAN oder mobile Daten).</p>`;
  }else{
    const names=conns.map(c=>c.name).filter(Boolean);
    const txt=Net.role==='host'
      ?(state==='waiting'?`Code <b style="font-size:30px;letter-spacing:.15em">${esc(code)}</b> – auf dem anderen Handy eingeben`
       :state==='connected'?`Online verbunden mit <b>${esc(names.join(', '))}</b> · Code ${esc(code)}${(opt.max||1)>names.length?' (weitere können beitreten)':''}`
       :state==='error'?esc(err):'Verbinde …')
      :(state==='connected'?`Online verbunden · Code ${esc(code)}`:state==='lost'?'Verbindung weg – verbinde neu …':state==='error'?esc(err):'Verbinde …');
    h=`<div style="display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:space-between"><span>${txt}</span><button ${btn} data-net="leave">Online beenden</button></div>`;
  }
  el.innerHTML=h;
}
function setup(o){
  opt=o;ui();
  o.el.addEventListener('click',e=>{const b=e.target.closest('[data-net]');if(!b)return;const a=b.dataset.net;
    if(a==='host')host();
    if(a==='join'){const v=(o.el.querySelector('[data-net-code]').value||'').trim().toUpperCase();if(v.length!==4)return set('error','Bitte den 4-stelligen Code eingeben.');join(v)}
    if(a==='leave')leave()});
  o.el.addEventListener('input',e=>{if(e.target.matches('[data-net-name]'))ls.set('net-name',e.target.value.trim().slice(0,14))});
  o.el.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('[data-net-code]'))o.el.querySelector('[data-net="join"]').click()});
  const s=ls.get('net-'+o.game);
  if(s&&s.code){code=s.code;s.role==='host'?host(true):join(s.code)}
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&Net.role&&(state==='lost'||state==='error'||(peer&&peer.disconnected)))Net.role==='host'?host(true):join(code)});
}
const Net=window.Net={role:null,seat:0,cid,get name(){return myName()},
  setup,on:(e,f)=>{(H[e]=H[e]||[]).push(f)},
  send(d){for(const c of conns)if(c.open)try{c.send(d)}catch(e){}},
  get connected(){return state==='connected'},
  get peers(){return conns.map(info)},
  _test:{set:(r,s)=>{Net.role=r;state=s},inject:(d,from)=>emit(d.t==='hello'?'join':'msg',d,from)}};
})();
