'use strict';
/* Wichteljagd – Grunddaten.
 * Figuren, Schauplätze, Schwierigkeitsgrade, Spielmodi, Missionen und Erfolge als reine Daten,
 * dazu kleine Hilfsfunktionen. Diese Datei hat keine Abhängigkeiten. */

const SPIEL_VERSION = '1.0.0';
const SPEICHER_SCHLUESSEL = 'wichteljagd-v1';

// Logisches Koordinatensystem: Die Höhe ist fest, die sichtbare Breite hängt vom Bildschirm ab.
const H = 540;
const WELT_BREITE = 2400; // Breite eines Schauplatzes; die Landschaft scrollt nach links und rechts
const MIN_BREITE = 720;
const MAX_BREITE = 1300;

const MUNITION = 8; // Schneebälle pro Ladung
const NACHLADEZEIT = 0.55; // Sekunden
const RUNDENZEIT = 90; // Sekunden einer normalen Runde

// ---------------------------------------------------------------- Hilfsfunktionen

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const glatt = (t) => t * t * (3 - 2 * t);

// Reproduzierbarer Zufall (mulberry32). Das Duell nutzt denselben Startwert für beide Spieler.
function erzeugeZufall(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let zufall = erzeugeZufall(Date.now());
const zw = (a, b, r = zufall) => a + (b - a) * r();
const wahl = (liste, r = zufall) => liste[Math.floor(r() * liste.length)];
function gewichteteWahl(gewichte, r = zufall) {
  let summe = 0;
  for (const k in gewichte) summe += gewichte[k];
  let x = r() * summe;
  for (const k in gewichte) {
    x -= gewichte[k];
    if (x <= 0) return k;
  }
  return Object.keys(gewichte)[0];
}
const zahl = (n) => Math.round(n).toLocaleString('de-DE');
const esc = (t) =>
  String(t).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );

// ---------------------------------------------------------------- Figuren und Punkte (Pflichtenheft 3)

const FIGUREN = {
  wichtel: {
    name: 'Wichtel',
    punkte: 10,
    wichtel: true,
    text: 'Läuft durch den Schnee und guckt neugierig hinter Häusern und Bäumen hervor.',
  },
  flink: {
    name: 'Schneller Wichtel',
    punkte: 25,
    wichtel: true,
    text: 'Flitzt mit wehendem Schal vorbei und macht große Sprünge.',
  },
  flieger: {
    name: 'Fliegender Wichtel',
    punkte: 50,
    wichtel: true,
    text: 'Schwebt mit seiner Propellermütze über die Dächer.',
  },
  gold: {
    name: 'Goldener Wichtel',
    punkte: 100,
    wichtel: true,
    text: 'Sehr selten und sehr scheu – zeigt sich nur ganz kurz.',
  },
  muffel: {
    name: 'Weihnachtsmuffel',
    punkte: 30,
    text: 'Ein frecher Griesgram. Wird er nicht getroffen, wirft er Schnee auf deine Sicht!',
  },
  schneemann: { name: 'Schneemann', punkte: 5, text: 'Taucht aus dem Schnee auf und hüpft gemütlich herum.' },
  rentier: {
    name: 'Rentier',
    punkte: -25,
    text: 'Bitte nicht treffen – die Rentiere werden noch gebraucht!',
  },
  weihnachtsmann: {
    name: 'Weihnachtsmann',
    punkte: -50,
    text: 'Der Chef persönlich. Wer ihn trifft, verliert Punkte.',
  },
  geschenk: { name: 'Geschenk', punkte: 20, text: 'Schwebt am Fallschirm herab. Treffen lohnt sich!' },
  zeit: {
    name: 'Zeitglöckchen',
    punkte: 0,
    zeit: 10,
    text: 'Seltener Glücksbringer: +10 Sekunden Spielzeit (im Endlosmodus +5).',
  },
};
const FIGUREN_REIHENFOLGE = [
  'wichtel',
  'flink',
  'flieger',
  'gold',
  'muffel',
  'schneemann',
  'rentier',
  'weihnachtsmann',
  'geschenk',
  'zeit',
];

// Wie oft eine Figur erscheint (relative Gewichte). Seltene Figuren haben kleine Gewichte.
const ERSCHEINEN = {
  wichtel: 33,
  flink: 13,
  flieger: 10,
  gold: 2.2,
  muffel: 8,
  schneemann: 7,
  rentier: 7.5,
  weihnachtsmann: 5.5,
  geschenk: 6,
  zeit: 2,
};

// ---------------------------------------------------------------- Schauplätze (Pflichtenheft 2)

const SCHAUPLAETZE = [
  {
    id: 'dorf',
    name: 'Verschneites Weihnachtsdorf',
    kurz: 'Dorf',
    text: 'Fachwerkhäuser, rauchende Schornsteine und eine Kirche mit Glocke.',
  },
  {
    id: 'markt',
    name: 'Weihnachtsmarkt',
    kurz: 'Markt',
    text: 'Buden, Lichterketten und ein riesiger Weihnachtsbaum.',
  },
  {
    id: 'werkstatt',
    name: 'Werkstatt des Weihnachtsmanns',
    kurz: 'Werkstatt',
    text: 'Werkbänke, Geschenkeberge, ein knisternder Kamin.',
  },
  {
    id: 'wald',
    name: 'Verschneiter Tannenwald',
    kurz: 'Wald',
    text: 'Hohe Tannen, eine Holzhütte und manches Geheimnis.',
  },
  { id: 'nordpol', name: 'Nordpol', kurz: 'Nordpol', text: 'Iglus, Eisblöcke und tanzende Polarlichter.' },
  {
    id: 'burg',
    name: 'Weihnachtlich geschmückte Burg',
    kurz: 'Burg',
    text: 'Zinnen, Fackeln, Girlanden und ein Glockenturm.',
  },
];
const schauplatz = (id) => SCHAUPLAETZE.find((s) => s.id === id) || SCHAUPLAETZE[0];

// ---------------------------------------------------------------- Schwierigkeitsgrade (Pflichtenheft 6)
// tempo: Geschwindigkeit der Figuren · verstecken: Neigung, sich zu verstecken
// takt: Abstand zwischen neuen Figuren · sicht: wie lange Figuren sichtbar bleiben

const SCHWIERIGKEITEN = {
  leicht: { name: 'Leicht', tempo: 0.75, verstecken: 0.2, takt: 1.2, sicht: 1.4 },
  normal: { name: 'Normal', tempo: 1, verstecken: 0.35, takt: 1, sicht: 1 },
  schwer: { name: 'Schwer', tempo: 1.3, verstecken: 0.52, takt: 0.88, sicht: 0.78 },
  meister: { name: 'Meister der Wichteljagd', tempo: 1.65, verstecken: 0.7, takt: 0.78, sicht: 0.6 },
};
const STUFEN = ['leicht', 'normal', 'schwer', 'meister'];

// ---------------------------------------------------------------- Spielmodi (Pflichtenheft 5)

const MODI = {
  klassisch: {
    name: 'Klassisch',
    symbol: '⏱️',
    text: 'Möglichst viele Punkte in 90 Sekunden sammeln.',
    bestenliste: true,
  },
  endlos: {
    name: 'Endlos',
    symbol: '♾️',
    text: 'Jeder Treffer bringt Zeit, alle 25 Sekunden wird es schwieriger. Wie lange hältst du durch?',
    bestenliste: true,
  },
  missionen: {
    name: 'Weihnachtsmissionen',
    symbol: '📜',
    text: 'Vorgegebene Aufgaben erfüllen und Sterne sammeln.',
  },
  duell: {
    name: 'Duell',
    symbol: '⚔️',
    text: 'Zwei Spieler treten nacheinander unter gleichen Bedingungen an.',
  },
  training: {
    name: 'Training',
    symbol: '🎯',
    text: 'Ohne Zeitdruck üben – zählt nicht für die Bestenliste.',
  },
};
const MODI_REIHENFOLGE = ['klassisch', 'endlos', 'missionen', 'duell', 'training'];

// Endlosmodus: Zeitgewinn pro Treffer (Sekunden)
const ENDLOS_START = 40;
const ENDLOS_ZEIT = {
  wichtel: 1,
  flink: 1.5,
  flieger: 2,
  gold: 5,
  muffel: 1.5,
  schneemann: 0.5,
  geschenk: 2,
};
const ENDLOS_STRAFE = 5;
// Höchstzahl Zeitglöckchen je Runde (Klassisch, Duell, Missionen)
const ZEIT_GLOECKCHEN_MAX = 3;
const ENDLOS_STUFENDAUER = 25;

// ---------------------------------------------------------------- Weihnachtsmissionen
// Zielarten: wichtel (Anzahl Wichtel), typ (Anzahl einer Figur), punkte, kombo, geheimnis (Anzahl
// eines Geheimnistyps), quote (Treffer mit Mindest-Trefferquote) und ohne (Figur darf nicht getroffen werden).

const MISSIONEN = [
  {
    id: 'm01',
    name: 'Erste Schneeflocken',
    szene: 'dorf',
    stufe: 'leicht',
    dauer: 60,
    ziele: [{ art: 'wichtel', n: 10 }],
  },
  {
    id: 'm02',
    name: 'Glockenspiel',
    szene: 'dorf',
    stufe: 'leicht',
    dauer: 75,
    ziele: [
      { art: 'geheimnis', typ: 'glocke', n: 1 },
      { art: 'punkte', n: 250 },
    ],
  },
  {
    id: 'm03',
    name: 'Flinke Füße',
    szene: 'markt',
    stufe: 'normal',
    dauer: 75,
    ziele: [{ art: 'typ', typ: 'flink', n: 4 }],
  },
  {
    id: 'm04',
    name: 'Lichterglanz',
    szene: 'markt',
    stufe: 'normal',
    dauer: 75,
    ziele: [
      { art: 'geheimnis', typ: 'baum', n: 1 },
      { art: 'typ', typ: 'geschenk', n: 2 },
    ],
  },
  {
    id: 'm05',
    name: 'Tierschutz am Nordpol',
    szene: 'nordpol',
    stufe: 'normal',
    dauer: 90,
    ziele: [
      { art: 'punkte', n: 500 },
      { art: 'ohne', typ: 'rentier' },
    ],
  },
  {
    id: 'm06',
    name: 'Werkstattchaos',
    szene: 'werkstatt',
    stufe: 'normal',
    dauer: 90,
    ziele: [{ art: 'kombo', n: 8 }],
  },
  {
    id: 'm07',
    name: 'Himmelsstürmer',
    szene: 'wald',
    stufe: 'normal',
    dauer: 90,
    ziele: [{ art: 'typ', typ: 'flieger', n: 5 }],
  },
  {
    id: 'm08',
    name: 'Schornsteinfeger',
    szene: 'dorf',
    stufe: 'schwer',
    dauer: 90,
    ziele: [{ art: 'geheimnis', typ: 'schornstein', n: 3 }],
  },
  {
    id: 'm09',
    name: 'Muffeljagd',
    szene: 'burg',
    stufe: 'schwer',
    dauer: 90,
    ziele: [{ art: 'typ', typ: 'muffel', n: 5 }],
  },
  {
    id: 'm10',
    name: 'Treffsicher',
    szene: 'wald',
    stufe: 'schwer',
    dauer: 90,
    ziele: [{ art: 'quote', n: 20, quote: 0.7 }],
  },
  {
    id: 'm11',
    name: 'Goldrausch',
    szene: 'nordpol',
    stufe: 'schwer',
    dauer: 90,
    ziele: [
      { art: 'typ', typ: 'gold', n: 1 },
      { art: 'ohne', typ: 'weihnachtsmann' },
    ],
  },
  {
    id: 'm12',
    name: 'Das große Burgfest',
    szene: 'burg',
    stufe: 'meister',
    dauer: 90,
    ziele: [
      { art: 'punkte', n: 1500 },
      { art: 'geheimnis', typ: 'glocke', n: 1 },
    ],
  },
];

const GEHEIMNIS_NAMEN = {
  glocke: 'Glocke läuten',
  baum: 'Weihnachtsbaum zum Leuchten bringen',
  geschenk: 'Geheimes Geschenk',
  schornstein: 'Wichtel aus dem Schornstein locken',
  bonus: 'Versteckter Bonus',
};

function zielText(z) {
  switch (z.art) {
    case 'wichtel':
      return 'Triff ' + z.n + ' Wichtel';
    case 'typ':
      return 'Triff ' + z.n + '× ' + FIGUREN[z.typ].name;
    case 'punkte':
      return 'Erreiche ' + zahl(z.n) + ' Punkte';
    case 'kombo':
      return 'Schaffe eine Kombo von ' + z.n;
    case 'geheimnis':
      return z.typ === 'schornstein'
        ? 'Locke ' + z.n + ' Wichtel aus Schornsteinen'
        : z.typ === 'glocke'
          ? 'Lass die Glocke läuten'
          : z.typ === 'baum'
            ? 'Bring den Weihnachtsbaum zum Leuchten'
            : GEHEIMNIS_NAMEN[z.typ];
    case 'quote':
      return z.n + ' Treffer mit mindestens ' + Math.round(z.quote * 100) + ' % Trefferquote';
    case 'ohne':
      return 'Kein ' + FIGUREN[z.typ].name + ' getroffen';
  }
  return '';
}

// ---------------------------------------------------------------- Erfolge (Pflichtenheft 8 und Ergänzungen)
// wert(statistik) liefert den Fortschritt; der Erfolg gilt ab wert >= ziel.

const ERFOLGE = [
  {
    id: 'wichteljaeger',
    name: 'Wichteljäger',
    text: '100 Wichtel treffen.',
    ziel: 100,
    wert: (s) => s.wichtel,
  },
  {
    id: 'schneeballmeister',
    name: 'Schneeballmeister',
    text: '1.000 Wichtel treffen.',
    ziel: 1000,
    wert: (s) => s.wichtel,
  },
  {
    id: 'goldjaeger',
    name: 'Goldjäger',
    text: '10 goldene Wichtel treffen.',
    ziel: 10,
    wert: (s) => s.treffer.gold || 0,
  },
  {
    id: 'weihnachtsretter',
    name: 'Weihnachtsretter',
    text: 'Eine Runde ohne Minuspunkte abschließen (mindestens 100 Punkte).',
    ziel: 1,
    wert: (s) => s.ohneMinus,
  },
  {
    id: 'legende',
    name: 'Legende vom Nordpol',
    text: '5.000 Punkte in einer Runde erreichen.',
    ziel: 5000,
    wert: (s) => s.bestePunkte,
  },
  {
    id: 'gloeckner',
    name: 'Glöckner',
    text: 'Eine Glocke läuten lassen.',
    ziel: 1,
    wert: (s) => s.geheimnisse.glocke || 0,
  },
  {
    id: 'lichterzauber',
    name: 'Lichterzauber',
    text: 'Einen Weihnachtsbaum zum Leuchten bringen.',
    ziel: 1,
    wert: (s) => s.geheimnisse.baum || 0,
  },
  {
    id: 'schatzsucher',
    name: 'Schatzsucher',
    text: '10 geheime Geschenke oder versteckte Boni finden.',
    ziel: 10,
    wert: (s) => (s.geheimnisse.geschenk || 0) + (s.geheimnisse.bonus || 0),
  },
  {
    id: 'kaminkehrer',
    name: 'Kaminkehrer',
    text: '10 Wichtel aus Schornsteinen locken.',
    ziel: 10,
    wert: (s) => s.geheimnisse.schornstein || 0,
  },
  {
    id: 'kombokoenig',
    name: 'Kombokönig',
    text: 'Eine Kombo von 15 schaffen.',
    ziel: 15,
    wert: (s) => s.maxKombo,
  },
  {
    id: 'muffelschreck',
    name: 'Muffelschreck',
    text: '25 Weihnachtsmuffel treffen.',
    ziel: 25,
    wert: (s) => s.treffer.muffel || 0,
  },
  {
    id: 'weltenbummler',
    name: 'Weltenbummler',
    text: 'An allen sechs Schauplätzen spielen.',
    ziel: 6,
    wert: (s) => Object.keys(s.schauplaetze).length,
  },
  {
    id: 'missionsheld',
    name: 'Held der Weihnachtsmissionen',
    text: 'Alle Weihnachtsmissionen erfüllen.',
    ziel: MISSIONEN.length,
    wert: (s) => s.missionenFertig,
  },
];
