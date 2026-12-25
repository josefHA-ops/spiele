# Spiele-App – Regeln für Claude Code

Gilt zusätzlich zu /home/claude/projekte/CLAUDE.md (Deutsch, duzen, Josef kann nicht programmieren, Stand-Doc pflegen).

## Wo
- Live: https://josefha-ops.github.io/spiele/ (GitHub Pages, Branch main).
- Live erst nach Josefs OK (Josef 24.12.2026): Änderungen zuerst im Zweig `werkstatt` (Ordner /home/claude/projekte/spiele-werkstatt),
  Josef probiert sie am Laptop aus, dann nach main übernehmen und pushen. Anleitung: /home/claude/tools/spiele-test/werkstatt/README.md
- Live nur, wenn Josef es ausdrücklich sagt (25.12.2026): nicht viele einzelne Updates, Änderungen in der Testversion sammeln. Vorschlagen ist erlaubt.
- Was Josef in der Testversion dazuschreibt, vor dem Ändern im Chat besprechen (25.12.2026).
- Stand-Doc „Spiele-App – Stand.md“ im Drive (ID 1q4eei5o1TRNjxN_vNrU6QBofOd_2oJG-Cx_Il-pS4uU): vor größeren Änderungen lesen, nach JEDER Änderung aktualisieren.

## Harte Grenzen
- Reines HTML/CSS/JavaScript, kein Framework. Nur firebase.js ist gebündelt (`bash firebase/build.sh`).
- Firebase nur kostenloser Spark-Tarif: keine Cloud Functions, nichts Kostenpflichtiges.
- Kein Ton in der App.
- Firebase-Dienstkonto-Schlüssel liegt nur unter /home/claude/.config/spiele-firebase/key.json, nie im Repo. Gmail-Adressen nie ausgeben.
- Bestehende Spielregeln und Josefs Regel-Entscheidungen nicht eigenmächtig ändern.
- Neue Spiele: eigene Namen, Figuren und Grafik, kein Nachbau bekannter Spiele.
- Computernamen (Josef 21.12.2026): NIE Josef, Sepp, Elisabeth, Natalie, Steffi, Alex, Melanie, Ben, Gabrielle, Franz, Lukas, Tony, Philipp, Jonas, Alois, Sandra, Anton, Done als automatische Computer- oder Übungsnamen (Liste auch in ablauf.js `CPU_VERBOTEN`). Erlaubt bisher: Hans, Resi, Wastl, Vroni, „Handy“.

## Kreise (Josef 24.12.2026)
- Wer sieht wen: Aufbau steht oben in `sicht.js`, `kreise.js` und `admin/kreise.js`; gesperrt wird in `firebase/database.rules.json`.
- Kreisnamen und Einteilung NIE in Code, Commits, Tests im Repo oder Texte der App (Repo ist öffentlich). Nur der Verwalter sieht sie.
- Neue Funktion, bei der Leute einander sehen oder anschreiben: `sehe()` aus sicht.js benutzen und die Datenbank-Regel mitziehen.
- Rekorde und Ranglisten sieht jeder; mit Tisch-Code darf jeder mit jedem spielen.

## Code-Regeln (Aufräumen, Josef 21.12.2026)
- Zuerst `LANDKARTE.md` lesen, dann nur die betroffenen Dateien. `firebase.js` nie komplett lesen.
- Je Spiel getrennt: Regeln, Computergegner, Anzeige (Muster: `vier-gewinnt/`).
- Code, den mehrere Spiele brauchen, gibt es nur einmal (gemeinsame Datei, nicht kopieren).
- Eine Datei hat eine Aufgabe. Ab ca. 300 Zeilen Aufteilen prüfen.
- Zeilen höchstens ca. 140 Zeichen.
- Vor größeren Änderungen an einem Spiel muss ein Test da sein (`/home/claude/tools/spiele-test/tests/`).
- Neue Dateien in `LANDKARTE.md` eintragen und in `sw.js` `FILES`.
- Die App soll sich für Nutzer bei Aufräum-Aufträgen NICHT ändern (gleiches Verhalten, gleiche Texte).

## Tickets (Firestore `tickets/<Nr>`)
- Nur lesen, zusammenfassen, Lösung vorschlagen (`admin/spiele-admin tickets`, `ticket <Nr>`).
- Umsetzen erst nach Josefs OK je Ticket. Keine automatischen Läufe.
- Status setzen und Antworten verschicken darf Claude ohne Freigabe (Josef 21.12.2026: „is ja nur Familie“). Antworten immer verständlich: Vorher / Jetzt / So geht's, keine Technikbegriffe.
- Nachricht an den Ersteller (Josef 25.12.2026) NUR bei Rückfrage oder Ergebnis (erledigt/abgelehnt, kurze Info), nie davor.
  `erledigt` erst setzen, wenn es live ist. „in Arbeit“ meldet nichts.
- Bearbeitete, noch nicht live gestellte Tickets in der Werkstatt eintragen (tickets.json + vorschau.js, siehe Werkstatt-README).
- Josefs eigene Tickets: keine Benachrichtigung an ihn.
- Ticket-Tabelle für Claude Chat: Google-Sheet „Spiele-App – Tickets“ (ID 1ovpK0bt7G3sskNfewIZDazBVZE-Lu2BFzkyfN7hfonI, Drive-Ordner „10 System & Claude“). Nach jedem Ticket-Durchgang aktualisieren (neue Zeilen anhängen, Status/Antwort ändern). Keine Gerätedaten eintragen.

## UI/UX-Regeln (gelten für jede Seite)
- Handy im Hochformat. Kleinster Zielbildschirm 360×640 px: alles für den eigenen Zug ohne Scrollen sichtbar.
- Tippflächen mindestens 44 px hoch. Wichtige Knöpfe unten in Daumen-Reichweite.
- Texte: Deutsch, Du-Form, kurz. Keine Fachwörter.
- Wer dran ist, immer über `Live.zug(i)`; was passiert ist, über `Live.ereignis(text)`. Große Ansagen (`Live.gross`) sparsam, nie das Spielfeld lange verdecken.
- Gegnerzüge sichtbar machen (kurz hervorheben), nicht nur still ändern.
- Animationen sind immer an (Josef 25.12.2026), keinen Schalter dafür einbauen.
- Jedes Würfelspiel (Josef 25.12.2026), auch künftige: `schuetteln.js` einbinden (`Schuetteln.an({knopf, nach})`). Schmaler, voll breiter Knopf
  „Schütteln oder tippen?“, darunter aufklappbar die Stärken, Standard Mittel, für alle.
- Führt ein Knopf zu einer Stelle weiter unten/oben (Josef 23.12.): immer `hinzeigen()` aus hinzeigen.js (mittig, 3 s goldener Rahmen).
- Gemeinsame Anpassungen gehören in ui.css, nicht in jede Seite einzeln.
- Vor dem Push Screenshot bei 360×640 prüfen (Skill `ui-check`).
- Keine sichtbaren Erklärtexte (Josef 21.12.2026, Plan Z6): höchstens ein kleines i neben dem Titel (gemeinsamer Baustein info.js: `I.knopf('Text')`, Aussehen steht mit drin, auf jeder Seite vor auth.js eingebunden), Text dahinter höchstens 2 kurze Sätze. Sofort sichtbar bleiben nur Fehlermeldungen, Warnungen (Löschen, Abmelden, Abbrechen), Hinweise, warum etwas gerade nicht geht, und kurze Leer-Meldungen. Gilt für alles Neue.

## Neuerungen bekanntgeben (Josef 21.12.2026, Plan X9)
- Bei jeder großen Änderung an der App Josef VORHER fragen: kurze Vorstellung in der App, Info in der Glocke, beides oder nichts. Erst besprechen, dann machen.
- Vor JEDEM Live-Gang besprechen (Josef 25.12.2026): ob benachrichtigt wird, was drinsteht, nur Glocke oder beides.

## Pflicht vor jedem Push
1. Neue Dateien in sw.js `FILES` eintragen.
2. `CACHE` in sw.js ('spiele-vNN'), `VER` in net.js, `APP_VER` in auth.js und `version.json` um 1 erhöhen, alle gleich.
3. `PATH=/home/claude/tools/node/bin:$PATH node admin/check.js` muss „CHECK OK“ melden. Läuft auch automatisch vor jedem `git push` (Hook `.git/hooks/pre-push`, nicht im Repo; schlägt er fehl, wird nicht gepusht).
4. Betroffene Tests laufen lassen: /home/claude/tools/spiele-test (siehe README.txt dort; nicht im Repo).
5. Stand-Doc aktualisieren (Spieletabelle, Zeitstempel). Den Verlauf (Commit, Datum) nur ANHÄNGEN in „Spiele-App – Verlauf“, nicht komplett lesen.
6. Josef in Alltagssprache sagen, was sich ändert und was er ausprobieren soll.

## Skills
- `neues-spiel`: Leitfaden für ein neues Spiel.
- `ui-check`: Seite bei 360×640 prüfen.
