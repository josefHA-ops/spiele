/* Online-Verbindung zwischen Handys über öffentliche MQTT-Vermittlungs-Server.
   Beide Geräte verbinden sich von sich aus mit dem Server – das klappt in fast jedem Netz
   (WLAN, mobile Daten, iPhone/iPad/Android gemischt).
   Der Ersteller ("host") hält den Spielstand und schickt ihn an alle ("guest").
   Es wird parallel über zwei Server gesendet; doppelte Nachrichten werden aussortiert.
   Verwendung in einem Spiel:
     Net.setup({game:'vier', el:container, name:()=>'J', max:1})
     Net.on('join', {cid,name,seat}) · Net.on('leave', info|null) · Net.on('msg', (data, from)) · Net.on('change')
     Net.send(data)   // host: an alle; guest: an host
     Net.role         // null | 'host' | 'guest'
*/
(()=>{
const LIB='https://unpkg.com/mqtt@5.10.1/dist/mqtt.min.js';
const BROKERS=['wss://broker.hivemq.com:8884/mqtt','wss://broker.emqx.io:8084/mqtt'];
const PFX='jhsspiele/v2/',HB=4000,DEAD=15000,JOINWAIT=10000;
const ls={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let cid=ls.get('net-cid');if(!cid){cid=Math.random().toString(36).slice(2,10);ls.set('net-cid',cid)}
const H={},emit=(e,...a)=>(H[e]||[]).forEach(f=>{try{f(...a)}catch(x){console.error(x)}});
let opt=null,clients=[],state='off',err='',code='',hbT=null,joinT=null,lastHost=0,seq=0,tw=false;   // tw: Spiel kommt vom Tisch (tisch.js)
let peers={},seats={};           // host: cid -> {cid,name,seat,seen}
const seen=new Set(),seenQ=[];
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rand=()=>{const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<4;i++)s+=A[Math.random()*A.length|0];return s};
const base=()=>PFX+opt.game+'/'+code;
function lib(){return new Promise((res,rej)=>{if(window.mqtt)return res();const s=document.createElement('script');s.src=LIB;s.onload=res;s.onerror=()=>rej(new Error('lib'));document.head.appendChild(s)})}
function set(st,e){state=st;err=e||'';ui();emit('change')}
function save(){ls.set('net-'+opt.game,Net.role?{role:Net.role,code,seats:Net.role==='host'?seats:undefined,tisch:tw||undefined}:null)}
function kill(){clearInterval(hbT);clearTimeout(joinT);clients.forEach(c=>{try{c.end(true)}catch(e){}});clients=[]}
function pub(topic,d){
  const m=JSON.stringify(Object.assign({_id:cid+'.'+(++seq),_f:cid},d));
  clients.forEach(c=>{if(c.connected)try{c.publish(topic,m,{qos:1})}catch(e){}});
}
function dedupe(id){if(seen.has(id))return true;seen.add(id);seenQ.push(id);if(seenQ.length>500)seen.delete(seenQ.shift());return false}
async function connect(topics,onMsg){
  try{await lib()}catch(e){set('error','Ohne Internet geht Online-Spielen nicht.');return false}
  let ok=0,fail=0;
  return new Promise(res=>{
    BROKERS.forEach(url=>{
      let c;try{c=window.mqtt.connect(url,{connectTimeout:8000,reconnectPeriod:3000,clean:true,clientId:'js_'+cid+'_'+Math.random().toString(36).slice(2,6)})}catch(e){fail++;return}
      clients.push(c);
      c.on('connect',()=>{c.subscribe(topics,{qos:1});if(!ok++)res(true)});
      c.on('message',(t,buf)=>{let d;try{d=JSON.parse(buf.toString())}catch(e){return}if(!d||d._f===cid||dedupe(d._id))return;onMsg(t,d)});
      c.on('error',()=>{});
      c.on('close',()=>{if(!ok&&++fail>=BROKERS.length)res(false)});
    });
    setTimeout(()=>res(ok>0),12000);
  });
}

/* ---------- Ersteller ---------- */
async function host(again){
  if(!again)tw=false;kill();Net.role='host';if(!again||!code)code=rand();save();set('connecting');
  if(!again){peers={};seats={}}else if(!Object.keys(seats).length){const s=ls.get('net-'+opt.game);if(s&&s.seats)seats=s.seats}
  const ok=await connect([base()+'/h'],(t,d)=>{
    const p=peers[d._f];
    if(d.t==='hello'||(d.t==='hb'&&!p)){
      if(p){p.seen=Date.now();p.name=String(d.name||p.name).slice(0,16);return}
      let s=seats[d._f];
      if(s===undefined){const used=Object.values(seats);s=1;while(used.includes(s))s++;
        if(s>(opt.max||1)){pub(base()+'/g/'+d._f,{t:'full'});return}
        seats[d._f]=s;save()}
      peers[d._f]={cid:d._f,name:String(d.name||'Gast').slice(0,16),seat:s,seen:Date.now()};
      pub(base()+'/g/'+d._f,{t:'seat',seat:s,code});set('connected');emit('join',info(peers[d._f]));return}
    if(d.t==='bye'){if(p){delete peers[d._f];set(Object.keys(peers).length?'connected':'waiting');emit('leave',info(p))}return}
    if(p){p.seen=Date.now();if(d.t!=='hb')emit('msg',d,info(p))}
  });
  if(Net.role!=='host')return;
  if(!ok)return set('error','Server nicht erreichbar. Internet da? Später nochmal versuchen.');
  set(Object.keys(peers).length?'connected':'waiting');
  const lobby=()=>clients.forEach(c=>{if(c.connected)try{c.publish(PFX+'lobby/'+code,JSON.stringify({game:opt.game}),{qos:1,retain:true})}catch(e){}});
  lobby();
  hbT=setInterval(()=>{
    pub(base()+'/g',{t:'hb'});lobby();
    const now=Date.now();
    for(const k in peers)if(now-peers[k].seen>DEAD){const p=peers[k];delete peers[k];set(Object.keys(peers).length?'connected':'waiting');emit('leave',info(p))}
  },HB);
}
const info=p=>({cid:p.cid,name:p.name,seat:p.seat});

/* ---------- Mitspieler ---------- */
async function join(c,fromSetup){
  if(!fromSetup)tw=false;kill();Net.role='guest';code=c;save();set('connecting');lastHost=0;
  const hello=()=>pub(base()+'/h',{t:'hello',name:myName()});
  const ok=await connect([base()+'/g',base()+'/g/'+cid],(t,d)=>{
    lastHost=Date.now();
    if(d.t==='seat'){clearTimeout(joinT);Net.seat=d.seat;const was=state;set('connected');if(was!=='connected')emit('join',{seat:d.seat});return}
    if(d.t==='full'){clearTimeout(joinT);Net.role=null;save();kill();return set('error','Das Spiel ist schon voll.')}
    if(d.t==='hb'){if(state!=='connected')hello();return}
    if(d.t==='bye'){Net.role=null;save();kill();set('error','Das andere Handy hat das Online-Spiel beendet.');emit('leave',null);return}
    if(state!=='connected')hello();
    emit('msg',d,null);
  });
  if(Net.role!=='guest')return;
  if(!ok)return set('error','Server nicht erreichbar. Internet da? Später nochmal versuchen.');
  hello();
  joinT=setTimeout(()=>{if(state!=='connected'&&Net.role==='guest'){Net.role=null;save();kill();set('error',tw?'Der Gastgeber ist nicht ins Spiel gekommen. Über „Tisch“ zurück und nochmal versuchen.':'Kein Spiel mit diesem Code gefunden. Code richtig? Ist das andere Gerät noch im Spiel?')}},tw?45000:JOINWAIT);   // vom Tisch: Gastgeber lädt evtl. gerade erst
  hbT=setInterval(()=>{
    pub(base()+'/h',{t:state==='connected'?'hb':'hello',name:myName()});
    if(state==='connected'&&lastHost&&Date.now()-lastHost>DEAD)set('lost');
    else if(state==='lost'&&Date.now()-lastHost<DEAD)set('connected');
  },HB);
}
function leave(){tw=false;
  if(Net.role==='host'){pub(base()+'/g',{t:'bye'});clients.forEach(c=>{try{c.publish(PFX+'lobby/'+code,'',{qos:1,retain:true})}catch(e){}})}else if(Net.role==='guest')pub(base()+'/h',{t:'bye'});
  setTimeout(kill,300);Net.role=null;Net.seat=0;peers={};seats={};save();set('off');emit('leave',null);
}

/* ---------- Anzeige ---------- */
function myName(){const n=ls.get('net-name');return (n&&String(n).trim())||(opt&&opt.name&&opt.name())||'Gast'}
const VER=25;let open=false;      // Online-Kasten eingeklappt, bis man ihn antippt
function ui(){
  const el=opt&&opt.el;if(!el)return;
  const btn='class="btn"',main='class="btn main"';
  let h='';
  if(!Net.role&&!open&&state!=='error'){
    h=`<button class="netopen" data-net="open" aria-expanded="false"><b>Online spielen</b><span>mit anderen Handys</span><i aria-hidden="true">›</i></button>`;
  }else if(!Net.role){
    h=`<label style="display:flex;align-items:center;gap:8px;margin:0 0 10px;color:inherit">Dein Name <input data-net-name maxlength="14" value="${esc(myName())}" autocomplete="off" style="flex:1;max-width:220px;min-height:44px;font-size:17px;padding:0 10px;border:2px solid currentColor;border-radius:10px;background:transparent;color:inherit;opacity:.9;margin:0"></label>
    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
      ${!window.Auth||Auth.member?`<button ${main} data-net="host">Online-Spiel erstellen</button>`:''}
      <span style="display:flex;gap:6px;flex:1 1 200px"><input data-net-code maxlength="4" placeholder="Code" autocapitalize="characters" autocomplete="off"
       style="width:96px;min-height:46px;font-size:20px;letter-spacing:.15em;text-transform:uppercase;text-align:center;border:2px solid currentColor;border-radius:10px;background:transparent;color:inherit;opacity:.9">
      <button ${btn} data-net="join">Beitreten</button></span></div>
      ${state==='error'?`<p style="margin:8px 0 0;color:#d0342c;font-weight:600">${esc(err)}</p>`:''}
      <p style="margin:8px 0 0;opacity:.7;font-size:15px">Jeder spielt auf seinem Gerät. Braucht Internet (WLAN oder mobile Daten). · Version ${VER}</p>
      <button class="netopen" data-net="close" style="min-height:36px;margin-top:4px"><span>Einklappen</span></button>`;
  }else{
    const names=Object.values(peers).map(p=>p.name);
    const txt=Net.role==='host'
      ?(state==='waiting'?`Code <b style="font-size:30px;letter-spacing:.15em">${esc(code)}</b> – auf dem anderen Gerät eingeben`
       :state==='connected'?`Online mit <b>${esc(names.join(', '))}</b> · Code ${esc(code)}${(opt.max||1)>names.length?' (weitere können beitreten)':''}`
       :state==='error'?esc(err):'Verbinde mit Server …')
      :(state==='connected'?`Online verbunden · Code ${esc(code)}`:state==='lost'?'Verbindung weg – warte auf das andere Gerät …':state==='error'?esc(err):'Suche Spiel '+esc(code)+' …');
    h=`<div style="display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:space-between"><span>${txt}</span><button ${btn} data-net="leave">${state==='connecting'?'Abbrechen':'Online beenden'}</button></div>`;
  }
  el.innerHTML=h;
}
function setup(o){
  opt=o;ui();
  o.el.addEventListener('click',e=>{const b=e.target.closest('[data-net]');if(!b)return;const a=b.dataset.net;
    if(a==='host'&&(!window.Auth||Auth.member))host();
    if(a==='join'){const v=(o.el.querySelector('[data-net-code]').value||'').trim().toUpperCase();if(v.length!==4)return set('error','Bitte den 4-stelligen Code eingeben.');join(v)}
    if(a==='leave'){open=false;leave()}
    if(a==='open'){open=true;ui()}
    if(a==='close'){open=false;if(state==='error')state='off';ui()}});
  o.el.addEventListener('input',e=>{if(e.target.matches('[data-net-name]'))ls.set('net-name',e.target.value.trim().slice(0,14))});
  o.el.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('[data-net-code]'))o.el.querySelector('[data-net="join"]').click()});
  const s=ls.get('net-'+o.game);
  if(s&&s.code){code=s.code;tw=!!s.tisch;s.role==='host'?host(true):join(s.code,true)}
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState!=='visible'||!Net.role)return;
    if(!clients.some(c=>c.connected))Net.role==='host'?host(true):join(code,true);
  });
}
const Net=window.Net={role:null,seat:0,cid,get name(){return myName()},
  setup,on:(e,f)=>{(H[e]=H[e]||[]).push(f)},
  send(d){if(Net.role==='host')pub(base()+'/g',d);else if(Net.role==='guest')pub(base()+'/h',d)},
  get connected(){return state==='connected'},
  get peers(){return Object.values(peers).map(info)}};
})();
