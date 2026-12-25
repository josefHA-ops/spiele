/* Einladung im falschen Browser geöffnet (Josef 25.12.2026): Die Google-Anmeldung klappt am Handy sicher nur in Safari und Chrome.
   Welcher Browser einen Link öffnet, bestimmt das Handy – hier wird nur erkannt, wo wir sind, und der Weg hinüber gebaut.
   Benutzt von konto.js (inviteFlow). Am Computer und in der installierten App passiert nichts. */
import { ios } from './homeschritte.js';
const FREMD_IOS = /FxiOS|Focus|EdgiOS|OPiOS|OPT\/|OPX\/|DuckDuckGo|Ddg\/|Brave|YaBrowser|GSA\/|FBAN|FBAV|Instagram|Line\//i;
const FREMD_ANDROID = /; wv\)|Firefox|Focus|Klar|SamsungBrowser|EdgA|OPR\/|OPT\/|DuckDuckGo|Ddg\/|Brave|Vivaldi|YaBrowser|MiuiBrowser|HuaweiBrowser|UCBrowser|GSA\/|FBAN|FBAV|Instagram/i;

/* null = passt; sonst { name, ziel } mit der Adresse, die Safari bzw. Chrome aufmacht */
export function andererBrowser(url) {
  const ua = navigator.userAgent;
  if (navigator.standalone || matchMedia('(display-mode: standalone)').matches) return null;
  if (ios()) {
    if (/CriOS/.test(ua) || (/Version\/.*Safari\//.test(ua) && !FREMD_IOS.test(ua))) return null;
    return { name: 'Safari', ziel: 'x-safari-' + url };   // von Apple nicht beschrieben, darum gibt es daneben „Link kopieren“
  }
  if (!/Android/i.test(ua) || (/Chrome\//.test(ua) && !FREMD_ANDROID.test(ua))) return null;
  const u = new URL(url);
  return { name: 'Chrome', ziel: `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=${u.protocol.slice(0, -1)};package=com.android.chrome;end` };
}
