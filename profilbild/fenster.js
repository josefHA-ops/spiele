/* Fenster der Profilbilder: aus dem gelben Knopf neben „Regeln“ (nur dieses Spiel), aus der Glocke und aus „Mein Bereich“.
   Gesperrte sind grau mit Schloss, Antippen zeigt, wie man sie bekommt. Knöpfe unten (Einhand). */
import * as P from './frei.js';
const CSS = `
#pbf{position:fixed;inset:0;z-index:95;background:#0009;display:flex;align-items:flex-end;justify-content:center;font:17px/1.4 Atkinson Hyperlegible Next,system-ui,sans-serif}
#pbf>div{background:#fff;color:#14243a;width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:22px 22px 0 0;padding:16px 14px calc(14px + env(safe-area-inset-bottom));box-sizing:border-box;text-align:center}
#pbf h3{margin:0 0 4px;font-size:22px}#pbf p{margin:0 0 10px}#pbf .klein{color:#53647b;font-size:15px}
#pbf .reihe{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:0 0 10px}
#pbf .reihe button{position:relative;border:0;background:none;padding:2px;min-height:44px;cursor:pointer;color:#14243a;font:600 13px/1.2 Atkinson Hyperlegible Next,system-ui,sans-serif}
#pbf .rund{display:block;width:100%;max-width:92px;aspect-ratio:1;margin:0 auto 4px;border-radius:50%;box-shadow:0 0 0 3px transparent}
#pbf .an .rund{box-shadow:0 0 0 4px #e0a100}
#pbf .zu .rund{filter:grayscale(1);opacity:.35}
#pbf .zu::after{content:'🔒';position:absolute;left:0;right:0;top:28px;font-size:28px}
#pbf .gross{width:170px;height:170px;margin:4px auto 10px;border-radius:50%}
#pbf .gross.zu{filter:grayscale(1);opacity:.35}
#pbf .k{display:block;width:100%;min-height:52px;margin:0 0 8px;border:0;border-radius:26px;background:#e3e8ef;color:#14243a;font:700 18px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}
#pbf .k.ja{background:#2fb35a;color:#fff}`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
let el = null, spiel = null, gross = null, zuCb = null;
const meins = () => { try { return (JSON.parse(localStorage.getItem('profil')) || {}).e } catch (e) { return null } };

function zeichne() {
  let h;
  if (gross) {
    const [, id, i] = gross.split(':'), b = P.bildVon(gross), frei = +i < P.offenBis(id);
    h = `<h3>${esc(b[0])}</h3><div class="gross${frei ? '' : ' zu'}">${P.fuellend(b)}</div>
      <p>${frei ? '✅ Geschafft: ' : '🔒 '}${esc(P.bedingung(id, +i))}</p>${frei ? '' : `<p class="klein">${esc(P.stand(id))}</p>`}
      ${frei ? (meins() === gross ? '<p class="klein">Das ist gerade dein Bild.</p>' : `<button class="k ja" data-x="nimm">Als mein Bild nehmen</button>`) : ''}
      <button class="k" data-x="zurueck">${spiel ? 'Zurück' : 'Schließen'}</button>`;
  } else {
    const s = P.SAETZE[spiel], n = P.offenBis(spiel);
    h = `<h3>Profilbilder – ${esc(s.spiel)}</h3><p class="klein">${esc(n ? P.stand(spiel) : P.LEER)}</p>
      <div class="reihe">${s.b.map((b, i) => `<button data-b="pb:${spiel}:${i}" class="${i < n ? '' : 'zu'}${meins() === `pb:${spiel}:${i}` ? ' an' : ''}" aria-label="${esc(b[0])}${i < n ? '' : ', gesperrt'}"><span class="rund">${P.fuellend(b)}</span>${esc(b[0])}</button>`).join('')}</div>
      <button class="k" data-x="zu">Schließen</button>`;
  }
  el.innerHTML = `<div>${h}</div>`;
}
export function schliessen() { if (el) el.remove(); el = null; const c = zuCb; zuCb = null; if (c) c() }
function klick(e) {
  if (e.target === el) return schliessen();
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.b) { gross = b.dataset.b; return zeichne() }
  const x = b.dataset.x;
  if (x === 'nimm') { P.waehlen(gross); return zeichne() }
  if (x === 'zurueck' && spiel) { gross = null; return zeichne() }
  return schliessen();
}
/* was: Spiel-Kennung oder ein einzelnes Bild 'pb:<spiel>:<nr>' */
export function oeffnen(was, zu) {
  const eins = String(was).startsWith('pb:');
  if (!eins && !P.SAETZE[was]) return;
  if (!document.getElementById('pbf-css')) { const st = document.createElement('style'); st.id = 'pbf-css'; st.textContent = CSS; document.head.appendChild(st) }
  if (!el) { el = document.createElement('div'); el.id = 'pbf'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Profilbilder'); document.body.appendChild(el); el.addEventListener('click', klick) }
  spiel = eins ? null : was; gross = eins ? was : null; zuCb = zu || null; zeichne();
  P.laden().then(() => { if (el) zeichne() });
}
