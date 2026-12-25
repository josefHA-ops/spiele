/* Online-Verbindung zwischen Handys über die eigene Firebase-Datenbank (Realtime Database, Pfad spielnetz/<Tisch>/<Spiel-Code>).
   Bis Version 60 liefen die Züge über öffentliche MQTT-Server fremder Firmen – seit Version 61 nur noch über das eigene Firebase:
   nur wer am Tisch sitzt (tische/<Tisch>/leute/<uid>), darf lesen und schreiben.
   Der Ersteller ("host") hält den Spielstand und schickt ihn an alle ("guest").
   Kanäle: h = an den Gastgeber, g = an alle Gäste, p_<cid> = an einen Gast. Jede Nachricht ist ein Eintrag (Text), der Absender
   löscht seine Einträge nach 90 s wieder; beim Spielende / neuen Spiel / Auflösen des Tisches wird alles gelöscht.
   Verwendung (nur über ablauf.js, wenn ein Spiel vom Tisch aus gestartet wurde):
     Net.setup({game:'vier', name:()=>'J', max:12})
     Net.on('join', {cid,name,seat}) · Net.on('leave', info|null) · Net.on('msg', (data, from)) · Net.on('change')
     Net.send(data)   // host: an alle; guest: an host
     Net.role         // null | 'host' | 'guest'
*/
(()=>{
const HB=4000,DEAD=15000,JOINWAIT=10000,ALT=90000;
const ls={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let cid=ls.get('net-cid');if(!cid){cid=Math.random().toString(36).slice(2,10);ls.set('net-cid',cid)}
const H={},emit=(e,...a)=>(H[e]||[]).forEach(f=>{try{f(...a)}catch(x){console.error(x)}});
let opt=null,state='off',err='',code='',tc='',hbT=null,joinT=null,lastHost=0,seq=0,tw=false;   // tw: Spiel kommt vom Tisch (tisch.js); tc: Tisch-Code
const lauf=Math.random().toString(36).slice(2,7);
let peers={},seats={};           // host: cid -> {cid,name,seat,seen}
const seen=new Set(),seenQ=[];
const rand=()=>{const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<4;i++)s+=A[Math.random()*A.length|0];return s};
function set(st,e){state=st;err=e||'';ui();emit('change')}
function save(){ls.set('net-'+opt.game,Net.role?{role:Net.role,code,tc:tc||undefined,seats:Net.role==='host'?seats:undefined,tisch:tw||undefined}:null)}
function dedupe(id){if(seen.has(id))return true;seen.add(id);seenQ.push(id);if(seenQ.length>500)seen.delete(seenQ.shift());return false}

/* ---------- Übertragung über Firebase (Realtime Database) ---------- */
const PC='-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz';
const keyZeit=k=>{let t=0;for(let i=0;i<8;i++)t=t*64+PC.indexOf(k[i]);return t};   // Zeit aus einem Firebase-Schlüssel
const FB={fb:null,offen:[],letzt:{},weg:[],an:false,lauf:0,
  async los(){if(!this.fb){this.fb=await import('./fb.js');await this.fb.auth.authStateReady()}return this.fb},
  async start(base,kanaele,onMsg){
    const ich=++this.lauf;   // überholt ein neuer Versuch diesen hier, hört dieser auf ('alt')
    let fb;try{fb=await this.los()}catch(e){return 'Ohne Internet geht Online-Spielen nicht.'}
    const {F,R,auth}=fb;
    if(!auth.currentUser)return 'Du bist nicht mehr angemeldet. Bitte zurück zum Tisch und neu anmelden.';
    if(!base)return 'Kein Tisch gefunden. Bitte das Spiel vom Tisch aus starten.';
    const ok=await new Promise(res=>{const off=F.onValue(R('.info/connected'),s=>{if(s.val()){setTimeout(()=>off());res(true)}});setTimeout(()=>{off();res(false)},12000)});
    if(ich!==this.lauf)return 'alt';
    if(!ok)return 'Keine Verbindung zum Server. Internet da? Wir versuchen es weiter.';
    for(const k of kanaele){
      const p=base+'/'+k,r=R(p),ab=this.letzt[p]||F.push(r).key;   // nur Neues; nach Neuverbinden ab der letzten gesehenen Nachricht (nichts geht verloren)
      const off=F.onChildAdded(F.dbQuery(r,F.orderByKey(),F.startAt(ab)),s=>{
        if(ich!==this.lauf)return;
        this.letzt[p]=s.key;
        let d;try{d=JSON.parse(s.val())}catch(e){return}
        if(!d||d._f===cid||dedupe(d._id))return;onMsg(k,d)},()=>{if(ich!==this.lauf)return;
          set('error','Kein Zugriff aufs Spiel. Bist du noch am Tisch?');setTimeout(()=>{if(ich===this.lauf)neu()},8000)});   // nicht taub bleiben: neu versuchen
      this.offen.push(off)}
    this.an=true;return '';
  },
  pub(base,k,m){
    if(!this.fb||!this.an)return;const {F,R}=this.fb;
    const r=F.push(R(base+'/'+k));F.set(r,m).catch(()=>{});
    this.weg.push(r);setTimeout(()=>this.aufraeumen(),ALT+1000);
  },
  aufraeumen(alles){const {F}=this.fb||{};if(!F)return;const grenze=Date.now()-ALT;
    this.weg=this.weg.filter(r=>{if(alles||keyZeit(r.key)<grenze){F.remove(r).catch(()=>{});return false}return true})},
  stop(){this.lauf=(this.lauf||0)+1;this.offen.forEach(f=>{try{f()}catch(e){}});this.offen=[];this.an=false},
  neu(){if(this.fb){const {F,rt}=this.fb;try{F.goOffline(rt);F.goOnline(rt)}catch(e){}}},   // nach Handy-Schlaf: Verbindung wirklich frisch aufbauen
  async ende(base){if(!this.fb||!base)return;const {F,R}=this.fb;this.weg=[];await F.remove(R(base)).catch(()=>{})}
};
/* Tests (nur auf dem eigenen Rechner): Ersatz-Übertragung ohne Firebase */
const TR=(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&window.__netFake)||FB;
const kanalG=c=>'p_'+c,base=()=>tc&&code?'spielnetz/'+tc+'/'+code:'';
function kill(){clearInterval(hbT);clearTimeout(joinT);TR.stop()}
function pub(k,d){TR.pub(base(),k,JSON.stringify(Object.assign({_id:cid+'.'+lauf+'.'+(++seq),_f:cid},d)))}   // U2: lauf = Kennung dieses Seitenaufrufs
async function connect(kanaele,onMsg){
  const f=await TR.start(base(),kanaele,onMsg);
  if(f==='alt')return null;
  if(f){set('error',f);return false}
  return true;
}

/* ---------- Ersteller ---------- */
async function host(again){
  if(!again)tw=false;kill();Net.role='host';if(!again||!code)code=rand();save();set('connecting');
  if(!again){peers={};seats={}}else if(!Object.keys(seats).length){const s=ls.get('net-'+opt.game);if(s&&s.seats)seats=s.seats}
  const ok=await connect(['h'],(k,d)=>{
    const p=peers[d._f];
    if(d.t==='hello'||(d.t==='hb'&&!p)){
      if(p){p.seen=Date.now();p.name=String(d.name||p.name).slice(0,16);
        /* U2 B: Gast hat neu verbunden → Platz bestätigen. Josef 24.12.: auch den Spielstand neu schicken („join“) – wer die Seite
           schnell neu geladen hat, blieb sonst in „Verbinde mit dem Gastgeber“ hängen */
        if(d.t==='hello'){pub(kanalG(d._f),{t:'seat',seat:p.seat,code});emit('join',info(p))}return}
      let s=seats[d._f];
      if(s===undefined){const used=Object.values(seats);s=1;while(used.includes(s))s++;
        if(s>(opt.max||1)){pub(kanalG(d._f),{t:'full'});return}
        seats[d._f]=s;save()}
      peers[d._f]={cid:d._f,name:String(d.name||'Gast').slice(0,16),seat:s,seen:Date.now()};
      pub(kanalG(d._f),{t:'seat',seat:s,code});set('connected');emit('join',info(peers[d._f]));return}
    if(d.t==='bye'){if(p){delete peers[d._f];set(Object.keys(peers).length?'connected':'waiting');emit('leave',info(p))}return}
    if(p){p.seen=Date.now();if(d.t!=='hb')emit('msg',d,info(p))}
  });
  if(Net.role!=='host'||ok===null)return;
  if(!ok){hbT=setInterval(()=>{if(Net.role==='host'&&state==='error')host(true)},HB*3);return}
  set(Object.keys(peers).length?'connected':'waiting');
  hbT=setInterval(()=>{
    pub('g',{t:'hb'});
    const now=Date.now();
    for(const k in peers)if(now-peers[k].seen>DEAD){const p=peers[k];delete peers[k];set(Object.keys(peers).length?'connected':'waiting');emit('leave',info(p))}
  },HB);
}
const info=p=>({cid:p.cid,name:p.name,seat:p.seat});

/* ---------- Mitspieler ---------- */
async function join(c,fromSetup){
  if(!fromSetup)tw=false;kill();Net.role='guest';code=c;save();set('connecting');lastHost=0;
  const hello=()=>pub('h',{t:'hello',name:myName()});
  const ok=await connect(['g',kanalG(cid)],(k,d)=>{
    lastHost=Date.now();
    if(d.t==='seat'){clearTimeout(joinT);Net.seat=d.seat;const was=state;set('connected');if(was!=='connected')emit('join',{seat:d.seat});return}
    if(d.t==='full'){clearTimeout(joinT);Net.role=null;save();kill();return set('error','Das Spiel ist schon voll.')}
    if(d.t==='hb'){if(state!=='connected')hello();return}
    if(d.t==='bye'){Net.role=null;save();kill();set('error','Der Gastgeber hat das Spiel beendet.');emit('leave',null);return}
    if(state!=='connected')hello();
    emit('msg',d,null);
  });
  if(Net.role!=='guest'||ok===null)return;
  if(!ok){hbT=setInterval(()=>{if(Net.role==='guest'&&state==='error')join(code,true)},HB*3);return}
  hello();
  /* U2 D: nach 45 s nicht aufgeben – Rolle und net-<spiel> bleiben, es wird im Hintergrund weiter versucht (hello alle 4 s);
     ablauf.js zeigt dazu „Nochmal versuchen“. Kommt der Gastgeber, geht es von selbst weiter. */
  joinT=setTimeout(()=>{if(state!=='connected'&&Net.role==='guest')set('error','Der Gastgeber ist gerade nicht im Spiel. Wir versuchen es weiter – das Spiel geht von selbst los, sobald er da ist.')},tw?45000:JOINWAIT);
  hbT=setInterval(()=>{
    pub('h',{t:state==='connected'&&!(opt.da&&!opt.da())?'hb':'hello',name:myName()});   // verbunden, aber noch kein Spielstand: weiter fragen
    if(state==='connected'&&lastHost&&Date.now()-lastHost>DEAD)set('lost');
    else if(state==='lost'&&Date.now()-lastHost<DEAD)set('connected');
  },HB);
}
function leave(){tw=false;
  const war=Net.role;
  if(war==='host'){pub('g',{t:'bye'});const b=base();setTimeout(()=>{if(TR.ende)TR.ende(b)},3000)}else if(war==='guest')pub('h',{t:'bye'});
  setTimeout(()=>{if(!Net.role)kill()},300);Net.role=null;Net.seat=0;peers={};seats={};save();set('off');emit('leave',null);
}

/* ---------- Start ---------- */
function myName(){const n=ls.get('net-name');return (n&&String(n).trim())||(opt&&opt.name&&opt.name())||'Gast'}
const VER=166;
function ui(){}   // Anzeige macht ablauf.js (Spielvorbereitung, Pause, Menü)
let neuT=0;
function neu(){if(!Net.role||!code)return;if(TR.neu)TR.neu();Net.role==='host'?host(true):join(code,true)}
function hinweis(t){   // kleiner Hinweis oben, verschwindet von selbst
  let d=document.getElementById('net-hinweis');
  if(!d){d=document.createElement('div');d.id='net-hinweis';d.setAttribute('role','status');d.style.cssText='position:fixed;left:50%;top:50px;transform:translateX(-50%);z-index:89;background:#0c2340;color:#fff;border-radius:14px;padding:6px 14px;font:500 16px Atkinson Hyperlegible Next,system-ui,sans-serif;box-shadow:0 3px 14px #0006;pointer-events:none';document.body.appendChild(d)}
  d.textContent=t;clearTimeout(hinweis.t);hinweis.t=setTimeout(()=>d.remove(),2500);
}
function setup(o){
  opt=o;
  const s=ls.get('net-'+o.game);
  if(s&&s.code){code=s.code;tw=!!s.tisch;tc=s.tc||((ls.get('tisch')||{}).code)||'';s.role==='host'?host(true):join(s.code,true)}
  /* U2 B: nach dem Zurückkommen in die App IMMER frisch verbinden (nach Android-Schlaf wirken Verbindungen oft noch „verbunden“, sind aber tot) */
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState!=='visible'||!Net.role)return;
    if(Date.now()-neuT<3000)return;neuT=Date.now();
    hinweis('Verbinde neu …');neu();
  });
}
const Net=window.Net={role:null,seat:0,cid,get name(){return myName()},
  setup,on:(e,f)=>{(H[e]=H[e]||[]).push(f)},
  send(d){if(Net.role==='host')pub('g',d);else if(Net.role==='guest')pub('h',d)},
  nochmal(){hinweis('Verbinde neu …');neu()},
  get connected(){return state==='connected'},get state(){return state},get fehler(){return err},VER,leave,
  get peers(){return Object.values(peers).map(info)}};
})();
