/* Kurze Tipps beim ersten Öffnen einer Stelle (Josef 25.12.2026, Notiz 11: statt langem Rundgang).
   Merker `tipps` = { da: { <Tipp>: 1 } }, wandert über den Account mit (EINST in start.js). Fehlt er, gibt es keine Tipps:
   Wer die App schon kennt, bekommt keine. an() schaltet ein (Ende der Einführung, Hilfe „Tipps nochmal zeigen“).
   schau() wird aufgerufen, wenn sich etwas öffnet, und zeigt höchstens einen Tipp. Sperrt nichts: Man kann einfach weitertippen.
   Neuer Tipp: Zeile in TIPPS (ziel = worauf er zeigt, in = offenes Fenster, in dem das Ziel liegt, oben = Blase darüber). */
const TIPPS = [
  { id: 'mein', in: '#mein:not([hidden])', ziel: '#mein [data-k=karten-gross]', text: 'Hier kannst du große Karten und Linkshänder einstellen.' },
  { id: 'glocke', in: '#glocke', ziel: '#glocke h3', oben: true, text: 'Hier findest du Einladungen, Chat und Neues.' },
  { id: 'spiel', ziel: '#tisch-pill', text: 'Hier kommst du zurück zum Tisch.' },
  { id: 'tisch', ziel: '#app [data-act=gaeste]', nur: '#app #onl', text: 'Mit + lädst du Leute ein. Wer keinen Account hat, kommt über „Gäste einladen“ dazu.' },
  { id: 'start', ziel: '#gruppen [data-gr]', text: 'Tipp auf ein Feld, dann siehst du die Spiele.' },
  { id: 'zusammen', ziel: '#app [data-act=eroeffnen]', text: 'Mit anderen spielen? Mach einen neuen Tisch auf.', spaeter: 'start' }
];
/* Solange so etwas offen ist, wartet der Tipp für die Seite dahinter */
const DAVOR = '#einf,#neu,#sheet,#gruppe,#tisch-modal,#ta:not([hidden]),#konto:not([hidden]),#mein:not([hidden]),#glocke,#ablauf:not([hidden])';
const CSS = `
.tipp-rahmen{position:fixed;z-index:190;pointer-events:none;box-sizing:border-box;border:4px solid #e8b100;border-radius:18px;box-shadow:0 0 18px 6px #ffd54a99}
#tipp{position:fixed;z-index:191;left:12px;right:12px;max-width:440px;margin:auto;display:flex;align-items:center;gap:10px;padding:10px 10px 10px 14px;box-sizing:border-box;
 border-radius:18px;background:#fff;color:#0e1a2e;box-shadow:0 4px 18px #0007;font:600 18px/1.3 Atkinson Hyperlegible Next,system-ui,sans-serif;animation:tippRein .3s ease-out both}
#tipp span{flex:1}#tipp.weit span::after{content:' ⬇'}#tipp button{flex:none;min-width:60px;min-height:44px;border:0;border-radius:22px;background:#17599f;color:#fff;font:inherit;cursor:pointer}
#tipp[hidden],.tipp-rahmen[hidden]{display:none}
@keyframes tippRein{from{opacity:0;transform:translateY(10px)}}`;

const lies = () => { try { return JSON.parse(localStorage.getItem('tipps')) } catch (e) { return null } };
function schreib(v) { try { localStorage.setItem('tipps', JSON.stringify(v)) } catch (e) { } document.dispatchEvent(new Event('einst')) }
const sichtbar = q => { const x = document.querySelector(q); return x && x.getClientRects().length ? x : null };
const frei = t => t.in ? !!sichtbar(t.in) : !document.querySelector(DAVOR);

let offen = null, box = null, rahmen = null, uhr = 0;
const hier = new Set();   // seit dem Laden der Seite gezeigt: „spaeter“ kommt erst beim nächsten Öffnen
export function an() { zu(false); hier.clear(); schreib({ da: {} }); schau() }
export function schau() { clearTimeout(uhr); uhr = setTimeout(suche, 500) }   // kurz warten, bis die Stelle fertig gezeichnet ist
function suche() {
  const m = lies(); if (!m || !m.da) return;
  if (offen) { if (frei(offen)) return; zu(false) }
  const t = TIPPS.find(x => !m.da[x.id] && !(x.spaeter && (!m.da[x.spaeter] || hier.has(x.spaeter))) && frei(x) && sichtbar(x.ziel) && (!x.nur || sichtbar(x.nur)));
  if (t) return zeig(t);
  if (document.querySelector(DAVOR) && TIPPS.some(x => !x.in && !x.spaeter && !m.da[x.id] && sichtbar(x.ziel))) uhr = setTimeout(suche, 1000);   // noch verdeckt (z. B. „Wer spielt mit?“)
}
function zeig(t) {
  if (!document.getElementById('tipp-css')) { const s = document.createElement('style'); s.id = 'tipp-css'; s.textContent = CSS; document.head.appendChild(s) }
  offen = t;
  rahmen = document.createElement('div'); rahmen.className = 'tipp-rahmen';
  box = document.createElement('div'); box.id = 'tipp'; box.setAttribute('role', 'status');
  box.innerHTML = `<span>💡 ${t.text}</span><button>OK</button>`;
  box.querySelector('button').onclick = () => zu(true);
  document.body.append(rahmen, box); document.addEventListener('click', getroffen, true); lage();
}
function getroffen(e) { if (offen && e.target.closest(offen.ziel)) zu(true) }   // selbst gefunden
function zu(gesehen) {
  if (!offen) return;
  const t = offen; offen = null; box.remove(); rahmen.remove(); box = rahmen = null; document.removeEventListener('click', getroffen, true);
  if (!gesehen) return;
  hier.add(t.id); const m = lies() || {}; schreib({ da: { ...m.da, [t.id]: 1 } }); schau();
}
/* Rahmen und Blase folgen dem Ziel; ist es weiter unten, steht die Blase am unteren Rand mit Pfeil */
function lage() {
  if (!offen) return;
  if (!frei(offen) || !sichtbar(offen.ziel)) { if (offen.in) return zu(false); box.hidden = rahmen.hidden = true; return requestAnimationFrame(lage) }
  const r = sichtbar(offen.ziel).getBoundingClientRect(), da = r.bottom > 20 && r.top < innerHeight - 20, h = box.offsetHeight;
  box.hidden = false; rahmen.hidden = !da; box.classList.toggle('weit', !da && r.top > 0);
  if (da) {
    Object.assign(rahmen.style, { left: r.left - 7 + 'px', top: r.top - 7 + 'px', width: r.width + 14 + 'px', height: r.height + 14 + 'px' });
    box.style.top = (!offen.oben && r.bottom + 16 + h < innerHeight ? r.bottom + 14 : Math.max(8, r.top - h - 14)) + 'px';
  } else box.style.top = (r.top > 0 ? innerHeight - h - 14 : 14) + 'px';
  requestAnimationFrame(lage);
}
