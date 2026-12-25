#!/usr/bin/env node
// Prüfskript vor jedem Push:  node admin/check.js   (läuft automatisch über .git/hooks/pre-push)
// Prüft: keine Schlüssel-Dateien, JavaScript ohne Syntaxfehler (auch <script> in den Seiten, auch in Unterordnern),
// Version in sw.js und net.js gleich, alle App-Dateien (auch in Unterordnern wie vier-gewinnt/) im Offline-Speicher
// (sw.js FILES), Spieleliste passt.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const fehler = [];
const lies = f => fs.readFileSync(path.join(root, f), 'utf8');

// Ordner, die NICHT zur App gehören (nicht ausgeliefert, nicht offline gespeichert)
const NUR_TOOLS = new Set(['admin', 'firebase', 'vorschau', '.claude', 'probe']);
const IGNORIERT = new Set(['.git', 'node_modules']);
// Alle Dateien unter `ordner` (rekursiv), ohne die Ordner in `aus`
function alleIn(ordner = '', aus = IGNORIERT) {
  const out = [];
  for (const e of fs.readdirSync(path.join(root, ordner), { withFileTypes: true })) {
    const r = ordner ? ordner + '/' + e.name : e.name;
    if (e.isDirectory()) { if (!aus.has(e.name)) out.push(...alleIn(r, aus)); }
    else out.push(r);
  }
  return out;
}

// 1. Geheimnisse: verdächtige Dateinamen und Inhalte (nur Dateien, die git kennt oder neu sind)
let dateien = [];
try {
  dateien = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' })
    .split('\n').filter(Boolean);
} catch { fehler.push('git ls-files ging nicht'); }
for (const f of dateien) {
  const n = path.basename(f).toLowerCase();
  if (n === 'key.json' || n.endsWith('.pem') || n.includes('serviceaccount') || n.includes('adminsdk')) fehler.push('Schlüssel-Datei im Repo: ' + f);
  if (/\.(js|json|html|md|txt|sh)$/.test(n) && fs.existsSync(path.join(root, f))) {
    const t = fs.readFileSync(path.join(root, f), 'utf8');
    if (/-----BEGIN [A-Z ]*PRIVATE KEY-----|"private_key"\s*:/.test(t)) fehler.push('Privater Schlüssel im Inhalt: ' + f);
  }
}

// 2. Syntax: alle .js (auch in Unterordnern) und alle <script>-Blöcke der Seiten (als Modul geprüft)
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spiele-check-'));
const pruefe = (name, code) => {
  const datei = path.join(tmp, name.replace(/[^\w.-]/g, '_') + '.mjs');
  fs.writeFileSync(datei, code);
  try { execFileSync(process.execPath, ['--check', datei], { stdio: 'pipe' }); }
  catch (e) { fehler.push('Syntaxfehler in ' + name + ': ' + String(e.stderr).split('\n').find(z => /Error/.test(z))); }
};
const alle = alleIn();
for (const f of alle.filter(f => f.endsWith('.js'))) pruefe(f, lies(f));
for (const f of alle.filter(f => f.endsWith('.html'))) {
  const html = lies(f);
  let i = 0;
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    i++;
    if (/\bsrc=/.test(m[1]) || /type=["'](?!module)[^"']+/.test(m[1])) continue;
    pruefe(f + '#script' + i, m[2]);
  }
}
fs.rmSync(tmp, { recursive: true, force: true });

// 3. Version gleich in sw.js (CACHE 'spiele-vNN') und net.js (VER=NN)
const sw = lies('sw.js');
const cache = sw.match(/CACHE\s*=\s*['"]spiele-v(\d+)['"]/);
const ver = lies('net.js').match(/\bVER\s*=\s*(\d+)/);
if (!cache || !ver) fehler.push('Version nicht gefunden (sw.js CACHE oder net.js VER)');
else if (cache[1] !== ver[1]) fehler.push(`Version ungleich: sw.js ${cache[1]}, net.js ${ver[1]}`);
{ const av = lies('auth.js').match(/APP_VER\s*=\s*(\d+)/), vj = JSON.parse(lies('version.json')).v;   // v62: Update-Hinweis
  if (!av || String(vj) !== ver[1] || av[1] !== ver[1]) fehler.push(`Version ungleich: version.json ${vj}, auth.js APP_VER ${av && av[1]}, net.js ${ver && ver[1]}`); }

// 4. Offline-Speicher: jede App-Datei (auch in Unterordnern) steht in FILES, jeder FILES-Eintrag existiert
const files = (sw.match(/FILES\s*=\s*\[([\s\S]*?)\]/) || [])[1] || '';
const liste = [...files.matchAll(/['"]([^'"]+)['"]/g)].map(m => m[1]).filter(f => f !== './');
for (const f of liste) if (!fs.existsSync(path.join(root, f))) fehler.push('In sw.js FILES, aber Datei fehlt: ' + f);
const app = alleIn('', new Set([...IGNORIERT, ...NUR_TOOLS]));
for (const f of app.filter(f => /\.(js|html|css|png|webmanifest)$/.test(f) && f !== 'sw.js'))
  if (!liste.includes(f)) fehler.push('Fehlt in sw.js FILES (offline nicht da): ' + f);

// 5. Spieleliste: jede datei aus spiele.js existiert, ids eindeutig
const sp = lies('spiele.js');
const ids = [...sp.matchAll(/\bid:\s*"([^"]+)"/g)].map(m => m[1]);
const doppelt = ids.filter((x, i) => ids.indexOf(x) !== i);
if (doppelt.length) fehler.push('Doppelte Spiel-id in spiele.js: ' + doppelt.join(', '));
for (const m of sp.matchAll(/\bdatei:\s*"([^"]+)"/g))
  if (!fs.existsSync(path.join(root, m[1]))) fehler.push('spiele.js verweist auf fehlende Datei: ' + m[1]);

if (fehler.length) { console.error('CHECK FEHLGESCHLAGEN:\n- ' + fehler.join('\n- ')); process.exit(1); }
console.log(`CHECK OK (Version ${cache[1]}, ${liste.length} Dateien offline, ${ids.length} Spiele, ${alle.length} Dateien geprüft)`);
