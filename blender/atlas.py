#!/usr/bin/env python3
# Packt die gerenderten Figurenbilder (blender/render/*.png + *.json) zu Sprite-Atlanten.
#   python3 blender/atlas.py blender/render dist/sprites
# Ergebnis: dist/sprites/figuren-<gruppe>-<n>.webp und dist/sprites/figuren.js (Daten für das Spiel).
# Die Bilder werden nach Gruppen getrennt gepackt (winter, ostern, fruehling, sommer, herbst, jahr), damit das Spiel
# nur die Atlanten der gerade gespielten Jahreszeit laden muss.
import glob
import json
import os
import sys

from PIL import Image

QUELLE = sys.argv[1] if len(sys.argv) > 1 else 'blender/render'
ZIEL = sys.argv[2] if len(sys.argv) > 2 else 'dist/sprites'
BREITE = 2048  # maximale Atlasbreite
ABSTAND = 2  # Pixel zwischen den Bildern (verhindert Ausbluten beim Skalieren)
os.makedirs(ZIEL, exist_ok=True)

meta, gruppe_von, px = {}, {}, None
for j in sorted(glob.glob(os.path.join(QUELLE, '*.json'))):
    d = json.load(open(j))
    px = px or d['pxProEinheit']
    meta.update(d['bilder'])
    for name in d['bilder']:
        gruppe_von[name] = d.get('gruppe', 'winter')

bilder = []
for name, m in sorted(meta.items()):
    pfad = os.path.join(QUELLE, name + '.png')
    if not os.path.exists(pfad):
        continue
    img = Image.open(pfad).convert('RGBA')
    box = img.getchannel('A').point(lambda a: 255 if a > 6 else 0).getbbox()
    if not box:
        continue
    x0, y0, x1, y1 = max(0, box[0] - 1), max(0, box[1] - 1), min(img.width, box[2] + 1), min(img.height, box[3] + 1)
    bilder.append({'name': name, 'gruppe': gruppe_von[name], 'img': img.crop((x0, y0, x1, y1)), 'fx': m['fx'] - x0, 'fy': m['fy'] - y0})

# Regalpacken je Gruppe: nach Höhe sortiert, Reihe für Reihe
HOEHE_MAX = 2048
REIHENFOLGE = ['winter', 'ostern', 'fruehling', 'sommer', 'herbst', 'jahr']
atlanten = []  # (Bild, Gruppe)


def packen(gruppe, liste):
    liste.sort(key=lambda b: (-b['img'].height, b['name']))
    seite, x, y, reihe = [], 0, 0, 0

    def abschliessen():
        if not seite:
            return
        h = max(b['y'] + b['img'].height for b in seite)
        a = Image.new('RGBA', (BREITE, h), (0, 0, 0, 0))
        for b in seite:
            a.paste(b['img'], (b['x'], b['y']))
        atlanten.append((a, gruppe))

    for b in liste:
        w, h = b['img'].size
        if x + w > BREITE:
            x, y, reihe = 0, y + reihe + ABSTAND, 0
        if y + h > HOEHE_MAX:
            abschliessen()
            seite, x, y, reihe = [], 0, 0, 0
        b['x'], b['y'], b['atlas'] = x, y, len(atlanten)
        seite.append(b)
        x += w + ABSTAND
        reihe = max(reihe, h)
    abschliessen()


gruppen = sorted({b['gruppe'] for b in bilder}, key=lambda g: REIHENFOLGE.index(g) if g in REIHENFOLGE else 99)
for gr in gruppen:
    packen(gr, [b for b in bilder if b['gruppe'] == gr])

for alt in glob.glob(os.path.join(ZIEL, 'figuren-*.webp')):
    os.remove(alt)
dateien = []
zaehler = {}
for a, gr in atlanten:
    n = zaehler[gr] = zaehler.get(gr, -1) + 1
    datei = 'figuren-%s-%d.webp' % (gr, n)
    a.save(os.path.join(ZIEL, datei), 'WEBP', quality=88, alpha_quality=95, method=6)
    dateien.append({'datei': 'sprites/' + datei, 'gruppe': gr})

daten = {
    'px': px,
    'atlanten': dateien,
    'bilder': {
        b['name']: [b['atlas'], b['x'], b['y'], b['img'].width, b['img'].height, round(b['fx'], 1), round(b['fy'], 1)]
        for b in sorted(bilder, key=lambda b: b['name'])
    },
}
with open(os.path.join(ZIEL, 'figuren.js'), 'w') as f:
    f.write('// Generiert von blender/atlas.py – nicht von Hand ändern.\n')
    f.write('// atlanten: [{datei, gruppe}]; bilder: Name -> [Atlas, x, y, Breite, Höhe, Fußpunkt x, Fußpunkt y] in Bildpunkten;\n')
    f.write('// px: Bildpunkte je Spieleinheit\n')
    f.write('const SPRITE_DATEN = ' + json.dumps(daten, separators=(',', ':')) + ';\n')

for gr in gruppen:
    kb = sum(os.path.getsize(os.path.join(ZIEL, os.path.basename(d['datei']))) for d in dateien if d['gruppe'] == gr) / 1024
    print('%-10s %4d Bilder, %d Atlanten, %.0f KB' % (gr, sum(1 for b in bilder if b['gruppe'] == gr), sum(1 for d in dateien if d['gruppe'] == gr), kb))
