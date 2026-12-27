# Wichteljagd – Figuren für Ostern, Frühling, Sommer und Herbst.
#
# Wird von blender/figuren.py eingelesen (exec) und nutzt dessen Bausteine (kugel, loft, toon …).
# Jede Jahreszeit hat dieselben Rollen wie der Winter (siehe SAISONS in dist/js/01-grunddaten.js):
#   wichtel / flink / flieger / gold  -> Hauptfiguren (Hase, Gartenzwerg, Krabbe, Eichhörnchen …)
#   muffel                            -> Störenfried (Fuchs, Maulwurf, Seehund, Waschbär)
#   schneemann                        -> gemütliche Figur (Küken, Schnecke, Gummiente, Vogelscheuche)
#   rentier                           -> Vierbeiner, kostet Punkte (Lamm, Igel, Schildkröte, Reh)
#   weihnachtsmann                    -> „Chef“, kostet Punkte (großer Osterhase, Gärtnerin, Bademeister, Förster)
#   geschenk                          -> fällt am Fallschirm (Osterei, Blumentopf, Wasserball, Apfel)
#
# Die meisten Figuren entstehen aus wenigen Bauplänen mit Einstellungen (Fell, Ohren, Schwanz, Kleidung …).

GOLD, GOLD_DUNKEL = '#ffd54a', '#c99a1e'


def gold_oder(c, farbe):
    return GOLD if c.get('gold') else farbe


# ------------------------------------------------------------------ Zweibeiner (Tiere und Menschen)


def baue_zweibeiner(c):
    """Aufrecht gehende Figur. Liefert dieselben Gelenke wie der Wichtel (Posen siehe pose_zwei)."""
    T = {'cfg': c}
    gold = c.get('gold', False)
    fell = gold_oder(c, c['fell'])
    bauch = gold_oder(c, c.get('bauch', c['fell']))
    pfote = gold_oder(c, c.get('pfote', c['fell']))
    hose = gold_oder(c, c.get('hose', c['fell']))
    oberteil = c.get('oberteil')
    oberteil = gold_oder(c, oberteil) if oberteil else None
    bl = c.get('bein', 9.5)
    rb = c.get('rumpfbreite', 11)
    T['wurzel'] = w = gelenk('wurzel')
    g = c.get('groesse', 1.0)
    w.scale = (g, g, g)
    T['becken'] = b = gelenk('becken', w, (0, 0, bl + 3.5))
    for s, n in ((1, 'L'), (-1, 'R')):
        bein = gelenk('bein' + n, b, (0, s * rb * 0.4, 0))
        if c.get('flossen'):
            kugel('flosse' + n, 5, (2, s * 1.5, -bl + 1), toon(fell), bein, skala=(1.9, 1.0, 0.45))
        else:
            zylinder('bein' + n, 3.7, 3.2, bl, toon(hose, glanz=gold), bein)
            kugel('fuss' + n, 4.2, (2.5, 0, -bl - 0.8), toon(gold_oder(c, c.get('schuh', pfote)), glanz=gold), bein, skala=(c.get('fuss', 1.55), 0.95, 0.72))
        T['bein' + n] = bein
    T['rumpf'] = r = gelenk('rumpf', b)
    hoch = c.get('rumpfhoehe', 21)
    profil = [(-2.5, rb * 0.8, rb * 0.76, 0), (0.5, rb * 0.95, rb * 0.9, 0.3), (hoch * 0.3, rb, rb * 0.95, 0.5), (hoch * 0.62, rb * 0.9, rb * 0.84, 0.5), (hoch * 0.86, rb * 0.64, rb * 0.6, 0.3), (hoch, rb * 0.3, rb * 0.3, 0)]
    loft('koerper', profil, toon(oberteil or fell, glanz=gold), r)
    if not oberteil:
        kugel('bauch', rb * 0.7, (rb * 0.5, 0, hoch * 0.38), toon(bauch), r, skala=(0.5, 0.85, 1.15))
    if c.get('weste'):
        loft('weste', [(hoch * 0.2, rb * 1.07, rb * 1.01, 0.5), (hoch * 0.62, rb * 0.97, rb * 0.91, 0.5), (hoch * 0.88, rb * 0.72, rb * 0.68, 0.3)], toon(gold_oder(c, c['weste']), glanz=gold), r, kanten=40)
        for z in (hoch * 0.45, hoch * 0.65):
            kugel('knopf', 1.1, (rb * 1.0, 0, z), toon('#f2c14e', glanz=True), r, seg=10)
    if c.get('schuerze'):
        kugel('schuerze', 1, (rb * 0.62, 0, hoch * 0.3), toon(c['schuerze']), r, skala=(rb * 0.45, rb * 0.72, hoch * 0.45))
        kugel('tasche', 2.4, (rb * 1.06, 0, hoch * 0.18), toon('#c9a26b'), r, skala=(0.3, 1.4, 1))
    if c.get('fliege'):
        for s in (1, -1):
            kugel('fliege', 2.4, (rb * 0.55, s * 2.2, hoch * 0.95), toon(c['fliege']), r, skala=(0.6, 1.1, 0.8), seg=12)
        kugel('fliegenknoten', 1.2, (rb * 0.62, 0, hoch * 0.95), toon(c['fliege']), r, seg=10)
    if c.get('schal'):
        ring('schalring', rb * 0.66, 2.3, (0.4, 0, hoch * 0.97), toon(c['schal']), r)
        T['schal1'] = s1 = gelenk('schal1', r, (-rb * 0.55, -2.5, hoch * 0.95))
        quader('schalende1', (13, 5.5, 1.8), (-6.5, 0, 0), toon(c['schal']), s1, fase=0.8)
        T['schal2'] = s2 = gelenk('schal2', s1, (-13, 0, 0))
        quader('schalende2', (11, 5.2, 1.8), (-5.5, 0, 0), toon(c['schal']), s2, fase=0.8)
    if c.get('pfeife'):
        stab('pfeifenband', (rb * 0.5, 3, hoch * 0.98), (rb * 0.95, 0, hoch * 0.6), 0.35, 0.35, toon('#2b2b33'), r)
        kugel('pfeife', 1.6, (rb * 0.98, 0, hoch * 0.56), toon('#d0d4dc', glanz=True), r, skala=(1.5, 0.8, 0.8), seg=10)
    if c.get('rettungsring'):
        rr_ = ring('rettungsring', 7, 2.4, (-rb * 0.5, -rb * 0.6, hoch * 0.55), toon('#ffffff'), r, rot=(math.radians(70), math.radians(20), 0))
        for i in range(4):
            a = i * TAU / 4
            kugel('ringstreifen', 2.6, (math.cos(a) * 7, math.sin(a) * 7, 0), toon('#e53935'), rr_, skala=(1, 1, 1), seg=10)
    if c.get('fernglas'):
        for s in (1, -1):
            zylinder('fernglas', 1.8, 1.8, 5, toon('#2b2b33'), r, loc=(rb * 0.95, s * 2, hoch * 0.6), rot=(0, math.radians(90), 0), nach_unten=False)
        stab('glasband', (rb * 0.6, 3, hoch * 0.98), (rb * 0.9, 2, hoch * 0.66), 0.35, 0.35, toon('#5a3a26'), r)
    # Arme
    ar = c.get('arm', 10)
    for s, n in ((1, 'L'), (-1, 'R')):
        arm = gelenk('arm' + n, r, (0, s * rb * 0.86, hoch * 0.82))
        if c.get('fluegel'):
            kugel('fluegel' + n, 1, (-1, 0, -ar * 0.55), toon(gold_oder(c, c['fluegel'])), arm, skala=(5.5, 1.3, ar * 0.75))
            kugel('fluegelspitze' + n, 1, (-2.5, 0, -ar * 1.1), toon(c.get('fluegelspitze', '#3a3a44')), arm, skala=(3.4, 1.1, 4))
        elif c.get('flossen'):
            kugel('armflosse' + n, 1, (0.5, 0, -ar * 0.55), toon(fell), arm, skala=(2.8, 1.3, ar * 0.65))
        else:
            zylinder('aermel' + n, 3.1, 2.7, ar, toon(gold_oder(c, c.get('aermel', oberteil or fell)), glanz=gold), arm)
            kugel('hand' + n, 3.1, (0, 0, -ar - 1.2), toon(gold_oder(c, c.get('hand', pfote))), arm)
        T['arm' + n] = arm
    # Kopf
    kr = c.get('kopf', 10)
    T['kopf'] = k = gelenk('kopf', r, (0, 0, hoch + kr * 0.6))
    kopffarbe = gold_oder(c, c.get('haut', fell))
    kugel('kopfkugel', kr, (0, 0, 0), toon(kopffarbe, glanz=gold), k, seg=28, skala=c.get('kopfform', (1, 1, 1)))
    gesicht = c.get('gesicht', 'hase')
    nase = c.get('nase', '#ef8fa8')
    ax, az, ab, aradius = kr * 0.8, kr * 0.16, kr * 0.42, kr * 0.28
    mund = (kr * 0.92, 0, -kr * 0.55)
    if gesicht == 'hase':
        for s in (1, -1):
            kugel('backe', kr * 0.32, (kr * 0.82, s * kr * 0.2, -kr * 0.32), toon(gold_oder(c, c.get('backen', '#ffffff'))), k, seg=14)
        kugel('nase', kr * 0.16, (kr * 1.02, 0, -kr * 0.12), toon(nase), k, skala=(0.8, 1.2, 0.9), seg=12)
        quader('zaehne', (0.8, 2.6, 2.4), (kr * 0.98, 0, -kr * 0.62), toon('#ffffff'), k, fase=0.3)
        for s in (1, -1):
            for dz in (0, -1.4):
                stab('schnurrhaar', (kr * 1.0, s * kr * 0.3, -kr * 0.25 + dz), (kr * 1.15, s * kr * 0.95, -kr * 0.1 + dz * 1.5), 0.18, 0.12, flach('#5a4a4a'), k, seg=6)
        mund = (kr * 0.98, 0, -kr * 0.48)
    elif gesicht in ('fuchs', 'waschbaer', 'reh'):
        laenge = kr * (0.95 if gesicht == 'fuchs' else 0.7)
        stab('schnauze', (kr * 0.5, 0, -kr * 0.25), (kr * 0.55 + laenge, 0, -kr * 0.38), kr * 0.42, kr * 0.16, toon(gold_oder(c, c.get('schnauze', fell))), k)
        for s in (1, -1):
            kugel('backe', kr * 0.42, (kr * 0.55, s * kr * 0.42, -kr * 0.4), toon(gold_oder(c, c.get('backen', '#ffffff'))), k, skala=(0.9, 0.8, 0.75), seg=14)
        kugel('nase', kr * 0.17, (kr * 0.6 + laenge, 0, -kr * 0.32), toon(c.get('nase', '#2b1f24'), glanz=True), k, seg=12)
        if gesicht == 'waschbaer':
            for s in (1, -1):
                kugel('maske', kr * 0.36, (kr * 0.72, s * kr * 0.42, kr * 0.15), toon('#3a3238'), k, skala=(0.45, 1.25, 0.8), seg=14)
        mund = (kr * 0.5 + laenge * 0.8, 0, -kr * 0.62)
        ax, ab = kr * 0.78, kr * 0.4
    elif gesicht == 'maulwurf':
        stab('schnauze', (kr * 0.7, 0, -kr * 0.2), (kr * 1.35, 0, -kr * 0.25), kr * 0.38, kr * 0.2, toon(gold_oder(c, '#f2a3b8')), k)
        kugel('nase', kr * 0.25, (kr * 1.42, 0, -kr * 0.22), toon('#e57397', glanz=True), k, seg=14)
        for s in (1, -1):
            for dz in (0, -1.5):
                stab('schnurrhaar', (kr * 1.2, s * kr * 0.2, -kr * 0.3 + dz), (kr * 1.4, s * kr * 0.85, -kr * 0.2 + dz * 1.6), 0.18, 0.12, flach('#e8d8d8'), k, seg=6)
        mund = (kr * 1.05, 0, -kr * 0.6)
        aradius = kr * 0.2
        az = kr * 0.25
    elif gesicht == 'seehund':
        kugel('schnauze', kr * 0.5, (kr * 0.75, 0, -kr * 0.32), toon(gold_oder(c, c.get('schnauze', '#c8ccd6'))), k, skala=(0.9, 1.1, 0.75), seg=18)
        kugel('nase', kr * 0.17, (kr * 1.2, 0, -kr * 0.15), toon('#2b1f24', glanz=True), k, skala=(0.8, 1.3, 0.8), seg=12)
        for s in (1, -1):
            for dz in (0, -1.4, -2.8):
                stab('schnurrhaar', (kr * 1.1, s * kr * 0.35, -kr * 0.35 + dz), (kr * 1.25, s * kr * 1.1, -kr * 0.2 + dz * 1.5), 0.18, 0.12, flach('#f2f2f2'), k, seg=6)
        mund = (kr * 1.1, 0, -kr * 0.62)
        aradius = kr * 0.33
    elif gesicht == 'eichhoernchen':
        kugel('schnauze', kr * 0.48, (kr * 0.68, 0, -kr * 0.35), toon(gold_oder(c, c.get('schnauze', '#f6e2c2'))), k, skala=(1, 1.1, 0.8), seg=16)
        kugel('nase', kr * 0.15, (kr * 1.12, 0, -kr * 0.2), toon('#3a2224', glanz=True), k, seg=12)
        quader('zaehne', (0.8, 2.2, 2.0), (kr * 1.06, 0, -kr * 0.62), toon('#ffffff'), k, fase=0.3)
        mund = (kr * 1.06, 0, -kr * 0.5)
    elif gesicht == 'vogel':
        stab('schnabel', (kr * 0.7, 0, -kr * 0.05), (kr * 1.55, 0, -kr * 0.22), kr * 0.3, kr * 0.08, toon(gold_oder(c, c.get('schnabel', '#ffb000'))), k)
        kugel('schnabelpunkt', kr * 0.1, (kr * 1.35, 0, -kr * 0.3), toon('#e53935'), k, seg=10)
        mund = (kr * 0.9, 0, -kr * 0.35)
    elif gesicht == 'mensch':
        kugel('nase', kr * 0.24, (kr * 0.98, 0, -kr * 0.1), toon(gold_oder(c, c.get('nase', '#ec9b80'))), k, seg=14)
        for s in (1, -1):
            kugel('wange', kr * 0.2, (kr * 0.82, s * kr * 0.52, -kr * 0.18), toon('#f08a8a'), k, skala=(0.5, 1, 0.8), seg=12)
            kugel('ohr', kr * 0.24, (0, s * kr * 0.98, -kr * 0.05), toon(kopffarbe), k, skala=(0.6, 0.5, 1), seg=12)
        if c.get('bart'):
            kugel('bart', kr * 0.8, (kr * 0.48, 0, -kr * 0.68), toon(c['bart']), k, skala=(0.9, 1.05, 1.0))
            kugel('schnurrbart', kr * 0.3, (kr * 0.95, 0, -kr * 0.32), toon(c['bart']), k, skala=(0.6, 2.0, 0.6), seg=14)
        mund = (kr * 0.95, 0, -kr * 0.52)
        ab = kr * 0.36
    T.update(baue_augen(k, ax, ab, az, aradius, c.get('augenfarbe', '#ffffff')))
    if c.get('brille'):
        for s in (1, -1):
            kugel('brillenglas', aradius * 1.35, (ax + 1.2, s * ab, az), toon('#1d1d26', glanz=True), k, skala=(0.35, 1.2, 0.9), seg=14)
        quader('brillensteg', (0.8, ab * 0.9, 0.8), (ax + 1.4, 0, az + 0.5), toon('#1d1d26'), k)
    T['mund'] = kugel('mund', kr * 0.22, mund, flach('#7a1f2a'), k, skala=(0.5, 1.0, 1.1), seg=12)
    T['zunge'] = kugel('zunge', kr * 0.2, (mund[0] + 0.8, 0, mund[2] - 1.5), toon('#ef6a8a'), k, skala=(0.8, 0.9, 1.3), seg=12)
    # Ohren, Haare und Hüte sitzen auf dem „Mützen“-Gelenk (es hüpft beim Erschrecken hoch)
    T['muetze_basis'] = (0, 0, kr * 0.55)
    T['muetze'] = m = gelenk('muetze', k, T['muetze_basis'])
    innen = toon(c.get('ohrinnen', '#f4a7b9'))
    ohren = c.get('ohren')
    if ohren == 'lang':
        for s in (1, -1):
            o = gelenk('ohr', m, (-kr * 0.15, s * kr * 0.35, 0))
            drehen(o, x=-14 * s, y=8)
            kugel('ohraussen', 1, (0, 0, kr * 0.95), toon(fell, glanz=gold), o, skala=(kr * 0.28, kr * 0.2, kr * 0.95))
            kugel('ohrinnen', 1, (kr * 0.12, 0, kr * 0.95), innen, o, skala=(kr * 0.15, kr * 0.12, kr * 0.75))
    elif ohren in ('spitz', 'pinsel'):
        for s in (1, -1):
            o = gelenk('ohr', m, (-kr * 0.1, s * kr * 0.52, -kr * 0.08))
            drehen(o, x=-18 * s)
            loft('ohraussen', [(0, kr * 0.32, kr * 0.18, 0), (kr * 0.65, 0.4, 0.3, -1)], toon(gold_oder(c, c.get('ohrfarbe', fell)), glanz=gold), o, seg=14, kanten=70)
            kugel('ohrinnen', 1, (kr * 0.12, 0, kr * 0.22), innen, o, skala=(kr * 0.06, kr * 0.11, kr * 0.25))
            if ohren == 'pinsel':
                kugel('pinsel', kr * 0.15, (-0.5, 0, kr * 0.7), toon(gold_oder(c, c.get('ohrfarbe', fell))), o, skala=(0.8, 0.6, 1.6), seg=12)
    elif ohren == 'rund':
        for s in (1, -1):
            kugel('ohr', kr * 0.3, (-kr * 0.1, s * kr * 0.62, 0), toon(gold_oder(c, c.get('ohrfarbe', fell))), m, skala=(0.5, 1, 1), seg=14)
    elif ohren == 'haube':  # Küken-Eierschale, Haarschopf …
        pass
    haar = c.get('haar')
    if haar:
        kugel('haar', kr * 1.04, (-kr * 0.12, 0, -kr * 0.5), toon(haar), m, skala=(0.95, 1.0, 0.75), seg=24)
        if c.get('zoepfe'):
            for s in (1, -1):
                kugel('zopf', kr * 0.3, (-kr * 0.4, s * kr * 0.95, -kr * 1.05), toon(haar), m, skala=(0.8, 0.8, 1.5), seg=14)
                kugel('schleife', kr * 0.16, (-kr * 0.35, s * kr * 0.95, -kr * 0.6), toon('#e53935'), m, seg=10)
    hut = c.get('hut')
    if hut == 'stroh':
        zylinder('krempe', kr * 1.6, kr * 1.6, 1.2, toon('#e8c36a'), m, loc=(0, 0, 0.6))
        loft('hutkopf', [(0, kr * 0.82, kr * 0.82, 0), (kr * 0.55, kr * 0.72, kr * 0.72, 0), (kr * 0.62, 0.5, 0.5, 0)], toon('#e8c36a'), m)
        ring('hutband', kr * 0.8, 1.0, (0, 0, kr * 0.15), toon(c.get('hutband', '#7cc457')), m)
        kugel('hutblume', kr * 0.2, (kr * 0.35, kr * 0.65, kr * 0.25), toon('#ff6fa8'), m, seg=12)
    elif hut == 'kappe':
        kugel('kappe', kr * 1.02, (0, 0, -kr * 0.2), toon(c.get('hutfarbe', '#ffffff')), m, skala=(1, 1, 0.62))
        quader('schirm', (kr * 0.9, kr * 1.2, 1.2), (kr * 0.95, 0, -kr * 0.2), toon(c.get('schirmfarbe', '#e53935')), m, fase=0.5)
    elif hut == 'foerster':
        zylinder('krempe', kr * 1.35, kr * 1.35, 1.2, toon('#4f6a3a'), m, loc=(0, 0, 0.4))
        loft('hutkopf', [(0, kr * 0.85, kr * 0.8, 0), (kr * 0.6, kr * 0.68, kr * 0.6, 0), (kr * 0.75, 0.5, 0.5, 0)], toon('#4f6a3a'), m)
        ring('hutband', kr * 0.83, 0.9, (0, 0, kr * 0.12), toon('#5a3a26'), m)
        stab('feder', (-kr * 0.2, -kr * 0.75, kr * 0.15), (-kr * 0.9, -kr * 0.9, kr * 1.0), 1.0, 0.3, toon('#c9a26b'), m)
    elif hut == 'zipfel':
        zipfel('zipfel', kr * 1.02, kr * 2.4, kr * 0.5, toon(gold_oder(c, c.get('hutfarbe', '#d62e2e')), glanz=gold), m)
    elif hut == 'eierschale':
        loft('schale', [(-kr * 0.3, kr * 1.0, kr * 1.0, 0), (kr * 0.2, kr * 0.92, kr * 0.92, 0), (kr * 0.6, kr * 0.5, kr * 0.5, 0), (kr * 0.75, 0.4, 0.4, 0)], toon('#fffaf0'), m, zacken=7, zacken_tiefe=2.5)
    # Schwanz
    sw = c.get('schwanz')
    if sw:
        T['schwanz'] = st = gelenk('schwanz', b, (-rb * 0.8, 0, 3))
        sf = toon(gold_oder(c, c.get('schwanzfarbe', fell)), glanz=gold)
        if sw == 'puschel':
            kugel('puschel', 4.5, (-1.5, 0, 0), toon(gold_oder(c, '#ffffff')), st)
        elif sw == 'buschig':
            for i, (x, z, rad) in enumerate(((-3, 2, 5.5), (-9, 10, 7.5), (-10, 21, 8.5), (-5, 30, 7.5), (1, 34, 5))):
                kugel('schweif%d' % i, rad, (x, 0, z), sf, st, skala=(1, 0.8, 1.1), seg=18)
        elif sw in ('fuchs', 'ring'):
            for i in range(5):
                t = i / 4
                spitze = i == 4
                farbe = toon('#ffffff') if (sw == 'fuchs' and spitze) else (toon('#3a3238') if sw == 'ring' and i % 2 else sf)
                kugel('schweif%d' % i, 5.5 + 2 * math.sin(t * math.pi) - (1.5 if spitze else 0), (-4 - t * 18, 0, -1 + t * 6 - t * t * 2), farbe, st, skala=(1.2, 0.85, 0.85), seg=16)
        elif sw == 'feder':
            loft('schwanzfedern', [(0, 3, 4, 0), (8, 1.5, 5, -2)], toon(gold_oder(c, c.get('fluegel', fell))), st, seg=12)
            drehen(st, y=-60)
    # Dinge in der Hand oder am Körper
    if c.get('ballons'):
        T['halten'] = True
        hand = T['armR']
        farben = ('#ff5e7e', '#ffd54f', '#5ec8ff')
        for i, (dy, dz) in enumerate(((0, 34), (-6, 28), (6, 29))):
            ende = (0.5 * i - 0.5, dy, -ar - 1.2 - dz)
            stab('schnur%d' % i, (0, 0, -ar - 2), ende, 0.25, 0.25, flach('#f4f4f4'), hand, seg=6)
            kugel('ballon%d' % i, 7.5, (ende[0], ende[1], ende[2] - 7), toon(farben[i], glanz=True), hand, skala=(1, 1, 1.18), seg=20)
    if c.get('pusteblume'):
        T['halten'] = True
        hand = T['armR']
        stab('stiel', (0, 0, -ar - 2), (0, 0, -ar - 26), 0.6, 0.5, toon('#6aa84f'), hand, seg=8)
        kopf = kugel('blumenkopf', 8.5, (0, 0, -ar - 33), toon('#ffffff'), hand, seg=20)
        for i in range(26):
            a = i * 2.39996
            zz = 1 - 2 * (i + 0.5) / 26
            rr_ = math.sqrt(1 - zz * zz)
            kugel('schirmchen', 1.7, (math.cos(a) * rr_ * 9.5, math.sin(a) * rr_ * 9.5, -ar - 33 - zz * 9.5), toon('#f4f8ff'), hand, seg=8)
    if c.get('korb'):
        hand = T['armL']
        korb = gelenk('korb', hand, (2, 2, -ar - 6))
        loft('korbkorb', [(-6, 6, 5, 0), (2, 8.5, 6.5, 0)], toon('#b98544'), korb, seg=18)
        ring('henkel', 7, 0.8, (0, 0, 3), toon('#8d6233'), korb, rot=(math.radians(90), 0, 0))
        for i, f in enumerate(('#ff6fa8', '#5ec8ff', '#ffd54f', '#8ee06a')):
            kugel('korbei', 2.6, (math.cos(i * 1.6) * 3.5, math.sin(i * 1.6) * 2.5, 2.5), toon(f), korb, skala=(0.85, 0.85, 1.15), seg=12)
    if c.get('giesskanne'):
        hand = T['armR']
        kanne = gelenk('kanne', hand, (2, 0, -ar - 7))
        loft('kannenkoerper', [(-5, 5, 5, 0), (5, 5, 5, 0)], toon('#4fa3d9', glanz=True), kanne, seg=18)
        stab('tuelle', (4, 0, 2), (14, 0, 7), 1.4, 0.9, toon('#4fa3d9', glanz=True), kanne)
        kugel('brause', 2.2, (14.5, 0, 7.5), toon('#3a87b8'), kanne, skala=(0.6, 1, 1), seg=12)
    if c.get('flughaut'):
        T['flughaut'] = []
        for s in (1, -1):
            T['flughaut'].append(kugel('flughaut', 1, (0, s * (rb + 7), hoch * 0.4), toon(gold_oder(c, c.get('hautfarbe', fell))), r, skala=(1.2, 8, hoch * 0.5)))
    if c.get('nuss'):
        T['nuss'] = kugel('nuss', 3.4, (0.5, 0, -ar - 3), toon('#a8622b'), T['armL'], skala=(1, 1, 1.15), seg=14)
    # Wurfgeschoss für den Störenfried
    T['ball'] = kugel('wurfball', 4.2, (0, 0, -ar - 4), toon(c.get('ballfarbe', '#ffffff'), glanz=True), T['armR'], seg=16)
    verstecke(T['ball'])
    return T


def pose_zwei(T, pose, p):
    """Posen für alle Zweibeiner: stehen blinzeln gehen rennen winken schreck fallen fliegen frech werfen sitzen liegen."""
    c = T['cfg']
    g = c.get('groesse', 1.0)
    s = math.sin(TAU * p)
    co = math.cos(TAU * p)
    w = T['wurzel']
    w.location = (0, 0, 0)
    drehen(w)
    for n in ('becken', 'rumpf', 'kopf', 'muetze'):
        drehen(T[n])
    T['muetze'].location = T['muetze_basis']
    augen_art(T, 'normal')
    verstecke(T['mund'])
    verstecke(T['zunge'])
    verstecke(T['ball'])
    T['mund'].scale = (0.5, 1.0, 1.1)
    for h in T.get('flughaut', []):
        verstecke(h)
    al, ar_, bl_, br = T['armL'], T['armR'], T['beinL'], T['beinR']
    ruhe = c.get('armruhe', (0, 10))

    def arme(vl, sl, vr, sr, dr=0):
        schwing(al, vl + ruhe[0], sl + ruhe[1] - 10, 1)
        schwing(ar_, vr + ruhe[0], sr + ruhe[1] - 10, -1, dreh=dr)

    arme(0, 10, 0, 10)
    schwing(bl_)
    schwing(br)
    if 'schwanz' in T:
        drehen(T['schwanz'], y=-6 * s if c.get('schwanz') in ('fuchs', 'ring') else 0, z=10 * s if pose in ('gehen', 'rennen') else 0)
    if pose in ('stehen', 'blinzeln'):
        drehen(T['kopf'], y=-3)
        if pose == 'blinzeln':
            augen_art(T, 'zu')
    elif pose == 'gehen':
        schwing(bl_, 28 * s)
        schwing(br, -28 * s)
        arme(-30 * s, 8, 30 * s, 8)
        w.location = (0, 0, abs(s) * 2.2 * g)
        drehen(T['muetze'], y=-5 * co)
    elif pose == 'rennen':
        schwing(bl_, 50 * s - 5)
        schwing(br, -50 * s - 5)
        arme(-65 * s + 15, 8, 65 * s + 15, 8)
        drehen(T['becken'], y=12)
        drehen(T['kopf'], y=-8)
        w.location = (0, 0, abs(s) * 4.5 * g)
        drehen(T['muetze'], y=-16)
    elif pose == 'winken':
        arme(0, 12, 25, 150 + 22 * s)
        drehen(T['kopf'], y=-5, z=8)
        verstecke(T['mund'], False)
        T['mund'].scale = (0.5, 1.0, 0.7)
    elif pose == 'schreck':
        arme(10, 150, 10, 150)
        schwing(bl_, 12)
        schwing(br, -12)
        augen_art(T, 'gross')
        verstecke(T['mund'], False)
        T['muetze'].location = (T['muetze_basis'][0], 0, T['muetze_basis'][2] + 3.5)
        drehen(T['muetze'], y=-8)
        w.location = (0, 0, 3 * g)
    elif pose == 'fallen':
        arme(40 * s, 125 + 25 * co, -40 * s, 125 - 25 * co)
        schwing(bl_, 40 + 15 * s)
        schwing(br, -35 - 15 * s)
        augen_art(T, 'gross')
        verstecke(T['mund'], False)
        drehen(T['muetze'], y=-18)
    elif pose == 'fliegen':
        if c.get('fluegel'):
            schlag = 55 * s
            schwing(al, 5, 95 + schlag, 1)
            schwing(ar_, 5, 95 + schlag, -1)
            schwing(bl_, -35)
            schwing(br, -35)
            drehen(T['rumpf'], y=25)
            drehen(T['kopf'], y=-22)
        elif c.get('flughaut'):
            schwing(al, 0, 88 + 6 * s, 1)
            schwing(ar_, 0, 88 + 6 * s, -1)
            schwing(bl_, -20, 30)
            schwing(br, -20, 30)
            drehen(T['becken'], y=30)
            drehen(T['kopf'], y=-25)
            for h in T['flughaut']:
                verstecke(h, False)
        else:
            arme(15, 165, 15, 165)
            schwing(bl_, 18 + 12 * s)
            schwing(br, 8 - 12 * s)
            drehen(T['kopf'], y=-6)
    elif pose == 'frech':
        verstecke(T['zunge'], False)
        verstecke(T['mund'], False)
        T['mund'].scale = (0.5, 1.1, 0.9)
        arme(0, 25, 40, 150 + 10 * s, 10 * s)
        drehen(T['kopf'], x=6 * s, y=-4)
        drehen(T['rumpf'], x=-3 * s)
    elif pose == 'werfen':
        verstecke(T['ball'], p > 0.66)
        if p < 0.34:
            arme(0, 12, -60, 35)
            drehen(T['rumpf'], z=-14)
        elif p < 0.67:
            arme(0, 12, 70, 150)
            drehen(T['rumpf'], z=4)
        else:
            arme(0, 12, 110, 40)
            drehen(T['rumpf'], z=14, y=8)
        verstecke(T['mund'], False)
        T['mund'].scale = (0.5, 1.3, 0.9)
    elif pose == 'sitzen':
        w.location = (0, 0, -c.get('bein', 9.5) * 1.1 * g)
        schwing(bl_, 80)
        schwing(br, 70)
        arme(-20, 45, -20, 45)
        drehen(T['rumpf'], y=-12)
        drehen(T['kopf'], x=8, y=-5)
        augen_art(T, 'zu')
    elif pose == 'liegen':
        # rücklings im Gras/Sand/Laub, alle viere von sich gestreckt
        if T.get('krabbe'):
            drehen(w, x=180)
            w.location = (0, 0, 24)
        else:
            drehen(w, y=-90)
            tiefe = c.get('rumpfbreite', 11) * 0.8 * g
            w.location = ((c.get('bein', 9.5) + 12) * g, 0, tiefe)
        schwing(bl_, 35)
        schwing(br, 20)
        arme(30, 60, 10, 70)
        augen_art(T, 'zu')
        verstecke(T['mund'], False)
        T['mund'].scale = (0.5, 0.9, 0.6)
    if T.get('halten') and pose not in ('fliegen', 'liegen', 'fallen'):
        schwing(ar_, 10, 150, -1)
    if T.get('halten') and pose in ('fliegen', 'fallen'):
        schwing(ar_, 10, 165, -1)
    if 'schal1' in T:
        flatter = math.sin(TAU * p * 2)
        lauf = 1.0 if pose in ('rennen', 'gehen', 'fallen', 'schreck') else 0.3
        drehen(T['schal1'], y=-25 * lauf + 6 * flatter, z=-10)
        drehen(T['schal2'], y=-12 * lauf - 10 * flatter)


# ------------------------------------------------------------------ Krabbe


def baue_krabbe(c):
    T = {'cfg': c}
    gold = c.get('gold', False)
    panzer = toon(gold_oder(c, c['panzer']), glanz=gold or c.get('glanz', False))
    hell = toon(gold_oder(c, c.get('hell', '#ffb08a')))
    T['wurzel'] = w = gelenk('wurzel')
    T['becken'] = b = gelenk('becken', w, (0, 0, 13))
    T['rumpf'] = r = gelenk('rumpf', b)
    kugel('panzer', 16, (0, 0, 2), panzer, r, skala=(0.85, 1.35, 0.62), seg=32)
    kugel('bauchplatte', 12, (3, 0, -3), hell, r, skala=(0.8, 1.3, 0.35))
    for s, n in ((1, 'L'), (-1, 'R')):
        bein = gelenk('bein' + n, b, (0, s * 13, -2))
        for i, dx in enumerate((-6, 0, 6)):
            stab('beinchen%d' % i, (dx, 0, 0), (dx * 1.3, s * 10, -6), 1.5, 1.2, panzer, bein, seg=10)
            stab('fuesschen%d' % i, (dx * 1.3, s * 10, -6), (dx * 1.4, s * 12, -12.5), 1.2, 0.6, panzer, bein, seg=10)
        T['bein' + n] = bein
        arm = gelenk('arm' + n, r, (6, s * 16, 3))
        zylinder('oberarm' + n, 2.4, 2.2, 8, panzer, arm)
        schere = gelenk('schere' + n, arm, (0, 0, -9))
        kugel('scherenhand', 5.2, (0, 0, -4), panzer, schere, skala=(0.85, 0.75, 1.15), seg=20)
        kugel('scherenfinger', 2.6, (1.5, 0, -10.5), panzer, schere, skala=(0.8, 0.7, 1.6), seg=12)
        kugel('scherendaumen', 2.0, (-2.6, 0, -9.5), panzer, schere, skala=(0.8, 0.7, 1.4), seg=12)
        T['arm' + n] = arm
    T['kopf'] = k = gelenk('kopf', r, (8, 0, 6))
    T['muetze_basis'] = (0, 0, 0)
    T['muetze'] = m = gelenk('muetze', k, (0, 0, 0))
    for s, n in ((1, 'L'), (-1, 'R')):
        stab('augenstiel' + n, (0, s * 4, 0), (1, s * 5.5, 11), 1.3, 1.1, panzer, m, seg=10)
        a = kugel('auge' + n, 3.6, (1.5, s * 5.6, 13.5), toon('#ffffff'), m, skala=(0.85, 0.85, 1.05), seg=16)
        pu = kugel('pupille' + n, 1.9, (4.2, s * 5.4, 13.5), flach('#20161f'), m, seg=12)
        T['auge' + n], T['pupille' + n] = a, pu
    if c.get('stirnband'):
        for s in (1, -1):
            ring('schweissband', 2.0, 0.8, (1, s * 5.5, 9), toon(c['stirnband']), m)
    if c.get('brille'):
        for s in (1, -1):
            kugel('brillenglas', 3.2, (4.6, s * 5.6, 13.6), toon('#1d1d26', glanz=True), m, skala=(0.35, 1.2, 0.8), seg=14)
    T['mund'] = kugel('mund', 2.2, (12.6, 0, 1.5), flach('#7a1f2a'), r, skala=(0.4, 1.4, 0.8), seg=12)
    T['zunge'] = kugel('zunge', 1.4, (12.8, 0, 0.6), toon('#ef6a8a'), r, seg=10)
    T['krabbe'] = True
    T['ball'] = kugel('wurfball', 3, (0, 0, -14), toon('#ffffff'), T['armR'], seg=12)
    verstecke(T['ball'])
    c.setdefault('armruhe', (70, 25))
    c.setdefault('rumpfbreite', 10)
    c.setdefault('bein', 2)
    return T


# ------------------------------------------------------------------ Kleine gemütliche Figuren (Rolle „Schneemann“)


def baue_kueken(c):
    T = {'cfg': c}
    gelb = toon('#ffd84a')
    T['wurzel'] = w = gelenk('wurzel')
    T['koerper'] = k = gelenk('koerper', w, (0, 0, 6))
    kugel('rumpf', 13, (0, 0, 11), gelb, k, skala=(1, 0.95, 0.95), seg=28)
    for s, n in ((1, 'L'), (-1, 'R')):
        arm = gelenk('arm' + n, k, (0, s * 11.5, 14))
        kugel('fluegel', 1, (-1, 0, -4), gelb, arm, skala=(4.5, 1.6, 6))
        T['arm' + n] = arm
        stab('bein', (0, s * 4, 2), (1, s * 4, -5), 1.0, 0.9, toon('#ff9a1f'), k, seg=8)
        kugel('fuss', 2.6, (3, s * 4, -5.4), toon('#ff9a1f'), k, skala=(1.4, 1, 0.4), seg=10)
    T['kopf'] = kp = gelenk('kopf', k, (2, 0, 28))
    kugel('kopfkugel', 9, (0, 0, 0), gelb, kp, seg=24)
    stab('schnabel', (7.5, 0, -1), (12, 0, -1.8), 2.4, 0.4, toon('#ff9a1f'), kp, seg=12)
    T.update(baue_augen(kp, 6.8, 3.6, 1.8, 2.3))
    T['mund'] = kugel('mund', 1.6, (9.5, 0, -3.5), flach('#7a1f2a'), kp, seg=10)
    loft('schale', [(4, 9.4, 9.4, 0), (8, 8.3, 8.3, 0), (11, 5, 5, 0), (12.5, 0.4, 0.4, 0)], toon('#fffaf0'), kp, zacken=7, zacken_tiefe=2.5)
    for i in range(3):
        kugel('fleck', 1.4, (math.cos(i * 2.1) * 7, math.sin(i * 2.1) * 7, 8), toon('#8ee06a'), kp, skala=(1, 1, 0.5), seg=8)
    return T


def baue_schnecke(c):
    T = {'cfg': c}
    haut = toon('#c9d67a')
    T['wurzel'] = w = gelenk('wurzel')
    T['koerper'] = k = gelenk('koerper', w)
    kugel('fuss', 1, (2, 0, 3.5), haut, k, skala=(20, 6.5, 4.5), seg=24)
    T['haus'] = h = gelenk('haus', k, (-4, 0, 17))
    kugel('haus', 13, (0, 0, 0), toon('#d9883a'), h, skala=(1, 0.75, 1), seg=28)
    for i, (rad, dx, dz) in enumerate(((10, 1, 1), (6.5, 2, 2), (3.2, 2.5, 2.5))):
        ring('spirale%d' % i, rad, 1.3, (dx, 0, dz), toon('#9c5524'), h, rot=(math.radians(90), 0, 0), skala=(1, 1, 1.35))
    T['kopf'] = kp = gelenk('kopf', k, (19, 0, 8))
    kugel('kopfkugel', 6, (0, 0, 2), haut, kp, skala=(1, 1, 1.15), seg=20)
    for s, n in ((1, 'L'), (-1, 'R')):
        stab('fuehler' + n, (0, s * 2, 7), (1, s * 4.5, 16), 0.9, 0.8, haut, kp, seg=8)
    T['augeL'] = kugel('augeL', 2.4, (1.2, 4.5, 17.5), toon('#ffffff'), kp, skala=(0.85, 0.85, 1.05), seg=14)
    T['augeR'] = kugel('augeR', 2.4, (1.2, -4.5, 17.5), toon('#ffffff'), kp, skala=(0.85, 0.85, 1.05), seg=14)
    T['pupilleL'] = kugel('pupilleL', 1.2, (3.1, 4.3, 17.4), flach('#20161f'), kp, seg=10)
    T['pupilleR'] = kugel('pupilleR', 1.2, (3.1, -4.3, 17.4), flach('#20161f'), kp, seg=10)
    T['mund'] = kugel('mund', 1.5, (5.6, 0, 0.5), flach('#7a1f2a'), kp, skala=(0.5, 1.4, 0.7), seg=10)
    kugel('wange', 1.2, (5, 3, 2.2), toon('#f08a8a'), kp, skala=(0.5, 1, 0.8), seg=10)
    return T


def baue_ente(c):
    T = {'cfg': c}
    gelb = toon('#ffd23f', glanz=True)
    T['wurzel'] = w = gelenk('wurzel')
    T['koerper'] = k = gelenk('koerper', w)
    kugel('rumpf', 14, (0, 0, 10), gelb, k, skala=(1.3, 1, 0.75), seg=28)
    kugel('schwanz', 5, (-16, 0, 17), gelb, k, skala=(1, 0.8, 1.2), seg=14)
    for s, n in ((1, 'L'), (-1, 'R')):
        arm = gelenk('arm' + n, k, (-2, s * 12.5, 14))
        kugel('fluegel', 1, (-3, 0, -2), gelb, arm, skala=(7, 1.6, 4))
        T['arm' + n] = arm
    T['kopf'] = kp = gelenk('kopf', k, (8, 0, 27))
    kugel('kopfkugel', 9.5, (0, 0, 0), gelb, kp, seg=24)
    kugel('schnabel', 1, (9.5, 0, -2.2), toon('#ff8a1f', glanz=True), kp, skala=(5, 4.2, 1.8), seg=16)
    T.update(baue_augen(kp, 7.0, 3.8, 2.4, 2.4))
    T['mund'] = kugel('mund', 1.2, (12, 0, -3.6), flach('#7a1f2a'), kp, seg=10)
    ring('badekappe', 8, 1.2, (-1, 0, 5.5), toon('#ff5e7e'), kp, skala=(1, 1, 0.6))
    return T


def baue_vogelscheuche(c):
    T = {'cfg': c}
    holz = toon('#7a4e2c')
    T['wurzel'] = w = gelenk('wurzel')
    T['koerper'] = k = gelenk('koerper', w)
    zylinder('pfahl', 2, 2, 66, holz, k, loc=(0, 0, 66))
    loft('hemd', [(28, 9, 8, 0), (40, 9.5, 8.5, 0.5), (54, 9, 8, 0.4), (58, 6, 6, 0), (60, 2.5, 2.5, 0)], toon('#c94a2a'), k)
    for z in (34, 46):
        loft('karo', [(z, 9.6, 8.6, 0.4), (z + 2, 9.6, 8.6, 0.4)], toon('#f2c14e'), k, kanten=30)
    quader('flicken', (1.2, 5, 5), (9.6, -3, 42), toon('#4f7ac9'), k, fase=0.4)
    for i in range(7):
        a = i * TAU / 7
        stab('stroh', (math.cos(a) * 7, math.sin(a) * 6.5, 29), (math.cos(a) * 9, math.sin(a) * 8.5, 22), 0.9, 0.4, toon('#e8c36a'), k, seg=6)
    for s, n in ((1, 'L'), (-1, 'R')):
        arm = gelenk('arm' + n, k, (0, s * 8, 54))
        zylinder('aermel', 3.4, 3.2, 18, toon('#c94a2a'), arm)
        for j in range(4):
            stab('handstroh', (0, 0, -17), (math.cos(j) * 2.5, s * 1.5, -24 - j), 0.8, 0.3, toon('#e8c36a'), arm, seg=6)
        T['arm' + n] = arm
    T['kopf'] = kp = gelenk('kopf', k, (0, 0, 70))
    kugel('sack', 10, (0, 0, 0), toon('#e3c896'), kp, seg=24, skala=(1, 1, 1.05))
    T.update(baue_augen(kp, 8.6, 3.6, 2.2, 2.5, '#ffffff'))
    kugel('nase', 2.2, (9.8, 0, -0.5), toon('#ff8a1f'), kp, skala=(1.4, 1, 0.9), seg=12)
    for i in range(5):
        kugel('naht', 0.7, (9.0, -3.2 + i * 1.6, -5 + abs(i - 2) * -0.6), flach('#5a3a26'), kp, seg=8)
    T['mund'] = kugel('mund', 1.6, (9.3, 0, -5.4), flach('#7a1f2a'), kp, skala=(0.5, 1.4, 0.8), seg=10)
    T['hut'] = h = gelenk('hut', kp, (0, 0, 7))
    zylinder('krempe', 15, 15, 1.2, toon('#d6b25a'), h, loc=(0, 0, 0.6))
    loft('hutkopf', [(0, 8, 8, 0), (7, 6.5, 6.5, -0.5), (8.5, 0.5, 0.5, -0.8)], toon('#d6b25a'), h)
    ring('hutband', 7.8, 1.0, (0, 0, 1.5), toon('#4f7ac9'), h)
    kugel('kraehe', 3.2, (-3, 4, 9.5), toon('#2b2b33'), h, skala=(1.3, 0.8, 0.9), seg=12)
    stab('kraehenschnabel', (0.8, 4, 10), (3.5, 4, 9.5), 0.9, 0.2, toon('#ffb000'), h, seg=8)
    return T


def pose_klein(T, pose, p):
    s = math.sin(TAU * p)
    w = T['wurzel']
    w.location = (0, 0, 0)
    drehen(w)
    drehen(T['koerper'])
    drehen(T['kopf'])
    if 'armL' in T:
        schwing(T['armL'], 0, 10, 1)
        schwing(T['armR'], 0, 10, -1)
    if 'augeL' in T:
        augen_art(T, 'normal')
    verstecke(T['mund'])
    art = T['cfg'].get('art')
    if pose == 'gehen':
        if art == 'schnecke':
            T['koerper'].scale = (1 + 0.06 * s, 1, 1 - 0.04 * s)
            drehen(T['kopf'], y=-6 * s)
        elif art == 'vogelscheuche':
            drehen(T['koerper'], x=5 * s)
            schwing(T['armL'], 0, 85 + 10 * s, 1)
            schwing(T['armR'], 0, 85 - 10 * s, -1)
        else:
            drehen(T['koerper'], x=9 * s)
            drehen(T['kopf'], x=-6 * s, y=-4)
            if 'armL' in T:
                schwing(T['armL'], 0, 20 + 30 * max(0, s), 1)
                schwing(T['armR'], 0, 20 + 30 * max(0, -s), -1)
    elif pose == 'schreck':
        if 'augeL' in T:
            augen_art(T, 'gross')
        verstecke(T['mund'], False)
        w.location = (0, 0, 4)
        drehen(T['kopf'], y=8)
        if 'armL' in T:
            schwing(T['armL'], 0, 70 if art != 'vogelscheuche' else 110, 1)
            schwing(T['armR'], 0, 70 if art != 'vogelscheuche' else 110, -1)
    else:
        if art == 'vogelscheuche':
            schwing(T['armL'], 0, 85, 1)
            schwing(T['armR'], 0, 85, -1)
        drehen(T['kopf'], y=-3)
    if art == 'vogelscheuche' and pose != 'gehen' and pose != 'schreck':
        pass


# ------------------------------------------------------------------ Vierbeiner (Rolle „Rentier“)


def baue_vierbeiner(c):
    T = {'cfg': c}
    fell = toon(c['fell'])
    hell = toon(c.get('hell', c['fell']))
    dunkel = toon(c.get('dunkel', '#3b2a20'))
    bh = c['beinlaenge']  # Länge eines Beinabschnitts
    rx, ry, rz = c['rumpf']  # Halbachsen des Rumpfs
    zk = bh * 2 + rz * 0.6
    T['wurzel'] = w = gelenk('wurzel')
    T['koerper'] = k = gelenk('koerper', w, (0, 0, zk))
    kugel('rumpf', 1, (0, 0, 0), fell, k, skala=(rx, ry, rz), seg=32)
    if c.get('bauch'):
        kugel('bauch', 1, (2, 0, -rz * 0.35), hell, k, skala=(rx * 0.85, ry * 0.85, rz * 0.6))
    if c.get('wolle'):
        for i in range(22):
            a = i * 2.39996
            zz = 1 - 2 * (i + 0.5) / 22
            if zz < -0.45:
                continue
            q = math.sqrt(1 - zz * zz)
            kugel('wolle', min(rx, ry) * 0.42, (math.cos(a) * q * rx * 0.92, math.sin(a) * q * ry * 0.92, zz * rz * 0.92), fell, k, seg=12)
    if c.get('flecken'):
        for i in range(7):
            a = 0.6 + i * 0.5
            kugel('fleck', 1.6, (rx * (0.55 - i * 0.16), (1 if i % 2 else -1) * ry * 0.6, rz * 0.72), toon('#fff4e0'), k, seg=8)
    if c.get('stacheln'):
        for i in range(48):
            a = i * 2.39996
            zz = 1 - 1.5 * (i + 0.5) / 48
            q = math.sqrt(max(0, 1 - zz * zz))
            x, y, z = math.cos(a) * q, math.sin(a) * q, zz
            if x > 0.55:
                continue
            p0 = (x * rx * 0.85, y * ry * 0.85, z * rz * 0.85)
            p1 = (x * rx * 1.3 - 3, y * ry * 1.3, z * rz * 1.3 + 1)
            stab('stachel', p0, p1, 1.8, 0.2, toon('#6b4a35' if i % 3 else '#8d6948'), k, seg=6)
    if c.get('panzer'):
        loft('panzer', [(-rz * 0.2, rx * 1.08, ry * 1.08, 0), (rz * 0.3, rx * 1.05, ry * 1.05, 0), (rz * 0.85, rx * 0.7, ry * 0.7, 0), (rz * 1.08, 0.5, 0.5, 0)], toon('#4f8a3a'), k, seg=28)
        ring('panzerrand', rx * 1.05, 1.4, (0, 0, -rz * 0.2), toon('#c9b26a'), k, skala=(1, ry / rx, 1), seg=32)
        for i in range(7):
            a = i * TAU / 6
            pos = (0, 0, rz * 1.0) if i == 6 else (math.cos(a) * rx * 0.55, math.sin(a) * ry * 0.55, rz * 0.7)
            kugel('platte', 1, pos, toon('#6fae4f'), k, skala=(rx * 0.24, ry * 0.24, 1.6), seg=12)
    if c.get('schwanz'):
        kugel('schwanz', c['schwanz'], (-rx * 0.98, 0, rz * 0.35), hell if c.get('schwanzhell') else fell, k, skala=(0.8, 0.8, 1.1), seg=12)
    beine = {}
    bf = toon(c.get('beinfarbe', c['fell']))
    for nx, x in (('V', rx * 0.6), ('H', -rx * 0.6)):
        for s, ns in ((1, 'L'), (-1, 'R')):
            g = gelenk('bein' + nx + ns, k, (x, s * ry * 0.5, -rz * 0.45))
            zylinder('oberbein', c.get('beinr', 3) * 1.25, c.get('beinr', 3), bh, bf, g)
            knie = gelenk('knie' + nx + ns, g, (0, 0, -bh + 0.5))
            zylinder('unterbein', c.get('beinr', 3), c.get('beinr', 3) * 0.85, bh, bf, knie)
            kugel('huf', c.get('beinr', 3) * 1.05, (0.6, 0, -bh - 0.3), dunkel if c.get('hufe', True) else bf, knie, skala=(1.25, 1, 0.75), seg=12)
            beine[nx + ns] = (g, knie)
    T['beine'] = beine
    hl, hw = c.get('hals', (10, 5))
    T['hals'] = h = gelenk('hals', k, (rx * 0.8, 0, rz * 0.2))
    zylinder('halsrohr', hw, hw * 1.15, hl, toon(c.get('kopffarbe', c['fell'])) if c.get('panzer') else fell, h, rot=(0, math.radians(-140), 0), nach_unten=True)
    kr = c.get('kopf', 8)
    T['kopf'] = kp = gelenk('kopf', h, (hl * 0.6, 0, hl * 0.78))
    kopffarbe = toon(c.get('kopffarbe', c['fell']))
    kugel('kopfkugel', kr, (0, 0, 0), kopffarbe, kp, skala=(1.15, 0.92, 0.95), seg=26)
    schnauze = c.get('schnauze', 'reh')
    if schnauze == 'spitz':
        stab('schnauze', (kr * 0.7, 0, -kr * 0.15), (kr * 1.8, 0, -kr * 0.35), kr * 0.55, kr * 0.18, toon(c.get('schnauzenfarbe', '#f2d7b0')), kp)
        kugel('nase', kr * 0.22, (kr * 1.85, 0, -kr * 0.35), toon('#2b1f24', glanz=True), kp, seg=12)
        mund = (kr * 1.3, 0, -kr * 0.6)
    elif schnauze == 'schildkroete':
        kugel('nase', kr * 0.1, (kr * 1.1, 0, -kr * 0.05), flach('#2b4a2a'), kp, seg=8)
        mund = (kr * 1.05, 0, -kr * 0.4)
    else:
        kugel('schnauze', kr * 0.7, (kr * 1.0, 0, -kr * 0.38), toon(c.get('schnauzenfarbe', c['fell'])), kp, skala=(1.2, 0.85, 0.8))
        kugel('nase', kr * 0.3, (kr * 1.75, 0, -kr * 0.25), toon(c.get('nasenfarbe', '#2b1f24'), glanz=True), kp, skala=(1, 1.2, 0.9), seg=12)
        mund = (kr * 1.5, 0, -kr * 0.75)
    T.update(baue_augen(kp, kr * 0.72, kr * 0.48, kr * 0.28, kr * 0.28))
    ohren = c.get('ohren')
    for s in (1, -1):
        if ohren == 'gross':
            kugel('ohr', kr * 0.32, (-kr * 0.3, s * kr * 0.95, kr * 0.5), kopffarbe, kp, skala=(0.9, 2.1, 1.0), rot=(math.radians(35 * s), 0, 0), seg=14)
            kugel('ohrinnen', kr * 0.22, (-kr * 0.22, s * kr * 1.05, kr * 0.55), toon('#f2c0a8'), kp, skala=(0.5, 2.0, 0.8), rot=(math.radians(35 * s), 0, 0), seg=12)
        elif ohren == 'haengend':
            kugel('ohr', kr * 0.3, (-kr * 0.1, s * kr * 1.0, kr * 0.05), toon(c.get('ohrfarbe', c.get('kopffarbe', c['fell']))), kp, skala=(0.8, 2.0, 0.7), rot=(math.radians(-25 * s), 0, 0), seg=14)
        elif ohren == 'klein':
            kugel('ohr', kr * 0.22, (-kr * 0.25, s * kr * 0.72, kr * 0.55), kopffarbe, kp, skala=(0.6, 1, 1), seg=12)
    if c.get('wolle'):
        for i in range(5):
            kugel('stirnlocke', kr * 0.32, (-kr * 0.1 + (i % 2) * 2, (i - 2) * kr * 0.25, kr * 0.85), fell, kp, seg=10)
    T['mund'] = kugel('mund', kr * 0.2, mund, flach('#5a1a22'), kp, skala=(0.6, 1.2, 1), seg=12)
    return T


# ------------------------------------------------------------------ Dinge am Fallschirm (Rolle „Geschenk“)


def baue_osterei():
    g = gelenk('ei')
    profil = [(0, 0.5), (1.5, 7), (5, 10.5), (10, 11.4), (16, 10.4), (22, 7.4), (26, 3.6), (27.5, 0.5)]
    loft('eischale', [(z, r, r, 0) for z, r in profil], toon('#ff8fc0', glanz=True), g, seg=28, kanten=80)
    for z, r, f in ((8, 11.1, '#ffd54f'), (15, 10.9, '#5ec8ff'), (20.5, 8.6, '#ffffff')):
        ring('band', r, 1.1, (0, 0, z), toon(f), g, seg=32)
    for i in range(6):
        a = i * TAU / 6 + 0.3
        kugel('punkt', 1.4, (math.cos(a) * 11.1, math.sin(a) * 11.1, 11.5), toon('#8ee06a'), g, seg=10)
    return {'wurzel': g}


def baue_blumentopf():
    g = gelenk('topf')
    loft('topf', [(0, 8, 8, 0), (13, 11, 11, 0), (13.5, 12.5, 12.5, 0), (17, 12.5, 12.5, 0), (17.2, 10.8, 10.8, 0)], toon('#c9643a'), g, seg=28, kanten=40)
    kugel('erde', 10.6, (0, 0, 16.5), toon('#5a3a26'), g, skala=(1, 1, 0.15))
    stab('stiel', (0, 0, 16), (1, 0, 30), 0.9, 0.8, toon('#4f9a3a'), g, seg=8)
    for s in (1, -1):
        kugel('blatt', 1, (s * 3, 0, 22), toon('#5cb13a'), g, skala=(4.5, 1.4, 2), rot=(0, math.radians(-30 * s), 0))
    for i in range(6):
        a = i * TAU / 6
        kugel('bluetenblatt', 2.6, (1 + math.cos(a) * 3.6, math.sin(a) * 3.6, 33), toon('#ff5e7e'), g, skala=(1, 1, 0.6), seg=12)
    kugel('bluetenmitte', 2.4, (1, 0, 33.5), toon('#ffd54f'), g, seg=12)
    return {'wurzel': g}


def baue_wasserball():
    g = gelenk('ball')
    kugel('ballkugel', 12, (0, 0, 13), toon('#ffffff', glanz=True), g, seg=32)
    for i, f in enumerate(('#e53935', '#1e88e5', '#ffd54f')):
        bahn = kugel('bahn%d' % i, 13, (0, 0, 13), toon(f, glanz=True), g, skala=(1.0, 0.55, 1.0), seg=32)
        bahn.rotation_euler = (0, 0, i * math.pi / 3 + 0.4)
    kugel('kappe', 3, (0, 0, 26), toon('#ffffff'), g, skala=(1, 1, 0.35), seg=14)
    return {'wurzel': g}


def baue_apfel():
    g = gelenk('apfel')
    loft('apfel', [(0.5, 3, 3, 0), (2, 9, 9, 0), (7, 12.5, 12.5, 0), (14, 12.8, 12.8, 0), (20, 10.5, 10.5, 0), (22.5, 6, 6, 0), (21.5, 1.5, 1.5, 0)], toon('#e53935', glanz=True), g, seg=28, kanten=80)
    stab('stiel', (0, 0, 21), (1, 0, 27), 0.9, 0.6, toon('#6b4329'), g, seg=8)
    kugel('blatt', 1, (4.5, 0, 26), toon('#5cb13a'), g, skala=(4.5, 2, 0.8), rot=(0, math.radians(-25), math.radians(20)))
    kugel('glanzfleck', 2.4, (6, -9.5, 15), toon('#ff8a80'), g, skala=(0.5, 0.6, 1), seg=10)
    return {'wurzel': g}


# ------------------------------------------------------------------ Gartenzwerge (Wichtel-Bauplan)

WICHTEL_FARBEN.update(
    {
        'zwerg': dict(hut='#d62e2e', kittel='#2f6fd8', hose='#6b4a2e', stiefel='#3a2a20', haut='#f4c7a1', nase='#ec9b80'),
        'flitzezwerg': dict(hut='#2e9b4a', kittel='#f0a12c', hose='#3e4a6b', stiefel='#3a2a20', haut='#f4c7a1', nase='#ec9b80'),
        'pustezwerg': dict(hut='#7b4fc9', kittel='#e85d9a', hose='#3e4a6b', stiefel='#3a2a20', haut='#f4c7a1', nase='#ec9b80'),
        'goldzwerg': dict(hut='#ffd54a', kittel='#ffcc33', hose='#c79a1e', stiefel='#b8860b', haut='#ffe7a0', nase='#ffcf70'),
    }
)


def baue_gartenzwerg(typ):
    """Gartenzwerg: Wichtel mit spitzer Mütze ohne Bommel, langem Bart und Schaufel."""
    basis = {'zwerg': 'wichtel', 'flitzezwerg': 'flink', 'pustezwerg': 'wichtel', 'goldzwerg': 'gold'}[typ]
    alte = WICHTEL_FARBEN[basis]
    WICHTEL_FARBEN[basis] = WICHTEL_FARBEN[typ]
    T = baue_wichtel(basis)
    WICHTEL_FARBEN[basis] = alte
    gold = typ == 'goldzwerg'
    k = T['kopf']
    kugel('langbart', 9, (5.5, 0, -10.5), toon('#fff3c4' if gold else '#ffffff'), k, skala=(0.75, 1.0, 1.25))
    verstecke(T['bommel'])
    for o in T['muetze'].children:
        if o.name.startswith('krempe'):
            verstecke(o)
    T['zipfel'].scale = (1, 1, 1.18)
    T['zipfel'].rotation_euler = (0, math.radians(8), 0)
    if typ == 'pustezwerg':
        T['halten'] = True
        hand = T['armR']
        stab('stiel', (0, 0, -13), (0, 0, -40), 0.6, 0.5, toon('#6aa84f'), hand, seg=8)
        kugel('blumenkopf', 8.5, (0, 0, -47), toon('#ffffff'), hand, seg=20)
        for i in range(26):
            a = i * 2.39996
            zz = 1 - 2 * (i + 0.5) / 26
            q = math.sqrt(1 - zz * zz)
            kugel('schirmchen', 1.7, (math.cos(a) * q * 9.5, math.sin(a) * q * 9.5, -47 - zz * 9.5), toon('#f4f8ff'), hand, seg=8)
    elif typ != 'flitzezwerg':
        hand = T['armL']
        stab('schaufelstiel', (0, 0, -12), (6, 0, -30), 0.8, 0.8, toon('#8a5a35'), hand, seg=8)
        quader('schaufelblatt', (5, 6, 1.2), (7.5, 0, -33), toon('#9aa0ad', glanz=True), hand, rot=(0, math.radians(30), 0), fase=0.4)
    return T


def pose_gartenzwerg(T, typ, pose, p):
    basis = 'flink' if typ == 'flitzezwerg' else 'wichtel'
    if pose == 'liegen':
        pose_wichtel(T, basis, 'stehen', 0)
        drehen(T['wurzel'], y=-90)
        T['wurzel'].location = (22, 0, 10)
        schwing(T['beinL'], 35)
        schwing(T['beinR'], 20)
        schwing(T['armL'], 30, 60, 1)
        schwing(T['armR'], 10, 70, -1)
        augen_art(T, 'zu')
        return
    drehen(T['wurzel'])
    if pose == 'fliegen' and 'propeller' not in T:
        pose_wichtel(T, basis, 'stehen', 0)
        schwing(T['armL'], 15, 120, 1)
        schwing(T['armR'], 10, 165, -1)
        schwing(T['beinL'], 18 + 12 * math.sin(TAU * p))
        schwing(T['beinR'], 8 - 12 * math.sin(TAU * p))
        drehen(T['kopf'], y=-6)
        return
    pose_wichtel(T, basis, pose, p)
    T['zipfel'].rotation_euler = (0, math.radians(8), 0)
    if T.get('halten'):
        schwing(T['armR'], 10, 165 if pose in ('fliegen', 'fallen') else 150, -1)


# ------------------------------------------------------------------ Einstellungen der Figuren

HASE = dict(fell='#c9a27a', bauch='#fff4e6', pfote='#fff4e6', ohren='lang', schwanz='puschel', gesicht='hase', kopf=10.5, rumpfbreite=11)
ZWEI = {
    # Ostern
    'hase': dict(HASE, weste='#5ec8ff', fliege='#ff5e7e'),
    'flitzehase': dict(HASE, fell='#a9a4b8', bauch='#ffffff', pfote='#ffffff', schal='#ffd54f', fuss=1.8),
    'ballonhase': dict(HASE, fell='#f4efe8', bauch='#ffffff', pfote='#ffffff', ohrinnen='#ffb0c8', ballons=True, fliege='#7b4fc9'),
    'goldhase': dict(HASE, gold=True),
    'fuchs': dict(fell='#e2702a', bauch='#fff4e6', pfote='#3a2a2a', schuh='#3a2a2a', ohren='spitz', ohrfarbe='#e2702a', ohrinnen='#3a2a2a', schwanz='fuchs', gesicht='fuchs', schnauze='#e2702a', backen='#fff4e6', kopf=11, rumpfbreite=12.5, rumpfhoehe=23, bein=11, ballfarbe='#ff6fa8', groesse=1.05),
    'osterchef': dict(HASE, fell='#f4efe8', bauch='#ffffff', pfote='#ffffff', weste='#c62828', fliege='#ffd54f', korb=True, groesse=1.32, rumpfbreite=13),
    # Frühling
    'maulwurf': dict(fell='#3a3440', bauch='#5a5260', pfote='#f2a3b8', gesicht='maulwurf', ohren='rund', ohrfarbe='#3a3440', rumpfbreite=13, rumpfhoehe=22, kopf=10.5, fuss=1.9, ballfarbe='#6b4a2e', brille=False, haar=None, hut='kappe', hutfarbe='#ffd54f', schirmfarbe='#e0a800'),
    'gaertnerin': dict(fell='#6aa84f', oberteil='#6aa84f', aermel='#f4c7a1', haut='#f4c7a1', hand='#f4c7a1', hose='#6b4a2e', schuh='#7a4e2c', gesicht='mensch', haar='#c26a2a', zoepfe=True, hut='stroh', schuerze='#fff2d6', giesskanne=True, groesse=1.28, rumpfbreite=11.5, bein=11, kopf=10),
    # Sommer
    'moewe': dict(fell='#ffffff', bauch='#ffffff', pfote='#ffb000', schuh='#ffb000', hose='#ffb000', gesicht='vogel', fluegel='#c9d1dc', fluegelspitze='#3a3a44', schwanz='feder', kopf=9, rumpfbreite=10.5, bein=8, fuss=1.9),
    'seehund': dict(fell='#8d97a8', bauch='#c8ccd6', gesicht='seehund', flossen=True, rumpfbreite=13, rumpfhoehe=25, bein=5, kopf=10.5, ballfarbe='#7fd0ff', schal='#e53935'),
    'bademeister': dict(fell='#e53935', oberteil='#e53935', aermel='#e8b088', haut='#e8b088', hand='#e8b088', hose='#ffd54f', schuh='#ffffff', gesicht='mensch', haar='#3a2a20', hut='kappe', hutfarbe='#ffffff', schirmfarbe='#1e88e5', brille=True, pfeife=True, rettungsring=True, groesse=1.3, rumpfbreite=12, bein=11, kopf=10),
    # Herbst
    'eichhoernchen': dict(fell='#c8622a', bauch='#f6e2c2', pfote='#a8501f', ohren='pinsel', ohrinnen='#f2b39a', schwanz='buschig', gesicht='eichhoernchen', kopf=10, rumpfbreite=10.5, nuss=True),
    'flitzehoernchen': dict(fell='#9c5a3a', bauch='#f6e2c2', pfote='#7c4228', ohren='pinsel', ohrinnen='#f2b39a', schwanz='buschig', gesicht='eichhoernchen', kopf=10, rumpfbreite=10.5, schal='#2e9b4a', fuss=1.8),
    'flughoernchen': dict(fell='#a89884', bauch='#fff4e6', pfote='#8a7a66', ohren='spitz', ohrinnen='#f2b39a', schwanz='buschig', gesicht='eichhoernchen', kopf=10, rumpfbreite=10.5, flughaut=True, hautfarbe='#c9b8a0', augenfarbe='#ffffff'),
    'goldhoernchen': dict(fell='#c8622a', bauch='#f6e2c2', ohren='pinsel', schwanz='buschig', gesicht='eichhoernchen', kopf=10, rumpfbreite=10.5, gold=True, nuss=True),
    'waschbaer': dict(fell='#8d8a92', bauch='#d6d2d8', pfote='#3a3238', schuh='#3a3238', ohren='spitz', ohrfarbe='#6a6670', ohrinnen='#d6d2d8', schwanz='ring', gesicht='waschbaer', schnauze='#e8e4ea', backen='#ffffff', kopf=11, rumpfbreite=13, rumpfhoehe=22, bein=10.5, ballfarbe='#e0782a'),
    'foerster': dict(fell='#4f6a3a', oberteil='#4f6a3a', aermel='#4f6a3a', haut='#f4c7a1', hand='#f4c7a1', hose='#6b4a2e', schuh='#3a2a20', gesicht='mensch', bart='#8a5a35', haar='#8a5a35', hut='foerster', fernglas=True, groesse=1.32, rumpfbreite=12.5, bein=11, kopf=10),
}
KLEIN = {
    'kueken': (baue_kueken, dict(art='kueken')),
    'schnecke': (baue_schnecke, dict(art='schnecke')),
    'ente': (baue_ente, dict(art='ente')),
    'vogelscheuche': (baue_vogelscheuche, dict(art='vogelscheuche')),
}
KRABBEN = {
    'krabbe': dict(panzer='#e8572e', hell='#ffb08a'),
    'flitzekrabbe': dict(panzer='#3d7fd9', hell='#a8d0ff', stirnband='#ffffff', brille=True),
    'goldkrabbe': dict(panzer='#ffd54a', gold=True),
}
VIER = {
    'lamm': dict(fell='#fbf7ee', beinfarbe='#3a3238', kopffarbe='#3a3238', dunkel='#1d1a1f', wolle=True, rumpf=(17, 12, 13), beinlaenge=9, beinr=2.4, hals=(7, 5), kopf=7.5, ohren='haengend', ohrfarbe='#3a3238', schnauzenfarbe='#4a4248', nasenfarbe='#ef8fa8', schwanz=3.5),
    'igel': dict(fell='#d9b48a', beinfarbe='#d9b48a', kopffarbe='#e8c9a0', dunkel='#5a3a26', stacheln=True, rumpf=(15, 11, 9.5), beinlaenge=3.5, beinr=2.2, hals=(3, 6), kopf=7, ohren='klein', schnauze='spitz', schnauzenfarbe='#f2d7b0', hufe=False),
    'schildkroete': dict(fell='#8cc46a', beinfarbe='#8cc46a', kopffarbe='#8cc46a', dunkel='#6fae4f', panzer=True, rumpf=(16, 13, 8), beinlaenge=4, beinr=3.4, hals=(9, 3.6), kopf=6.5, schnauze='schildkroete', hufe=False),
    'reh': dict(fell='#b07a45', hell='#f4e2c6', bauch=True, flecken=True, rumpf=(24, 11, 12), beinlaenge=17, beinr=2.4, hals=(19, 6), kopf=8.5, ohren='gross', schwanz=3.5, schwanzhell=True, schnauzenfarbe='#d9b48a'),
}

# Posen je Rolle
HAUPT_POSEN = [('stehen', 1), ('blinzeln', 1), ('gehen', 8), ('rennen', 6), ('winken', 4), ('schreck', 1), ('fallen', 2), ('liegen', 1)]
FLIEGER_POSEN = HAUPT_POSEN + [('fliegen', 4)]
STOER_POSEN = [('stehen', 1), ('blinzeln', 1), ('gehen', 8), ('rennen', 6), ('frech', 2), ('werfen', 3), ('schreck', 1), ('fallen', 2), ('liegen', 1)]
KLEIN_POSEN = [('stehen', 1), ('gehen', 4), ('schreck', 1)]
VIER_POSEN = [('stehen', 1), ('gehen', 8), ('rennen', 6), ('schreck', 1)]
CHEF_POSEN = [('stehen', 1), ('gehen', 8), ('schreck', 1), ('sitzen', 1)]

# Welche Figur in welcher Jahreszeit welche Rolle spielt (die Rolle bestimmt die Posen)
SAISON_FIGUREN = {
    'ostern': {'hase': 'haupt', 'flitzehase': 'haupt', 'ballonhase': 'flieger', 'goldhase': 'haupt', 'fuchs': 'stoer', 'kueken': 'klein', 'lamm': 'vier', 'osterchef': 'chef', 'osterei': 'ding'},
    'fruehling': {'zwerg': 'haupt', 'flitzezwerg': 'haupt', 'pustezwerg': 'flieger', 'goldzwerg': 'haupt', 'maulwurf': 'stoer', 'schnecke': 'klein', 'igel': 'vier', 'gaertnerin': 'chef', 'blumentopf': 'ding'},
    'sommer': {'krabbe': 'haupt', 'flitzekrabbe': 'haupt', 'moewe': 'flieger', 'goldkrabbe': 'haupt', 'seehund': 'stoer', 'ente': 'klein', 'schildkroete': 'vier', 'bademeister': 'chef', 'wasserball': 'ding'},
    'herbst': {'eichhoernchen': 'haupt', 'flitzehoernchen': 'haupt', 'flughoernchen': 'flieger', 'goldhoernchen': 'haupt', 'waschbaer': 'stoer', 'vogelscheuche': 'klein', 'reh': 'vier', 'foerster': 'chef', 'apfel': 'ding'},
}
ROLLEN_POSEN = {'haupt': HAUPT_POSEN, 'flieger': FLIEGER_POSEN, 'stoer': STOER_POSEN, 'klein': KLEIN_POSEN, 'vier': VIER_POSEN, 'chef': CHEF_POSEN, 'ding': [('stehen', 1)]}
DINGE = {'osterei': baue_osterei, 'blumentopf': baue_blumentopf, 'wasserball': baue_wasserball, 'apfel': baue_apfel}

for _saison, _liste in SAISON_FIGUREN.items():
    for _name, _rolle in _liste.items():
        _posen = ROLLEN_POSEN[_rolle]
        if _name in ZWEI:
            _cfg = ZWEI[_name]
            _g = _cfg.get('groesse', 1.0)
            _eintrag = (lambda c=_cfg: baue_zweibeiner(dict(c)), _posen, pose_zwei, -62 * _g, 62 * _g, -12, 140 * _g if _cfg.get('ballons') else 118 * _g)
        elif _name in KRABBEN:
            _eintrag = (lambda c=KRABBEN[_name]: baue_krabbe(dict(c)), _posen, pose_zwei, -50, 50, -12, 70)
        elif _name in KLEIN:
            _b, _c = KLEIN[_name]
            _eintrag = (lambda b=_b, c=_c: b(dict(c)), _posen, pose_klein, -40, 40, -8, 110)
        elif _name in VIER:
            _eintrag = (lambda c=VIER[_name]: baue_vierbeiner(dict(c)), _posen, pose_rentier, -50, 60, -8, 100)
        elif _name in DINGE:
            _eintrag = (DINGE[_name], _posen, lambda T, po, p: None, -24, 24, -4, 40)
        elif _name in ('zwerg', 'flitzezwerg', 'pustezwerg', 'goldzwerg'):
            _eintrag = (lambda n=_name: baue_gartenzwerg(n), _posen, lambda T, po, p, n=_name: pose_gartenzwerg(T, n, po, p), -60, 60, -12, 136)
        FIGUREN[_name] = _eintrag
        GRUPPE[_name] = _saison


# ------------------------------------------------------------------ Requisiten ohne Schnee (für alle Jahreszeiten außer Winter)


def baue_laubbaum(farben, fruechte=None):
    """Runder Laubbaum (Blüten, Sommergrün oder Herbstlaub). Maße wie propLaubbaum im Spiel: h 170, b 130."""
    g = gelenk('laubbaum')
    rinde = toon('#6b4329')
    zylinder('stamm', 7, 9, 70, rinde, g, loc=(0, 0, 70))
    stab('ast1', (0, 0, 55), (-22, 4, 82), 4, 2.5, rinde, g)
    stab('ast2', (0, 0, 62), (24, -3, 88), 4, 2.5, rinde, g)
    for i, (x, y, z, r) in enumerate(((0, 0, 118, 38), (-34, 6, 98, 30), (34, -4, 100, 31), (-18, -14, 132, 28), (20, 12, 136, 27), (0, -10, 92, 30), (-40, -8, 116, 22), (40, 8, 120, 22))):
        kugel('krone%d' % i, r, (x, y, z), toon(farben[i % len(farben)]), g, skala=(1, 0.85, 0.92), seg=22)
    if fruechte:
        for i in range(14):
            a = i * 2.39996
            zz = 0.2 + 0.6 * ((i * 7) % 10) / 10
            kugel('frucht', 3.4, (math.cos(a) * 36, -abs(math.sin(a)) * 30 - 8, 80 + zz * 70), toon(fruechte, glanz=True), g, seg=12)
    kugel('wurzelhuegel', 1, (0, 0, 0), toon('#5a8a3a'), g, skala=(40, 22, 5), seg=24)
    return {'wurzel': g}


def baue_kuerbis(gross=False):
    g = gelenk('kuerbis')
    r = 22 if gross else 15
    for i in range(8):
        a = i * TAU / 8
        kugel('rippe%d' % i, r * 0.55, (math.cos(a) * r * 0.48, math.sin(a) * r * 0.48, r * 0.62), toon('#f08a24' if i % 2 else '#e07a18'), g, skala=(1, 1, 1.1), seg=20)
    stab('stiel', (0, 0, r * 1.1), (2, 0, r * 1.45), 2.2, 1.6, toon('#5a7a2a'), g, seg=10)
    kugel('blatt', 1, (-5, 4, r * 1.2), toon('#4f8a3a'), g, skala=(6, 4, 1), seg=12)
    return {'wurzel': g}


def baue_strohballen():
    g = gelenk('stroh')
    zylinder('ballen', 22, 22, 46, toon('#e8c36a'), g, loc=(0, 0, 22), rot=(math.radians(90), 0, 0), nach_unten=False, seg=28)
    for y in (-14, 14):
        ring('schnur', 22.2, 0.8, (0, y, 22), toon('#b5562a'), g, rot=(math.radians(90), 0, 0))
    for i in range(10):
        a = i * 0.63
        stab('halm', (math.cos(a) * 18, -23, 22 + math.sin(a) * 18), (math.cos(a) * 22, -26, 24 + math.sin(a) * 22), 0.6, 0.3, toon('#f2d78a'), g, seg=6)
    return {'wurzel': g}


def baue_strandkorb():
    g = gelenk('strandkorb')
    weiss, blau = toon('#f4f0e6'), toon('#2f7fd0')
    quader('sockel', (60, 34, 20), (0, 0, 10), weiss, g, fase=2)
    loft('haube', [(20, 30, 17, 0), (60, 30, 17, -2), (78, 24, 15, -6), (84, 8, 8, -9)], weiss, g, seg=28)
    quader('sitzflaeche', (50, 4, 30), (0, -15.5, 40), toon('#ffffff'), g, fase=1)
    for i in range(5):
        quader('streifen', (9, 1.5, 40), (-22 + i * 11, -16.6, 42), blau, g, fase=0.5)
    quader('kissen', (46, 10, 6), (0, -10, 24), toon('#ffd54f'), g, fase=2)
    return {'wurzel': g}


def baue_sandburg():
    g = gelenk('sandburg')
    sand = toon('#f0d494')
    loft('huegel', [(0, 42, 24, 0), (10, 36, 20, 0), (16, 30, 17, 0)], sand, g, seg=28)
    for x, h in ((-20, 26), (0, 36), (20, 28)):
        zylinder('turm', 7, 8, h, sand, g, loc=(x, 0, 14 + h))
        for i in range(6):
            a = i * TAU / 6
            quader('zinne', (3, 3, 3), (x + math.cos(a) * 6.5, math.sin(a) * 6.5, 15.5 + h), sand, g)
    stab('fahnenstab', (0, 0, 50), (0, 0, 66), 0.6, 0.6, toon('#6b4329'), g, seg=6)
    quader('fahne', (9, 0.6, 6), (4.5, 0, 63), toon('#e53935'), g)
    kugel('muschel', 3, (14, -18, 4), toon('#ffb0c8'), g, skala=(1, 0.6, 0.5), seg=12)
    return {'wurzel': g}


def baue_blumenbusch():
    T = baue_busch(False)
    g = T['wurzel']
    for i in range(16):
        a = i * 2.39996
        kugel('bluete', 3.4, (math.cos(a) * 28, -abs(math.sin(a)) * 18 - 6, 14 + ((i * 7) % 11) * 2.4), toon(('#ff6fa8', '#ffd54f', '#ffffff', '#c59bff')[i % 4]), g, seg=12)
    return T


REQUISITEN.update(
    {
        'tanne4g': (lambda: baue_tanne(4), -50, 50, -6, 160),
        'tanne5g': (lambda: baue_tanne(5), -50, 50, -6, 160),
        'buschg': (lambda: baue_busch(False), -48, 48, -8, 66),
        'buschbeereng': (lambda: baue_busch(True), -48, 48, -8, 66),
        'buschbluete': (baue_blumenbusch, -48, 48, -8, 66),
        'fassg': (baue_fass, -30, 30, -4, 56),
        'bankg': (baue_bank, -56, 56, -4, 62),
        'kisteng': (baue_kisten, -44, 44, -4, 78),
        'steing': (baue_stein, -40, 40, -6, 46),
        'brunneng': (baue_brunnen, -56, 56, -6, 136),
        'baumstammg': (baue_baumstamm, -66, 66, -6, 44),
        'stumpfg': (baue_stumpf, -26, 26, -4, 38),
        'laubbaumbluete': (lambda: baue_laubbaum(('#ffc1d9', '#ffd9e8', '#ffb0cc', '#fff0f5')), -78, 78, -8, 180),
        'laubbaumsommer': (lambda: baue_laubbaum(('#4f9a3a', '#5cb13a', '#448a32', '#6abf45'), '#e53935'), -78, 78, -8, 180),
        'laubbaumherbst': (lambda: baue_laubbaum(('#e0782a', '#c94a2a', '#f2b33d', '#d9622a')), -78, 78, -8, 180),
        'kuerbis': (lambda: baue_kuerbis(False), -24, 24, -4, 40),
        'kuerbisgross': (lambda: baue_kuerbis(True), -32, 32, -4, 56),
        'strohballen': (baue_strohballen, -36, 36, -4, 52),
        'strandkorb': (baue_strandkorb, -46, 46, -4, 92),
        'sandburg': (baue_sandburg, -48, 48, -4, 72),
    }
)
for _n in list(REQUISITEN):
    if _n.endswith('g') and _n[:-1] in REQUISITEN or _n in ('buschbluete', 'laubbaumbluete', 'laubbaumsommer', 'laubbaumherbst', 'kuerbis', 'kuerbisgross', 'strohballen', 'strandkorb', 'sandburg'):
        GRUPPE[_n] = 'jahr'
        OHNE_SCHNEE.add(_n)
