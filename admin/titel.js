// Die drei Titel im Spielebuch (Josef 22.12.2026). Jeder gehört immer genau EINER Person.
//   koenig  = hält die meisten Rekorde          (bei Gleichstand behält ihn, wer ihn schon hat)
//   jaeger  = hat zuletzt jemandem einen Rekord abgenommen
//   serie   = längste Siegesserie, die je erreicht wurde (Gleichstand: bleibt beim bisherigen)
// R = {key: {klein, top:[{uid,name,w}]}}, altStand = stand.rekorde (vorher), alt = bisherige Titel, sichtbar(uid) → bool
function titel(R, altStand, alt, sichtbar = () => true, jetzt = Date.now()) {
  alt = alt || {};
  const neu = {}, zahl = new Map(), namen = new Map();
  let jaeger = alt.jaeger && sichtbar(alt.jaeger.uid) ? alt.jaeger : null, serie = null;
  for (const [key, k] of Object.entries(R)) {
    const top = k.top.filter(x => sichtbar(x.uid)), r = top[0];
    if (!r || (r.w <= 0 && !k.klein)) continue;
    zahl.set(r.uid, (zahl.get(r.uid) || 0) + 1); namen.set(r.uid, r.name);
    // abgenommen: vorher hielt ihn jemand anderes, und der neue Wert ist wirklich besser (nicht nur ein gelöschter Eintrag)
    const v = altStand && altStand[key];
    if (v && v.uid !== r.uid && sichtbar(v.uid) && (k.klein ? r.w < v.w : r.w > v.w)) jaeger = { uid: r.uid, name: r.name, key, t: jetzt };
    if (key.endsWith('|serie')) for (const x of top) {
      if (!serie || x.w > serie.w || (x.w === serie.w && alt.serie && x.uid === alt.serie.uid)) serie = { uid: x.uid, name: x.name, w: x.w, key };
    }
  }
  if (jaeger) neu.jaeger = jaeger;
  if (serie && serie.w >= 2) neu.serie = serie;   // ein einzelner Sieg ist noch keine Serie
  const max = Math.max(0, ...zahl.values());
  if (max) {
    const uid = alt.koenig && zahl.get(alt.koenig.uid) === max ? alt.koenig.uid : [...zahl].find(([, n]) => n === max)[0];
    neu.koenig = { uid, name: namen.get(uid), w: max };
  }
  return neu;
}
module.exports = { titel };
