/* Spielebuch: was sich beim Antippen öffnet – eine Person (mit Direktvergleich), ein Spiel, eine Partie, ein Titel */
import * as B from '../buch.js';
import { spitz } from '../spitz.js';
import { SPIELE } from '../spiele.js';
import * as Zeit from './spielzeit.js';
import { Z, esc, admin, bild, bilanz, key, name, sheet, tagText } from './zustand.js';
import { haeufigster, partie, rangZeilen, rekordeVon, zahlen } from './anzeige.js';
const I = window.I, ZU = '<button class="btn main breit unten" data-x="zu">Zurück</button>';
const rekordZeile = (r, mitName) => `<div class="zeile"><span class="text"><b>${esc(mitName ? r.wer : r.name)}</b><span>${esc(r.zusatz ? r.zusatz.slice(3) : 'Rekord')}</span></span>
  <strong>${esc(r.w)}<small>${esc(r.einheit)}</small></strong></div>`;

let wer = '', gegen = '';
export function person(k, g) {
  const { D } = Z; wer = k; gegen = g || (k === D.ich ? haeufigster(k) : D.ich);
  const P = B.spielerListe(D.eintraege, D.namen).filter(p => p.key !== k), b = bilanz(k), R = B.rekordListe(D.rek, SPIELE).filter(r => r.uid === k), S = Zeit.stand();
  if (!P.some(p => p.key === gegen)) gegen = haeufigster(k) || '';
  if (S === null) Zeit.laden().then(() => { const el = document.querySelector('#sheet [data-zeit]'); if (el && wer === k) el.innerHTML = zeit(k) });
  const rein = B.spielerListe(D.eintraege, D.namen).some(p => p.key === k) ? name(k) : ((Array.isArray(S) && S.find(x => x.uid === k)) || {}).name || '?';
  sheet(`<h3>${esc(rein)}${k === D.ich ? ' <small>(du)</small>' : ''}</h3>${zahlen(b)}
    ${gegen ? `<h2>Direktvergleich ${I.knopf('Gezählt wird, wer in gemeinsamen Partien besser platziert war.')}</h2><div class="karte" id="duell">${duell(P)}</div>` : ''}
    <div data-zeit>${S ? zeit(k) : ''}</div>${R.length ? `<h2>Rekorde</h2><div class="karte">${R.map(r => rekordZeile(r)).join('')}</div>` : ''}${ZU}`);
}
export const andererGegner = g => { gegen = g; const el = document.querySelector('#duell'); if (el) el.innerHTML = duell(B.spielerListe(Z.D.eintraege, Z.D.namen).filter(p => p.key !== wer)) };
function duell(P) {
  const { D } = Z, V = B.vergleich(D.eintraege, D.namen, wer, gegen), na = name(wer), nb = name(gegen), L = V.letztes;
  const kopf = `<div class="vs"><span>${esc(na)}</span><b>${V.a} : ${V.b}</b><select data-gegen aria-label="Vergleichen mit">${P.map(p =>
    `<option value="${esc(p.key)}" ${p.key === gegen ? 'selected' : ''}>${esc(spitz(p.key, p.name))}</option>`).join('')}</select></div>`;
  if (!V.n) return kopf + '<p class="leer">Noch nicht zusammen gespielt.</p>';
  const gew = L.w === 'a' ? na : L.w === 'b' ? nb : null;
  return kopf + Object.entries(V.spiele).sort((x, y) => y[1].n - x[1].n).map(([s, r]) => `<div class="gegen"><b>${r.a}</b><span>${esc(s)}<span class="balken zwei"><u style="flex:${r.a}"></u><i style="flex:${r.gleich}"></i><u style="flex:${r.b}"></u></span></span><b>${r.b}</b></div>`).join('')
    + `<p class="revanche">${gew ? `👉 <b>${esc(gew === na ? nb : na)}</b> hat noch eine Revanche gut` : '👉 Zuletzt unentschieden'} <small>(${esc(L.e.name)}, ${tagText(L.e.datum)})</small></p>`;
}
function zeit(k) {
  const S = Zeit.stand(), x = Array.isArray(S) && S.find(y => y.uid === k); if (!x) return '';
  const N = Object.fromEntries(SPIELE.map(s => [s.id, s.name])), L = Object.entries(x.sek).filter(([id]) => N[id]).sort((a, b) => b[1] - a[1]).slice(0, 3);
  return `<h2>Spielzeit <small>${Zeit.dauer(x.ges)}</small></h2><div class="karte">${L.map(([id, s]) => `<div class="zeile">${bild(id)}<span class="text"><b>${esc(N[id])}</b></span><strong>${Zeit.dauer(s)}</strong></div>`).join('')}</div>`;
}
export function spiel(id) {
  const E = Z.D.eintraege.filter(e => e.spiel === id), R = rekordeVon(id); if (!E.length) return;
  sheet(`<h3>${bild(id)}${esc(E[0].name)}</h3>${R.length ? `<h2>Rekorde</h2><div class="karte">${R.map(r => rekordZeile(r, true)).join('')}</div>` : ''}
    <h2>Rangliste</h2><div class="karte">${rangZeilen(B.rangliste(E, Z.D.namen).slice(0, 5))}</div>
    <h2>Zuletzt gespielt<button class="mehr" data-alle="${esc(id)}">Alle ${E.length} ›</button></h2><div class="karte">${E.slice(0, 3).map(e => partie(e, true)).join('')}</div>${ZU}`);
}
const darfAendern = e => admin() || (e.quelle === 'echt' && e.von === Z.D.ich);
export function details(id) {
  const e = Z.D.eintraege.find(x => x.id === id); if (!e) return;
  const o = e.sp.map((s, i) => ({ s, i })).sort((x, y) => (x.s.p || 99) - (y.s.p || 99)), punkte = e.sp.some(s => s.pt != null);
  const uhr = e.quelle === 'app' ? new Date(e.datum).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr' : 'am Tisch gespielt';
  sheet(`<h3>${bild(e.spiel)}${esc(e.name)}</h3><p class="note">${tagText(e.datum)} · ${uhr}</p><div class="karte">${o.map(({ s, i }) => `<button class="zeile rang${key(s) === Z.D.ich ? ' ich' : ''}" ${B.versteckt.has(key(s)) ? 'disabled' : `data-wer="${esc(key(s))}"`}>
    <i>${B.gewonnen(e, i) ? '🏆' : esc(s.p || '–')}</i><span class="text"><b>${esc(spitz(s.u, s.n))}</b></span>${punkte ? `<strong>${esc(s.pt ?? '–')}<small>Punkte</small></strong>` : ''}</button>`).join('')}</div>
  ${darfAendern(e) ? `<div class="row"><button class="btn" data-x="bearbeiten" data-id="${esc(e.id)}">Bearbeiten</button><button class="btn weg" data-x="loeschen" data-id="${esc(e.id)}">Löschen</button></div>` : ''}${ZU}`);
}
export function titel(id) {
  const t = B.TITEL.find(x => x.id === id), v = ((Z.D.rek && Z.D.rek.titel) || {})[id], da = v && !B.versteckt.has(v.uid), n = da && B.rekordName(String(v.key || '').replace('|', '_'), SPIELE);
  sheet(`<h3>${t.e} ${t.name}</h3><p>Diesen Titel hat, wer ${{ koenig: 'die meisten Rekorde hält', jaeger: 'zuletzt jemandem einen Rekord abgenommen hat', serie: 'die längste Siegesserie geschafft hat' }[id]}.</p>
    <div class="karte"><div class="zeile"><span class="text"><b>${da ? esc(spitz(v.uid, v.name)) : 'noch frei'}</b>${n ? `<span>${esc(n.name)}</span>` : ''}</span>${da && id !== 'jaeger' ? `<strong>${esc(v.w)}<small>${id === 'koenig' ? 'Rekorde' : 'Siege in Folge'}</small></strong>` : ''}</div></div>${ZU}`);
}
