'use strict';
/* Figuren-Logik: Erscheinen, Verhalten (laufen, rennen, gucken, fliegen, Fallschirm, Schornstein …),
 * Verstecken, Trefferprüfung und lustige Reaktionen nach einem Treffer.
 *
 * Eine Figur ist ein einfaches Objekt:
 *   { id, typ, verhalten, x, y (Fußpunkt), s (Größe), dir (Blickrichtung ±1), t, phase, phaseT,
 *     versatz (Absenkung beim Auftauchen), clip (sichtbarer Bereich), sortY, pose, getroffen, weg } */

let naechsteFigurId = 1;

// Trefferfläche je Figur: [x-Mitte, halbe Breite, Höhe] in lokalen Einheiten (Fußpunkt unten)
const TREFFERBOX = {
  wichtel: [2, 15, 74],
  flink: [2, 15, 74],
  flieger: [0, 17, 66],
  gold: [2, 15, 74],
  muffel: [3, 20, 88],
  schneemann: [0, 18, 82],
  rentier: [8, 38, 98],
  weihnachtsmann: [2, 22, 98],
  schlitten: [4, 48, 98],
  geschenk: [0, 16, 28],
  zeit: [0, 16, 32],
};
const FIGUR_HOEHE = {
  wichtel: 72,
  flink: 72,
  flieger: 64,
  gold: 72,
  muffel: 86,
  schneemann: 82,
  rentier: 96,
  weihnachtsmann: 98,
  geschenk: 26,
  zeit: 30,
};

// Höhe und Trefferbox ([Versatz x, halbe Breite, Höhe]) richten sich nach der Figur der Jahreszeit
function trefferBox(typ) {
  const info = SAISONS[aktuelleSaison()].figuren[typ];
  return (info && info.box) || TREFFERBOX[typ];
}
function figurHoehe(typ) {
  const info = SAISONS[aktuelleSaison()].figuren[typ];
  return info && info.box ? Math.round(info.box[2] * 0.96) : FIGUR_HOEHE[typ];
}

const istWichtel = (typ) => !!(FIGUREN[typ] && FIGUREN[typ].wichtel);

function neueFigur(typ, verhalten, werte) {
  return Object.assign(
    {
      id: naechsteFigurId++,
      typ,
      verhalten,
      x: 0,
      y: 0,
      s: 1,
      dir: 1,
      t: 0,
      phase: 'start',
      phaseT: 0,
      vx: 0,
      vy: 0,
      versatz: 0,
      clip: null,
      sortY: 0,
      pose: 'stehen',
      getroffen: false,
      weg: false,
      rot: 0,
      alpha: 1,
      blinzelT: 2 + zufall() * 3,
    },
    werte,
  );
}

// ---------------------------------------------------------------- Erscheinen

// Wählt eine Figurenart nach den Gewichten; Zeitglöckchen nur in Modi mit Zeitlimit
function waehleFigurTyp(r, runde) {
  const g = Object.assign({}, ERSCHEINEN);
  if (!runde || runde.modus === 'training' || !zeitGloeckchenErlaubt(runde)) delete g.zeit;
  if (runde && runde.demo) {
    delete g.rentier;
    delete g.weihnachtsmann;
    delete g.zeit;
    g.gold = 1;
  }
  const typ = gewichteteWahl(g, r);
  if (typ === 'zeit') runde.zeitGloeckchen = (runde.zeitGloeckchen || 0) + 1;
  return typ;
}

// Zeitglöckchen bleiben selten: eines zur Zeit, je Runde begrenzt (Endlos: je Stufe eines mehr)
function zeitGloeckchenErlaubt(runde) {
  const max = runde.modus === 'endlos' ? (runde.endlosStufe || 1) + 1 : ZEIT_GLOECKCHEN_MAX;
  if ((runde.zeitGloeckchen || 0) >= max) return false;
  return !spiel.figuren.some((f) => f.typ === 'zeit' && !f.weg && !f.getroffen);
}

// Bevorzugt Stellen in der Nähe des sichtbaren Ausschnitts
function wunschX(r) {
  return r() < 0.78 ? spiel.kamera + zw(-80, spiel.W + 80, r) : zw(60, WELT_BREITE - 60, r);
}

function naechsteVon(liste, x, r, maxAbstand = 520) {
  const nahe = liste.filter((v) => Math.abs(v.x - x) < maxAbstand);
  return wahl(nahe.length ? nahe : liste, r);
}

function aktiveFigurenZahl() {
  let n = 0;
  for (const f of spiel.figuren) if (!f.getroffen) n++;
  return n;
}

// Erzeugt eine neue Figur. r: Zufallsquelle für den Ablauf (im Duell für beide Spieler gleich)
function figurErscheinen(r, runde, stufe, vorgabe) {
  const sz = spiel.szene;
  const typ = (vorgabe && vorgabe.typ) || waehleFigurTyp(r, runde);
  const tempo = stufe.tempo * ((runde && runde.tempoFaktor) || 1);
  const neu = [];
  const wx = wunschX(r);
  const bahn = () => wahl(sz.bahnen, r);
  const verhalten = (vorgabe && vorgabe.verhalten) || waehleVerhalten(typ, r, stufe, sz);

  const basis = { tempo, stufe };
  switch (verhalten) {
    case 'laufen':
    case 'rennen': {
      const y = bahn();
      const s = tiefenSkala(y);
      // Start hinter einem Requisit, das vor dieser Bahn steht – sonst am Rand des Bildes
      const deckungen = sz.requisiten.filter((p) => p.deckung === 'hoch' && p.y > y + 6);
      const nahe = deckungen.filter((p) => Math.abs(p.x - wx) < 420);
      let x, dir;
      if (nahe.length && r() < 0.75) {
        const p = wahl(nahe, r);
        x = p.x;
        dir = r() < 0.5 ? -1 : 1;
      } else {
        dir = r() < 0.5 ? -1 : 1;
        x =
          dir > 0
            ? Math.max(-30, spiel.kamera - 50)
            : Math.min(WELT_BREITE + 30, spiel.kamera + spiel.W + 50);
      }
      const v =
        (verhalten === 'rennen' ? zw(200, 260, r) : typ === 'rentier' ? zw(90, 120, r) : zw(55, 80, r)) *
        tempo;
      neu.push(
        neueFigur(
          typ,
          verhalten,
          Object.assign({}, basis, {
            x,
            y,
            s,
            dir,
            vx: v * dir * s,
            sortY: y,
            pose: verhalten === 'rennen' ? 'rennen' : 'gehen',
            lebensdauer: zw(4, 8, r) * stufe.sicht,
            versteckLust: stufe.verstecken,
            wartet: 0,
          }),
        ),
      );
      break;
    }
    case 'gucken':
    case 'fenster': {
      let spot, clip, s, y, x, dir, art;
      if (verhalten === 'fenster' && sz.fenster.length) {
        const f = naechsteVon(sz.fenster, wx, r);
        s = f.prop.s * 0.55;
        x = (f.x0 + f.x1) / 2;
        y = f.y1 + 2;
        clip = { x0: f.x0, y0: f.y0, x1: f.x1, y1: f.y1 };
        dir = r() < 0.5 ? -1 : 1;
        art = 'oben';
        spot = { art: 'oben', y, tief: figurHoehe(typ) * s, hoch: 0, sortY: f.prop.y + 0.4 };
      } else {
        const v = naechsteVon(sz.verstecke, wx, r);
        if (!v) return [];
        y = v.y;
        s = tiefenSkala(v.prop.y - 20) * 0.98;
        art = v.art;
        if (v.art === 'seite') {
          dir = v.richtung;
          x = v.x - v.richtung * 22 * s;
          spot = { art: 'seite', ausX: v.x + v.richtung * 16 * s, innenX: x, sortY: v.prop.y - 1 };
        } else {
          x = v.x;
          dir = r() < 0.5 ? -1 : 1;
          const hoeheFigur = figurHoehe(typ) * s;
          const hoch = -Math.max(0, v.deck - hoeheFigur * 0.45);
          clip = { x0: -1e5, y0: -1e5, x1: 1e5, y1: v.prop.y + 2 };
          spot = { art: 'oben', tief: hoeheFigur + 4, hoch, sortY: v.prop.y - 1 };
        }
      }
      neu.push(
        neueFigur(
          typ,
          'gucken',
          Object.assign({}, basis, {
            x,
            y,
            s,
            dir,
            clip,
            spot,
            sortY: spot.sortY,
            phase: 'raus',
            versatz: spot.art === 'oben' ? spot.tief : 0,
            sicht: zw(1.1, 2.4, r) * stufe.sicht * (typ === 'gold' ? 0.55 : 1),
            pose: 'stehen',
            scheu: typ === 'gold' ? 0.9 : stufe.verstecken,
          }),
        ),
      );
      break;
    }
    case 'kamin': {
      const kamine = sz.geheimnisse.filter((g) => g.typ === 'schornstein');
      if (!kamine.length) return [];
      const k = (vorgabe && vorgabe.kamin) || naechsteVon(kamine, wx, r);
      neu.push(kaminFigur(typ, k, basis, stufe, r));
      break;
    }
    case 'fliegen': {
      const [y0, y1] = sz.flugBand;
      const dir = r() < 0.5 ? -1 : 1;
      const x =
        dir > 0 ? Math.max(-60, spiel.kamera - 80) : Math.min(WELT_BREITE + 60, spiel.kamera + spiel.W + 80);
      neu.push(
        neueFigur(
          typ,
          'fliegen',
          Object.assign({}, basis, {
            x,
            y: zw(y0, y1, r),
            basisY: 0,
            s: zw(0.78, 0.95, r),
            dir,
            vx: zw(85, 130, r) * tempo * dir,
            sortY: 1500,
            pose: 'fliegen',
            wellen: zw(1.5, 2.6, r),
            strecke: 0,
          }),
        ),
      );
      neu[0].basisY = neu[0].y;
      break;
    }
    case 'schlitten': {
      const [y0, y1] = sz.flugBand;
      const dir = r() < 0.5 ? -1 : 1;
      const x =
        dir > 0
          ? Math.max(-150, spiel.kamera - 160)
          : Math.min(WELT_BREITE + 150, spiel.kamera + spiel.W + 160);
      const y = zw(y0 + 10, y1 - 30, r);
      const vx = zw(120, 160, r) * tempo * dir;
      const gemeinsam = { y, basisY: y, dir, vx, sortY: 1600, wellen: 1.4, strecke: 0, s: 0.72 };
      neu.push(
        neueFigur('weihnachtsmann', 'fliegen', Object.assign({}, basis, gemeinsam, { x, pose: 'schlitten' })),
      );
      for (let i = 0; i < 2; i++)
        neu.push(
          neueFigur(
            'rentier',
            'fliegen',
            Object.assign({}, basis, gemeinsam, {
              x: x + dir * (96 + i * 70) * 0.72,
              pose: 'fliegen',
              t: i * 0.3,
            }),
          ),
        );
      break;
    }
    case 'fallschirm': {
      const landY = bahn();
      neu.push(
        neueFigur(
          typ,
          'fallschirm',
          Object.assign({}, basis, {
            x: clamp(wx, 60, WELT_BREITE - 60),
            y: sz.innen ? 60 : -20,
            landY,
            s: tiefenSkala(landY),
            dir: 1,
            sortY: 1400,
            pose: 'fliegen',
            variante: Math.floor(r() * 5),
            sicht: zw(3, 5, r) * stufe.sicht,
          }),
        ),
      );
      break;
    }
    case 'auftauchen': {
      const y = bahn();
      const s = tiefenSkala(y);
      neu.push(
        neueFigur(
          typ,
          'auftauchen',
          Object.assign({}, basis, {
            x: clamp(wx, 60, WELT_BREITE - 60),
            y,
            s,
            dir: r() < 0.5 ? -1 : 1,
            sortY: y,
            phase: 'raus',
            versatz: figurHoehe(typ) * s,
            clip: { x0: -1e5, y0: -1e5, x1: 1e5, y1: y + 3 },
            sicht: zw(4, 6.5, r) * stufe.sicht,
            pose: 'stehen',
          }),
        ),
      );
      break;
    }
  }
  for (const f of neu) spiel.figuren.push(f);
  return neu;
}

function kaminFigur(typ, k, basis, stufe, r) {
  const s = k.s * 0.78;
  const hoehe = figurHoehe(typ) * s;
  let clip, y, hoch;
  if (k.ofen) {
    clip = { x0: k.ofen.x0, y0: k.ofen.y0, x1: k.ofen.x1, y1: k.ofen.y1 };
    y = k.ofen.y1;
    hoch = 0;
  } else {
    clip = { x0: -1e5, y0: -1e5, x1: 1e5, y1: k.y };
    y = k.y;
    hoch = -hoehe * 0.58;
  }
  return neueFigur(
    typ,
    'gucken',
    Object.assign({}, basis, {
      x: k.x,
      y,
      s,
      dir: r() < 0.5 ? -1 : 1,
      clip,
      spot: { art: 'oben', tief: hoehe + 4, hoch: hoch, sortY: k.sortY + 0.2 },
      sortY: k.sortY + 0.2,
      phase: 'raus',
      versatz: hoehe + 4,
      sicht: zw(1.6, 2.8, r) * stufe.sicht,
      pose: 'winken',
      kamin: k.id,
      russig: true,
      scheu: stufe.verstecken * 0.5,
    }),
  );
}

function waehleVerhalten(typ, r, stufe, sz) {
  const v = stufe.verstecken;
  const kamine = sz.geheimnisse.some((g) => g.typ === 'schornstein');
  switch (typ) {
    case 'wichtel':
      return gewichteteWahl(
        { laufen: 4, gucken: 2.5 + v * 5, fenster: sz.fenster.length ? 1 + v : 0, kamin: kamine ? 0.7 : 0 },
        r,
      );
    case 'flink':
      return gewichteteWahl({ rennen: 5, gucken: 0.8 + v * 2 }, r);
    case 'flieger':
      return 'fliegen';
    case 'gold':
      return gewichteteWahl({ gucken: 3, rennen: 1.2, kamin: kamine ? 0.6 : 0 }, r);
    case 'muffel':
      return gewichteteWahl({ gucken: 3, laufen: 1.2, fenster: sz.fenster.length ? 1 : 0 }, r);
    case 'schneemann':
      return 'auftauchen';
    case 'rentier':
      return gewichteteWahl({ laufen: 3, rennen: 1 }, r);
    case 'weihnachtsmann':
      // Der Schlitten fliegt nur im Winter
      return sz.innen || sz.saison !== 'winter' ? 'laufen' : gewichteteWahl({ laufen: 2, schlitten: 1.6 }, r);
    case 'geschenk':
    case 'zeit':
      return 'fallschirm';
  }
  return 'laufen';
}

// ---------------------------------------------------------------- Bewegung

// Steht die Figur vollständig hinter einem hohen Requisit?
function versteckendesRequisit(f) {
  const halb = (trefferBox(f.typ) || TREFFERBOX.wichtel)[1] * f.s;
  for (const p of spiel.szene.requisiten) {
    if (p.deckung !== 'hoch' || p.y <= f.y + 4) continue;
    const koerper = ((p.breite - 40) / 2) * p.s * 0.7;
    if (Math.abs(f.x - p.x) + halb < koerper) return p;
  }
  return null;
}

function figurBewegen(f, dt, kontext) {
  f.t += dt;
  f.phaseT += dt;
  f.blinzelT -= dt;
  if (f.blinzelT < -0.12) f.blinzelT = 2 + Math.random() * 3;
  if (f.getroffen) return reaktionBewegen(f, dt);
  const tempo = f.tempo || 1;
  switch (f.verhalten) {
    case 'laufen':
    case 'rennen': {
      if (f.wartet > 0) {
        f.wartet -= dt;
        f.pose = 'stehen';
        if (f.wartet <= 0 && f.verschwinden) f.weg = true;
        break;
      }
      f.x += f.vx * dt;
      f.pose = f.verhalten === 'rennen' ? 'rennen' : 'gehen';
      const versteck = versteckendesRequisit(f);
      if (versteck && f.versteckAn !== versteck) {
        f.versteckAn = versteck;
        if (f.t > f.lebensdauer) {
          f.weg = true; // hinter dem Haus verschwunden
        } else if (Math.random() < f.versteckLust * 0.6) {
          f.wartet = zw(0.8, 2.2, Math.random) / Math.max(0.5, tempo);
        }
      } else if (!versteck) f.versteckAn = null;
      if (f.x < -80 || f.x > WELT_BREITE + 80) f.weg = true;
      // Lange unterwegs und weit außerhalb des Bildes: aufräumen
      if (f.t > f.lebensdauer + 6 && (f.x < spiel.kamera - 200 || f.x > spiel.kamera + spiel.W + 200))
        f.weg = true;
      break;
    }
    case 'gucken': {
      const sp = f.spot;
      const raus = 0.35 / Math.min(1.6, tempo);
      if (f.phase === 'raus') {
        const p = glatt(clamp(f.phaseT / raus, 0, 1));
        if (sp.art === 'seite') f.x = lerp(sp.innenX, sp.ausX, p);
        else f.versatz = lerp(sp.tief, sp.hoch, p);
        if (p >= 1) setzePhase(f, 'warten');
      } else if (f.phase === 'warten') {
        f.pose =
          f.typ === 'muffel' ? (f.phaseT > 0.6 ? 'frech' : 'stehen') : f.t % 3 < 1.2 ? 'winken' : 'stehen';
        // Scheue Figuren ducken sich, wenn das Fadenkreuz näher kommt
        if (kontext && kontext.zeigerNah(f) && Math.random() < f.scheu * dt * 4) setzePhase(f, 'rein');
        // Der Weihnachtsmuffel wirft Schnee auf die Sicht
        if (f.typ === 'muffel' && !f.geworfen && f.phaseT > f.sicht * 0.7 && kontext && kontext.darfWerfen) {
          f.geworfen = true;
          f.pose = 'werfen';
          kontext.muffelWirft(f);
        }
        if (f.phaseT > f.sicht) setzePhase(f, 'rein');
      } else if (f.phase === 'rein') {
        const p = glatt(clamp(f.phaseT / raus, 0, 1));
        if (sp.art === 'seite') f.x = lerp(sp.ausX, sp.innenX, p);
        else f.versatz = lerp(sp.hoch, sp.tief, p);
        f.pose = 'stehen';
        if (p >= 1) f.weg = true;
      }
      break;
    }
    case 'fliegen': {
      f.x += f.vx * dt;
      f.strecke += Math.abs(f.vx * dt);
      f.y = f.basisY + Math.sin(f.t * f.wellen) * 16;
      if (f.x < -200 || f.x > WELT_BREITE + 200) f.weg = true;
      if (f.strecke > spiel.W + 700) f.weg = true;
      break;
    }
    case 'fallschirm': {
      if (f.phase !== 'gelandet') {
        f.y += 42 * Math.min(1.5, tempo) * dt;
        f.x += Math.sin(f.t * 1.6) * 14 * dt;
        f.pose = 'fliegen';
        if (f.y >= f.landY) {
          f.y = f.landY;
          f.sortY = f.landY;
          setzePhase(f, 'gelandet');
          f.pose = 'stehen';
        }
      } else if (f.phaseT > f.sicht) {
        f.weg = true;
        if (kontext) kontext.puff(f.x, f.y - 10, f.s);
      }
      break;
    }
    case 'auftauchen': {
      const hoehe = figurHoehe(f.typ) * f.s;
      if (f.phase === 'raus') {
        f.versatz = lerp(hoehe, 0, glatt(clamp(f.phaseT / 0.7, 0, 1)));
        if (f.phaseT >= 0.7) setzePhase(f, 'warten');
      } else if (f.phase === 'warten') {
        // gemütlich hin und her hüpfen
        f.pose = 'gehen';
        f.x += Math.sin(f.phaseT * 0.9) * 18 * dt * f.dir;
        if (f.phaseT > f.sicht) setzePhase(f, 'rein');
      } else {
        f.pose = 'stehen';
        f.versatz = lerp(0, hoehe, glatt(clamp(f.phaseT / 0.8, 0, 1)));
        if (f.phaseT >= 0.8) f.weg = true;
      }
      break;
    }
  }
}

function setzePhase(f, phase) {
  f.phase = phase;
  f.phaseT = 0;
}

// ---------------------------------------------------------------- Treffer

// Liegt der Weltpunkt (x, y) auf der Figur?
function figurTrifft(f, x, y, zugabe = 0) {
  if (f.getroffen || f.weg) return false;
  if (f.verhalten === 'fallschirm' || f.verhalten === 'gucken' || f.verhalten === 'auftauchen') {
    // Noch fast vollständig versteckt? Dann zählt es nicht.
    if (f.versatz > figurHoehe(f.typ) * f.s * 0.82) return false;
  }
  if (f.clip && (x < f.clip.x0 || x > f.clip.x1 || y < f.clip.y0 || y > f.clip.y1)) return false;
  const box = f.pose === 'schlitten' ? TREFFERBOX.schlitten : trefferBox(f.typ);
  const s = f.s;
  const mx = f.x + box[0] * s * f.dir;
  const fussY = f.y + f.versatz;
  return (
    Math.abs(x - mx) <= box[1] * s + zugabe && y <= fussY + 4 + zugabe && y >= fussY - box[2] * s - zugabe
  );
}

// Startet die Trefferreaktion; Punkte werden in 08-spiel.js vergeben.
function figurReagiert(f) {
  f.getroffen = true;
  f.reaktionT = 0;
  const geklemmt = !!f.clip && f.verhalten === 'gucken';
  switch (f.typ) {
    case 'wichtel':
    case 'flink':
    case 'flieger':
    case 'gold':
    case 'muffel':
      if (geklemmt) {
        f.reaktion = 'abtauchen';
        f.vy = -120;
      } else if (f.verhalten === 'fliegen' || f.verhalten === 'fallschirm' || Math.random() < 0.62) {
        f.reaktion = 'sturz';
        f.vy = -230;
        f.vx = -f.dir * zw(40, 90, Math.random);
        f.drehung = zw(4, 8, Math.random) * (Math.random() < 0.5 ? -1 : 1);
        f.bodenY = f.verhalten === 'fliegen' ? naechsteBahn(f.y + 120) : f.y;
        if (f.verhalten === 'fliegen') f.sortY = f.bodenY;
      } else {
        f.reaktion = 'flucht';
        f.vy = -160;
        f.dir = Math.random() < 0.5 ? -1 : 1;
        f.vx = f.dir * 320 * f.s;
      }
      f.pose = f.reaktion === 'flucht' ? 'schreck' : 'fallen';
      break;
    case 'schneemann':
      // Der Schneemann zerfällt; Küken, Schnecke, Gummiente und Vogelscheuche machen sich davon
      if (spiel.szene && spiel.szene.saison !== 'winter') {
        f.reaktion = 'flucht';
        f.pose = 'schreck';
        f.vy = -140;
        f.dir = Math.random() < 0.5 ? -1 : 1;
        f.vx = f.dir * 220 * f.s;
      } else f.reaktion = 'kaputt';
      break;
    case 'rentier':
      f.reaktion = f.verhalten === 'fliegen' ? 'weiterfliegen' : 'flucht';
      f.pose = 'schreck';
      f.vy = -120;
      if (f.reaktion === 'flucht') f.vx = f.dir * 330 * f.s;
      break;
    case 'weihnachtsmann':
      if (f.verhalten === 'fliegen') {
        f.reaktion = 'weiterfliegen';
      } else {
        f.reaktion = 'sitzen';
        f.pose = 'sitzen';
      }
      break;
    case 'geschenk':
    case 'zeit':
      f.reaktion = 'platzen';
      f.weg = true;
      break;
  }
}

function naechsteBahn(y) {
  const b = spiel.szene.bahnen;
  let beste = b[b.length - 1];
  for (const by of b) if (by >= y) return by;
  return beste;
}

function reaktionBewegen(f, dt) {
  f.reaktionT += dt;
  const g = 900;
  switch (f.reaktion) {
    case 'sturz':
      if (!f.liegt) {
        f.vy += g * dt;
        f.y += f.vy * dt;
        f.x += f.vx * dt;
        f.rot += f.drehung * dt;
        if (f.y >= f.bodenY && f.vy > 0) {
          f.y = f.bodenY;
          f.liegt = true;
          f.liegtT = 0;
          f.rot = 0;
          if (spiel.puff) spiel.puff(f.x, f.y - 6, f.s);
        }
      } else {
        f.liegtT += dt;
        if (f.liegtT > 1.6) f.alpha = Math.max(0, 1 - (f.liegtT - 1.6) / 0.5);
        if (f.liegtT > 2.1) f.weg = true;
      }
      break;
    case 'flucht':
      if (f.reaktionT < 0.35) {
        f.vy += g * dt;
        f.versatz = Math.min(0, (f.versatz || 0) + f.vy * dt);
      } else {
        f.versatz = 0;
        f.pose = f.typ === 'rentier' ? 'rennen' : 'rennen';
        f.x += f.vx * dt;
      }
      if (f.reaktionT > 3 || f.x < -100 || f.x > WELT_BREITE + 100) f.weg = true;
      break;
    case 'abtauchen':
      f.versatz += 260 * dt;
      if (f.versatz > figurHoehe(f.typ) * f.s + 10) f.weg = true;
      break;
    case 'kaputt':
      if (f.reaktionT > 1.4) f.alpha = Math.max(0, 1 - (f.reaktionT - 1.4) / 0.5);
      if (f.reaktionT > 1.9) f.weg = true;
      break;
    case 'sitzen':
      if (f.reaktionT > 1.8) {
        f.pose = 'gehen';
        f.x += f.dir * 90 * f.s * dt;
      }
      if (f.reaktionT > 5) f.weg = true;
      break;
    case 'weiterfliegen':
      f.x += f.vx * 1.4 * dt;
      f.y = f.basisY + Math.sin(f.t * 6) * 6;
      if (f.x < -200 || f.x > WELT_BREITE + 200 || f.reaktionT > 6) f.weg = true;
      break;
  }
}

// ---------------------------------------------------------------- Zeichnen

function figurZeichnen(ctx, f) {
  ctx.save();
  if (f.clip) {
    ctx.beginPath();
    ctx.rect(f.clip.x0, f.clip.y0, f.clip.x1 - f.clip.x0, f.clip.y1 - f.clip.y0);
    ctx.clip();
  }
  if (f.alpha < 1) ctx.globalAlpha = f.alpha;
  ctx.translate(f.x, f.y + f.versatz);
  // Schatten am Boden
  if (
    !f.clip &&
    f.verhalten !== 'fliegen' &&
    f.verhalten !== 'fallschirm' &&
    !(f.reaktion === 'sturz' && !f.liegt)
  ) {
    ell(ctx, 0, 2 - f.versatz, 20 * f.s, 4.5 * f.s);
    ctx.fillStyle = 'rgba(40,60,110,0.18)';
    ctx.fill();
  }
  if (f.verhalten === 'fallschirm' && f.phase !== 'gelandet' && !f.getroffen) {
    // Schatten auf dem Landeplatz
    ctx.save();
    ctx.translate(0, f.landY - f.y);
    const n = clamp(1 - (f.landY - f.y) / 400, 0.2, 1);
    ell(ctx, 0, 2, 14 * f.s * n, 3.5 * f.s * n);
    ctx.fillStyle = 'rgba(40,60,110,0.15)';
    ctx.fill();
    ctx.restore();
  }
  ctx.scale(f.s * f.dir, f.s);
  const saison = aktuelleSaison();
  if (f.getroffen && f.reaktion === 'sturz' && f.liegt) {
    if (saison === 'winter' || !zeichneLiegend(ctx, f.typ, f.liegtT, saison))
      zeichneImSchnee(ctx, f.typ, f.liegtT);
  } else if (f.getroffen && f.reaktion === 'kaputt') {
    zeichneSchneemannKaputt(ctx, f.reaktionT);
  } else {
    if (f.rot) {
      ctx.translate(0, -36);
      ctx.rotate(f.rot);
      ctx.translate(0, 36);
    }
    zeichneFigur(ctx, f.typ, {
      t: f.t,
      pose: f.pose,
      blinzeln: f.blinzelT < 0,
      variante: f.variante,
      saison,
    });
    if (f.russig && f.verhalten === 'gucken') {
      // etwas Ruß im Gesicht
      ctx.fillStyle = 'rgba(40,30,30,0.35)';
      kreis(ctx, -4, -36, 3);
      ctx.fill();
      kreis(ctx, 2, -46, 2.2);
      ctx.fill();
    }
    if (f.reaktion === 'flucht' && f.reaktionT < 0.9) {
      // Ausrufezeichen
      ctx.scale(f.dir, 1);
      ctx.fillStyle = '#ffeb3b';
      ctx.strokeStyle = UMRISS;
      ctx.lineWidth = 3;
      ctx.font = 'bold 26px Trebuchet MS, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeText('!', 0, -86);
      ctx.fillText('!', 0, -86);
    }
  }
  ctx.restore();
}
