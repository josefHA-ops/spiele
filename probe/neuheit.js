/* Einmalige Vorstellung einer Neuerung (Josef 23.12.2026). Wann sie erscheint, entscheidet start.js.
   zeigen(welche, fertig): welche = Schlüssel in NEU; fertig(true) = zweiter Knopf „ansehen/freigeben“, fertig(false) = nur gelesen. */
const NEU = {
  spielzeit: { bild: '🔒', titel: 'Neu: Spielzeit ist privat', text: '<p>Wer deine sieht, kannst du selbst freigeben.</p>',
    knoepfe: [['ok', 'Passt so'], ['ja', 'Für andere freigeben']] },
  tagesaufgabe: { bild: '🎯', titel: 'Neu: Tagesaufgabe',
    text: '<ul><li>🎲 Jeden Tag 2 Aufgaben</li><li>📈 Jeder geschaffte Tag macht es schwerer</li><li>🛟 2 verpasste Tage pro Woche sind frei</li><li>🏆 Wer hält am längsten durch?</li></ul>',
    knoepfe: [['ja', 'Ansehen'], ['ok', 'Später']] },
};
const CSS = `
#neu{position:fixed;inset:0;z-index:92;background:#0008;display:flex;align-items:flex-end;justify-content:center;font:18px/1.4 Atkinson Hyperlegible Next,system-ui,sans-serif}
#neu>div{background:#fff;color:#14243a;width:100%;max-width:520px;border-radius:22px 22px 0 0;text-align:center;padding:18px 16px calc(16px + env(safe-area-inset-bottom))}
#neu .gr{font-size:52px;line-height:1}
#neu h3{margin:8px 0;font-size:23px}
#neu p{margin:0 0 14px}
#neu ul{list-style:none;margin:0 0 12px;padding:0;text-align:left}#neu li{padding:7px 0;border-bottom:1px solid #e3e8ef;font-weight:600}
#neu button{display:block;width:100%;min-height:52px;margin:8px 0 0;border:0;border-radius:26px;background:#2fb35a;color:#fff;font:700 19px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}
#neu button+button{background:#e3e8ef;color:#14243a}`;

export function zeigen(welche, fertig) {
  if (document.getElementById('neu')) return;
  if (!document.getElementById('neu-css')) { const s = document.createElement('style'); s.id = 'neu-css'; s.textContent = CSS; document.head.appendChild(s) }
  const n = NEU[welche], el = document.createElement('div');
  el.id = 'neu'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Neu');
  el.innerHTML = `<div><div class="gr" aria-hidden="true">${n.bild}</div><h3>${n.titel}</h3>${n.text}${n.knoepfe.map(([k, t]) => `<button data-n="${k}">${t}</button>`).join('')}</div>`;
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; el.remove(); fertig(b.dataset.n === 'ja') };
  document.body.appendChild(el);
}
