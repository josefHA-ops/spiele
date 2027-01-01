/* Looping-Flitzer: Bestzeiten und Geister (Firestore flitzer/<strecke>_<uid>). Ohne Anmeldung oder Netz bleibt alles am Handy. */
async function bereit(){
  const {F,db,auth}=await import('../fb.js');await auth.authStateReady();
  const u=auth.currentUser;return u&&!u.isAnonymous?{F,db,uid:u.uid}:null;
}
let ich='';
async function name(n){
  if(!ich){const d=await n.F.getDoc(n.F.doc(n.db,'users',n.uid));ich=String((d.data()||{}).display||'?').slice(0,20)}
  return ich;
}
window.LfNetz={
  async liste(strecke){
    const n=await bereit();if(!n)return[];
    const r=await n.F.getDocs(n.F.query(n.F.collection(n.db,'flitzer'),n.F.where('strecke','==',strecke)));
    return r.docs.map(d=>d.data()).map(x=>({ich:x.uid===n.uid,name:x.name,zeit:x.zeit/1000,spur:x.spur})).sort((a,b)=>a.zeit-b.zeit);
  },
  async melde(strecke,zeit,spur){
    const n=await bereit();if(!n)return;
    const ref=n.F.doc(n.db,'flitzer',strecke+'_'+n.uid),alt=await n.F.getDoc(ref),ms=Math.round(zeit*1000);
    if(alt.exists()&&alt.data().zeit<=ms)return;
    await n.F.setDoc(ref,{strecke,uid:n.uid,name:await name(n),zeit:ms,spur:JSON.stringify(spur),t:n.F.serverTimestamp()});
  }
};
