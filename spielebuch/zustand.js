/* Spielebuch: gemeinsamer Zustand und kleine Helfer für alle Dateien in spielebuch/ */
import * as B from '../buch.js';
import { spitz } from '../spitz.js';
import { SPIEL } from '../spiele.js';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const ss = {
  get: k => { try { return JSON.parse(sessionStorage.getItem(k)) } catch (e) { return null } },
  set: (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)) } catch (e) { } },
};
export const TABS = [['blick', '🏠', 'Überblick'], ['rang', '🏆', 'Rangliste'], ['spiele', '🎲', 'Spiele']];
export const Z = { D: null, fehler: '', zeigen: 30 };   // D = Daten aus buch.js, zeigen = so viele Partien stehen in der Liste
export const st = Object.assign({ tab: 'blick', zeit: 'alle', spiel: '', art: 'siege', zspiel: '', welche: 'zusammen' }, ss.get('buch-ansicht') || {});
export const merk = () => ss.set('buch-ansicht', st);
export const admin = () => !!((window.Auth && Auth.konto) || {}).admin;
/* Die Liste der Partien gibt es nur für den Verwalter zum Verbessern: niemand soll sehen, wer mit wem gespielt hat (Josef 25.12.2026) */
if (!TABS.some(t => t[0] === st.tab) && !(st.tab === 'partien' && admin())) st.tab = 'blick';

const tagVon = ms => new Date(ms).setHours(0, 0, 0, 0);
export function tagText(ms) {
  const n = Math.round((tagVon(Date.now()) - tagVon(ms)) / 864e5), d = new Date(ms);
  if (n === 0) return 'Heute'; if (n === 1) return 'Gestern';
  return d.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'long', ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) });
}
export const ZEIT = [['alle', 'Gesamt'], ['jahr', 'Dieses Jahr'], ['12m', 'Letzte 12 Monate'], ['30t', 'Letzte 30 Tage']];
export function gefiltert() {
  const n = new Date(), ab = { jahr: new Date(n.getFullYear(), 0, 1).getTime(), '12m': Date.now() - 365 * 864e5, '30t': Date.now() - 30 * 864e5 }[st.zeit] || 0;
  return Z.D.eintraege.filter(e => e.datum >= ab);
}
export const key = s => B.schluessel(s, Z.D.namen);
export const name = k => { const p = B.spielerListe(Z.D.eintraege, Z.D.namen).find(x => x.key === k); return p ? spitz(k, p.name) : '?' };
export const mit = k => Z.D.eintraege.filter(e => e.sp.some(s => key(s) === k));
export function bilanz(k) {
  const L = mit(k), n = L.filter(e => e.sp.some((s, i) => key(s) === k && B.gewonnen(e, i))).length;
  return { n: L.length, siege: n, rate: L.length ? Math.round(n / L.length * 100) : 0 };
}
export function spielOptionen() {
  const m = new Map(); for (const e of Z.D.eintraege) m.set(e.spiel, e.name);
  return [...m].sort((a, b) => a[1].localeCompare(b[1], 'de'));
}
export const bild = id => `<span class="bild" aria-hidden="true">${SPIEL[id] ? SPIEL[id].svg : '🃏'}</span>`;

/* Bogen von unten; die Zurück-Taste am Handy schließt ihn */
const zu = () => { const d = document.querySelector('#sheet'); if (d) d.remove(); return !!d };
let beiZu = () => { };
export const wennZu = f => { beiZu = f };
addEventListener('popstate', () => { if (zu()) beiZu() });
export function sheet(html) {
  let d = document.querySelector('#sheet');
  if (!html) { if (zu()) { beiZu(); if (history.state && history.state.blatt) history.back() } return }
  if (!d) {
    d = document.createElement('div'); d.id = 'sheet'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    document.body.appendChild(d); if (!(history.state && history.state.blatt)) history.pushState({ blatt: 1 }, '');
  }
  const alt = d.firstElementChild, oben = alt && html.includes('data-ff=') ? alt.scrollTop : 0;   // Formular: beim Neuzeichnen nicht nach oben springen
  d.innerHTML = `<div>${html}</div>`; d.firstElementChild.scrollTop = oben;
}
