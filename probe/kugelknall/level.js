/* Kugelknall: gebaute Level (Josef 1.1.2027). Reihen abwechselnd 10 und 9 Zeichen.
   . leer   # bunt gemischt   a b c feste Farbe (je Level ausgelost)   T Figur in der Blase (alle frei = geschafft)
   Jedes 5. Level ist ein besonderes: abwechselnd Kettenreaktion (viele Blitze und Bomben) und Große Rettung (viele Figuren). */
(G=>{
const MUSTER=[   // mindestens zwei Figuren ganz oben: die fallen nicht von selbst, man muss sich durchgraben
 ['##T####T##','#########','####T#####','.#######.'],                                       // zum Reinkommen
 ['#T######T#','#########','###.TT.###','#########','.########.','..##T##..','...####...','....#....'], // Pyramide
 ['.#T####T#.','#########','ab######ba','ab##T##ba','.ab####ba.','.ab###ba.','..ab##ba..','...aba...'], // Herz
 ['#T##..##T#','####.####','##..##..##','#T#.#.#T#','###.##.###','.##.#.##.','....##....'],             // Inseln
 ['T########T','#########','##......##','#########','##T.....##','#########','.########.'],             // Schlange
 ['aabTaaTbaa','abb###bba','bb######bb','b##T#T##b','aabb##bbaa','.aabbbaa.'],                          // Teppich
 ['T##a##a##T','.##aaa##.','.##b##b##.','.#b.T.b#.','.##b##b##.','.###a###.','...#aa#...'],             // Raute mit Loch
 ['T########T','####T####','###....###','##.....##','###....###','.##...##.','.#......#.'],             // Bogen
 ['#T#.TT.#T#','#########','aabbccbbaa','###a#a###','bbaaccaabb','.#.#.#.#.'],                          // Krone
 ['T#.##.##.T','#########','##.#TT#.##','##.##.###','#.##..##.#','#..#.#..#'],                          // Regen
 ['#T######T#','aa#####aa','#bb####bb#','#b#T#T#b#','##########','.#cc#cc#.','..#cccc#..'],             // Gesicht
 ['cT#....#Tc','cc#####cc','.cc#TT#cc.','..ccbcc..','.cc#TT#cc.','cc#...#cc','c#......#c'],             // Kreuz
];
const KETTE=['T###TT###T','#########','##########','##T###T##','##########','#########','.########.'];
const RETTUNG=['T##T##T##T','#########','#T##TT##T#','#########','##T####T##','#########','.###..###.'];
/* Kugeln je Level ab 11: mit einem Computer-Spieler nachgerechnet (1–10 sind Übungslevel, lehre.js) */
const KUGELN=[30,30,30,30,30,30,30,30,30,30,25,22,18,22,15,24,23,22,32,32,38,47,31,32,28,35,35,32,35,44,37,33,44,48,39,51,53,47,42,41];
/* Mischung je Level, so ausgesucht, dass keins nach drei Schüssen vorbei ist */
const SAAT=[4,8,19,9,8,3,10,5,12,12,13,6,13,1,19,3,21,16,15,4,3,15,18,6,5,0,21,14,6,11,5,14,11,3,15,1,9,7,2,7];
const HOECHST=40;   // danach kommen 21 bis 40 immer wieder
const nr=n=>n<=HOECHST?n:21+(n-1)%20;
const art=n=>n<=10||n%5?'':n%10?'kette':'rettung';
function muster(n){
  n=nr(n);if(art(n))return art(n)==='kette'?KETTE:RETTUNG;
  const i=n-11-(Math.floor(n/5)-2),m=MUSTER[i%MUSTER.length],rund=i>=MUSTER.length;   // Besondere zählen nicht mit
  const um=rund?m.map(z=>[...z].reverse().join('')):m;   // zweite Runde: gespiegelt und dicker
  return rund&&um.length<8||um.length<7?[um[0],'#########','##########',...um.slice(1)]:um;
}
G.KnallLevel={MUSTER,KETTE,RETTUNG,KUGELN,SAAT,nr,art,muster};
})(typeof window!=='undefined'?window:globalThis);
