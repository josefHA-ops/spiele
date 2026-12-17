/* Live mitsehen (Plan Spiele-Optimierung, Teil A) – auf allen Spielseiten nach ablauf.js laden.
   Live.zug(i)              wer ist dran (Index in Ablauf.setup.spieler, -1 = keiner) → Zeile „Steffi ist dran“, Rand + Banner „Du bist dran!“
   Live.ereignis(text)      Ereignis-Zeile (Gastgeber bzw. allein) – geht an alle Handys, Antippen zeigt die letzten 20
   Live.gross(text,{emoji,konfetti,farbe})   große Ansage bei allen (z. B. „Klopf!“, „KNIFFEL!“)
   Live.konfetti()          nur hier · Live.viel = Animationen „viel“ (Menü ☰, im Account gemerkt)
   Text-Chat am Tisch (Plan I4): Knopf 💬 in der Leiste, Nachrichten poppen kurz bei allen auf; Verlauf nur solange
   der Tisch offen ist (sessionStorage, nicht im Account/Firebase gespeichert). Läuft über die bestehende Tisch-Verbindung.
   Kein Ton, keine Vibration (Josef 16.12.). */
(()=>{
const ls={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const FARBEN=['#e5383b','#1e88e5','#2e9d4a','#e0a100','#8e44ad','#ef6c00'];
const EMOJI=['👏','😂','😱','🔥','👍','🙈'];
const A=()=>window.Ablauf;
const tisch=()=>A()&&A().tisch;
let log=[],bar=null,rand=null,altZug=null,key='';
const CSS=`
#live-bar{position:sticky;top:0;z-index:40;display:flex;align-items:center;gap:8px;min-height:42px;padding:4px 10px;background:#0c2340;color:#fff;font:600 16px/1.2 Fredoka,system-ui,sans-serif}
#live-bar .zug{flex:none;max-width:45%;padding:4px 10px;border-radius:16px;background:#ffffff26;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#live-bar .ev{flex:1;min-width:0;border:0;background:none;color:#fff;font:500 15px/1.25 Fredoka,system-ui,sans-serif;text-align:left;padding:4px 0;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.92}
#live-bar .emo{flex:none;border:0;background:#ffffff26;border-radius:16px;min-width:40px;min-height:34px;font-size:18px;cursor:pointer}
#live-emos{position:fixed;right:8px;z-index:80;display:flex;gap:4px;background:#0c2340;border-radius:24px;padding:6px;box-shadow:0 4px 18px #0006}
#live-emos button{border:0;background:none;font-size:28px;min-width:44px;min-height:44px;cursor:pointer}
#live-rand{position:fixed;inset:0;z-index:30;pointer-events:none;box-shadow:inset 0 0 0 6px var(--f),inset 0 0 26px var(--f);opacity:0;transition:opacity .3s}
#live-rand.an{opacity:1}
.live-pop{position:fixed;left:50%;top:38%;z-index:90;transform:translate(-50%,-50%);pointer-events:none;text-align:center;font:700 42px/1.1 Fredoka,system-ui,sans-serif;color:#fff;background:var(--f,#0c2340);padding:18px 28px;border-radius:24px;box-shadow:0 10px 40px #0008;max-width:90vw}
.live-pop small{display:block;font-size:18px;font-weight:500;opacity:.9;margin-top:4px}
.live-pop i{display:block;font-style:normal;font-size:84px;line-height:1}
.live-pop.anim{animation:livepop 1.6s ease forwards}
.live-pop.anim i{animation:klopf .35s ease-in 3}
.live-pop.still{animation:livefade 1.6s linear forwards}
@keyframes livepop{0%{transform:translate(-50%,-50%) scale(.3);opacity:0}15%{transform:translate(-50%,-50%) scale(1.08);opacity:1}25%{transform:translate(-50%,-50%) scale(1)}80%{opacity:1}100%{opacity:0}}
@keyframes livefade{0%,80%{opacity:1}100%{opacity:0}}
@keyframes klopf{0%{transform:translateY(-18px) rotate(-8deg)}70%{transform:translateY(6px) rotate(0)}100%{transform:translateY(0)}}
.live-emo{position:fixed;z-index:85;pointer-events:none;font:600 15px Fredoka,system-ui,sans-serif;color:#fff;text-align:center;animation:emoauf 2.4s ease-out forwards}
.live-emo i{display:block;font-style:normal;font-size:54px;line-height:1}
.live-emo span{background:#0c2340cc;border-radius:10px;padding:1px 8px}
@keyframes emoauf{0%{transform:translateY(30px) scale(.5);opacity:0}15%{transform:translateY(0) scale(1.1);opacity:1}80%{opacity:1}100%{transform:translateY(-120px);opacity:0}}
.live-kf{position:fixed;top:-20px;z-index:95;width:10px;height:14px;pointer-events:none;animation:kf linear forwards}
@keyframes kf{to{transform:translateY(110vh) rotate(720deg)}}
#live-log{position:fixed;inset:0;z-index:96;background:#0008;display:flex;align-items:flex-end;justify-content:center;font:16px/1.4 Fredoka,system-ui,sans-serif}
#live-log>div{background:#0c2340;color:#fff;width:100%;max-width:520px;max-height:75vh;overflow:auto;border-radius:22px 22px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom))}
#live-log h3{margin:0 0 8px;font-size:22px}#live-log ol{margin:0 0 12px;padding-left:22px}#live-log li{margin:0 0 4px}
#live-log li small{opacity:.6;margin-right:6px}
#live-log button{width:100%;min-height:48px;border-radius:24px;border:0;background:#fff;color:#0c2340;font:600 18px Fredoka,system-ui,sans-serif;cursor:pointer}
#live-bar .chat{flex:none;position:relative;border:0;background:#ffffff26;border-radius:16px;min-width:40px;min-height:34px;font-size:18px;cursor:pointer;color:#fff}
#live-bar .chat b{position:absolute;top:-4px;right:-4px;min-width:18px;height:18px;border-radius:9px;background:#e5383b;font:700 12px/18px system-ui;padding:0 4px}
#live-chat{position:fixed;inset:0;z-index:96;background:#0008;display:flex;align-items:flex-end;justify-content:center;font:16px/1.4 Fredoka,system-ui,sans-serif}
#live-chat>div{background:#0c2340;color:#fff;width:100%;max-width:520px;max-height:80vh;display:flex;flex-direction:column;border-radius:22px 22px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom))}
#live-chat h3{margin:0 0 6px;font-size:22px;display:flex;justify-content:space-between;align-items:center}
#live-chat h3 button{border:0;background:#ffffff26;color:#fff;border-radius:18px;min-width:44px;min-height:40px;font-size:20px;cursor:pointer}
#live-chat .ls{flex:1;overflow:auto;min-height:80px;margin:0 0 10px}
#live-chat .m{margin:0 0 6px;padding:6px 10px;border-radius:14px;background:#ffffff1f;max-width:85%;word-wrap:break-word}
#live-chat .m.ich{margin-left:auto;background:#1e88e5}
#live-chat .m small{display:block;opacity:.7;font-size:13px}
#live-chat form{display:flex;gap:8px}
#live-chat input{flex:1;min-width:0;min-height:48px;border:0;border-radius:24px;padding:0 14px;font:18px Fredoka,system-ui,sans-serif}
#live-chat form button{min-width:84px;min-height:48px;border:0;border-radius:24px;background:#fff;color:#0c2340;font:600 18px Fredoka,system-ui,sans-serif;cursor:pointer}
.live-msg{position:fixed;left:50%;top:96px;transform:translateX(-50%);z-index:88;max-width:88vw;background:#0c2340;color:#fff;border-radius:16px;padding:8px 14px;box-shadow:0 6px 24px #0007;font:500 17px/1.3 Fredoka,system-ui,sans-serif;pointer-events:none;animation:livefade 3.5s linear forwards}
.live-msg b{display:block;font-size:13px;opacity:.75}
@media(prefers-reduced-motion:reduce){.live-pop.anim,.live-pop.anim i,.live-emo,.live-kf{animation-duration:.01s}}`;
function ui(){
  if(bar)return;
  const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  bar=document.createElement('div');bar.id='live-bar';
  bar.innerHTML=`<span class="zug" hidden></span><button class="ev" aria-label="Letzte Züge anzeigen">–</button>${tisch()?'<button class="emo" aria-label="Reaktion senden">😊</button><button class="chat" aria-label="Chat">💬</button>':''}`;
  const h=document.querySelector('header');if(h)h.after(bar);else document.body.prepend(bar);
  bar.querySelector('.ev').onclick=zeigLog;
  const e=bar.querySelector('.emo');if(e)e.onclick=emoLeiste;
  const c=bar.querySelector('.chat');if(c)c.onclick=chatAuf;
  const tp=document.getElementById('tisch-pill');if(tp){bar.appendChild(tp);tp.innerHTML=tp.innerHTML.replace('‹ ','')}
  rand=document.createElement('div');rand.id='live-rand';document.body.appendChild(rand);
  zeigEv();
}
const farbe=i=>(Live.farben||FARBEN)[((i%6)+6)%6];
const viel=()=>ls.get('animationen')!=='wenig';
const ichBin=x=>tisch()?x.cid===Net.cid:x.art==='mensch';
function menschenHier(){const su=A()&&A().setup;return su?su.spieler.filter(ichBin).length:0}

/* ---------- wer ist dran ---------- */
function zug(i){
  ui();
  const su=A()&&A().setup,z=bar.querySelector('.zug');
  if(!su||i==null||i<0||!su.spieler[i]||A().phase==='prep'||A().phase==='ende'){z.hidden=true;rand.classList.remove('an');altZug=null;return}
  const x=su.spieler[i],ich=ichBin(x),mehrere=menschenHier()>1;
  z.hidden=false;z.style.background=farbe(i);
  z.innerHTML=ich&&!mehrere?'Du bist dran':`<b>${esc(x.name)}</b> ist dran`;
  rand.style.setProperty('--f',farbe(i));rand.classList.toggle('an',ich);
  const k=i+'|'+(A().setup.runde||1);
  if(ich&&altZug!==k&&!A().pausiert)pop(mehrere?`${esc(x.name)} ist dran!`:'Du bist dran!',{farbe:farbe(i),klein:mehrere?'Handy weitergeben':'',dran:1});
  altZug=k;
}
let popBis=0;
function pop(text,o){
  o=o||{};
  const jetzt=Date.now();
  if(o.dran&&popBis>jetzt){setTimeout(()=>pop(text,o),popBis-jetzt+50);return}
  if(!o.dran)popBis=jetzt+1800;
  document.querySelectorAll('.live-pop.dran').forEach(x=>x.remove());
  if(o.dran)o.zusatz='dran';
  const d=document.createElement('div');d.className='live-pop '+(viel()?'anim':'still')+(o.zusatz?' dran':'');
  d.style.setProperty('--f',o.farbe||'#0c2340');
  d.innerHTML=`${o.emoji?`<i>${esc(o.emoji)}</i>`:''}${text}${o.klein?`<small>${esc(o.klein)}</small>`:''}`;
  document.body.appendChild(d);setTimeout(()=>d.remove(),1700);
  if(o.konfetti)konfetti();
}
function konfetti(){
  if(!viel())return;
  for(let k=0;k<70;k++){const s=document.createElement('i');s.className='live-kf';
    s.style.left=Math.random()*100+'vw';s.style.background=FARBEN[k%6];s.style.animationDuration=(1.6+Math.random()*1.6)+'s';s.style.animationDelay=Math.random()*.5+'s';
    document.body.appendChild(s);setTimeout(()=>s.remove(),4000)}
}

/* ---------- Ereignis-Zeile ---------- */
function zeigEv(){if(!bar)return;const e=bar.querySelector('.ev');const l=log[log.length-1];e.textContent=l?l.text:'Hier steht, was gerade passiert.'}
function speichern(){if(!tisch()||A().host)ls.set('live-log:'+location.pathname,log)}
function ereignis(text){
  if(tisch()&&!A().host)return;
  ui();log.push({t:Date.now(),text:String(text)});if(log.length>20)log=log.slice(-20);speichern();zeigEv();
  if(tisch())Net.send({t:'_ev',text:String(text)});
}
function zeigLog(){
  const d=document.createElement('div');d.id='live-log';
  const zeit=t=>new Date(t).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'});
  d.innerHTML=`<div><h3>Letzte Züge</h3>${log.length?`<ol reversed>${log.slice().reverse().map(x=>`<li><small>${zeit(x.t)}</small>${esc(x.text)}</li>`).join('')}</ol>`:'<p>Noch nichts passiert.</p>'}<button>Schließen</button></div>`;
  d.onclick=e=>{if(e.target===d||e.target.tagName==='BUTTON')d.remove()};document.body.appendChild(d);
}
function neu(){log=[];speichern();zeigEv();altZug=null;if(tisch()&&A().host)Net.send({t:'_log',log})}
function gross(text,o){
  if(tisch()&&!A().host)return;
  pop(esc(text),o);if(tisch())Net.send({t:'_gross',text:String(text),o:o||{}});
}

/* ---------- Emoji-Reaktionen (nur am Tisch) ---------- */
function emoLeiste(){
  let l=document.getElementById('live-emos');if(l){l.remove();return}
  l=document.createElement('div');l.id='live-emos';l.style.top=(bar.getBoundingClientRect().bottom+6)+'px';
  l.innerHTML=EMOJI.map(e=>`<button aria-label="${e}">${e}</button>`).join('');
  l.onclick=e=>{const b=e.target.closest('button');if(!b)return;l.remove();const m=b.textContent;
    zeigEmo(m,'Du');Net.send(A().host?{t:'_emo',e:m,n:Net.name,von:Net.cid}:{t:'_emo',e:m})};
  document.body.appendChild(l);
}
function zeigEmo(e,name){
  if(!EMOJI.includes(e))return;
  const d=document.createElement('div');d.className='live-emo';d.style.left=(10+Math.random()*70)+'vw';d.style.top=(45+Math.random()*25)+'vh';
  d.innerHTML=`<i>${e}</i><span>${esc(name)}</span>`;document.body.appendChild(d);setTimeout(()=>d.remove(),2500);
}

/* ---------- Text-Chat am Tisch (Plan I4) ---------- */
const CHAT='live-chat';
let chat=[],ungelesen=0;
function chatLaden(){const c=(()=>{try{return JSON.parse(sessionStorage.getItem(CHAT))}catch(e){return null}})();
  const code=(ls.get('tisch')||{}).code||'';chat=c&&c.code===code?c.m:[];}
function chatMerken(){try{sessionStorage.setItem(CHAT,JSON.stringify({code:(ls.get('tisch')||{}).code||'',m:chat.slice(-50)}))}catch(e){}}
function badge(){const b=bar&&bar.querySelector('.chat');if(b)b.innerHTML='💬'+(ungelesen?`<b>${ungelesen>9?'9+':ungelesen}</b>`:'')}
function chatNeu(x,n,von){
  x=String(x||'').slice(0,200).trim();if(!x)return;
  const ich=von===Net.cid;chat.push({t:Date.now(),n:String(n||'').slice(0,16),x,ich});chatMerken();
  const o=document.getElementById('live-chat');
  if(o)zeigChat(o);
  else if(!ich){ungelesen++;badge();
    document.querySelectorAll('.live-msg').forEach(m=>m.remove());
    const d=document.createElement('div');d.className='live-msg';d.innerHTML=`<b>${esc(n)}</b>${esc(x)}`;document.body.appendChild(d);setTimeout(()=>d.remove(),3600)}
}
function zeigChat(o){const l=o.querySelector('.ls');
  l.innerHTML=chat.length?chat.map(m=>`<div class="m${m.ich?' ich':''}"><small>${m.ich?'Du':esc(m.n)}</small>${esc(m.x)}</div>`).join(''):'<p style="opacity:.7">Noch keine Nachrichten. Schreib was an alle am Tisch!</p>';
  l.scrollTop=l.scrollHeight}
function chatAuf(){
  ungelesen=0;badge();
  const o=document.createElement('div');o.id='live-chat';
  o.innerHTML=`<div><h3>Chat am Tisch <button aria-label="Schließen">✕</button></h3><div class="ls"></div>
    <form><input maxlength="200" placeholder="Nachricht …" aria-label="Nachricht" enterkeyhint="send"><button>Senden</button></form></div>`;
  o.onclick=e=>{if(e.target===o||e.target.closest('h3 button'))o.remove()};
  o.querySelector('form').onsubmit=e=>{e.preventDefault();const i=o.querySelector('input'),x=i.value.trim().slice(0,200);if(!x)return;i.value='';
    if(A().host){chatNeu(x,Net.name,Net.cid);Net.send({t:'_chat',x,n:Net.name,von:Net.cid})}
    else{chatNeu(x,'Du',Net.cid);Net.send({t:'_chat',x})}};
  document.body.appendChild(o);zeigChat(o);
  if(!matchMedia('(pointer:coarse)').matches)o.querySelector('input').focus();
}

/* ---------- Start (ruft ablauf.js auf) ---------- */
function start(){
  ui();
  if(!tisch()||A().host){log=ls.get('live-log:'+location.pathname)||[];zeigEv()}
  if(!tisch())return;
  chatLaden();
  Net.on('join',()=>{if(A().host)Net.send({t:'_log',log})});
  Net.on('msg',(d,from)=>{
    if(!d||typeof d.t!=='string')return;
    if(d.t==='_emo'){
      if(A().host&&from){zeigEmo(d.e,from.name);Net.send({t:'_emo',e:d.e,n:from.name,von:from.cid});return}
      if(!A().host&&d.von!==Net.cid)zeigEmo(d.e,d.n||'');return}
    if(d.t==='_chat'){   // Gastgeber verteilt, damit alle (auch der Absender-Name) stimmen
      if(A().host&&from){const x=String(d.x||'').slice(0,200);chatNeu(x,from.name,from.cid);Net.send({t:'_chat',x,n:from.name,von:from.cid});return}
      if(!A().host&&d.von!==Net.cid)chatNeu(d.x,d.n,d.von);return}
    if(A().host)return;
    if(d.t==='_ev'){log.push({t:Date.now(),text:d.text});if(log.length>20)log=log.slice(-20);zeigEv()}
    if(d.t==='_log'){log=d.log||[];zeigEv()}
    if(d.t==='_gross')pop(esc(d.text),d.o);
  });
}
const Live=window.Live={zug,ereignis,gross,konfetti,neu,start,farbe,pop,
  get viel(){return viel()},farben:null};
})();
