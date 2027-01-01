/* Testversion (Josef 25.12.2026): läuft als ERSTES auf jeder Seite unter …/spiele/probe/ (bauen.js setzt es ein, die normale App kennt es nicht).
   - Öffnen: Mein Bereich → „Testversion“ (?start) oder über einen Testtisch (?tisch=…). Beenden: Mein Bereich, oder App ganz schließen
     (sessionStorage ist dann leer → zurück zur echten App).
   - Speicher am Handy: eigener Bereich „probe:…“, beim Öffnen aus dem echten kopiert. Die echte App merkt davon nichts.
   - Datenbank: lesen wie immer, schreiben nur, was ein gemeinsamer Testtisch braucht (ERLAUBT). Alles andere wird still verworfen:
     Spielebuch, Bestenliste, Spielzeit, Tagesaufgabe, Einstellungen, Online-Status (darum kann einen auch niemand einladen). */
(() => {
  const AN = 'testversion', VOR = 'probe:', q = new URLSearchParams(location.search), P = Storage.prototype, L = window.localStorage;
  const holen = P.getItem, setzen = P.setItem, weg = P.removeItem, ss = window.sessionStorage;
  const eigene = () => Object.keys(L).filter(k => k.startsWith(VOR));
  const frei = k => /^(firebase:|fb-emu$)/.test(k);   // Anmeldung gilt für beide Versionen
  const NICHT = /^(tisch|tisch-.*|net-(?!name$).*|warte-solo|angeklopft|ablauf.*|live-log:.*|.*-ausgang|best-aus.*|push|push-tag|thema-tisch|probe:.*)$/;
  const raeumen = () => eigene().forEach(k => weg.call(L, k));
  if (!holen.call(ss, AN)) {
    if (!q.has('start') && !q.get('tisch')) { location.replace('../'); return }
    raeumen(); for (const k of Object.keys(L)) if (!frei(k) && !NICHT.test(k)) setzen.call(L, VOR + k, holen.call(L, k));
    setzen.call(ss, AN, q.has('start') ? 'selbst' : 'tisch');
  }
  if (q.has('start')) history.replaceState(null, '', location.pathname);
  const name = (s, k) => s === L && !frei(String(k)) ? VOR + k : k;
  P.getItem = function (k) { return holen.call(this, name(this, k)) };
  P.setItem = function (k, v) { return setzen.call(this, name(this, k), v) };
  P.removeItem = function (k) { return weg.call(this, name(this, k)) };

  /* ---------- Datenbank: nur Erlaubtes durchlassen ---------- */
  const ERLAUBT = /^(tische|spielnetz|tippt|einladungen|anklopfen|wecken|privat|chats|chatweg)(\/|$)/, ERLAUBT_FS = /^(tickets|ticket_stand|flitzer)\/|^users\/[^/]+\/daten\/testversion$/;
  const pfad = r => decodeURIComponent(new URL(r.toString()).pathname).replace(/^\//, '');
  const angabe = v => !!(v && typeof v === 'object' && v.r);   // „Angeben“ mit einem Rekord aus der Testversion
  const nix = async () => { };
  function schutz(F) {
    const G = { ...F }, ok = r => ERLAUBT.test(pfad(r)), fs = r => ERLAUBT_FS.test(r.path);
    G.set = (r, v) => ok(r) && !(angabe(v) && /^privat/.test(pfad(r))) ? F.set(r, v) : nix();
    G.remove = r => ok(r) ? F.remove(r) : nix();
    G.update = (r, v) => {
      const p = pfad(r); if (p) return ok(r) ? F.update(r, v) : nix();
      const e = Object.entries(v).filter(([k]) => ERLAUBT.test(k)); return e.length ? F.update(r, Object.fromEntries(e)) : nix();
    };
    G.onDisconnect = r => ok(r) ? F.onDisconnect(r) : { remove: nix, set: nix, update: nix, cancel: nix };
    G.setDoc = (r, ...a) => fs(r) ? F.setDoc(r, ...a) : nix();
    G.updateDoc = (r, ...a) => fs(r) ? F.updateDoc(r, ...a) : nix();
    G.deleteDoc = r => fs(r) ? F.deleteDoc(r) : nix();
    return G;
  }
  const beenden = async () => {
    const T = window.Tisch;   // Testtisch nicht stehen lassen
    try { if (T && T.code) await Promise.race([T.host ? T.dissolve() : T.leave(), new Promise(r => setTimeout(r, 3000))]) } catch (e) { }
    raeumen(); weg.call(ss, AN); location.replace('../');
  };
  /* Wer nur über einen Testtisch hier ist, kommt nach dem Tisch von selbst zurück in die echte App */
  let warDa = false;
  if (holen.call(ss, AN) === 'tisch') setInterval(() => { const da = !!localStorage.getItem('tisch'); if (warDa && !da) { warDa = false; setTimeout(beenden, 2000) } else if (da) warDa = true }, 1000);
  if (/\/kauderwelsch\.html$/.test(location.pathname) && !q.has('lage')) document.write('<script src="kauderwelsch-probe.js"></' + 'script>');   // Probesätze (admin/entwurf)
  if (q.has('lage')) document.write('<script src="testlagen.js"></' + 'script>');   // fertige Spielsituation

  /* Schrift zum Ausprobieren: Die neue Schrift wird unter dem Namen der alten geladen, so ändert sich alles auf einmal */
  let stil = null;
  function schriftAn(css) { if (stil) stil.remove(); stil = document.createElement('style'); stil.textContent = css || ''; document.documentElement.appendChild(stil) }
  async function schrift(name) {
    if (!name) { localStorage.removeItem('tv-schrift'); return schriftAn('') }
    const r = await fetch(`https://fonts.googleapis.com/css2?family=${name.replace(/ /g, '+')}:wght@500;600;700&display=swap`); if (!r.ok) throw Error('Schrift ' + r.status);
    const css = (await r.text()).split(`'${name}'`).join("'Atkinson Hyperlegible Next'"); localStorage.setItem('tv-schrift', JSON.stringify({ name, css })); schriftAn(css);
  }
  schrift.jetzt = () => { try { return JSON.parse(localStorage.getItem('tv-schrift')).name } catch (e) { return '' } };
  try { schriftAn(JSON.parse(localStorage.getItem('tv-schrift')).css) } catch (e) { }
  window.Testversion = { schutz, beenden, schrift, liste: () => import('./testliste.js').then(m => m.oeffnen()) };

  /* Woran man sie erkennt: oranger Rand oben auf jeder Seite, auf der Startseite ein Knopf zur Liste */
  const css = document.createElement('style');
  css.textContent = `html::before{content:"";position:fixed;left:0;right:0;top:0;height:5px;z-index:99998;background:#ff8a00;pointer-events:none}
#tv-knopf{position:fixed;left:12px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:60;min-height:48px;padding:0 18px;border:0;border-radius:24px;
background:#ff8a00;color:#1d1200;font:700 17px Atkinson Hyperlegible Next,system-ui,sans-serif;box-shadow:0 3px 12px #0006;cursor:pointer}
html.links #tv-knopf{left:auto;right:12px}
#mein [data-m=neu],#mein [data-m=kreise],#mein [data-m=glocke],#mein [data-m=ab]{display:none}`;
  document.documentElement.appendChild(css);
  addEventListener('DOMContentLoaded', () => {
    if (!/\/(index\.html)?$/.test(location.pathname)) return;
    const b = document.createElement('button'); b.id = 'tv-knopf'; b.textContent = '🧪 Testen'; b.onclick = () => Testversion.liste(); document.body.appendChild(b);
  });
})();
