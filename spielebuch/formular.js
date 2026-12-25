/* Spielebuch: echte Spiele eintragen/bearbeiten und freie Namen Accounts zuordnen (nur Verwalter; Bearbeiten auch der, der eingetragen hat) */
import * as B from '../buch.js';
import { SPIELE } from '../spiele.js';
import { Z, esc, sheet, spielOptionen } from './zustand.js';
const $ = s => document.querySelector(s), I = window.I;
const APP = SPIELE.filter(s => !s.buch && !s.solo);
let neuLaden = async () => { };
export const beiAenderung = f => { neuLaden = f };
/* Formular für echte Spiele (nur Josef) und zum Bearbeiten */
let F = null, ACC = null;
export const offen = () => !!F, weg = () => { F = null };
export async function formular(id) {
  if (!ACC) { try { ACC = await B.accounts() } catch (e) { ACC = [] } }
  const e = id && Z.D.eintraege.find(x => x.id === id);
  F = e ? { id, spiel: e.spiel, name: e.name, datum: new Date(e.datum).toISOString().slice(0, 10), quelle: e.quelle, von: e.von, x: e.x || {},
    sp: e.sp.map((s, i) => ({ n: s.n, u: s.u || null, p: s.p || '', pt: s.pt ?? '' })), mehr: true, anders: false }
    : { spiel: '', name: '', datum: new Date().toISOString().slice(0, 10), quelle: 'echt', sp: [], mehr: true, anders: false };
  zeigFormular();
}
function kandidaten() {
  const m = new Map();
  for (const a of ACC || []) m.set('u:' + a.uid, { n: a.name, u: a.uid });
  for (const p of B.spielerListe(Z.D.eintraege, Z.D.namen)) if (p.account) { if (!m.has('u:' + p.key)) m.set('u:' + p.key, { n: p.name, u: p.key }) } else m.set('n:' + p.name.toLowerCase(), { n: p.name, u: null });
  for (const n of Object.values(Z.D.namen)) if (n && !n.uid && n.name) m.set('n:' + n.name.toLowerCase(), { n: n.name, u: null });
  return [...m.values()].sort((a, b) => a.n.localeCompare(b.n, 'de'));
}
function zeigFormular(msg = '') {
  const sel = F.sp, K = kandidaten(), istDrin = k => sel.some(s => k.u ? s.u === k.u : !s.u && s.n.toLowerCase() === k.n.toLowerCase());
  const frei = spielOptionen().filter(([v]) => v.startsWith('x:'));
  const n = sel.length;
  sheet(`<h3>${F.id ? 'Partie bearbeiten' : 'Echtes Spiel eintragen'}</h3>
  <label class="f">Spiel<select data-ff="spiel"><option value="">– bitte wählen –</option>${APP.map(s => `<option value="${s.id}" ${F.spiel === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}${frei.map(([v, t]) => `<option value="${esc(v)}" ${F.spiel === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}<option value="_neu" ${F.anders ? 'selected' : ''}>Anderes Spiel …</option></select></label>
  ${F.anders ? `<label class="f">Name des Spiels<input data-ff="name" value="${esc(F.name)}" maxlength="30" placeholder="z. B. Rommé, Poker, Darts"></label>` : ''}
  <label class="f">Datum<input type="date" data-ff="datum" value="${esc(F.datum)}"></label>
  <div class="note">Mitspieler</div>
  <div class="chips">${K.map((k, i) => `<button data-k="${i}" class="${istDrin(k) ? 'an' : ''}">${esc(k.n)}</button>`).join('')}</div>
  <div class="row" style="margin-top:4px"><input data-ff="neuname" maxlength="30" placeholder="Neuer Name (ohne Account)" style="flex:1;min-height:42px;border-radius:10px;border:2px solid var(--line);background:var(--bg);padding:0 10px"><button class="btn" data-x="neuname">+ Dazu</button></div>
  ${n ? `<table class="erg" data-izeile><tr><th>Name ${I.knopf('Platz 1 = Sieger, bei Gleichstand mehrere. Punkte sind freiwillig.')}</th><th style="width:30%">Punkte</th><th style="width:26%">Platz</th></tr>
  ${sel.map((s, i) => `<tr><td>${esc(s.n)}</td><td><input type="number" inputmode="numeric" data-pt="${i}" value="${esc(s.pt)}"></td><td><select data-pl="${i}"><option value="">–</option>${Array.from({ length: n }, (_, k) => `<option ${+s.p === k + 1 ? 'selected' : ''}>${k + 1}</option>`).join('')}</select></td></tr>`).join('')}</table>
  <div class="row"><button class="btn" data-x="auto">Plätze aus Punkten</button><button class="btn" data-x="mehr">${F.mehr ? 'Mehr Punkte gewinnt' : 'Weniger Punkte gewinnt'} ⇄</button></div>` : ''}
  ${msg ? `<p class="err">${esc(msg)}</p>` : ''}
  <div class="row"><button class="btn main" data-x="speichern">Speichern</button><button class="btn" data-x="zu">Abbrechen</button></div>
  ${F.id || !Object.values(Z.D.namen).some(n => n) ? '' : '<div class="row"><button class="btn leise" data-x="namen">Namen zuordnen</button></div>'}`);
  sheet.K = K;
}
function formLesen() {
  const s = $('#sheet'); if (!s || !F) return;
  const v = q => { const e = s.querySelector(`[data-ff="${q}"]`); return e ? e.value : null };
  if (v('datum') != null) F.datum = v('datum');
  if (v('name') != null) F.name = v('name');
  s.querySelectorAll('[data-pt]').forEach(e => { F.sp[+e.dataset.pt].pt = e.value === '' ? '' : Number(e.value) });
  s.querySelectorAll('[data-pl]').forEach(e => { F.sp[+e.dataset.pl].p = e.value === '' ? '' : Number(e.value) });
}
async function formSpeichern() {
  formLesen();
  let spiel = F.spiel, name = F.name;
  if (F.anders) { name = (F.name || '').trim(); if (!name) return zeigFormular('Bitte den Namen des Spiels eingeben.'); spiel = 'x:' + B.nameKey(name) }
  else { if (!spiel) return zeigFormular('Bitte ein Spiel wählen.'); const a = APP.find(s => s.id === spiel); name = a ? a.name : (spielOptionen().find(x => x[0] === spiel) || [, F.name])[1] }
  if (F.sp.length < 2) return zeigFormular('Bitte mindestens 2 Mitspieler wählen.');
  if (!F.datum) return zeigFormular('Bitte ein Datum wählen.');
  const pt = F.sp.map(s => s.pt === '' ? null : Number(s.pt));
  if (F.sp.some(s => s.p === '')) { if (pt.every(x => x !== null)) { const pl = B.plaetzeAusPunkten(pt, F.mehr); F.sp.forEach((s, i) => s.p = pl[i]) } else return zeigFormular('Bitte für alle einen Platz wählen (oder bei allen Punkte eintragen).') }
  const sp = F.sp.map((s, i) => ({ n: s.n.slice(0, 30), u: s.u || null, p: Number(s.p), pt: pt[i] }));
  if (!sp.some(s => s.p === 1)) return zeigFormular('Mindestens einer muss Platz 1 haben.');
  const d = new Date(F.datum + 'T12:00:00').getTime();
  const e = { spiel, name, datum: d, quelle: F.id ? F.quelle : 'echt', von: F.von, sp, s: sp.map((s, i) => s.p === 1 ? i : -1).filter(i => i >= 0), x: F.x || {} };
  try { await B.speichern(e, F.id); sheet(null); F = null; await neuLaden() } catch (err) { zeigFormular('Speichern hat nicht geklappt' + (navigator.onLine ? '' : ' (kein Internet)') + '.'); console.warn(err) }
}
export async function namenBogen() {
  if (!ACC) { try { ACC = await B.accounts() } catch (e) { ACC = [] } }
  const L = Object.entries(Z.D.namen).filter(([, n]) => n && n.name).sort((a, b) => a[1].name.localeCompare(b[1].name, 'de'));
  sheet(`<h3>Namen zuordnen ${I.knopf('Bekommt jemand ohne Account später einen, hier zuordnen. Dann zählen alte Partien zu seinem Account.')}</h3>
  ${L.length ? `<table>${L.map(([k, n]) => `<tr><td>${esc(n.name)}</td><td><select data-zu="${esc(k)}"><option value="">– kein Account –</option>${ACC.map(a => `<option value="${esc(a.uid)}" ${n.uid === a.uid ? 'selected' : ''}>${esc(a.name)}${a.voll && a.voll !== a.name ? ' (' + esc(a.voll) + ')' : ''}</option>`).join('')}</select></td></tr>`).join('')}</table>` : '<p class="note">Keine freien Namen.</p>'}
  <div class="row"><button class="btn" data-x="zuneu">Fertig</button></div>`);
}

/* Klicks im Bogen; true = erledigt */
export async function klick(t) {
  const x = t.dataset.x;
  if (t.dataset.k !== undefined && F) {
    formLesen(); const k = sheet.K[+t.dataset.k], i = F.sp.findIndex(s => k.u ? s.u === k.u : !s.u && s.n.toLowerCase() === k.n.toLowerCase());
    if (i >= 0) F.sp.splice(i, 1); else F.sp.push({ n: k.n, u: k.u, p: '', pt: '' }); zeigFormular(); return true;
  }
  if (x === 'eintragen') await formular();
  else if (x === 'bearbeiten') await formular(t.dataset.id);
  else if (x === 'loeschen') {
    if (!confirm('Diese Partie wirklich löschen?')) return true;
    try { await B.loeschen(t.dataset.id); sheet(null); await neuLaden() } catch (e) { alert('Löschen hat nicht geklappt.') }
  } else if (x === 'neuname') {
    formLesen(); const n = ($('#sheet [data-ff="neuname"]').value || '').trim().slice(0, 30); if (!n) return true;
    if (!F.sp.some(s => s.n.toLowerCase() === n.toLowerCase())) F.sp.push({ n, u: null, p: '', pt: '' }); zeigFormular();
  } else if (x === 'auto') {
    formLesen(); const pt = F.sp.map(s => s.pt === '' ? null : Number(s.pt));
    if (pt.some(v => v === null)) { zeigFormular('Für „Plätze aus Punkten“ bei allen Punkte eintragen.'); return true }
    const pl = B.plaetzeAusPunkten(pt, F.mehr); F.sp.forEach((s, i) => s.p = pl[i]); zeigFormular();
  } else if (x === 'mehr') { formLesen(); F.mehr = !F.mehr; zeigFormular() }
  else if (x === 'speichern') await formSpeichern();
  else if (x === 'namen') { F = null; await namenBogen() }
  else if (x === 'zuneu') { sheet(null); await neuLaden() }
  else return false;
  return true;
}
export async function geaendert(t) {
  if (t.dataset.ff === 'spiel' && F) {
    formLesen(); if (t.value === '_neu') { F.anders = true; F.spiel = '' } else { F.anders = false; F.spiel = t.value } zeigFormular();
  }
  if (t.dataset.zu !== undefined) {
    try { await B.zuordnen(t.dataset.zu, t.value); Z.D.namen[t.dataset.zu].uid = t.value || null } catch (e) { alert('Zuordnen hat nicht geklappt.') }
  }
}
