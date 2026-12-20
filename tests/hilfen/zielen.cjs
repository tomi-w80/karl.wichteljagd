// Automatischer Schütze für Tests: sucht eine sichtbare Figur mit Pluspunkten, schwenkt die Kamera
// dorthin und wirft genau auf die Mitte ihrer Trefferfläche. Rentiere und Weihnachtsmann werden gemieden.
const ZIELEN = `
function __ziel(erlaubt) {
  const r = spiel.runde;
  let bestes = null, bestWert = -1;
  for (const f of spiel.figuren) {
    if (f.getroffen || f.weg) continue;
    if (erlaubt ? !erlaubt.includes(f.typ) : FIGUREN[f.typ].punkte < 0) continue;
    const box = f.pose === 'schlitten' ? TREFFERBOX.schlitten : TREFFERBOX[f.typ];
    const x = f.x + box[0] * f.s * f.dir;
    const y = f.y + f.versatz - box[2] * f.s * 0.45;
    if (!figurTrifft(f, x, y, 0)) continue;
    const wert = FIGUREN[f.typ].punkte + (FIGUREN[f.typ].zeit ? 60 : 0);
    if (wert > bestWert) { bestWert = wert; bestes = { f, x, y }; }
  }
  return bestes;
}
function __wirf(erlaubt) {
  const r = spiel.runde;
  if (!r || spiel.zustand !== 'laeuft') return false;
  if (r.ladenT > 0) return false;
  if (r.munition === 0) { nachladen(); return false; }
  const z = __ziel(erlaubt);
  if (!z) return false;
  spiel.kamera = clamp(z.x - spiel.W / 2, 0, WELT_BREITE - spiel.W);
  // Liegt ein Requisit (Haus, Baum …) davor, zählt der Wurf als Fehlwurf – dann lieber warten.
  const vorn = trefferSuchen(z.x, z.y);
  if (!vorn || vorn.figur !== z.f) return false;
  schiessen(z.x - spiel.kamera, z.y);
  return true;
}
`;

// Spielt bis zum Ende (oder bis max Sekunden) und wirft dabei so oft wie möglich.
function spieleRunde(g, o = {}) {
  if (!g.__zielen) {
    g.run(ZIELEN);
    g.__zielen = true;
  }
  const dt = 1 / 30;
  const max = o.max || 400;
  const erlaubt = o.erlaubt ? JSON.stringify(o.erlaubt) : 'null';
  let zeit = 0;
  let bild = 0;
  while (zeit < max) {
    g.ctx.schritt(dt);
    if (bild++ % 6 === 0) g.ctx.zeichnen();
    if (bild % (o.takt || 4) === 0 && !o.nichtWerfen) g.run('__wirf(' + erlaubt + ')');
    zeit += dt;
    if (o.bis && o.bis()) break;
    if (g.run('spiel.zustand') === 'ende' && g.run('spiel.runde.ergebnisGezeigt')) break;
  }
  return zeit;
}

module.exports = { spieleRunde };
