'use strict';
/* Schauplätze: Himmel und Hintergrund-Ebenen (Parallaxe), Requisiten, Laufbahnen, Verstecke und Geheimnisse.
 *
 * Eine Szene besteht aus vier Ebenen, die unterschiedlich schnell mitscrollen (Tiefenwirkung):
 *   himmel (fest) · fern (25 %) · mitte (55 %) · boden (100 %, gleiche Bewegung wie die Figuren)
 * Requisiten stehen auf dem Boden und werden mit den Figuren nach ihrer y-Position sortiert gezeichnet –
 * so verschwinden Figuren hinter Häusern und Bäumen. Geheimnisse sind anklickbare Stellen. */

const PARALLAXE = { fern: 0.25, mitte: 0.55 };
const BODEN_Y = 300; // ab hier beginnt die Bodenebene
const ebenenBreite = (art) =>
  art === 'himmel'
    ? MAX_BREITE
    : art === 'boden'
      ? WELT_BREITE
      : Math.ceil(MAX_BREITE + (WELT_BREITE - MIN_BREITE) * PARALLAXE[art]);

// Größe einer Figur/eines Requisits abhängig von der Tiefe (y): hinten kleiner, vorne größer
const tiefenSkala = (y) => clamp(0.72 + (y - 350) * 0.0028, 0.6, 1.2);

// ---------------------------------------------------------------- Landschafts-Bausteine

function himmelVerlauf(ctx, w, h, stops) {
  ctx.fillStyle = vgrad(ctx, 0, h, stops);
  ctx.fillRect(0, 0, w, h);
}

function sterne(ctx, w, bis, n, seed) {
  const r = erzeugeZufall(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * w,
      y = r() * bis,
      g = r();
    ctx.globalAlpha = 0.4 + g * 0.6;
    ctx.fillStyle = g > 0.9 ? '#ffe9a8' : '#ffffff';
    if (g > 0.93) funkelstern(ctx, x, y, 3.2, ctx.fillStyle);
    else {
      kreis(ctx, x, y, 0.6 + g * 1.1);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function mond(ctx, x, y, r) {
  ctx.fillStyle = rgrad(ctx, x, y, r * 0.8, r * 3.2, [
    [0, 'rgba(255,250,220,0.35)'],
    [1, 'rgba(255,250,220,0)'],
  ]);
  ctx.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4);
  kreis(ctx, x, y, r);
  ctx.fillStyle = '#fff8dc';
  ctx.fill();
  ctx.fillStyle = 'rgba(200,190,150,0.35)';
  for (const [dx, dy, rr2] of [
    [-0.3, -0.2, 0.22],
    [0.25, 0.15, 0.16],
    [-0.05, 0.4, 0.12],
  ]) {
    kreis(ctx, x + dx * r, y + dy * r, rr2 * r);
    ctx.fill();
  }
}

function bergkette(ctx, w, basis, hoehe, farbe, seed, schneeAnteil = 0.38) {
  const r = erzeugeZufall(seed);
  const gipfel = [];
  for (let x = -80; x < w + 160; x += zw(140, 260, r)) gipfel.push([x, basis - hoehe * zw(0.5, 1, r)]);
  ctx.beginPath();
  ctx.moveTo(-100, H);
  ctx.lineTo(-100, basis);
  for (let i = 0; i < gipfel.length; i++) {
    const [gx, gy] = gipfel[i];
    const tal = i < gipfel.length - 1 ? (gipfel[i + 1][0] + gx) / 2 : gx + 120;
    ctx.lineTo(gx, gy);
    ctx.lineTo(tal, basis - hoehe * zw(0.1, 0.3, r));
  }
  ctx.lineTo(w + 100, H);
  ctx.closePath();
  ctx.fillStyle = farbe;
  ctx.fill();
  // Schneekappen
  ctx.fillStyle = 'rgba(245,250,255,0.92)';
  for (const [gx, gy] of gipfel) {
    const tiefe = (basis - gy) * schneeAnteil;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx - tiefe * 0.9, gy + tiefe);
    for (let k = 0; k <= 4; k++)
      ctx.lineTo(gx - tiefe * 0.9 + (tiefe * 1.8 * k) / 4, gy + tiefe * (k % 2 ? 0.7 : 1.05));
    ctx.closePath();
    ctx.fill();
  }
}

function huegel(ctx, w, y, amp, farbe, seed, bis = H) {
  const r = erzeugeZufall(seed);
  const a = [zw(0, 6, r), zw(0, 6, r), zw(0, 6, r)];
  ctx.beginPath();
  ctx.moveTo(0, bis);
  for (let x = 0; x <= w; x += 12)
    ctx.lineTo(
      x,
      y -
        amp *
          (0.5 * Math.sin(x / 260 + a[0]) + 0.3 * Math.sin(x / 120 + a[1]) + 0.2 * Math.sin(x / 57 + a[2])),
    );
  ctx.lineTo(w, bis);
  ctx.closePath();
  ctx.fillStyle = farbe;
  ctx.fill();
}

function tannenSilhouette(ctx, x, y, h, farbe, schnee = true) {
  const b = h * 0.5;
  ctx.fillStyle = farbe;
  for (let i = 0; i < 3; i++) {
    const yu = y - i * h * 0.26;
    const bb = b * (1 - i * 0.28);
    poly(ctx, [x - bb / 2, yu, x, yu - h * 0.45, x + bb / 2, yu]);
    ctx.fill();
  }
  if (schnee) {
    ctx.fillStyle = 'rgba(240,246,255,0.75)';
    for (let i = 0; i < 3; i++) {
      const yu = y - i * h * 0.26;
      const bb = b * (1 - i * 0.28);
      poly(ctx, [x - bb * 0.18, yu - h * 0.3, x, yu - h * 0.45, x + bb * 0.18, yu - h * 0.3]);
      ctx.fill();
    }
  }
}

function waldreihe(ctx, w, y, hMin, hMax, farbe, seed, dichte = 34) {
  const r = erzeugeZufall(seed);
  for (let x = -20; x < w + 20; x += zw(dichte * 0.6, dichte * 1.3, r))
    tannenSilhouette(ctx, x, y + zw(-6, 6, r), zw(hMin, hMax, r), farbe);
}

function hausSilhouette(ctx, x, y, b, h, farbe, licht, seed) {
  const r = erzeugeZufall(seed);
  ctx.fillStyle = farbe;
  ctx.fillRect(x - b / 2, y - h, b, h);
  poly(ctx, [x - b / 2 - 4, y - h, x, y - h - b * 0.5, x + b / 2 + 4, y - h]);
  ctx.fill();
  ctx.fillStyle = 'rgba(240,246,255,0.8)';
  poly(ctx, [x - b / 2 - 4, y - h, x, y - h - b * 0.5, x + b / 2 + 4, y - h, x, y - h - b * 0.38]);
  ctx.fill();
  ctx.fillStyle = licht;
  for (let i = 0; i < 4; i++)
    if (r() > 0.35)
      ctx.fillRect(x - b / 2 + 5 + (i % 2) * (b / 2 - 4), y - h + 6 + Math.floor(i / 2) * (h / 2 - 2), 6, 7);
}

// Schneeboden mit Verwehungen, Weg, Fußspuren und Glitzern
function schneeBoden(ctx, w, o = {}) {
  const r = erzeugeZufall(o.seed || 7);
  const y0 = o.y0 || 330;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= w; x += 20) ctx.lineTo(x, y0 + Math.sin(x / 150) * 6 + Math.sin(x / 47) * 2);
  ctx.lineTo(w, H);
  ctx.closePath();
  ctx.fillStyle = vgrad(
    ctx,
    y0 - 10,
    H,
    o.farben || [
      [0, '#dfe9f7'],
      [0.25, '#f2f7fd'],
      [1, '#d3e0f1'],
    ],
  );
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,150,200,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Verwehungen
  for (let i = 0; i < w / 60; i++) {
    const x = r() * w,
      y = zw(y0 + 20, H - 10, r);
    ell(ctx, x, y, zw(40, 110, r), zw(5, 10, r));
    ctx.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.7)' : 'rgba(170,195,230,0.25)';
    ctx.fill();
  }
  // Weg
  if (o.weg !== false) {
    ctx.beginPath();
    for (let x = 0; x <= w; x += 20) ctx.lineTo(x, 458 + Math.sin(x / 210) * 14);
    for (let x = w; x >= 0; x -= 20) ctx.lineTo(x, 488 + Math.sin(x / 210) * 14 + Math.sin(x / 70) * 3);
    ctx.closePath();
    ctx.fillStyle = o.wegFarbe || 'rgba(165,185,215,0.35)';
    ctx.fill();
    // Fußspuren
    ctx.fillStyle = 'rgba(120,145,190,0.35)';
    for (let x = 10; x < w; x += 22) {
      const y = 470 + Math.sin(x / 210) * 14 + ((x / 22) % 2 ? 5 : -3);
      ell(ctx, x, y, 4, 2.4);
      ctx.fill();
    }
  }
  // Glitzern
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < w / 14; i++) {
    const x = r() * w,
      y = zw(y0 + 8, H, r);
    ctx.globalAlpha = zw(0.3, 1, r);
    ctx.fillRect(x, y, 1.6, 1.6);
  }
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- Laufzeit-Himmelseffekte

function zeichnePolarlicht(ctx, w, t) {
  ctx.globalCompositeOperation = 'lighter';
  const baender = [
    ['rgba(80,255,170,', 90, 70, 0.0],
    ['rgba(110,200,255,', 130, 55, 1.7],
    ['rgba(190,120,255,', 70, 40, 3.1],
  ];
  for (const [farbe, y, hoehe, ph] of baender) {
    const g = ctx.createLinearGradient(0, y - hoehe, 0, y + hoehe);
    g.addColorStop(0, farbe + '0)');
    g.addColorStop(0.55, farbe + '0.28)');
    g.addColorStop(1, farbe + '0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 24) {
      const yy = y + Math.sin(x / 180 + t * 0.3 + ph) * 26 + Math.sin(x / 70 - t * 0.5 + ph) * 8;
      if (x === 0) ctx.moveTo(x, yy - hoehe);
      else ctx.lineTo(x, yy - hoehe);
    }
    for (let x = w; x >= 0; x -= 24) {
      const yy = y + Math.sin(x / 180 + t * 0.3 + ph) * 26 + Math.sin(x / 70 - t * 0.5 + ph) * 8;
      ctx.lineTo(x, yy + hoehe);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}

// Sternschnuppe in klaren Nächten
function zeichneSternschnuppe(ctx, w, t) {
  const periode = 9;
  const p = (t % periode) / 0.9;
  if (p > 1) return;
  const n = Math.floor(t / periode);
  const x0 = hash(n) * w * 0.8 + w * 0.1,
    y0 = 30 + hash(n + 3) * 90;
  const x = x0 + p * 160,
    y = y0 + p * 70;
  const g = ctx.createLinearGradient(x - 60, y - 26, x, y);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(255,255,255,' + (1 - p) + ')');
  ctx.strokeStyle = g;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 60, y - 26);
  ctx.lineTo(x, y);
  ctx.stroke();
}

// ---------------------------------------------------------------- Bauanleitungen der sechs Schauplätze
// stelle(prop, x, y, extra) platziert ein Requisit; extra.s überschreibt die Tiefenskalierung,
// extra.geheim = { typ, dx, dy, variante } setzt ein Geheimnis relativ zum Fußpunkt.

const SZENEN_BAU = {
  dorf(stelle) {
    stelle(propTanne({ h: 170, seed: 1 }), 30, 372);
    stelle(propHaus({ b: 150, h: 86, fachwerk: true, wand: '#f1dfc0', dach: '#a63d32', seed: 2 }), 150, 362);
    stelle(propTanne({ h: 150, seed: 3 }), 300, 378);
    stelle(
      propHaus({
        b: 130,
        h: 78,
        wand: '#cfe0f0',
        wandUnten: '#a8c0da',
        dach: '#5b6f99',
        dachUnten: '#3f4f73',
        seed: 4,
        kaminLinks: true,
      }),
      440,
      360,
    );
    stelle(propKirche(), 800, 358);
    stelle(propWeihnachtsbaum({ h: 200 }), 1010, 392);
    stelle(
      propHaus({
        b: 160,
        h: 92,
        fachwerk: true,
        wand: '#f5e6c8',
        dach: '#7c3b2a',
        seed: 6,
        fensterZahl: 3,
        tuer: false,
      }),
      1170,
      362,
    );
    stelle(propHaus({ b: 120, h: 76, holz: true, dach: '#8d3b2f', seed: 7 }), 1460, 364);
    stelle(propTanne({ h: 180, seed: 8 }), 1640, 380, {
      geheim: { typ: 'bonus', variante: 'stern', dx: 0, dy: -186 },
    });
    stelle(propHaus({ b: 150, h: 84, stein: true, wand: '#d9d2c5', dach: '#a63d32', seed: 9 }), 1830, 362);
    stelle(propTanne({ h: 150, seed: 10 }), 2010, 378);
    stelle(
      propHaus({
        b: 135,
        h: 80,
        wand: '#f3d1c4',
        dach: '#4f6a3a',
        dachUnten: '#3a502a',
        seed: 11,
        kaminLinks: true,
      }),
      2190,
      362,
    );
    stelle(propTanne({ h: 160, seed: 12 }), 2360, 376);
    stelle(propZaun({ l: 170 }), 590, 428);
    stelle(propBusch({ b: 80, h: 44, beeren: true, seed: 2 }), 920, 432, {
      geheim: { typ: 'geschenk', dx: 4, dy: -40 },
    });
    stelle(propBrunnen(), 1300, 432);
    stelle(propSchlitten({}), 1760, 436);
    stelle(propBusch({ b: 70, h: 40, seed: 5 }), 2120, 434);
    stelle(propLaterne(), 680, 470);
    stelle(propLaterne(), 1560, 470);
    stelle(propBank(), 1080, 468);
    stelle(propSchneehaufen({ b: 110, h: 36, seed: 2 }), 240, 522);
    stelle(propStein({ b: 70, h: 34 }), 760, 526);
    stelle(propSchneehaufen({ b: 120, h: 40, seed: 4 }), 1230, 524);
    stelle(propBusch({ b: 80, h: 36, seed: 8 }), 1960, 520);
    stelle(propSchneehaufen({ b: 100, h: 34, seed: 6 }), 2280, 522);
    return {
      himmel(ctx, w) {
        himmelVerlauf(ctx, w, H, [
          [0, '#14204a'],
          [0.45, '#3d3f7e'],
          [0.75, '#8a5f9a'],
          [1, '#f0a08a'],
        ]);
        sterne(ctx, w, 230, 140, 3);
        mond(ctx, w * 0.78, 80, 30);
      },
      fern(ctx, w) {
        bergkette(ctx, w, 300, 170, '#5a5f9a', 21);
        bergkette(ctx, w, 320, 110, '#4a5089', 22, 0.3);
      },
      mitte(ctx, w) {
        huegel(ctx, w, 330, 26, '#e5ecf8', 5);
        waldreihe(ctx, w, 334, 40, 70, '#2c4a5e', 6, 30);
        const r = erzeugeZufall(9);
        for (let x = 60; x < w; x += zw(160, 320, r))
          hausSilhouette(ctx, x, 336, zw(34, 50, r), zw(22, 32, r), '#3b4a6a', '#ffcf6b', x);
        huegel(ctx, w, 352, 12, '#edf2fb', 8);
      },
      boden(ctx, w) {
        schneeBoden(ctx, w, { seed: 4 });
      },
      bahnen: [384, 418, 456, 494],
      nacht: true,
      umgebung: 'dorf',
    };
  },

  markt(stelle) {
    stelle(
      propHaus({
        b: 150,
        h: 120,
        stein: true,
        wand: '#e3c9a6',
        dach: '#6d3b2a',
        seed: 21,
        fensterZahl: 3,
        tuer: false,
      }),
      90,
      360,
    );
    stelle(propMarktstand({ schild: 'Glühpunsch', farben: ['#c62828', '#fafafa'], seed: 1 }), 290, 382);
    stelle(
      propMarktstand({ schild: 'Lebkuchen', ware: 'herzen', farben: ['#2e7d32', '#fafafa'], seed: 2 }),
      560,
      380,
      {
        geheim: { typ: 'bonus', variante: 'herz', dx: 0, dy: -192 },
      },
    );
    stelle(propLaterne(), 760, 470);
    stelle(propWeihnachtsbaum({ h: 250 }), 1010, 394);
    stelle(propBank(), 1250, 452);
    stelle(
      propMarktstand({ schild: 'Kerzen', ware: 'kerzen', farben: ['#1565c0', '#fafafa'], seed: 3 }),
      1470,
      380,
    );
    stelle(
      propMarktstand({ schild: 'Holzspielzeug', ware: 'spielzeug', farben: ['#ef6c00', '#fff3e0'], seed: 4 }),
      1740,
      382,
    );
    stelle(propKisten(), 1930, 444, { geheim: { typ: 'geschenk', dx: 26, dy: -60 } });
    stelle(propMarktstand({ schild: 'Maronen', farben: ['#6a1b9a', '#fafafa'], seed: 5 }), 2120, 380);
    stelle(
      propHaus({
        b: 140,
        h: 116,
        stein: true,
        wand: '#d4c1a1',
        dach: '#4e5d7a',
        seed: 22,
        fensterZahl: 3,
        tuer: false,
        kaminLinks: true,
      }),
      2330,
      360,
    );
    stelle(propFass(), 430, 452);
    stelle(propBank(), 640, 452);
    stelle(propLaterne(), 1320, 470);
    stelle(propSchneehaufen({ b: 110, h: 36, seed: 3 }), 150, 522);
    stelle(propSchneehaufen({ b: 100, h: 34, seed: 7 }), 1120, 524);
    stelle(propBusch({ b: 80, h: 36, seed: 9, beeren: true }), 1620, 520);
    stelle(propSchneehaufen({ b: 120, h: 40, seed: 5 }), 2220, 522);
    return {
      himmel(ctx, w) {
        himmelVerlauf(ctx, w, H, [
          [0, '#0b1230'],
          [0.5, '#262c66'],
          [0.85, '#5b4378'],
          [1, '#b0607a'],
        ]);
        sterne(ctx, w, 220, 110, 5);
        mond(ctx, w * 0.2, 70, 22);
      },
      fern(ctx, w) {
        const r = erzeugeZufall(31);
        ctx.fillStyle = 'rgba(255,170,90,0.18)';
        ctx.fillRect(0, 230, w, 120);
        for (let x = 0; x < w; x += zw(46, 80, r)) {
          const hh = zw(60, 140, r);
          hausSilhouette(ctx, x, 340, zw(40, 64, r), hh, '#2b2f5a', '#ffd27a', x);
          if (r() > 0.88) {
            ctx.fillStyle = '#2b2f5a';
            ctx.fillRect(x - 10, 340 - hh - 80, 20, 80);
            poly(ctx, [x - 14, 340 - hh - 80, x, 340 - hh - 140, x + 14, 340 - hh - 80]);
            ctx.fill();
          }
        }
      },
      mitte(ctx, w) {
        const r = erzeugeZufall(32);
        for (let x = 0; x < w; x += zw(60, 90, r))
          hausSilhouette(ctx, x, 348, zw(50, 70, r), zw(50, 90, r), '#3d4277', '#ffcf6b', x + 5);
        // Lichterketten quer über den Platz
        for (let x = 0; x < w; x += 300) {
          const punkte = lichterkette(x, x + 300, 200 + (x % 600 ? 10 : 0), 40, 18, x / 300);
          zeichneLichterkette(ctx, punkte);
        }
        huegel(ctx, w, 350, 6, '#e8eef8', 2);
      },
      boden(ctx, w) {
        schneeBoden(ctx, w, { seed: 6, wegFarbe: 'rgba(140,130,150,0.35)' });
        ctx.fillStyle = 'rgba(110,100,120,0.25)';
        const r = erzeugeZufall(8);
        for (let i = 0; i < 260; i++) {
          rr(ctx, r() * w, 455 + r() * 40, 10, 6, 2);
          ctx.fill();
        }
      },
      bahnen: [392, 424, 462, 498],
      nacht: true,
      umgebung: 'markt',
    };
  },

  werkstatt(stelle) {
    stelle(propRegal({ seed: 1 }), 170, 370);
    stelle(propWeihnachtsbaum({ h: 190 }), 420, 398);
    stelle(propRegal({ seed: 4, h: 190 }), 700, 368);
    stelle(propOfen(), 1200, 372);
    stelle(propStanduhr(), 1490, 366, { geheim: { typ: 'bonus', variante: 'stern', dx: 0, dy: -206 } });
    stelle(propRegal({ seed: 2 }), 1760, 370);
    stelle(propRegal({ seed: 7, b: 120 }), 2270, 368);
    stelle(propWerkbank({}), 560, 432);
    stelle(propWerkbank({ ware: 'teddy' }), 1000, 438);
    stelle(propGeschenkberg({ seed: 2 }), 830, 456);
    stelle(propFoerderband(), 1380, 470);
    stelle(propGeschenkberg({ seed: 4 }), 1660, 452);
    stelle(propWerkbank({}), 1990, 432);
    stelle(propSack(), 2160, 470, { geheim: { typ: 'geschenk', dx: 34, dy: -46 } });
    stelle(propKisten(), 300, 522);
    stelle(propFass(), 1120, 524);
    stelle(propGeschenkberg({ seed: 5 }), 1880, 528);
    stelle(propSack(), 2350, 524);
    return {
      himmel(ctx, w) {
        himmelVerlauf(ctx, w, H, [
          [0, '#2a1a14'],
          [1, '#4a2e20'],
        ]);
      },
      fern(ctx, w) {
        // Rückwand aus Holz mit Fenstern
        ctx.fillStyle = vgrad(ctx, 0, 360, [
          [0, '#5a3524'],
          [1, '#7a4c30'],
        ]);
        ctx.fillRect(0, 0, w, 360);
        ctx.strokeStyle = 'rgba(0,0,0,0.25)';
        ctx.lineWidth = 2;
        for (let x = 0; x < w; x += 26) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, 360);
          ctx.stroke();
        }
        for (let x = 120; x < w; x += 360) {
          // Fenster mit Nachthimmel
          rr(ctx, x - 50, 70, 100, 140, 50);
          fuell(ctx, '#3b2416', 2.5);
          rr(ctx, x - 42, 78, 84, 126, 42);
          ctx.fillStyle = vgrad(ctx, 78, 204, [
            [0, '#0f1b3d'],
            [1, '#2f3f7a'],
          ]);
          ctx.fill();
          ctx.save();
          rr(ctx, x - 42, 78, 84, 126, 42);
          ctx.clip();
          sterne(ctx, w, 220, 260, 41);
          huegel(ctx, w, 196, 6, '#e8eef8', x);
          ctx.restore();
          ctx.beginPath();
          ctx.moveTo(x, 78);
          ctx.lineTo(x, 204);
          ctx.moveTo(x - 42, 140);
          ctx.lineTo(x + 42, 140);
          ctx.strokeStyle = '#3b2416';
          ctx.lineWidth = 5;
          ctx.stroke();
          schneeKante(ctx, x - 50, x + 50, 210, 4, x, 1.6);
          kranz(ctx, x, 58, 14);
        }
        // Girlande unter der Decke
        for (let x = 0; x < w; x += 180) girlande(ctx, x, x + 180, 30);
        ctx.fillStyle = '#3b2416';
        ctx.fillRect(0, 0, w, 22);
        rr(ctx, 0, 330, w, 30, 0);
        fuell(ctx, '#3b2416', 0);
      },
      mitte(ctx, w) {
        // Balken und Pfosten im Vordergrund des Raumes
        for (let x = 100; x < w; x += 420) {
          rr(ctx, x - 14, 0, 28, 360, 2);
          fuell(ctx, '#4a2e20', 2.5);
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          ctx.fillRect(x - 10, 0, 6, 360);
        }
        rr(ctx, -10, 0, w + 20, 34, 0);
        fuell(ctx, '#3b2416', 2.5);
        for (let x = 0; x < w; x += 140) {
          ctx.beginPath();
          ctx.moveTo(x + 70, 34);
          ctx.lineTo(x + 70, 70);
          strich(ctx, 1.4);
          poly(ctx, [x + 58, 70, x + 82, 70, x + 76, 86, x + 64, 86]);
          fuell(ctx, '#3a3a44', 1.4);
        }
      },
      boden(ctx, w) {
        ctx.fillStyle = vgrad(ctx, 340, H, [
          [0, '#8a5a35'],
          [1, '#a87245'],
        ]);
        ctx.fillRect(0, 340, w, H - 340);
        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.lineWidth = 1.5;
        for (let y = 350; y < H; y += 22) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
          for (let x = (y * 7) % 90; x < w; x += 90) {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x, y + 22);
            ctx.stroke();
          }
        }
        // Teppiche
        for (const x of [600, 1300, 2000]) {
          ell(ctx, x, 478, 180, 34);
          fuell(ctx, '#a32a2a', 2);
          ell(ctx, x, 478, 160, 26);
          ctx.strokeStyle = '#f2c14e';
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(0, 340, w, 6);
      },
      bahnen: [390, 422, 460, 496],
      innen: true,
      flugBand: [110, 250],
      umgebung: 'werkstatt',
      glocken: [{ x: 1840, y: 150, seil: 116 }],
    };
  },

  wald(stelle) {
    const tannen = [70, 250, 520, 760, 1060, 1340, 1620, 1880, 2150, 2360];
    tannen.forEach((x, i) =>
      stelle(
        propTanne({ h: 210 + hash(i) * 60, b: 120 + hash(i + 3) * 30, seed: i + 30, stufen: 5 }),
        x,
        362 + (i % 3) * 6,
        {
          geheim: i === 5 ? { typ: 'bonus', variante: 'eule', dx: 18, dy: -150 } : null,
        },
      ),
    );
    stelle(
      propHaus({ b: 150, h: 78, holz: true, dach: '#6b3a2a', dachUnten: '#4e2a1f', seed: 33, tuer: true }),
      1200,
      374,
    );
    stelle(propBusch({ b: 80, h: 42, seed: 31 }), 380, 432);
    stelle(propFutterkrippe(), 620, 434);
    stelle(propBaumstamm({ l: 130 }), 900, 440, { geheim: { typ: 'geschenk', dx: 50, dy: -44 } });
    stelle(propStumpf({}), 1450, 444);
    stelle(propStein({ b: 80, h: 44 }), 1760, 432);
    stelle(propWeihnachtsbaum({ h: 200 }), 1990, 398);
    stelle(propBusch({ b: 90, h: 44, seed: 37, beeren: true }), 2230, 436);
    stelle(propSchneehaufen({ b: 120, h: 38, seed: 31 }), 200, 522);
    stelle(propTanne({ h: 78, seed: 40 }), 1100, 526);
    stelle(propSchneehaufen({ b: 110, h: 36, seed: 33 }), 1640, 524);
    stelle(propStein({ b: 64, h: 32 }), 2300, 526);
    return {
      himmel(ctx, w) {
        himmelVerlauf(ctx, w, H, [
          [0, '#7d9cc6'],
          [0.6, '#c3d4ea'],
          [1, '#eef3fa'],
        ]);
        ctx.fillStyle = rgrad(ctx, w * 0.3, 110, 10, 120, [
          [0, 'rgba(255,250,230,0.9)'],
          [0.25, 'rgba(255,245,220,0.35)'],
          [1, 'rgba(255,245,220,0)'],
        ]);
        ctx.fillRect(0, 0, w, 300);
      },
      fern(ctx, w) {
        bergkette(ctx, w, 290, 190, '#8ea4c8', 41, 0.5);
        waldreihe(ctx, w, 318, 40, 80, '#6f86a8', 42, 22);
      },
      mitte(ctx, w) {
        waldreihe(ctx, w, 340, 80, 150, '#3f5f6a', 43, 30);
        huegel(ctx, w, 346, 10, '#e8eef8', 44);
      },
      boden(ctx, w) {
        schneeBoden(ctx, w, { seed: 9 });
      },
      bahnen: [386, 420, 458, 496],
      umgebung: 'wald',
    };
  },

  nordpol(stelle) {
    stelle(propTanne({ h: 130, seed: 50 }), 80, 392);
    stelle(propIglu({ r: 80 }), 300, 378);
    stelle(propEisblock({ stapel: true, b: 90, h: 56 }), 560, 430);
    stelle(propNordpolStange(), 770, 424, { geheim: { typ: 'bonus', variante: 'kugel', dx: 0, dy: -220 } });
    stelle(propIglu({ r: 74 }), 1080, 374);
    stelle(propEisblock({ b: 80, h: 46 }), 1320, 440, { geheim: { typ: 'geschenk', dx: -6, dy: -76 } });
    stelle(
      propHaus({
        b: 160,
        h: 88,
        holz: true,
        dach: '#b71c1c',
        dachUnten: '#7f1010',
        schild: 'Wunschzettel-Post',
        glocke: true,
        seed: 51,
      }),
      1530,
      366,
    );
    stelle(propSchlitten({ farbe: '#1565c0' }), 1730, 470);
    stelle(propEisblock({ b: 84, h: 50 }), 1880, 444);
    stelle(propIglu({ r: 84 }), 2040, 378);
    stelle(propWeihnachtsbaum({ h: 210, eis: true }), 2300, 398);
    stelle(propSchneehaufen({ b: 120, h: 40, seed: 51 }), 960, 522);
    stelle(propEisblock({ b: 70, h: 40 }), 1500, 526);
    stelle(propSchneehaufen({ b: 110, h: 36, seed: 53 }), 2160, 522);
    return {
      himmel(ctx, w) {
        himmelVerlauf(ctx, w, H, [
          [0, '#050b22'],
          [0.5, '#0f2550'],
          [0.8, '#1f4c72'],
          [1, '#5a8fb0'],
        ]);
        sterne(ctx, w, 300, 220, 7);
      },
      fern(ctx, w) {
        bergkette(ctx, w, 310, 150, '#9cc3e6', 61, 0.6);
        bergkette(ctx, w, 330, 90, '#c2dcf2', 62, 0.8);
      },
      mitte(ctx, w) {
        const r = erzeugeZufall(63);
        huegel(ctx, w, 344, 14, '#dfeefa', 64);
        for (let x = 40; x < w; x += zw(180, 360, r)) {
          const b = zw(50, 90, r);
          poly(ctx, [x - b, 350, x - b * 0.3, 350 - b * 0.9, x + b * 0.2, 350 - b * 0.7, x + b, 350]);
          fuell(ctx, '#bcdcf4', 1.4);
        }
      },
      boden(ctx, w) {
        schneeBoden(ctx, w, {
          seed: 11,
          farben: [
            [0, '#d6e8f7'],
            [0.3, '#f0f7fd'],
            [1, '#cbe0f2'],
          ],
          wegFarbe: 'rgba(150,200,235,0.35)',
        });
        const r = erzeugeZufall(12);
        for (let i = 0; i < 14; i++) {
          ell(ctx, r() * w, zw(380, 520, r), zw(40, 90, r), zw(6, 12, r));
          ctx.fillStyle = 'rgba(150,210,245,0.45)';
          ctx.fill();
        }
      },
      bahnen: [388, 420, 458, 496],
      nacht: true,
      polarlicht: true,
      umgebung: 'nordpol',
    };
  },

  burg(stelle) {
    stelle(propBurgmauer({ l: 300, h: 150, seed: 71 }), 150, 360);
    stelle(propBurgturm({ glocke: true, seed: 72 }), 470, 364);
    stelle(propBurgmauer({ l: 280, h: 140, seed: 73, fenster: true }), 790, 360);
    stelle(propTor(), 1120, 360, { geheim: { typ: 'bonus', variante: 'krone', dx: 0, dy: -218 } });
    stelle(propBurgmauer({ l: 220, h: 145, seed: 74, kranz: false }), 1400, 360);
    stelle(
      propHaus({
        b: 150,
        h: 96,
        stein: true,
        wand: '#cfc6b6',
        dach: '#5d4037',
        dachUnten: '#3e2a24',
        seed: 75,
      }),
      1680,
      366,
    );
    stelle(propBurgturm({ seed: 76, h: 230, fahne: '#1565c0' }), 2000, 362);
    stelle(propBurgmauer({ l: 300, h: 150, seed: 77, fenster: true }), 2290, 360);
    stelle(propKisten(), 260, 444);
    stelle(propFackel(), 390, 456);
    stelle(propBrunnen(), 700, 440, { geheim: { typ: 'geschenk', dx: 46, dy: -40 } });
    stelle(propFackel(), 950, 456);
    stelle(propWeihnachtsbaum({ h: 230 }), 1290, 404);
    stelle(propFackel(), 1560, 456);
    stelle(propFass(), 1850, 450);
    stelle(propFackel(), 2200, 456);
    stelle(propBank(), 1540, 488);
    stelle(propFass(), 120, 522);
    stelle(propSchneehaufen({ b: 110, h: 36, seed: 71 }), 620, 524);
    stelle(propBusch({ b: 80, h: 36, seed: 72, beeren: true }), 1480, 520);
    stelle(propSchneehaufen({ b: 120, h: 38, seed: 73 }), 2300, 522);
    return {
      himmel(ctx, w) {
        himmelVerlauf(ctx, w, H, [
          [0, '#1a1840'],
          [0.5, '#4a3470'],
          [0.85, '#a85a6e'],
          [1, '#f29a6a'],
        ]);
        sterne(ctx, w, 220, 120, 13);
        mond(ctx, w * 0.62, 90, 38);
      },
      fern(ctx, w) {
        bergkette(ctx, w, 300, 160, '#4a4a85', 81);
        const r = erzeugeZufall(82);
        for (let x = 100; x < w; x += zw(300, 500, r)) {
          ctx.fillStyle = '#3a3a70';
          ctx.fillRect(x - 30, 220, 60, 90);
          ctx.fillRect(x - 45, 190, 20, 120);
          ctx.fillRect(x + 25, 200, 20, 110);
          poly(ctx, [x - 49, 190, x - 35, 160, x - 21, 190]);
          ctx.fill();
          ctx.fillStyle = '#ffd27a';
          ctx.fillRect(x - 5, 250, 6, 8);
        }
      },
      mitte(ctx, w) {
        huegel(ctx, w, 326, 30, '#3b456e', 83);
        waldreihe(ctx, w, 336, 40, 70, '#2a3554', 84, 34);
        huegel(ctx, w, 352, 8, '#e3e9f5', 85);
      },
      boden(ctx, w) {
        schneeBoden(ctx, w, { seed: 13, wegFarbe: 'rgba(120,110,130,0.3)' });
        ctx.fillStyle = 'rgba(100,90,110,0.22)';
        const r = erzeugeZufall(14);
        for (let i = 0; i < 300; i++) {
          rr(ctx, r() * w, 400 + r() * 120, 12, 7, 3);
          ctx.fill();
        }
      },
      bahnen: [390, 422, 462, 498],
      nacht: true,
      umgebung: 'burg',
    };
  },
};

// ---------------------------------------------------------------- Szene aufbauen

function baueSzene(id) {
  const requisiten = [];
  const geheimnisse = [];
  const stelle = (p, x, y, extra = {}) => {
    const s = extra.s || Math.min(1.02, tiefenSkala(y) * 1.05);
    const r = Object.assign({}, p, { x, y, s, sortY: y });
    requisiten.push(r);
    if (extra.geheim)
      geheimnisse.push({
        typ: extra.geheim.typ,
        variante: extra.geheim.variante,
        x: x + extra.geheim.dx * s,
        y: y + extra.geheim.dy * s,
        r: 16,
        s: s * 0.8,
        sortY: y - 1, // hinter dem Requisit: nur teilweise sichtbar
      });
    return r;
  };
  stilSetzen(saisonVon(id));
  const bau = SZENEN_BAU[id](stelle);
  // Geheimnisse aus den Requisiten ableiten
  for (const p of requisiten) {
    if (p.glocke)
      geheimnisse.push({
        typ: 'glocke',
        x: p.x + p.glocke.x * p.s,
        y: p.y + p.glocke.y * p.s,
        r: p.glocke.r * p.s,
        s: p.s,
        sortY: p.y + 0.3,
      });
    if (p.baum)
      geheimnisse.push({
        typ: 'baum',
        x: p.x + p.baum.stern.x * p.s,
        y: p.y + p.baum.stern.y * p.s,
        r: 22,
        s: p.s,
        sortY: p.y + 0.3,
        prop: p,
      });
    for (const k of p.kamine) {
      const kamin = {
        typ: 'schornstein',
        x: p.x + k.x * p.s,
        y: p.y + k.y * p.s,
        r: Math.max(18, (k.b / 2) * p.s + 6),
        s: p.s,
        sortY: p.y + 0.3,
        prop: p,
        ofen: k.ofen
          ? {
              x0: p.x + k.ofen.x0 * p.s,
              y0: p.y + k.ofen.y0 * p.s,
              x1: p.x + k.ofen.x1 * p.s,
              y1: p.y + k.ofen.y1 * p.s,
            }
          : null,
      };
      if (k.ofen) kamin.y = (kamin.ofen.y0 + kamin.ofen.y1) / 2;
      geheimnisse.push(kamin);
    }
  }
  for (const g of bau.glocken || [])
    geheimnisse.push({ typ: 'glocke', x: g.x, y: g.y, r: 22, s: 1, sortY: 2000, seil: g.seil });
  geheimnisse.forEach((g, i) => (g.id = i));

  // Verstecke: seitlich hinter hohen, oben hinter niedrigen Requisiten
  const verstecke = [];
  const fenster = [];
  for (const p of requisiten) {
    if (p.deckung === 'hoch') {
      const halb = ((p.koerper || (p.breite - 40) / 2) * p.s) | 0;
      for (const seite of [-1, 1]) {
        const x = p.x + seite * Math.max(14, halb * 0.62);
        if (x > 40 && x < WELT_BREITE - 40)
          verstecke.push({ art: 'seite', prop: p, x, y: p.y - 1, richtung: seite });
      }
    } else if (p.deckung === 'niedrig') {
      const deck = (p.deckHoehe || -p.oben - 14) * p.s;
      const b = (p.breite - 40) * p.s;
      for (const dx of [-0.25, 0.25])
        verstecke.push({ art: 'oben', prop: p, x: p.x + dx * b, y: p.y - 1, deck });
    }
    for (const f of p.fenster)
      fenster.push({
        prop: p,
        x0: p.x + f.x0 * p.s,
        y0: p.y + f.y0 * p.s,
        x1: p.x + f.x1 * p.s,
        y1: p.y + f.y1 * p.s,
      });
  }
  return {
    id,
    info: schauplatz(id),
    saison: saisonVon(id),
    ebenen: { himmel: bau.himmel, fern: bau.fern, mitte: bau.mitte, boden: bau.boden },
    requisiten,
    geheimnisse,
    verstecke,
    fenster,
    bahnen: bau.bahnen,
    flugBand: bau.flugBand || [70, 230],
    innen: !!bau.innen,
    nacht: !!bau.nacht,
    polarlicht: !!bau.polarlicht,
    umgebung: bau.umgebung,
    bilder: null,
    rs: 0,
  };
}

// Jahreszeit der geladenen Szene
const aktuelleSaison = () => (spiel.szene && spiel.szene.saison) || 'winter';

// Leinwand mit logischer Größe w × h in Auflösung rs
function neueLeinwand(w, h, rs) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w * rs));
  c.height = Math.max(1, Math.ceil(h * rs));
  const ctx = c.getContext('2d');
  if (ctx) ctx.setTransform(rs, 0, 0, rs, 0, 0);
  return { c, ctx };
}

// Ebenen und Requisiten in Auflösung rs vorzeichnen (bei Größenänderung erneut)
function szeneVorzeichnen(szene, rs) {
  // Neu zeichnen bei anderer Auflösung oder wenn die Blender-Bilder inzwischen geladen bzw. umgeschaltet sind
  const stand = typeof spriteStand === 'function' ? spriteStand() : 0;
  if (szene.bilder && Math.abs(szene.rs - rs) < 0.05 && szene.spriteStand === stand) return;
  if (szene.bilder && szene.spriteStand !== stand) for (const p of szene.requisiten) p.maske = null;
  szene.rs = rs;
  szene.spriteStand = stand;
  stilSetzen(szene.saison);
  const bilder = {};
  for (const art of ['himmel', 'fern', 'mitte', 'boden']) {
    const w = ebenenBreite(art);
    const y0 = art === 'boden' ? BODEN_Y : 0;
    const { c, ctx } = neueLeinwand(w, H - y0, rs);
    if (ctx) {
      ctx.translate(0, -y0);
      szene.ebenen[art](ctx, w);
    }
    bilder[art] = { c, y0 };
  }
  for (const p of szene.requisiten) {
    const { c, ctx } = neueLeinwand(p.breite * p.s, p.hoehe * p.s, rs);
    if (ctx) {
      ctx.scale(p.s, p.s);
      ctx.translate(-p.links, -p.oben);
      p.zeichne(ctx);
    }
    p.bild = c;
    if (!p.maske) p.maske = erstelleMaske(p);
  }
  szene.bilder = bilder;
}

// Deckungsmaske eines Requisits in halber logischer Auflösung (für Treffer hinter Häusern usw.)
function erstelleMaske(p) {
  const f = 0.5;
  const w = Math.max(1, Math.ceil(p.breite * p.s * f)),
    h = Math.max(1, Math.ceil(p.hoehe * p.s * f));
  const { ctx } = neueLeinwand(w, h, 1);
  if (!ctx || !ctx.getImageData) return null;
  ctx.scale(f * p.s, f * p.s);
  ctx.translate(-p.links, -p.oben);
  p.zeichne(ctx);
  const d = ctx.getImageData(0, 0, w, h).data;
  const m = new Uint8Array(w * h);
  let gesetzt = 0;
  for (let i = 0; i < m.length; i++) if (d[i * 4 + 3] > 140) ((m[i] = 1), gesetzt++);
  return gesetzt ? { w, h, f, m } : null;
}

// Verdeckt das Requisit den Weltpunkt (x, y)?
function requisitDeckt(p, x, y) {
  const lx = (x - p.x) / p.s - p.links,
    ly = (y - p.y) / p.s - p.oben;
  if (lx < 0 || ly < 0 || lx >= p.breite || ly >= p.hoehe) return false;
  if (!p.maske) return false;
  const mx = Math.floor(lx * p.s * p.maske.f),
    my = Math.floor(ly * p.s * p.maske.f);
  return p.maske.m[my * p.maske.w + mx] === 1;
}

// ---------------------------------------------------------------- Geheimnisse zeichnen (Laufzeit)

function zeichneGlocke(ctx, g, t, zustand) {
  const s = g.s;
  const schwung =
    zustand.laeuten > 0
      ? Math.sin(t * 9) * 0.7 * Math.min(1, zustand.laeuten / 1.5)
      : Math.sin(t * 1.5) * 0.04;
  ctx.save();
  ctx.translate(g.x, g.y - 16 * s);
  if (g.seil) {
    ctx.beginPath();
    ctx.moveTo(0, -g.seil);
    ctx.lineTo(0, 0);
    ctx.strokeStyle = '#3b2416';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.rotate(schwung);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.quadraticCurveTo(-12, 4, -13, 18);
  ctx.quadraticCurveTo(-17, 26, -19, 30);
  ctx.lineTo(19, 30);
  ctx.quadraticCurveTo(17, 26, 13, 18);
  ctx.quadraticCurveTo(12, 4, 6, 0);
  ctx.closePath();
  ctx.fillStyle = vgrad(ctx, 0, 30, [
    [0, '#ffe38a'],
    [1, '#c9921a'],
  ]);
  ctx.fill();
  strich(ctx, 2);
  kreis(ctx, Math.sin(schwung) * -6, 32, 4);
  fuell(ctx, '#8d6214', 1.5);
  ctx.beginPath();
  ctx.moveTo(-8, 8);
  ctx.quadraticCurveTo(-10, 16, -12, 24);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function zeichneBaumLichter(ctx, g, t, an) {
  const p = g.prop;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.s, p.s);
  if (an) {
    zeichneEffekt(ctx, { art: 'funkeln', punkte: p.baum.lichter, staerke: 1.4 }, t, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = rgrad(ctx, 0, p.baum.stern.y, 2, 70, [
      [0, 'rgba(255,240,150,0.8)'],
      [1, 'rgba(255,220,100,0)'],
    ]);
    ctx.fillRect(-70, p.baum.stern.y - 70, 140, 140);
    ctx.save();
    ctx.translate(0, p.baum.stern.y);
    ctx.rotate(t * 0.6);
    ctx.fillStyle = 'rgba(255,240,170,0.25)';
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      poly(ctx, [0, 0, -4, -70, 4, -70]);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
  }
  baumSpitze(ctx, p.baum.spitze || 'stern', p.baum.stern, an, t);
  ctx.restore();
}

// Spitze des leuchtenden Baums: Stern (Winter), Osterei, Blüte, Sonne oder Kürbis
function baumSpitze(ctx, art, st, an, t) {
  ctx.beginPath();
  switch (art) {
    case 'ei':
      ell(ctx, st.x, st.y, 11, 14);
      fuell(ctx, an ? '#ffe28a' : '#f48fb1', 2);
      ctx.fillStyle = an ? '#ffffff' : '#ffd54f';
      ctx.fillRect(st.x - 10, st.y - 2, 20, 4);
      return;
    case 'blume':
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + t * 0.4;
        kreis(ctx, st.x + Math.cos(a) * 8, st.y + Math.sin(a) * 8, 6.5);
        fuell(ctx, an ? '#fff3a0' : '#ff9ec4', 1.6);
      }
      kreis(ctx, st.x, st.y, 6);
      fuell(ctx, '#ffd54f', 1.6);
      return;
    case 'sonne':
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + t * 0.5;
        poly(ctx, [
          st.x + Math.cos(a) * 9,
          st.y + Math.sin(a) * 9,
          st.x + Math.cos(a + 0.2) * 17,
          st.y + Math.sin(a + 0.2) * 17,
          st.x + Math.cos(a + 0.4) * 9,
          st.y + Math.sin(a + 0.4) * 9,
        ]);
        fuell(ctx, an ? '#ffe066' : '#f2b33d', 1.2);
      }
      kreis(ctx, st.x, st.y, 10);
      fuell(ctx, an ? '#fff3a0' : '#f2b33d', 1.8);
      return;
    case 'kuerbis':
      for (let i = -1; i <= 1; i++) {
        ell(ctx, st.x + i * 5, st.y, 7, 10);
        fuell(ctx, an ? '#ffb347' : '#e07a18', 1.6);
      }
      ctx.fillStyle = an ? '#fff3a0' : '#5a2a10';
      poly(ctx, [st.x - 6, st.y - 1, st.x - 2, st.y - 1, st.x - 4, st.y - 5]);
      ctx.fill();
      poly(ctx, [st.x + 2, st.y - 1, st.x + 6, st.y - 1, st.x + 4, st.y - 5]);
      ctx.fill();
      ctx.fillRect(st.x - 5, st.y + 3, 10, 2.5);
      return;
  }
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    const r = i % 2 ? 7 : 16;
    ctx.lineTo(st.x + Math.cos(a) * r, st.y + Math.sin(a) * r);
  }
  ctx.closePath();
  fuell(ctx, an ? '#fff3a0' : '#d9b54a', 2);
}

function zeichneBonus(ctx, g, t) {
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.scale(g.s, g.s);
  switch (g.variante) {
    case 'stern':
      ctx.rotate(Math.sin(t * 2) * 0.15);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
        const r = i % 2 ? 5 : 11;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      fuell(ctx, '#ffd54a', 1.6);
      break;
    case 'herz':
      ctx.rotate(Math.sin(t * 2) * 0.2);
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.bezierCurveTo(-18, -2, -9, -15, 0, -5);
      ctx.bezierCurveTo(9, -15, 18, -2, 0, 12);
      fuell(ctx, '#b5651d', 1.6);
      ctx.beginPath();
      ctx.moveTo(-6, -1);
      ctx.quadraticCurveTo(0, 4, 6, -1);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      break;
    case 'eule': {
      ell(ctx, 0, 0, 10, 13);
      fuell(ctx, '#8d6e63', 1.6);
      ell(ctx, 0, 4, 6, 7);
      ctx.fillStyle = '#d7ccc8';
      ctx.fill();
      const zu = t % 4 < 0.15;
      for (const x of [-4.5, 4.5]) {
        kreis(ctx, x, -5, 4);
        fuell(ctx, '#fff8e1', 1.2);
        if (zu) {
          ctx.beginPath();
          ctx.moveTo(x - 3, -5);
          ctx.lineTo(x + 3, -5);
          strich(ctx, 1.3);
        } else {
          kreis(ctx, x, -5, 1.8);
          ctx.fillStyle = UMRISS;
          ctx.fill();
        }
      }
      poly(ctx, [-2, -1, 2, -1, 0, 3]);
      fuell(ctx, '#ffb300', 1);
      poly(ctx, [-9, -10, -6, -17, -3, -11]);
      fuell(ctx, '#8d6e63', 1.2);
      poly(ctx, [9, -10, 6, -17, 3, -11]);
      fuell(ctx, '#8d6e63', 1.2);
      break;
    }
    case 'kugel':
      kreis(ctx, 0, 0, 12);
      fuell(
        ctx,
        rgrad(ctx, -4, -4, 1, 14, [
          [0, '#fff6c8'],
          [1, '#d4a017'],
        ]),
        1.8,
      );
      break;
    case 'schmetterling': {
      const f = Math.abs(Math.sin(t * 6));
      for (const sx of [-1, 1]) {
        ell(ctx, sx * (4 + 4 * f), -3, 4 + 4 * f, 7);
        fuell(ctx, '#ff9ec4', 1.3);
        ell(ctx, sx * (3 + 3 * f), 5, 3 + 3 * f, 4.5);
        fuell(ctx, '#c59bff', 1.2);
      }
      ell(ctx, 0, 0, 1.8, 8);
      fuell(ctx, '#3a2a3a', 1);
      break;
    }
    case 'kleeblatt':
      ctx.rotate(Math.sin(t * 2) * 0.2);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        kreis(ctx, Math.cos(a) * 6, Math.sin(a) * 6, 6);
        fuell(ctx, '#4caf50', 1.4);
      }
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(3, 10, 1, 16);
      strich(ctx, 2);
      break;
    case 'muschel':
      ctx.rotate(Math.sin(t * 2) * 0.15);
      ctx.beginPath();
      ctx.moveTo(0, 9);
      ctx.quadraticCurveTo(-16, 4, -10, -8);
      ctx.quadraticCurveTo(0, -14, 10, -8);
      ctx.quadraticCurveTo(16, 4, 0, 9);
      fuell(ctx, '#ffc1a8', 1.6);
      ctx.beginPath();
      for (const a of [-0.8, -0.4, 0, 0.4, 0.8]) {
        ctx.moveTo(0, 8);
        ctx.lineTo(Math.sin(a) * 12, 8 - Math.cos(a) * 18);
      }
      strich(ctx, 1);
      break;
    case 'eichel':
      ctx.rotate(Math.sin(t * 2) * 0.2);
      ell(ctx, 0, 3, 7, 9);
      fuell(ctx, '#c8862a', 1.6);
      ctx.beginPath();
      ctx.moveTo(-9, -3);
      ctx.quadraticCurveTo(0, -13, 9, -3);
      ctx.closePath();
      fuell(ctx, '#7a5130', 1.6);
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(1, -14);
      strich(ctx, 2);
      break;
    case 'krone':
      poly(ctx, [-14, 8, -14, -6, -7, 1, 0, -10, 7, 1, 14, -6, 14, 8]);
      fuell(ctx, '#ffd54a', 1.6);
      for (const x of [-7, 0, 7]) {
        kreis(ctx, x, 4, 2.2);
        fuell(ctx, x ? '#e53935' : '#1e88e5', 1);
      }
      break;
  }
  ctx.restore();
  // Gelegentliches Glitzern verrät das Versteck
  const p = (t + g.id * 1.7) % 3.5;
  if (p < 0.5) funkelstern(ctx, g.x + 8 * g.s, g.y - 8 * g.s, 6 * Math.sin((p / 0.5) * Math.PI));
}

// Geheimes Geschenk: im Winter ein Päckchen, sonst Osternest, Vogelnest, Schatzkiste oder Pilzkorb
function zeichneGeheimGeschenk(ctx, g, t) {
  ctx.save();
  ctx.translate(g.x, g.y + 10 * g.s);
  ctx.scale(g.s * 0.8, g.s * 0.8);
  const saison = aktuelleSaison();
  if (saison === 'ostern' || saison === 'fruehling') {
    const eier = saison === 'ostern' ? FARBBALL_FARBEN : ['#a8dcf0', '#a8dcf0', '#c8ecf8'];
    for (let i = 0; i < 3; i++) {
      ell(ctx, -7 + i * 7, -12 - (i % 2) * 2, 5, 6.5);
      fuell(ctx, eier[i], 1.3);
    }
    ell(ctx, 0, -6, 16, 7);
    fuell(ctx, '#a8763a', 1.8);
    ctx.strokeStyle = '#e8c36a';
    ctx.lineWidth = 1.2;
    for (let i = -12; i <= 12; i += 5) {
      ctx.beginPath();
      ctx.moveTo(i - 3, -10);
      ctx.lineTo(i + 3, -2);
      ctx.stroke();
    }
  } else if (saison === 'sommer') {
    rr(ctx, -14, -16, 28, 16, 2);
    fuell(ctx, '#8a5a35', 1.6);
    ctx.beginPath();
    ctx.moveTo(-14, -16);
    ctx.quadraticCurveTo(0, -28, 14, -16);
    ctx.closePath();
    fuell(ctx, '#a0703f', 1.6);
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(-2, -20, 4, 10);
    kreis(ctx, -6, -18, 2.4);
    fuell(ctx, '#ffd54a', 1);
  } else if (saison === 'herbst') {
    for (const [x, f] of [
      [-6, '#e53935'],
      [6, '#c8862a'],
    ]) {
      ctx.beginPath();
      ctx.moveTo(x - 7, -12);
      ctx.quadraticCurveTo(x, -22, x + 7, -12);
      ctx.closePath();
      fuell(ctx, f, 1.3);
    }
    ctx.beginPath();
    ctx.moveTo(-14, -12);
    ctx.lineTo(14, -12);
    ctx.lineTo(10, 0);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    fuell(ctx, '#b98544', 1.6);
  } else geschenkBox(ctx, 0, 0, 24, 20, '#ad1457', '#ffd54f');
  ctx.restore();
  const p = (t + g.id * 1.3) % 4;
  if (p < 0.5) funkelstern(ctx, g.x - 6 * g.s, g.y - 6 * g.s, 6 * Math.sin((p / 0.5) * Math.PI));
}

function zeichneGeheimnis(ctx, g, t, zustand) {
  switch (g.typ) {
    case 'glocke':
      return zeichneGlocke(ctx, g, t, zustand);
    case 'baum':
      return zeichneBaumLichter(ctx, g, t, zustand.gefunden);
    case 'bonus':
      if (!zustand.gefunden) zeichneBonus(ctx, g, t);
      return;
    case 'geschenk':
      if (!zustand.gefunden) zeichneGeheimGeschenk(ctx, g, t);
      return;
  }
}

// Kleines Vorschaubild eines Schauplatzes (Menü)
const vorschauCache = {};
function szenenVorschau(id, breite = 240) {
  spritesLaden(saisonVon(id));
  const k = id + ':' + spriteStand();
  if (vorschauCache[k]) return vorschauCache[k];
  const sz = baueSzene(id);
  const hoehe = Math.round(breite * 0.5);
  const s = hoehe / H;
  const { c, ctx } = neueLeinwand(breite / s, H, s);
  if (!ctx || !c.toDataURL) return '';
  const versatz = 700;
  for (const art of ['himmel', 'fern', 'mitte']) {
    ctx.save();
    ctx.translate(art === 'himmel' ? 0 : -versatz * PARALLAXE[art], 0);
    sz.ebenen[art](ctx, ebenenBreite(art));
    ctx.restore();
  }
  ctx.save();
  ctx.translate(-versatz, 0);
  ctx.beginPath();
  ctx.rect(versatz, BODEN_Y, breite / s, H);
  ctx.clip();
  sz.ebenen.boden(ctx, WELT_BREITE);
  ctx.restore();
  for (const p of sz.requisiten.slice().sort((a, b) => a.sortY - b.sortY)) {
    if (p.x + p.links * p.s > versatz + breite / s || p.x + (p.links + p.breite) * p.s < versatz) continue;
    ctx.save();
    ctx.translate(p.x - versatz, p.y);
    ctx.scale(p.s, p.s);
    p.zeichne(ctx);
    ctx.restore();
  }
  const url = c.toDataURL('image/jpeg', 0.82);
  // Solange die Blender-Bilder noch laden, nicht merken
  if (typeof SPRITE_DATEN === 'undefined' || saisonBilderBereit(saisonVon(id))) vorschauCache[k] = url;
  stilSetzen(aktuelleSaison());
  return url;
}
