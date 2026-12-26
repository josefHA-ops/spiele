// Watten – Schreibblock für echte Karten (Josef 26.12.2026): nur mitschreiben, gleiche Punkte wie im Kartenspiel.
// Stand in WA.B = {names, first, start, rules, runden:[{herz, st:[Stiche | null = ausgestiegen]}], cur:{herz, st:[… | undefined]}}.
(function (WA) {
  const { esc, $, load, store } = KB, A = Ablauf;
  const GAST = () => A.tisch && !A.host;
  let gemeldet = false;
WA.B = null;
const leer = n => ({ herz: false, st: Array(n).fill(-1) });   // -1 = noch nicht eingetragen
/* Punkte einer Runde: Stiche −1 je Stich, keiner +5, Herz doppelt; ausgestiegen ±0; zu zweit bekommt der andere −5 (Herz −10) */
function punkte(st, herz) {
  const m = herz ? 2 : 1, aus = st.filter(x => x === null).length;
  if (st.length === 2 && aus) return st.map(x => x === null ? null : -5 * m);
  return st.map(x => x === null ? null : x ? -x * m : 5 * m);
}
/* Alle Stände von vorne durchgerechnet: [[nach Runde 1], [nach Runde 2], …] */
function staende(B, runden = B.runden) {
  let s = B.names.map(() => B.start);
  return runden.map(r => { const d = punkte(r.st, r.herz); s = s.map((x, i) => d[i] === null ? x : WA.neuerStand(x, d[i], B.rules)); return s });
}
const stand = (B, runden) => staende(B, runden).pop() || B.names.map(() => B.start);
function sieger(B, s) {
  const min = Math.min(...s); if (B.rules.ziel === 'genau' ? min !== 0 : min > 0) return [];
  return s.map((x, i) => x === min ? i : -1).filter(i => i >= 0);
}
/* Was fehlt noch? '' = kann eingetragen werden */
function fehlt(st) {
  const n = st.length, aus = st.filter(x => x === null).length;
  if (n === 2 && aus) return aus === 1 ? '' : 'Einer muss mitspielen';
  if (n - aus < 2) return 'Zwei müssen mitspielen';
  const sum = st.reduce((a, x) => a + (x > 0 ? x : 0), 0), offen = st.includes(-1);
  return sum > 5 ? 'Zu viele Stiche, es gibt nur 5' : offen ? 'Tipp bei jedem die Stiche an' : sum < 5 ? `Noch ${5 - sum} ${sum === 4 ? 'Stich' : 'Stiche'} offen` : '';
}
/* Nach jedem Tipp: Bleibt nur noch einer übrig, steht sein Rest fest */
function ergaenzen(st) {
  if (st.length === 2 && st.includes(null)) return st.map(x => x === null ? null : -1);
  const sum = st.reduce((a, x) => a + (x > 0 ? x : 0), 0), offen = st.filter(x => x === -1).length;
  return offen === 1 && sum <= 5 && st.length > 1 ? st.map(x => x === -1 ? 5 - sum : x) : st;
}
function blockStart(su) {
  const r = su.regeln || {}, n = su.spieler.length;
  gemeldet = false; WA.g = null;
  WA.B = { names: su.spieler.map(x => x.name), first: (su.start + n - 1) % n, start: 20,
    rules: { ziel: r.ziel === 'null' ? 'null' : 'genau', drueber: r.drueber === 'bleibt' ? 'bleibt' : 'drauf' }, runden: [], cur: leer(n) };
  sichern(); WA.render();
}
function sichern() {
  if (GAST()) { Net.send({ t: 'act', a: 'block', B: WA.B }); return }
  store('wa-block', WA.B); if (A.tisch) Net.send({ t: 'block', B: WA.B }); ende();
}
function ende() {
  const B = WA.B, s = stand(B), w = sieger(B, s); if (!w.length) { gemeldet = false; return } if (gemeldet) return; gemeldet = true;
  const mx = Math.max(...s);
  A.ende({ sieger: w, verlierer: s.map((x, i) => x === mx && !w.includes(i) ? i : -1).filter(i => i >= 0), rang: { werte: s, wenig: true } });
}
function blockLaden() {
  WA.B = load('wa-block', null); if (!WA.B || !WA.B.names) { WA.B = null; return false }
  WA.g = null; gemeldet = false; WA.render(); if (A.tisch) Net.send({ t: 'block', B: WA.B }); ende(); return true;
}
function blockVonTisch(B) { WA.B = B; WA.g = null; if (A.host) sichern(); WA.render() }

/* ---------- Anzeige ---------- */
function blockZeigen(el) {
  const B = WA.B, n = B.names.length, s = stand(B), min = Math.min(...s), zu = sieger(B, s).length > 0, c = B.cur, grund = fehlt(c.st);
  const geber = (B.first + B.runden.length) % n;
  let h = '';
  if (!zu) {
    const neu = grund ? [] : sieger(B, stand(B, [...B.runden, c])), pt = grund ? [] : punkte(c.st, c.herz);
    h += `<div class="card wb"><div class="wb-kopf"><h2>Spiel ${B.runden.length + 1}</h2><span>${esc(B.names[geber])} gibt</span></div>
      <button class="wb-herz" data-b="herz" aria-pressed="${c.herz}">♥ Herz-Trumpf <b>${c.herz ? 'zählt doppelt' : 'nein'}</b></button>
      ${B.names.map((x, i) => `<div class="wb-sp"><div class="wb-n"><b>${esc(x)}</b><span>${pt[i] ? `${pt[i] > 0 ? '+' : '−'}${Math.abs(pt[i])} · ` : ''}steht bei <b>${s[i]}</b></span></div>
        <div class="wb-z" role="group" aria-label="Stiche ${esc(x)}">${[0, 1, 2, 3, 4, 5].map(k => `<button data-b="st" data-p="${i}" data-k="${k}" aria-pressed="${c.st[i] === k}">${k}</button>`).join('')}<button class="aus" data-b="st" data-p="${i}" data-k="aus" aria-pressed="${c.st[i] === null}">raus</button></div></div>`).join('')}
      <button class="btn main wb-ok" data-b="ok" ${grund ? 'disabled' : ''}>${grund || (neu.length ? `Eintragen, ${neu.map(i => esc(B.names[i])).join(' und ')} gewinnt` : 'Eintragen')}</button></div>`;
  }
  const L = staende(B);
  h += `<div class="card"><h2>Punktestand</h2><div style="overflow-x:auto"><table class="wb-t"><thead><tr><th></th>${B.names.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>
    ${B.runden.map((r, k) => { const d = punkte(r.st, r.herz); return `<tr><td>${k + 1}${r.herz ? ' <span class="hz">♥</span>' : ''}</td>${L[k].map((x, i) => `<td><b>${x}</b> <small>${d[i] === null ? 'raus' : (d[i] > 0 ? '+' : '−') + Math.abs(d[i])}</small></td>`).join('')}</tr>` }).reverse().join('')}
    <tr><td></td>${B.names.map(() => `<td><b>${B.start}</b></td>`).join('')}</tr></tbody></table></div>
    ${B.runden.length ? '<button class="btn" data-b="zurueck" style="margin-top:12px;width:100%">Letztes Spiel ändern</button>' : ''}</div>`;
  el.innerHTML = h;
  if (window.Live) Live.ereignis(B.runden.length ? `Spiel ${B.runden.length} ist eingetragen` : 'Nach jedem Spiel die Stiche antippen');
}
$('#app').addEventListener('click', e => {
  const t = e.target.closest('[data-b]'); if (!t || !WA.B || A.pausiert || (A.tisch && A.ich < 0)) return;   // Zuschauer tragen nichts ein
  const B = WA.B, c = B.cur, was = t.dataset.b;
  if (was === 'herz') c.herz = !c.herz;
  if (was === 'st') {
    const p = +t.dataset.p, k = t.dataset.k === 'aus' ? null : +t.dataset.k;
    const st = c.st.slice(); st[p] = st[p] === k ? -1 : k;
    c.st = st[p] === -1 ? st : ergaenzen(st.length === 2 && k !== null ? st.map((x, i) => i === p ? k : 5 - k) : st);   // zu zweit ergibt sich der andere immer
  }
  if (was === 'ok') { if (fehlt(c.st)) return; B.runden.push(c); B.cur = leer(B.names.length) }
  if (was === 'zurueck') { const r = B.runden.pop(); if (r) B.cur = r }
  WA.render(); sichern();
});
  Object.assign(WA, { blockStart, blockLaden, blockZeigen, blockVonTisch, blockPunkte: punkte, blockFehlt: fehlt, blockStand: stand, blockSieger: sieger });
})(window.WA = window.WA || {});
