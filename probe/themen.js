/* Themen (Josef 21.12.2026): 37 Themen, beim Start eines Spiels zufällig oder fest (Mein Bereich, localStorage 'themenwahl').
   Am Tisch gilt das Thema des Gastgebers (tisch.js schreibt 'thema-tisch'). Die Bayerische Alm ist das normale Aussehen.
   Ein Thema = Name, Farbton (h: Himmel/Kopfzeile/Karten, g: Boden/Tisch), Sättigung s und 12 Figuren in der Reihenfolge NAMEN.
   Die Hauptfigur (gams) ist immer etwas Lebendiges, nie ein Ding (Josef 1.1.2027).
   Farben werden nur im Farbton gedreht, die Helligkeit bleibt – so bleibt alles lesbar. Muss VOR figuren.js geladen werden. */
(()=>{
const NAMEN=['brezn','zapfen','radieschen','wurm','gams','flieger','kisten','schiff','wuerfel','muehle','chips','zauberhut'];
const T=[
 ['alm','Bayerische Alm',0,0,1,''],
 ['see','Sommer am See',196,95,1,'🍦 🩴 🍉 🐟 🦆 🪁 🧺 ⛵ 🏖️ 🌞 🕶️ 👒'],
 ['herbst','Herbst',24,40,1,'🍁 🌰 🍄 🐛 🦔 🍂 🎃 🛶 🌽 🍎 🐿️ 🧣'],
 ['fruehling','Frühling',320,105,.85,'🌷 🌼 🍓 🐛 🐇 🦋 🧺 🛶 🐝 🌸 🐞 👒'],
 ['japan','Japan',350,150,.8,'🍙 🍵 🍣 🐉 🦊 🎏 🏮 ⛩️ 🌸 🎋 🍡 👘'],
 ['piraten','Piraten',205,35,.9,'🪙 💣 🍌 🐙 🐒 🦜 🧰 ⛵ 🗺️ ⚓ 💎 🎩'],
 ['weltraum','Weltraum',255,275,1,'⭐ 🪐 🌙 👾 👨‍🚀 🚀 🛰️ 🛸 ☄️ 🌍 🔭 👽'],
 ['western','Wilder Westen',28,32,.75,'🌵 🪙 🌶️ 🐍 🐎 🦅 🛢️ 🚂 🤠 🔔 🥾 ⭐'],
 ['dschungel','Dschungel',145,110,1,'🍌 🥥 🍍 🐍 🐒 🦜 🛖 🛶 🐯 🌴 🐸 🗿'],
 ['unterwasser','Unterwasser',190,210,1,'🐠 🐚 🦐 🐍 🐢 🐬 ⚓ 🚢 🫧 🐙 🦀 🧜'],
 ['ritter','Ritterburg',265,95,.55,'🛡️ ⚔️ 🍗 🐉 🐴 🦅 🏰 🛶 👑 🔔 🏹 🧙'],
 ['dinos','Dinosaurier',95,70,.8,'🦴 🥚 🌿 🐍 🦖 🦅 🌋 🛶 🦕 🌴 🐊 🪨'],
 ['bauernhof','Bauernhof',100,90,.9,'🥕 🥚 🍅 🪱 🐄 🐓 🌾 🚜 🐖 🐑 🐕 👒'],
 ['zirkus','Zirkus',355,265,1,'🎈 🍿 🍭 🐍 🤹 🕊️ 🎪 🎡 🦁 🐘 🎟️ 🎩'],
 ['fasching','Fasching',290,320,1,'🎉 🎭 🍩 🐛 🤡 🎈 🎁 🎺 🥳 🎊 🍬 👑'],
 ['arcade','80er-Arcade',275,240,1,'🍒 👻 🍓 🐛 👾 🚀 🕹️ 🛸 📼 💾 🎮 🤖'],
 ['italien','Italien',145,140,.85,'🍕 🍝 🍅 🐌 👨‍🍳 🕊️ 🫒 🚤 🍦 ⛲ 🍋 🤌'],
 ['wueste','Wüste',38,30,.85,'🏺 🌵 🫘 🐍 🐫 🦅 ⛺ 🛶 🕌 🧞 💎 👳'],
 ['maerchen','Zauberwald',280,140,.8,'🍄 🔮 🍎 🐉 🦄 🧚 🎁 🛶 🏰 🐸 ✨ 🧙'],
 ['comic','Comic schwarz-weiß',0,0,0,'💥 💬 ⚡ 🐛 🦸 🦇 📦 🚢 ❓ ❗ 💣 🎩'],
 ['suess','Süßigkeiten',330,350,.9,'🍭 🍬 🍒 🐛 🐻 🎈 🍫 🧁 🍩 🍪 🍨 🎂'],
 ['camping','Camping',210,105,.7,'🔥 🌲 🍄 🐛 🦝 🦉 ⛺ 🛶 🔦 🧭 🌭 🥾'],
 ['roboter','Zukunft',185,230,.75,'🔋 ⚙️ 💡 🐛 🤖 🛸 📦 🚀 🔩 🧲 💾 🦾'],
 ['baeckerei','Bäckerei',30,28,.7,'🥨 🥐 🍞 🐛 👩‍🍳 🕊️ 🧺 🛶 🧁 🍰 🍪 🥖'],
 ['polar','Polarwelt',200,195,.6,'🐟 ❄️ 🦐 🪱 🐧 🦅 🧊 🚢 🐻‍❄️ ⛄ 🦭 🧤'],
 ['krimi','Krimi',225,220,.3,'🔍 🕵️ 🗝️ 🐍 🐕 🦉 🧳 🚓 🔦 💎 📰 🎩'],
 ['bahn','Eisenbahn',5,100,.7,'🎫 🚦 🍎 🐛 🧑‍✈️ 🕊️ 🧳 🚃 🔔 🛤️ ⏰ 🧢'],
 ['wikinger','Wikinger',215,150,.55,'🪓 🛡️ 🍗 🐉 🧔 🦅 🛢️ ⛵ ⚔️ 🔔 🐺 👑'],
 ['safari','Safari',35,48,.9,'🍌 🥥 🌿 🐍 🦁 🦩 🚙 🛶 🦒 🐘 🦓 👒'],
 ['hawaii','Südsee',178,165,1,'🌺 🥥 🍍 🐠 🏄 🦜 🗿 ⛵ 🌴 🐚 🍹 🌋'],
 ['zauberschule','Zauberschule',250,285,.7,'✨ 🔮 🧪 🐍 🧙 🦉 📚 🛶 🪄 🐈‍⬛ 🕯️ 🎩'],
 ['bergwerk','Goldgräber',32,22,.6,'🪙 💎 🥕 🪱 👷 🦇 🛒 🚂 🪨 🔦 🧨 👷'],
 ['mexiko','Fiesta',15,165,1,'🌮 🌶️ 🥑 🐍 🦙 🦜 🪅 🛶 🌵 🎸 🌽 👒'],
 ['disco','Disco',300,265,1,'🎵 🪩 🍹 🐛 🕺 🎈 📻 🚀 🎤 🎸 🎧 🕶️'],
 ['spielzeug','Spielzeugland',45,210,.95,'🧩 🎲 🍭 🐛 🐻 🪁 🎁 🚂 🪀 🤖 🚗 🎩'],
 ['eulen','Nachtwald',240,160,.55,'🌰 🍄 🫐 🐛 🦉 🦇 🛖 🛶 🌙 🌲 🦊 ⭐'],
 ['stadt','Großstadt',218,215,.35,'🚕 🚦 🍔 🐀 🐈 🚁 🏢 🚇 🏙️ ☕ 🗽 🧢'],
];
const THEMEN=T.map(([id,name,h,g,s,e])=>({id,name,h,g,s,f:e?e.split(' '):[]}));
const BY=Object.fromEntries(THEMEN.map(t=>[t.id,t]));
const ls={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch(x){return null}}};
const seite=location.pathname.split('/').pop()||'index.html';
const spielseite=!['index.html','hilfe.html','spielebuch.html'].includes(seite);
const zufall=()=>THEMEN[Math.floor(Math.random()*THEMEN.length)].id;
/* Was der Gastgeber für den Tisch nimmt: sein festes Thema, sonst ein frisch gezogenes */
const ziehen=()=>{const w=ls.get('themenwahl');return BY[w]?w:zufall()};
function waehle(){
  if(!spielseite)return 'alm';
  if(BY[window.THEMA_FEST])return window.THEMA_FEST;   // Seite mit eigener Welt (Looping-Flitzer)
  const t=ls.get('thema-tisch');
  if(t&&t.seite===seite&&BY[t.thema]&&ls.get('tisch'))return t.thema;
  const w=ls.get('themenwahl');if(BY[w])return w;
  let alt=null;try{const n=performance.getEntriesByType('navigation')[0];if(n&&n.type!=='navigate')alt=sessionStorage.getItem('thema:'+seite)}catch(x){}
  /* Gespeicherter Allein-Lauf (Josef 27.12.): nach der Pause bleibt es beim selben Thema, auch wenn die Seite neu geladen wird */
  try{if([...Array(localStorage.length).keys()].some(i=>{const k=localStorage.key(i);return k.startsWith('solo-lauf:'+seite.replace(/\.html$/,''))}))
    alt=localStorage.getItem('thema-lauf:'+seite)||alt}catch(x){}
  const id=BY[alt]?alt:zufall();try{sessionStorage.setItem('thema:'+seite,id);localStorage.setItem('thema-lauf:'+seite,id)}catch(x){}
  return id;
}
const id=waehle(),th=BY[id],an=id!=='alm';

/* ---------- Farben umrechnen: Farbton des Themas, gleiche Helligkeit ---------- */
const lum=c=>{const f=v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4;return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
function hsl(r,g,b){r/=255;g/=255;b/=255;const M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m,l=(M+m)/2;if(!d)return[0,0,l];
  const s=d/(1-Math.abs(2*l-1)),h=M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4;return[h*60,s,l]}
function rgb(h,s,l){const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1))))};return[f(0),f(8),f(4)]}
const merk=new Map();
/* art: '' = nach Ursprungsfarbe (grün → Boden, blau/lila → Himmel, Rest bleibt), 'h'/'g' = erzwingen, 'holz' = auch Braun */
function ton(farbe,art=''){
  if(!an)return farbe;const k=art+farbe;if(merk.has(k))return merk.get(k);
  let c,a='';let m;
  if((m=/^#([0-9a-f]{3,8})$/i.exec(farbe))){let x=m[1];if(x.length<6)x=[...x].map(z=>z+z).join('');c=[0,2,4].map(i=>parseInt(x.slice(i,i+2),16));a=x.slice(6,8)}
  else if((m=/^rgba?\(([^)]+)\)$/i.exec(farbe))){const p=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);c=p.slice(0,3);if(p.length>3)a=Math.round(p[3]*255).toString(16).padStart(2,'0')}
  let neu=farbe;
  if(c){const [h,s,l]=hsl(...c);let ziel=null;
    if(s>=.18){if(art==='h')ziel=th.h;else if(art==='g')ziel=th.g;else if(h>=70&&h<170)ziel=th.g;else if(h>=170&&h<345)ziel=th.h;else if(art==='holz'&&h>=15&&h<50)ziel=th.g}
    if(ziel!==null){const Y=lum(c),ns=Math.min(1,s*th.s);let u=0,o=1;for(let i=0;i<14;i++){const mi=(u+o)/2;if(lum(rgb(ziel,ns,mi))<Y)u=mi;else o=mi}
      neu='#'+rgb(ziel,ns,(u+o)/2).map(v=>v.toString(16).padStart(2,'0')).join('')+a}}
  merk.set(k,neu);return neu;
}
const FARBE=/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi;
/* ---------- Seiten-Aussehen (CSS) umfärben ---------- */
function css(text,holz){
  return text.replace(/([^{}]+)\{([^{}]*)\}/g,(all,sel,body)=>{
    if(/\.(kc|pc)(?![\w-])/.test(sel)&&!/rueck/.test(sel))return all;   // Kartenbilder bleiben, wie sie sind
    const kopf=/(^|[\s,}])header\b/.test(sel);
    return sel+'{'+body.replace(/(^|;)(\s*)(background[\w-]*|box-shadow|border(?:-[a-z]+)?|fill|stroke|--[\w-]+)(\s*:)([^;]+)/g,(d,v,w,name,dp,wert)=>{
      const art=name==='--band'||name==='--hf'||(kopf&&name.startsWith('background'))?'h':name.startsWith('--felt')?'g':holz?'holz':'';
      return v+w+name+dp+wert.replace(FARBE,f=>ton(f,art))})+'}';
  });
}
const fertig=new WeakSet();
function faerben(){
  const holz=document.body&&document.body.hasAttribute('data-holz');
  document.querySelectorAll('link[rel=stylesheet][href$=".css"]:not([href="ui.css"])').forEach(l=>{if(fertig.has(l))return;fertig.add(l);   // z. B. vier-gewinnt.css
    fetch(l.href).then(r=>r.text()).then(t=>{const s=document.createElement('style');fertig.add(s);s.textContent=css(t,holz);l.after(s)}).catch(()=>{})});
  document.querySelectorAll('style').forEach(s=>{if(fertig.has(s))return;fertig.add(s);s.textContent=css(s.textContent,holz)});
}
/* Canvas-Spiele: jede Farbe, die gemalt wird, läuft durch ton() */
function canvas(cx){
  if(!an||window.Welt)return;const P=CanvasRenderingContext2D.prototype;   // eigene Welt malt ihre Farben selbst
  for(const k of ['fillStyle','strokeStyle']){const d=Object.getOwnPropertyDescriptor(P,k);
    Object.defineProperty(cx,k,{configurable:true,get(){return d.get.call(this)},set(v){d.set.call(this,typeof v==='string'?ton(v):v)}})}
  cx.createLinearGradient=function(...a){const g=P.createLinearGradient.apply(this,a),add=g.addColorStop.bind(g);g.addColorStop=(o,c)=>add(o,ton(c));return g};
}
const zeichen=n=>th.f[NAMEN.indexOf(n)]||'';
/* Figur als Emoji mittig auf eine Zeichenfläche (g = Größe in Pixel, spiegeln = nach rechts schauen) */
function male(cx,n,x,y,g,spiegeln){cx.save();cx.translate(x,y);if(spiegeln)cx.scale(-1,1);cx.font=`${g}px system-ui,sans-serif`;cx.textAlign='center';cx.textBaseline='middle';
  cx.fillStyle='#000';cx.fillText(zeichen(n),0,g*.06);cx.restore()}
/* „Nochmal“ im Allein-Spiel → anderes Thema (nur bei „Zufällig“). Alle anderen Spiele behalten ihr Thema, auch bei neuer Runde
   und „Nochmal“ (Josef 25.12.: wirkte wie ein Fehler, und alle Handys luden neu). Die Farben werden beim Laden gesetzt,
   darum lädt die Seite kurz neu. Am Tisch nie: dort riss dabei die Verbindung ab. */
let wechselt=false;
function neueRunde(){
  if(!spielseite||wechselt)return wechselt;
  if(window.Ablauf&&Ablauf.tisch)return false;
  if(BY[ls.get('themenwahl')])return false;
  wechselt=true;
  let neu;do neu=zufall();while(neu===id);
  try{sessionStorage.setItem('thema:'+seite,neu);localStorage.setItem('thema-lauf:'+seite,neu);localStorage.removeItem('thema-tisch')}catch(x){}
  setTimeout(()=>location.reload(),700);
  return true;
}
window.Themen={LISTE:THEMEN,NAMEN,id,an,name:th.name,ziehen,neueRunde,ton,canvas,zeichen,male};

if(an){
  const R=document.documentElement;R.dataset.thema=id;
  R.style.setProperty('--t-s1',`"${th.f[0]}"`);R.style.setProperty('--t-s2',`"${th.f[1]}"`);
  R.style.setProperty('--t-wuerfel',ton('#eef3fb','h'));
  const extra=document.createElement('style');   // Kartenrücken mit Figur des Themas
  extra.textContent='html[data-thema] .kc.rueck{position:relative}html[data-thema] .kc.rueck::after,html[data-thema] .kt-mfan i:last-child::after{content:var(--t-s1);position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:22px}html[data-thema] .kt-mfan i:last-child::after{font-size:11px}html[data-thema] .dz button:not(.h){background:color-mix(in srgb,var(--t-wuerfel) 30%,var(--card))}';
  document.head.appendChild(extra);fertig.add(extra);
  const los=()=>{faerben();const m=document.querySelector('meta[name=theme-color]');if(m)m.content=ton(m.content,'h');
    new MutationObserver(faerben).observe(document.head,{childList:true})};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',los);else los();
}
})();
