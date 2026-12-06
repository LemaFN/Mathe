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
    regeln.push({ out: out, ins: ins, f: f, idee: idee, formel: formel, rechnung: rechnung, rang: rang, dreieck: dreieck });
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
  dreieck: { name: 'Beliebiges Dreieck (Sinus-/Kosinussatz)', baue: function () {
    var k = baue([['a', 'a', 'Seite a', L], ['b', 'b', 'Seite b', L], ['c', 'c', 'Seite c', L], ['al', 'α', 'Winkel gegenüber a', W],
      ['be', 'β', 'Winkel gegenüber b', W], ['ga', 'γ', 'Winkel gegenüber c', W], ['A', 'A', 'Flächeninhalt', F]]);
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
      if (r.out in werte || schon[r.out] || !r.ins.every(function (i) { return i in werte; })) return;
      var v = r.f(werte);
      if (gueltig(r.out, v)) { schon[r.out] = true; neu.push({ regel: r, wert: v }); }
    });
    if (!neu.length) break;
    neu.forEach(function (n) { werte[n.regel.out] = n.wert; schritte.push(n); });
  }
  var widerspruch = regeln.some(function (r) {
    if (!(r.out in werte) || !r.ins.every(function (i) { return i in werte; })) return false;
    var v = r.f(werte);
    if (v === null) return false;
    return !isFinite(v) || Math.abs(v - werte[r.out]) > Math.max(0.05, 0.015 * werte[r.out]);
  });
  // Regel anwendbar, Ergebnis aber unmöglich (Wurzel aus Negativem, Kathete > Hypotenuse …)
  var unmoeglich = regeln.some(function (r) {
    if (r.out in werte || !r.ins.every(function (i) { return i in werte; })) return false;
    var v = r.f(werte);
    return v !== null && !gueltig(r.out, v);
  });
  return { werte: werte, schritte: schritte, widerspruch: widerspruch || unmoeglich, unmoeglich: unmoeglich };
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
var FARBEN = { grund: '#9cc7ff', kante: '#ff9d9d', flaeche: '#9fe6a0', mantel: '#ffe066' };
function skizze(c, art, n, marke) {
  var x = c.getContext('2d');
  x.setTransform(c.width / 300, 0, 0, c.width / 300, 0, 0);
  x.clearRect(0, 0, 300, 210);
  x.lineWidth = 1.3; x.strokeStyle = '#222'; x.font = '13px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  function weg(p, zu) { x.beginPath(); p.forEach(function (q, i) { x[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); if (zu) x.closePath(); }
  function linie(p, gestrichelt) { x.setLineDash(gestrichelt ? [5, 4] : []); weg(p); x.stroke(); x.setLineDash([]); }
  function flaeche(m, p) { if (marke !== m) return; x.fillStyle = FARBEN[m]; weg(p, true); x.fill(); }
  function text(t, p, dx, dy) { x.fillStyle = '#000'; x.fillText(t, p[0] + (dx || 0), p[1] + (dy || 0)); }
  function mitte(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
  var M = [150, 160], S = [150, 20];

  if (art === 'pyramide') {
    var ecken = [], versatz = 90 - 180 / n - (n === 4 ? 20 : 0);
    for (var i = 0; i < n; i++) {
      var w = (versatz + i * 360 / n) * GRAD;
      ecken.push([M[0] + 105 * Math.cos(w), M[1] + 38 * Math.sin(w)]);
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
    text('h', mitte(M, S), -9); text('s', mitte(S, P), 11, -4); text('hₛ', mitte(S, Q), -10, 12);
    text('a', mitte(P, R), -4, 13); text('rᵤ', mitte(M, P), 10, -7); text('rᵢ', mitte(M, Q), -11, 5);
    text('α', P, -20, -14); text('S', S, 0, -10); text('M', M, -10, -6);
  } else if (art === 'kegel') {
    var Pk = [255, 160];
    flaeche('kante', [M, Pk, S]);
    x.beginPath(); x.ellipse(M[0], M[1], 105, 34, 0, 0, Math.PI); x.stroke();
    x.setLineDash([5, 4]); x.beginPath(); x.ellipse(M[0], M[1], 105, 34, 0, Math.PI, 2 * Math.PI); x.stroke(); x.setLineDash([]);
    linie([[45, 160], S, Pk]); linie([M, S], true); linie([M, Pk], true);
    text('h', mitte(M, S), -9); text('r', mitte(M, Pk), 0, -9); text('s', mitte(S, Pk), 11, -4); text('α', Pk, -24, -10); text('φ', S, 8, 28);
  } else if (art === 'quader') {
    var A = [50, 180], B = [200, 180], C = [250, 135], D = [100, 135], A2 = [50, 80], B2 = [200, 80], C2 = [250, 35], D2 = [100, 35];
    flaeche('grund', [A, B, C]); flaeche('kante', [A, C, C2]);
    linie([A, B, C, C2, D2, A2, A]); linie([A2, B2, C2]); linie([B, B2]);
    linie([A, D, C], true); linie([D, D2], true); linie([A, C], true); linie([A, C2], true);
    text('a', mitte(A, B), 0, 12); text('b', mitte(B, C), 11, 6); text('c', mitte(C, C2), 11); text('d', mitte(A, C), 18, 4);
    text('e', mitte(A, C2), -6, -9); text('ε', A, 42, -17);
  } else if (art === 'rechtwinklig' || art === 'dreieck') {
    var pa = [30, 170], pb = [270, 170], pc = art === 'dreieck' ? [110, 40] : [107, 62];
    flaeche('kante', [pa, pb, pc]);
    linie([pa, pb, pc, pa]);
    text('c', mitte(pa, pb), 0, 13); text('a', mitte(pb, pc), 8, -9); text('b', mitte(pa, pc), -11, -3);
    text('α', pa, 26, -10); text('β', pb, -30, -10); text('γ', pc, 3, 22);
    text('A', pa, -10, 6); text('B', pb, 10, 6); text('C', pc, 0, -10);
    if (art === 'rechtwinklig') { linie([pc, [pc[0], 170]], true); text('h', [pc[0], 125], 9); }
  } else {
    var oben = 50, unten = 170;
    if (art === 'kugel') {
      x.beginPath(); x.arc(150, 105, 85, 0, 7); x.stroke();
      x.setLineDash([5, 4]); x.beginPath(); x.ellipse(150, 105, 85, 28, 0, 0, 7); x.stroke(); x.setLineDash([]);
      linie([[150, 105], [235, 105]]); text('r', [192, 95]);
    } else {
      x.beginPath(); x.ellipse(150, oben, 80, 24, 0, 0, 7); x.stroke();
      x.beginPath(); x.ellipse(150, unten, 80, 24, 0, 0, Math.PI); x.stroke();
      linie([[70, oben], [70, unten]]); linie([[230, oben], [230, unten]]); linie([[150, unten], [230, unten]], true);
      text('h', [242, 110]); text('r', [190, unten - 9]);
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
function oeffne(insHeft) {
  if (kasten) { kasten.insHeft = insHeft; kasten.show(); return; }
  var stil = el('style', {}, '#rechner{position:fixed;z-index:5;margin:0;inset:auto 8px 8px auto;width:min(420px,calc(100vw - 16px));max-height:min(85dvh,calc(100dvh - 16px));overflow:auto;padding:12px;border:1px solid #777;border-radius:12px;background:#fff;color:#111;box-shadow:0 6px 24px rgba(0,0,0,.35);font:13px Verdana,sans-serif}' +
    '#rechner h2{font-size:16px;margin:0 0 8px;display:flex;justify-content:space-between;align-items:center}#rechner select,#rechner input{font:16px Verdana,sans-serif;max-width:100%}' +
    '#rechner canvas{display:block;width:100%;max-width:340px;margin:6px auto}#rechner .felder{display:grid;grid-template-columns:1fr 1fr;gap:6px}' +
    '#rechner .felder label{display:flex;flex-direction:column;font-size:11px;gap:2px;align-items:stretch;justify-content:flex-end}#rechner .felder input{width:100%;padding:4px 6px;border:1px solid #999;border-radius:6px}' +
    '#rechner .felder input.da{background:#dcf5dc;border-color:#14823c}#rechner ol{padding-left:20px}#rechner li{margin:8px 0}#rechner .formel{font:15px Arial,sans-serif;margin-top:3px}#rechner .warnung{color:#b00020}' +
    '#rechner .leiste{flex-wrap:wrap;overflow:visible;margin:8px 0}@media print{#rechner{display:none!important}}');
  document.head.appendChild(stil);
  kasten = el('dialog', { id: 'rechner', 'aria-label': 'Körper-Rechner' });
  kasten.insHeft = insHeft;
  var titel = el('h2', {}, '🧮 Körper-Rechner');
  var zu = el('button', { type: 'button', 'aria-label': 'Schließen' }, '✕');
  titel.appendChild(zu);
  var art = el('select', { id: 'rArt', 'aria-label': 'Körper' });
  Object.keys(KOERPER).forEach(function (k) { art.appendChild(el('option', { value: k }, KOERPER[k].name)); });
  var nWahl = el('select', { id: 'rN', 'aria-label': 'Anzahl der Ecken' });
  [[3, 'dreiseitig'], [4, 'quadratisch'], [5, 'fünfseitig'], [6, 'sechsseitig'], [8, 'achtseitig']].forEach(function (o) { nWahl.appendChild(el('option', { value: o[0] }, o[1])); });
  nWahl.value = '4';
  var bild = el('canvas', { width: 600, height: 420 });
  var hinweis = el('p', {}, 'Trag ein, was gegeben ist (cm, cm², cm³ oder Grad).');
  var felder = el('div', { class: 'felder' });
  var zielZeile = el('p', {}, 'Gesucht: ');
  var ziel = el('select', { id: 'rZiel' });
  zielZeile.appendChild(ziel);
  var knoepfe = el('div', { class: 'leiste' });
  var tipp = el('button', { type: 'button', id: 'rTipp' }, '💡 Nächster Tipp');
  var alles = el('button', { type: 'button', id: 'rAlles' }, 'Alles zeigen');
  var heft = el('button', { type: 'button', id: 'rHeft' }, 'Ins Heft schreiben');
  var leeren = el('button', { type: 'button' }, 'Neu');
  [tipp, alles, heft, leeren].forEach(function (b) { knoepfe.appendChild(b); });
  var meldung = el('p', { class: 'warnung', role: 'alert' });
  var liste = el('ol');
  [titel, art, document.createTextNode(' '), nWahl, bild, hinweis, felder, zielZeile, knoepfe, meldung, liste].forEach(function (e) { kasten.appendChild(e); });
  document.body.appendChild(kasten);

  var k, stufe = 0;   // je Schritt zwei Stufen: erst der Tipp, dann die Rechnung
  function neuerKoerper() {
    var def = KOERPER[art.value];
    nWahl.style.display = def.mitN ? '' : 'none';
    k = def.baue(Number(nWahl.value));
    felder.textContent = '';
    ziel.textContent = '';
    ziel.appendChild(el('option', { value: '' }, 'alles, was geht'));
    Object.keys(k.info).forEach(function (id) {
      if (k.fest && id in k.fest) return;
      var i = k.info[id];
      var l = el('label', {}, i.zeichen + ' – ' + i.name + ' (' + i.einheit + ')');
      var feld = el('input', { 'data-id': id, inputmode: 'decimal', autocomplete: 'off' });
      feld.oninput = function () { feld.classList.toggle('da', !!feld.value.trim()); zurueck(); };
      l.appendChild(feld);
      felder.appendChild(l);
      ziel.appendChild(el('option', { value: id }, i.zeichen + ' – ' + i.name));
    });
    zurueck();
  }
  function zurueck() {
    stufe = 0;
    liste.textContent = '';
    meldung.textContent = '';
    skizze(bild, art.value, Number(nWahl.value), null);
  }
  function eingaben() {
    var g = {}, falsch = null;
    felder.querySelectorAll('input').forEach(function (f) {
      var t = f.value.trim().replace(',', '.').replace(/\s*(°|cm[²³23]?)$/, '');
      if (!t) return;
      var v = Number(t), id = f.dataset.id;
      if (!(v > 0) || !isFinite(v) || (k.info[id].einheit === '°' && v >= 180)) falsch = k.info[id].zeichen;
      else g[id] = v;
    });
    return { werte: g, falsch: falsch };
  }
  function rechne() {
    meldung.textContent = '';
    var e = eingaben();
    if (e.falsch) { meldung.textContent = 'Der Wert bei ' + e.falsch + ' ist keine passende Zahl.'; return null; }
    if (!Object.keys(e.werte).length) { meldung.textContent = 'Trag zuerst ein, was gegeben ist.'; return null; }
    var l = loese(k, e.werte), z = ziel.value;
    if (l.widerspruch) { meldung.textContent = 'Diese Angaben passen nicht zusammen. Prüf deine Werte (z. B. ist eine Kathete länger als die Hypotenuse?).'; return null; }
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
  function ergebnis(s) { return zahl(s.wert) + (k.info[s.regel.out].einheit === '°' ? '°' : ' ' + k.info[s.regel.out].einheit); }
  function zeilen(s, werte) { return [s.regel.formel, k.z(s.regel.out) + ' = ' + s.regel.rechnung(werte) + ' ≈ ' + ergebnis(s)]; }
  function zeige(r) {
    liste.textContent = '';
    var marke = null;
    r.weg.slice(0, Math.ceil(stufe / 2)).forEach(function (s, i) {
      var li = el('li', {}, s.regel.idee);
      if (stufe >= 2 * i + 2) zeilen(s, r.werte).forEach(function (z) { li.appendChild(el('div', { class: 'formel' }, z)); });
      liste.appendChild(li);
      marke = s.regel.dreieck || null;
    });
    skizze(bild, art.value, Number(nWahl.value), marke);
    if (stufe >= 2 * r.weg.length) meldung.textContent = ziel.value ? '' : 'Mehr lässt sich aus diesen Angaben nicht berechnen.';
    if (liste.lastChild) liste.lastChild.scrollIntoView({ block: 'nearest' });
  }
  tipp.onclick = function () { var r = rechne(); if (!r) return; stufe = Math.min(stufe + 1, 2 * r.weg.length); zeige(r); };
  alles.onclick = function () { var r = rechne(); if (!r) return; stufe = 2 * r.weg.length; zeige(r); };
  // Schreibt Gegebenes und die schon aufgedeckten Rechnungen ins Heft
  heft.onclick = function () {
    var r = rechne();
    if (!r) return;
    var anzahl = Math.floor(stufe / 2);
    if (!anzahl) { meldung.textContent = 'Deck zuerst mindestens eine Rechnung auf.'; return; }
    var e = eingaben().werte;
    var text = ['Gegeben: ' + Object.keys(e).map(function (x) { return k.z(x) + ' = ' + zahl(e[x]) + (k.info[x].einheit === '°' ? '°' : ' ' + k.info[x].einheit); }).join(';  ')];
    r.weg.slice(0, anzahl).forEach(function (s) { text = text.concat(zeilen(s, r.werte)); });
    kasten.insHeft(text);
    meldung.textContent = 'Steht jetzt im Heft.';
  };
  leeren.onclick = neuerKoerper;
  zu.onclick = function () { kasten.close(); };
  art.onchange = neuerKoerper;
  nWahl.onchange = neuerKoerper;
  ziel.onchange = zurueck;
  neuerKoerper();
  kasten.show();
}

window.Rechner = { oeffne: oeffne, koerper: KOERPER, loese: loese, wegZu: wegZu };
})();
