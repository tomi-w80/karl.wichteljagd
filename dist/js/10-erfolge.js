'use strict';
/* Erfolge: werden aus der geräteweiten Statistik berechnet und einmalig freigeschaltet.
 * Die Prüfung liest nur die Statistik und verändert sie nicht. */

function erfolgWert(e) {
  try {
    return e.wert(daten.statistik) || 0;
  } catch (err) {
    return 0;
  }
}

// Schaltet neu erreichte Erfolge frei und liefert deren Liste
function pruefeErfolge() {
  const neu = [];
  for (const e of ERFOLGE) {
    if (daten.erfolge[e.id]) continue;
    if (erfolgWert(e) >= e.ziel) {
      daten.erfolge[e.id] = new Date().toISOString().slice(0, 10);
      neu.push(e);
    }
  }
  if (neu.length) {
    speichere();
    for (const e of neu) erfolgMelden(e);
  }
  return neu;
}

const erfolgWarteschlange = [];
let erfolgAnzeigeLaeuft = false;

function erfolgMelden(e) {
  erfolgWarteschlange.push(e);
  if (!erfolgAnzeigeLaeuft) naechsteErfolgsMeldung();
}

function naechsteErfolgsMeldung() {
  const e = erfolgWarteschlange.shift();
  const el = document.getElementById('erfolgToast');
  if (!e || !el) {
    erfolgAnzeigeLaeuft = false;
    return;
  }
  erfolgAnzeigeLaeuft = true;
  sfx.erfolg();
  el.innerHTML =
    '<span class="pokal">🏆</span><div><small>Erfolg freigeschaltet</small><b>' + esc(e.name) + '</b></div>';
  el.classList.add('sichtbar');
  setTimeout(() => {
    el.classList.remove('sichtbar');
    setTimeout(naechsteErfolgsMeldung, 450);
  }, 2800);
}
