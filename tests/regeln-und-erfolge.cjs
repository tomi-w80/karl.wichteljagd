// Spielregeln aus dem Pflichtenheft: Punktetabelle, Kombobonus, Schwierigkeitsgrade, Erfolge,
// Missionen sowie robuster Umgang mit Spielständen.
const assert = require('assert');
const { geraet } = require('./hilfen/geraet.cjs');

const g = geraet();
const { run } = g;

// 1) Punktetabelle (Pflichtenheft Abschnitt 3)
const tabelle = {
  wichtel: 10,
  flink: 25,
  flieger: 50,
  gold: 100,
  muffel: 30,
  schneemann: 5,
  rentier: -25,
  weihnachtsmann: -50,
  geschenk: 20,
};
for (const [typ, p] of Object.entries(tabelle)) assert.equal(run(`FIGUREN.${typ}.punkte`), p, typ);
assert.equal(run('RUNDENZEIT'), 90, 'Eine normale Runde dauert 90 Sekunden');
assert.deepEqual(run('STUFEN.slice()'), ['leicht', 'normal', 'schwer', 'meister']);
assert.equal(run('SCHWIERIGKEITEN.meister.name'), 'Meister der Wichteljagd');
// Höhere Stufe: schneller und häufiger versteckt
const stufen = run('STUFEN.map((s) => SCHWIERIGKEITEN[s])');
for (let i = 1; i < stufen.length; i++) {
  assert(stufen[i].tempo > stufen[i - 1].tempo, 'Tempo steigt');
  assert(stufen[i].verstecken > stufen[i - 1].verstecken, 'Verstecken steigt');
}
assert.deepEqual(run('MODI_REIHENFOLGE.slice()'), ['klassisch', 'endlos', 'missionen', 'duell', 'training']);
assert(run('ERSCHEINEN.gold < 3 && ERSCHEINEN.zeit < 3'), 'Gold und Zeitglöckchen sind selten');

// 2) Kombobonus: steigt alle drei Treffer um ×0,5 bis höchstens ×3
assert.deepEqual(
  [1, 2, 3, 4, 6, 7, 10, 13, 40].map((k) => run(`komboFaktor(${k})`)),
  [1, 1, 1, 1.5, 1.5, 2, 2.5, 3, 3],
);

// Hilfsfunktion: Figur erzeugen und direkt treffen
function treffe(typ) {
  run(
    `figurErscheinen(Math.random, spiel.runde, spiel.runde.stufeDef, { typ: '${typ}', verhalten: 'laufen' })`,
  );
  run(`figurGetroffen(spiel.figuren.filter((f) => f.typ === '${typ}' && !f.getroffen).pop(), 0, 0)`);
}

run("neueRunde({ modus: 'klassisch', szene: 'dorf', stufe: 'normal' })");
g.laufe(3.5, 1 / 30, false);
assert.equal(run('spiel.zustand'), 'laeuft');
treffe('wichtel');
treffe('wichtel');
treffe('wichtel');
assert.equal(run('spiel.runde.punkte'), 30);
treffe('flink'); // 4. Treffer: ×1,5
assert.equal(run('spiel.runde.punkte'), 30 + 38);
treffe('rentier'); // Minuspunkte, Kombo weg
assert.equal(run('spiel.runde.punkte'), 68 - 25);
assert.equal(run('spiel.runde.kombo'), 0);
assert.equal(run('spiel.runde.minus'), true);
treffe('weihnachtsmann');
assert.equal(run('spiel.runde.punkte'), 0, 'Punkte fallen nicht unter null');
// Fehlwurf setzt die Kombo zurück
treffe('wichtel');
treffe('wichtel');
run('schiessen(5, 5)');
assert.equal(run('spiel.runde.kombo'), 0);
// Zeitglöckchen schenkt Zeit
const rest = run('spiel.runde.rest');
treffe('zeit');
assert(Math.abs(run('spiel.runde.rest') - rest - 10) < 0.01);
// Schneebälle müssen nachgeladen werden
run('spiel.runde.munition = 1; spiel.runde.ladenT = 0');
run('schiessen(5, 5)');
assert.equal(run('spiel.runde.munition'), 0);
const wuerfe = run('spiel.runde.schuesse');
run('schiessen(5, 5)');
assert.equal(run('spiel.runde.schuesse'), wuerfe, 'Ohne Munition kein Wurf');
run('nachladen()');
g.laufe(1, 1 / 30, false);
assert.equal(run('spiel.runde.munition'), run('MUNITION'));

// 3) Zeitglöckchen bleiben begrenzt
run("neueRunde({ modus: 'klassisch', szene: 'markt', stufe: 'normal' })");
g.laufe(3.5, 1 / 30, false);
for (let i = 0; i < 400; i++)
  run(
    "waehleFigurTyp(Math.random, spiel.runde); spiel.figuren = spiel.figuren.filter((f) => f.typ !== 'zeit')",
  );
assert(run('spiel.runde.zeitGloeckchen') <= run('ZEIT_GLOECKCHEN_MAX'));
run("neueRunde({ modus: 'training', szene: 'markt', stufe: 'normal' })");
for (let i = 0; i < 300; i++) assert.notEqual(run('waehleFigurTyp(Math.random, spiel.runde)'), 'zeit');

// 4) Geheimnisse geben Bonuspunkte – jeweils nur beim ersten Fund
run("neueRunde({ modus: 'klassisch', szene: 'dorf', stufe: 'normal' })");
g.laufe(3.5, 1 / 30, false);
const geheim = (typ) => run(`spiel.szene.geheimnisse.find((g) => g.typ === '${typ}')`);
for (const [typ, punkte] of [
  ['glocke', 50],
  ['baum', 50],
  ['geschenk', 75],
  ['bonus', 100],
]) {
  assert(geheim(typ), 'Dorf hat Geheimnis ' + typ);
  const vorher = run('spiel.runde.punkte');
  run(
    `(() => { const g = spiel.szene.geheimnisse.find((g) => g.typ === '${typ}'); geheimnisAusloesen(g, g.x, g.y); })()`,
  );
  assert.equal(run('spiel.runde.punkte') - vorher, punkte, typ);
  run(
    `(() => { const g = spiel.szene.geheimnisse.find((g) => g.typ === '${typ}'); spiel.geheim[g.id].sperre = 0; geheimnisAusloesen(g, g.x, g.y); })()`,
  );
  assert.equal(run('spiel.runde.punkte') - vorher, punkte, typ + ' zählt nur einmal');
}
const figurenVorher = run('spiel.figuren.length');
run(
  "(() => { const g = spiel.szene.geheimnisse.find((g) => g.typ === 'schornstein'); geheimnisAusloesen(g, g.x, g.y); })()",
);
assert.equal(run('spiel.figuren.length'), figurenVorher + 1, 'Aus dem Schornstein kommt ein Wichtel');
assert(run('spiel.figuren.some((f) => f.kamin)'));

// 5) Erfolge aus dem Pflichtenheft
const ids = run('ERFOLGE.map((e) => e.id)');
for (const id of ['wichteljaeger', 'schneeballmeister', 'goldjaeger', 'weihnachtsretter', 'legende'])
  assert(ids.includes(id), id);
const ziel = (id) => run(`ERFOLGE.find((e) => e.id === '${id}').ziel`);
assert.equal(ziel('wichteljaeger'), 100);
assert.equal(ziel('schneeballmeister'), 1000);
assert.equal(ziel('goldjaeger'), 10);
assert.equal(ziel('legende'), 5000);
run('daten.statistik.wichtel = 99');
assert(!run('pruefeErfolge().some((e) => e.id === "wichteljaeger")'));
run('daten.statistik.wichtel = 100');
assert(run('pruefeErfolge().some((e) => e.id === "wichteljaeger")'));
assert.equal(run('pruefeErfolge().length'), 0, 'Erfolge werden nur einmal gemeldet');
run('daten.statistik.treffer.gold = 10; daten.statistik.bestePunkte = 5000');
const neu = run('pruefeErfolge().map((e) => e.id)');
assert(neu.includes('goldjaeger') && neu.includes('legende'));
// Weihnachtsretter: Runde mit Punkten, ohne Minus
run("neueRunde({ modus: 'klassisch', szene: 'wald', stufe: 'leicht' })");
g.laufe(3.5, 1 / 30, false);
for (let i = 0; i < 12; i++) treffe('wichtel');
run("rundeBeenden('zeit')");
assert(run('daten.statistik.ohneMinus') >= 1);
assert(run('!!daten.erfolge.weihnachtsretter'));
// mit Minuspunkten zählt die Runde nicht
const ohne = run('daten.statistik.ohneMinus');
run("neueRunde({ modus: 'klassisch', szene: 'wald', stufe: 'leicht' })");
g.laufe(3.5, 1 / 30, false);
for (let i = 0; i < 15; i++) treffe('flink');
treffe('rentier');
run("rundeBeenden('zeit')");
assert.equal(run('daten.statistik.ohneMinus'), ohne);

// 6) Missionen: gültige Daten, eine nach der anderen freigeschaltet, Sterne nach Restzeit
const missionen = run('MISSIONEN');
assert(missionen.length >= 10);
const szenen = run('SCHAUPLAETZE.map((s) => s.id)');
for (const m of missionen) {
  assert(szenen.includes(m.szene), m.id + ' Schauplatz');
  assert(run('STUFEN').includes(m.stufe), m.id + ' Stufe');
  assert(m.ziele.length >= 1 && m.dauer >= 30);
  for (const z of m.ziele) assert(run(`typeof zielText(${JSON.stringify(z)})`) === 'string');
}
assert(new Set(missionen.map((m) => m.szene)).size === szenen.length, 'Missionen nutzen alle Schauplätze');
run('daten.missionen = {}');
assert(run('missionFreigeschaltet(0)') && !run('missionFreigeschaltet(1)'));
run("neueRunde({ modus: 'missionen', mission: 'm01' })");
g.laufe(3.5, 1 / 30, false);
for (let i = 0; i < 10; i++) treffe('wichtel');
assert.equal(run('spiel.runde.grund'), 'geschafft');
assert.equal(run('daten.missionen.m01'), 3, 'Schnell erfüllt: drei Sterne');
assert(run('missionFreigeschaltet(1)'));

// 7) Bestenliste: sortiert, höchstens 10 Plätze, nur für Modi mit Bestenliste
run('daten.bestenliste = {}');
for (let i = 1; i <= 14; i++)
  run(`bestenlisteEintragen('klassisch', 'normal', { name: 'S${i}', punkte: ${i * 100}, szene: 'dorf' })`);
const liste = run("bestenliste('klassisch', 'normal')");
assert.equal(liste.length, 10);
assert.equal(liste[0].punkte, 1400);
assert(liste.every((e, i) => i === 0 || liste[i - 1].punkte >= e.punkte));
assert.equal(run("bestenlistenPlatz('klassisch', 'normal', 50)"), 0, 'Zu wenig für die Liste');
assert.equal(run("bestenlistenPlatz('klassisch', 'normal', 1350)"), 2);
assert.equal(run("bestenlistenPlatz('training', 'normal', 99999)"), 0, 'Training hat keine Bestenliste');

// 8) Spielstände: beschädigt, alt, Export und Import
const kaputt = geraet({ storage: new Map([['wichteljagd-v1', '{kaputt']]) });
assert.equal(kaputt.run('daten.statistik.runden'), 0, 'Beschädigter Spielstand: Neustart ohne Absturz');
const alt = geraet({
  storage: new Map([
    [
      'wichteljagd-v1',
      JSON.stringify({ statistik: { wichtel: 42, treffer: [] }, einstellungen: { musik: 0.2 } }),
    ],
  ]),
});
assert.equal(alt.run('daten.statistik.wichtel'), 42);
assert.equal(alt.run('daten.einstellungen.musik'), 0.2);
assert.equal(alt.run('daten.einstellungen.schnee'), 'normal', 'Fehlende Einstellungen ergänzt');
assert.equal(alt.run('Array.isArray(daten.statistik.treffer)'), false, 'Falscher Typ wird ersetzt');
const text = run('datenAlsText()');
const ziel2 = geraet();
assert.equal(ziel2.run(`datenImportieren(${JSON.stringify(text)})`), true);
assert.equal(ziel2.run('daten.statistik.wichtel'), run('daten.statistik.wichtel'));
assert.equal(
  ziel2.run(`datenImportieren(${JSON.stringify(JSON.stringify({ spiel: 'anderes', daten: {} }))})`),
  false,
);
assert.equal(ziel2.run('datenImportieren("kein json")'), false);
ziel2.run('daten.einstellungen.musik = 0.1; datenZuruecksetzen()');
assert.equal(ziel2.run('daten.statistik.wichtel'), 0);
assert.equal(ziel2.run('daten.einstellungen.musik'), 0.1, 'Zurücksetzen behält die Einstellungen');

console.log(
  'PASS: Regeln – Punktetabelle, Kombo, Nachladen, Geheimnisse, Erfolge, Missionen, Bestenliste, Spielstände.',
);
