/* „Kreise“ (nur Verwalter, ☰ Mein Bereich): wer sieht wen. Namen und Einteilung stehen nur in der Datenbank unter kreise/ (nur Admins lesen).
     kreise/liste/<id>/name · kreise/leute/<uid>/<id> = true · kreise/alle/<uid> = true (immer in jedem Kreis) · kreise/wartet/<mail>/<id>
   Was die anderen davon haben, rechnet admin/kreise.js aus (sieht/…). */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const CSS = `
#kreise[hidden]{display:none}
#kreise{position:fixed;inset:0;z-index:91;background:#0008;display:flex;align-items:flex-end;justify-content:center;font:17px/1.35 Atkinson Hyperlegible Next,system-ui,sans-serif}
#kreise>div{background:var(--bg,#eef3fb);color:var(--ink,#0e1a2e);width:100%;max-width:520px;height:94vh;display:flex;flex-direction:column;
  border-radius:22px 22px 0 0}
#kreise .in{overflow:auto;padding:14px 14px 4px;flex:1}
#kreise h3{margin:0 0 10px;font-size:23px}#kreise h4{margin:14px 0 6px;font-size:18px}
#kreise section{padding:10px 12px;margin-bottom:10px;border-radius:16px;background:light-dark(#fff,#111d31)}
#kreise section>b{font-size:19px}#kreise small{opacity:.75}
#kreise p{margin:4px 0;opacity:.8}
.kr-ch{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.kr-ch button,#konto .kr-ch button{width:auto;min-height:44px;margin:0;padding:0 14px;border:0;border-radius:22px;font:600 16px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer;
  background:light-dark(#dfe7f4,#24344f);color:light-dark(#0e1a2e,#e8eefc)}
.kr-ch button[aria-pressed=true],#konto .kr-ch button[aria-pressed=true]{background:#0d6b4a;color:#fff;box-shadow:inset 0 0 0 2px #fff}
.kr-ch button[aria-pressed=true]::before{content:"✓ "}
#kreise .z{display:flex;align-items:center;gap:8px;min-height:56px}#kreise .z span{flex:1}
#kreise input{flex:1;min-width:0;min-height:48px;border:0;border-radius:14px;padding:0 14px;font:17px Atkinson Hyperlegible Next,system-ui,sans-serif;
  background:light-dark(#fff,#24344f);color:inherit}
#kreise .fuss{padding:8px 14px calc(12px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:8px}
#kreise .fuss form{display:flex;gap:8px}
#kreise .k{min-height:48px;border:0;border-radius:24px;padding:0 18px;background:#17599f;color:#fff;font:700 17px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}
#kreise .k.alt{background:none;color:inherit;box-shadow:inset 0 0 0 2px #8889}#kreise .k.rot{background:#a32b2b}`;
let el = null, fb = null, D = null, bearb = null, neu = false, meld = '';
async function boot() { if (!fb) { fb = await import('./fb.js'); await fb.auth.authStateReady() } return fb }
const sortiert = o => Object.entries(o || {}).sort((a, b) => String(a[1].name).localeCompare(String(b[1].name), 'de'));

export async function oeffnen() {
  if (!el) {
    css(); el = document.createElement('div'); el.id = 'kreise';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Kreise');
    el.onclick = klick; el.onsubmit = absenden; document.body.appendChild(el);
  }
  el.hidden = false; D = null; bearb = null; neu = false; meld = ''; zeichne(); await laden();
}
function css() { if (document.getElementById('kreise-css')) return; const s = document.createElement('style'); s.id = 'kreise-css'; s.textContent = CSS; document.head.appendChild(s) }
async function laden() {
  try {
    const { F, R } = await boot();
    const [k, m, a, v] = await Promise.all(['kreise', 'members', 'admins', 'kennen'].map(p => F.get(R(p)).then(s => s.val() || {})));
    D = { liste: k.liste || {}, leute: k.leute || {}, alle: k.alle || {}, m, a, v };
  } catch (e) { console.warn('Kreise', e); meld = 'Konnte nicht geladen werden. Internet da?' }
  zeichne();
}
const chip = (an, text, daten) => `<button type="button" aria-pressed="${!!an}" ${daten}>${esc(text)}</button>`;
function zeichne() {
  const oben = el.querySelector('.in') ? el.querySelector('.in').scrollTop : 0;
  const L = D ? sortiert(D.liste) : [], n = id => D.a[id] || D.alle[id];
  const paare = !D ? [] : Object.keys(D.v).flatMap(a => Object.keys(D.v[a]).filter(b => a < b && D.v[a][b] === 'ja' && (D.v[b] || {})[a] === 'ja').map(b => [a, b]));
  const name = u => (D.m[u] || {}).name || '?';
  el.innerHTML = `<div><div class="in"><h3>Kreise ${window.I ? I.knopf('Wer keinen gemeinsamen Kreis hat, sieht den anderen nur in Rekorden und Ranglisten. Außer dir sieht niemand die Kreise.') : ''}</h3>
    ${meld ? `<p role="alert">${esc(meld)}</p>` : ''}${!D ? (meld ? '' : '<p>Lade …</p>') : `
    ${sortiert(D.m).filter(([u]) => !D.a[u]).map(([u, p]) => `<section><b>${esc(p.name)}</b>${p.g ? '' : ' <small>noch ohne Google</small>'}
      <div class="kr-ch">${chip(D.alle[u], '★ Immer alle', `data-alle="${esc(u)}"`)}
      ${n(u) ? '' : L.map(([id, k]) => chip((D.leute[u] || {})[id], k.name, `data-u="${esc(u)}" data-id="${esc(id)}"`)).join('')}</div></section>`).join('')}
    <h4>Kreise bearbeiten</h4>
    <section>${L.map(([id, k]) => bearb === id ? `<form class="z" data-um="${esc(id)}"><input maxlength="30" value="${esc(k.name)}" aria-label="Name"><button class="k">OK</button>
        <button type="button" class="k rot" data-loesch="${esc(id)}">Löschen</button></form>`
      : `<div class="z"><span>${esc(k.name)}</span><button type="button" class="k alt" data-bearb="${esc(id)}">Ändern</button></div>`).join('') || '<p>Noch keiner.</p>'}</section>
    ${paare.length ? `<h4>Haben sich beim Spielen gefunden</h4><section>${paare.map(([a, b]) => `<div class="z"><span>${esc(name(a))} + ${esc(name(b))}</span>
      <button type="button" class="k alt" data-los="${esc(a)}" data-los2="${esc(b)}">Lösen</button></div>`).join('')}</section>` : ''}`}</div>
    <div class="fuss">${neu ? '<form data-neu><input maxlength="30" placeholder="Name des Kreises" aria-label="Name des Kreises"><button class="k">Anlegen</button></form>'
      : '<button type="button" class="k alt" data-neuauf>+ Neuer Kreis</button>'}<button type="button" class="k" data-zu>Fertig</button></div></div>`;
  el.querySelector('.in').scrollTop = oben;
  const i = el.querySelector('form input'); if (i) i.focus({ preventScroll: true });
}
async function schreibe(u) {
  meld = '';
  try { await fb.F.update(fb.F.ref(fb.rt), u) } catch (e) { console.warn('Kreise', e); meld = 'Hat nicht geklappt. Internet da?' }
  await laden();
}
function klick(e) {
  if (e.target === el || e.target.closest('[data-zu]')) { el.hidden = true; return }
  const b = e.target.closest('button'); if (!b || !D) return; const d = b.dataset;
  const an = b.getAttribute('aria-pressed') === 'true';
  if (d.alle || d.u) b.setAttribute('aria-pressed', !an);
  if (d.alle) return schreibe({ ['kreise/alle/' + d.alle]: an ? null : true });
  if (d.u) return schreibe({ [`kreise/leute/${d.u}/${d.id}`]: an ? null : true });
  if (d.bearb) { bearb = d.bearb; neu = false; return zeichne() }
  if ('neuauf' in d) { neu = true; bearb = null; return zeichne() }
  if (d.los) return schreibe({ [`kennen/${d.los}/${d.los2}`]: 'aus', [`kennen/${d.los2}/${d.los}`]: 'aus' });
  if (d.loesch) {
    if (!b.classList.contains('sicher')) { b.classList.add('sicher'); b.textContent = 'Wirklich?'; return }
    const u = { ['kreise/liste/' + d.loesch]: null };
    for (const x of Object.keys(D.leute)) if (D.leute[x][d.loesch]) u[`kreise/leute/${x}/${d.loesch}`] = null;
    bearb = null; return schreibe(u);
  }
}
function absenden(e) {
  e.preventDefault(); const f = e.target, n = f.querySelector('input').value.trim().slice(0, 30); if (!n) return;
  const id = f.dataset.um || 'k' + Math.random().toString(36).slice(2, 10);
  bearb = null; neu = false; schreibe({ [`kreise/liste/${id}/name`]: n });
}

/* Auswahl beim Erstellen eines Accounts (konto.js) */
export async function auswahl(box) {
  css();
  try {
    const { F, R } = await boot(), L = sortiert((await F.get(R('kreise/liste'))).val());
    box.innerHTML = L.length ? `<p style="margin:10px 0 0">Kreise</p><div class="kr-ch">${L.map(([id, k]) => chip(false, k.name, `data-id="${esc(id)}"`)).join('')}</div>` : '';
    box.onclick = e => { const b = e.target.closest('[data-id]'); if (b) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true') };
  } catch (e) { console.warn('Kreise', e) }
}
export const gewaehlt = box => [...box.querySelectorAll('[aria-pressed=true]')].map(b => b.dataset.id);
/* pfad: leute/<uid> oder wartet/<mail> (Google-Account: die uid gibt es erst beim ersten Anmelden) */
export async function speichere(pfad, ids) {
  if (!ids.length) return;
  const { F, R } = await boot(); await F.update(R('kreise/' + pfad), Object.fromEntries(ids.map(i => [i, true])));
}
