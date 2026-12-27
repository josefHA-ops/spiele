/* Nur Testversion (Josef 27.12.2026): 20 neue Kauderwelsch-Sätze zum Durchspielen, Aufruf kauderwelsch-neu.html.
   Ersetzt nur hier die Satzliste. Nach jedem Satz drei Knöpfe (zu leicht / gut / zu schwer), dazu wird die Zeit gemerkt
   → users/<uid>/daten/testversion, Eintrag „kw-paket1“ (liest Claude am NUC). */
(() => {
  const SAETZE = [
    ["F11", "Nie Mitte End Lichte Füchse Formt Ich", "Nimm bitte endlich die Füße vom Tisch", "Hier wird gleich gegessen.", "Es geht um schlechte Manieren im Wohnzimmer."],
    ["F15", "Pappe Schnarrt Laute Hals Eintrag Tor", "Papa schnarcht lauter als ein Traktor", "Mama schläft schon auf dem Sofa.", "Es geht um Lärm in der Nacht."],
    ["F17", "Ems Oper Markt Steh Ehe Schimmer Fall Schon", "Im Supermarkt stehe ich immer falsch an", "Nebenan geht es doppelt so schnell.", "Es geht ums Warten beim Einkaufen."],
    ["F24", "Nachdem Messen Zoll Manns Ohr Fort Schlaffen", "Nach dem Essen soll man sofort schlafen", "Der Abwasch kann warten.", "Es geht um die Zeit mit vollem Bauch."],
    ["F26", "Meine Brücken Nackt Laute Hals Dieter Rippe", "Mein Rücken knackt lauter als die Treppe", "So klingt es ab vierzig.", "Es geht um den Körper und um alte Stufen."],
    ["F30", "Echo Bemerke Raten Ziege Stoßen", "Ich habe mir gerade den Zeh gestoßen", "Schuld ist immer das Tischbein.", "Es tut ganz unten am Fuß weh."],
    ["F39", "Erregen Stirn Lügt Natur Lichte Maut Tor", "Der Regenschirm liegt natürlich im Auto", "Bei Sonne hat man ihn immer dabei.", "Es geht um schlechtes Wetter und den Parkplatz."],
    ["F54", "Dick Hetze Schläfer Damm Liebste Kauf Derb Taste Tour", "Die Katze schläft am liebsten auf der Tastatur", "Dann steht da plötzlich fünfzigmal der gleiche Buchstabe.", "Es geht um ein Haustier am Computer."],
    ["F71", "Brich Bitten Ich Tritt Voll Lehm Und Bei Messen", "Sprich bitte nicht mit vollem Mund beim Essen", "Die Hälfte landet sonst auf dem Hemd.", "Das sagen Eltern am Tisch."],
    ["F96", "Immerhin Trat Steck Dein Riese Gern Hagel", "Im Hinterrad steckt ein riesiger Nagel", "Weit kommt man damit nicht mehr.", "Es geht um eine Panne beim Radeln."],
    ["X16", "Anmacht Barde Strand Fair Brennt Mann Sicher Los", "Am Nacktbadestrand verbrennt man sich alles", "Sitzen geht frühestens am Mittwoch wieder.", "Es geht um Urlaub ohne Badehose."],
    ["X21", "Meine Wie Brat Torheit Dinar Bank Geh Weckt", "Mein Vibrator hat die Nachbarn geweckt", "Stufe zehn war wohl zu viel.", "Es geht um ein Spielzeug aus dem Nachtkästchen."],
    ["X33", "Derb Räude Kamm Acht Nackter Meiner Latten Herauf", "Der Bräutigam wacht nackt an einer Laterne auf", "In zwei Stunden wartet jemand in Weiß.", "Es geht um einen Junggesellenabschied."],
    ["X45", "Dieb Arm Dame Mix Team Heim Lichen Uhren Hoch Was Er", "Die Bardame mixt ihm heimlich nur noch Wasser", "Er lobt trotzdem den starken Gin.", "Es geht um jemanden, der schon genug hat."],
    ["X54", "Derart Frack Vieh Willig Wirk Licht Ringe", "Der Arzt fragt, wie viel ich wirklich trinke", "Die ehrliche Antwort halbiert man vorher.", "Es geht um Alkohol und eine peinliche Untersuchung."],
    ["X57", "Ihnen Einer Rose Steck Dein Fremd Erz Lieb", "In meiner Hose steckt ein fremder Slip", "Die Größe passt schon mal nicht zu mir.", "Es geht um Unterwäsche."],
    ["X77", "Seitdem Sieb Denn Schott Lieb Eich Jede Niere", "Seit dem siebten Shot liebe ich jeden hier", "Sogar der Türsteher bekommt eine Umarmung.", "Es geht um Schnaps."],
    ["X89", "Empor Delle Gib Des Hetzt Taucht Reue Punkte", "Im Bordell gibt es jetzt auch Treuepunkte", "Beim zehnten Besuch ist der Sekt umsonst.", "Es geht um ein Haus mit roten Lampen."],
    ["X90", "Hinauf Zugaben Wirds Wischen Vieh Rund Fünfte Fummel", "Im Aufzug haben wir zwischen vier und fünf gefummelt", "Dann ging im falschen Moment die Tür auf.", "Es geht um zwei, die nicht bis zur Wohnung warten konnten."],
    ["X98", "Dass Wonne Möbel Schaukel Deute Fährt Dichte Klang Samt", "Das Wohnmobil schaukelt heute verdächtig langsam", "Der Nachbar dreht das Radio lauter.", "Es geht um Sex auf dem Campingplatz."]
  ];
  const VOR = 1000, LOG = 'kw-paket1', P = document.createElement('div'), M = document.createElement('div');
  const lies = k => { try { return JSON.parse(localStorage.getItem(k)) || {} } catch (e) { return {} } };
  /* Kennungen F1001–F1020, damit alte „kenn ich schon“-Listen nicht stören: spiel.js liest die Liste mit split/filter/map */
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
#kw-urteil button{flex:1;min-height:48px;border:0;border-radius:24px;background:#ffd23f;color:#24123a;font:700 17px Atkinson Hyperlegible Next,system-ui,sans-serif}</style>
<button data-u="leicht">Zu leicht</button><button data-u="gut">Gut</button><button data-u="schwer">Zu schwer</button>`;
  P.onclick = e => { const b = e.target.closest('[data-u]'); if (!b || !warte) return; log[warte].urteil = b.dataset.u; warte = null; P.hidden = true; sichern() };
  function schau() {
    const box = document.querySelector('#inhalt'); if (!box) return; if (!P.isConnected) document.body.append(P, M); M.hidden = !!box.querySelector('.satz');
    const alt = box.querySelector('.alt'), satz = box.querySelector('.satz'), finde = e => e && SAETZE.find(s => s[1] === e.textContent);
    const a = finde(alt), s = !alt && finde(satz);
    if (s && (!jetzt || jetzt.id !== s[0])) { jetzt = { id: s[0], t: Date.now() }; warte = null; P.hidden = true }
    if (a && jetzt && jetzt.id === a[0] && !jetzt.aus) { jetzt.aus = 1; log[a[0]] = { sek: Math.round((Date.now() - jetzt.t) / 1000), erraten: !/Keiner erraten/.test(box.innerText) }; warte = a[0]; P.hidden = false; sichern() }
  }
  setInterval(schau, 200);
})();
