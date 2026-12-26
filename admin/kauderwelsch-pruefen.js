#!/usr/bin/env node
/* Prüft kauderwelsch/saetze.js: Aufbau, doppelte Lösungen, nur normale Buchstaben und ob der kaputte Satz ungefähr wie die Lösung klingt.
   Aufruf: node admin/kauderwelsch-pruefen.js [Grenze, sonst 0.25]  – Auffälliges einmal laut vorlesen. */
global.window = {}; require('../kauderwelsch/saetze.js');
const klang = s => s.toLowerCase().replace(/[^a-zäöüß]/g, '').replace(/chs|ks|x/g, 'ks').replace(/sch/g, 'ʃ').replace(/ch/g, 'ʃ').replace(/ph|v|pf/g, 'f').replace(/qu/g, 'kw')
  .replace(/tz|ts|ds|z/g, 'c').replace(/ß|ss/g, 's').replace(/ck/g, 'k').replace(/ie/g, 'i').replace(/ä/g, 'e').replace(/ai|ei|ay/g, 'A').replace(/äu|eu/g, 'O')
  .replace(/([aeiouäöüAO])h/g, '$1').replace(/h/g, '').replace(/b/g, 'p').replace(/d/g, 't').replace(/g/g, 'k').replace(/er|a/g, 'a').replace(/(.)\1+/g, '$1').replace(/ʃp|sp/g, 'ʃp').replace(/ʃt|st/g, 'ʃt');
function abstand(a, b) { let r = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(r[j] + 1, n[j - 1] + 1, r[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); r = n } return r[b.length] }
const grenze = Number(process.argv[2] || .25), da = new Map(); let fehler = 0;
for (const [ed, text] of Object.entries(window.KAUDERWELSCH)) {
  let gleich = 0; const z = text.split('\n').filter(Boolean);
  z.forEach((zeile, i) => {
    const nr = ed + ' ' + (i + 1), t = zeile.split('|');
    if (t.length !== 4 || t.some(x => !x.trim() || x !== x.trim())) { console.log('FEHLER Aufbau', nr); fehler++; return }
    if (/[^A-Za-zÄÖÜäöüß ]/.test(t[0])) { console.log('FEHLER Zeichen', nr, t[0]); fehler++ }
    if (da.has(t[1])) { console.log('FEHLER doppelt', nr, da.get(t[1])); fehler++ } da.set(t[1], nr);
    const a = klang(t[0]), b = klang(t[1]), d = abstand(a, b) / b.length; if (d > grenze) console.log('anhören', nr, d.toFixed(2), t[0], '→', t[1]);
    if (t[0].split(' ').length === t[1].split(' ').length) gleich++;
  });
  console.log(`${ed}: ${z.length} Sätze, ${gleich} mit gleicher Wortzahl`);
}
process.exit(fehler ? 1 : 0);
