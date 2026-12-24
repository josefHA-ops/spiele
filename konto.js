/* Accounts der Spiele-App (Firebase): Anmelden mit Name+Passwort oder Google,
   Einladungslinks, erstes Anmelden (Anzeigename, danach „Mit Google verbinden“), "Account erstellen" für Josef,
   Plan Spiele-Optimierung H: neue Name-Accounts haben kein eigenes Passwort (bleiben beim Startcode, Flag ohnePw);
   sobald Google verbunden ist, wird Name + Code für sie abgeschaltet. Nur Admins wählen ein eigenes Passwort.
   Account-Speicher (Konto.store). Läuft auf der Startseite (index.html).
   Spielseiten prüfen nur den gemerkten Account (auth.js), damit sie offline sofort starten. */
import { F, CFG, EMU, auth, db, R, mailKey } from './fb.js';

const DOMAIN = 'spiele.invalid';            // interne Login-Adresse: name@spiele.invalid (es werden nie Mails verschickt)
const START = '1234';                        // nur noch im Test-Modus; sonst bekommt jeder Account einen Zufallscode (startCode)
const PW = p => 'Sp-' + p;                   // Firebase verlangt mind. 6 Zeichen – intern wird immer "Sp-" davorgesetzt
const DAYS = 7;                              // Einladungslink gilt 7 Tage

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export function nameKey(n) {
  return String(n).trim().toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '');
}
const mailOf = n => nameKey(n) + '@' + DOMAIN;

const userDoc = uid => F.doc(db, 'users', uid);

/* ---------- Fehlermeldungen in einfachen Worten ---------- */
function say(e) {
  const c = (e && e.code) || '';
  if (/invalid-credential|wrong-password|user-not-found|invalid-email|invalid-login/.test(c)) return 'Name oder Passwort stimmt nicht. Hast du dich schon mit Google verbunden? Dann tippe oben auf „Mit Google anmelden“.';
  if (/user-disabled/.test(c)) return 'Dein Account ist gesperrt. Bitte frag Josef.';
  if (/network|unavailable|deadline/.test(c)) return 'Keine Internetverbindung. Bitte WLAN oder mobile Daten einschalten und nochmal tippen.';
  if (/too-many-requests/.test(c)) return 'Zu viele Versuche. Bitte ein paar Minuten warten.';
  if (/popup-blocked/.test(c)) return 'Das Google-Fenster wurde blockiert. Bitte nochmal tippen.';
  if (/popup-closed|cancelled-popup/.test(c)) return '';
  if (/email-already-in-use/.test(c)) return 'Diesen Namen gibt es schon. Bitte den Namen etwas anders schreiben (z. B. mit Nachnamen).';
  if (/credential-already-in-use|provider-already-linked/.test(c)) return 'Dieses Google-Konto ist schon mit einem anderen Spiele-Account verbunden. Bitte frag Josef.';
  if (/requires-recent-login/.test(c)) return 'Bitte melde dich einmal ab und wieder an und versuch es dann nochmal.';
  if (/permission-denied/.test(c)) return 'Das ist nicht erlaubt.';
  console.warn(e);
  return 'Etwas hat nicht geklappt. Bitte nochmal versuchen.';
}

/* ---------- Oberfläche ---------- */
const CSS = `
#konto{position:fixed;inset:0;z-index:60;background:#17599f;color:#fff;overflow:auto;padding:22px 16px 40px;font:18px/1.45 Fredoka,system-ui,sans-serif}
#konto[hidden]{display:none}
#konto .in{max-width:440px;margin:auto}
#konto h1{margin:0 0 6px;font-size:40px;line-height:1.05}
#konto h2{margin:0 0 8px;font-size:24px}
#konto p{margin:0 0 12px}
#konto .box{background:#ffffff1a;border-radius:18px;padding:16px;margin:0 0 16px}
#konto label{display:block;margin:0 0 4px;font-weight:600}
#konto input:not([type=checkbox]){display:block;width:100%;min-height:52px;font-size:20px;padding:0 12px;border:0;border-radius:12px;margin:4px 0 14px;color:#10233a;background:#fff}
#konto .chk{display:flex;gap:10px;align-items:center;font-weight:500;margin:-4px 0 14px}
#konto .chk input{width:24px;height:24px}
#konto button,#konto .btn{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:56px;padding:0 18px;border-radius:28px;border:0;background:#fff;color:#17599f;font:600 20px Fredoka,system-ui,sans-serif;cursor:pointer;text-decoration:none;margin:0 0 10px}
#konto button.alt{background:transparent;color:#fff;box-shadow:inset 0 0 0 2px #ffffffb0}
#konto button:disabled{opacity:.6}
#konto .err{font-weight:600;color:#ffd54a;min-height:1.2em;margin:4px 0 8px}
#konto .or{text-align:center;opacity:.8;margin:6px 0 10px}
#konto .link{word-break:break-all;background:#fff;color:#10233a;border-radius:12px;padding:12px;font-size:16px;margin:0 0 12px;user-select:all}
#konto .help{display:grid;grid-template-columns:56px 1fr;gap:10px 12px;align-items:center;margin:0 0 12px}
#konto .help svg{width:56px;height:56px;background:#fff;border-radius:14px;padding:8px}
#konto small{opacity:.85;font-size:15px}
#konto .gast summary{cursor:pointer;font-weight:600;min-height:48px;display:flex;align-items:center}
#konto .gast input[data-code]{text-transform:uppercase;letter-spacing:.2em;font-size:26px;text-align:center}
`;
let ov = null;
function show(html) {
  if (!ov) {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    ov = document.createElement('div'); ov.id = 'konto'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    document.body.appendChild(ov);
  }
  ov.innerHTML = `<div class="in">${html}</div>`; ov.hidden = false; ov.scrollTop = 0;
  const f = ov.querySelector('input:not([type=checkbox]):not([value]),input[data-focus]'); if (f && !matchMedia('(pointer:coarse)').matches) f.focus();
}
function hide() { if (ov) ov.hidden = true; document.documentElement.classList.remove('guest'); fire() }
const fire = () => document.dispatchEvent(new Event('konto'));   // Startseite (start.js) neu aufbauen
function err(msg) { const e = ov && ov.querySelector('.err'); if (e) e.textContent = msg || '' }
function busy(btn, on, txt) { if (!btn) return; if (on) { btn.dataset.t = btn.textContent; btn.textContent = txt || 'Einen Moment …'; btn.disabled = true } else { btn.textContent = btn.dataset.t || btn.textContent; btn.disabled = false } }
const pwField = (lab = 'Passwort', ac = 'current-password') => `<label>${lab}<input type="password" data-pw autocomplete="${ac}"></label>
  <label class="chk"><input type="checkbox" data-show> Passwort anzeigen</label>`;
document.addEventListener('change', e => { if (e.target.matches('#konto [data-show]')) ov.querySelectorAll('[data-pw]').forEach(i => i.type = e.target.checked ? 'text' : 'password') });
const G = `<svg width="24" height="24" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>`;

/* ---------- gemerkter Account (für alle Seiten, siehe auth.js) ---------- */
let me = null;   // {uid,name,display,admin,kind}
function remember(uid, d) {
  me = { uid, name: d.fullName || d.email || '', display: d.display || '', admin: d.admin === true, kind: d.kind || 'name', ohnePw: d.ohnePw === true };
  window.Auth && Auth.set(me);
  bar();
  // Name für Online-Liste und Tisch (Realtime Database); klappt nur, wenn der Account dort eingetragen ist
  const u = auth.currentUser;
  /* Ticket 9 (Josef 20.12.): g = mit Google angemeldet (oder Admin) – erst dann sehen andere den Account (Online, Einladen, Chat, Ranglisten) */
  if (u && u.uid === uid) F.update(R('members/' + uid), { name: (me.display || me.name.split(' ')[0] || 'Spieler').slice(0, 20), ...(u.providerData.some(p => p.providerId === 'google.com') || me.admin ? { g: true } : {}) }).catch(() => { });
  fire();
}
function forget() { me = null; window.Auth && Auth.clear(); bar(); fire() }

/* ---------- Startbildschirm: Anmelden ---------- */
function loginScreen(msg = '', name = '') {
  document.documentElement.classList.add('guest');
  const tl = sessionStorage.getItem('tisch-link') || '';
  show(`<h1>Spiele</h1><p>Schön, dass du da bist!</p>
  <div class="box"><h2>Anmelden ${I.knopf('Einen Account bekommst du nur von Josef.')}</h2>
    <button data-google>${G} Mit Google anmelden</button>
    <p class="or">oder mit Name und Passwort</p>
    <form data-login>
      <label>Name<input data-name autocomplete="username" autocapitalize="words" value="${esc(name)}"></label>
      ${pwField()}
      <p class="err" role="alert">${esc(msg)}</p>
      <button>Anmelden</button>
    </form>
  </div>
  <details class="box gast"${tl ? ' open' : ''}><summary>Als Gast mitspielen (mit Code)</summary>
    ${tl ? '<p>Du wurdest an einen Tisch eingeladen.</p>' : ''}
    <form data-gast>
      <label>Code vom Gastgeber<input data-code maxlength="4" autocomplete="off" autocapitalize="characters" value="${esc(tl)}"></label>
      <label>Dein Name<input data-gname maxlength="14" autocomplete="off"${tl ? ' data-focus' : ''} value="${esc(localStorage.getItem('net-name') ? JSON.parse(localStorage.getItem('net-name')) : '')}"></label>
      <p class="gerr err" role="alert"></p>
      <button>Mitspielen</button>
    </form>
  </details>`);
  ov.querySelector('[data-google]').onclick = () => googleLogin();
  ov.querySelector('[data-login]').onsubmit = async e => {
    e.preventDefault();
    const name = ov.querySelector('[data-name]').value.trim(), pw = ov.querySelector('[data-pw]').value, b = e.target.querySelector('button');
    if (!name) return err('Bitte deinen Namen eingeben.');
    if (!pw) return err('Bitte dein Passwort eingeben.');
    if (!nameKey(name)) return err('Name oder Passwort stimmt nicht.');
    busy(b, true, 'Anmelden …');
    try { const c = await F.signInWithEmailAndPassword(auth, mailOf(name), PW(pw)); await afterSignIn(c.user) }
    catch (x) { busy(b, false); err(say(x)) }
  };
  ov.querySelector('[data-gast]').onsubmit = async e => {
    e.preventDefault();
    const code = ov.querySelector('[data-code]').value.trim().toUpperCase(), nm = ov.querySelector('[data-gname]').value.trim().slice(0, 14);
    const ge = ov.querySelector('.gerr');
    if (code.length !== 4) return ge.textContent = 'Bitte den 4-stelligen Code eingeben.';
    if (!nm) return ge.textContent = 'Bitte deinen Namen eingeben.';
    ge.textContent = 'Suche Tisch …';
    const t = window.Tisch ? await Tisch.joinGuest(code, nm) : 'fehlt';
    if (t === '') { sessionStorage.removeItem('tisch-link'); ov.hidden = true; document.documentElement.classList.remove('guest'); fire(); return }
    ge.textContent = t === 'fehlt' ? 'Kein Tisch mit diesem Code gefunden.' : t;
  };
}

async function googleLogin(invite) {
  const b = ov && ov.querySelector('[data-google]'); busy(b, true, 'Google …');
  try {
    const p = new F.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    const c = await F.signInWithPopup(auth, p);
    await afterSignIn(c.user, invite);
  } catch (x) { busy(b, false); err(say(x)) }
}

/* Nach jedem Anmelden: Account-Daten holen und prüfen */
async function afterSignIn(user, invite) {
  let snap;
  try { snap = await F.getDoc(userDoc(user.uid)) }
  catch (x) {
    if (/permission/.test(x.code || '')) snap = null;   // kein Account-Dokument lesbar
    else throw x;
  }
  let d = snap && snap.exists() ? snap.data() : null;
  const google = user.providerData.some(p => p.providerId === 'google.com');
  if (!d && google) {
    const mail = (user.email || '').toLowerCase();
    let ok = false;
    try { ok = (await F.getDoc(F.doc(db, 'allow', mail))).exists() } catch (x) { if (!/permission/.test(x.code || '')) throw x }
    if (!ok) {
      try { await F.deleteUser(user) } catch (x) { await F.signOut(auth) }
      forget();
      const want = invite && invite.email;
      return loginScreen(want ? `Du hast „${mail}“ gewählt. Freigeschaltet ist aber „${want}“. Bitte nochmal tippen und das richtige Google-Konto wählen.`
        : `Die Google-Adresse „${mail}“ ist nicht freigeschaltet. Hast du schon einen Account? Dann melde dich mit Name und Passwort an und tippe oben auf „Mit Google verbinden“. Sonst frag Josef.`);
    }
    d = { kind: 'google', email: mail, display: '', mustSetup: true, status: 'active', admin: false };
    await F.setDoc(userDoc(user.uid), { ...d, created: F.serverTimestamp() });
  }
  if (!d) { await F.signOut(auth); forget(); return loginScreen('Diesen Account gibt es nicht (mehr). Bitte frag Josef.') }
  if (d.status !== 'active') { await F.signOut(auth); forget(); return loginScreen('Dein Account ist gesperrt. Bitte frag Josef.') }
  if (d.mustSetup) return setupScreen(user, d, invite);
  if (invite && !frageGoogle(user, d)) await useInvite(invite);   // Name-Account ohne Google: Link bleibt bis zum Verbinden gültig (7 Tage)
  remember(user.uid, d);
  if (frageGoogle(user, d)) return googleFrage(false);
  done();
}
/* Name-Account ohne eigenes Passwort und noch ohne Google: bei jedem Anmelden wieder fragen */
const hatGoogle = u => !!u && u.providerData.some(p => p.providerId === 'google.com');
const frageGoogle = (u, d) => d.ohnePw === true && d.admin !== true && !hatGoogle(u);

/* ---------- Erstes Anmelden: Anzeigename (nur Admins zusätzlich eigenes Passwort), danach Google-Frage ---------- */
let ohneEinf = false;   // Josef hat beim Anlegen „Einführung“ ausgeschaltet
function setupScreen(user, d, invite) {
  ohneEinf = d.einf === false || !!(invite && invite.einf === false);
  document.documentElement.classList.add('guest');
  const isName = d.kind !== 'google', eigenesPw = isName && d.admin === true;
  const first = (d.display || (d.fullName || '').split(/\s+/)[0] || '').slice(0, 14);
  const hallo = invite ? `Hallo <b>${esc(d.fullName || d.email)}</b>! Josef hat dich zu den Spielen eingeladen.` : isName ? `Hallo <b>${esc(d.fullName)}</b>!` : `Angemeldet mit <b>${esc(d.email)}</b>.`;
  show(`<h1>${invite ? 'Willkommen!' : 'Fast fertig!'}</h1>
  <form class="box" data-setup>
    <p>${hallo} ${eigenesPw ? 'Noch zwei Sachen:' : 'Noch eine Sache:'}</p>
    <label>${eigenesPw ? '1. ' : ''}Wie sollen dich die anderen nennen?<input data-disp maxlength="14" value="${esc(first)}" data-focus></label>
    ${eigenesPw ? pwField('2. Dein eigenes Passwort (mindestens 4 Zeichen)', 'new-password') : ''}
    <p class="err" role="alert"></p>
    <button>Weiter</button>
  </form>
  <button class="alt" data-cancel>Abbrechen</button>`);
  ov.querySelector('[data-cancel]').onclick = async () => { history.replaceState(null, '', location.pathname); await F.signOut(auth); forget(); loginScreen() };
  ov.querySelector('[data-setup]').onsubmit = async e => {
    e.preventDefault();
    const disp = ov.querySelector('[data-disp]').value.trim().slice(0, 14), b = e.target.querySelector('button');
    if (!disp) return err('Bitte einen Namen eingeben, z. B. deinen Vornamen.');
    let pw = '';
    if (eigenesPw) {
      pw = ov.querySelector('[data-pw]').value;
      if (pw.length < 4) return err('Das Passwort braucht mindestens 4 Zeichen.');
      if (pw === START) return err('Bitte ein anderes Passwort als 1234 wählen.');
    }
    busy(b, true, 'Speichern …');
    try {
      if (eigenesPw) await F.updatePassword(user, PW(pw));
      const neu = { display: disp, mustSetup: false, updated: F.serverTimestamp() };
      if (isName && !eigenesPw) neu.ohnePw = true;
      await F.updateDoc(userDoc(user.uid), neu);
      const d2 = { ...d, ...neu };
      if (invite && !frageGoogle(user, d2)) await useInvite(invite);
      remember(user.uid, d2);
      if (frageGoogle(user, d2)) return googleFrage(true);
      done(true, eigenesPw ? d.fullName : '');
    } catch (x) { busy(b, false); err(say(x)) }
  };
}

/* ---------- Großer Bildschirm „Mit Google verbinden“ (Plan H) ---------- */
function googleFrage(first) {
  document.documentElement.classList.add('guest');
  show(`<h1>Mit Google verbinden</h1>
  <div class="box"><p>Verbinde jetzt dein Google-Konto. Dann meldest du dich immer mit <b>einem Tipp</b> an – ganz ohne Passwort.</p>
    <button data-google>${G} Mit Google verbinden</button>
    <p class="err" role="alert"></p></div>
  <p style="text-align:center"><a href="#" data-later style="color:#fff;opacity:.85;font-size:16px">Später (ich habe kein Google-Konto)</a></p>`);
  ov.querySelector('[data-later]').onclick = e => { e.preventDefault(); done(first, '') };
  ov.querySelector('[data-google]').onclick = e => verbinden(e.currentTarget, first);
}
async function verbinden(b, first) {
  busy(b, true, 'Google …');
  try {
    const p = new F.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    const c = await F.linkWithPopup(auth.currentUser, p);
    const mail = (c.user.providerData.find(x => x.providerId === 'google.com') || {}).email || '';
    let ohne = false;
    try { const s = await F.getDoc(userDoc(c.user.uid)), d = s.exists() ? s.data() : {}; ohne = d.ohnePw === true && d.admin !== true } catch (x) { }
    if (ohne) {   // ab jetzt nur noch Google: Anmelden mit Name + Code abschalten
      try { await F.unlink(c.user, 'password') } catch (x) { if (!/no-such-provider/.test(x.code || '')) console.warn('unlink', x) }
    }
    F.update(R('members/' + c.user.uid), { g: true }).catch(() => { });   // Ticket 9: ab jetzt für alle sichtbar
    bar();
    if (first) return done(true, '', mail);
    show(`<h1>Verbunden!</h1><div class="box"><p>Ab jetzt meldest du dich mit „Mit Google anmelden“ an${mail ? ` und wählst <b>${esc(mail)}</b>` : ''}.${ohne ? ' Name und Code gehen ab jetzt nicht mehr.' : ''}</p></div><button data-close>Fertig</button>`);
    ov.querySelector('[data-close]').onclick = hide;
  } catch (x) { busy(b, false); err(say(x)) }
}

/* ---------- Geschafft + Hilfe "Zum Startbildschirm" ---------- */
let installEv = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e });
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
function done(first, loginName, gmail) {
  history.replaceState(null, '', location.pathname);
  if (first && me && ohneEinf) {   // ohne Einführung: gilt als erledigt, auch auf anderen Handys nichts anbieten
    try { localStorage.setItem('einf:' + me.uid, JSON.stringify({ fertig: true, ohne: true, i: 0 })); localStorage.setItem('einf-geraet:' + me.uid, '1') } catch (e) { }
    store.set('einfuehrung', { fertig: true, ohne: true, i: 0, t: Date.now() }).catch(() => { });
  } else if (first && me) try { localStorage.setItem('einf-neu:' + me.uid, '1') } catch (e) { }   // Plan X: frisch eingerichteter Account → Einführung
  if (!first) { hide(); return }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const share = `<svg viewBox="0 0 24 24" fill="none" stroke="#1a73e8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 11v9h14v-9"/></svg>`;
  const plus = `<svg viewBox="0 0 24 24" fill="none" stroke="#10233a" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>`;
  const dots = `<svg viewBox="0 0 24 24" fill="#10233a"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>`;
  const home = `<svg viewBox="0 0 24 24" fill="none" stroke="#10233a" stroke-width="2" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M10 18h4"/><rect x="9" y="6" width="6" height="6" rx="1.5" fill="#17599f" stroke="none"/></svg>`;
  show(`<h1>Geschafft!</h1>
  <div class="box"><p>Du bist angemeldet und bleibst es auch – du musst das nicht jedes Mal machen.</p>
  ${gmail ? `<p>Dein Google-Konto <b>${esc(gmail)}</b> ist verbunden. Musst du dich doch mal anmelden: „Mit Google anmelden“ tippen.</p>` : ''}
  ${loginName ? `<p><small>Falls du doch mal gefragt wirst: Dein Name zum Anmelden ist <b>${esc(loginName)}</b>, dazu dein eben gewähltes Passwort.</small></p>` : ''}</div>
  ${standalone() ? '' : `<div class="box"><h2>Tipp: Als App aufs Handy</h2>
    ${installEv ? `<button data-install>Jetzt als App aufs Handy holen</button>` : ''}
    ${ios ? `<div class="help">${share}<p>Unten in Safari auf das Teilen-Zeichen tippen.</p>${plus}<p>Dann „Zum Home-Bildschirm“ wählen und „Hinzufügen“ tippen.</p>${home}<p>Fertig: Die Spiele sind jetzt ein Symbol auf deinem Handy.</p></div>`
      : `<div class="help">${dots}<p>Oben rechts im Browser auf die drei Punkte tippen.</p>${plus}<p>Dann „Zum Startbildschirm hinzufügen“ oder „App installieren“ wählen.</p>${home}<p>Fertig: Die Spiele sind jetzt ein Symbol auf deinem Handy.</p></div>`}
  </div>`}
  ${loginName ? `<div class="box"><h2>Auch mit Google anmelden?</h2><p>Wenn du willst, verbinde jetzt dein Google-Konto. Dann kannst du dich später auch mit einem Tipp anmelden.</p><button class="alt" data-link>${G} Mit Google verbinden</button></div>` : ''}
  <button data-go>Los geht's</button>`);
  ov.querySelector('[data-go]').onclick = hide;
  const lk = ov.querySelector('[data-link]'); if (lk) lk.onclick = () => linkGoogle();
  const ib = ov.querySelector('[data-install]'); if (ib) ib.onclick = async () => { installEv.prompt(); installEv = null; ib.remove() };
}

/* ---------- Einladungslink öffnen ---------- */
async function useInvite(inv) {
  try { await F.updateDoc(F.doc(db, 'invites', inv.code), { used: true, usedAt: F.serverTimestamp() }) } catch (x) { console.warn('Einladung', x) }
}
async function inviteFlow(code) {
  document.documentElement.classList.add('guest');
  show(`<h1>Spiele</h1><div class="box"><p>Einladung wird geöffnet …</p></div>`);
  if (auth.currentUser) {   // auf diesem Handy ist schon jemand angemeldet
    const who = (me && (me.display || me.name)) || 'jemand';
    show(`<h1>Einladung</h1><div class="box"><p>Auf diesem Handy ist schon <b>${esc(who)}</b> angemeldet.</p><p>Die Einladung ist für jemand anderen. Wenn du weitermachst, wird ${esc(who)} hier abgemeldet.</p></div>
      <button data-yes>Weiter mit der Einladung</button><button class="alt" data-no>Abbrechen</button>`);
    return new Promise(res => {
      ov.querySelector('[data-no]').onclick = () => { history.replaceState(null, '', location.pathname); start().then(res) };
      ov.querySelector('[data-yes]').onclick = async () => { await F.signOut(auth); forget(); inviteFlow(code).then(res) };
    });
  }
  let inv;
  try { const s = await F.getDoc(F.doc(db, 'invites', code)); inv = s.exists() ? { code, ...s.data() } : null }
  catch (x) { if (/permission/.test(x.code || '')) inv = null; else return show(`<h1>Einladung</h1><div class="box"><p class="err">${esc(say(x))}</p></div><button data-retry>Nochmal versuchen</button>`), ov.querySelector('[data-retry]').onclick = () => inviteFlow(code) }
  if (!inv) {
    history.replaceState(null, '', location.pathname);
    return loginScreen('Dieser Einladungslink ist abgelaufen oder wurde schon benutzt. Bitte frag Josef nach einem neuen Link. Wenn du schon ein Passwort hast, melde dich hier an.');
  }
  if (inv.kind === 'google') {
    show(`<h1>Willkommen!</h1><div class="box"><p>Josef hat dich zu den Spielen eingeladen.</p>
      <p>Tippe auf den Knopf und wähle dein Google-Konto <b>${esc(inv.email)}</b>.</p>
      <button data-google>${G} Mit Google anmelden</button><p class="err" role="alert"></p></div>`);
    ov.querySelector('[data-google]').onclick = () => googleLogin(inv);
    return;
  }
  // Einladung mit Namen: der Startcode steckt in der Einladung, die Person muss ihn nie eintippen
  let c;
  try { c = await F.signInWithEmailAndPassword(auth, inv.email, PW(inv.pw || START)) }
  catch (x) {
    history.replaceState(null, '', location.pathname);
    if (/invalid-credential|wrong-password|user-not-found/.test(x.code || '')) return loginScreen('Du hast deinen Account schon eingerichtet. Melde dich hier an – mit Google, falls du es verbunden hast.', inv.fullName);
    return loginScreen(say(x), inv.fullName);
  }
  try { await afterSignIn(c.user, inv) }
  catch (x) { loginScreen(say(x), inv.fullName) }
}

/* ---------- Josef: Account erstellen ---------- */
function randCode() { const A = 'abcdefghjkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint8Array(14)); return Array.from(r, x => A[x % A.length]).join('') }
const startCode = () => EMU ? START : randCode().slice(0, 6);
function inviteUrl(code) { return location.origin + location.pathname.replace(/[^/]*$/, '') + '?einladung=' + code }
function createScreen(kind = 'name', einf = true) {   // einf = false: Josef erklärt selbst, keine Einführung
  show(`<h1>Account erstellen</h1>
  <div class="box">
    <p>Wie soll sich die Person anmelden?</p>
    <div style="display:flex;gap:8px">
      <button data-k="name" class="${kind === 'name' ? '' : 'alt'}">Mit Namen</button>
      <button data-k="google" class="${kind === 'google' ? '' : 'alt'}">Mit Google</button>
    </div>
    <form data-create>
      ${kind === 'name'
      ? `<label>Vollständiger Name ${I.knopf('Mit dem Link gibt die Person nur ihren Anzeigenamen ein und verbindet dann Google. Ohne Google meldet sie sich mit Name und Startcode an.')}<input data-full autocomplete="off" autocapitalize="words" data-focus></label>`
      : `<label>Gmail-Adresse ${I.knopf('Nur genau diese Google-Adresse kann sich dann anmelden.')}<input data-mail type="email" autocomplete="off" autocapitalize="none" data-focus></label>`}
      <label class="chk"><input type="checkbox" data-einf ${einf ? 'checked' : ''}> Einführung ${I.knopf('Aus, wenn du der Person die App selbst zeigst.')}</label>
      <div data-kreise></div>
      <p class="err" role="alert"></p>
      <button>Account erstellen</button>
    </form>
  </div>
  <button class="alt" data-close>Zurück</button>`);
  const kBox = ov.querySelector('[data-kreise]'), kreise = import('./kreise.js'); kreise.then(m => m.auswahl(kBox)).catch(() => { });
  const einteilen = async pfad => { const m = await kreise; await m.speichere(pfad, m.gewaehlt(kBox)) };
  ov.querySelectorAll('[data-k]').forEach(b => b.onclick = () => createScreen(b.dataset.k, ov.querySelector('[data-einf]').checked));
  ov.querySelector('[data-close]').onclick = hide;
  ov.querySelector('[data-create]').onsubmit = async e => {
    e.preventDefault();
    const b = e.target.querySelector('button'), code = randCode();
    const mitEinf = ov.querySelector('[data-einf]').checked;
    const base = { kind, ...(mitEinf ? {} : { einf: false }), used: false, by: me.uid, created: F.serverTimestamp(), expires: F.Timestamp.fromMillis(Date.now() + DAYS * 864e5) };
    if (kind === 'name') {
      const full = ov.querySelector('[data-full]').value.trim().replace(/\s+/g, ' ');
      if (!full) return err('Bitte den vollständigen Namen eingeben.');
      if (!nameKey(full)) return err('Bitte einen Namen mit Buchstaben eingeben.');
      busy(b, true, 'Erstelle …');
      const pw = startCode();
      try {
        // eigene, zweite Firebase-Instanz: so wird Josef beim Anlegen nicht abgemeldet
        const app2 = F.initializeApp(CFG, 'neu-' + Date.now());
        const a2 = F.initializeAuth(app2, { persistence: F.inMemoryPersistence });
        if (EMU) F.connectAuthEmulator(a2, 'http://localhost:9099', { disableWarnings: true });
        let uid;
        try { uid = (await F.createUserWithEmailAndPassword(a2, mailOf(full), PW(pw))).user.uid; await F.signOut(a2) }
        finally { F.deleteApp(app2).catch(() => { }) }
        await F.setDoc(userDoc(uid), { kind: 'name', fullName: full, nameKey: nameKey(full), display: '', mustSetup: true, status: 'active', admin: false, ...(mitEinf ? {} : { einf: false }), created: F.serverTimestamp(), by: me.uid });
        await F.setDoc(F.doc(db, 'invites', code), { ...base, uid, email: mailOf(full), fullName: full, pw });
        await F.set(R('members/' + uid), { name: full.split(' ')[0].slice(0, 20) }).catch(x => console.warn('members', x));
        const kOk = await einteilen('leute/' + uid).then(() => true, x => { console.warn('Kreise', x); return false });
        createdScreen(code, full, pw, kOk);
      } catch (x) { busy(b, false); err(say(x)) }
    } else {
      const mail = ov.querySelector('[data-mail]').value.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return err('Bitte eine richtige E-Mail-Adresse eingeben, z. B. name@gmail.com.');
      busy(b, true, 'Erstelle …');
      try {
        await F.setDoc(F.doc(db, 'allow', mail), { by: me.uid, created: F.serverTimestamp() });
        await F.set(R('allowMail/' + mailKey(mail)), true).catch(x => console.warn('allowMail', x));
        const kOk = await einteilen('wartet/' + mailKey(mail)).then(() => true, x => { console.warn('Kreise', x); return false });
        await F.setDoc(F.doc(db, 'invites', code), { ...base, email: mail });
        createdScreen(code, mail, '', kOk);
      } catch (x) { busy(b, false); err(say(x)) }
    }
  };
}
function createdScreen(code, who, pw, kOk = true) {
  const url = inviteUrl(code);
  show(`<h1>Account erstellt</h1>
  <div class="box"><p>Der Account für <b>${esc(who)}</b> ist fertig. Schick ihr/ihm jetzt diesen Link: ${I.knopf('Der Link gilt ' + DAYS + ' Tage, bis die Person mit Google verbunden ist.')}</p>
    ${kOk ? '' : '<p class="err">Die Kreise wurden nicht gespeichert. Bitte in Mein Bereich → Kreise nachholen.</p>'}
    <div class="link">${esc(url)}</div>
    ${pw ? `<p>Startcode (nur nötig ohne Google): <b>${esc(pw)}</b></p>` : ''}
    ${navigator.share ? '<button data-share>Link teilen (z. B. WhatsApp)</button>' : ''}
    <button class="alt" data-copy>Link kopieren</button>
  </div>
  <button class="alt" data-more>Noch einen Account erstellen</button>
  <button data-close>Fertig</button>`);
  const sh = ov.querySelector('[data-share]');
  if (sh) sh.onclick = () => navigator.share({ title: 'Spiele', text: 'Hallo! Hier ist deine Einladung zu unseren Spielen. Einfach antippen:', url }).catch(() => { });
  ov.querySelector('[data-copy]').onclick = async e => { try { await navigator.clipboard.writeText(url); e.target.textContent = 'Kopiert ✓' } catch (x) { e.target.textContent = 'Bitte den Link oben gedrückt halten und kopieren' } };
  ov.querySelector('[data-more]').onclick = () => createScreen();
  ov.querySelector('[data-close]').onclick = hide;
}

/* ---------- Kopf der Startseite: Knöpfe stehen jetzt in „Mein Bereich“ (mein.js, ☰). Hier nur noch Hintergrund-Arbeit ---------- */
function bar() {
  if (!me) return;
  if (localStorage.getItem('ticket-outbox')) import('./ticket.js').then(m => m.nachsenden()).catch(() => { });   // offline geschriebene Tickets nachsenden
}
const kannGoogle = () => { const u = auth.currentUser; return !!(me && u && u.uid === me.uid && !u.providerData.some(p => p.providerId === 'google.com')) };
/* Name-Account mit Google verbinden (Leiste oben). Accounts ohne eigenes Passwort: danach nur noch Google */
function linkGoogle() {
  const ohne = !!(me && me.ohnePw && !me.admin);
  show(`<h1>Mit Google verbinden</h1><div class="box">
    <p>${ohne ? 'Danach meldest du dich nur noch mit deinem Google-Konto an (ein Tipp, kein Passwort). Name und Code gehen dann nicht mehr.' : 'Danach kannst du dich auch mit deinem Google-Konto anmelden. Name und Passwort gehen weiterhin.'}</p>
    <button data-google>${G} Google-Konto wählen</button><p class="err" role="alert"></p></div>
    <button class="alt" data-close>Zurück</button>`);
  ov.querySelector('[data-close]').onclick = hide;
  ov.querySelector('[data-google]').onclick = e => verbinden(e.currentTarget, false);
}
async function logout() {
  try { if (window.Tisch && Tisch.code) await Tisch.leave() } catch (e) { }
  try { await (await import('./push.js')).abmelden() } catch (e) { }
  try { await F.signOut(auth) } catch (e) { } forget(); loginScreen()
}

/* ---------- Account-Speicher (Plan Abschnitt 9): Daten pro Account, auf jedem Gerät gleich ---------- */
const store = {
  async get(key) { await auth.authStateReady(); if (!auth.currentUser) return null; const s = await F.getDoc(F.doc(db, 'users', auth.currentUser.uid, 'daten', key)); return s.exists() ? s.data().v : null },
  async set(key, v) { await auth.authStateReady(); if (!auth.currentUser) throw new Error('nicht angemeldet'); await F.setDoc(F.doc(db, 'users', auth.currentUser.uid, 'daten', key), { v, t: F.serverTimestamp() }) }
};
window.Konto = { get user() { return me }, store, logout, nameKey, kannGoogle, linkGoogle: () => linkGoogle(), createScreen: () => createScreen(), ready: false };

/* ---------- Start ---------- */
async function start() {
  me = window.Auth && Auth.konto;
  bar();
  await auth.authStateReady();
  const q = new URLSearchParams(location.search);
  if (q.has('abmelden')) { history.replaceState(null, '', location.pathname); return logout() }
  if (q.get('einladung')) return inviteFlow(q.get('einladung').trim());
  if (q.get('tisch')) { sessionStorage.setItem('tisch-link', q.get('tisch').trim().toUpperCase().slice(0, 4)); history.replaceState(null, '', location.pathname) }
  let u = auth.currentUser;
  if (u && u.isAnonymous) {   // Gast ohne Account (nur für einen Tisch angemeldet)
    if (localStorage.getItem('tisch') && !sessionStorage.getItem('tisch-link')) { document.documentElement.classList.remove('guest'); hide(); return }
    try { await F.signOut(auth) } catch (e) { } u = null;
  }
  if (!u) { const was = me; forget(); return loginScreen(was ? 'Du bist abgemeldet worden. Bitte melde dich neu an. Klappt das nicht, frag Josef.' : '', was ? was.name : '') }
  // angemeldet: Account im Hintergrund prüfen (gesperrt? gelöscht? Anzeigename geändert?)
  try {
    const s = await F.getDoc(userDoc(u.uid)), d = s.exists() ? s.data() : null;
    if (!d || d.status !== 'active' || d.mustSetup) return afterSignIn(u);
    remember(u.uid, d); hide();
  } catch (x) {
    if (/permission/.test(x.code || '')) return afterSignIn(u);
    if (/user-disabled|user-token-expired|user-not-found/.test(x.code || '')) { try { await F.signOut(auth) } catch (e) { } forget(); return loginScreen('Dein Account ist gesperrt oder wurde geändert. Bitte frag Josef.') }
    if (me && me.uid === u.uid) { hide(); return }   // offline: gemerkten Account weiter nutzen
    loginScreen(say(x));
  }
}
start().finally(() => { window.Konto.ready = true; fire() });
