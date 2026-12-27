# Spiele-App – Regeln für Claude Code

Gilt zusätzlich zu /home/claude/projekte/CLAUDE.md (Deutsch, duzen, Josef kann nicht programmieren, Stand-Doc pflegen).

## Wo steht was
- Live: https://josefha-ops.github.io/spiele/ (GitHub Pages, Branch main). Arbeitsstand: Zweig `werkstatt`, Ordner /home/claude/projekte/spiele-werkstatt.
- Was dran ist, Bauweg, Live-Gang: /home/claude/tools/spiele-test/PLAN.md. Dateien: `LANDKARTE.md`. Tests: README.txt dort. Werkstatt: werkstatt/README.md dort.
- Was die App kann: Drive „Spiele-App – Stand.md“ (ID 1q4eei5o1TRNjxN_vNrU6QBofOd_2oJG-Cx_Il-pS4uU). Was wann war: „Spiele-App – Verlauf“.
- Wünsche und Entscheidungen: Drive-Sheet „To-dos Sammlung“, Tab „Spiele-App Änderungen“.
- Jede Info nur an EINER Stelle, sonst verweisen (Josef 26.12.2026). Der pre-push-Hook lässt einen Live-Gang erst durch, wenn
  `python3 /home/claude/tools/doku/doku-pruefen.py spiele` „DOKU OK“ meldet: dann aufräumen, nicht die Grenze anheben.

## Live-Gang
- Änderungen zuerst in Werkstatt und Testversion sammeln. Live nur, wenn Josef es ausdrücklich sagt; vorschlagen ist erlaubt.
- Was Josef in der Testversion dazuschreibt, vor dem Ändern im Chat besprechen.
- Vor JEDEM Live-Gang mit Josef besprechen: ob benachrichtigt wird, was drinsteht, nur Glocke oder auch eine Vorstellung in der App.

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
- Rekorde und Ranglisten sieht jeder; am Tisch darf jeder mit jedem spielen (Tisch-Code, ab v166 QR-Code oder Link).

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
- Vor dem Push bei sichtbaren Änderungen Screenshot bei 360×640 prüfen (Skill `ui-check`).
- Keine sichtbaren Erklärtexte (Josef 21.12.2026, Plan Z6): höchstens ein kleines i neben dem Titel (gemeinsamer Baustein info.js: `I.knopf('Text')`, Aussehen steht mit drin, auf jeder Seite vor auth.js eingebunden), Text dahinter höchstens 2 kurze Sätze. Sofort sichtbar bleiben nur Fehlermeldungen, Warnungen (Löschen, Abmelden, Abbrechen), Hinweise, warum etwas gerade nicht geht, und kurze Leer-Meldungen. Gilt für alles Neue.

## Pflicht vor jedem Push
1. Neue Dateien in sw.js `FILES` eintragen.
2. `CACHE` in sw.js ('spiele-vNN'), `VER` in net.js, `APP_VER` in auth.js und `version.json` um 1 erhöhen, alle gleich.
3. `PATH=/home/claude/tools/node/bin:$PATH node admin/check.js` muss „CHECK OK“ melden. Läuft auch automatisch vor jedem `git push` (Hook `.git/hooks/pre-push`, nicht im Repo; schlägt er fehl, wird nicht gepusht).
4. `python3 /home/claude/tools/spiele-test/test.py` (nur die betroffenen Tests; `alles` vor dem Live-Gang). Beim Bauen nicht mehr testen als nötig, siehe README.txt dort.
5. Stand-Doc aktualisieren (nur was die App jetzt kann, keine „LIVE am …“-Einträge; Zeitstempel). Version, Datum, Commit nur im Verlauf ANHÄNGEN
   (ID 1IB8YcyXRtQV9DOn3M6OpwLi2urlE7yFafFqT0Xb3T2w), ihn nicht komplett lesen.
6. Josef in Alltagssprache sagen, was sich ändert und was er ausprobieren soll.

## Skills
- `neues-spiel`: Leitfaden für ein neues Spiel.
- `ui-check`: Seite bei 360×640 prüfen.
