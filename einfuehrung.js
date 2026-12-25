/* Einführung für neue Accounts (Plan X1–X7, Josef 21.12.2026; v73: Seite 1 „nennen“, selbst suchen statt hinspringen, Themenkarten)
   Teil 1 Einrichtung: Name, Google, App auf den Startbildschirm, Bild und Farbe, Benachrichtigungen, Karten/Linkshänder/Animationen (mit Vorschau).
     Nicht überspringbar; „Später“ nur bei Google, Startbildschirm und Benachrichtigungen.
   Teil 2 Rundgang: Spielegruppen, Tisch eröffnen + einladen, Leute ohne App (QR/Link), eingeladen werden + anklopfen,
     Bedienung am Tisch (Spiel wählen, Los!, zurück zum Tisch, Tisch verlassen), Glocke, Hilfe und Fehler melden.
     Selbst finden: nichts abgedunkelt, kein Hinspringen/Aufmachen durch die Einführung, man scrollt und tippt selbst.
     Hilfe in Stufen: nach 8 s oder falschem Tipp leuchtet das Ziel (bzw. Pfeil „weiter unten“), 💡 bzw. 2. falscher Tipp = Hand.
     Themenwechsel mit kurzer Karte (Stichpunkte), nach jedem Schritt kurz „was ist passiert“ (NACH).
     Übungstisch mit erfundenen Leuten (Oma Resi, Onkel Wastl): alles nur gespielt, nichts geht in die Datenbank.
   Fortschritt im Account (Konto.store 'einfuehrung') + auf dem Handy: Abbrechen/Neu laden = weiter an derselben Stelle.
   Wer und wann (X7): FREI = false → nur Josef über „Einführung testen“ in Mein Bereich (Test ändert seine echten Einstellungen NICHT,
     Fortschritt unter 'einfuehrung-test'). Nach Josefs „Einführung freigeben“: FREI = true → neue und bestehende Accounts werden gefragt (Ja / Nein, danke),
     zweites Gerät (X6): Einrichtung übernommen, Rundgang überspringbar, Startbildschirm/Benachrichtigungen je Gerät einmal angeboten. */
import * as M from './mein.js';
import { GRUPPEN, SPIELE, TISCHSPIELE } from './spiele.js';
import QR from './qr.js';

export const FREI = true;   // Josef 21.12.2026: „für alle übernehmen“ (v74)
const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const konto = () => (window.Konto && Konto.user) || null;
const viel = () => ls.get('animationen') !== 'wenig';
const ios = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

/* ---------- Zustand ---------- */
let Z = null;   // {modus:'test'|'echt', i, sb:{…Sandbox der Einrichtung}, art:'neu'|'zweit', fertig}
const key = m => (m === 'test' ? 'einf-test:' : 'einf:') + (konto() || {}).uid;
const storeKey = m => m === 'test' ? 'einfuehrung-test' : 'einfuehrung';
function sichern() { if (!Z || Z.geraet) return; ls.set(key(Z.modus), Z); if (window.Konto) Konto.store.set(storeKey(Z.modus), { ...Z, t: Date.now() }).catch(() => { }) }

/* ---------- Schritte ---------- */
const PUNKTE_T1 = ['name', 'google', 'home', 'bild', 'push', 'mag'];
function schritte() {
  const L = [];
  const zweit = Z.art === 'zweit';
  if (!zweit) {
    if (Z.modus === 'test' || !(konto() || {}).display) L.push('name');
    if (Z.modus === 'test' || (window.Konto && Konto.kannGoogle && Konto.kannGoogle())) L.push('google');
  } else L.push('willkommen');
  if (Z.modus === 'test' || !standalone()) L.push('home');
  if (!zweit) L.push('bild');
  L.push('push');
  if (!zweit) L.push('mag');
  L.push('rundgang', 'k-start', 'gruppe-auf', 'gruppe-zu', 'k-tisch', 'tisch-auf', 'einladen', 'teilen', 'k-spiel', 'spiel', 'los', 'zurueck', 'verlassen', 'verlassen-ja',
    'k-gast', 'einladung', 'anklopfen', 'k-rest', 'glocke', 'mein', 'hilfe', 'fertig');
  return L;
}
const sid = () => schritte()[Z.i] || 'fertig';
const istKap = id => id === 'rundgang' || id.startsWith('k-');
const teil = id => PUNKTE_T1.includes(id) || id === 'willkommen' ? 1 : 2;

/* ---------- Oberfläche ---------- */
const CSS = `
#einf{position:fixed;inset:0;z-index:300;font:17px/1.35 Fredoka,system-ui,sans-serif;touch-action:manipulation;pointer-events:none}
#einf .eb,#einf .x{pointer-events:auto}
#einf .eb{position:absolute;inset:0;background:var(--bg,#eef3fb);color:var(--ink,#0e1a2e);overflow:auto;padding:44px 14px 14px}
#einf .eb>*{animation:einfRein .35s ease-out both}#einf.ruhig .eb>*,#einf.ruhig .blase,#einf.ruhig .kap{animation:none}
@keyframes einfRein{from{opacity:0;transform:translateY(14px)}}
#einf .eb.kapb{background:#0e1a2ed0;display:flex;align-items:center;justify-content:center}#einf .eb.kapb>*{animation:none}
#einf .kap{width:100%;max-width:400px;background:var(--bg,#eef3fb);border-radius:24px;padding:20px 18px 14px;box-shadow:0 8px 30px #0008;animation:einfKap .4s ease-out both}
@keyframes einfKap{from{opacity:0;transform:scale(.9) translateY(20px)}}
#einf .kap .gr{font-size:52px;line-height:1;text-align:center}#einf .kap h2{text-align:center;margin:8px 0 12px}
#einf .kap ul{margin:0 0 16px}#einf .kap li{min-height:40px;border:0;font-size:19px;font-weight:600}#einf .kap li::before{content:"•";color:#e0a100;font-size:26px;margin-right:2px}
#einf .kap small{display:block;text-align:center;opacity:.7;margin:-6px 0 12px}
#einf .tipp{pointer-events:auto;margin:8px auto 0;display:block;min-height:40px;padding:0 16px;border:0;border-radius:20px;background:#ffd54a;color:#0e1a2e;font:600 16px Fredoka,system-ui,sans-serif;cursor:pointer}
#einf .blase .kt{display:block;font-size:13px;font-weight:600;opacity:.6;margin:0 0 2px}
#einf .blase.nach{background:#2fb35a;color:#fff}
#einf .pfeil{position:absolute;left:50%;transform:translateX(-50%);padding:8px 16px;border-radius:20px;background:#ffd54a;color:#0e1a2e;font:700 17px Fredoka,system-ui,sans-serif;box-shadow:0 3px 12px #0006;pointer-events:none;animation:einfPfeil 1s ease-in-out infinite}
#einf.ruhig .pfeil{animation:none}@keyframes einfPfeil{50%{transform:translateX(-50%) translateY(6px)}}
#einf .eb.leer{background:none;pointer-events:none}
#einf .fang{position:absolute;inset:0}
#einf .loch{position:absolute;border-radius:18px;pointer-events:none;transition:all .25s}
#einf .loch::after{content:"";position:absolute;inset:-5px;border-radius:22px;border:4px solid #ffd54a;animation:einfPuls 1.1s ease-in-out infinite}
#einf.ruhig .loch::after{animation:none}
@keyframes einfPuls{50%{transform:scale(1.06);opacity:.55}}
#einf .loch.wackel{animation:einfWackel .35s}
@keyframes einfWackel{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
#einf .hand{position:absolute;font-size:46px;line-height:1;pointer-events:none;filter:drop-shadow(0 2px 3px #0008);animation:einfHand 1.4s ease-in-out infinite;transform-origin:20% 10%}
#einf.ruhig .hand{animation:none}
@keyframes einfHand{0%,100%{transform:translate(18px,22px)}45%{transform:translate(0,0) scale(.92)}55%{transform:translate(0,0) scale(.92)}}
#einf .blase{position:absolute;left:12px;right:12px;padding:10px 14px;border-radius:16px;background:#fff;color:#0e1a2e;font-weight:700;font-size:20px;text-align:center;box-shadow:0 4px 18px #0007;pointer-events:none;transition:top .3s;animation:einfRein .35s ease-out both}
#einf .dots{position:absolute;top:10px;left:0;right:0;display:flex;justify-content:center;gap:6px;pointer-events:none}
#einf .dots i{width:9px;height:9px;border-radius:5px;background:#ffffff70;box-shadow:0 0 0 1px #0003}#einf .dots i.an{background:#ffd54a;width:22px}
#einf .eb:not(.leer)~.dots i{background:#9aa7ba}#einf .eb:not(.leer)~.dots i.an{background:#e0a100}
#einf .x{position:absolute;top:2px;right:4px;min-width:44px;height:40px;padding:0 10px;border:0;border-radius:20px;background:#d0342c;color:#fff;font:600 14px Fredoka,system-ui,sans-serif;cursor:pointer;z-index:3}
#einf .haken{position:absolute;font-size:64px;pointer-events:none;animation:einfHaken .6s ease-out forwards}
@keyframes einfHaken{0%{transform:scale(.3);opacity:0}40%{transform:scale(1.15);opacity:1}100%{transform:scale(1);opacity:1}}
#einf .konf{position:absolute;width:9px;height:14px;border-radius:2px;pointer-events:none;animation:einfKonf 1s ease-out forwards}
@keyframes einfKonf{to{transform:translate(var(--dx),var(--dy)) rotate(540deg);opacity:0}}
#einf h2{margin:0 0 10px;font-size:26px;line-height:1.15}
#einf .gross{display:flex;align-items:center;justify-content:center;width:100%;min-height:58px;margin:0 0 10px;border:0;border-radius:29px;background:#2fb35a;color:#fff;font:700 21px Fredoka,system-ui,sans-serif;cursor:pointer}
#einf .spaeter{display:flex;align-items:center;justify-content:center;width:100%;min-height:50px;border:0;border-radius:25px;background:none;color:var(--ink,#0e1a2e);box-shadow:inset 0 0 0 2px var(--muted,#4f6283);font:600 18px Fredoka,system-ui,sans-serif;cursor:pointer}
#einf input.nm{display:block;width:100%;box-sizing:border-box;min-height:56px;margin:0 0 14px;padding:0 14px;border:2px solid var(--muted,#4f6283);border-radius:14px;font:600 22px Fredoka,system-ui,sans-serif;background:light-dark(#fff,#111d31);color:inherit}
#einf .vor{display:flex;align-items:center;gap:12px;margin:0 0 10px;font-size:22px;font-weight:700}
#einf .vor .av{width:64px;height:64px;font-size:34px}
#einf .farben{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}#einf .farben button{width:40px;height:40px;border-radius:20px;border:3px solid transparent;cursor:pointer}
#einf .farben button[aria-pressed=true]{border-color:var(--ink,#0e1a2e);box-shadow:inset 0 0 0 3px var(--bg,#fff)}
#einf .emojis{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin:0 0 12px}#einf .emojis button{height:40px;border-radius:10px;border:2px solid transparent;background:light-dark(#fff,#111d31);font-size:22px;cursor:pointer;padding:0}
#einf .emojis button[aria-pressed=true]{border-color:#ffb400}
#einf .seg{display:flex;gap:6px;margin:0 0 10px}#einf .seg button{flex:1;min-height:46px;border:0;border-radius:12px;background:light-dark(#fff,#111d31);color:inherit;font:600 17px Fredoka,system-ui,sans-serif;cursor:pointer}#einf .seg button[aria-pressed=true]{background:#17599f;color:#fff}
#einf .hilfe{display:grid;grid-template-columns:44px 1fr;gap:8px 10px;align-items:center;margin:0 0 12px;font-size:17px}#einf .hilfe svg{width:44px;height:44px}
#einf .sch{display:flex;align-items:center;gap:10px;width:100%;min-height:54px;margin:0 0 6px;padding:6px 12px;border:0;border-radius:14px;background:light-dark(#fff,#111d31);color:inherit;font:700 18px Fredoka,system-ui,sans-serif;text-align:left;cursor:pointer}
#einf .sch span{flex:1}#einf .sch i{flex:none;width:52px;height:30px;border-radius:15px;background:#9aa7ba;position:relative}#einf .sch i::after{content:"";position:absolute;left:3px;top:3px;width:24px;height:24px;border-radius:12px;background:#fff;transition:left .15s}
#einf .sch[aria-checked=true] i{background:#2fb35a}#einf .sch[aria-checked=true] i::after{left:25px}
#einf .pv{position:relative;height:96px;margin:0 0 10px;border-radius:14px;background:#0d4a35;overflow:hidden}
#einf .pv .kar{position:absolute;bottom:8px;width:34px;height:50px;border-radius:6px;background:#fffdf7;color:#d42a2a;font:700 20px/50px Fredoka,system-ui,sans-serif;text-align:center;box-shadow:0 1px 3px #0006;transition:all .25s}
#einf .pv.gross .kar{width:44px;height:64px;line-height:64px;font-size:26px}
#einf .pv .rund{position:absolute;bottom:8px;right:8px;width:40px;height:40px;border-radius:20px;background:#17599f;color:#fff;display:flex;align-items:center;justify-content:center;font-size:20px;transition:all .3s}
#einf .pv.links .rund{right:calc(100% - 48px)}
#einf .card{background:light-dark(#fff,#111d31);border-radius:20px;padding:14px;margin:0 0 12px;box-shadow:0 1px 4px #0001}
#einf .card h3{margin:0 0 8px;font-size:21px}
#einf .card button{display:flex;align-items:center;justify-content:center;width:100%;min-height:50px;margin:0 0 8px;border:0;border-radius:25px;background:#17599f;color:#fff;font:600 18px Fredoka,system-ui,sans-serif}
#einf .card button.alt{background:none;color:inherit;box-shadow:inset 0 0 0 2px var(--muted,#4f6283)}
#einf .kopf{display:flex;justify-content:space-between;align-items:center;gap:10px}#einf .code{font-size:40px;font-weight:700;letter-spacing:.12em}
#einf .qr{width:104px;height:104px;background:#fff;border-radius:10px;padding:3px;flex:none}#einf .qr svg{width:100%;height:100%;display:block}
#einf ul{list-style:none;margin:0;padding:0}#einf li{display:flex;align-items:center;gap:10px;min-height:52px;border-bottom:1px solid #8883}#einf li:last-child{border:0}
#einf li>span{flex:1;display:flex;flex-direction:column}#einf li small{opacity:.7;font-size:14px}
#einf li .av{width:36px;height:36px;font-size:20px}
#einf .card li button{width:auto;min-height:44px;margin:0;padding:0 14px}
#einf .card li button.plus{width:48px;height:48px;padding:0;font-size:30px;border-radius:24px;background:#0d6b4a}
#einf .ok{color:#2fb35a;font-weight:700}
#einf .wahl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#einf .wahl button{min-height:64px;margin:0;border-radius:14px;justify-content:flex-start;padding:0 10px;gap:8px;font-size:17px}#einf .wahl svg{width:34px;height:34px;flex:none}
#einf .modal{position:absolute;left:16px;right:16px;top:30%;background:#fff;color:#0e1a2e;border-radius:20px;padding:16px;box-shadow:0 8px 30px #0008}
#einf .modal button{display:block;width:100%;min-height:52px;margin:8px 0 0;border:0;border-radius:26px;background:#2fb35a;color:#fff;font:700 19px Fredoka,system-ui,sans-serif}#einf .modal button.alt{background:#e3e8ef;color:#0e1a2e}
#einf .spielbild{position:absolute;inset:0;background:#0c2340;color:#fff;padding:54px 16px 16px}
#einf .pill{position:absolute;right:10px;bottom:14px;display:flex;align-items:center;min-height:44px;padding:0 16px;border-radius:22px;background:#17599f;color:#fff;font:600 16px Fredoka,system-ui,sans-serif;border:0}
#einf .los{display:block;width:100%;min-height:60px;margin:10px 0;border:0;border-radius:30px;background:#2fb35a;color:#fff;font:700 24px Fredoka,system-ui,sans-serif}
#einf .zeile{display:flex;align-items:center;min-height:48px;border-bottom:1px solid #ffffff22;font-weight:600}
#einf .ende{text-align:center;padding-top:60px}#einf .ende .gr{font-size:80px;line-height:1}`;
function css() { if (document.getElementById('einf-css')) return; const s = document.createElement('style'); s.id = 'einf-css'; s.textContent = CSS; document.head.appendChild(s) }

let el = null, ziel = null, zielFn = null, durchlassen = false, stufe = 0, t0 = 0, raf = 0, warte = false;
/* Hilfe-Stufen beim Rundgang: 0 = nur Aufgabe (selbst suchen, selbst scrollen), 1 = Ziel leuchtet bzw. Pfeil „weiter unten“
   (nach 8 s oder 1. falschem Tipp), 2 = zusätzlich die Hand (2. falscher Tipp oder 💡). Kein Abdunkeln, kein automatisches Hinspringen. */
const TEXT = {
  name: 'Wie sollen dich die anderen nennen?', google: 'Mit Google meldest du dich leichter an.', home: 'Hol dir die Spiele aufs Handy.',
  bild: 'Such dir ein Bild aus.', push: 'Bescheid bekommen, wenn jemand einlädt?', mag: 'So magst du es?',
  'gruppe-auf': 'Mach ein Feld auf', 'gruppe-zu': 'Mit ✕ wieder zumachen', 'tisch-auf': 'Mach einen Tisch auf',
  einladen: 'Lade Oma Resi ein', teilen: 'Teil den Link für Leute ohne App', einladung: 'Wastl lädt dich ein – tritt bei',
  anklopfen: 'Bei Wastl am Tisch anklopfen', spiel: 'Such ein Spiel aus', los: 'Starte das Spiel', zurueck: 'Geh zurück zum Tisch',
  verlassen: 'Tisch verlassen', 'verlassen-ja': 'Bestätigen', glocke: 'Tipp auf die Glocke', mein: 'Öffne deinen Bereich',
  hilfe: 'Such „Hilfe und Fehler melden“'
};

/* Themenwechsel: kurze Karte mit Stichpunkten (Josef 21.12.: „Übergänge weicher, kurz erklären was passiert“) */
const KAP = {
  'k-start': ['🏠', 'Die Startseite', ['Spiele liegen in Feldern', 'Feld antippen = aufklappen']],
  'k-tisch': ['🪑', 'Zusammen spielen', ['Tisch aufmachen', 'Leute einladen', 'Ohne App: QR oder Link']],
  'k-spiel': ['🎲', 'Am Tisch', ['Spiel aussuchen und los', 'Zurück zum Tisch', 'Tisch verlassen']],
  'k-gast': ['🚪', 'Bei anderen mitspielen', ['Einladung annehmen', 'Selbst anklopfen']],
  'k-rest': ['🔔', 'Zum Schluss', ['Glocke: alle Meldungen', 'Dein Bereich: Einstellungen und Hilfe']]
};
/* Was gerade passiert ist (kurz nach dem richtigen Tipp) */
const NACH = {
  'gruppe-auf': 'Feld offen – hier liegen die Spiele', 'gruppe-zu': 'Wieder zu', 'tisch-auf': 'Dein Tisch ist offen',
  einladen: 'Oma Resi sitzt jetzt am Tisch', teilen: 'Link kopiert – z. B. per WhatsApp schicken', spiel: 'Kniffel ist ausgewählt',
  los: 'Das Spiel läuft', zurueck: 'Am Tisch – das Spiel wartet', 'verlassen-ja': 'Du bist raus', einladung: 'Du sitzt bei Wastl am Tisch',
  anklopfen: 'Wastl sieht das und lässt dich rein', glocke: 'Einladungen, Chat und Neues', mein: 'Bild, Name, Einstellungen', hilfe: 'Etwas kaputt? Hier melden'
};
function kapitel() { const L = schritte(); for (let i = Z.i; i >= 0; i--) if (KAP[L[i]]) return KAP[L[i]][1]; return '' }

function rahmen() {
  css();
  if (!el) { el = document.createElement('div'); el.id = 'einf'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Einführung'); document.body.appendChild(el) }
  if (!rahmen.an) { rahmen.an = true; document.addEventListener('click', klick, true) }
  el.classList.toggle('ruhig', !viel());
}
function dotsHtml() {
  const L = schritte(), id = sid(), t = teil(id), mein = L.filter(x => teil(x) === t && !istKap(x) && x !== 'fertig'), i = mein.indexOf(id);
  return `<div class="dots" aria-hidden="true">${mein.map((_, k) => `<i class="${k === i ? 'an' : ''}"></i>`).join('')}</div>`;
}
/* Bühne zeichnen: html = eigener Bildschirm (Einrichtung/Übungstisch) oder null = echte App bleibt sichtbar und bedienbar (scrollen).
   o.durch = der richtige Tipp geht an die echte App durch (z. B. Feld aufmachen), sonst wird er nur gespielt. o.kap = Themenkarte. */
function buehne(html, zielSel, fn, text, o = {}) {
  rahmen(); warte = false; stufe = 0; t0 = Date.now(); durchlassen = !!o.durch;
  el.innerHTML = `<div class="eb${html == null ? ' leer' : ''}${o.kap ? ' kapb' : ''}">${html || ''}</div><div class="loch" hidden></div><div class="hand" hidden>👆</div><div class="pfeil" hidden></div><div class="blase" hidden></div>${dotsHtml()}${Z.modus === 'test' ? '<button class="x" data-ex="ende">✕ Test</button>' : ''}`;
  ziel = zielSel; zielFn = fn;
  if (text) { const b = el.querySelector('.blase'), k = kapitel(); b.innerHTML = `${k ? `<span class="kt">${esc(k)}</span>` : ''}${esc(text)}<button class="tipp" data-ex="tipp">💡 Zeig’s mir</button>`; b.hidden = false }
  cancelAnimationFrame(raf); lage();
}
function zielEl() { if (!ziel) return null; const x = typeof ziel === 'function' ? ziel() : (el.querySelector('.eb ' + ziel) || document.querySelector(ziel)); return x && x.getClientRects().length ? x : null }
function lage() {   // Leuchtrahmen, Hand, Pfeil und Blase der Zielposition nachführen
  if (!el || !el.isConnected) return;
  const t = zielEl(), loch = el.querySelector('.loch'), hand = el.querySelector('.hand'), bl = el.querySelector('.blase'), pf = el.querySelector('.pfeil');
  if (!loch) return;
  if (t && !warte && stufe === 0 && Date.now() - t0 > 8000) stufe = 1;
  let r = t && t.getBoundingClientRect();
  const sicht = r && r.bottom > 30 && r.top < innerHeight - 30;
  if (r && sicht && stufe >= 1) {
    const p = 6;
    Object.assign(loch.style, { left: r.left - p + 'px', top: r.top - p + 'px', width: r.width + 2 * p + 'px', height: r.height + 2 * p + 'px' }); loch.hidden = false;
    Object.assign(hand.style, { left: Math.min(innerWidth - 56, r.left + r.width / 2 - 6) + 'px', top: Math.min(innerHeight - 56, r.top + r.height / 2) + 'px' }); hand.hidden = stufe < 2;
  } else { loch.hidden = true; hand.hidden = true }
  if (r && !sicht && stufe >= 1) { const unten = r.top >= innerHeight - 30; pf.textContent = unten ? '⬇ weiter unten' : '⬆ weiter oben'; pf.style.top = unten ? '' : '50px'; pf.style.bottom = unten ? '14px' : ''; pf.hidden = false } else pf.hidden = true;
  if (bl && !bl.hidden) {
    if (r && sicht) { const oben = r.top + r.height / 2 > innerHeight / 2; bl.style.top = oben ? Math.max(48, r.top - 6 - bl.offsetHeight - 14) + 'px' : Math.min(innerHeight - bl.offsetHeight - 8, r.bottom + 66) + 'px' }
    else if (!bl.style.top) bl.style.top = '60px';
  }
  raf = requestAnimationFrame(lage);
}
function treffer(e) {
  const t = zielEl(); if (!t) return false;
  if (t.contains(e.target) || (typeof ziel === 'string' && e.target.closest && e.target.closest(ziel))) return true;
  const r = t.getBoundingClientRect(), p = 8; return e.clientX >= r.left - p && e.clientX <= r.right + p && e.clientY >= r.top - p && e.clientY <= r.bottom + p;
}
function klick(e) {
  if (!Z || !el) return;
  const x = e.target.closest && e.target.closest('[data-ex]');
  if (x && el.contains(x)) { e.preventDefault(); e.stopPropagation(); if (x.dataset.ex === 'ende') return beenden(false); if (x.dataset.ex === 'tipp') { stufe = 2; x.remove() } return }
  if (warte) { e.preventDefault(); e.stopPropagation(); return }
  // eigene Bedienelemente auf der Bühne (Formular, Schalter, „Später“, Themenkarten) gehen normal
  if (el.contains(e.target) && e.target.closest('.eb') && e.target.closest('[data-e]')) { e.preventDefault(); e.stopPropagation(); return bedienen(e.target.closest('[data-e]')) }
  if (!ziel) return;
  if (treffer(e)) {
    const t = zielEl();
    if (durchlassen && t.contains(e.target)) { setTimeout(() => zielFn && zielFn(t), 30); return }   // echter Knopf macht seine Arbeit
    e.preventDefault(); e.stopPropagation(); if (durchlassen) t.click(); return zielFn && zielFn(t);
  }
  e.preventDefault(); e.stopPropagation();
  // falscher Tipp: nichts passiert, Hilfe wird eine Stufe deutlicher
  stufe = Math.min(2, stufe + 1); const l = el.querySelector('.loch');
  if (l) { l.classList.remove('wackel'); void l.offsetWidth; l.classList.add('wackel') }
}
function geschafft(weiter, wo) {   // Haken + kurz sagen, was passiert ist, dann sanft weiter
  warte = true;
  const r = (wo || zielEl() || el).getBoundingClientRect(), hk = document.createElement('div');
  hk.className = 'haken'; hk.textContent = '✅'; hk.style.left = Math.max(4, Math.min(innerWidth - 70, r.left + r.width / 2 - 32)) + 'px'; hk.style.top = Math.max(40, Math.min(innerHeight - 70, r.top + r.height / 2 - 32)) + 'px';
  el.appendChild(hk);
  el.querySelectorAll('.hand,.loch,.pfeil').forEach(x => x.hidden = true); ziel = null;
  const n = Z && NACH[sid()], bl = el.querySelector('.blase');
  if (n && bl) { bl.className = 'blase nach'; bl.textContent = '✓ ' + n; bl.hidden = false; bl.style.animation = 'none'; void bl.offsetWidth; bl.style.animation = '' }
  if (viel()) konfetti(r.left + r.width / 2, r.top + r.height / 2, 14);
  setTimeout(() => { warte = false; (weiter || naechster)() }, n ? (viel() ? 1500 : 1200) : (viel() ? 750 : 450));
}
function konfetti(x, y, n) {
  const F = ['#ffd54a', '#2fb35a', '#e5383b', '#1e88e5', '#ff7f2a'];
  for (let i = 0; i < n; i++) { const k = document.createElement('i'); k.className = 'konf'; k.style.left = x + 'px'; k.style.top = y + 'px'; k.style.background = F[i % F.length]; k.style.setProperty('--dx', (Math.random() * 220 - 110) + 'px'); k.style.setProperty('--dy', (Math.random() * 200 - 140) + 'px'); el.appendChild(k); setTimeout(() => k.remove(), 1100) }
}
function naechster() { Z.i++; if (Z.geraet && !['home', 'push'].includes(sid())) return beenden(false); sichern(); zeige() }

/* ---------- Teil 1: Einrichtung ---------- */
const sb = () => Z.sb || (Z.sb = { name: (konto() || {}).display || (konto() || {}).name || '', profil: M.profil(), karten: ls.get('karten-gross') === true, links: ls.get('linkshaender') === true, anim: viel() });
function bildVorschau(p, name) { return M.bild(p, name, true) }
function zeige() {
  if (!Z) return;
  const id = sid(), s = sb();
  if (id === 'name') return buehne(`<h2>${TEXT.name}</h2><input class="nm" data-feld="name" maxlength="14" value="${esc(s.name)}" aria-label="Dein Name" enterkeyhint="next"><button class="gross" data-e="name-ok">Weiter</button>`, null);
  if (id === 'google') return buehne(`<h2>${TEXT.google}</h2><button class="gross" data-e="google" style="background:#fff;color:#17599f;box-shadow:inset 0 0 0 2px #17599f">G&nbsp; Mit Google verbinden</button><button class="spaeter" data-e="spaeter">Später</button>`, null);
  if (id === 'home') return zeigeHome();
  if (id === 'bild') return buehne(`<h2>${TEXT.bild}</h2><div class="vor">${bildVorschau(s.profil, s.name)}<span>${esc(s.name || 'Du')}</span></div>
    <div class="farben">${M.FARBEN.map(f => `<button data-e="farbe" data-v="${f}" style="background:${f}" aria-label="Farbe" aria-pressed="${f === s.profil.f}"></button>`).join('')}</div>
    <div class="emojis">${M.EMOJIS.slice(0, 14).map(e => `<button data-e="emoji" data-v="${e}" aria-pressed="${e === s.profil.e}">${e}</button>`).join('')}</div>
    <button class="gross" data-e="bild-ok">Weiter</button>`, null);
  if (id === 'push') return zeigePush();
  if (id === 'mag') return buehne(`<h2>${TEXT.mag}</h2>
    <div class="pv${s.karten ? ' gross' : ''}${s.links ? ' links' : ''}">${['A', 'K', '9'].map((k, i) => `<span class="kar" style="left:${80 + i * (s.karten ? 36 : 28)}px;transform:rotate(${(i - 1) * 8}deg)">${k}</span>`).join('')}<span class="rund">💬</span></div>
    ${[['karten', 'Karten extra groß'], ['links', 'Linkshänder'], ['anim', 'Viele Animationen']].map(([k, t]) => `<button class="sch" data-e="sch" data-v="${k}" role="switch" aria-checked="${!!s[k]}"><span>${t}</span><i></i></button>`).join('')}
    <button class="gross" data-e="mag-ok">Weiter</button>`, null);
  if (id === 'willkommen') return buehne(`<h2>Willkommen zurück!</h2><p>Deine Einstellungen sind schon da.</p><button class="gross" data-e="weiter">Weiter</button>`, null);
  return zeigeRundgang(id);
}
function zeigeHome() {
  const a = Z.home || (ios() ? 'iphone' : 'android');
  const share = `<svg viewBox="0 0 24 24" fill="none" stroke="#1a73e8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 11v9h14v-9"/></svg>`;
  const plus = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>`;
  const dots = `<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>`;
  const hilfe = a === 'iphone' ? `${share}<span>In Safari auf „Teilen“ tippen (sonst erst •••, dann „Teilen“)</span>${plus}<span>Nach unten wischen, „Zum Home-Bildschirm“ wählen</span>` : `${dots}<span>Oben rechts die drei Punkte</span>${plus}<span>„Zum Startbildschirm hinzufügen“</span>`;
  buehne(`<h2>${TEXT.home}</h2><div class="seg"><button data-e="home-art" data-v="iphone" aria-pressed="${a === 'iphone'}">iPhone</button><button data-e="home-art" data-v="android" aria-pressed="${a === 'android'}">Android</button></div>
    <div class="hilfe">${hilfe}</div><button class="gross" data-e="home-ok">Erledigt</button><button class="spaeter" data-e="spaeter">Später</button>`, null);
}
async function zeigePush() {
  let geht = true; try { const P = await import('./push.js'); geht = await P.geht(); if (Z.modus === 'echt' && P.istAn()) return naechster() } catch (e) { geht = false }
  if (!geht && Z.modus === 'echt') return naechster();
  buehne(`<h2>${TEXT.push}</h2>${geht ? '' : '<p>Auf diesem Gerät nicht möglich. Auf dem iPhone geht es nur in der App vom Home-Bildschirm.</p>'}<button class="gross" data-e="push" ${geht ? '' : 'disabled style="opacity:.5"'}>🔔 Einschalten</button><button class="spaeter" data-e="spaeter">Später</button>`,
    null);
}
async function bedienen(b) {
  if (!b || warte) return;
  const e = b.dataset.e, s = sb(), test = Z.modus === 'test';
  if (e === 'spaeter') { Z.spaeter = [...new Set([...(Z.spaeter || []), sid()])]; return naechster() }
  if (e === 'name-ok') {
    const v = el.querySelector('[data-feld=name]').value.trim().slice(0, 14);
    if (!v) { el.querySelector('[data-feld=name]').focus(); return }
    s.name = v; sichern(); return geschafft(null, b);   // echter Name wird bei der Anmeldung gesetzt; im Test nur gemerkt
  }
  if (e === 'google') {
    if (test) return geschafft(null, b);
    sichern(); try { await Konto.linkGoogle() } catch (x) { } return naechster();
  }
  if (e === 'home-art') { Z.home = b.dataset.v; return zeigeHome() }
  if (e === 'home-ok') return geschafft(null, b);
  if (e === 'farbe' || e === 'emoji') { s.profil = { ...s.profil, [e === 'farbe' ? 'f' : 'e']: b.dataset.v }; sichern(); return zeige() }
  if (e === 'bild-ok') { if (!test) { ls.set('profil', s.profil); if (window.Tisch && Tisch.profil) Tisch.profil(); document.dispatchEvent(new Event('einst')) } return geschafft(null, b) }
  if (e === 'push') { if (!test) { try { await (await import('./push.js')).an() } catch (x) { } } return geschafft(null, b) }
  if (e === 'sch') { const k = b.dataset.v; s[k] = !s[k]; sichern(); zeige(); if (k === 'anim' && s.anim) { const r = el.querySelector('.pv').getBoundingClientRect(); konfetti(r.left + r.width / 2, r.top + r.height / 2, 16) } return }
  if (e === 'mag-ok') {
    if (!test) { ls.set('karten-gross', s.karten ? true : null); ls.set('linkshaender', s.links ? true : null); ls.set('animationen', s.anim ? 'viel' : 'wenig'); if (window.Auth && Auth.einst) Auth.einst(); document.dispatchEvent(new Event('einst')) }
    return geschafft(null, b);
  }
  if (e === 'weiter') return naechster();
  if (e === 'ang-ja' || e === 'ang-nein') return angebot(e === 'ang-ja');
  if (e === 'start') return naechster();
  if (e === 'fertig') return beenden(true);
}

/* ---------- Teil 2: Rundgang (Übungstisch: alles nur gespielt) ---------- */
const OMA = { name: 'Oma Resi', av: { f: '#7a1f1f', e: '🌻' } }, WASTL = { name: 'Onkel Wastl', av: { f: '#0b5d6b', e: '🚜' } };
function qr() { const q = QR(0, 'M'); q.addData(location.origin + '/?tisch=UEBEN'); q.make(); return q.createSvgTag({ cellSize: 3, margin: 1, scalable: true }) }
function tischHtml(o = {}) {
  const ich = konto() || {}, meinB = M.bild(Z.modus === 'test' ? sb().profil : M.profil(), ich.display || 'Du');
  return `${o.wahl || o.verlassen ? '' : `<div class="card"><div class="kopf"><div><small>Übungstisch</small><div class="code">ÜBEN</div></div><div class="qr">${qr()}</div></div>
    <button class="alt" data-u="teilen">${o.geteilt ? 'Link kopiert ✓' : 'Einladungs-Link teilen'}</button></div>`}
    <div class="card"><h3>Am Tisch</h3><ul><li>${meinB}<span><b>${esc(ich.display || 'Du')} (du)</b><small>Gastgeber</small></span></li>${o.oma === 'da' ? `<li>${M.bild(OMA.av, OMA.name)}<span><b>${OMA.name}</b><small>mit Account</small></span></li>` : ''}</ul></div>
    ${o.wahl ? `<div class="card"><h3>Spiel wählen</h3><div class="wahl">${TISCHSPIELE.slice(0, 4).map(g => `<button class="${g.farbe}" data-g="${g.id}">${g.svg}${esc(g.name)}</button>`).join('')}</div></div>` : `<div class="card"><h3>Online</h3><ul><li>${M.bild(OMA.av, OMA.name)}<span><b>${OMA.name}</b><small>online</small></span>${o.oma === 'da' ? '<span class="ok">✓</span>' : o.oma === 'ein' ? '<small>eingeladen</small>' : '<button class="plus" data-u="oma">+</button>'}</li></ul></div>`}
    ${o.verlassen ? `<div class="card"><p><b>Wirklich verlassen?</b></p><button data-u="ja">Ja, Tisch verlassen</button><button class="alt">Abbrechen</button></div>` : o.wahl ? '<div class="card"><button class="alt" data-u="verlassen">Tisch verlassen</button></div>' : ''}`;
}
function zeigeKap(id) {
  const [ico, titel, punkte] = KAP[id];
  if (id === 'k-start' && !document.querySelector('#gruppen [data-gr]')) return naechster();   // „Selbst sortieren“: keine Felder
  buehne(`<div class="kap"><div class="gr">${ico}</div><h2>${esc(titel)}</h2><ul>${punkte.map(x => `<li>${esc(x)}</li>`).join('')}</ul><button class="gross" data-e="weiter">Weiter</button></div>`, null, null, null, { kap: true });
}
function zeigeRundgang(id) {
  const T = TEXT[id];
  if (KAP[id]) return zeigeKap(id);
  if (id === 'rundgang') {
    const nur = Z.art === 'zweit';
    return buehne(`<div class="kap"><div class="gr">🧭</div><h2>${nur ? 'So geht die App' : 'Eingerichtet ✓'}</h2><small>Jetzt zeig ich dir die App</small><ul><li>Du tippst selbst</li><li>Nicht gefunden? 💡 hilft</li><li>Alles nur zum Üben</li></ul><button class="gross" data-e="start">Los geht’s</button></div>`, null, null, null, { kap: true });
  }
  if (id === 'gruppe-auf') {
    if (!document.querySelector('#gruppen [data-gr]')) { Z.i++; return naechster() }   // „Selbst sortieren“: Gruppen-Schritte entfallen
    return buehne(null, '#gruppen [data-gr]', () => geschafft(), T, { durch: true });
  }
  if (id === 'gruppe-zu') {
    if (!document.getElementById('gruppe')) return naechster();
    return buehne(null, '#gruppe .gzu', () => geschafft(), T, { durch: true });
  }
  if (id === 'tisch-auf') { if (!document.querySelector('[data-act=eroeffnen]')) return naechster(); return buehne(null, '[data-act=eroeffnen]', () => geschafft(), T) }
  if (id === 'einladen') return buehne(tischHtml({}), '[data-u=oma]', t => { tischOma(); }, T);
  if (id === 'teilen') return buehne(tischHtml({ oma: 'da' }), '[data-u=teilen]', t => { t.textContent = 'Link kopiert ✓'; geschafft() }, T);
  if (id === 'einladung') return buehne(`<div class="spielbild" style="background:var(--bg,#eef3fb)"></div><div class="modal"><h3>Einladung</h3><p><b>${WASTL.name}</b> lädt dich an den Tisch ein.</p><button data-u="bei">Beitreten</button><button class="alt">Nein, danke</button></div>`, '[data-u=bei]', () => geschafft(), T);
  if (id === 'anklopfen') return buehne(`<div class="card"><h3>Online</h3><ul><li>${M.bild(WASTL.av, WASTL.name)}<span><b>${WASTL.name}</b><small>online · am Tisch</small></span><button data-u="klopf">Anklopfen</button></li><li>${M.bild(OMA.av, OMA.name)}<span><b>${OMA.name}</b><small>spielt Kniffel</small></span></li></ul></div>`, '[data-u=klopf]', t => { t.textContent = 'angeklopft ✓'; geschafft() }, T);
  if (id === 'spiel') return buehne(tischHtml({ oma: 'da', wahl: true }), '[data-g=kniffel]', () => geschafft(), T);
  if (id === 'los') return buehne(`<div class="spielbild"><h2>Kniffel</h2><div class="zeile">Wer spielt mit?</div><div class="zeile">${esc((konto() || {}).display || 'Du')} (du)</div><div class="zeile">${OMA.name}</div><button class="los" data-u="los">Los!</button></div>`, '[data-u=los]', () => geschafft(), T);
  if (id === 'zurueck') return buehne(`<div class="spielbild"><h2>Kniffel</h2><p>🎲 🎲 🎲 🎲 🎲</p><button class="pill" data-u="tisch">‹ Tisch</button></div>`, '[data-u=tisch]', () => geschafft(), T);
  if (id === 'verlassen') return buehne(tischHtml({ oma: 'da', wahl: true }), '[data-u=verlassen]', () => geschafft(), T);
  if (id === 'verlassen-ja') return buehne(tischHtml({ oma: 'da', verlassen: true }), '[data-u=ja]', () => geschafft(), T);
  if (id === 'glocke') { if (!document.getElementById('gl-btn')) return naechster(); return buehne(null, '#gl-btn', () => geschafft(), T) }
  if (id === 'mein') { if (!document.getElementById('mein-btn')) return naechster(); return buehne(null, '#mein-btn', () => geschafft(), T, { durch: true }) }
  if (id === 'hilfe') {
    if (!document.querySelector('#mein:not([hidden])')) { Z.i--; return zeige() }   // Mein Bereich zu (z. B. neu geladen): erst wieder aufmachen
    return buehne(null, '#mein a[href="hilfe.html"]', () => { geschafft(() => { M.schliessen(); naechster() }) }, T);
  }
  if (id === 'fertig') { const n = (konto() || {}).display; buehne(`<div class="ende"><div class="gr">🎉</div><h2>Fertig${n ? ', ' + esc(n) : ''}!</h2><p>Viel Spaß beim Spielen.</p><button class="gross" data-e="fertig">Los geht’s</button></div>`, '[data-e=fertig]', () => bedienen(el.querySelector('[data-e=fertig]'))); if (viel()) setTimeout(() => konfetti(innerWidth / 2, innerHeight / 3, 30), 200); return }
  naechster();
}
function tischOma() {   // Oma bekommt die (gespielte) Einladung und kommt an den Tisch
  warte = true; el.querySelectorAll('.hand,.loch').forEach(x => x.hidden = true);
  const eb = el.querySelector('.eb'); eb.innerHTML = tischHtml({ oma: 'ein' });
  setTimeout(() => { eb.innerHTML = tischHtml({ oma: 'da' }); warte = false; ziel = () => el.querySelector('.eb .ok'); geschafft() }, viel() ? 900 : 400);
}
function schliesseGruppe() { const g = document.querySelector('#gruppe .gzu'); if (g) g.click() }

/* ---------- Start / Ende ---------- */
function beenden(fertig) {
  cancelAnimationFrame(raf);
  if (Z) { if (fertig) { Z.fertig = true; Z.i = 0; sichern() } if (Z.modus === 'test') { ls.set(key('test'), null); if (window.Konto) Konto.store.set(storeKey('test'), null).catch(() => { }) } }
  if (document.querySelector('#mein:not([hidden])')) M.schliessen();
  schliesseGruppe();
  Z = null; if (el) { el.remove(); el = null }
  document.dispatchEvent(new Event('einf-ende'));
}
export const laeuft = () => !!Z;
/* Josef: „Einführung testen“ (Mein Bereich). art: 'neu' | 'zweit' */
export function testen(art) { if (!konto()) return; Z = { modus: 'test', i: 0, art: art === 'zweit' ? 'zweit' : 'neu', sb: null }; sb(); sichern(); zeige() }
/* Beim Öffnen der Startseite: angefangene Einführung fortsetzen (Test oder echt), sonst ggf. starten (nur wenn freigegeben) */
export async function pruefen() {
  const k = konto(); if (!k || Z) return;
  if (document.querySelector('#konto:not([hidden])')) { clearTimeout(pruefen.t); pruefen.t = setTimeout(pruefen, 1000); return }   // erst nach dem Anmelde-Bildschirm
  const t = ls.get(key('test')) || await (window.Konto ? Konto.store.get('einfuehrung-test').catch(() => null) : null);
  if (t && !t.fertig && k.admin) { Z = { ...t, modus: 'test' }; return zeige() }
  if (!FREI || (navigator.webdriver && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !localStorage.getItem('einf-an'))) return;   // automatische Tests am Testsystem: nur mit einf-an
  let e = ls.get(key('echt')); if (!e && window.Konto) e = await Konto.store.get('einfuehrung').catch(() => null);
  if (e && !e.fertig) { Z = { ...e, modus: 'echt' }; return zeige() }
  if (e && e.fertig) return e.ohne ? undefined : geraet();   // ohne: Josef erklärt selbst (beim Anlegen ausgeschaltet)   // schon eingerichtet: auf diesem Gerät einmal Startbildschirm/Benachrichtigungen anbieten (X6)
  // Jeder entscheidet selbst (Josef 25.12.2026): neuer Account wird gefragt, bis er antwortet, bestehender einmal
  const neu = !!ls.get('einf-neu:' + k.uid);
  if (!neu) { if (ls.get('einf-angebot:' + k.uid)) return; ls.set('einf-angebot:' + k.uid, 1) }
  Z = { modus: 'echt', i: 0, art: neu ? 'neu' : 'zweit', sb: null }; rahmen();
  buehne(`<div class="ende"><div class="gr">🧭</div><h2>Kurze Einführung ansehen?</h2><button class="gross" data-e="ang-ja">Ja, zeig her</button><button class="spaeter" data-e="ang-nein">Nein, danke</button></div>`, '[data-e=ang-ja]', () => angebot(true));
}
function angebot(ja) { if (!ja) { Z.fertig = true; sichern(); ls.set('einf-geraet:' + konto().uid, 1); return beenden(false) }   /* „Nein, danke“: auf diesem Handy auch nichts mehr anbieten */ Z.i = Z.art === 'neu' ? 0 : schritte().indexOf('rundgang'); sichern(); zeige() }
async function geraet() {
  const k = konto(), gk = 'einf-geraet:' + k.uid; if (ls.get(gk)) return; ls.set(gk, 1);
  let push = false; try { const P = await import('./push.js'); push = (await P.geht()) && !P.istAn() } catch (e) { }
  if (standalone() && !push) return;
  Z = { modus: 'echt', i: 0, art: 'zweit', geraet: true, sb: null };
  Z.i = schritte().indexOf(standalone() ? 'push' : 'home'); zeige();
}
window.Einfuehrung = { testen, pruefen, laeuft, FREI, get schritt() { return Z ? sid() : null } };
