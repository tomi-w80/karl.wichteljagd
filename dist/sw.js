/* Offline-Service-Worker für Wichteljagd.
 *
 * Strategie: Netzwerk zuerst, Cache als Rückfall.
 * - Online kommen alle Dateien frisch vom Server (keine Versionsmischung nach Updates).
 *   Jede erfolgreiche Antwort aktualisiert die Offline-Kopie.
 * - Offline liefert der Worker die zuletzt gespeicherten Dateien aus.
 * - Gespeichert werden ausschließlich die eigenen Spieldateien aus APP_FILES,
 *   niemals andere Seiten oder Antworten (z. B. Anmeldungen) unter derselben Domain.
 *
 * Neue Dateien in dist/ müssen in APP_FILES eingetragen werden
 * (tests/offline-modus.cjs prüft das gegen index.html).
 */
const CACHE_PREFIX = 'wichteljagd-';
const CACHE = CACHE_PREFIX + 'offline-v3';

const APP_FILES = [
  './',
  'index.html',
  'style.css',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable.png',
  'js/01-grunddaten.js',
  'js/02-speicher.js',
  'js/03-audio.js',
  'js/04-zeichnen.js',
  'js/05-figuren-grafik.js',
  'js/06-szenen.js',
  'js/06-szenen-jahreszeiten.js',
  'js/07-figuren.js',
  'js/08-spiel.js',
  'js/09-modi-und-missionen.js',
  'js/10-erfolge.js',
  'js/11-menue.js',
  'js/12-installation.js',
  'js/13-start.js',
  'sprites/figuren.js',
  'sprites/figuren-fruehling-0.webp',
  'sprites/figuren-fruehling-1.webp',
  'sprites/figuren-herbst-0.webp',
  'sprites/figuren-jahr-0.webp',
  'sprites/figuren-ostern-0.webp',
  'sprites/figuren-ostern-1.webp',
  'sprites/figuren-sommer-0.webp',
  'sprites/figuren-winter-0.webp',
  'sprites/figuren-winter-1.webp',
];

const appUrl = (file) => new URL(file, self.location).href;
const APP_URLS = new Set(APP_FILES.map(appUrl));
const INDEX_URL = appUrl('index.html');

// Cache-Schlüssel ohne Suchparameter: "engine.js?v=20" und "engine.js" teilen sich einen Eintrag.
// Die Startseite ("./") wird unter index.html abgelegt.
function cacheKey(url) {
  const u = new URL(url);
  u.search = '';
  u.hash = '';
  const href = u.href;
  return href === appUrl('./') ? INDEX_URL : href;
}

const isAppFile = (url) => APP_URLS.has(cacheKey(url));

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // cache: 'reload' umgeht den HTTP-Cache des Browsers, damit der Vorrat aktuell ist.
      await Promise.all(
        APP_FILES.filter((f) => f !== './').map(async (file) => {
          const response = await fetch(new Request(appUrl(file), { cache: 'reload' }));
          if (!response.ok) throw new Error('Offline-Vorrat unvollständig: ' + file);
          await cache.put(cacheKey(appUrl(file)), response);
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE)
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

async function networkFirst(request) {
  const key = cacheKey(request.url);
  try {
    const response = await fetch(request);
    if (response.ok && response.type === 'basic') {
      const copy = response.clone();
      caches
        .open(CACHE)
        .then((cache) => cache.put(key, copy))
        .catch(() => {});
    }
    return response;
  } catch (error) {
    const cache = await caches.open(CACHE);
    const cached =
      (await cache.match(key)) || (request.mode === 'navigate' && (await cache.match(INDEX_URL)));
    if (cached) return cached;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Nur eigene Spieldateien; alles andere geht unverändert ans Netz.
  if (!isAppFile(request.url)) return;
  event.respondWith(networkFirst(request));
});
