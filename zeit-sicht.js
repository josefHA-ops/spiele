/* Wer sieht meine Spielzeit? (Josef 23.12.2026) – Abschnitt in „Mein Bereich“.
   Jeder sieht die eigene Zeit, der Verwalter sieht alle (Regel in firebase/database.rules.json). Alle anderen nur nach Freigabe:
   Realtime Database zeitfrei/<uid>/alle = true  oder  zeitfrei/<uid>/<andere uid> = true.
   Anfragen (Josef 25.12.2026): zeitanfrage/<an>/<von> = {n: Name, t: Zeit, nein: true nach Ablehnung}. Fragen im Fenster „Person“ (person.js),
   antworten in der Glocke (glocke.js). Kein Push. Wer „Nein“ bekommt, erfährt es nicht und kann nicht nochmal fragen. */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const VERWALTER = 'aqkSw7krSUYJ4jGTgV1aoQh2wiw1';   // sieht ohnehin alle, steht deshalb nicht in der Auswahl

const weg = (F, R, ich, ids) => Promise.all(ids.map(u => F.remove(R(`zeitanfrage/${ich}/${u}`)).catch(() => { })));   // gibt es keine: egal
export async function anfragen(an) {
  const { F, R, auth } = await import('./fb.js'), ich = auth.currentUser.uid;
  const name = (await F.get(R('members/' + ich + '/name'))).val();
  await F.set(R(`zeitanfrage/${an}/${ich}`), { n: name, t: F.dbTime() });
}
export async function antworte(von, ja) {
  const { F, R, auth } = await import('./fb.js'), ich = auth.currentUser.uid;
  if (!ja) return F.set(R(`zeitanfrage/${ich}/${von}/nein`), true);
  await F.set(R(`zeitfrei/${ich}/${von}`), true);
  await weg(F, R, ich, [von]);
}
/* Darf ich fragen? '' = nein (sieht mich nicht / Fehler), 'frei' = ja, 'offen' = schon gefragt */
export async function anfrageStand(F, R, ich, an) {
  try {
    const { sehe } = await import('./sicht.js');
    const [s, a] = await Promise.all([sehe(F, R, ich), F.get(R(`zeitanfrage/${an}/${ich}`))]);
    return a.exists() ? 'offen' : s.has(an) ? 'frei' : '';
  } catch (e) { return '' }
}

export async function zeichne(box) {
  let F, R, ich, frei, leute;
  try {
    let auth; ({ F, R, auth } = await import('./fb.js')); await auth.authStateReady();
    ich = auth.currentUser.uid;
    const { sehe } = await import('./sicht.js');
    const [f, m, s] = await Promise.all([F.get(R('zeitfrei/' + ich)), F.get(R('members')), sehe(F, R, ich)]);
    frei = f.val() || {};
    leute = Object.entries(m.val() || {}).filter(([u, x]) => x.g && s.has(u) && u !== VERWALTER).map(([u, x]) => [u, x.name || '?'])
      .sort((a, b) => a[1].localeCompare(b[1], 'de'));
  } catch (e) { console.warn('Spielzeit-Freigabe', e); box.innerHTML = '<p class="hinweis">Gerade nicht verfügbar (Internet?).</p>'; return }
  let auf = false;
  const sch = (u, name, an) => `<button class="sch" data-frei="${esc(u)}" role="switch" aria-checked="${an}"><span><b>${esc(name)}</b></span><i></i></button>`;
  const male = msg => {
    const n = leute.filter(([u]) => frei[u]).length;
    box.innerHTML = sch('alle', 'Alle', !!frei.alle) +
      (frei.alle || !leute.length ? '' : `<details ${auf ? 'open' : ''}><summary class="knopf alt">Einzelne auswählen${n ? ` (${n})` : ''}</summary>
      ${leute.map(([u, name]) => sch(u, name, !!frei[u])).join('')}</details>`) + (msg ? `<p class="hinweis">${esc(msg)}</p>` : '');
    const d = box.querySelector('details'); if (d) d.ontoggle = () => { auf = d.open };
  };
  box.onclick = async e => {
    const b = e.target.closest('[data-frei]'); if (!b) return;
    e.stopPropagation();
    const u = b.dataset.frei, neu = !frei[u];
    if (!navigator.onLine) return male('Dafür braucht es Internet.');
    try { await F.set(R('zeitfrei/' + ich + '/' + u), neu ? true : null); if (neu) frei[u] = true; else delete frei[u]; male();
      if (neu) weg(F, R, ich, u === 'alle' ? Object.keys((await F.get(R('zeitanfrage/' + ich))).val() || {}) : [u]).catch(() => { }) }
    catch (x) { console.warn('Spielzeit-Freigabe', x); male('Hat nicht geklappt. Bitte später nochmal probieren.') }
  };
  male();
}
