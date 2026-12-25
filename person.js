/* Fenster „Person“ auf der Startseite (Josef 24.12.2026): Bild in der Online-Liste antippen → Rekorde, Bilanz, Serie, Spielzeit.
   Spielzeit nur, wenn die Datenbank sie hergibt (zeitfrei/… oder Verwalter); sonst steht dort
   ein Knopf zum Anfragen (zeit-sicht.js, Josef 25.12.2026). */
import * as B from './buch.js';
import * as C from './challenge.js';
import * as M from './mein.js';
import { SPIELE } from './spiele.js';
import { spitz, setze } from './spitz.js';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const CSS = `
#person[hidden]{display:none}
#person{position:fixed;inset:0;z-index:91;background:#0008;display:flex;align-items:flex-end;justify-content:center;
  font:17px/1.35 Atkinson Hyperlegible Next,system-ui,sans-serif}
#person>div{background:var(--bg,#eef3fb);color:var(--ink,#0e1a2e);width:100%;max-width:520px;max-height:94vh;display:flex;
  flex-direction:column;border-radius:22px 22px 0 0}
#person .in{overflow:auto;padding:16px 14px 4px}
#person .kopf{display:flex;align-items:center;gap:12px;margin-bottom:12px}
#person .kopf h3{margin:0;font-size:23px;overflow-wrap:anywhere}#person .kopf small{opacity:.75;font-size:15px}
#person .zahlen{display:flex;gap:8px;margin-bottom:10px}
#person .zahlen>span{flex:1;min-width:0;text-align:center;padding:10px 4px;border-radius:16px;background:light-dark(#fff,#111d31);font-size:14px}
#person .zahlen b{display:block;font-size:21px}
#person section{padding:10px 12px;margin-bottom:10px;border-radius:16px;background:light-dark(#fff,#111d31)}
#person h4{margin:0 0 4px;font-size:18px}
#person p{margin:4px 0;opacity:.8}
#person .z{display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-top:1px solid #8883}
#person .z b{text-align:right;white-space:nowrap}
#person .frag{width:100%;min-height:48px;margin-top:4px;border:0;border-radius:24px;background:#2e7d4f;color:#fff;
  font:600 17px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}
#person .frag:disabled{background:#8883;color:inherit;cursor:default}
#person .wer{flex:1;min-width:0}#person .nz{display:flex;align-items:center}
#person .stift{flex:none;width:44px;height:44px;border:0;background:none;font-size:18px;cursor:pointer}
#person .nenn{display:flex;gap:8px}#person .nenn input{flex:1;min-width:0;min-height:44px;border:0;border-radius:14px;padding:0 12px;
  font:600 19px Atkinson Hyperlegible Next,system-ui,sans-serif;background:light-dark(#fff,#24344f);color:inherit}
#person .nenn button{flex:none;width:44px;height:44px;border:0;border-radius:22px;background:#17599f;color:#fff;font-size:20px;cursor:pointer}
#person .zu{margin:6px 14px calc(12px + env(safe-area-inset-bottom));min-height:50px;border:0;border-radius:25px;background:#17599f;
  color:#fff;font:700 19px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}`;
let el = null, zuF = null, lauf = 0;

export async function oeffnen(p, status, zu) {   // p = Eintrag der Online-Liste {uid, name, av}
  zuF = zu || null;
  if (!el) {
    const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
    el = document.createElement('div'); el.id = 'person'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.onclick = e => { const f = e.target.closest('.frag'); if (f) fragen(f); else if (e.target.closest('.stift')) stift(e.target.closest('.wer')); else if (e.target === el || e.target.closest('.zu')) schliessen() };
    el.onsubmit = e => { e.preventDefault(); nennen(e.target) };
    document.body.appendChild(el);
  }
  const nr = ++lauf;
  el.setAttribute('aria-label', p.name); el.hidden = false;
  el.innerHTML = `<div><div class="in"><div class="kopf">${M.bild(p.av, p.name, true)}<div class="wer" data-u="${esc(p.uid)}" data-echt="${esc(p.echt || p.name)}" data-st="${esc(status)}">${kopf(p.uid, p.echt || p.name, status)}</div></div>
    <div id="person-teil"><p>Lade …</p></div></div><button class="zu">Zurück</button></div>`;
  let html;
  try { html = inhalt(p, await holen(p.uid)) }
  catch (e) { console.warn('Person', e); html = `<p>${navigator.onLine ? 'Konnte nicht geladen werden.' : 'Dafür braucht es Internet.'}</p>` }
  if (nr === lauf) el.querySelector('#person-teil').innerHTML = html;   // inzwischen jemand anderes offen → verwerfen
}
export function schliessen() { if (!el || el.hidden) return; lauf++; el.hidden = true; const f = zuF; zuF = null; f && f() }

/* Bleistift neben dem Namen: „So nenne ich …“ (spitz.js). Eigene Bezeichnung gesetzt → der echte Name steht klein darunter */
const kopf = (uid, echt, status) => { const n = spitz(uid, echt);
  return `<div class="nz"><h3>${esc(n)}</h3><button class="stift" aria-label="${esc(n)} für mich anders nennen">✏️</button></div><small>${n === echt ? '' : esc(echt) + ' · '}${esc(status)}</small>` };
function stift(w) {
  w.innerHTML = `<form class="nenn"><input maxlength="14" autocomplete="off" enterkeyhint="done" aria-label="So nenne ich ${esc(w.dataset.echt)}"
    placeholder="${esc(w.dataset.echt)}" value="${esc(spitz(w.dataset.u, ''))}"><button aria-label="Speichern">✓</button></form><small>Siehst nur du</small>`;
  w.querySelector('input').focus();
}
async function nennen(f) {
  const w = f.closest('.wer'), b = f.querySelector('button'); b.disabled = true;
  try { await setze(w.dataset.u, f.querySelector('input').value); w.innerHTML = kopf(w.dataset.u, w.dataset.echt, w.dataset.st) }
  catch (e) { console.warn('Spitzname', e); b.disabled = false; w.querySelector('small').textContent = navigator.onLine ? 'Hat nicht geklappt – nochmal' : 'Dafür braucht es Internet' }
}
async function fragen(b) {
  b.disabled = true;
  try { await (await import('./zeit-sicht.js')).anfragen(b.dataset.u); b.textContent = 'Angefragt' }
  catch (e) { console.warn('Spielzeit-Anfrage', e); b.disabled = false; b.textContent = navigator.onLine ? 'Hat nicht geklappt – nochmal' : 'Dafür braucht es Internet' }
}

async function holen(uid) {
  const [D, { F, R }] = await Promise.all([B.laden(), import('./fb.js')]);
  let zu = false;
  const [serie, zeit] = await Promise.all([
    F.get(R('challenge/' + uid)).then(s => s.val()).catch(() => null),
    F.get(R('zeit/' + uid)).then(s => s.val()).catch(() => { zu = true; return null })   // nicht freigegeben → gesperrt
  ]);
  const frage = zu && uid !== D.ich ? await (await import('./zeit-sicht.js')).anfrageStand(F, R, D.ich, uid) : '';
  return { D, serie, zeit, frage };
}
const dauer = s => s < 60 ? 'unter 1 Min' : s < 3600 ? Math.round(s / 60) + ' Min'
  : Math.floor(s / 3600) + ' Std ' + Math.floor((s % 3600) / 60) + ' Min';
const zeile = (a, b) => `<div class="z"><span>${esc(a)}</span><b>${esc(b)}</b></div>`;
const teil = (titel, innen) => `<section><h4>${titel}</h4>${innen}</section>`;

function inhalt(p, { D, serie, zeit, frage }) {
  const titel = (D.rek && D.rek.titel) || {};
  const rek = B.rekordListe(D.rek, SPIELE).filter(r => r.uid === p.uid);
  const r = B.rangliste(D.eintraege, D.namen).find(x => x.key === p.uid) || { partien: 0, siege: 0 };
  const v = B.vergleich(D.eintraege, D.namen, D.ich, p.uid);
  const sek = {};
  for (const g of Object.values(zeit || {})) for (const [s, n] of Object.entries(g || {})) if (typeof n === 'number') sek[s] = (sek[s] || 0) + n;
  const zeiten = Object.entries(sek).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
  const name = id => ((SPIELE.find(s => s.id === id) || {}).name || id).replace(/­/g, '');
  const meine = B.TITEL.filter(t => titel[t.id] && titel[t.id].uid === p.uid);
  return `<div class="zahlen"><span><b>${rek.length}</b>Rekorde</span><span><b>${r.siege} / ${r.partien}</b>Siege / Partien</span>
    <span><b>🔥 ${serie ? C.aktuell(serie, C.tagNr()).s : 0}</b>Tagesaufgabe</span></div>
    ${meine.length ? teil('Titel', meine.map(t => zeile(`${t.e} ${t.name}`, '')).join('')) : ''}
    ${v.n ? teil('Ihr zwei', zeile(`Du : ${p.name}`, `${v.a} : ${v.b}`)) : ''}
    ${teil('Rekorde', rek.map(x => zeile(x.name + x.zusatz, `${x.w} ${x.einheit}`)).join('') || '<p>Noch keine.</p>')}
    ${zeiten.length ? teil('Spielzeit', zeile('Gesamt', dauer(zeiten.reduce((a, x) => a + x[1], 0)))
      + zeiten.map(([id, n]) => zeile(name(id), dauer(n))).join('')) : ''}
    ${frage ? teil('Spielzeit', `<button class="frag" data-u="${esc(p.uid)}" ${frage === 'offen' ? 'disabled' : ''}>${frage === 'offen'
      ? 'Angefragt' : 'Spielzeit anfragen'}</button>`) : ''}`;
}
