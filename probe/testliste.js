/* Testversion: Liste der Änderungen (testliste.json: id, titel, text, seite oder seiten [[Text, Link]], wahl [[Text, Schrift]], texte [[Wo, Vorher, Nachher]]). Je Punkt „Passt“ oder „Passt nicht“ mit Text → users/<uid>/daten/testversion (liest Claude am NUC) */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const CSS = `
#tv{position:fixed;inset:0;z-index:95;background:#0009;display:flex;align-items:flex-end;justify-content:center;font:17px/1.35 Atkinson Hyperlegible Next,system-ui,sans-serif}
#tv>div{background:light-dark(#fff7ec,#1f1710);color:light-dark(#2a1c08,#f6e9d6);width:100%;max-width:560px;max-height:92dvh;display:flex;flex-direction:column;border-radius:22px 22px 0 0}
#tv .in{overflow:auto;padding:16px 14px 4px}#tv h3{margin:0 0 10px;font-size:23px}
#tv section{background:light-dark(#fff,#2c2117);border-radius:16px;padding:12px;margin-bottom:10px}
#tv h4{margin:0 0 4px;font-size:18px}#tv p{margin:4px 0 8px}
#tv .r{display:flex;gap:8px;margin-bottom:8px}#tv .r.w,#tv .r.l{flex-wrap:wrap}#tv .r.w button,#tv .r.l a{flex:1 0 40%}#tv [data-w][aria-pressed=true],#tv [data-nimm][aria-pressed=true]{background:#2e7d4f;border-color:#2e7d4f;color:#fff}#tv .alt{width:100%;margin-bottom:10px}#tv button,#tv a{flex:1;display:flex;align-items:center;justify-content:center;min-height:46px;padding:0 10px;border-radius:23px;
border:2px solid #d97400;background:none;color:inherit;font:600 16px Atkinson Hyperlegible Next,system-ui,sans-serif;text-decoration:none;cursor:pointer}
#tv [aria-pressed=true][data-ok="1"]{background:#2e7d4f;border-color:#2e7d4f;color:#fff}#tv [aria-pressed=true][data-ok="0"]{background:#b3372b;border-color:#b3372b;color:#fff}
#tv textarea{width:100%;box-sizing:border-box;min-height:76px;margin-top:8px;padding:10px;border-radius:14px;border:2px solid #d97400;background:none;color:inherit;font:inherit}
#tv .unten{display:flex;gap:8px;padding:8px 14px calc(12px + env(safe-area-inset-bottom))}#tv .unten .main{background:#d97400;color:#fff}
#tv summary{min-height:44px;display:flex;align-items:center;justify-content:center;border:2px solid #d97400;border-radius:23px;font-weight:600;font-size:16px;cursor:pointer}#tv details{margin-bottom:8px}
#tv .vn{padding:8px 10px;border-radius:12px;background:#8882}#tv .vn.neu{background:#2e7d4f33}#tv .vn i{display:block;font-size:14px;font-style:normal;opacity:.75}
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
/* Bearbeitet = beantwortet. Offene stehen oben, bearbeitete unter einem Knopf zum Aufklappen (Josef 25.12.).
   „Passt nicht“ bleibt stehen, bis man auf Fertig tippt oder die Liste neu öffnet – sonst wäre das Textfeld weg. */
let offenGehalten = new Set(), altAuf = false;
const fertig = p => (antwort[p.id] || {}).ok != null && !offenGehalten.has(p.id);
const links = p => p.seiten || (p.seite ? [['Ansehen', p.seite]] : []);
const wahlHtml = (p, a) => { const jetzt = Testversion.schrift.jetzt();
  return `<div class="r w">${p.wahl.map(([t, w]) => `<button data-w="${esc(w)}" aria-pressed="${jetzt === w}">${esc(t)}</button>`).join('')}</div>
  <div class="r"><button data-nimm aria-pressed="${a.ok === true}">👍 Diese nehmen</button></div>` };
/* Geänderte Texte: vorher und nachher zum Aufklappen (Josef 25.12.) */
const texteHtml = p => p.texte ? `<details><summary>Vorher / Nachher</summary>${p.texte.map(([wo, alt, neu]) =>
  `<p><b>${esc(wo)}</b></p><p class="vn"><i>Vorher</i>${esc(alt)}</p><p class="vn neu"><i>Nachher</i>${esc(neu) || 'Weg'}</p>`).join('')}</details>` : '';
const punkt = p => { const a = antwort[p.id] || {};
  return `<section data-id="${esc(p.id)}"><h4>${esc(p.titel)}</h4><p>${esc(p.text)}</p>${links(p).length ? `<div class="r l">${links(p).map(([t, h]) => `<a href="${esc(h)}">${esc(t)} ›</a>`).join('')}</div>` : ''}${texteHtml(p)}
  ${p.wahl ? wahlHtml(p, a) : `<div class="r"><button data-ok="1" aria-pressed="${a.ok === true}">👍 Passt</button><button data-ok="0" aria-pressed="${a.ok === false}">👎 Passt nicht</button></div>`}
  ${a.ok === false ? `<textarea maxlength="1000" placeholder="Was soll anders sein?" aria-label="Was soll anders sein?">${esc(a.text)}</textarea>${fertig(p) ? '' : '<div class="r"><button data-fertig>Fertig</button></div>'}` : ''}<small>${p.wahl && a.wahl != null ? 'Gewählt: ' + esc((p.wahl.find(x => x[1] === a.wahl) || [])[0]) : ''}</small></section>` };
function malen() {
  const box = el && el.querySelector('#tv-l'); if (!box) return;
  const neu = liste.filter(p => !fertig(p)), alt = liste.filter(fertig).sort((a, b) => (antwort[b.id].t || 0) - (antwort[a.id].t || 0));
  box.innerHTML = (neu.map(punkt).join('') || '<p>Alles durchgegangen. 👍</p>')
    + (alt.length ? `<button class="alt" data-alt aria-expanded="${altAuf}">Bearbeitet (${alt.length}) ${altAuf ? '▴' : '▾'}</button>${altAuf ? alt.map(punkt).join('') : ''}` : '');
}
export async function oeffnen() {
  if (el) return;
  offenGehalten = new Set(); altAuf = false;
  el = document.createElement('div'); el.id = 'tv'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Testversion');
  el.innerHTML = `<style>${CSS}</style><div><div class="in"><h3>🧪 Testversion</h3><div id="tv-l"><p>Lade …</p></div></div>
    <div class="unten"><button data-ende>Testversion beenden</button><button class="main" data-zu>Weiter testen</button></div></div>`;
  document.body.appendChild(el);
  el.onclick = e => {
    if (e.target === el || e.target.closest('[data-zu]')) { el.remove(); el = null; return }
    if (e.target.closest('[data-ende]')) return Testversion.beenden();
    if (e.target.closest('[data-alt]')) { altAuf = !altAuf; return malen() }
    const b = e.target.closest('button'), s = b && b.closest('section'); if (!s) return;
    const id = s.dataset.id;
    if (b.dataset.fertig != null) { offenGehalten.delete(id); return malen() }
    if (b.dataset.w != null) return Testversion.schrift(b.dataset.w).then(() => { offenGehalten.add(id); malen() }).catch(() => { s.querySelector('small').textContent = 'Dafür braucht es Internet' });
    if (b.dataset.nimm != null) { offenGehalten.delete(id); sichern(id, { ok: true, wahl: Testversion.schrift.jetzt() }); return malen() }
    if (b.dataset.ok == null) return;
    const ok = b.dataset.ok === '1'; if (ok) offenGehalten.delete(id); else offenGehalten.add(id);
    sichern(id, { ok }); malen(); if (!ok) el.querySelector(`[data-id="${id}"] textarea`).focus();
  };
  let uhr = {};
  el.oninput = e => { const s = e.target.closest('section'); if (!s) return; const id = s.dataset.id, text = e.target.value; antwort[id].text = text; clearTimeout(uhr[id]); uhr[id] = setTimeout(() => sichern(id, { text }), 700) };
  try {
    liste = await (await fetch('testliste.json', { cache: 'no-cache' })).json();
    const x = await speicher(); if (x) { const d = await x.F.getDoc(x.ref); antwort = (d.exists() && d.data().v) || {} }
  } catch (e) { console.warn('Testliste', e) }
  malen();
}
