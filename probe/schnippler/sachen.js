/* Schnippler: was in welchem Thema fliegt und durchgeschnitten wird (nur Sachen und Essen, keine Tiere). Verboten ist überall die Bombe. */
(()=>{
const S={
  alm:'🥨 🧀 🍎 🌭 🥒',see:'🍉 🍦 🍋 🏐 🍑',herbst:'🎃 🍎 🌽 🍄 🌰',fruehling:'🍓 🌷 🍋 🌼 🥝',japan:'🍣 🍙 🍡 🍥 🍊',
  piraten:'🍌 🥥 🍋 🪙 💎',weltraum:'🪐 🌙 ⭐ ☄️ 🌍',western:'🌶️ 🌵 🌽 🥾 🪙',dschungel:'🍌 🥥 🍍 🥭 🥝',unterwasser:'🐚 🫧 🪸 💎 🌿',
  ritter:'🍗 🍞 🍎 🛡️ 👑',dinos:'🥚 🌿 🍈 🦴 🥥',bauernhof:'🥕 🍅 🥚 🌽 🥔',zirkus:'🎈 🍿 🍭 🎟️ 🥜',fasching:'🍩 🎈 🎁 🍬 🎉',
  arcade:'🍒 🍓 🍊 💾 📼',italien:'🍕 🍅 🍋 🫒 🍦',wueste:'🌵 🏺 🍈 🍋 💎',maerchen:'🍄 🍎 🔮 ✨ 🎁',comic:'💥 💬 ⚡ ❓ 📦',
  suess:'🍩 🍭 🍬 🍫 🧁',camping:'🌭 🍄 🌲 🔦 🥫',roboter:'🔋 ⚙️ 💡 🔩 📦',baeckerei:'🥨 🥐 🍞 🧁 🥖',polar:'❄️ 🧊 ⛄ 🍧 🧤',
  krimi:'🔍 🗝️ 💎 📰 🎩',bahn:'🎫 🍎 🧳 ⏰ 🧢',wikinger:'🍗 🍞 🛡️ 🔔 👑',safari:'🍌 🥥 🍉 🥭 🌿',hawaii:'🥥 🍍 🥭 🌺 🍉',
  zauberschule:'🧪 🔮 📚 ✨ 🕯️',bergwerk:'💎 🪙 🪨 🥕 🔦',mexiko:'🌮 🌶️ 🥑 🍋 🪅',disco:'🪩 🍹 🎵 🎧 🕶️',spielzeug:'🧩 🎲 🪀 🎁 🧸',
  eulen:'🌰 🍄 🫐 🍂 🌙',stadt:'🍔 🍩 ☕ 🍟 🥤'};
const id=window.Themen?Themen.id:'alm';
window.Sachen={alle:S,liste:(S[id]||S.alm).split(' '),bombe:'💣'};
})();
