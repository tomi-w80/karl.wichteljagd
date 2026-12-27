// Jahreszeiten: Ostern, Frühling, Sommer und Herbst mit eigenen Figuren, Schauplätzen, Wurfgeschossen,
// Missionen, Musik und Bildern – Rollen und Punkte wie im Winter.
const assert = require('assert');
const { geraet } = require('./hilfen/geraet.cjs');
const { spieleRunde } = require('./hilfen/zielen.cjs');

const g = geraet();
const run = (code) => {
  const r = g.run(code);
  return r === undefined ? r : JSON.parse(JSON.stringify(r)); // Werte aus dem Test-Gerät als einfache Daten
};

const saisons = run('SAISON_REIHENFOLGE.slice()');
assert.deepStrictEqual(saisons, ['winter', 'ostern', 'fruehling', 'sommer', 'herbst']);
const rollen = run('FIGUREN_REIHENFOLGE.filter((t) => t !== "zeit")');

// Welche Posen braucht eine Figur in welcher Rolle?
const POSEN = {
  wichtel: ['stehen', 'blinzeln', 'gehen', 'rennen', 'schreck', 'fallen', 'liegen'],
  flink: ['stehen', 'gehen', 'rennen', 'schreck', 'fallen', 'liegen'],
  gold: ['stehen', 'gehen', 'rennen', 'schreck', 'fallen', 'liegen'],
  flieger: ['stehen', 'gehen', 'fliegen', 'schreck', 'fallen', 'liegen'],
  muffel: ['stehen', 'gehen', 'rennen', 'frech', 'werfen', 'schreck', 'fallen', 'liegen'],
  schneemann: ['stehen', 'gehen', 'schreck'],
  rentier: ['stehen', 'gehen', 'rennen', 'schreck'],
  weihnachtsmann: ['stehen', 'gehen', 'schreck', 'sitzen'],
  geschenk: ['stehen'],
};

const sprites = new Set();
for (const s of saisons.slice(1)) {
  const info = run(`SAISONS.${s}`);
  assert(info.name && info.symbol && info.geschoss.name && info.missionen, s + ': Grunddaten');
  // Jede Rolle hat eine eigene Figur mit Name, Text, Bild und Trefferbox
  for (const typ of rollen) {
    const f = info.figuren[typ];
    assert(f && f.name && f.text && f.sprite, `${s}/${typ}: Figur vollständig`);
    assert(!sprites.has(f.sprite), `${f.sprite} kommt nur einmal vor`);
    sprites.add(f.sprite);
    assert(
      Array.isArray(f.box) && f.box.length === 3 && f.box[1] > 6 && f.box[2] > 18,
      `${f.sprite}: Trefferbox`,
    );
    const fi = run(`figurInfo('${typ}', '${s}')`);
    assert.strictEqual(fi.punkte, run(`FIGUREN.${typ}.punkte`), `${f.sprite} zählt wie ${typ}`);
    assert.strictEqual(fi.name, f.name);
    // Bilder: jede benötigte Pose vorhanden und in der Atlasgruppe der Jahreszeit
    for (const p of POSEN[typ]) {
      const d = run(`SPRITE_DATEN.bilder['${f.sprite}_${p}_0']`);
      assert(d, `Bild fehlt: ${f.sprite}_${p}`);
      assert.strictEqual(run(`SPRITE_DATEN.atlanten[${d[0]}].gruppe`), s, `${f.sprite}_${p} in Gruppe ${s}`);
    }
  }
  // Je zwei Schauplätze
  const orte = run(`schauplaetzeDer('${s}').map((o) => o.id)`);
  assert.strictEqual(orte.length, 2, s + ': zwei Schauplätze');
  // Missionen mit eigener Freischalt-Reihe
  const ms = run(`MISSIONEN.map((m, i) => [m.id, i, missionSaison(m)]).filter((m) => m[2] === '${s}')`);
  assert(ms.length >= 2, s + ': Missionen');
  assert(run(`missionFreigeschaltet(${ms[0][1]})`), s + ': erste Mission offen');
  assert(!run(`missionFreigeschaltet(${ms[1][1]})`), s + ': zweite Mission gesperrt');
  run(`daten.missionen['${ms[0][0]}'] = 1`);
  assert(run(`missionFreigeschaltet(${ms[1][1]})`), s + ': nach der ersten frei');
  // Musik
  assert(run(`!!STUECKE['spiel-${s}']`), s + ': Musik');
}
run('daten.missionen = {}');

// Zieltexte nennen die Figuren der Jahreszeit
assert(run("zielText({ art: 'typ', typ: 'rentier', n: 2 }, 'ostern')").includes('Lamm'));
assert(run("zielText({ art: 'ohne', typ: 'weihnachtsmann' }, 'sommer')").includes('Bademeister'));
assert(run("zielText({ art: 'geheimnis', typ: 'baum', n: 1 }, 'herbst')").includes('Kürbis'));

// Zufällige Szene einer Jahreszeit bleibt in der Jahreszeit
for (let i = 0; i < 20; i++) assert.strictEqual(run("saisonVon(zufallsSzene('zufall-sommer'))"), 'sommer');

// Szene laden: Jahreszeit, Stil ohne Schnee, Wetter, schneefreie Requisitenbilder
run("ladeSzene('laubwald')");
assert.strictEqual(run('aktuelleSaison()'), 'herbst');
assert.strictEqual(run('STIL.schnee'), false, 'Herbst ohne Schnee');
assert.strictEqual(run('spiel.wetter'), 'laub', 'im Herbst fällt Laub');
run("ladeSzene('dorf')");
assert.strictEqual(run('STIL.schnee'), true);
assert.strictEqual(run('spiel.wetter'), 'schnee');
const bilder = run(`(() => {
  const gemalt = [];
  const c = { save(){}, restore(){}, scale(){}, translate(){}, drawImage(img, sx, sy) { gemalt.push(img.datei); } };
  sprites.bilder = SPRITE_DATEN.atlanten.map((a) => ({ datei: a.gruppe, bereit: true }));
  stilSetzen('sommer');
  requisitBild(c, 'tanne4');
  requisitBild(c, 'strandkorb');
  zeichneFigur(c, 'wichtel', { t: 0.2, pose: 'gehen', saison: 'sommer' });
  stilSetzen('winter');
  requisitBild(c, 'tanne4');
  sprites.bilder = [];
  return { gemalt };
})()`);
assert.deepStrictEqual(bilder.gemalt, ['jahr', 'jahr', 'sommer', 'winter'], 'richtige Bildgruppen');

// Eine Runde in jedem Schauplatz der Jahreszeiten: Figuren der Jahreszeit erscheinen, Punkte wie gewohnt
for (const s of saisons.slice(1)) {
  const sz = run(`schauplaetzeDer('${s}')[0].id`);
  run(`neueRunde({ modus: 'klassisch', szene: '${sz}', stufe: 'normal' })`);
  assert.strictEqual(run('aktuelleSaison()'), s);
  assert.strictEqual(run('klang.wunschMusik'), 'spiel-' + s, s + ': Musik der Jahreszeit');
  spieleRunde(g);
  const r = run('({ p: spiel.runde.punkte, t: spiel.runde.trefferGesamt, minus: spiel.runde.minus })');
  assert(r.t >= 15 && r.p >= 150, `${sz}: Treffer ${r.t}, Punkte ${r.p}`);
  assert(!r.minus, `${sz}: keine Minuspunkte für den automatischen Spieler`);
  console.log(`  ${sz.padEnd(12)} ${String(r.p).padStart(5)} Punkte, ${r.t} Treffer`);
}
// Erfolg „Jahreszeitenreise“ nach Runden in allen fünf Jahreszeiten
run("neueRunde({ modus: 'klassisch', szene: 'dorf', stufe: 'leicht' })");
spieleRunde(g);
assert(run('!!daten.erfolge.jahreszeitenreise'), 'Erfolg Jahreszeitenreise');

console.log('PASS: Jahreszeiten – eigene Figuren, Bilder, Schauplätze, Missionen, Musik und Runden.');
