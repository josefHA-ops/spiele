// Kniffel – Würfeln durch Schütteln (Ticket 36). Für alle, Stärke im Menü ☰. iPhone: aus, bis man es dort einschaltet (fragt um Erlaubnis).
// Löst nur aus, wenn gerade der Würfel-Knopf da ist; nach jedem Wurf muss das Handy erst kurz ruhig sein.
(function (KN) {
  KN.schuettelMenue = () => [];
  const KEY = 'kniffel-schuetteln', STUFEN = [['aus', 'Aus', 0], ['leicht', 'Leicht', 8], ['mittel', 'Mittel', 13], ['fest', 'Fest', 20]];   // Ruck in m/s² ohne Schwerkraft
  const RUCKE = 3, FENSTER = 1000, RUHE = 600;   // so viele Richtungswechsel in dieser Zeit · Pause bis zum nächsten Wurf
  let stufe = 'mittel', schwer = null, letzter = null, rucke = [], warte = false, laut = 0, kam = false, an = false, gemerkt = null;
  try { gemerkt = localStorage.getItem(KEY); stufe = gemerkt || stufe } catch (e) { }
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
  if (!D) return;
  if (fragt && !gemerkt) stufe = 'aus';
  async function erlaubnis() {
    if (!fragt || an) return true;
    if (await D.requestPermission().catch(() => '') === 'granted') return true;
    KN.toast('Bewegung ist nicht erlaubt.'); return false;
  }
  async function waehle(s) {
    stufe = s; try { localStorage.setItem(KEY, s) } catch (e) { }
    if (s === 'aus' || !await erlaubnis()) return;
    hoeren(); setTimeout(() => { if (!kam) KN.toast('Dieses Gerät meldet kein Schütteln.') }, 1500);
  }
  KN.schuettelMenue = () => {
    const i = Math.max(0, STUFEN.findIndex(s => s[0] === stufe)), n = STUFEN[(i + 1) % STUFEN.length];
    return [{ text: `📳 Schütteln: ${STUFEN[i][1]} (antippen = ${n[1]})`, tipp: () => waehle(n[0]) }];
  };
  if (!fragt) hoeren();
  else if (stufe !== 'aus') addEventListener('click', async () => { if (await erlaubnis()) hoeren() }, { once: true });   // eingeschaltet: beim ersten Tipp auf der Seite wieder anmelden
})(window.KN = window.KN || {});
