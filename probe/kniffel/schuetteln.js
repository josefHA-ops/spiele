// Kniffel – Würfeln durch Schütteln (Ticket 36). Probe: nur beim Verwalter (Josef 25.12.), Stufe im Feld über dem Block.
// Löst nur aus, wenn gerade der Würfel-Knopf da ist; nach jedem Wurf muss das Handy erst kurz ruhig sein.
(function (KN) {
  if (!(window.Auth && Auth.konto && Auth.konto.admin)) return;
  const KEY = 'kniffel-schuetteln', STUFEN = [['aus', 'Aus', 0], ['leicht', 'Leicht', 8], ['mittel', 'Mittel', 13], ['fest', 'Fest', 20]];   // Ruck in m/s² ohne Schwerkraft
  const RUCKE = 3, FENSTER = 1000, RUHE = 600;   // so viele Richtungswechsel in dieser Zeit · Pause bis zum nächsten Wurf
  let stufe = 'mittel', schwer = null, letzter = null, rucke = [], warte = false, laut = 0, kam = false, an = false;
  try { stufe = localStorage.getItem(KEY) || stufe } catch (e) { }
  const $ = s => document.querySelector(s), grenze = () => (STUFEN.find(s => s[0] === stufe) || STUFEN[2])[2];
  const frei = () => { const o = $('#ablauf'); return !document.hidden && !(o && !o.hidden) && !$('#sheet.open,#ab-sheet,#ab-pause,#ab-ende,#live-log') };

  function ruck(e) {
    const g = grenze(); if (!g) return;
    let a = e.acceleration;
    if (!a || a.x == null) {   // Handy ohne Kreisel: Schwerkraft selbst abziehen
      const r = e.accelerationIncludingGravity; if (!r || r.x == null) return;
      schwer = schwer ? { x: schwer.x * .9 + r.x * .1, y: schwer.y * .9 + r.y * .1, z: schwer.z * .9 + r.z * .1 } : { x: r.x, y: r.y, z: r.z };
      a = { x: r.x - schwer.x, y: r.y - schwer.y, z: r.z - schwer.z };
    }
    kam = true;
    const jetzt = Date.now(); if (Math.hypot(a.x, a.y, a.z) < g) { if (warte && jetzt - laut > RUHE) warte = false; return }
    laut = jetzt; if (warte) return;
    if (letzter && jetzt - letzter.t < FENSTER && a.x * letzter.x + a.y * letzter.y + a.z * letzter.z >= 0) return;   // gleiche Richtung zählt nicht
    letzter = { x: a.x, y: a.y, z: a.z, t: jetzt }; rucke = rucke.filter(t => jetzt - t < FENSTER); rucke.push(jetzt);
    if (rucke.length < RUCKE) return;
    rucke = []; letzter = null; warte = true;
    const b = $('#roll'); if (!b || b.disabled || !frei()) return;
    if (navigator.vibrate) navigator.vibrate(60);
    b.click();
  }
  function hoeren() { if (an) return; an = true; addEventListener('devicemotion', ruck) }
  const D = window.DeviceMotionEvent, fragt = D && typeof D.requestPermission === 'function';   // iPhone: erst nach Antippen erlaubt
  async function waehle(s) {
    stufe = s; try { localStorage.setItem(KEY, s) } catch (e) { }
    zeichne(); if (s === 'aus') return;
    if (fragt && !an) { const ok = await D.requestPermission().catch(() => ''); if (ok !== 'granted') { KN.toast('Bewegung ist nicht erlaubt.'); return } }
    hoeren(); setTimeout(() => { if (!kam) KN.toast('Dieses Gerät meldet kein Schütteln.') }, 1500);
  }
  const st = document.createElement('style');
  st.textContent = '#schuetteln{display:flex;gap:4px;align-items:center;padding:4px 6px}#schuetteln[hidden]{display:none}#schuetteln span{padding:0 4px;font-weight:600;color:var(--blue);white-space:nowrap}#schuetteln button{flex:1;min-height:44px;border:0;border-radius:6px;background:var(--soft);color:var(--ink);font-weight:600;font-size:16px;padding:0}#schuetteln button[aria-pressed=true]{background:var(--blue);color:var(--card)}';
  const box = document.createElement('section'); box.id = 'schuetteln'; box.className = 'card';
  function zeichne() { box.innerHTML = '<span>📳</span>' + STUFEN.map(s => `<button data-st="${s[0]}" aria-label="Schütteln: ${s[1]}" aria-pressed="${s[0] === stufe}">${s[1]}</button>`).join('') }
  box.onclick = e => { const b = e.target.closest('[data-st]'); if (b) { e.stopPropagation(); waehle(b.dataset.st) } };
  document.head.append(st); $('#dicebox').after(box); zeichne();
  const zeig = () => { box.hidden = $('#dicebox').hidden }; new MutationObserver(zeig).observe($('#dicebox'), { attributes: true }); zeig();
  if (D && !fragt) hoeren();
})(window.KN = window.KN || {});
