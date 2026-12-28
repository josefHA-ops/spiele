# Code-Landkarte der Spiele-App

Zuerst hier nachschauen, dann nur die betroffenen Dateien lesen. `firebase.js` (gebündelt, ~400 KB) nie komplett lesen.
Wie ein Baustein benutzt wird, steht im Kopf der Datei selbst (z. B. Steckbrief in `ablauf.js`, `solo.js`, `party.js`).

## Seiten (HTML im Hauptordner)
| Datei | Was ist das |
|---|---|
| `index.html` | Startseite (Spieleliste, Glocke, Tisch, Chat) |
| `hilfe.html` | Hilfe-Seite |
| `vier-gewinnt.html` | Vier gewinnt – Spielablauf (Seite bleibt hier, Teile in `vier-gewinnt/`) |
| `kniffel.html` (Teile in `kniffel/`), `muehle.html` (Teile in `muehle/`), `schiffe.html` (Teile in `schiffe/`), `drei-in-reih.html` (Teile in `drei-in-reih/`) | Brett- und Würfelspiele, je eine Seite |
| `stiche.html`, `watten.html`, `kritisch.html`, `neunerln.html` | Kartenspiele, je eine Seite (Karten über `karten.js`, Tisch über `kartentisch.js`). Beide Watten immer mit bayerischem Blatt, ohne Themen-Karten; Teile in `stiche/`, `watten/`, `neunerln/` und `kritisch/` |
| `brezn-wurm.html`, `gams-flucht.html`, `alm-segler.html`, `kistl-packer.html`, `alm-paare.html`, `merkfolge.html`, `brezn-fang.html`, `wortraten.html` | Allein-Spiele (Rahmen `solo.js`) |
| `maexle.html`, `weidezaun.html` | Mäxle, Würfel-Bluffspiel (2–4), und Käsekästchen (2), beide mit Ablauf-Rahmen, Tisch und Computer |
| `paare-duell.html` | Kachel „Paare“ unter Brett & Würfel: Ablauf-Rahmen, Tisch, Computer; ohne Gegner weiter zu `alm-paare.html` (Levels, Bestenliste, in `spiele.js` `versteckt`) |
| `schwindler.html`, `wortverbot.html`, `schnellzeichner.html`, `schaetzmeister.html`, `kauderwelsch.html` | Partyspiele (2/3/4–8, Rahmen `party.js`), Teile je in `<id>/`: `spiel.js` (Ablauf, Anzeige), `woerter.js` (Wörter/Fragen; Kauderwelsch: `saetze.js`, Figur `figur.js`, Aussehen in kauderwelsch.html, prüfen mit `admin/kauderwelsch-pruefen.js`) |
| `sudoku.html`, `minenfeld.html`, `zahlenschieben.html`, `bilderraetsel.html`, `farbensortieren.html` | Knobelspiele allein (Rahmen `solo.js`), Teile je in `<id>/`: `regeln.js` (ohne Anzeige, testbar), `spiel.js` (Anzeige, Bedienung); `bilderraetsel/bilder.js` = Bilder |
| `probe/` | Testversion der App (nur gebaut, NIE von Hand ändern): `admin/testversion/bauen.js`; fertige Spielsituationen in `admin/testversion/testlagen.js`; Schutz in `admin/testversion/testversion.js`, Liste in `testliste.js` |
| `spielebuch.html`, `spielebuch/` | Spielebuch: seite.js (laden, Klicks), zustand.js (Daten, Helfer, Bogen), anzeige.js (Überblick, Rangliste, Spiele, Partien), blaetter.js (Person mit Direktvergleich, Spiel, Partie, Titel), formular.js (echtes Spiel, Namen zuordnen), spielzeit.js, stil.css (Auswertung: `buch.js`; Titel rechnet `admin/titel.js` im Push-Dienst) |
| `admin/tische.js` | leere Tische nach 1 Stunde auflösen (läuft im Push-Dienst) |

## Gemeinsamer Code (wird von mehreren Seiten gebraucht)
| Datei | Aufgabe |
|---|---|
| `spiele.js` | Liste aller Spiele. Neues Spiel = eine Zeile hier |
| `ablauf.js` | Gemeinsamer Ablauf: Vorbereitung, Spieler, Computer, Spielende (`Ablauf.spiel({...})`) |
| `live.js` | Anzeige „wer ist dran“, Ereignisse, Konfetti (`Live.zug`, `Live.ereignis`); Sprechblasen am Platz (`Live.sag`) |
| `net.js` | Online-Verbindung zwischen Handys (Firebase Realtime Database). Enthält `VER` |
| `tisch.js` | Tisch: Spieler am gemeinsamen Tisch, auf Startseite und in jedem Spiel |
| `auth.js` | Zugang, Anmeldung, Versions-Hinweis (`APP_VER`) |
| `konto.js` | Accounts (nur Google; Einladungslinks intern über Name+Code bis zum Verbinden) |
| `spitz.js` | „So nenne ich …“: eigene Namen für andere, nur im eigenen Account; nur beim Anzeigen benutzen |
| `browser.js` | Einladung in Firefox & Co. geöffnet: erkennt das und baut den Weg nach Safari/Chrome |
| `info.js` | Kleines ℹ️ neben dem Titel (`I.knopf('Text')`) |
| `zeit.js` | Spielzeit pro Spiel |
| `laufen.js` | Flucht/Fang: Laufbewegung (Beine, Wippen) |
| `umriss.js` | Rand um die Hauptfigur (Segler, Flucht, Fang), weicher Schatten (Wurm, Fang) |
| `geister.js` | Flucht/Segler/Fang: Geister und Bruchlandungen früherer Versuche |
| `zeit-sicht.js` | Mein Bereich: wer meine Spielzeit sehen darf; Spielzeit anfragen und beantworten |
| `challenge.js` | Tagesaufgabe: Aufgaben, Serie, Joker, Speichern |
| `challenge-seite.js` | Fenster Tagesaufgabe mit Rangliste |
| `sicht.js` | Wer sieht wen (Online-Liste, Chat, Einladen, Angeben), Nachfrage nach gemeinsamem Spiel |
| `kreise.js` | Fenster „Kreise“ (nur Verwalter) und Auswahl beim Account erstellen; Rechnung: `admin/kreise.js` |
| `person.js` | Fenster zu einer Person (Online-Liste antippen): Rekorde, Bilanz, Spielzeit |
| `neuheit.js` | Einmalige Vorstellung einer Neuerung auf der Startseite |
| `homeschritte.js` | „App aufs Handy“: nummerierte Schritte für iPhone und Android |
| `hinzeigen.js` | Zu einer Stelle springen: mittig scrollen, 3 s goldener Rahmen |
| `buch.js` | Ergebnisse speichern und auswerten |
| `chat.js` | Chat auf Startseite und in Spielen |
| `ticket.js` | „Fehler melden / Idee“ |
| `glocke.js` | Benachrichtigungs-Glocke auf der Startseite |
| `glocke-senden.js` | Verwalter: Mitteilung an ausgewählte Accounts in die Glocke schicken (Mein Bereich) |
| `push.js` | Push-Benachrichtigungen |
| `mein.js` | „Mein Bereich“ (☰ auf der Startseite) |
| `profilbild/` | Profilbilder zum Freischalten: `frei.js` (Stand, Glocke), `fenster.js` (Knopf neben „Regeln“), `daten.js` (Grenzen) + `bild-*.js` (Zeichnungen) |
| `angeben.js` | „Mit Rekorden angeben“ |
| `einfuehrung.js` | Kurze Einführung für neue Accounts (App aufs Handy, Bild, Benachrichtigungen) |
| `tipps.js` | Kurze Tipps beim ersten Öffnen einer Stelle |
| `start.js` | Startseite (Spieleliste, Kacheln, Tisch) |
| `themen.js` | 37 Themen (Name, Farbton, 12 Figuren), Zufall/fest/Gastgeber, färbt Seiten und Zeichenflächen um (`Themen.ton`, `Themen.canvas`) |
| `figuren.js` | Figuren/Bilder der Spiele an einer Stelle: Bayerische Alm hier, andere Themen aus `themen.js` (`Figuren.svg('brezn')`, `Figuren.bild(...)` für Canvas) |
| `karten.js` | Aussehen der Spielkarten (einzige Stelle) |
| `kartentisch.js` | Gemeinsame Tisch-Ansicht für Kartenspiele |
| `solo.js` | Rahmen für Allein-Spiele |
| `stufen.js` | Grübel-Spiele: Level + Punkte als eine Zahl für Bestenliste und Rekorde (auch vom Push-Dienst genutzt) |
| `party.js`, `party.css` | Rahmen und Aussehen der Partyspiele (am Tisch mit eigenen Handys oder an einem Handy; Geheimes je Spieler verschlüsselt) |
| `knobel.css` | Gemeinsames Aussehen der Knobelspiele |
| `geheim.js` | Verdeckte Karten am Tisch |
| `qr.js` | QR-Code (gebündelt) |
| `fb.js` | Gemeinsamer Firebase-Start aller Seiten |
| `firebase-config.js` | Firebase-Web-Einstellungen (kein Geheimnis) |
| `firebase.js` | Gebündelt aus `firebase/bundle-src.js` (nur mit `bash firebase/build.sh` neu bauen) |
| `schuetteln.js` | Würfeln durch Schütteln samt Zeile „Schütteln oder tippen?“; gehört in jedes Würfelspiel (Kniffel, Mäxle) |
| `ui.css` | Gemeinsames Aussehen aller Seiten (360×640 beachten) |
| `sw.js` | Offline-Speicher. `CACHE` und `FILES` (Liste aller App-Dateien) |
| `version.json` | Versionsnummer für den Update-Hinweis (muss mit `VER` übereinstimmen) |
| `manifest.webmanifest`, `*.png`, `*.svg` | App-Symbole und Installation |

## Unterordner
| Ordner | Aufgabe |
|---|---|
| `drei-in-reih/` | Teile von Drei in Reih: `regeln.js` (Reihen), `computer.js` (Computergegner), `tipp.js` (Lernhilfe), `anzeige.js` (Steine, Brett, Stand); Spielstand und Ablauf bleiben in `drei-in-reih.html` |
| `kritisch/` | Teile von Kritisch Watten (Spielstand in `KR.g`): `regeln.js`, `computer.js`, `tipp.js`, `spielzug.js` (Geben, Abheben, Ansagen, Stich, Ausschaffen), `anzeige.js`, `online.js` (Tisch) |
| `welten/` | Baukasten für alle anderen Themen: `daten.js` (eine Zeile je Thema), `szene.js` (Landschaft + Kopfzeile), `held.js`, `flug.js` (Segler), `kriech.js` (Wurm), `rennen.js` (Flucht), `fang.js`, `zeichen.js` (Kartenzeichen), `blatt.js` (Kartenfarben, Rücken, Namen) |
| `welten/japan/` | Eigene Zeichnungen eines Themas (Muster Japan): `segler.js`, `wurm.js` (Drache), `flucht.js` (Ninja-Fuchs), `karten.js` (eigenes Blatt). Meldet sich als `Welt.*`; die Spiele fragen nur dort nach |
| `vier-gewinnt/` | Teile von Vier gewinnt: `regeln.js` (Brett), `computer.js` (Computergegner), `tipp.js` (Lernhilfe), `anzeige.js` (Zeichnen), `vier-gewinnt.css` (Aussehen) |
| `watten/` | Teile von Watten (Spielstand liegt in `WA.g`): `regeln.js` (was erlaubt ist, Punkte), `spielzug.js` (Geben, Tauschen, Aussteigen, Stich, Schrittsteuerung), `computer.js` (Computergegner), `tipp.js` (Lernhilfe), `anzeige.js` (Zeichnen, Animationen, Tippen), `block.js` (Schreibblock für echte Karten), `online.js` (Tisch: verschlüsselte Hände) |
| `neunerln/` | Teile von Neunerln (Spielstand liegt in `NN.g`): `regeln.js` (was gelegt werden darf, Klopfen/Rufen), `spielzug.js` (Legen, Ziehen, Klopfen/Vergessen, Zuschieben im Extrem-Modus, Runde, Schrittsteuerung), `computer.js` (Computergegner), `tipp.js` (Lernhilfe), `anzeige.js` (Zeichnen, Kartenflug, Tippen), `online.js` (Tisch) |
| `stiche/` | Teile von Stiche (Spielstand `ST.g`, Block `ST.B`): `regeln.js` (Karten, was erlaubt ist, Stichgewinner, verbotene Ansage), `computer.js` (Trumpf, Ansage, Karte), `tipp.js` (Lernhilfe), `spielzug.js` (Geben, Ansagen, Stich, Runden, Schrittsteuerung, Aktionen), `anzeige.js` (Tisch zeichnen, Tippen), `block.js` (nur Punkte eintragen mit echten Karten), `online.js` (Tisch) |
| `muehle/` | Teile von Mühle (Spielstand in `MU.s`, Zustand `MU.hist/over/last/sc…`): `regeln.js` (Brett, Mühlen, Setzen/Ziehen/Springen, Zugliste, Ergebnis), `computer.js` (Bewertung und Suche), `spielzug.js` (neues Spiel, Zug, Antippen, Zurück, Speichern), `tipp.js` (Lernhilfe), `anzeige.js` (Brett zeichnen), `online.js` (Tisch) |
| `kniffel/` | Teile von Kniffel (Zustand in `KN.parts/cur/akt/…`, Partie `p`): `regeln.js` (Felder, Punkte zählen, Würfelwerte, Tipp-Feld, Sieger), `spielzug.js` (Partie anlegen, Würfeln, Halten, Eintragen, Abstimmen, Speichern), `computer.js` (Computergegner in 3 Stufen), `tipp.js` (Lernhilfe), `anzeige.js` (Würfel, Block, Siege/Partien), `eingabe.js` (Antippen, Eingabe-Fenster), `online.js` (Tisch) |
| `schiffe/` | Teile von Schiffe versenken (Spielstand in `SV.G`, Stand `SV.sc`): `regeln.js` (Flotte, Felder, Platzieren, Versenkt), `computer.js` (wohin der Computer schießt), `spielzug.js` (Aufstellen, Schießen, Wechsel, Spielende, Speichern, Weitermachen), `tipp.js` (Lernhilfe), `anzeige.js` (Meer zeichnen, Effekte), `eingabe.js` (Antippen), `online.js` (Tisch) |
| `admin/` | Werkzeuge für Josef (nicht ausgeliefert): `check.js` (Prüfung vor Push), `spiele-admin` (Accounts, Tickets; Befehle im Kopf von `admin.js`), `push-dienst.js` (Push, Glocke, Rekorde, Titel, Kreise; Aufgaben im Kopf), `entwurf/` (Profilbilder), `sicherung.sh` (jede Nacht 03:15, nach `~/sicherung-spiele/`, 30 Tage) |
| `firebase/` | Firebase-Regeln, Bau-Skript, Quelle für `firebase.js` (nicht ausgeliefert) |
| `vorschau/` | Entwürfe (nicht ausgeliefert) |
| `.claude/skills/` | Anleitungen für Claude (`neues-spiel`, `ui-check`) |

## Muster für Spiele mit Unterordner
Ein Spiel mit mehreren Dateien hat im Unterordner `<id>/`: Regeln, Computer, Anzeige, Lernhilfe (je eine Datei).
Die Seite `<id>.html` bleibt im Hauptordner, damit Links und installierte App weiter gehen.
Alle Dateien dort gehören in `sw.js` `FILES`. `admin/check.js` meldet fehlende.
Gemeinsamer Code aus mehreren Spielen kommt in eine gemeinsame Datei (siehe CLAUDE.md, Code-Regeln).
