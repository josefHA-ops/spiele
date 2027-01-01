/* Testversion: fertige Spielsituationen zum Ausprobieren (Josef 25.12.2026). Aufruf: <spiel>.html?lage=<Name>, Link in testliste.json.
   Läuft vor den Skripten der Seite und legt den Spielstand hin, als wäre man mitten im Spiel. Neu laden = Situation von vorne.
   Neue Lage: Eintrag in LAGEN (Name → Funktion). Nur in der Testversion, der echte Spielstand bleibt unberührt. */
(() => {
  const lage = new URLSearchParams(location.search).get('lage'); if (!lage) return;
  const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } }, set: (k, v) => localStorage.setItem(k, JSON.stringify(v)) };
  const ich = ((ls.get('konto') || {}).display || ls.get('net-name') || 'Du').slice(0, 14);
  /* Aufstellung wie nach „Los!“: ich zuerst, dann die Computer */
  function laeuft(id, cpus, regeln) {
    ls.set('net-' + id, null);
    ls.set('ablauf:' + id, { phase: 'spiel', tisch: null, setup: { spieler: [{ id: 'L0', name: ich, art: 'mensch' }, ...cpus.map((name, i) => ({ id: 'c' + i, name, art: 'cpu', stufe: 1 }))], regeln, start: 0, tisch: false, runde: 1, lauf: 'lage' + Date.now().toString(36) } });
  }
  const E = 0, G = 1, H = 2, S = 3, k = (s, r) => ({ s, r });   // Karten: r 0 = Siebener … 6 = Max (König), 7 = Sau
  function neunerln(haende, oben, mehr) {
    laeuft('neunerln', ['Hans', 'Resi'], { konter: true, strafe: 2, extrem: true });
    const weg = [...haende.flat(), ...oben].map(c => c.s + '-' + c.r), rest = [];
    for (let s = 0; s < 4; s++) for (let r = 0; r < 8; r++) if (!weg.includes(s + '-' + r)) rest.push(k(s, r));
    for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]] }
    ls.set('nn-game', { n: 3, names: [ich, 'Hans', 'Resi'], human: [true, false, false], konter: true, extrem: true, strafe: 2, dealer: 2, round: 1, wins: [0, 0, 0],
      hands: haende, pile: oben, stock: rest, wish: null, pen: 0, penK: false, penZu: false, sub: null, drew: false, drawn: null, phase: 'play', turn: 0, msg: '', last: null,
      klopf: [false, false, false], vg: null, vgz: [0, 0, 0], ...mehr });
  }
  /* Startseite: Fenster der Anmeldung nur zum Ansehen, ein Tipp auf einen Knopf schließt es wieder */
  function ansehen(was) {
    const u = setInterval(() => {
      if (!window.Konto || !Konto.ready || !Konto.zeige) return;
      clearInterval(u); Konto.zeige[was]();
      const h = document.createElement('p'); h.className = 'or'; h.textContent = '🧪 Nur zum Ansehen. Ein Tipp auf den Knopf schließt es.'; document.querySelector('#konto .in').append(h);
      document.getElementById('konto').addEventListener('click', e => { if (e.target.closest('[data-google]')) { e.stopImmediatePropagation(); e.preventDefault(); location.replace('./') } }, true);
    }, 100); setTimeout(() => clearInterval(u), 15000);
  }
  const LAGEN = {
    /* Kurze Einführung wie bei einem neuen Account, danach die Tipps. Ändert nichts Echtes. */
    'einfuehrung'() {
      ls.set('tipps', null);
      const u = setInterval(() => {
        if (!window.Konto || !Konto.ready || !Konto.user) return;
        clearInterval(u); import(new URL('einfuehrung.js', location.href)).then(m => m.testen('neu'));
      }, 100); setTimeout(() => clearInterval(u), 15000);
    },
    /* Nur die Tipps, alle wieder von vorne */
    'tipps'() { ls.set('tipps', { da: {} }) },
    'anmelden'() { ansehen('anmelden') },
    'google-verbinden'() { ansehen('verbinden') },
    /* Mäxle: ich bin gleich mit Würfeln dran */
    'maexle-wuerfeln'() {
      laeuft('maexle', ['Hans', 'Resi'], {});
      ls.set('mx-spiel', { z: { n: 3, max: 6, leben: [6, 6, 6], turn: 0, phase: 'wurf', ansage: null, seq: 0, sieger: -1 }, W: {} });
    },
    /* Resi legt gleich die Herz-7 auf den Max: ich muss 6 ziehen, obwohl ich zwei Siebener habe */
    'herz7-ich-ziehe'() { neunerln([[k(E, 0), k(S, 0), k(G, 4), k(S, 5)], [k(E, 3), k(G, 5), k(S, 4)], [k(H, 0), k(E, 4), k(G, 1), k(S, 6)]], [k(H, 4), k(H, 6)],
      { turn: 2, pen: 4, penK: true, last: { p: 1, c: k(H, 6) }, msg: 'Hans legt den Herz-Max – Resi muss 4 ziehen oder die Herz-7 legen' }) },
    /* Ich habe die Herz-7: Hans muss danach 6 ziehen, obwohl er eine Siebener hat */
    'herz7-ich-lege'() { neunerln([[k(H, 0), k(E, 4), k(G, 1), k(S, 5)], [k(E, 0), k(E, 3), k(G, 5), k(S, 4)], [k(G, 4), k(E, 5), k(S, 6)]], [k(H, 4), k(H, 6)],
      { pen: 4, penK: true, last: { p: 2, c: k(H, 6) }, msg: 'Resi legt den Herz-Max – du musst 4 ziehen oder die Herz-7 legen' }) },
    /* Watten mit echten Karten: nur mitschreiben, kurz vor Schluss */
    'watten-block'() {
      ls.set('net-watten', null);
      ls.set('ablauf:watten', { phase: 'spiel', tisch: null, setup: { spieler: [ich, 'Mitspieler 1', 'Mitspieler 2'].map((name, i) => ({ id: 'L' + i, name, art: 'mensch' })),
        regeln: { art: 'block' }, start: 1, tisch: false, runde: 1, lauf: 'lage-watten' } });
      ls.set('buch-gesendet', [...(ls.get('buch-gesendet') || []).filter(x => x !== 'lage-watten'), 'lage-watten']);   // Probe-Ergebnis nicht ins echte Spielebuch
      ls.set('wa-block', { names: [ich, 'Mitspieler 1', 'Mitspieler 2'], first: 0, start: 20,
        runden: [{ herz: true, st: [3, 2, 0] }, { herz: false, st: [2, 1, 2] }, { herz: true, st: [4, 1, null] }], cur: { herz: false, st: [-1, -1, -1] } });
    },
    /* Kauderwelsch zu viert an einem Handy, Beenden ist schon gedrückt: noch 2 Sätze, dann kommt das Fenster */
    'kauderwelsch-schluss'() {
      const namen = [ich, 'Resi', 'Hans', 'Vroni'];
      ls.set('net-kauderwelsch', null);
      ls.set('ablauf:kauderwelsch', { phase: 'spiel', tisch: null, setup: { spieler: namen.map((name, i) => ({ id: 'L' + i, name, art: 'mensch' })), regeln: { edition: 'familie' }, start: 0, tisch: false, runde: 1, lauf: 'lage-kauderwelsch' } });
      ls.set('buch-gesendet', [...(ls.get('buch-gesendet') || []).filter(x => x !== 'lage-kauderwelsch'), 'lage-kauderwelsch']);
      ls.set('party-kauderwelsch', { rest: 0, z: { punkte: [2, 1, 2, 0], phase: 'raten', edition: 'familie', boss: 2, war: [2, 2, 1, 1], endet: 1, aus: null, satz: { id: 'F15', kaputt: 'Daasch Tept Ehrb Är' },
        g: { loesung: 'Da steppt der Bär', tipps: ['Hier ist richtig was los.', 'Zottelig, tanzt aber besser als du.'] } } });
    },
    /* Stiche, letzte Runde mit 15 Karten: ich sage an (16 Knöpfe, muss auf kleine Handys passen) */
    'stiche-15'() {
      laeuft('stiche', ['Hans', 'Resi'], { hook: false });
      const d = []; for (let s = 0; s < 4; s++) for (let v = 1; v <= 13; v++) d.push({ s, r: v });
      ls.set('sp-game', { n: 3, names: [ich, 'Hans', 'Resi'], human: [true, false, false], round: 15, max: 15, v2: 1, hook: false, dealer: 2, turn: 0, leader: 0, phase: 'bid',
        hands: [0, 1, 2].map(i => d.filter((_, j) => j % 3 === i).slice(0, 15)), bids: [null, null, null], won: [0, 0, 0], trick: [], trump: { s: 2, r: 5 }, ts: 2,
        hist: [], msg: '' });
    },
    /* Minenfeld kurz vor Schluss: fast alles offen, ein Tipp auf ein verdecktes Feld trifft meist eine Mine */
    'minenfeld-knall'() {
      const w = 7, h = 8, minen = [1, 5, 16, 24, 31, 38, 47, 54], zu = [...minen, 8, 40];
      const f = { w, h, m: minen.length, k: 0, mine: [...Array(w * h)].map((_, i) => +minen.includes(i)), offen: [...Array(w * h)].map((_, i) => +!zu.includes(i)), flagge: Array(w * h).fill(0) };
      ls.set('solo-lauf:minenfeld', { id: 'lage' + Date.now().toString(36), level: 1, punkte: 46, stand: { lv: 1, p: 46, f }, t: Date.now() });
    },
    /* Kisten-Packer: gespeicherter Lauf von gestern auf Level 9, Kistl fast voll („Weiterspielen“, dann ist bald Schluss) */
    'kistl-weiter'() {
      const feld = Array.from({ length: 20 }, (_, y) => Array.from({ length: 10 }, (_, x) => y < 6 || x === 0 ? null : 'LJSZT'[(x + y) % 5]));
      const O = [[1, 0], [2, 0], [1, 1], [2, 1]];
      const stand = { feld, beutel: [], level: 9, reihen: 80, score: 40000, acc: 0, tot: false, ev: null, blitz: null, fallMs: 280, naechst: 'O', akt: { typ: 'O', zel: O, x: 3, y: 0 } };
      ls.set('solo-lauf:kistl-packer', { id: (Date.now() - 864e5).toString(36) + 'lage', level: 9, punkte: 40000, stand, t: Date.now() - 864e5 });
    },
    /* Kniffel: gleich am Würfeln, allein */
    'kniffel-wuerfeln'() {
      ls.set('ablauf:kniffel', null); ls.set('net-kniffel', null); ls.set('ablauf-allein:kniffel', { leute: [{ id: 'L0', name: ich }], cpus: [], reihe: [], start: 'L0' });
      ls.set('regeln-kniffel', { modus: 'digital', tipps: true });
      const u = setInterval(() => { const b = document.querySelector('#ablauf .los'); if (b) { clearInterval(u); b.click() } }, 100); setTimeout(() => clearInterval(u), 8000);
    },
    /* Kugelknall: Level 15 „Kettenreaktion“, die Seite baut das leere Feld selbst auf */
    'kugelknall-5'() {
      ls.set('solo-lauf:kugelknall', { id: 'lage' + Date.now().toString(36), level: 15, punkte: 0, stand: { lv: 15, pkt: 0, g: [], tot: false }, t: Date.now() });
    }
  };
  if (LAGEN[lage]) LAGEN[lage](); else console.warn('Unbekannte Lage', lage);
})();
