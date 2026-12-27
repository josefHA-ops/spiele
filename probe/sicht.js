/* Wer sieht wen (Josef 24.12.2026). Zwei Wege, beide prüft auch die Datenbank (firebase/database.rules.json):
     sieht/<uid>/<andere> = true       rechnet der NUC-Dienst aus (admin/kreise.js)
     kennen/<uid>/<andere> = ja|nein   eigene Antwort nach einem gemeinsamen Spiel; gilt erst, wenn beide „ja“ gesagt haben
   Ob der andere „ja“ gesagt hat, erfährt man nur daran, dass sein Online-Status lesbar wird. */
export async function sehe(F, R, uid) {
  const [a, k] = await Promise.all(['sieht/', 'kennen/'].map(p => F.get(R(p + uid)).then(s => s.val() || {})));
  const s = new Set(Object.keys(a));
  await Promise.all(Object.keys(k).filter(id => k[id] === 'ja' && !s.has(id)).map(id => F.get(R('online/' + id)).then(() => s.add(id), () => { })));
  return s;
}
/* Wer gilt als online (Josef 27.12.)? Im Hintergrund noch 10 Minuten (weg = seit wann). Im Vordergrund meldet sich das Gerät
   alle 5 Minuten (t); bleibt das 15 Minuten aus, ist es ein hängengebliebener Eintrag. */
export const WEG_NACH = 10 * 60e3, PULS = 5 * 60e3;
export const istDa = (x, jetzt) => !!x && (x.weg ? jetzt - x.weg < WEG_NACH : jetzt - (x.t || 0) < 3 * PULS);
/* Laufend: ruft f(online) auf, online = { <uid>: Geräte } nur für sichtbare Leute. Rückgabe beendet alles. */
export function beobachte(F, R, uid, f) {
  let sieht = {}, kennen = {}, aus = false; const lauscher = {}, da = {};
  const melde = () => { if (!aus) f(da) };
  const weg = id => { lauscher[id](); delete lauscher[id]; delete da[id] };
  const abgleich = () => {
    const soll = new Set([...Object.keys(sieht), ...Object.keys(kennen).filter(id => kennen[id] === 'ja')]);
    Object.keys(lauscher).filter(id => !soll.has(id)).forEach(weg);
    for (const id of soll) if (!lauscher[id]) {
      lauscher[id] = () => { };
      const off = F.onValue(R('online/' + id), s => { da[id] = s.val() || {}; melde() }, () => { delete lauscher[id]; delete da[id]; melde() });
      if (lauscher[id]) lauscher[id] = off;
    }
    melde();
  };
  const offs = [F.onValue(R('sieht/' + uid), s => { sieht = s.val() || {}; abgleich() }, () => { }),
    F.onValue(R('kennen/' + uid), s => { kennen = s.val() || {}; abgleich() }, () => { })];
  return () => { aus = true; offs.forEach(o => o()); Object.keys(lauscher).forEach(weg) };
}
/* Nach einem gemeinsamen Spiel: Mitspieler merken (Spielseite), auf der Startseite einmal nachfragen (start.js) */
const KEY = 'gespielt-mit';
const lies = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch (e) { return {} } };
const schreib = o => { try { Object.keys(o).length ? localStorage.setItem(KEY, JSON.stringify(o)) : localStorage.removeItem(KEY) } catch (e) { } };
export function merke(leute, uid) {
  const o = lies(), n = Object.keys(o).length;
  for (const [id, p] of Object.entries(leute || {})) if (id !== uid && p && !p.gast) o[id] = String(p.name || '?').slice(0, 20);
  if (Object.keys(o).length !== n) schreib(o);
}
export async function naechster(F, R, uid) {   // → { uid, name } oder null
  const o = lies(); if (!Object.keys(o).length) return null;
  const [s, k, m] = await Promise.all([sehe(F, R, uid), F.get(R('kennen/' + uid)).then(x => x.val() || {}), F.get(R('members')).then(x => x.val() || {})]);
  for (const id of Object.keys(o)) if (s.has(id) || k[id] || !m[id] || !m[id].g) delete o[id];
  schreib(o);
  const id = Object.keys(o)[0]; return id ? { uid: id, name: m[id].name || o[id] } : null;
}
export async function antworte(F, R, uid, id, ja) {
  await F.set(R('kennen/' + uid + '/' + id), ja ? 'ja' : 'nein');
  const o = lies(); delete o[id]; schreib(o);
}
