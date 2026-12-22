/* Leere Tische auflösen (Josef 22.12.2026): passiert an einem Tisch eine Stunde lang nichts, verschwindet er.
   Läuft im Push-Dienst auf dem NUC (push-dienst.js), wirkt also auch, wenn alle Handys zu sind.
   „Etwas passiert“ = jemand kommt oder geht, Spiel gewählt/beendet, Abstimmung, Chat, Spielzug.
   Zählt NICHT: App in den Hintergrund/wieder nach vorn (leute/<uid>/da) und die Lebenszeichen der Handys im Spiel. */
const crypto = require('crypto');
const ENDE = +process.env.TISCH_LEER_MS || 3600e3, TAKT = +process.env.TISCH_TAKT_MS || 5 * 60e3;
const STUMM = ['hb', 'hello', '_log'];   // Spiel-Nachrichten, die das Handy von selbst schickt

/* Fingerabdruck des Tischs ohne die reine Anwesenheit */
function abdruck(t) {
  const leute = Object.fromEntries(Object.entries(t.leute || {}).map(([u, l]) => { const { da, f, ...rest } = l || {}; return [u, rest] }));
  return crypto.createHash('sha1').update(JSON.stringify({ ...t, leute })).digest('hex');
}
/* jüngster Zeitstempel im Tisch – für Tische, die der Dienst noch nicht kennt */
function juengste(t) {
  const z = [t.t, t.abst && t.abst.t, t.spiel && t.spiel.t, ...Object.values(t.leute || {}).map(l => l && l.ab), ...Object.values(t.chat || {}).map(c => c && c.t)];
  return Math.max(0, ...z.filter(x => typeof x === 'number'));
}

module.exports = function tische({ rt, stand, merke, log, sicher, tot }) {
  const T = stand.tische ||= {};   // code → { a: Abdruck, t: letzte Bewegung }
  const bewegt = code => { if (T[code]) T[code].t = Date.now() };
  /* Spielzüge: jede neue Nachricht unter spielnetz/<Tisch> (außer Lebenszeichen) */
  const gesehen = new Set(); let erst = true;
  rt.ref('spielnetz').on('value', sicher(s => {
    const jetzt = new Set();
    for (const [code, spiele] of Object.entries(s.val() || {}))
      for (const kanaele of Object.values(spiele || {}))
        for (const L of Object.values(kanaele || {}))
          for (const [key, m] of Object.entries(L || {})) {
            jetzt.add(key); if (erst || gesehen.has(key)) continue;
            let d; try { d = JSON.parse(m) } catch (e) { continue }
            if (d && !STUMM.includes(d.t)) bewegt(code);
          }
    gesehen.clear(); jetzt.forEach(k => gesehen.add(k)); erst = false;
  }, 'Tisch-Züge'), tot('Tisch-Züge'));

  async function aufloesen(code, t) {   // wie „Tisch auflösen“ in der App (tisch.js dissolve)
    const weg = { [`tische/${code}`]: null, [`spielnetz/${code}`]: null, [`anklopfen/${code}`]: null, [`tippt/${code}`]: null };
    for (const [an, st] of Object.entries(t.eingeladen || {})) if (st === 'offen') weg[`einladungen/${an}/${t.host}`] = null;
    for (const uid of Object.keys(t.leute || {})) weg[`glocke/${uid}/dran_${code}`] = null;
    await rt.ref().update(weg);
  }
  async function pruefen() {
    const alle = (await rt.ref('tische').get()).val() || {}, jetzt = Date.now();
    for (const [code, t] of Object.entries(alle)) {
      if (!t) continue;
      const a = abdruck(t), alt = T[code];
      if (!alt) { const offen = Object.values(t.leute || {}).some(l => l && l.da); T[code] = { a, t: offen ? jetzt : juengste(t) || jetzt } }
      else if (alt.a !== a) T[code] = { a, t: jetzt };
      if (jetzt - T[code].t < ENDE) continue;
      await aufloesen(code, t); delete T[code]; log('Tisch aufgelöst (1 Stunde nichts passiert)', code);
    }
    for (const code of Object.keys(T)) if (!alle[code]) delete T[code];
    merke();
  }
  const lauf = sicher(pruefen, 'Tische');
  setTimeout(lauf, Math.min(TAKT, 20000)); setInterval(lauf, TAKT);
};
