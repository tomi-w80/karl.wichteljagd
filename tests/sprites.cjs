// Prüft die in Blender gerenderten Sprites: Daten vollständig, Bilder vorhanden, Offline-Vorrat, Rückfall auf Vektorgrafik.
const fs = require('fs'),
  vm = require('vm'),
  assert = require('assert'),
  path = require('path');
const dist = path.resolve(__dirname, '../dist');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(
  fs.readFileSync(path.join(dist, 'sprites/figuren.js'), 'utf8') + ';this.D = SPRITE_DATEN;',
  ctx,
);
const D = ctx.D;
assert.strictEqual(D.px, 3, 'px');

// WebP-Größe aus dem Dateikopf lesen (VP8X, VP8L oder VP8)
function webpGroesse(datei) {
  const b = fs.readFileSync(datei);
  assert(
    b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP',
    datei + ' ist kein WebP',
  );
  const art = b.toString('ascii', 12, 16);
  if (art === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (art === 'VP8L') {
    const n = b.readUInt32LE(21);
    return [1 + (n & 0x3fff), 1 + ((n >> 14) & 0x3fff)];
  }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}
const groessen = D.atlanten.map((a) => webpGroesse(path.join(dist, a)));

const sw = fs.readFileSync(path.join(dist, 'sw.js'), 'utf8');
for (const a of D.atlanten.concat(['sprites/figuren.js']))
  assert(sw.includes("'" + a + "'"), 'sw.js APP_FILES fehlt: ' + a);
for (const f of fs.readdirSync(path.join(dist, 'sprites')))
  assert(sw.includes("'sprites/" + f + "'"), 'sw.js APP_FILES fehlt: sprites/' + f);
const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
assert(
  html.indexOf('sprites/figuren.js') < html.indexOf('js/05-figuren-grafik.js'),
  'figuren.js vor 05 laden',
);

for (const [name, [a, x, y, w, h, fx, fy]] of Object.entries(D.bilder)) {
  assert(groessen[a], name + ': Atlas fehlt');
  assert(
    x >= 0 && y >= 0 && x + w <= groessen[a][0] && y + h <= groessen[a][1],
    name + ': außerhalb des Atlas',
  );
  assert(fx > -20 && fx < w + 20 && fy > h * 0.5 && fy < h + 60, name + ': Fußpunkt unplausibel');
}

// Jede Figur und Pose, die das Spiel verwendet, muss ein Bild haben
const POSEN = {
  wichtel: ['stehen', 'blinzeln', 'gehen', 'rennen', 'winken', 'schreck', 'fallen'],
  flink: ['stehen', 'blinzeln', 'gehen', 'rennen', 'winken', 'schreck', 'fallen'],
  gold: ['stehen', 'blinzeln', 'gehen', 'rennen', 'winken', 'schreck', 'fallen'],
  flieger: ['stehen', 'fliegen', 'fallen', 'winken', 'schreck'],
  muffel: ['stehen', 'blinzeln', 'gehen', 'rennen', 'frech', 'werfen', 'schreck', 'fallen'],
  schneemann: ['stehen', 'gehen'],
  rentier: ['stehen', 'gehen', 'rennen', 'fliegen', 'schreck'],
  weihnachtsmann: ['stehen', 'gehen', 'schreck', 'sitzen'],
  schlitten: ['schlitten'],
  zeit: ['stehen'],
  geschenk0: ['stehen'],
  geschenk4: ['stehen'],
};
for (const [figur, posen] of Object.entries(POSEN))
  for (const p of posen) assert(D.bilder[figur + '_' + p + '_0'], 'Bild fehlt: ' + figur + '_' + p);
const REQUISITEN = [
  'tanne4',
  'tanne5',
  'busch',
  'buschbeeren',
  'fass',
  'bank',
  'kisten',
  'stein',
  'brunnen',
  'baumstamm',
  'stumpf',
  'schlittenrot',
  'schlittenblau',
];
for (const r of REQUISITEN) assert(D.bilder[r + '_stehen_0'], 'Requisit fehlt: ' + r);

// Bildwahl im Spielcode: mit geladenen Bildern zeichnet zeichneFigur ein Sprite, ohne sie die Vektorfigur
const { geraet } = require('./hilfen/geraet.cjs');
const g = geraet();
const ergebnis = g.run(
  `(() => {
    const gezeichnet = [];
    const c = { save(){}, restore(){}, translate(){}, scale(){}, rotate(){}, beginPath(){}, fillRect(){}, fill(){},
      stroke(){}, arc(){}, moveTo(){}, lineTo(){}, quadraticCurveTo(){}, bezierCurveTo(){}, closePath(){}, ellipse(){},
      rect(){}, clip(){}, strokeText(){}, fillText(){}, roundRect(){}, setLineDash(){},
      createRadialGradient(){ return { addColorStop(){} }; }, createLinearGradient(){ return { addColorStop(){} }; },
      drawImage(img, sx, sy, sw, sh) { gezeichnet.push([img.src, sx, sy, sw, sh]); } };
    zeichneFigur(c, 'wichtel', { t: 0.3, pose: 'gehen' });
    const vorher = gezeichnet.length;
    sprites.bereit = true;
    sprites.bilder = SPRITE_DATEN.atlanten.map((src) => ({ src }));
    zeichneFigur(c, 'wichtel', { t: 0.3, pose: 'gehen' });
    zeichneFigur(c, 'flieger', { t: 0.3, pose: 'gucken' }); // unbekannte Pose -> stehen
    zeichneFigur(c, 'weihnachtsmann', { t: 1, pose: 'schlitten' });
    zeichneFigur(c, 'geschenk', { t: 1, pose: 'fliegen', variante: 3 });
    const nachher = gezeichnet.length;
    daten.einstellungen.figuren3d = false;
    const aus = gezeichnet.length;
    zeichneFigur(c, 'wichtel', { t: 0.3, pose: 'gehen' });
    daten.einstellungen.figuren3d = true;
    const bild = spriteBild('wichtel', { t: 0.3, pose: 'gehen' });
    return { vorher, nachher, aus, nachAus: gezeichnet.length, bild };
  })()`,
);
assert.strictEqual(ergebnis.vorher, 0, 'ohne geladene Bilder wird nichts als Bild gezeichnet');
assert.strictEqual(ergebnis.nachher, 4, 'mit Bildern: vier Sprites');
assert.strictEqual(ergebnis.nachAus, ergebnis.aus, 'ausgeschaltet: wieder Vektorgrafik');
// t = 0.3, Takt 11, 8 Bilder: floor(0.3 * 11 / 2π * 8) = 4
assert.deepStrictEqual(JSON.stringify(ergebnis.bild), JSON.stringify(D.bilder.wichtel_gehen_4));

const kb = D.atlanten.reduce((s, a) => s + fs.statSync(path.join(dist, a)).size, 0) / 1024;
console.log(
  'PASS: Sprites – ' +
    Object.keys(D.bilder).length +
    ' Bilder in ' +
    D.atlanten.length +
    ' Atlanten (' +
    Math.round(kb) +
    ' KB), alle Posen vorhanden, Rückfall auf Vektorgrafik.',
);
