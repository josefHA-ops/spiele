/* Online-Verbindung zwischen Handys über öffentliche MQTT-Vermittlungs-Server.
   Beide Geräte verbinden sich von sich aus mit dem Server – das klappt in fast jedem Netz
   (WLAN, mobile Daten, iPhone/iPad/Android gemischt).
   Der Ersteller ("host") hält den Spielstand und schickt ihn an alle ("guest").
   Es wird parallel über zwei Server gesendet; doppelte Nachrichten werden aussortiert.
   Verwendung (nur über ablauf.js, wenn ein Spiel vom Tisch aus gestartet wurde):
     Net.setup({game:'vier', name:()=>'J', max:12})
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
const lauf=Math.random().toString(36).slice(2,7);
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
  const m=JSON.stringify(Object.assign({_id:cid+'.'+lauf+'.'+(++seq),_f:cid},d));   // U2: lauf = Kennung dieses Seitenaufrufs – nach Neuladen sonst gleiche Nummern → beim Gegenüber als „schon gesehen“ verworfen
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
      if(p){p.seen=Date.now();p.name=String(d.name||p.name).slice(0,16);if(d.t==='hello')pub(base()+'/g/'+d._f,{t:'seat',seat:p.seat,code});return}   // U2 B: Gast hat neu verbunden → Platz bestätigen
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
    if(d.t==='bye'){Net.role=null;save();kill();set('error','Der Gastgeber hat das Spiel beendet.');emit('leave',null);return}
    if(state!=='connected')hello();
    emit('msg',d,null);
  });
  if(Net.role!=='guest')return;
  if(!ok)return set('error','Server nicht erreichbar. Internet da? Später nochmal versuchen.');
  hello();
  /* U2 D: nach 45 s nicht aufgeben – Rolle und net-<spiel> bleiben, es wird im Hintergrund weiter versucht (hello alle 4 s);
     ablauf.js zeigt dazu „Nochmal versuchen“. Kommt der Gastgeber, geht es von selbst weiter. */
  joinT=setTimeout(()=>{if(state!=='connected'&&Net.role==='guest')set('error','Der Gastgeber ist gerade nicht im Spiel. Wir versuchen es weiter – das Spiel geht von selbst los, sobald er da ist.')},tw?45000:JOINWAIT);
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

/* ---------- Start ---------- */
function myName(){const n=ls.get('net-name');return (n&&String(n).trim())||(opt&&opt.name&&opt.name())||'Gast'}
const VER=58;
function ui(){}   // Anzeige macht ablauf.js (Spielvorbereitung, Pause, Menü)
let neuT=0;
function neu(){if(!Net.role||!code)return;Net.role==='host'?host(true):join(code,true)}
function hinweis(t){   // kleiner Hinweis oben, verschwindet von selbst
  let d=document.getElementById('net-hinweis');
  if(!d){d=document.createElement('div');d.id='net-hinweis';d.setAttribute('role','status');d.style.cssText='position:fixed;left:50%;top:50px;transform:translateX(-50%);z-index:89;background:#0c2340;color:#fff;border-radius:14px;padding:6px 14px;font:500 16px Fredoka,system-ui,sans-serif;box-shadow:0 3px 14px #0006;pointer-events:none';document.body.appendChild(d)}
  d.textContent=t;clearTimeout(hinweis.t);hinweis.t=setTimeout(()=>d.remove(),2500);
}
function setup(o){
  opt=o;
  const s=ls.get('net-'+o.game);
  if(s&&s.code){code=s.code;tw=!!s.tisch;s.role==='host'?host(true):join(s.code,true)}
  /* U2 B: nach dem Zurückkommen in die App IMMER frisch verbinden (nach Android-Schlaf wirken Verbindungen oft noch „verbunden“, sind aber tot) */
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState!=='visible'||!Net.role)return;
    if(Date.now()-neuT<3000)return;neuT=Date.now();
    hinweis('Verbinde neu …');neu();
  });
}
const Net=window.Net={role:null,seat:0,cid,get name(){return myName()},
  setup,on:(e,f)=>{(H[e]=H[e]||[]).push(f)},
  send(d){if(Net.role==='host')pub(base()+'/g',d);else if(Net.role==='guest')pub(base()+'/h',d)},
  nochmal(){hinweis('Verbinde neu …');neu()},
  get connected(){return state==='connected'},get state(){return state},get fehler(){return err},VER,leave,
  get peers(){return Object.values(peers).map(info)}};
})();
