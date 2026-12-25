// Gemeinsame Bausteine der Kartenspiele (Watten, Kritisch Watten, Neunerln, Stiche). Nur Hilfen, keine Spielregeln.
// Braucht karten.js (Karten) vor sich. Zugriff über KB.
(function (KB) {
  KB.esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  KB.$ = s => document.querySelector(s);
  KB.load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d } catch (e) { return d } };
  KB.store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} };

  // Kritische Karten (nur Watten und Kritisch Watten): Max, Belli, Soacher
  KB.KRIT = [{ s: 2, r: 6, n: 'Max' }, { s: 3, r: 0, n: 'Belli' }, { s: 0, r: 0, n: 'Soacher' }];
  KB.kritIdx = c => c ? KB.KRIT.findIndex(k => k.s === c.s && k.r === c.r) : -1;
  KB.istKrit = c => KB.kritIdx(c) >= 0;
  KB.kc = (c, tag = 'div', attrs = '', cls = '') => Karten.card(c, tag, attrs, cls + (KB.istKrit(c) ? ' krit' : ''));
  KB.sortHandKrit = h => { h.sort((a, b) => (KB.istKrit(b) - KB.istKrit(a)) || a.s - b.s || a.r - b.r) };
})(window.KB = window.KB || {});
