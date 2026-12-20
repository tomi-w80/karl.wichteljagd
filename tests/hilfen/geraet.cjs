// Simuliertes Browser-Gerät für Node-Tests: eigener vm-Kontext mit allen Spielskripten aus
// dist/index.html, localStorage, einer Leinwand-Attrappe (alle Zeichenbefehle werden angenommen)
// und aufgefangenen Meldungen. Die Spielschleife läuft nicht von selbst: Tests rufen schritt(dt) auf.
const fs = require('fs'),
  vm = require('vm'),
  path = require('path');
const DIST =
  process.argv[2] && !process.argv[2].startsWith('--')
    ? process.argv[2]
    : path.resolve(__dirname, '../../dist');
const index = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
const scripts = [...index.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"><\/script>/g)].map((m) => m[1]);

// 2D-Kontext-Attrappe: jede Methode existiert und tut nichts; Eigenschaften lassen sich setzen.
function kontext2d(canvas) {
  const verlauf = { addColorStop() {} };
  const ziel = { canvas, aufrufe: 0 };
  return new Proxy(ziel, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern')
        return () => verlauf;
      if (k === 'measureText') return (s) => ({ width: String(s).length * 8 });
      if (k === 'getImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4).fill(255) });
      if (typeof k === 'symbol') return undefined;
      return () => {
        t.aufrufe++;
      };
    },
    set(t, k, v) {
      t[k] = v;
      return true;
    },
  });
}

function geraet(o = {}) {
  const storage = o.storage || new Map();
  const nodes = new Map(),
    toasts = [],
    rafs = [];
  const klassen = () => {
    const set = new Set();
    return {
      add: (...c) => c.forEach((x) => set.add(x)),
      remove: (...c) => c.forEach((x) => set.delete(x)),
      toggle: (c, an) => ((an === undefined ? !set.has(c) : an) ? set.add(c) : set.delete(c)),
      contains: (c) => set.has(c),
    };
  };
  const el = (sel) => {
    const e = {
      sel,
      innerHTML: '',
      textContent: '',
      value: '',
      hidden: false,
      dataset: {},
      style: {},
      className: '',
      width: 300,
      height: 150,
      classList: klassen(),
      listeners: {},
      addEventListener(typ, fn) {
        (this.listeners[typ] = this.listeners[typ] || []).push(fn);
      },
      setAttribute() {},
      appendChild: (c) => c,
      remove() {},
      click() {
        this.clicked = true;
      },
      querySelector: () => null,
      querySelectorAll: () => [],
      getContext() {
        return (this._ctx = this._ctx || kontext2d(this));
      },
      toDataURL: () => 'data:image/png;base64,',
    };
    return e;
  };
  const document = {
    documentElement: el('html'),
    body: el('body'),
    hidden: false,
    fullscreenElement: null,
    getElementById(id) {
      if (!nodes.has(id)) nodes.set(id, el('#' + id));
      return nodes.get(id);
    },
    querySelector(q) {
      return this.getElementById(q.replace(/^#/, ''));
    },
    querySelectorAll: () => [],
    addEventListener() {},
    createElement: (tag) => el(tag),
  };
  const fenster = {
    listeners: {},
    addEventListener(typ, fn) {
      (this.listeners[typ] = this.listeners[typ] || []).push(fn);
    },
    removeEventListener() {},
  };
  const ctx = vm.createContext({
    document,
    navigator: { userAgent: 'node', vibrate() {} },
    console,
    Intl,
    Math,
    Date,
    JSON,
    Map,
    Set,
    Uint8Array,
    Uint8ClampedArray,
    Promise,
    Blob: class {
      constructor(p) {
        this.text = p.join('');
      }
    },
    FileReader: class {},
    URL: { createObjectURL: () => 'blob:x', revokeObjectURL() {} },
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k),
    },
    setTimeout: () => 0,
    clearTimeout() {},
    setInterval: () => 0,
    requestAnimationFrame: (fn) => rafs.push(fn),
    matchMedia: () => ({ matches: !!o.touch }),
    innerWidth: o.breite || 1280,
    innerHeight: o.hoehe || 720,
    devicePixelRatio: 1,
    screen: {},
    confirm: () => true,
  });
  Object.assign(ctx, { addEventListener: fenster.addEventListener.bind(fenster), removeEventListener() {} });
  ctx.window = ctx;
  for (const f of scripts) vm.runInContext(fs.readFileSync(path.join(DIST, f), 'utf8'), ctx, { filename: f });
  const run = (code) => vm.runInContext(code, ctx);
  run('toast = function (t) { __toasts.push(t); }');
  ctx.__toasts = toasts;
  if (o.starten !== false) run('spielStarten()');
  return {
    ctx,
    run,
    storage,
    toasts,
    rafs,
    ui: () => document.getElementById('ui'),
    // n Bilder mit dt simulieren (inkl. Zeichnen, damit auch die Grafik-Pfade laufen)
    laufe(sekunden, dt = 1 / 30, zeichnen = true) {
      const n = Math.round(sekunden / dt);
      for (let i = 0; i < n; i++) {
        ctx.schritt(dt);
        if (zeichnen && i % 3 === 0) ctx.zeichnen();
      }
    },
  };
}

module.exports = { geraet, DIST, scripts };
