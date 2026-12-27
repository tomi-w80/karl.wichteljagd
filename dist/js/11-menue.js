'use strict';
/* Menüs und Bildschirme: Hauptmenü, Spielvorbereitung, Spielmodi, Missionen, Bestenliste, Erfolge,
 * Einstellungen, Spielanleitung, Impressum, Pause und Ergebnis.
 * Alle Knöpfe tragen data-aktion (und optional data-wert); ein einziger Klick-Handler verteilt sie. */

// Impressum: hier die Angaben des Betreibers eintragen (Pflicht bei öffentlichem Betrieb in Deutschland).
const IMPRESSUM = {
  name: '',
  anschrift: [],
  kontakt: '',
};

let vorbereitung = { modus: 'klassisch', szene: 'dorf', stufe: 'normal', namen: ['', ''], saison: 'winter' };
let anleitungSaison = null;
let missionenSaison = null;

// Reiter zur Auswahl der Jahreszeit
function saisonReiter(aktion, gewaehlt) {
  return (
    '<div class="segmente saisons">' +
    SAISON_REIHENFOLGE.map((s) =>
      knopf(SAISONS[s].symbol + ' ' + SAISONS[s].name, aktion, {
        wert: s,
        klasse: 'segment' + (s === gewaehlt ? ' gewaehlt' : ''),
      }),
    ).join('') +
    '</div>'
  );
}
let letzterBildschirm = 'hauptmenue';

const ui = () => document.getElementById('ui');

function knopf(text, aktion, o = {}) {
  return (
    '<button class="knopf ' +
    (o.klasse || '') +
    '" data-aktion="' +
    aktion +
    '"' +
    (o.wert !== undefined ? ' data-wert="' + esc(o.wert) + '"' : '') +
    (o.aus ? ' disabled' : '') +
    '>' +
    text +
    '</button>'
  );
}

function bildschirm(inhalt, klasse = '') {
  const el = ui();
  el.className = 'ui sichtbar ' + klasse;
  el.innerHTML = '<div class="tafel">' + inhalt + '</div>';
  el.scrollTop = 0;
  const t = el.querySelector('.tafel');
  if (t) t.scrollTop = 0;
}

// Sind Blender-Bilder fertig geladen, Bildschirme mit Figuren- oder Vorschaubildern neu zeichnen
function menueBilderNeu() {
  const el = ui();
  if (!el || spiel.zustand !== 'menue') return;
  if (el.querySelector('table.figuren')) zeigeAnleitung();
  else if (el.querySelector('button.ort')) zeichneVorbereitung();
}

function uiVerbergen() {
  const el = ui();
  el.className = 'ui';
  el.innerHTML = '';
}

const kopf = (titel, zurueck = 'hauptmenue') =>
  '<div class="kopf">' +
  knopf('‹ Zurück', 'zeige', { wert: zurueck, klasse: 'klein zurueck' }) +
  '<h2>' +
  titel +
  '</h2></div>';

// Während der Runde: Pause- und Nachladeknopf zeigen, Mauszeiger verstecken
function oberflaecheImSpiel(an) {
  document.body.classList.toggle('im-spiel', !!an);
  document.body.classList.toggle('touch', !!spiel.touch);
  document.body.classList.toggle('links', !!daten.einstellungen.nachladenLinks);
}

// ---------------------------------------------------------------- Hauptmenü

function zeigeHauptmenue() {
  letzterBildschirm = 'hauptmenue';
  musikStart('menue');
  bildschirm(
    '<h1 class="titel"><span>Wichtel</span><span>jagd</span></h1>' +
      '<p class="untertitel">Die große Schneeballjagd – zu Weihnachten und das ganze Jahr</p>' +
      '<nav class="menue">' +
      knopf('❄ Spielen', 'vorbereiten', { wert: 'klassisch', klasse: 'gross haupt' }) +
      knopf('🎄 Spielmodi', 'zeige', { wert: 'modi' }) +
      knopf('🏅 Bestenliste', 'zeige', { wert: 'bestenliste' }) +
      knopf('🏆 Erfolge', 'zeige', { wert: 'erfolge' }) +
      knopf('⚙️ Einstellungen', 'zeige', { wert: 'einstellungen' }) +
      knopf('📖 Spielanleitung', 'zeige', { wert: 'anleitung' }) +
      knopf('ℹ️ Impressum', 'zeige', { wert: 'impressum' }) +
      '</nav>' +
      '<div class="fuss">' +
      (kannInstallieren() ? knopf('📲 Als App installieren', 'installieren', { klasse: 'klein' }) : '') +
      '<span>Version ' +
      SPIEL_VERSION +
      '</span></div>',
    'hauptmenue',
  );
}

// ---------------------------------------------------------------- Spielvorbereitung

function zeigeVorbereitung(modus) {
  vorbereitung.modus = modus;
  vorbereitung.szene = daten.letzteWahl.szene || 'dorf';
  vorbereitung.saison = String(vorbereitung.szene).startsWith('zufall-')
    ? vorbereitung.szene.split('-')[1]
    : vorbereitung.szene === 'zufall'
      ? saisonHeute()
      : saisonVon(vorbereitung.szene);
  vorbereitung.stufe = daten.letzteWahl.stufe || 'normal';
  if (modus === 'missionen') return zeigeMissionen();
  zeichneVorbereitung();
}

function zeichneVorbereitung() {
  const m = MODI[vorbereitung.modus];
  const zufallWert = 'zufall-' + vorbereitung.saison;
  const karten = schauplaetzeDer(vorbereitung.saison)
    .map(
      (s) =>
        '<button class="ort' +
        (vorbereitung.szene === s.id ? ' gewaehlt' : '') +
        '" data-aktion="waehleSzene" data-wert="' +
        s.id +
        '"><img alt="" src="' +
        szenenVorschau(s.id) +
        '"><span>' +
        esc(s.name) +
        '</span></button>',
    )
    .join('');
  const zufallKarte =
    '<button class="ort zufall' +
    (vorbereitung.szene === zufallWert ? ' gewaehlt' : '') +
    '" data-aktion="waehleSzene" data-wert="' +
    zufallWert +
    '"><div class="zufallsbild">🎲</div><span>Zufällig (' +
    esc(SAISONS[vorbereitung.saison].name) +
    ')</span></button>';
  const stufen = STUFEN.map((s) =>
    knopf(SCHWIERIGKEITEN[s].name, 'waehleStufe', {
      wert: s,
      klasse: 'segment' + (vorbereitung.stufe === s ? ' gewaehlt' : ''),
    }),
  ).join('');
  const namen =
    vorbereitung.modus === 'duell'
      ? '<h3>Spieler</h3><div class="namen">' +
        [0, 1]
          .map(
            (i) =>
              '<label>Spieler ' +
              (i + 1) +
              '<input maxlength="16" data-name="' +
              i +
              '" value="' +
              esc(vorbereitung.namen[i] || (i === 0 ? daten.name : '')) +
              '" placeholder="Spieler ' +
              (i + 1) +
              '"></label>',
          )
          .join('') +
        '</div>'
      : '';
  bildschirm(
    kopf(m.symbol + ' ' + m.name, vorbereitung.modus === 'klassisch' ? 'hauptmenue' : 'modi') +
      '<p class="hinweis">' +
      esc(m.text) +
      '</p>' +
      '<h3>Jahreszeit und Schauplatz</h3>' +
      saisonReiter('waehleSaison', vorbereitung.saison) +
      '<div class="orte">' +
      karten +
      zufallKarte +
      '</div>' +
      '<h3>Schwierigkeit</h3><div class="segmente">' +
      stufen +
      '</div>' +
      namen +
      '<div class="aktionen">' +
      knopf('Los geht’s!', 'starten', { klasse: 'gross haupt' }) +
      '</div>',
  );
}

function namenAusFormular() {
  const felder = ui().querySelectorAll('input[data-name]');
  felder.forEach((f) => (vorbereitung.namen[+f.dataset.name] = f.value));
}

function starten() {
  klangStart();
  if (vorbereitung.modus === 'duell') {
    namenAusFormular();
    starteDuell(vorbereitung.namen, vorbereitung.szene, vorbereitung.stufe);
  } else neueRunde({ modus: vorbereitung.modus, szene: vorbereitung.szene, stufe: vorbereitung.stufe });
  uiVerbergen();
  vollbildBeimSpielen();
}

// ---------------------------------------------------------------- Spielmodi und Missionen

function zeigeModi() {
  bildschirm(
    kopf('Spielmodi') +
      '<div class="karten">' +
      MODI_REIHENFOLGE.map(
        (id) =>
          '<button class="karte" data-aktion="vorbereiten" data-wert="' +
          id +
          '"><span class="symbol">' +
          MODI[id].symbol +
          '</span><b>' +
          esc(MODI[id].name) +
          '</b><small>' +
          esc(MODI[id].text) +
          '</small></button>',
      ).join('') +
      '</div>',
  );
}

function sterneHtml(n) {
  return '<span class="sterne">' + [1, 2, 3].map((i) => (i <= n ? '★' : '☆')).join('') + '</span>';
}

function zeigeMissionen() {
  const saison = missionenSaison || aktuelleSaison();
  const liste = MISSIONEN.map((m, i) => [m, i]).filter(([m]) => missionSaison(m) === saison);
  const fertig = liste.filter(([m]) => daten.missionen[m.id]).length;
  let nr = 0;
  bildschirm(
    kopf('📜 Missionen', 'modi') +
      saisonReiter('missionenSaison', saison) +
      '<h3>' +
      esc(SAISONS[saison].missionen) +
      '</h3><p class="hinweis">' +
      fertig +
      ' von ' +
      liste.length +
      ' Missionen erfüllt. Erfülle eine Mission, um die nächste freizuschalten. Je schneller, desto mehr Sterne.</p>' +
      '<div class="missionen">' +
      liste
        .map(([m, i]) => {
          nr++;
          const offen = missionFreigeschaltet(i);
          const sterne = daten.missionen[m.id] || 0;
          return (
            '<button class="mission' +
            (offen ? '' : ' gesperrt') +
            (sterne ? ' erledigt' : '') +
            '" data-aktion="mission" data-wert="' +
            m.id +
            '"' +
            (offen ? '' : ' disabled') +
            '><span class="nr">' +
            (offen ? nr : '🔒') +
            '</span><div><b>' +
            esc(m.name) +
            '</b><small>' +
            esc(schauplatz(m.szene).name) +
            ' · ' +
            SCHWIERIGKEITEN[m.stufe].name +
            ' · ' +
            m.dauer +
            ' s</small><ul>' +
            m.ziele.map((z) => '<li>' + esc(zielText(z, saison)) + '</li>').join('') +
            '</ul></div>' +
            sterneHtml(sterne) +
            '</button>'
          );
        })
        .join('') +
      '</div>',
  );
}

// ---------------------------------------------------------------- Bestenliste

let bestenlistenWahl = { modus: 'klassisch', stufe: 'normal' };

function zeigeBestenliste() {
  const { modus, stufe } = bestenlistenWahl;
  const liste = bestenliste(modus, stufe);
  bildschirm(
    kopf('🏅 Bestenliste') +
      '<div class="segmente">' +
      ['klassisch', 'endlos']
        .map((m) =>
          knopf(MODI[m].name, 'listeModus', {
            wert: m,
            klasse: 'segment' + (m === modus ? ' gewaehlt' : ''),
          }),
        )
        .join('') +
      '</div><div class="segmente">' +
      STUFEN.map((s) =>
        knopf(SCHWIERIGKEITEN[s].name.replace(' der Wichteljagd', ''), 'listeStufe', {
          wert: s,
          klasse: 'segment' + (s === stufe ? ' gewaehlt' : ''),
        }),
      ).join('') +
      '</div>' +
      (liste.length
        ? '<table class="liste"><thead><tr><th>#</th><th>Name</th><th>Punkte</th><th>Schauplatz</th><th>Datum</th></tr></thead><tbody>' +
          liste
            .map(
              (e, i) =>
                '<tr><td>' +
                (i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1) +
                '</td><td>' +
                esc(e.name) +
                '</td><td class="zahl">' +
                zahl(e.punkte) +
                '</td><td>' +
                esc(schauplatz(e.szene).kurz) +
                '</td><td>' +
                esc(e.datum.split('-').reverse().join('.')) +
                '</td></tr>',
            )
            .join('') +
          '</tbody></table>'
        : '<p class="leer">Noch keine Einträge. Spiel eine Runde und trag dich ein!</p>') +
      '<p class="hinweis klein">Die Bestenliste wird auf diesem Gerät gespeichert.</p>',
  );
}

// ---------------------------------------------------------------- Erfolge

function zeigeErfolge() {
  const erreicht = ERFOLGE.filter((e) => daten.erfolge[e.id]).length;
  bildschirm(
    kopf('🏆 Erfolge') +
      '<p class="hinweis">' +
      erreicht +
      ' von ' +
      ERFOLGE.length +
      ' Erfolgen freigeschaltet.</p><div class="erfolge">' +
      ERFOLGE.map((e) => {
        const da = daten.erfolge[e.id];
        const wert = Math.min(erfolgWert(e), e.ziel);
        return (
          '<div class="erfolg' +
          (da ? ' da' : '') +
          '"><span class="pokal">' +
          (da ? '🏆' : '🔒') +
          '</span><div><b>' +
          esc(e.name) +
          '</b><small>' +
          esc(e.text) +
          '</small>' +
          (da
            ? '<small class="datum">Erreicht am ' + esc(da.split('-').reverse().join('.')) + '</small>'
            : e.ziel > 1
              ? '<div class="balken"><i style="width:' +
                Math.round((wert / e.ziel) * 100) +
                '%"></i></div><small>' +
                zahl(wert) +
                ' / ' +
                zahl(e.ziel) +
                '</small>'
              : '') +
          '</div></div>'
        );
      }).join('') +
      '</div>' +
      '<p class="hinweis klein">Statistik: ' +
      zahl(daten.statistik.runden) +
      ' Runden · ' +
      zahl(daten.statistik.wichtel) +
      ' Wichtel getroffen · beste Runde ' +
      zahl(daten.statistik.bestePunkte) +
      ' Punkte</p>',
  );
}

// ---------------------------------------------------------------- Einstellungen

function zeigeEinstellungen() {
  const e = daten.einstellungen;
  const regler = (feld, text) =>
    '<label class="zeile"><span>' +
    text +
    '</span><input type="range" min="0" max="1" step="0.05" value="' +
    e[feld] +
    '" data-einstellung="' +
    feld +
    '"></label>';
  const schalter = (feld, text) =>
    '<label class="zeile"><span>' +
    text +
    '</span><input type="checkbox" ' +
    (e[feld] ? 'checked' : '') +
    ' data-einstellung="' +
    feld +
    '"></label>';
  bildschirm(
    kopf('⚙️ Einstellungen') +
      '<div class="einstellungen">' +
      regler('musik', '🎵 Musik') +
      regler('effekte', '🔊 Geräusche') +
      schalter('umgebung', '🌲 Umgebungsgeräusche') +
      '<label class="zeile"><span>❄ Schneefall</span><select data-einstellung="schnee">' +
      ['wenig', 'normal', 'viel']
        .map(
          (s) =>
            '<option value="' +
            s +
            '"' +
            (e.schnee === s ? ' selected' : '') +
            '>' +
            s[0].toUpperCase() +
            s.slice(1) +
            '</option>',
        )
        .join('') +
      '</select></label>' +
      schalter('figuren3d', '🧝 3D-Grafik für Figuren und Requisiten') +
      schalter('vibration', '📳 Vibration bei Treffern (Handy)') +
      schalter('nachladenLinks', '✋ Nachladeknopf links (Touch)') +
      '<label class="zeile"><span>👤 Name für die Bestenliste</span><input maxlength="16" data-einstellung="name" value="' +
      esc(daten.name) +
      '" placeholder="Wichteljäger"></label>' +
      '</div>' +
      '<div class="aktionen">' +
      knopf('⛶ Vollbild', 'vollbild', { klasse: 'klein' }) +
      (kannInstallieren() ? knopf('📲 Als App installieren', 'installieren', { klasse: 'klein' }) : '') +
      '</div>' +
      '<h3>Spielstand</h3><p class="hinweis klein">Bestenliste, Erfolge und Missionen liegen nur auf diesem Gerät. Zum Umziehen herunterladen und auf dem anderen Gerät importieren.</p>' +
      '<div class="aktionen">' +
      knopf('⬇ Herunterladen', 'export', { klasse: 'klein' }) +
      knopf('⬆ Importieren', 'import', { klasse: 'klein' }) +
      knopf('🗑 Zurücksetzen', 'zuruecksetzen', { klasse: 'klein gefahr' }) +
      '</div><input type="file" id="importDatei" accept="application/json,.json" hidden>',
  );
}

function einstellungAendern(el) {
  const feld = el.dataset.einstellung;
  if (feld === 'name') {
    daten.name = el.value.trim().slice(0, 16);
  } else if (el.type === 'checkbox') daten.einstellungen[feld] = el.checked;
  else if (el.type === 'range') daten.einstellungen[feld] = parseFloat(el.value);
  else daten.einstellungen[feld] = el.value;
  speichere();
  klangLautstaerke();
  if (feld === 'umgebung' && daten.einstellungen.umgebung && spiel.szene) umgebungStart(spiel.szene.umgebung);
  if (feld === 'schnee') flockenAnlegen();
  if (feld === 'figuren3d' && spiel.szene) szeneVorzeichnen(spiel.szene, spiel.rs);
  if (feld === 'effekte') sfx.klick();
}

// ---------------------------------------------------------------- Anleitung und Impressum

function zeigeAnleitung() {
  const saison = anleitungSaison || (spiel.szene && spiel.szene.saison) || 'winter';
  const zeilen = FIGUREN_REIHENFOLGE.map((typ) => {
    const f = figurInfo(typ, saison);
    const punkte = f.zeit
      ? '+' + f.zeit + ' s'
      : (f.punkte > 0 ? '+' : f.punkte < 0 ? '−' : '') + Math.abs(f.punkte);
    return (
      '<tr><td><img alt="" src="' +
      figurenBild(typ, 40, saison) +
      '"></td><td><b>' +
      esc(f.name) +
      '</b><small>' +
      esc(f.text) +
      '</small></td><td class="zahl ' +
      (f.punkte < 0 ? 'minus' : 'plus') +
      '">' +
      punkte +
      '</td></tr>'
    );
  }).join('');
  bildschirm(
    kopf('📖 Spielanleitung') +
      '<div class="text">' +
      '<p>Triff in <b>90 Sekunden</b> so viele Wichtel wie möglich mit deinen Schneebällen. Aber Vorsicht: Rentiere und der Weihnachtsmann kosten Punkte!</p>' +
      '<p>Zu <b>Ostern, im Frühling, Sommer und Herbst</b> gibt es eigene Schauplätze und Figuren, und du wirfst mit Farbbällen, Blütenbällen, Wasserbomben oder Laubbällen. Die Rollen und Punkte bleiben gleich: Der Osterhase zählt wie ein Wichtel, das Lamm kostet Punkte wie ein Rentier.</p>' +
      '<h3>Steuerung</h3><div class="zwei"><div><b>🖱 Computer</b><ul><li>Linke Maustaste: Schneeball werfen</li><li>Rechte Maustaste, Leertaste oder R: nachladen</li><li>Maus an den Bildrand, Pfeiltasten, A/D oder Mausrad: Landschaft verschieben</li><li>P oder Esc: Pause</li></ul></div>' +
      '<div><b>📱 Handy und Tablet</b><ul><li>Tippen: Schneeball werfen</li><li>Schneeball-Knopf: nachladen</li><li>Finger an den linken oder rechten Rand halten: Landschaft verschieben</li><li>Am besten im Querformat spielen</li></ul></div></div>' +
      '<h3>Figuren und Punkte</h3>' +
      saisonReiter('anleitungSaison', saison) +
      '<table class="figuren">' +
      zeilen +
      '</table>' +
      '<h3>Tipps</h3><ul>' +
      '<li><b>Nachladen:</b> Du hast ' +
      MUNITION +
      ' Schneebälle. Danach musst du nachladen.</li>' +
      '<li><b>Kombo:</b> Mehrere Treffer hintereinander erhöhen deine Punkte: ab 4 Treffern ×1,5, ab 7 ×2 und so weiter bis ×3. Ein Fehlwurf oder eine Minusfigur beendet die Kombo.</li>' +
      '<li><b>Verstecke:</b> Wichtel verstecken sich hinter Häusern, Bäumen und Buden. Wer hinter etwas steckt, kann nicht getroffen werden.</li>' +
      '<li><b>Weihnachtsmuffel:</b> Wenn du ihn nicht schnell triffst, wirft er dir Schnee auf die Sicht.</li>' +
      '<li><b>Geheimnisse:</b> In jeder Landschaft gibt es Überraschungen: Glocken läuten, Weihnachtsbäume zum Leuchten bringen, geheime Geschenke, Wichtel aus Schornsteinen locken und versteckte Boni. Halte Ausschau nach einem kurzen Glitzern!</li>' +
      '</ul>' +
      '<h3>Spielmodi</h3><ul>' +
      MODI_REIHENFOLGE.map(
        (id) => '<li><b>' + esc(MODI[id].name) + ':</b> ' + esc(MODI[id].text) + '</li>',
      ).join('') +
      '</ul><h3>Schwierigkeitsgrade</h3><p>Leicht, Normal, Schwer und Meister der Wichteljagd: Je höher die Stufe, desto schneller sind die Figuren, desto kürzer zeigen sie sich und desto öfter verstecken sie sich.</p>' +
      '</div>',
  );
}

function zeigeImpressum() {
  const angaben = IMPRESSUM.name
    ? '<p><b>' +
      esc(IMPRESSUM.name) +
      '</b><br>' +
      IMPRESSUM.anschrift.map(esc).join('<br>') +
      '</p>' +
      (IMPRESSUM.kontakt ? '<p>Kontakt: ' + esc(IMPRESSUM.kontakt) + '</p>' : '')
    : '<p class="hinweis">Die Angaben zum Betreiber werden in <code>dist/js/11-menue.js</code> (IMPRESSUM) eingetragen.</p>';
  bildschirm(
    kopf('ℹ️ Impressum') +
      '<div class="text"><h3>Angaben gemäß § 5 DDG</h3>' +
      angaben +
      '<h3>Datenschutz</h3><p>Wichteljagd speichert Einstellungen, Bestenliste, Erfolge und Missionsfortschritt ausschließlich lokal im Browser dieses Geräts. Spieldaten werden nicht an einen Server übertragen, es werden keine Cookies gesetzt und keine Analyse- oder Werbedienste verwendet.</p>' +
      '<h3>Über das Spiel</h3><p>Wichteljagd ist ein eigenständiges, familienfreundliches Geschicklichkeitsspiel. Alle Figuren, Grafiken, Animationen, Musikstücke und Geräusche wurden eigens für dieses Spiel erstellt und werden direkt im Browser erzeugt.</p>' +
      '<p>Lizenz: GNU General Public License, Version 3 · Version ' +
      SPIEL_VERSION +
      '</p></div>',
  );
}

// ---------------------------------------------------------------- Pause

function zeigePause() {
  const r = spiel.runde;
  const training = r && r.modus === 'training';
  bildschirm(
    '<h2 class="mitte">Pause</h2>' +
      (r && r.mission
        ? '<div class="missionsziele"><b>' +
          esc(r.mission.name) +
          '</b><ul>' +
          r.mission.ziele.map((z) => '<li>' + esc(zielText(z, aktuelleSaison())) + '</li>').join('') +
          '</ul></div>'
        : '') +
      '<nav class="menue">' +
      knopf('▶ Weiterspielen', 'weiter', { klasse: 'gross haupt' }) +
      (training ? knopf('🏁 Training beenden', 'trainingEnde') : '') +
      (r && r.modus !== 'duell' ? knopf('↻ Neu starten', 'neustart') : '') +
      knopf('⛶ Vollbild', 'vollbild') +
      knopf('🏠 Zum Hauptmenü', 'menue') +
      '</nav>',
    'pause',
  );
}

// ---------------------------------------------------------------- Ergebnis

function zeigeErgebnis() {
  const r = spiel.runde;
  if (!r) return;
  const quote = r.schuesse ? Math.round((r.trefferGesamt / r.schuesse) * 100) : 0;
  const werte =
    '<div class="werte">' +
    '<div><b>' +
    zahl(r.punkte) +
    '</b><small>Punkte</small></div>' +
    '<div><b>' +
    r.wichtel +
    '</b><small>Wichtel</small></div>' +
    '<div><b>' +
    quote +
    ' %</b><small>Trefferquote</small></div>' +
    '<div><b>' +
    r.maxKombo +
    '</b><small>beste Kombo</small></div>' +
    (r.modus === 'endlos'
      ? '<div><b>' + zeitFormat(r.laufzeit) + '</b><small>durchgehalten</small></div>'
      : '') +
    '</div>';
  const erfolge = r.neueErfolge.length
    ? '<div class="neue-erfolge">' +
      r.neueErfolge.map((e) => '<span>🏆 ' + esc(e.name) + '</span>').join('') +
      '</div>'
    : '';
  const ohneMinus =
    !r.minus && r.punkte >= 100 && r.modus !== 'training'
      ? '<p class="lob">🎅 Ohne Minuspunkte – der Weihnachtsmann ist stolz auf dich!</p>'
      : '';

  // Duell
  if (r.modus === 'duell' && duell) {
    if (duell.index === 0) {
      bildschirm(
        '<h2 class="mitte">' +
          esc(duell.namen[0]) +
          ': ' +
          zahl(r.punkte) +
          ' Punkte</h2>' +
          werte +
          '<p class="mitte">Jetzt ist <b>' +
          esc(duell.namen[1]) +
          '</b> dran – gleicher Schauplatz, gleiche Schwierigkeit.</p><nav class="menue">' +
          knopf('▶ ' + esc(duell.namen[1]) + ' startet', 'duellWeiter', { klasse: 'gross haupt' }) +
          knopf('🏠 Abbrechen', 'menue') +
          '</nav>',
        'ergebnis',
      );
      return;
    }
    const [a, b] = duell.punkte;
    const sieger = a === b ? null : a > b ? 0 : 1;
    bildschirm(
      '<h2 class="mitte">' +
        (sieger === null ? 'Unentschieden!' : '🏆 ' + esc(duell.namen[sieger]) + ' gewinnt!') +
        '</h2><div class="duell">' +
        [0, 1]
          .map(
            (i) =>
              '<div class="' +
              (sieger === i ? 'sieger' : '') +
              '"><small>' +
              esc(duell.namen[i]) +
              '</small><b>' +
              zahl(duell.punkte[i]) +
              '</b></div>',
          )
          .join('<span>:</span>') +
        '</div>' +
        erfolge +
        '<nav class="menue">' +
        knopf('⚔️ Revanche', 'revanche', { klasse: 'gross haupt' }) +
        knopf('🏠 Hauptmenü', 'menue') +
        '</nav>',
      'ergebnis',
    );
    return;
  }

  // Mission
  if (r.mission) {
    const ok = r.grund === 'geschafft';
    const idx = MISSIONEN.indexOf(r.mission);
    const naechste = MISSIONEN[idx + 1];
    bildschirm(
      '<h2 class="mitte">' +
        (ok ? 'Mission erfüllt!' : 'Mission verfehlt') +
        '</h2><p class="mitte gross">' +
        (ok ? sterneHtml(r.sterne) : '😢') +
        '</p><div class="missionsziele"><b>' +
        esc(r.mission.name) +
        '</b><ul>' +
        r.mission.ziele
          .map((z) => {
            const st = zielStand(z, r);
            return (
              '<li class="' +
              (st.erfuellt && !st.verletzt ? 'ok' : 'nein') +
              '">' +
              (st.erfuellt && !st.verletzt ? '✓ ' : '✗ ') +
              esc(zielText(z, aktuelleSaison())) +
              '</li>'
            );
          })
          .join('') +
        '</ul></div>' +
        werte +
        erfolge +
        '<nav class="menue">' +
        (ok && naechste
          ? knopf('▶ Nächste Mission', 'mission', { wert: naechste.id, klasse: 'gross haupt' })
          : '') +
        knopf('↻ Nochmal', 'mission', { wert: r.mission.id, klasse: ok && naechste ? '' : 'gross haupt' }) +
        knopf('📜 Missionen', 'zeige', { wert: 'missionen' }) +
        knopf('🏠 Hauptmenü', 'menue') +
        '</nav>',
      'ergebnis',
    );
    return;
  }

  // Klassisch, Endlos, Training
  const platz = bestenlistenPlatz(r.modus, r.stufe, r.punkte);
  const eintrag = platz
    ? '<div class="eintrag"><p>🎉 Platz <b>' +
      platz +
      '</b> in der Bestenliste (' +
      esc(MODI[r.modus].name) +
      ', ' +
      esc(SCHWIERIGKEITEN[r.stufe].name) +
      ')!</p><div class="namenszeile"><input id="bestenName" maxlength="16" placeholder="Dein Name" value="' +
      esc(daten.name) +
      '">' +
      knopf('Eintragen', 'eintragen', { klasse: 'haupt' }) +
      '</div></div>'
    : '';
  bildschirm(
    '<h2 class="mitte">' +
      (r.modus === 'training'
        ? 'Training beendet'
        : r.modus === 'endlos'
          ? 'Endlos – geschafft!'
          : 'Zeit ist um!') +
      '</h2>' +
      werte +
      ohneMinus +
      erfolge +
      eintrag +
      '<nav class="menue">' +
      knopf('↻ Nochmal', 'neustart', { klasse: platz ? '' : 'gross haupt' }) +
      knopf('🗺 Anderer Schauplatz', 'vorbereiten', { wert: r.modus }) +
      knopf('🏠 Hauptmenü', 'menue') +
      '</nav>',
    'ergebnis',
  );
}

function eintragen() {
  const r = spiel.runde;
  const feld = document.getElementById('bestenName');
  const name = (feld && feld.value.trim()) || 'Wichteljäger';
  daten.name = name.slice(0, 16);
  const platz = bestenlisteEintragen(r.modus, r.stufe, { name, punkte: r.punkte, szene: r.szene });
  r.eingetragen = true;
  bestenlistenWahl = { modus: r.modus, stufe: r.stufe };
  toast(platz ? 'Eingetragen auf Platz ' + platz + '!' : 'Gespeichert.');
  zeigeBestenliste();
}

// ---------------------------------------------------------------- Vollbild

function vollbild() {
  const d = document.documentElement;
  if (document.fullscreenElement) {
    if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
    return;
  }
  if (d.requestFullscreen)
    d.requestFullscreen({ navigationUI: 'hide' })
      .then(
        () =>
          screen.orientation &&
          screen.orientation.lock &&
          screen.orientation.lock('landscape').catch(() => {}),
      )
      .catch(() => {});
}

function vollbildBeimSpielen() {
  const alsApp =
    window.matchMedia && window.matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
  if (spiel.touch && !alsApp && !document.fullscreenElement) vollbild();
}

// ---------------------------------------------------------------- Meldungen

let toastTimer = 0;
function toast(text) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = text;
  el.classList.add('sichtbar');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('sichtbar'), 2600);
}

// ---------------------------------------------------------------- Aktionen

function aktion(name, wert) {
  sfx.klick();
  switch (name) {
    case 'zeige':
      if (wert === 'hauptmenue') return spiel.zustand === 'menue' ? zeigeHauptmenue() : zumMenue();
      if (wert === 'modi') return zeigeModi();
      if (wert === 'missionen') return zeigeMissionen();
      if (wert === 'bestenliste') return zeigeBestenliste();
      if (wert === 'erfolge') return zeigeErfolge();
      if (wert === 'einstellungen') return zeigeEinstellungen();
      if (wert === 'anleitung') return zeigeAnleitung();
      if (wert === 'impressum') return zeigeImpressum();
      return;
    case 'vorbereiten':
      if (spiel.zustand !== 'menue') {
        spiel.runde = null;
        spiel.zustand = 'menue';
        oberflaecheImSpiel(false);
        musikStart('menue');
      }
      return zeigeVorbereitung(wert);
    case 'waehleSaison':
      namenAusFormular();
      vorbereitung.saison = wert;
      if (saisonVon(vorbereitung.szene) !== wert || String(vorbereitung.szene).startsWith('zufall'))
        vorbereitung.szene = schauplaetzeDer(wert)[0].id;
      return zeichneVorbereitung();
    case 'missionenSaison':
      missionenSaison = wert;
      return zeigeMissionen();
    case 'anleitungSaison':
      anleitungSaison = wert;
      return zeigeAnleitung();
    case 'waehleSzene':
      namenAusFormular();
      vorbereitung.szene = wert;
      return zeichneVorbereitung();
    case 'waehleStufe':
      namenAusFormular();
      vorbereitung.stufe = wert;
      return zeichneVorbereitung();
    case 'starten':
      return starten();
    case 'mission':
      klangStart();
      neueRunde({ modus: 'missionen', mission: wert });
      uiVerbergen();
      return vollbildBeimSpielen();
    case 'weiter':
      return weiterspielen();
    case 'neustart': {
      const r = spiel.runde;
      if (!r) return zumMenue();
      neueRunde({ modus: r.modus, szene: r.szene, stufe: r.stufe, mission: r.mission && r.mission.id });
      return uiVerbergen();
    }
    case 'trainingEnde':
      spiel.zustand = 'laeuft';
      uiVerbergen();
      return rundeBeenden('training');
    case 'menue':
      return zumMenue();
    case 'duellWeiter':
      duell.index = 1;
      duellRunde();
      return uiVerbergen();
    case 'revanche':
      starteDuell(duell.namen.slice().reverse(), duell.szene, duell.stufe);
      return uiVerbergen();
    case 'eintragen':
      return eintragen();
    case 'listeModus':
      bestenlistenWahl.modus = wert;
      return zeigeBestenliste();
    case 'listeStufe':
      bestenlistenWahl.stufe = wert;
      return zeigeBestenliste();
    case 'vollbild':
      return vollbild();
    case 'installieren':
      return appInstallieren();
    case 'export':
      datenHerunterladen();
      return toast('Spielstand wird heruntergeladen.');
    case 'import': {
      const f = document.getElementById('importDatei');
      if (f) f.click();
      return;
    }
    case 'zuruecksetzen':
      if (window.confirm('Bestenliste, Erfolge, Missionen und Statistik wirklich löschen?')) {
        datenZuruecksetzen();
        toast('Spielstand zurückgesetzt.');
        zeigeEinstellungen();
      }
      return;
  }
}

function menueEinrichten() {
  const el = ui();
  el.addEventListener('click', (e) => {
    const k = e.target.closest('[data-aktion]');
    if (!k || k.disabled) return;
    klangStart();
    aktion(k.dataset.aktion, k.dataset.wert);
  });
  el.addEventListener('change', (e) => {
    if (e.target.dataset && e.target.dataset.einstellung) einstellungAendern(e.target);
    if (e.target.id === 'importDatei' && e.target.files && e.target.files[0]) {
      const leser = new FileReader();
      leser.onload = () => {
        if (datenImportieren(String(leser.result))) {
          toast('Spielstand importiert.');
          klangLautstaerke();
          zeigeEinstellungen();
        } else toast('Diese Datei ist kein Wichteljagd-Spielstand.');
      };
      leser.readAsText(e.target.files[0]);
    }
  });
  el.addEventListener('input', (e) => {
    if (e.target.type === 'range' && e.target.dataset.einstellung) einstellungAendern(e.target);
  });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'bestenName') eintragen();
  });
  const pause = document.getElementById('knopfPause');
  if (pause)
    pause.addEventListener('click', () => {
      sfx.klick();
      pausieren();
    });
  const laden = document.getElementById('knopfLaden');
  if (laden)
    laden.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      klangStart();
      nachladen();
    });
}
