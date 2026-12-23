/* Einmalige Vorstellung einer Neuerung (Josef 23.12.2026: Spielzeit privat). Wann sie erscheint, entscheidet start.js.
   zeigen(verwalter, fertig): fertig(true) = „Freigeben“ angetippt, fertig(false) = nur gelesen. */
const CSS = `
#neu{position:fixed;inset:0;z-index:92;background:#0008;display:flex;align-items:flex-end;justify-content:center;font:18px/1.4 Fredoka,system-ui,sans-serif}
#neu>div{background:#fff;color:#14243a;width:100%;max-width:520px;border-radius:22px 22px 0 0;text-align:center;padding:18px 16px calc(16px + env(safe-area-inset-bottom))}
#neu .gr{font-size:52px;line-height:1}
#neu h3{margin:8px 0;font-size:23px}
#neu p{margin:0 0 14px}
#neu button{display:block;width:100%;min-height:52px;margin:8px 0 0;border:0;border-radius:26px;background:#2fb35a;color:#fff;font:700 19px Fredoka,system-ui,sans-serif;cursor:pointer}
#neu button.alt{background:#e3e8ef;color:#14243a}`;

export function zeigen(verwalter, fertig) {
  if (document.getElementById('neu')) return;
  if (!document.getElementById('neu-css')) { const s = document.createElement('style'); s.id = 'neu-css'; s.textContent = CSS; document.head.appendChild(s) }
  const el = document.createElement('div'); el.id = 'neu'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Neu');
  el.innerHTML = `<div><div class="gr" aria-hidden="true">🔒</div><h3>Neu: Spielzeit ist privat</h3>
    <p>${verwalter ? 'Jeder sieht nur noch seine eigene. Du siehst alle.' : 'Deine sehen nur noch du und Josef.'}</p>
    <button data-n="ok">Passt so</button><button class="alt" data-n="frei">Für andere freigeben</button></div>`;
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; el.remove(); fertig(b.dataset.n === 'frei') };
  document.body.appendChild(el);
}
