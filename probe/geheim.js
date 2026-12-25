/* geheim.js – verdeckte Karten am Tisch (Plan 20.12., Punkt 2)
   Die Spiel-Nachrichten laufen über einen öffentlichen Nachrichtendienst. Damit niemand fremde Karten
   mitlesen kann, verschlüsselt der Gastgeber jedem Gast nur dessen eigene Hand (ECDH P-256 + AES-GCM, im Browser eingebaut).
   Geheim.schluessel()        → Promise: eigener öffentlicher Schlüssel (JWK) – wird einmal je Seite erzeugt
   Geheim.zu(jwkFremd, obj)   → Promise {iv, ct}: obj nur für den Besitzer von jwkFremd lesbar
   Geheim.auf(jwkFremd, box)  → Promise obj (oder null, wenn es nicht passt)
   Geheim.geht                → false, wenn der Browser keine Verschlüsselung kann */
(()=>{
const S=window.crypto&&crypto.subtle,ALG={name:'ECDH',namedCurve:'P-256'};
let kp=null,pub=null;const cache=new Map();
const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u)));
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function schluessel(){
  if(!kp){kp=S.generateKey(ALG,false,['deriveKey']).then(async k=>{pub=await S.exportKey('jwk',k.publicKey);return k})}
  await kp;return{kty:pub.kty,crv:pub.crv,x:pub.x,y:pub.y};
}
async function teil(jwk){
  const id=jwk.x+'.'+jwk.y;if(cache.has(id))return cache.get(id);
  const p=(async()=>{await schluessel();const k=await kp;
    const fremd=await S.importKey('jwk',{kty:'EC',crv:'P-256',x:jwk.x,y:jwk.y,ext:true},ALG,false,[]);
    return S.deriveKey({name:'ECDH',public:fremd},k.privateKey,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])})();
  cache.set(id,p);p.catch(()=>cache.delete(id));return p;
}
async function zu(jwk,obj){
  await schluessel();const k=await teil(jwk),iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=await S.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(JSON.stringify(obj)));
  return{iv:b64(iv),ct:b64(ct)};
}
async function auf(jwk,box){
  try{await schluessel();const k=await teil(jwk);
    const pt=await S.decrypt({name:'AES-GCM',iv:unb64(box.iv)},k,unb64(box.ct));
    return JSON.parse(new TextDecoder().decode(pt))}catch(e){return null}
}
window.Geheim={schluessel,zu,auf,geht:!!(S&&window.isSecureContext!==false)};
})();
