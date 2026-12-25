// Welten – Fang: Landschaft des Themas und die Hauptfigur mit Korb (nimmt die Figur aus der Flucht)
(()=>{
if(!window.Themen||!Themen.an||!window.Welt||!Welt.flucht)return;
const F=Welt.flucht;
function figur(cx,x,boden,t,laeuft){const GF={GX:x-17,GB:30,GH:44,GHD:22};cx.save();cx.translate(x,boden-6);cx.scale(1.25,1.25);cx.translate(-x,-(boden-6));
  F.held(cx,{y:boden-50,duck:false,boden:true,weg:x,steht:!laeuft},t,GF);cx.restore();
  cx.fillStyle='#b98a52';cx.beginPath();cx.moveTo(x-32,boden-16);cx.lineTo(x+32,boden-16);cx.lineTo(x+24,boden+3);cx.lineTo(x-24,boden+3);cx.closePath();cx.fill();
  cx.strokeStyle='#5a3a1c';cx.lineWidth=1.8;cx.stroke();for(let k=-18;k<=18;k+=9){cx.beginPath();cx.moveTo(x+k,boden-15);cx.lineTo(x+k*.8,boden+2);cx.stroke()}}
Welt.fang={hinten:(cx,WB,WH,BOD,t)=>F.hinten(cx,WB,WH,BOD,0,t,1),figur};
})();
