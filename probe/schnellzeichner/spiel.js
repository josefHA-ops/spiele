/* Schnellzeichner: einer zeichnet einen Begriff, die anderen raten. Wer schneller ist, bekommt mehr Punkte. */
(()=>{
const FARBEN=['#1a1a1a','#e5383b','#1e88e5','#2e9d4a','#f4a81a','#8a5a30'],MAX=6000;
const alle=z=>[...Array(z.punkte.length).keys()];
const norm=s=>String(s).toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z0-9]/g,'');
let farbe=FARBEN[0],breit=12,zeigWort=false;
function runde(z,api){
  Object.assign(z,{phase:'bereit',maler:(z.start+z.zug)%z.punkte.length,erraten:[],falsch:[],striche:[],menge:0,laenge:0,loesung:null,g:{wort:api.zieh('zeichnen',window.ZEICHEN_WOERTER)}});
  zeigWort=false;api.uhr(0);
}
let bild=-1;
function fertig(z,api){z.phase='aus';z.loesung=z.g.wort;api.uhr(0);api.sag(z.erraten.length?`Das war: ${z.loesung}`:`Keiner hat's erraten: ${z.loesung}`)}
function treffer(z,i,api){
  const p=Math.max(1,3-z.erraten.length);z.erraten.push({i,p});z.punkte[i]+=p;z.punkte[z.maler]++;api.sag(`${api.nm(i)} hat es erraten (+${p})`);
  if(z.erraten.length>=z.punkte.length-1)fertig(z,api);
}
/* ---------- Zeichenblatt (1000 × 1000 Punkte) ---------- */
function strich(cx,s,ab=0){
  const p=s.p;cx.strokeStyle=cx.fillStyle=s.f;cx.lineWidth=s.b;cx.lineCap=cx.lineJoin='round';
  if(p.length===2){cx.beginPath();cx.arc(p[0],p[1],s.b/2,0,7);cx.fill();return}
  const a=Math.max(0,ab-2);cx.beginPath();cx.moveTo(p[a],p[a+1]);for(let i=a+2;i<p.length;i+=2)cx.lineTo(p[i],p[i+1]);cx.stroke();
}
const blatt=()=>document.getElementById('blatt');
/* ---------- Reinzoomen mit zwei Fingern (Josef 27.12.) ---------- */
let zoom=1,zx=0,zy=0,kneif=null;
const finger=new Map();
function zeigZoom(){
  const c=blatt(),w=c.offsetWidth,h=c.offsetHeight;
  zoom=Math.max(1,Math.min(5,zoom));zx=Math.max(w*(1-zoom),Math.min(0,zx));zy=Math.max(h*(1-zoom),Math.min(0,zy));
  c.style.transform=zoom>1?`translate(${zx}px,${zy}px) scale(${zoom})`:'';
  document.getElementById('zoomaus').hidden=zoom<=1;
}
const zoomAus=()=>{zoom=1;zx=zy=0;zeigZoom()};
function paar(){   // Mitte und Abstand der beiden Finger, bezogen auf den Rahmen
  const [a,b]=[...finger.values()],r=document.getElementById('rahmen').getBoundingClientRect();
  return{x:(a[0]+b[0])/2-r.left-2,y:(a[1]+b[1])/2-r.top-2,d:Math.hypot(a[0]-b[0],a[1]-b[1])||1};
}
function male(z){const c=blatt(),cx=c.getContext('2d');cx.clearRect(0,0,1000,1000);(z.striche||[]).forEach(s=>strich(cx,s))}
let api_=null,z_=null,darfMalen=false,aktuell=null,puffer=[],sendT=0;
function punkt(e){const r=blatt().getBoundingClientRect();return[Math.round(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*1000),Math.round(Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))*1000)]}
function senden(){clearTimeout(sendT);sendT=0;if(puffer.length&&aktuell){api_.funk({k:'pt',id:aktuell,p:puffer});puffer=[]}}
const c=blatt();
c.addEventListener('pointerdown',e=>{e.preventDefault();c.setPointerCapture(e.pointerId);finger.set(e.pointerId,[e.clientX,e.clientY]);
  if(finger.size===2){   // zweiter Finger = zoomen; der eben begonnene Strich war keiner
    if(aktuell){const s=z_.striche[z_.striche.length-1];puffer=[];clearTimeout(sendT);sendT=0;
      if(s&&s.id===aktuell&&s.p.length<24){api_.funk({k:'zur'});male(z_)}aktuell=null}
    const p=paar();kneif={d:p.d,zoom,x:(p.x-zx)/zoom,y:(p.y-zy)/zoom};return}
  if(!darfMalen||finger.size>2||kneif)return;aktuell=Date.now().toString(36);puffer=[];const[x,y]=punkt(e);
  api_.funk({k:'neu',id:aktuell,f:farbe,b:Math.max(3,Math.round(breit/zoom)),p:[x,y]});male(z_)});
c.addEventListener('pointermove',e=>{if(finger.has(e.pointerId))finger.set(e.pointerId,[e.clientX,e.clientY]);
  if(kneif){if(finger.size===2){const p=paar();zoom=Math.max(1,Math.min(5,kneif.zoom*p.d/kneif.d));
    zx=p.x-kneif.x*zoom;zy=p.y-kneif.y*zoom;zeigZoom()}return}
  if(!darfMalen||!aktuell||!e.buttons)return;const[x,y]=punkt(e),s=z_.striche[z_.striche.length-1];if(!s)return;
  const l=s.p.length,px=puffer.length?puffer[puffer.length-2]:s.p[l-2],py=puffer.length?puffer[puffer.length-1]:s.p[l-1];if(Math.hypot(x-px,y-py)<6)return;
  puffer.push(x,y);const cx=c.getContext('2d');cx.strokeStyle=farbe;cx.lineWidth=s.b;cx.lineCap='round';cx.beginPath();cx.moveTo(px,py);cx.lineTo(x,y);cx.stroke();
  if(!sendT)sendT=setTimeout(senden,150)});
const loslassen=e=>{finger.delete(e.pointerId);if(!finger.size)kneif=null;if(aktuell){senden();aktuell=null}};
c.addEventListener('pointerup',loslassen);c.addEventListener('pointercancel',loslassen);
/* ---------- Stifte: oben die Farben, darunter die Werkzeuge (Josef 27.12.: nicht aus Versehen treffen) ---------- */
const GUMMI='<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><g transform="rotate(-38 16 15)">'+
  '<rect x="4" y="9" width="24" height="12" rx="3" fill="#f48fb1" stroke="#222" stroke-width="1.8"/>'+
  '<path d="M19 9h6a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-6z" fill="#3f7fd8" stroke="#222" stroke-width="1.8"/></g>'+
  '<path d="M5 29h22" stroke="#222" stroke-width="2" stroke-linecap="round"/></svg>';
function frageLoeschen(){
  const d=document.createElement('div');d.id='frage';
  d.innerHTML='<div><p>Ganzes Bild löschen?</p><button data-j="1">Ja, löschen</button><button data-j="">Nein</button></div>';
  d.addEventListener('click',e=>{const b=e.target.closest('button');if(!b&&e.target!==d)return;
    if(b&&b.dataset.j&&darfMalen){api_.funk({k:'weg'});male(z_)}d.remove()});
  document.body.appendChild(d);
}
document.getElementById('stifte').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!darfMalen)return;
  if(b.dataset.f){farbe=b.dataset.f;breit=12}else if(b.dataset.w==='radier'){farbe='#ffffff';breit=60}
  else if(b.dataset.w==='weg')return frageLoeschen();else{api_.funk({k:b.dataset.w});male(z_);return}
  werkzeug()});
// Blatt so groß, dass Farben und Werkzeug ohne Scrollen darunter passen (Namen-Knöpfe darüber sind verschieden hoch)
function passen(){const r=document.getElementById('rahmen'),s=document.getElementById('stifte');if(r.hidden)return;
  const frei=innerHeight-(r.getBoundingClientRect().top+scrollY)-(s.hidden?0:s.offsetHeight+8)-8;
  r.style.width=`min(100%,${Math.max(240,frei)}px)`}
addEventListener('resize',passen);
function werkzeug(){document.querySelectorAll('#stifte button').forEach(b=>b.classList.toggle('an',b.dataset.f===farbe||(b.dataset.w==='radier'&&farbe==='#ffffff')))}
document.getElementById('stifte').innerHTML='<div class="farben">'+
  FARBEN.map((f,i)=>`<button data-f="${f}" style="--f:${f}" aria-label="Farbe ${i+1}"></button>`).join('')+'</div>'+
  `<div class="werk"><button data-w="radier" aria-label="Radierer">${GUMMI}</button><button data-w="zur" aria-label="Letzten Strich zurück">↶</button>`+
  '<button data-w="weg" aria-label="Alles löschen">🗑️</button></div>';
document.getElementById('zoomaus').addEventListener('click',zoomAus);
Party.spiel({id:'schnellzeichner',name:'Schnellzeichner',min:3,max:8,
  so:['Einer bekommt einen Begriff und zeichnet ihn mit dem Finger.','Die anderen raten – nicht sprechen oder schreiben beim Zeichnen!','Am Tisch tippt jeder seinen Tipp ein. An einem Handy ruft ihr und tippt an, wer es war.','Der Erste bekommt 3 Punkte, der Zweite 2, dann 1. Wer zeichnet, bekommt 1 Punkt je Treffer.'],
  optionen:[{id:'sek',name:'Zeit zum Zeichnen',werte:[[60,'60 s'],[90,'90 s'],[120,'2 min']],standard:90},{id:'runden',name:'Jeder zeichnet',werte:[[1,'1×'],[2,'2×'],[3,'3×']],standard:2}],
  neu(r,n,start,api){const z={punkte:Array(n).fill(0),zug:0,start,zuege:n*(r.runden||2),sek:r.sek||90};runde(z,api);delete z.punkte;return z},
  neustartRunde(z,api){z.zuege=Math.max(z.zug+1,z.zuege);runde(z,api)},
  geheim(z,i){return{wort:i===z.maler?z.g.wort:null}},
  halter(z){return z.phase==='bereit'?{i:z.maler,k:'z'+z.zug}:null},
  dran(z){return z.phase==='aus'?-1:z.maler},
  zeit(z,api){if(z.phase==='malen')fertig(z,api)},
  funk(z,i,d,vomGastgeber){
    if(!z||!d||z.phase!=='malen'||(!vomGastgeber&&i!==-1&&i!==z.maler))return false;
    const zahlen=p=>Array.isArray(p)&&p.length%2===0&&p.every(Number.isFinite);
    if(d.k==='neu'){if(!zahlen(d.p)||z.menge>MAX)return false;z.striche.push({id:d.id,f:String(d.f).slice(0,7),b:+d.b||12,p:d.p.slice()});z.menge+=d.p.length/2}
    else if(d.k==='pt'){const s=z.striche.find(x=>x.id===d.id);if(!s||!zahlen(d.p)||z.menge>MAX)return false;s.p.push(...d.p);z.menge+=d.p.length/2}
    else if(d.k==='zur'){const s=z.striche.pop();if(s)z.menge-=s.p.length/2}
    else if(d.k==='weg'){z.striche=[];z.menge=0}
    else return false;
    return true},
  empfang(z){male(z)},
  aktion(z,i,a,v,api){
    if(a==='los'&&z.phase==='bereit'&&api.darf(i,z.maler)){z.phase='malen';z.laenge=z.g.wort.length;api.uhr(z.sek*1000);api.sag(`${api.nm(z.maler)} zeichnet`);return true}
    if(z.phase==='malen'){
      if(a==='rate'&&api.tisch&&i>=0&&i!==z.maler&&!z.erraten.some(x=>x.i===i)){
        if(norm(v)===norm(z.g.wort))treffer(z,i,api);else{z.falsch.push({i,t:String(v).slice(0,20)});z.falsch=z.falsch.slice(-4)}return true}
      if(a==='wars'&&!api.tisch){const k=+v;if(!(k>=0&&k<z.punkte.length)||k===z.maler)return false;treffer(z,k,api);if(z.phase!=='aus')fertig(z,api);return true}
      if(a==='auf'&&api.darf(i,z.maler)){fertig(z,api);return true}
    }
    if(a==='weiter'&&z.phase==='aus'){if(z.zug+1>=z.zuege)z.phase='schluss';else{z.zug++;runde(z,api)}return true}
    return false},
  nach(z,ich,p,api){
    api_=api;z_=z;const sichtbar=!!z&&(z.phase==='malen'||z.phase==='aus'||z.phase==='schluss');
    darfMalen=!!z&&z.phase==='malen'&&(!api.tisch||ich===z.maler);
    document.getElementById('rahmen').hidden=blatt().hidden=!sichtbar;document.getElementById('stifte').hidden=!darfMalen;
    if(z&&z.zug!==bild){bild=z.zug;finger.clear();kneif=null;zoomAus()}
    if(!darfMalen)document.getElementById('frage')?.remove();
    if(sichtbar&&!aktuell)male(z);if(darfMalen)werkzeug();requestAnimationFrame(passen)},
  ansicht(z,ich,p,api){
    const {esc,nm}=api,ichMal=ich===z.maler,kopf=`<div class="kopf"><span>Bild ${z.zug+1} von ${z.zuege}</span>${z.phase==='malen'?`<span class="uhr"><span id="uhr">${api.rest}</span> s</span>`:''}</div>`;
    const stand=`<div class="liste">${alle(z).map(i=>`<div class="zeile${i===z.maler?' dran':''}"><b>${esc(nm(i))}${z.erraten.some(x=>x.i===i)?' ✓':''}</b><span>${z.punkte[i]} P</span></div>`).join('')}</div>`;
    if(z.phase==='bereit'){
      if(!api.tisch&&ich<0||api.tisch&&!ichMal)return kopf+`<p class="gross">${esc(nm(z.maler))} zeichnet gleich …</p>`+stand;
      return kopf+`<div class="karte"><div class="fig">${Figuren.svg('flieger')}</div>Zeichne:<span class="wort">${esc(p.wort||'…')}</span></div><button class="knopf voll" data-a="los">Los – zeichnen</button>`}
    if(z.phase==='malen'){
      if(!api.tisch)return kopf+`<div class="chips"><span>Erraten hat:</span>${alle(z).filter(i=>i!==z.maler).map(i=>`<button data-a="wars" data-v="${i}">${esc(nm(i))}</button>`).join('')}<button data-a="auf">Keiner</button></div>`;
      if(ichMal)return kopf+`<p class="gross">Zeichne: <b>${esc(p.wort||'…')}</b> <button class="mini" data-a="auf">Auflösen</button></p>`;
      const meins=z.erraten.some(x=>x.i===ich);
      return kopf+(meins?'<p class="gross">Richtig! ✓</p>':ich>=0?`<div class="eingabe"><input data-k="rat" maxlength="20" autocomplete="off" placeholder="${z.laenge} Buchstaben" aria-label="Dein Tipp"><button class="knopf voll" data-a="rate" data-lies="rat">Raten</button></div>`:'')+
        `<p class="klein">${z.falsch.map(f=>esc(nm(f.i))+': '+esc(f.t)).join(' · ')}</p>`}
    return kopf+`<p class="gross">Das war: <b>${esc(z.loesung)}</b></p>${z.phase==='schluss'?'':`<button class="knopf voll" data-a="weiter">${z.zug+1>=z.zuege?'Endstand':'Nächstes Bild'}</button>`}`+stand}
});
})();
