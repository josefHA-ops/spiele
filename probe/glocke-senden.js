/* Verwalter: Mitteilung in die Glocke ausgewählter Accounts schicken (Josef 21.12.2026).
   Aufruf: Mein Bereich → „Glocke senden“. Schreibt glocke/<uid>/<id> = {a:'info', k, l, t, von} (Regel: nur Admins). */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const CSS = `
#gs{position:fixed;inset:0;z-index:95;background:#0008;display:flex;align-items:flex-end;justify-content:center;font:17px/1.4 Atkinson Hyperlegible Next,system-ui,sans-serif}
#gs>div{position:relative;background:#fff;color:#14243a;width:100%;max-width:520px;max-height:92vh;overflow:auto;border-radius:22px 22px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom))}
#gs h3{margin:0 0 8px;font-size:22px}
#gs .zu{position:absolute;right:6px;top:6px;width:48px;height:48px;border:0;background:none;font-size:24px;color:#14243a;cursor:pointer}
#gs input,#gs textarea{display:block;width:100%;box-sizing:border-box;border:2px solid #b9c4d4;border-radius:12px;padding:10px;margin:0 0 8px;font:500 17px Atkinson Hyperlegible Next,system-ui,sans-serif;background:#f4f7fb;color:#14243a}
#gs .ps{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 10px}
#gs .ps button{min-height:44px;border:3px solid transparent;border-radius:22px;padding:0 14px;background:#eef2f8;color:#14243a;font:600 16px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}
#gs .ps button[aria-pressed=true]{border-color:#17599f;background:#dbeaff}
#gs .los{display:block;width:100%;min-height:48px;border:0;border-radius:24px;background:#17599f;color:#fff;font:700 18px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}
#gs .los:disabled{opacity:.5}
#gs .alle{border:0;background:none;color:#17599f;font:600 16px Atkinson Hyperlegible Next,system-ui,sans-serif;text-decoration:underline;min-height:44px;cursor:pointer}
#gs .f{color:#b3261e;margin:6px 0 0}#gs .ok{color:#1b7a3a;margin:6px 0 0}`;
let el = null, leute = [], sel = new Set(), kurz = '', lang = '', meld = '', ok = false, laeuft = false;

export async function oeffnen() {
  if (!document.getElementById('gs-css')) { const s = document.createElement('style'); s.id = 'gs-css'; s.textContent = CSS; document.head.appendChild(s) }
  if (!el) {
    el = document.createElement('div'); el.id = 'gs'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    document.body.appendChild(el); el.addEventListener('click', klick); el.addEventListener('input', eingabe);
  }
  sel = new Set(); kurz = lang = meld = ''; ok = false; leute = [];
  try {
    const { F, R, auth } = await import('./fb.js'); await auth.authStateReady();
    const m = (await F.get(R('members'))).val() || {};
    leute = Object.entries(m).filter(([id, p]) => id !== auth.currentUser.uid && p && p.g)
      .map(([id, p]) => ({ id, name: String(p.name || '?') })).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  } catch (e) { meld = 'Gerade kein Internet.' }
  el.hidden = false; zeichne();
}
function zeichne() {
  const k = el.querySelector('#gs-k'), l = el.querySelector('#gs-l');
  const hat = k ? [k === document.activeElement, l === document.activeElement] : [false, false];   // Eingaben beim Neuzeichnen behalten
  el.innerHTML = `<div><button class="zu" data-g="zu" aria-label="Schließen">✕</button><h3>📣 Glocke senden</h3>
    <input id="gs-k" maxlength="120" placeholder="Überschrift" value="${esc(kurz)}">
    <textarea id="gs-l" rows="3" maxlength="600" placeholder="Text (kann leer bleiben)">${esc(lang)}</textarea>
    <div class="ps">${leute.map(p => `<button data-id="${esc(p.id)}" aria-pressed="${sel.has(p.id)}">${esc(p.name)}</button>`).join('')}</div>
    <button class="alle" data-g="alle">${sel.size === leute.length && leute.length ? 'Keinen' : 'Alle'} auswählen</button>
    <button class="los" data-g="los" ${laeuft || !sel.size || !kurz.trim() ? 'disabled' : ''}>An ${sel.size} senden</button>
    ${meld ? `<p class="${ok ? 'ok' : 'f'}">${esc(meld)}</p>` : ''}</div>`;
  if (hat[0]) el.querySelector('#gs-k').focus(); else if (hat[1]) el.querySelector('#gs-l').focus();
}
function eingabe(e) {
  if (e.target.id === 'gs-k') kurz = e.target.value; else if (e.target.id === 'gs-l') lang = e.target.value; else return;
  const b = el.querySelector('.los'); if (b) b.disabled = laeuft || !sel.size || !kurz.trim();
}
async function klick(e) {
  if (e.target === el) { el.hidden = true; return }
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.id) { sel.has(b.dataset.id) ? sel.delete(b.dataset.id) : sel.add(b.dataset.id); meld = ''; return zeichne() }
  if (b.dataset.g === 'zu') { el.hidden = true; return }
  if (b.dataset.g === 'alle') { sel = sel.size === leute.length ? new Set() : new Set(leute.map(p => p.id)); return zeichne() }
  if (b.dataset.g !== 'los' || laeuft) return;
  laeuft = true; meld = ''; zeichne();
  try {
    const { F, R, auth } = await import('./fb.js'); await auth.authStateReady();
    const me = auth.currentUser.uid, id = 'info_' + Date.now().toString(36), t = F.dbTime();
    const e2 = { a: 'info', k: kurz.trim().slice(0, 120), von: me, t, ...(lang.trim() ? { l: lang.trim().slice(0, 600) } : {}) };
    await Promise.all([...sel].map(u => F.set(R('glocke/' + u + '/' + id), e2)));
    meld = `Gesendet an ${sel.size}.`; ok = true; sel = new Set(); kurz = lang = '';
  } catch (err) { console.warn('Glocke senden', err); meld = 'Hat nicht geklappt. Internet da?'; ok = false }
  laeuft = false; zeichne();
}
