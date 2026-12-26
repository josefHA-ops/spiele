#!/usr/bin/env node
/* Baut die Testversion:  node admin/testversion/bauen.js <Ordner mit der neuen App> <testliste.json> [Ziel, sonst ./probe]
   Kopiert die App-Dateien nach probe/ und setzt testversion.js ein. Danach committen und pushen (nur probe/ ändert sich, die normale App nicht).
   testliste.json: [{ id, titel, text, seite? | seiten? [[Text, Link]], wahl? }] – id nie wiederverwenden, sonst steht die alte Antwort dort. */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const hier = path.resolve(__dirname, '../..'), [von, listeDatei, ziel = path.join(hier, 'probe')] = process.argv.slice(2);
if (!von || !listeDatei) { console.error('Aufruf: bauen.js <App-Ordner> <testliste.json> [Ziel]'); process.exit(1) }
const liste = JSON.parse(fs.readFileSync(listeDatei, 'utf8'));
if (new Set(liste.map(p => p.id)).size !== liste.length || liste.some(p => !/^[\w-]+$/.test(p.id) || !p.titel || !p.text)) throw Error('testliste.json: id/titel/text prüfen');
const ersetze = (t, a, b, wo) => { if (t.split(a).length !== 2) throw Error('Stelle nicht (eindeutig) gefunden in ' + wo + ': ' + a); return t.replace(a, () => b) };
const dateien = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: von, encoding: 'utf8' }).split('\n')
  .filter(f => f && !/^(admin|firebase|vorschau|\.claude|probe)\/|\.md$|^\./.test(f) && fs.existsSync(path.join(von, f)));
fs.rmSync(ziel, { recursive: true, force: true });
const stand = Date.now().toString(36);
for (const f of dateien) {
  const z = path.join(ziel, f); fs.mkdirSync(path.dirname(z), { recursive: true });
  let t = fs.readFileSync(path.join(von, f)); 
  if (f.endsWith('.html')) t = ersetze(t.toString(), '<head>', '<head>\n<script src="testversion.js"></script>', f).replace(/<link rel="manifest"[^>]*>\n?/, '');
  if (f === 'fb.js') { t = ersetze(t.toString(), "import * as F from './firebase.js';", "import * as F0 from './firebase.js';\nconst F = window.Testversion.schutz(F0);", f) }
  if (f === 'sw.js') {
    t = t.toString().replace(/const CACHE = 'spiele-v(\d+)'/, (_, v) => `const CACHE = 'probe-v${v}-${stand}'`);
    if (!t.includes(stand)) throw Error('sw.js: CACHE nicht gefunden');
    t = ersetze(t, "k.startsWith('spiele-') && k !== CACHE", "k.startsWith('probe-') && k !== CACHE", f);
    t = ersetze(t, "if (url.pathname.startsWith(PROBE)) return;", '', f);
    t = ersetze(t, "const FILES = [", "const FILES = ['testversion.js', 'testliste.js', 'testlagen.js', 'testliste.json', ", f);
  }
  fs.writeFileSync(z, t);
}
for (const f of ['testversion.js', 'testliste.js', 'testlagen.js']) fs.copyFileSync(path.join(__dirname, f), path.join(ziel, f));
/* Entwürfe zum Anschauen (admin/entwurf): kommen nur in die Testversion, nie in die normale App */
const entwurf = path.join(von, 'admin/entwurf');
if (fs.existsSync(entwurf)) for (const f of fs.readdirSync(entwurf)) fs.copyFileSync(path.join(entwurf, f), path.join(ziel, f));
fs.writeFileSync(path.join(ziel, 'testliste.json'), JSON.stringify(liste, null, 1));
console.log(`Testversion gebaut: ${dateien.length} Dateien, ${liste.length} Punkte, Version ${JSON.parse(fs.readFileSync(path.join(von, 'version.json'))).v}`);
