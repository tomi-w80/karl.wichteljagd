'use strict';
/* Klang: Musik, Geräusche und Umgebung – alles wird zur Laufzeit mit der Web Audio API erzeugt.
 * Es gibt keine Audiodateien. Ohne Web Audio (z. B. in den Node-Tests) bleiben alle Funktionen stumm.
 *
 * Die Musikstücke sind eigene Kompositionen: eine Spieluhr-Melodie im 3/4-Takt für das Menü und
 * ein flottes Stück im 4/4-Takt mit Glöckchen, Zupfbass und Schellen für das Spiel. */

const klang = {
  ctx: null,
  haupt: null,
  musikBus: null,
  sfxBus: null,
  umgebungBus: null,
  rauschen: null,
  musik: null, // { stueck, start, index, runde }
  umgebung: null, // { art, knoten: [], naechstes }
  planer: 0,
};

const midiFrequenz = (m) => 440 * Math.pow(2, (m - 69) / 12);

function klangStart() {
  if (klang.ctx) {
    if (klang.ctx.state === 'suspended') klang.ctx.resume().catch(() => {});
    return;
  }
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return;
  try {
    const ctx = new AC();
    klang.ctx = ctx;
    const kompressor = ctx.createDynamicsCompressor();
    kompressor.threshold.value = -14;
    kompressor.ratio.value = 4;
    kompressor.connect(ctx.destination);
    klang.haupt = ctx.createGain();
    klang.haupt.connect(kompressor);
    for (const bus of ['musikBus', 'sfxBus', 'umgebungBus']) {
      klang[bus] = ctx.createGain();
      klang[bus].connect(klang.haupt);
    }
    // Weißes Rauschen (2 Sekunden) für Schnee, Wind, Schellen und Treffer
    const laenge = ctx.sampleRate * 2;
    klang.rauschen = ctx.createBuffer(1, laenge, ctx.sampleRate);
    const d = klang.rauschen.getChannelData(0);
    for (let i = 0; i < laenge; i++) d[i] = Math.random() * 2 - 1;
    klangLautstaerke();
    klang.planer = setInterval(klangPlaner, 50);
    if (klang.wunschMusik) musikStart(klang.wunschMusik);
    if (klang.wunschUmgebung) umgebungStart(klang.wunschUmgebung);
  } catch (e) {
    klang.ctx = null;
  }
}

function klangLautstaerke() {
  if (!klang.ctx) return;
  const e = daten.einstellungen;
  const t = klang.ctx.currentTime;
  klang.musikBus.gain.setTargetAtTime(e.musik * 0.5, t, 0.05);
  klang.sfxBus.gain.setTargetAtTime(e.effekte * 0.9, t, 0.05);
  klang.umgebungBus.gain.setTargetAtTime(e.umgebung ? e.effekte * 0.5 : 0, t, 0.1);
}

// Spiel pausiert/versteckt: alles leiser bzw. still
function klangDaempfen(an) {
  if (!klang.ctx) return;
  klang.haupt.gain.setTargetAtTime(an ? 0.25 : 1, klang.ctx.currentTime, 0.15);
}

// ---------------------------------------------------------------- Bausteine

function huelle(g, t, laut, attack, dauer) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(laut, 0.0002), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + dauer);
}

// Ein einzelner Ton mit optionalem Gleiten der Tonhöhe
function ton(freq, t, dauer, o = {}) {
  const ctx = klang.ctx;
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = o.typ || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (o.bis) osc.frequency.exponentialRampToValueAtTime(o.bis, t + (o.gleit || dauer));
  if (o.vibrato) {
    const lfo = ctx.createOscillator();
    const lg = ctx.createGain();
    lfo.frequency.value = o.vibrato;
    lg.gain.value = freq * 0.04;
    lfo.connect(lg).connect(osc.frequency);
    lfo.start(t);
    lfo.stop(t + dauer + 0.1);
  }
  if (o.filter) {
    const f = ctx.createBiquadFilter();
    f.type = o.filter;
    f.frequency.value = o.ff || 1000;
    f.Q.value = o.q || 1;
    osc.connect(f).connect(g);
  } else osc.connect(g);
  huelle(g, t, o.laut || 0.2, o.attack || 0.005, dauer);
  g.connect(o.bus || klang.sfxBus);
  osc.start(t);
  osc.stop(t + (o.attack || 0.005) + dauer + 0.05);
}

// Gefiltertes Rauschen (Schnee, Wind, Schellen, Platschen)
function rauschen(t, dauer, o = {}) {
  const ctx = klang.ctx;
  if (!ctx) return;
  const src = ctx.createBufferSource();
  src.buffer = klang.rauschen;
  src.playbackRate.value = o.rate || 1;
  const f = ctx.createBiquadFilter();
  f.type = o.filter || 'bandpass';
  f.frequency.setValueAtTime(o.ff || 1000, t);
  if (o.ffBis) f.frequency.exponentialRampToValueAtTime(o.ffBis, t + dauer);
  f.Q.value = o.q || 1;
  const g = ctx.createGain();
  huelle(g, t, o.laut || 0.2, o.attack || 0.003, dauer);
  src
    .connect(f)
    .connect(g)
    .connect(o.bus || klang.sfxBus);
  src.start(t, Math.random() * 1.5);
  src.stop(t + dauer + 0.05);
}

// Glocke: unharmonische Teiltöne mit langem Ausklang
function glocke(freq, t, laut, bus, lang = 1) {
  const teile = [
    [1, 1, 1.6],
    [2.0, 0.5, 1.1],
    [2.76, 0.35, 0.8],
    [5.4, 0.18, 0.35],
    [0.5, 0.3, 2.0],
  ];
  for (const [f, l, d] of teile) ton(freq * f, t, d * lang, { laut: laut * l, attack: 0.002, bus });
}

function spieluhr(freq, t, laut, bus) {
  ton(freq, t, 0.9, { laut, attack: 0.002, bus });
  ton(freq * 4, t, 0.18, { laut: laut * 0.25, attack: 0.001, bus });
  ton(freq * 3, t, 0.3, { laut: laut * 0.12, attack: 0.001, bus });
}

function zupfbass(freq, t, laut, bus) {
  ton(freq, t, 0.32, { typ: 'triangle', laut, attack: 0.004, bus });
  ton(freq * 2, t, 0.12, { typ: 'sine', laut: laut * 0.3, attack: 0.002, bus });
}

function schelle(t, laut, bus) {
  rauschen(t, 0.06, { filter: 'highpass', ff: 7000, laut, bus });
  rauschen(t + 0.025, 0.05, { filter: 'highpass', ff: 9000, laut: laut * 0.6, bus });
}

// ---------------------------------------------------------------- Musikstücke

// Akkorde als MIDI-Grundton + Art
const AKKORD = {
  dur: [0, 4, 7],
  moll: [0, 3, 7],
};
function akkordToene(grund, art) {
  return AKKORD[art].map((i) => grund + i);
}

// Spieluhr-Walzer für das Menü (3/4-Takt, C-Dur). Melodie: je Takt drei Viertel.
const MENUE_STUECK = (() => {
  const takte = [
    [48, 'dur', [72, 76, 79]],
    [45, 'moll', [81, 79, 76]],
    [41, 'dur', [77, 81, 84]],
    [43, 'dur', [83, 79, 74]],
    [48, 'dur', [76, 79, 84]],
    [40, 'moll', [83, 79, 76]],
    [41, 'dur', [77, 74, 79]],
    [48, 'dur', [72, null, null]],
    [41, 'dur', [77, 81, 84]],
    [48, 'dur', [84, 79, 76]],
    [38, 'moll', [74, 77, 81]],
    [43, 'dur', [79, 83, 86]],
    [48, 'dur', [84, 79, 76]],
    [45, 'moll', [81, 76, 72]],
    [41, 'dur', [77, 81, 79]],
    [48, 'dur', [84, null, null]],
  ];
  const ev = [];
  takte.forEach(([grund, art, mel], i) => {
    const b = i * 3;
    ev.push({ zeit: b, art: 'bass', note: grund, laut: 0.22 });
    const akk = akkordToene(grund + 12, art);
    ev.push({ zeit: b + 1, art: 'zupf', noten: akk, laut: 0.05 });
    ev.push({ zeit: b + 2, art: 'zupf', noten: akk, laut: 0.05 });
    ev.push({ zeit: b, art: 'flaeche', noten: akkordToene(grund + 12, art), dauer: 2.6, laut: 0.05 });
    mel.forEach((n, j) => {
      if (n) ev.push({ zeit: b + j, art: 'spieluhr', note: n, laut: 0.16 });
    });
  });
  return { bpm: 96, laenge: takte.length * 3, ereignisse: ev.sort((a, b) => a.zeit - b.zeit) };
})();

// Flottes Spielstück (4/4-Takt, G-Dur). Melodie als [Note, Länge in Achteln].
const SPIEL_STUECK = (() => {
  const takte = [
    [
      [[55, 'dur']],
      [
        [74, 1],
        [71, 1],
        [74, 1],
        [79, 2],
        [78, 1],
        [76, 2],
      ],
    ],
    [
      [[52, 'moll']],
      [
        [76, 1],
        [74, 1],
        [71, 1],
        [67, 2],
        [71, 1],
        [74, 2],
      ],
    ],
    [
      [[48, 'dur']],
      [
        [72, 1],
        [76, 1],
        [79, 1],
        [81, 2],
        [79, 1],
        [76, 2],
      ],
    ],
    [
      [[50, 'dur']],
      [
        [78, 2],
        [74, 2],
        [69, 2],
        [null, 2],
      ],
    ],
    [
      [[55, 'dur']],
      [
        [74, 1],
        [71, 1],
        [74, 1],
        [79, 2],
        [81, 1],
        [83, 2],
      ],
    ],
    [
      [[52, 'moll']],
      [
        [83, 1],
        [81, 1],
        [79, 1],
        [76, 2],
        [79, 1],
        [83, 2],
      ],
    ],
    [
      [
        [45, 'moll'],
        [50, 'dur'],
      ],
      [
        [81, 2],
        [76, 2],
        [78, 2],
        [74, 2],
      ],
    ],
    [
      [[55, 'dur']],
      [
        [79, 4],
        [null, 2],
        [67, 1],
        [71, 1],
      ],
    ],
    [
      [[48, 'dur']],
      [
        [76, 2],
        [79, 2],
        [84, 2],
        [83, 1],
        [81, 1],
      ],
    ],
    [
      [[50, 'dur']],
      [
        [81, 2],
        [78, 2],
        [74, 4],
      ],
    ],
    [
      [[47, 'moll']],
      [
        [78, 1],
        [79, 1],
        [78, 1],
        [74, 1],
        [71, 2],
        [74, 2],
      ],
    ],
    [
      [[52, 'moll']],
      [
        [76, 6],
        [null, 2],
      ],
    ],
    [
      [[48, 'dur']],
      [
        [72, 1],
        [76, 1],
        [79, 1],
        [84, 1],
        [83, 2],
        [79, 2],
      ],
    ],
    [
      [[50, 'dur']],
      [
        [81, 1],
        [78, 1],
        [74, 1],
        [78, 1],
        [81, 2],
        [86, 2],
      ],
    ],
    [
      [[55, 'dur']],
      [
        [83, 2],
        [79, 2],
        [74, 2],
        [71, 2],
      ],
    ],
    [
      [[55, 'dur']],
      [
        [79, 4],
        [null, 4],
      ],
    ],
  ];
  const ev = [];
  takte.forEach(([akkorde, mel], i) => {
    const b = i * 4;
    akkorde.forEach(([grund, art], j) => {
      const s = b + j * (4 / akkorde.length);
      const halb = akkorde.length > 1;
      ev.push({ zeit: s, art: 'bass', note: grund, laut: 0.26 });
      ev.push({ zeit: s + (halb ? 1 : 2), art: 'bass', note: grund + 7, laut: 0.2 });
      const akk = akkordToene(grund + 12, art);
      for (const off of halb ? [1] : [1, 3]) ev.push({ zeit: s + off, art: 'zupf', noten: akk, laut: 0.045 });
    });
    let pos = 0;
    for (const [n, l] of mel) {
      if (n) ev.push({ zeit: b + pos / 2, art: 'glocke', note: n, laut: 0.1, dauer: l / 2 });
      pos += l;
    }
    for (let k = 0; k < 8; k++)
      ev.push({ zeit: b + k / 2, art: 'schelle', laut: k % 2 ? 0.025 : k % 4 === 2 ? 0.05 : 0.035 });
  });
  return { bpm: 138, laenge: takte.length * 4, ereignisse: ev.sort((a, b) => a.zeit - b.zeit) };
})();

const STUECKE = { menue: MENUE_STUECK, spiel: SPIEL_STUECK };

function musikStart(name) {
  klang.wunschMusik = name;
  if (!klang.ctx) return;
  if (klang.musik && klang.musik.name === name) return;
  klang.musik = { name, stueck: STUECKE[name], start: klang.ctx.currentTime + 0.15, index: 0, runde: 0 };
}

function musikStopp() {
  klang.wunschMusik = null;
  klang.musik = null;
}

function spieleEreignis(e, t, schlag) {
  const bus = klang.musikBus;
  switch (e.art) {
    case 'bass':
      zupfbass(midiFrequenz(e.note), t, e.laut, bus);
      break;
    case 'zupf':
      for (const n of e.noten) ton(midiFrequenz(n), t, 0.18, { typ: 'triangle', laut: e.laut, bus });
      break;
    case 'flaeche':
      for (const n of e.noten)
        ton(midiFrequenz(n), t, e.dauer * schlag, {
          typ: 'triangle',
          laut: e.laut,
          attack: 0.3,
          bus,
          filter: 'lowpass',
          ff: 900,
        });
      break;
    case 'spieluhr':
      spieluhr(midiFrequenz(e.note), t, e.laut, bus);
      break;
    case 'glocke':
      ton(midiFrequenz(e.note), t, Math.max(0.22, e.dauer * schlag * 1.2), {
        typ: 'sine',
        laut: e.laut,
        bus,
      });
      ton(midiFrequenz(e.note) * 2, t, 0.25, { typ: 'sine', laut: e.laut * 0.35, bus });
      ton(midiFrequenz(e.note) * 3.01, t, 0.12, { typ: 'sine', laut: e.laut * 0.15, bus });
      break;
    case 'schelle':
      schelle(t, e.laut, bus);
      break;
  }
}

// Läuft alle 50 ms und plant Musik und Umgebungsgeräusche für die nächsten 200 ms.
function klangPlaner() {
  const ctx = klang.ctx;
  if (!ctx) return;
  const bis = ctx.currentTime + 0.2;
  const m = klang.musik;
  if (m) {
    const st = m.stueck;
    const schlag = 60 / st.bpm;
    for (let sicherung = 0; sicherung < 200; sicherung++) {
      const e = st.ereignisse[m.index];
      const t = m.start + (m.runde * st.laenge + e.zeit) * schlag;
      if (t > bis) break;
      if (t > ctx.currentTime - 0.05) spieleEreignis(e, t, schlag);
      m.index++;
      if (m.index >= st.ereignisse.length) {
        m.index = 0;
        m.runde++;
      }
    }
  }
  umgebungPlaner(ctx.currentTime);
}

// ---------------------------------------------------------------- Umgebungsgeräusche je Schauplatz

const UMGEBUNG = {
  dorf: {
    wind: 0.05,
    windFreq: 500,
    zufall: [
      ['schellenFern', 0.08],
      ['hund', 0.02],
    ],
  },
  markt: {
    wind: 0.02,
    windFreq: 400,
    gemurmel: 0.05,
    zufall: [
      ['klingeln', 0.3],
      ['lachen', 0.08],
    ],
  },
  werkstatt: {
    feuer: 0.05,
    zufall: [
      ['hammer', 0.6],
      ['knarren', 0.06],
      ['klingeln', 0.08],
    ],
  },
  wald: {
    wind: 0.06,
    windFreq: 380,
    zufall: [
      ['eule', 0.05],
      ['schneeFaellt', 0.12],
      ['vogel', 0.05],
    ],
  },
  nordpol: {
    wind: 0.1,
    windFreq: 650,
    zufall: [
      ['eis', 0.1],
      ['schellenFern', 0.04],
    ],
  },
  burg: {
    wind: 0.05,
    windFreq: 450,
    feuer: 0.035,
    zufall: [
      ['glockeFern', 0.03],
      ['fahne', 0.1],
    ],
  },
};

function umgebungStart(art) {
  klang.wunschUmgebung = art;
  if (!klang.ctx) return;
  umgebungStopp(true);
  const def = UMGEBUNG[art];
  if (!def) return;
  const ctx = klang.ctx;
  const knoten = [];
  const schleife = (filterTyp, freq, q, laut, lfoFreq) => {
    const src = ctx.createBufferSource();
    src.buffer = klang.rauschen;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = filterTyp;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = laut;
    const lfo = ctx.createOscillator();
    const lg = ctx.createGain();
    lfo.frequency.value = lfoFreq;
    lg.gain.value = laut * 0.8;
    lfo.connect(lg).connect(g.gain);
    const lfo2 = ctx.createOscillator();
    const lg2 = ctx.createGain();
    lfo2.frequency.value = lfoFreq * 0.7;
    lg2.gain.value = freq * 0.35;
    lfo2.connect(lg2).connect(f.frequency);
    src.connect(f).connect(g).connect(klang.umgebungBus);
    src.start();
    lfo.start();
    lfo2.start();
    knoten.push(src, lfo, lfo2);
  };
  if (def.wind) schleife('lowpass', def.windFreq, 0.7, def.wind, 0.11);
  if (def.gemurmel) schleife('bandpass', 700, 2.5, def.gemurmel, 0.6);
  if (def.feuer) schleife('lowpass', 300, 0.5, def.feuer, 0.4);
  klang.umgebung = { art, def, knoten, letzte: ctx.currentTime };
}

function umgebungStopp(intern) {
  if (!intern) klang.wunschUmgebung = null;
  if (!klang.umgebung) return;
  for (const k of klang.umgebung.knoten)
    try {
      k.stop();
    } catch (e) {}
  klang.umgebung = null;
}

function umgebungPlaner(jetzt) {
  const u = klang.umgebung;
  if (!u || !daten.einstellungen.umgebung) return;
  const dt = Math.min(0.5, jetzt - u.letzte);
  u.letzte = jetzt;
  if (u.def.feuer && Math.random() < dt * 9) {
    rauschen(jetzt + Math.random() * 0.05, 0.015, {
      filter: 'highpass',
      ff: 2500,
      laut: 0.02 + Math.random() * 0.03,
      bus: klang.umgebungBus,
    });
  }
  for (const [art, rate] of u.def.zufall) if (Math.random() < rate * dt) umgebungsEreignis(art, jetzt + 0.05);
}

function umgebungsEreignis(art, t) {
  const bus = klang.umgebungBus;
  const r = Math.random;
  switch (art) {
    case 'schellenFern':
      for (let i = 0; i < 10; i++) schelle(t + i * 0.13 + r() * 0.02, 0.02 * (1 - i / 12), bus);
      break;
    case 'hund':
      for (let i = 0; i < 2; i++)
        ton(420, t + i * 0.25, 0.08, {
          typ: 'sawtooth',
          bis: 300,
          laut: 0.03,
          filter: 'bandpass',
          ff: 900,
          bus,
        });
      break;
    case 'klingeln':
      ton(midiFrequenz(84 + Math.floor(r() * 12)), t, 0.4, { laut: 0.02, bus });
      break;
    case 'lachen':
      for (let i = 0; i < 4; i++)
        ton(260 + r() * 80, t + i * 0.12, 0.07, {
          typ: 'sawtooth',
          laut: 0.018,
          filter: 'bandpass',
          ff: 1100,
          bus,
        });
      break;
    case 'hammer':
      for (let i = 0; i < 1 + Math.floor(r() * 3); i++) {
        ton(900 + r() * 400, t + i * 0.22, 0.05, {
          typ: 'square',
          laut: 0.025,
          filter: 'bandpass',
          ff: 1800,
          bus,
        });
        rauschen(t + i * 0.22, 0.04, { filter: 'bandpass', ff: 2500, laut: 0.04, bus });
      }
      break;
    case 'knarren':
      ton(90, t, 0.5, { typ: 'sawtooth', bis: 70, laut: 0.03, filter: 'bandpass', ff: 600, q: 6, bus });
      break;
    case 'eule':
      ton(380, t, 0.3, { bis: 330, laut: 0.04, bus });
      ton(380, t + 0.5, 0.45, { bis: 320, laut: 0.035, bus, vibrato: 6 });
      break;
    case 'vogel':
      for (let i = 0; i < 3; i++) ton(2600 + r() * 600, t + i * 0.1, 0.05, { bis: 3400, laut: 0.012, bus });
      break;
    case 'schneeFaellt':
      rauschen(t, 0.5, { filter: 'lowpass', ff: 1200, ffBis: 300, laut: 0.05, bus });
      break;
    case 'eis':
      ton(70 + r() * 40, t, 0.7, { typ: 'sawtooth', bis: 45, laut: 0.035, filter: 'lowpass', ff: 400, bus });
      break;
    case 'glockeFern':
      glocke(196, t, 0.03, bus, 1.5);
      break;
    case 'fahne':
      rauschen(t, 0.35, { filter: 'bandpass', ff: 800, q: 0.8, laut: 0.03, bus });
      break;
  }
}

// ---------------------------------------------------------------- Spielgeräusche

const sfx = {
  t: () => (klang.ctx ? klang.ctx.currentTime + 0.005 : 0),
  wurf() {
    const t = this.t();
    if (!t) return;
    rauschen(t, 0.14, { filter: 'bandpass', ff: 2500, ffBis: 600, q: 1.2, laut: 0.12 });
  },
  platsch() {
    const t = this.t();
    if (!t) return;
    rauschen(t, 0.12, { filter: 'lowpass', ff: 1400, ffBis: 300, laut: 0.25 });
    ton(110, t, 0.08, { bis: 60, laut: 0.15 });
  },
  treffer(typ) {
    const t = this.t();
    if (!t) return;
    rauschen(t, 0.08, { filter: 'lowpass', ff: 1800, ffBis: 400, laut: 0.25 });
    const h = 0.9 + Math.random() * 0.3;
    switch (typ) {
      case 'wichtel':
      case 'flink':
      case 'flieger':
        ton(650 * h, t + 0.04, 0.28, { typ: 'triangle', bis: 1300 * h, gleit: 0.1, laut: 0.12, vibrato: 14 });
        ton(1300 * h, t + 0.16, 0.2, { typ: 'triangle', bis: 500 * h, laut: 0.08 });
        break;
      case 'gold':
        for (let i = 0; i < 6; i++) glocke(midiFrequenz(84 + [0, 4, 7, 12, 16, 19][i]), t + i * 0.06, 0.07);
        break;
      case 'muffel':
        ton(160, t + 0.03, 0.4, { typ: 'sawtooth', bis: 90, laut: 0.1, filter: 'bandpass', ff: 700, q: 3 });
        rauschen(t + 0.05, 0.3, { filter: 'bandpass', ff: 600, laut: 0.06 });
        break;
      case 'schneemann':
        rauschen(t, 0.35, { filter: 'lowpass', ff: 700, ffBis: 200, laut: 0.25 });
        ton(300, t + 0.05, 0.15, { bis: 150, laut: 0.06 });
        break;
      case 'rentier':
        ton(320, t + 0.03, 0.35, { typ: 'square', bis: 230, laut: 0.07, filter: 'bandpass', ff: 1200, q: 4 });
        this.minus();
        break;
      case 'weihnachtsmann':
        for (let i = 0; i < 2; i++)
          ton(120, t + 0.05 + i * 0.22, 0.15, {
            typ: 'sawtooth',
            bis: 100,
            laut: 0.14,
            filter: 'bandpass',
            ff: 550,
            q: 2,
          });
        ton(140, t + 0.5, 0.35, { typ: 'sawtooth', bis: 220, laut: 0.12, filter: 'bandpass', ff: 650, q: 2 });
        this.minus();
        break;
      case 'geschenk':
        ton(700, t, 0.12, { bis: 120, laut: 0.2 });
        for (let i = 0; i < 4; i++) glocke(midiFrequenz(88 + i * 3), t + 0.05 + i * 0.05, 0.04);
        break;
      case 'zeit':
        for (let i = 0; i < 5; i++) glocke(midiFrequenz(79 + [0, 4, 7, 11, 14][i]), t + i * 0.07, 0.06);
        break;
    }
  },
  minus() {
    const t = this.t();
    if (!t) return;
    ton(392, t + 0.1, 0.22, { typ: 'triangle', laut: 0.12 });
    ton(330, t + 0.34, 0.4, { typ: 'triangle', bis: 300, laut: 0.12, vibrato: 5 });
  },
  nachladen() {
    const t = this.t();
    if (!t) return;
    for (let i = 0; i < 3; i++)
      rauschen(t + i * 0.12, 0.08, { filter: 'bandpass', ff: 1200 + i * 300, q: 0.8, laut: 0.12 });
  },
  leer() {
    const t = this.t();
    if (!t) return;
    ton(1200, t, 0.02, { typ: 'square', laut: 0.05 });
    ton(900, t + 0.06, 0.02, { typ: 'square', laut: 0.04 });
  },
  kombo(stufe) {
    const t = this.t();
    if (!t) return;
    const basis = 72 + Math.min(stufe, 6) * 2;
    [0, 4, 7, 12].forEach((s, i) =>
      ton(midiFrequenz(basis + s), t + i * 0.05, 0.18, { typ: 'triangle', laut: 0.08 }),
    );
  },
  glocke() {
    const t = this.t();
    if (!t) return;
    for (let i = 0; i < 4; i++) glocke(i % 2 ? 247 : 196, t + i * 0.7, 0.2, klang.sfxBus, 2.2);
  },
  zauber() {
    const t = this.t();
    if (!t) return;
    for (let i = 0; i < 10; i++)
      glocke(midiFrequenz(76 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 24][i]), t + i * 0.05, 0.045);
  },
  geheimnis() {
    const t = this.t();
    if (!t) return;
    [0, 7, 12, 16, 19, 24].forEach((s, i) => glocke(midiFrequenz(81 + s), t + i * 0.06, 0.05));
  },
  kamin() {
    const t = this.t();
    if (!t) return;
    rauschen(t, 0.4, { filter: 'lowpass', ff: 500, laut: 0.12 });
    ton(500, t + 0.25, 0.2, { typ: 'triangle', bis: 1100, laut: 0.08, vibrato: 10 });
  },
  muffelWurf() {
    const t = this.t();
    if (!t) return;
    for (let i = 0; i < 3; i++)
      ton(220 - i * 20, t + i * 0.1, 0.08, { typ: 'sawtooth', laut: 0.06, filter: 'bandpass', ff: 900 });
    rauschen(t + 0.35, 0.2, { filter: 'lowpass', ff: 900, laut: 0.3 });
  },
  piep(hoch) {
    const t = this.t();
    if (!t) return;
    ton(hoch ? 1046 : 660, t, hoch ? 0.35 : 0.12, { typ: 'triangle', laut: 0.12 });
  },
  ende() {
    const t = this.t();
    if (!t) return;
    [67, 72, 76, 79, 84].forEach((n, i) => glocke(midiFrequenz(n), t + i * 0.11, 0.08));
  },
  klick() {
    const t = this.t();
    if (!t) return;
    ton(880, t, 0.04, { typ: 'triangle', laut: 0.05 });
  },
  erfolg() {
    const t = this.t();
    if (!t) return;
    [72, 76, 79, 84, 88].forEach((n, i) => glocke(midiFrequenz(n), t + i * 0.08, 0.06));
  },
};
