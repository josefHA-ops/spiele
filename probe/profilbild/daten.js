/* ENTWURF (Josef 26./27.12.2026): 5 Profilbilder je Spiel zum Freischalten. Eigene Zeichnungen, Feld 100×100, sichtbar ist der Kreis.
   Je Bild: [Name, Bedingung, Farbe, zweite Farbe | '', Zeichnung]. Nur die Testversion zeigt sie, in der App ist noch nichts eingebaut. */
import { auge, augen, mund, p, l, k, e, r, t, krone, stern, pixel, wuerfel, kachel } from './bild-zeichnen.js';
import { ALLEIN } from './bild-allein.js';
import { KARTEN } from './bild-karten.js';
import { PARTY } from './bild-party.js';

/* Ziege/Gams/Steinbock: gleicher Kopf, Hörner wachsen */
const gams = (fell, hell, hoerner) => hoerner + p('M24 44Q10 38 8 46 16 58 30 54zM76 44Q90 38 92 46 84 58 70 54z', fell)
  + p('M50 28C34 28 27 40 29 54 31 72 40 88 50 88S69 72 71 54C73 40 66 28 50 28z', fell) + p('M50 32C44 42 44 60 41 74 42 84 46 88 50 88S58 84 59 74C56 60 56 42 50 32z', hell)
  + augen(50, 53, 14, 4.5) + e(50, 78, 6, 4, '#2b1a10');
const karte = (x, y, d, innen) => `<g transform="translate(${x} ${y}) rotate(${d})">${r(-15, -22, 30, 44, 5, '#fffdf7', 'stroke="#0002" stroke-width="1.5"')}${innen}</g>`;

const ERSTE = [
  { spiel: 'Wurm', art: 'level', b: [
    ['Würmchen', 5, '#c5e8a4', '', p('M-20 76Q50 58 120 76V120H-20z', '#7a4b2a') + e(50, 71, 21, 6, '#4e2d17') + p('M37 72V42a13 13 0 0 1 26 0V72q-13 5-26 0z', '#f08a8f') + l('M38 60q12 5 24 0M38 51q12 4 24 0', '#d4666e', 2.5) + augen(50, 39, 5.5, 3.6) + mund(50, 45, 4)],
    ['Schlange', 8, '#ffd97a', '', l('M22 80H74Q86 80 84 70 82 62 70 62H38Q26 62 28 53 30 46 42 46H54', '#2e9d4a', 14) + l('M26 80H72M40 62H68', '#8fdc7f', 4) + e(58, 36, 19, 15, '#2e9d4a') + augen(60, 33, 8, 4) + l('M76 40h10l4-3M86 40l4 3', '#e5383b', 2.5)],
    ['Drache', 12, '#8c1c3a', '#ff8a3d', p('M28 34L18 8 40 24zM72 34L82 8 60 24z', '#ffe08a') + p('M50 20C30 20 21 34 23 50 24 62 30 66 31 76 33 88 42 91 50 91S67 88 69 76C70 66 76 62 77 50 79 34 70 20 50 20z', '#2fae6b') + p('M50 14l5 12H45zM50 26l4 11h-8z', '#ffd23f') + p('M31 72Q50 60 69 72 68 90 50 91 32 90 31 72z', '#8fe3a8') + p('M27 42l17 7q-4 9-11 7-6-3-6-14zM73 42l-17 7q4 9 11 7 6-3 6-14z', '#ffe14d') + r(35, 45, 3.4, 10, 1.6, '#1c1c28') + r(61.6, 45, 3.4, 10, 1.6, '#1c1c28') + k(43, 72, 2.6, '#1b6e43') + k(57, 72, 2.6, '#1b6e43') + p('M38 80l3 7 4-6zM62 80l-3 7-4-6z', '#fff') + l('M37 80q13 5 26 0', '#1b6e43', 2.5)]] },
  { spiel: 'Flucht', art: 'level', b: [
    ['Kitz', 10, '#bfe3f5', '', gams('#c98d58', '#f3dcbc', '') + k(38, 38, 2.4, '#fff') + k(62, 38, 2.4, '#fff') + k(33, 64, 2, '#fff') + k(67, 64, 2, '#fff')],
    ['Gams', 20, '#74b3c9', '', gams('#6d4427', '#f0dcbf', l('M42 32Q40 12 33 11 28 11 29 17M58 32Q60 12 67 11 72 11 71 17', '#2b2320', 5.5))],
    ['Steinbock', 30, '#2b4c7e', '#f4a259', gams('#8a6b52', '#d9c3a5', l('M41 34Q34 6 16 14 4 21 9 42M59 34Q66 6 84 14 96 21 91 42', '#4a3626', 10) + l('M34 15l-4 8M24 13l1 9M14 20l6 6M66 15l4 8M76 13l-1 9M86 20l-6 6', '#b08d68', 2.5)) + p('M43 86q7 14 14 0z', '#8a6b52')]] },
  { spiel: 'Segler', art: 'level', einheit: 'Tore', b: [
    ['Papierflieger', 50, '#8fd0ff', '', p('M12 50L88 20 60 82 46 62z', '#fff') + p('M46 62L88 20 40 56z', '#c9d9ea') + p('M46 62l-1 20 9-12z', '#9fb6cf') + l('M10 72q8-6 14-3M16 84q8-5 14-2', '#fff', 3)],
    ['Drachenflieger', 85, '#ffb38a', '', p('M50 12L-2 46Q24 40 50 48 76 40 102 46z', '#e5383b') + p('M50 12L24 43Q38 42 50 48 62 42 76 43z', '#ffd23f') + l('M50 46L33 72M50 46L67 72M31 72H69', '#3b2f4a', 3) + p('M36 96Q34 74 50 74T64 96z', '#1f5fa8') + l('M40 80L34 72M60 80L66 72', '#1f5fa8', 6) + k(50, 64, 11, '#f6cfa4') + p('M38 63a12 12 0 0 1 24 0z', '#2e9d4a') + augen(50, 67, 4.5, 2) + mund(50, 70, 3)],
    ['Rakete', 130, '#1a1446', '#6a3fb5', stern(20, 30, 1) + stern(82, 62, .9) + stern(26, 74, .6) + k(80, 24, 7, '#ffe9a8') + `<g transform="rotate(28 50 50)">` + p('M42 74Q50 100 58 74z', '#ff8a3d') + p('M46 74Q50 90 54 74z', '#ffe14d') + p('M36 56L22 76 38 72zM64 56L78 76 62 72z', '#e5383b') + p('M50 8C36 22 34 48 38 74H62C66 48 64 22 50 8z', '#f4f6fb') + p('M50 8C44 14 40 22 38 30H62C60 22 56 14 50 8z', '#e5383b') + k(50, 45, 8, '#1f5fa8') + k(50, 45, 5, '#9fe0ff') + '</g>']] },
  { spiel: 'Kisten-Packer', art: 'level', b: [
    ['Kistl', 6, '#f3d9b1', '', r(20, 26, 60, 54, 6, '#c98d4e') + r(20, 26, 60, 10, 5, '#a86f36') + r(20, 70, 60, 10, 5, '#a86f36') + l('M26 40V66M74 40V66', '#a86f36', 3) + augen(50, 49, 11, 4.5) + mund(50, 57, 7)],
    ['Kistenturm', 10, '#9fd6c2', '', r(12, 56, 37, 30, 4, '#1f78d1') + r(51, 56, 37, 30, 4, '#e5383b') + r(31, 23, 38, 31, 4, '#ffc928') + l('M12 66H49M51 66H88M31 33H69', '#0003', 3) + augen(50, 41, 8, 3.6) + mund(50, 46, 5) + augen(30, 73, 7, 3) + augen(70, 73, 7, 3)],
    ['Schatztruhe', 15, '#4b1d6b', '#c2458f', stern(18, 26) + stern(82, 28, .8) + p('M18 46Q18 20 50 20T82 46z', '#8a4b1f') + p('M18 46H82V54H18z', '#3a1c08') + [28, 38, 50, 61, 71].map((x, i) => k(x, 47 + i % 2 * 2, 8, '#ffd23f', 'stroke="#c98a00" stroke-width="1.5"')).join('') + p('M43 38l7-7 7 7-7 10z', '#57e0ff') + r(18, 52, 64, 32, 4, '#a4602c') + r(26, 52, 7, 32, 0, '#ffc928') + r(67, 52, 7, 32, 0, '#ffc928') + r(43, 50, 14, 16, 3, '#ffc928') + k(50, 57, 2.6, '#3a1c08') + l('M31 27V44M69 27V44', '#ffc928', 5)]] },
  { spiel: 'Paare', art: 'level', b: [
    ['Kirschen', 3, '#ffe0e6', '', l('M34 60Q40 30 62 18 60 40 66 62', '#4f8a2e', 4) + p('M62 18Q80 8 88 24 72 32 62 18z', '#5fb346') + k(33, 68, 17, '#d81e3f') + k(67, 70, 17, '#d81e3f') + augen(33, 67, 5.5, 3) + augen(67, 69, 5.5, 3) + mund(33, 73, 4) + mund(67, 75, 4) + k(26, 58, 3, '#ffb3c1') + k(60, 60, 3, '#ffb3c1')],
    ['Sockenpaar', 5, '#a9b8ff', '', [[-14, '#ff7f50'], [22, '#ff7f50']].map(([x, f]) => `<g transform="translate(${x} 0)">` + p('M34 18H58V52L74 66Q82 78 70 84 62 88 54 82L38 68Q34 64 34 56z', f, 'stroke="#fff" stroke-width="2"') + r(32, 15, 28, 11, 4, '#fff') + l('M35 35H57M35 45H57', '#ffe14d', 4) + '</g>').join('')],
    ['Schwanenpaar', 8, '#0f5e8c', '#ff9ec4', p('M-20 77Q15 70 50 76T120 77V120H-20z', '#0b4a70') + l('M30 72Q12 60 20 38 30 16 46 34M70 72Q88 60 80 38 70 16 54 34', '#fff', 9) + p('M8 74Q18 56 46 72 40 84 24 84 12 84 8 74zM92 74Q82 56 54 72 60 84 76 84 88 84 92 74z', '#fff') + p('M45 32l5 12-9-5zM55 32l-5 12 9-5z', '#ff8a1f') + k(41, 31, 1.9, '#1c1c28') + k(59, 31, 1.9, '#1c1c28') + p('M50 66C40 58 40 50 45 50 49 50 50 54 50 54S51 50 55 50C60 50 60 58 50 66z', '#ff4d7e')]] },
  { spiel: 'Merkfolge', art: 'level', einheit: 'Felder', b: [
    ['Goldfisch', 5, '#9be7ee', '', p('M30 50L6 30Q14 50 6 70z', '#ff9f1c') + e(54, 50, 32, 23, '#ff8a1f') + p('M46 28Q56 10 68 30z', '#ffb347') + p('M50 56q-12 4-10 14 12 0 18-10z', '#ffb347') + k(70, 44, 8, '#fff') + k(72, 44, 4, '#1c1c28') + l('M78 57q-5 5-10 3', '#8a3b00', 3) + k(90, 26, 4, '#fff9') + k(84, 14, 2.6, '#fff9')],
    ['Elefant', 9, '#f7c8d8', '', e(20, 44, 18, 24, '#7f90a8') + e(80, 44, 18, 24, '#7f90a8') + e(21, 45, 11, 17, '#e9a7b8') + e(79, 45, 11, 17, '#e9a7b8') + p('M50 16C34 16 27 28 27 42 27 54 36 62 41 62 42 78 42 90 56 90 64 90 66 82 64 78 60 82 57 82 58 62 64 62 73 54 73 42 73 28 66 16 50 16z', '#9aabc2') + l('M43 70q7 3 14 0M43 77q6 3 13 1', '#7f90a8', 2.5) + p('M38 60q-5 8-10 8 1-7 4-12zM62 60q5 8 10 8-1-7-4-12z', '#fff') + augen(50, 42, 12, 4.2)],
    ['Superhirn', 13, '#0b3d5c', '#18c3b0', p('M50 20C40 10 24 16 24 30 12 34 12 52 22 58 20 72 36 80 50 72 64 80 80 72 78 58 88 52 88 34 76 30 76 16 60 10 50 20z', '#ff9db5') + l('M50 20V72M24 30q8 0 11 7M22 58q8 1 11-6M76 30q-8 0-11 7M78 58q-8 1-11-6M38 22q4 5 1 10M62 22q-4 5-1 10', '#d9607f', 3.4) + r(26, 43, 48, 14, 7, '#1c1c28') + k(38, 50, 4.5, '#57e0ff') + k(62, 50, 4.5, '#57e0ff') + p('M52 74l-9 12h7l-3 11 12-15h-7l4-8z', '#ffe14d')]] },
  { spiel: 'Fang', art: 'level', b: [
    ['Apfelkorb', 13, '#d6f0b2', '', l('M24 52Q26 14 50 14T76 52', '#8a5a2b', 6) + k(40, 46, 13, '#e5383b') + k(61, 47, 13, '#7cc043') + l('M41 34q0-5 4-7M62 35q0-5 4-6', '#5a3a1a', 3) + p('M14 52H86L77 86H23z', '#c98d4e') + l('M18 63H82M21 74H79', '#9c6530', 3) + r(11, 48, 78, 9, 4.5, '#a86f36')],
    ['Fanghandschuh', 22, '#86c5a4', '', p('M22 60Q10 46 18 40 26 38 30 48L28 24Q30 14 38 20L41 40 43 16Q50 8 54 17L54 40 60 19Q68 13 71 23L67 46 74 34Q84 32 82 44L74 70Q70 90 50 90 30 88 22 60z', '#a4602c', 'stroke="#6b3a14" stroke-width="2.5" stroke-linejoin="round"') + k(51, 60, 16, '#fff') + l('M41 50q7 10 0 20M61 50q-7 10 0 20', '#e5383b', 2.5)],
    ['Krake', 32, '#0b2f66', '#27a7c9', l('M36 60Q14 62 12 42M42 66Q28 92 12 80M58 66Q72 92 88 80M64 60Q86 62 88 42M50 66V88', '#ff6b8b', 9) + p('M50 12C30 12 24 28 27 44 29 58 36 70 50 70S71 58 73 44C76 28 70 12 50 12z', '#ff6b8b') + augen(50, 42, 10, 5.5) + mund(50, 54, 6) + k(12, 34, 8, '#e5383b') + k(88, 34, 8, '#ffd23f') + k(10, 73, 7, '#7cc043') + k(90, 73, 7, '#ff9f1c')]] },
  { spiel: 'Wortraten', art: 'level', b: [
    ['Bleistift', 3, '#ffe9a6', '', '<g transform="rotate(35 50 50)">' + r(38, 8, 24, 12, 5, '#ff8fa3') + r(38, 18, 24, 7, 0, '#b9c3cf') + r(38, 25, 24, 42, 0, '#2f8fe0') + r(46, 25, 8, 42, 0, '#5fb0f5') + p('M38 67H62L50 92z', '#f3d2a2') + p('M46 83.500H54L50 92z', '#1c1c28') + augen(50, 43, 6, 3) + mund(50, 50, 4) + '</g>'],
    ['Papagei', 6, '#b8e0ff', '', p('M50 12C30 12 22 30 24 52 26 76 36 92 50 92S74 76 76 52C78 30 70 12 50 12z', '#e5383b') + p('M24 52Q20 80 40 88 30 70 32 50zM76 52Q80 80 60 88 70 70 68 50z', '#1f78d1') + p('M28 48Q26 66 32 74 34 60 34 50zM72 48Q74 66 68 74 66 60 66 50z', '#ffd23f') + e(39, 36, 11, 12, '#fff') + e(61, 36, 11, 12, '#fff') + augen(50, 36, 10, 4.2) + p('M41 44Q50 34 59 44 60 56 50 66 40 56 41 44z', '#2b2b38') + l('M50 12q-4-8-10-7M52 12q2-8 9-8', '#e5383b', 4)],
    ['Professor Eule', 10, '#4a2c6e', '#d98cff', p('M50 26C28 26 20 42 22 60 24 80 36 92 50 92S76 80 78 60C80 42 72 26 50 26z', '#a9794c') + p('M50 58C38 58 34 70 36 80 40 88 46 92 50 92S60 88 64 80C66 70 62 58 50 58z', '#ecd3ae') + k(37, 48, 13, '#fff', 'stroke="#ffd23f" stroke-width="3"') + k(63, 48, 13, '#fff', 'stroke="#ffd23f" stroke-width="3"') + augen(50, 48, 12, 5.5) + p('M45 57H55L50 67z', '#ff9f1c') + p('M50 6L90 22 50 36 10 22z', '#1c1c28') + p('M30 28V36Q50 44 70 36V28L50 36z', '#33334a') + l('M84 23V40', '#ffd23f', 3) + k(84, 42, 4, '#ffd23f')]] },
  { spiel: 'Sudoku', art: 'level', b: [
    ['Daruma', 3, '#fbe3c0', '', p('M50 12C28 12 14 32 14 54S28 90 50 90 86 76 86 54 72 12 50 12z', '#d4262f') + p('M50 26C34 26 26 34 26 44S36 58 50 58 74 54 74 44 66 26 50 26z', '#fff3df') + l('M31 34q8-6 14 0M55 34q6-6 14 0', '#1c1c28', 4) + augen(50, 43, 11, 5) + l('M44 52q6 3 12 0', '#1c1c28', 2.6) + t(50, 84, 24, '#ffd23f', '9')],
    ['Ninja', 6, '#b3c0cf', '', k(50, 52, 36, '#26293d') + p('M18 43Q50 33 82 43 84 52 82 60 50 66 18 60 16 52 18 43z', '#f6cfa4') + augen(50, 51, 13, 5) + l('M29 42l13 4M71 42l-13 4', '#26293d', 4) + p('M15 32Q50 18 85 32L84 42Q50 30 16 42z', '#e5383b') + p('M84 34l14-9-3 12 4 9-15-5z', '#e5383b') + r(42, 24, 16, 13, 2, '#f4f6fb') + l('M47.500 24V37M52.500 24V37M42 28.500H58M42 32.500H58', '#8895a8', 1)],
    ['Samurai', 10, '#3a0f1e', '#e8543f', p('M50 30Q26 4 14 8 22 26 36 38zM50 30Q74 4 86 8 78 26 64 38z', '#ffd23f') + p('M18 52Q18 22 50 22T82 52L92 66Q80 72 74 62H26Q20 72 8 66z', '#2a3f7a') + l('M36 28V48M50 23V46M64 28V48', '#5b78c4', 3) + p('M27 52H73V66Q68 88 50 90 32 88 27 66z', '#f6cfa4') + r(20, 47, 60, 8, 3, '#ffd23f') + augen(50, 62, 11, 4) + l('M32 57l12 3M68 57l-12 3', '#1c1c28', 3) + p('M31 71Q50 64 69 71 66 90 50 92 34 90 31 71z', '#a3121f') + l('M41 79H59M43 84H57', '#fff', 2.5) + k(50, 38, 6, '#e5383b')]] },
  { spiel: 'Minenfeld', art: 'level', b: [
    ['Fähnchen', 3, '#cfe8b8', '', p('M-20 82Q50 62 120 82V120H-20z', '#6fae4a') + l('M36 82V16', '#5a3a1a', 6) + p('M39 16L84 32 39 50z', '#e5383b') + p('M39 16L84 32 39 34z', '#ff6a6a') + e(36, 82, 12, 4, '#4c8232')],
    ['Mine', 6, '#ffc27a', '', [0, 45, 90, 135].map(a => `<rect x="46" y="14" width="8" height="78" rx="4" fill="#2b2f3d" transform="rotate(${a} 50 53)"/>`).join('') + k(50, 53, 30, '#3c4256') + e(40, 40, 8, 5, '#7b849f', 'transform="rotate(-35 40 40)"') + `<g fill="#fff">${k(41, 53, 7, '#fff')}${k(59, 53, 7, '#fff')}</g>` + k(42, 54, 3.500, '#1c1c28') + k(58, 54, 3.500, '#1c1c28') + l('M32 43l13 4M68 43l-13 4', '#1c1c28', 3.6) + l('M41 68q9-6 18 0', '#fff', 3)],
    ['Meister-Maulwurf', 10, '#23402b', '#a7c957', p('M16 60a34 34 0 0 1 68 0V120H16z', '#4a4152') + p('M16 44Q16 14 50 14T84 44z', '#ffc928') + r(10, 41, 80, 8, 4, '#e0a100') + k(50, 29, 10, '#e8edf5') + k(50, 29, 6.500, '#fff9c4') + augen(50, 56, 13, 3.6) + e(50, 68, 17, 11, '#d9c2cf') + e(50, 63, 7, 5, '#ff6b8b') + r(46, 74, 8, 8, 2, '#fff') + p('M10 120V94Q10 80 23 80 36 80 36 94V120zM64 120V94Q64 80 77 80 90 80 90 94V120z', '#ffb0c0')]] },
  { spiel: 'Zahlenschieben', art: 'level', b: [
    ['512', 5, '#f7e3d0', '', kachel('512', '#f28b50', '#fff', 27)],
    ['1024', 6, '#c9a7f2', '', kachel('1024', '#7a35c9', '#fff', 22, stern(20, 18, 1) + stern(82, 82, .9))],
    ['2048', 7, '#7a4a00', '#ffd54a', r(14, 38, 72, 50, 12, '#0003') + r(14, 34, 72, 50, 12, '#fff3c4') + r(18, 38, 64, 42, 9, '#f4b400') + t(50, 67, 23, '#fff', '2048') + krone(50, 33, 1.15)]] },
  { spiel: 'Bilderrätsel', art: 'level', b: [
    ['Pixel-Herz', 8, '#e6e9f2', '', pixel(['.rr...rr.', 'rwrr.rrrr', 'rwrrrrrrr', 'rrrrrrrrr', '.rrrrrrd.', '..rrrrd..', '...rrd...', '....d....'], { r: '#e5383b', w: '#ffc2c2', d: '#b3202c' }, 7.6)],
    ['Pixel-Ente', 15, '#7fd6e8', '', pixel(['...yyy....', '..yyyyy...', '..ykyyy...', 'oooyyyy...', '.ooyyyy..y', '...yyyyyyy', '..yyyddyyy', '..yyyyddyy', '..yyyyyyy.', 'bbbbbbbbbb'], { y: '#ffd23f', k: '#1c1c28', o: '#ff8a1f', d: '#e0a100', b: '#2f8fe0' }, 6.8)],
    ['Pixel-Roboter', 25, '#141b3c', '#00b8a9', pixel(['....r....', '....g....', '.ggggggg.', '.gkkkkkg.', 'ggkckckgg', '.gkkkkkg.', '.ggwwwgg.', '...ggg...', '.ggggggg.', '.g.gyg.g.', '...g.g...'], { g: '#c3cee0', k: '#1c2745', c: '#57f0ff', r: '#ff4d6d', w: '#7e8ca8', y: '#ffd23f' }, 6.7)]] },
  { spiel: 'Farben sortieren', art: 'level', b: [
    ['Reagenzglas', 7, '#e3d7f7', '', '<g transform="rotate(14 50 50)">' + p('M37 18H63V74a13 13 0 0 1-26 0z', '#fff') + r(39, 34, 22, 15, 0, '#ffd23f') + r(39, 48, 22, 15, 0, '#ff6b8b') + p('M39 62H61V74a11 11 0 0 1-22 0z', '#2f8fe0') + r(33, 13, 34, 8, 4, '#8f7fb8') + augen(50, 54, 6, 3) + mund(50, 60, 4) + l('M42 27V44', '#fff', 2.5) + '</g>'],
    ['Bunter Becher', 11, '#ffd0a1', '', l('M58 34L72 8H84', '#e5383b', 5) + p('M24 28H76L68 86Q67 90 62 90H38Q33 90 32 86z', '#fff') + p('M27 36H73L71 50H29z', '#8be04e') + p('M29 50H71L69.500 64H30.500z', '#ffd23f') + p('M30.500 64H69.500L67.500 78H32.500z', '#ff8a1f') + p('M32.500 78H67.500L66 87H34z', '#e5383b') + k(26, 28, 12, '#ffb347', 'stroke="#fff" stroke-width="3"') + l('M26 19V37M17 28H35', '#fff', 2)],
    ['Chamäleon', 16, '#5b1a8a', '#ff5fa2', l('M-20 78H120', '#6b3f17', 7) + p('M28 74Q14 62 24 42 38 20 60 26 82 24 90 44 88 56 70 56 66 70 54 74z', '#3ecf6e') + p('M24 42Q38 20 60 26L52 34Q38 32 28 48z', '#ffd23f') + p('M23 52Q36 34 54 40L50 50Q36 48 25 62z', '#ff8a1f') + p('M26 66Q36 54 50 58L52 68Q38 64 32 74z', '#2fa8ff') + l('M28 72Q8 74 10 56 14 44 24 50 28 58 20 60', '#3ecf6e', 6) + l('M42 72v6M62 70v8', '#3ecf6e', 7) + k(70, 40, 10, '#d8ffd0') + k(73, 40, 4.500, '#1c1c28') + l('M74 53Q84 53 89 48', '#1d7a3d', 2.500)]] },

  { spiel: 'Böhmisch Watten', art: 'siege', b: [['Herz-König', 10, '#6b0f2b', '#ff5a6e', krone(50, 32, 1.35) + p('M50 90C22 68 14 54 16 42 18 28 40 26 50 40 60 26 82 28 84 42 86 54 78 68 50 90z', '#fff3f0') + augen(50, 48, 13, 4.5) + p('M50 60Q42 54 32 60 36 70 50 64 64 70 68 60 58 54 50 60z', '#7a4b1f') + mund(50, 70, 5)]] },
  { spiel: 'Kritisch Watten', art: 'siege', b: [['Goldene Schelle', 10, '#2f1a5e', '#8f7bff', p('M50 14C30 14 26 34 26 50V62L14 76H86L74 62V50C74 34 70 14 50 14z', '#ffca28', 'stroke="#c98a00" stroke-width="2.5"') + k(50, 13, 6, '#ffca28', 'stroke="#c98a00" stroke-width="2.5"') + k(50, 83, 8, '#c98a00') + p('M36 28Q32 40 34 58', 'none', 'stroke="#fff3b8" stroke-width="5" stroke-linecap="round"') + augen(52, 46, 10, 4.2) + mund(52, 55, 6) + l('M12 34l-6-5M10 46H3M88 34l6-5M90 46h7', '#fff', 3)]] },
  { spiel: 'Neunerln', art: 'siege', b: [['Neuner-Kugel', 10, '#0c5a3c', '#8fe36b', k(50, 52, 37, '#fff') + p('M14.500 42Q50 28 85.500 42V62Q50 76 14.500 62z', '#ffb400') + k(50, 52, 18, '#fff') + t(50, 62, 28, '#1c1c28', '9') + e(35, 26, 9, 5, '#fff', 'transform="rotate(-30 35 26)"') + e(34, 80, 10, 3, '#0001')]] },
  { spiel: 'Stiche', art: 'siege', b: [['Zauberer', 5, '#1b1f5e', '#7d6bff', stern(16, 30, .9, '#ffe14d') + stern(86, 40, .7, '#ffe14d') + p('M30 52H70V66Q66 96 50 98 34 96 30 66z', '#f6cfa4') + p('M27 62Q38 72 50 68 62 72 73 62 74 88 50 100 26 88 27 62z', '#f4f6fb') + augen(50, 58, 9, 3.6) + e(50, 65, 4.500, 3.500, '#f0b080') + p('M56 4Q40 10 28 48H72Q66 22 56 4z', '#6a35c9') + e(50, 48, 32, 7, '#4f22a3') + p('M28 41Q50 48 71 41L72 48Q50 54 27 48z', '#ffd23f') + stern(50, 28, 1.1, '#ffe14d')]] },
  { spiel: 'Kniffel', art: 'siege', b: [['Feuerwürfel', 5, '#7a1200', '#ffb23d', p('M50 4Q58 20 72 22 70 14 74 10 92 34 84 62 76 94 50 94T16 62Q10 40 24 20 28 28 34 28 44 20 50 4z', '#ff6a1f') + p('M50 22Q56 34 68 38 80 56 72 74 50 92 28 74 20 54 34 40 46 36 50 22z', '#ffd23f') + wuerfel(30, 42, 40, 6, -8)]] },
  { spiel: 'Vier gewinnt', art: 'siege', b: [['Viererkette', 5, '#0a3fae', '#5fd0ff', r(8, 8, 84, 84, 16, '#1650c2') + [[29, 29, 0], [71, 29, 1], [29, 71, 1], [71, 71, 0]].map(([x, y, a]) => k(x, y, 17, a ? '#e5383b' : '#ffd23f', `stroke="${a ? '#a81c26' : '#d19a00'}" stroke-width="3"`) + augen(x, y - 2, 6, 3) + mund(x, y + 5, 4)).join('')]] },
  { spiel: 'Mühle', art: 'siege', b: [['Windmühle', 5, '#ffe7b0', '#f58b54', p('M-20 86Q50 68 120 86V120H-20z', '#5d9c44') + p('M38 44H62L70 86H30z', '#fff6e6', 'stroke="#c9a77a" stroke-width="2"') + p('M34 46Q50 22 66 46z', '#9c3b2e') + p('M43 86V72a7 7 0 0 1 14 0V86z', '#6b3f17') + `<g transform="rotate(20 50 42)">${[0, 90, 180, 270].map(a => `<g transform="rotate(${a} 50 42)">${r(48.500, 6, 3, 36, 1, '#6b3f17')}${r(51, 8, 11, 25, 1.500, '#fff', 'stroke="#6b3f17" stroke-width="2"')}${l('M51 16H62M51 24H62', '#6b3f17', 1.500)}</g>`).join('')}</g>` + k(50, 42, 5, '#6b3f17')]] },
  { spiel: 'Schiffe versenken', art: 'siege', b: [['U-Boot', 5, '#04253f', '#1fa2c4', k(84, 22, 4, '#fff6') + k(76, 12, 2.600, '#fff6') + k(18, 82, 3.500, '#fff6') + l('M52 36V16H64', '#e0a100', 6) + r(40, 30, 26, 18, 6, '#e0a100') + p('M14 40L22 58 14 76Q6 74 8 58 6 42 14 40z', '#c98a00') + e(54, 58, 38, 21, '#ffc928') + k(38, 57, 8, '#8a5a00') + k(38, 57, 5.500, '#9fe8ff') + k(58, 57, 8, '#8a5a00') + k(58, 57, 5.500, '#9fe8ff') + k(77, 57, 6.500, '#8a5a00') + k(77, 57, 4.200, '#9fe8ff') + l('M28 71Q54 80 80 69', '#e0a100', 3)]] },
  { spiel: 'Drei in Reih', art: 'siege', b: [['Kreuz und Kreis', 3, '#005f56', '#ffe27a', `<g transform="translate(34 40) rotate(-8)">${l('M-17-17L17 17M17-17L-17 17', '#e5383b', 15)}${augen(0, -2, 6, 3.200)}${mund(0, 5, 4, '#fff')}</g>` + k(66, 64, 19, '#fff', 'stroke="#1f78d1" stroke-width="12"') + augen(66, 61, 6, 3.200) + mund(66, 68, 5)]] },
  { spiel: 'Mäxle', art: 'siege', b: [['Mäxle-Becher', 5, '#4d0a24', '#ff9a5a', p('M26 12H74L68 58H32z', '#8a4b1f') + r(22, 8, 56, 10, 5, '#b86a30') + l('M30 44H70', '#ffd23f', 4) + augen(50, 30, 10, 4.200) + mund(50, 37, 7) + wuerfel(20, 58, 29, 2, -10) + wuerfel(52, 60, 29, 1, 9, '#fff', '#e5383b')]] },
  { spiel: 'Käsekästchen', art: 'siege', b: [['Käsemaus', 3, '#365c1c', '#ffe45c', k(24, 28, 17, '#9b9fb0') + k(76, 28, 17, '#9b9fb0') + k(24, 28, 10, '#ffb8c8') + k(76, 28, 10, '#ffb8c8') + p('M50 20C30 20 22 38 26 52 32 68 42 74 50 74S68 68 74 52C78 38 70 20 50 20z', '#b9bdcc') + augen(50, 43, 11, 4.500) + e(50, 57, 5, 4, '#ff6b8b') + l('M22 54l12 3M22 63l12-2M78 54l-12 3M78 63l-12-2', '#767b8f', 2) + p('M16 70L84 64V92H16z', '#ffc928') + p('M16 70L84 64V70L16 76z', '#ffe27a') + k(34, 84, 5, '#e0a100') + k(56, 80, 4, '#e0a100') + k(72, 86, 5, '#e0a100')]] },
  { spiel: 'Schwindler', art: 'siege', b: [['Lügennase', 3, '#2a0f45', '#e07bff', p('M44 20C24 20 16 36 18 54 20 74 32 86 44 86S68 74 70 54C72 36 64 20 44 20z', '#f6cfa4') + p('M14 36Q44 26 74 36 74 54 60 54 50 54 45 46 38 54 28 54 14 54 14 36z', '#1c1c28') + k(31, 43, 5.500, '#fff') + k(58, 43, 5.500, '#fff') + k(33, 43, 2.600, '#1c1c28') + k(60, 43, 2.600, '#1c1c28') + r(42, 52, 50, 10, 5, '#e8a96e') + k(90, 57, 6.500, '#e5383b') + l('M34 72q10 7 20-1', '#8a3b2a', 3.500) + p('M20 32Q26 8 46 10 66 10 68 32 44 20 20 32z', '#e5383b')]] },
  { spiel: 'Wortverbot', art: 'siege', b: [['Reißverschluss', 3, '#8a0f2d', '#ffc4d0', k(50, 50, 38, '#ffd23f') + augen(50, 38, 14, 5.500) + l('M29 26q8-6 14-1M71 26q-8-6-14-1', '#8a5a00', 3.500) + r(24, 57, 52, 13, 6.500, '#3c4256') + l('M29 63.500H70', '#e8edf5', 3) + [30, 36, 42, 48, 54, 60].map(x => l(`M${x} 59.500V67.500`, '#e8edf5', 2)).join('') + r(64, 56, 9, 15, 3, '#e5383b') + r(66, 70, 5, 12, 2.500, '#e5383b')]] },
  { spiel: 'Schnellzeichner', art: 'siege', b: [['Farbpalette', 3, '#0e4f63', '#ffcf8a', p('M50 16C24 16 10 34 12 54 14 76 34 88 50 86 60 84 54 72 60 68 70 62 88 72 90 50 90 30 74 16 50 16z', '#e8c08c', 'stroke="#a87840" stroke-width="2.5"') + k(32, 36, 7, '#e5383b') + k(52, 28, 7, '#ffd23f') + k(72, 38, 7, '#2e9d4a') + k(24, 56, 7, '#2f8fe0') + augen(48, 50, 9, 4) + mund(48, 58, 6) + '<g transform="rotate(38 72 72)">' + r(69, 50, 7, 42, 3, '#6b3f17') + r(68, 44, 9, 9, 1, '#b9c3cf') + p('M68 44Q66 34 72.500 26 79 34 77 44z', '#c2458f') + '</g>']] },
  { spiel: 'Schätzmeister', art: 'siege', b: [['Kristallkugel', 3, '#17104a', '#4fd1ff', p('M26 80H74L80 92H20z', '#c98a00') + r(28, 74, 44, 9, 4, '#ffd23f') + k(50, 46, 32, '#7a5cff') + k(50, 46, 32, 'none', 'stroke="#cfc4ff" stroke-width="2.5"') + p('M22 56Q36 44 50 56T78 54Q72 78 50 78 28 76 22 56z', '#b06bff') + t(50, 58, 34, '#fff', '?') + e(35, 28, 8, 5, '#fffc', 'transform="rotate(-35 35 28)"') + stern(70, 32, .8, '#ffe14d') + stern(14, 22, .7) + stern(88, 66, .7)]] }
];
/* Grenzen der 5 Stufen (Josef 27.12.2026): Level, beim Segler Tore, bei Mitspiel-Spielen Siege gegen echte Leute.
   Sie gelten statt der Zahlen in den Zeichnungen. */
export const GRENZEN = {
  'Wurm': [5, 8, 12, 16, 20],
  'Flucht': [10, 20, 30, 40, 50],
  'Segler': [50, 85, 130, 180, 250],
  'Kisten-Packer': [4, 7, 10, 13, 16],
  'Paare': [3, 5, 7, 9, 12],
  'Merkfolge': [7, 10, 14, 18, 25],
  'Fang': [10, 18, 26, 34, 42],
  'Wortraten': [5, 12, 25, 40, 60],
  'Sudoku': [5, 10, 20, 35, 50],
  'Minenfeld': [6, 12, 25, 40, 60],
  'Zahlenschieben': [5, 6, 7, 8, 9],
  'Bilderrätsel': [8, 15, 30, 50, 75],
  'Farben sortieren': [8, 15, 30, 50, 75],
  'Böhmisch Watten': [10, 25, 50, 100, 200],
  'Kritisch Watten': [10, 25, 50, 100, 200],
  'Neunerln': [10, 25, 50, 100, 200],
  'Stiche': [5, 15, 30, 60, 100],
  'Kniffel': [5, 15, 30, 60, 100],
  'Vier gewinnt': [5, 15, 30, 60, 100],
  'Mühle': [5, 15, 30, 60, 100],
  'Schiffe versenken': [5, 15, 30, 60, 100],
  'Mäxle': [5, 15, 30, 60, 100],
  'Drei in Reih': [3, 10, 25, 50, 100],
  'Käsekästchen': [3, 10, 25, 50, 100],
  'Schwindler': [3, 10, 25, 50, 100],
  'Wortverbot': [3, 10, 25, 50, 100],
  'Schnellzeichner': [3, 10, 25, 50, 100],
  'Schätzmeister': [3, 10, 25, 50, 100],
  'Kauderwelsch': [3, 10, 25, 50, 100],
};
/* Kennung des Spiels in der App (S.id) */
const ID = { 'Wurm': 'brezn-wurm', 'Flucht': 'gams-flucht', 'Segler': 'alm-segler', 'Kisten-Packer': 'kistl-packer', 'Paare': 'alm-paare', 'Merkfolge': 'merkfolge',
  'Fang': 'brezn-fang', 'Wortraten': 'wortraten', 'Sudoku': 'sudoku', 'Minenfeld': 'minenfeld', 'Zahlenschieben': 'zahlenschieben', 'Bilderrätsel': 'bilderraetsel',
  'Farben sortieren': 'farbensortieren', 'Böhmisch Watten': 'watten', 'Kritisch Watten': 'kritisch', 'Neunerln': 'neunerln', 'Stiche': 'stiche', 'Kniffel': 'kniffel',
  'Vier gewinnt': 'vier-gewinnt', 'Mühle': 'muehle', 'Schiffe versenken': 'schiffe', 'Mäxle': 'maexle', 'Drei in Reih': 'drei-in-reih', 'Käsekästchen': 'weidezaun',
  'Schwindler': 'schwindler', 'Wortverbot': 'wortverbot', 'Schnellzeichner': 'schnellzeichner', 'Schätzmeister': 'schaetzmeister', 'Kauderwelsch': 'kauderwelsch' };
const NEU = { ...ALLEIN, ...KARTEN, ...PARTY };
export const BILDER = [...ERSTE, { spiel: 'Kauderwelsch', art: 'siege', b: [] }]
  .map(s => ({ ...s, id: ID[s.spiel], b: [...s.b, ...NEU[s.spiel]].map((b, i) => [b[0], GRENZEN[s.spiel][i], ...b.slice(2)]) }));
let nr = 0;
/* fertiges Bild als SVG; der Kreis kommt vom Behälter */
export function svg([name, , f, g, z]) {
  const id = 'pb' + ++nr;
  return `<svg viewBox="0 0 100 100" role="img" aria-label="${name}">${g ? `<defs><radialGradient id="${id}" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="${g}"/><stop offset="1" stop-color="${f}"/></radialGradient></defs>` : ''}<rect width="100" height="100" fill="${g ? `url(#${id})` : f}"/><g transform="translate(50 50) scale(.8) translate(-50 -50)">${z}</g></svg>`;
}
