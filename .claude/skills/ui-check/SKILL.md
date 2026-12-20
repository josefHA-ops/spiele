---
name: ui-check
description: Eine Seite der Spiele-App am kleinsten Handy (360×640, Hochformat) prüfen – Screenshots, Scrollen, Tippflächen, Texte. Vor jedem Push mit sichtbaren Änderungen.
---

# UI-Check bei 360×640

1. Testumgebung liegt fest unter /home/claude/tools/spiele-test (README.txt). Webserver Port 8000: `bash tests/startemu.sh` (startet auch die Emulatoren).
   Schnell alle Spiele messen: `T=200 bash /home/claude/tools/spiele-test/run.sh tests/ui360.js [spiel …]` → Zahlen + Screenshots in node/shots.
2. Für genauere Prüfung eigener Test in tests/ (Playwright über `require('../node/node_modules/playwright')`): Seite mit `viewport {width:360,height:640}`, `deviceScaleFactor:1`, `hasTouch:true`, `isMobile:true` öffnen. Zusätzlich einmal 412×915 (großes Handy).
3. Bis in die betroffene Situation spielen (Vorbereitung → Start → eigener Zug → Gegnerzug → Spielende) und je Schritt einen Screenshot ins Scratchpad.
4. Prüfen und mit Zahlen festhalten:
   - Eigener Zug ohne Scrollen: `document.scrollingElement.scrollHeight <= innerHeight` oder alle nötigen Bedienteile per `getBoundingClientRect()` innerhalb 0…640.
   - Tippflächen: Buttons/Karten mind. 44 px hoch (`offsetHeight`).
   - Nichts überlappt: Chat-Knopf, Menü ☰, Live-Leiste verdecken keine Bedienteile.
   - Wer dran ist, sieht man sofort; Gegnerzug ist erkennbar.
   - Texte: Deutsch, Du-Form, nicht abgeschnitten (`scrollWidth > clientWidth` bei Textzeilen).
   - Keine Fehler in der Konsole (`page.on('pageerror')`).
5. Screenshots selbst ansehen (Read). Für Josef nur schicken, wenn er etwas entscheiden soll (dann deviceScaleFactor 2).
6. Befund kurz: was passt, was nicht, Vorschlag. Gemeinsame Korrekturen in ui.css.
