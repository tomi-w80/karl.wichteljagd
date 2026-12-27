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

// ---------------------------------------------------------------- Jahreszeiten
// Jede Jahreszeit hat eigene Figuren in denselben Rollen (gleiche Punkte und gleiches Verhalten wie im Winter),
// ein eigenes Wurfgeschoss und eigenes Wetter. Die Rollen-IDs (wichtel, flink …) bleiben überall im Code gleich;
// SAISONS[saison].figuren liefert nur Namen, Texte und das Bild (Sprite-Name, siehe blender/).

const SAISONS = {
  winter: {
    name: 'Winter',
    symbol: '❄️',
    missionen: 'Weihnachtsmissionen',
    geschoss: { name: 'Schneeball', mehrzahl: 'Schneebälle' },
    wetter: 'schnee',
    klecks: 'Schnee',
    figuren: {},
    geheimnisse: {},
  },
  ostern: {
    name: 'Ostern',
    symbol: '🐣',
    missionen: 'Ostermissionen',
    geschoss: { name: 'Farbball', mehrzahl: 'Farbbälle' },
    wetter: 'blueten',
    klecks: 'Farbe',
    figuren: {
      wichtel: {
        name: 'Osterhase',
        sprite: 'hase',
        box: [2, 16, 69],
        text: 'Hoppelt über die Wiese und guckt neugierig hinter Büschen und Bäumen hervor.',
      },
      flink: {
        name: 'Flitzehase',
        sprite: 'flitzehase',
        box: [-2, 19, 69],
        text: 'Rast mit riesigen Sprüngen vorbei – schnell zielen!',
      },
      flieger: {
        name: 'Ballonhase',
        sprite: 'ballonhase',
        box: [-13, 31, 84],
        text: 'Schwebt an bunten Luftballons über die Wiese.',
      },
      gold: {
        name: 'Goldhase',
        sprite: 'goldhase',
        box: [2, 16, 69],
        text: 'Sehr selten und sehr scheu – glänzt nur ganz kurz.',
      },
      muffel: {
        name: 'Frecher Fuchs',
        sprite: 'fuchs',
        box: [-6, 21, 63],
        text: 'Ein listiger Schelm. Wird er nicht getroffen, kleckst er Farbe auf deine Sicht!',
      },
      schneemann: {
        name: 'Küken',
        sprite: 'kueken',
        box: [-1, 15, 50],
        text: 'Piepst und tapst gemütlich durchs Gras.',
      },
      rentier: {
        name: 'Lamm',
        sprite: 'lamm',
        box: [2, 21, 46],
        text: 'Bitte nicht treffen – das Lamm ist ganz unschuldig!',
      },
      weihnachtsmann: {
        name: 'Großer Osterhase',
        sprite: 'osterchef',
        box: [5, 25, 90],
        text: 'Der Chef mit dem Eierkorb. Wer ihn trifft, verliert Punkte.',
      },
      geschenk: {
        name: 'Osterei',
        sprite: 'osterei',
        box: [0, 14, 31],
        text: 'Schwebt am Fallschirm herab. Treffen lohnt sich!',
      },
    },
    geheimnisse: {
      baum: 'Osterstrauch zum Leuchten bringen',
      geschenk: 'Verstecktes Osternest',
      schornstein: 'Hasen aus dem Schornstein locken',
    },
  },
  fruehling: {
    name: 'Frühling',
    symbol: '🌷',
    missionen: 'Frühlingsmissionen',
    geschoss: { name: 'Blütenball', mehrzahl: 'Blütenbälle' },
    wetter: 'blueten',
    klecks: 'Erde',
    figuren: {
      wichtel: {
        name: 'Gartenzwerg',
        sprite: 'zwerg',
        box: [4, 18, 77],
        text: 'Stapft durch die Beete und lugt hinter Hecken und Bäumen hervor.',
      },
      flink: {
        name: 'Flitzezwerg',
        sprite: 'flitzezwerg',
        box: [-4, 18, 77],
        text: 'Saust mit flatterndem Bart durch den Garten.',
      },
      flieger: {
        name: 'Pusteblumenzwerg',
        sprite: 'pustezwerg',
        box: [-14, 29, 83],
        text: 'Schwebt an einer riesigen Pusteblume durch die Luft.',
      },
      gold: {
        name: 'Goldzwerg',
        sprite: 'goldzwerg',
        box: [4, 18, 77],
        text: 'Sehr selten und sehr scheu – blitzt nur kurz auf.',
      },
      muffel: {
        name: 'Maulwurf',
        sprite: 'maulwurf',
        box: [2, 17, 55],
        text: 'Gräbt den Rasen um. Wird er nicht getroffen, wirft er Erde auf deine Sicht!',
      },
      schneemann: {
        name: 'Schnecke',
        sprite: 'schnecke',
        box: [2, 18, 34],
        text: 'Kriecht ganz gemütlich mit ihrem Häuschen herum.',
      },
      rentier: {
        name: 'Igel',
        sprite: 'igel',
        box: [0, 20, 30],
        text: 'Bitte nicht treffen – der Igel hat schon genug Stacheln!',
      },
      weihnachtsmann: {
        name: 'Gärtnerin',
        sprite: 'gaertnerin',
        box: [0, 23, 72],
        text: 'Sie pflegt die Beete. Wer sie trifft, verliert Punkte.',
      },
      geschenk: {
        name: 'Blumentopf',
        sprite: 'blumentopf',
        box: [0, 14, 39],
        text: 'Schwebt am Fallschirm herab. Treffen lohnt sich!',
      },
    },
    geheimnisse: {
      baum: 'Blütenbaum zum Leuchten bringen',
      geschenk: 'Verstecktes Vogelnest',
      schornstein: 'Zwerge aus dem Schornstein locken',
    },
  },
  sommer: {
    name: 'Sommer',
    symbol: '☀️',
    missionen: 'Sommermissionen',
    geschoss: { name: 'Wasserbombe', mehrzahl: 'Wasserbomben' },
    wetter: 'sonne',
    klecks: 'Wasser',
    figuren: {
      wichtel: {
        name: 'Krabbe',
        sprite: 'krabbe',
        box: [6, 34, 40],
        text: 'Krabbelt seitwärts über den Sand und lugt hinter Sandburgen hervor.',
      },
      flink: {
        name: 'Flitzekrabbe',
        sprite: 'flitzekrabbe',
        box: [6, 34, 40],
        text: 'Huscht blitzschnell über den Strand.',
      },
      flieger: {
        name: 'Möwe',
        sprite: 'moewe',
        box: [-1, 13, 50],
        text: 'Segelt kreischend über Strand und Hafen.',
      },
      gold: {
        name: 'Goldkrabbe',
        sprite: 'goldkrabbe',
        box: [6, 34, 40],
        text: 'Sehr selten und sehr scheu – glitzert nur kurz.',
      },
      muffel: {
        name: 'Frecher Seehund',
        sprite: 'seehund',
        box: [-1, 20, 54],
        text: 'Ein Spaßvogel. Wird er nicht getroffen, spritzt er Wasser auf deine Sicht!',
      },
      schneemann: {
        name: 'Gummiente',
        sprite: 'ente',
        box: [-1, 19, 39],
        text: 'Watschelt quietschend vorbei.',
      },
      rentier: {
        name: 'Schildkröte',
        sprite: 'schildkroete',
        box: [1, 19, 30],
        text: 'Bitte nicht treffen – sie will nur zum Meer!',
      },
      weihnachtsmann: {
        name: 'Bademeister',
        sprite: 'bademeister',
        box: [-3, 21, 70],
        text: 'Passt auf alle auf. Wer ihn trifft, verliert Punkte.',
      },
      geschenk: {
        name: 'Wasserball',
        sprite: 'wasserball',
        box: [0, 14, 31],
        text: 'Schwebt am Fallschirm herab. Treffen lohnt sich!',
      },
    },
    geheimnisse: {
      baum: 'Lichterkette zum Leuchten bringen',
      geschenk: 'Vergrabene Schatzkiste',
      schornstein: 'Krabben aus dem Schornstein locken',
    },
  },
  herbst: {
    name: 'Herbst',
    symbol: '🍂',
    missionen: 'Herbstmissionen',
    geschoss: { name: 'Laubball', mehrzahl: 'Laubbälle' },
    wetter: 'laub',
    klecks: 'Laub',
    figuren: {
      wichtel: {
        name: 'Eichhörnchen',
        sprite: 'eichhoernchen',
        box: [-3, 17, 60],
        text: 'Sucht Nüsse und guckt neugierig hinter Bäumen und Hütten hervor.',
      },
      flink: {
        name: 'Flitzehörnchen',
        sprite: 'flitzehoernchen',
        box: [-4, 17, 60],
        text: 'Huscht mit buschigem Schwanz vorbei.',
      },
      flieger: {
        name: 'Flughörnchen',
        sprite: 'flughoernchen',
        box: [-4, 17, 60],
        text: 'Gleitet mit ausgebreiteten Armen durch die Luft.',
      },
      gold: {
        name: 'Goldhörnchen',
        sprite: 'goldhoernchen',
        box: [-3, 17, 60],
        text: 'Sehr selten und sehr scheu – leuchtet nur kurz.',
      },
      muffel: {
        name: 'Frecher Waschbär',
        sprite: 'waschbaer',
        box: [-5, 21, 59],
        text: 'Ein kleiner Räuber. Wird er nicht getroffen, wirft er Laub auf deine Sicht!',
      },
      schneemann: {
        name: 'Vogelscheuche',
        sprite: 'vogelscheuche',
        box: [-1, 31, 93],
        text: 'Wackelt im Wind und hüpft gemütlich herum.',
      },
      rentier: {
        name: 'Reh',
        sprite: 'reh',
        box: [7, 26, 68],
        text: 'Bitte nicht treffen – das Reh ist so scheu!',
      },
      weihnachtsmann: {
        name: 'Förster',
        sprite: 'foerster',
        box: [0, 20, 79],
        text: 'Kennt jeden Baum im Wald. Wer ihn trifft, verliert Punkte.',
      },
      geschenk: {
        name: 'Apfel',
        sprite: 'apfel',
        box: [0, 14, 31],
        text: 'Schwebt am Fallschirm herab. Treffen lohnt sich!',
      },
    },
    geheimnisse: {
      baum: 'Kürbislaternen anzünden',
      geschenk: 'Versteckter Pilzkorb',
      schornstein: 'Eichhörnchen aus dem Schornstein locken',
    },
  },
};
const SAISON_REIHENFOLGE = ['winter', 'ostern', 'fruehling', 'sommer', 'herbst'];

// Name, Text und Bild einer Figur in einer Jahreszeit
function figurInfo(typ, saison = 'winter') {
  const extra = SAISONS[saison] && SAISONS[saison].figuren[typ];
  return extra ? Object.assign({}, FIGUREN[typ], extra) : FIGUREN[typ];
}

// Jahreszeit nach dem Kalender (für das Hauptmenü)
function saisonHeute(datum = new Date()) {
  const m = datum.getMonth() + 1;
  return m === 12 || m <= 2
    ? 'winter'
    : m === 4
      ? 'ostern'
      : m <= 5
        ? 'fruehling'
        : m <= 8
          ? 'sommer'
          : 'herbst';
}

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
    saison: 'winter',
    name: 'Verschneites Weihnachtsdorf',
    kurz: 'Dorf',
    text: 'Fachwerkhäuser, rauchende Schornsteine und eine Kirche mit Glocke.',
  },
  {
    id: 'markt',
    saison: 'winter',
    name: 'Weihnachtsmarkt',
    kurz: 'Markt',
    text: 'Buden, Lichterketten und ein riesiger Weihnachtsbaum.',
  },
  {
    id: 'werkstatt',
    saison: 'winter',
    name: 'Werkstatt des Weihnachtsmanns',
    kurz: 'Werkstatt',
    text: 'Werkbänke, Geschenkeberge, ein knisternder Kamin.',
  },
  {
    id: 'wald',
    saison: 'winter',
    name: 'Verschneiter Tannenwald',
    kurz: 'Wald',
    text: 'Hohe Tannen, eine Holzhütte und manches Geheimnis.',
  },
  {
    id: 'nordpol',
    saison: 'winter',
    name: 'Nordpol',
    kurz: 'Nordpol',
    text: 'Iglus, Eisblöcke und tanzende Polarlichter.',
  },
  {
    id: 'burg',
    saison: 'winter',
    name: 'Weihnachtlich geschmückte Burg',
    kurz: 'Burg',
    text: 'Zinnen, Fackeln, Girlanden und ein Glockenturm.',
  },
  {
    id: 'osterwiese',
    saison: 'ostern',
    name: 'Osterwiese',
    kurz: 'Osterwiese',
    text: 'Blumenwiese, Kapelle mit Glocke und ein bunter Osterstrauch.',
  },
  {
    id: 'huehnerhof',
    saison: 'ostern',
    name: 'Hühnerhof',
    kurz: 'Hühnerhof',
    text: 'Bauernhaus, Scheune, Strohballen und versteckte Nester.',
  },
  {
    id: 'garten',
    saison: 'fruehling',
    name: 'Blumengarten',
    kurz: 'Garten',
    text: 'Bunte Beete, Gartenhaus, Gewächshaus und blühende Bäume.',
  },
  {
    id: 'bluetenpark',
    saison: 'fruehling',
    name: 'Blütenpark',
    kurz: 'Park',
    text: 'Kirschblüten, Pavillon, Teich und Laternen.',
  },
  {
    id: 'strand',
    saison: 'sommer',
    name: 'Sandstrand',
    kurz: 'Strand',
    text: 'Strandkörbe, Sandburgen, Rettungsturm und Wellen.',
  },
  {
    id: 'hafen',
    saison: 'sommer',
    name: 'Fischerhafen',
    kurz: 'Hafen',
    text: 'Boote, Leuchtturm, Fischerhäuser und eine Schiffsglocke.',
  },
  {
    id: 'laubwald',
    saison: 'herbst',
    name: 'Bunter Laubwald',
    kurz: 'Laubwald',
    text: 'Buchen und Eichen in Rot und Gold, eine Hütte und viele Pilze.',
  },
  {
    id: 'kuerbisfeld',
    saison: 'herbst',
    name: 'Kürbisfeld',
    kurz: 'Kürbisfeld',
    text: 'Kürbisse, Scheune, Maisfeld und Kürbislaternen.',
  },
];
const schauplatz = (id) => SCHAUPLAETZE.find((s) => s.id === id) || SCHAUPLAETZE[0];
const saisonVon = (id) => schauplatz(id).saison || 'winter';
const schauplaetzeDer = (saison) => SCHAUPLAETZE.filter((s) => s.saison === saison);
// "zufall" (alle Orte) oder "zufall-ostern" (Orte einer Jahreszeit)
function zufallsSzene(wert, r = Math.random) {
  const saison = String(wert || '').split('-')[1];
  return wahl(saison && SAISONS[saison] ? schauplaetzeDer(saison) : SCHAUPLAETZE, r).id;
}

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
    name: 'Missionen',
    symbol: '📜',
    text: 'Weihnachtsmissionen und Aufgaben für jede Jahreszeit erfüllen und Sterne sammeln.',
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
  // ---- Jahreszeiten (jede Jahreszeit hat ihre eigene Reihe, die erste Mission ist immer offen)
  {
    id: 's01',
    name: 'Eiersuche',
    szene: 'osterwiese',
    stufe: 'leicht',
    dauer: 90,
    ziele: [
      { art: 'wichtel', n: 25 },
      { art: 'typ', typ: 'geschenk', n: 2 },
    ],
  },
  {
    id: 's02',
    name: 'Großer Hoftag',
    szene: 'huehnerhof',
    stufe: 'normal',
    dauer: 90,
    ziele: [
      { art: 'punkte', n: 2500 },
      { art: 'ohne', typ: 'rentier' },
    ],
  },
  {
    id: 's03',
    name: 'Erste Knospen',
    szene: 'garten',
    stufe: 'leicht',
    dauer: 90,
    ziele: [
      { art: 'wichtel', n: 25 },
      { art: 'geheimnis', typ: 'baum', n: 1 },
    ],
  },
  {
    id: 's04',
    name: 'Kirschblütenfest',
    szene: 'bluetenpark',
    stufe: 'normal',
    dauer: 90,
    ziele: [
      { art: 'kombo', n: 8 },
      { art: 'typ', typ: 'flieger', n: 4 },
    ],
  },
  {
    id: 's05',
    name: 'Sandburgen-Wache',
    szene: 'strand',
    stufe: 'normal',
    dauer: 90,
    ziele: [
      { art: 'wichtel', n: 30 },
      { art: 'typ', typ: 'muffel', n: 3 },
    ],
  },
  {
    id: 's06',
    name: 'Leinen los!',
    szene: 'hafen',
    stufe: 'schwer',
    dauer: 90,
    ziele: [
      { art: 'punkte', n: 3000 },
      { art: 'geheimnis', typ: 'glocke', n: 1 },
    ],
  },
  {
    id: 's07',
    name: 'Nüsse für den Winter',
    szene: 'laubwald',
    stufe: 'normal',
    dauer: 90,
    ziele: [
      { art: 'wichtel', n: 35 },
      { art: 'ohne', typ: 'weihnachtsmann' },
    ],
  },
  {
    id: 's08',
    name: 'Kürbisnacht',
    szene: 'kuerbisfeld',
    stufe: 'schwer',
    dauer: 90,
    ziele: [
      { art: 'geheimnis', typ: 'baum', n: 1 },
      { art: 'quote', n: 20, quote: 0.7 },
    ],
  },
];

const missionSaison = (m) => saisonVon(m.szene);

const GEHEIMNIS_NAMEN = {
  glocke: 'Glocke läuten',
  baum: 'Weihnachtsbaum zum Leuchten bringen',
  geschenk: 'Geheimes Geschenk',
  schornstein: 'Wichtel aus dem Schornstein locken',
  bonus: 'Versteckter Bonus',
};

const geheimnisName = (typ, saison = 'winter') =>
  (SAISONS[saison] && SAISONS[saison].geheimnisse[typ]) || GEHEIMNIS_NAMEN[typ];

function zielText(z, saison = 'winter') {
  const name = (typ) => figurInfo(typ, saison).name;
  switch (z.art) {
    case 'wichtel':
      return 'Triff ' + z.n + ' ' + (saison === 'winter' ? 'Wichtel' : name('wichtel') + ' & Co.');
    case 'typ':
      return 'Triff ' + z.n + '× ' + name(z.typ);
    case 'punkte':
      return 'Erreiche ' + zahl(z.n) + ' Punkte';
    case 'kombo':
      return 'Schaffe eine Kombo von ' + z.n;
    case 'geheimnis':
      if (saison !== 'winter') return geheimnisName(z.typ, saison) + (z.n > 1 ? ' (' + z.n + '×)' : '');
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
      return 'Kein Treffer: ' + name(z.typ);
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
    ziel: MISSIONEN.filter((m) => missionSaison(m) === 'winter').length,
    wert: (s) => s.missionenFertig,
  },
  {
    id: 'jahreszeitenreise',
    name: 'Jahreszeitenreise',
    text: 'In allen fünf Jahreszeiten spielen.',
    ziel: SAISON_REIHENFOLGE.length,
    wert: (s) => new Set(Object.keys(s.schauplaetze).map(saisonVon)).size,
  },
  {
    id: 'jahreszeitenheld',
    name: 'Held der Jahreszeiten',
    text: 'Alle Missionen von Ostern, Frühling, Sommer und Herbst erfüllen.',
    ziel: MISSIONEN.filter((m) => missionSaison(m) !== 'winter').length,
    wert: (s) => s.saisonMissionenFertig || 0,
  },
];
