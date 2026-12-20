'use strict';
/* Installation als App (PWA): Installationsaufforderung des Browsers, Service Worker für den Offline-Modus
 * und Hinweise bei Verbindungswechsel. */

let installAufforderung = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installAufforderung = e;
  if (
    spiel.zustand === 'menue' &&
    letzterBildschirm === 'hauptmenue' &&
    ui().classList.contains('hauptmenue')
  )
    zeigeHauptmenue();
});
window.addEventListener('appinstalled', () => {
  installAufforderung = null;
  toast('Wichteljagd wurde installiert.');
});

const laeuftAlsApp = () =>
  !!(
    window.matchMedia && window.matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches
  ) || navigator.standalone === true;

const kannInstallieren = () => !laeuftAlsApp();

async function appInstallieren() {
  if (laeuftAlsApp()) return toast('Wichteljagd läuft bereits als App.');
  if (installAufforderung) {
    const p = installAufforderung;
    installAufforderung = null;
    try {
      await p.prompt();
      await p.userChoice;
      return;
    } catch (e) {}
  }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent || '');
  bildschirm(
    kopf('📲 Als App installieren') +
      '<div class="text">' +
      (ios
        ? '<p><b>iPhone und iPad (Safari):</b></p><ol><li>Unten auf das Teilen-Symbol tippen.</li><li>„Zum Home-Bildschirm“ wählen.</li><li>Mit „Hinzufügen“ bestätigen.</li></ol>'
        : '<p><b>Android (Chrome):</b> Menü ⋮ → „App installieren“ oder „Zum Startbildschirm hinzufügen“.</p>' +
          '<p><b>Computer (Chrome, Edge):</b> In der Adresszeile auf das Installieren-Symbol klicken oder im Menü „App installieren“ wählen.</p>') +
      '<p>Danach startet Wichteljagd im Vollbild mit eigenem Symbol und läuft auch ohne Internet.</p></div>',
  );
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
window.addEventListener('offline', () => toast('Offline – du kannst trotzdem weiterspielen.'));
window.addEventListener('online', () => toast('Wieder online.'));
