/* Körper-Rechner: Gegebenes eintragen, Rechenweg Schritt für Schritt ansehen.
 * Keine KI: feste Formeln. Angewendet wird immer, was mit den bekannten Größen geht. */
(function () {
'use strict';

var GRAD = Math.PI / 180;
var sin = function (w) { return Math.sin(w * GRAD); };
var cos = function (w) { return Math.cos(w * GRAD); };
var tan = function (w) { return Math.tan(w * GRAD); };
function bogen(f, x) {
  if (Math.abs(x) > 1 && Math.abs(x) < 1 + 1e-9) x = Math.sign(x);
  return f(x) / GRAD;
}
function zahl(v) { return (Math.round(v * 100) / 100).toString().replace('.', ','); }

/* ---------- Bausteine für Formeln ---------- */
function baue(groessen) {
  var regeln = [];
  var info = {};
  groessen.forEach(function (g) { info[g[0]] = { zeichen: g[1], name: g[2], einheit: g[3] }; });
  function z(id) { return info[id].zeichen; }
  // Eine Regel: out aus ins; text(w) liefert Formel und Rechnung
  function regel(out, ins, f, idee, formel, rechnung, rang, dreieck) {
    regeln.push({ out: out, ins: ins, f: f, idee: idee, formel: formel, rechnung: rechnung, rang: rang, dreieck: dreieck, weich: /^hoehe/.test(dreieck || '') });
  }

  /* Rechtwinkliges Dreieck: A = Gegenkathete und B = Ankathete des Winkels w, C = Hypotenuse.
   * Jede Angabe ist [Größe, Faktor], z. B. ['a', 0.5] für a/2. */
  function rechtwinklig(A, B, C, w, name, marke) {
    function t(s) { return s[1] === 0.5 ? '(' + z(s[0]) + '/2)' : z(s[0]); }
    function wert(s, v) { return v[s[0]] * s[1]; }
    function n(s, v) { return zahl(wert(s, v)) + (info[s[0]].einheit === '°' ? '°' : ''); }
    function loese(ziel, ins, rechne, idee, formelRechts, zahlenRechts, rang) {
      var halb = ziel[1] === 0.5;
      regel(ziel[0], ins.map(function (s) { return s[0]; }),
        function (v) { return rechne(v) / ziel[1]; },
        'Im rechtwinkligen Dreieck ' + name + ': ' + idee + ' Gesucht ist ' + z(ziel[0]) + '.',
        (halb ? z(ziel[0]) + ' = 2 · ' + formelRechts : z(ziel[0]) + ' = ' + formelRechts),
        function (v) { return halb ? '2 · ' + zahlenRechts(v) : zahlenRechts(v); }, rang, marke);
    }
    var pyth = 'Nutze den Satz des Pythagoras.';
    loese(C, [A, B], function (v) { return Math.hypot(wert(A, v), wert(B, v)); }, pyth,
      '√(' + t(A) + '² + ' + t(B) + '²)', function (v) { return '√(' + n(A, v) + '² + ' + n(B, v) + '²)'; }, 5);
    [[A, B], [B, A]].forEach(function (p) {
      loese(p[0], [C, p[1]], function (v) { return Math.sqrt(Math.pow(wert(C, v), 2) - Math.pow(wert(p[1], v), 2)); }, pyth,
        '√(' + t(C) + '² − ' + t(p[1]) + '²)', function (v) { return '√(' + n(C, v) + '² − ' + n(p[1], v) + '²)'; }, 5);
    });
    var S = 'Sinus (Gegenkathete durch Hypotenuse).', K = 'Kosinus (Ankathete durch Hypotenuse).', T = 'Tangens (Gegenkathete durch Ankathete).';
    function von(f, x) { return function (v) { return f(wert(w, v)) * wert(x, v); }; }
    loese(A, [C, w], von(sin, C), 'Nutze den ' + S, t(C) + ' · sin ' + t(w), function (v) { return n(C, v) + ' · sin ' + n(w, v); }, 3);
    loese(C, [A, w], function (v) { return wert(A, v) / sin(wert(w, v)); }, 'Nutze den ' + S, t(A) + ' / sin ' + t(w), function (v) { return n(A, v) + ' / sin ' + n(w, v); }, 3);
    loese(w, [A, C], function (v) { return bogen(Math.asin, wert(A, v) / wert(C, v)); }, 'Nutze den ' + S, 'sin⁻¹(' + t(A) + ' / ' + t(C) + ')', function (v) { return 'sin⁻¹(' + n(A, v) + ' / ' + n(C, v) + ')'; }, 4);
    loese(B, [C, w], von(cos, C), 'Nutze den ' + K, t(C) + ' · cos ' + t(w), function (v) { return n(C, v) + ' · cos ' + n(w, v); }, 3);
    loese(C, [B, w], function (v) { return wert(B, v) / cos(wert(w, v)); }, 'Nutze den ' + K, t(B) + ' / cos ' + t(w), function (v) { return n(B, v) + ' / cos ' + n(w, v); }, 3);
    loese(w, [B, C], function (v) { return bogen(Math.acos, wert(B, v) / wert(C, v)); }, 'Nutze den ' + K, 'cos⁻¹(' + t(B) + ' / ' + t(C) + ')', function (v) { return 'cos⁻¹(' + n(B, v) + ' / ' + n(C, v) + ')'; }, 4);
    loese(A, [B, w], von(tan, B), 'Nutze den ' + T, t(B) + ' · tan ' + t(w), function (v) { return n(B, v) + ' · tan ' + n(w, v); }, 3);
    loese(B, [A, w], function (v) { return wert(A, v) / tan(wert(w, v)); }, 'Nutze den ' + T, t(A) + ' / tan ' + t(w), function (v) { return n(A, v) + ' / tan ' + n(w, v); }, 3);
    loese(w, [A, B], function (v) { return Math.atan(wert(A, v) / wert(B, v)) / GRAD; }, 'Nutze den ' + T, 'tan⁻¹(' + t(A) + ' / ' + t(B) + ')', function (v) { return 'tan⁻¹(' + n(A, v) + ' / ' + n(B, v) + ')'; }, 4);
  }

  // out = k · f1 · f2 · …  (nach jeder Größe auflösbar; Faktoren dürfen doppelt vorkommen)
  function produkt(out, k, ktext, faktoren, wozu) {
    var kt = ktext ? ktext + ' · ' : '';
    regel(out, faktoren,
      function (v) { return faktoren.reduce(function (p, f) { return p * v[f]; }, k); },
      wozu, z(out) + ' = ' + kt + faktoren.map(z).join(' · '),
      function (v) { return kt + faktoren.map(function (f) { return zahl(v[f]); }).join(' · '); }, 1);
    var einzeln = faktoren.filter(function (f, i) { return faktoren.indexOf(f) === i; });
    einzeln.forEach(function (x) {
      var rest = faktoren.filter(function (f) { return f !== x; });
      var hoch = faktoren.length - rest.length;
      var nenner = (ktext ? [ktext] : []).concat(rest.map(z)).join(' · ') || '1';
      var bruch = z(out) + ' / (' + nenner + ')';
      regel(x, [out].concat(rest),
        function (v) { return Math.pow(v[out] / rest.reduce(function (p, f) { return p * v[f]; }, k), 1 / hoch); },
        wozu + ' Stelle die Formel nach ' + z(x) + ' um.',
        z(x) + ' = ' + (hoch === 1 ? bruch : (hoch === 2 ? '√' : '∛') + '(' + bruch + ')'),
        function (v) {
          var s = zahl(v[out]) + ' / (' + ((ktext ? [ktext] : []).concat(rest.map(function (f) { return zahl(v[f]); })).join(' · ') || '1') + ')';
          return hoch === 1 ? s : (hoch === 2 ? '√' : '∛') + '(' + s + ')';
        }, 2);
    });
  }
  // out = Summe der Teile
  function summe(out, teile, wozu) {
    regel(out, teile, function (v) { return teile.reduce(function (s, t) { return s + v[t]; }, 0); }, wozu,
      z(out) + ' = ' + teile.map(z).join(' + '), function (v) { return teile.map(function (t) { return zahl(v[t]); }).join(' + '); }, 1);
    teile.forEach(function (x) {
      var rest = teile.filter(function (t) { return t !== x; });
      regel(x, [out].concat(rest), function (v) { return v[out] - rest.reduce(function (s, t) { return s + v[t]; }, 0); }, wozu,
        z(x) + ' = ' + [z(out)].concat(rest.map(z)).join(' − '),
        function (v) { return [out].concat(rest).map(function (t) { return zahl(v[t]); }).join(' − '); }, 2);
    });
  }
  function winkelsumme(gesamt, winkel, wozu) {
    winkel.forEach(function (x) {
      var rest = winkel.filter(function (t) { return t !== x; });
      regel(x, rest, function (v) { return gesamt - rest.reduce(function (s, t) { return s + v[t]; }, 0); }, wozu,
        z(x) + ' = ' + gesamt + '° − ' + rest.map(z).join(' − '),
        function (v) { return gesamt + '° − ' + rest.map(function (t) { return zahl(v[t]) + '°'; }).join(' − '); }, 0);
    });
  }
  return { info: info, regeln: regeln, regel: regel, rechtwinklig: rechtwinklig, produkt: produkt, summe: summe, winkelsumme: winkelsumme, z: z };
}

/* ---------- Die Körper ---------- */
var L = 'cm', F = 'cm²', V = 'cm³', W = '°', PI = Math.PI;

var KOERPER = {
  pyramide: { name: 'Regelmäßige Pyramide', mitN: true, baue: function (n) {
    var g = [['a', 'a', 'Grundkante', L], ['h', 'h', 'Körperhöhe', L], ['s', 's', 'Seitenkante', L],
      ['hs', 'hₛ', 'Höhe im Manteldreieck', L], ['ru', 'rᵤ', 'Mitte → Ecke der Grundfläche', L], ['ri', 'rᵢ', 'Mitte → Kantenmitte', L]];
    if (n === 4) g.push(['d', 'd', 'Diagonale der Grundfläche', L]);
    g.push(['al', 'α', 'Winkel Seitenkante – Grundfläche', W], ['phi', 'φ', 'Winkel an der Spitze zwischen h und s', W],
      ['be', 'β', 'Winkel Manteldreieck – Grundfläche', W], ['psi', 'ψ', 'Winkel an der Spitze zwischen h und hₛ', W],
      ['ga', 'γ', 'Winkel an der Spitze im Manteldreieck', W], ['de', 'δ', 'Basiswinkel im Manteldreieck', W],
      ['G', 'G', 'Grundfläche', F], ['M', 'M', 'Mantelfläche', F], ['O', 'O', 'Oberfläche', F], ['V', 'V', 'Volumen', V],
      ['zeta', 'ε', 'halber Mittelpunktswinkel', W]);
    var k = baue(g);
    k.rechtwinklig(['a', 0.5], ['ri', 1], ['ru', 1], ['zeta', 1], 'in der Grundfläche (a/2, rᵢ, rᵤ)', 'grund');
    k.rechtwinklig(['h', 1], ['ru', 1], ['s', 1], ['al', 1], 'h – rᵤ – s', 'kante');
    k.rechtwinklig(['ru', 1], ['h', 1], ['s', 1], ['phi', 1], 'h – rᵤ – s', 'kante');
    k.rechtwinklig(['h', 1], ['ri', 1], ['hs', 1], ['be', 1], 'h – rᵢ – hₛ', 'flaeche');
    k.rechtwinklig(['ri', 1], ['h', 1], ['hs', 1], ['psi', 1], 'h – rᵢ – hₛ', 'flaeche');
    k.rechtwinklig(['a', 0.5], ['hs', 1], ['s', 1], ['ga', 0.5], 'hₛ – a/2 – s (halbes Manteldreieck)', 'mantel');
    k.rechtwinklig(['hs', 1], ['a', 0.5], ['s', 1], ['de', 1], 'hₛ – a/2 – s (halbes Manteldreieck)', 'mantel');
    k.winkelsumme(90, ['al', 'phi'], 'Winkelsumme im Dreieck h – rᵤ – s.');
    k.winkelsumme(90, ['be', 'psi'], 'Winkelsumme im Dreieck h – rᵢ – hₛ.');
    k.regel('ga', ['de'], function (v) { return 180 - 2 * v.de; }, 'Winkelsumme im Manteldreieck (gleichschenklig).', 'γ = 180° − 2 · δ', function (v) { return '180° − 2 · ' + zahl(v.de) + '°'; }, 0, 'mantel');
    k.regel('de', ['ga'], function (v) { return (180 - v.ga) / 2; }, 'Winkelsumme im Manteldreieck (gleichschenklig).', 'δ = (180° − γ) / 2', function (v) { return '(180° − ' + zahl(v.ga) + '°) / 2'; }, 0, 'mantel');
    if (n === 4) k.produkt('d', 2, '2', ['ru'], 'Die Diagonale geht durch die Mitte.');
    k.produkt('G', n / 2, n + '/2', ['a', 'ri'], 'Die Grundfläche besteht aus ' + n + ' Dreiecken.');
    k.produkt('M', n / 2, n + '/2', ['a', 'hs'], 'Der Mantel besteht aus ' + n + ' gleichen Dreiecken.');
    k.summe('O', ['G', 'M'], 'Oberfläche ist Grundfläche plus Mantel.');
    k.produkt('V', 1 / 3, '1/3', ['G', 'h'], 'Volumen einer Pyramide.');
    k.fest = { zeta: 180 / n };
    return k;
  } },
  kegel: { name: 'Kegel', baue: function () {
    var k = baue([['r', 'r', 'Radius', L], ['d', 'd', 'Durchmesser', L], ['h', 'h', 'Körperhöhe', L], ['s', 's', 'Mantellinie', L],
      ['al', 'α', 'Winkel Mantellinie – Grundfläche', W], ['phi', 'φ', 'halber Öffnungswinkel', W], ['om', 'ω', 'Öffnungswinkel an der Spitze', W],
      ['G', 'G', 'Grundfläche', F], ['M', 'M', 'Mantelfläche', F], ['O', 'O', 'Oberfläche', F], ['V', 'V', 'Volumen', V]]);
    k.rechtwinklig(['h', 1], ['r', 1], ['s', 1], ['al', 1], 'h – r – s', 'kante');
    k.rechtwinklig(['r', 1], ['h', 1], ['s', 1], ['phi', 1], 'h – r – s', 'kante');
    k.winkelsumme(90, ['al', 'phi'], 'Winkelsumme im Dreieck h – r – s.');
    k.produkt('om', 2, '2', ['phi'], 'Der Öffnungswinkel ist doppelt so groß wie φ.');
    k.produkt('d', 2, '2', ['r'], 'Durchmesser und Radius.');
    k.produkt('G', PI, 'π', ['r', 'r'], 'Die Grundfläche ist ein Kreis.');
    k.produkt('M', PI, 'π', ['r', 's'], 'Mantelfläche des Kegels.');
    k.summe('O', ['G', 'M'], 'Oberfläche ist Grundfläche plus Mantel.');
    k.produkt('V', 1 / 3, '1/3', ['G', 'h'], 'Volumen eines Kegels.');
    return k;
  } },
  zylinder: { name: 'Zylinder', baue: function () {
    var k = baue([['r', 'r', 'Radius', L], ['d', 'd', 'Durchmesser', L], ['h', 'h', 'Höhe', L], ['u', 'u', 'Umfang', L],
      ['G', 'G', 'Grundfläche', F], ['M', 'M', 'Mantelfläche', F], ['O', 'O', 'Oberfläche', F], ['V', 'V', 'Volumen', V]]);
    k.produkt('d', 2, '2', ['r'], 'Durchmesser und Radius.');
    k.produkt('u', 2 * PI, '2π', ['r'], 'Umfang des Kreises.');
    k.produkt('G', PI, 'π', ['r', 'r'], 'Die Grundfläche ist ein Kreis.');
    k.produkt('M', 1, '', ['u', 'h'], 'Abgerollt ist der Mantel ein Rechteck.');
    k.regel('O', ['G', 'M'], function (v) { return 2 * v.G + v.M; }, 'Zwei Kreise und der Mantel.', 'O = 2 · G + M', function (v) { return '2 · ' + zahl(v.G) + ' + ' + zahl(v.M); }, 1);
    k.produkt('V', 1, '', ['G', 'h'], 'Volumen ist Grundfläche mal Höhe.');
    return k;
  } },
  kugel: { name: 'Kugel', baue: function () {
    var k = baue([['r', 'r', 'Radius', L], ['d', 'd', 'Durchmesser', L], ['O', 'O', 'Oberfläche', F], ['V', 'V', 'Volumen', V]]);
    k.produkt('d', 2, '2', ['r'], 'Durchmesser und Radius.');
    k.produkt('O', 4 * PI, '4π', ['r', 'r'], 'Oberfläche der Kugel.');
    k.produkt('V', 4 / 3 * PI, '4/3 π', ['r', 'r', 'r'], 'Volumen der Kugel.');
    return k;
  } },
  quader: { name: 'Quader / Würfel', baue: function () {
    var k = baue([['a', 'a', 'Länge', L], ['b', 'b', 'Breite', L], ['c', 'c', 'Höhe', L], ['d', 'd', 'Diagonale der Grundfläche', L],
      ['e', 'e', 'Raumdiagonale', L], ['ep', 'ε', 'Winkel Raumdiagonale – Grundfläche', W],
      ['G', 'G', 'Grundfläche', F], ['O', 'O', 'Oberfläche', F], ['V', 'V', 'Volumen', V], ['wd', 'δ', 'Winkel zwischen a und d', W]]);
    k.rechtwinklig(['b', 1], ['a', 1], ['d', 1], ['wd', 1], 'a – b – d (Grundfläche)', 'grund');
    k.rechtwinklig(['c', 1], ['d', 1], ['e', 1], ['ep', 1], 'd – c – e (Raumdiagonale)', 'kante');
    k.produkt('G', 1, '', ['a', 'b'], 'Die Grundfläche ist ein Rechteck.');
    k.produkt('V', 1, '', ['G', 'c'], 'Volumen ist Grundfläche mal Höhe.');
    k.regel('O', ['a', 'b', 'c'], function (v) { return 2 * (v.a * v.b + v.a * v.c + v.b * v.c); }, 'Sechs Rechtecke, je zwei gleich.',
      'O = 2 · (ab + ac + bc)', function (v) { return '2 · (' + zahl(v.a) + '·' + zahl(v.b) + ' + ' + zahl(v.a) + '·' + zahl(v.c) + ' + ' + zahl(v.b) + '·' + zahl(v.c) + ')'; }, 1);
    return k;
  } },
  prisma: { name: 'Gerades Prisma (Dreieck als Grundfläche)', baue: function () {
    var k = KOERPER.dreieck.baue(2), i = k.info;
    i.H = { zeichen: 'H', name: 'Höhe des Prismas', einheit: L };
    i.u = { zeichen: 'u', name: 'Umfang der Grundfläche', einheit: L };
    i.G = { zeichen: 'G', name: 'Grundfläche (Dreieck)', einheit: F };
    i.M = { zeichen: 'M', name: 'Mantelfläche', einheit: F };
    i.O = { zeichen: 'O', name: 'Oberfläche', einheit: F };
    i.V = { zeichen: 'V', name: 'Volumen', einheit: V };
    k.produkt('G', 1, '', ['A'], 'Die Grundfläche ist das Dreieck.');
    k.summe('u', ['a', 'b', 'c'], 'Umfang des Dreiecks.');
    k.produkt('M', 1, '', ['u', 'H'], 'Abgerollt ist der Mantel ein Rechteck.');
    k.regel('O', ['G', 'M'], function (v) { return 2 * v.G + v.M; }, 'Zwei Dreiecke und der Mantel.', 'O = 2 · G + M', function (v) { return '2 · ' + zahl(v.G) + ' + ' + zahl(v.M); }, 1);
    k.produkt('V', 1, '', ['G', 'H'], 'Volumen ist Grundfläche mal Höhe.');
    return k;
  } },
  rechtwinklig: { name: 'Rechtwinkliges Dreieck (γ = 90°)', baue: function () {
    var k = baue([['a', 'a', 'Kathete a', L], ['b', 'b', 'Kathete b', L], ['c', 'c', 'Hypotenuse', L], ['al', 'α', 'Winkel gegenüber a', W],
      ['be', 'β', 'Winkel gegenüber b', W], ['h', 'h', 'Höhe auf c', L], ['A', 'A', 'Flächeninhalt', F]]);
    k.rechtwinklig(['a', 1], ['b', 1], ['c', 1], ['al', 1], 'ABC', 'kante');
    k.rechtwinklig(['b', 1], ['a', 1], ['c', 1], ['be', 1], 'ABC', 'kante');
    k.winkelsumme(90, ['al', 'be'], 'Winkelsumme im Dreieck.');
    k.produkt('A', 1 / 2, '1/2', ['a', 'b'], 'Fläche aus den beiden Katheten.');
    k.produkt('A', 1 / 2, '1/2', ['c', 'h'], 'Fläche aus Grundseite und Höhe.');
    return k;
  } },
  dreieck: { name: 'Allgemeines Dreieck (Sinus-/Kosinussatz, Höhe einzeichnen)', mitH: true, baue: function (basis) {
    basis = basis === undefined ? 2 : basis;
    var S3 = ['a', 'b', 'c'], W3 = ['al', 'be', 'ga'], bs = S3[basis], hz = 'h' + bs;
    var li = (basis + 1) % 3, re = (basis + 2) % 3;     // Winkel am linken / rechten Ende der Grundseite
    var sl = S3[re], sr = S3[li];                       // Seite am linken Ende (nicht Grundseite) / am rechten Ende
    var k = baue([['a', 'a', 'Seite a', L], ['b', 'b', 'Seite b', L], ['c', 'c', 'Seite c', L], ['al', 'α', 'Winkel gegenüber a', W],
      ['be', 'β', 'Winkel gegenüber b', W], ['ga', 'γ', 'Winkel gegenüber c', W], ['A', 'A', 'Flächeninhalt', F],
      ['h', hz, 'Höhe auf ' + bs + ' (eingezeichnet)', L], ['p', 'p', 'Stück von ' + bs + ' links der Höhe', L], ['q', 'q', 'Stück von ' + bs + ' rechts der Höhe', L]]);
    var seiten = [['a', 'al'], ['b', 'be'], ['c', 'ga']], z = k.z;
    k.winkelsumme(180, ['al', 'be', 'ga'], 'Winkelsumme im Dreieck.');
    seiten.forEach(function (x, i) {
      var y = seiten[(i + 1) % 3], u = seiten[(i + 2) % 3];
      var p = y[0], q = u[0], s = x[0], w = x[1];
      k.regel(s, [p, q, w], function (v) { return Math.sqrt(v[p] * v[p] + v[q] * v[q] - 2 * v[p] * v[q] * cos(v[w])); }, 'Zwei Seiten und der Winkel dazwischen: Kosinussatz.',
        z(s) + ' = √(' + p + '² + ' + q + '² − 2·' + p + '·' + q + '·cos ' + z(w) + ')',
        function (v) { return '√(' + zahl(v[p]) + '² + ' + zahl(v[q]) + '² − 2·' + zahl(v[p]) + '·' + zahl(v[q]) + '·cos ' + zahl(v[w]) + '°)'; }, 3);
      k.regel(w, [p, q, s], function (v) { return bogen(Math.acos, (v[p] * v[p] + v[q] * v[q] - v[s] * v[s]) / (2 * v[p] * v[q])); }, 'Alle drei Seiten bekannt: Kosinussatz.',
        z(w) + ' = cos⁻¹((' + p + '² + ' + q + '² − ' + s + '²) / (2·' + p + '·' + q + '))',
        function (v) { return 'cos⁻¹((' + zahl(v[p]) + '² + ' + zahl(v[q]) + '² − ' + zahl(v[s]) + '²) / (2·' + zahl(v[p]) + '·' + zahl(v[q]) + '))'; }, 4);
      [y, u].forEach(function (o) {
        k.regel(s, [o[0], o[1], w], function (v) { return v[o[0]] * sin(v[w]) / sin(v[o[1]]); }, 'Seite mit Gegenwinkel bekannt: Sinussatz.',
          z(s) + ' = ' + o[0] + ' · sin ' + z(w) + ' / sin ' + z(o[1]),
          function (v) { return zahl(v[o[0]]) + ' · sin ' + zahl(v[w]) + '° / sin ' + zahl(v[o[1]]) + '°'; }, 2);
        // Winkel per Sinussatz nur, wenn er eindeutig ist (gegenüber der kleineren Seite)
        k.regel(w, [s, o[0], o[1]], function (v) {
          return v[s] <= v[o[0]] ? bogen(Math.asin, v[s] * sin(v[o[1]]) / v[o[0]]) : null;
        }, 'Sinussatz.', z(w) + ' = sin⁻¹(' + s + ' · sin ' + z(o[1]) + ' / ' + o[0] + ')',
          function (v) { return 'sin⁻¹(' + zahl(v[s]) + ' · sin ' + zahl(v[o[1]]) + '° / ' + zahl(v[o[0]]) + ')'; }, 4);
      });
      k.regel('A', [p, q, w], function (v) { return v[p] * v[q] * sin(v[w]) / 2; }, 'Fläche aus zwei Seiten und dem Winkel dazwischen.',
        'A = 1/2 · ' + p + ' · ' + q + ' · sin ' + z(w), function (v) { return '1/2 · ' + zahl(v[p]) + ' · ' + zahl(v[q]) + ' · sin ' + zahl(v[w]) + '°'; }, 1);
    });
    // Höhe auf die gewählte Seite: sie teilt das Dreieck in zwei rechtwinklige Dreiecke (gilt, solange die Winkel an der Grundseite spitz sind)
    var wl = W3[li], wr = W3[re], V3 = 'ABC';
    k.rechtwinklig(['h', 1], ['p', 1], [sl, 1], [wl, 1], V3[li] + ' – Fußpunkt – ' + V3[basis] + ' (links der eingezeichneten Höhe)', 'hoehe1');
    k.rechtwinklig(['h', 1], ['q', 1], [sr, 1], [wr, 1], 'Fußpunkt – ' + V3[re] + ' – ' + V3[basis] + ' (rechts der eingezeichneten Höhe)', 'hoehe2');
    k.regel(bs, ['p', 'q'], function (v) { return v.p + v.q; }, 'Die Höhe teilt die Seite ' + bs + ' in die Stücke p und q.', bs + ' = p + q', function (v) { return zahl(v.p) + ' + ' + zahl(v.q); }, 1, 'hoehe');
    k.regel('p', [bs, 'q'], function (v) { return v[bs] - v.q; }, 'Die Höhe teilt die Seite ' + bs + ' in die Stücke p und q.', 'p = ' + bs + ' − q', function (v) { return zahl(v[bs]) + ' − ' + zahl(v.q); }, 2, 'hoehe');
    k.regel('q', [bs, 'p'], function (v) { return v[bs] - v.p; }, 'Die Höhe teilt die Seite ' + bs + ' in die Stücke p und q.', 'q = ' + bs + ' − p', function (v) { return zahl(v[bs]) + ' − ' + zahl(v.p); }, 2, 'hoehe');
    k.produkt('A', 1 / 2, '1/2', [bs, 'h'], 'Fläche aus Grundseite ' + bs + ' und Höhe ' + hz + '.');
    // Direkt aus Seite und Winkel (gilt auch bei stumpfen Winkeln)
    k.regel('h', [sl, wl], function (v) { return v[sl] * sin(v[wl]); }, 'Die Höhe ' + hz + ' ist Gegenkathete im Dreieck links der Höhe.', hz + ' = ' + sl + ' · sin ' + z(wl), function (v) { return zahl(v[sl]) + ' · sin ' + zahl(v[wl]) + '°'; }, 2, 'hoehe');
    k.regel('h', [sr, wr], function (v) { return v[sr] * sin(v[wr]); }, 'Die Höhe ' + hz + ' ist Gegenkathete im Dreieck rechts der Höhe.', hz + ' = ' + sr + ' · sin ' + z(wr), function (v) { return zahl(v[sr]) + ' · sin ' + zahl(v[wr]) + '°'; }, 2, 'hoehe');
    // Die Stücke p und q liegen nur bei spitzen Winkeln an der Grundseite innerhalb von ihr
    k.regeln.forEach(function (r) {
      if (/^hoehe/.test(r.dreieck || '') && (r.out === 'p' || r.out === 'q' || r.out === bs)) {
        r.ins = r.ins.concat([wl, wr]);
        r.bed = function (v) { return v[wl] < 90 && v[wr] < 90; };
      }
    });
    k.basis = basis;
    return k;
  } }
};

/* ---------- Lösen ---------- */
// Rundenweise: in jeder Runde nur das, was aus schon Bekanntem folgt. So entstehen kurze Wege.
function loese(k, gegeben) {
  var werte = {}, schritte = [], regeln = k.regeln.slice().sort(function (a, b) { return a.rang - b.rang; });
  Object.keys(k.fest || {}).forEach(function (x) { werte[x] = k.fest[x]; });
  Object.keys(gegeben).forEach(function (x) { werte[x] = gegeben[x]; });
  function gueltig(id, v) { return v !== null && isFinite(v) && v > 1e-9 && (k.info[id].einheit !== '°' || v < 180); }
  for (var runde = 0; runde < 30; runde++) {
    var neu = [], schon = {};
    regeln.forEach(function (r) {
      if (r.out in werte || schon[r.out] || !r.ins.every(function (i) { return i in werte; }) || (r.bed && !r.bed(werte))) return;
      var v = r.f(werte);
      if (gueltig(r.out, v)) { schon[r.out] = true; neu.push({ regel: r, wert: v }); }
    });
    if (!neu.length) break;
    neu.forEach(function (n) { werte[n.regel.out] = n.wert; schritte.push(n); });
  }
  var konflikt = null;
  var widerspruch = regeln.some(function (r) {
    if (r.weich || !(r.out in werte) || !r.ins.every(function (i) { return i in werte; })) return false;
    var v = r.f(werte);
    if (v === null) return false;
    var schlecht = !isFinite(v) || Math.abs(v - werte[r.out]) > Math.max(0.05, 0.015 * werte[r.out]);
    if (schlecht && isFinite(v)) konflikt = { regel: r, erwartet: v, angegeben: werte[r.out] };
    return schlecht;
  });
  // Regel anwendbar, Ergebnis aber unmöglich (Wurzel aus Negativem, Kathete > Hypotenuse …)
  var unmoeglich = regeln.some(function (r) {
    if (r.weich || r.out in werte || !r.ins.every(function (i) { return i in werte; })) return false;
    var v = r.f(werte);
    return v !== null && !gueltig(r.out, v);
  });
  return { werte: werte, schritte: schritte, widerspruch: widerspruch || unmoeglich, unmoeglich: unmoeglich, konflikt: konflikt };
}
// Nur die Schritte, die man bis zum Gesuchten wirklich braucht
function wegZu(schritte, ziel) {
  var noetig = {};
  noetig[ziel] = true;
  return schritte.slice().reverse().filter(function (s) {
    if (!noetig[s.regel.out]) return false;
    s.regel.ins.forEach(function (i) { noetig[i] = true; });
    return true;
  }).reverse();
}
function fehlt(k, gegeben, ziel) {
  return Object.keys(k.info).filter(function (x) {
    if (x in gegeben || x === ziel || (k.fest && x in k.fest)) return false;
    var probe = Object.assign({}, gegeben);
    // plausibler Probewert aus einem Musterkörper
    probe[x] = k.info[x].einheit === '°' ? 40 : 5;
    return ziel in loese(k, probe).werte;
  }).slice(0, 6);
}

/* ---------- Skizzen ---------- */
var FARBEN = { grund: '#9cc7ff', kante: '#ff9d9d', flaeche: '#9fe6a0', mantel: '#ffe066', hoehe1: '#ffcf9c', hoehe2: '#c9b3ff' };
// Eckpunkte (y nach oben) aus den bekannten Werten; fehlt etwas, kommt eine Standardform
function dreieckGeo(art, w) {
  var a = w.a, b = w.b, c = w.c;
  if (art === 'rechtwinklig') {
    if (!(a && b)) {
      if (c && a) b = Math.sqrt(Math.max(c * c - a * a, 0));
      else if (c && b) a = Math.sqrt(Math.max(c * c - b * b, 0));
      else if (w.al) { b = 1; a = tan(w.al); }
      else if (w.be) { a = 1; b = tan(w.be); }
    }
    if (!(a > 0 && b > 0)) { a = 4; b = 3; }
    return { C: [0, 0], B: [a, 0], A: [0, b] };
  }
  if (!(a && b && c)) {
    if (w.al && w.be && w.ga) { a = sin(w.al); b = sin(w.be); c = sin(w.ga); }
    else if (a && b && w.ga) { c = Math.sqrt(a * a + b * b - 2 * a * b * cos(w.ga)); }
    else if (b && c && w.al) { a = Math.sqrt(b * b + c * c - 2 * b * c * cos(w.al)); }
    else if (a && c && w.be) { b = Math.sqrt(a * a + c * c - 2 * a * c * cos(w.be)); }
    else { a = 4.5; b = 4; c = 6; }
  }
  var cw = Math.max(-1, Math.min(1, (b * b + c * c - a * a) / (2 * b * c))), t = Math.acos(cw);
  return { A: [0, 0], B: [c, 0], C: [b * Math.cos(t), b * Math.sin(t)] };
}
// Verhältnis aus zwei Längen, grob begrenzt, damit die Skizze lesbar bleibt
function verh(zaehler, nenner, lo, hi, vorgabe) {
  if (!(zaehler > 0 && nenner > 0)) return vorgabe;
  return Math.max(lo, Math.min(hi, zaehler / nenner));
}
function skizze(c, art, n, marke, geo) {
  var x = c.getContext('2d');
  x.setTransform(c.width / 300, 0, 0, c.width / 300, 0, 0);
  x.clearRect(0, 0, 300, 210);
  x.lineWidth = 1.3; x.strokeStyle = '#222'; x.font = '13px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  function halo(t, px, py) { x.save(); x.lineJoin = 'round'; x.lineWidth = 4; x.strokeStyle = '#fff'; x.strokeText(t, px, py); x.restore(); x.fillText(t, px, py); }
  function weg(p, zu) { x.beginPath(); p.forEach(function (q, i) { x[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); if (zu) x.closePath(); }
  function linie(p, gestrichelt) { x.setLineDash(gestrichelt ? [5, 4] : []); weg(p); x.stroke(); x.setLineDash([]); }
  function flaeche(m, p) { if (marke !== m) return; x.fillStyle = FARBEN[m]; weg(p, true); x.fill(); }
  function text(t, p, dx, dy) { x.fillStyle = '#000'; halo(t, p[0] + (dx || 0), p[1] + (dy || 0)); }
  function mitte(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
  var M = [150, 160], S = [150, 20];

  var gw0 = (geo && geo.w) || {}, lab0 = (geo && geo.l) || {};
  var L0 = function (id, std) { return lab0[id] || std; };
  if (art === 'pyramide') {
    // Form wächst mit den Werten: Verhältnis Höhe zu Mittelpunkt-Ecke-Abstand
    var rv = verh(gw0.h, gw0.ru, 0.3, 3, 1.15), RX = Math.min(110, 130 / rv), HH = RX * rv;
    M = [150, 160]; S = [150, M[1] - HH];
    var ecken = [], versatz = 90 - 180 / n - (n === 4 ? 20 : 0);
    for (var i = 0; i < n; i++) {
      var w = (versatz + i * 360 / n) * GRAD;
      ecken.push([M[0] + RX * Math.cos(w), M[1] + RX * 0.36 * Math.sin(w)]);
    }
    var P = ecken[0], R = ecken[1], Q = mitte(P, R);
    flaeche('grund', [M, P, Q]); flaeche('kante', [M, P, S]); flaeche('flaeche', [M, Q, S]); flaeche('mantel', [S, Q, P]);
    ecken.forEach(function (e, i) {
      var f = ecken[(i + 1) % n];
      var hinten = (e[1] + f[1]) / 2 < M[1] - 8;
      linie([e, f], hinten);
      linie([e, S], e[1] < M[1] - 20);
    });
    linie([M, S], true); linie([M, P], true); linie([M, Q], true); linie([S, Q]); linie([S, P]);
    x.textAlign = 'right'; text(L0('h', 'h'), mitte(M, S), -5); x.textAlign = 'left'; text(L0('s', 's'), mitte(S, P), 7, -4); x.textAlign = 'center';
    text(L0('hs', 'hₛ'), mitte(S, Q), -10, 12);
    text(L0('a', 'a'), mitte(P, R), -4, 13); text(L0('ru', 'rᵤ'), mitte(M, P), 10, -7); text(L0('ri', 'rᵢ'), mitte(M, Q), -11, 5);
    text(L0('al', 'α'), P, -20, -14); text('S', S, 0, -10); text('M', M, -10, -6);
  } else if (art === 'kegel') {
    var rk = verh(gw0.h, gw0.r, 0.3, 3, 1.15), RK = Math.min(110, 130 / rk), HK = RK * rk, MK = [150, 160], SK = [150, MK[1] - HK];
    var Pk = [MK[0] + RK, MK[1]], Lk = [MK[0] - RK, MK[1]];
    flaeche('kante', [MK, Pk, SK]);
    x.beginPath(); x.ellipse(MK[0], MK[1], RK, RK * 0.32, 0, 0, Math.PI); x.stroke();
    x.setLineDash([5, 4]); x.beginPath(); x.ellipse(MK[0], MK[1], RK, RK * 0.32, 0, Math.PI, 2 * Math.PI); x.stroke(); x.setLineDash([]);
    linie([Lk, SK, Pk]); linie([MK, SK], true); linie([MK, Pk], true);
    x.textAlign = 'right'; text(L0('h', 'h'), mitte(MK, SK), -5); x.textAlign = 'left'; text(L0('s', 's'), mitte(SK, Pk), 7, -4); x.textAlign = 'center';
    text(L0('r', 'r'), mitte(MK, Pk), 0, -9); x.textAlign = Pk[0] > 205 ? 'right' : 'left'; text(L0('al', 'α'), Pk, Pk[0] > 205 ? -8 : 8, -24); x.textAlign = 'center'; text(L0('phi', 'φ'), SK, 9, 30);
  } else if (art === 'quader') {
    var mx = Math.max(gw0.a || 0, gw0.b || 0, gw0.c || 0), ra = verh(gw0.a, mx, 0.25, 1, 1), rb = verh(gw0.b, mx, 0.25, 1, 0.5), rc = verh(gw0.c, mx, 0.25, 1, 0.65);
    if (!mx) { ra = 1; rb = 0.5; rc = 0.65; }
    var wq = 165 * ra, dq = 80 * rb, hq = 120 * rc, X0 = 150 - (wq + dq) / 2, Y0 = 105 + (hq - dq * 0.9) / 2 + 10;
    var A = [X0, Y0], B = [X0 + wq, Y0], C = [X0 + wq + dq, Y0 - dq * 0.9], D = [X0 + dq, Y0 - dq * 0.9];
    var A2 = [A[0], A[1] - hq], B2 = [B[0], B[1] - hq], C2 = [C[0], C[1] - hq], D2 = [D[0], D[1] - hq];
    flaeche('grund', [A, B, C]); flaeche('kante', [A, C, C2]);
    linie([A, B, C, C2, D2, A2, A]); linie([A2, B2, C2]); linie([B, B2]);
    linie([A, D, C], true); linie([D, D2], true); linie([A, C], true); linie([A, C2], true);
    text(L0('a', 'a'), mitte(A, B), 0, 12); text(L0('b', 'b'), mitte(B, C), 13, 6); text(L0('c', 'c'), mitte(C, C2), 13); text(L0('d', 'd'), mitte(A, C), 4, 12);
    text(L0('e', 'e'), mitte(A, C2), -6, -9); text(L0('ep', 'ε'), A, 42, -17);
  } else if (art === 'prisma') {
    var Ap = [40, 178], Bp = [190, 178], Cp = [115, 72], dp = [70, -46];
    var Ep = [Ap[0] + dp[0], Ap[1] + dp[1]], Fp = [Bp[0] + dp[0], Bp[1] + dp[1]], Gp = [Cp[0] + dp[0], Cp[1] + dp[1]], Hp = [Cp[0], Ap[1]];
    linie([Ap, Bp, Cp, Ap]); linie([Bp, Fp, Gp, Cp]); linie([Ap, Ep, Fp], true); linie([Ep, Gp], true); linie([Cp, Hp], true);
    text(L0('c', 'c'), mitte(Ap, Bp), 0, 14); text(L0('a', 'a'), mitte(Bp, Cp), -4, 0); text(L0('b', 'b'), mitte(Cp, Ap), -6, -2);
    x.textAlign = 'left'; text(L0('H', 'H'), mitte(Bp, Fp), 8, 8); text(L0('h', 'hc'), mitte(Cp, Hp), 5, 0); x.textAlign = 'center';
    text('A', Ap, -10, 10); text('B', Bp, 10, 10); text('C', Cp, 0, -10);
  } else if (art === 'rechtwinklig' || art === 'dreieck') {
    var gw = (geo && geo.w) || {}, lab = (geo && geo.l) || {}, nm = (geo && geo.nm) || {}, vt = (geo && geo.vt) || ['A', 'B', 'C'];
    var G = dreieckGeo(art, gw);
    var pt = [G.A, G.B, G.C], minX = Math.min(G.A[0], G.B[0], G.C[0]), maxX = Math.max(G.A[0], G.B[0], G.C[0]), maxY = Math.max(G.A[1], G.B[1], G.C[1]);
    var bw = maxX - minX, bh = maxY, xf = 1, yf = 1;
    if (bh < 0.2 * bw) yf = 0.2 * bw / bh; else if (bw < 0.2 * bh) xf = 0.2 * bh / bw;   // grobe Skizze: nie zu flach
    var sk = Math.min(225 / (bw * xf), 118 / (bh * yf));
    var ox = (300 - bw * xf * sk) / 2, unt = 166;
    var m = function (q) { return [ox + (q[0] - minX) * xf * sk, unt - q[1] * yf * sk]; };
    var VA = m(G.A), VB = m(G.B), VC = m(G.C), Z = [(VA[0] + VB[0] + VC[0]) / 3, (VA[1] + VB[1] + VC[1]) / 3];
    var aussen = function (q, d) { var vx = q[0] - Z[0], vy = q[1] - Z[1], l = Math.hypot(vx, vy) || 1; return [q[0] + vx / l * d, q[1] + vy / l * d]; };
    var innen = function (q, d) { return aussen(q, -d); };
    var D = null;
    if (art === 'dreieck' && VC[0] > VA[0] + 6 && VC[0] < VB[0] - 6) D = [VC[0], VA[1]];
    flaeche('kante', [VA, VB, VC]);
    if (D) { flaeche('hoehe1', [VA, D, VC]); flaeche('hoehe2', [D, VB, VC]); }
    linie([VA, VB, VC, VA]);
    var ecke = function (q, r1, r2) {   // rechter Winkel bei q zwischen den Richtungen zu r1 und r2
      var u = [r1[0] - q[0], r1[1] - q[1]], v = [r2[0] - q[0], r2[1] - q[1]], lu = Math.hypot(u[0], u[1]) || 1, lv = Math.hypot(v[0], v[1]) || 1;
      u = [u[0] / lu * 8, u[1] / lu * 8]; v = [v[0] / lv * 8, v[1] / lv * 8];
      linie([[q[0] + u[0], q[1] + u[1]], [q[0] + u[0] + v[0], q[1] + u[1] + v[1]], [q[0] + v[0], q[1] + v[1]]]);
    };
    if (art === 'rechtwinklig') ecke(VC, VA, VB);
    if (D) {
      linie([VC, D], true); ecke(D, VA, VC);
      x.textAlign = 'right'; text(lab.hc || nm.hc || 'hc', [VC[0], VC[1] + 0.62 * (D[1] - VC[1])], -7, 0); x.textAlign = 'center';
      text(lab.p || 'p', mitte(VA, D), 0, 14); text(lab.q || 'q', mitte(D, VB), 0, 14);
    }
    // Beschriftung ohne Überdeckung: steile Seiten links/rechts ausrichten, flache darüber/darunter
    var seite = function (zeile, p1, p2, d) {
      var mp = mitte(p1, p2), tx = p2[0] - p1[0], ty = p2[1] - p1[1], l = Math.hypot(tx, ty) || 1, nx = -ty / l, ny = tx / l;
      if ((mp[0] - Z[0]) * nx + (mp[1] - Z[1]) * ny < 0) { nx = -nx; ny = -ny; }       // Normale zeigt nach außen
      var seitlich = Math.abs(nx) > 0.35;
      x.textAlign = seitlich ? (nx > 0 ? 'left' : 'right') : 'center';
      x.fillStyle = '#000'; halo(zeile, mp[0] + nx * (seitlich ? 8 : 0), mp[1] + ny * (seitlich ? 4 : d));
      x.textAlign = 'center';
    };
    seite(lab.a || nm.a || 'a', VB, VC, 25); seite(lab.b || nm.b || 'b', VA, VC, 18);
    var cm = mitte(VA, VB), cs = lab.c || nm.c || 'c';
    if (Math.abs(VA[1] - VB[1]) < 2) text(cs, [cm[0], cm[1] + (D ? 29 : 26)]); else seite(cs, VA, VB, 20);
    var wink = function (q, zeile) {
      x.fillStyle = '#000';
      if (q[1] < Z[1] - 12) { x.textAlign = 'center'; halo(zeile, q[0] + (q[0] < Z[0] - 5 ? 22 : q[0] > Z[0] + 5 ? -22 : 0), q[1] + 22); }
      else { x.textAlign = q[0] < Z[0] ? 'left' : 'right'; halo(zeile, q[0] + (q[0] < Z[0] ? 14 : -14), q[1] - 11); }
      x.textAlign = 'center';
    };
    wink(VA, lab.al || nm.al || 'α'); wink(VB, lab.be || nm.be || 'β');
    if (art === 'dreieck') wink(VC, lab.ga || nm.ga || 'γ');
    text(vt[0], aussen(VA, 11)); text(vt[1], aussen(VB, 11)); text(vt[2], aussen(VC, 11));
    if (geo && geo.hinweis) { x.fillStyle = '#b00020'; x.font = '11px Arial, sans-serif'; halo(geo.hinweis, 150, 200); }
  } else {
    var oben = 50, unten = 170;
    if (art === 'kugel') {
      x.beginPath(); x.arc(150, 105, 85, 0, 7); x.stroke();
      x.setLineDash([5, 4]); x.beginPath(); x.ellipse(150, 105, 85, 28, 0, 0, 7); x.stroke(); x.setLineDash([]);
      linie([[150, 105], [235, 105]]); text(L0('r', 'r'), [192, 95]);
    } else {
      var rz = verh(gw0.h, gw0.r, 0.3, 3, 1.4), RZ = Math.min(95, 125 / rz), HZ = RZ * rz;
      var o2 = 172 - HZ, u2 = 172;
      x.beginPath(); x.ellipse(150, o2, RZ, RZ * 0.3, 0, 0, 7); x.stroke();
      x.beginPath(); x.ellipse(150, u2, RZ, RZ * 0.3, 0, 0, Math.PI); x.stroke();
      linie([[150 - RZ, o2], [150 - RZ, u2]]); linie([[150 + RZ, o2], [150 + RZ, u2]]); linie([[150, u2], [150 + RZ, u2]], true);
      x.textAlign = 'left'; text(L0('h', 'h'), [150 + RZ + 6, (o2 + u2) / 2]); x.textAlign = 'center'; text(L0('r', 'r'), [150 + RZ / 2, u2 - 9]);
    }
  }
}

/* ---------- Oberfläche ---------- */
var kasten = null;
function el(t, a, inhalt) {
  var e = document.createElement(t);
  Object.keys(a || {}).forEach(function (k) { e.setAttribute(k, a[k]); });
  if (inhalt !== undefined) e.textContent = inhalt;
  return e;
}
// Funktionsgraph mit Achsen, Kurve und besonderen Punkten (S, N, H, T, W)
function zeichneGraph(c, g) {
  var x = c.getContext('2d'), W = c.width, H = c.height;
  x.clearRect(0, 0, W, H);
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  var f = function (t) { var v = 0; for (var i = g.koef.length - 1; i >= 0; i--) v = v * t + g.koef[i]; return v; };
  var xs = g.punkte.map(function (p) { return p.x; }).concat([0]);
  var lo = Math.min.apply(null, xs), hi = Math.max.apply(null, xs);
  var span = Math.max(hi - lo, 2);
  var x0 = lo - span * 0.45 - 0.5, x1 = hi + span * 0.45 + 0.5;
  var i, t;
  // Bei schnell wachsenden Funktionen den Bereich an den besonderen Punkten ausrichten
  var pyv = g.punkte.map(function (p) { return p.y; }).concat([0]);
  var ylo = Math.min.apply(null, pyv), yhi = Math.max.apply(null, pyv), ys2 = Math.max(yhi - ylo, 2);
  var y0 = ylo - ys2 * 0.6, y1 = yhi + ys2 * 0.6;
  var m = 28, px = function (u) { return m + (u - x0) / (x1 - x0) * (W - 2 * m); }, py = function (v) { return H - m - (v - y0) / (y1 - y0) * (H - 2 * m); };
  x.lineWidth = 1; x.strokeStyle = '#ddd'; x.fillStyle = '#555'; x.font = '15px Arial'; x.textAlign = 'center';
  var schritt = function (a, b) { var r = (b - a) / 6, e = Math.pow(10, Math.floor(Math.log10(r))), n = r / e; return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * e; };
  var sx = schritt(x0, x1), sy = schritt(y0, y1), v;
  for (v = Math.ceil(x0 / sx) * sx; v <= x1; v += sx) { x.beginPath(); x.moveTo(px(v), m / 2); x.lineTo(px(v), H - m / 2); x.stroke(); if (Math.abs(v) > 1e-9) x.fillText(String(+v.toFixed(6)).replace('.', ','), px(v), Math.min(Math.max(py(0), m) + 15, H - 4)); }
  x.textAlign = 'left';
  for (v = Math.ceil(y0 / sy) * sy; v <= y1; v += sy) { x.beginPath(); x.moveTo(m / 2, py(v)); x.lineTo(W - m / 2, py(v)); x.stroke(); if (Math.abs(v) > 1e-9) x.fillText(String(+v.toFixed(6)).replace('.', ','), Math.min(Math.max(px(0), m / 2) + 4, W - 40), py(v) - 3); }
  x.strokeStyle = '#222'; x.lineWidth = 2;
  x.beginPath(); x.moveTo(m / 2, py(0)); x.lineTo(W - m / 2, py(0)); x.moveTo(px(0), m / 2); x.lineTo(px(0), H - m / 2); x.stroke();
  x.save(); x.beginPath(); x.rect(m / 2, m / 2, W - m, H - m); x.clip();
  x.strokeStyle = '#1558d6'; x.lineWidth = 3; x.beginPath();
  for (i = 0; i <= 240; i++) { t = x0 + (x1 - x0) * i / 240; var yy = py(f(t)); if (i) x.lineTo(px(t), yy); else x.moveTo(px(t), yy); }
  x.stroke(); x.restore();
  var farbe = { S: '#b36b00', N: '#0a7a2a', H: '#c4122f', T: '#6a1fb0', W: '#d1007a' };
  x.font = 'bold 16px Arial'; x.textAlign = 'center';
  var orte = {};
  g.punkte.forEach(function (p) {
    var key = p.x.toFixed(6) + '|' + p.y.toFixed(6);
    if (!orte[key]) orte[key] = { x: p.x, y: p.y, t: [] };
    if (orte[key].t.indexOf(p.t) < 0) orte[key].t.push(p.t);
  });
  Object.keys(orte).forEach(function (key) {
    var o = orte[key];
    x.fillStyle = farbe[o.t[o.t.length - 1]] || '#000';
    x.beginPath(); x.arc(px(o.x), py(o.y), 5, 0, 7); x.fill();
    x.textAlign = 'left';
    x.fillText(o.t.join(' '), px(o.x) + 8, py(o.y) - 8);
  });
}
// Welche gezeichnete Form gehört zu welchem Rechner-Körper (für „Maße eintragen“)
var ZUORDNUNG = {
  pyramide: { art: 'pyramide', n: 4 }, pyramide3: { art: 'pyramide', n: 3 }, pyramide5: { art: 'pyramide', n: 5 }, pyramide6: { art: 'pyramide', n: 6 }, pyramide7: { art: 'pyramide', n: 7 },
  pyramide8: { art: 'pyramide', n: 8 }, pyramide9: { art: 'pyramide', n: 9 }, pyramide10: { art: 'pyramide', n: 10 }, pyramide11: { art: 'pyramide', n: 11 }, pyramide12: { art: 'pyramide', n: 12 }, wuerfel: { art: 'quader', gleich: ['a', 'b', 'c'] }, quader: { art: 'quader' },
  zylinder: { art: 'zylinder' }, kegel: { art: 'kegel' }, kugel: { art: 'kugel' }, dreieck: { art: 'dreieck' }, prisma: { art: 'prisma' }, rechtwinklig: { art: 'rechtwinklig' }
};
var EINHEITEN = ['cm', 'mm', 'dm', 'm', 'km', 'ohne'];
function oeffne(insHeft, holeZeilen) {
  if (kasten) { kasten.insHeft = insHeft; kasten.holeZeilen = holeZeilen; kasten.vorbelegen(null); kasten.show(); kasten.blattPruefen(); return; }
  var stil = el('style', {}, '#rechner{position:fixed;z-index:5;margin:0;inset:auto 8px 8px auto;width:min(420px,calc(100vw - 16px));max-height:min(85dvh,calc(100dvh - 16px));overflow:auto;padding:12px;border:1px solid #777;border-radius:12px;background:#fff;color:#111;box-shadow:0 6px 24px rgba(0,0,0,.35);font:13px Verdana,sans-serif}' +
    '#rechner h2{font-size:16px;margin:0 0 8px;display:flex;justify-content:space-between;align-items:center}#rechner select,#rechner input{font:16px Verdana,sans-serif;max-width:100%}' +
    '#rechner canvas{display:block;width:100%;max-width:340px;margin:6px auto}#rechner .felder{display:grid;grid-template-columns:1fr 1fr;gap:6px}' +
    '#rechner .felder label{display:flex;flex-direction:column;font-size:11px;gap:2px;align-items:stretch;justify-content:flex-end}#rechner .felder input{width:100%;padding:4px 6px;border:1px solid #999;border-radius:6px}' +
    '#rechner .felder input.da{background:#dcf5dc;border-color:#14823c}#rechner ol{padding-left:20px}#rechner li{margin:8px 0}#rechner .formel{font:15px Arial,sans-serif;margin-top:3px}#rechner .warnung{color:#b00020}' +
    '#rechner .term input{width:100%;box-sizing:border-box;padding:8px;border:1px solid #888;border-radius:8px;font-size:17px}#rechner .symbole{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}#rechner .symbole button{min-width:36px;padding:6px 4px}' +
    '#rechner .erg{font:bold 16px Arial,sans-serif;color:#0a5a2a;margin:8px 0}#rechner .pruef{display:flex;gap:6px;margin:6px 0}#rechner .pruef input{flex:1;min-width:0;box-sizing:border-box;padding:8px;border:1px solid #888;border-radius:8px;font-size:16px}' +
    '#rechner .pruefErg{margin:6px 0;padding:6px 8px;border-radius:8px;font-size:13px;line-height:1.4}#rechner .pruefErg.ok{background:#dcf5dc;color:#0a5a2a}#rechner .pruefErg.nein{background:#fde4e4;color:#a00018}' +
    '#rechner .leiste{flex-wrap:wrap;overflow:visible;margin:8px 0}@media print{#rechner{display:none!important}}');
  document.head.appendChild(stil);
  kasten = el('dialog', { id: 'rechner', 'aria-label': 'Rechner' });
  kasten.insHeft = insHeft;
  kasten.holeZeilen = holeZeilen;
  var titel = el('h2', {}, '🧮 Rechner');
  var zu = el('button', { type: 'button', 'aria-label': 'Schließen' }, '✕');
  titel.appendChild(zu);
  var art = el('select', { id: 'rArt', 'aria-label': 'Aufgabenart' });
  art.appendChild(el('option', { value: 'rechnen' }, 'Rechnen: Brüche, Terme, Gleichungen'));
  Object.keys(KOERPER).forEach(function (k) { art.appendChild(el('option', { value: k }, KOERPER[k].name)); });
  var nWahl = el('select', { id: 'rN', 'aria-label': 'Anzahl der Ecken' });
  [[3, 'dreiseitig'], [4, 'quadratisch'], [5, 'fünfseitig'], [6, 'sechsseitig'], [7, 'siebenseitig'], [8, 'achtseitig'], [9, 'neunseitig'], [10, 'zehnseitig'], [11, 'elfseitig'], [12, 'zwölfseitig']].forEach(function (o) { nWahl.appendChild(el('option', { value: o[0] }, o[1])); });
  nWahl.value = '4';
  var hWahl = el('select', { id: 'rHoehe', 'aria-label': 'Höhe einzeichnen auf Seite' });
  [[0, 'Höhe auf a (ha)'], [1, 'Höhe auf b (hb)'], [2, 'Höhe auf c (hc)']].forEach(function (o) { hWahl.appendChild(el('option', { value: o[0] }, o[1])); });
  hWahl.value = '2';
  var einheit = el('select', { id: 'rEinheit', 'aria-label': 'Längeneinheit' });
  EINHEITEN.forEach(function (u) { einheit.appendChild(el('option', { value: u }, u === 'ohne' ? 'ohne Einheit' : u)); });
  var bild = el('canvas', { width: 600, height: 420 });
  var hinweis = el('p', {});
  var felder = el('div', { class: 'felder' });
  var zielZeile = el('p', {}, 'Gesucht: ');
  var ziel = el('select', { id: 'rZiel' });
  zielZeile.appendChild(ziel);
  // Rechnen-Modus: Term eintippen oder vom Blatt holen
  var termBox = el('div', { class: 'term' });
  var term = el('input', { id: 'rTerm', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'z. B.  3/4 + 2/3   oder   2x + 3 = 11', 'aria-label': 'Rechnung oder Gleichung' });
  var symbole = el('div', { class: 'symbole' });
  ['x', 'y', '²', '³', '^', '(', ')', '·', ':', '/', '=', '√', ';', '−'].forEach(function (z) {
    var b = el('button', { type: 'button' }, z);
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); });
    b.onclick = function () { term.focus(); term.setRangeText(z, term.selectionStart, term.selectionEnd, 'end'); zurueck(); };
    symbole.appendChild(b);
  });
  var blattKnopf = el('button', { type: 'button', id: 'rBlatt' }, '📄 Vom Blatt holen');
  symbole.appendChild(blattKnopf);
  var pruefBox = el('div', { class: 'pruef' });
  var antwort = el('input', { id: 'rAntwort', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'Mein Ergebnis, z. B.  x = 3   oder   5/6', 'aria-label': 'Mein Ergebnis' });
  var pruefKnopf = el('button', { type: 'button', id: 'rPruefen' }, '✔ Prüfen');
  pruefBox.appendChild(antwort); pruefBox.appendChild(pruefKnopf);
  var pruefErg = el('div', { class: 'pruefErg', id: 'rPruefErg', role: 'status' });
  pruefErg.style.display = 'none';
  var graph = el('canvas', { id: 'rGraph', width: 600, height: 420 });
  graph.style.display = 'none';
  termBox.appendChild(term); termBox.appendChild(symbole); termBox.appendChild(pruefBox); termBox.appendChild(pruefErg);
  var knoepfe = el('div', { class: 'leiste' });
  var tipp = el('button', { type: 'button', id: 'rTipp' }, '💡 Nächster Tipp');
  var alles = el('button', { type: 'button', id: 'rAlles' }, 'Alles zeigen');
  var heft = el('button', { type: 'button', id: 'rHeft' }, 'Ins Heft schreiben');
  var leeren = el('button', { type: 'button' }, 'Neu');
  [tipp, alles, heft, leeren].forEach(function (b) { knoepfe.appendChild(b); });
  var meldung = el('p', { class: 'warnung', role: 'alert' });
  var liste = el('ol');
  var erg = el('p', { class: 'erg' });
  [titel, art, document.createTextNode(' '), nWahl, hWahl, document.createTextNode(' '), einheit, bild, hinweis, termBox, felder, zielZeile, knoepfe, meldung, graph, liste, erg].forEach(function (e) { kasten.appendChild(e); });
  document.body.appendChild(kasten);

  var k, stufe = 0, blattNr = -1, schilder = [], gleichIds = null;   // je Schritt zwei Stufen: erst der Tipp, dann die Rechnung
  function rechnen() { return art.value === 'rechnen'; }
  function einhU(e) {
    if (e === '°') return '°';
    return einheit.value === 'ohne' ? '' : e.replace('cm', einheit.value);
  }
  function mitEinheit(id, v) { var e = einhU(k.info[id].einheit); return zahl(v) + (e === '°' ? '°' : e ? ' ' + e : ''); }
  function neuerKoerper() {
    var rw = rechnen();
    nWahl.style.display = !rw && KOERPER[art.value].mitN ? '' : 'none';
    hWahl.style.display = !rw && KOERPER[art.value].mitH ? '' : 'none';
    einheit.style.display = bild.style.display = felder.style.display = zielZeile.style.display = rw ? 'none' : '';
    termBox.style.display = rw ? '' : 'none';
    hinweis.textContent = rw ? 'Schreib die Aufgabe hier hin oder hol sie vom Blatt (getippter Text, Handschrift kann ich nicht lesen). Geht: Brüche, Wurzeln, Gleichungen, Gleichungssysteme (mit ; trennen) und Funktionen wie f(x)=x²−4x+3.'
      : 'Trag ein, was gegeben ist. Die Skizze passt sich grob an: eine längere Seite wird länger gezeichnet.';
    felder.textContent = '';
    ziel.textContent = '';
    schilder = [];
    if (!rw) {
      var def = KOERPER[art.value];
      k = def.baue(def.mitH ? Number(hWahl.value) : Number(nWahl.value));
      ziel.appendChild(el('option', { value: '' }, 'alles, was geht'));
      Object.keys(k.info).forEach(function (id) {
        if (k.fest && id in k.fest) return;
        var i = k.info[id];
        var l = el('label', {}), t = el('span', {});
        l.appendChild(t);
        var feld = el('input', { 'data-id': id, inputmode: 'decimal', autocomplete: 'off' });
        feld.oninput = function () { feld.classList.toggle('da', !!feld.value.trim()); zurueck(); };
        l.appendChild(feld);
        felder.appendChild(l);
        schilder.push(function () { var u = einhU(i.einheit); t.textContent = i.zeichen + ' – ' + i.name + (u ? ' (' + u + ')' : ''); });
        ziel.appendChild(el('option', { value: id }, i.zeichen + ' – ' + i.name));
      });
      schilder.forEach(function (f) { f(); });
    }
    zurueck();
    if (rw) blattPruefen();
  }
  function zeichne(marke, offen) {
    if (rechnen()) return;
    var geo = null;
    try { geo = geoDaten(offen); } catch (e) { geo = null; }
    skizze(bild, art.value, Number(nWahl.value), marke, geo);
  }
  function zurueck() {
    stufe = 0;
    liste.textContent = '';
    meldung.textContent = '';
    erg.textContent = '';
    pruefErg.style.display = 'none'; pruefErg.textContent = '';
    graph.style.display = 'none';
    zeichne(null, []);
  }
  // Maße für die Skizze: alles, was sich aus den Eingaben ergibt
  function geoDaten(offen) {
    if (['rechtwinklig', 'dreieck', 'pyramide', 'kegel', 'zylinder', 'quader', 'kugel', 'prisma'].indexOf(art.value) < 0) return null;
    var e = eingaben();
    if (e.falsch) return null;
    var l = loese(k, e.werte), w = l.widerspruch ? e.werte : l.werte, lab = {};
    Object.keys(e.werte).forEach(function (id) { lab[id] = k.z(id) + ' = ' + mitEinheit(id, e.werte[id]); });
    (offen || []).forEach(function (s) { lab[s.regel.out] = k.z(s.regel.out) + ' = ' + mitEinheit(s.regel.out, s.wert); });
    var geo = { w: w, l: lab, hinweis: l.widerspruch ? 'Die Angaben passen nicht zusammen' : '' };
    if (art.value === 'dreieck' && k.basis !== undefined) {
      // Die Skizze zeichnet die Grundseite immer unten; hier wird auf die gewählte Seite umgerechnet
      var S3 = ['a', 'b', 'c'], W3 = ['al', 'be', 'ga'], b0 = k.basis, li = (b0 + 1) % 3, re = (b0 + 2) % 3;
      var kan = { a: S3[li], b: S3[re], c: S3[b0], al: W3[li], be: W3[re], ga: W3[b0], hc: 'h', p: 'p', q: 'q' };
      geo = { w: {}, l: {}, nm: {}, vt: ['ABC'[li], 'ABC'[re], 'ABC'[b0]], hinweis: geo.hinweis };
      Object.keys(kan).forEach(function (kk) {
        if (w[kan[kk]] !== undefined) geo.w[kk] = w[kan[kk]];
        if (lab[kan[kk]]) geo.l[kk] = lab[kan[kk]];
        geo.nm[kk] = k.z(kan[kk]);
      });
    }
    return geo;
  }
  function eingaben() {
    var g = {}, falsch = null;
    felder.querySelectorAll('input').forEach(function (f) {
      var t = f.value.trim().replace(',', '.').replace(/\s*(°|(mm|cm|dm|km|m)[²³23]?)$/, '');
      if (!t) return;
      var v = Number(t), id = f.dataset.id;
      if (!(v > 0) || !isFinite(v) || (k.info[id].einheit === '°' && v >= 180)) falsch = k.info[id].zeichen;
      else g[id] = v;
    });
    if (gleichIds && !falsch) {   // Würfel: alle Kanten gleich lang
      var v0 = null;
      gleichIds.forEach(function (id) { if (v0 === null && id in g) v0 = g[id]; });
      if (v0 !== null) gleichIds.forEach(function (id) { if (!(id in g)) g[id] = v0; });
    }
    return { werte: g, falsch: falsch };
  }
  // Welche Angabe müsste man ändern? Jeden Wert einmal weglassen und aus den übrigen nachrechnen.
  function konfliktText(gegeben) {
    var treffer = [];
    Object.keys(gegeben).forEach(function (id) {
      var rest = Object.assign({}, gegeben);
      delete rest[id];
      var v = loese(k, rest).werte[id];
      if (v !== undefined && Math.abs(v - gegeben[id]) > Math.max(0.05, 0.015 * gegeben[id])) treffer.push(k.z(id) + ' ≈ ' + mitEinheit(id, v) + ' (statt ' + mitEinheit(id, gegeben[id]) + ')');
    });
    if (!treffer.length) return 'Diese Angaben passen nicht zusammen. Prüf deine Werte (z. B. ist eine Kathete länger als die Hypotenuse?).';
    return 'Diese Angaben passen nicht zusammen. Aus den jeweils anderen Werten würde folgen: ' + treffer.slice(0, 4).join(';  ') + '. Ändere einen davon.';
  }
  function rechne() {
    meldung.textContent = '';
    if (rechnen()) {
      if (!window.Algebra) { meldung.textContent = 'Das Rechenmodul konnte nicht geladen werden.'; return null; }
      var a = Algebra.berechne(term.value);
      if (a.fehler) { meldung.textContent = a.fehler; return null; }
      if (!a.schritte.length) { meldung.textContent = 'Da gibt es nichts zu rechnen. Der Wert ist ' + a.ergebnis + '.'; return null; }
      return { alg: true, weg: a.schritte, ergebnis: a.ergebnis, text: term.value.trim(), graph: a.graph };
    }
    var e = eingaben();
    if (e.falsch) { meldung.textContent = 'Der Wert bei ' + e.falsch + ' ist keine passende Zahl.'; return null; }
    if (!Object.keys(e.werte).length) { meldung.textContent = 'Trag zuerst ein, was gegeben ist.'; return null; }
    var l = loese(k, e.werte), z = ziel.value;
    if (l.widerspruch) { meldung.textContent = konfliktText(e.werte); return null; }
    var ssa = art.value === 'dreieck' && Object.keys(e.werte).length === 3 && !l.schritte.length;
    if (z && z in e.werte) { meldung.textContent = k.info[z].zeichen + ' hast du schon als gegeben eingetragen.'; return null; }
    var weg = z ? wegZu(l.schritte, z) : l.schritte;
    if (!weg.length) {
      var f = z ? fehlt(k, e.werte, z).map(function (x) { return k.info[x].zeichen; }) : [];
      if (ssa) { meldung.textContent = 'Zwei Seiten und ein Winkel, der nicht dazwischen liegt: Dafür gibt es oft zwei Lösungen. Gib eine weitere Angabe ein, zum Beispiel einen zweiten Winkel.'; return null; }
      meldung.textContent = 'Damit komme ich noch nicht weiter.' + (f.length ? ' Es hilft eine weitere Angabe, zum Beispiel: ' + f.join(', ') + '.' : ' Es fehlt noch mindestens eine Angabe.');
      return null;
    }
    return { weg: weg, werte: l.werte };
  }
  function idee(s) { return s.regel ? s.regel.idee : s.idee; }
  function zeilen(s, werte) {
    if (!s.regel) return s.zeilen;
    return [s.regel.formel, k.z(s.regel.out) + ' = ' + s.regel.rechnung(werte) + ' ≈ ' + mitEinheit(s.regel.out, s.wert)];
  }
  function zeige(r) {
    liste.textContent = '';
    var marke = null, offen = [];
    r.weg.slice(0, Math.ceil(stufe / 2)).forEach(function (s, i) {
      var li = el('li', {}, idee(s));
      if (stufe >= 2 * i + 2) { zeilen(s, r.werte).forEach(function (z) { li.appendChild(el('div', { class: 'formel' }, z)); }); if (s.regel) offen.push(s); }
      liste.appendChild(li);
      marke = s.regel ? s.regel.dreieck || null : null;
    });
    zeichne(marke, offen);
    var fertig = stufe >= 2 * r.weg.length;
    erg.textContent = r.alg && fertig ? 'Ergebnis: ' + r.ergebnis : '';
    if (r.alg && r.graph && fertig) { graph.style.display = ''; zeichneGraph(graph, r.graph); } else graph.style.display = 'none';
    if (fertig && !r.alg) meldung.textContent = ziel.value ? '' : 'Mehr lässt sich aus diesen Angaben nicht berechnen.';
    if (liste.lastChild) liste.lastChild.scrollIntoView({ block: 'nearest' });
  }
  function pruefen() {
    meldung.textContent = '';
    if (!window.Algebra) return;
    if (!term.value.trim()) { meldung.textContent = 'Schreib oben erst die Aufgabe hin.'; return; }
    if (!antwort.value.trim()) { meldung.textContent = 'Schreib in das Feld dein Ergebnis.'; return; }
    var p = Algebra.pruefe(term.value, antwort.value);
    pruefErg.className = 'pruefErg ' + (p.ok ? 'ok' : 'nein');
    pruefErg.textContent = '';
    p.zeilen.forEach(function (z, i) { var d = el('div', {}, (i === 0 ? (p.ok ? '✅ ' : '❌ ') : '') + z); if (i === 0) d.style.fontWeight = 'bold'; pruefErg.appendChild(d); });
    pruefErg.style.display = '';
  }
  pruefKnopf.onclick = pruefen;
  antwort.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); pruefen(); } };
  antwort.oninput = function () { pruefErg.style.display = 'none'; };
  tipp.onclick = function () { var r = rechne(); if (!r) return; stufe = Math.min(stufe + 1, 2 * r.weg.length); zeige(r); };
  alles.onclick = function () { var r = rechne(); if (!r) return; stufe = 2 * r.weg.length; zeige(r); };
  // Schreibt Gegebenes und die schon aufgedeckten Rechnungen ins Heft
  heft.onclick = function () {
    var r = rechne();
    if (!r) return;
    var anzahl = Math.floor(stufe / 2);
    if (!anzahl) { meldung.textContent = 'Deck zuerst mindestens eine Rechnung auf.'; return; }
    var text;
    if (r.alg) text = ['Aufgabe: ' + r.text];
    else {
      var e = eingaben().werte;
      text = ['Gegeben: ' + Object.keys(e).map(function (x) { return k.z(x) + ' = ' + mitEinheit(x, e[x]); }).join(';  ')];
    }
    r.weg.slice(0, anzahl).forEach(function (s) { text = text.concat(zeilen(s, r.werte)); });
    if (r.alg && anzahl >= r.weg.length) text.push('Ergebnis: ' + r.ergebnis);
    kasten.insHeft(text);
    meldung.textContent = 'Steht jetzt im Heft.';
  };
  // Getippte Rechnungen vom Blatt übernehmen (unterste zuerst, jeder Klick die nächste)
  function blattZeilen() {
    var z = typeof kasten.holeZeilen === 'function' ? kasten.holeZeilen() : [];
    return window.Algebra ? z.filter(Algebra.istRechnung) : [];
  }
  function blattHolen() {
    var z = blattZeilen();
    if (!z.length) { meldung.textContent = 'Auf dem Blatt steht keine getippte Rechnung. Schreib sie mit ⌨️ Tastatur aufs Blatt oder tipp sie hier ein. Handschrift kann ich nicht lesen.'; return; }
    blattNr = (blattNr + 1) % z.length;
    term.value = z[blattNr];
    zurueck();
    if (z.length > 1) hinweis.textContent = 'Zeile ' + (blattNr + 1) + ' von ' + z.length + ' vom Blatt. Nochmal tippen für die nächste.';
  }
  function blattPruefen() {
    if (rechnen() && !term.value.trim() && blattZeilen().length) { blattNr = -1; blattHolen(); }
  }
  kasten.blattPruefen = blattPruefen;
  // Vom Heft aus: den Rechner für eine gezeichnete Form öffnen, mit den schon eingetragenen Maßen
  kasten.vorbelegen = function (o) {
    gleichIds = null;
    heft.style.display = blattKnopf.style.display = kasten.insHeft ? '' : 'none';
    if (o && o.term !== undefined) {           // Aufgabe von einer Seite ohne Heft: Rechnung eintragen und lösen
      art.value = 'rechnen';
      neuerKoerper();
      term.value = o.term;
      zurueck();
      if (o.sofort && o.term.trim()) alles.onclick();
      return;
    }
    if (!o) return;
    var z = ZUORDNUNG[o.form];
    if (!z) return;
    gleichIds = z.gleich || null;
    art.value = z.art;
    if (z.n) nWahl.value = String(z.n);
    if (o.einheit) einheit.value = o.einheit;
    neuerKoerper();
    felder.querySelectorAll('input').forEach(function (f) {
      var v = o.werte && o.werte[f.dataset.id];
      if (v) { f.value = v; f.classList.add('da'); }
    });
  };
  blattKnopf.onclick = blattHolen;
  term.oninput = zurueck;
  term.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); alles.onclick(); } };
  leeren.onclick = function () { term.value = ''; blattNr = -1; neuerKoerper(); };
  zu.onclick = function () { kasten.close(); };
  art.onchange = function () { gleichIds = null; neuerKoerper(); };
  nWahl.onchange = neuerKoerper;
  hWahl.onchange = function () { var alt = {}; felder.querySelectorAll('input').forEach(function (f) { alt[f.dataset.id] = f.value; }); neuerKoerper(); felder.querySelectorAll('input').forEach(function (f) { if (alt[f.dataset.id]) { f.value = alt[f.dataset.id]; f.classList.add('da'); } }); zurueck(); };
  einheit.onchange = function () { schilder.forEach(function (f) { f(); }); zurueck(); };
  ziel.onchange = zurueck;
  neuerKoerper();
  kasten.vorbelegen(null);
  kasten.show();
}

// Öffnet den Rechner für eine gezeichnete Form, mit den dort eingetragenen Maßen (o.form, o.werte, o.einheit)
function zeigeFuer(o) {
  oeffne(o.insHeft, o.holeZeilen);
  kasten.vorbelegen(o);
}
// Aus den Maßen einer gezeichneten Form alles Berechenbare ausrechnen (für die Felder an der Zeichnung)
function fuerForm(form, gegeben) {
  var z = ZUORDNUNG[form];
  if (!z) return null;
  var k = KOERPER[z.art].baue(z.n || (z.art === 'dreieck' ? 2 : undefined)), g = {};
  Object.keys(gegeben).forEach(function (id) { if (id in k.info) g[id] = gegeben[id]; });
  if (z.gleich) {
    var v0 = null;
    z.gleich.forEach(function (id) { if (v0 === null && id in g) v0 = g[id]; });
    if (v0 !== null) z.gleich.forEach(function (id) { if (!(id in g)) g[id] = v0; });
  }
  var l = loese(k, g), text = '';
  if (l.widerspruch) {
    var treffer = [];
    Object.keys(g).forEach(function (id) {
      var rest = Object.assign({}, g);
      delete rest[id];
      var v = loese(k, rest).werte[id];
      if (v !== undefined && Math.abs(v - g[id]) > Math.max(0.05, 0.015 * g[id])) treffer.push(k.z(id) + ' ≈ ' + zahl(v) + ' (statt ' + zahl(g[id]) + ')');
    });
    text = 'Diese Maße passen nicht zusammen.' + (treffer.length ? ' Aus den anderen würde folgen: ' + treffer.slice(0, 3).join(';  ') + '.' : '');
  }
  var fest = k.fest || {};
  var werte = {};
  Object.keys(l.werte).forEach(function (id) { if (!(id in fest)) werte[id] = l.werte[id]; });
  return { werte: werte, widerspruch: l.widerspruch, text: text, einheit: function (id) { return k.info[id].einheit; }, zeichen: function (id) { return k.z(id); } };
}
// Rechner ohne Heft öffnen und eine Rechnung gleich lösen
function mitTerm(text) { oeffne(null, null); kasten.vorbelegen({ term: text, sofort: true }); }
window.Rechner = { mitTerm: mitTerm, oeffne: oeffne, zeigeFuer: zeigeFuer, fuerForm: fuerForm, beschriftbar: function (f) { return !!ZUORDNUNG[f]; }, koerper: KOERPER, loese: loese, wegZu: wegZu };
})();
