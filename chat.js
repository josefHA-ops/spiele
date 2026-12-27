/* Chat (Plan I4 + Wunsch Josef 17.12.): läuft über die Realtime Database, auf der Startseite UND in jedem Spiel.
   - Tisch-Chat: alle am Tisch; Verlauf nur solange der Tisch offen ist (tische/<code>/chat, wird beim Auflösen gelöscht)
   - Private Chats: zwischen zwei Leuten; Verlauf bleibt gespeichert (privat/<uidA>_<uidB>, Übersicht chats/<uid>/<anderer>)
   Knopf 💬: Startseite unten rechts (mit Account oder am Tisch), in Spielen in der Ereignis-Leiste (live.js, Attribut data-chatknopf).
   Neue Nachrichten poppen kurz auf (antippen öffnet den Chat), kein Ton. Gestartet von tisch.js. */
import { spitz } from './spitz.js';
import { chatKarte } from './angeben.js';   // Plan Y: Rekord-Karte in Nachrichten (Feld r)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const lsg = k => { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } };
const lss = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } };
const MAX = 200;
const wann = t => t ? new Date(t).toLocaleString('de-DE', { day: 'numeric', month: 'numeric', ...(new Date(t).getFullYear() !== new Date().getFullYear() ? { year: '2-digit' } : {}), hour: '2-digit', minute: '2-digit' }) : '';

let T = null;            // Schnittstelle aus tisch.js: {F, R, uid(), tisch(), data(), name(), member(), isIndex}
let tischCode = null, offTisch = null, tischMsgs = [], tischStart = 0;
let offIdx = null, idx = {}, idxUid = null, idxAlt = {};
let offPriv = null, privMsgs = [], privMit = null;
let weg = {}, offWeg = null, delFrage = false;
let offTippt = null, tippt = {}, tipptUhr = null, tippZuletzt = 0;   // Tippanzeige am Tisch (6.4): tippt/<code>/<uid> = {n, t}   // Löschen nur bei mir (Josef 20.12.): chatweg/<ich>/<anderer> = Zeitpunkt, ältere Nachrichten werden ausgeblendet
let offen = null;        // null | 'tisch' | uid des Gegenübers | 'neu'
const pair = (a, b) => [a, b].sort().join('_');

const CSS = `
#chat-btn{position:fixed;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:72;width:56px;height:56px;border-radius:28px;border:0;background:#17599f;color:#fff;font-size:26px;box-shadow:0 3px 12px #0005;cursor:pointer}
[data-chatknopf]{position:relative}
[data-chatknopf] b,#chat-btn b{position:absolute;top:-4px;right:-4px;min-width:18px;height:18px;border-radius:9px;background:#e5383b;color:#fff;font:700 12px/18px system-ui;padding:0 4px}
#chat-ov{position:fixed;inset:0;z-index:96;background:#0008;display:flex;align-items:flex-end;justify-content:center;font:16px/1.4 Atkinson Hyperlegible Next,system-ui,sans-serif}
#chat-ov>div{background:#0c2340;color:#fff;width:100%;max-width:520px;height:min(80vh,640px);display:flex;flex-direction:column;border-radius:22px 22px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom))}
#chat-ov h3{margin:0 0 8px;font-size:22px;display:flex;justify-content:space-between;align-items:center;gap:8px}
#chat-ov h3 button{border:0;background:#ffffff26;color:#fff;border-radius:18px;min-width:44px;min-height:40px;font-size:20px;cursor:pointer}
#chat-ov .ctabs{display:flex;gap:6px;overflow-x:auto;padding-bottom:6px;margin-bottom:6px;flex:none}
#chat-ov .ctabs button{flex:none;border:0;border-radius:16px;min-height:36px;padding:0 12px;background:#ffffff1f;color:#fff;font:600 15px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer;position:relative}
#chat-ov .ctabs button.an{background:#fff;color:#0c2340}
#chat-ov h3 .hk{display:flex;gap:6px}
#chat-ov .del{background:#e5383b33;border:0;color:#fff;border-radius:12px;min-height:44px;padding:0 10px;font:600 15px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}
#chat-ov .frage{background:#e5383b;color:#fff;border-radius:14px;padding:10px 12px;margin:0 0 8px}
#chat-ov .frage div{display:flex;gap:8px;margin-top:8px}
#chat-ov .frage button{flex:1;min-height:44px;border:0;border-radius:12px;font:600 16px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}
#chat-ov .ctabs button i{position:absolute;top:2px;right:2px;width:9px;height:9px;border-radius:5px;background:#e5383b}
#chat-ov .ls{flex:1;overflow:auto;min-height:80px;margin:0 0 10px}
#chat-ov .m{margin:0 0 6px;padding:6px 10px;border-radius:14px;background:#ffffff1f;max-width:85%;word-wrap:break-word}
#chat-ov .m.ich{margin-left:auto;background:#1e88e5}
#chat-ov .m small{display:block;opacity:.7;font-size:13px}
#chat-ov .m time{display:block;text-align:right;opacity:.55;font-size:11px;line-height:1.2;margin-top:1px}
#chat-ov .leer{opacity:.75}
#chat-ov .wer{display:block;width:100%;text-align:left;min-height:50px;border:0;border-radius:14px;background:#ffffff1f;color:#fff;font:600 18px Atkinson Hyperlegible Next,system-ui,sans-serif;margin:0 0 6px;padding:0 14px;cursor:pointer}
#chat-ov .wer small{font-weight:400;opacity:.7;margin-left:6px}
#chat-ov form{display:flex;gap:8px;flex:none}#chat-ov form[hidden]{display:none}
#chat-ov input{flex:1;min-width:0;min-height:48px;border:0;border-radius:24px;padding:0 14px;font:18px Atkinson Hyperlegible Next,system-ui,sans-serif}
#chat-ov form button{min-width:84px;min-height:48px;border:0;border-radius:24px;background:#fff;color:#0c2340;font:600 18px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer}
.chat-toast{position:fixed;left:50%;top:96px;transform:translateX(-50%);z-index:95;max-width:88vw;background:#0c2340;color:#fff;border-radius:16px;padding:8px 14px;box-shadow:0 6px 24px #0007;font:500 17px/1.3 Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer;animation:chatfade 4s linear forwards}
.chat-toast b{display:block;font-size:13px;opacity:.75}
#chat-ov .tippt{font-size:14px;opacity:.8;min-height:20px;margin:-2px 4px 4px}
#chat-tippt{position:fixed;left:50%;top:96px;transform:translateX(-50%);z-index:94;background:#0c2340e6;color:#fff;border-radius:14px;padding:4px 12px;font:500 15px Atkinson Hyperlegible Next,system-ui,sans-serif;cursor:pointer;box-shadow:0 3px 12px #0005}
@keyframes chatfade{0%{opacity:0}6%{opacity:1}85%{opacity:1}100%{opacity:0}}`;
let css = false;
function addCss() { if (css) return; css = true; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st) }

/* ---------- Zählen ---------- */
const gelesenKey = () => 'chat-gelesen:' + tischCode;
function tischUngelesen() {
  if (!tischCode) return 0;
  const g = lsg(gelesenKey()) || 0, me = T.uid();
  return tischMsgs.filter(m => m.von !== me && (m.t || 0) > g).length;
}
const privUngelesen = () => Object.values(idx).filter(c => c && c.neu).length;
function badge() {
  addCss();
  const n = tischUngelesen() + privUngelesen(), b = n ? `<b>${n > 9 ? '9+' : n}</b>` : '';
  document.querySelectorAll('[data-chatknopf]').forEach(k => k.innerHTML = '💬' + b);
  knopf();
  const k = document.getElementById('chat-btn'); if (k) k.innerHTML = '💬' + b;
}
/* Startseite: eigener runder Knopf (mit Account oder am Tisch) */
function knopf() {
  let k = document.getElementById('chat-btn');
  const ab = document.getElementById('ablauf');   // Spielseite: nur während Vorbereitung/Warten (die Leiste ist dann verdeckt)
  const zeigen = T.isIndex ? !!T.uid() && (T.member() || !!tischCode) : !!tischCode && !!ab && !ab.hidden;
  if (!zeigen) { if (k) k.remove(); return }
  if (!k) { addCss(); k = document.createElement('button'); k.id = 'chat-btn'; k.setAttribute('aria-label', 'Chat'); k.textContent = '💬'; k.onclick = () => auf(); document.body.appendChild(k) }
}
function toast(titel, x, ziel) {
  if (offen === ziel) return;
  addCss();
  document.querySelectorAll('.chat-toast,.live-msg').forEach(m => m.remove());
  const d = document.createElement('div'); d.className = 'chat-toast'; d.setAttribute('role', 'status');
  d.innerHTML = `<b>${esc(titel)}</b>${esc(x)}`; d.onclick = () => { d.remove(); auf(ziel) };
  document.body.appendChild(d); setTimeout(() => d.remove(), 4000);
}

/* ---------- Tisch-Chat ---------- */
function tischWatch() {
  const code = T.tisch() && T.uid() ? T.tisch().code : null;
  if (code === tischCode) return;
  if (offTisch) { offTisch(); offTisch = null }
  if (offTippt) { offTippt(); offTippt = null } tippt = {}; tippZeigen();
  tischCode = code; tischMsgs = []; tischStart = Date.now();
  if (!code) { if (offen === 'tisch') zeige(); badge(); return }
  const { F, R } = T;
  offTippt = F.onValue(R('tippt/' + code), s => {
    const v = s.val() || {}, me = T.uid(), neu = {};
    for (const [id, x] of Object.entries(v)) if (id !== me && x && x.n) neu[id] = { n: x.n, t: x.t, seen: tippt[id] && tippt[id].t === x.t ? tippt[id].seen : Date.now() };
    tippt = neu; tippZeigen();
  }, () => { });
  F.onDisconnect(R('tippt/' + code + '/' + T.uid())).remove().catch(() => { });
  offTisch = F.onChildAdded(F.dbQuery(R('tische/' + code + '/chat'), F.limitToLast(60)), s => {
    const m = s.val(); if (!m || typeof m.x !== 'string') return;
    tischMsgs.push(m);
    if (offen === 'tisch') { lss(gelesenKey(), Math.max(m.t || 0, lsg(gelesenKey()) || 0)); zeige() }
    else if (m.von !== T.uid() && (m.t || 0) > (lsg(gelesenKey()) || 0) && (m.t || 0) > tischStart - 60e3) toast(spitz(m.von, m.n || '?') + ' (Tisch)', m.x, 'tisch');
    badge();
  }, () => { });
}

/* ---------- Private Chats ---------- */
function idxWatch() {
  const u = T.uid();
  if (u === idxUid) return;
  if (offIdx) { offIdx(); offIdx = null }
  idxUid = u; idx = {}; idxAlt = null;
  if (offWeg) { offWeg(); offWeg = null } weg = {};
  if (!u) { badge(); return }
  offWeg = T.F.onValue(T.R('chatweg/' + u), s => { weg = s.val() || {}; if (privMit) { const o = privMit; privMit = null; privOeffnen(o) } }, () => { });
  offIdx = T.F.onValue(T.R('chats/' + u), s => {
    const neu = s.val() || {}, alt = idxAlt;
    idx = neu; idxAlt = JSON.parse(JSON.stringify(neu));
    if (alt) for (const [o, c] of Object.entries(neu)) {
      const a = alt[o];
      if (c && c.neu && (!a || (c.t || 0) > (a.t || 0))) toast('Privat von ' + spitz(o, c.n || '?'), c.x || '', o);
    }
    if (offen && offen !== 'tisch' && offen !== 'neu' && idx[offen] && idx[offen].neu) gelesen(offen);
    if (document.getElementById('chat-ov') && (offen === null || offen === 'neu')) zeige();
    else if (document.getElementById('chat-ov')) tabs();
    badge();
  }, () => { });
}
function gelesen(o) { const u = T.uid(); if (u && idx[o] && idx[o].neu) T.F.update(T.R('chats/' + u + '/' + o), { neu: false }).catch(() => { }) }
function privOeffnen(o) {
  if (privMit === o) return;
  if (offPriv) { offPriv(); offPriv = null }
  privMit = o; privMsgs = [];
  if (!o) return;
  const { F, R } = T;
  offPriv = F.onChildAdded(F.dbQuery(R('privat/' + pair(T.uid(), o)), F.limitToLast(100)), s => {
    const m = s.val(); if (!m || typeof m.x !== 'string' || (m.t || 0) <= (weg[o] || 0)) return;
    privMsgs.push(m); if (offen === o) zeige();
  }, () => { });
  gelesen(o);
}
/* Wen man privat anschreiben kann: Leute am Tisch + (mit Account) alle, die man sieht (sicht.js). Frühere Chats bleiben lesbar. */
let darf = null;
async function darfLaden() {
  if (!T.member()) return;
  try { darf = await (await import('./sicht.js')).sehe(T.F, T.R, T.uid()) } catch (e) { }
}
function schreibbar(o) {   // Gäste am Tisch haben keinen Account und dürfen angeschrieben werden
  const d = T.data(), p = d && d.leute && d.leute[o]; return !T.member() || !darf || darf.has(o) || !!(p && p.gast);
}
async function leute() {
  const me = T.uid(), out = {}; await darfLaden();
  const d = T.data(); if (d && d.leute) for (const [id, p] of Object.entries(d.leute)) if (id !== me && (p.gast || !darf || darf.has(id))) out[id] = { name: p.name, wo: 'am Tisch' };
  if (T.member()) { try { const m = (await T.F.get(T.R('members'))).val() || {}; for (const [id, p] of Object.entries(m)) if (id !== me && !out[id] && p && p.g && darf && darf.has(id)) out[id] = { name: p.name, wo: 'Account' } } catch (e) { } }
  for (const [id, c] of Object.entries(idx)) if (!out[id]) out[id] = { name: c.n, wo: 'früherer Chat' };
  return Object.entries(out).sort((a, b) => String(a[1].name).localeCompare(String(b[1].name)));
}
const nameVon = o => (idx[o] && idx[o].n) || (T.data() && T.data().leute && T.data().leute[o] && T.data().leute[o].name) || namen[o] || '?';
const namen = {};

/* ---------- Senden ---------- */
async function senden(x) {
  x = String(x || '').trim().slice(0, MAX); if (!x) return;
  const { F, R } = T, me = T.uid(), n = T.name().slice(0, 20), t = F.dbTime();
  if (offen === 'tisch') {
    if (!tischCode) return;
    await F.set(F.push(R('tische/' + tischCode + '/chat')), { von: me, n, x, t });
    return;
  }
  const o = offen; if (!o || o === 'neu') return;
  await F.set(F.push(R('privat/' + pair(me, o))), { von: me, n, x, t });
  const kurz = x.slice(0, 60);
  await F.update(F.ref(T.rt), {
    ['chats/' + me + '/' + o]: { n: nameVon(o).slice(0, 20), t, x: kurz, neu: false },
    ['chats/' + o + '/' + me]: { n, t, x: kurz, neu: true }
  }).catch(() => { });
}

/* ---------- Fenster ---------- */
function auf(ziel) {
  addCss();
  if (!T.uid()) return;
  let o = document.getElementById('chat-ov');
  if (!o) {
    o = document.createElement('div'); o.id = 'chat-ov'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true');
    o.innerHTML = `<div><h3><span>Chat</span><span class="hk"><button class="del" data-c="del" hidden>🗑 Löschen</button><button data-c="zu" aria-label="Schließen">✕</button></span></h3><div class="ctabs"></div><div class="ls"></div>
      <div class="tippt"></div><form><input maxlength="${MAX}" placeholder="Nachricht …" aria-label="Nachricht" enterkeyhint="send"><button>Senden</button></form></div>`;
    o.onclick = e => {
      if (e.target === o) return zu();
      const rk = e.target.closest('[data-rek]'); if (rk) { location.href = rk.dataset.rek; return }   // Rekord-Karte: „Hol ihn dir zurück“
      const b = e.target.closest('[data-c]'); if (!b) return;
      const c = b.dataset.c;
      if (c === 'zu') return zu();
      if (c === 'del') { delFrage = true; return zeige() }
      if (c === 'del-nein') { delFrage = false; return zeige() }
      if (c === 'del-ja') return loeschen();
      if (c === 'tisch') return wechsel('tisch');
      if (c === 'neu') return wechsel('neu');
      if (c.startsWith('p:')) { namen[c.slice(2)] = b.dataset.n || namen[c.slice(2)]; return wechsel(c.slice(2)) }
    };
    o.querySelector('input').oninput = e => ichTippe(offen === 'tisch' && !!e.target.value.trim());
    o.querySelector('form').onsubmit = e => {
      e.preventDefault(); ichTippe(false); const i = o.querySelector('input'), x = i.value; i.value = '';
      senden(x).catch(() => { const l = o.querySelector('.ls'); l.insertAdjacentHTML('beforeend', '<p class="leer">Senden hat nicht geklappt. Internet da?</p>') });
    };
    document.body.appendChild(o);
  }
  wechsel(ziel || offen || (tischCode ? 'tisch' : (Object.entries(idx).sort((a, b) => (b[1].t || 0) - (a[1].t || 0))[0] || [])[0] || 'neu'));
  if (!matchMedia('(pointer:coarse)').matches) o.querySelector('input').focus();
}
function zu() { const o = document.getElementById('chat-ov'); if (o) o.remove(); offen = null; privOeffnen(null); ichTippe(false); tippZeigen() }
/* ---------- Tippanzeige ---------- */
function tippNamen() { const jetzt = Date.now(); return Object.entries(tippt).filter(([, x]) => jetzt - x.seen < 6000).map(([id, x]) => spitz(id, x.n)) }
function tippZeigen() {
  const n = tippNamen(), txt = n.length ? (n.length === 1 ? n[0] + ' schreibt …' : n.slice(0, -1).join(', ') + ' und ' + n[n.length - 1] + ' schreiben …') : '';
  const ov = document.getElementById('chat-ov'), zeile = ov && ov.querySelector('.tippt');
  if (zeile) zeile.textContent = offen === 'tisch' ? txt : '';
  let p = document.getElementById('chat-tippt');
  if (txt && !(ov && offen === 'tisch')) {
    if (!p) { addCss(); p = document.createElement('div'); p.id = 'chat-tippt'; p.setAttribute('role', 'status'); p.onclick = () => auf('tisch'); document.body.appendChild(p) }
    p.textContent = '✏️ ' + txt;
  } else if (p) p.remove();
  clearTimeout(tipptUhr); if (txt) tipptUhr = setTimeout(tippZeigen, 1000);
}
function ichTippe(an) {
  if (!tischCode || !T.uid()) return;
  const r = T.R('tippt/' + tischCode + '/' + T.uid());
  if (!an) { if (tippZuletzt) { tippZuletzt = 0; T.F.remove(r).catch(() => { }) } return }
  if (Date.now() - tippZuletzt < 2500) return;
  tippZuletzt = Date.now(); T.F.set(r, { n: T.name().slice(0, 20), t: T.F.dbTime() }).catch(() => { });
}
/* Privaten Chat nur bei mir löschen: Zeitpunkt merken (ältere Nachrichten ausgeblendet) und aus meiner Übersicht nehmen. Der andere behält alles. */
async function loeschen() {
  const o = offen, me = T.uid(); delFrage = false;
  if (!o || o === 'tisch' || o === 'neu' || !me) return;
  try {
    await T.F.set(T.R('chatweg/' + me + '/' + o), T.F.dbTime());
    await T.F.remove(T.R('chats/' + me + '/' + o));
  } catch (e) { }
  privMit = null; wechsel(tischCode ? 'tisch' : 'neu');
}
function wechsel(z) {
  if (z === 'tisch' && !tischCode) z = 'neu';
  delFrage = false; if (z !== 'tisch') ichTippe(false);
  offen = z;
  if (z === 'tisch') lss(gelesenKey(), Math.max(Date.now(), ...tischMsgs.map(m => m.t || 0)));
  privOeffnen(z !== 'tisch' && z !== 'neu' ? z : null);
  zeige(); badge();
}
function tabs() {
  const o = document.getElementById('chat-ov'); if (!o) return;
  const priv = Object.entries(idx).sort((a, b) => (b[1].t || 0) - (a[1].t || 0));
  if (offen && offen !== 'tisch' && offen !== 'neu' && !idx[offen]) priv.unshift([offen, { n: nameVon(offen) }]);
  o.querySelector(".ctabs").innerHTML = (tischCode ? `<button data-c="tisch" class="${offen === 'tisch' ? 'an' : ''}">Tisch${tischUngelesen() ? '<i></i>' : ''}</button>` : '')
    + priv.map(([id, c]) => `<button data-c="p:${esc(id)}" class="${offen === id ? 'an' : ''}">🔒 ${esc(spitz(id, c.n || '?'))}${c.neu && offen !== id ? '<i></i>' : ''}</button>`).join('')
    + `<button data-c="neu" class="${offen === 'neu' ? 'an' : ''}">+ Privat</button>`;
}
async function zeige() {
  const o = document.getElementById('chat-ov'); if (!o) return;
  tabs();
  const l = o.querySelector('.ls'), f = o.querySelector('form'), me = T.uid();
  const titel = o.querySelector('h3 span');
  if (offen === 'neu') {
    titel.textContent = 'Privat schreiben an …'; f.hidden = true; o.querySelector('.del').hidden = true;
    l.innerHTML = '<p class="leer">Lade …</p>';
    const L = await leute(); if (offen !== 'neu') return;
    l.innerHTML = L.length ? L.map(([id, p]) => `<button class="wer" data-c="p:${esc(id)}" data-n="${esc(p.name)}">${esc(spitz(id, p.name))}<small>${esc(p.wo)}</small></button>`).join('')
      : `<p class="leer">Noch niemand da. ${I.knopf('Private Chats gehen mit Leuten am Tisch und mit allen, die einen Account haben.')}</p>`;
    return;
  }
  f.hidden = false;
  if (offen !== 'tisch') { const o2 = offen; if (!darf) await darfLaden(); if (offen !== o2) return; f.hidden = !schreibbar(offen) }
  const tisch = offen === 'tisch', L = tisch ? tischMsgs : privMsgs;
  o.querySelector('.del').hidden = tisch;
  const frage = delFrage && !tisch ? `<div class="frage">Chat mit ${esc(nameVon(offen))} bei dir löschen? ${esc(nameVon(offen))} behält den Verlauf.<div><button data-c="del-ja">Löschen</button><button data-c="del-nein" style="background:#fff;color:#0c2340">Abbrechen</button></div></div>` : '';
  titel.textContent = tisch ? 'Chat am Tisch (alle)' : '🔒 Privat mit ' + spitz(offen, nameVon(offen));
  l.innerHTML = frage + (L.length ? L.map(m => `<div class="m${m.von === me ? ' ich' : ''}"><small>${m.von === me ? 'Du' : esc(spitz(m.von, m.n))}</small>${m.r && typeof m.r === 'object' ? chatKarte(m, m.von === me, me) : ''}${esc(m.x)}${!tisch && m.t ? `<time>${wann(m.t)}</time>` : ''}</div>`).join('')
    : `<p class="leer">Noch keine Nachrichten. ${I.knopf(tisch ? 'Alle am Tisch lesen mit. Wird der Tisch aufgelöst, ist der Chat weg.' : 'Nur ihr beide seht diesen Chat. Er bleibt gespeichert.')}</p>`);
  l.scrollTop = l.scrollHeight; tippZeigen();
}

/* ---------- Start (aus tisch.js) ---------- */
export function startChat(api) {
  T = api;
  const update = () => { tischWatch(); idxWatch(); badge(); if (offen === 'tisch' && !tischCode) zeige() };
  api.on(update); update();
  if (!T.isIndex) new MutationObserver(() => knopf()).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'], childList: true });
  window.Chat = { auf, badge, get ungelesen() { return tischUngelesen() + privUngelesen() } };
  document.dispatchEvent(new Event('chat'));
}
