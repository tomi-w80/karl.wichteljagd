# Wichteljagd – Figuren als 3D-Modelle in Blender, gerendert im Comic-Look (Toon-Shading + Umrisslinien).
#
# Aufruf (eine Figur pro Blender-Prozess):
#   blender -b --factory-startup --python blender/figuren.py -- <ausgabeordner> <figur>
# Figuren: wichtel flink flieger gold muffel schneemann rentier weihnachtsmann schlitten geschenk0..4 zeit
# Requisiten: tanne4 tanne5 busch buschbeeren fass bank kisten stein brunnen baumstamm stumpf schlittenrot schlittenblau
#
# Es entstehen PNG-Einzelbilder <figur>_<pose>_<nr>.png und <figur>.json mit dem Fußpunkt jedes Bildes.
# blender/atlas.py packt sie anschließend zu Sprite-Atlanten für das Spiel (siehe blender/README.md).
#
# Koordinaten: 1 Blender-Einheit = 1 Spieleinheit. Fußpunkt im Ursprung, Blickrichtung +X, oben +Z.
# Die linke Körperseite der Figur liegt bei +Y, die Kamera schaut schräg von vorne rechts.

import bpy
import bmesh
import json
import math
import os
import sys
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

PX = 3  # Bildpunkte je Spieleinheit
AZIMUT = math.radians(52)  # Kamera dreht sich so weit zur Vorderseite der Figur
HOEHE = math.radians(7)  # Kamera schaut leicht von oben
UMRISS = '#2a1b2d'
TAU = math.tau

argv = sys.argv[sys.argv.index('--') + 1 :] if '--' in sys.argv else []
AUSGABE = os.path.abspath(argv[0] if argv else 'blender/render')
FIGUR = argv[1] if len(argv) > 1 else 'wichtel'
NUR_POSE = argv[2] if len(argv) > 2 else None
os.makedirs(AUSGABE, exist_ok=True)


# ------------------------------------------------------------------ Grundlagen


def lin(hexwert):
    """sRGB-Hex nach linearem RGBA (Blender rechnet linear)."""
    h = hexwert.lstrip('#')
    out = []
    for i in (0, 2, 4):
        c = int(h[i : i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, 1.0)


_materialien = {}


def toon(hexwert, hell=1.0, glanz=False):
    """Toon-Material: Licht in drei Stufen (Schatten, Grundton, Glanzlicht), gibt Farbe als Emission aus."""
    key = (hexwert, hell, glanz)
    if key in _materialien:
        return _materialien[key]
    m = bpy.data.materials.new('toon_' + hexwert + ('_g' if glanz else ''))
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type != 'OUTPUT_MATERIAL':
            nt.nodes.remove(n)
    out = nt.nodes['Material Output']
    diff = nt.nodes.new('ShaderNodeBsdfDiffuse')
    diff.inputs['Color'].default_value = (1, 1, 1, 1)
    s2r = nt.nodes.new('ShaderNodeShaderToRGB')
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    cr = ramp.color_ramp
    cr.interpolation = 'CONSTANT'
    cr.elements[0].position = 0.0
    cr.elements[0].color = (0.66, 0.68, 0.84, 1)  # kühler Schatten
    cr.elements[1].position = 0.12
    cr.elements[1].color = (1, 1, 1, 1)
    e = cr.elements.new(0.62 if glanz else 0.8)
    e.color = (1.35, 1.3, 1.2, 1) if glanz else (1.12, 1.1, 1.06, 1)
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.blend_type = 'MULTIPLY'
    mix.inputs['Factor'].default_value = 1
    c = lin(hexwert)
    mix.inputs[6].default_value = (c[0] * hell, c[1] * hell, c[2] * hell, 1)
    em = nt.nodes.new('ShaderNodeEmission')
    nt.links.new(diff.outputs[0], s2r.inputs[0])
    nt.links.new(s2r.outputs[0], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], mix.inputs[7])
    nt.links.new(mix.outputs[2], em.inputs[0])
    nt.links.new(em.outputs[0], out.inputs[0])
    _materialien[key] = m
    return m


def flach(hexwert):
    """Einfarbig ohne Licht (Pupillen, Münder)."""
    key = ('flach', hexwert)
    if key in _materialien:
        return _materialien[key]
    m = bpy.data.materials.new('flach_' + hexwert)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type != 'OUTPUT_MATERIAL':
            nt.nodes.remove(n)
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs[0].default_value = lin(hexwert)
    nt.links.new(em.outputs[0], nt.nodes['Material Output'].inputs[0])
    _materialien[key] = m
    return m


def gelenk(name, parent=None, loc=(0, 0, 0)):
    o = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(o)
    o.parent = parent
    o.location = loc
    return o


def _fertig(o, mat, parent, glatt=True, kanten=None):
    o.data.materials.append(mat)
    if glatt:
        for p in o.data.polygons:
            p.use_smooth = True
        if kanten is not None and hasattr(o.data, 'use_auto_smooth'):
            o.data.use_auto_smooth = True
            o.data.auto_smooth_angle = math.radians(kanten)
    if parent is not None:
        o.parent = parent
    return o


def kugel(name, r, loc, mat, parent=None, skala=(1, 1, 1), seg=24, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=seg, ring_count=max(8, seg // 2), location=(0, 0, 0))
    o = bpy.context.object
    o.name = name
    o.scale = skala
    _fertig(o, mat, parent)
    o.location = loc
    o.rotation_euler = rot
    return o


def zylinder(name, r1, r2, laenge, mat, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), seg=18, nach_unten=True):
    """Kegelstumpf, oben r1, unten r2. Mit nach_unten liegt die Oberkante im Ursprung (für Gliedmaßen)."""
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r2, radius2=r1, depth=laenge, location=(0, 0, 0))
    o = bpy.context.object
    o.name = name
    if nach_unten:
        for v in o.data.vertices:
            v.co.z -= laenge / 2
    _fertig(o, mat, parent, kanten=50)
    o.location = loc
    o.rotation_euler = rot
    return o


def stab(name, p0, p1, r0, r1, mat, parent=None, seg=14):
    """Kegelstumpf von Punkt p0 (Radius r0) nach p1 (Radius r1), Koordinaten im Elternraum."""
    a, b = Vector(p0), Vector(p1)
    d = b - a
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r0, radius2=r1, depth=d.length, location=(0, 0, 0))
    o = bpy.context.object
    o.name = name
    _fertig(o, mat, parent, kanten=50)
    o.location = (a + b) / 2
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    kugel(name + '_gelenk', r1 * 0.98, b, mat, parent, seg=12)
    return o


def quader(name, groesse, loc, mat, parent=None, rot=(0, 0, 0), fase=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0))
    o = bpy.context.object
    o.name = name
    o.scale = groesse
    bpy.ops.object.transform_apply(scale=True)
    if fase:
        b = o.modifiers.new('fase', 'BEVEL')
        b.width = fase
        b.segments = 3
    _fertig(o, mat, parent, glatt=bool(fase), kanten=40)
    o.location = loc
    o.rotation_euler = rot
    return o


def ring(name, R, r, loc, mat, parent=None, rot=(0, 0, 0), skala=(1, 1, 1), seg=28):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=seg, minor_segments=10)
    o = bpy.context.object
    o.name = name
    o.scale = skala
    _fertig(o, mat, parent)
    o.location = loc
    o.rotation_euler = rot
    return o


def loft(name, ringe, mat, parent=None, seg=24, loc=(0, 0, 0), kanten=60, zacken=0, zacken_tiefe=0.0):
    """Drehkörper aus Ringen (z, rx, ry, dx). zacken: Zickzack-Saum am untersten Ring."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    reihen = []
    for i, (z, rx, ry, dx) in enumerate(ringe):
        reihe = []
        for k in range(seg):
            a = TAU * k / seg
            zz = z
            if i == 0 and zacken:
                zz = z - (zacken_tiefe if (k * zacken * 2 // seg) % 2 == 0 else 0)
            reihe.append(bm.verts.new((dx + math.cos(a) * rx, math.sin(a) * ry, zz)))
        reihen.append(reihe)
    for i in range(len(reihen) - 1):
        a, b = reihen[i], reihen[i + 1]
        for k in range(seg):
            bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))
    bm.faces.new(list(reversed(reihen[0])))
    if ringe[-1][1] > 0.05:
        bm.faces.new(reihen[-1])
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    _fertig(o, mat, parent, kanten=kanten)
    o.location = loc
    return o


def zipfel(name, r0, hoehe, biegung, mat, parent=None, loc=(0, 0, 0), seg=20, stufen=10):
    """Zipfelmütze: Kegel, dessen Spitze nach hinten (-X) überhängt."""
    ringe = []
    for i in range(stufen + 1):
        t = i / stufen
        r = max(0.6, r0 * (1 - t) ** 0.85)
        ringe.append((hoehe * t * (1 - 0.25 * t * t), r, r, -biegung * t * t))
    return loft(name, ringe, mat, parent, seg=seg, loc=loc, kanten=80)


def drehen(o, x=0, y=0, z=0):
    o.rotation_euler = (math.radians(x), math.radians(y), math.radians(z))


# Gliedmaßen schwingen: vor = positiv (nach vorn, +X), seitlich = positiv (vom Körper weg)
def schwing(o, vor=0, seitlich=0, seite=1, dreh=0):
    o.rotation_euler = (math.radians(seitlich * seite), math.radians(-vor), math.radians(dreh))


def verstecke(o, ja=True):
    o.hide_render = ja
    for k in o.children_recursive:
        k.hide_render = ja


# ------------------------------------------------------------------ Szene, Kamera, Licht


def szene_einrichten():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE'
    sc.eevee.taa_render_samples = 16
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    sc.render.use_freestyle = True
    sc.render.line_thickness_mode = 'ABSOLUTE'
    vl = sc.view_layers[0]
    ls = bpy.data.linestyles.new('umriss')
    ls.color = lin(UMRISS)[:3]
    ls.thickness = 4.6
    ls.caps = 'ROUND'
    if not vl.freestyle_settings.linesets:
        vl.freestyle_settings.linesets.new('linien')
    for s in vl.freestyle_settings.linesets:
        s.linestyle = ls
        s.select_by_visibility = True
        s.select_silhouette = True
        s.select_border = True
        s.select_crease = False
    vl.freestyle_settings.crease_angle = math.radians(120)
    sc.world = bpy.data.worlds.new('welt')
    sc.world.use_nodes = True
    sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0.0
    # Licht von oben links vorn, ohne Schattenwurf (reines Toon-Licht)
    l = bpy.data.objects.new('sonne', bpy.data.lights.new('sonne', 'SUN'))
    sc.collection.objects.link(l)
    l.data.energy = 3.0
    l.data.use_shadow = False
    # Licht kommt von vorn oben links aus Sicht der Kamera
    richtung = Vector((math.sin(AZIMUT), -math.cos(AZIMUT), 0))
    links = Vector((-math.cos(AZIMUT), -math.sin(AZIMUT), 0))
    zum_licht = (richtung * 0.75 + links * 0.55 + Vector((0, 0, 0.8))).normalized()
    l.rotation_euler = zum_licht.to_track_quat('Z', 'Y').to_euler()
    cam = bpy.data.objects.new('kamera', bpy.data.cameras.new('kamera'))
    sc.collection.objects.link(cam)
    cam.data.type = 'ORTHO'
    sc.camera = cam
    return sc, cam


def kamera_setzen(sc, cam, x0, x1, z0, z1):
    """Ausschnitt in Spieleinheiten (horizontal x0..x1 auf dem Bild, vertikal z0..z1)."""
    w, h = x1 - x0, z1 - z0
    sc.render.resolution_x = int(round(w * PX))
    sc.render.resolution_y = int(round(h * PX))
    cam.data.ortho_scale = max(w, h)
    richtung = Vector((math.sin(AZIMUT) * math.cos(HOEHE), -math.cos(AZIMUT) * math.cos(HOEHE), math.sin(HOEHE)))
    rechts = Vector((math.cos(AZIMUT), math.sin(AZIMUT), 0))
    oben = richtung.cross(rechts).normalized()
    ziel = rechts * ((x0 + x1) / 2) + Vector((0, 0, 0)) + oben * ((z0 + z1) / 2)
    cam.location = ziel + richtung * 400
    cam.rotation_euler = (-richtung).to_track_quat('-Z', 'Y').to_euler()
    cam.data.clip_end = 1000


# ------------------------------------------------------------------ Wichtel

WICHTEL_FARBEN = {
    'wichtel': dict(hut='#d62e2e', kittel='#3f8f3a', hose='#6b4a2e', stiefel='#4a2c1e', haut='#f4c7a1', nase='#ec9b80'),
    'flink': dict(hut='#2f6fd8', kittel='#f0a12c', hose='#3e4a6b', stiefel='#4a2c1e', haut='#f4c7a1', nase='#ec9b80'),
    'flieger': dict(hut='#f2c12e', kittel='#7b4fc9', hose='#3e4a6b', stiefel='#4a2c1e', haut='#f4c7a1', nase='#ec9b80'),
    'gold': dict(hut='#ffd54a', kittel='#ffcc33', hose='#c79a1e', stiefel='#b8860b', haut='#ffe7a0', nase='#ffcf70'),
}


def baue_augen(kopf, x, y_abstand, z, r, augenfarbe='#ffffff'):
    teile = {}
    for s, n in ((1, 'L'), (-1, 'R')):
        a = kugel('auge' + n, r, (x, s * y_abstand, z), toon(augenfarbe), kopf, skala=(0.7, 0.85, 1.05), seg=16)
        p = kugel('pupille' + n, r * 0.52, (x + r * 0.55, s * y_abstand - 0.35 * r, z - 0.1 * r), flach('#20161f'), kopf, seg=12)
        teile['auge' + n] = a
        teile['pupille' + n] = p
    return teile


def baue_wichtel(typ):
    F = WICHTEL_FARBEN[typ]
    gold = typ == 'gold'
    T = {}
    T['wurzel'] = w = gelenk('wurzel')
    T['becken'] = b = gelenk('becken', w, (0, 0, 13))
    for s, n in ((1, 'L'), (-1, 'R')):
        bein = gelenk('bein' + n, b, (0, s * 4.2, 0))
        zylinder('hose' + n, 3.8, 3.3, 9.5, toon(F['hose']), bein)
        kugel('stiefel' + n, 4.2, (2.2, 0, -10.5), toon(F['stiefel'], glanz=gold), bein, skala=(1.55, 0.95, 0.8))
        T['bein' + n] = bein
    T['rumpf'] = r = gelenk('rumpf', b, (0, 0, 0))
    loft(
        'kittel',
        [(-1.5, 12.5, 12, 0), (2, 12, 11.4, 0), (10, 10.2, 9.8, 0.3), (17, 9, 8.6, 0.3), (20.5, 6.5, 6.2, 0.2), (21.5, 3, 3, 0)],
        toon(F['kittel'], glanz=gold),
        r,
        zacken=8,
        zacken_tiefe=3.0,
    )
    loft('guertel', [(3.5, 12.1, 11.6, 0), (7.6, 11.6, 11.1, 0.1)], toon('#b8860b' if gold else '#4a2c1e', glanz=gold), r, kanten=30)
    quader('schnalle', (2.4, 5.5, 5.4), (11.6, 0, 5.6), toon('#f2c14e', glanz=True), r, fase=0.6)
    for s, n in ((1, 'L'), (-1, 'R')):
        arm = gelenk('arm' + n, r, (0, s * 9.3, 17.5))
        zylinder('aermel' + n, 3.4, 3.0, 10.5, toon(F['kittel'], glanz=gold), arm)
        kugel('hand' + n, 3.3, (0, 0, -11.8), toon(F['haut']), arm)
        T['arm' + n] = arm
    T['kopf'] = k = gelenk('kopf', r, (0, 0, 27))
    kugel('kopfkugel', 10, (0, 0, 0), toon(F['haut']), k, seg=28)
    kugel('bart', 8.6, (4.6, 0, -6.2), toon('#fff3c4' if gold else '#ffffff'), k, skala=(0.9, 1.08, 1.0))
    for s in (1, -1):
        kugel('wange', 2.4, (8.2, s * 5.2, -0.6), toon('#f08a8a'), k, skala=(0.5, 1, 0.8), seg=12)
    T.update(baue_augen(k, 8.3, 4.3, 1.6, 3.0))
    T['mund'] = kugel('mund', 2.4, (9.2, 0, -6.2), flach('#7a1f2a'), k, skala=(0.5, 0.9, 1.25), seg=12)
    kugel('nase', 3.2, (9.9, 0, -2.0), toon(F['nase']), k)
    T['muetze'] = m = gelenk('muetze', k, (0, 0, 7.4))
    if typ == 'flieger':
        kugel('kappe', 10.6, (0, 0, -0.5), toon(F['hut']), m, skala=(1, 1, 0.72))
        quader('schirm', (7, 11, 1.4), (9.5, 0, -1.8), toon('#c99a14'), m, fase=0.5)
        for s in (1, -1):
            ring('brille', 2.6, 0.9, (8.4, s * 3.6, 1.6), toon('#5a4a3a'), m, rot=(0, math.radians(90), 0))
            kugel('glas', 2.4, (8.6, s * 3.6, 1.6), toon('#9fe3ff', glanz=True), m, skala=(0.4, 1, 1), seg=12)
        zylinder('stiel', 0.8, 0.8, 7, toon('#555555'), m, loc=(0, 0, 13))
        T['propeller'] = p = gelenk('propeller', m, (0, 0, 13.4))
        for s in (1, -1):
            kugel('blatt', 1, (s * 8, 0, 0), toon('#e53935'), p, skala=(8, 2.2, 0.5), seg=12)
        kugel('nabe', 2, (0, 0, 0), toon('#ffd54a'), p, seg=12)
    else:
        T['zipfel'] = zipfel('zipfel', 10.8, 27, 13, toon(F['hut'], glanz=gold), m, loc=(0, 0, 0))
        T['bommel'] = kugel('bommel', 4.2, (-13 * 0.75, 0, 27 * 0.75), toon('#fffef6'), m)
        ring('krempe', 10.6, 2.8, (0, 0, 0), toon('#ffffff'), m, skala=(1, 1, 0.95))
    if typ == 'flink':
        ring('schalring', 7.6, 2.4, (0.5, 0, 21.2), toon('#e53935'), r)
        T['schal1'] = s1 = gelenk('schal1', r, (-6, -2.5, 21))
        quader('schalende1', (14, 6, 1.8), (-7, 0, 0), toon('#e53935'), s1, fase=0.8)
        T['schal2'] = s2 = gelenk('schal2', s1, (-14, 0, 0))
        quader('schalende2', (12, 5.6, 1.8), (-6, 0, 0), toon('#e53935'), s2, fase=0.8)
    return T


def augen_art(T, art):
    for n in ('L', 'R'):
        a, p = T['auge' + n], T['pupille' + n]
        if art == 'zu':
            a.scale = (0.7, 0.85, 0.16)
            verstecke(p)
        elif art == 'gross':
            a.scale = (0.85, 1.1, 1.45)
            verstecke(p, False)
            p.scale = (0.8, 0.8, 0.8)
        else:
            a.scale = (0.7, 0.85, 1.05)
            verstecke(p, False)
            p.scale = (1, 1, 1)


def pose_wichtel(T, typ, pose, p):
    s = math.sin(TAU * p)
    c = math.cos(TAU * p)
    w, b = T['wurzel'], T['becken']
    w.location = (0, 0, 0)
    drehen(b)
    drehen(T['rumpf'])
    drehen(T['kopf'])
    drehen(T['muetze'])
    T['muetze'].location = (0, 0, 7.4)
    augen_art(T, 'normal')
    verstecke(T['mund'])
    arm_l, arm_r = T['armL'], T['armR']
    bein_l, bein_r = T['beinL'], T['beinR']
    schwing(arm_l, 0, 10, 1)
    schwing(arm_r, 0, 10, -1)
    schwing(bein_l)
    schwing(bein_r)
    if 'propeller' in T:
        drehen(T['propeller'], z=math.degrees(TAU * p * 0.5) + 20)
    if pose == 'stehen' or pose == 'blinzeln':
        drehen(T['kopf'], y=-3)
        if pose == 'blinzeln':
            augen_art(T, 'zu')
    elif pose == 'gehen':
        schwing(bein_l, 28 * s)
        schwing(bein_r, -28 * s)
        schwing(arm_l, -30 * s, 8, 1)
        schwing(arm_r, 30 * s, 8, -1)
        w.location = (0, 0, abs(s) * 2.2)
        drehen(T['muetze'], y=-6 * c)
    elif pose == 'rennen':
        schwing(bein_l, 50 * s - 5)
        schwing(bein_r, -50 * s - 5)
        schwing(arm_l, -65 * s + 15, 8, 1)
        schwing(arm_r, 65 * s + 15, 8, -1)
        drehen(b, y=12)
        drehen(T['kopf'], y=-8)
        w.location = (0, 0, abs(s) * 4.5)
        drehen(T['muetze'], y=-18)
    elif pose == 'winken':
        schwing(arm_l, 0, 12, 1)
        schwing(arm_r, 25, 150 + 22 * s, -1)
        drehen(T['kopf'], y=-5, z=8)
        verstecke(T['mund'], False)
        T['mund'].scale = (0.5, 1.0, 0.7)
    elif pose == 'schreck':
        schwing(arm_l, 10, 150, 1)
        schwing(arm_r, 10, 150, -1)
        schwing(bein_l, 12)
        schwing(bein_r, -12)
        augen_art(T, 'gross')
        verstecke(T['mund'], False)
        T['mund'].scale = (0.5, 0.9, 1.25)
        T['muetze'].location = (0, 0, 10.5)
        drehen(T['muetze'], y=-10)
        w.location = (0, 0, 3)
    elif pose == 'fallen':
        schwing(arm_l, 40 * s, 125 + 25 * c, 1)
        schwing(arm_r, -40 * s, 125 - 25 * c, -1)
        schwing(bein_l, 40 + 15 * s)
        schwing(bein_r, -35 - 15 * s)
        augen_art(T, 'gross')
        verstecke(T['mund'], False)
        T['mund'].scale = (0.5, 0.9, 1.25)
        drehen(T['muetze'], y=-20)
    elif pose == 'fliegen':
        schwing(arm_l, 15, 165, 1)
        schwing(arm_r, 15, 165, -1)
        schwing(bein_l, 18 + 12 * s)
        schwing(bein_r, 8 - 12 * s)
        drehen(T['kopf'], y=-6)
        drehen(T['propeller'], z=math.degrees(TAU * p * 0.5) + 20)
    if 'schal1' in T:
        flatter = math.sin(TAU * p * 2)
        lauf = 1.0 if pose in ('rennen', 'gehen', 'fallen', 'schreck') else 0.3
        drehen(T['schal1'], y=-25 * lauf + 6 * flatter, z=-10)
        drehen(T['schal2'], y=-12 * lauf - 10 * flatter)


WICHTEL_POSEN = [
    ('stehen', 1),
    ('blinzeln', 1),
    ('gehen', 8),
    ('rennen', 6),
    ('winken', 4),
    ('schreck', 1),
    ('fallen', 2),
]


# ------------------------------------------------------------------ Weihnachtsmuffel


def baue_muffel():
    fell, fell_dunkel, bauch = '#6f8f2f', '#4f6a1f', '#a7c060'
    T = {}
    T['wurzel'] = w = gelenk('wurzel')
    T['becken'] = b = gelenk('becken', w, (0, 0, 14))
    for s, n in ((1, 'L'), (-1, 'R')):
        bein = gelenk('bein' + n, b, (0, s * 6.5, 0))
        zylinder('beinfell' + n, 5.2, 4.6, 10, toon(fell_dunkel), bein)
        kugel('fuss' + n, 5, (3.2, 0, -11), toon(fell_dunkel), bein, skala=(1.6, 1.0, 0.65))
        T['bein' + n] = bein
    T['rumpf'] = r = gelenk('rumpf', b, (0, 0, 0))
    koerper = kugel('koerper', 19, (0, 0, 22), toon(fell), r, skala=(0.95, 0.95, 1.3), seg=32)
    tex = bpy.data.textures.new('fell', 'CLOUDS')
    tex.noise_scale = 3.0
    d = koerper.modifiers.new('fell', 'DISPLACE')
    d.texture = tex
    d.strength = 1.6
    d.mid_level = 0.5
    kugel('bauch', 13, (8.5, 0, 17), toon(bauch), r, skala=(0.55, 0.95, 1.1))
    T['kopf'] = k = gelenk('kopf', r, (0, 0, 38))
    for s in (1, -1):
        kugel('braue', 2.2, (13.4, s * 5.6, 6.4), toon('#33421a'), k, skala=(0.7, 2.4, 0.75), rot=(math.radians(-22 * s), 0, 0))
    T.update(baue_augen(k, 12.4, 5.6, 1.6, 4.2, augenfarbe='#fff6c8'))
    T['mund'] = kugel('mund', 4, (15.4, 0, -7.5), flach('#2a1b2d'), k, skala=(0.4, 1.7, 0.55))
    T['zunge'] = kugel('zunge', 2.6, (16.4, 0, -9.8), toon('#ef6c8a'), k, skala=(0.7, 1, 1.4))
    kugel('nase', 3.4, (14.6, 0, -2.2), toon('#4f6a1f'), k, skala=(1.1, 1, 0.9))
    T['muetze'] = m = gelenk('muetze', k, (0, 0, 13))
    kugel('beanie', 15.2, (-0.5, 0, -2), toon('#b71c1c'), m, skala=(1, 1, 0.75))
    ring('beanierand', 14.8, 2.8, (-0.5, 0, -2.5), toon('#8e1414'), m)
    kugel('beaniebommel', 4.2, (-3, 0, 10.5), toon('#fafafa'), m)
    ring('schal', 16.6, 3.4, (0.8, 0, 23.5), toon('#b71c1c'), r, skala=(1, 1, 0.8))
    quader('schalende', (4, 7, 15), (-14, -6, 16), toon('#b71c1c'), r, rot=(0, math.radians(10), 0), fase=1.2)
    for s, n in ((1, 'L'), (-1, 'R')):
        arm = gelenk('arm' + n, r, (0, s * 16, 28))
        zylinder('armfell' + n, 3.8, 3.4, 18, toon(fell), arm)
        kugel('hand' + n, 4.4, (0.5, 0, -19.5), toon(fell_dunkel), arm, skala=(1.1, 0.9, 1))
        T['arm' + n] = arm
    T['ball'] = kugel('schneeball', 4.6, (2, 0, -24), toon('#f7fbff'), T['armR'])
    return T


def pose_muffel(T, pose, p):
    s = math.sin(TAU * p)
    c = math.cos(TAU * p)
    T['wurzel'].location = (0, 0, 0)
    for n in ('becken', 'rumpf', 'kopf', 'muetze'):
        drehen(T[n])
    augen_art(T, 'normal')
    verstecke(T['zunge'])
    verstecke(T['ball'])
    T['mund'].scale = (0.4, 1.7, 0.55)
    T['mund'].location = (15.4, 0, -7.5)
    schwing(T['armL'], 0, 12, 1)
    schwing(T['armR'], 0, 12, -1)
    schwing(T['beinL'])
    schwing(T['beinR'])
    if pose == 'blinzeln':
        augen_art(T, 'zu')
    elif pose == 'gehen':
        schwing(T['beinL'], 26 * s)
        schwing(T['beinR'], -26 * s)
        schwing(T['armL'], -24 * s, 12, 1)
        schwing(T['armR'], 24 * s, 12, -1)
        drehen(T['rumpf'], x=4 * s)
        T['wurzel'].location = (0, 0, abs(s) * 2)
    elif pose == 'rennen':
        schwing(T['beinL'], 45 * s)
        schwing(T['beinR'], -45 * s)
        schwing(T['armL'], -55 * s, 18, 1)
        schwing(T['armR'], 55 * s, 18, -1)
        drehen(T['becken'], y=10)
        T['wurzel'].location = (0, 0, abs(s) * 4)
        augen_art(T, 'gross')
    elif pose == 'frech':
        # Zunge raus, Hand wedelt am Kopf
        verstecke(T['zunge'], False)
        T['mund'].scale = (0.4, 1.1, 0.9)
        schwing(T['armR'], 40, 150 + 10 * s, -1, dreh=10 * s)
        schwing(T['armL'], 0, 25, 1)
        drehen(T['kopf'], x=6 * s, y=-4)
        drehen(T['rumpf'], x=-3 * s)
    elif pose == 'werfen':
        verstecke(T['ball'], p < 0.66)
        if p < 0.34:
            schwing(T['armR'], -60, 35, -1)
            drehen(T['rumpf'], z=-14)
        elif p < 0.67:
            schwing(T['armR'], 70, 150, -1)
            drehen(T['rumpf'], z=4)
            verstecke(T['ball'], False)
        else:
            schwing(T['armR'], 110, 40, -1)
            drehen(T['rumpf'], z=14, y=8)
        T['mund'].scale = (0.4, 1.3, 0.9)
    elif pose == 'schreck':
        schwing(T['armL'], 15, 145, 1)
        schwing(T['armR'], 15, 145, -1)
        augen_art(T, 'gross')
        T['mund'].scale = (0.4, 1.0, 1.2)
        T['muetze'].location = (0, 0, 16)
        T['wurzel'].location = (0, 0, 3)
    elif pose == 'fallen':
        schwing(T['armL'], 35 * s, 120 + 25 * c, 1)
        schwing(T['armR'], -35 * s, 120 - 25 * c, -1)
        schwing(T['beinL'], 40 + 12 * s)
        schwing(T['beinR'], -30 - 12 * s)
        augen_art(T, 'gross')
        T['mund'].scale = (0.4, 1.0, 1.2)


MUFFEL_POSEN = [
    ('stehen', 1),
    ('blinzeln', 1),
    ('gehen', 8),
    ('rennen', 6),
    ('frech', 2),
    ('werfen', 3),
    ('schreck', 1),
    ('fallen', 2),
]


# ------------------------------------------------------------------ Schneemann


def baue_schneemann():
    T = {}
    schnee = toon('#f7fbff')
    T['wurzel'] = w = gelenk('wurzel')
    kugel('unten', 20, (0, 0, 19), schnee, w, skala=(1, 1, 0.95), seg=32)
    T['oben'] = o = gelenk('oben', w, (0, 0, 36))
    kugel('mitte', 15, (0, 0, 13), schnee, o, seg=28)
    for z in (19, 12, 5):
        kugel('knopf', 1.7, (14.6 if z != 19 else 13.4, 0, z - 1 if z != 5 else z), flach('#2b2b2b'), o, seg=10)
    ring('schal', 10.5, 3, (0, 0, 25), toon('#2e7d32'), o, skala=(1, 1, 0.8))
    quader('schalende', (3.5, 5, 13), (-4, -9.5, 20), toon('#2e7d32'), o, rot=(math.radians(-15), 0, 0), fase=1)
    T['kopf'] = k = gelenk('kopf', o, (0, 0, 35))
    kugel('kopfkugel', 11, (0, 0, 0), schnee, k, seg=28)
    for s in (1, -1):
        kugel('kohle', 1.7, (9.6, s * 3.8, 2.6), flach('#2b2b2b'), k, seg=10)
    for i, a in enumerate((-0.5, -0.25, 0, 0.25, 0.5)):
        kugel('mund', 0.9, (10.1, a * 9, -4 - (0.25 - a * a) * 4), flach('#2b2b2b'), k, seg=8)
    zylinder('karotte', 2.4, 0.4, 11, toon('#ff8a1f'), k, loc=(9.5, 0, -0.2), rot=(0, math.radians(-90), 0))
    T['hut'] = h = gelenk('hut', k, (0, 0, 8))
    zylinder('krempe', 12, 12, 1.6, toon('#2b2b33'), h, loc=(0, 0, 1.6))
    zylinder('hutrumpf', 7.6, 8.2, 12, toon('#c62828'), h, loc=(0, 0, 13))
    zylinder('hutband', 8.25, 8.3, 3, toon('#2b2b33'), h, loc=(0, 0, 4.6))
    for s, n in ((1, 'L'), (-1, 'R')):
        arm = gelenk('arm' + n, o, (0, s * 13, 16))
        zylinder('ast' + n, 1.1, 0.7, 19, toon('#5b3a26'), arm, rot=(0, 0, 0))
        zylinder('zweig' + n, 0.7, 0.4, 7, toon('#5b3a26'), arm, loc=(0, 0, -12), rot=(math.radians(35 * s), 0, 0))
        T['arm' + n] = arm
    return T


def pose_schneemann(T, pose, p):
    s = math.sin(TAU * p)
    schwing(T['armL'], 10, 60, 1)
    schwing(T['armR'], 10, 60, -1)
    drehen(T['oben'])
    drehen(T['kopf'])
    drehen(T['hut'])
    if pose == 'gehen':
        schwing(T['armL'], 10 + 25 * s, 70, 1)
        schwing(T['armR'], 10 - 25 * s, 70, -1)
        drehen(T['oben'], x=4 * s)
        drehen(T['kopf'], x=-5 * s)
        drehen(T['hut'], x=6 * s)


SCHNEEMANN_POSEN = [('stehen', 1), ('gehen', 4)]


# ------------------------------------------------------------------ Rentier


def baue_rentier():
    fell, hell, dunkel = '#9b6b43', '#d8b58c', '#3b2a20'
    T = {}
    T['wurzel'] = w = gelenk('wurzel')
    T['koerper'] = k = gelenk('koerper', w, (6, 0, 43.5))
    kugel('rumpf', 18, (0, 0, 0), toon(fell), k, skala=(1.75, 0.82, 0.92), seg=32)
    kugel('bauch', 14, (2, 0, -6), toon(hell), k, skala=(1.7, 0.75, 0.6))
    kugel('schwanz', 4, (-30, 0, 6), toon(hell), k, skala=(1, 0.8, 1.2))
    beine = {}
    for nx, x in (('V', 20), ('H', -21)):
        for s, ns in ((1, 'L'), (-1, 'R')):
            g = gelenk('bein' + nx + ns, k, (x, s * 8, -6))
            zylinder('oberbein', 4.2, 3.0, 18, toon(fell), g)
            knie = gelenk('knie' + nx + ns, g, (0, 0, -17))
            zylinder('unterbein', 2.8, 2.4, 18, toon(fell), knie)
            kugel('huf', 3, (0.8, 0, -19), toon(dunkel), knie, skala=(1.25, 1, 0.8))
            beine[nx + ns] = (g, knie)
    T['beine'] = beine
    T['hals'] = h = gelenk('hals', k, (24, 0, 6))
    zylinder('halsrohr', 7, 8.5, 22, toon(fell), h, rot=(0, math.radians(-150), 0), nach_unten=True)
    ring('halstuch', 7.6, 2.6, (6, 0, 10), toon('#c62828'), h, rot=(0, math.radians(-30), 0))
    kugel('gloeckchen', 2.6, (10.5, 0, 5), toon('#f2c14e', glanz=True), h)
    T['kopf'] = kp = gelenk('kopf', h, (11, 0, 19))
    kugel('kopfkugel', 9, (0, 0, 0), toon(fell), kp, skala=(1.15, 0.9, 0.95), seg=28)
    kugel('schnauze', 6.5, (9.5, 0, -3.5), toon(hell), kp, skala=(1.2, 0.85, 0.8))
    kugel('nase', 2.8, (16.5, 0, -2.2), toon(dunkel, glanz=True), kp, skala=(1, 1.2, 0.9))
    T.update(baue_augen(kp, 6.2, 4.4, 2.6, 2.4))
    for s in (1, -1):
        kugel('ohr', 2.6, (-3, s * 8.5, 4), toon(fell), kp, skala=(1, 2, 0.8), rot=(math.radians(25 * s), 0, 0))
        gw = toon(hell)
        a0, a1, a2, a3 = (-1, s * 4, 6), (-3, s * 8, 14), (-7, s * 11, 21), (-12, s * 12, 26)
        stab('geweih1', a0, a1, 1.6, 1.4, gw, kp)
        stab('geweih2', a1, a2, 1.4, 1.2, gw, kp)
        stab('geweih3', a2, a3, 1.2, 0.8, gw, kp)
        stab('spross1', a1, (2, s * 10, 19), 1.1, 0.7, gw, kp)
        stab('spross2', a2, (-2, s * 14, 26), 1.0, 0.6, gw, kp)
    T['mund'] = kugel('mund', 2, (13.5, 0, -7), flach('#5a1a22'), kp, skala=(0.6, 1.2, 1))
    return T


def pose_rentier(T, pose, p):
    s = math.sin(TAU * p)
    c = math.cos(TAU * p)
    T['wurzel'].location = (0, 0, 0)
    drehen(T['koerper'])
    drehen(T['hals'])
    drehen(T['kopf'])
    augen_art(T, 'normal')
    verstecke(T['mund'])
    B = T['beine']
    for g, knie in B.values():
        drehen(g)
        drehen(knie)

    def bein(n, vor, knick):
        g, knie = B[n]
        schwing(g, vor)
        schwing(knie, -abs(knick))

    if pose == 'gehen':
        # diagonale Beinpaare im Wechsel
        bein('VL', 22 * s, 18 * max(0, c))
        bein('HR', 22 * s, 18 * max(0, c))
        bein('VR', -22 * s, 18 * max(0, -c))
        bein('HL', -22 * s, 18 * max(0, -c))
        drehen(T['hals'], y=3 * s)
        T['wurzel'].location = (0, 0, abs(s) * 1.5)
    elif pose == 'rennen':
        bein('VL', 40 * s + 10, 40 * max(0, c))
        bein('VR', 40 * math.sin(TAU * p + 0.6) + 10, 40 * max(0, math.cos(TAU * p + 0.6)))
        bein('HL', -40 * s - 5, 35 * max(0, -c))
        bein('HR', -40 * math.sin(TAU * p + 0.6) - 5, 35 * max(0, -math.cos(TAU * p + 0.6)))
        drehen(T['koerper'], y=6 * s)
        T['wurzel'].location = (0, 0, abs(s) * 5)
        drehen(T['hals'], y=-10)
    elif pose == 'fliegen':
        bein('VL', 55 + 20 * s, 70)
        bein('VR', 45 + 20 * s, 65)
        bein('HL', -50 - 15 * s, 40)
        bein('HR', -40 - 15 * s, 35)
        drehen(T['koerper'], y=-6 + 4 * s)
        drehen(T['hals'], y=-6)
    elif pose == 'schreck':
        bein('VL', 35, 50)
        bein('VR', 25, 40)
        bein('HL', -15, 0)
        bein('HR', -10, 0)
        drehen(T['koerper'], y=-14)
        drehen(T['hals'], y=10)
        T['wurzel'].location = (0, 0, 4)
        augen_art(T, 'gross')
        verstecke(T['mund'], False)


RENTIER_POSEN = [('stehen', 1), ('gehen', 8), ('rennen', 6), ('fliegen', 4), ('schreck', 1)]


# ------------------------------------------------------------------ Weihnachtsmann


def baue_weihnachtsmann(mit_sack=True):
    rot, fell, schwarz = '#c62828', '#fafafa', '#1d1d1d'
    T = {}
    T['wurzel'] = w = gelenk('wurzel')
    T['becken'] = b = gelenk('becken', w, (0, 0, 17))
    for s, n in ((1, 'L'), (-1, 'R')):
        bein = gelenk('bein' + n, b, (0, s * 6, 0))
        zylinder('hose' + n, 5.2, 4.6, 11, toon(rot), bein)
        kugel('stiefel' + n, 5.2, (2.6, 0, -13), toon(schwarz, glanz=True), bein, skala=(1.5, 0.95, 0.85))
        zylinder('stiefelschaft' + n, 4.9, 4.9, 4, toon(schwarz, glanz=True), bein, loc=(0, 0, -7.5))
        T['bein' + n] = bein
    T['rumpf'] = r = gelenk('rumpf', b, (0, 0, 0))
    loft(
        'mantel',
        [(-4, 16, 15, 0.5), (4, 17, 15.6, 1.2), (14, 16.5, 14.6, 1.5), (24, 13.5, 12.6, 0.8), (31, 8.5, 8, 0), (32.5, 3, 3, 0)],
        toon(rot),
        r,
    )
    ring('saum', 15.8, 3.2, (0.5, 0, -3.2), toon(fell), r, skala=(1, 0.95, 1))
    quader('fellstreifen', (3, 5, 28), (16.6, 0, 12), toon(fell), r, rot=(0, math.radians(8), 0), fase=1.3)
    loft('guertel', [(8, 17.2, 15.8, 1.4), (12.5, 17.0, 15.6, 1.5)], toon(schwarz, glanz=True), r, kanten=30)
    quader('schnalle', (2.4, 7, 6.6), (18.4, 0, 10.2), toon('#f2c14e', glanz=True), r, fase=0.6)
    for s, n in ((1, 'L'), (-1, 'R')):
        arm = gelenk('arm' + n, r, (1, s * 14.5, 26))
        zylinder('aermel' + n, 4.8, 4.2, 14, toon(rot), arm)
        ring('manschette' + n, 4.2, 1.8, (0, 0, -13.5), toon(fell), arm)
        kugel('hand' + n, 4.2, (0, 0, -16.5), toon(schwarz), arm)
        T['arm' + n] = arm
    T['kopf'] = k = gelenk('kopf', r, (2, 0, 39))
    kugel('kopfkugel', 11, (0, 0, 0), toon('#f4c7a1'), k, seg=28)
    kugel('bart', 11.5, (5.5, 0, -10), toon('#ffffff'), k, skala=(0.85, 1.05, 1.15))
    for s in (1, -1):
        kugel('schnurrbart', 3.6, (10.6, s * 3.6, -3.2), toon('#ffffff'), k, skala=(0.8, 1.5, 0.8), rot=(math.radians(-20 * s), 0, 0))
        kugel('wange', 2.6, (9.0, s * 5.8, 0.2), toon('#f08a8a'), k, skala=(0.5, 1, 0.8), seg=12)
        kugel('augenbraue', 2.4, (9.6, s * 4.2, 6.2), toon('#ffffff'), k, skala=(0.6, 1.6, 0.6), seg=12)
    T.update(baue_augen(k, 9.4, 4.0, 3.2, 2.3))
    kugel('nase', 3.4, (11.4, 0, 0), toon('#ec9b80'), k)
    T['mund'] = kugel('mund', 2.2, (11.6, 0, -7), flach('#7a1f2a'), k, skala=(0.5, 1, 1.3), seg=12)
    T['muetze'] = m = gelenk('muetze', k, (0, 0, 6))
    zipfel('zipfel', 11.6, 22, 15, toon(rot), m)
    kugel('bommel', 4.4, (-15 * 0.75, 0, 22 * 0.75), toon(fell), m)
    ring('krempe', 11.4, 3.2, (0, 0, 0), toon(fell), m)
    if mit_sack:
        T['sack'] = sk = gelenk('sack', r, (-15, 0, 24))
        kugel('sackkugel', 13, (-2, 0, 0), toon('#8d6942'), sk, skala=(0.85, 1, 1.15))
        zylinder('sackzipfel', 4, 2.5, 7, toon('#8d6942'), sk, loc=(1, 0, 18))
        ring('sackband', 3.6, 1.1, (1.2, 0, 13.5), toon('#c62828'), sk)
        kugel('geschenkspitze', 3.5, (2, 0, 19), toon('#2e7d32'), sk, seg=12)
    return T


def pose_weihnachtsmann(T, pose, p):
    s = math.sin(TAU * p)
    T['wurzel'].location = (0, 0, 0)
    for n in ('becken', 'rumpf', 'kopf', 'muetze'):
        drehen(T[n])
    augen_art(T, 'normal')
    verstecke(T['mund'])
    schwing(T['armL'], 0, 10, 1)
    schwing(T['armR'], 0, 10, -1)
    schwing(T['beinL'])
    schwing(T['beinR'])
    if pose == 'gehen':
        schwing(T['beinL'], 24 * s)
        schwing(T['beinR'], -24 * s)
        schwing(T['armL'], -22 * s, 10, 1)
        schwing(T['armR'], 22 * s, 10, -1)
        drehen(T['rumpf'], x=3 * s)
        T['wurzel'].location = (0, 0, abs(s) * 2)
        drehen(T['muetze'], y=-5 * math.cos(TAU * p))
    elif pose == 'schreck':
        schwing(T['armL'], 15, 140, 1)
        schwing(T['armR'], 15, 140, -1)
        augen_art(T, 'gross')
        verstecke(T['mund'], False)
        T['muetze'].location = (0, 0, 9)
        T['wurzel'].location = (0, 0, 3)
    elif pose == 'sitzen':
        # plumpst auf den Hosenboden, sieht Sterne
        T['wurzel'].location = (0, 0, -13)
        schwing(T['beinL'], 80)
        schwing(T['beinR'], 70)
        schwing(T['armL'], -20, 45, 1)
        schwing(T['armR'], -20, 45, -1)
        drehen(T['rumpf'], y=-12)
        drehen(T['kopf'], x=8, y=-5)
        augen_art(T, 'zu')
    elif pose == 'schlitten':
        T['wurzel'].location = (-4, 0, -3)
        schwing(T['beinL'], 75)
        schwing(T['beinR'], 75)
        schwing(T['armL'], 70 + 8 * s, 15, 1)
        schwing(T['armR'], 70 + 8 * s, 15, -1)
        drehen(T['rumpf'], y=-6)
        verstecke(T['mund'], False)
        T['mund'].scale = (0.5, 1.2, 0.6)


WEIHNACHTSMANN_POSEN = [('stehen', 1), ('gehen', 8), ('schreck', 1), ('sitzen', 1)]


def baue_schlitten():
    T = baue_weihnachtsmann(mit_sack=False)
    T['wurzel'].scale = (0.92, 0.92, 0.92)
    s = gelenk('schlittenbau')
    rot, gold = toon('#c62828'), toon('#e0b84a', glanz=True)
    # Kasten mit hochgezogener Front
    loft('kasten', [(10, 22, 15, 0), (24, 24, 16, -1), (30, 23, 16, -2)], rot, s, seg=28, kanten=40).scale = (1.05, 1, 1)
    quader('front', (5, 31, 14), (24, 0, 30), rot, s, rot=(0, math.radians(-28), 0), fase=2.2)
    quader('lehne', (6, 31, 24), (-23, 0, 36), rot, s, rot=(0, math.radians(14), 0), fase=2.5)
    for sy in (1, -1):
        ring('schnoerkel', 4.2, 1.1, (28.5, sy * 15.5, 37), gold, s, rot=(math.radians(90), 0, 0))
    for sy in (1, -1):
        quader('zierleiste', (44, 1.2, 2.2), (0, sy * 16.3, 24), gold, s, fase=0.5)
        # Kufen
        quader('kufe', (82, 2.4, 2.4), (2, sy * 12, 1.2), gold, s, fase=0.8)
        ring('kufenbogen', 5.5, 1.2, (43, sy * 12, 6.6), gold, s, rot=(math.radians(90), 0, 0))
        for x in (-22, 18):
            zylinder('stuetze', 1.2, 1.2, 9, gold, s, loc=(x, sy * 12, 10))
    kugel('geschenk1', 6, (-14, 6, 30), toon('#2e7d32'), s, skala=(1, 1, 1), seg=12)
    quader('geschenk2', (9, 9, 9), (-10, -7, 31), toon('#1565c0'), s, fase=1)
    T['bau'] = s
    return T


SCHLITTEN_POSEN = [('schlitten', 2)]


# ------------------------------------------------------------------ Geschenk und Zeitglöckchen

GESCHENK_FARBEN = [('#c62828', '#ffd54f'), ('#1565c0', '#ffffff'), ('#2e7d32', '#ffd54f'), ('#6a1b9a', '#f8bbd0'), ('#ef6c00', '#ffffff')]


def baue_geschenk(nr):
    farbe, band = GESCHENK_FARBEN[nr]
    g = gelenk('geschenk')
    quader('box', (24, 24, 20), (0, 0, 10), toon(farbe), g, fase=1.2)
    quader('deckel', (26.5, 26.5, 5), (0, 0, 21), toon(farbe, hell=1.08), g, fase=1.2)
    quader('band1', (4.4, 26.8, 25.6), (0, 0, 12.6), toon(band, glanz=True), g, fase=0.6)
    quader('band2', (26.8, 4.4, 25.6), (0, 0, 12.6), toon(band, glanz=True), g, fase=0.6)
    for s in (1, -1):
        ring('schleife', 4.6, 1.5, (s * 4.2, 0, 26.5), toon(band, glanz=True), g, rot=(math.radians(90), math.radians(-25 * s), 0), skala=(1, 1.3, 1))
    kugel('knoten', 2.4, (0, 0, 25), toon(band, glanz=True), g, seg=12)
    return {'wurzel': g}


def baue_zeit():
    g = gelenk('glocke')
    profil = [(4, 13.5), (5.5, 13.8), (8, 12.2), (13, 10.2), (19, 8.8), (24, 7.6), (27.5, 5.0), (29, 1.5)]
    ringe = [(z, r, r, 0) for z, r in profil]
    loft('glockenkoerper', ringe, toon('#f2c14e', glanz=True), g, seg=32, kanten=70)
    ring('glockenrand', 13.6, 1.6, (0, 0, 4.6), toon('#e0a800', glanz=True), g)
    kugel('kloeppel', 3.4, (1, 0, 2.2), toon('#b8860b', glanz=True), g, seg=14)
    ring('oese', 2.6, 1.0, (0, 0, 31), toon('#b8860b'), g, rot=(math.radians(90), 0, 0))
    for s in (1, -1):
        ring('schleife', 5, 1.6, (s * 5.5, 0, 26.5), toon('#c62828'), g, rot=(math.radians(90), math.radians(-30 * s), 0), skala=(1, 1.3, 1))
    kugel('knoten', 2.6, (0, 0, 26.5), toon('#c62828'), g, seg=12)
    return {'wurzel': g}


# ------------------------------------------------------------------ Requisiten (Landschaft)
# Gleiche Maße wie die Vektor-Requisiten in dist/js/04-zeichnen.js, damit Verstecke und Treffer passen.

SCHNEE = '#f4f8ff'


def schneehuegel(name, b, h, parent, x=0, y=0, tiefe=None):
    """Flacher Schneehügel am Fuß eines Requisits."""
    return kugel(name, 1, (x, y, 0), toon(SCHNEE), parent, skala=(b / 2, (tiefe or b * 0.6) / 2, h), seg=28)


def baue_tanne(stufen=4, beeren=False):
    h, b = 150, 84
    g = gelenk('tanne')
    zylinder('stamm', 6, 7, h * 0.2, toon('#5b3a26'), g, loc=(0, 0, h * 0.2))
    gruen = toon('#2a7049')
    for i in range(stufen):
        t0 = i / stufen
        unten = h * 0.12 + t0 * h * 0.68
        oben = unten + h * 0.42
        r = b * 0.5 * (1 - t0 * 0.62)
        loft('etage%d' % i, [(unten, r, r, 0), (unten + 2, r * 0.97, r * 0.97, 0), (oben, 0.4, 0.4, 0)], gruen, g, seg=20, kanten=70, zacken=7, zacken_tiefe=4)
        # Schnee auf den Zweigen: Band direkt unter der nächsten Etage (oder Kappe an der Spitze)
        def radius(z):
            return 0.4 + (r * 0.97 - 0.4) * (oben - z) / (oben - unten - 2)

        if i < stufen - 1:
            z1 = unten + h * 0.68 / stufen + 2
            z0 = z1 - 9
            loft('schnee%d' % i, [(z0, radius(z0) + 1.2, radius(z0) + 1.2, 0), (z1, radius(z1) + 1.2, radius(z1) + 1.2, 0)], toon(SCHNEE), g, seg=20, kanten=70, zacken=7, zacken_tiefe=3)
        else:
            z0 = oben - (oben - unten) * 0.35
            loft('kappe', [(z0, radius(z0) + 1, radius(z0) + 1, 0), (oben + 1.2, 0.6, 0.6, 0)], toon(SCHNEE), g, seg=20, kanten=70, zacken=5, zacken_tiefe=3)
    schneehuegel('huegel', b * 0.8, 6, g)
    return {'wurzel': g}


def baue_busch(beeren=False):
    b, h = 70, 44
    g = gelenk('busch')
    for i, (x, r, y) in enumerate(((-24, 20, 4), (-8, 25, -3), (10, 24, 3), (25, 19, -2))):
        kugel('blatt%d' % i, r, (x, y, r * 0.85), toon('#2a6a45' if i % 2 else '#235c3c'), g, skala=(1, 0.85, 0.95), seg=20)
        kugel('schnee%d' % i, r * 0.78, (x, y, r * 1.55), toon(SCHNEE), g, skala=(1, 0.85, 0.4), seg=20)
    if beeren:
        for i in range(9):
            a = i * 2.3
            kugel('beere%d' % i, 2.6, (math.cos(a) * 26, -18 - (i % 3) * 2, 12 + (i * 7) % 22), toon('#e53935', glanz=True), g, seg=10)
    schneehuegel('huegel', b * 1.15, 6, g)
    return {'wurzel': g}


def baue_fass():
    g = gelenk('fass')
    ringe = [(0, 18, 18, 0), (12, 21.5, 21.5, 0), (24, 23, 23, 0), (36, 21.5, 21.5, 0), (48, 18, 18, 0)]
    loft('dauben', ringe, toon('#8a5a35'), g, seg=24, kanten=80)
    for z, r in ((10, 21.2), (38, 21.2)):
        ring('reifen', r, 1.4, (0, 0, z), toon('#3a3a44', glanz=True), g)
    kugel('schnee', 17.5, (0, 0, 48.5), toon(SCHNEE), g, skala=(1, 1, 0.3))
    return {'wurzel': g}


def baue_bank():
    g = gelenk('bank')
    holz = toon('#8a5a35')
    eisen = toon('#3a3a44')
    for x in (-40, 36):
        quader('bein', (5, 16, 3), (x, 0, 13), eisen, g, fase=0.5)
        quader('fuss', (5, 3, 26), (x, -6, 13), eisen, g, fase=0.5)
        quader('lehnenstuetze', (5, 3, 28), (x, 7, 38), eisen, g, rot=(math.radians(-8), 0, 0), fase=0.5)
    for y in (-6, 0, 6):
        quader('sitzbrett', (96, 5, 2.6), (0, y, 26), holz, g, fase=0.6)
    for z in (40, 48):
        quader('lehnenbrett', (96, 2.6, 6), (0, 8.5, z), holz, g, rot=(math.radians(-8), 0, 0), fase=0.6)
    quader('sitzschnee', (90, 16, 2.4), (0, 0, 28.4), toon(SCHNEE), g, fase=1.1)
    quader('lehnenschnee', (88, 3.6, 2), (0, 9, 52), toon(SCHNEE), g, rot=(math.radians(-8), 0, 0), fase=0.9)
    return {'wurzel': g}


def baue_kisten():
    g = gelenk('kisten')
    holz, dunkel = toon('#a0703f'), toon('#6d4527')
    for x, z, sz, dz in ((-18, 0, 36, 0), (18, 0, 32, 10), (-4, 36, 30, -5)):
        k = gelenk('kiste', g, (x, 0, z + sz / 2))
        drehen(k, z=dz)
        quader('box', (sz, sz, sz), (0, 0, 0), holz, k, fase=1.2)
        for sgn in (1, -1):
            quader('latte', (sz * 1.25, 2.4, 3.2), (0, -sz / 2 - 0.6, 0), dunkel, k, rot=(0, math.radians(45 * sgn), 0), fase=0.4)
    quader('schnee', (26, 26, 3), (-4, 0, 67.5), toon(SCHNEE), g, fase=1.3)
    return {'wurzel': g}


def baue_stein():
    g = gelenk('stein')
    st = loft('fels', [(0, 31, 22, 0), (12, 31, 22, 0), (24, 25, 18, -1), (32, 15, 11, -2), (36, 1, 1, -2)], toon('#7d8494'), g, seg=24, kanten=80)
    tex = bpy.data.textures.new('fels', 'VORONOI')
    tex.noise_scale = 0.6
    d = st.modifiers.new('fels', 'DISPLACE')
    d.texture = tex
    d.strength = 2.5
    kugel('schnee', 1, (-3, 0, 34), toon(SCHNEE), g, skala=(19, 16, 5))
    schneehuegel('huegel', 66, 5, g)
    return {'wurzel': g}


def baue_brunnen():
    g = gelenk('brunnen')
    stein = toon('#9aa0ad')
    loft('mauer', [(0, 34, 22, 0), (40, 34, 22, 0), (40.5, 30, 18, 0)], stein, g, seg=32, kanten=40)
    kugel('wasser', 29, (0, 0, 38), flach('#2b3a55'), g, skala=(1, 0.6, 0.05))
    loft('rand', [(39, 35, 23, 0), (42, 35, 23, 0)], toon('#8a909d'), g, seg=32, kanten=30)
    ring('schneerand', 33, 3, (0, 0, 42), toon(SCHNEE), g, skala=(1, 0.66, 0.8), seg=36)
    holz = toon('#6b4329')
    for x in (-28, 28):
        quader('pfosten', (5, 5, 64), (x, 0, 70), holz, g, fase=0.6)
    zylinder('welle', 2, 2, 58, holz, g, loc=(0, 0, 90), rot=(0, math.radians(90), 0), nach_unten=False)
    dach = toon('#8d3b2f')
    for sgn in (1, -1):
        quader('dach', (98, 36, 3), (0, sgn * 14, 113), dach, g, rot=(math.radians(-44 * sgn), 0, 0), fase=0.8)
        quader('dachschnee', (96, 30, 3), (0, sgn * 13, 115.5), toon(SCHNEE), g, rot=(math.radians(-44 * sgn), 0, 0), fase=1.2)
    zylinder('seil', 0.6, 0.6, 26, toon('#c9a26b'), g, loc=(0, 0, 90))
    loft('eimer', [(56, 5, 5, 0), (65, 6.5, 6.5, 0)], toon('#7a5134'), g, seg=16, kanten=50)
    return {'wurzel': g}


def baue_baumstamm():
    l, r = 120, 18
    g = gelenk('baumstamm')
    zylinder('stamm', r, r, l, toon('#7a4e2c'), g, loc=(l / 2, 0, r), rot=(0, math.radians(90), 0), seg=24)
    zylinder('schnitt', r - 0.5, r - 0.5, 0.8, toon('#c9965e'), g, loc=(l / 2 + 0.4, 0, r), rot=(0, math.radians(90), 0), seg=24)
    for rr_ in (6, 11):
        ring('jahresring', rr_, 0.5, (l / 2 + 0.9, 0, r), flach('#9c6b3c'), g, rot=(0, math.radians(90), 0))
    kugel('schnee', 1, (-2, 0, r * 2 - 1), toon(SCHNEE), g, skala=(l * 0.44, r * 0.7, 4))
    return {'wurzel': g}


def baue_stumpf():
    g = gelenk('stumpf')
    loft('rinde', [(0, 22, 22, 0), (4, 19, 19, 0), (30, 18, 18, 0)], toon('#6d4527'), g, seg=24, kanten=60)
    for rr_ in (5, 10, 14):
        ring('jahresring', rr_, 0.5, (0, 0, 30.2), flach('#9c6b3c'), g)
    kugel('oben', 17.6, (0, 0, 30), toon('#c9965e'), g, skala=(1, 1, 0.03))
    kugel('schnee', 14, (2, 2, 31), toon(SCHNEE), g, skala=(1, 1, 0.25))
    return {'wurzel': g}


def baue_schlitten_requisit(farbe='#c62828'):
    g = gelenk('schlittenrequisit')
    rot, gold = toon(farbe), toon('#e0b84a', glanz=True)
    loft('kasten', [(8, 46, 15, 0), (24, 47, 16, 0), (34, 46, 16, 0)], rot, g, seg=32, kanten=40)
    quader('lehne', (6, 31, 16), (-44, 0, 40), rot, g, rot=(0, math.radians(14), 0), fase=2)
    for sy in (1, -1):
        quader('kufe', (100, 2.4, 2.4), (0, sy * 12, 1.2), gold, g, fase=0.8)
        ring('kufenbogen', 7, 1.2, (50, sy * 12, 8.2), gold, g, rot=(math.radians(90), 0, 0))
        for x in (-30, 0, 30):
            zylinder('stuetze', 1.2, 1.2, 8, gold, g, loc=(x, sy * 12, 9))
        quader('zierleiste', (90, 1.2, 2.2), (0, sy * 16.3, 30), gold, g, fase=0.5)
    quader('geschenk1', (22, 20, 20), (-18, 0, 44), toon('#2e7d32'), g, fase=1)
    quader('band1', (4, 20.4, 20.4), (-18, 0, 44), toon('#ffd54f', glanz=True), g, fase=0.4)
    quader('geschenk2', (18, 18, 26), (10, 0, 47), toon('#1565c0'), g, fase=1)
    quader('band2', (18.4, 4, 26.4), (10, 0, 47), toon('#ffffff'), g, fase=0.4)
    return {'wurzel': g}


REQUISITEN = {
    # Name: (Aufbau, Bildausschnitt x0, x1, z0, z1)
    'tanne4': (lambda: baue_tanne(4), -50, 50, -6, 160),
    'tanne5': (lambda: baue_tanne(5), -50, 50, -6, 160),
    'busch': (lambda: baue_busch(False), -48, 48, -8, 66),
    'buschbeeren': (lambda: baue_busch(True), -48, 48, -8, 66),
    'fass': (baue_fass, -30, 30, -4, 56),
    'bank': (baue_bank, -56, 56, -4, 62),
    'kisten': (baue_kisten, -44, 44, -4, 78),
    'stein': (baue_stein, -40, 40, -6, 46),
    'brunnen': (baue_brunnen, -56, 56, -6, 136),
    'baumstamm': (baue_baumstamm, -66, 66, -6, 44),
    'stumpf': (baue_stumpf, -26, 26, -4, 38),
    'schlittenrot': (lambda: baue_schlitten_requisit('#c62828'), -62, 62, -4, 66),
    'schlittenblau': (lambda: baue_schlitten_requisit('#1565c0'), -62, 62, -4, 66),
}


# ------------------------------------------------------------------ Rendern

GRUPPE = {}  # Figur -> Atlasgruppe (Jahreszeit); fehlt sie, gehört die Figur zum Winter
OHNE_SCHNEE = set()  # Requisiten, bei denen der Schnee ausgeblendet wird

FIGUREN = {
    # Name: (Aufbau, Posen, Pose-Funktion, Bildausschnitt x0, x1, z0, z1)
    'wichtel': (lambda: baue_wichtel('wichtel'), WICHTEL_POSEN, lambda T, po, p: pose_wichtel(T, 'wichtel', po, p), -42, 42, -6, 86),
    'flink': (lambda: baue_wichtel('flink'), WICHTEL_POSEN, lambda T, po, p: pose_wichtel(T, 'flink', po, p), -48, 42, -6, 86),
    'flieger': (
        lambda: baue_wichtel('flieger'),
        WICHTEL_POSEN + [('fliegen', 4)],
        lambda T, po, p: pose_wichtel(T, 'flieger', po, p),
        -42,
        42,
        -6,
        86,
    ),
    'gold': (lambda: baue_wichtel('gold'), WICHTEL_POSEN, lambda T, po, p: pose_wichtel(T, 'gold', po, p), -42, 42, -6, 86),
    'muffel': (baue_muffel, MUFFEL_POSEN, pose_muffel, -46, 46, -6, 96),
    'schneemann': (baue_schneemann, SCHNEEMANN_POSEN, pose_schneemann, -38, 38, -4, 106),
    'rentier': (baue_rentier, RENTIER_POSEN, pose_rentier, -48, 62, -6, 112),
    'weihnachtsmann': (baue_weihnachtsmann, WEIHNACHTSMANN_POSEN, pose_weihnachtsmann, -48, 44, -18, 104),
    'schlitten': (baue_schlitten, SCHLITTEN_POSEN, pose_weihnachtsmann, -58, 62, -8, 98),
    'zeit': (baue_zeit, [('stehen', 1)], lambda T, po, p: None, -22, 22, -4, 38),
}
for _i in range(len(GESCHENK_FARBEN)):
    FIGUREN['geschenk%d' % _i] = (lambda i=_i: baue_geschenk(i), [('stehen', 1)], lambda T, po, p: None, -24, 24, -4, 34)


exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'saisonfiguren.py')).read(), 'saisonfiguren.py', 'exec'))


def schnee_ausblenden():
    schnee = bpy.data.materials.get('toon_' + SCHNEE)
    for o in bpy.data.objects:
        if o.type == 'MESH' and schnee and schnee.name in [m.name for m in o.data.materials if m]:
            o.hide_render = True


def rendern():
    global AZIMUT, HOEHE
    if FIGUR == '--liste':
        # Alle Namen ausgeben (für alle_rendern.sh): erst Winter, dann die Jahreszeiten, dann Requisiten
        print('LISTE', ' '.join(list(FIGUREN) + list(REQUISITEN)), flush=True)
        return
    if FIGUR in REQUISITEN:
        # Requisiten stehen fast frontal in der Landschaft, die Kamera schaut etwas von oben
        aufbau, x0, x1, z0, z1 = REQUISITEN[FIGUR]
        posen, setze_pose = [('stehen', 1)], lambda T, po, p: None
        AZIMUT, HOEHE = math.radians(14), math.radians(14)
        x0, x1, z0, z1 = x0 - 14, x1 + 14, z0 - 12, z1 + 16  # Rand; atlas.py schneidet ohnehin zu
    else:
        aufbau, posen, setze_pose, x0, x1, z0, z1 = FIGUREN[FIGUR]
    sc, cam = szene_einrichten()
    T = aufbau()
    if FIGUR in OHNE_SCHNEE:
        schnee_ausblenden()
    kamera_setzen(sc, cam, x0, x1, z0, z1)
    bpy.context.view_layer.update()
    meta = {'figur': FIGUR, 'pxProEinheit': PX, 'gruppe': GRUPPE.get(FIGUR, 'winter'), 'bilder': {}}
    for pose, n in posen:
        if NUR_POSE and pose != NUR_POSE:
            continue
        for i in range(n):
            setze_pose(T, pose, i / n)
            bpy.context.view_layer.update()
            name = '%s_%s_%d' % (FIGUR, pose, i)
            sc.render.filepath = os.path.join(AUSGABE, name + '.png')
            bpy.ops.render.render(write_still=True)
            # Fußpunkt (Weltursprung) in Bildpunkten
            u = world_to_camera_view(sc, cam, Vector((0, 0, 0)))
            meta['bilder'][name] = {
                'fx': u.x * sc.render.resolution_x,
                'fy': (1 - u.y) * sc.render.resolution_y,
            }
            print('BILD', name, flush=True)
    with open(os.path.join(AUSGABE, FIGUR + ('_' + NUR_POSE if NUR_POSE else '') + '.json'), 'w') as f:
        json.dump(meta, f, indent=1)


rendern()
