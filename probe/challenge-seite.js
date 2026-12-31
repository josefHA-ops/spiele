/* Fenster „Tagesaufgabe“ auf der Startseite: die 2 Aufgaben von heute, eigene Serie und Rangliste (jetzt / beste je). */
import './stufen.js';
import * as C from './challenge.js';
import { SPIEL } from './spiele.js';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const CSS = `
#ta[hidden]{display:none}
#ta{position:fixed;inset:0;z-index:91;background:#0008;display:flex;align-items:flex-end;justify-content:center;font:17px/1.35 Atkinson Hyperlegible Next,system-ui,sans-serif}
#ta>div{background:var(--bg,#eef3fb);color:var(--ink,#0e1a2e);width:100%;max-width:520px;max-height:94vh;display:flex;flex-direction:column;border-radius:22px 22px 0 0}
#ta .in{overflow:auto;padding:14px 14px 4px}
#ta h3{margin:0;font-size:23px}#ta .st{margin:4px 0 10px;font-weight:600}
#ta a.auf{display:flex;align-items:center;gap:12px;min-height:68px;margin:0 0 8px;padding:8px 12px;border-radius:16px;background:light-dark(#fff,#111d31);color:inherit;text-decoration:none}
#ta a.auf svg{width:40px;height:40px;flex:none;border-radius:10px;background:#17599f}
#ta a.auf span{flex:1;display:flex;flex-direction:column}#ta a.auf b{font-size:19px}
#ta a.auf i{font-style:normal;font-size:26px}
#ta a.auf.ok{box-shadow:inset 0 0 0 3px #2fb35a}
#ta table{width:100%;border-collapse:collapse;margin:8px 0}
#ta th,#ta td{padding:6px 4px;text-align:right;border-bottom:1px solid #8883}#ta th:first-child,#ta td:first-child{text-align:left}
#ta tr.ich{color:#b07d00;font-weight:700}
#ta .zu{margin:6px 14px calc(12px + env(safe-area-inset-bottom));min-height:50px;border:0;border-radius:25px;background:#17599f;color:#fff;font:700 19px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}`;
let el = null, zuF = null;

/* Zurück aus einem Spiel: das Handy zeigt die Seite oft unverändert aus dem Speicher → offenes Fenster neu füllen (Josef 23.12.) */
async function auffrischen() {
  if (!el || el.hidden || document.visibilityState === 'hidden') return;
  zeichne(); await C.abgleichen(); zeichne(); rang();
}
addEventListener('pageshow', auffrischen);
addEventListener('focus', auffrischen);
document.addEventListener('visibilitychange', auffrischen);

export async function oeffnen(zu) {
  zuF = zu || null;
  if (!el) {
    const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
    el = document.createElement('div'); el.id = 'ta'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Tagesaufgabe');
    el.onclick = e => { if (e.target === el || e.target.closest('.zu')) schliessen() };
    document.body.appendChild(el);
  }
  el.hidden = false; zeichne(); el.querySelector('.in').scrollTop = 0;
  await C.abgleichen(); zeichne(); rang();
}
export function schliessen() { if (!el || el.hidden) return; el.hidden = true; const f = zuF; zuF = null; f && f() }
function zeichne() {
  const d = C.tagNr(), z = C.laden(), st = C.stufe(z, d), ok = C.erledigt(z, d), serie = C.aktuell(z, d).s;
  const alt = el.querySelector('#ta-rang');
  const zeile = (a, i) => {
    const s = SPIEL[a.id];
    const lv = a.art === 'allein' && Stufen.LEVEL.includes(a.id);
    const raetsel = { wortraten: 'Errate ein Wort auf', zahlenschieben: 'Von vorne bis' }[a.id] || 'Löse ein Rätsel auf';
    const was = a.art === 'allein' ? (lv ? `${raetsel} Level ${a.ziel}` : a.id === 'merkfolge' ? `Merk dir ${a.ziel} Felder` : `Erreiche Level ${a.ziel}`) : `${['watten', 'kritisch', 'maexle', 'stiche'].includes(a.id) ? 'Kurzes Spiel: g' : 'G'}ewinne gegen den Computer${a.ohne ? '' : ' (' + C.STAERKE[a.ziel] + (a.ziel < 2 ? ' oder höher' : '') + ')'}`;
    return `<a class="auf${ok[i] ? ' ok' : ''}" href="${s.datei}${a.art==='computer'||lv?'#aufgabe'+a.ziel:''}">${s.svg}<span><b>${esc(s.name)}</b>${was}</span><i>${ok[i] ? '✅' : '›'}</i></a>`;
  };
  el.innerHTML = `<div><div class="in"><h3>🎯 Tagesaufgabe · Tag ${st} ${window.I ? I.knopf('Starte die Aufgaben hier. Schaffst du beide an einem Tag, wächst deine Serie. 2 Tage pro Woche darfst du auslassen.') : ''}</h3>
    <p class="st">🔥 ${serie} in Folge · 🏆 ${z.b || 0} beste · 🛟 ${C.jokerFrei(z, d)} frei</p>
    ${C.aufgaben(d, st).map(zeile).join('')}
    <div id="ta-rang">${alt ? alt.innerHTML : 'Lade Rangliste …'}</div></div>
    <button class="zu">Zurück</button></div>`;
}
async function rang() {
  let html;
  try {
    const { F, R, auth } = await import('./fb.js'); await auth.authStateReady();
    const [c, m] = await Promise.all([F.get(R('challenge')), F.get(R('members'))]);
    const mv = m.val() || {}, ich = auth.currentUser.uid, d = C.tagNr();
    const L = Object.entries(c.val() || {}).filter(([u, x]) => x.b && mv[u] && (mv[u].g || u === ich))
      .map(([u, x]) => ({ u, n: mv[u].name || x.n, s: C.aktuell(x, d).s, b: x.b })).sort((a, b) => b.s - a.s || b.b - a.b);
    html = !L.length ? '<p>Noch hat niemand einen Tag geschafft.</p>'
      : `<table><tr><th>Name</th><th>🔥 jetzt</th><th>🏆 beste</th></tr>${L.map(x => `<tr class="${x.u === ich ? 'ich' : ''}"><td>${esc(x.n)}</td><td>${x.s}</td><td>${x.b}</td></tr>`).join('')}</table>`;
  } catch (e) { console.warn('Tagesaufgabe Rangliste', e); html = '<p>Die Rangliste braucht Internet.</p>' }
  const p = el.querySelector('#ta-rang'); if (p) p.innerHTML = html;
}
