/* Zu einer Stelle springen (Josef 23.12.2026: bei sowas immer): ungefähr mittig in den Bildschirm scrollen und 3 Sekunden golden einrahmen.
   ziel = Auswahl der Stelle, fertig = Auswahl von etwas, das erst nachgeladen wird (darauf wird gewartet, sonst verrutscht die Mitte). */
const CSS = '.hinzeigen{outline:4px solid #e8b100;outline-offset:6px;border-radius:14px;box-shadow:0 0 18px 6px #ffd54a99}';

export async function hinzeigen(ziel, fertig) {
  if (!document.getElementById('hinzeigen-css')) {
    const s = document.createElement('style'); s.id = 'hinzeigen-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  const warte = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; fertig && i < 40 && !document.querySelector(fertig); i++) await warte(100);
  const mitte = () => { const el = document.querySelector(ziel); if (el) el.scrollIntoView({ block: el.offsetHeight > innerHeight * .8 ? 'start' : 'center' }); return el };
  const el = mitte(); if (!el) return;
  el.classList.add('hinzeigen');
  await warte(400); mitte();   // Abschnitte darüber laden teils später nach
  await warte(2600); el.classList.remove('hinzeigen');
}
