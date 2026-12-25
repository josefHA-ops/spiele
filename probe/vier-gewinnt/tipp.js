// Vier gewinnt – Lernhilfe ℹ️: Tipp für Spieler am Zug (Sieg, Blocken, Doppel-Drohung, Falle darüber, Mitte).
// Bekommt Brett b, Spieler p (1 oder 2) und Anzahl Züge zuege. Liefert {t, w} oder null.
(function (VG) {
  const { C, ORDER } = VG;
  VG.tipp = function (b, p, zuege) {
    const o = 3 - p;
    const bd = b.slice(), frei = () => ORDER.filter(c => VG.reihe(bd, c) >= 0);
    const siege = pl => frei().filter(c => { const k = VG.reihe(bd, c) * C + c; bd[k] = pl; const w = VG.viererReihe(bd, k); bd[k] = 0; return !!w });
    const sp = c => 'Spalte ' + (c + 1);
    let w = siege(p); if (w.length) return { t: `Gewinne jetzt in ${sp(w[0])}!`, w: 'Mit diesem Stein hast du sofort vier in einer Reihe.' };
    w = siege(o); if (w.length) return { t: `Blocke ${sp(w[0])}!`, w: w.length > 1 ? 'Dein Gegner hat zwei Stellen zum Gewinnen – blocke wenigstens eine.' : 'Sonst hat dein Gegner im nächsten Zug vier in einer Reihe.' };
    const falle = frei().filter(c => { const r = VG.reihe(bd, c); if (r < 1) return false; const k = r * C + c, ob = k - C; bd[k] = p; bd[ob] = o; const x = VG.viererReihe(bd, ob); bd[ob] = 0; bd[k] = 0; return !!x });
    const gut = frei().filter(c => !falle.includes(c));
    for (const c of gut) { const k = VG.reihe(bd, c) * C + c; bd[k] = p; const n = siege(p).length; bd[k] = 0; if (n >= 2) return { t: `Bau dir eine Doppel-Drohung in ${sp(c)}!`, w: 'Danach kannst du an zwei Stellen gewinnen – dein Gegner kann nur eine zumachen.' } }
    for (const c of gut) { const k = VG.reihe(bd, c) * C + c; bd[k] = o; const n = siege(o).length; bd[k] = 0; if (n >= 2) return { t: `Besetz ${sp(c)} – sonst baut dein Gegner eine Doppel-Drohung!`, w: 'Würde dein Gegner dort einwerfen, hätte er zwei Stellen zum Gewinnen.' } }
    if (falle.length) return { t: `Vorsicht: nicht in ${falle.map(sp).join(' oder ')}!`, w: 'Dein Stein dort macht das Feld darüber frei – genau dort würde dein Gegner gewinnen.' };
    if (zuege <= 6 && gut.includes(3)) return { t: 'Nimm dir die Mitte (Spalte 4)!', w: 'Durch die mittlere Spalte laufen die meisten Viererreihen.' };
    return { t: 'Spiel lieber in den mittleren Spalten.', w: 'Steine in der Mitte passen in viel mehr Viererreihen als Steine am Rand.' };
  };
})(window.VG = window.VG || {});
