#!/usr/bin/env node
/* Prüft kauderwelsch/saetze.js: Aufbau, doppelte Lösungen, nur normale Buchstaben, ob der kaputte Satz ungefähr wie die Lösung klingt,
   ob ein Wort der Lösung stehen geblieben ist (Josef 27.12.: war zu leicht) und ob ein Tipp ein Wort der Lösung verrät.
   Aufruf: node admin/kauderwelsch-pruefen.js [Grenze, sonst 0.25] [Datei]  – Auffälliges einmal laut vorlesen. */
global.window = {}; require(process.argv[3] ? require('path').resolve(process.argv[3]) : '../kauderwelsch/saetze.js');
const klang = s => s.toLowerCase().replace(/[^a-zäöüß]/g, '').replace(/chs|ks|x/g, 'ks').replace(/sch/g, 'ʃ').replace(/ch/g, 'ʃ').replace(/ph|v|pf/g, 'f').replace(/qu/g, 'kw')
  .replace(/tz|ts|ds|z/g, 'c').replace(/ß|ss/g, 's').replace(/ck/g, 'k').replace(/ie/g, 'i').replace(/ä/g, 'e').replace(/ai|ei|ay/g, 'A').replace(/äu|eu/g, 'O')
  .replace(/([aeiouäöüAO])h/g, '$1').replace(/h/g, '').replace(/b/g, 'p').replace(/d/g, 't').replace(/g/g, 'k').replace(/er|a/g, 'a').replace(/(.)\1+/g, '$1').replace(/ʃp|sp/g, 'ʃp').replace(/ʃt|st/g, 'ʃt');
function abstand(a, b) { let r = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(r[j] + 1, n[j - 1] + 1, r[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); r = n } return r[b.length] }
const FUELL = new Set('meine meinen meiner seine immer wieder heute einen einer einem nicht keine keiner schon haben diese dieser unter beim eigentlich'.split(' '));
const grenze = Number(process.argv[2] || .25), da = new Map(); let fehler = 0;
for (const [ed, text] of Object.entries(window.KAUDERWELSCH)) {
  let gleich = 0; const z = text.split('\n').filter(Boolean);
  z.forEach((zeile, i) => {
    const [kennung, ...t] = zeile.split('|'), nr = ed + ' ' + kennung;
    if (!/^N?[FX]\d+$/.test(kennung) || da.has(kennung)) { console.log('FEHLER Kennung', nr); fehler++ } da.set(kennung, nr);
    if (t.length !== 4 || t.some(x => !x.trim() || x !== x.trim())) { console.log('FEHLER Aufbau', nr); fehler++; return }
    if (/[^A-Za-zÄÖÜäöüß ]/.test(t[0])) { console.log('FEHLER Zeichen', nr, t[0]); fehler++ }
    if (da.has(t[1])) { console.log('FEHLER doppelt', nr, da.get(t[1])); fehler++ } da.set(t[1], nr);
    const a = klang(t[0]), b = klang(t[1]), d = abstand(a, b) / b.length; if (d > grenze) console.log('anhören', nr, d.toFixed(2), t[0], '→', t[1]);
    const w = x => x.toLowerCase().replace(/[^a-zäöüß ]/g, '').split(' ').filter(Boolean), loes = w(t[1]);
    const steht = w(t[0]).filter(x => x.length > 2 && loes.some(y => y === x || (y.length > 3 && klang(y) === klang(x))));
    if (steht.length) console.log('steht noch da', nr, steht.join(', '), '→', t[1]);
    const verrat = w(t[2] + ' ' + t[3]).filter(x => x.length > 4 && !FUELL.has(x) && loes.some(y => y.length > 4 && (y === x || y.slice(0, 5) === x.slice(0, 5))));
    if (verrat.length) console.log('Tipp verrät', nr, verrat.join(', '), '→', t[1]);
    if (loes.length < 6 || loes.length > 10) console.log('Länge', nr, loes.length, t[1]);
    if (t[0].split(' ').length === t[1].split(' ').length) gleich++;
  });
  console.log(`${ed}: ${z.length} Sätze, ${gleich} mit gleicher Wortzahl`);
}
process.exit(fehler ? 1 : 0);
