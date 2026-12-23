// Schiffe – Spielablauf (Aufstellen, Schießen, Wechsel, Spielende, Speichern)
(function (SV) {
  const A = Ablauf, GAST = () => A.tisch && !A.host;
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const { coord, newPl, nb, randomize, sunk, allSunk, cpuPick } = SV;
const KEY='sv-spiel';
let altMsg='';
const save=()=>{if(GAST())return;if(SV.G.msg&&SV.G.msg!==altMsg&&SV.G.phase!=='setup'){altMsg=SV.G.msg;Live.ereignis(SV.G.msg)}try{localStorage.setItem(KEY,JSON.stringify({G:SV.G,sc:SV.sc}))}catch(e){}};
const schuesse=w=>SV.G.P[1-w].shots.filter(v=>v===1||v===2).length;   // Rekord „schnellster Sieg“: Schüsse des Gewinners
const ON=()=>A.tisch,ME=()=>Math.max(0,A.ich),ZU=()=>ON()&&A.ich<0;   // ZU: schaut nur zu
const nm=i=>A.name(SV.G.map?SV.G.map[i]:i)||'Spieler '+(i+1);
function sync(){if(A.tisch&&A.host)Net.send({t:'state',G:SV.G,score:SV.sc})}
function beginOnline(){SV.G={phase:'setup',mode:'online',map:[0,1],P:[newPl(nm(0)),newPl(nm(1))],who:0,sel:0,hor:true,cur:0,first:A.setup.start,last:-1,msg:'',busy:false,ready:[false,false]};
  A.setup.spieler.forEach((x,i)=>{if(x.art==='cpu'){randomize(SV.G.P[i]);SV.G.ready[i]=true}});save();SV.render();sync()}
function maybeStart(){if(SV.G.ready[0]&&SV.G.ready[1]){SV.G.phase='play';SV.G.cur=SV.G.first||0;SV.G.last=-1;SV.G.msg=nm(SV.G.cur)+' fängt an.';save();setTimeout(cpuOnline,50)}}
function hostShot(sh,i){
  const opp=SV.G.P[1-sh];if(SV.G.phase!=='play'||SV.G.cur!==sh||opp.shots[i]||A.pausiert)return;
  const r=shoot(opp,i);
  if(r==='win')return finish(sh);
  SV.G.msg=`${nm(sh)}: ${coord(i)} – ${r==='miss'?'Wasser':r==='hit'?'Treffer!':r.slice(5)+' versenkt!'}`;
  if(r==='miss')SV.G.cur=1-sh;
  save();SV.render();sync();cpuOnline();
}
function cpuOnline(){   // Computer-Mitspieler am Tisch (z. B. wenn der Gastgeber ihn dazunimmt)
  if(!ON()||!A.host||SV.G.phase!=='play'||!A.cpu(SV.G.cur)||SV.G.cpuT)return;
  SV.G.cpuT=1;setTimeout(()=>{delete SV.G.cpuT;if(SV.G.phase==='play'&&A.cpu(SV.G.cur)&&!A.pausiert)hostShot(SV.G.cur,cpuPick(SV.G.P[1-SV.G.cur]))},A.takt(900));
}
function begin(su){
  if(su.runde===1)SV.sc=[0,0];
  if(ON())return beginOnline();
  const ci=su.spieler.findIndex(x=>x.art==='cpu');
  const map=ci<0?[0,1]:[1-ci,ci];   // im Spiel: 0 = Mensch, 1 = Computer
  SV.G={phase:'setup',mode:ci<0?'2p':'cpu',map,P:[null,null],who:0,sel:0,hor:true,cur:0,first:map.indexOf(su.start),last:-1,msg:'',busy:false};
  SV.G.P=[newPl(nm(0)),newPl(nm(1))];
  if(SV.G.mode==='cpu')randomize(SV.G.P[1]);
  save();SV.render();
}
function setupDone(){
  if(ON()){const m=ME();SV.G.ready[m]=true;
    if(!A.host)Net.send({t:'act',a:'fleet',ships:SV.G.P[m].ships.map(s=>s.cells)});else{maybeStart();save();sync()}
    return SV.render()}
  if(SV.G.mode==='2p'&&SV.G.who===0){SV.G.who=1;SV.G.sel=0;SV.cover(`Handy an ${esc(nm(1))} geben`,`${esc(nm(0))} bitte nicht hinschauen – ${esc(nm(1))} verteilt jetzt die Flotte.`,`Ich bin ${esc(nm(1))}`,SV.render);return}
  SV.G.phase='play';SV.G.cur=SV.G.first||0;SV.G.msg='Tippe auf ein Feld im gegnerischen Meer.';save();
  if(SV.G.mode==='2p')SV.cover(`Handy an ${esc(nm(SV.G.cur))} geben`,'Die Schlacht beginnt.',`Ich bin ${esc(nm(SV.G.cur))}`,SV.render);
  else if(SV.G.cur===1){SV.G.msg=nm(1)+' fängt an …';SV.G.busy=true;SV.render();setTimeout(cpuTurn,A.takt(900))}else SV.render();
}
function shoot(target,i){
  const si=target.at[i];target.shots[i]=si>=0?2:1;SV.G.last=i;SV.G.lsh=1-SV.G.P.indexOf(target);SV.G.sn=(SV.G.sn||0)+1;
  if(si<0)return'miss';
  if(sunk(target,si)){target.ships[si].cells.forEach(c=>nb(c).forEach(j=>{if(!target.shots[j])target.shots[j]=3}));return allSunk(target)?'win':'sunk:'+target.ships[si].n}
  return'hit';
}
function playerShot(i){
  if(SV.G.busy||A.pausiert)return;
  if(ON()){if(ZU()||SV.G.cur!==ME())return;if(!A.host)Net.send({t:'act',a:'shot',i});else hostShot(ME(),i);return}
  const me=SV.G.cur,opp=SV.G.P[1-me],r=shoot(opp,i);
  if(r==='win')return finish(me);
  if(r==='miss'){SV.G.msg=`${coord(i)}: Wasser.`;SV.G.waiting=true}
  else SV.G.msg=r==='hit'?`${coord(i)}: Treffer! Nochmal.`:`${coord(i)}: ${r.slice(5)} versenkt! Nochmal.`;
  if(r==='miss'&&SV.G.mode==='cpu'){SV.G.busy=true;SV.G.waiting=false;SV.G.cur=1;setTimeout(cpuTurn,A.takt(800))}
  save();SV.render();
}
function nextPlayer(){
  SV.G.waiting=false;SV.G.cur=1-SV.G.cur;SV.G.last=-1;SV.G.msg='Du bist dran.';save();
  SV.cover(`Handy an ${esc(nm(SV.G.cur))} geben`,`${esc(nm(1-SV.G.cur))} bitte nicht aufs Brett schauen.`,`Ich bin ${esc(nm(SV.G.cur))}`,SV.render);
}
function cpuTurn(){
  const me=SV.G.P[0],i=cpuPick(me),r=shoot(me,i);
  SV.G.cpuLast=i;
  if(r==='win'){SV.G.busy=false;return finish(1)}
  const h=esc(nm(1));
  SV.G.msg=r==='miss'?`${h} schießt ${coord(i)}: Wasser. Du bist dran.`:r==='hit'?`${h} schießt ${coord(i)}: Treffer …`:`${h} versenkt dein ${r.slice(5)} …`;
  save();SV.render();
  if(r==='miss'){save();setTimeout(()=>{SV.G.busy=false;SV.G.cur=0;save();SV.render()},A.takt(1000))}else setTimeout(cpuTurn,A.takt(900));
}
function finish(w){
  SV.G.phase='over';SV.G.win=w;SV.G.busy=false;SV.sc[w]++;save();SV.render();sync();
  A.ende({sieger:[SV.G.map[w]],verlierer:[SV.G.map[1-w]],extra:{zuege:schuesse(w)}});
}
function fortsetzen(){try{const d=JSON.parse(localStorage.getItem(KEY));if(!d||!d.G||!d.G.P)return false;SV.G=d.G;SV.sc=d.sc||[0,0];SV.G.waiting=false;
    if(SV.G.mode==='cpu'&&SV.G.phase==='play'&&SV.G.cur===1){SV.G.busy=true;setTimeout(cpuTurn,A.takt(900))}else SV.G.busy=false;
    SV.render();sync();if(SV.G.phase==='over')A.ende({sieger:[SV.G.map[SV.G.win]],verlierer:[SV.G.map[1-SV.G.win]],extra:{zuege:schuesse(SV.G.win)}});return true}catch(e){return false}}
  Object.assign(SV, { KEY, save, ON, ME, ZU, nm, sync, schuesse, beginOnline, maybeStart, hostShot, cpuOnline, begin, setupDone, shoot, playerShot, nextPlayer, cpuTurn, finish, fortsetzen });
})(window.SV = window.SV || {});
