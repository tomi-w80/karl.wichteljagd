'use strict';
/* Start: Leinwand einrichten, Eingabe und Menüs verbinden, Hauptmenü zeigen, Spielschleife starten. */

function spielStarten() {
  const c = document.getElementById('leinwand');
  spiel.leinwand = c;
  spiel.ctx = c.getContext('2d');
  spiel.touch = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  groesseAnpassen();
  ladeSzene(zufallsSzene('zufall-' + saisonHeute()));
  eingabeEinrichten();
  menueEinrichten();
  zeigeHauptmenue();
  // Audio darf erst nach einer Benutzeraktion starten
  const ersteAktion = () => {
    klangStart();
    window.removeEventListener('pointerdown', ersteAktion, true);
    window.removeEventListener('keydown', ersteAktion, true);
  };
  window.addEventListener('pointerdown', ersteAktion, true);
  window.addEventListener('keydown', ersteAktion, true);
  spiel.laufend = true;
  requestAnimationFrame(spielSchleife);
}
