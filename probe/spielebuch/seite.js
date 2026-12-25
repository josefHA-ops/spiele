/* Spielebuch: laden, Klicks verteilen. Aufbau: zustand.js (Daten, Helfer), anzeige.js (4 Bereiche), blaetter.js (Person/Spiel/Partie), formular.js, spielzeit.js */
import * as B from '../buch.js';
import { Z, st, merk, sheet, wennZu } from './zustand.js';
import { zeichne } from './anzeige.js';
import * as Blatt from './blaetter.js';
import * as Form from './formular.js';
import * as Zeit from './spielzeit.js';

async function laden() {
  try { Z.D = await B.laden(); Z.fehler = '' }
  catch (e) { Z.fehler = navigator.onLine ? 'Das Spielebuch konnte nicht geladen werden. Bitte auf der Startseite anmelden und nochmal öffnen.' : 'Das Spielebuch braucht Internet.'; console.warn(e) }
  zeichne();
}
Form.beiAenderung(laden); wennZu(Form.weg);
const oben = () => { merk(); zeichne(); scrollTo(0, 0) };
document.addEventListener('click', async ev => {
  const t = ev.target.closest('button'); if (!t) { if (ev.target.id === 'sheet') sheet(null); return }
  const d = t.dataset;
  if (d.tab) { if (d.tab !== st.tab) { Z.zeigen = 30; if (d.tab === 'partien') st.spiel = '', st.zeit = 'alle' } st.tab = d.tab; if (d.tab === 'rang') Zeit.vergessen(); return oben() }
  if (d.s) { st[d.s] = d.v; return oben() }
  if (d.p) return Blatt.details(d.p);
  if (d.wer) return Blatt.person(d.wer);
  if (d.spiel) return Blatt.spiel(d.spiel);
  if (d.titel) return Blatt.titel(d.titel);
  if (d.alle) { sheet(null); st.tab = 'partien'; st.spiel = d.alle; st.zeit = 'alle'; return oben() }
  if (d.x === 'zu') return sheet(null);
  if (d.x === 'weiter') { Z.zeigen += 30; return zeichne() }
  if (d.x === 'neu') { Z.fehler = ''; document.querySelector('#app').innerHTML = '<p class="leer">Lade …</p>'; return laden() }
  await Form.klick(t);
});
document.addEventListener('change', ev => {
  const t = ev.target;
  if (t.dataset.f) { st[t.dataset.f] = t.value; Z.zeigen = 30; merk(); return zeichne() }
  if (t.dataset.gegen !== undefined) return Blatt.andererGegner(t.value);
  Form.geaendert(t);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') sheet(null) });
zeichne(); laden();
