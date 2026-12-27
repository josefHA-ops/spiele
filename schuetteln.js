// Würfeln durch Schütteln, für alle Würfelspiele (Josef 25.12.2026). Einbau: <script src="schuetteln.js"> und danach
// Schuetteln.an({ knopf: '#roll', nach: '#dicebox' })   knopf = Würfel-Knopf (nur da, wenn ich würfeln darf) · nach = dahinter kommt die Zeile
// „Schütteln oder tippen?“ mit den Stärken zum Aufklappen (versteckt, solange „nach“ hidden ist). Eine Einstellung für alle Spiele, Standard Mittel.
// Löst nur aus, wenn gerade der Würfel-Knopf da ist; nach jedem Wurf muss das Handy erst kurz ruhig sein. Aussehen: ui.css (.schuettel).
window.Schuetteln = (() => {
  const KEY = 'schuetteln', STUFEN = [['aus', 'Nur tippen', 0], ['leicht', 'Leicht', 8], ['mittel', 'Mittel', 13], ['fest', 'Fest', 20]];   // Ruck in m/s² ohne Schwerkraft
  const RUCKE = 3, FENSTER = 1000, RUHE = 600;   // so viele Richtungswechsel in dieser Zeit · Pause bis zum nächsten Wurf
  let S = null, zeile = null, stufe = 'mittel', schwer = null, letzter = null, rucke = [], warte = false, laut = 0, kam = false, hoert = false, fragtGerade = false;
  try { stufe = localStorage.getItem(KEY) || stufe } catch (e) { }
  const $ = s => document.querySelector(s), eintrag = () => STUFEN.find(s => s[0] === stufe) || STUFEN[2], grenze = () => eintrag()[2];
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
    const b = $(S.knopf); if (!b || b.disabled || !frei()) return;
    if (navigator.vibrate) navigator.vibrate(60);
    b.click();
  }
  const D = window.DeviceMotionEvent, fragt = !!D && typeof D.requestPermission === 'function';   // iPhone: erst nach Antippen erlaubt
  const hoeren = () => { if (!hoert) { hoert = true; addEventListener('devicemotion', ruck) } };
  const melde = t => { const s = zeile ? zeile.querySelector('[role=status]') : $('.schuettel-wahl p'); if (s) s.textContent = t };
  function setze(s) { stufe = s; try { localStorage.setItem(KEY, s) } catch (e) { } zeig() }
  function zeig() {
    if (!zeile) { const k = $('.schuettel-knopf'), w = $('.schuettel-wahl'); if (k) k.dataset.st = eintrag()[0];
      if (w) w.querySelectorAll('[data-st]').forEach(b => b.setAttribute('aria-pressed', b.dataset.st === eintrag()[0])); return }
    zeile.querySelector('.jetzt').textContent = eintrag()[1];
    zeile.querySelectorAll('[data-st]').forEach(b => b.setAttribute('aria-pressed', b.dataset.st === eintrag()[0]));
  }
  /* Beim iPhone fragt das Handy; wer Nein sagt, bekommt „Nur tippen“ und wird erst wieder gefragt,
     wenn er selbst eine Stärke antippt. Nach Ja muss sich jede Seite neu anmelden (ob das iPhone dabei nochmal fragt, entscheidet es selbst). */
  async function anmelden() {
    if (hoert || fragtGerade || !D) return;
    if (!fragt) return hoeren();
    fragtGerade = true; const t = Date.now(), a = await D.requestPermission().catch(() => ''); fragtGerade = false;
    if (a === 'granted') hoeren(); else if (a === 'denied') { setze('aus'); melde(Date.now() - t > 400 ? 'Schütteln ist aus.' : 'Dein Handy fragt gerade nicht. App ganz schließen, neu öffnen, nochmal antippen.') }
  }
  async function waehle(s) {
    melde(''); setze(s); if (s === 'aus') return;
    await anmelden();
    setTimeout(() => { if (!kam && stufe !== 'aus') melde('Dieses Gerät meldet kein Schütteln.') }, 1500);
  }
  /* „imKnopf“ (Josef 27.12., Beispiel C): statt der Zeile ein Feld links im Würfel-Knopf; antippen legt die Stärken über den Knopf.
     Der Würfelkasten wird bei jedem Zug neu geschrieben, darum setzt ein Beobachter das Feld jedes Mal wieder ein. */
  function feld() {
    const k = $(S.knopf); if (!k || k.parentElement.querySelector('.schuettel-knopf')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'schuettel-knopf'; b.setAttribute('aria-label', 'Schütteln oder tippen?');
    b.innerHTML = '📳<i aria-hidden="true"><u></u><u></u><u></u></i>';
    k.classList.add('mit-sk'); k.before(b); zeig();
    b.onclick = e => { e.stopPropagation();
      const w = document.createElement('div'); w.className = 'schuettel-wahl';
      w.innerHTML = `<div>${STUFEN.map(([id, n]) => `<button type="button" data-st="${id}">${n}</button>`).join('')}</div><p role="status"></p>`;
      b.parentElement.append(w); zeig();
      w.onclick = async ev => { ev.stopPropagation(); const t = ev.target.closest('[data-st]'); if (!t) return w.remove();
        await waehle(t.dataset.st); if (!w.querySelector('p').textContent) w.remove() };
    };
  }
  function an(o) {
    S = o; const nach = $(S.nach); if (!nach || zeile) return;
    if (S.imKnopf) {
      new MutationObserver(feld).observe(nach, { childList: true, subtree: true }); feld();
      if (!fragt) anmelden();
      else addEventListener('click', e => { if (stufe !== 'aus' && frei() && !e.target.closest('.schuettel-knopf,.schuettel-wahl')) anmelden() });
      return;
    }
    zeile = document.createElement('section'); zeile.className = 'schuettel';
    zeile.innerHTML = `<button type="button" class="frage" aria-expanded="false"><span>📳 Schütteln oder tippen?</span><b class="jetzt"></b><i aria-hidden="true">▾</i></button>
      <div class="auf"><div><div class="stufen">${STUFEN.map(([id, n]) => `<button type="button" data-st="${id}">${n}</button>`).join('')}</div><p role="status"></p></div></div>`;
    nach.after(zeile); zeig();
    const kopf = zeile.querySelector('.frage');
    kopf.onclick = () => { const auf = zeile.classList.toggle('offen'); kopf.setAttribute('aria-expanded', auf); melde('') };
    zeile.querySelector('.stufen').onclick = e => { const b = e.target.closest('[data-st]'); if (b) waehle(b.dataset.st) };
    const sicht = () => { zeile.hidden = nach.hidden }; sicht(); new MutationObserver(sicht).observe(nach, { attributes: true, attributeFilter: ['hidden'] });
    if (!fragt) anmelden();
    else addEventListener('click', e => { if (stufe !== 'aus' && !zeile.hidden && frei() && !e.target.closest('.schuettel')) anmelden() });   // erster Tipp im Spiel
  }
  return { an };
})();
