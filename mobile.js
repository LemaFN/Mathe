/* Handy-Ansicht. Wirkt nur auf Telefonen (kurze Bildschirmseite unter 600 px);
 * Tablets und Rechner sehen die Seiten wie bisher. */
(function () {
  var th = document.createElement('script');
  th.src = 'thema.js';
  document.head.appendChild(th);
  // Lernfortschritt: Leiste „erledigt / nochmal üben“ auf den Aufgabenseiten
  if (window.top === window.self && /\/((aufgabe|loesung|strategie)_\d{4}_[^\/]*|\d{4}_(?!uebersicht)[a-z0-9_]+)\.html$/i.test(location.pathname)) {
    var fp = document.createElement('script');
    fp.src = 'fortschritt.js';
    document.head.appendChild(fp);
  }
  if (Math.min(screen.width, screen.height) >= 600) return;
  var d = document;
  var m = d.createElement('meta');
  m.name = 'viewport';
  m.content = 'width=device-width, initial-scale=1, minimum-scale=1';
  d.head.appendChild(m);
  var l = d.createElement('link');
  l.rel = 'stylesheet';
  l.href = 'mobile.css';
  d.head.appendChild(l);
  if (/\/(aufgabe|loesung|strategie)_[^\/]*$/.test(location.pathname)) d.documentElement.className += ' stapel';
  if (/(\/|index\.html?)$/.test(location.pathname)) d.documentElement.className += ' start';
  if (/\/gliederung\.html$/.test(location.pathname)) d.addEventListener('DOMContentLoaded', teileGliederung);

  // Die Gliederung hat je Block zwei Themen nebeneinander (je 5 Spalten):
  // auf dem Telefon untereinander setzen und Jahre ohne Aufgabe weglassen
  function teileGliederung() {
    var tabelle = d.getElementById('table3');
    if (!tabelle) return;
    var links = [], rechts = [], neu = d.createElement('tbody');
    function fertig() {
      links.concat(rechts).forEach(function (z) { neu.appendChild(z); });
      links = []; rechts = [];
    }
    function zeile(zellen) {
      var tr = d.createElement('tr');
      zellen.forEach(function (z) { tr.appendChild(z); });
      return tr;
    }
    function hatAufgabe(zellen) { return zellen.some(function (z) { return z.querySelector('a[href]'); }); }
    Array.prototype.slice.call(tabelle.rows).forEach(function (tr) {
      var c = Array.prototype.slice.call(tr.cells);
      if (c.length === 2) {                       // Überschriften eines neuen Blocks
        fertig();
        links.push(zeile([c[0]])); rechts.push(zeile([c[1]]));
      } else if (c.length === 10) {
        if (hatAufgabe(c.slice(0, 5))) links.push(zeile(c.slice(0, 5)));
        if (hatAufgabe(c.slice(5))) rechts.push(zeile(c.slice(5)));
      } else neu.appendChild(tr);
    });
    fertig();
    Array.prototype.slice.call(tabelle.tBodies).forEach(function (b) { tabelle.removeChild(b); });
    tabelle.appendChild(neu);
    tabelle.className += ' gitter';
  }
})();
