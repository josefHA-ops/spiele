/* Rätsel des Tages (Josef 22.12.): jeden Tag eines je Spiel, für alle gleich, mit Tagesserie und Teilen ohne Lösung.
   Gemerkt in tag-<spiel> {tag, geschafft, serie, zeile} (wandert mit dem Account, siehe EINST in start.js).
   Die Anzeige hängt in solo.js (Steckbrief tages:true); das Spiel meldet das Ergebnis mit Solo.tagEnde(geschafft, zeile). */
(()=>{
const zwei=n=>String(n).padStart(2,'0');
const alsText=d=>`${d.getFullYear()}-${zwei(d.getMonth()+1)}-${zwei(d.getDate())}`;
const heute=()=>alsText(new Date());
const davor=tag=>{const [j,m,t]=tag.split('-').map(Number);return alsText(new Date(j,m-1,t-1))};
const nummer=tag=>{const [j,m,t]=tag.split('-').map(Number);return Math.round(Date.UTC(j,m-1,t)/864e5)};
const kurz=tag=>`${tag.slice(8)}.${tag.slice(5,7)}.`;
/* Zufall mit festem Startwert: gleicher Tag und gleiches Spiel → auf jedem Handy gleich */
function zufall(text){
  let a=2166136261;for(const c of text)a=Math.imul(a^c.charCodeAt(0),16777619);
  return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
}
const lesen=id=>{try{return JSON.parse(localStorage.getItem('tag-'+id))}catch(e){return null}};
/* laufende Serie: zählt nur, wenn zuletzt heute oder gestern geschafft */
function serie(id){const e=lesen(id);return e&&(e.tag===heute()||e.tag===davor(heute()))?e.serie:0}
const erledigt=id=>{const e=lesen(id);return e&&e.tag===heute()?e:null};
function fertig(id,tag,geschafft,zeile,p){
  const e=lesen(id);if(e&&e.tag>=tag)return e;
  const neu={tag,geschafft,zeile,p:p??null,serie:geschafft?(e&&e.tag===davor(tag)?e.serie:0)+1:0};
  try{localStorage.setItem('tag-'+id,JSON.stringify(neu))}catch(x){}
  return neu;
}
const text=(name,e)=>`${name} – Rätsel des Tages ${kurz(e.tag)}\n${e.geschafft?'✅':'❌'} ${e.zeile}${e.serie>1?`\n🔥 ${e.serie} Tage in Folge`:''}`;
/* Teilen über das Handy (WhatsApp & Co.), sonst in die Zwischenablage; liefert eine kurze Rückmeldung oder '' */
async function teilen(name,e){
  const t=text(name,e);
  if(navigator.share){try{await navigator.share({text:t})}catch(x){}return''}
  try{await navigator.clipboard.writeText(t);return'Kopiert ✓'}catch(x){return'Teilen geht hier nicht'}
}
window.Tages={heute,nummer,kurz,zufall,serie,erledigt,fertig,text,teilen};
})();
