/* Testversion: Liste der Änderungen (testliste.json). Je Punkt „Passt“ oder „Passt nicht“ mit Text → users/<uid>/daten/testversion (liest Claude am NUC) */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const CSS = `
#tv{position:fixed;inset:0;z-index:95;background:#0009;display:flex;align-items:flex-end;justify-content:center;font:17px/1.35 Fredoka,system-ui,sans-serif}
#tv>div{background:light-dark(#fff7ec,#1f1710);color:light-dark(#2a1c08,#f6e9d6);width:100%;max-width:560px;max-height:92dvh;display:flex;flex-direction:column;border-radius:22px 22px 0 0}
#tv .in{overflow:auto;padding:16px 14px 4px}#tv h3{margin:0 0 10px;font-size:23px}
#tv section{background:light-dark(#fff,#2c2117);border-radius:16px;padding:12px;margin-bottom:10px}
#tv h4{margin:0 0 4px;font-size:18px}#tv p{margin:4px 0 8px}
#tv .r{display:flex;gap:8px}#tv button,#tv a{flex:1;display:flex;align-items:center;justify-content:center;min-height:46px;padding:0 10px;border-radius:23px;
border:2px solid #d97400;background:none;color:inherit;font:600 16px Fredoka,system-ui,sans-serif;text-decoration:none;cursor:pointer}
#tv [aria-pressed=true][data-ok="1"]{background:#2e7d4f;border-color:#2e7d4f;color:#fff}#tv [aria-pressed=true][data-ok="0"]{background:#b3372b;border-color:#b3372b;color:#fff}
#tv textarea{width:100%;box-sizing:border-box;min-height:76px;margin-top:8px;padding:10px;border-radius:14px;border:2px solid #d97400;background:none;color:inherit;font:inherit}
#tv .unten{display:flex;gap:8px;padding:8px 14px calc(12px + env(safe-area-inset-bottom))}#tv .unten .main{background:#d97400;color:#fff}
#tv small{display:block;min-height:20px;opacity:.8;margin-top:4px}`;
let el = null, liste = [], antwort = {};
const speicher = async () => { const { F, db, auth } = await import('./fb.js'); await auth.authStateReady();
  const u = auth.currentUser; return u && !u.isAnonymous ? { F, ref: F.doc(db, 'users', u.uid, 'daten', 'testversion') } : null };
async function sichern(id, neu) {
  antwort[id] = { ...(antwort[id] || {}), ...neu, t: Date.now() };
  const s = el && el.querySelector(`[data-id="${id}"] small`), sag = t => { if (s) s.textContent = t };
  try { const x = await speicher(); if (!x) return sag('Nur mit Account'); await x.F.setDoc(x.ref, { v: antwort, t: x.F.serverTimestamp() }); sag('Gespeichert ✓') }
  catch (e) { console.warn('Testliste', e); sag(navigator.onLine ? 'Hat nicht geklappt – nochmal tippen' : 'Dafür braucht es Internet') }
}
const punkt = p => { const a = antwort[p.id] || {};
  return `<section data-id="${esc(p.id)}"><h4>${esc(p.titel)}</h4><p>${esc(p.text)}</p>${p.seite ? `<div class="r" style="margin-bottom:8px"><a href="${esc(p.seite)}">Ansehen ›</a></div>` : ''}
  <div class="r"><button data-ok="1" aria-pressed="${a.ok === true}">👍 Passt</button><button data-ok="0" aria-pressed="${a.ok === false}">👎 Passt nicht</button></div>
  ${a.ok === false ? `<textarea maxlength="1000" placeholder="Was soll anders sein?" aria-label="Was soll anders sein?">${esc(a.text)}</textarea>` : ''}<small></small></section>` };
export async function oeffnen() {
  if (el) return;
  el = document.createElement('div'); el.id = 'tv'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Testversion');
  el.innerHTML = `<style>${CSS}</style><div><div class="in"><h3>🧪 Testversion</h3><div id="tv-l"><p>Lade …</p></div></div>
    <div class="unten"><button data-ende>Testversion beenden</button><button class="main" data-zu>Weiter testen</button></div></div>`;
  document.body.appendChild(el);
  el.onclick = e => {
    if (e.target === el || e.target.closest('[data-zu]')) { el.remove(); el = null; return }
    if (e.target.closest('[data-ende]')) return Testversion.beenden();
    const b = e.target.closest('[data-ok]'); if (!b) return;
    const s = b.closest('section'), id = s.dataset.id; antwort[id] = { ...(antwort[id] || {}), ok: b.dataset.ok === '1' };
    s.outerHTML = punkt(liste.find(p => p.id === id)); sichern(id, {}); if (b.dataset.ok === '0') el.querySelector(`[data-id="${id}"] textarea`).focus();
  };
  let uhr = {};
  el.oninput = e => { const s = e.target.closest('section'); if (!s) return; const id = s.dataset.id, text = e.target.value; antwort[id].text = text; clearTimeout(uhr[id]); uhr[id] = setTimeout(() => sichern(id, { text }), 700) };
  try {
    liste = await (await fetch('testliste.json', { cache: 'no-cache' })).json();
    const x = await speicher(); if (x) { const d = await x.F.getDoc(x.ref); antwort = (d.exists() && d.data().v) || {} }
  } catch (e) { console.warn('Testliste', e) }
  if (el) el.querySelector('#tv-l').innerHTML = liste.map(punkt).join('') || '<p>Gerade gibt es nichts Neues zum Testen.</p>';
}
