'use strict';
/* Zeichnen: Hilfsfunktionen im Comicstil und alle Requisiten der Schauplätze (Häuser, Bäume, Buden …).
 *
 * Ein Requisit wird einmal in eine eigene Leinwand vorgezeichnet und dann nur noch kopiert.
 * Koordinaten sind lokal: (0, 0) ist der Fußpunkt unten in der Mitte, y wächst nach unten,
 * alles Sichtbare liegt also bei negativen y. Jede Fabrikfunktion liefert ein Objekt:
 *   { art, links, oben, breite, hoehe, zeichne(ctx), deckung, kamine, fenster, effekte, ... }
 * deckung: 'hoch' (Figuren gucken seitlich hervor), 'niedrig' (Figuren tauchen oben auf) oder null. */

const UMRISS = '#2a1b2d';
const SCHNEE = '#f7fbff';
const SCHNEE_SCHATTEN = '#c9d8f0';

// Zeichenstil der aktuellen Szene: außerhalb des Winters entfallen Schnee, Kränze und Lichterketten.
const STIL = { saison: 'winter', schnee: true };
function stilSetzen(saison) {
  STIL.saison = saison;
  STIL.schnee = saison === 'winter';
}
// Schneefläche füllen (oder den Pfad verwerfen, wenn kein Schnee liegt)
function schneeFuell(ctx, lw) {
  if (STIL.schnee) fuell(ctx, SCHNEE, lw);
  else ctx.beginPath();
}

const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

function strich(ctx, lw = 2) {
  ctx.lineWidth = lw;
  ctx.strokeStyle = UMRISS;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}
function fuell(ctx, farbe, lw = 2) {
  ctx.fillStyle = farbe;
  ctx.fill();
  if (lw) strich(ctx, lw);
}
function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
function ell(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, Math.PI * 2);
}
function kreis(ctx, x, y, r) {
  ell(ctx, x, y, r, r);
}
function poly(ctx, punkte) {
  ctx.beginPath();
  ctx.moveTo(punkte[0], punkte[1]);
  for (let i = 2; i < punkte.length; i += 2) ctx.lineTo(punkte[i], punkte[i + 1]);
  ctx.closePath();
}
function vgrad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}
function hgrad(ctx, x0, x1, stops) {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}
function rgrad(ctx, x, y, r0, r1, stops) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}

// Welliger Schneestreifen auf einer waagerechten Kante (x0..x1 bei y) mit kleinen Tropfen nach unten.
function schneeKante(ctx, x0, x1, y, dicke, seed = 1, lw = 1.8) {
  if (!STIL.schnee) return;
  const n = Math.max(2, Math.round((x1 - x0) / 16));
  const s = (x1 - x0) / n;
  ctx.beginPath();
  ctx.moveTo(x0 - 3, y + 2);
  for (let i = 0; i < n; i++) {
    const xa = x0 + i * s;
    const hoch = dicke * (0.75 + hash(seed + i) * 0.5);
    ctx.quadraticCurveTo(xa + s / 2, y - hoch * 1.6, xa + s, y - hoch * 0.2);
  }
  ctx.lineTo(x1 + 3, y + 2);
  for (let i = n - 1; i >= 0; i--) {
    const xa = x0 + i * s;
    const tropf = hash(seed * 3 + i) > 0.6 ? dicke * (0.6 + hash(seed + i * 7)) : dicke * 0.25;
    ctx.quadraticCurveTo(xa + s / 2, y + tropf * 1.4, xa, y + 2);
  }
  ctx.closePath();
  ctx.fillStyle = SCHNEE;
  ctx.fill();
  if (lw) strich(ctx, lw);
}

// Schneedecke auf einem Satteldach (linke Traufe, First, rechte Traufe)
function dachSchnee(ctx, lx, ly, ax, ay, rx, ry, dicke, seed = 1) {
  if (!STIL.schnee) return;
  ctx.beginPath();
  ctx.moveTo(lx - 4, ly + 3);
  ctx.quadraticCurveTo((lx + ax) / 2 - 4, (ly + ay) / 2 - dicke * 0.9, ax, ay - dicke * 0.6);
  ctx.quadraticCurveTo((rx + ax) / 2 + 4, (ry + ay) / 2 - dicke * 0.9, rx + 4, ry + 3);
  // Unterkante mit Tropfen zurück
  const n = 8;
  for (let i = n; i >= 0; i--) {
    const t = i / n;
    const px = rx + (ax - rx) * (t <= 0.5 ? t * 2 : 1) + (t > 0.5 ? (lx - ax) * (t - 0.5) * 2 : 0);
    const py = ry + (ay - ry) * (t <= 0.5 ? t * 2 : 1) + (t > 0.5 ? (ly - ay) * (t - 0.5) * 2 : 0);
    const tief = dicke * (0.35 + (hash(seed + i) > 0.55 ? hash(seed * 2 + i) * 0.9 : 0));
    ctx.lineTo(px, py + tief);
  }
  ctx.closePath();
  ctx.fillStyle = SCHNEE;
  ctx.fill();
  strich(ctx, 1.8);
  // Schatten
  ctx.beginPath();
  ctx.moveTo(ax, ay + dicke * 0.2);
  ctx.lineTo(rx, ry + dicke * 0.5);
  ctx.lineTo(rx - 6, ry + dicke * 0.2);
  ctx.closePath();
  ctx.fillStyle = 'rgba(160,185,225,0.35)';
  ctx.fill();
}

// Hügel (Schnee; mit farben = [oben, unten] auch Sand, Erde …)
function schneeHuegel(ctx, x, y, b, h, seed = 1, farben = null) {
  if (!farben && !STIL.schnee) return;
  ctx.beginPath();
  ctx.moveTo(x - b / 2, y);
  ctx.bezierCurveTo(x - b * 0.4, y - h * (0.9 + hash(seed) * 0.2), x + b * 0.3, y - h * 1.1, x + b / 2, y);
  ctx.closePath();
  ctx.fillStyle = vgrad(ctx, y - h, y, [
    [0, farben ? farben[0] : SCHNEE],
    [1, farben ? farben[1] : SCHNEE_SCHATTEN],
  ]);
  ctx.fill();
  strich(ctx, 1.6);
}

// Leuchtendes Fenster mit Sprossen und Schnee auf der Fensterbank
function fensterLicht(ctx, x, y, w, h, o = {}) {
  rr(ctx, x - 3, y - 3, w + 6, h + 6, 3);
  fuell(ctx, o.rahmen || '#5a3826', 1.8);
  rr(ctx, x, y, w, h, o.rund ? w / 2 : 2);
  ctx.fillStyle = o.dunkel
    ? '#2d3a5c'
    : vgrad(ctx, y, y + h, [
        [0, '#fff1a8'],
        [1, '#ffab45'],
      ]);
  ctx.fill();
  strich(ctx, 1.5);
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h * 0.45);
  ctx.lineTo(x + w, y + h * 0.45);
  ctx.strokeStyle = o.rahmen || '#5a3826';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  schneeKante(ctx, x - 5, x + w + 5, y + h + 3, 3, x, 1.4);
}

function kranz(ctx, x, y, r) {
  if (!STIL.schnee) return;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.arc(x, y, r * 0.5, 0, Math.PI * 2, true);
  ctx.fillStyle = '#2f7a3a';
  ctx.fill('evenodd');
  strich(ctx, 1.4);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    kreis(ctx, x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, r * 0.14);
    ctx.fillStyle = '#e23a3a';
    ctx.fill();
  }
  poly(ctx, [x, y + r * 0.7, x - r * 0.5, y + r * 1.3, x - r * 0.2, y + r * 1.3, x, y + r]);
  fuell(ctx, '#d22d2d', 1.2);
  poly(ctx, [x, y + r * 0.7, x + r * 0.5, y + r * 1.3, x + r * 0.2, y + r * 1.3, x, y + r]);
  fuell(ctx, '#d22d2d', 1.2);
}

// Lichterkette als Liste von Punkten [x, y, farbe] entlang einer durchhängenden Linie
const LICHTFARBEN = ['#ff4d4d', '#ffd84d', '#4dd2ff', '#7dff6b', '#ff8af0'];
function lichterkette(x0, x1, y, durchhang = 6, abstand = 14, seed = 0) {
  const n = Math.max(2, Math.round((x1 - x0) / abstand));
  const punkte = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    punkte.push([x0 + (x1 - x0) * t, y + Math.sin(t * Math.PI) * durchhang, LICHTFARBEN[(i + seed) % 5]]);
  }
  return punkte;
}
function zeichneLichterkette(ctx, punkte) {
  if (!STIL.schnee && !punkte.immer) return;
  ctx.beginPath();
  punkte.forEach(([x, y], i) => (i ? ctx.lineTo(x, y - 2) : ctx.moveTo(x, y - 2)));
  ctx.strokeStyle = '#2b2b2b';
  ctx.lineWidth = 1;
  ctx.stroke();
  for (const [x, y, f] of punkte) {
    ell(ctx, x, y + 1, 2.2, 3);
    ctx.fillStyle = f;
    ctx.fill();
  }
}

function geschenkBox(ctx, x, y, w, h, farbe, band) {
  rr(ctx, x - w / 2, y - h, w, h, 2);
  fuell(ctx, farbe, 1.6);
  ctx.fillStyle = band;
  ctx.fillRect(x - w * 0.09, y - h, w * 0.18, h);
  ctx.fillRect(x - w / 2, y - h * 0.62, w, h * 0.16);
  ell(ctx, x - w * 0.18, y - h - 3, w * 0.18, h * 0.12, -0.4);
  fuell(ctx, band, 1.2);
  ell(ctx, x + w * 0.18, y - h - 3, w * 0.18, h * 0.12, 0.4);
  fuell(ctx, band, 1.2);
}

// ---------------------------------------------------------------- Laufzeit-Effekte (Rauch, Feuer, Lichter)

function zeichneEffekt(ctx, e, t, zx, zy) {
  const x = zx + e.x,
    y = zy + e.y;
  switch (e.art) {
    case 'rauch': {
      for (let i = 0; i < 6; i++) {
        const p = (t * 0.28 + i / 6 + (e.phase || 0)) % 1;
        const r = 5 + p * 13;
        ctx.globalAlpha = (1 - p) * 0.55;
        kreis(ctx, x + Math.sin(p * 4 + i) * 5 + p * 22, y - p * 80, r);
        ctx.fillStyle = '#e8ecf4';
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'feuer': {
      const b = e.b || 30,
        h = e.h || 30;
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = rgrad(ctx, x, y - h * 0.3, 2, b * 1.6, [
        [0, 'rgba(255,170,60,0.55)'],
        [1, 'rgba(255,120,30,0)'],
      ]);
      ctx.fillRect(x - b * 1.6, y - h * 0.3 - b * 1.6, b * 3.2, b * 3.2);
      ctx.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 5; i++) {
        const fx = x + (i - 2) * b * 0.18;
        const fh = h * (0.55 + 0.45 * Math.abs(Math.sin(t * (6 + i) + i * 1.7)));
        ctx.beginPath();
        ctx.moveTo(fx - b * 0.16, y);
        ctx.quadraticCurveTo(fx - b * 0.2, y - fh * 0.5, fx + Math.sin(t * 9 + i) * 3, y - fh);
        ctx.quadraticCurveTo(fx + b * 0.2, y - fh * 0.5, fx + b * 0.16, y);
        ctx.closePath();
        ctx.fillStyle = i % 2 ? '#ff8a1f' : '#ffcf3a';
        ctx.fill();
      }
      break;
    }
    case 'funkeln': {
      ctx.globalCompositeOperation = 'lighter';
      e.punkte.forEach(([px, py, f], i) => {
        const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.2 + i * 1.3));
        ctx.globalAlpha = a * (e.staerke || 1);
        ctx.fillStyle = f;
        kreis(ctx, zx + px, zy + py + 1, 5);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      break;
    }
    case 'leuchten': {
      const r = (e.r || 40) * (1 + Math.sin(t * 3 + e.x) * 0.05);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = rgrad(ctx, x, y, 0, r, [
        [0, e.farbe || 'rgba(255,210,120,0.55)'],
        [1, 'rgba(255,180,80,0)'],
      ]);
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.globalCompositeOperation = 'source-over';
      break;
    }
    case 'fahne': {
      const w = e.b || 34;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let i = 0; i <= 6; i++) ctx.lineTo(x + (w * i) / 6, y + Math.sin(t * 5 - i * 0.9) * 3);
      for (let i = 6; i >= 0; i--) ctx.lineTo(x + (w * i) / 6, y + 18 + Math.sin(t * 5 - i * 0.9) * 3);
      ctx.closePath();
      fuell(ctx, e.farbe || '#c62828', 1.4);
      break;
    }
  }
}

// ---------------------------------------------------------------- Wurfgeschosse der Jahreszeiten

const FARBBALL_FARBEN = ['#ff6fa8', '#ffd54f', '#5ec8ff', '#8ee06a', '#c59bff'];
const LAUB_FARBEN = ['#e0782a', '#c94a2a', '#f2b33d', '#a8622b'];

// Ein Wurfgeschoss (Schneeball, Farbball, Blütenball, Wasserbombe, Laubball) mit Mittelpunkt x, y.
// i wählt bei bunten Geschossen die Farbe, leer zeichnet einen leeren Platz (Munitionsanzeige).
function geschoss(ctx, x, y, r, saison = 'winter', i = 0, leer = false) {
  if (leer) {
    kreis(ctx, x, y, r);
    ctx.fillStyle = 'rgba(30,40,80,0.35)';
    ctx.fill();
    strich(ctx, 1.6);
    return;
  }
  const kugel = (innen, aussen) => {
    kreis(ctx, x, y, r);
    ctx.fillStyle = rgrad(ctx, x - r * 0.3, y - r * 0.3, r * 0.1, r, [
      [0, innen],
      [1, aussen],
    ]);
    ctx.fill();
    strich(ctx, Math.max(1, r * 0.13));
  };
  switch (saison) {
    case 'ostern': {
      const f = FARBBALL_FARBEN[i % FARBBALL_FARBEN.length];
      kugel('#ffffff', f);
      kreis(ctx, x + r * 0.25, y + r * 0.2, r * 0.32);
      ctx.fillStyle = FARBBALL_FARBEN[(i + 2) % FARBBALL_FARBEN.length];
      ctx.fill();
      break;
    }
    case 'fruehling':
      kugel('#fff4fa', '#f48fb1');
      ctx.fillStyle = '#ffffff';
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + i;
        ell(ctx, x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45, r * 0.26, r * 0.18);
        ctx.fill();
      }
      kreis(ctx, x, y, r * 0.2);
      ctx.fillStyle = '#ffd54f';
      ctx.fill();
      break;
    case 'sommer':
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.bezierCurveTo(x + r * 1.15, y - r, x + r * 1.05, y + r * 0.95, x, y + r);
      ctx.bezierCurveTo(x - r * 1.05, y + r * 0.95, x - r * 1.15, y - r, x, y - r);
      ctx.fillStyle = rgrad(ctx, x - r * 0.3, y - r * 0.3, r * 0.1, r * 1.1, [
        [0, '#e3f6ff'],
        [1, i % 2 ? '#ff7aa8' : '#3aa7ff'],
      ]);
      ctx.fill();
      strich(ctx, Math.max(1, r * 0.13));
      poly(ctx, [x - r * 0.22, y - r * 1.25, x + r * 0.22, y - r * 1.25, x, y - r * 0.95]);
      ctx.fillStyle = i % 2 ? '#ff7aa8' : '#3aa7ff';
      ctx.fill();
      break;
    case 'herbst':
      kugel('#f7c56b', '#b5561f');
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + i * 0.7;
        ctx.save();
        ctx.translate(x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42);
        ctx.rotate(a);
        ell(ctx, 0, 0, r * 0.38, r * 0.17);
        ctx.fillStyle = LAUB_FARBEN[(k + i) % LAUB_FARBEN.length];
        ctx.fill();
        ctx.restore();
      }
      break;
    default:
      kugel('#ffffff', '#c9d8f0');
  }
}

// ---------------------------------------------------------------- Requisiten

// Requisit als in Blender gerendertes Bild zeichnen (sx, sy: Streckung gegenüber dem Blender-Modell).
// Gibt false zurück, wenn die Bilder fehlen oder ausgeschaltet sind; dann zeichnet das Requisit sich selbst.
function requisitBild(ctx, name, sx = 1, sy = sx) {
  if (typeof SPRITE_DATEN === 'undefined' || typeof spriteNutzbar !== 'function') return false;
  // Außerhalb des Winters gibt es die Requisiten ohne Schnee (Name + "g"); Requisiten ohne Schnee gibt es nur so
  const basis = SPRITE_DATEN.bilder[name + '_stehen_0'];
  const ohne = SPRITE_DATEN.bilder[name + 'g_stehen_0'];
  const d = STIL.schnee
    ? basis
    : ohne || (basis && SPRITE_DATEN.atlanten[basis[0]].gruppe !== 'winter' ? basis : null);
  if (!spriteNutzbar(d)) return false;
  ctx.save();
  ctx.scale(sx, sy);
  spriteMalen(ctx, d);
  ctx.restore();
  return true;
}

function requisit(art, links, oben, breite, hoehe, zeichne, extra = {}) {
  return Object.assign(
    { art, links, oben, breite, hoehe, zeichne, deckung: null, kamine: [], fenster: [], effekte: [] },
    extra,
  );
}

// Haus: Fachwerk, Stein, Holz oder Blockhütte; mit Schornstein, Fenstern, Tür, Lichterkette.
function propHaus(o = {}) {
  const b = o.b || 140,
    h = o.h || 80,
    seed = o.seed || 1;
  const rh = o.dachHoehe || b * 0.52;
  const ueber = 14;
  const kx = (o.kaminLinks ? -1 : 1) * b * 0.24;
  const dachY = (x) => -h - rh * (1 - Math.abs(x) / (b / 2 + ueber));
  const kaminOben = dachY(kx) - 30;
  const fensterListe = [];
  const tuer = o.tuer !== false;
  const fx = tuer
    ? [-b * 0.3, b * 0.3]
    : o.fensterZahl === 3
      ? [-b * 0.32, 0, b * 0.32]
      : [-b * 0.22, b * 0.22];
  const fw = Math.min(24, b * 0.17),
    fh = Math.min(28, h * 0.34);
  for (const x of fx)
    fensterListe.push({ x0: x - fw / 2, y0: -h * 0.62, x1: x + fw / 2, y1: -h * 0.62 + fh });
  const lichter = lichterkette(-b / 2 - 4, b / 2 + 4, -h + 8, 5, 13, seed);
  const zeichne = (ctx) => {
    // Wand
    ctx.beginPath();
    ctx.rect(-b / 2, -h, b, h);
    ctx.fillStyle = vgrad(ctx, -h, 0, [
      [0, o.wand || '#e9d3b0'],
      [1, o.wandUnten || o.wand || '#cdb48d'],
    ]);
    ctx.fill();
    if (o.holz) {
      ctx.save();
      ctx.clip();
      for (let y = -h; y < 0; y += 12) {
        rr(ctx, -b / 2 - 4, y, b + 8, 12, 6);
        fuell(ctx, hash(seed + y) > 0.5 ? '#8a5a35' : '#7d5030', 1.2);
      }
      ctx.restore();
    } else if (o.stein) {
      ctx.save();
      ctx.clip();
      for (let r = 0; r * 14 < h; r++)
        for (let c = -1; c * 26 < b + 26; c++) {
          rr(ctx, -b / 2 + c * 26 + (r % 2) * 13, -h + r * 14 + 1, 24, 12, 3);
          ctx.fillStyle = hash(seed + r * 9 + c) > 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.08)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(40,30,40,0.25)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      ctx.restore();
    }
    ctx.beginPath();
    ctx.rect(-b / 2, -h, b, h);
    strich(ctx, 2.2);
    if (o.fachwerk) {
      ctx.strokeStyle = '#5b3a29';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-b / 2, -h * 0.5);
      ctx.lineTo(b / 2, -h * 0.5);
      for (const x of [-b / 2 + 3, -b * 0.15, b * 0.15, b / 2 - 3]) {
        ctx.moveTo(x, -h);
        ctx.lineTo(x, 0);
      }
      ctx.moveTo(-b / 2, -h * 0.5);
      ctx.lineTo(-b * 0.15, -h);
      ctx.moveTo(b / 2, -h * 0.5);
      ctx.lineTo(b * 0.15, -h);
      ctx.stroke();
    }
    // Dach
    poly(ctx, [-b / 2 - ueber, -h + 4, 0, -h - rh, b / 2 + ueber, -h + 4]);
    ctx.fillStyle = vgrad(ctx, -h - rh, -h, [
      [0, o.dach || '#a63d32'],
      [1, o.dachUnten || '#7c2a24'],
    ]);
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 1.5;
    for (let y = -h - rh + 10; y < -h; y += 9) {
      ctx.beginPath();
      ctx.moveTo(-b, y);
      ctx.lineTo(b, y);
      ctx.stroke();
    }
    ctx.restore();
    poly(ctx, [-b / 2 - ueber, -h + 4, 0, -h - rh, b / 2 + ueber, -h + 4]);
    strich(ctx, 2.2);
    // Giebelfenster
    if (b > 110) fensterLicht(ctx, -9, -h - rh * 0.5, 18, 18, { rund: true });
    // Schornstein
    if (o.kamin !== false) {
      rr(ctx, kx - 9, kaminOben, 18, dachY(kx) - kaminOben + 8, 1);
      fuell(ctx, o.kaminFarbe || '#9a4b3a', 2);
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      for (let y = kaminOben + 7; y < dachY(kx); y += 8) ctx.fillRect(kx - 9, y, 18, 1.5);
      rr(ctx, kx - 12, kaminOben - 2, 24, 7, 2);
      fuell(ctx, '#7e3a2d', 1.8);
    }
    dachSchnee(ctx, -b / 2 - ueber, -h + 4, 0, -h - rh, b / 2 + ueber, -h + 4, 10, seed);
    if (o.kamin !== false) schneeKante(ctx, kx - 13, kx + 13, kaminOben - 2, 3, seed + 5, 1.5);
    // Fenster und Tür
    for (const f of fensterListe) fensterLicht(ctx, f.x0, f.y0, f.x1 - f.x0, f.y1 - f.y0);
    if (tuer) {
      const tb = 26,
        th = Math.min(44, h * 0.56);
      rr(ctx, -tb / 2 - 3, -th - 3, tb + 6, th + 3, 4);
      fuell(ctx, '#4a2c1e', 1.6);
      rr(ctx, -tb / 2, -th, tb, th, 3);
      fuell(ctx, o.tuerFarbe || '#7a2f2a', 1.8);
      kreis(ctx, tb / 2 - 6, -th / 2, 1.8);
      fuell(ctx, '#f2c14e', 0);
      kranz(ctx, 0, -th * 0.68, 7);
      schneeKante(ctx, -tb / 2 - 6, tb / 2 + 6, -th - 4, 3, seed + 9, 1.4);
    }
    if (o.schild) {
      rr(ctx, -b * 0.36, -h - 8, b * 0.72, 18, 4);
      fuell(ctx, '#f3e2b5', 1.6);
      ctx.fillStyle = '#5a2a1e';
      ctx.font = 'bold 11px Trebuchet MS, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(o.schild, 0, -h + 1);
    }
    if (o.glocke) {
      // Wandarm für die Glocke (die Glocke selbst wird zur Laufzeit gezeichnet)
      rr(ctx, 16, -h * 0.82, 26, 4, 2);
      fuell(ctx, '#3a3a44', 1.4);
      rr(ctx, 16, -h * 0.82 - 6, 4, 14, 2);
      fuell(ctx, '#3a3a44', 1.4);
    }
    zeichneLichterkette(ctx, lichter);
    schneeHuegel(ctx, -b / 2 + 6, 2, 50, 12, seed);
    schneeHuegel(ctx, b / 2 - 10, 2, 60, 10, seed + 3);
  };
  const effekte = STIL.schnee ? [{ art: 'funkeln', punkte: lichter, staerke: 0.8 }] : [];
  if (o.kamin !== false) effekte.push({ art: 'rauch', x: kx, y: kaminOben - 6, phase: hash(seed) });
  return requisit('haus', -b / 2 - ueber - 10, kaminOben - 12, b + ueber * 2 + 20, -kaminOben + 16, zeichne, {
    deckung: 'hoch',
    kamine: o.kamin !== false ? [{ x: kx, y: kaminOben - 2, b: 22 }] : [],
    fenster: fensterListe,
    effekte,
    glocke: o.glocke ? { x: 38, y: -h * 0.82 + 18, r: 16 } : null,
  });
}

// Kirche mit Glockenturm. Die Glocke selbst wird zur Laufzeit gezeichnet (sie schwingt beim Läuten).
function propKirche(o = {}) {
  const tb = 60,
    th = 200,
    sh = 95;
  const tx = -60;
  const nb = 150,
    nh = 95;
  const zeichne = (ctx) => {
    // Kirchenschiff
    ctx.beginPath();
    ctx.rect(tx + 20, -nh, nb, nh);
    fuell(
      ctx,
      vgrad(ctx, -nh, 0, [
        [0, '#efe3cf'],
        [1, '#d3c3a7'],
      ]),
      2.2,
    );
    poly(ctx, [tx + 10, -nh + 4, tx + 20 + nb / 2, -nh - 70, tx + 30 + nb, -nh + 4]);
    fuell(ctx, '#4e5d7a', 2.2);
    dachSchnee(ctx, tx + 10, -nh + 4, tx + 20 + nb / 2, -nh - 70, tx + 30 + nb, -nh + 4, 10, 4);
    // Rosette
    kreis(ctx, tx + 20 + nb / 2, -nh - 22, 14);
    fuell(
      ctx,
      vgrad(ctx, -nh - 36, -nh - 8, [
        [0, '#ffe58a'],
        [1, '#ff8f3a'],
      ]),
      2,
    );
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.moveTo(tx + 20 + nb / 2, -nh - 22);
      ctx.lineTo(tx + 20 + nb / 2 + Math.cos(a) * 14, -nh - 22 + Math.sin(a) * 14);
    }
    ctx.strokeStyle = '#7a4a2a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    for (const x of [tx + 55, tx + 105, tx + 150]) {
      rr(ctx, x - 9, -nh * 0.75, 18, 38, 9);
      fuell(
        ctx,
        vgrad(ctx, -nh * 0.75, -nh * 0.75 + 38, [
          [0, '#fff1a8'],
          [1, '#ffab45'],
        ]),
        1.8,
      );
    }
    // Turm
    ctx.beginPath();
    ctx.rect(tx - tb / 2, -th, tb, th);
    fuell(
      ctx,
      vgrad(ctx, -th, 0, [
        [0, '#f3e8d6'],
        [1, '#d2c2a5'],
      ]),
      2.4,
    );
    // Glockenstube (Öffnung)
    rr(ctx, tx - 18, -th + 22, 36, 46, 18);
    fuell(ctx, '#2e2440', 2);
    // Uhr
    kreis(ctx, tx, -th + 98, 15);
    fuell(ctx, '#fbf5e6', 2);
    ctx.beginPath();
    ctx.moveTo(tx, -th + 98);
    ctx.lineTo(tx, -th + 88);
    ctx.moveTo(tx, -th + 98);
    ctx.lineTo(tx + 7, -th + 101);
    strich(ctx, 2);
    // Tür
    rr(ctx, tx - 14, -46, 28, 46, 14);
    fuell(ctx, '#6b3423', 2);
    kranz(ctx, tx, -30, 7);
    // Turmspitze
    poly(ctx, [tx - tb / 2 - 6, -th + 2, tx, -th - sh, tx + tb / 2 + 6, -th + 2]);
    fuell(
      ctx,
      vgrad(ctx, -th - sh, -th, [
        [0, '#5f7398'],
        [1, '#3d4b68'],
      ]),
      2.2,
    );
    dachSchnee(ctx, tx - tb / 2 - 6, -th + 2, tx, -th - sh, tx + tb / 2 + 6, -th + 2, 6, 7);
    // Kreuz/Stern auf der Spitze
    ctx.beginPath();
    ctx.moveTo(tx, -th - sh);
    ctx.lineTo(tx, -th - sh - 16);
    ctx.moveTo(tx - 6, -th - sh - 10);
    ctx.lineTo(tx + 6, -th - sh - 10);
    ctx.strokeStyle = '#e0b84a';
    ctx.lineWidth = 3;
    ctx.stroke();
    schneeKante(ctx, tx - tb / 2 - 4, tx + tb / 2 + 4, -th + 70, 3, 2, 1.4);
    schneeHuegel(ctx, tx + 20, 2, 120, 14, 3);
    schneeHuegel(ctx, tx + 140, 2, 90, 10, 5);
  };
  return requisit('kirche', tx - tb / 2 - 14, -th - sh - 24, nb + tb + 50, th + sh + 28, zeichne, {
    deckung: 'hoch',
    glocke: { x: tx, y: -th + 40, r: 26 },
    effekte: [{ art: 'leuchten', x: tx + 20 + nb / 2, y: -nh - 22, r: 34 }],
  });
}

// Tanne mit Schnee auf jeder Etage
function propTanne(o = {}) {
  const h = o.h || 150,
    b = o.b || h * 0.56,
    seed = o.seed || 1;
  const stufen = o.stufen || 4;
  const gruen = o.farbe || '#1f5a3e';
  const zeichne = (ctx) => {
    if (!o.deko && requisitBild(ctx, stufen >= 5 ? 'tanne5' : 'tanne4', b / 84, h / 150)) return;
    rr(ctx, -b * 0.07, -h * 0.16, b * 0.14, h * 0.17, 2);
    fuell(ctx, '#5b3a26', 1.8);
    for (let i = 0; i < stufen; i++) {
      const t0 = i / stufen;
      const yUnten = -h * 0.12 - t0 * h * 0.68;
      const yOben = yUnten - h * 0.42;
      const breite = b * (1 - t0 * 0.62);
      const wellig = [];
      const n = 5;
      for (let k = 0; k <= n; k++) {
        const x = -breite / 2 + (breite * k) / n;
        wellig.push(x, yUnten + (k % 2 ? 4 : 0));
      }
      ctx.beginPath();
      ctx.moveTo(0, yOben);
      ctx.lineTo(-breite / 2, yUnten);
      for (let k = 0; k < wellig.length; k += 2) ctx.lineTo(wellig[k], wellig[k + 1]);
      ctx.closePath();
      ctx.fillStyle = vgrad(ctx, yOben, yUnten, [
        [0, o.hell || '#2f7a52'],
        [1, gruen],
      ]);
      ctx.fill();
      strich(ctx, 2);
      // Schneekappe der Etage
      const sh = (yUnten - yOben) * 0.42;
      ctx.beginPath();
      ctx.moveTo(0, yOben - 2);
      ctx.lineTo(-breite * 0.24 - 2, yOben + sh);
      for (let k = 0; k <= 4; k++) {
        const x = -breite * 0.24 + (breite * 0.48 * k) / 4;
        ctx.quadraticCurveTo(
          x - 3,
          yOben + sh + 6 + hash(seed + i * 5 + k) * 5,
          x + breite * 0.06,
          yOben + sh,
        );
      }
      ctx.lineTo(breite * 0.24 + 2, yOben + sh);
      ctx.closePath();
      schneeFuell(ctx, 1.4);
      // Schnee an den Spitzen
      schneeKante(ctx, -breite / 2 + 2, -breite / 2 + breite * 0.22, yUnten - 1, 2.5, seed + i, 1.2);
      schneeKante(ctx, breite / 2 - breite * 0.22, breite / 2 - 2, yUnten - 1, 2.5, seed + i + 9, 1.2);
    }
    if (o.deko) {
      for (let i = 0; i < 9; i++) {
        const yy = -h * 0.25 - hash(seed + i) * h * 0.55;
        const brt = b * 0.4 * (1 + yy / h);
        kreis(ctx, (hash(seed * 7 + i) - 0.5) * brt * 1.4, yy, 4);
        fuell(ctx, ['#e53935', '#fdd835', '#42a5f5'][i % 3], 1.2);
      }
    }
    schneeHuegel(ctx, 0, 2, b * 0.75, 10, seed);
  };
  return requisit('tanne', -b / 2 - 10, -h - 10, b + 20, h + 16, zeichne, {
    deckung: h < 80 ? 'niedrig' : 'hoch',
  });
}

// Großer geschmückter Weihnachtsbaum (auch als Eisbaum). Lichter und Stern leuchten zur Laufzeit.
function propWeihnachtsbaum(o = {}) {
  const h = o.h || 240,
    b = h * 0.62,
    eis = !!o.eis;
  const lichter = [];
  const kugeln = [];
  for (let i = 0; i < 5; i++) {
    const t0 = i / 5;
    const y = -h * 0.16 - t0 * h * 0.66 - h * 0.05;
    const breite = b * (1 - t0 * 0.7) * 0.8;
    for (let k = 0; k < 7 - i; k++) {
      const tt = (k + 0.5) / (7 - i);
      lichter.push([-breite / 2 + breite * tt, y - Math.sin(tt * Math.PI) * 6 - 4, LICHTFARBEN[(k + i) % 5]]);
    }
    for (let k = 0; k < 4 - Math.floor(i / 2); k++) {
      const tt = (k + 0.3 + hash(i * 9 + k) * 0.4) / (4 - Math.floor(i / 2));
      kugeln.push([
        -breite / 2 + breite * tt,
        y + 6,
        ['#d32f2f', '#f9a825', '#1e88e5', '#8e24aa'][(k + i) % 4],
      ]);
    }
  }
  const stern = { x: 0, y: -h - 14 };
  const zeichne = (ctx) => {
    rr(ctx, -10, -h * 0.14, 20, h * 0.15, 2);
    fuell(ctx, '#5b3a26', 2);
    for (let i = 0; i < 5; i++) {
      const t0 = i / 5;
      const yUnten = -h * 0.1 - t0 * h * 0.7;
      const yOben = yUnten - h * 0.34;
      const breite = b * (1 - t0 * 0.7);
      ctx.beginPath();
      ctx.moveTo(0, yOben);
      ctx.quadraticCurveTo(-breite * 0.2, yOben + (yUnten - yOben) * 0.6, -breite / 2, yUnten);
      for (let k = 0; k <= 6; k++) ctx.lineTo(-breite / 2 + (breite * k) / 6, yUnten + (k % 2 ? 5 : 0));
      ctx.quadraticCurveTo(breite * 0.2, yOben + (yUnten - yOben) * 0.6, 0, yOben);
      ctx.closePath();
      ctx.fillStyle = eis
        ? vgrad(ctx, yOben, yUnten, [
            [0, 'rgba(225,245,255,0.95)'],
            [1, 'rgba(140,200,240,0.95)'],
          ])
        : vgrad(ctx, yOben, yUnten, [
            [0, '#2f8a55'],
            [1, '#17553a'],
          ]);
      ctx.fill();
      strich(ctx, 2.2);
      if (!eis)
        schneeKante(ctx, -breite * 0.18, breite * 0.18, yOben + (yUnten - yOben) * 0.35, 3, i * 4, 1.2);
      // Girlande
      ctx.beginPath();
      ctx.moveTo(-breite * 0.42, yUnten - 8);
      ctx.quadraticCurveTo(0, yUnten + 6, breite * 0.42, yUnten - 14);
      ctx.strokeStyle = eis ? '#ffffff' : '#f2c84b';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    for (const [x, y, f] of kugeln) {
      kreis(ctx, x, y, 5.5);
      fuell(ctx, eis ? '#bfe9ff' : f, 1.4);
      kreis(ctx, x - 1.8, y - 1.8, 1.6);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fill();
    }
    zeichneLichterkette(ctx, lichter);
    // Geschenke unter dem Baum
    geschenkBox(ctx, -b * 0.3, 0, 30, 24, '#c62828', '#ffd54f');
    geschenkBox(ctx, b * 0.28, 0, 26, 30, '#1565c0', '#ffffff');
    geschenkBox(ctx, -b * 0.05, 2, 22, 16, '#6a1b9a', '#ffd54f');
  };
  return requisit('weihnachtsbaum', -b / 2 - 10, -h - 40, b + 20, h + 44, zeichne, {
    deckung: 'hoch',
    baum: { lichter, stern },
  });
}

function propBusch(o = {}) {
  const b = o.b || 70,
    h = o.h || 44,
    seed = o.seed || 1;
  const zeichne = (ctx) => {
    if (requisitBild(ctx, o.beeren ? 'buschbeeren' : 'busch', b / 70, h / 44)) return;
    const n = 4;
    for (let i = 0; i < n; i++) {
      const x = -b / 2 + b * (0.18 + (i / (n - 1)) * 0.64);
      const r = h * (0.5 + hash(seed + i) * 0.25);
      kreis(ctx, x, -r * 0.9, r);
      fuell(ctx, i % 2 ? '#2a6a45' : '#235c3c', 1.8);
    }
    for (let i = 0; i < n; i++) {
      const x = -b / 2 + b * (0.18 + (i / (n - 1)) * 0.64);
      const r = h * (0.5 + hash(seed + i) * 0.25);
      ell(ctx, x, -r * 1.55, r * 0.8, r * 0.38);
      schneeFuell(ctx, 1.3);
    }
    if (o.beeren)
      for (let i = 0; i < 6; i++) {
        kreis(ctx, -b * 0.35 + hash(seed + i * 3) * b * 0.7, -h * 0.3 - hash(seed + i) * h * 0.4, 2.6);
        fuell(ctx, '#e53935', 1);
      }
    schneeHuegel(ctx, 0, 2, b * 1.05, 9, seed);
  };
  return requisit('busch', -b / 2 - 12, -h * 1.5 - 12, b + 24, h * 1.5 + 18, zeichne, { deckung: 'niedrig' });
}

function propSchneehaufen(o = {}) {
  const b = o.b || 90,
    h = o.h || 40;
  const zeichne = (ctx) => {
    schneeHuegel(ctx, -b * 0.15, 0, b * 0.8, h, o.seed || 1);
    schneeHuegel(ctx, b * 0.2, 0, b * 0.7, h * 0.75, (o.seed || 1) + 4);
  };
  return requisit('schneehaufen', -b / 2 - 10, -h * 1.2 - 8, b + 20, h * 1.2 + 12, zeichne, {
    deckung: 'niedrig',
  });
}

function propZaun(o = {}) {
  const l = o.l || 160,
    h = o.h || 42;
  const zeichne = (ctx) => {
    ctx.fillStyle = '#7a5134';
    for (const y of [-h * 0.75, -h * 0.35]) {
      rr(ctx, -l / 2, y, l, 7, 2);
      fuell(ctx, '#7a5134', 1.6);
    }
    for (let x = -l / 2 + 6; x <= l / 2 - 6; x += 18) {
      poly(ctx, [x - 6, 0, x - 6, -h, x, -h - 8, x + 6, -h, x + 6, 0]);
      fuell(ctx, '#946541', 1.6);
      schneeKante(ctx, x - 7, x + 7, -h - 1, 2.5, x, 1.1);
    }
    schneeKante(ctx, -l / 2, l / 2, -h * 0.75, 2.5, 3, 1.2);
    schneeHuegel(ctx, 0, 3, l + 20, 10, 2);
  };
  return requisit('zaun', -l / 2 - 14, -h - 14, l + 28, h + 20, zeichne, { deckung: 'niedrig' });
}

function propLaterne(o = {}) {
  const h = o.h || 115;
  const zeichne = (ctx) => {
    rr(ctx, -3, -h, 6, h, 2);
    fuell(ctx, '#2f2f3a', 1.6);
    rr(ctx, -9, -8, 18, 8, 2);
    fuell(ctx, '#2f2f3a', 1.6);
    poly(ctx, [-12, -h + 2, 12, -h + 2, 8, -h - 22, -8, -h - 22]);
    fuell(ctx, '#ffe9a0', 1.8);
    poly(ctx, [-15, -h - 22, 15, -h - 22, 0, -h - 34]);
    fuell(ctx, '#2f2f3a', 1.8);
    schneeKante(ctx, -14, 14, -h - 26, 3, 3, 1.2);
    ctx.beginPath();
    ctx.moveTo(-3, -h * 0.6);
    ctx.lineTo(-14, -h * 0.6 + 12);
    ctx.moveTo(3, -h * 0.6);
    ctx.lineTo(14, -h * 0.6 + 12);
    ctx.strokeStyle = '#d32f2f';
    ctx.lineWidth = 3;
    ctx.stroke();
    kreis(ctx, 0, -h * 0.6, 4);
    fuell(ctx, '#d32f2f', 1.2);
  };
  return requisit('laterne', -18, -h - 40, 36, h + 44, zeichne, {
    effekte: [{ art: 'leuchten', x: 0, y: -h - 10, r: 46 }],
  });
}

function propStein(o = {}) {
  const b = o.b || 60,
    h = o.h || 36;
  const zeichne = (ctx) => {
    if (requisitBild(ctx, 'stein', b / 62, h / 36)) return;
    ctx.beginPath();
    ctx.moveTo(-b / 2, 0);
    ctx.quadraticCurveTo(-b / 2, -h, -b * 0.1, -h);
    ctx.quadraticCurveTo(b / 2, -h * 1.05, b / 2, 0);
    ctx.closePath();
    fuell(
      ctx,
      vgrad(ctx, -h, 0, [
        [0, '#8c93a3'],
        [1, '#5b6172'],
      ]),
      2,
    );
    ell(ctx, -b * 0.05, -h * 0.92, b * 0.34, h * 0.2);
    schneeFuell(ctx, 1.3);
    schneeHuegel(ctx, 0, 2, b * 1.1, 8, 3);
  };
  return requisit('stein', -b / 2 - 10, -h - 10, b + 20, h + 14, zeichne, { deckung: 'niedrig' });
}

function propStumpf(o = {}) {
  const b = o.b || 36,
    h = o.h || 30;
  const zeichne = (ctx) => {
    if (requisitBild(ctx, 'stumpf', b / 40, h / 30)) return;
    ctx.beginPath();
    ctx.moveTo(-b / 2 - 4, 0);
    ctx.lineTo(-b / 2, -h);
    ctx.lineTo(b / 2, -h);
    ctx.lineTo(b / 2 + 4, 0);
    ctx.closePath();
    fuell(ctx, '#6d4527', 2);
    ell(ctx, 0, -h, b / 2, 6);
    fuell(ctx, '#c9965e', 1.6);
    ell(ctx, 0, -h - 3, b / 2 - 2, 5);
    schneeFuell(ctx, 1.2);
  };
  return requisit('stumpf', -b / 2 - 8, -h - 12, b + 16, h + 14, zeichne, { deckung: 'niedrig' });
}

function propBaumstamm(o = {}) {
  const l = o.l || 120,
    r = o.r || 18;
  const zeichne = (ctx) => {
    if (requisitBild(ctx, 'baumstamm', l / 120, r / 18)) return;
    rr(ctx, -l / 2, -r * 2, l, r * 2, r);
    fuell(ctx, '#7a4e2c', 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-l / 2 + 20 + i * 22, -r * 1.6);
      ctx.lineTo(-l / 2 + 40 + i * 22, -r * 1.6);
      ctx.stroke();
    }
    ell(ctx, l / 2 - 4, -r, r * 0.55, r);
    fuell(ctx, '#c9965e', 1.8);
    schneeKante(ctx, -l / 2 + 6, l / 2 - 8, -r * 2, 4, 6, 1.3);
  };
  return requisit('baumstamm', -l / 2 - 8, -r * 2 - 14, l + 16, r * 2 + 16, zeichne, { deckung: 'niedrig' });
}

function propBrunnen() {
  const zeichne = (ctx) => {
    if (requisitBild(ctx, 'brunnen')) return;
    rr(ctx, -34, -40, 68, 40, 6);
    fuell(ctx, '#9aa0ad', 2);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let i = 0; i < 3; i++) ctx.fillRect(-34, -30 + i * 10, 68, 2);
    for (const x of [-28, 24]) {
      rr(ctx, x, -100, 6, 62, 1);
      fuell(ctx, '#6b4329', 1.6);
    }
    poly(ctx, [-44, -94, 0, -128, 44, -94]);
    fuell(ctx, '#8d3b2f', 2);
    dachSchnee(ctx, -44, -94, 0, -128, 44, -94, 7, 3);
    schneeKante(ctx, -36, 36, -40, 4, 5, 1.3);
    ctx.beginPath();
    ctx.moveTo(0, -94);
    ctx.lineTo(0, -60);
    strich(ctx, 1.5);
    rr(ctx, -6, -62, 12, 12, 2);
    fuell(ctx, '#7a5134', 1.4);
  };
  return requisit('brunnen', -50, -140, 100, 144, zeichne, { deckung: 'hoch' });
}

function propSchlitten(o = {}) {
  const zeichne = (ctx) => {
    if (requisitBild(ctx, o.farbe === '#1565c0' ? 'schlittenblau' : 'schlittenrot')) return;
    ctx.beginPath();
    ctx.moveTo(-50, -4);
    ctx.lineTo(40, -4);
    ctx.quadraticCurveTo(58, -4, 56, -20);
    ctx.strokeStyle = UMRISS;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = '#e0b84a';
    ctx.lineWidth = 3;
    ctx.stroke();
    poly(ctx, [-46, -10, 40, -10, 44, -34, -40, -36]);
    fuell(ctx, o.farbe || '#c62828', 2);
    geschenkBox(ctx, -20, -34, 24, 20, '#2e7d32', '#ffd54f');
    geschenkBox(ctx, 8, -34, 20, 26, '#1565c0', '#ffffff');
  };
  return requisit('schlitten', -60, -66, 124, 70, zeichne, { deckung: 'niedrig' });
}

function propBank() {
  const zeichne = (ctx) => {
    if (requisitBild(ctx, 'bank')) return;
    for (const x of [-40, 34]) {
      rr(ctx, x, -24, 6, 24, 1);
      fuell(ctx, '#3a3a44', 1.4);
    }
    rr(ctx, -48, -28, 96, 7, 2);
    fuell(ctx, '#8a5a35', 1.6);
    rr(ctx, -48, -52, 96, 7, 2);
    fuell(ctx, '#8a5a35', 1.6);
    rr(ctx, -48, -42, 96, 7, 2);
    fuell(ctx, '#8a5a35', 1.6);
    schneeKante(ctx, -48, 48, -29, 3, 2, 1.2);
    schneeKante(ctx, -48, 48, -53, 3, 7, 1.2);
  };
  return requisit('bank', -56, -64, 112, 68, zeichne, { deckung: 'niedrig' });
}

function propKisten() {
  const zeichne = (ctx) => {
    if (requisitBild(ctx, 'kisten')) return;
    const kiste = (x, y, s) => {
      rr(ctx, x - s / 2, y - s, s, s, 2);
      fuell(ctx, '#a0703f', 1.8);
      ctx.beginPath();
      ctx.moveTo(x - s / 2 + 3, y - 3);
      ctx.lineTo(x + s / 2 - 3, y - s + 3);
      ctx.moveTo(x - s / 2 + 3, y - s + 3);
      ctx.lineTo(x + s / 2 - 3, y - 3);
      ctx.strokeStyle = '#6d4527';
      ctx.lineWidth = 3;
      ctx.stroke();
    };
    kiste(-18, 0, 36);
    kiste(18, 0, 32);
    kiste(-4, -36, 30);
    schneeKante(ctx, -20, 12, -66, 3, 1, 1.2);
  };
  return requisit('kisten', -44, -78, 88, 82, zeichne, { deckung: 'niedrig' });
}

function propFass() {
  const zeichne = (ctx) => {
    if (requisitBild(ctx, 'fass')) return;
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.quadraticCurveTo(-26, -24, -18, -48);
    ctx.lineTo(18, -48);
    ctx.quadraticCurveTo(26, -24, 18, 0);
    ctx.closePath();
    fuell(ctx, '#8a5a35', 2);
    for (const y of [-10, -38]) {
      ctx.beginPath();
      ctx.moveTo(-21, y);
      ctx.lineTo(21, y);
      ctx.strokeStyle = '#3a3a44';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ell(ctx, 0, -48, 18, 5);
    schneeFuell(ctx, 1.3);
  };
  return requisit('fass', -28, -58, 56, 62, zeichne, { deckung: 'niedrig' });
}

// Marktbude mit gestreiftem Dach, Schild und Lichterkette
function propMarktstand(o = {}) {
  const b = o.b || 150,
    th = 48,
    ph = 118,
    seed = o.seed || 1;
  const [f1, f2] = o.farben || ['#c62828', '#fafafa'];
  const lichter = lichterkette(-b / 2 + 6, b / 2 - 6, -ph + 14, 7, 14, seed);
  const zeichne = (ctx) => {
    // Rückwand
    ctx.beginPath();
    ctx.rect(-b / 2 + 6, -ph, b - 12, ph - th);
    fuell(ctx, '#6b4329', 1.8);
    ctx.fillStyle = 'rgba(255,190,90,0.25)';
    ctx.fillRect(-b / 2 + 6, -ph, b - 12, ph - th);
    // Ware im Regal
    for (let i = 0; i < 6; i++) {
      const x = -b / 2 + 20 + i * ((b - 40) / 5);
      if (o.ware === 'herzen') {
        ctx.beginPath();
        const y = -ph + 40 + (i % 2) * 6;
        ctx.moveTo(x, y + 8);
        ctx.bezierCurveTo(x - 12, y - 2, x - 6, y - 10, x, y - 3);
        ctx.bezierCurveTo(x + 6, y - 10, x + 12, y - 2, x, y + 8);
        fuell(ctx, '#a0522d', 1.3);
        ctx.beginPath();
        ctx.moveTo(x - 4, y);
        ctx.lineTo(x + 4, y);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else if (o.ware === 'kerzen') {
        rr(ctx, x - 4, -ph + 32 + (i % 2) * 6, 8, 24, 2);
        fuell(ctx, ['#ef5350', '#fff59d', '#81d4fa'][i % 3], 1.2);
        ell(ctx, x, -ph + 28 + (i % 2) * 6, 2.5, 4);
        ctx.fillStyle = '#ffb300';
        ctx.fill();
      } else if (o.ware === 'spielzeug') {
        rr(ctx, x - 7, -ph + 36, 14, 14, 3);
        fuell(ctx, ['#e53935', '#43a047', '#1e88e5'][i % 3], 1.2);
        kreis(ctx, x, -ph + 30, 5);
        fuell(ctx, '#ffcc80', 1.2);
      } else {
        rr(ctx, x - 6, -ph + 34, 12, 20, 3);
        fuell(ctx, i % 2 ? '#b71c1c' : '#5d4037', 1.2);
      }
    }
    // Pfosten
    for (const x of [-b / 2 + 2, b / 2 - 8]) {
      rr(ctx, x, -ph, 6, ph, 1);
      fuell(ctx, '#7a4e2c', 1.5);
    }
    // Theke
    rr(ctx, -b / 2, -th, b, th, 3);
    fuell(ctx, '#9b6a3e', 2.2);
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 1.5;
    for (let x = -b / 2 + 14; x < b / 2; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, -th + 8);
      ctx.lineTo(x, 0);
      ctx.stroke();
    }
    rr(ctx, -b / 2 - 4, -th - 6, b + 8, 8, 2);
    fuell(ctx, '#7a4e2c', 1.8);
    schneeKante(ctx, -b / 2 - 4, b / 2 + 4, -th - 6, 2.5, seed, 1.2);
    // Girlande an der Theke
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const x = -b / 2 + (b * i) / 4;
      if (i === 0) ctx.moveTo(x, -th + 4);
      else ctx.quadraticCurveTo(x - b / 8, -th + 16, x, -th + 4);
    }
    ctx.strokeStyle = '#2e7d32';
    ctx.lineWidth = 5;
    ctx.stroke();
    // Dach mit Streifen und Bogenkante
    const dy = -ph;
    poly(ctx, [-b / 2 - 12, dy + 4, -b / 2 + 6, dy - 30, b / 2 - 6, dy - 30, b / 2 + 12, dy + 4]);
    ctx.save();
    ctx.clip();
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 ? f2 : f1;
      ctx.fillRect(-b / 2 - 12 + i * ((b + 24) / 11), dy - 34, (b + 24) / 11 + 1, 40);
    }
    ctx.restore();
    poly(ctx, [-b / 2 - 12, dy + 4, -b / 2 + 6, dy - 30, b / 2 - 6, dy - 30, b / 2 + 12, dy + 4]);
    strich(ctx, 2.2);
    ctx.beginPath();
    const n = 9;
    ctx.moveTo(-b / 2 - 12, dy + 4);
    for (let i = 0; i < n; i++) {
      const x0 = -b / 2 - 12 + ((b + 24) * i) / n;
      const x1 = -b / 2 - 12 + ((b + 24) * (i + 1)) / n;
      ctx.quadraticCurveTo((x0 + x1) / 2, dy + 16, x1, dy + 4);
    }
    ctx.closePath();
    fuell(ctx, f1, 1.8);
    dachSchnee(ctx, -b / 2 - 10, dy - 26, 0, dy - 34, b / 2 + 10, dy - 26, 6, seed);
    // Schild
    if (o.schild) {
      rr(ctx, -b * 0.32, dy - 58, b * 0.64, 22, 5);
      fuell(ctx, '#fff3d6', 2);
      ctx.fillStyle = '#7a2414';
      ctx.font = 'bold 13px Trebuchet MS, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(o.schild, 0, dy - 46);
      schneeKante(ctx, -b * 0.32, b * 0.32, dy - 58, 3, seed + 2, 1.2);
    }
    zeichneLichterkette(ctx, lichter);
    schneeHuegel(ctx, 0, 3, b + 30, 9, seed);
  };
  return requisit('marktstand', -b / 2 - 20, -ph - 64, b + 40, ph + 70, zeichne, {
    deckung: 'niedrig',
    deckHoehe: th,
    effekte: [
      { art: 'funkeln', punkte: lichter },
      { art: 'leuchten', x: 0, y: -ph + 40, r: 70, farbe: 'rgba(255,200,110,0.3)' },
    ],
  });
}

// ---------------------------------------------------------------- Werkstatt

function propWerkbank(o = {}) {
  const b = o.b || 140,
    h = 52;
  const zeichne = (ctx) => {
    for (const x of [-b / 2 + 6, b / 2 - 14]) {
      rr(ctx, x, -h, 8, h, 1);
      fuell(ctx, '#6d4527', 1.6);
    }
    rr(ctx, -b / 2, -h - 10, b, 12, 3);
    fuell(ctx, '#b07a45', 2.2);
    rr(ctx, -b / 2 + 10, -h + 14, b - 20, 26, 3);
    fuell(ctx, '#8a5a35', 1.8);
    for (const x of [-b / 4, b / 4]) {
      rr(ctx, x - 14, -h + 20, 28, 14, 2);
      fuell(ctx, '#a0703f', 1.4);
      kreis(ctx, x, -h + 27, 2.4);
      fuell(ctx, '#e0b84a', 1);
    }
    // Spielzeug auf der Bank
    if (o.ware !== 'teddy') {
      // Schaukelpferd
      ctx.beginPath();
      ctx.arc(-b * 0.18, -h - 30, 26, Math.PI * 0.2, Math.PI * 0.8);
      ctx.strokeStyle = '#8d3b2f';
      ctx.lineWidth = 4;
      ctx.stroke();
      ell(ctx, -b * 0.18, -h - 22, 16, 9);
      fuell(ctx, '#f5f5f5', 1.6);
      ell(ctx, -b * 0.18 + 15, -h - 34, 6, 9, 0.5);
      fuell(ctx, '#f5f5f5', 1.6);
      kreis(ctx, -b * 0.18 + 17, -h - 36, 1.4);
      ctx.fillStyle = UMRISS;
      ctx.fill();
    }
    // Teddy
    kreis(ctx, b * 0.2, -h - 18, 12);
    fuell(ctx, '#b5793f', 1.8);
    kreis(ctx, b * 0.2, -h - 38, 9);
    fuell(ctx, '#b5793f', 1.8);
    for (const dx of [-7, 7]) {
      kreis(ctx, b * 0.2 + dx, -h - 45, 3.5);
      fuell(ctx, '#b5793f', 1.4);
    }
    kreis(ctx, b * 0.2, -h - 35, 3);
    fuell(ctx, '#e8c39a', 1);
    // Hammer
    rr(ctx, b * 0.36, -h - 14, 4, 18, 1);
    fuell(ctx, '#8a5a35', 1.2);
    rr(ctx, b * 0.36 - 6, -h - 18, 16, 6, 1);
    fuell(ctx, '#7d8597', 1.2);
  };
  return requisit('werkbank', -b / 2 - 8, -h - 70, b + 16, h + 74, zeichne, {
    deckung: 'niedrig',
    deckHoehe: h + 10,
  });
}

function propRegal(o = {}) {
  const b = o.b || 110,
    h = o.h || 180;
  const zeichne = (ctx) => {
    rr(ctx, -b / 2, -h, b, h, 2);
    fuell(ctx, '#7a4e2c', 2.2);
    ctx.fillStyle = '#5b3a26';
    ctx.fillRect(-b / 2 + 6, -h + 6, b - 12, h - 10);
    const boeden = 4;
    for (let i = 0; i < boeden; i++) {
      const y = -h + 6 + ((h - 10) * (i + 1)) / boeden;
      rr(ctx, -b / 2 + 2, y - 6, b - 4, 7, 1);
      fuell(ctx, '#a0703f', 1.4);
      // Spielzeug
      for (let k = 0; k < 3; k++) {
        const x = -b / 2 + 20 + k * ((b - 40) / 2);
        const art = (i * 3 + k + (o.seed || 0)) % 5;
        if (art === 0) {
          rr(ctx, x - 9, y - 26, 18, 20, 3);
          fuell(ctx, '#e53935', 1.4);
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('A', x, y - 12);
        } else if (art === 1) {
          kreis(ctx, x, y - 15, 9);
          fuell(ctx, '#1e88e5', 1.4);
          ctx.beginPath();
          ctx.moveTo(x - 9, y - 15);
          ctx.lineTo(x + 9, y - 15);
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (art === 2) {
          rr(ctx, x - 5, y - 30, 10, 24, 3);
          fuell(ctx, '#43a047', 1.4);
          kreis(ctx, x, y - 32, 5);
          fuell(ctx, '#ffcc80', 1.2);
        } else if (art === 3) {
          geschenkBox(ctx, x, y - 6, 18, 16, '#8e24aa', '#ffd54f');
        } else {
          rr(ctx, x - 10, y - 18, 20, 10, 2);
          fuell(ctx, '#fdd835', 1.4);
          kreis(ctx, x - 5, y - 7, 3);
          fuell(ctx, '#333', 1);
          kreis(ctx, x + 5, y - 7, 3);
          fuell(ctx, '#333', 1);
        }
      }
    }
  };
  return requisit('regal', -b / 2 - 6, -h - 6, b + 12, h + 10, zeichne, { deckung: 'hoch' });
}

function propGeschenkberg(o = {}) {
  const seed = o.seed || 1;
  const zeichne = (ctx) => {
    const farben = ['#c62828', '#1565c0', '#2e7d32', '#6a1b9a', '#ef6c00', '#00838f'];
    const baender = ['#ffd54f', '#ffffff', '#ffd54f', '#f48fb1'];
    const lagen = [
      [-48, 0, 34, 30],
      [-12, 0, 40, 36],
      [28, 0, 30, 26],
      [-30, -30, 28, 24],
      [6, -36, 32, 26],
      [-10, -60, 24, 22],
    ];
    lagen.forEach(([x, y, w, h], i) =>
      geschenkBox(ctx, x + 6, y, w, h, farben[(i + seed) % 6], baender[(i + seed) % 4]),
    );
  };
  return requisit('geschenkberg', -64, -100, 128, 104, zeichne, { deckung: 'niedrig', deckHoehe: 60 });
}

// Kamin (Feuerstelle) der Werkstatt: die Öffnung dient als "Schornstein", aus dem Wichtel krabbeln.
function propOfen() {
  const b = 170,
    h = 160;
  const oeff = { x0: -42, y0: -76, x1: 42, y1: -4 };
  const zeichne = (ctx) => {
    rr(ctx, -b / 2, -h, b, h, 4);
    fuell(ctx, '#9c6b5a', 2.4);
    ctx.save();
    rr(ctx, -b / 2, -h, b, h, 4);
    ctx.clip();
    for (let r = 0; r < 12; r++)
      for (let c = -1; c < 8; c++) {
        rr(ctx, -b / 2 + c * 26 + (r % 2) * 13, -h + r * 14, 24, 12, 2);
        ctx.fillStyle = hash(r * 11 + c) > 0.5 ? '#a8705c' : '#8c5c4b';
        ctx.fill();
      }
    ctx.restore();
    rr(ctx, -b / 2, -h, b, h, 4);
    strich(ctx, 2.4);
    rr(ctx, oeff.x0 - 8, oeff.y0 - 8, oeff.x1 - oeff.x0 + 16, -oeff.y0 + 8, 30);
    fuell(ctx, '#5e3b30', 2);
    rr(ctx, oeff.x0, oeff.y0, oeff.x1 - oeff.x0, -oeff.y0, 26);
    fuell(ctx, '#1d1218', 2);
    // Holzscheite
    for (const [x, r] of [
      [-16, 0.2],
      [14, -0.25],
    ]) {
      ctx.save();
      ctx.translate(x, -10);
      ctx.rotate(r);
      rr(ctx, -20, -5, 40, 10, 5);
      fuell(ctx, '#6d4527', 1.4);
      ctx.restore();
    }
    // Sims
    rr(ctx, -b / 2 - 12, -h - 4, b + 24, 14, 3);
    fuell(ctx, '#6d4527', 2.2);
    // Girlande und Strümpfe
    ctx.beginPath();
    ctx.moveTo(-b / 2 - 8, -h + 10);
    ctx.quadraticCurveTo(0, -h + 34, b / 2 + 8, -h + 10);
    ctx.strokeStyle = '#2e7d32';
    ctx.lineWidth = 7;
    ctx.stroke();
    [-50, -10, 30].forEach((x, i) => {
      ctx.beginPath();
      ctx.moveTo(x, -h + 16);
      ctx.lineTo(x + 14, -h + 16);
      ctx.lineTo(x + 14, -h + 40);
      ctx.quadraticCurveTo(x + 22, -h + 42, x + 20, -h + 50);
      ctx.lineTo(x + 2, -h + 50);
      ctx.quadraticCurveTo(x - 2, -h + 44, x, -h + 38);
      ctx.closePath();
      fuell(ctx, ['#c62828', '#2e7d32', '#1565c0'][i], 1.6);
      rr(ctx, x - 1, -h + 14, 16, 7, 2);
      fuell(ctx, '#fafafa', 1.2);
    });
    // Kerzen auf dem Sims
    for (const x of [-60, 64]) {
      rr(ctx, x - 4, -h - 26, 8, 22, 2);
      fuell(ctx, '#fff8e1', 1.4);
    }
  };
  return requisit('ofen', -b / 2 - 16, -h - 46, b + 32, h + 50, zeichne, {
    deckung: 'hoch',
    kamine: [{ x: 0, y: oeff.y1 - 2, b: 70, ofen: oeff }],
    effekte: [
      { art: 'feuer', x: 0, y: -8, b: 46, h: 46 },
      { art: 'leuchten', x: -60, y: -h - 30, r: 22 },
      { art: 'leuchten', x: 64, y: -h - 30, r: 22 },
    ],
  });
}

function propStanduhr() {
  const zeichne = (ctx) => {
    rr(ctx, -24, -170, 48, 170, 6);
    fuell(ctx, '#7a4e2c', 2.2);
    rr(ctx, -30, -196, 60, 34, 10);
    fuell(ctx, '#8a5a35', 2.2);
    kreis(ctx, 0, -180, 18);
    fuell(ctx, '#fbf5e6', 2);
    rr(ctx, -14, -140, 28, 100, 6);
    fuell(ctx, '#3b2a2a', 1.8);
    ctx.beginPath();
    ctx.moveTo(0, -140);
    ctx.lineTo(0, -70);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2;
    ctx.stroke();
    kreis(ctx, 0, -66, 8);
    fuell(ctx, '#d4af37', 1.4);
  };
  return requisit('standuhr', -36, -204, 72, 208, zeichne, { deckung: 'hoch' });
}

function propFoerderband() {
  const l = 220;
  const zeichne = (ctx) => {
    for (const x of [-l / 2 + 14, 0, l / 2 - 20]) {
      rr(ctx, x, -40, 6, 40, 1);
      fuell(ctx, '#5c6270', 1.4);
    }
    rr(ctx, -l / 2, -52, l, 16, 8);
    fuell(ctx, '#3d4250', 2.2);
    for (let x = -l / 2 + 8; x < l / 2; x += 16) {
      kreis(ctx, x, -44, 4);
      fuell(ctx, '#8a92a3', 1);
    }
    geschenkBox(ctx, -60, -52, 30, 24, '#c62828', '#ffd54f');
    geschenkBox(ctx, 10, -52, 26, 30, '#2e7d32', '#ffffff');
    geschenkBox(ctx, 70, -52, 30, 22, '#1565c0', '#ffd54f');
  };
  return requisit('foerderband', -l / 2 - 8, -96, l + 16, 100, zeichne, {
    deckung: 'niedrig',
    deckHoehe: 52,
  });
}

function propSack() {
  const zeichne = (ctx) => {
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.quadraticCurveTo(-46, -40, -18, -62);
    ctx.lineTo(18, -62);
    ctx.quadraticCurveTo(46, -40, 34, 0);
    ctx.closePath();
    fuell(ctx, '#a07a52', 2.2);
    ctx.beginPath();
    ctx.moveTo(-18, -62);
    ctx.lineTo(-24, -74);
    ctx.lineTo(24, -74);
    ctx.lineTo(18, -62);
    fuell(ctx, '#8d6942', 1.8);
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.translate(-14 + i * 9, -78);
      ctx.rotate(-0.4 + i * 0.25);
      rr(ctx, -6, -10, 12, 16, 1);
      fuell(ctx, '#fffdf2', 1.2);
      ctx.restore();
    }
    rr(ctx, -20, -64, 40, 6, 3);
    fuell(ctx, '#c62828', 1.4);
  };
  return requisit('sack', -50, -96, 100, 100, zeichne, { deckung: 'niedrig' });
}

// ---------------------------------------------------------------- Wald

function propFutterkrippe() {
  const zeichne = (ctx) => {
    for (const x of [-46, 40]) {
      rr(ctx, x, -96, 6, 96, 1);
      fuell(ctx, '#6d4527', 1.6);
    }
    poly(ctx, [-46, -40, 46, -40, 36, -78, -36, -78]);
    fuell(ctx, '#8a5a35', 2);
    ctx.strokeStyle = '#5b3a26';
    ctx.lineWidth = 2;
    for (let x = -36; x <= 36; x += 9) {
      ctx.beginPath();
      ctx.moveTo(x, -42);
      ctx.lineTo(x * 0.8, -76);
      ctx.stroke();
    }
    ell(ctx, 0, -78, 34, 8);
    fuell(ctx, '#e6c45a', 1.6);
    poly(ctx, [-58, -94, 0, -126, 58, -94]);
    fuell(ctx, '#7a4e2c', 2);
    dachSchnee(ctx, -58, -94, 0, -126, 58, -94, 8, 5);
  };
  return requisit('futterkrippe', -66, -140, 132, 144, zeichne, { deckung: 'hoch' });
}

// ---------------------------------------------------------------- Nordpol

function propIglu(o = {}) {
  const r = o.r || 70;
  const zeichne = (ctx) => {
    ctx.beginPath();
    ctx.arc(0, 0, r, Math.PI, 0);
    ctx.closePath();
    fuell(
      ctx,
      vgrad(ctx, -r, 0, [
        [0, '#ffffff'],
        [1, '#c6dcf5'],
      ]),
      2.4,
    );
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, Math.PI, 0);
    ctx.clip();
    ctx.strokeStyle = 'rgba(80,120,170,0.35)';
    ctx.lineWidth = 1.5;
    for (let i = 1; i < 5; i++) {
      const y = -r * (i / 5);
      ctx.beginPath();
      ctx.moveTo(-r, y);
      ctx.lineTo(r, y);
      ctx.stroke();
      for (let k = -4; k <= 4; k++) {
        const x = k * (r / 4) + (i % 2) * (r / 8);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + r / 5);
        ctx.stroke();
      }
    }
    ctx.restore();
    // Eingangstunnel
    ctx.beginPath();
    ctx.moveTo(-r * 0.36, 0);
    ctx.lineTo(-r * 0.36, -r * 0.32);
    ctx.arc(0, -r * 0.32, r * 0.36, Math.PI, 0);
    ctx.lineTo(r * 0.36, 0);
    ctx.closePath();
    fuell(ctx, '#e3eefb', 2);
    ctx.beginPath();
    ctx.moveTo(-r * 0.22, 0);
    ctx.lineTo(-r * 0.22, -r * 0.3);
    ctx.arc(0, -r * 0.3, r * 0.22, Math.PI, 0);
    ctx.lineTo(r * 0.22, 0);
    ctx.closePath();
    fuell(ctx, '#23304d', 1.8);
    // Abzugsrohr
    rr(ctx, r * 0.35 - 6, -r * 0.94 - 24, 12, 30, 2);
    fuell(ctx, '#7d8597', 1.8);
    rr(ctx, r * 0.35 - 9, -r * 0.94 - 28, 18, 6, 2);
    fuell(ctx, '#5c6270', 1.6);
  };
  return requisit('iglu', -r - 8, -r - 44, r * 2 + 16, r + 48, zeichne, {
    deckung: 'hoch',
    kamine: [{ x: r * 0.35, y: -r * 0.94 - 28, b: 18 }],
    effekte: [{ art: 'rauch', x: r * 0.35, y: -r * 0.94 - 32 }],
  });
}

function propEisblock(o = {}) {
  const b = o.b || 70,
    h = o.h || 50;
  const zeichne = (ctx) => {
    const block = (x, y, w, hh) => {
      rr(ctx, x - w / 2, y - hh, w, hh, 6);
      fuell(
        ctx,
        vgrad(ctx, y - hh, y, [
          [0, 'rgba(220,245,255,0.98)'],
          [1, 'rgba(120,190,235,0.98)'],
        ]),
        2,
      );
      ctx.beginPath();
      ctx.moveTo(x - w / 2 + 6, y - hh + 8);
      ctx.lineTo(x - w / 2 + 16, y - hh + 22);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 3;
      ctx.stroke();
    };
    block(-b * 0.2, 0, b * 0.6, h);
    block(b * 0.25, 0, b * 0.5, h * 0.7);
    if (o.stapel) block(0, -h + 4, b * 0.45, h * 0.6);
    schneeKante(ctx, -b * 0.45, b * 0.05, -h, 3, 2, 1.2);
  };
  return requisit('eisblock', -b / 2 - 14, -h * 1.7 - 10, b + 28, h * 1.7 + 14, zeichne, {
    deckung: o.stapel ? 'hoch' : 'niedrig',
  });
}

function propNordpolStange() {
  const h = 210;
  const zeichne = (ctx) => {
    rr(ctx, -7, -h, 14, h, 3);
    fuell(ctx, '#ffffff', 2);
    ctx.save();
    rr(ctx, -7, -h, 14, h, 3);
    ctx.clip();
    ctx.fillStyle = '#d32f2f';
    for (let y = -h; y < 0; y += 22) {
      poly(ctx, [-8, y, 8, y - 10, 8, y, -8, y + 10]);
      ctx.fill();
    }
    ctx.restore();
    // Schilder
    ctx.save();
    ctx.translate(0, -120);
    ctx.rotate(-0.08);
    poly(ctx, [6, -12, 84, -12, 96, 0, 84, 12, 6, 12]);
    fuell(ctx, '#f3e2b5', 2);
    ctx.fillStyle = '#7a2414';
    ctx.font = 'bold 12px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NORDPOL', 48, 1);
    ctx.restore();
    ctx.save();
    ctx.translate(0, -84);
    ctx.rotate(0.06);
    poly(ctx, [-6, -11, -78, -11, -90, 0, -78, 11, -6, 11]);
    fuell(ctx, '#cfe8ff', 2);
    ctx.fillStyle = '#1b3a6b';
    ctx.font = 'bold 10px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Werkstatt →', -45, 1);
    ctx.restore();
    schneeHuegel(ctx, 0, 3, 80, 14, 3);
  };
  return requisit('nordpolstange', -96, -h - 30, 196, h + 36, zeichne, {});
}

// ---------------------------------------------------------------- Burg

function zinnenMauer(ctx, x0, x1, oben, unten, seed) {
  ctx.beginPath();
  ctx.moveTo(x0, unten);
  ctx.lineTo(x0, oben);
  const z = 18;
  for (let x = x0; x < x1 - 1; x += z * 2) {
    ctx.lineTo(x, oben - 16);
    ctx.lineTo(Math.min(x + z, x1), oben - 16);
    ctx.lineTo(Math.min(x + z, x1), oben);
    ctx.lineTo(Math.min(x + z * 2, x1), oben);
  }
  ctx.lineTo(x1, unten);
  ctx.closePath();
  ctx.fillStyle = vgrad(ctx, oben, unten, [
    [0, '#a7a3ad'],
    [1, '#7e7a87'],
  ]);
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (let r = 0; r * 16 < unten - oben + 20; r++)
    for (let c = -1; c * 30 < x1 - x0 + 30; c++) {
      rr(ctx, x0 + c * 30 + (r % 2) * 15, oben - 16 + r * 16, 28, 14, 3);
      ctx.fillStyle = hash(seed + r * 13 + c) > 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.07)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(40,30,50,0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(x0, unten);
  ctx.lineTo(x0, oben);
  for (let x = x0; x < x1 - 1; x += z * 2) {
    ctx.lineTo(x, oben - 16);
    ctx.lineTo(Math.min(x + z, x1), oben - 16);
    ctx.lineTo(Math.min(x + z, x1), oben);
    ctx.lineTo(Math.min(x + z * 2, x1), oben);
  }
  ctx.lineTo(x1, unten);
  strich(ctx, 2.2);
  for (let x = x0; x < x1 - 1; x += z * 2)
    schneeKante(ctx, x, Math.min(x + z, x1), oben - 16, 3, seed + x, 1.2);
  schneeKante(ctx, x0, x1, oben, 2, seed + 1, 0);
}

function girlande(ctx, x0, x1, y) {
  ctx.beginPath();
  const n = Math.max(1, Math.round((x1 - x0) / 60));
  ctx.moveTo(x0, y);
  for (let i = 1; i <= n; i++)
    ctx.quadraticCurveTo(x0 + ((i - 0.5) * (x1 - x0)) / n, y + 18, x0 + (i * (x1 - x0)) / n, y);
  ctx.strokeStyle = '#2e7d32';
  ctx.lineWidth = 7;
  ctx.stroke();
  for (let i = 0; i <= n; i++) {
    const x = x0 + (i * (x1 - x0)) / n;
    poly(ctx, [x, y, x - 7, y + 10, x, y + 5, x + 7, y + 10]);
    fuell(ctx, '#d32f2f', 1.2);
  }
}

function propBurgmauer(o = {}) {
  const l = o.l || 280,
    h = o.h || 150,
    seed = o.seed || 1;
  const zeichne = (ctx) => {
    zinnenMauer(ctx, -l / 2, l / 2, -h, 0, seed);
    girlande(ctx, -l / 2 + 10, l / 2 - 10, -h + 16);
    if (o.kranz !== false) kranz(ctx, 0, -h * 0.5, 16);
    if (o.fenster)
      for (const x of [-l * 0.3, l * 0.3]) fensterLicht(ctx, x - 10, -h * 0.62, 20, 30, { rund: true });
    schneeHuegel(ctx, -l * 0.25, 3, l * 0.5, 12, seed);
    schneeHuegel(ctx, l * 0.25, 3, l * 0.45, 9, seed + 2);
  };
  return requisit('burgmauer', -l / 2 - 10, -h - 30, l + 20, h + 34, zeichne, { deckung: 'hoch' });
}

function propBurgturm(o = {}) {
  const b = o.b || 96,
    h = o.h || 250,
    dh = o.dachHoehe || 110;
  const glocke = !!o.glocke;
  const zeichne = (ctx) => {
    zinnenMauer(ctx, -b / 2, b / 2, -h, 0, o.seed || 3);
    // Kegeldach
    poly(ctx, [-b / 2 - 10, -h - 14, 0, -h - 14 - dh, b / 2 + 10, -h - 14]);
    fuell(
      ctx,
      vgrad(ctx, -h - dh, -h, [
        [0, '#3f5fa0'],
        [1, '#27406e'],
      ]),
      2.2,
    );
    dachSchnee(ctx, -b / 2 - 10, -h - 14, 0, -h - 14 - dh, b / 2 + 10, -h - 14, 7, 5);
    rr(ctx, -2, -h - 14 - dh - 34, 4, 36, 1);
    fuell(ctx, '#3a3a44', 1.2);
    if (glocke) {
      rr(ctx, -22, -h + 10, 44, 52, 20);
      fuell(ctx, '#2e2440', 2);
    } else fensterLicht(ctx, -11, -h + 20, 22, 32, { rund: true });
    fensterLicht(ctx, -10, -h * 0.5, 20, 30, { rund: true });
    girlande(ctx, -b / 2 + 4, b / 2 - 4, -h + 72);
  };
  return requisit('burgturm', -b / 2 - 16, -h - dh - 54, b + 70, h + dh + 58, zeichne, {
    deckung: 'hoch',
    glocke: glocke ? { x: 0, y: -h + 30, r: 26 } : null,
    effekte: [{ art: 'fahne', x: 2, y: -h - 14 - dh - 32, b: 34, farbe: o.fahne || '#c62828' }],
  });
}

function propTor() {
  const b = 170,
    h = 190;
  const zeichne = (ctx) => {
    zinnenMauer(ctx, -b / 2, b / 2, -h, 0, 9);
    ctx.beginPath();
    ctx.moveTo(-42, 0);
    ctx.lineTo(-42, -82);
    ctx.arc(0, -82, 42, Math.PI, 0);
    ctx.lineTo(42, 0);
    ctx.closePath();
    fuell(ctx, '#2a1f2b', 2.2);
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = '#5c6270';
    ctx.lineWidth = 4;
    for (let x = -36; x <= 36; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, -130);
      ctx.lineTo(x, -40);
      ctx.stroke();
    }
    for (let y = -110; y <= -40; y += 16) {
      ctx.beginPath();
      ctx.moveTo(-42, y);
      ctx.lineTo(42, y);
      ctx.stroke();
    }
    ctx.restore();
    kranz(ctx, 0, -h + 34, 18);
    girlande(ctx, -b / 2 + 6, b / 2 - 6, -h + 6);
  };
  return requisit('tor', -b / 2 - 10, -h - 30, b + 20, h + 34, zeichne, { deckung: 'hoch' });
}

function propFackel() {
  const zeichne = (ctx) => {
    rr(ctx, -3, -86, 6, 86, 2);
    fuell(ctx, '#4a3a2e', 1.6);
    poly(ctx, [-10, -86, 10, -86, 6, -100, -6, -100]);
    fuell(ctx, '#3a3a44', 1.6);
  };
  return requisit('fackel', -14, -104, 28, 108, zeichne, {
    effekte: [
      { art: 'feuer', x: 0, y: -98, b: 16, h: 26 },
      { art: 'leuchten', x: 0, y: -110, r: 50 },
    ],
  });
}
