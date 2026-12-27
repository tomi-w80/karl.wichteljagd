'use strict';
/* Figuren-Grafik: Wichtel, Weihnachtsmuffel, Schneemann, Rentier, Weihnachtsmann, Geschenk, Zeitglöckchen.
 * Alle Figuren sind eigene Entwürfe und werden als Vektorgrafik gezeichnet.
 * Lokale Koordinaten: Fußpunkt (0, 0), Blick nach rechts; gespiegelt wird beim Aufrufer.
 * f = { t: Animationszeit, pose: 'stehen' | 'gehen' | 'rennen' | 'winken' | 'schreck' | 'fallen' |
 *       'fliegen' | 'frech' | 'werfen' | 'sitzen' } */

const WICHTEL_FARBEN = {
  wichtel: {
    hut: '#d62e2e',
    hutDunkel: '#a51f22',
    kittel: '#3f8f3a',
    kittelDunkel: '#2c6a2a',
    hose: '#6b4a2e',
  },
  flink: {
    hut: '#2f6fd8',
    hutDunkel: '#1f4ea3',
    kittel: '#f0a12c',
    kittelDunkel: '#c47b14',
    hose: '#3e4a6b',
  },
  flieger: {
    hut: '#f2c12e',
    hutDunkel: '#c99a14',
    kittel: '#7b4fc9',
    kittelDunkel: '#5a35a0',
    hose: '#3e4a6b',
  },
  gold: { hut: '#ffd54a', hutDunkel: '#d9a400', kittel: '#ffcc33', kittelDunkel: '#d4a017', hose: '#c79a1e' },
};
const HAUT = '#f4c7a1';

function bein(ctx, x, y, winkel, laenge, hose, stiefel) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(winkel);
  rr(ctx, -3, 0, 6, laenge, 3);
  fuell(ctx, hose, 1.6);
  ell(ctx, 3, laenge, 6, 3.6);
  fuell(ctx, stiefel, 1.6);
  ctx.restore();
}

function arm(ctx, x, y, winkel, laenge, farbe, hand = HAUT, dicke = 4) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(winkel);
  rr(ctx, -dicke, 0, dicke * 2, laenge, dicke);
  fuell(ctx, farbe, 1.6);
  kreis(ctx, 0, laenge + 1, dicke * 0.95);
  fuell(ctx, hand, 1.5);
  ctx.restore();
}

function augen(ctx, x, y, art, abstand = 6, groesse = 3.2) {
  for (const s of [-1, 1]) {
    const ax = x + s * abstand * 0.5;
    if (art === 'zu') {
      ctx.beginPath();
      ctx.arc(ax, y, groesse, 0.15 * Math.PI, 0.85 * Math.PI);
      strich(ctx, 1.6);
      continue;
    }
    const r = art === 'gross' ? groesse * 1.35 : groesse;
    ell(ctx, ax, y, r * 0.85, r);
    fuell(ctx, '#ffffff', 1.3);
    kreis(ctx, ax + (art === 'gross' ? 0 : 0.9), y + 0.3, r * (art === 'gross' ? 0.4 : 0.55));
    ctx.fillStyle = UMRISS;
    ctx.fill();
    kreis(ctx, ax + 1.4, y - 0.9, r * 0.2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }
}

// Weiche Zipfelmütze, deren Spitze mitschwingt
function zipfelmuetze(ctx, x, y, breite, hoehe, schwung, farbe, dunkel) {
  const sx = x - hoehe * 0.55 + schwung * 6,
    sy = y - hoehe * 0.85;
  ctx.beginPath();
  ctx.moveTo(x - breite / 2, y);
  ctx.quadraticCurveTo(x - breite * 0.45, y - hoehe * 0.7, sx, sy);
  ctx.quadraticCurveTo(x + breite * 0.1, y - hoehe * 0.55, x + breite / 2, y);
  ctx.closePath();
  ctx.fillStyle = vgrad(ctx, sy, y, [
    [0, dunkel],
    [1, farbe],
  ]);
  ctx.fill();
  strich(ctx, 1.8);
  kreis(ctx, sx, sy, 4.2);
  fuell(ctx, '#ffffff', 1.5);
  rr(ctx, x - breite / 2 - 2, y - 3.5, breite + 4, 7, 3.5);
  fuell(ctx, '#ffffff', 1.6);
}

function zeichneWichtel(ctx, f, typ) {
  const F = WICHTEL_FARBEN[typ] || WICHTEL_FARBEN.wichtel;
  const t = f.t || 0;
  const pose = f.pose || 'stehen';
  const takt = pose === 'rennen' ? 18 : 11;
  const lauf = pose === 'gehen' || pose === 'rennen' ? Math.sin(t * takt) : 0;
  const hopser =
    pose === 'gehen'
      ? Math.abs(Math.sin(t * takt)) * 2
      : pose === 'rennen'
        ? Math.abs(Math.sin(t * takt)) * 4
        : 0;
  ctx.save();
  ctx.translate(0, -hopser);
  if (pose === 'rennen') ctx.rotate(0.12);
  const stiefel = typ === 'gold' ? '#b8860b' : '#4a2c1e';
  // Beine
  if (pose === 'fliegen') {
    bein(ctx, -4, -13, 0.3 + Math.sin(t * 8) * 0.2, 11, F.hose, stiefel);
    bein(ctx, 4, -13, -0.2 + Math.sin(t * 8 + 1) * 0.2, 11, F.hose, stiefel);
  } else if (pose === 'fallen') {
    bein(ctx, -4, -13, 0.8 + Math.sin(t * 20) * 0.5, 11, F.hose, stiefel);
    bein(ctx, 4, -13, -0.8 - Math.sin(t * 20) * 0.5, 11, F.hose, stiefel);
  } else {
    bein(ctx, -4, -13, lauf * 0.55, 11, F.hose, stiefel);
    bein(ctx, 4, -13, -lauf * 0.55, 11, F.hose, stiefel);
  }
  // Schal (flinker Wichtel)
  if (typ === 'flink') {
    ctx.beginPath();
    ctx.moveTo(-4, -32);
    ctx.quadraticCurveTo(-18, -34 + Math.sin(t * 16) * 3, -30, -30 + Math.sin(t * 16 + 1) * 5);
    ctx.lineTo(-29, -25 + Math.sin(t * 16 + 1) * 5);
    ctx.quadraticCurveTo(-16, -28 + Math.sin(t * 16) * 3, -3, -27);
    ctx.closePath();
    fuell(ctx, '#e53935', 1.5);
  }
  // hinterer Arm
  const armWinkel = {
    stehen: [0.25, -0.25],
    gehen: [lauf * 0.7, -lauf * 0.7],
    rennen: [lauf * 1.1 - 0.4, -lauf * 1.1 - 0.4],
    winken: [0.2, -2.6 + Math.sin(t * 12) * 0.35],
    schreck: [2.7, -2.7],
    fallen: [2.2 + Math.sin(t * 22), -2.2 - Math.sin(t * 19)],
    fliegen: [2.8, -2.8],
    gucken: [0.3, -1.2],
    frech: [0.3, -2.4],
    werfen: [0.3, -2.8],
  }[pose] || [0.25, -0.25];
  arm(ctx, -9, -29, armWinkel[0], 11, F.kittelDunkel);
  // Körper (Kittel)
  ctx.beginPath();
  ctx.moveTo(-8, -33);
  ctx.quadraticCurveTo(-13, -20, -12, -11);
  ctx.quadraticCurveTo(0, -8, 12, -11);
  ctx.quadraticCurveTo(13, -20, 8, -33);
  ctx.closePath();
  ctx.fillStyle = vgrad(ctx, -33, -10, [
    [0, F.kittel],
    [1, F.kittelDunkel],
  ]);
  ctx.fill();
  strich(ctx, 1.8);
  // Zackensaum
  ctx.beginPath();
  for (let i = 0; i <= 6; i++) ctx.lineTo(-12 + i * 4, -11 + (i % 2 ? 3 : 0));
  ctx.strokeStyle = F.kittelDunkel;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Gürtel
  rr(ctx, -11, -19, 22, 4.5, 2);
  fuell(ctx, typ === 'gold' ? '#b8860b' : '#4a2c1e', 1.2);
  rr(ctx, -3, -19.5, 6, 5.5, 1);
  fuell(ctx, '#f2c14e', 1.1);
  // vorderer Arm
  arm(ctx, 9, -29, armWinkel[1], 11, F.kittel);
  // Kopf
  const kopfY = -40;
  kreis(ctx, 0, kopfY, 10);
  fuell(ctx, typ === 'gold' ? '#ffe7a0' : HAUT, 1.8);
  // Bart
  ctx.beginPath();
  ctx.moveTo(-8, kopfY + 1);
  ctx.quadraticCurveTo(-10, kopfY + 12, -2, kopfY + 15);
  ctx.quadraticCurveTo(2, kopfY + 17, 6, kopfY + 13);
  ctx.quadraticCurveTo(11, kopfY + 8, 9, kopfY + 1);
  ctx.quadraticCurveTo(1, kopfY + 6, -8, kopfY + 1);
  fuell(ctx, typ === 'gold' ? '#fff3c4' : '#ffffff', 1.5);
  // Wangen
  ctx.fillStyle = 'rgba(240,110,110,0.45)';
  kreis(ctx, -5, kopfY + 1, 2.6);
  ctx.fill();
  kreis(ctx, 8, kopfY + 1, 2.4);
  ctx.fill();
  // Augen
  const augenArt = pose === 'schreck' || pose === 'fallen' ? 'gross' : f.blinzeln ? 'zu' : 'normal';
  augen(ctx, 3, kopfY - 2, augenArt, 7, 2.6);
  // Mund
  if (pose === 'schreck' || pose === 'fallen') {
    ell(ctx, 3, kopfY + 7, 2.4, 3);
    fuell(ctx, '#7a1f2a', 1.2);
  } else if (pose === 'frech') {
    ctx.beginPath();
    ctx.arc(3, kopfY + 5, 3.5, 0.1 * Math.PI, 0.9 * Math.PI);
    strich(ctx, 1.4);
    ell(ctx, 3, kopfY + 9, 2, 2.8);
    fuell(ctx, '#ef6c8a', 1);
  }
  // Nase
  kreis(ctx, 5, kopfY + 3, 3.6);
  fuell(ctx, typ === 'gold' ? '#ffcf70' : '#ec9b80', 1.5);
  // Mütze
  if (typ === 'flieger') {
    ell(ctx, 0, kopfY - 8, 11.5, 7);
    fuell(ctx, F.hut, 1.8);
    rr(ctx, -12, kopfY - 9, 24, 5, 2.5);
    fuell(ctx, F.hutDunkel, 1.4);
    // Fliegerbrille
    for (const x of [-2, 7]) {
      kreis(ctx, x, kopfY - 9, 3.4);
      fuell(ctx, '#9fe3ff', 1.4);
    }
    // Propeller
    rr(ctx, -1.5, kopfY - 22, 3, 8, 1);
    fuell(ctx, '#555', 1.2);
    const p = Math.cos(t * 40);
    ell(ctx, 0, kopfY - 22, 16 * Math.abs(p) + 2, 2.6);
    fuell(ctx, '#e53935', 1.4);
    kreis(ctx, 0, kopfY - 22, 2.2);
    fuell(ctx, '#ffd54a', 1.2);
  } else {
    const schwung = pose === 'rennen' ? -1.2 : Math.sin(t * 3) * 0.6;
    zipfelmuetze(ctx, 0, kopfY - 8, 23, 30, schwung, F.hut, F.hutDunkel);
  }
  ctx.restore();
  if (typ === 'gold') goldGlanz(ctx, t);
}

// Glanz und Funkeln um den goldenen Wichtel
function goldGlanz(ctx, t) {
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = rgrad(ctx, 0, -34, 4, 46, [
    [0, 'rgba(255,230,120,0.45)'],
    [1, 'rgba(255,200,50,0)'],
  ]);
  ctx.fillRect(-46, -80, 92, 92);
  ctx.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 3; i++) {
    const a = t * 2 + i * 2.1;
    funkelstern(ctx, Math.cos(a) * 22, -36 + Math.sin(a * 1.3) * 26, 3 + Math.sin(t * 6 + i) * 1.5);
  }
}

function funkelstern(ctx, x, y, r, farbe = '#fffbe0') {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rr2 = i % 2 ? r * 0.35 : r;
    ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2);
  }
  ctx.closePath();
  ctx.fillStyle = farbe;
  ctx.fill();
}

function fellform(ctx, x, y, rx, ry, zacken = 14, tiefe = 2.5) {
  ctx.beginPath();
  for (let i = 0; i <= zacken * 2; i++) {
    const a = (i / (zacken * 2)) * Math.PI * 2;
    const k = i % 2 ? 1 : 1 + tiefe / Math.max(rx, ry);
    const px = x + Math.cos(a) * rx * k,
      py = y + Math.sin(a) * ry * k;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function zeichneMuffel(ctx, f) {
  const t = f.t || 0;
  const pose = f.pose || 'stehen';
  const lauf = pose === 'gehen' || pose === 'rennen' ? Math.sin(t * 11) : 0;
  const fell = '#6f8f2f',
    fellDunkel = '#4f6a1f';
  ctx.save();
  ctx.translate(0, -(pose === 'gehen' ? Math.abs(lauf) * 2 : 0));
  // Füße
  for (const s of [-1, 1]) {
    ell(ctx, s * 7 + 3 + lauf * s * 4, -3, 8, 4);
    fuell(ctx, fellDunkel, 1.6);
  }
  // hinterer Arm
  const armHinten =
    pose === 'schreck' || pose === 'fallen' ? 2.6 : pose === 'werfen' ? 0.4 : 0.35 + lauf * 0.5;
  arm(ctx, -12, -36, armHinten, 18, fellDunkel, fellDunkel, 4.5);
  // Körper
  fellform(ctx, 0, -26, 16, 22, 16, 3);
  ctx.fillStyle = vgrad(ctx, -50, -4, [
    [0, '#86a83a'],
    [1, fell],
  ]);
  ctx.fill();
  strich(ctx, 1.8);
  ell(ctx, 3, -22, 9, 13);
  ctx.fillStyle = '#a7c060';
  ctx.fill();
  // Schal mit Streifen
  rr(ctx, -14, -46, 28, 8, 4);
  fuell(ctx, '#b71c1c', 1.6);
  ctx.fillStyle = '#212121';
  for (let x = -10; x < 14; x += 7) ctx.fillRect(x, -46, 3, 8);
  rr(ctx, -12, -42, 8, 16, 3);
  fuell(ctx, '#b71c1c', 1.4);
  // Kopf
  fellform(ctx, 2, -58, 14, 12, 12, 2.5);
  fuell(ctx, fell, 1.8);
  // Ohren
  for (const s of [-1, 1]) {
    poly(ctx, [2 + s * 11, -62, 2 + s * 21, -70, 2 + s * 14, -56]);
    fuell(ctx, fell, 1.5);
  }
  // Augenbrauen (eine durchgehende)
  ctx.beginPath();
  ctx.moveTo(-6, -66);
  ctx.quadraticCurveTo(2, pose === 'schreck' ? -72 : -61, 12, -66);
  ctx.strokeStyle = '#2b3610';
  ctx.lineWidth = 3.2;
  ctx.stroke();
  // Augen gelb
  for (const x of [-1, 9]) {
    ell(ctx, x, -60, 3.6, pose === 'schreck' ? 4.4 : 3.4);
    fuell(ctx, '#f7e76b', 1.3);
    kreis(ctx, x + 1, -59.5, 1.7);
    ctx.fillStyle = UMRISS;
    ctx.fill();
  }
  // Grinsen
  if (pose === 'schreck' || pose === 'fallen') {
    ell(ctx, 5, -50, 4, 3.5);
    fuell(ctx, '#4a1020', 1.3);
  } else {
    ctx.beginPath();
    ctx.moveTo(-5, -53);
    ctx.quadraticCurveTo(5, -45, 15, -54);
    ctx.quadraticCurveTo(5, -49, -5, -53);
    fuell(ctx, '#ffffff', 1.4);
    if (pose === 'frech') {
      ell(ctx, 7, -47, 3.2, 4.5, 0.2);
      fuell(ctx, '#ef6c8a', 1.2);
    }
  }
  // Mütze
  ctx.beginPath();
  ctx.moveTo(-11, -66);
  ctx.quadraticCurveTo(-8, -84, 6, -83);
  ctx.quadraticCurveTo(18, -82, 16, -66);
  ctx.closePath();
  fuell(ctx, '#3b3f4a', 1.8);
  rr(ctx, -3, -78, 7, 6, 1);
  fuell(ctx, '#8d6e63', 1);
  kreis(ctx, -6, -84, 4);
  fuell(ctx, '#5c6270', 1.4);
  // vorderer Arm
  const armVorn =
    pose === 'werfen'
      ? -2.9 + Math.sin(t * 10) * 0.2
      : pose === 'schreck' || pose === 'fallen'
        ? -2.6
        : pose === 'frech'
          ? -2.2
          : -0.4 - lauf * 0.5;
  arm(ctx, 13, -36, armVorn, 18, fell, fell, 4.5);
  if (pose === 'werfen') {
    ctx.save();
    ctx.translate(13, -36);
    ctx.rotate(armVorn);
    kreis(ctx, 0, 22, 6);
    fuell(ctx, SCHNEE, 1.5);
    ctx.restore();
  }
  ctx.restore();
}

function zeichneSchneemann(ctx, f) {
  const t = f.t || 0;
  const hops = f.pose === 'gehen' ? Math.abs(Math.sin(t * 5)) * 6 : 0;
  ctx.save();
  ctx.translate(0, -hops);
  const kugel = (y, r) => {
    kreis(ctx, 0, y, r);
    ctx.fillStyle = rgrad(ctx, -r * 0.35, y - r * 0.35, r * 0.1, r * 1.2, [
      [0, '#ffffff'],
      [1, '#c5d6ee'],
    ]);
    ctx.fill();
    strich(ctx, 1.8);
  };
  kugel(-16, 16);
  // Arme
  ctx.beginPath();
  const w = Math.sin(t * 4) * 0.2;
  ctx.moveTo(-10, -40);
  ctx.lineTo(-26, -52 + w * 10);
  ctx.moveTo(-21, -48 + w * 8);
  ctx.lineTo(-27, -44);
  ctx.moveTo(10, -40);
  ctx.lineTo(27, -50 - w * 10);
  ctx.moveTo(22, -47 - w * 8);
  ctx.lineTo(26, -56);
  ctx.strokeStyle = '#5b3a26';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  kugel(-40, 12);
  for (const y of [-44, -37]) {
    kreis(ctx, 1, y, 1.8);
    ctx.fillStyle = UMRISS;
    ctx.fill();
  }
  kugel(-59, 9.5);
  // Schal
  rr(ctx, -9, -52, 18, 5, 2.5);
  fuell(ctx, '#2e7d32', 1.3);
  rr(ctx, 3, -50, 5, 12, 2);
  fuell(ctx, '#2e7d32', 1.2);
  // Gesicht
  for (const x of [-2, 4]) {
    kreis(ctx, x, -62, 1.5);
    ctx.fillStyle = UMRISS;
    ctx.fill();
  }
  poly(ctx, [2, -59, 16, -57, 2, -55.5]);
  fuell(ctx, '#ff8a1f', 1.2);
  for (let i = 0; i < 5; i++) {
    kreis(ctx, -3 + i * 2.2, -54 + Math.sin((i / 4) * Math.PI) * 1.6, 0.9);
    ctx.fillStyle = UMRISS;
    ctx.fill();
  }
  // Eimer-Hut
  poly(ctx, [-8, -67, 8, -67, 6, -80, -6, -80]);
  fuell(ctx, '#c62828', 1.6);
  rr(ctx, -10, -68, 20, 3.5, 1.5);
  fuell(ctx, '#8e1b1b', 1.2);
  ctx.restore();
}

// Kaputter Schneemann nach einem Treffer: Kugeln kullern auseinander
function zeichneSchneemannKaputt(ctx, p) {
  const kugel = (x, y, r) => {
    kreis(ctx, x, y, r);
    ctx.fillStyle = rgrad(ctx, x - r * 0.3, y - r * 0.3, r * 0.1, r * 1.2, [
      [0, '#ffffff'],
      [1, '#c5d6ee'],
    ]);
    ctx.fill();
    strich(ctx, 1.8);
  };
  const q = Math.min(1, p * 2);
  kugel(0, -14 + q * 2, 16 - q * 2);
  kugel(-18 * q, -40 + q * 30, 12);
  kugel(24 * q, -59 + q * 52, 9.5);
  poly(ctx, [24 * q + 2, -60 + q * 52, 24 * q + 15, -58 + q * 52, 24 * q + 2, -56 + q * 52]);
  fuell(ctx, '#ff8a1f', 1.2);
  ctx.save();
  ctx.translate(-34 * q, -74 + q * 66);
  ctx.rotate(q * -1.4);
  poly(ctx, [-8, 6, 8, 6, 6, -7, -6, -7]);
  fuell(ctx, '#c62828', 1.6);
  ctx.restore();
}

function zeichneRentier(ctx, f) {
  const t = f.t || 0;
  const pose = f.pose || 'gehen';
  const fliegt = pose === 'fliegen';
  const takt = pose === 'rennen' ? 16 : 10;
  const fell = '#9b6b43',
    hell = '#d8b58c',
    dunkel = '#6e4a2c';
  ctx.save();
  if (pose === 'schreck') ctx.translate(0, -Math.abs(Math.sin(t * 10)) * 10);
  const beine = [
    [-17, 0],
    [-10, Math.PI],
    [13, Math.PI * 0.5],
    [19, Math.PI * 1.5],
  ];
  for (const [x, ph] of beine) {
    let w = Math.sin(t * takt + ph) * (pose === 'stehen' ? 0 : 0.45);
    if (fliegt) w = x < 0 ? 0.9 : -0.9;
    ctx.save();
    ctx.translate(x, -26);
    ctx.rotate(w);
    rr(ctx, -2.5, 0, 5, 24, 2.5);
    fuell(ctx, x === -10 || x === 19 ? dunkel : fell, 1.5);
    rr(ctx, -3, 22, 6, 4, 1.5);
    fuell(ctx, '#3b2a20', 1.2);
    ctx.restore();
  }
  // Schwanz
  ell(ctx, -27, -40, 4, 6, -0.6);
  fuell(ctx, hell, 1.4);
  // Körper
  ell(ctx, 0, -34, 26, 13);
  ctx.fillStyle = vgrad(ctx, -47, -21, [
    [0, fell],
    [1, dunkel],
  ]);
  ctx.fill();
  strich(ctx, 1.8);
  ell(ctx, 2, -27, 16, 5);
  ctx.fillStyle = hell;
  ctx.fill();
  // Hals
  poly(ctx, [12, -42, 22, -64, 31, -60, 24, -34]);
  fuell(ctx, fell, 1.8);
  // Geschirr mit Glöckchen
  ell(ctx, 22, -46, 6, 9, 0.4);
  ctx.strokeStyle = '#c62828';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  kreis(ctx, 26, -40, 3.5);
  fuell(ctx, '#f2c14e', 1.3);
  // Kopf
  ell(ctx, 31, -64, 10, 7.5, 0.2);
  fuell(ctx, fell, 1.8);
  ell(ctx, 40, -61, 6, 5, 0.2);
  fuell(ctx, hell, 1.5);
  kreis(ctx, 45, -62, 2.6);
  fuell(ctx, '#3b2a20', 1.1);
  // Ohr
  ell(ctx, 24, -70, 6, 2.6, -0.6);
  fuell(ctx, fell, 1.4);
  // Auge
  const gross = pose === 'schreck';
  ell(ctx, 33, -67, gross ? 3 : 2.3, gross ? 3.4 : 2.6);
  fuell(ctx, '#fff', 1);
  kreis(ctx, 34, -67, gross ? 1 : 1.3);
  ctx.fillStyle = UMRISS;
  ctx.fill();
  // Geweih
  ctx.beginPath();
  ctx.moveTo(27, -70);
  ctx.quadraticCurveTo(22, -84, 14, -90);
  ctx.moveTo(22, -82);
  ctx.lineTo(28, -92);
  ctx.moveTo(18, -87);
  ctx.lineTo(12, -84);
  ctx.moveTo(31, -71);
  ctx.quadraticCurveTo(34, -86, 30, -96);
  ctx.moveTo(33, -84);
  ctx.lineTo(40, -90);
  ctx.strokeStyle = UMRISS;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = '#c9a77a';
  ctx.lineWidth = 2.8;
  ctx.stroke();
  ctx.restore();
}

function zeichneWeihnachtsmann(ctx, f) {
  const t = f.t || 0;
  const pose = f.pose || 'gehen';
  const lauf = pose === 'gehen' ? Math.sin(t * 7) : 0;
  const sitzt = pose === 'sitzen' || pose === 'schlitten';
  ctx.save();
  ctx.translate(0, -(pose === 'gehen' ? Math.abs(lauf) * 2 : 0));
  if (!sitzt) {
    bein(ctx, -7, -20, lauf * 0.45, 15, '#b71c1c', '#1d1d1d');
    bein(ctx, 7, -20, -lauf * 0.45, 15, '#b71c1c', '#1d1d1d');
  } else if (pose === 'sitzen') {
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * 7, -12);
      ctx.rotate(-1.3);
      rr(ctx, -4, 0, 8, 16, 4);
      fuell(ctx, '#b71c1c', 1.6);
      ell(ctx, 3, 18, 7, 4.5);
      fuell(ctx, '#1d1d1d', 1.6);
      ctx.restore();
    }
  }
  const yK = sitzt && pose === 'sitzen' ? 12 : 0;
  ctx.translate(0, yK);
  // Sack
  if (pose === 'gehen') {
    ctx.beginPath();
    ctx.moveTo(-14, -60);
    ctx.quadraticCurveTo(-42, -66, -40, -40);
    ctx.quadraticCurveTo(-36, -22, -16, -30);
    ctx.closePath();
    fuell(ctx, '#8d6942', 1.8);
    ctx.beginPath();
    ctx.moveTo(-28, -60);
    ctx.lineTo(-22, -52);
    strich(ctx, 1.4);
  }
  // Körper
  ctx.beginPath();
  ctx.moveTo(-12, -60);
  ctx.quadraticCurveTo(-24, -40, -18, -18);
  ctx.quadraticCurveTo(0, -12, 18, -18);
  ctx.quadraticCurveTo(26, -40, 12, -60);
  ctx.closePath();
  ctx.fillStyle = vgrad(ctx, -60, -16, [
    [0, '#e53935'],
    [1, '#b71c1c'],
  ]);
  ctx.fill();
  strich(ctx, 2);
  rr(ctx, -19, -22, 38, 7, 3.5);
  fuell(ctx, '#ffffff', 1.5);
  rr(ctx, -2, -58, 6, 38, 3);
  fuell(ctx, '#ffffff', 1.4);
  rr(ctx, -20, -36, 40, 6, 2);
  fuell(ctx, '#1d1d1d', 1.3);
  rr(ctx, -4, -37, 9, 8, 1.5);
  fuell(ctx, '#f2c14e', 1.3);
  // Arme
  const armW =
    pose === 'sitzen'
      ? [-2.4 + Math.sin(t * 6) * 0.3, 2.4]
      : pose === 'schlitten'
        ? [-1.2, -0.9]
        : [0.4 + lauf * 0.4, -0.5 - lauf * 0.4];
  arm(ctx, -14, -54, armW[1], 16, '#c62828', '#fafafa', 5);
  arm(ctx, 14, -54, armW[0], 16, '#e53935', '#fafafa', 5);
  // Kopf
  kreis(ctx, 2, -70, 11);
  fuell(ctx, HAUT, 1.8);
  // Bart
  ctx.beginPath();
  ctx.moveTo(-9, -70);
  ctx.quadraticCurveTo(-14, -52, 0, -46);
  ctx.quadraticCurveTo(14, -48, 14, -66);
  ctx.quadraticCurveTo(10, -62, 3, -64);
  ctx.quadraticCurveTo(-4, -62, -9, -70);
  fuell(ctx, '#ffffff', 1.6);
  ell(ctx, 1, -64, 6, 2.6);
  fuell(ctx, '#f5f5f5', 1.3);
  kreis(ctx, 6, -67, 3);
  fuell(ctx, '#ef8a7a', 1.3);
  ctx.fillStyle = 'rgba(240,110,110,0.45)';
  kreis(ctx, -4, -68, 2.6);
  ctx.fill();
  augen(ctx, 4, -72, pose === 'sitzen' ? 'zu' : 'normal', 8, 2.2);
  ctx.beginPath();
  ctx.moveTo(-2, -76);
  ctx.lineTo(3, -77);
  ctx.moveTo(6, -77);
  ctx.lineTo(11, -76);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Mütze
  ctx.beginPath();
  ctx.moveTo(-10, -78);
  ctx.quadraticCurveTo(-6, -96, 10, -94);
  ctx.quadraticCurveTo(20, -90, 22, -80);
  ctx.quadraticCurveTo(14, -82, 14, -78);
  ctx.closePath();
  fuell(ctx, '#d32f2f', 1.8);
  kreis(ctx, 22, -78, 4);
  fuell(ctx, '#ffffff', 1.4);
  rr(ctx, -12, -81, 27, 7, 3.5);
  fuell(ctx, '#ffffff', 1.5);
  if (pose === 'sitzen')
    for (let i = 0; i < 3; i++) {
      const a = t * 4 + (i * Math.PI * 2) / 3;
      funkelstern(ctx, 2 + Math.cos(a) * 16, -96 + Math.sin(a) * 4, 4, '#ffe066');
    }
  ctx.restore();
}

// Fliegender Schlitten (ohne Rentiere; die laufen als eigene Figuren vorneweg)
function zeichneSchlitten(ctx, f) {
  zeichneWeihnachtsmann(ctx, { t: f.t, pose: 'schlitten' });
  ctx.beginPath();
  ctx.moveTo(-40, -2);
  ctx.lineTo(34, -2);
  ctx.quadraticCurveTo(52, -2, 50, -18);
  ctx.strokeStyle = UMRISS;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = '#e0b84a';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-38, -8);
  ctx.lineTo(30, -8);
  ctx.quadraticCurveTo(40, -18, 38, -34);
  ctx.lineTo(-24, -34);
  ctx.quadraticCurveTo(-44, -36, -42, -56);
  ctx.quadraticCurveTo(-34, -40, -38, -8);
  ctx.closePath();
  fuell(ctx, '#c62828', 2);
  ctx.beginPath();
  ctx.moveTo(-30, -20);
  ctx.lineTo(26, -20);
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  geschenkBox(ctx, -30, -34, 18, 18, '#2e7d32', '#ffd54f');
  // Zügel
  ctx.beginPath();
  ctx.moveTo(36, -30);
  ctx.quadraticCurveTo(60, -24, 84, -38);
  ctx.strokeStyle = '#6d4527';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

const GESCHENK_FARBEN = [
  ['#c62828', '#ffd54f'],
  ['#1565c0', '#ffffff'],
  ['#2e7d32', '#ffd54f'],
  ['#6a1b9a', '#f8bbd0'],
  ['#ef6c00', '#ffffff'],
];

function fallschirm(ctx, t, farbe, breite = 26, hoehe = 52) {
  const w = Math.sin(t * 2) * 0.08;
  ctx.save();
  ctx.rotate(w);
  ctx.beginPath();
  ctx.moveTo(-breite * 0.5, -18);
  ctx.lineTo(-breite, -hoehe);
  ctx.moveTo(breite * 0.5, -18);
  ctx.lineTo(breite, -hoehe);
  ctx.moveTo(0, -18);
  ctx.lineTo(0, -hoehe);
  ctx.strokeStyle = '#5a4a3a';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-breite - 2, -hoehe);
  ctx.quadraticCurveTo(-breite, -hoehe - 34, 0, -hoehe - 34);
  ctx.quadraticCurveTo(breite, -hoehe - 34, breite + 2, -hoehe);
  for (let i = 4; i >= 0; i--) {
    const x = -breite - 2 + ((breite * 2 + 4) * i) / 4;
    ctx.quadraticCurveTo(x + (breite * 2 + 4) / 8, -hoehe + 6, x, -hoehe);
  }
  ctx.closePath();
  ctx.fillStyle = farbe;
  ctx.fill();
  strich(ctx, 1.6);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = -2; i <= 2; i += 2) {
    ctx.beginPath();
    ctx.moveTo(i * breite * 0.25, -hoehe - 40);
    ctx.lineTo(i * breite * 0.25 + breite * 0.25, -hoehe - 40);
    ctx.lineTo(i * breite * 0.4 + breite * 0.4, -hoehe + 4);
    ctx.lineTo(i * breite * 0.4, -hoehe + 4);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}

function zeichneGeschenk(ctx, f) {
  const [farbe, band] = GESCHENK_FARBEN[(f.variante || 0) % GESCHENK_FARBEN.length];
  if (f.pose === 'fliegen') fallschirm(ctx, f.t || 0, '#e53935');
  ctx.save();
  if (f.pose !== 'fliegen') ctx.translate(0, -Math.abs(Math.sin((f.t || 0) * 3)) * 2);
  geschenkBox(ctx, 0, 0, 26, 22, farbe, band);
  ctx.restore();
}

function zeichneZeit(ctx, f) {
  const t = f.t || 0;
  if (f.pose === 'fliegen') fallschirm(ctx, t, '#1e88e5', 20, 44);
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = rgrad(ctx, 0, -14, 2, 30, [
    [0, 'rgba(255,230,140,0.6)'],
    [1, 'rgba(255,200,60,0)'],
  ]);
  ctx.fillRect(-30, -44, 60, 60);
  ctx.globalCompositeOperation = 'source-over';
  rr(ctx, -4, -30, 8, 5, 1.5);
  fuell(ctx, '#b8860b', 1.3);
  kreis(ctx, 0, -14, 13);
  fuell(
    ctx,
    rgrad(ctx, -4, -18, 1, 14, [
      [0, '#fff3b0'],
      [1, '#e0a800'],
    ]),
    1.8,
  );
  kreis(ctx, 0, -14, 8);
  fuell(ctx, '#fffdf2', 1.3);
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(Math.cos(t * 3) * 6, -14 + Math.sin(t * 3) * 6);
  ctx.moveTo(0, -14);
  ctx.lineTo(0, -19);
  strich(ctx, 1.4);
  funkelstern(ctx, 9 + Math.sin(t * 5) * 2, -26, 3.5);
}

// Zeichnet eine Figur am Fußpunkt (0, 0) in Blickrichtung rechts
function zeichneFigur(ctx, typ, f) {
  if (spriteFigur(ctx, typ, f)) return;
  switch (typ) {
    case 'wichtel':
    case 'flink':
    case 'flieger':
    case 'gold':
      return zeichneWichtel(ctx, f, typ);
    case 'muffel':
      return zeichneMuffel(ctx, f);
    case 'schneemann':
      return zeichneSchneemann(ctx, f);
    case 'rentier':
      return zeichneRentier(ctx, f);
    case 'weihnachtsmann':
      return f.pose === 'schlitten' ? zeichneSchlitten(ctx, f) : zeichneWeihnachtsmann(ctx, f);
    case 'geschenk':
      return zeichneGeschenk(ctx, f);
    case 'zeit':
      return zeichneZeit(ctx, f);
  }
}

// Getroffen und im Schnee gelandet: Schneehaufen mit zappelnden Stiefeln
function zeichneImSchnee(ctx, typ, t) {
  const F = WICHTEL_FARBEN[typ] || WICHTEL_FARBEN.wichtel;
  const zappeln = Math.sin(t * 16) * 0.35 * Math.max(0, 1 - t / 1.4);
  if (F && (typ in WICHTEL_FARBEN || typ === 'muffel')) {
    const hose = typ === 'muffel' ? '#4f6a1f' : F.hose;
    const stiefel = typ === 'muffel' ? '#4f6a1f' : typ === 'gold' ? '#b8860b' : '#4a2c1e';
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * 4, -12);
      ctx.rotate(Math.PI + s * 0.25 + zappeln * s);
      rr(ctx, -3, 0, 6, 13, 3);
      fuell(ctx, hose, 1.5);
      ell(ctx, 3, 13, 6, 3.6);
      fuell(ctx, stiefel, 1.5);
      ctx.restore();
    }
  }
  schneeHuegel(ctx, 0, 1, 46, 18, 3);
  if (typ in WICHTEL_FARBEN && typ !== 'flieger') {
    ctx.save();
    ctx.translate(20, -4);
    ctx.rotate(0.9);
    zipfelmuetze(ctx, 0, 0, 16, 20, 0.5, F.hut, F.hutDunkel);
    ctx.restore();
  }
}

// Kleines Bild einer Figur (für Anleitung und Erfolge)
const figurenBildCache = {};
function figurenBild(typ, groesse = 64, saison = 'winter') {
  spritesLaden(saison);
  const k = typ + groesse + saison + ':' + spriteStand();
  if (figurenBildCache[k]) return figurenBildCache[k];
  const c = document.createElement('canvas');
  c.width = c.height = groesse * 2;
  const ctx = c.getContext && c.getContext('2d');
  if (!ctx) return '';
  const hoehe =
    { rentier: 100, weihnachtsmann: 100, schneemann: 82, muffel: 90, geschenk: 36, zeit: 42 }[typ] || 76;
  const s = (groesse * 2 * 0.86) / Math.max(hoehe, typ === 'rentier' ? 80 : 50);
  ctx.translate(groesse * (typ === 'rentier' ? 0.85 : 1), groesse * 2 - 6);
  ctx.scale(s, s);
  zeichneFigur(ctx, typ, {
    t: 0.4,
    pose: typ === 'geschenk' || typ === 'zeit' ? 'stehen' : typ === 'muffel' ? 'frech' : 'stehen',
    saison,
  });
  const url = c.toDataURL ? c.toDataURL() : '';
  // Solange die Blender-Bilder noch laden, nicht merken (sonst bliebe die Vektorgrafik hängen)
  if (typeof SPRITE_DATEN === 'undefined' || saisonBilderBereit(saison)) figurenBildCache[k] = url;
  return url;
}

/* ------------------------------------------------------------------ Blender-Figuren
 * Figuren und viele Requisiten gibt es als in Blender gerenderte Bilder (blender/README.md).
 * SPRITE_DATEN kommt aus sprites/figuren.js; die Atlanten sind nach Jahreszeiten gruppiert und werden erst
 * geladen, wenn eine Szene dieser Jahreszeit gebraucht wird. Fehlen die Bilder noch, zeichnet das Spiel die
 * Vektorfiguren oben. Im Winter lässt sich die 3D-Grafik in den Einstellungen abschalten; die Figuren der
 * anderen Jahreszeiten gibt es nur als 3D-Grafik.
 */
const sprites = { bilder: [], anzahl: {}, gruppen: {}, stand: 0 };

// Wie schnell die Bilder einer Bewegung wechseln (wie die Vektoranimation: ein Zyklus = 2π / Takt Sekunden)
const SPRITE_TAKT = {
  _: { gehen: 11, rennen: 18, winken: 12, fallen: 20, fliegen: 8, frech: 6, werfen: 10, schlitten: 6 },
  rentier: { gehen: 10, rennen: 16, fliegen: 8 },
  weihnachtsmann: { gehen: 7 },
  schneemann: { gehen: 4 },
};

// Fehlt eine Pose, wird die nächstähnliche genommen
const POSE_ERSATZ = {
  blinzeln: 'stehen',
  rennen: 'gehen',
  gehen: 'stehen',
  winken: 'stehen',
  schreck: 'stehen',
  fallen: 'schreck',
  frech: 'stehen',
  werfen: 'frech',
  sitzen: 'schreck',
  fliegen: 'stehen',
};

if (typeof SPRITE_DATEN !== 'undefined')
  for (const name of Object.keys(SPRITE_DATEN.bilder)) {
    const k = name.slice(0, name.lastIndexOf('_'));
    sprites.anzahl[k] = (sprites.anzahl[k] || 0) + 1;
  }

// Atlasgruppen einer Jahreszeit: ihre Figuren und (außer im Winter) die schneefreien Requisiten
const spriteGruppen = (saison) => (saison === 'winter' ? ['winter'] : [saison, 'jahr']);
const saisonBilderBereit = (saison) => spriteGruppen(saison).every((g) => sprites.gruppen[g] === 'bereit');

// Lädt die Atlanten einer Jahreszeit, falls noch nicht geschehen
function spritesLaden(saison = 'winter') {
  for (const g of spriteGruppen(saison)) gruppeLaden(g);
}

function gruppeLaden(gruppe) {
  if (typeof SPRITE_DATEN === 'undefined' || typeof Image === 'undefined' || sprites.gruppen[gruppe]) return;
  sprites.gruppen[gruppe] = 'laedt';
  let offen = 0;
  SPRITE_DATEN.atlanten.forEach((a, i) => {
    if (a.gruppe !== gruppe) return;
    offen++;
    const img = new Image();
    img.onload = () => {
      img.bereit = true;
      if (--offen === 0) {
        sprites.gruppen[gruppe] = 'bereit';
        sprites.stand++;
        if (typeof menueBilderNeu === 'function') menueBilderNeu();
      }
    };
    img.src = a.datei;
    sprites.bilder[i] = img;
  });
  if (!offen) sprites.gruppen[gruppe] = 'bereit';
}

const winter3d = () =>
  !(typeof daten !== 'undefined' && daten.einstellungen && daten.einstellungen.figuren3d === false);

// Ändert sich, sobald neue Bilder geladen sind oder die Einstellung wechselt (für Zwischenbilder und Caches)
const spriteStand = () => sprites.stand * 2 + (winter3d() ? 1 : 0);

// Darf dieses Einzelbild gezeichnet werden? (geladen und nicht abgeschaltet)
function spriteNutzbar(d) {
  const img = d && sprites.bilder[d[0]];
  if (!img || !img.bereit) return false;
  return SPRITE_DATEN.atlanten[d[0]].gruppe !== 'winter' || winter3d();
}

// Name des Bildes einer Figur in einer Jahreszeit (ohne Pose)
function spriteFigurName(typ, f) {
  const saison = f.saison || 'winter';
  const info = figurInfo(typ, saison);
  if (saison !== 'winter' && info.sprite) return info.sprite;
  if (typ === 'geschenk') return 'geschenk' + ((f.variante || 0) % GESCHENK_FARBEN.length);
  if (typ === 'weihnachtsmann' && f.pose === 'schlitten') return 'schlitten';
  return typ;
}

// Sucht das passende Einzelbild für Figur, Pose und Zeitpunkt
function spriteBild(typ, f, genau = false) {
  const figur = spriteFigurName(typ, f);
  let pose = typ === 'geschenk' || typ === 'zeit' ? 'stehen' : f.pose || 'stehen';
  if (pose === 'stehen' && f.blinzeln && sprites.anzahl[figur + '_blinzeln']) pose = 'blinzeln';
  let n = sprites.anzahl[figur + '_' + pose];
  for (let k = 0; !n && !genau && k < 4 && POSE_ERSATZ[pose]; k++) {
    pose = POSE_ERSATZ[pose];
    n = sprites.anzahl[figur + '_' + pose];
  }
  if (!n && !genau && pose !== 'stehen') {
    pose = 'stehen'; // unbekannte Pose
    n = sprites.anzahl[figur + '_stehen'];
  }
  if (!n) return null;
  let i = 0;
  if (n > 1) {
    const takt = (SPRITE_TAKT[typ] && SPRITE_TAKT[typ][pose]) || SPRITE_TAKT._[pose] || 8;
    i = Math.floor((((f.t || 0) * takt) / (Math.PI * 2)) * n) % n;
    if (i < 0) i += n;
  }
  return SPRITE_DATEN.bilder[figur + '_' + pose + '_' + i] || null;
}

function spriteMalen(ctx, d) {
  const px = SPRITE_DATEN.px;
  ctx.drawImage(sprites.bilder[d[0]], d[1], d[2], d[3], d[4], -d[5] / px, -d[6] / px, d[3] / px, d[4] / px);
}

function spriteFigur(ctx, typ, f) {
  if (typeof SPRITE_DATEN === 'undefined') return false;
  const d = spriteBild(typ, f);
  if (!spriteNutzbar(d)) return false;
  const t = f.t || 0;
  const saison = f.saison || 'winter';
  if (f.pose === 'fliegen' && typ === 'geschenk') fallschirm(ctx, t, '#e53935');
  if (f.pose === 'fliegen' && typ === 'zeit') fallschirm(ctx, t, '#1e88e5', 20, 44);
  ctx.save();
  if (typ === 'geschenk' && f.pose !== 'fliegen') ctx.translate(0, -Math.abs(Math.sin(t * 3)) * 2);
  if (typ === 'schneemann' && f.pose === 'gehen') ctx.translate(0, -Math.abs(Math.sin(t * 4)) * 5);
  if (typ === 'zeit') {
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = rgrad(ctx, 0, -16, 2, 32, [
      [0, 'rgba(255,230,140,0.6)'],
      [1, 'rgba(255,200,60,0)'],
    ]);
    ctx.fillRect(-32, -48, 64, 64);
    ctx.globalCompositeOperation = 'source-over';
  }
  spriteMalen(ctx, d);
  ctx.restore();
  if (typ === 'gold') goldGlanz(ctx, t);
  if (typ === 'zeit') funkelstern(ctx, 10 + Math.sin(t * 5) * 2, -30, 3.5);
  if (typ === 'weihnachtsmann' && f.pose === 'sitzen')
    for (let i = 0; i < 3; i++) {
      const a = t * 4 + (i * Math.PI * 2) / 3;
      funkelstern(ctx, 4 + Math.cos(a) * 16, saison === 'winter' ? -82 : -70 + Math.sin(a) * 4, 4, '#ffe066');
    }
  return true;
}

// Getroffen und gelandet (außerhalb des Winters): liegende Figur, halb in Laub, Sand oder Gras
function zeichneLiegend(ctx, typ, t, saison) {
  if (typeof SPRITE_DATEN === 'undefined') return false;
  const d = spriteBild(typ, { pose: 'liegen', saison }, true);
  if (!spriteNutzbar(d)) return false;
  ctx.save();
  ctx.rotate(Math.sin(t * 16) * 0.05 * Math.max(0, 1 - t / 1.4));
  spriteMalen(ctx, d);
  ctx.restore();
  const farben = {
    ostern: ['#7cc457', '#5aa63c'],
    fruehling: ['#7cc457', '#5aa63c'],
    sommer: ['#f3dca4', '#dcbf7c'],
    herbst: ['#e0782a', '#c94a2a'],
  }[saison];
  if (saison === 'sommer') schneeHuegel(ctx, 6, 1, 40, 12, 3, farben);
  else
    for (let i = 0; i < 9; i++) {
      const x = -20 + i * 5.5;
      ctx.save();
      ctx.translate(x, 2);
      ctx.rotate((i % 3) - 1 + 0.3);
      ell(ctx, 0, -3, saison === 'herbst' ? 7 : 3, saison === 'herbst' ? 3.5 : 8);
      ctx.fillStyle = farben[i % 2];
      ctx.fill();
      ctx.restore();
    }
  return true;
}

spritesLaden('winter');
