/* Grübel-Spiele nach Level (Josef 23.12.): Das Level bleibt, auch wenn ein Lauf vorbei ist; Bestenliste nach Level, dann Punkten.
   In der Datenbank steht dafür EINE Zahl: Level × 100000 + Punkte (Feld punkte – so bleiben die Firestore-Regeln unverändert).
   Ältere Einträge unter 100000 sind reine Punkte mit eigenem Feld level. Klassisches Skript, auch per import/require nutzbar. */
(()=>{
const BASIS=100000;
const BLEIBT=['sudoku','minenfeld','bilderraetsel','farbensortieren','wortraten','merkfolge'];
const LEVEL=[...BLEIBT,'zahlenschieben'];   // Zahlenschieben: bestes Level, das Feld beginnt aber jedes Mal neu
const wert=(lv,p)=>Math.min(99,Math.max(1,lv|0))*BASIS+Math.min(BASIS-1,Math.max(0,p|0));
const zahl=e=>e.punkte>=BASIS?e.punkte:wert(e.level||1,e.punkte);
const lv=w=>Math.floor(w/BASIS),punkte=w=>w%BASIS;
const text=w=>typeof w==='number'&&w>=BASIS?`Level ${lv(w)} (${punkte(w)} P.)`:String(w);
const veraltet=(spiel,w)=>LEVEL.includes(spiel)&&w<BASIS;   // Rekord aus der Zeit vor der Level-Wertung
const seit=e=>e.t&&e.t.toMillis?e.t.toMillis():0;   // seit wann der Eintrag steht: bei Gleichstand bleibt der ältere oben (Josef 27.12.2026)
globalThis.Stufen={BASIS,BLEIBT,LEVEL,wert,zahl,lv,punkte,text,veraltet,seit};
})();
