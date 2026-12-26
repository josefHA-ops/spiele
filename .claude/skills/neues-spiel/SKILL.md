---
name: neues-spiel
description: Leitfaden, um der Spiele-App (josefHA-ops/spiele) ein neues Spiel hinzuzufügen – Steckbrief, Live-Anzeige, Spieleliste, Offline-Speicher, Prüfung, Stand-Doc.
---

# Neues Spiel hinzufügen

Vorher: Josef hat das Spiel freigegeben (Name, Regeln, Spielerzahl). Eigenes Spiel, kein Nachbau eines bekannten (Name, Figuren, Grafik eigen).

0. **Landkarte**: `LANDKARTE.md` lesen (wo liegt was). Danach nur die betroffenen Dateien.
1. **Vorbild suchen**: das ähnlichste vorhandene Spiel lesen (Kartenspiel → neunerln.html/kritisch.html, Brett → muehle.html/vier-gewinnt.html, Würfel → kniffel.html). Aufbau übernehmen, nicht neu erfinden.
2. **Seite `<id>.html`** (bei viel Logik Unterordner `<id>/` mit Regeln, Computer, Anzeige – Muster `vier-gewinnt/`; die Seite bleibt im Hauptordner). ui.css, net.js, ablauf.js, live.js wie im Vorbild einbinden.
3. **Steckbrief** `Ablauf.spiel({...})` – die gültige Feldliste steht als Kommentar ganz oben in ablauf.js. Nur diese Felder benutzen. Pflicht: `so:[…]` – 4–6 kurze Stichpunkte für „So geht das Spiel“ (Alltagssprache, keine Technik), Optionsnamen kurz halten (Erklärungen gehören in `so`).
   - Spieler-Abfragen: `Ablauf.darf(i)`, `Ablauf.cpu(i)`, `Ablauf.ich`, `Ablauf.host`, `Ablauf.tisch`, `Ablauf.pausiert` (nur lesen, nicht setzen). `Ablauf.istGast` gibt es nicht.
   - Computernamen (`cpu.namen`): nie Josef, Sepp, Elisabeth, Natalie, Steffi, Alex, Melanie, Ben, Gabrielle, Franz, Lukas, Tony, Philipp, Jonas, Alois, Sandra, Anton, Done (siehe CLAUDE.md).
   - Spielende: `Ablauf.ende({sieger:[i], verlierer:[i], punkte:[…]})`. Das Spielebuch trägt nur Spiele mit mind. 2 Menschen und ohne Computer ein.
   - Gemerkte Regeln landen in `regeln-<id>`. Damit sie mit dem Konto wandern: `regeln-<id>` in `EINST` (start.js) ergänzen.
3b. **Würfelspiel** (Pflicht): `schuetteln.js` einbinden und `Schuetteln.an({ knopf: '<Würfel-Knopf>', nach: '<Bereich davor>' })` aufrufen (Muster kniffel.html, maexle.html).
   Dazu eine Testlage `<id>-wuerfeln` in `admin/testversion/testlagen.js`.
4. **Live-Anzeige**: `Live.zug(i)` bei jedem Zugwechsel, `Live.ereignis(text)` für Gegnerzüge, `Live.gross(text)` nur für Rundenende/Sieg.
5. **Online**: `net`-Name eindeutig. Zustand vom Gastgeber an Gäste senden wie im Vorbild; Gäste setzen nur über Nachrichten.
6. **Spieleliste** `spiele.js`: eine Zeile `{ id, datei, gruppe, net, max, name, info, farbe, svg }`. id nie mehr ändern. `gruppe` = Feld auf der Startseite: `karten`, `brett`, `party`, `knobel` oder `rekord`. Partyspiel → Rahmen `party.js` (Kopfkommentar dort, Vorbild `schaetzmeister/`), Knobeln → `solo.js` + `knobel.css` (Vorbild `sudoku/`). Kachelfarbe `farbe` als Klasse in index.html (Zeile mit `.k,.card .sw.k`) ergänzen.
6b. **Themen** (37 Stück, Pflicht): `themen.js` einbinden, Figuren nur über `figuren.js`. Zeichnet das Spiel selbst oder hat es Karten,
   zusätzlich die Dateien aus `welten/` (siehe LANDKARTE.md, Vorbild brezn-fang.html bzw. watten.html). Spielname ohne Bayern-/Alm-Bezug.
   Test: `tests/welten.js` (alle Themen) und `tests/bogen.js` (Übersichtsbild).
6c. **Allein-Spiel**: Rahmen `solo.js` (Felder im Kopf der Datei), in `spiele.js` `solo: true`. Die id in `bestOk` (firebase/firestore.rules) ergänzen
   und Regeln erst nach Josefs OK deployen, sonst landet nichts in der Bestenliste. Varianten mit eigener Liste heißen `<id>-<variante>`.
   Bleibt das Level erhalten: in `stufen.js` eintragen.
7. **Offline**: Datei(en) in sw.js `FILES`, `CACHE`, net.js `VER`, auth.js `APP_VER` und version.json +1. Neue Dateien in `LANDKARTE.md` eintragen.
8. **Prüfen**: `PATH=/home/claude/tools/node/bin:$PATH node admin/check.js` → CHECK OK. Dann Skill `ui-check` (360×640). Ein Playwright-Test im Scratchpad: allein gegen Computer bis Spielende; bei Online-Spiel zwei Browser am Tisch.
9. **Regeltext** „Regeln, wie die App spielt“ auf der Seite, kurz, Du-Form.
10. **Abschluss**: commit im Zweig `werkstatt`, in die Testversion bringen (Bauweg in tools/spiele-test/PLAN.md), live nur auf Josefs Wort. Danach Stand-Doc (Spieletabelle, Zeitstempel) und Verlauf nur anhängen, Josef kurz erklären, was er testen soll.
