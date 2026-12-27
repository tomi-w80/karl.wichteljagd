'use strict';
/* Rundenablauf und Spielmodi: Klassisch, Endlos, Weihnachtsmissionen, Duell und Training.
 * neueRunde() startet eine Runde (mit Countdown), rundeSchritt() läuft in jedem Bild,
 * rundeBeenden() wertet aus und öffnet danach den Ergebnisbildschirm (11-menue.js). */

let duell = null; // { namen: [a, b], punkte: [p1, p2], index, szene, stufe, seed }

function neueRunde(o) {
  const modus = o.modus || 'klassisch';
  const mission = o.mission ? MISSIONEN.find((m) => m.id === o.mission) : null;
  const szene = mission
    ? mission.szene
    : !o.szene || String(o.szene).startsWith('zufall')
      ? zufallsSzene(o.szene)
      : o.szene;
  const stufe = mission ? mission.stufe : o.stufe || 'normal';
  const seed = o.seed || (Math.random() * 2 ** 32) >>> 0;
  const dauer = mission ? mission.dauer : modus === 'endlos' ? ENDLOS_START : RUNDENZEIT;
  const r = {
    modus,
    szene,
    stufe,
    stufeDef: SCHWIERIGKEITEN[stufe],
    mission,
    zeitlimit: modus !== 'training',
    dauer,
    rest: modus === 'training' ? Infinity : dauer,
    laufzeit: 0,
    punkte: 0,
    schuesse: 0,
    treffer: 0,
    trefferGesamt: 0,
    kombo: 0,
    maxKombo: 0,
    minus: false,
    zaehler: {},
    wichtel: 0,
    geheim: {},
    munition: MUNITION,
    ladenT: 0,
    leerHinweis: 0,
    endlosStufe: 1,
    tempoFaktor: 1,
    seed,
    spawnRng: erzeugeZufall(seed),
    spawnT: 0.6,
    duellName: o.duellName || '',
    beendet: false,
    grund: null,
    endeT: 0,
    neueErfolge: [],
  };
  zufall = erzeugeZufall(seed ^ 0x5bd1e995);
  ladeSzene(szene);
  spiel.runde = r;
  spiel.zustand = 'countdown';
  spiel.countdown = 3;
  spiel.banner = null;
  daten.statistik.schauplaetze[szene] = true;
  daten.letzteWahl = { szene: o.szene || szene, stufe };
  speichere();
  musikStart(aktuelleSaison() === 'winter' ? 'spiel' : 'spiel-' + aktuelleSaison());
  sfx.piep(false);
  oberflaecheImSpiel(true);
  return r;
}

function rundeSchritt(dt) {
  const r = spiel.runde;
  if (!r) return;
  if (r.leerHinweis > 0) r.leerHinweis = Math.max(0, r.leerHinweis - dt * 1.5);
  if (r.ladenT > 0) {
    r.ladenT -= dt;
    if (r.ladenT <= 0) {
      r.ladenT = 0;
      r.munition = MUNITION;
    }
  }
  if (spiel.zustand === 'countdown') {
    const vorher = Math.ceil(spiel.countdown);
    spiel.countdown -= dt;
    if (Math.ceil(spiel.countdown) !== vorher && spiel.countdown > 0) sfx.piep(false);
    if (spiel.countdown <= 0) {
      spiel.zustand = 'laeuft';
      sfx.piep(true);
      spiel.banner = { text: 'Los!', t: 0, dauer: 0.8, gross: 80, y: H / 2 - 20 };
    }
    return;
  }
  if (spiel.zustand === 'laeuft') {
    r.laufzeit += dt;
    if (r.zeitlimit) r.rest -= dt;
    if (r.modus === 'endlos') {
      const st = 1 + Math.floor(r.laufzeit / ENDLOS_STUFENDAUER);
      if (st !== r.endlosStufe) {
        r.endlosStufe = st;
        r.tempoFaktor = 1 + (st - 1) * 0.09;
        spiel.banner = { text: 'Stufe ' + st + '!', t: 0, dauer: 1.4, farbe: '#9be7ff' };
        sfx.kombo(st);
      }
    }
    r.spawnT -= dt;
    if (r.spawnT <= 0) {
      const takt =
        r.stufeDef.takt * (r.modus === 'endlos' ? Math.max(0.5, 1 - (r.endlosStufe - 1) * 0.07) : 1);
      r.spawnT = zw(0.38, 0.95, r.spawnRng) * takt;
      const grenze = 11 + Math.min(6, r.endlosStufe - 1);
      if (aktiveFigurenZahl() < grenze) figurErscheinen(r.spawnRng, r, r.stufeDef);
    }
    if (r.zeitlimit && r.rest <= 0) {
      r.rest = 0;
      const status = r.mission ? missionStatus(r) : null;
      rundeBeenden(r.mission ? (status === 'geschafft' ? 'geschafft' : 'verfehlt') : 'zeit');
    }
  } else if (spiel.zustand === 'ende') {
    r.endeT += dt;
    if (r.endeT > 1.8 && !r.ergebnisGezeigt) {
      r.ergebnisGezeigt = true;
      zeigeErgebnis();
    }
  }
}

// Nach jedem Treffer: Missionen prüfen, Erfolge prüfen
function rundeNachTreffer(r) {
  if (r.demo) return;
  if (r.mission && spiel.zustand === 'laeuft') {
    const st = missionStatus(r);
    if (st === 'geschafft' && r.erfuelltRest === undefined) r.erfuelltRest = r.rest;
    if (st === 'verfehlt') rundeBeenden('verfehlt');
    else if (st === 'geschafft' && !r.mission.ziele.some((z) => z.art === 'ohne')) rundeBeenden('geschafft');
  }
  r.neueErfolge.push(...pruefeErfolge());
}

// ---------------------------------------------------------------- Missionen

function zielStand(z, r) {
  const n = (wert) => ({ erfuellt: wert >= z.n, text: Math.min(wert, z.n) + '/' + z.n });
  switch (z.art) {
    case 'wichtel':
      return n(r.wichtel);
    case 'typ':
      return n(r.zaehler[z.typ] || 0);
    case 'punkte':
      return { erfuellt: r.punkte >= z.n, text: zahl(Math.min(r.punkte, z.n)) + '/' + zahl(z.n) };
    case 'kombo':
      return n(r.maxKombo);
    case 'geheimnis':
      return z.n > 1 ? n(r.geheim[z.typ] || 0) : { erfuellt: (r.geheim[z.typ] || 0) >= 1 };
    case 'quote': {
      const quote = r.schuesse ? r.trefferGesamt / r.schuesse : 0;
      return {
        erfuellt: r.trefferGesamt >= z.n && quote >= z.quote,
        text: r.trefferGesamt + '/' + z.n + ', ' + Math.round(quote * 100) + ' %',
      };
    }
    case 'ohne': {
      const verletzt = (r.zaehler[z.typ] || 0) > 0;
      return { erfuellt: !verletzt, verletzt };
    }
  }
  return { erfuellt: false };
}

function missionStatus(r) {
  let alle = true;
  for (const z of r.mission.ziele) {
    const s = zielStand(z, r);
    if (s.verletzt) return 'verfehlt';
    if (!s.erfuellt) alle = false;
  }
  return alle ? 'geschafft' : 'offen';
}

// Jede Jahreszeit hat ihre eigene Reihe: die erste Mission ist offen, jede weitere nach der vorherigen derselben Saison
function missionFreigeschaltet(i) {
  const saison = missionSaison(MISSIONEN[i]);
  for (let k = i - 1; k >= 0; k--)
    if (missionSaison(MISSIONEN[k]) === saison) return !!daten.missionen[MISSIONEN[k].id];
  return true;
}

function missionSterne(r) {
  if (r.grund !== 'geschafft') return 0;
  // Sterne nach der Restzeit, als alle Ziele erreicht waren ("ohne"-Ziele gelten bis zum Schluss)
  const anteil = (r.erfuelltRest !== undefined ? r.erfuelltRest : r.rest) / r.dauer;
  return anteil >= 0.4 ? 3 : anteil >= 0.15 ? 2 : 1;
}

// ---------------------------------------------------------------- Rundenende

function rundeBeenden(grund) {
  const r = spiel.runde;
  if (!r || r.beendet) return;
  r.beendet = true;
  r.grund = grund;
  r.endeT = 0;
  spiel.zustand = 'ende';
  const texte = {
    zeit: ['Zeit ist um!', '#ffffff'],
    geschafft: ['Mission erfüllt!', '#a5ff9e'],
    verfehlt: ['Mission verfehlt', '#ff8a80'],
    training: ['Training beendet', '#c8e6c9'],
  };
  const [text, farbe] = texte[grund] || texte.zeit;
  spiel.banner = { text, t: 0, dauer: 1.9, gross: 52, farbe, y: H / 2 - 30 };
  sfx.ende();
  const st = daten.statistik;
  if (r.modus !== 'training') {
    st.runden++;
    if (!r.minus && r.punkte >= 100 && (grund === 'zeit' || grund === 'geschafft')) st.ohneMinus++;
  }
  if (r.mission) {
    r.sterne = missionSterne(r);
    if (r.sterne > (daten.missionen[r.mission.id] || 0)) daten.missionen[r.mission.id] = r.sterne;
    st.missionenFertig = MISSIONEN.filter(
      (m) => missionSaison(m) === 'winter' && daten.missionen[m.id],
    ).length;
    st.saisonMissionenFertig = MISSIONEN.filter(
      (m) => missionSaison(m) !== 'winter' && daten.missionen[m.id],
    ).length;
  }
  if (r.modus === 'duell' && duell) duell.punkte[duell.index] = r.punkte;
  r.neueErfolge.push(...pruefeErfolge());
  speichere();
  oberflaecheImSpiel(false);
}

// ---------------------------------------------------------------- Pause und Menü

let zustandVorPause = 'laeuft';

function pausieren() {
  if (spiel.zustand !== 'laeuft' && spiel.zustand !== 'countdown') return;
  zustandVorPause = spiel.zustand;
  spiel.zustand = 'pause';
  spiel.tasten.links = spiel.tasten.rechts = false;
  spiel.touchFinger.clear();
  spiel.touchScroll = 0;
  klangDaempfen(true);
  zeigePause();
}

function weiterspielen() {
  if (spiel.zustand !== 'pause') return;
  spiel.zustand = zustandVorPause;
  spiel.letzte = 0;
  klangDaempfen(false);
  uiVerbergen();
  oberflaecheImSpiel(true);
}

function zumMenue() {
  speichere();
  spiel.runde = null;
  duell = null;
  spiel.zustand = 'menue';
  zufall = erzeugeZufall(Date.now());
  ladeSzene(zufallsSzene('zufall-' + aktuelleSaison()));
  klangDaempfen(false);
  musikStart('menue');
  oberflaecheImSpiel(false);
  zeigeHauptmenue();
}

// ---------------------------------------------------------------- Duell

function starteDuell(namen, szene, stufe) {
  const sz = String(szene).startsWith('zufall') ? zufallsSzene(szene) : szene;
  duell = {
    namen: namen.map((n, i) => (n || '').trim() || 'Spieler ' + (i + 1)),
    punkte: [null, null],
    index: 0,
    szene: sz,
    stufe,
    seed: (Math.random() * 2 ** 32) >>> 0,
  };
  duellRunde();
}

function duellRunde() {
  neueRunde({
    modus: 'duell',
    szene: duell.szene,
    stufe: duell.stufe,
    seed: duell.seed,
    duellName: duell.namen[duell.index],
  });
}
