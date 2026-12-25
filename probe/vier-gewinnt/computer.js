// Vier gewinnt – Computergegner in drei Stufen (Leicht, Mittel, Schwer). Rechnet nur, zeichnet nichts.
(function (VG) {
  const { C, R, ORDER } = VG;
  function evalWin(a, p) {
    let m = 0, o = 0; for (const v of a) { if (v === p) m++; else if (v) o++ }
    if (m && o) return 0; if (m === 3) return 6; if (m === 2) return 2; if (o === 3) return -7; if (o === 2) return -2; return 0;
  }
  function evaluate(bd, p) {
    let s = 0; for (let r = 0; r < R; r++) if (bd[r * C + 3] === p) s += 3; else if (bd[r * C + 3]) s -= 3;
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const er = r + 3 * dr, ec = c + 3 * dc; if (er < 0 || er >= R || ec < 0 || ec >= C) continue;
      s += evalWin([0, 1, 2, 3].map(k => bd[(r + k * dr) * C + c + k * dc]), p);
    }
    return s;
  }
  function negamax(bd, d, a, be, p, n) {
    if (n === R * C) return 0;
    if (d === 0) return evaluate(bd, p);
    for (const c of ORDER) { const r = VG.reihe(bd, c); if (r < 0) continue; const i = r * C + c; bd[i] = p; const w = VG.viererReihe(bd, i); bd[i] = 0; if (w) return 100000 + d }
    let best = -1e9;
    for (const c of ORDER) { const r = VG.reihe(bd, c); if (r < 0) continue; const i = r * C + c; bd[i] = p;
      const v = -negamax(bd, d - 1, -be, -a, 3 - p, n + 1); bd[i] = 0;
      if (v > best) best = v; if (v > a) a = v; if (a >= be) break }
    return best;
  }
  // Wählt die Spalte für Spieler p. lvl 0–2 = Stufe Leicht/Mittel/Schwer; zuege = Anzahl bisheriger Züge
  VG.zugComputer = function (b, p, lvl, zuege) {
    const depth = [0, 2, 5, 7][lvl], bd = b.slice(), free = ORDER.filter(c => VG.reihe(bd, c) >= 0);
    if (lvl === 1 && Math.random() < .35) return free[Math.random() * free.length | 0];
    let best = -1e9, pick = free[0];
    for (const c of free) { const r = VG.reihe(bd, c), i = r * C + c; bd[i] = p;
      const v = VG.viererReihe(bd, i) ? 1e6 : -negamax(bd, depth - 1, -1e9, 1e9, 3 - p, zuege + 1); bd[i] = 0;
      if (v > best) { best = v; pick = c } }
    return pick;
  };
})(window.VG = window.VG || {});
