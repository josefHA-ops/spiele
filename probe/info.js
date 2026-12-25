/* Kleines i (Plan Z, 21.12.2026): Erklärtexte stehen nicht mehr sichtbar da, sondern hinter einem ℹ️ neben dem Titel.
   Gemeinsamer Baustein für alle Seiten:  I.knopf('Text')  → HTML für den i-Knopf (Text höchstens 2 kurze Sätze).
   Darf auch IN einem Schalter-Knopf neben dem Titel stehen: das i fängt den Tipp ab, der Schalter schaltet NICHT mit um.
   Antippen klappt den Text direkt unter der Zeile auf (Zeile = [data-izeile], sonst der umgebende Knopf, sonst das Elternelement);
   nochmal tippen klappt zu, immer nur einer offen. */
(function () {
  if (window.I) return;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const st = document.createElement('style');
  st.textContent = `.ibtn{display:inline-flex!important;flex:none!important;align-items:center;justify-content:center;width:44px!important;height:44px!important;min-height:0!important;margin:-12px -10px -12px -6px!important;padding:0!important;border:0!important;background:none!important;box-shadow:none!important;font:400 19px/1 system-ui,sans-serif!important;vertical-align:middle;cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
.ibtn[aria-expanded="true"]{filter:drop-shadow(0 0 4px #ffb400)}
.itext{margin:-2px 0 10px!important;padding:8px 12px!important;border-radius:10px;background:color-mix(in srgb,currentColor 10%,transparent);font:500 15px/1.35 system-ui,sans-serif!important;text-align:left!important;opacity:1!important}`;
  (document.head || document.documentElement).appendChild(st);
  function zu() { document.querySelectorAll('.itext').forEach(p => p.remove()); document.querySelectorAll('.ibtn[aria-expanded="true"]').forEach(b => b.setAttribute('aria-expanded', 'false')) }
  function tipp(b) {
    const war = b.getAttribute('aria-expanded') === 'true';
    zu(); if (war) return;
    const zeile = b.closest('[data-izeile]') || (b.parentElement && b.parentElement.closest('button,a')) || b.parentElement;
    const p = document.createElement('p'); p.className = 'itext'; p.textContent = b.dataset.info; p.setAttribute('role', 'note');
    zeile.insertAdjacentElement('afterend', p); b.setAttribute('aria-expanded', 'true');
  }
  const fang = e => { const b = e.target.closest && e.target.closest('.ibtn'); if (!b) return null; e.preventDefault(); e.stopPropagation(); return b };
  document.addEventListener('click', e => { const b = fang(e); if (b) tipp(b) }, true);   // Capture: nichts darunter bekommt den Tipp
  ['pointerdown', 'mousedown', 'touchstart'].forEach(t => document.addEventListener(t, e => { if (e.target.closest && e.target.closest('.ibtn')) e.stopPropagation() }, { capture: true, passive: true }));
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('ibtn')) { e.preventDefault(); e.stopPropagation(); tipp(e.target) } }, true);
  window.I = { knopf: (t, label) => `<span class="ibtn" role="button" tabindex="0" data-info="${esc(t)}" aria-expanded="false" aria-label="${esc(label || 'Info')}">ℹ️</span>`, zu };
})();
