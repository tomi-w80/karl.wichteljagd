'use strict';
/* Spiel: Leinwand, Spielschleife, Kamera, Eingabe (Maus, Touch, Tastatur), Schneebälle, Treffer,
 * Kombos, Geheimnisse, Partikel, Schneefall und die Anzeige während der Runde (HUD).
 * Rundenablauf und Spielmodi stehen in 09-modi-und-missionen.js. */

const spiel = {
  leinwand: null,
  ctx: null,
  pxB: 1,
  pxH: 1,
  dpr: 1,
  W: 960, // sichtbare logische Breite
  k: 1, // Pixel pro logischer Einheit
  ox: 0,
  oy: 0,
  rs: 1, // Auflösung der vorgezeichneten Ebenen
  szene: null,
  kamera: 700,
  zustand: 'menue', // menue | countdown | laeuft | pause | ende
  runde: null,
  figuren: [],
  partikel: [],
  texte: [],
  wuerfe: [],
  kleckse: [],
  flocken: [],
  geheim: {},
  t: 0,
  letzte: 0,
  zeiger: { x: 480, y: 270, maus: false, zeit: 0 },
  tasten: { links: false, rechts: false },
  touch: false,
  touchScroll: 0,
  touchFinger: new Map(),
  banner: null,
  countdown: 0,
  spawnT: 0,
  demoSpawnT: 1,
  laufend: false,
};

// ---------------------------------------------------------------- Leinwand und Größe

function groesseAnpassen() {
  const c = spiel.leinwand;
  if (!c) return;
  const cssB = Math.max(1, window.innerWidth || 960);
  const cssH = Math.max(1, window.innerHeight || 540);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  spiel.dpr = dpr;
  spiel.pxB = Math.round(cssB * dpr);
  spiel.pxH = Math.round(cssH * dpr);
  c.width = spiel.pxB;
  c.height = spiel.pxH;
  c.style.width = cssB + 'px';
  c.style.height = cssH + 'px';
  spiel.W = Math.round(clamp((H * cssB) / cssH, MIN_BREITE, MAX_BREITE));
  spiel.k = Math.min(spiel.pxB / spiel.W, spiel.pxH / H);
  spiel.ox = (spiel.pxB - spiel.W * spiel.k) / 2;
  spiel.oy = (spiel.pxH - H * spiel.k) / 2;
  spiel.rs = clamp(spiel.k, 0.5, 1.75);
  if (spiel.szene) szeneVorzeichnen(spiel.szene, spiel.rs);
  spiel.kamera = clamp(spiel.kamera, 0, WELT_BREITE - spiel.W);
  flockenAnlegen();
}

// Bildschirmpunkt (CSS-Pixel) → logische Koordinaten des sichtbaren Ausschnitts
function bildschirmZuLogisch(cx, cy) {
  return { x: (cx * spiel.dpr - spiel.ox) / spiel.k, y: (cy * spiel.dpr - spiel.oy) / spiel.k };
}

function ladeSzene(id) {
  spritesLaden(saisonVon(id));
  spiel.szene = baueSzene(id);
  szeneVorzeichnen(spiel.szene, spiel.rs);
  spiel.figuren = [];
  spiel.partikel = [];
  spiel.texte = [];
  spiel.wuerfe = [];
  spiel.kleckse = [];
  spiel.geheim = {};
  for (const g of spiel.szene.geheimnisse) spiel.geheim[g.id] = { gefunden: false, laeuten: 0, sperre: 0 };
  spiel.kamera = clamp((WELT_BREITE - spiel.W) / 2, 0, WELT_BREITE - spiel.W);
  umgebungStart(spiel.szene.umgebung);
  if (spiel.wetter !== SAISONS[spiel.szene.saison].wetter) flockenAnlegen();
}

// ---------------------------------------------------------------- Schneefall

// Wetter der Jahreszeit: Schnee, Blüten, Laub oder (im Sommer) ein paar Pollen im Sonnenlicht
function flockenAnlegen() {
  const wetter = SAISONS[aktuelleSaison()].wetter;
  const faktor = { schnee: 1, blueten: 0.3, laub: 0.22, sonne: 0.12 }[wetter] || 1;
  const n = Math.round(({ wenig: 50, normal: 120, viel: 240 }[daten.einstellungen.schnee] || 120) * faktor);
  const r = erzeugeZufall(99);
  spiel.flocken = [];
  for (let i = 0; i < n; i++)
    spiel.flocken.push({
      x: r() * spiel.W,
      y: r() * H,
      tiefe: zw(0.3, 1, r),
      ph: r() * 6.28,
      r: zw(0.8, 2.8, r),
      farbe: Math.floor(r() * 4),
      dreh: r() * 6.28,
    });
  spiel.wetter = wetter;
}

let windT = 0;
function flockenBewegen(dt, kameraDelta) {
  windT += dt;
  const wind = Math.sin(windT * 0.13) * 30 + Math.sin(windT * 0.47) * 12;
  for (const f of spiel.flocken) {
    f.y += (spiel.wetter === 'sonne' ? 4 : 18 + f.tiefe * 38) * dt;
    f.dreh += dt * (1 + f.tiefe) * 1.6;
    f.x += (wind * f.tiefe + Math.sin(spiel.t * 1.3 + f.ph) * 8) * dt - kameraDelta * f.tiefe * 0.9;
    if (f.y > H + 5) {
      f.y = -5;
      f.x = Math.random() * spiel.W;
    }
    if (f.x < -5) f.x += spiel.W + 10;
    if (f.x > spiel.W + 5) f.x -= spiel.W + 10;
  }
}

const BLUETEN_FARBEN = ['#ffd1e3', '#ffffff', '#ffb3cf', '#fff0b3'];
function flockenZeichnen(ctx) {
  const innen = spiel.szene && spiel.szene.innen;
  if (spiel.wetter && spiel.wetter !== 'schnee') {
    for (const f of spiel.flocken) {
      const r = (f.r + 1.5) * f.tiefe * 1.6;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.dreh);
      ctx.scale(1, 0.55 + Math.sin(f.dreh * 1.7) * 0.35);
      if (spiel.wetter === 'laub') {
        ell(ctx, 0, 0, r * 1.5, r * 0.7);
        ctx.fillStyle = LAUB_FARBEN[f.farbe % LAUB_FARBEN.length];
        ctx.fill();
      } else if (spiel.wetter === 'blueten') {
        ell(ctx, 0, 0, r, r * 0.7);
        ctx.fillStyle = BLUETEN_FARBEN[f.farbe];
        ctx.fill();
      } else {
        ctx.globalAlpha = 0.35 + Math.sin(f.dreh * 2) * 0.25;
        kreis(ctx, 0, 0, r * 0.45);
        ctx.fillStyle = '#fff6c8';
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
    return;
  }
  ctx.fillStyle = innen ? 'rgba(255,230,170,0.55)' : 'rgba(255,255,255,0.9)';
  for (const f of spiel.flocken) {
    if (innen && f.tiefe < 0.6) continue;
    const r = f.r * f.tiefe * (innen ? 0.6 : 1) + 0.4;
    if (r < 1.3) ctx.fillRect(f.x - r, f.y - r, r * 2, r * 2);
    else {
      kreis(ctx, f.x, f.y, r);
      ctx.fill();
    }
  }
}

// ---------------------------------------------------------------- Partikel und Texte

function partikel(x, y, art, n, o = {}) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = zw(o.vMin || 60, o.vMax || 220, Math.random);
    spiel.partikel.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - (o.hoch || 80),
      g: o.g === undefined ? 500 : o.g,
      life: 0,
      max: zw(0.5, o.dauer || 1, Math.random),
      art,
      farbe: o.farben ? wahl(o.farben, Math.random) : o.farbe || '#ffffff',
      r: zw(o.rMin || 2, o.rMax || 5, Math.random),
      rot: Math.random() * 6,
      vr: zw(-8, 8, Math.random),
    });
  }
}
// Spritzer beim Aufprall eines Wurfgeschosses (je nach Jahreszeit Schnee, Farbe, Blüten, Wasser oder Laub)
function schneeSpritzer(x, y, s = 1) {
  const o = { rMin: 2 * s, rMax: 5 * s, vMax: 200 * s };
  switch (aktuelleSaison()) {
    case 'ostern':
      return partikel(x, y, 'schnee', 16, Object.assign(o, { farben: FARBBALL_FARBEN }));
    case 'fruehling':
      return partikel(x, y, 'blatt', 14, Object.assign(o, { farben: BLUETEN_FARBEN, g: 260, dauer: 1.3 }));
    case 'sommer':
      return partikel(
        x,
        y,
        'schnee',
        18,
        Object.assign(o, { farben: ['#bfe8ff', '#e9f8ff', '#7fd0ff'], rMax: 4 * s }),
      );
    case 'herbst':
      return partikel(
        x,
        y,
        'blatt',
        12,
        Object.assign(o, { farben: LAUB_FARBEN, g: 260, dauer: 1.4, rMax: 6 * s }),
      );
  }
  return partikel(x, y, 'schnee', 14, o);
}
const konfetti = (x, y) =>
  partikel(x, y, 'konfetti', 26, { farben: LICHTFARBEN, hoch: 160, g: 380, dauer: 1.4, rMin: 3, rMax: 5 });
const goldGlitzer = (x, y) =>
  partikel(x, y, 'stern', 18, {
    farben: ['#fff3a0', '#ffd54a', '#ffffff'],
    hoch: 60,
    g: 120,
    dauer: 1.2,
    rMin: 3,
    rMax: 7,
  });
function puff(x, y, s = 1) {
  const saison = aktuelleSaison();
  if (saison === 'herbst')
    partikel(x, y, 'blatt', 8, { farben: LAUB_FARBEN, hoch: 140, g: 300, rMin: 3, rMax: 6 });
  if (saison === 'ostern' || saison === 'fruehling')
    partikel(x, y, 'blatt', 6, {
      farben: ['#7cc457', '#9bd46b', '#ffffff'],
      hoch: 120,
      g: 320,
      rMin: 2,
      rMax: 4,
    });
  partikel(x, y, 'rauch', 10, {
    farbe:
      saison === 'sommer' ? 'rgba(240,222,176,0.85)' : saison === 'winter' ? '' : 'rgba(226,232,214,0.7)',
    vMin: 20,
    vMax: 80,
    hoch: 20,
    g: -20,
    dauer: 0.7,
    rMin: 6 * s,
    rMax: 12 * s,
  });
}
spiel.puff = puff;

function schwebeText(x, y, text, farbe = '#ffffff', gross = 1) {
  spiel.texte.push({ x, y, text, farbe, gross, t: 0, max: 1.1 });
}

function partikelBewegen(dt) {
  for (const p of spiel.partikel) {
    p.life += dt;
    p.vy += p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
    if (p.art === 'konfetti' || p.art === 'note' || p.art === 'blatt') p.vx *= 1 - dt * 1.5;
  }
  spiel.partikel = spiel.partikel.filter((p) => p.life < p.max);
  for (const t of spiel.texte) t.t += dt;
  spiel.texte = spiel.texte.filter((t) => t.t < t.max);
}

function partikelZeichnen(ctx) {
  for (const p of spiel.partikel) {
    const a = 1 - p.life / p.max;
    ctx.globalAlpha = Math.min(1, a * 1.5);
    switch (p.art) {
      case 'schnee':
        kreis(ctx, p.x, p.y, p.r);
        ctx.fillStyle = p.farbe;
        ctx.fill();
        break;
      case 'blatt':
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ell(ctx, 0, 0, p.r * 1.3, p.r * 0.6);
        ctx.fillStyle = p.farbe;
        ctx.fill();
        ctx.restore();
        break;
      case 'rauch':
        kreis(ctx, p.x, p.y, p.r * (1.5 - a * 0.5));
        ctx.fillStyle = p.farbe && p.farbe !== '#ffffff' ? p.farbe : 'rgba(240,245,252,0.8)';
        ctx.fill();
        break;
      case 'konfetti':
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.farbe;
        ctx.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r);
        ctx.restore();
        break;
      case 'stern':
        funkelstern(ctx, p.x, p.y, p.r * (0.5 + a * 0.5), p.farbe);
        break;
      case 'note':
        ctx.fillStyle = p.farbe;
        ctx.font = 'bold ' + Math.round(p.r * 4) + 'px Trebuchet MS, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('♪', p.x, p.y);
        break;
    }
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const t of spiel.texte) {
    const p = t.t / t.max;
    const gr = Math.round(22 * t.gross * (p < 0.15 ? 0.6 + p * 2.7 : 1));
    ctx.font = '900 ' + gr + 'px Trebuchet MS, system-ui, sans-serif';
    ctx.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : 1;
    ctx.lineWidth = 4;
    ctx.strokeStyle = UMRISS;
    ctx.strokeText(t.text, t.x, t.y - p * 46);
    ctx.fillStyle = t.farbe;
    ctx.fillText(t.text, t.x, t.y - p * 46);
  }
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- Kontext für die Figuren

const figurenKontext = {
  zeigerNah(f) {
    if (!spiel.zeiger.maus) return false;
    const wx = spiel.kamera + spiel.zeiger.x,
      wy = spiel.zeiger.y;
    const fy = f.y + f.versatz - 30 * f.s;
    return Math.abs(wx - f.x) < 100 && Math.abs(wy - fy) < 100;
  },
  get darfWerfen() {
    return spiel.zustand === 'laeuft';
  },
  muffelWirft(f) {
    const sx = f.x - spiel.kamera,
      sy = f.y + f.versatz - 50 * f.s;
    const zx = zw(spiel.W * 0.2, spiel.W * 0.8, Math.random),
      zy = zw(H * 0.25, H * 0.7, Math.random);
    spiel.wuerfe.push({ art: 'muffel', x0: sx, y0: sy, x1: zx, y1: zy, t: 0, dauer: 0.45, i: 0 });
    sfx.muffelWurf();
  },
  puff,
};

// ---------------------------------------------------------------- Schießen und Nachladen

function kannSchiessen() {
  return spiel.zustand === 'laeuft' && spiel.runde;
}

function nachladen() {
  const r = spiel.runde;
  if (!kannSchiessen() || r.ladenT > 0 || r.munition === MUNITION) return;
  r.ladenT = NACHLADEZEIT;
  sfx.nachladen();
}

// sx, sy: logische Bildschirmkoordinaten
function schiessen(sx, sy) {
  const r = spiel.runde;
  if (!kannSchiessen()) return;
  if (r.ladenT > 0) return;
  if (r.munition <= 0) {
    sfx.leer();
    r.leerHinweis = 1;
    return;
  }
  r.munition--;
  r.schuesse++;
  sfx.wurf();
  const wx = spiel.kamera + sx,
    wy = sy;
  const linksHand = daten.einstellungen.nachladenLinks;
  spiel.wuerfe.push({
    art: 'ball',
    x0: linksHand ? spiel.W * 0.3 : spiel.W * 0.7,
    y0: H + 20,
    x1: sx,
    y1: sy,
    t: 0,
    dauer: 0.11,
    i: r.schuesse,
  });
  const ziel = trefferSuchen(wx, wy);
  if (ziel && ziel.figur) figurGetroffen(ziel.figur, wx, wy);
  else if (ziel && ziel.geheimnis) geheimnisAusloesen(ziel.geheimnis, wx, wy);
  else {
    if (r.kombo >= 3) schwebeText(wx, wy - 10, 'Kombo weg', '#cfd8ff', 0.7);
    r.kombo = 0;
    schneeSpritzer(wx, wy, 0.8);
    sfx.platsch();
  }
  if (r.munition === 0) r.leerHinweis = 1;
}

// Was liegt unter dem Weltpunkt? Vorderstes zuerst: Figuren, Geheimnisse oder verdeckende Requisiten.
function trefferSuchen(wx, wy) {
  const zugabe = spiel.touch ? 7 : 2;
  const kandidaten = [];
  for (const f of spiel.figuren) if (!f.getroffen && !f.weg) kandidaten.push({ y: f.sortY, figur: f });
  for (const g of spiel.szene.geheimnisse) {
    const z = spiel.geheim[g.id];
    if ((g.typ === 'geschenk' || g.typ === 'bonus') && z.gefunden) continue;
    kandidaten.push({ y: g.sortY, geheimnis: g });
  }
  for (const p of spiel.szene.requisiten) kandidaten.push({ y: p.sortY - 0.001, prop: p });
  kandidaten.sort((a, b) => b.y - a.y);
  for (const k of kandidaten) {
    if (k.figur && figurTrifft(k.figur, wx, wy, zugabe)) return k;
    if (k.geheimnis) {
      const g = k.geheimnis;
      if (Math.hypot(wx - g.x, wy - g.y) <= g.r + zugabe) return k;
    }
    if (k.prop && requisitDeckt(k.prop, wx, wy)) return k;
  }
  return null;
}

const komboFaktor = (k) => 1 + Math.min(Math.floor((Math.max(1, k) - 1) / 3), 4) * 0.5;

function punkteGutschreiben(r, p) {
  r.punkte = Math.max(0, r.punkte + p);
  if (r.modus !== 'training' && r.punkte > daten.statistik.bestePunkte && !r.demo)
    daten.statistik.bestePunkte = r.punkte;
}

function figurGetroffen(f, wx, wy) {
  const r = spiel.runde;
  const def = FIGUREN[f.typ];
  let p = def.punkte;
  let text;
  r.trefferGesamt++;
  if (p >= 0) {
    r.kombo++;
    r.treffer++;
    if (r.kombo > r.maxKombo) r.maxKombo = r.kombo;
    const faktor = komboFaktor(r.kombo);
    if (faktor > komboFaktor(r.kombo - 1)) {
      sfx.kombo(r.kombo);
      spiel.banner = {
        text: 'Kombo ×' + String(faktor).replace('.', ','),
        t: 0,
        dauer: 1.1,
        farbe: '#ffe066',
      };
    }
    p = Math.round(p * faktor);
    text = p ? '+' + p : '';
  } else {
    r.kombo = 0;
    r.minus = true;
    text = '−' + Math.abs(p);
  }
  punkteGutschreiben(r, p);
  r.zaehler[f.typ] = (r.zaehler[f.typ] || 0) + 1;
  if (istWichtel(f.typ)) r.wichtel++;
  // Zeit
  if (def.zeit && r.zeitlimit) {
    const plus = r.modus === 'endlos' ? 5 : def.zeit;
    r.rest += plus;
    text = '+' + plus + ' s';
  } else if (r.modus === 'endlos') {
    // Mit jeder Stufe bringt ein Treffer etwas weniger Zeit – irgendwann wird es eng.
    if (p > 0) r.rest += (ENDLOS_ZEIT[f.typ] || 0) * Math.max(0.35, 1 - (r.endlosStufe - 1) * 0.1);
    if (p < 0) r.rest = Math.max(0.5, r.rest - ENDLOS_STRAFE);
  }
  // Statistik (geräteweit)
  if (!r.demo) {
    const st = daten.statistik;
    st.treffer[f.typ] = (st.treffer[f.typ] || 0) + 1;
    if (istWichtel(f.typ)) st.wichtel++;
    if (r.kombo > st.maxKombo) st.maxKombo = r.kombo;
  }
  figurReagiert(f);
  // Effekte
  schneeSpritzer(wx, wy, f.s);
  if (f.typ === 'gold' || f.typ === 'zeit') goldGlitzer(wx, wy);
  if (f.typ === 'geschenk') konfetti(f.x, f.y - 14 * f.s);
  sfx.treffer(f.typ);
  if (daten.einstellungen.vibration && navigator.vibrate) navigator.vibrate(p < 0 ? [40, 40, 60] : 25);
  const farbe = p < 0 ? '#ff6b6b' : def.zeit ? '#7fdcff' : f.typ === 'gold' ? '#ffd54a' : '#ffffff';
  if (text) schwebeText(f.x, f.y + f.versatz - 80 * f.s, text, farbe, p >= 100 ? 1.4 : 1);
  if (r.kombo >= 3 && p > 0)
    schwebeText(f.x, f.y + f.versatz - 56 * f.s, 'Kombo ' + r.kombo, '#ffe066', 0.65);
  rundeNachTreffer(r);
}

function geheimnisAusloesen(g, wx, wy) {
  const r = spiel.runde;
  const z = spiel.geheim[g.id];
  const neu = !z.gefunden;
  const zaehle = () => {
    r.geheim[g.typ] = (r.geheim[g.typ] || 0) + 1;
    if (!r.demo) daten.statistik.geheimnisse[g.typ] = (daten.statistik.geheimnisse[g.typ] || 0) + 1;
  };
  const bonus = (p, text) => {
    punkteGutschreiben(r, p);
    schwebeText(g.x, g.y - 20, text || '+' + p, '#ffe066', 1.2);
  };
  switch (g.typ) {
    case 'glocke':
      if (z.sperre > 0) return;
      z.laeuten = 3;
      z.sperre = 2.5;
      sfx.glocke();
      partikel(g.x, g.y, 'note', 6, {
        farben: ['#ffffff', '#ffe066'],
        hoch: 90,
        g: -30,
        dauer: 1.8,
        rMin: 3,
        rMax: 5,
        vMax: 60,
      });
      if (neu) {
        z.gefunden = true;
        zaehle();
        bonus(50, 'Ding-Dong! +50');
        // Das Läuten lockt neugierige Wichtel an
        for (let i = 0; i < 2; i++)
          figurErscheinen(Math.random, r, r.stufeDef, { typ: 'wichtel', verhalten: 'gucken' });
      }
      break;
    case 'baum':
      if (neu) {
        z.gefunden = true;
        zaehle();
        sfx.zauber();
        goldGlitzer(g.x, g.y);
        bonus(50, 'Lichterglanz! +50');
        for (let i = 0; i < 2; i++)
          figurErscheinen(Math.random, r, r.stufeDef, { typ: 'geschenk', verhalten: 'fallschirm' });
      } else {
        sfx.geheimnis();
        goldGlitzer(g.x, g.y);
      }
      break;
    case 'geschenk':
      if (!neu) return;
      z.gefunden = true;
      zaehle();
      sfx.geheimnis();
      konfetti(g.x, g.y);
      if (r.zeitlimit) r.rest += 5;
      bonus(75, r.zeitlimit ? 'Geheimgeschenk! +75 · +5 s' : 'Geheimgeschenk! +75');
      break;
    case 'bonus':
      if (!neu) return;
      z.gefunden = true;
      zaehle();
      sfx.geheimnis();
      goldGlitzer(g.x, g.y);
      bonus(100, 'Versteckter Bonus! +100');
      break;
    case 'schornstein': {
      if (z.sperre > 0) return;
      const besetzt = spiel.figuren.some((f) => f.kamin === g.id && !f.weg);
      if (besetzt) return;
      z.sperre = 2.5;
      sfx.kamin();
      puff(g.x, g.y - 6, g.s);
      const typ = Math.random() < 0.12 ? 'gold' : Math.random() < 0.15 ? 'muffel' : 'wichtel';
      figurErscheinen(Math.random, r, r.stufeDef, { typ, verhalten: 'kamin', kamin: g });
      zaehle();
      schwebeText(g.x, g.y - 30, 'Hallo?', '#ffffff', 0.8);
      break;
    }
  }
  rundeNachTreffer(r);
}

// ---------------------------------------------------------------- Eingabe

function eingabeEinrichten() {
  const c = spiel.leinwand;
  c.addEventListener('contextmenu', (e) => e.preventDefault());
  c.addEventListener('pointerdown', (e) => {
    klangStart();
    const p = bildschirmZuLogisch(e.clientX, e.clientY);
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      spiel.touch = true;
      spiel.zeiger.maus = false;
      const rand = Math.max(64, spiel.W * 0.085);
      if (spiel.zustand === 'laeuft' || spiel.zustand === 'countdown') {
        if (p.x < rand || p.x > spiel.W - rand) {
          spiel.touchFinger.set(e.pointerId, p.x < rand ? -1 : 1);
          aktualisiereTouchScroll();
          return;
        }
      }
      spiel.zeiger.x = p.x;
      spiel.zeiger.y = p.y;
      spiel.zeiger.zeit = spiel.t;
      schiessen(p.x, p.y);
    } else {
      spiel.zeiger.maus = true;
      spiel.zeiger.x = p.x;
      spiel.zeiger.y = p.y;
      if (e.button === 2) nachladen();
      else if (e.button === 0) schiessen(p.x, p.y);
    }
    e.preventDefault();
  });
  c.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const p = bildschirmZuLogisch(e.clientX, e.clientY);
    spiel.zeiger.x = p.x;
    spiel.zeiger.y = p.y;
    spiel.zeiger.maus = true;
  });
  const ende = (e) => {
    if (spiel.touchFinger.delete(e.pointerId)) aktualisiereTouchScroll();
  };
  c.addEventListener('pointerup', ende);
  c.addEventListener('pointercancel', ende);
  c.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') spiel.zeiger.maus = false;
    ende(e);
  });
  c.addEventListener(
    'wheel',
    (e) => {
      if (spiel.zustand === 'laeuft' || spiel.zustand === 'countdown') {
        spiel.kamera = clamp(spiel.kamera + (e.deltaX || e.deltaY) * 0.8, 0, WELT_BREITE - spiel.W);
        e.preventDefault();
      }
    },
    { passive: false },
  );
  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') spiel.tasten.links = true;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') spiel.tasten.rechts = true;
    else if (k === ' ' || k === 'r' || k === 'R') {
      if (spiel.zustand === 'laeuft') {
        nachladen();
        e.preventDefault();
      }
    } else if (k === 'Escape' || k === 'p' || k === 'P') {
      if (spiel.zustand === 'laeuft' || spiel.zustand === 'countdown') pausieren();
      else if (spiel.zustand === 'pause' && k !== 'Escape') weiterspielen();
    }
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') spiel.tasten.links = false;
    if (k === 'ArrowRight' || k === 'd' || k === 'D') spiel.tasten.rechts = false;
  });
  window.addEventListener('blur', () => {
    spiel.tasten.links = spiel.tasten.rechts = false;
    if (spiel.zustand === 'laeuft' || spiel.zustand === 'countdown') pausieren();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (spiel.zustand === 'laeuft' || spiel.zustand === 'countdown')) pausieren();
    klangDaempfen(document.hidden);
  });
  window.addEventListener('resize', groesseAnpassen);
}

function aktualisiereTouchScroll() {
  let s = 0;
  for (const v of spiel.touchFinger.values()) s += v;
  spiel.touchScroll = Math.sign(s);
}

function kameraBewegen(dt) {
  const vorher = spiel.kamera;
  let v = 0;
  const imSpiel = spiel.zustand === 'laeuft' || spiel.zustand === 'countdown';
  if (imSpiel) {
    if (spiel.tasten.links) v -= 820;
    if (spiel.tasten.rechts) v += 820;
    v += spiel.touchScroll * 760;
    if (spiel.zeiger.maus) {
      const zone = Math.max(50, spiel.W * 0.07);
      const x = spiel.zeiger.x;
      if (x < zone && x > -20) v -= 900 * (1 - Math.max(0, x) / zone);
      else if (x > spiel.W - zone && x < spiel.W + 20) v += 900 * (1 - Math.max(0, spiel.W - x) / zone);
    }
  } else if (spiel.zustand === 'menue') {
    // langsames Schwenken im Hauptmenü
    v = Math.sin(spiel.t * 0.05) * 28;
  }
  spiel.kamera = clamp(spiel.kamera + v * dt, 0, WELT_BREITE - spiel.W);
  return spiel.kamera - vorher;
}

// ---------------------------------------------------------------- Spielschleife

function spielSchleife(ts) {
  const dt = Math.min(0.05, Math.max(0, (ts - (spiel.letzte || ts)) / 1000));
  spiel.letzte = ts;
  schritt(dt);
  zeichnen();
  requestAnimationFrame(spielSchleife);
}

function schritt(dt) {
  if (!spiel.szene) return;
  if (spiel.zustand === 'pause') return;
  spiel.t += dt;
  // Sind inzwischen Blender-Bilder geladen worden, die Requisiten neu vorzeichnen
  if (spiel.szene.spriteStand !== spriteStand()) szeneVorzeichnen(spiel.szene, spiel.rs);
  const kd = kameraBewegen(dt);
  flockenBewegen(dt, kd);
  for (const id in spiel.geheim) {
    const z = spiel.geheim[id];
    if (z.laeuten > 0) z.laeuten -= dt;
    if (z.sperre > 0) z.sperre -= dt;
  }
  if (spiel.zustand === 'menue') menueDemo(dt);
  else rundeSchritt(dt);
  for (const f of spiel.figuren) figurBewegen(f, dt, spiel.zustand === 'menue' ? null : figurenKontext);
  spiel.figuren = spiel.figuren.filter((f) => !f.weg);
  partikelBewegen(dt);
  for (const w of spiel.wuerfe) {
    w.t += dt;
    if (w.art === 'muffel' && w.t >= w.dauer && !w.fertig) {
      w.fertig = true;
      spiel.kleckse.push({
        x: w.x1,
        y: w.y1,
        t: 0,
        dauer: spiel.runde ? 3.2 + (spiel.runde.stufe === 'meister' ? 0.8 : 0) : 3,
        seed: Math.random() * 100,
      });
    }
  }
  spiel.wuerfe = spiel.wuerfe.filter((w) => w.t < w.dauer + 0.02);
  for (const k of spiel.kleckse) k.t += dt;
  spiel.kleckse = spiel.kleckse.filter((k) => k.t < k.dauer);
  if (spiel.banner) {
    spiel.banner.t += dt;
    if (spiel.banner.t > spiel.banner.dauer) spiel.banner = null;
  }
}

// Hauptmenü: ein paar freundliche Wichtel spazieren durch die Landschaft
function menueDemo(dt) {
  spiel.demoSpawnT -= dt;
  if (spiel.demoSpawnT <= 0 && aktiveFigurenZahl() < 6) {
    spiel.demoSpawnT = zw(1.2, 2.6, Math.random);
    figurErscheinen(Math.random, { demo: true, modus: 'training' }, SCHWIERIGKEITEN.leicht);
  }
}

// ---------------------------------------------------------------- Zeichnen

function zeichnen() {
  const ctx = spiel.ctx;
  if (!ctx || !spiel.szene) return;
  const sz = spiel.szene;
  const b = sz.bilder;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b0f22';
  ctx.fillRect(0, 0, spiel.pxB, spiel.pxH);
  ctx.setTransform(spiel.k, 0, 0, spiel.k, spiel.ox, spiel.oy);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, spiel.W, H);
  ctx.clip();
  const W = spiel.W,
    cam = spiel.kamera,
    rs = sz.rs;
  // Himmel
  ctx.drawImage(
    b.himmel.c,
    0,
    0,
    Math.min(b.himmel.c.width, W * rs),
    H * rs,
    0,
    0,
    Math.min(W, b.himmel.c.width / rs),
    H,
  );
  if (sz.polarlicht) zeichnePolarlicht(ctx, W, spiel.t);
  if (sz.nacht) zeichneSternschnuppe(ctx, W, spiel.t);
  // Parallax-Ebenen
  for (const art of ['fern', 'mitte']) {
    const sx = cam * PARALLAXE[art] * rs;
    const bild = b[art].c;
    const bw = Math.min(W * rs, bild.width - sx);
    ctx.drawImage(bild, sx, 0, bw, bild.height, 0, 0, bw / rs, bild.height / rs);
  }
  const boden = b.boden.c;
  const bw = Math.min(W * rs, boden.width - cam * rs);
  ctx.drawImage(boden, cam * rs, 0, bw, boden.height, 0, BODEN_Y, bw / rs, boden.height / rs);

  // Welt: Requisiten, Geheimnisse und Figuren nach Tiefe sortiert
  ctx.save();
  ctx.translate(-cam, 0);
  const liste = [];
  for (const p of sz.requisiten) {
    const x0 = p.x + p.links * p.s,
      x1 = x0 + p.breite * p.s;
    if (x1 < cam - 60 || x0 > cam + W + 60) continue;
    liste.push({ y: p.sortY - 0.001, p });
  }
  for (const g of sz.geheimnisse) if (g.x > cam - 120 && g.x < cam + W + 120) liste.push({ y: g.sortY, g });
  for (const f of spiel.figuren) liste.push({ y: f.sortY, f });
  liste.sort((a, b2) => a.y - b2.y);
  for (const e of liste) {
    if (e.p) {
      const p = e.p;
      ctx.drawImage(p.bild, p.x + p.links * p.s, p.y + p.oben * p.s, p.breite * p.s, p.hoehe * p.s);
      if (p.effekte.length) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale(p.s, p.s);
        for (const ef of p.effekte) zeichneEffekt(ctx, ef, spiel.t, 0, 0);
        ctx.restore();
      }
    } else if (e.g) zeichneGeheimnis(ctx, e.g, spiel.t, spiel.geheim[e.g.id]);
    else figurZeichnen(ctx, e.f);
  }
  partikelZeichnen(ctx);
  ctx.restore();

  flockenZeichnen(ctx);
  wuerfeZeichnen(ctx);
  kleckseZeichnen(ctx);
  if (spiel.zustand !== 'menue') hudZeichnen(ctx);
  ctx.restore();
}

function wuerfeZeichnen(ctx) {
  for (const w of spiel.wuerfe) {
    const p = clamp(w.t / w.dauer, 0, 1);
    const x = lerp(w.x0, w.x1, p);
    const bogen = Math.sin(p * Math.PI) * (w.art === 'ball' ? 40 : 60);
    const y = lerp(w.y0, w.y1, p) - bogen;
    const r = w.art === 'ball' ? lerp(16, 5, p) : lerp(6, 40, p);
    if (w.art === 'ball') geschoss(ctx, x, y, r, aktuelleSaison(), w.i);
    else klecksGeschoss(ctx, x, y, r, aktuelleSaison());
  }
}

// Was der Störenfried wirft: Schnee, Farbe, Erde, Wasser oder Laub
const KLECKS_FARBEN = {
  winter: ['#f5f9ff', 'rgba(180,200,235,0.5)'],
  ostern: ['#ff8fc0', 'rgba(255,224,102,0.75)'],
  fruehling: ['#7a5534', 'rgba(70,48,30,0.55)'],
  sommer: ['rgba(150,215,255,0.75)', 'rgba(235,250,255,0.6)'],
  herbst: ['#d9792b', 'rgba(170,70,30,0.6)'],
};
function klecksGeschoss(ctx, x, y, r, saison) {
  if (saison === 'winter') return geschoss(ctx, x, y, r, 'winter');
  kreis(ctx, x, y, r);
  ctx.fillStyle = KLECKS_FARBEN[saison][0];
  ctx.fill();
  strich(ctx, 1.4);
}

// Klecks des Störenfrieds (Schnee, Farbe, Erde, Wasser, Laub) auf der "Scheibe"
function kleckseZeichnen(ctx) {
  for (const k of spiel.kleckse) {
    const a = k.t > k.dauer - 0.8 ? (k.dauer - k.t) / 0.8 : 1;
    const rutsch = k.t * 10;
    const farben = KLECKS_FARBEN[aktuelleSaison()];
    ctx.globalAlpha = a * 0.96;
    ctx.fillStyle = farben[0];
    const r0 = 70;
    for (let i = 0; i < 9; i++) {
      const w = (i / 9) * Math.PI * 2 + k.seed;
      const d = r0 * (0.45 + hash(k.seed + i) * 0.35);
      kreis(
        ctx,
        k.x + Math.cos(w) * d,
        k.y + rutsch * 0.3 + Math.sin(w) * d * 0.8,
        r0 * (0.32 + hash(k.seed * 2 + i) * 0.2),
      );
      ctx.fill();
    }
    kreis(ctx, k.x, k.y + rutsch * 0.3, r0 * 0.62);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      const x = k.x - r0 * 0.5 + i * r0 * 0.33;
      rr(ctx, x - 7, k.y, 14, r0 * 0.6 + rutsch * (0.6 + hash(k.seed + i * 3)), 7);
      ctx.fill();
    }
    ctx.fillStyle = farben[1];
    kreis(ctx, k.x + 12, k.y + rutsch * 0.3 + 10, r0 * 0.35);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Text mit dunkler Kontur
function konturText(ctx, text, x, y, groesse, farbe = '#ffffff', ausrichtung = 'left', breite = 5) {
  ctx.font = '900 ' + groesse + 'px Trebuchet MS, system-ui, sans-serif';
  ctx.textAlign = ausrichtung;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = breite;
  ctx.strokeStyle = UMRISS;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = farbe;
  ctx.fillText(text, x, y);
}

function zeitFormat(s) {
  if (!isFinite(s)) return '∞';
  s = Math.max(0, Math.ceil(s));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

function hudZeichnen(ctx) {
  const r = spiel.runde;
  if (!r) return;
  const W = spiel.W;
  // Punkte
  konturText(ctx, zahl(r.punkte), 22, 34, 34, '#ffffff');
  konturText(ctx, 'Punkte', 24, 62, 14, '#dfe8ff', 'left', 4);
  if (r.kombo >= 2)
    konturText(
      ctx,
      'Kombo ' + r.kombo + '  ×' + String(komboFaktor(r.kombo)).replace('.', ','),
      22,
      86,
      17,
      '#ffe066',
      'left',
      4,
    );
  // Zeit
  const knapp = r.zeitlimit && r.rest < 10;
  rr(ctx, W / 2 - 62, 10, 124, 44, 22);
  ctx.fillStyle = 'rgba(20,24,60,0.55)';
  ctx.fill();
  strich(ctx, 2);
  const blink = knapp && spiel.t % 1 < 0.5;
  konturText(
    ctx,
    r.zeitlimit ? zeitFormat(r.rest) : '∞',
    W / 2,
    33,
    28,
    blink ? '#ff8a80' : '#ffffff',
    'center',
    4,
  );
  if (r.modus === 'endlos') konturText(ctx, 'Stufe ' + r.endlosStufe, W / 2, 68, 15, '#bfe3ff', 'center', 4);
  if (r.modus === 'duell') konturText(ctx, r.duellName, W / 2, 68, 16, '#ffe0b2', 'center', 4);
  if (r.modus === 'training')
    konturText(ctx, 'Training · ' + r.treffer + ' Treffer', W / 2, 68, 15, '#c8e6c9', 'center', 4);
  // Missionsziele
  if (r.mission) {
    let y = r.kombo >= 2 ? 114 : 92;
    for (const z of r.mission.ziele) {
      const st = zielStand(z, r);
      const farbe = st.verletzt ? '#ff8a80' : st.erfuellt ? '#a5ff9e' : '#ffffff';
      konturText(
        ctx,
        (st.verletzt ? '✗ ' : st.erfuellt ? '✓ ' : '• ') +
          zielText(z, aktuelleSaison()) +
          (st.text ? ' (' + st.text + ')' : ''),
        22,
        y,
        14,
        farbe,
        'left',
        4,
      );
      y += 22;
    }
  }
  // Munition
  const ballR = 11;
  const n = MUNITION;
  const gesamt = n * (ballR * 2 + 4);
  const unten = H - 26;
  let x0 = spiel.touch ? W / 2 - gesamt / 2 : W - gesamt - 18;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * (ballR * 2 + 4) + ballR;
    geschoss(ctx, x, unten, ballR, aktuelleSaison(), i, i >= r.munition);
  }
  if (r.ladenT > 0) {
    const p = 1 - r.ladenT / NACHLADEZEIT;
    rr(ctx, x0, unten - 24, gesamt * p, 5, 2.5);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }
  if (r.munition === 0 && r.ladenT <= 0 && spiel.zustand === 'laeuft') {
    const hinweis = spiel.touch ? 'Nachladen-Knopf tippen!' : 'Nachladen: rechte Maustaste oder Leertaste';
    const wackel = r.leerHinweis > 0 ? Math.sin(spiel.t * 40) * 6 * r.leerHinweis : 0;
    if (spiel.t % 0.8 < 0.55 || r.leerHinweis > 0)
      konturText(ctx, '❄ ' + hinweis, W / 2 + wackel, H - 70, 20, '#ffe066', 'center', 5);
  }
  // Touch-Scrollzonen
  if (spiel.touch && (spiel.zustand === 'laeuft' || spiel.zustand === 'countdown')) {
    const rand = Math.max(64, W * 0.085);
    for (const s of [-1, 1]) {
      const aktiv = spiel.touchScroll === s;
      const x = s < 0 ? 0 : W - rand;
      const kannNoch = s < 0 ? spiel.kamera > 1 : spiel.kamera < WELT_BREITE - W - 1;
      if (!kannNoch) continue;
      ctx.fillStyle = hgrad(
        ctx,
        x,
        x + rand,
        s < 0
          ? [
              [0, aktiv ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.18)'],
              [1, 'rgba(255,255,255,0)'],
            ]
          : [
              [0, 'rgba(255,255,255,0)'],
              [1, aktiv ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.18)'],
            ],
      );
      ctx.fillRect(x, 90, rand, H - 180);
      konturText(
        ctx,
        s < 0 ? '‹' : '›',
        s < 0 ? 22 : W - 22,
        H / 2,
        44,
        'rgba(255,255,255,0.85)',
        'center',
        4,
      );
    }
  } else if (!spiel.touch && spiel.zustand !== 'ende') {
    // Hinweispfeile am Rand, solange die Landschaft weitergeht
    if (spiel.kamera > 1) konturText(ctx, '‹', 14, H / 2, 34, 'rgba(255,255,255,0.45)', 'center', 3);
    if (spiel.kamera < WELT_BREITE - W - 1)
      konturText(ctx, '›', W - 14, H / 2, 34, 'rgba(255,255,255,0.45)', 'center', 3);
  }
  // Banner (Kombo, Zeit vorbei …)
  if (spiel.banner) {
    const bn = spiel.banner;
    const p = bn.t / bn.dauer;
    const s = p < 0.15 ? 0.6 + p * 2.7 : 1;
    ctx.globalAlpha = p > 0.75 ? (1 - p) / 0.25 : 1;
    konturText(
      ctx,
      bn.text,
      W / 2,
      bn.y || 130,
      Math.round((bn.gross || 34) * s),
      bn.farbe || '#ffffff',
      'center',
      7,
    );
    ctx.globalAlpha = 1;
  }
  // Countdown
  if (spiel.zustand === 'countdown') {
    const c = Math.ceil(spiel.countdown);
    const p = 1 - (spiel.countdown % 1 || 1);
    const s = 1.6 - p * 0.6;
    konturText(
      ctx,
      c > 0 ? String(c) : 'Los!',
      W / 2,
      H / 2 - 20,
      Math.round(90 * s),
      '#ffffff',
      'center',
      9,
    );
    if (r.mission) konturText(ctx, r.mission.name, W / 2, H / 2 + 50, 26, '#ffe066', 'center', 6);
    else if (r.modus === 'duell')
      konturText(ctx, r.duellName + ' ist dran', W / 2, H / 2 + 50, 26, '#ffe0b2', 'center', 6);
  }
  // Fadenkreuz
  if (spiel.zeiger.maus && spiel.zustand !== 'ende') fadenkreuz(ctx, spiel.zeiger.x, spiel.zeiger.y, r);
  else if (spiel.touch && spiel.t - spiel.zeiger.zeit < 0.25) {
    ctx.globalAlpha = 1 - (spiel.t - spiel.zeiger.zeit) / 0.25;
    fadenkreuz(ctx, spiel.zeiger.x, spiel.zeiger.y, r);
    ctx.globalAlpha = 1;
  }
}

function fadenkreuz(ctx, x, y, r) {
  const leer = r && r.munition === 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spiel.t * 0.6);
  ctx.strokeStyle = 'rgba(20,20,40,0.7)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = leer ? '#9aa6c8' : '#ff3b3b';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(24, 0);
    ctx.strokeStyle = 'rgba(20,20,40,0.7)';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
  // kleine Schneeflocke in der Mitte
  kreis(ctx, x, y, 2.4);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
}
