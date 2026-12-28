/* Kurze Einführung für neue Accounts (Josef 25.12.2026, Notiz 11: die lange schreckt ab).
   Am Anfang nur drei Seiten: App aufs Handy, Bild und Farbe, Benachrichtigungen (Google ist da schon verbunden, konto.js).
   Alles andere kommt als kurzer Tipp, wenn man eine Stelle zum ersten Mal sieht: tipps.js.
   Fortschritt im Account (Konto.store 'einfuehrung') und auf dem Handy: Z.weg = erledigte Seiten, Neu laden = weiter an derselben Stelle.
   Fertiger Account auf einem neuen Handy: nur App und Benachrichtigungen, je Handy einmal.
   testen(): Ansehen in der Testversion, ändert keine echten Einstellungen. */
import * as M from './mein.js';
import { ios, schritte as homeSchritte } from './homeschritte.js';
import * as Tipps from './tipps.js';
import * as P from './profilbild/frei.js';

const ls = {
  get: k => { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } },
  set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } }
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const konto = () => (window.Konto && Konto.user) || null;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

/* ---------- Zustand ---------- */
let Z = null;   // { art:'neu'|'zweit'|'test', weg:[erledigte Seiten], profil, fertig }
const key = () => 'einf:' + (konto() || {}).uid;
function sichern() {
  if (!Z || Z.art !== 'neu') return;
  const { weg, profil, fertig } = Z, d = { weg, profil: profil || null, fertig: !!fertig, t: Date.now() };
  ls.set(key(), d); if (window.Konto) Konto.store.set('einfuehrung', d).catch(() => { });
}
const seiten = () => ['home', 'bild', 'push'].filter(s => !(s === 'home' && Z.art !== 'test' && standalone()) && !(s === 'bild' && Z.art === 'zweit'));
const jetzt = () => seiten().find(s => !Z.weg.includes(s)) || null;

/* ---------- Oberfläche ---------- */
const F = 'Atkinson Hyperlegible Next,system-ui,sans-serif';
const CSS = `
#einf{position:fixed;inset:0;z-index:300;font:17px/1.35 ${F};touch-action:manipulation}
#einf .eb{position:absolute;inset:0;display:flex;flex-direction:column;overflow:auto;background:var(--bg,#eef3fb);color:var(--ink,#0e1a2e);
 padding:44px 14px calc(14px + env(safe-area-inset-bottom))}
#einf .eb>*{flex:none;width:100%;max-width:480px;margin-left:auto;margin-right:auto;animation:einfRein .35s ease-out both}
#einf .eb.still>*{animation:none}
@keyframes einfRein{from{opacity:0;transform:translateY(14px)}}
#einf .unten{margin-top:auto;padding-top:14px}
#einf .dots{position:absolute;top:16px;left:0;right:0;display:flex;justify-content:center;gap:6px;pointer-events:none}
#einf .dots i{width:9px;height:9px;border-radius:5px;background:#9aa7ba}#einf .dots i.an{background:#e0a100;width:22px}
#einf .x{position:absolute;top:2px;right:4px;min-height:44px;padding:0 14px;border:0;border-radius:22px;background:#d0342c;color:#fff;font:600 14px ${F}}
#einf h2{margin:0 0 10px;font-size:26px;line-height:1.15}
#einf .gross,#einf .spaeter{display:flex;align-items:center;justify-content:center;width:100%;border:0;cursor:pointer}
#einf .gross{min-height:58px;border-radius:29px;background:#2fb35a;color:#fff;font:700 21px ${F}}
#einf .spaeter{min-height:50px;margin-top:10px;border-radius:25px;background:none;color:inherit;box-shadow:inset 0 0 0 2px var(--muted,#4f6283);font:600 18px ${F}}
#einf .vor{display:flex;align-items:center;gap:12px;margin-bottom:12px;font-size:22px;font-weight:700}
#einf .vor .av{width:64px;height:64px;font-size:34px}
#einf .farben{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
#einf .farben button{width:44px;height:44px;border-radius:22px;border:3px solid transparent;cursor:pointer}
#einf .farben button[aria-pressed=true]{border-color:var(--ink,#0e1a2e);box-shadow:inset 0 0 0 3px var(--bg,#fff)}
#einf .emojis{display:grid;grid-template-columns:repeat(5,1fr);gap:4px}
#einf .emojis button{height:44px;padding:0;border-radius:10px;border:2px solid transparent;background:light-dark(#fff,#111d31);font-size:24px;cursor:pointer}
#einf .emojis button[aria-pressed=true]{border-color:#ffb400}
#einf .glocke{font-size:90px;line-height:1;text-align:center;margin-top:auto}
#einf .glocke+h2{text-align:center;margin-top:16px}
#einf .seg{display:flex;gap:6px;margin-bottom:8px}#einf .homes{margin-bottom:0}
#einf .seg button{flex:1;min-height:46px;border:0;border-radius:12px;background:#ffffff26;color:inherit;font:600 17px ${F};cursor:pointer}
#einf .eb.blau{background:#17599f;color:#fff}#einf .blau .homes{background:#ffffff1a;border-radius:18px;padding:8px 14px;box-sizing:border-box}
#einf .blau .seg button[aria-pressed=true],#einf .blau .gross{background:#fff;color:#17599f}
#einf .blau .spaeter{box-shadow:inset 0 0 0 2px #ffffffb0}#einf .blau~.dots i{background:#ffffff70}#einf .blau~.dots i.an{background:#ffd54a}
#einf .konf{position:absolute;width:9px;height:14px;border-radius:2px;pointer-events:none;animation:einfKonf 1s ease-out forwards}
@keyframes einfKonf{to{transform:translate(var(--dx),var(--dy)) rotate(540deg);opacity:0}}`;

let el = null, warte = false, zuletzt = null;
function seite(html, blau) {
  if (!document.getElementById('einf-css')) { const s = document.createElement('style'); s.id = 'einf-css'; s.textContent = CSS; document.head.appendChild(s) }
  if (!el) {
    el = document.createElement('div'); el.id = 'einf'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Einführung');
    el.addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (b) tippe(b) }); document.body.appendChild(el);
  }
  const s = jetzt(), L = seiten(), still = zuletzt === s; zuletzt = s;
  el.innerHTML = `<div class="eb${blau ? ' blau' : ''}${still ? ' still' : ''}">${html}</div>
    <div class="dots" aria-hidden="true">${L.length > 1 ? L.map(x => `<i class="${x === s ? 'an' : ''}"></i>`).join('') : ''}</div>
    ${Z.art === 'test' ? '<button class="x" data-e="ende">✕ Test</button>' : ''}`;
}
const unten = (haupt, spaeter) => `<div class="unten">${haupt}${spaeter ? '<button class="spaeter" data-e="weiter">Später</button>' : ''}</div>`;
function zeige() {
  if (!Z) return;
  const s = jetzt(); if (!s) return beenden(true);
  if (s === 'home') return zeigeHome();
  if (s === 'push') return zeigePush();
  const p = Z.profil || M.profil(), k = konto() || {}, name = k.display || k.name || 'Du';
  seite(`<h2>Such dir ein Bild aus.</h2><div class="vor">${M.bild(p, name, true)}<span>${esc(name)}</span></div>
    <div class="farben">${M.FARBEN.map(f => `<button data-e="f" data-v="${f}" style="background:${f}" aria-label="Farbe" aria-pressed="${f === p.f}"></button>`).join('')}</div>
    <div class="emojis">${M.EMOJIS.map(e => `<button data-e="e" data-v="${e}" aria-pressed="${e === p.e}">${e}</button>`).join('')}${P.alleFreien().map(e => `<button data-e="e" data-v="${e}" aria-pressed="${e === p.e}" aria-label="${P.bildVon(e)[0]}">${P.fuellend(P.bildVon(e))}</button>`).join('')}</div>
    ${P.alleFreien().length ? '' : `<p>${P.LEER}</p>`}
    ${unten('<button class="gross" data-e="bild">Weiter</button>')}`);
}
function zeigeHome() {
  const a = Z.home || (ios() ? 'iphone' : 'android'), direkt = a === 'android' && window.Konto && Konto.installierbar && Konto.installierbar();
  const wahl = (v, t) => `<button data-e="home-art" data-v="${v}" aria-pressed="${a === v}">${t}</button>`;
  seite(`<h2>Hol dir die Spiele aufs Handy.</h2><div class="seg">${wahl('iphone', 'iPhone')}${wahl('android', 'Android')}</div>${homeSchritte(a)}
    ${unten(direkt ? '<button class="gross" data-e="install">Jetzt installieren</button>' : '<button class="gross" data-e="ok">Erledigt</button>', true)}`, true);
}
async function zeigePush() {
  if (Z.art !== 'test') {   // geht hier nicht (iPhone im Browser) oder ist schon an: Seite auslassen
    let zeigen = false; try { const P = await import('./push.js'); zeigen = await P.geht() && !P.istAn() } catch (e) { }
    if (!Z) return; if (!zeigen) return weiter();
  }
  seite(`<div class="glocke" aria-hidden="true">🔔</div><h2>Bescheid bekommen, wenn dich jemand einlädt?</h2>${unten('<button class="gross" data-e="push">Einschalten</button>', true)}`);
}
function weiter() { const s = jetzt(); if (s) Z.weg.push(s); sichern(); zeige() }
function geschafft(b) {
  const r = b.getBoundingClientRect(); warte = true; konfetti(r.left + r.width / 2, r.top, 16);
  setTimeout(() => { warte = false; if (Z) weiter() }, 600);
}
function konfetti(x, y, n) {
  const farben = ['#ffd54a', '#2fb35a', '#e5383b', '#1e88e5', '#ff7f2a'];
  for (let i = 0; i < n; i++) {
    const k = document.createElement('i'); k.className = 'konf';
    k.style.cssText = `left:${x}px;top:${y}px;background:${farben[i % 5]};--dx:${Math.random() * 220 - 110}px;--dy:${Math.random() * -200}px`;
    el.appendChild(k); setTimeout(() => k.remove(), 1100);
  }
}
async function tippe(b) {
  if (warte || !Z) return;
  const e = b.dataset.e, test = Z.art === 'test';
  if (e === 'ende') return beenden(false);
  if (e === 'weiter') return weiter();
  if (e === 'ok') return geschafft(b);
  if (e === 'home-art') { Z.home = b.dataset.v; return zeigeHome() }
  if (e === 'install') { if (test || await Konto.installieren()) return geschafft(b); return zeigeHome() }
  if (e === 'f' || e === 'e') { Z.profil = { ...(Z.profil || M.profil()), [e]: b.dataset.v }; sichern(); return zeige() }
  if (e === 'bild') {
    if (!test && Z.profil) { ls.set('profil', Z.profil); if (window.Tisch && Tisch.profil) Tisch.profil(); document.dispatchEvent(new Event('einst')) }
    return geschafft(b);
  }
  if (e === 'push') { if (!test) { warte = true; try { await (await import('./push.js')).an() } catch (x) { } warte = false } return geschafft(b) }
}

/* ---------- Start / Ende ---------- */
function beenden(fertig) {
  const { art } = Z;
  if (fertig) { Z.fertig = true; sichern() }
  if (art === 'neu') ls.set('einf-geraet:' + konto().uid, 1);
  Z = null; zuletzt = null; if (el) { el.remove(); el = null }
  if (art === 'neu' || (art === 'test' && window.Testversion)) Tipps.an();
}
export function testen(art) { if (!konto()) return; Z = { art: 'test', weg: art === 'zweit' ? ['bild'] : [] }; zeige() }
/* Beim Öffnen der Startseite: angefangene Einführung fortsetzen oder starten */
let laeuft = false;
export async function pruefen() {
  if (!konto() || Z || laeuft) return;
  if (document.querySelector('#konto:not([hidden])')) { clearTimeout(pruefen.t); pruefen.t = setTimeout(pruefen, 500); return }   // erst nach dem Anmelden
  if (navigator.webdriver && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !localStorage.getItem('einf-an')) return;   // automatische Tests: nur mit einf-an
  laeuft = true;
  try {
    const uid = konto().uid; let e = ls.get(key());
    if (!e && window.Konto) e = await Konto.store.get('einfuehrung').catch(() => null);
    if (Z || !konto() || konto().uid !== uid) return;
    if (e && !e.fertig && !e.weg) e = alt(e);
    const neu = !e && ls.get('einf-neu:' + uid);
    if (neu || (e && !e.fertig)) { Z = { art: 'neu', weg: (e && e.weg) || [], profil: e && e.profil }; sichern(); return zeige() }
    if (!(e && e.ohne)) return await geraet(uid);
  } finally { laeuft = false }
}
/* Angefangen, als die Einführung noch lang war (bis Version 165): aus der Einrichtung von vorne, aus dem Rundgang fertig */
function alt(e) {
  if (e.art !== 'zweit' && (e.i || 0) < 3) return { weg: [], profil: e.sb && e.sb.profil };
  const d = { fertig: true, weg: [], t: Date.now() }; ls.set(key(), d); Konto.store.set('einfuehrung', d).catch(() => { });
  return d;
}
/* Schon eingerichtet: auf diesem Handy einmal App und Benachrichtigungen anbieten */
async function geraet(uid) {
  const gk = 'einf-geraet:' + uid; if (ls.get(gk)) return; ls.set(gk, 1);
  Z = { art: 'zweit', weg: [] }; await zeige();
}
window.Einfuehrung = { testen, pruefen, get schritt() { return Z ? jetzt() : null } };
