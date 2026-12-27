# Aufbau der Wichteljagd

Die Wichteljagd ist eine Web-App aus reinem HTML, CSS und JavaScript. Es gibt keinen Build-Schritt und kein
Framework: `dist/` wird genau so ausgeliefert, wie es im Repository liegt.

## Verzeichnisse

```
dist/                     ← wird ausgeliefert (Docker-Image, Webserver)
  index.html              ← Leinwand, Oberflächen-Ebene, lädt die Skripte in fester Reihenfolge
  style.css               ← Menüs, Tafeln, Knöpfe (das Spiel selbst wird auf die Leinwand gezeichnet)
  sw.js                   ← Service Worker (Offline-Modus)
  manifest.webmanifest, icon-*.png
  js/01-…13-*.js          ← Spielcode, Nummer = Ladereihenfolge
  sprites/                ← in Blender gerenderte Figuren und Requisiten (generiert, siehe blender/README.md)
blender/                  ← Blender-Skripte, die sprites/ erzeugen
tests/                    ← Node-Tests, laufen ohne Browser
deploy/                   ← Server-Betrieb (nginx, Docker Compose, Watchtower, Caddy)
.github/workflows/        ← Tests + Docker-Image bei jeder Änderung auf main
```

## Wie der Code zusammenspielt

Alle Skripte sind klassische `<script>`-Dateien und teilen sich einen gemeinsamen globalen Bereich.
Eine Datei verwendet nur, was in Dateien mit kleinerer Nummer steht; innerhalb von Funktionskörpern
darf sie auch spätere Funktionen aufrufen (die existieren dann bereits). `13-start.js` startet alles.

- **Spielzustand:** das Objekt `spiel` (`08-spiel.js`) – Szene, Kamera, Figuren, Partikel, Eingabe und die
  laufende Runde `spiel.runde` (angelegt von `neueRunde` in `09-modi-und-missionen.js`).
  `spiel.zustand` ist `menue`, `countdown`, `laeuft`, `pause` oder `ende`.
- **Gespeicherte Daten:** `daten` (`02-speicher.js`) im `localStorage` unter `wichteljagd-v1`: Einstellungen,
  Bestenliste, Statistik, Erfolge, Missionssterne. Neue Felder in `standardDaten()` ergänzen – `ergaenzeDaten`
  füllt sie bei älteren Spielständen automatisch auf. Vorhandene Felder nie umbenennen.
- **Koordinaten:** Die Spielwelt ist 2400 Einheiten breit und 540 hoch. Sichtbar sind 540 Einheiten Höhe und je
  nach Bildschirm 720–1300 Einheiten Breite (`spiel.W`). `spiel.kamera` ist der linke Rand des Ausschnitts.
- **Bildebenen:** Jede Szene besteht aus Himmel (fest), fernen Bergen, Mittelgrund und Boden, die sich
  unterschiedlich schnell verschieben (`PARALLAXE` in `06-szenen.js`). Die Ebenen werden beim Laden einmal in
  Zwischenbilder gezeichnet. Requisiten (Häuser, Bäume, Stände …) werden einzeln gezeichnet und zusammen mit
  den Figuren nach ihrer Fußhöhe (`sortY`) sortiert – was weiter unten steht, ist vorne.
- **Verstecken und Treffen:** Jedes Requisit hat eine Maske seiner Form. Ein Wurf prüft von vorn nach hinten
  (`trefferSuchen`), ob er zuerst eine Figur, eine versteckte Überraschung oder ein Requisit trifft. Figuren,
  die hinter etwas hervorschauen, werden zusätzlich auf den sichtbaren Bereich zugeschnitten (`clip`).
- **3D-Grafik:** Figuren und einfache Requisiten gibt es zusätzlich als in Blender gerenderte Bilder
  (`dist/sprites/`, erzeugt von `blender/`). `zeichneFigur` und die betroffenen `prop…`-Funktionen zeichnen
  das Bild, solange es geladen und die Einstellung `figuren3d` an ist, sonst die Vektorgrafik. Spiellogik,
  Trefferflächen und Masken sind davon unabhängig. Details in [`blender/README.md`](blender/README.md).
- **Zufall:** Im Duell bekommen beide Spieler denselben Startwert (`seed`), dadurch ähneln sich die Runden stark.

## Die Dateien

| Nr. | Datei | Inhalt |
| --- | --- | --- |
| 01 | `grunddaten.js` | Konstanten, Hilfsfunktionen, Figuren und Punkte, Schauplätze, Schwierigkeitsgrade, Spielmodi, Missionen, Erfolge – reine Daten |
| 02 | `speicher.js` | Spielstand laden/speichern, Bestenliste, Export/Import |
| 03 | `audio.js` | Musik, Umgebungsgeräusche und Effekte, alles per Web Audio erzeugt (keine Tondateien) |
| 04 | `zeichnen.js` | Comic-Zeichenhelfer und alle Requisiten (`propHaus`, `propTanne`, `propMarktstand` …) |
| 05 | `figuren-grafik.js` | Zeichnungen der Figuren mit allen Posen (`zeichneFigur`); Blender-Bilder laden und auswählen (`spriteFigur`, `spriteBild`) |
| 06 | `szenen.js` | Die sechs Winter-Schauplätze (`SZENEN_BAU`), Bildebenen, Masken, Geheimnisse, Vorschaubilder |
| 06 | `szenen-jahreszeiten.js` | Landschaften ohne Schnee, Requisiten und die acht Schauplätze von Ostern, Frühling, Sommer und Herbst |
| 07 | `figuren.js` | Erscheinen, Verhalten (laufen, gucken, fliegen, Schlitten, Fallschirm …), Trefferflächen, Reaktionen |
| 08 | `spiel.js` | Spielzustand, Eingabe (Maus, Touch, Tastatur), Werfen, Punkte, Kombo, Geheimnisse, Zeichnen, Anzeige |
| 09 | `modi-und-missionen.js` | Runden, Endlos-Stufen, Missionsziele und Sterne, Rundenende, Pause, Duell |
| 10 | `erfolge.js` | Erfolge prüfen und melden |
| 11 | `menue.js` | Alle Menüs und Bildschirme (HTML-Oberfläche über der Leinwand), Impressum |
| 12 | `installation.js` | App installieren, Service Worker registrieren, Online/Offline-Hinweise |
| 13 | `start.js` | `spielStarten()` – richtet alles ein und startet die Spielschleife |

## Häufige Erweiterungen

**Neue Figur:** In `01-grunddaten.js` bei `FIGUREN`, `FIGUREN_REIHENFOLGE` und `ERSCHEINEN` eintragen, in
`05-figuren-grafik.js` eine Zeichenfunktion schreiben und in `zeichneFigur` aufnehmen, in `07-figuren.js`
`TREFFERBOX`, `FIGUR_HOEHE` und das Verhalten in `waehleVerhalten` ergänzen. Für die 3D-Grafik zusätzlich
ein Modell in `blender/figuren.py` anlegen und `blender/alle_rendern.sh` ausführen.

**Neuer Schauplatz:** In `SCHAUPLAETZE` eintragen und in `06-szenen.js` eine Funktion in `SZENEN_BAU` anlegen.
Sie stellt Requisiten mit `stelle(prop, x, y, { geheim })` auf und liefert die Zeichenfunktionen der Bildebenen,
die Laufbahnen (`bahnen`) und Kennzeichen wie `nacht` oder `innen`. Eine Überraschung hängt an einem Requisit:
`stelle(propBusch(...), 900, 430, { geheim: { typ: 'geschenk', dx: 0, dy: -40 } })`.
Glocken, Weihnachtsbäume und Schornsteine werden automatisch aus den Requisiten erkannt.

**Jahreszeiten:** `SAISONS` in `01-grunddaten.js` beschreibt je Jahreszeit Name, Wurfgeschoss, Wetter und die
Figuren der neun Rollen (`figuren.wichtel`, `figuren.rentier` …: Name, Text, Bildname, Trefferbox `box`). Die
Spiellogik kennt nur die Rollen; Punkte und Verhalten bleiben gleich. Jeder Schauplatz hat in `SCHAUPLAETZE`
ein Feld `saison`. Beim Laden einer Szene setzt `stilSetzen` den Zeichenstil (Schnee oder nicht), und
`spritesLaden` lädt nur die Bild-Atlanten dieser Jahreszeit nach. `aktuelleSaison()` liefert die Jahreszeit der
geladenen Szene.

**Neue Mission:** In `MISSIONEN` anhängen. Zielarten: `wichtel`, `typ`, `punkte`, `kombo`, `geheimnis`,
`quote` und `ohne` (diese Figur darf nicht getroffen werden).

**Neuer Erfolg:** In `ERFOLGE` mit `ziel` und `wert(statistik)` eintragen; was gezählt werden soll, gehört in
`daten.statistik`.

## Tests

`tests/hilfen/geraet.cjs` bildet ein Browser-Gerät nach (Leinwand-Attrappe, `localStorage`, DOM-Platzhalter)
und lädt alle Skripte in der Reihenfolge aus `index.html`. `tests/hilfen/zielen.cjs` ist ein automatischer
Schütze, der sichtbare Figuren mit Pluspunkten anvisiert.

| Test | prüft |
| --- | --- |
| `automatischer-spieler.cjs` | alle Schauplätze und Modi durchspielen, Ergebnis, Bestenliste, Duell, Mission, Pause |
| `regeln-und-erfolge.cjs` | Punktetabelle, Kombo, Nachladen, Geheimnisse, Erfolge, Missionen, Spielstände |
| `schauplaetze.cjs` | alle 14 Orte, Verstecke, Überraschungen, Kamera, Handy-Größen |
| `offline-modus.cjs` | Service Worker: Offline-Vorrat vollständig, online frisch, offline aus dem Cache |
| `sprites.cjs` | Blender-Bilder: Daten und Atlanten stimmig, alle Posen vorhanden, Offline-Vorrat, Rückfall auf Vektorgrafik |
| `jahreszeiten.cjs` | Figuren, Bilder, Schauplätze, Missionen und Musik je Jahreszeit; je Jahreszeit eine Runde |
