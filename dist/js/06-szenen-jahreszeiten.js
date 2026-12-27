'use strict';
/* Schauplätze für Ostern, Frühling, Sommer und Herbst: Landschafts-Bausteine ohne Schnee, eigene Requisiten
   und je Jahreszeit zwei Szenen. Ergänzt SZENEN_BAU aus 06-szenen.js. Viele Requisiten gibt es zusätzlich als
   Blender-Bild (requisitBild, siehe blender/saisonfiguren.py); die Vektorgrafik ist der Rückfall. */

// ---------------------------------------------------------------- Himmel und Landschaft

function sonne(ctx, x, y, r, farbe = '#fff3b0') {
  ctx.fillStyle = rgrad(ctx, x, y, r * 0.5, r * 4, [
    [0, 'rgba(255,250,220,0.85)'],
    [0.3, 'rgba(255,240,190,0.3)'],
    [1, 'rgba(255,240,190,0)'],
  ]);
  ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
  kreis(ctx, x, y, r);
  ctx.fillStyle = farbe;
  ctx.fill();
}

function wolke(ctx, x, y, s, farbe = 'rgba(255,255,255,0.92)') {
  ctx.fillStyle = farbe;
  for (const [dx, dy, r] of [
    [-26, 4, 16],
    [-8, -6, 22],
    [14, -2, 19],
    [30, 6, 13],
    [0, 8, 18],
  ]) {
    kreis(ctx, x + dx * s, y + dy * s, r * s);
    ctx.fill();
  }
}

function wolken(ctx, w, n, seed, farbe, bis = 200) {
  const r = erzeugeZufall(seed);
  for (let i = 0; i < n; i++) wolke(ctx, r() * w, zw(40, bis, r), zw(0.7, 1.5, r), farbe);
}

function tagHimmel(ctx, w, farben, o = {}) {
  himmelVerlauf(ctx, w, H, farben);
  if (o.sonne) sonne(ctx, w * o.sonne, o.sonneY || 86, o.sonneR || 32, o.sonnenFarbe);
  wolken(ctx, w, o.wolken === undefined ? Math.round(w / 220) : o.wolken, o.seed || 3, o.wolkenFarbe);
}

function laubSilhouette(ctx, x, y, h, farbe) {
  ctx.fillStyle = farbe;
  ctx.fillRect(x - h * 0.04, y - h * 0.45, h * 0.08, h * 0.45);
  for (const [dx, dy, r] of [
    [0, -0.7, 0.3],
    [-0.22, -0.55, 0.22],
    [0.22, -0.56, 0.23],
  ]) {
    kreis(ctx, x + dx * h, y + dy * h, r * h);
    ctx.fill();
  }
}

function laubwaldReihe(ctx, w, y, hMin, hMax, farben, seed, dichte = 40) {
  const r = erzeugeZufall(seed);
  const liste = Array.isArray(farben) ? farben : [farben];
  for (let x = -30; x < w + 30; x += zw(dichte * 0.6, dichte * 1.3, r))
    laubSilhouette(ctx, x, y + zw(-6, 6, r), zw(hMin, hMax, r), liste[Math.floor(r() * liste.length)]);
}

// Boden ohne Schnee: Wiese, Sand, Laub oder Erde, mit Weg, Grasbüscheln, Blumen oder Blättern
function wiesenBoden(ctx, w, o = {}) {
  const r = erzeugeZufall(o.seed || 7);
  const y0 = o.y0 || 330;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= w; x += 20) ctx.lineTo(x, y0 + Math.sin(x / 150) * 6 + Math.sin(x / 47) * 2);
  ctx.lineTo(w, H);
  ctx.closePath();
  ctx.fillStyle = vgrad(ctx, y0 - 10, H, o.farben);
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,60,30,0.3)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Flecken (hellere und dunklere Stellen)
  for (let i = 0; i < w / 60; i++) {
    ell(ctx, r() * w, zw(y0 + 20, H - 10, r), zw(40, 110, r), zw(5, 10, r));
    ctx.fillStyle = r() > 0.5 ? o.hell || 'rgba(255,255,255,0.12)' : o.dunkel || 'rgba(0,40,0,0.08)';
    ctx.fill();
  }
  if (o.weg !== false) {
    ctx.beginPath();
    for (let x = 0; x <= w; x += 20) ctx.lineTo(x, 458 + Math.sin(x / 210) * 14);
    for (let x = w; x >= 0; x -= 20) ctx.lineTo(x, 488 + Math.sin(x / 210) * 14 + Math.sin(x / 70) * 3);
    ctx.closePath();
    ctx.fillStyle = o.wegFarbe || 'rgba(196,160,110,0.55)';
    ctx.fill();
  }
  const art = o.art || 'wiese';
  for (let i = 0; i < w / (art === 'sand' ? 30 : 9); i++) {
    const x = r() * w,
      y = zw(y0 + 8, H, r);
    if (o.weg !== false && y > 452 + Math.sin(x / 210) * 14 && y < 492 + Math.sin(x / 210) * 14) continue;
    if (art === 'wiese') {
      ctx.strokeStyle = r() > 0.5 ? 'rgba(40,90,30,0.55)' : 'rgba(150,210,100,0.6)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x - 3, y);
      ctx.lineTo(x - 4, y - 6);
      ctx.moveTo(x, y);
      ctx.lineTo(x + 1, y - 8);
      ctx.moveTo(x + 3, y);
      ctx.lineTo(x + 5, y - 5);
      ctx.stroke();
      if (o.blumen && r() < o.blumen) {
        kreis(ctx, x + 1, y - 9, 2.2);
        ctx.fillStyle = o.blumenFarben[Math.floor(r() * o.blumenFarben.length)];
        ctx.fill();
        kreis(ctx, x + 1, y - 9, 0.9);
        ctx.fillStyle = '#ffe066';
        ctx.fill();
      }
    } else if (art === 'laub') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(r() * 6.28);
      ell(ctx, 0, 0, zw(3, 6, r), zw(1.6, 3, r));
      ctx.fillStyle = LAUB_FARBEN[Math.floor(r() * LAUB_FARBEN.length)];
      ctx.fill();
      ctx.restore();
    } else if (art === 'sand') {
      if (r() < 0.12) {
        ell(ctx, x, y, 4, 2.4);
        ctx.fillStyle = ['#ffb0c8', '#fff4e0', '#f2c79a'][Math.floor(r() * 3)];
        ctx.fill();
        strich(ctx, 0.8);
      } else {
        ctx.fillStyle = 'rgba(160,120,60,0.35)';
        ctx.fillRect(x, y, 1.6, 1.6);
      }
    }
  }
}

// Meer mit Wellen (für Strand und Hafen)
function meer(ctx, w, y, bis, t = 0) {
  ctx.fillStyle = vgrad(ctx, y, bis, [
    [0, '#2f8fd8'],
    [1, '#69c3f0'],
  ]);
  ctx.fillRect(0, y, w, bis - y);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  for (let yy = y + 8; yy < bis; yy += 9)
    for (let x = ((yy * 7) % 40) - 40; x < w; x += 46) {
      ctx.beginPath();
      ctx.moveTo(x, yy);
      ctx.quadraticCurveTo(x + 6, yy - 3 + t, x + 12, yy);
      ctx.stroke();
    }
}

// ---------------------------------------------------------------- Requisiten der Jahreszeiten

const LAUBBAUM_FARBEN = {
  bluete: ['#ffc1d9', '#ffd9e8', '#ffb0cc', '#fff0f5'],
  sommer: ['#4f9a3a', '#5cb13a', '#448a32', '#6abf45'],
  herbst: ['#e0782a', '#c94a2a', '#f2b33d', '#d9622a'],
};
const KRONE = [
  [0, -118, 38],
  [-34, -98, 30],
  [34, -100, 31],
  [-18, -132, 28],
  [20, -136, 27],
  [0, -92, 30],
  [-40, -116, 22],
  [40, -120, 22],
];

// Runder Laubbaum: Blüten (Frühling/Ostern), grün mit Äpfeln (Sommer) oder bunt (Herbst)
function propLaubbaum(o = {}) {
  const art = o.art || 'sommer';
  const h = o.h || 170,
    b = o.b || 130,
    seed = o.seed || 1;
  const sx = b / 124,
    sy = h / 166;
  const farben = LAUBBAUM_FARBEN[art];
  const extra = { deckung: 'hoch', koerper: b * 0.32 };
  if (o.leuchtet) {
    // Blütenbaum mit Lichtern (Überraschung „Baum zum Leuchten bringen“)
    const r = erzeugeZufall(seed + 5);
    const lichter = [];
    for (let i = 0; i < 16; i++) {
      const [kx, ky, kr] = KRONE[i % KRONE.length];
      lichter.push([(kx + zw(-kr, kr, r) * 0.6) * sx, (ky + zw(-kr, kr, r) * 0.5) * sy, LICHTFARBEN[i % 5]]);
    }
    extra.baum = { lichter, stern: { x: 0, y: -h - 4 }, spitze: 'blume' };
  }
  const zeichne = (ctx) => {
    if (requisitBild(ctx, 'laubbaum' + art, sx, sy)) return;
    ctx.save();
    ctx.scale(sx, sy);
    poly(ctx, [-9, 0, -7, -70, 7, -70, 9, 0]);
    fuell(ctx, '#6b4329', 2);
    ctx.beginPath();
    ctx.moveTo(0, -55);
    ctx.lineTo(-22, -82);
    ctx.moveTo(0, -62);
    ctx.lineTo(24, -88);
    ctx.strokeStyle = '#6b4329';
    ctx.lineWidth = 5;
    ctx.stroke();
    KRONE.forEach(([x, y, r], i) => {
      kreis(ctx, x, y, r);
      fuell(ctx, farben[i % farben.length], 2);
    });
    if (art === 'sommer') {
      for (let i = 0; i < 12; i++) {
        kreis(ctx, -40 + hash(seed + i) * 80, -80 - hash(seed + i * 3) * 70, 3.4);
        fuell(ctx, '#e53935', 1);
      }
    }
    ctx.restore();
  };
  return requisit('laubbaum', -b / 2 - 10, -h - 14, b + 20, h + 18, zeichne, extra);
}

// Osterstrauch: Zweige im Krug mit bunten Eiern (die Eier leuchten, wenn man ihn trifft)
function propOsterstrauch(o = {}) {
  const h = o.h || 130;
  const r = erzeugeZufall(o.seed || 4);
  const zweige = [];
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.2 + zw(-0.06, 0.06, r);
    const l = h * zw(0.55, 0.85, r);
    zweige.push([Math.cos(a) * l, -36 + Math.sin(a) * l]);
  }
  const lichter = [];
  zweige.forEach(([x, y], i) => {
    lichter.push([x * 0.55, -36 + (y + 36) * 0.55, FARBBALL_FARBEN[i % 5]]);
    if (i % 2) lichter.push([x * 0.85, -36 + (y + 36) * 0.85, FARBBALL_FARBEN[(i + 2) % 5]]);
  });
  const zeichne = (ctx) => {
    ctx.strokeStyle = '#6b4329';
    ctx.lineWidth = 2.5;
    for (const [x, y] of zweige) {
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.quadraticCurveTo(x * 0.3, -36 + (y + 36) * 0.5, x, y);
      ctx.stroke();
    }
    ctx.fillStyle = '#9bd46b';
    for (const [x, y] of zweige) {
      ell(ctx, x, y, 4, 2.4);
      ctx.fill();
    }
    for (const [x, y, f] of lichter) {
      ctx.beginPath();
      ctx.moveTo(x, y - 9);
      ctx.lineTo(x, y - 5);
      strich(ctx, 0.8);
      ell(ctx, x, y, 4, 5.4);
      fuell(ctx, f, 1.3);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fillRect(x - 3.5, y - 0.8, 7, 1.6);
    }
    // Krug
    ctx.beginPath();
    ctx.moveTo(-14, -38);
    ctx.quadraticCurveTo(-22, -16, -12, 0);
    ctx.lineTo(12, 0);
    ctx.quadraticCurveTo(22, -16, 14, -38);
    ctx.closePath();
    fuell(ctx, '#5b8fd9', 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-16, -24, 32, 3);
  };
  return requisit('osterstrauch', -h * 0.6, -h - 30, h * 1.2, h + 34, zeichne, {
    baum: { lichter, stern: { x: 0, y: -h - 12 }, spitze: 'ei' },
  });
}

function propBlumenbeet(o = {}) {
  const l = o.l || 120,
    seed = o.seed || 2;
  const farben = o.farben || ['#ff5e7e', '#ffd54f', '#c59bff', '#ffffff', '#ff8a3d'];
  const zeichne = (ctx) => {
    ell(ctx, 0, -4, l / 2, 12);
    fuell(ctx, '#6b4a2e', 2);
    for (let i = 0; i < l / 8; i++) {
      const x = -l / 2 + 8 + (i / (l / 8)) * (l - 16);
      const hh = 14 + hash(seed + i) * 14;
      ctx.beginPath();
      ctx.moveTo(x, -6);
      ctx.lineTo(x + 1, -hh);
      ctx.strokeStyle = '#3f8f3a';
      ctx.lineWidth = 2;
      ctx.stroke();
      ell(ctx, x - 4, -hh * 0.55, 4, 2);
      ctx.fillStyle = '#5cb13a';
      ctx.fill();
      const f = farben[(i + seed) % farben.length];
      if (i % 3 === 0) {
        // Tulpe
        ctx.beginPath();
        ctx.moveTo(x - 5, -hh);
        ctx.lineTo(x - 5, -hh - 7);
        ctx.lineTo(x - 2, -hh - 4);
        ctx.lineTo(x + 1, -hh - 8);
        ctx.lineTo(x + 4, -hh - 4);
        ctx.lineTo(x + 7, -hh - 7);
        ctx.lineTo(x + 7, -hh);
        ctx.quadraticCurveTo(x + 1, -hh + 5, x - 5, -hh);
        fuell(ctx, f, 1.2);
      } else {
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2;
          kreis(ctx, x + 1 + Math.cos(a) * 3.4, -hh + Math.sin(a) * 3.4, 2.6);
          fuell(ctx, f, 0.8);
        }
        kreis(ctx, x + 1, -hh, 2);
        fuell(ctx, '#ffe066', 0.8);
      }
    }
  };
  return requisit('blumenbeet', -l / 2 - 10, -46, l + 20, 52, zeichne, { deckung: 'niedrig', deckHoehe: 26 });
}

function propKuerbis(o = {}) {
  const gross = !!o.gross;
  const r = gross ? 22 : 15;
  const zeichne = (ctx) => {
    if (requisitBild(ctx, gross ? 'kuerbisgross' : 'kuerbis')) return;
    for (let i = -2; i <= 2; i++) {
      ell(ctx, i * r * 0.32, -r * 0.8, r * 0.48, r * 0.8);
      fuell(ctx, i % 2 ? '#e07a18' : '#f08a24', 1.8);
    }
    rr(ctx, -2, -r * 1.75, 4, r * 0.3, 1);
    fuell(ctx, '#5a7a2a', 1.4);
  };
  return requisit('kuerbis', -r - 10, -r * 2 - 10, r * 2 + 20, r * 2 + 14, zeichne, {
    deckung: gross ? 'niedrig' : null,
    deckHoehe: r * 1.3,
  });
}

// Kürbislaternen auf einem Strohballen (Überraschung: anzünden)
function propKuerbislaternen() {
  const kuerbisse = [
    [-22, -52, 15],
    [22, -52, 14],
    [0, -82, 13],
  ];
  const lichter = kuerbisse.map(([x, y, r]) => [x, y - r * 0.7, '#ffb300']);
  const zeichne = (ctx) => {
    rr(ctx, -46, -40, 92, 40, 8);
    fuell(ctx, '#e8c36a', 2);
    ctx.strokeStyle = 'rgba(150,110,40,0.5)';
    ctx.lineWidth = 1;
    for (let y = -34; y < 0; y += 6) {
      ctx.beginPath();
      ctx.moveTo(-42, y);
      ctx.lineTo(42, y);
      ctx.stroke();
    }
    for (const [x, y, r] of kuerbisse) {
      for (let i = -1; i <= 1; i++) {
        ell(ctx, x + i * r * 0.35, y - r * 0.7, r * 0.55, r * 0.75);
        fuell(ctx, i ? '#e07a18' : '#f08a24', 1.6);
      }
      // Gesicht (dunkel, leuchtet nach dem Treffer zur Laufzeit)
      ctx.fillStyle = '#5a2a10';
      poly(ctx, [x - 7, y - r * 0.85, x - 3, y - r * 0.85, x - 5, y - r * 1.15]);
      ctx.fill();
      poly(ctx, [x + 3, y - r * 0.85, x + 7, y - r * 0.85, x + 5, y - r * 1.15]);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x - 7, y - r * 0.5);
      ctx.quadraticCurveTo(x, y - r * 0.15, x + 7, y - r * 0.5);
      ctx.quadraticCurveTo(x, y - r * 0.35, x - 7, y - r * 0.5);
      ctx.fill();
      rr(ctx, x - 1.5, y - r * 1.65, 3, r * 0.3, 1);
      fuell(ctx, '#5a7a2a', 1.2);
    }
  };
  return requisit('kuerbislaternen', -56, -112, 112, 116, zeichne, {
    deckung: 'niedrig',
    deckHoehe: 40,
    baum: { lichter, stern: { x: 0, y: -100 }, spitze: 'kuerbis' },
  });
}

function propStrohballen() {
  const zeichne = (ctx) => {
    if (requisitBild(ctx, 'strohballen')) return;
    rr(ctx, -34, -44, 68, 44, 12);
    fuell(ctx, '#e8c36a', 2);
    ctx.strokeStyle = '#b5562a';
    ctx.lineWidth = 2;
    for (const x of [-14, 14]) {
      ctx.beginPath();
      ctx.moveTo(x, -44);
      ctx.lineTo(x, 0);
      ctx.stroke();
    }
  };
  return requisit('strohballen', -44, -56, 88, 60, zeichne, { deckung: 'niedrig', deckHoehe: 40 });
}

function propStrandkorb() {
  const zeichne = (ctx) => {
    if (requisitBild(ctx, 'strandkorb')) return;
    rr(ctx, -30, -24, 60, 24, 4);
    fuell(ctx, '#f4f0e6', 2);
    ctx.beginPath();
    ctx.moveTo(-30, -24);
    ctx.lineTo(-30, -70);
    ctx.quadraticCurveTo(0, -96, 30, -70);
    ctx.lineTo(30, -24);
    ctx.closePath();
    fuell(ctx, '#f4f0e6', 2);
    rr(ctx, -24, -66, 48, 40, 6);
    fuell(ctx, '#ffffff', 1.4);
    ctx.fillStyle = '#2f7fd0';
    for (let i = 0; i < 4; i++) ctx.fillRect(-22 + i * 12, -64, 6, 36);
    rr(ctx, -24, -32, 48, 8, 3);
    fuell(ctx, '#ffd54f', 1.4);
  };
  return requisit('strandkorb', -44, -104, 88, 108, zeichne, { deckung: 'hoch', koerper: 26 });
}

function propSandburg() {
  const zeichne = (ctx) => {
    if (requisitBild(ctx, 'sandburg')) return;
    ell(ctx, 0, -6, 44, 14);
    fuell(ctx, '#f0d494', 2);
    for (const [x, h] of [
      [-20, 26],
      [0, 38],
      [20, 30],
    ]) {
      rr(ctx, x - 8, -h - 10, 16, h, 2);
      fuell(ctx, '#f0d494', 1.8);
      for (const dx of [-6, 0, 6]) {
        ctx.fillStyle = '#f0d494';
        ctx.fillRect(x + dx - 2, -h - 14, 4, 4);
      }
    }
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.lineTo(0, -66);
    strich(ctx, 1.2);
    poly(ctx, [0, -66, 10, -62, 0, -58]);
    fuell(ctx, '#e53935', 1);
  };
  return requisit('sandburg', -50, -72, 100, 76, zeichne, { deckung: 'niedrig', deckHoehe: 30 });
}

function propSonnenschirm(o = {}) {
  const f = o.farbe || '#ff5e7e';
  const zeichne = (ctx) => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-6, -92);
    ctx.strokeStyle = '#6b4329';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-58, -78);
    ctx.quadraticCurveTo(-6, -126, 46, -82);
    ctx.closePath();
    fuell(ctx, '#ffffff', 2);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = f;
    for (let i = 0; i < 6; i += 2) {
      poly(ctx, [-6, -110, -58 + i * 17.5, -76, -58 + (i + 1) * 17.5, -78]);
      ctx.fill();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(-58, -78);
    ctx.quadraticCurveTo(-6, -126, 46, -82);
    ctx.closePath();
    strich(ctx, 2);
  };
  return requisit('sonnenschirm', -64, -116, 120, 120, zeichne);
}

function propRettungsturm() {
  const zeichne = (ctx) => {
    ctx.strokeStyle = '#8a5a35';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-28, 0);
    ctx.lineTo(-20, -70);
    ctx.moveTo(28, 0);
    ctx.lineTo(20, -70);
    ctx.moveTo(-24, -30);
    ctx.lineTo(24, -50);
    ctx.moveTo(24, -30);
    ctx.lineTo(-24, -50);
    ctx.stroke();
    // Leiter
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(30, 0);
    ctx.lineTo(42, -70);
    for (let i = 1; i < 6; i++) {
      ctx.moveTo(30 + i * 2, -i * 12);
      ctx.lineTo(42 + i * 0.4, -i * 12 + 2);
    }
    ctx.stroke();
    rr(ctx, -32, -112, 64, 44, 4);
    fuell(ctx, '#f4f0e6', 2);
    ctx.fillStyle = '#e53935';
    ctx.fillRect(-32, -96, 64, 10);
    rr(ctx, -20, -108, 22, 14, 2);
    fuell(ctx, '#7fd0ff', 1.4);
    poly(ctx, [-40, -110, 0, -134, 40, -110]);
    fuell(ctx, '#e53935', 2);
    ctx.beginPath();
    ctx.moveTo(30, -112);
    ctx.lineTo(30, -150);
    strich(ctx, 1.6);
    poly(ctx, [30, -150, 50, -144, 30, -138]);
    fuell(ctx, '#ffd54f', 1.2);
  };
  return requisit('rettungsturm', -50, -160, 104, 164, zeichne, {
    deckung: 'hoch',
    koerper: 34,
    glocke: { x: -40, y: -66, r: 14 },
  });
}

function propLeuchtturm() {
  const zeichne = (ctx) => {
    ell(ctx, 0, -6, 46, 12);
    fuell(ctx, '#8c93a3', 2);
    ctx.beginPath();
    ctx.moveTo(-26, -8);
    ctx.lineTo(-16, -190);
    ctx.lineTo(16, -190);
    ctx.lineTo(26, -8);
    ctx.closePath();
    fuell(ctx, '#ffffff', 2.2);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#e53935';
    for (let y = -40; y > -190; y -= 50) ctx.fillRect(-30, y - 22, 60, 24);
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(-26, -8);
    ctx.lineTo(-16, -190);
    ctx.lineTo(16, -190);
    ctx.lineTo(26, -8);
    ctx.closePath();
    strich(ctx, 2.2);
    rr(ctx, -9, -34, 18, 26, 8);
    fuell(ctx, '#5a3826', 1.6);
    rr(ctx, -22, -196, 44, 8, 2);
    fuell(ctx, '#3a3a44', 1.8);
    rr(ctx, -13, -224, 26, 28, 3);
    fuell(ctx, '#fff3a0', 2);
    poly(ctx, [-17, -224, 0, -244, 17, -224]);
    fuell(ctx, '#e53935', 2);
  };
  return requisit('leuchtturm', -50, -252, 100, 258, zeichne, {
    deckung: 'hoch',
    koerper: 30,
    effekte: [{ art: 'leuchten', x: 0, y: -210, r: 40 }],
  });
}

function propBoot(o = {}) {
  const f = o.farbe || '#1e88e5';
  const zeichne = (ctx) => {
    ctx.beginPath();
    ctx.moveTo(-56, -30);
    ctx.lineTo(56, -30);
    ctx.quadraticCurveTo(46, 0, 30, 0);
    ctx.lineTo(-36, 0);
    ctx.quadraticCurveTo(-52, -4, -56, -30);
    fuell(ctx, f, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-52, -26, 104, 5);
    rr(ctx, -58, -34, 116, 6, 3);
    fuell(ctx, '#8a5a35', 1.6);
    ctx.beginPath();
    ctx.moveTo(-20, -30);
    ctx.lineTo(-60, -52);
    ctx.strokeStyle = '#a0703f';
    ctx.lineWidth = 3;
    ctx.stroke();
  };
  return requisit('boot', -66, -60, 132, 64, zeichne, { deckung: 'niedrig', deckHoehe: 30 });
}

// Scheune mit großem Tor und Heuboden-Luke (eine Figur kann herausgucken)
function propScheune(o = {}) {
  const b = o.b || 170,
    h = o.h || 96;
  const wand = o.wand || '#b5402a';
  const luke = { x0: -16, y0: -h - 30, x1: 16, y1: -h - 6 };
  const zeichne = (ctx) => {
    ctx.beginPath();
    ctx.rect(-b / 2, -h, b, h);
    fuell(ctx, wand, 2.2);
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 1.4;
    for (let x = -b / 2 + 12; x < b / 2; x += 12) {
      ctx.beginPath();
      ctx.moveTo(x, -h);
      ctx.lineTo(x, 0);
      ctx.stroke();
    }
    poly(ctx, [-b / 2 - 12, -h + 4, 0, -h - 62, b / 2 + 12, -h + 4]);
    fuell(ctx, wand, 2.2);
    poly(ctx, [
      -b / 2 - 14,
      -h + 6,
      0,
      -h - 66,
      b / 2 + 14,
      -h + 6,
      b / 2 + 8,
      -h + 8,
      0,
      -h - 58,
      -b / 2 - 8,
      -h + 8,
    ]);
    fuell(ctx, '#5a5f6a', 1.8);
    rr(ctx, luke.x0, luke.y0, luke.x1 - luke.x0, luke.y1 - luke.y0, 2);
    fuell(ctx, '#3a2416', 1.8);
    ctx.fillStyle = '#e8c36a';
    ctx.fillRect(luke.x0 + 2, luke.y1 - 8, luke.x1 - luke.x0 - 4, 6);
    rr(ctx, -34, -68, 68, 68, 2);
    fuell(ctx, '#f4f0e6', 2);
    ctx.beginPath();
    ctx.moveTo(-30, -64);
    ctx.lineTo(30, -4);
    ctx.moveTo(30, -64);
    ctx.lineTo(-30, -4);
    ctx.moveTo(0, -68);
    ctx.lineTo(0, 0);
    ctx.strokeStyle = '#f4f0e6';
    ctx.lineWidth = 0;
    strich(ctx, 2);
  };
  return requisit('scheune', -b / 2 - 20, -h - 74, b + 40, h + 78, zeichne, {
    deckung: 'hoch',
    fenster: [luke],
  });
}

function propGewaechshaus() {
  const b = 150,
    h = 70;
  const zeichne = (ctx) => {
    rr(ctx, -b / 2, -14, b, 14, 2);
    fuell(ctx, '#b0583a', 2);
    ctx.beginPath();
    ctx.moveTo(-b / 2, -14);
    ctx.lineTo(-b / 2, -h);
    ctx.lineTo(0, -h - 36);
    ctx.lineTo(b / 2, -h);
    ctx.lineTo(b / 2, -14);
    ctx.closePath();
    ctx.fillStyle = 'rgba(190,235,230,0.75)';
    ctx.fill();
    // Pflanzen hinter Glas
    for (let i = 0; i < 7; i++) {
      kreis(ctx, -b / 2 + 14 + i * 20, -26 - hash(i) * 12, 9);
      ctx.fillStyle = i % 2 ? '#5cb13a' : '#6abf45';
      ctx.fill();
      if (i % 3 === 0) {
        kreis(ctx, -b / 2 + 14 + i * 20, -32 - hash(i) * 12, 3);
        ctx.fillStyle = '#e53935';
        ctx.fill();
      }
    }
    ctx.strokeStyle = '#f4f4f4';
    ctx.lineWidth = 3;
    for (let x = -b / 2; x <= b / 2; x += 25) {
      ctx.beginPath();
      ctx.moveTo(x, -14);
      ctx.lineTo(x, -h - 36 + (Math.abs(x) / (b / 2)) * 36);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-b / 2, -h);
    ctx.lineTo(b / 2, -h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-b / 2, -14);
    ctx.lineTo(-b / 2, -h);
    ctx.lineTo(0, -h - 36);
    ctx.lineTo(b / 2, -h);
    ctx.lineTo(b / 2, -14);
    strich(ctx, 2);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    poly(ctx, [-b / 2 + 8, -h + 4, -b / 2 + 30, -h + 4, -b / 2 + 14, -20, -b / 2 + 8, -20]);
    ctx.fill();
  };
  return requisit('gewaechshaus', -b / 2 - 10, -h - 46, b + 20, h + 50, zeichne, { deckung: 'hoch' });
}

// Pavillon mit Windglocke (Überraschung: Glocke)
function propPavillon() {
  const zeichne = (ctx) => {
    ell(ctx, 0, -4, 60, 10);
    fuell(ctx, '#e8e2d6', 2);
    for (const x of [-48, -16, 16, 48]) {
      rr(ctx, x - 4, -96, 8, 92, 2);
      fuell(ctx, '#ffffff', 1.8);
    }
    ctx.beginPath();
    ctx.moveTo(-62, -96);
    ctx.quadraticCurveTo(-30, -112, 0, -150);
    ctx.quadraticCurveTo(30, -112, 62, -96);
    ctx.closePath();
    fuell(ctx, '#7cc4b8', 2.2);
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) {
      const x = -62 + i * 15.5;
      ctx.moveTo(x, -96);
      ctx.quadraticCurveTo(x + 7.7, -86, x + 15.5, -96);
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
    kreis(ctx, 0, -154, 5);
    fuell(ctx, '#ffd54a', 1.6);
    // Blumengirlande
    for (let i = 0; i < 9; i++) {
      kreis(ctx, -48 + i * 12, -92 + Math.sin((i / 8) * Math.PI) * 8, 3.2);
      fuell(ctx, ['#ff6fa8', '#ffd54f', '#ffffff'][i % 3], 1);
    }
  };
  return requisit('pavillon', -72, -164, 144, 170, zeichne, {
    deckung: 'hoch',
    koerper: 40,
    glocke: { x: 0, y: -74, r: 14 },
  });
}

function propTeich(o = {}) {
  const b = o.b || 160;
  const zeichne = (ctx) => {
    ell(ctx, 0, -10, b / 2, 18);
    fuell(ctx, '#8a7a5a', 2);
    ell(ctx, 0, -11, b / 2 - 6, 14);
    ctx.fillStyle = vgrad(ctx, -25, 3, [
      [0, '#3f8fc8'],
      [1, '#7fc4e8'],
    ]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 1.5;
    for (const [x, y] of [
      [-30, -14],
      [10, -8],
      [36, -16],
    ]) {
      ctx.beginPath();
      ctx.moveTo(x - 8, y);
      ctx.quadraticCurveTo(x, y - 3, x + 8, y);
      ctx.stroke();
    }
    for (const [x, y] of [
      [-20, -6],
      [26, -12],
    ]) {
      ell(ctx, x, y, 8, 4);
      fuell(ctx, '#5cb13a', 1.2);
      kreis(ctx, x + 2, y - 2, 2.4);
      fuell(ctx, '#ff9ec4', 0.8);
    }
    for (const x of [-b / 2 + 6, b / 2 - 10]) {
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * 3, -6);
        ctx.lineTo(x + i * 3 + (i - 1.5) * 2, -34 - (i % 2) * 6);
        ctx.strokeStyle = '#4f8a3a';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      rr(ctx, x + 2, -40, 4, 12, 2);
      fuell(ctx, '#6b4329', 1);
    }
  };
  return requisit('teich', -b / 2 - 10, -50, b + 20, 54, zeichne);
}

// Reihe Maispflanzen (hohes Versteck)
function propMais(o = {}) {
  const l = o.l || 140,
    h = o.h || 120;
  const zeichne = (ctx) => {
    for (let i = 0; i < l / 12; i++) {
      const x = -l / 2 + 6 + i * 12;
      const hh = h * (0.85 + hash(i + 7) * 0.2);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.quadraticCurveTo(x + 4, -hh * 0.5, x + (i % 2 ? 6 : -4), -hh);
      ctx.strokeStyle = '#9a9a3a';
      ctx.lineWidth = 3.4;
      ctx.stroke();
      for (let k = 1; k < 4; k++) {
        const y = -hh * k * 0.25;
        ctx.beginPath();
        ctx.moveTo(x + 2, y);
        ctx.quadraticCurveTo(x + (k % 2 ? 18 : -18), y - 6, x + (k % 2 ? 22 : -22), y + 8);
        ctx.strokeStyle = k % 2 ? '#b8a64a' : '#8f9a3a';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ell(ctx, x + 5, -hh * 0.55, 3, 8);
      fuell(ctx, '#f2c14e', 1.2);
    }
  };
  return requisit('mais', -l / 2 - 20, -h - 20, l + 40, h + 24, zeichne, {
    deckung: 'hoch',
    koerper: l * 0.4,
  });
}

// Lichterkette zwischen zwei Pfosten (Überraschung im Sommer)
function propLichterPfosten(o = {}) {
  const l = o.l || 160;
  const lichter = lichterkette(-l / 2, l / 2, -96, 22, 13, 2);
  lichter.immer = true;
  const zeichne = (ctx) => {
    for (const x of [-l / 2, l / 2]) {
      rr(ctx, x - 3, -104, 6, 104, 2);
      fuell(ctx, '#8a5a35', 1.6);
    }
    zeichneLichterkette(ctx, lichter);
  };
  return requisit('lichterpfosten', -l / 2 - 14, -130, l + 28, 134, zeichne, {
    baum: { lichter, stern: { x: 0, y: -112 }, spitze: 'sonne' },
  });
}

function propPilze() {
  const zeichne = (ctx) => {
    for (const [x, h, r, f] of [
      [-14, 18, 12, '#e53935'],
      [6, 26, 15, '#c94a2a'],
      [22, 14, 9, '#e8b45a'],
    ]) {
      rr(ctx, x - 3.5, -h, 7, h, 3);
      fuell(ctx, '#fff4e0', 1.4);
      ctx.beginPath();
      ctx.moveTo(x - r, -h + 2);
      ctx.quadraticCurveTo(x, -h - r * 1.5, x + r, -h + 2);
      ctx.closePath();
      fuell(ctx, f, 1.6);
      if (f === '#e53935')
        for (const [dx, dy] of [
          [-4, -6],
          [3, -9],
          [5, -4],
        ]) {
          kreis(ctx, x + dx, -h + dy, 1.6);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
        }
    }
  };
  return requisit('pilze', -36, -52, 72, 56, zeichne);
}

function propVogelhaus() {
  const zeichne = (ctx) => {
    rr(ctx, -3, -80, 6, 80, 2);
    fuell(ctx, '#8a5a35', 1.6);
    rr(ctx, -16, -108, 32, 30, 3);
    fuell(ctx, '#ffd54f', 1.8);
    kreis(ctx, 0, -94, 5);
    fuell(ctx, '#3a2416', 1.2);
    poly(ctx, [-22, -104, 0, -122, 22, -104]);
    fuell(ctx, '#e53935', 1.8);
  };
  return requisit('vogelhaus', -26, -128, 52, 132, zeichne);
}

// ---------------------------------------------------------------- Die acht Schauplätze

const WIESE = [
  [0, '#8fcf62'],
  [0.3, '#a6dc72'],
  [1, '#6fb34a'],
];

Object.assign(SZENEN_BAU, {
  osterwiese(stelle) {
    stelle(propLaubbaum({ art: 'bluete', seed: 1 }), 60, 372);
    stelle(propHaus({ b: 140, h: 80, fachwerk: true, wand: '#fff1d6', dach: '#c25a3a', seed: 2 }), 230, 362);
    stelle(propKirche(), 560, 358);
    stelle(propLaubbaum({ art: 'bluete', seed: 3, h: 150, b: 118 }), 760, 376, {
      geheim: { typ: 'bonus', variante: 'schmetterling', dx: 20, dy: -120 },
    });
    stelle(
      propHaus({ b: 150, h: 86, wand: '#ffe3ec', dach: '#7c5ab5', dachUnten: '#5a3f8c', seed: 5 }),
      960,
      362,
    );
    stelle(propLaubbaum({ art: 'sommer', seed: 6 }), 1180, 374);
    stelle(propOsterstrauch({ h: 140 }), 1380, 412);
    stelle(propHaus({ b: 130, h: 78, holz: true, dach: '#8d3b2f', seed: 7, kaminLinks: true }), 1590, 362);
    stelle(propLaubbaum({ art: 'bluete', seed: 8 }), 1800, 376);
    stelle(propTanne({ h: 160, seed: 9 }), 1960, 378);
    stelle(propHaus({ b: 145, h: 82, stein: true, wand: '#e8e0d0', dach: '#c25a3a', seed: 10 }), 2160, 362);
    stelle(propLaubbaum({ art: 'bluete', seed: 11, h: 150, b: 118 }), 2350, 376);
    stelle(propZaun({ l: 170 }), 400, 428);
    stelle(propBusch({ b: 80, h: 44, seed: 2 }), 840, 434, { geheim: { typ: 'geschenk', dx: 4, dy: -40 } });
    stelle(propBlumenbeet({ l: 130, seed: 3 }), 1080, 436);
    stelle(propBrunnen(), 1500, 432);
    stelle(propBusch({ b: 72, h: 40, seed: 5 }), 2060, 434);
    stelle(propBank(), 700, 468);
    stelle(propLaterne(), 1260, 470);
    stelle(propBlumenbeet({ l: 110, seed: 6 }), 300, 522);
    stelle(propStein({ b: 70, h: 34 }), 920, 526);
    stelle(propBusch({ b: 80, h: 36, seed: 8 }), 1700, 520);
    stelle(propBlumenbeet({ l: 120, seed: 9 }), 2240, 522);
    return {
      himmel(ctx, w) {
        tagHimmel(
          ctx,
          w,
          [
            [0, '#6fb6f0'],
            [0.6, '#bfe3fb'],
            [1, '#f4fbff'],
          ],
          { sonne: 0.75, seed: 4 },
        );
      },
      fern(ctx, w) {
        bergkette(ctx, w, 300, 120, '#9cc3a0', 21, 0);
        huegel(ctx, w, 318, 24, '#86c06a', 22);
      },
      mitte(ctx, w) {
        huegel(ctx, w, 330, 24, '#97d06e', 5);
        laubwaldReihe(ctx, w, 336, 40, 64, ['#5fa84a', '#f2b6cf', '#6cb850'], 6, 34);
        const r = erzeugeZufall(9);
        for (let x = 80; x < w; x += zw(180, 340, r))
          hausSilhouette(ctx, x, 338, zw(34, 50, r), zw(22, 32, r), '#c98f78', '#ffe9b0', x);
        huegel(ctx, w, 352, 12, '#a6dc72', 8);
      },
      boden(ctx, w) {
        wiesenBoden(ctx, w, {
          seed: 4,
          farben: WIESE,
          blumen: 0.35,
          blumenFarben: ['#ffffff', '#ffd54f', '#ff9ec4', '#c59bff'],
        });
      },
      bahnen: [384, 418, 456, 494],
      umgebung: 'wiese',
    };
  },

  huehnerhof(stelle) {
    stelle(propLaubbaum({ art: 'sommer', seed: 1 }), 50, 374);
    stelle(propScheune({ b: 180 }), 260, 362);
    stelle(
      propHaus({
        b: 160,
        h: 90,
        fachwerk: true,
        wand: '#f5e6c8',
        dach: '#a63d32',
        seed: 3,
        fensterZahl: 3,
        tuer: false,
      }),
      560,
      362,
    );
    stelle(propLaubbaum({ art: 'bluete', seed: 4, h: 150, b: 118 }), 760, 376);
    stelle(
      propHaus({ b: 110, h: 62, holz: true, dach: '#6b3a2a', seed: 5, kaminLinks: true, tuer: true }),
      920,
      370,
    );
    stelle(propOsterstrauch({ h: 130, seed: 6 }), 1100, 414);
    stelle(propScheune({ b: 160, wand: '#8a5a35' }), 1330, 364);
    stelle(propLaubbaum({ art: 'sommer', seed: 7 }), 1560, 374, {
      geheim: { typ: 'bonus', variante: 'schmetterling', dx: -24, dy: -126 },
    });
    stelle(
      propHaus({ b: 150, h: 84, wand: '#fbe9d0', dach: '#4f6a3a', dachUnten: '#3a502a', seed: 8 }),
      1790,
      362,
    );
    stelle(propTanne({ h: 170, seed: 9 }), 1990, 378);
    stelle(propScheune({ b: 170 }), 2210, 362);
    stelle(propZaun({ l: 170 }), 120, 428);
    stelle(propStrohballen(), 470, 434, { geheim: { typ: 'geschenk', dx: 0, dy: -44 } });
    stelle(propFass(), 690, 432);
    stelle(propStrohballen(), 1210, 436);
    stelle(propZaun({ l: 170 }), 1460, 430);
    stelle(propKisten(), 1680, 432);
    stelle(propStrohballen(), 2080, 434);
    stelle(propBank(), 980, 468);
    stelle(propBrunnen(), 1880, 470);
    stelle(propStrohballen(), 300, 522);
    stelle(propBusch({ b: 80, h: 36, seed: 8 }), 820, 520);
    stelle(propStein({ b: 64, h: 32 }), 1400, 526);
    stelle(propBlumenbeet({ l: 110, seed: 2 }), 2300, 522);
    return {
      himmel(ctx, w) {
        tagHimmel(
          ctx,
          w,
          [
            [0, '#78b8ee'],
            [0.6, '#c8e6fb'],
            [1, '#fff6e8'],
          ],
          { sonne: 0.25, seed: 8 },
        );
      },
      fern(ctx, w) {
        huegel(ctx, w, 296, 40, '#a8c98a', 31);
        huegel(ctx, w, 312, 26, '#94bf72', 32);
      },
      mitte(ctx, w) {
        // Felder in Streifen
        huegel(ctx, w, 330, 18, '#c9d97a', 33);
        laubwaldReihe(ctx, w, 334, 36, 58, ['#5fa84a', '#6cb850'], 34, 48);
        huegel(ctx, w, 350, 10, '#a6dc72', 35);
      },
      boden(ctx, w) {
        wiesenBoden(ctx, w, {
          seed: 6,
          farben: WIESE,
          blumen: 0.15,
          blumenFarben: ['#ffffff', '#ffd54f'],
          wegFarbe: 'rgba(176,140,90,0.6)',
        });
      },
      bahnen: [386, 420, 458, 496],
      umgebung: 'hof',
    };
  },

  garten(stelle) {
    stelle(propTanne({ h: 170, seed: 1 }), 40, 378);
    stelle(propHaus({ b: 150, h: 84, wand: '#fdf3e1', dach: '#c25a3a', seed: 2 }), 220, 362);
    stelle(propLaubbaum({ art: 'bluete', seed: 3, leuchtet: true }), 470, 380);
    stelle(propGewaechshaus(), 700, 372);
    stelle(propLaubbaum({ art: 'sommer', seed: 4 }), 920, 374);
    stelle(
      propHaus({
        b: 120,
        h: 70,
        holz: true,
        dach: '#3f6f8a',
        dachUnten: '#2f5266',
        seed: 5,
        kaminLinks: true,
      }),
      1120,
      366,
    );
    stelle(propLaubbaum({ art: 'bluete', seed: 6, h: 150, b: 118 }), 1330, 376, {
      geheim: { typ: 'bonus', variante: 'kleeblatt', dx: 22, dy: -118 },
    });
    stelle(propGewaechshaus(), 1560, 372);
    stelle(propHaus({ b: 150, h: 86, stein: true, wand: '#ece4d4', dach: '#a63d32', seed: 8 }), 1820, 362);
    stelle(propLaubbaum({ art: 'bluete', seed: 9 }), 2040, 376);
    stelle(propTanne({ h: 150, seed: 10 }), 2200, 378);
    stelle(propLaubbaum({ art: 'sommer', seed: 11, h: 150, b: 118 }), 2360, 376);
    stelle(propBlumenbeet({ l: 140, seed: 1 }), 120, 434);
    stelle(propVogelhaus(), 360, 436);
    stelle(propBusch({ b: 80, h: 44, seed: 2 }), 600, 434, { geheim: { typ: 'geschenk', dx: 4, dy: -40 } });
    stelle(propBlumenbeet({ l: 150, seed: 4 }), 1000, 436);
    stelle(propFass(), 1240, 432);
    stelle(propBlumenbeet({ l: 140, seed: 5 }), 1700, 434);
    stelle(propBusch({ b: 72, h: 40, seed: 5 }), 2120, 434);
    stelle(propBank(), 820, 468);
    stelle(propLaterne(), 1460, 470);
    stelle(propBlumenbeet({ l: 120, seed: 6 }), 260, 522);
    stelle(propStumpf({}), 940, 526);
    stelle(propBlumenbeet({ l: 130, seed: 7 }), 1600, 522);
    stelle(propBusch({ b: 80, h: 36, seed: 8 }), 2260, 520);
    return {
      himmel(ctx, w) {
        tagHimmel(
          ctx,
          w,
          [
            [0, '#7cc0f2'],
            [0.6, '#cdeafc'],
            [1, '#f8fcff'],
          ],
          { sonne: 0.6, seed: 12 },
        );
      },
      fern(ctx, w) {
        bergkette(ctx, w, 296, 110, '#a6c6b4', 41, 0);
        laubwaldReihe(ctx, w, 320, 34, 54, '#89b890', 42, 26);
      },
      mitte(ctx, w) {
        // Hecke
        huegel(ctx, w, 332, 8, '#4f8a3a', 43);
        laubwaldReihe(ctx, w, 338, 40, 70, ['#5fa84a', '#ffc1d9', '#6cb850', '#fff0f5'], 44, 36);
        huegel(ctx, w, 352, 10, '#a6dc72', 45);
      },
      boden(ctx, w) {
        wiesenBoden(ctx, w, {
          seed: 8,
          farben: WIESE,
          blumen: 0.45,
          blumenFarben: ['#ff5e7e', '#ffd54f', '#c59bff', '#ffffff', '#ff8a3d'],
          wegFarbe: 'rgba(214,190,150,0.7)',
        });
      },
      bahnen: [384, 418, 456, 494],
      umgebung: 'garten',
    };
  },

  bluetenpark(stelle) {
    const baeume = [60, 330, 640, 980, 1290, 1620, 1960, 2340];
    baeume.forEach((x, i) =>
      stelle(
        propLaubbaum({ art: i % 3 === 2 ? 'sommer' : 'bluete', seed: i + 20, h: 160 + hash(i) * 30 }),
        x,
        372 + (i % 3) * 5,
        {
          geheim: i === 4 ? { typ: 'bonus', variante: 'kleeblatt', dx: -20, dy: -128 } : null,
        },
      ),
    );
    stelle(propPavillon(), 820, 376);
    stelle(
      propHaus({
        b: 130,
        h: 74,
        wand: '#fdf3e1',
        dach: '#7cc4b8',
        dachUnten: '#5aa598',
        seed: 3,
        schild: 'Café',
      }),
      1460,
      364,
    );
    stelle(propHaus({ b: 120, h: 70, holz: true, dach: '#c25a3a', seed: 5, kaminLinks: true }), 2160, 366);
    stelle(propTeich({ b: 180 }), 480, 444);
    stelle(propBusch({ b: 80, h: 44, seed: 2 }), 1110, 434, { geheim: { typ: 'geschenk', dx: 4, dy: -40 } });
    stelle(propBlumenbeet({ l: 140, seed: 3 }), 1800, 436);
    stelle(propBusch({ b: 72, h: 40, seed: 5 }), 2050, 434);
    stelle(propBank(), 700, 468);
    stelle(propLaterne(), 1000, 470);
    stelle(propBank(), 1560, 468);
    stelle(propLaterne(), 1900, 470);
    stelle(propBlumenbeet({ l: 120, seed: 6 }), 200, 522);
    stelle(propBusch({ b: 80, h: 36, seed: 8 }), 900, 520);
    stelle(propTeich({ b: 140 }), 1380, 530);
    stelle(propBlumenbeet({ l: 120, seed: 9 }), 2250, 522);
    return {
      himmel(ctx, w) {
        tagHimmel(
          ctx,
          w,
          [
            [0, '#8ec5f0'],
            [0.55, '#e3d4f2'],
            [1, '#fff0f4'],
          ],
          { sonne: 0.3, seed: 15 },
        );
      },
      fern(ctx, w) {
        bergkette(ctx, w, 300, 130, '#b8b6d6', 51, 0);
        laubwaldReihe(ctx, w, 318, 30, 50, ['#e9c4dc', '#b8d6b0'], 52, 24);
      },
      mitte(ctx, w) {
        huegel(ctx, w, 332, 16, '#a6dc72', 53);
        laubwaldReihe(ctx, w, 338, 50, 80, ['#ffc1d9', '#ffd9e8', '#ffb0cc', '#7cc457'], 54, 40);
        huegel(ctx, w, 352, 10, '#b2e27e', 55);
      },
      boden(ctx, w) {
        wiesenBoden(ctx, w, {
          seed: 10,
          farben: WIESE,
          blumen: 0.3,
          blumenFarben: ['#ffd1e3', '#ffffff', '#ffb3cf'],
          wegFarbe: 'rgba(226,212,190,0.85)',
        });
      },
      bahnen: [386, 420, 458, 496],
      umgebung: 'garten',
    };
  },

  strand(stelle) {
    stelle(propRettungsturm(), 160, 380);
    stelle(propStrandkorb(), 400, 384);
    stelle(propSonnenschirm({ farbe: '#ff5e7e' }), 560, 390, {
      geheim: { typ: 'bonus', variante: 'muschel', dx: 30, dy: -112 },
    });
    stelle(propStrandkorb(), 720, 384);
    stelle(
      propHaus({
        b: 140,
        h: 76,
        holz: true,
        wand: '#8fd0e8',
        dach: '#f4f0e6',
        dachUnten: '#d8d2c4',
        seed: 4,
        schild: 'Eis',
        kaminLinks: true,
      }),
      980,
      364,
    );
    stelle(propLichterPfosten({ l: 170 }), 1200, 396);
    stelle(propStrandkorb(), 1420, 384);
    stelle(propSonnenschirm({ farbe: '#1e88e5' }), 1580, 390);
    stelle(propRettungsturm(), 1820, 380);
    stelle(propStrandkorb(), 2060, 384);
    stelle(propSonnenschirm({ farbe: '#ffd54f' }), 2260, 390);
    stelle(propSandburg(), 300, 438, { geheim: { typ: 'geschenk', dx: 0, dy: -30 } });
    stelle(propBoot({ farbe: '#e53935' }), 860, 440);
    stelle(propSandburg(), 1320, 438);
    stelle(propStein({ b: 70, h: 34 }), 1700, 436);
    stelle(propSandburg(), 2160, 438);
    stelle(propFass(), 620, 470);
    stelle(propKisten(), 1940, 470);
    stelle(propSandburg(), 200, 524);
    stelle(propStein({ b: 64, h: 32 }), 1060, 526);
    stelle(propBoot({ farbe: '#1e88e5' }), 1540, 528);
    stelle(propSandburg(), 2340, 524);
    return {
      himmel(ctx, w) {
        tagHimmel(
          ctx,
          w,
          [
            [0, '#3f9fe8'],
            [0.6, '#9fd6f8'],
            [1, '#e8f7ff'],
          ],
          { sonne: 0.8, sonneY: 74, sonneR: 36, seed: 21, wolken: Math.round(w / 400) },
        );
      },
      fern(ctx, w) {
        meer(ctx, w, 286, 340);
        const r = erzeugeZufall(23);
        for (let x = 120; x < w; x += zw(300, 520, r)) {
          // Segelboote am Horizont
          poly(ctx, [x, 300, x + 18, 300, x + 14, 306, x + 4, 306]);
          ctx.fillStyle = '#5a6a8a';
          ctx.fill();
          poly(ctx, [x + 9, 298, x + 9, 276, x + 20, 298]);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
        }
      },
      mitte(ctx, w) {
        meer(ctx, w, 310, 344, 1);
        // Brandung
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        for (let x = 0; x < w; x += 30) {
          ell(ctx, x, 344, 20, 4);
          ctx.fill();
        }
      },
      boden(ctx, w) {
        wiesenBoden(ctx, w, {
          seed: 12,
          art: 'sand',
          y0: 346,
          farben: [
            [0, '#e9cf8f'],
            [0.3, '#f4dfa6'],
            [1, '#e3c27e'],
          ],
          hell: 'rgba(255,250,220,0.25)',
          dunkel: 'rgba(160,120,60,0.12)',
          wegFarbe: 'rgba(220,190,130,0.5)',
        });
      },
      bahnen: [392, 424, 460, 496],
      umgebung: 'strand',
    };
  },

  hafen(stelle) {
    stelle(propLeuchtturm(), 90, 376);
    stelle(propHaus({ b: 130, h: 82, wand: '#7fb8e0', dach: '#c25a3a', seed: 2 }), 300, 362);
    stelle(
      propHaus({
        b: 120,
        h: 92,
        wand: '#f2d06b',
        dach: '#3f5f8a',
        dachUnten: '#2f4a6b',
        seed: 3,
        kaminLinks: true,
      }),
      470,
      360,
    );
    stelle(propHaus({ b: 140, h: 78, holz: true, dach: '#6b3a2a', seed: 4, schild: 'Fisch' }), 680, 364);
    stelle(propLaubbaum({ art: 'sommer', seed: 5, h: 150, b: 118 }), 870, 376);
    stelle(
      propHaus({ b: 150, h: 86, wand: '#f4f0e6', dach: '#c25a3a', seed: 6, glocke: true, tuer: true }),
      1070,
      362,
    );
    stelle(propLichterPfosten({ l: 150 }), 1290, 398);
    stelle(
      propHaus({ b: 130, h: 80, wand: '#e88a7a', dach: '#3f5f8a', dachUnten: '#2f4a6b', seed: 8 }),
      1500,
      362,
    );
    stelle(
      propHaus({
        b: 140,
        h: 88,
        stein: true,
        wand: '#d9d2c5',
        dach: '#4f6a3a',
        dachUnten: '#3a502a',
        seed: 9,
        kaminLinks: true,
      }),
      1720,
      362,
    );
    stelle(propLaubbaum({ art: 'sommer', seed: 10 }), 1930, 374, {
      geheim: { typ: 'bonus', variante: 'muschel', dx: 24, dy: -122 },
    });
    stelle(propHaus({ b: 135, h: 80, wand: '#9fd6c8', dach: '#c25a3a', seed: 11 }), 2150, 362);
    stelle(propLeuchtturm(), 2350, 378);
    stelle(propKisten(), 200, 432, { geheim: { typ: 'geschenk', dx: 0, dy: -76 } });
    stelle(propFass(), 580, 432);
    stelle(propBoot({ farbe: '#e53935' }), 960, 440);
    stelle(propKisten(), 1400, 432);
    stelle(propFass(), 1620, 432);
    stelle(propBoot({ farbe: '#2e7d32' }), 2040, 440);
    stelle(propBank(), 780, 468);
    stelle(propLaterne(), 1180, 470);
    stelle(propLaterne(), 1840, 470);
    stelle(propFass(), 320, 524);
    stelle(propBoot({ farbe: '#ffd54f' }), 1100, 528);
    stelle(propKisten(), 1780, 526);
    stelle(propStein({ b: 70, h: 34 }), 2280, 526);
    return {
      himmel(ctx, w) {
        tagHimmel(
          ctx,
          w,
          [
            [0, '#4f8fd8'],
            [0.55, '#f2c4a0'],
            [1, '#ffe3b8'],
          ],
          {
            sonne: 0.2,
            sonneY: 150,
            sonneR: 40,
            sonnenFarbe: '#ffd27a',
            seed: 31,
            wolkenFarbe: 'rgba(255,236,220,0.85)',
          },
        );
      },
      fern(ctx, w) {
        meer(ctx, w, 300, 344);
        bergkette(ctx, w, 304, 60, '#7a8fb0', 61, 0);
      },
      mitte(ctx, w) {
        meer(ctx, w, 318, 350, 1);
        // Kaimauer
        ctx.fillStyle = '#8c93a3';
        ctx.fillRect(0, 340, w, 14);
        ctx.fillStyle = 'rgba(0,0,0,0.15)';
        for (let x = 0; x < w; x += 26) ctx.fillRect(x, 340, 2, 14);
      },
      boden(ctx, w) {
        wiesenBoden(ctx, w, {
          seed: 14,
          art: 'erde',
          y0: 352,
          farben: [
            [0, '#b7ada0'],
            [0.3, '#cfc6b8'],
            [1, '#a89e90'],
          ],
          hell: 'rgba(255,255,255,0.12)',
          dunkel: 'rgba(60,50,40,0.1)',
          wegFarbe: 'rgba(150,120,90,0.45)',
        });
        // Pflastersteine
        ctx.strokeStyle = 'rgba(80,70,60,0.18)';
        ctx.lineWidth = 1;
        for (let y = 366; y < H; y += 16)
          for (let x = (y / 16) % 2 ? 0 : 14; x < w; x += 28) {
            rr(ctx, x, y, 26, 14, 4);
            ctx.stroke();
          }
      },
      bahnen: [390, 424, 460, 496],
      umgebung: 'hafen',
    };
  },

  laubwald(stelle) {
    const baeume = [60, 270, 520, 780, 1060, 1360, 1640, 1900, 2160, 2370];
    baeume.forEach((x, i) =>
      stelle(
        i % 4 === 3
          ? propTanne({ h: 210 + hash(i) * 50, b: 120, seed: i + 30, stufen: 5 })
          : propLaubbaum({ art: 'herbst', seed: i + 30, h: 170 + hash(i) * 40, b: 130 + hash(i + 2) * 20 }),
        x,
        364 + (i % 3) * 6,
        { geheim: i === 5 ? { typ: 'bonus', variante: 'eichel', dx: 20, dy: -140 } : null },
      ),
    );
    stelle(
      propHaus({ b: 150, h: 78, holz: true, dach: '#6b3a2a', dachUnten: '#4e2a1f', seed: 33, tuer: true }),
      1200,
      374,
    );
    stelle(propBusch({ b: 80, h: 42, seed: 31, beeren: true }), 380, 432);
    stelle(propPilze(), 640, 436);
    stelle(propBaumstamm({ l: 130 }), 900, 440, { geheim: { typ: 'geschenk', dx: 50, dy: -44 } });
    stelle(propStumpf({}), 1450, 444);
    stelle(propStein({ b: 80, h: 44 }), 1760, 432);
    stelle(propKuerbislaternen(), 2000, 440);
    stelle(propBusch({ b: 90, h: 44, seed: 37, beeren: true }), 2240, 436);
    stelle(propPilze(), 200, 524);
    stelle(propBusch({ b: 80, h: 36, seed: 38 }), 1100, 522);
    stelle(propPilze(), 1640, 526);
    stelle(propStein({ b: 64, h: 32 }), 2300, 526);
    return {
      himmel(ctx, w) {
        tagHimmel(
          ctx,
          w,
          [
            [0, '#8fb6dc'],
            [0.6, '#e8d8b8'],
            [1, '#fbe8c8'],
          ],
          { sonne: 0.3, sonneY: 110, sonnenFarbe: '#ffe3a0', seed: 41, wolkenFarbe: 'rgba(255,246,232,0.8)' },
        );
      },
      fern(ctx, w) {
        bergkette(ctx, w, 290, 170, '#b09a8a', 71, 0);
        laubwaldReihe(ctx, w, 318, 40, 70, ['#c9a070', '#b98a5a'], 72, 22);
      },
      mitte(ctx, w) {
        laubwaldReihe(ctx, w, 340, 80, 140, ['#c9622a', '#e0902a', '#a8502a', '#d9a03a'], 73, 34);
        huegel(ctx, w, 346, 10, '#c8a060', 74);
      },
      boden(ctx, w) {
        wiesenBoden(ctx, w, {
          seed: 16,
          art: 'laub',
          farben: [
            [0, '#a8863a'],
            [0.3, '#bf9a48'],
            [1, '#8f7032'],
          ],
          hell: 'rgba(255,220,140,0.15)',
          dunkel: 'rgba(80,40,10,0.12)',
          wegFarbe: 'rgba(110,80,50,0.45)',
        });
      },
      bahnen: [386, 420, 458, 496],
      umgebung: 'herbstwald',
    };
  },

  kuerbisfeld(stelle) {
    stelle(propLaubbaum({ art: 'herbst', seed: 1 }), 60, 372);
    stelle(propScheune({ b: 180 }), 280, 362);
    stelle(propMais({ l: 150 }), 520, 378);
    stelle(propHaus({ b: 150, h: 86, fachwerk: true, wand: '#f5e6c8', dach: '#8d3b2f', seed: 4 }), 760, 362);
    stelle(propLaubbaum({ art: 'herbst', seed: 5, h: 150, b: 118 }), 960, 376, {
      geheim: { typ: 'bonus', variante: 'eichel', dx: -20, dy: -122 },
    });
    stelle(propMais({ l: 160 }), 1160, 378);
    stelle(propKuerbislaternen(), 1380, 410);
    stelle(propScheune({ b: 170, wand: '#8a5a35' }), 1610, 362);
    stelle(propMais({ l: 150 }), 1860, 378);
    stelle(propHaus({ b: 130, h: 78, holz: true, dach: '#6b3a2a', seed: 10, kaminLinks: true }), 2080, 364);
    stelle(propLaubbaum({ art: 'herbst', seed: 11 }), 2310, 374);
    stelle(propKuerbis({ gross: true }), 140, 434);
    stelle(propStrohballen(), 440, 434, { geheim: { typ: 'geschenk', dx: 0, dy: -44 } });
    stelle(propKuerbis({ gross: true }), 680, 436);
    stelle(propKuerbis({}), 900, 438);
    stelle(propStrohballen(), 1290, 436);
    stelle(propKuerbis({ gross: true }), 1500, 434);
    stelle(propStrohballen(), 2200, 436);
    stelle(propZaun({ l: 170 }), 1760, 430);
    stelle(propKuerbis({}), 1010, 472);
    stelle(propFass(), 1960, 470);
    stelle(propKuerbis({ gross: true }), 240, 524);
    stelle(propStrohballen(), 820, 522);
    stelle(propKuerbis({}), 1420, 528);
    stelle(propKuerbis({ gross: true }), 2340, 524);
    return {
      himmel(ctx, w) {
        tagHimmel(
          ctx,
          w,
          [
            [0, '#5a6fb0'],
            [0.5, '#d98a6a'],
            [1, '#ffcf8a'],
          ],
          {
            sonne: 0.65,
            sonneY: 180,
            sonneR: 44,
            sonnenFarbe: '#ffb860',
            seed: 51,
            wolkenFarbe: 'rgba(255,214,190,0.75)',
          },
        );
      },
      fern(ctx, w) {
        huegel(ctx, w, 300, 40, '#a0785a', 81);
        huegel(ctx, w, 316, 26, '#b88a5a', 82);
      },
      mitte(ctx, w) {
        huegel(ctx, w, 330, 16, '#c9a24a', 83);
        laubwaldReihe(ctx, w, 336, 40, 70, ['#c9622a', '#e0902a', '#a8502a'], 84, 44);
        huegel(ctx, w, 350, 10, '#b89a4a', 85);
      },
      boden(ctx, w) {
        wiesenBoden(ctx, w, {
          seed: 18,
          art: 'laub',
          farben: [
            [0, '#9a8a3a'],
            [0.3, '#b0a04a'],
            [1, '#857532'],
          ],
          hell: 'rgba(255,230,140,0.15)',
          dunkel: 'rgba(70,50,10,0.12)',
          wegFarbe: 'rgba(120,90,50,0.5)',
        });
      },
      bahnen: [386, 420, 458, 496],
      umgebung: 'feld',
    };
  },
});
