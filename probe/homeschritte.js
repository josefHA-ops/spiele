/* „App aufs Handy“: nummerierte Schritte, was man nacheinander antippt (Josef 25.12.2026: keine langen Sätze).
   Benutzt von einfuehrung.js auf blauem Grund. hilfe.html hat dieselben Schritte als Liste.
   Ab iOS 26 steckt „Teilen“ in Safari hinter den drei Punkten, davor ist es direkt zu sehen. */
export const ios = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const altesIos = () => ios() && +(/Version\/(\d+)/.exec(navigator.userAgent) || [0, 26])[1] < 26;
const bild = (innen, strich = '#10233a') => `<svg viewBox="0 0 24 24" fill="none" stroke="${strich}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${innen}</svg>`;
const punkte = hoch => bild([5, 12, 19].map(n => `<circle cx="${hoch ? 12 : n}" cy="${hoch ? n : 12}" r="2" fill="#10233a" stroke="none"/>`).join(''));
const TEILEN = bild('<path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 11v9h14v-9"/>', '#1a73e8');
const MEHR = bild('<circle cx="12" cy="12" r="9"/><path d="M8 10.5l4 4 4-4"/>');
const PLUS = bild('<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/>');
const HAKEN = bild('<path d="M5 13l4 4L19 7"/>', '#1e8e4a');
const CSS = `
.homes{list-style:none;margin:0 0 12px;padding:0;text-align:left}
.homes li{display:grid;grid-template-columns:28px 48px 1fr;gap:12px;align-items:center;min-height:60px;border:0;font:600 19px/1.25 Atkinson Hyperlegible Next,system-ui,sans-serif}
.homes small{font-size:16px;opacity:.85}
.homes b{flex:none;width:28px;font-size:24px;text-align:center}
.homes svg{width:48px;height:48px;box-sizing:border-box;background:#fff;border-radius:14px;padding:8px}`;
export function schritte(art) {
  if (!document.getElementById('homes-css')) { const s = document.createElement('style'); s.id = 'homes-css'; s.textContent = CSS; document.head.appendChild(s) }
  const L = art === 'iphone'
    ? [...(altesIos() ? [] : [[punkte(false), 'Drei Punkte']]), [TEILEN, 'Teilen'], ...(altesIos() ? [] : [[MEHR, 'Mehr']]), [PLUS, 'Zum Home-Bildschirm'], [HAKEN, 'Hinzufügen']]
    : [[punkte(true), 'Drei Punkte<br><small>rechts oben</small>'], [PLUS, 'Installieren und Verknüpfung erstellen'], [HAKEN, 'Installieren']];
  return `<ol class="homes">${L.map(([s, t], i) => `<li><b>${i + 1}</b>${s}<span>${t}</span></li>`).join('')}</ol>`;
}
