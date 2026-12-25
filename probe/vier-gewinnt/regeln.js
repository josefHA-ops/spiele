// Vier gewinnt – Spielregeln und Brett. Keine Anzeige, kein Computer.
// Brett = Liste mit 42 Feldern (6 Zeilen × 7 Spalten), 0 leer, 1 Rot, 2 Gelb. Feld i = Zeile·7 + Spalte.
(function (VG) {
  VG.R = 6;
  VG.C = 7;
  // Reihenfolge, in der der Computer Spalten prüft: Mitte zuerst
  VG.ORDER = [3, 2, 4, 1, 5, 0, 6];
  // Unterste freie Zeile in Spalte c, oder -1 wenn voll
  VG.reihe = (bd, c) => { for (let r = VG.R - 1; r >= 0; r--) if (!bd[r * VG.C + c]) return r; return -1 };
  // Liefert die 4+ Felder einer Viererreihe durch Feld i, sonst null
  VG.viererReihe = (bd, i) => {
    const { R, C } = VG;
    const p = bd[i], r = i / C | 0, c = i % C;
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const cells = [i];
      for (const s of [1, -1]) { let rr = r + dr * s, cc = c + dc * s; while (rr >= 0 && rr < R && cc >= 0 && cc < C && bd[rr * C + cc] === p) { cells.push(rr * C + cc); rr += dr * s; cc += dc * s } }
      if (cells.length >= 4) return cells;
    }
    return null;
  };
})(window.VG = window.VG || {});
