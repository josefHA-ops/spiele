/* Spielebuch: die vier Bereiche Überblick, Rangliste, Spiele; Partien nur für den Verwalter */
import * as B from '../buch.js';
import { spitz } from '../spitz.js';
import { SPIELE } from '../spiele.js';
import * as Zeit from './spielzeit.js';
import { Z, st, esc, admin, bild, bilanz, key, mit, name, tagText, gefiltert, spielOptionen, ZEIT, TABS } from './zustand.js';
const I = window.I, $ = s => document.querySelector(s);
const wahl = (f, liste, wert, label) => `<select data-f="${f}" aria-label="${label}">${liste.map(([v, t]) =>
  `<option value="${esc(v)}" ${wert === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
const schalter = (f, liste) => `<div class="schalter">${liste.map(([v, t]) =>
  `<button data-s="${f}" data-v="${v}" aria-pressed="${st[f] === v}">${t}</button>`).join('')}</div>`;
const spielWahl = (f = 'spiel', l = spielOptionen()) => wahl(f, [['', 'Alle Spiele'], ...l], st[f], 'Spiel');
const filter = () => `<div class="filter">${wahl('zeit', ZEIT, st.zeit, 'Zeitraum')}${spielWahl()}</div>`;
export const zahlen = b => `<div class="zahlen"><span><b>${b.n}</b>Partie${b.n === 1 ? '' : 'n'}</span><span><b>${b.siege}</b>Sieg${b.siege === 1 ? '' : 'e'}</span><span><b>${b.rate} %</b>gewonnen</span></div>`;

/* Eine Partie: Sieger vorn und fett, die anderen dahinter */
export function partie(e, mitTag) {
  const o = e.sp.map((s, i) => ({ s, i, g: B.gewonnen(e, i) })).sort((x, y) => (y.g - x.g) || (x.s.p || 99) - (y.s.p || 99));
  const wer = l => l.map(({ s }) => esc(spitz(s.u, s.n)) + (s.pt != null ? `&nbsp;${esc(s.pt)}` : '')).join(', '), sieger = o.filter(x => x.g), rest = o.filter(x => !x.g);
  return `<button class="zeile partie" data-p="${esc(e.id)}">${bild(e.spiel)}<span class="text"><b>${esc(e.name)}${e.quelle === 'echt' ? ' <em>am Tisch</em>' : ''}</b>
    <span>${sieger.length ? `<strong>🏆 ${wer(sieger)}</strong>` : 'Unentschieden: '}${rest.length ? (sieger.length ? ' · ' : '') + wer(rest) : ''}</span></span>${mitTag ? `<small>${tagText(e.datum)}</small>` : ''}</button>`;
}
/* Gewertet wird erst ab 5 Partien (Josef 25.12.2026), sonst steht 1 Sieg aus 1 Partie ganz oben. Wer weniger hat, steht ohne Platz darunter. */
const AB = 5;
function rangZeile(r, platz) {
  const p = Math.round(r.rate * 100);
  return `<button class="zeile rang${r.key === Z.D.ich ? ' ich' : ''}${platz ? '' : ' ohne'}" data-wer="${esc(r.key)}"><i>${platz ? ['🥇', '🥈', '🥉'][platz - 1] || platz : '–'}</i>
    <span class="text"><b>${esc(name(r.key))}</b><span>${r.siege} von ${r.partien} gewonnen</span><span class="balken"><u style="width:${p}%"></u></span></span><strong>${p} %</strong></button>`;
}
export function rangZeilen(alle, hoechstens = 99) {
  const R = alle.filter(r => r.partien >= AB), rest = alle.filter(r => r.partien < AB).sort((a, b) => b.partien - a.partien || b.siege - a.siege);
  const besser = (x, r) => x.rate > r.rate || (x.rate === r.rate && (x.siege > r.siege || (x.siege === r.siege && x.partien > r.partien)));
  const mehr = rest.slice(0, Math.max(0, hoechstens - R.length));
  return R.slice(0, hoechstens).map(r => rangZeile(r, 1 + R.filter(x => besser(x, r)).length)).join('')
    + (mehr.length ? `<p class="trenn">Wertung ab ${AB} Partien</p>${mehr.map(r => rangZeile(r)).join('')}` : '');
}

/* Wer mit mir (oder einer anderen Person) am meisten gespielt hat */
export function haeufigster(k) {
  const m = {}; for (const e of mit(k)) for (const s of e.sp) { const x = key(s); if (x !== k && !B.versteckt.has(x)) m[x] = (m[x] || 0) + 1 }
  return (Object.entries(m).sort((a, b) => b[1] - a[1])[0] || [])[0];
}
function blick() {
  const { D } = Z, T = (D.rek && D.rek.titel) || {}, b = bilanz(D.ich), gegner = haeufigster(D.ich);
  const zusatz = (t, v) => { if (t.id === 'koenig') return `${v.w} Rekord${v.w === 1 ? '' : 'e'}`;
    const n = B.rekordName(String(v.key || '').replace('|', '_'), SPIELE); return t.id === 'serie' ? `${v.w} Siege in Folge` : n ? n.name : '' };
  const titel = B.TITEL.map(t => { const v = T[t.id], da = v && !B.versteckt.has(v.uid);
    return `<button data-titel="${t.id}" class="${da && v.uid === D.ich ? 'ich' : ''}"><i>${t.e}</i><small>${t.name}</small><b>${da ? esc(spitz(v.uid, v.name)) : 'noch frei'}</b><small>${da ? esc(zusatz(t, v)) : ''}</small></button>` }).join('');
  let duell = '';
  if (gegner) { const V = B.vergleich(D.eintraege, D.namen, D.ich, gegner);
    duell = `<h2>Dein häufigster Gegner</h2><div class="karte"><button class="zeile duell" data-wer="${esc(gegner)}"><span class="text"><b>${esc(name(gegner))}</b><span>${V.n} gemeinsame Partien</span></span><strong>${V.a} : ${V.b}</strong><i>›</i></button></div>` }
  return `${b.n ? `<h2>Deine Bilanz</h2><button class="karte flach" data-wer="${esc(D.ich)}">${zahlen(b)}</button>` : ''}
    <h2>Titel</h2><div class="titel">${titel}</div>${duell}
    ${D.eintraege.length ? '' : leer()}${admin() ? `<button class="btn breit" data-tab="partien">Partien verwalten ${I.knopf('Nur du siehst diesen Knopf, zum Verbessern und Nachtragen.')}</button>` : ''}`;
}
const leer = () => `<p class="leer">Noch keine Partien. ${I.knopf('Spiele in der App tragen sich am Ende selbst ein, nicht gegen den Computer.')}</p>`;

const SPNAME = Object.fromEntries(SPIELE.map(s => [s.id, s.name]));
function spielzeit() {
  const S = Zeit.stand();
  if (S === null) { Zeit.laden().then(() => { if (st.tab === 'rang' && st.art === 'zeit') zeichne() }); return '<p class="leer">Lade Spielzeiten …</p>' }
  if (typeof S === 'string') return `<p class="leer">${navigator.onLine ? 'Spielzeiten konnten nicht geladen werden.' : 'Die Spielzeit braucht Internet.'}</p>`;
  const sp = st.zspiel, wert = x => sp ? (x.sek[sp] || 0) : x.ges, L = S.filter(x => wert(x) > 0).sort((a, b) => wert(b) - wert(a)), max = L.length ? wert(L[0]) : 1;
  const spiele = [...new Set(S.flatMap(x => Object.keys(x.sek)))].filter(id => SPNAME[id]).map(id => [id, SPNAME[id]]).sort((a, b) => a[1].localeCompare(b[1], 'de'));
  const top = x => SPNAME[(Object.entries(x.sek).sort((a, b) => b[1] - a[1])[0] || [])[0]];
  return `<div class="filter">${spielWahl('zspiel', spiele)}${I.knopf(admin() ? 'Gezählt wird, solange ein Spiel läuft. Du siehst als Verwalter alle Zeiten.'
    : 'Deine Zeit und die, die andere für dich freigeben. Wer deine sieht, stellst du in Mein Bereich ein.')}</div><div class="karte" id="zeiten">${L.map((x, i) =>
    `<button class="zeile rang${x.uid === Z.D.ich ? ' ich' : ''}" data-wer="${esc(x.uid)}"><i>${i + 1}</i><span class="text"><b>${esc(x.name)}</b>${sp || !top(x) ? '' : `<span>am meisten ${esc(top(x))}</span>`}
      <span class="balken"><u style="width:${Math.round(wert(x) / max * 100)}%"></u></span></span><strong>${Zeit.dauer(wert(x))}</strong></button>`).join('') || '<p class="leer">Noch keine Spielzeit gemessen.</p>'}</div>`;
}
function rang() {
  const h = schalter('art', [['siege', 'Siege'], ['zeit', 'Spielzeit']]);
  if (st.art === 'zeit') return h + spielzeit();
  const R = B.rangliste(gefiltert(), Z.D.namen, st.spiel);
  return h + filter() + `<div class="karte">${rangZeilen(R) || '<p class="leer">In diesem Zeitraum keine Partien.</p>'}</div>`;
}

/* Spiele: mit Rekordhalter; antippen öffnet das Spiel (blaetter.js) */
export const rekordeVon = id => B.rekordListe(Z.D.rek, SPIELE).filter(r => { const i = r.key.indexOf('_'), a = r.key.slice(0, i), b = r.key.slice(i + 1);
  return a === id || (a === 'solo' && (b === id || b.startsWith(id + '-'))) });
function spiele() {
  const h = schalter('welche', [['zusammen', 'Zusammen'], ['allein', 'Allein']]), zahl = {};
  if (st.welche === 'allein') {
    const L = B.rekordListe(Z.D.rek, SPIELE).filter(r => r.key.startsWith('solo_'));
    return h + `<div class="karte">${L.map(r => `<div class="zeile${r.uid === Z.D.ich ? ' ich' : ''}">${bild(r.id)}<span class="text"><b>${esc(r.name)}</b>
      <span>${r.zusatz ? esc(r.zusatz.slice(3)) + ' · ' : ''}👑 ${esc(r.wer)}</span></span><strong>${esc(r.w)}<small>${esc(r.einheit)}</small></strong></div>`).join('') || '<p class="leer">Noch keine Rekorde.</p>'}</div>`;
  }
  for (const e of Z.D.eintraege) zahl[e.spiel] = (zahl[e.spiel] || 0) + 1;
  const L = spielOptionen().sort((a, b) => zahl[b[0]] - zahl[a[0]]);
  return h + `<div class="karte">${L.map(([id, n]) => { const r = rekordeVon(id)[0];
    return `<button class="zeile" data-spiel="${esc(id)}">${bild(id)}<span class="text"><b>${esc(n)}</b><span>${zahl[id]} Partie${zahl[id] === 1 ? '' : 'n'}${r ? ` · 👑 ${esc(r.wer)}` : ''}</span></span><i>›</i></button>` }).join('') || leer()}</div>`;
}
function partien() {
  const L = gefiltert().filter(e => !st.spiel || e.spiel === st.spiel), plus = admin() ? '<button class="btn main plus" data-x="eintragen">+ Echtes Spiel</button>' : '';
  let h = filter(), tag = '';
  L.slice(0, Z.zeigen).forEach(e => { const t = tagText(e.datum); if (t !== tag) { h += `${tag ? '</div>' : ''}<h2>${t}</h2><div class="karte">`; tag = t } h += partie(e) });
  return h + (tag ? '</div>' : Z.D.eintraege.length ? '<p class="leer">Keine Partien in diesem Zeitraum.</p>' : leer())
    + (L.length > Z.zeigen ? `<button class="btn breit" data-x="weiter">Ältere zeigen (${L.length - Z.zeigen})</button>` : '') + plus;
}
export function zeichne() {
  const a = $('#app'); $('#leiste').innerHTML = TABS.map(([v, e, t]) => `<button data-tab="${v}" ${st.tab === v ? 'aria-current="page"' : ''}><i>${e}</i>${t}</button>`).join('');
  if (Z.fehler) { a.innerHTML = `<p class="leer">${esc(Z.fehler)}</p><button class="btn breit" data-x="neu">Nochmal versuchen</button>`; return }
  if (!Z.D) return;
  if (st.spiel && !spielOptionen().some(x => x[0] === st.spiel)) st.spiel = '';
  a.innerHTML = { blick, rang, spiele, partien }[st.tab]();
}
