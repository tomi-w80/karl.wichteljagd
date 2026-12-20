// Automatischer Spieler: spielt alle Schauplätze, Schwierigkeiten und Spielmodi durch und prüft,
// dass dabei nichts abstürzt, Runden ordentlich enden und Ergebnisse, Bestenliste und Missionen stimmen.
const assert = require('assert');
const { geraet } = require('./hilfen/geraet.cjs');
const { spieleRunde } = require('./hilfen/zielen.cjs');

const g = geraet();
const { run } = g;

// Hauptmenü mit Demo-Wichteln läuft
g.laufe(4);
assert(run('spiel.zustand') === 'menue');
assert(run('spiel.figuren.length') > 0, 'Im Hauptmenü laufen Wichtel herum');
assert(
  g.ui().innerHTML.includes('Wichteljagd') || g.ui().innerHTML.includes('Wichtel'),
  'Hauptmenü sichtbar',
);
for (const bild of [
  'modi',
  'missionen',
  'bestenliste',
  'erfolge',
  'einstellungen',
  'anleitung',
  'impressum',
]) {
  run(`aktion('zeige', '${bild}')`);
  assert(g.ui().innerHTML.length > 200, 'Bildschirm ' + bild + ' hat Inhalt');
}
run("aktion('zeige', 'hauptmenue')");

// 1) Klassisch: jeder Schauplatz mit wechselnden Schwierigkeiten
const szenen = run('SCHAUPLAETZE.map((s) => s.id)');
const stufen = run('STUFEN.slice()');
let gesamt = 0;
szenen.forEach((sz, i) => {
  const stufe = stufen[i % stufen.length];
  run(`neueRunde({ modus: 'klassisch', szene: '${sz}', stufe: '${stufe}' })`);
  assert.equal(run('spiel.zustand'), 'countdown');
  assert.equal(run('spiel.szene.id'), sz);
  const dauer = spieleRunde(g);
  assert(dauer >= 90 && dauer < 200, `${sz}: Runde dauert ${dauer.toFixed(1)} s`);
  const r = run(
    '({ p: spiel.runde.punkte, t: spiel.runde.trefferGesamt, w: spiel.runde.wichtel, s: spiel.runde.schuesse, grund: spiel.runde.grund, minus: spiel.runde.minus })',
  );
  assert.equal(r.grund, 'zeit');
  assert(r.t >= 15, `${sz}/${stufe}: genug Treffer (${r.t})`);
  assert(r.p >= 150, `${sz}/${stufe}: Punkte ${r.p}`);
  assert(!r.minus, 'Der automatische Spieler trifft keine Rentiere');
  assert(g.ui().innerHTML.includes('Zeit ist um'), 'Ergebnis wird gezeigt');
  gesamt += r.p;
  console.log(
    `  ${sz.padEnd(10)} ${stufe.padEnd(7)} ${String(r.p).padStart(5)} Punkte, ${r.t} Treffer, ${r.s} Würfe`,
  );
});

// 2) Bestenliste: das Ergebnis lässt sich eintragen
const letzte = run('spiel.runde.punkte');
const platz = run('bestenlistenPlatz(spiel.runde.modus, spiel.runde.stufe, spiel.runde.punkte)');
assert(platz >= 1, 'Erste Runde landet in der Bestenliste');
run("document.getElementById('name').value = 'Testerin'");
run("aktion('eintragen')");
const liste = run('bestenliste(spiel.runde.modus, spiel.runde.stufe)');
assert(
  liste.some((e) => e.punkte === letzte),
  'Eintrag steht in der Bestenliste',
);

// 3) Statistik und Erfolge wurden fortgeschrieben
const st = run('daten.statistik');
assert.equal(st.runden, szenen.length);
assert(st.wichtel > 0 && st.bestePunkte > 0);
assert(st.ohneMinus >= 1);
assert(run('!!daten.erfolge.weihnachtsretter'), 'Weihnachtsretter nach Runde ohne Minuspunkte');
assert(
  run('Object.keys(daten.statistik.schauplaetze).length') === szenen.length,
  'Weltenbummler zählt alle Schauplätze',
);

// 4) Endlos: ohne Treffer läuft die Zeit ab, die Stufe steigt
run("neueRunde({ modus: 'endlos', szene: 'wald', stufe: 'normal' })");
spieleRunde(g, { nichtWerfen: true, max: 120 });
assert.equal(run('spiel.runde.grund'), 'zeit');
assert(run('spiel.runde.endlosStufe') >= 2, 'Endlos erreicht Stufe 2');
// mit Treffern verlängert sich die Zeit
run("neueRunde({ modus: 'endlos', szene: 'markt', stufe: 'leicht' })");
const endlosDauer = spieleRunde(g, { max: 400 });
assert(endlosDauer > 50, 'Treffer verlängern den Endlosmodus (' + endlosDauer.toFixed(0) + ' s)');

// 5) Training: kein Zeitlimit, Ende per Knopf
run("neueRunde({ modus: 'training', szene: 'nordpol', stufe: 'schwer' })");
spieleRunde(g, { max: 150, bis: () => false });
assert.equal(run('spiel.zustand'), 'laeuft', 'Training läuft auch nach 150 s weiter');
assert.equal(run('spiel.runde.rest'), Infinity);
assert(!run("spiel.figuren.some((f) => f.typ === 'zeit')"), 'Kein Zeitglöckchen im Training');
run("aktion('trainingEnde')");
g.laufe(2.5);
assert.equal(run('spiel.runde.grund'), 'training');

// 6) Duell: zwei Spieler nacheinander, gleicher Schauplatz, danach Sieger
run("starteDuell(['Anna', 'Ben'], 'burg', 'normal')");
spieleRunde(g);
assert(g.ui().innerHTML.includes('Anna'));
run("aktion('duellWeiter')");
assert.equal(run('spiel.runde.duellName'), 'Ben');
assert.equal(run('spiel.szene.id'), 'burg');
spieleRunde(g, { takt: 8 });
const duell = run('duell.punkte');
assert(duell[0] > 0 && duell[1] > 0, 'Beide Duellanten haben Punkte');
const ergebnis = g.ui().innerHTML;
assert(ergebnis.includes('Anna') && ergebnis.includes('Ben'));
assert(/gewinnt|Unentschieden/.test(ergebnis), 'Duell-Ergebnis nennt Sieger');

// 7) Mission 1 wird erfüllt und schaltet Mission 2 frei
run("aktion('mission', 'm01')");
assert.equal(run('spiel.runde.mission.id'), 'm01');
spieleRunde(g, { max: 90 });
assert.equal(run('spiel.runde.grund'), 'geschafft');
assert(run('daten.missionen.m01') >= 1, 'Sterne gespeichert');
assert(run('missionFreigeschaltet(1)'), 'Mission 2 freigeschaltet');
// Mission mit "ohne"-Ziel scheitert, sobald ein Rentier getroffen wird
const ohne = run("MISSIONEN.find((m) => m.ziele.some((z) => z.art === 'ohne' && z.typ === 'rentier')).id");
run(`neueRunde({ modus: 'missionen', mission: '${ohne}' })`);
g.laufe(3.5, 1 / 30, false);
run(
  "figurErscheinen(Math.random, spiel.runde, spiel.runde.stufeDef, { typ: 'rentier', verhalten: 'laufen' })",
);
run("figurGetroffen(spiel.figuren.find((f) => f.typ === 'rentier'), 0, 0)");
assert.equal(run('spiel.runde.grund'), 'verfehlt');

// 8) Pause und zurück ins Menü
run("neueRunde({ modus: 'klassisch', szene: 'werkstatt', stufe: 'meister' })");
g.laufe(4);
run('pausieren()');
assert.equal(run('spiel.zustand'), 'pause');
const restVorher = run('spiel.runde.rest');
g.laufe(2);
assert.equal(run('spiel.runde.rest'), restVorher, 'In der Pause steht die Zeit');
run('weiterspielen()');
g.laufe(1);
assert(run('spiel.runde.rest') < restVorher);
run("aktion('menue')");
assert.equal(run('spiel.zustand'), 'menue');
assert.equal(run('spiel.runde'), null);

// Spielstand ist gültiges JSON
JSON.parse(g.storage.get('wichteljagd-v1'));

console.log(
  `PASS: Automatischer Spieler – ${szenen.length} Schauplätze, alle Modi, ${gesamt} Punkte gesamt.`,
);
