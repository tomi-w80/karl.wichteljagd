// Schauplätze (Pflichtenheft 2 und 9): alle 14 Orte (6 im Winter, je 2 in den anderen Jahreszeiten), Verstecke, versteckte Überraschungen,
// Requisiten innerhalb der Welt und Figuren, die sich verstecken und wieder auftauchen.
const assert = require('assert');
const { geraet } = require('./hilfen/geraet.cjs');

const g = geraet();
const { run } = g;

const namen = run('SCHAUPLAETZE.map((s) => s.name)');
for (const n of [
  'Verschneites Weihnachtsdorf',
  'Weihnachtsmarkt',
  'Werkstatt des Weihnachtsmanns',
  'Verschneiter Tannenwald',
  'Nordpol',
  'Weihnachtlich geschmückte Burg',
])
  assert(namen.includes(n), n);

const welt = run('WELT_BREITE');
const typenGesamt = new Set();
for (const id of run('SCHAUPLAETZE.map((s) => s.id)')) {
  const sz = run(`(() => { const s = baueSzene('${id}'); return {
    requisiten: s.requisiten.map((p) => ({ x: p.x, y: p.y, s: p.s, links: p.links, breite: p.breite })),
    geheimnisse: s.geheimnisse.map((x) => ({ typ: x.typ, x: x.x, y: x.y, r: x.r, id: x.id })),
    verstecke: s.verstecke.length, bahnen: s.bahnen.length, fenster: s.fenster.length,
    ebenen: ['himmel', 'fern', 'mitte', 'boden'].every((k) => typeof s.ebenen[k] === 'function'),
  }; })()`);
  assert(sz.ebenen, id + ': alle Bildebenen');
  assert(sz.requisiten.length >= 12, id + ': genug Requisiten');
  assert(sz.verstecke >= 6, id + ': genug Verstecke');
  assert(sz.bahnen >= 2, id + ': Laufbahnen');
  for (const p of sz.requisiten) {
    assert(p.x >= -40 && p.x <= welt + 40, `${id}: Requisit bei x=${p.x} liegt in der Welt`);
    assert(p.y > 300 && p.y < 560, `${id}: Requisit bei y=${p.y} steht auf dem Boden`);
  }
  const typen = new Set(sz.geheimnisse.map((x) => x.typ));
  for (const t of typen) typenGesamt.add(t);
  assert(typen.has('geschenk') && typen.has('bonus'), id + ': geheimes Geschenk und Bonus');
  assert(typen.size >= 4, id + ': mindestens vier Arten von Überraschungen');
  assert.equal(
    new Set(sz.geheimnisse.map((x) => x.id)).size,
    sz.geheimnisse.length,
    id + ': eindeutige Kennungen',
  );
  for (const x of sz.geheimnisse) {
    assert(x.x > 0 && x.x < welt && x.y > 40 && x.y < 540, `${id}: ${x.typ} im sichtbaren Bereich`);
    assert(x.r >= 8, `${id}: ${x.typ} ist groß genug zum Treffen`);
  }
  // Zeichnen und Vorschau laufen ohne Fehler
  run(`ladeSzene('${id}'); zeichnen(); szenenVorschau('${id}')`);
}
// Glocken, Weihnachtsbaum, Geschenke, Schornsteine und Bonuspunkte kommen vor (Pflichtenheft 9)
for (const t of ['glocke', 'baum', 'geschenk', 'schornstein', 'bonus'])
  assert(typenGesamt.has(t), 'Überraschung ' + t);

// Figuren verstecken sich hinter Requisiten und tauchen wieder auf
run("neueRunde({ modus: 'training', szene: 'dorf', stufe: 'meister' })");
g.laufe(3.5, 1 / 30, false);
const verhalten = new Set();
const typen = new Set();
let versteckt = 0;
for (let i = 0; i < 60 * 30; i++) {
  run('schritt(1 / 30)');
  if (i % 15 === 0) {
    for (const f of run(
      'spiel.figuren.map((f) => ({ v: f.verhalten, t: f.typ, versatz: f.versatz, phase: f.phase }))',
    )) {
      verhalten.add(f.v);
      typen.add(f.t);
      if (f.versatz > 20 || f.phase === 'versteckt' || f.phase === 'warten') versteckt++;
    }
  }
}
for (const v of ['laufen', 'gucken', 'fliegen']) assert(verhalten.has(v), 'Verhalten ' + v);
assert(versteckt > 10, 'Figuren verstecken sich');
assert(typen.size >= 7, 'Viele verschiedene Figuren erscheinen (' + [...typen].join(', ') + ')');
assert(run('spiel.figuren.length') <= 18, 'Figurenzahl bleibt begrenzt');

// Landschaft lässt sich nach links und rechts bewegen
run('spiel.kamera = 0; spiel.tasten.rechts = true');
g.laufe(1, 1 / 30, false);
const rechts = run('spiel.kamera');
assert(rechts > 300);
run('spiel.tasten.rechts = false; spiel.tasten.links = true');
g.laufe(5, 1 / 30, false);
assert.equal(run('spiel.kamera'), 0, 'Kamera stoppt am linken Rand');
run('spiel.tasten.links = false; spiel.tasten.rechts = true');
g.laufe(8, 1 / 30, false);
assert.equal(run('spiel.kamera'), welt - run('spiel.W'), 'Kamera stoppt am rechten Rand');

// Handy im Hochformat: logische Breite bleibt spielbar
const handy = geraet({ breite: 390, hoehe: 844, touch: true });
assert(handy.run('spiel.W') >= handy.run('MIN_BREITE'));
const quer = geraet({ breite: 844, hoehe: 390, touch: true });
assert(quer.run('spiel.touch'), 'Touch erkannt');
quer.run("neueRunde({ modus: 'klassisch', szene: 'nordpol', stufe: 'normal' })");
quer.laufe(10);

console.log(
  'PASS: Schauplätze – ' +
    run('SCHAUPLAETZE.length') +
    ' Orte, Verstecke, alle Überraschungen, Kamera, Handy-Größen.',
);
