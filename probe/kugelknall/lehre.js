/* Kugelknall: Level 1–10 zum Ausprobieren (Josef 1.1.2027). Jedes Neue liegt fertig da und geht mit den ersten Kugeln los,
   aber an der Seite oder hinter einer anderen Farbe: gerade hochschießen bringt nichts, man muss zielen.
   a b c Farbe · # gemischt · A B C Bombe dieser Farbe · X Y Z Blitz dieser Farbe · T Figur · . leer
   oben = Figurenreihe, voll = gemischte Reihen dazwischen (macht das Level länger), unten = die Übung.
   start = die ersten Kugeln in dieser Reihenfolge, geschenk = Spezialkugeln, die schon geladen sind. */
(G=>{
const FIG='##T####T##';
G.KnallLehre=[
 // 1: daneben platzen lassen
 {start:'bb',muster:['bTaaaaaaTb','bbb.c.bbb','aa..cc..aa']},
 // 2: dünnen Stiel abschießen, dann fällt alles
 {start:'aa',muster:['......cc..','.....a...','......a...','....bbbb.','....bTbTb.','....cccc.','....cTbbc.']},
 // 3: Bombe, zweimal
 {start:'aa',oben:FIG,voll:4,unten:['ccccbbbbb','bbbbbccccc','aA.bcb.bc','...cbbc...']},
 // 4: Bombe zündet Bombe
 {start:'aa',oben:FIG,voll:4,unten:['bbbbccccc','ccccccBcbb','bc.cbc.Aa','...bccb...']},
 // 5: Feuerkugel geschenkt
 {start:'ab',geschenk:['feuer','feuer','feuer'],oben:FIG,voll:6,unten:['bbccaabbc','ccaabbccaa','aab...baa']},
 // 6: drei Treffer nacheinander = Feuerkugel
 {start:'abc',oben:FIG,voll:4,unten:['#########','##########','aa.bb.cc.','..........']},
 // 7: Blitz räumt die Reihe
 {start:'aa',oben:FIG,voll:6,unten:['ccccccccc','bbbbbbbbbb','Xcccccccc','a...bb....']},
 // 8: Blitz zündet Bomben
 {start:'aa',oben:FIG,voll:6,unten:['bbbbbbbbb','cBccccccBc','bbbbbbbbX','....cc...a']},
 // 9: Regenbogen geschenkt
 {start:'cb',geschenk:['bunt','bunt','bunt'],oben:FIG,voll:6,unten:['aabbccaab','bbaaccbbaa','.ac.b.ac.']},
 // 10: alles zusammen
 {start:'aab',oben:FIG,voll:8,unten:['bbbccccbb','XccccccccB','a..bb...b','....cc....']},
];
})(typeof window!=='undefined'?window:globalThis);
