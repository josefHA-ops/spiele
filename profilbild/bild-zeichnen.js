/* Zeichenhilfen der Profilbilder, Feld 100×100: p Fläche, l Linie, k Kreis, e Ellipse, r Rechteck, t Text, gr Gruppe */
export const auge = (x, y, r = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#1c1c28"/><circle cx="${x + r * .35}" cy="${y - r * .35}" r="${r * .35}" fill="#fff"/>`;
export const augen = (x, y, d = 9, r = 4) => auge(x - d, y, r) + auge(x + d, y, r);
export const mund = (x, y, b = 7, c = '#1c1c28') => `<path d="M${x - b} ${y}q${b} ${b * 1.1} ${b * 2} 0" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
export const p = (d, f, mehr = '') => `<path d="${d}" fill="${f}" ${mehr}/>`;
export const l = (d, s, w = 3) => `<path d="${d}" stroke="${s}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
export const k = (x, y, r, f, mehr = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${mehr}/>`;
export const e = (x, y, a, b, f, mehr = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${mehr}/>`;
export const r = (x, y, b, h, rx, f, mehr = '') => `<rect x="${x}" y="${y}" width="${b}" height="${h}" rx="${rx}" fill="${f}" ${mehr}/>`;
export const t = (x, y, g, f, s) => `<text x="${x}" y="${y}" font-size="${g}" font-weight="800" text-anchor="middle" fill="${f}" font-family="Atkinson Hyperlegible Next,sans-serif">${s}</text>`;
export const krone = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${p('M-16 0L-19-17-8-9 0-21 8-9 19-17 16 0z', '#ffd23f', 'stroke="#c98a00" stroke-width="2" stroke-linejoin="round"')}${k(0, -6, 2.5, '#e5383b')}</g>`;
export const stern = (x, y, s = 1, f = '#fff') => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-7Q1-1 7 0 1 1 0 7-1 1-7 0-1-1 0-7z" fill="${f}"/>`;
export const pixel = (zeilen, farben, g = 7) => { const b = zeilen[0].length, x0 = 50 - b * g / 2, y0 = 50 - zeilen.length * g / 2; return zeilen.map((z, y) => [...z].map((c, x) => farben[c] ? `<rect x="${x0 + x * g}" y="${y0 + y * g}" width="${g + .3}" height="${g + .3}" fill="${farben[c]}"/>` : '').join('')).join('') };
export const wuerfel = (x, y, g, n, dreh = 0, f = '#fff', pf = '#1c1c28') => {
  const P = { 1: [[.5, .5]], 2: [[.27, .27], [.73, .73]], 5: [[.25, .25], [.75, .25], [.5, .5], [.25, .75], [.75, .75]], 6: [[.27, .22], [.27, .5], [.27, .78], [.73, .22], [.73, .5], [.73, .78]] }[n];
  return `<g transform="translate(${x} ${y}) rotate(${dreh} ${g / 2} ${g / 2})">${r(0, 0, g, g, g * .2, f, 'stroke="#0003" stroke-width="1.5"')}${P.map(([a, b]) => k(a * g, b * g, g * .09, pf)).join('')}</g>` };

export const kachel = (zahl, f, sf, g, mehr = '') => r(18, 24, 64, 58, 12, '#0002') + r(18, 20, 64, 58, 12, f) + t(50, 49 + g * .36, g, sf, zahl) + mehr;
export const gr = (tr, z) => `<g transform="${tr}">${z}</g>`;
