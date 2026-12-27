'use strict';
/* Speicher: Einstellungen, Bestenliste, Statistik, Erfolge und Missionsfortschritt im localStorage.
 * Alles liegt in einem Objekt unter SPEICHER_SCHLUESSEL. Neue Felder bekommen über standardDaten()
 * Standardwerte; vorhandene Felder werden nie umbenannt, damit alte Spielstände weiter funktionieren. */

function standardDaten() {
  return {
    version: 1,
    einstellungen: {
      musik: 0.55,
      effekte: 0.85,
      umgebung: true,
      schnee: 'normal', // wenig | normal | viel
      vibration: true,
      nachladenLinks: false, // Nachladeknopf auf Touchgeräten links statt rechts
      figuren3d: true, // in Blender gerenderte Figuren statt der gezeichneten Vektorfiguren
    },
    name: '',
    letzteWahl: { szene: 'dorf', stufe: 'normal' },
    bestenliste: {}, // "klassisch-normal": [{ name, punkte, szene, datum }]
    statistik: {
      runden: 0,
      wichtel: 0,
      treffer: {},
      geheimnisse: {},
      bestePunkte: 0,
      ohneMinus: 0,
      maxKombo: 0,
      schauplaetze: {},
      missionenFertig: 0,
      saisonMissionenFertig: 0,
    },
    erfolge: {}, // id: Datum
    missionen: {}, // id: Sterne (1–3)
  };
}

// Ergänzt fehlende Felder rekursiv mit Standardwerten (für ältere oder beschädigte Spielstände).
function ergaenzeDaten(d, standard) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return standard;
  for (const k in standard) {
    const sv = standard[k];
    if (
      !(k in d) ||
      typeof d[k] !== typeof sv ||
      (sv && typeof sv === 'object' && Array.isArray(sv) !== Array.isArray(d[k]))
    )
      d[k] = sv;
    else if (sv && typeof sv === 'object' && !Array.isArray(sv) && Object.keys(sv).length)
      ergaenzeDaten(d[k], sv);
  }
  return d;
}

function ladeDaten() {
  try {
    const roh = localStorage.getItem(SPEICHER_SCHLUESSEL);
    if (!roh) return standardDaten();
    return ergaenzeDaten(JSON.parse(roh), standardDaten());
  } catch (e) {
    return standardDaten();
  }
}

let daten = ladeDaten();

function speichere() {
  try {
    localStorage.setItem(SPEICHER_SCHLUESSEL, JSON.stringify(daten));
  } catch (e) {
    /* Speicher voll oder gesperrt (privater Modus) – das Spiel läuft trotzdem */
  }
}

// ---------------------------------------------------------------- Bestenliste

const BESTENLISTE_PLAETZE = 10;
const bestenlistenSchluessel = (modus, stufe) => modus + '-' + stufe;

function bestenliste(modus, stufe) {
  return daten.bestenliste[bestenlistenSchluessel(modus, stufe)] || [];
}

// Platz (1–10), den diese Punktzahl erreichen würde, sonst 0.
function bestenlistenPlatz(modus, stufe, punkte) {
  if (!MODI[modus] || !MODI[modus].bestenliste || punkte <= 0) return 0;
  const liste = bestenliste(modus, stufe);
  let platz = liste.findIndex((e) => punkte > e.punkte);
  if (platz < 0) platz = liste.length;
  return platz < BESTENLISTE_PLAETZE ? platz + 1 : 0;
}

function bestenlisteEintragen(modus, stufe, eintrag) {
  const platz = bestenlistenPlatz(modus, stufe, eintrag.punkte);
  if (!platz) return 0;
  const k = bestenlistenSchluessel(modus, stufe);
  const liste = (daten.bestenliste[k] = bestenliste(modus, stufe).slice());
  liste.splice(platz - 1, 0, {
    name: String(eintrag.name || 'Wichteljäger').slice(0, 16),
    punkte: Math.round(eintrag.punkte),
    szene: eintrag.szene || '',
    datum: eintrag.datum || new Date().toISOString().slice(0, 10),
  });
  liste.length = Math.min(liste.length, BESTENLISTE_PLAETZE);
  speichere();
  return platz;
}

// ---------------------------------------------------------------- Sichern und Wiederherstellen

function datenAlsText() {
  return JSON.stringify({ spiel: 'wichteljagd', gespeichert: new Date().toISOString(), daten }, null, 1);
}

function datenHerunterladen() {
  const blob = new Blob([datenAlsText()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'wichteljagd-spielstand-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// Liefert true, wenn der Text ein gültiger Wichteljagd-Spielstand war.
function datenImportieren(text) {
  let obj;
  try {
    obj = JSON.parse(text);
  } catch (e) {
    return false;
  }
  if (!obj || obj.spiel !== 'wichteljagd' || !obj.daten || typeof obj.daten !== 'object') return false;
  daten = ergaenzeDaten(obj.daten, standardDaten());
  speichere();
  return true;
}

function datenZuruecksetzen() {
  const behalten = daten.einstellungen;
  daten = standardDaten();
  daten.einstellungen = behalten;
  speichere();
}
