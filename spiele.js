/* Liste aller Spiele (Startseite, Tisch, Abstimmung). Neues Spiel = hier eine Zeile ergänzen.
   id: fest, nie ändern (steht in den gespeicherten Startseiten) · net: Name im Online-Teil (net.js) · max: Spieler online (inkl. Gastgeber) */
export const SPIELE = [
  { id: "kniffel", datei: "kniffel.html", net: "kniffel", max: 4, name: "Kniffel", info: "Block mit Würfeln", farbe: "k",
    svg: "<svg viewBox=\"0 0 24 24\" fill=\"none\"><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"4\" fill=\"#fff\"/><g fill=\"#17599f\"><circle cx=\"8\" cy=\"8\" r=\"1.8\"/><circle cx=\"16\" cy=\"8\" r=\"1.8\"/><circle cx=\"12\" cy=\"12\" r=\"1.8\"/><circle cx=\"8\" cy=\"16\" r=\"1.8\"/><circle cx=\"16\" cy=\"16\" r=\"1.8\"/></g></svg>" },
  { id: "vier-gewinnt", datei: "vier-gewinnt.html", net: "vier", max: 2, name: "Vier gewinnt", info: "Zu zweit oder gegen Handy", farbe: "v",
    svg: "<svg viewBox=\"0 0 24 24\"><circle cx=\"7\" cy=\"7\" r=\"3.6\" fill=\"#f7c600\"/><circle cx=\"16\" cy=\"7\" r=\"3.6\" fill=\"#e5383b\"/><circle cx=\"7\" cy=\"16\" r=\"3.6\" fill=\"#e5383b\"/><circle cx=\"16\" cy=\"16\" r=\"3.6\" fill=\"#f7c600\"/></svg>" },
  { id: "muehle", datei: "muehle.html", net: "muehle", max: 2, name: "Mühle", info: "Zu zweit oder gegen Handy", farbe: "m",
    svg: "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#f0c58f\" stroke-width=\"1.4\"><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\"/><rect x=\"7\" y=\"7\" width=\"10\" height=\"10\"/><path d=\"M12 3v4M12 17v4M3 12h4M17 12h4\"/><circle cx=\"3\" cy=\"3\" r=\"2.2\" fill=\"#fbf6ec\" stroke=\"none\"/><circle cx=\"17\" cy=\"17\" r=\"2.2\" fill=\"#1f1a16\" stroke=\"#fbf6ec\"/></svg>" },
  { id: "schiffe", datei: "schiffe.html", net: "schiffe", max: 2, name: "Schiffe versenken", info: "Gegen Handy oder zu zweit", farbe: "s",
    svg: "<svg viewBox=\"0 0 24 24\"><path d=\"M3 15h18l-3 5H6z\" fill=\"#8c9aa8\"/><rect x=\"9\" y=\"9\" width=\"6\" height=\"6\" fill=\"#8c9aa8\"/><path d=\"M2 21c2-1.4 3-1.4 5 0s3 1.4 5 0 3-1.4 5 0 3 1.4 5 0\" stroke=\"#9fd0f5\" stroke-width=\"1.4\" fill=\"none\"/></svg>" },
  { id: "stiche", datei: "stiche.html", net: "stiche", max: 6, name: "Stiche", info: "Wizard-Block & Kartenspiel", farbe: "w",
    svg: "<svg viewBox=\"0 0 24 24\"><rect x=\"4\" y=\"5\" width=\"9\" height=\"13\" rx=\"1.5\" fill=\"#fff\" transform=\"rotate(-12 8 11)\"/><rect x=\"10\" y=\"5\" width=\"9\" height=\"13\" rx=\"1.5\" fill=\"#fff\" stroke=\"#0d4a35\" stroke-width=\".6\" transform=\"rotate(10 15 11)\"/><text x=\"13.2\" y=\"14\" font-size=\"6\" fill=\"#d42a2a\" font-family=\"sans-serif\" transform=\"rotate(10 15 11)\">♥</text></svg>" },
  { id: "watten", datei: "watten.html", net: "watten", max: 4, name: "Böhmisch Watten", info: "Von 20 runter", farbe: "wa",
    svg: "<svg viewBox=\"0 0 24 24\"><rect x=\"5\" y=\"3\" width=\"14\" height=\"18\" rx=\"2\" fill=\"#fffdf7\"/><path d=\"M12 17C8 13.8 6.6 11.9 6.6 9.8c0-1.7 1.3-2.9 2.9-2.9 1.1 0 2 .6 2.5 1.5.5-.9 1.4-1.5 2.5-1.5 1.6 0 2.9 1.2 2.9 2.9 0 2.1-1.4 4-5.4 7.2z\" fill=\"#d42a2a\"/><text x=\"7\" y=\"7.5\" font-size=\"4.5\" font-weight=\"700\" fill=\"#1a1a1a\" font-family=\"sans-serif\">K</text></svg>" },
  { id: "kritisch", datei: "kritisch.html", net: "kritisch", max: 4, name: "Kritisch Watten", info: "2 gegen 2 mit Kritischen", farbe: "kr",
    svg: "<svg viewBox=\"0 0 24 24\"><rect x=\"5\" y=\"3\" width=\"14\" height=\"18\" rx=\"2\" fill=\"#fffdf7\"/><text x=\"6.6\" y=\"10.5\" font-size=\"7\" font-weight=\"700\" fill=\"#d42a2a\" font-family=\"sans-serif\">K</text><text x=\"11\" y=\"18.5\" font-size=\"7\" font-weight=\"700\" fill=\"#4a2a6b\" font-family=\"sans-serif\">7</text></svg>" },
  { id: "neunerln", datei: "neunerln.html", net: "neunerln", max: 5, name: "Neunerln", info: "Die Neuner passt immer", farbe: "nn",
    svg: "<svg viewBox=\"0 0 24 24\"><rect x=\"5\" y=\"3\" width=\"14\" height=\"18\" rx=\"2\" fill=\"#fffdf7\"/><text x=\"8.2\" y=\"15.5\" font-size=\"9\" font-weight=\"700\" fill=\"#2f8f3a\" font-family=\"sans-serif\">9</text></svg>" },
  { id: "drei-in-reih", datei: "drei-in-reih.html", net: "drei-in-reih", max: 2, name: "Drei in Reih", info: "Brezn gegen Tannenzapfen", farbe: "dr",
    svg: "<svg viewBox=\"0 0 24 24\" fill=\"none\"><path d=\"M9 3v18M15 3v18M3 9h18M3 15h18\" stroke=\"#cfd8dc\" stroke-width=\"1.4\"/><circle cx=\"6\" cy=\"6\" r=\"2.2\" stroke=\"#f4b41a\" stroke-width=\"1.6\"/><circle cx=\"12\" cy=\"12\" r=\"2.2\" stroke=\"#f4b41a\" stroke-width=\"1.6\"/><ellipse cx=\"18\" cy=\"12\" rx=\"1.8\" ry=\"2.5\" fill=\"#5fb862\"/><ellipse cx=\"6\" cy=\"18\" rx=\"1.8\" ry=\"2.5\" fill=\"#5fb862\"/><circle cx=\"18\" cy=\"18\" r=\"2.2\" stroke=\"#f4b41a\" stroke-width=\"1.6\"/></svg>" },
  { id: "spielebuch", datei: "spielebuch.html", net: "spielebuch", max: 0, buch: true, name: "Spielebuch", info: "Rangliste, Vergleich, Abzeichen", farbe: "bu",
    svg: "<svg viewBox=\"0 0 24 24\"><path d=\"M5 3h11a3 3 0 0 1 3 3v15H8a3 3 0 0 1-3-3z\" fill=\"#fff8ea\"/><path d=\"M5 18a3 3 0 0 1 3-3h11\" stroke=\"#7a4b1f\" stroke-width=\"1.3\" fill=\"none\"/><path d=\"M10 6h5v2.5a2.5 2.5 0 0 1-5 0z\" fill=\"#e0a100\"/><path d=\"M12.5 11v2M11 13h3\" stroke=\"#e0a100\" stroke-width=\"1.2\"/></svg>" },
];
/* Spiele, die man am Tisch zusammen spielen kann (ohne Spielebuch) */
export const TISCHSPIELE = SPIELE.filter(s => !s.buch);
export const SPIEL = Object.fromEntries(SPIELE.map(s => [s.id, s]));
export const byNet = n => SPIELE.find(s => s.net === n);
