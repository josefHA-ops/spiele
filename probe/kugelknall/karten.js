/* Kugelknall: beim ersten Mal ein kleines Bild mit wenigen Wörtern (Josef 1.1.2027: niemand liest die Regeln).
   Je Handy einmal (localStorage 'kugelknall:gesehen'); Antippen schließt. Neues kommt nach und nach, siehe AB. */
(G=>{
const AB={bombe:3,feuer:4,blitz:5,bunt:6},KEY='kugelknall:gesehen';
const hat=(z,von,bis)=>z.g.some(r=>r.some(f=>f>=von&&f<bis));
const LISTE=[
  {id:'figur',text:['Befreie die Figuren!','Triff direkt daneben.'],wenn:z=>hat(z,30,31)},
  {id:'bombe',text:['Bombe','knallt alles rundherum weg'],wenn:z=>hat(z,20,30)},
  {id:'feuer',text:['3 Treffer nacheinander','= Feuerkugel'],wenn:z=>z.lv>=AB.feuer},
  {id:'blitz',text:['Blitz','räumt die ganze Reihe'],wenn:z=>hat(z,10,20)},
  {id:'bunt',text:['Regenbogen','passt zu jeder Farbe'],wenn:z=>[z.jetzt,z.merke,...z.lohn].includes('bunt')},
];
const gesehen=()=>{try{return JSON.parse(localStorage.getItem(KEY))||[]}catch(e){return[]}};
let weg=null;   // gemerkt, damit nicht bei jedem Bild neu gelesen wird
const offen=z=>{weg??=gesehen();return LISTE.find(k=>!weg.includes(k.id)&&k.wenn(z))||null};
function zu(k){weg=[...gesehen(),k.id];try{localStorage.setItem(KEY,JSON.stringify(weg))}catch(e){}}
/* bild(id,x,y,r) zeichnet die Kugel dazu, schrift kommt von der Seite */
function malen(cx,k,WB,WH,bild,schrift){
  const y=WH*.38;
  cx.fillStyle='#000000a8';cx.fillRect(0,0,WB,WH);
  cx.fillStyle='#fffdf7';cx.beginPath();cx.roundRect(30,y,WB-60,190,20);cx.fill();
  bild(k.id,WB/2,y+52,30);
  cx.fillStyle='#1a1a1a';cx.textAlign='center';cx.textBaseline='alphabetic';
  k.text.forEach((t,i)=>{cx.font=`700 ${i?18:21}px Atkinson Hyperlegible Next,system-ui,sans-serif`;cx.fillText(t,WB/2,y+118+i*28)});
  schrift('Antippen',WB/2,y+226,15);
}
G.KnallKarten={AB,offen,zu,malen};
})(typeof window!=='undefined'?window:globalThis);
