// Vier gewinnt – Anzeige: zeichnet Status, Brett und Spielstand. Ändert keine Regeln.
// Aufruf: VG.zeichne(s, {A, nm, darf}); s = Spielstand (siehe vier-gewinnt.html), k = Helfer der Seite.
(function (VG) {
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const $ = q => document.querySelector(q);
  VG.zeichne = function (s, k) {
    const { A, nm, darf } = k;
    const { R, C } = VG;
    const { b, turn, hist, win, line, busy, laeuft, sc } = s;
    Live.zug(laeuft && !win ? turn - 1 : -1);
    const st = $('#status');
    const ich = A.tisch ? darf(turn) : !A.cpu(turn - 1);
    if (!laeuft) st.innerHTML = 'Warte auf den Start …';
    else if (win === 3) st.innerHTML = 'Unentschieden – Brett voll.';
    else if (win) st.innerHTML = `<span class="chip p${win}"></span>${esc(nm(win))} gewinnt!`;
    else st.innerHTML = `<span class="chip p${turn}"></span>${A.tisch && darf(turn) ? 'Du bist dran' : esc(nm(turn)) + ' ' + (busy || A.cpu(turn - 1) ? 'überlegt …' : 'ist dran')}`;
    $('#board').innerHTML = Array.from({ length: C }, (_, c) => {
      const full = VG.reihe(b, c) < 0;
      return `<button class="col" data-c="${c}" ${full || win || busy || !laeuft || !ich ? 'disabled' : ''} aria-label="Spalte ${c + 1}">${Array.from({ length: R }, (_, r) => {
        const i = r * C + c, v = b[i];
        return `<span class="hole">${v ? `<i class="p${v}${i === s.last && Live.viel ? ' drop' : ''}${i === s.last && !win ? ' zuletzt' : ''}${line.includes(i) ? ' win' : ''}" style="--from:${-(r + 1) * 108}%"></i>` : ''}</span>`;
      }).join('')}</button>`;
    }).join('');
    $('#score').innerHTML = `<div><span>${esc(nm(1))}</span><b style="color:var(--red)">${sc[0]}</b></div><div><span>${esc(nm(2))}</span><b style="color:#d9a900">${sc[1]}</b></div><div><span>Unentsch.</span><b>${sc[2]}</b></div>`;
    $('#undo').hidden = A.tisch; $('#undo').disabled = !hist.length || busy;
    s.last = -1;
    $('#play').classList.toggle('over', !!win); $('#board').classList.toggle('wenig', !Live.viel);
    if (win && win < 3 && s.gefeiert !== hist.length) { s.gefeiert = hist.length; if (laeuft) setTimeout(() => Live.konfetti(), 350) } else if (!win) s.gefeiert = -1;
  };
})(window.VG = window.VG || {});
