/* Nur Testversion (Josef 27.12.2026, Paket 2 am 28.12.): 20 neue Kauderwelsch-Sätze zum Durchspielen, Aufruf kauderwelsch-neu.html.
   Ersetzt nur hier die Satzliste. Nach jedem Satz drei Knöpfe (zu leicht / gut / zu schwer), dazu wird die Zeit gemerkt
   → users/<uid>/daten/testversion, Eintrag „kw-paket2“ (liest Claude am NUC). */
(() => {
  const SAETZE = [
    ["F131", "Derb Ahn Fond Eben Ahn Gerät Schön Rum Vieh Ruhr Tanz Ich", "Der Hahn von nebenan kräht schon um vier Uhr zwanzig", "Sonntage kennt er leider nicht.", "Es geht um ein lautes Tier am frühen Morgen."],
    ["F134", "Ahn Heil Igel Abend Isst Derb Rist Raum Dumm Geh Fallen", "An Heiligabend ist der Christbaum umgefallen", "Die Katze sitzt daneben und putzt sich unschuldig.", "Es geht um einen Unfall mit der Weihnachtsdeko."],
    ["F143", "Beil Ums Hart Deiner Dass Ganzes Loh Tapir Geh Laut", "Bei uns hat einer das ganze Klopapier geklaut", "Vermutlich wird irgendwo eine Mumie verkleidet.", "Es geht um einen Diebstahl im Bad."],
    ["F145", "Kein Ahn Finn Dehnt Knie Dieb Kutter Indien Säen Kiel Schlank", "Mein Mann findet nie die Butter in diesem Kühlschrank", "Sie steht direkt vor ihm.", "Es geht um jemanden, der in der Küche nicht richtig schaut."],
    ["F158", "Dienen Euer Arm Natur Spitzt Biss Zoo Recke", "Die neue Armatur spritzt bis zur Decke", "Der Schwager hat gesagt, er kann das.", "Es geht um einen Wasserhahn, den ein Laie montiert hat."],
    ["F165", "Derer Elfe Fand Spät Mitte Nimm Bord Zelle Anlagen", "Der Elefant steht mitten im Porzellanladen", "Bitte jetzt nur nicht niesen.", "Es geht um ein großes Tier und viel Geschirr."],
    ["F171", "Dick Kuh Kuckt Spur Ruf Zeig Ja Rendite Flasche Seid", "Die Kuckucksuhr ruft seit Jahren die falsche Zeit", "Zwölfmal um halb drei, dann ist wieder Ruhe.", "Es geht um etwas an der Wand mit einem Vogel darin."],
    ["F172", "Meint Schwieg Herz Sohn Hart Dehnt Raum Zoo Kurs Geh Sägt", "Mein Schwiegersohn hat den Baum zu kurz gesägt", "Jetzt steht er auf drei dicken Büchern.", "Es geht um ein Familienmitglied und die Tanne."],
    ["F188", "Dieb Orte Isst Raufen Brücke Sitz Erz Laufen", "Die Torte ist auf dem Rücksitz zerlaufen", "Drei Stockwerke waren es beim Losfahren.", "Es geht um etwas Süßes im Auto."],
    ["F190", "Inder Acht Derb Ahn Habicht Meine Mut Fair Ohren", "In der Achterbahn habe ich meinen Hut verloren", "Das Foto vom Looping zeigt den Moment genau.", "Es geht um einen Besuch im Freizeitpark."],
    ["X126", "Erz Hart Beil Lieb Espe Ziel Eine Faden Krampf Beet Kommen", "Er hat beim Liebesspiel einen Wadenkrampf bekommen", "Sie hielt das Schreien zuerst für ein Kompliment.", "Es geht um einen Mann, dem beim Sex etwas wehtut."],
    ["X131", "Ihm Nackt Zuck Fackelt Ruhr Uns Erb Beil", "Im Nachtzug wackelt nur unser Abteil", "Der Schaffner hat lieber nicht geklopft.", "Es geht um Sex auf Schienen."],
    ["X142", "Derb Rund Laut Unsinn Beet Jäh Des Mahl Zoo", "Der Hund schaut uns im Bett jedes Mal zu", "Den Kopf legt er dabei leicht schief.", "Es geht um ein Haustier, das beim Sex stört."],
    ["X147", "Bunter Seinen Trend Schrot Krug Erna Uhr Gummi Stiel Fell", "Unter seinem Trenchcoat trug er nur Gummistiefel", "Im Stadtpark hat sogar die Ente weggeschaut.", "Es geht um einen Mann, der sich im Park entblößt."],
    ["X150", "Beider Polo Nähte Isst Irr Dieb Rose Geh Rissen", "Bei der Polonaise ist ihr die Hose gerissen", "Hinter ihr hat keiner mehr auf den Takt geachtet.", "Es geht um eine Panne beim Tanzen in der Schlange."],
    ["X157", "Derb Fürst Herr Hart Unsinn Mais Held Erbe Wischt", "Der Förster hat uns im Maisfeld erwischt", "Er hielt uns für Wildschweine.", "Es geht um Sex im Freien."],
    ["X165", "Erz Träge Beil Sechs Doch Deine Arm Wand Tour", "Er trägt beim Sex noch seine Armbanduhr", "Rekorde wollen schließlich gemessen werden.", "Es geht um einen Mann, der im Bett nicht alles ablegt."],
    ["X168", "Meins Wager Ganz Nacht Und Denn Wein Acht Saum", "Mein Schwager tanzt nackt um den Weihnachtsbaum", "Die Kugeln hingen dabei recht tief.", "Es geht um einen Verwandten ohne Kleider im Dezember."],
    ["X193", "Fischen Denn Lacke Nagt Loch Dein Stuck Salat Mief", "Zwischen den Laken lag noch ein Stück Salami", "Der Abend hatte wohl kulinarische Einlagen.", "Es geht um Essensreste im Bett."],
    ["X197", "Deinen Winter Zieht Inn Feder Wien Zofe Haus", "Dein Hintern sieht in Leder wie ein Sofa aus", "Es war als Kompliment gemeint.", "Es geht um den Po von jemandem in enger Kleidung."]
  ];
  const VOR = 2000, LOG = 'kw-paket2', P = document.createElement('div'), M = document.createElement('div');
  const lies = k => { try { return JSON.parse(localStorage.getItem(k)) || {} } catch (e) { return {} } };
  /* Kennungen F2001–F2020, damit alte „kenn ich schon“-Listen nicht stören: spiel.js liest die Liste mit split/filter/map */
  const text = { split: () => ({ filter: () => ({ map: f => SAETZE.map((x, i) => f(x.slice(1).join('|'), VOR + i)) }) }) };
  Object.defineProperty(window, 'KAUDERWELSCH', { get: () => ({ familie: text, fsk18: '' }), set() { } });
  const log = lies(LOG); let jetzt = null, warte = null;
  async function sichern() {
    localStorage.setItem(LOG, JSON.stringify(log));
    try { const { F, db, auth } = await import(new URL('fb.js', location.href)); await auth.authStateReady(); const u = auth.currentUser; if (!u || u.isAnonymous) return;
      await F.setDoc(F.doc(db, 'users', u.uid, 'daten', 'testversion'), { v: { [LOG]: { text: JSON.stringify(log), t: Date.now() } } }, { merge: true }) } catch (e) { console.warn('Kauderwelsch-Probe', e) }
  }
  M.id = 'kw-marke'; M.textContent = '🧪 Neue Probesätze';
  P.id = 'kw-urteil'; P.hidden = true;
  P.innerHTML = `<style>#kw-urteil:not([hidden]){position:fixed;left:0;right:0;top:0;z-index:90;display:flex;gap:8px;padding:calc(10px + env(safe-area-inset-top)) 10px 10px;background:#24123a}
#kw-marke{position:fixed;left:50%;bottom:calc(4px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:91;padding:2px 12px;border-radius:12px;background:#ff8a00;color:#1d1200;font:700 14px Atkinson Hyperlegible Next,system-ui,sans-serif;pointer-events:none}
#kw-hing:not([hidden]){display:grid;grid-template-columns:2fr 1fr;flex:1;gap:8px}#kw-hing p{grid-column:1/-1;margin:0;text-align:center;color:#fff;font:500 17px/1.25 Atkinson Hyperlegible Next,system-ui,sans-serif}#kw-hing p+p{color:#ffd23f;font-weight:700;font-size:19px}#kw-hing input::placeholder{color:#6b5a80;opacity:1}#kw-hing input{flex:2;min-width:0;background:#fff;color:#24123a;border:0;border-radius:24px;padding:0 16px;font:400 17px Atkinson Hyperlegible Next,system-ui,sans-serif}
#kw-urteil.hing>button{display:none}#kw-urteil button{flex:1;min-width:0;min-height:48px;border:0;border-radius:24px;background:#ffd23f;color:#24123a;font:700 17px Atkinson Hyperlegible Next,system-ui,sans-serif}</style>
<button data-u="leicht">Zu leicht</button><button data-u="gut">Gut</button><button data-u="schwer">Zu schwer</button><div id="kw-hing" hidden><p></p><p></p><input maxlength="80" placeholder="Woran hing es?" aria-label="Woran hing es?" enterkeyhint="done"><button data-h>Fertig</button></div>`;
  const hing = P.querySelector('#kw-hing'), feld = hing.querySelector('input');
  /* zu leicht oder zu schwer: kurz fragen, woran es lag (darf leer bleiben) */
  const zeig = h => { P.classList.toggle('hing', h); hing.hidden = !h; if (!h) return; feld.value = ''; const x = SAETZE.find(y => y[0] === warte); hing.querySelectorAll('p').forEach((p, i) => { p.textContent = x[i + 1] }) }, zu = () => { warte = null; P.hidden = true; zeig(false) };
  const fertig = () => { if (warte && !hing.hidden) { const t = feld.value.trim(); if (t) { log[warte].hing = t; sichern() } } zu() };
  P.onclick = e => { const b = e.target.closest('button'); if (!b || !warte) return; if ('h' in b.dataset) return fertig();
    log[warte].urteil = b.dataset.u; sichern(); if (b.dataset.u === 'gut') return zu(); zeig(true); feld.placeholder = b.dataset.u === 'leicht' ? 'Was war zu leicht?' : 'Woran hing es?' };
  feld.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') fertig() };
  function schau() {
    const box = document.querySelector('#inhalt'); if (!box) return; if (!P.isConnected) document.body.append(P, M); M.hidden = !!box.querySelector('.satz');
    const alt = box.querySelector('.alt'), satz = box.querySelector('.satz'), finde = e => e && SAETZE.find(s => s[1] === e.textContent);
    const a = finde(alt), s = !alt && finde(satz);
    if (s && (!jetzt || jetzt.id !== s[0])) { fertig(); jetzt = { id: s[0], t: Date.now() } }
    if (a && jetzt && jetzt.id === a[0] && !jetzt.aus) { jetzt.aus = 1; log[a[0]] = { sek: Math.round((Date.now() - jetzt.t) / 1000), erraten: !/Keiner erraten/.test(box.innerText) }; warte = a[0]; zeig(false); P.hidden = false; sichern() }
  }
  setInterval(schau, 200);
})();
