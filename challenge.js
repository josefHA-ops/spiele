/* Tagesaufgabe (Josef 23.12.2026): 2 Aufgaben pro Tag (ein Allein-Spiel: Level erreichen · ein Spiel gegen den Computer: gewinnen),
   für alle dieselben Spiele, reihum. Beide geschafft = ein Tag Serie, jeder Tag Serie macht es schwerer (bis Stufe 30).
   2 verpasste Tage je Woche (Mo–So) sind frei (Joker), sonst beginnt die Serie bei 1. Versuche beliebig oft.
   Stand: Handy challenge:<uid> und Realtime Database challenge/<uid> = {n, s:Serie, b:beste Serie, t:letzter geschaffter Tag,
   j:[Joker-Tage], h:{d:Tag, ok:[0|1,0|1]}}. Tage = laufende Nummer (Datum am Handy).
   Gemeldet wird von solo.js (Level, nur heute begonnene Läufe) und ablauf.js (Sieg gegen den Computer). */
export const JOKER = 2, ENDE = 30;
/* Allein: [Level an Tag 1, Level ab Tag 30] · Computer: höchste Stärke des Spiels (-1 = hat keine); verlangt wird höchstens Mittel (Josef 23.12.) */
export const ALLEIN = [['gams-flucht', 3, 8], ['sudoku', 2, 3], ['brezn-wurm', 2, 5], ['farbensortieren', 2, 5], ['alm-segler', 2, 5],
  ['minenfeld', 2, 4], ['kistl-packer', 2, 5], ['wortraten', 2, 3], ['brezn-fang', 3, 7], ['zahlenschieben', 3, 5], ['merkfolge', 6, 12],
  ['bilderraetsel', 2, 5], ['alm-paare', 2, 5]];
export const COMPUTER = [['watten', -1], ['vier-gewinnt', 2], ['kniffel', 2], ['muehle', 2], ['neunerln', -1], ['paare-duell', 2],
  ['schiffe', -1], ['weidezaun', 2], ['maexle', 1], ['kritisch', -1], ['drei-in-reih', 1], ['stiche', -1]];
/* Stiche kommt erst ab 24.12. in die Reihe, damit sich die Aufgabe vom 23.12. nicht mitten am Tag ändert */
const STICHE_AB = 20811;
export const STAERKE = ['Leicht', 'Mittel', 'Schwer'];

export const tagNr = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const woche = t => Math.floor((t + 3) / 7);   // Montag bis Sonntag
/* Serie, wie sie am Tag d noch gilt: verpasste Tage dazwischen brauchen Joker */
export function aktuell(z, d) {
  let s = (z && z.s) || 0; const j = [...((z && z.j) || [])];
  if (!s || !z.t) return { s: 0, j };
  for (let k = z.t + 1; k < d; k++) {
    if (j.filter(x => woche(x) === woche(k)).length >= JOKER) { s = 0; break }
    j.push(k);
  }
  return { s, j: j.slice(-12) };
}
export const jokerFrei = (z, d) => JOKER - aktuell(z, d).j.filter(x => woche(x) === woche(d)).length;
export const stufe = (z, d) => z && z.t === d ? z.s : aktuell(z, d).s + 1;
export function aufgaben(d, st) {
  const f = (Math.min(st, ENDE) - 1) / (ENDE - 1);
  const [a, von, bis] = ALLEIN[d % ALLEIN.length], L = d < STICHE_AB ? COMPUTER.slice(0, -1) : COMPUTER, [c, max] = L[d % L.length];
  return [{ id: a, art: 'allein', ziel: Math.round(von + (bis - von) * f) },
    { id: c, art: 'computer', ziel: max < 0 ? 0 : Math.min(max, st < 10 ? 0 : 1), ohne: max < 0 }];
}
export const erledigt = (z, d) => z && z.h && z.h.d === d ? [!!z.h.ok[0], !!z.h.ok[1]] : [false, false];

/* ---------- Speichern ---------- */
const uid = () => (window.Auth && Auth.konto && Auth.konto.uid) || (window.Konto && Konto.user && Konto.user.uid) || null;
export const laden = () => { try { return JSON.parse(localStorage.getItem('challenge:' + uid())) || {} } catch (e) { return {} } };
const merken = z => { try { localStorage.setItem('challenge:' + uid(), JSON.stringify(z)) } catch (e) { } };
export function zusammen(a, b) {   // zwei Handys: das zuletzt geschaffte zählt, Häkchen vom selben Tag werden vereint
  a = a || {}; b = b || {};
  const z = { ...((a.t || 0) >= (b.t || 0) ? a : b) };
  z.b = Math.max(a.b || 0, b.b || 0);
  const ha = a.h || { d: 0 }, hb = b.h || { d: 0 };
  if (ha.d || hb.d) z.h = ha.d === hb.d ? { d: ha.d, ok: [0, 1].map(i => ha.ok[i] || hb.ok[i] ? 1 : 0) } : ha.d > hb.d ? ha : hb;
  return z;
}
export async function abgleichen() {
  try {
    const { F, R, auth } = await import('./fb.js'); await auth.authStateReady();
    const u = auth.currentUser; if (!u || u.isAnonymous || u.uid !== uid()) return laden();
    const fern = (await F.get(R('challenge/' + u.uid))).val();
    const z = zusammen(laden(), fern); merken(z);
    const k = (window.Auth && Auth.konto) || (window.Konto && Konto.user) || {};
    if (z.h) {
      const neu = { n: String(k.display || k.name || '?').slice(0, 30), s: z.s || 0, b: z.b || 0, t: z.t || 0, j: z.j || [], h: z.h };
      await F.set(R('challenge/' + u.uid), neu);
    }
  } catch (e) { console.warn('Tagesaufgabe', e) }
  return laden();
}
/* Ergebnis aus einem Spiel: wert = erreichtes Level bzw. Stärke des Computers */
export function meld(spiel, wert, art) {
  if (!uid()) return;
  const d = tagNr(), z = laden(), ok = erledigt(z, d), A = aufgaben(d, stufe(z, d));
  const i = A.findIndex((a, n) => !ok[n] && a.id === spiel && a.art === art && (a.ohne || wert >= a.ziel));
  if (i < 0) return;
  ok[i] = true; z.h = { d, ok: ok.map(Number) };
  const fertig = ok[0] && ok[1] && z.t !== d;
  if (fertig) { const a = aktuell(z, d); z.s = a.s + 1; z.j = a.j; z.t = d; z.b = Math.max(z.b || 0, z.s) }
  merken(z); abgleichen();
  schild(fertig ? `🎉 Tag ${z.s} geschafft!` : '🎯 Aufgabe geschafft! Noch eine.');
}
function schild(text) {
  const e = document.createElement('div'); e.textContent = text; e.setAttribute('role', 'status');
  e.style.cssText = 'position:fixed;left:12px;right:12px;top:64px;z-index:400;pointer-events:none;background:#ffd54a;color:#2a1d00;'
    + 'border-radius:16px;padding:12px;text-align:center;font:700 20px Atkinson Hyperlegible Next,system-ui,sans-serif;box-shadow:0 4px 18px #0007';
  document.body.appendChild(e); setTimeout(() => e.remove(), 3500);
}
