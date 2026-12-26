---
name: ui-check
description: Eine Seite der Spiele-App am kleinsten Handy (360×640, Hochformat) prüfen – Screenshots, Scrollen, Tippflächen, Texte. Vor jedem Push mit sichtbaren Änderungen.
---

# UI-Check bei 360×640

1. Alle Spiele messen: `python3 /home/claude/tools/spiele-test/test.py ui360` → Zahlen in lauf/ui360.log, Screenshots in node/shots.
   Danach läuft der Webserver (Port 8000) noch 30 Minuten; einzelne Spiele: `bash run.sh tests/ui360.js <spiel …>`.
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
