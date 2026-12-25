// Drei in Reih – Regeln (Reihen, Feldnamen, freie Felder)
(function (DR) {
const LINES=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const FELD=['oben links','oben Mitte','oben rechts','Mitte links','Mitte','Mitte rechts','unten links','unten Mitte','unten rechts'];
const linie=(bd,p)=>LINES.find(l=>l.every(i=>bd[i]===p))||null;
const frei=bd=>bd.map((v,i)=>v?-1:i).filter(i=>i>=0);
  Object.assign(DR, { LINES, FELD, linie, frei });
})(window.DR = window.DR || {});
