# 3D-Grafik mit Blender

Figuren und einige Requisiten der Wichteljagd sind als 3D-Modelle in Blender gebaut und im Comic-Look zu
Einzelbildern gerendert: Toon-Shading in drei Helligkeitsstufen und dunkle Umrisslinien (Freestyle).
Das Spiel selbst bleibt 2D; es zeichnet diese Bilder statt der Vektorfiguren aus `dist/js/05-figuren-grafik.js`.
Fehlen die Bilder, sind sie noch nicht geladen oder ist „3D-Grafik“ in den Einstellungen aus, zeichnet das
Spiel die Vektorgrafik. Das gilt auch für die Node-Tests, die keine Bilder laden.

Alles ist Code: Es gibt keine `.blend`-Dateien und keine fremden Modelle oder Texturen.

## Dateien

| Datei | Inhalt |
| --- | --- |
| `figuren.py` | Baut eine Figur oder ein Requisit aus Grundformen, stellt Posen ein und rendert die Einzelbilder |
| `saisonfiguren.py` | Figuren und Requisiten für Ostern, Frühling, Sommer und Herbst (wird von `figuren.py` geladen) |
| `atlas.py` | Schneidet die Bilder zu, packt sie in Atlanten (`dist/sprites/figuren-*.webp`) und schreibt `dist/sprites/figuren.js` |
| `alle_rendern.sh` | Rendert alles (parallel) und ruft danach `atlas.py` auf |
| `render/` | Zwischenergebnisse (PNG + JSON), nicht im Repository |

## Neu rendern

Gebraucht werden Blender 4.x (getestet mit 4.0, Render-Engine Eevee) und Python 3 mit Pillow.
Auf einem Server ohne Bildschirm reichen die Mesa-EGL-Bibliotheken (Ubuntu: `apt-get install blender libegl1 libgl1-mesa-dri`).

```sh
blender/alle_rendern.sh                  # alles, dauert auf 4 Kernen gut 3 Minuten
blender/alle_rendern.sh muffel rentier   # nur diese neu, danach wird der ganze Atlas neu gepackt
```

Einzelne Pose zum Ausprobieren:

```sh
blender -b --factory-startup --python blender/figuren.py -- /tmp/probe wichtel winken
```

Nach dem Rendern ändern sich die Dateien unter `dist/sprites/`. Die Atlanten sind nach Gruppen getrennt
(`figuren-<gruppe>-<n>.webp`): `winter`, `ostern`, `fruehling`, `sommer`, `herbst` und `jahr` (Requisiten ohne
Schnee für alle anderen Jahreszeiten). Das Spiel lädt nur die Gruppen der gerade gespielten Jahreszeit.
Kommt ein Atlas hinzu, muss er in `dist/sw.js` bei `APP_FILES` eingetragen werden; `tests/sprites.cjs` prüft das.

## Wie es zusammenpasst

- **Maßstab:** 1 Blender-Einheit = 1 Spieleinheit, gerendert mit 3 Bildpunkten je Einheit (`PX`). Der Fußpunkt
  liegt im Ursprung, die Figur schaut nach +X. `atlas.py` speichert für jedes Bild, wo der Fußpunkt liegt.
- **Kamera:** orthografisch. Figuren schräg von vorn (52°), Requisiten fast frontal und etwas von oben.
- **Namen:** `<figur>_<pose>_<bild>`, zum Beispiel `wichtel_gehen_3`. Requisiten heißen `<name>_stehen_0`.
- **Animation:** Eine Bewegung (gehen, rennen …) ist ein vollständiger Zyklus. Wie schnell die Bilder im Spiel
  wechseln, steht in `SPRITE_TAKT` in `05-figuren-grafik.js` und entspricht dem Takt der Vektorfiguren.
- **Treffer und Verstecke** hängen nicht von den Bildern ab: Trefferflächen stehen in `07-figuren.js`, und die
  Deckungsmasken der Requisiten entstehen aus dem, was tatsächlich gezeichnet wird.
- **Ohne Schnee:** Tannen, Büsche, Fässer und andere Winter-Requisiten gibt es zusätzlich als Variante ohne
  Schnee (Name mit angehängtem `g`, etwa `tanne4g`). Das Spiel nimmt sie automatisch außerhalb des Winters.
- **Requisiten** mit versteckten Überraschungen (Häuser, Kirche, Weihnachtsbäume …) bleiben Vektorgrafik,
  weil Fenster, Schornsteine und Lichter aus deren Zeichnung berechnet werden.

## Neue Figur oder Pose

1. In `figuren.py` eine `baue_…`-Funktion (Grundformen an Gelenken) und eine `pose_…`-Funktion schreiben und
   in `FIGUREN` eintragen (Requisiten in `REQUISITEN`).
2. `blender/alle_rendern.sh <name>` ausführen.
3. Im Spiel nutzt `spriteBild` die Bilder automatisch, sobald Figur und Pose so heißen wie im Spielcode.
