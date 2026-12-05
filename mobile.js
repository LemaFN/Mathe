/* Handy-Ansicht. Wirkt nur auf Telefonen (kurze Bildschirmseite unter 600 px);
 * Tablets und Rechner sehen die Seiten wie bisher. */
(function () {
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
})();
