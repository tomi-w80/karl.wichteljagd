// Prüft den Offline-Service-Worker (dist/sw.js) mit einer nachgebildeten Browser-Umgebung.
const fs = require('fs'),
  vm = require('vm'),
  assert = require('assert'),
  path = require('path');
const dir = process.argv[2] || path.resolve(__dirname, '../dist');
const ORIGIN = 'https://spiel.example';

class Res {
  constructor(body, { status = 200, type = 'basic' } = {}) {
    this.body = body;
    this.status = status;
    this.ok = status >= 200 && status < 300;
    this.type = type;
  }
  clone() {
    return new Res(this.body, { status: this.status, type: this.type });
  }
}
const stores = new Map();
const caches = {
  async open(name) {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name);
    return {
      async put(k, r) {
        m.set(typeof k === 'string' ? k : k.url, r);
      },
      async match(k) {
        return m.get(typeof k === 'string' ? k : k.url);
      },
    };
  },
  async keys() {
    return [...stores.keys()];
  },
  async delete(name) {
    return stores.delete(name);
  },
};
let online = true;
const served = [];
async function fetch(req) {
  const url = typeof req === 'string' ? req : req.url;
  served.push(url);
  if (!online) throw new TypeError('Failed to fetch');
  const file = new URL(url).pathname.slice(1) || 'index.html';
  if (!fs.existsSync(path.join(dir, file))) return new Res('nicht gefunden', { status: 404 });
  return new Res('v' + (online === 'v2' ? 2 : 1) + ':' + file);
}
const listeners = {};
const self = {
  location: new URL(ORIGIN + '/sw.js'),
  addEventListener: (t, fn) => (listeners[t] = fn),
  skipWaiting: async () => {},
  clients: { claim: async () => {} },
};
class Request {
  constructor(url, opts = {}) {
    this.url = url;
    this.method = opts.method || 'GET';
    this.mode = opts.mode || 'cors';
  }
}
vm.runInNewContext(fs.readFileSync(path.join(dir, 'sw.js'), 'utf8'), {
  self,
  caches,
  fetch,
  Request,
  URL,
  Promise,
  Set,
  Error,
  TypeError,
});

const lifecycle = async (type) => {
  let p;
  listeners[type]({ waitUntil: (x) => (p = x) });
  await p;
};
const request = async (url, opts) => {
  let p = null;
  listeners.fetch({ request: new Request(ORIGIN + url, opts), respondWith: (x) => (p = x) });
  return (
    p &&
    (await p.then(
      (r) => r,
      (e) => ({ error: e }),
    ))
  );
};

(async () => {
  // 1) Alle Skripte und Styles aus index.html stehen im Offline-Vorrat.
  const swSrc = fs.readFileSync(path.join(dir, 'sw.js'), 'utf8');
  const index = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const referenced = [...index.matchAll(/(?:src|href)="([^"?#:]+)(?:\?[^"]*)?"/g)].map((m) => m[1]);
  for (const f of referenced) assert(swSrc.includes("'" + f + "'"), 'sw.js APP_FILES fehlt: ' + f);
  const distFiles = fs
    .readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) =>
      path
        .relative(dir, path.join(e.parentPath ?? e.path, e.name))
        .split(path.sep)
        .join('/'),
    )
    .filter((f) => f !== 'sw.js');
  for (const f of distFiles)
    assert(swSrc.includes("'" + f + "'"), 'Datei in dist/ nicht im Offline-Vorrat: ' + f);

  // 2) Installation füllt den Cache, Aktivierung räumt alte Wichteljagd-Caches auf, fremde bleiben.
  stores.set('wichteljagd-alt', new Map());
  stores.set('fremd', new Map());
  await lifecycle('install');
  await lifecycle('activate');
  const names = await caches.keys();
  assert(!names.includes('wichteljagd-alt') && names.includes('fremd'));
  const own = names.find((n) => n.startsWith('wichteljagd-'));
  assert.equal(stores.get(own).size, distFiles.length);

  // 3) Online: frisch vom Netz, Kopie wird aktualisiert (auch mit ?v=-Parameter).
  online = 'v2';
  assert.equal((await request('/js/02-speicher.js?v=20')).body, 'v2:js/02-speicher.js');
  await new Promise((r) => setTimeout(r, 0));

  // 4) Offline: Spieldateien, Startseite und Navigation kommen aus dem Cache.
  online = false;
  assert.equal((await request('/js/02-speicher.js?v=99')).body, 'v2:js/02-speicher.js');
  assert.equal((await request('/style.css?v=19')).body, 'v1:style.css');
  assert.equal((await request('/', { mode: 'navigate' })).body, 'v1:index.html');
  assert.equal((await request('/?start=1', { mode: 'navigate' })).body, 'v1:index.html');

  // 5) Fremde Seiten, POST und Fehlerantworten werden nicht angefasst bzw. nicht gespeichert.
  assert.equal(await request('/konto/anmelden'), null);
  assert.equal(await request('/js/02-speicher.js', { method: 'POST' }), null);
  online = true;
  const before = stores.get(own).get(ORIGIN + '/js/03-audio.js').body;
  const notFoundCache = [...stores.get(own).keys()].length;
  await request('/fehlt.js'); // nicht in APP_FILES -> nicht abgefangen
  assert.equal([...stores.get(own).keys()].length, notFoundCache);
  assert.equal(stores.get(own).get(ORIGIN + '/js/03-audio.js').body, before);

  console.log(
    'PASS: Offline-Service-Worker – Vorrat vollständig, alte Caches entfernt, online frisch, offline aus dem Cache, fremde Seiten unberührt.',
  );
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
