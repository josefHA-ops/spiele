/* Kreise (Josef 24.12.2026): rechnet aus, wer wen sieht, und schreibt nur das Ergebnis nach sieht/<uid>/<andere> = true.
   Quelle: kreise/ (nur Admins lesen, Aufbau siehe ../kreise.js) + members + admins. Admins und kreise/alle sind immer in jedem Kreis.
   Läuft im Push-Dienst mit; wo keiner läuft (Werkstatt), startet man die Datei über werkstatt/kreise-lauf.js. */
function rechne({ kreise = {}, members = {}, admins = {} }) {
  const liste = kreise.liste || {}, leute = kreise.leute || {}, alle = { ...(kreise.alle || {}), ...admins }, uids = Object.keys(members), out = {};
  for (const a of uids) for (const b of uids) {
    if (a === b) continue;
    if (alle[a] || alle[b] || Object.keys(leute[a] || {}).some(k => liste[k] && (leute[b] || {})[k])) (out[a] ||= {})[b] = true;
  }
  return out;
}
module.exports = ({ rt, db, log, sicher, tot }) => {
  const S = {}; let uhr = null;
  const lauf = sicher(async () => {
    if (!('kreise' in S && 'members' in S && 'admins' in S)) return;
    const wartet = (S.kreise || {}).wartet || {};
    if (Object.keys(wartet).length) for (const uid of Object.keys(S.members || {})) {   // Google-Account zum ersten Mal angemeldet
      if ((S.kreise.leute || {})[uid]) continue;
      const d = await db.doc('users/' + uid).get(), k = d.exists && String(d.data().email || '').toLowerCase().replace(/\./g, ',');
      if (k && wartet[k]) { await rt.ref('kreise').update({ ['leute/' + uid]: wartet[k], ['wartet/' + k]: null }); log('Kreise: neuer Account eingeteilt'); return }
    }
    const soll = rechne({ kreise: S.kreise || {}, members: S.members || {}, admins: S.admins || {} }), ist = (await rt.ref('sieht').get()).val() || {}, u = {};
    for (const a of new Set([...Object.keys(soll), ...Object.keys(ist)]))
      for (const b of new Set([...Object.keys(soll[a] || {}), ...Object.keys(ist[a] || {})]))
        if (!!(soll[a] || {})[b] !== !!(ist[a] || {})[b]) u[a + '/' + b] = (soll[a] || {})[b] ? true : null;
    if (Object.keys(u).length) { await rt.ref('sieht').update(u); log('Kreise: Sichtbarkeit angepasst', Object.keys(u).length) }
  }, 'Kreise');
  for (const p of ['kreise', 'members', 'admins']) rt.ref(p).on('value', s => { S[p] = s.val(); clearTimeout(uhr); uhr = setTimeout(lauf, 300) }, tot('Kreise'));
};
module.exports.rechne = rechne;
