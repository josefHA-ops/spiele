/* Mit Rekorden angeben (Plan Y, Josef 21.12.2026)
   Am Spielende prüft das Handy, ob ICH einen Rekord habe:
     - „alle“:  Bestwert von allen geknackt (Halter aus Realtime DB rekorde/<key>, VOR dem Push-Dienst gelesen)
     - „eigen“: nur eigener Bestwert (auf dem Handy gemerkt: meine-rekorde, über den Account abgeglichen)
   Arten wie bei der Glocke (v64): Allein-Spiele Punkte · Kniffel Punkte · Karten/Brett Siegesserie (ab 3) · Brett schnellster Sieg (Züge).
   Nur mit Account, nur gegen Menschen (Allein-Spiele zählen immer). Der allererste Wert zählt nicht als Rekord.
   Angeben = Rekord-Karte als Nachricht in den privaten Chat (privat/<paar>, zusätzlich Feld r) bzw. in den Tisch-Chat.
   Höchstens 2 Tipps: „Angeben“ → „Schicken“ (alter Halter bzw. zuletzt gewählte Leute sind schon ausgewählt).
   Je Rekord und Person höchstens einmal (angeben-gesendet). Push an den Empfänger macht der Push-Dienst (chats-Übersicht mit „🏆“). */
import { spitz } from './spitz.js';
import { SPIEL } from './spiele.js';
import './stufen.js';
import * as P from './profilbild/frei.js';
const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const konto = () => (window.Auth && Auth.konto) || null;
export const KARTEN = ['watten', 'kritisch', 'neunerln', 'stiche'], BRETT = ['vier-gewinnt', 'muehle', 'drei-in-reih', 'schiffe'];
const EINHEIT = { punkte: 'Punkte', serie: 'Siege in Folge', zuege: 'Züge' };
const SPRUECHE = {
  alle: ['Schau mal, wer jetzt oben steht. Spoiler: nicht du.', 'Dein Rekord war schön. War.', 'Ich hab dir oben den Platz weggenommen. Sitzt sich gut hier.', 'Soll ich dir zeigen, wie das geht?', 'Bitte nicht weinen, nur üben.'],
  eigen: ['Ich werd immer besser. Zieht euch warm an.', 'Neuer Bestwert. Applaus bitte.']
};
const gen = n => /[sßxz]$/i.test(n) ? n + '’' : n + 's';   // Steffis, Hans’

/* ---------- Rekord prüfen ----------
   {spiel, art:'punkte'|'serie'|'zuege'|'solo', w, klein, einheit, sid (Bestenlisten-id bei Allein-Spielen), eigenAlt (Allein: bisheriger eigener Wert)}
   → null oder {typ, spiel, datei, name, w, alt, vn, einheit, key} */
export async function pruefen(o) {
  const k = konto(); if (!k || typeof o.w !== 'number') return null;
  const key = o.art === 'solo' ? 'solo|' + o.sid : o.spiel + '|' + o.art, rk = key.replace(/[.#$\[\]\/|]/g, '_');
  const mein = ls.get('meine-rekorde') || {}, besser = (a, b) => o.klein ? a < b : a > b;
  const eigenAlt = o.art === 'solo' ? o.eigenAlt : mein[key];
  if (o.art !== 'solo' && (eigenAlt == null || besser(o.w, eigenAlt))) { mein[key] = o.w; ls.set('meine-rekorde', mein); document.dispatchEvent(new Event('einst')) }
  if (o.art === 'serie' && o.w < 3) return null;
  if (!o.w && !o.klein) return null;
  let halter = null;
  try { const { F, R, auth } = await import('./fb.js'); await auth.authStateReady(); halter = (await F.get(R('rekorde/' + rk))).val() } catch (e) { }
  if (halter && o.art === 'solo' && Stufen.veraltet(o.sid, halter.w)) halter = null;
  const s = SPIEL[o.spiel] || {}, basis = { spiel: o.spiel, datei: s.datei, name: s.name || o.spiel, w: o.w, einheit: o.einheit || EINHEIT[o.art] || 'Punkte', key: key + '|' + o.w };
  if (halter && typeof halter.w === 'number' && halter.uid && halter.uid !== k.uid && besser(o.w, halter.w)) return { ...basis, typ: 'alle', alt: halter.w, vn: String(halter.name || 'Jemand').slice(0, 20), vu: halter.uid };
  if (eigenAlt != null && besser(o.w, eigenAlt)) return { ...basis, typ: 'eigen', alt: eigenAlt };
  return null;
}
/* Siegesserie und Bestwerte nach einem Spiel gegen Menschen (ablauf.js). ich = mein Index in setup.spieler */
export async function nachSpiel(spiel, info, ich) {
  if (ich < 0 || !konto()) return [];
  const R = [], sieg = (info.sieger || []).includes(ich), x = info.extra || {};
  if (spiel === 'kniffel' && Array.isArray(info.punkte) && typeof info.punkte[ich] === 'number') R.push(await pruefen({ spiel, art: 'punkte', w: info.punkte[ich] }));
  if (KARTEN.includes(spiel) || BRETT.includes(spiel)) {
    const se = ls.get('meine-serien') || {}; se[spiel] = sieg ? (se[spiel] || 0) + 1 : 0; ls.set('meine-serien', se);
    if (sieg) R.push(await pruefen({ spiel, art: 'serie', w: se[spiel] }));
  }
  if (BRETT.includes(spiel) && sieg && typeof x.zuege === 'number' && x.zuege > 0) R.push(await pruefen({ spiel, art: 'zuege', w: x.zuege, klein: true }));
  return R.filter(Boolean).sort((a, b) => (a.typ === 'alle' ? 0 : 1) - (b.typ === 'alle' ? 0 : 1));
}

/* ---------- Anzeige am Spielende ---------- */
const CSS = `
.an-ban{display:flex;align-items:center;gap:10px;border-radius:16px;padding:8px 10px;margin:8px 0;background:#fff3cf;color:#3a2a00;font:600 16px/1.25 Atkinson Hyperlegible Next,system-ui,sans-serif;text-align:left}
.an-ban span{flex:1}
#ab-ende .an-ban button,.an-ban button{flex:none;min-height:44px;border:0;border-radius:22px;padding:0 16px;background:#e0a100;color:#fff;font:700 17px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}
.an-ban.gross{flex-direction:column;align-items:stretch;text-align:center;font-size:19px;padding:12px}
#ab-ende .an-ban.gross button,.an-ban.gross button{min-height:54px;font-size:21px}
#ab-ende .an-ban{margin:4px 0}
#angeben{position:fixed;inset:0;z-index:95;background:#000b;display:flex;align-items:flex-end;justify-content:center;font:17px/1.35 Atkinson Hyperlegible Next,system-ui,sans-serif}
#angeben>div{position:relative;background:#fff;color:#14243a;width:100%;max-width:520px;max-height:100%;overflow:auto;border-radius:22px 22px 0 0;padding:12px 14px calc(14px + env(safe-area-inset-bottom))}
#angeben .an-zu{position:absolute;right:6px;top:6px;width:48px;height:48px;border:0;background:none;font-size:24px;color:#14243a;cursor:pointer}
#angeben .an-karte{margin:0 48px 10px 0;padding:10px 12px;border-radius:16px;background:linear-gradient(135deg,#ffd54a,#ffb400);color:#3a2a00}
#angeben .an-karte b{display:block;font-size:21px}
#angeben .an-spruch{display:block;width:100%;min-height:64px;padding:10px 12px;border:2px dashed #b9c4d4;border-radius:14px;background:#f4f7fb;color:#14243a;font:500 18px/1.3 Atkinson Hyperlegible Next,system-ui,sans-serif;text-align:left;cursor:text;resize:none;box-sizing:border-box}
#angeben .an-anders{display:block;margin:4px 0 8px auto;min-height:44px;border:0;background:none;color:#17599f;font:600 16px Atkinson Hyperlegible Next,system-ui,sans-serif;text-decoration:underline;cursor:pointer}
#angeben .an-leute{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}
#angeben .an-p{display:flex;flex-direction:column;align-items:center;gap:2px;width:72px;min-height:72px;padding:4px 2px;border:3px solid transparent;border-radius:14px;background:#eef2f8;color:#14243a;font:600 13px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer;overflow:hidden}
#angeben .an-p .av{width:36px;height:36px;border-radius:18px;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:20px;color:#fff}
#angeben .an-p .av img{width:30px;height:30px}
#angeben .an-p span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#angeben .an-p[aria-pressed=true]{border-color:#2fb35a;background:#e3f6e9}
#angeben .an-p:disabled{opacity:.45}
#angeben .an-los{display:block;width:100%;min-height:56px;border:0;border-radius:28px;background:#2fb35a;color:#fff;font:700 21px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}
#angeben .an-los:disabled{background:#9aa7ba}
#angeben .an-err{color:#b3261e;font-weight:600;margin:0 0 8px}
.chat-rek{display:block;margin:2px 0 0;padding:8px 10px;border-radius:12px;background:linear-gradient(135deg,#ffd54a,#ffb400);color:#3a2a00}
.chat-rek b{display:block;font-size:17px}
.chat-rek button{display:block;width:100%;min-height:44px;margin:6px 0 0;border:0;border-radius:22px;background:#2fb35a;color:#fff;font:700 16px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}`;
function css() { if (document.getElementById('angeben-css')) return; const s = document.createElement('style'); s.id = 'angeben-css'; s.textContent = CSS; document.head.appendChild(s) }
/* Grübel-Spiele: der Wert steckt als Level + Punkte in einer Zahl (stufen.js) */
const zeig = (r, v) => Stufen.LEVEL.includes(r.spiel) ? Stufen.text(v) : v;
const mitEinheit = r => Stufen.LEVEL.includes(r.spiel) && r.w >= Stufen.BASIS ? zeig(r, r.w) : `${r.w} ${r.einheit}`;
export function banner(r) {
  if (!r) return ''; css();
  if (r.typ === 'alle') return `<div class="an-ban gross" data-angeben><span>🏆 Du hast ${esc(gen(r.vn))} Rekord geknackt: ${esc(zeig(r, r.alt))} → ${esc(zeig(r, r.w))}</span><button data-angeben-los>Angeben</button></div>`;
  return `<div class="an-ban" data-angeben><span>⭐ Neuer Bestwert: ${esc(mitEinheit(r))}</span><button data-angeben-los>Angeben</button></div>`;
}
/* Karte (im Fenster und im Chat) */
export function karteText(r) {
  if (r.typ === 'alle') return { t: `🏆 ${r.name}: ${zeig(r, r.alt)} → ${mitEinheit(r)}`, u: `Rekord von ${r.vn} geknackt` };
  if (r.typ === 'best') return { t: `${r.platz === 1 ? '🏆' : '⭐'} ${r.name}: ${mitEinheit(r)}`, u: r.platz === 1 ? 'Platz 1 in der Bestenliste' : `Mein Bestwert (Platz ${r.platz})` };
  return { t: `⭐ ${r.name}: ${mitEinheit(r)}`, u: 'Neuer Bestwert' };
}
export function chatKarte(m, ich, meineUid) {   // m.r aus einer Chat-Nachricht
  const r = m.r || {}; css();
  const s = SPIEL[r.s]; if (!s) return '';
  const k = karteText({ typ: ['alle', 'best'].includes(r.typ) ? r.typ : 'eigen', platz: r.p, spiel: r.s, name: s.name, w: r.w, alt: r.alt, vn: r.vn, einheit: String(r.e || 'Punkte').slice(0, 20) });
  if (r.typ === 'alle' && r.vu && r.vu === meineUid) k.u = 'Dein Rekord ist weg!';
  return `<span class="chat-rek"><b>${esc(k.t)}</b>${esc(k.u)}${ich ? '' : `<button data-rek="${esc(s.datei)}">${r.typ === 'alle' ? 'Hol ihn dir zurück' : 'Jetzt spielen'}</button>`}</span>`;
}

/* ---------- Fenster „Angeben“ ---------- */
let R = null, sel = new Set(), spruchI = 0, eigenText = null, leute = [], fehler = '';
const gesendet = () => new Set(ls.get('angeben-gesendet') || []);
const tischCode = () => window.Tisch && Tisch.code && Tisch.data && Tisch.data.leute && Tisch.uid && Tisch.data.leute[Tisch.uid] ? Tisch.code : null;
export async function oeffnen(r) {
  if (!r || !konto()) return; css(); R = r; fehler = ''; eigenText = null;
  spruchI = Math.floor(Math.random() * sp().length);
  const g = gesendet();
  leute = [];
  try {
    const { F, R: RR, auth } = await import('./fb.js'); await auth.authStateReady();
    const { sehe } = await import('./sicht.js'), s = await sehe(F, RR, konto().uid), m = (await F.get(RR('members'))).val() || {};
    leute = Object.entries(m).filter(([id, p]) => s.has(id) && p && p.g).map(([id, p]) => ({ id, name: String(spitz(id, p.name || '?')), av: p.av || null }))
      .sort((a, b) => (b.id === r.vu) - (a.id === r.vu) || a.name.localeCompare(b.name, 'de'));
  } catch (e) { fehler = 'Gerade kein Internet.' }
  const zuletzt = ls.get('angeben-zuletzt') || [];
  sel = new Set();
  if (r.vu && !g.has(r.key + '>' + r.vu) && leute.some(p => p.id === r.vu)) sel.add(r.vu);
  else if (r.typ !== 'alle' && tischCode() && !g.has(r.key + '>tisch:' + tischCode())) sel.add('tisch');
  else zuletzt.filter(id => leute.some(p => p.id === id) && !g.has(r.key + '>' + id)).forEach(id => sel.add(id));
  zeichne();
}
function bildHtml(p) {
  const av = p.av || {}, e = av.e || p.name.charAt(0).toUpperCase();
  const pb = P.bildVon(av.e);
  if (pb) return `<i class="av" style="background:${esc(av.f || '#3d4d66')}">${P.fuellend(pb)}</i>`;
  return /^(otter|phoenix)$/.test(av.e || '') ? `<i class="av" style="background:${esc(av.f || '#3d4d66')}"><img src="${av.e}.svg" alt=""></i>` : `<i class="av" style="background:${esc(av.f || '#3d4d66')}">${esc(e)}</i>`;
}
const sp = () => SPRUECHE[R && R.typ === 'alle' ? 'alle' : 'eigen'];
function spruch() { return eigenText != null ? eigenText : sp()[spruchI % sp().length] }
function zeichne() {
  let d = document.getElementById('angeben');
  if (!R) { if (d) d.remove(); return }
  if (!d) { d = document.createElement('div'); d.id = 'angeben'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Angeben'); document.body.appendChild(d); d.addEventListener('click', klick); d.addEventListener('input', e => { if (e.target.matches('.an-spruch')) eigenText = e.target.value }) }
  const g = gesendet(), k = karteText(R), tc = tischCode();
  const chips = (tc ? [{ id: 'tisch', name: 'Alle am Tisch', tisch: true }] : []).concat(leute);
  d.innerHTML = `<div><button class="an-zu" data-a="zu" aria-label="Schließen">✕</button>
    <div class="an-karte"><b>${esc(k.t)}</b>${esc(k.u)}</div>
    ${eigenText != null ? `<textarea class="an-spruch" maxlength="140" rows="2" aria-label="Eigener Spruch">${esc(eigenText)}</textarea>` : `<button class="an-spruch" data-a="text" aria-label="Spruch selbst schreiben">„${esc(spruch())}“</button>`}
    ${eigenText != null ? '' : '<button class="an-anders" data-a="anders">🔀 Anderer Spruch</button>'}
    <div class="an-leute">${chips.map(p => { const schon = g.has(R.key + '>' + (p.tisch ? 'tisch:' + tc : p.id)); return `<button class="an-p" data-u="${esc(p.id)}" aria-pressed="${sel.has(p.id)}" ${schon ? 'disabled' : ''}>${p.tisch ? '<i class="av" style="background:#0d4a35">👥</i>' : bildHtml(p)}<span>${esc(p.name)}${schon ? ' ✓' : ''}</span></button>` }).join('')}</div>
    ${fehler ? `<p class="an-err" role="alert">${esc(fehler)}</p>` : ''}
    <button class="an-los" data-a="los" ${sel.size ? '' : 'disabled'}>Schicken${sel.size > 1 ? ` (${sel.size})` : ''}</button></div>`;
  const t = d.querySelector('textarea'); if (t && !t.dataset.f) { t.dataset.f = 1; t.focus(); t.setSelectionRange(t.value.length, t.value.length) }
}
async function klick(e) {
  const d = document.getElementById('angeben');
  if (e.target === d) return schliessen();
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.u) { sel.has(b.dataset.u) ? sel.delete(b.dataset.u) : sel.add(b.dataset.u); return zeichne() }
  const a = b.dataset.a;
  if (a === 'zu') return schliessen();
  if (a === 'anders') { spruchI++; return zeichne() }
  if (a === 'text') { eigenText = spruch(); return zeichne() }
  if (a === 'los') {
    const x = String(spruch() || '').trim().slice(0, 200) || 'Neuer Rekord!';
    b.disabled = true; b.textContent = 'Einen Moment …'; fehler = '';
    try { await schicken(x); }
    catch (err) { console.warn('Angeben', err); fehler = 'Hat nicht geklappt. Internet da?'; return zeichne() }
    const n = sel.size; schliessen();
    document.querySelectorAll('[data-angeben-los]').forEach(x => { x.textContent = 'Verschickt ✓'; x.disabled = true });
    if (window.Live && Live.ereignis) Live.ereignis(n > 1 ? 'Angeben verschickt ✓' : 'Verschickt ✓');
  }
}
async function schicken(x) {
  const { F, R: RR, auth } = await import('./fb.js'); await auth.authStateReady();
  const me = auth.currentUser.uid, k = konto(), n = String(k.display || k.name || '?').slice(0, 20), t = F.dbTime();
  const r = { s: R.spiel, typ: R.typ, w: R.w, e: R.einheit, ...(R.typ === 'alle' ? { alt: R.alt, vn: R.vn, ...(R.vu ? { vu: R.vu } : {}) } : R.typ === 'best' ? { p: R.platz } : R.alt != null ? { alt: R.alt } : {}) };
  const g = gesendet(), kurz = ('🏆 ' + R.name + ' ' + zeig(R, R.w) + ' – ' + x).slice(0, 60);
  for (const id of sel) {
    if (id === 'tisch') {
      const c = tischCode(); if (!c) continue;
      await F.set(F.push(RR('tische/' + c + '/chat')), { von: me, n, x, t, r });
      g.add(R.key + '>tisch:' + c); continue;
    }
    const name = (leute.find(p => p.id === id) || {}).name || '?';
    await F.set(F.push(RR('privat/' + [me, id].sort().join('_'))), { von: me, n, x, t, r });
    await F.update(RR('chats'), { [me + '/' + id]: { n: name.slice(0, 20), t, x: kurz, neu: false }, [id + '/' + me]: { n, t, x: kurz, neu: true } }).catch(() => { });
    g.add(R.key + '>' + id);
  }
  ls.set('angeben-gesendet', [...g].slice(-300));
  ls.set('angeben-zuletzt', [...sel].filter(id => id !== 'tisch'));
  document.dispatchEvent(new Event('einst'));
}
export function schliessen() { R = null; zeichne() }
/* Klick auf „Angeben“ in einem Banner: data-angeben-los, Rekord in el._rekord */
export function verbinden(el, r) { if (!el || !r) return; const b = el.querySelector('[data-angeben-los]'); if (b) b.onclick = e => { e.stopPropagation(); oeffnen(r) } }
window.Angeben = { pruefen, nachSpiel, banner, verbinden, oeffnen, chatKarte };
