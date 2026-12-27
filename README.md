# Wichteljagd – Version 1.0

Familienfreundliches Geschicklichkeitsspiel: In 90 Sekunden so viele Wichtel wie möglich mit Schneebällen
treffen – zu Weihnachten und, mit eigenen Figuren und Schauplätzen, auch zu Ostern, im Frühling, Sommer und Herbst. Das Spiel läuft im Browser (HTML, CSS und JavaScript), auf Handy und PC, und lässt sich
als Progressive Web App (PWA) installieren. Nach dem ersten Aufruf läuft es auch ohne Internetverbindung.

- **Aufbau des Codes und wie man ihn erweitert:** [`ARCHITEKTUR.md`](ARCHITEKTUR.md)
- **Betrieb auf dem eigenen Server:** [`deploy/README.md`](deploy/README.md)

## Was drin ist

- **6 Winter-Schauplätze:** Weihnachtsdorf, Weihnachtsmarkt, Werkstatt des Weihnachtsmanns, Tannenwald, Nordpol und
  geschmückte Burg. Die Landschaft lässt sich nach links und rechts schieben (mehrere Bildebenen mit Tiefenwirkung).
- **Jahreszeiten:** je zwei weitere Schauplätze für Ostern (Osterwiese, Hühnerhof), Frühling (Blumengarten,
  Blütenpark), Sommer (Sandstrand, Fischerhafen) und Herbst (Bunter Laubwald, Kürbisfeld). Jede Jahreszeit hat
  eigene Figuren in denselben Rollen und mit denselben Punkten (Osterhasen, Gartenzwerge, Krabben,
  Eichhörnchen …), ein eigenes Wurfgeschoss (Farbbälle, Blütenbälle, Wasserbomben, Laubbälle), eigenes Wetter,
  eigene Musik und Geräusche und je zwei Missionen. Beim Start wählt das Spiel die Jahreszeit nach dem Datum.
- **Figuren:** Wichtel (+10), schneller Wichtel (+25), fliegender Wichtel (+50), goldener Wichtel (+100),
  Weihnachtsmuffel (+30), Schneemann (+5), Geschenk am Fallschirm (+20), Rentier (−25), Weihnachtsmann (−50)
  und das seltene Zeitglöckchen (+10 Sekunden). Wichtel verstecken sich hinter Häusern, Bäumen, Ständen und Kisten.
- **Mechanik:** 8 Schneebälle, dann nachladen; Kombobonus bis ×3; getroffene Wichtel plumpsen in den Schnee
  oder laufen erschrocken davon; der Muffel bewirft die Sicht mit Schnee.
- **Spielmodi:** Klassisch, Endlos, Missionen (12 zu Weihnachten, je 2 in den anderen Jahreszeiten), Duell (zwei
  Spieler nacheinander) und Training.
- **Schwierigkeitsgrade:** Leicht, Normal, Schwer, Meister der Wichteljagd.
- **Versteckte Überraschungen:** Glocken läuten, Weihnachtsbäume zum Leuchten bringen, geheime Geschenke,
  Wichtel aus Schornsteinen locken, versteckte Bonuspunkte.
- **Erfolge, Bestenliste** (je Modus und Schwierigkeit) und **Einstellungen** (Lautstärke, Schneefall, Vibration …).
- **Grafik und Klang:** Figuren und viele Requisiten als 3D-Modelle, in Blender im Comic-Look gerendert
  (`blender/`, abschaltbar in den Einstellungen); Landschaften und Häuser als Vektorzeichnungen im Code. Eigene
  Musik und Geräusche, die der Browser zur Laufzeit erzeugt (Web Audio), es gibt keine Tondateien.

## Lokal starten

```sh
python3 -m http.server 8000 --directory dist
```

Anschließend http://localhost:8000 im Browser öffnen. Das Spiel selbst braucht keine Pakete.

## Auf dem eigenen Server (Docker)

Die App wird als Docker-Image `ghcr.io/tomi-w80/karl.wichteljagd` gebaut (GitHub Actions bei jeder Änderung auf
`main`) und auf dem Server von Watchtower automatisch aktualisiert.

```sh
docker build -t wichteljagd .
docker run --rm -p 8090:8088 wichteljagd
```

Danach http://localhost:8090 öffnen. Einrichtung mit HTTPS: [`deploy/README.md`](deploy/README.md).

## Impressum

Vor dem öffentlichen Betrieb in `dist/js/11-menue.js` ganz oben die Angaben in `IMPRESSUM` eintragen
(Name, Anschrift, Kontakt). Solange sie leer sind, zeigt das Spiel einen Hinweis statt eines Impressums.

## Projektstruktur

- `dist/`: die ausgelieferte App – `index.html`, `style.css`, `sw.js` (Offline-Modus), Manifest und Icons
- `dist/js/01-…13-*.js`: Spielcode, thematisch benannt; die Nummer ist die Ladereihenfolge (siehe `ARCHITEKTUR.md`)
- `tests/`: automatisierte Tests (Node.js, ohne Browser)
- `Dockerfile`, `deploy/`: Docker-Image (nginx), Server-Compose mit Watchtower und optionalem Caddy (HTTPS)
- `.github/workflows/docker.yml`: Tests, Image bauen und nach ghcr.io veröffentlichen

## Offline-Modus

Beim ersten Besuch legt `dist/sw.js` alle Spieldateien im Browser-Cache ab. Online werden die Dateien weiterhin
frisch geladen und die Offline-Kopie dabei aktualisiert; ohne Verbindung startet das Spiel aus dem Cache.
**Wird eine neue Datei in `dist/` angelegt, muss sie in `APP_FILES` in `dist/sw.js` eingetragen werden** –
`tests/offline-modus.cjs` schlägt sonst fehl.

Bestenliste, Erfolge, Missionen und Einstellungen werden im Local Storage des jeweiligen Browsers gespeichert.
In den Einstellungen lassen sie sich als Datei herunterladen und auf einem anderen Gerät wieder importieren.

## Tests und Formatierung

```sh
npm install          # einmalig, nur für die Formatierung (Prettier)
npm test             # alle Tests
npm run format       # Code einheitlich formatieren
```

Die Tests laufen auch einzeln ohne `npm install`, z. B. `node tests/automatischer-spieler.cjs`.

## Lizenz

GNU General Public License v3.0 oder später – siehe [`LICENSE`](LICENSE).

Wichteljagd ist ein eigenständiges Spiel. Grafiken, Figuren, Musik und Animationen sind eigens dafür entstanden;
es werden keine Inhalte anderer Spiele verwendet.
