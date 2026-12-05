/* Mathe-Werkzeuge für das Heft: Geometrie, Trigonometrie, Koordinaten, Körper.
 * Eine Form ist wie ein Strich Teil der Seite: {form, g:[Punkte...], farbe, dicke, masse, term}
 * Maße: 1 cm = zwei 5-mm-Kästchen. */
(function () {
'use strict';

var B = 794, H = 1123, CM = B / 210 * 10, GRAD = Math.PI / 180;

function zahl(v) { return (Math.round(v * 10) / 10).toString().replace('.', ','); }
function lang(a, b) { return Math.hypot(b[0] - a[0], b[1] - a[1]); }
function mitte(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
function plus(a, x, y) { return [a[0] + x, a[1] + y]; }

function linie(c, punkte, zu, gestrichelt) {
  c.save();
  if (gestrichelt) c.setLineDash([6, 5]);
  c.beginPath();
  punkte.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); });
  if (zu) c.closePath();
  c.stroke();
  c.restore();
}
function ellipse(c, x, y, rx, ry, von, bis, gestrichelt) {
  if (rx <= 0 || ry <= 0) return;
  c.save();
  if (gestrichelt) c.setLineDash([6, 5]);
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, von, bis);
  c.stroke();
  c.restore();
}
function text(c, t, x, y, groesse) {
  c.font = (groesse || 13) + 'px Arial, Helvetica, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(t, x, y);
}
function punktMarke(c, p) {
  c.beginPath();
  c.arc(p[0], p[1], 2.5, 0, Math.PI * 2);
  c.fill();
}
function pfeilspitze(c, von, nach) {
  var w = Math.atan2(nach[1] - von[1], nach[0] - von[0]);
  linie(c, [plus(nach, -10 * Math.cos(w - 0.4), -10 * Math.sin(w - 0.4)), nach,
            plus(nach, -10 * Math.cos(w + 0.4), -10 * Math.sin(w + 0.4))]);
}
// Beschriftung neben der Mitte einer Strecke, auf der vom Bezugspunkt abgewandten Seite
function anSeite(c, t, a, b, weg) {
  var m = mitte(a, b), n = [-(b[1] - a[1]), b[0] - a[0]], l = Math.hypot(n[0], n[1]) || 1;
  var s = weg && (n[0] * (m[0] - weg[0]) + n[1] * (m[1] - weg[1])) < 0 ? -1 : 1;
  if (!weg && n[1] > 0) s = -1;
  // Bei steilen Seiten braucht der Text seitlich mehr Abstand
  c.font = '13px Arial, Helvetica, sans-serif';
  var weit = 11 + Math.abs(n[0] / l) * c.measureText(t).width / 2;
  text(c, t, m[0] + s * n[0] / l * weit, m[1] + s * n[1] / l * weit);
}
// Winkelbogen bei Punkt s zwischen den Richtungen zu a und b (der kleinere Winkel)
function bogen(c, s, a, b, r, beschriftung) {
  var w1 = Math.atan2(a[1] - s[1], a[0] - s[0]), w2 = Math.atan2(b[1] - s[1], b[0] - s[0]);
  var d = (w2 - w1 + Math.PI * 4) % (Math.PI * 2);
  if (d > Math.PI) { w1 = w2; d = Math.PI * 2 - d; }
  c.beginPath();
  c.arc(s[0], s[1], r, w1, w1 + d);
  c.stroke();
  if (beschriftung) {
    var m = w1 + d / 2;
    text(c, beschriftung, s[0] + (r + 14) * Math.cos(m), s[1] + (r + 14) * Math.sin(m));
  }
}
function kasten(g) {
  return { x: Math.min(g[0], g[2]), y: Math.min(g[1], g[3]), w: Math.abs(g[2] - g[0]), h: Math.abs(g[3] - g[1]) };
}

/* ---------- Funktionsterm lesen (ohne eval) ---------- */
function lies(term) {
  var t = term.toLowerCase().replace(/\s+/g, '').replace(/^(y|f\(x\))=/, '').replace(/,/g, '.')
    .replace(/²/g, '^2').replace(/³/g, '^3').replace(/·/g, '*').replace(/:/g, '/').replace(/−/g, '-');
  var teile = t.match(/\d+(\.\d+)?|sqrt|abs|pi|[x()+\-*\/^√π]|./g) || [], i = 0;
  function fehler() { throw new Error('Diesen Term verstehe ich nicht. Beispiele: 2x+1, x²-4x+3, √(x+2)'); }
  function ist(z) { if (teile[i] === z) { i++; return true; } return false; }
  function summe() {
    var a = produkt();
    for (;;) {
      if (ist('+')) a = (function (l, r) { return function (x) { return l(x) + r(x); }; })(a, produkt());
      else if (ist('-')) a = (function (l, r) { return function (x) { return l(x) - r(x); }; })(a, produkt());
      else return a;
    }
  }
  function produkt() {
    var a = faktor();
    for (;;) {
      if (ist('*')) a = mal(a, faktor());
      else if (ist('/')) a = (function (l, r) { return function (x) { return l(x) / r(x); }; })(a, faktor());
      else if (/^(\d|x|\(|pi|π|√|sqrt|abs)/.test(teile[i] || '')) a = mal(a, potenz());   // 2x, 3(x+1)
      else return a;
    }
  }
  function mal(l, r) { return function (x) { return l(x) * r(x); }; }
  function faktor() {
    if (ist('-')) { var f = faktor(); return function (x) { return -f(x); }; }
    if (ist('+')) return faktor();
    return potenz();
  }
  function potenz() {
    var a = wert();
    if (ist('^')) { var e = faktor(); return function (x) { return Math.pow(a(x), e(x)); }; }
    return a;
  }
  function wert() {
    var z = teile[i++];
    if (z === undefined) fehler();
    if (/^\d/.test(z)) { var n = parseFloat(z); return function () { return n; }; }
    if (z === 'x') return function (x) { return x; };
    if (z === 'pi' || z === 'π') return function () { return Math.PI; };
    if (z === '√' || z === 'sqrt') { var w = wert(); return function (x) { return Math.sqrt(w(x)); }; }
    if (z === 'abs') { var v = wert(); return function (x) { return Math.abs(v(x)); }; }
    if (z === '(') { var s = summe(); if (!ist(')')) fehler(); return s; }
    fehler();
  }
  if (!teile.length || teile.length > 80) fehler();
  var f = summe();
  if (i !== teile.length) fehler();
  return f;
}

/* ---------- Die Formen ---------- */
var F = {
  strecke: function (c, g, s) {
    var a = [g[0], g[1]], b = [g[2], g[3]];
    linie(c, [a, b]); punktMarke(c, a); punktMarke(c, b);
    if (s.masse) anSeite(c, zahl(lang(a, b) / CM) + ' cm', a, b);
  },
  gerade: function (c, g) {
    var a = [g[0], g[1]], b = [g[2], g[3]], l = lang(a, b) || 1, x = (b[0] - a[0]) / l, y = (b[1] - a[1]) / l;
    c.save();
    c.beginPath(); c.rect(0, 0, B, H); c.clip();
    linie(c, [plus(a, -x * 2000, -y * 2000), plus(a, x * 2000, y * 2000)]);
    c.restore();
    punktMarke(c, a); punktMarke(c, b);
  },
  pfeil: function (c, g, s) {
    var a = [g[0], g[1]], b = [g[2], g[3]];
    linie(c, [a, b]); pfeilspitze(c, a, b);
    if (s.masse) anSeite(c, zahl(lang(a, b) / CM) + ' cm', a, b);
  },
  rechteck: function (c, g, s) {
    var k = kasten(g), p = [[k.x, k.y], [k.x + k.w, k.y], [k.x + k.w, k.y + k.h], [k.x, k.y + k.h]];
    linie(c, p, true);
    if (s.masse) {
      var m = [k.x + k.w / 2, k.y + k.h / 2];
      anSeite(c, zahl(k.w / CM) + ' cm', p[3], p[2], m);
      anSeite(c, zahl(k.h / CM) + ' cm', p[1], p[2], [m[0] - 30, m[1]]);
    }
  },
  kreis: function (c, g, s) {
    var m = [g[0], g[1]], r = lang(m, [g[2], g[3]]);
    c.beginPath(); c.arc(m[0], m[1], r, 0, Math.PI * 2); c.stroke();
    punktMarke(c, m);
    if (s.masse) { linie(c, [m, [g[2], g[3]]]); anSeite(c, 'r = ' + zahl(r / CM) + ' cm', m, [g[2], g[3]]); }
  },
  dreieck: function (c, g, s) {
    var p = [[g[0], g[1]], [g[2], g[3]], [g[4], g[5]]];
    var m = [(g[0] + g[2] + g[4]) / 3, (g[1] + g[3] + g[5]) / 3];
    linie(c, p, true);
    p.forEach(function (q, i) {
      var l = lang(m, q) || 1;
      text(c, 'ABC'[i], q[0] + (q[0] - m[0]) / l * 14, q[1] + (q[1] - m[1]) / l * 14, 14);
      if (s.masse) {
        var n = p[(i + 1) % 3];
        anSeite(c, zahl(lang(q, n) / CM) + ' cm', q, n, m);
        var andere = p[(i + 2) % 3];
        var w = Math.acos(Math.max(-1, Math.min(1, ((n[0] - q[0]) * (andere[0] - q[0]) + (n[1] - q[1]) * (andere[1] - q[1])) / ((lang(q, n) * lang(q, andere)) || 1))));
        bogen(c, q, n, andere, 18, zahl(w / GRAD) + '°');
      }
    });
  },
  winkel: function (c, g) {
    var s = [g[0], g[1]], b = [g[2], g[3]], r = lang(s, b), a = [s[0] + r, s[1]];
    linie(c, [a, s, b]); punktMarke(c, s);
    var w = (Math.atan2(s[1] - b[1], b[0] - s[0]) / GRAD + 360) % 360;
    var rb = Math.min(34, r * 0.6);
    c.beginPath(); c.arc(s[0], s[1], rb, 0, -w * GRAD, true); c.stroke();
    text(c, zahl(w) + '°', s[0] + (rb + 18) * Math.cos(-w / 2 * GRAD), s[1] + (rb + 18) * Math.sin(-w / 2 * GRAD));
  },
  rechtwinklig: function (c, g, s) {
    var a = [g[0], g[1]], b = [g[2], g[3]], e = [g[0], g[3]];   // rechter Winkel bei e
    var m = [(a[0] + b[0] + e[0]) / 3, (a[1] + b[1] + e[1]) / 3];
    linie(c, [a, b, e], true);
    var x = Math.sign(b[0] - e[0]) * 12, y = Math.sign(a[1] - e[1]) * 12;
    linie(c, [plus(e, x, 0), plus(e, x, y), plus(e, 0, y)]);
    punktMarke(c, plus(e, x / 2, y / 2));
    bogen(c, b, a, e, 26, 'α');
    anSeite(c, s.masse ? 'a = ' + zahl(lang(a, e) / CM) + ' cm' : 'a', a, e, [m[0] + (e[0] < m[0] ? 20 : -20), m[1]]);
    anSeite(c, s.masse ? 'b = ' + zahl(lang(e, b) / CM) + ' cm' : 'b', e, b, m);
    anSeite(c, s.masse ? 'c = ' + zahl(lang(a, b) / CM) + ' cm' : 'c', a, b, m);
  },
  einheitskreis: function (c, g) {
    var m = [g[0], g[1]], r = lang(m, [g[2], g[3]]), w = Math.atan2(g[3] - g[1], g[2] - g[0]);
    var p = [m[0] + r * Math.cos(w), m[1] + r * Math.sin(w)], f = [p[0], m[1]];
    var ax = [m[0] + r * 1.25, m[1]], ay = [m[0], m[1] - r * 1.25];
    linie(c, [[m[0] - r * 1.25, m[1]], ax]); pfeilspitze(c, m, ax);
    linie(c, [[m[0], m[1] + r * 1.25], ay]); pfeilspitze(c, m, ay);
    c.beginPath(); c.arc(m[0], m[1], r, 0, Math.PI * 2); c.stroke();
    linie(c, [m, p]);
    c.save();
    c.strokeStyle = c.fillStyle = '#c81e1e'; linie(c, [f, p]); anSeite(c, 'sin α', f, p, m);
    c.strokeStyle = c.fillStyle = '#14823c'; linie(c, [m, f]); anSeite(c, 'cos α', m, f, p);
    c.restore();
    bogen(c, m, f[0] === m[0] ? ax : f, p, Math.min(24, r / 3), 'α');
    punktMarke(c, p);
    text(c, '1', m[0] + r + 6, m[1] + 12);
    text(c, '1', m[0] - 8, m[1] - r - 6);
  },
  sinus: function (c, g) { welle(c, g, Math.sin, 'y = sin α'); },
  kosinus: function (c, g) { welle(c, g, Math.cos, 'y = cos α'); },
  koordinaten: function (c, g) {
    var k = kasten(g), ox = g[4], oy = g[5];
    var rechts = [k.x + k.w, oy], oben = [ox, k.y];
    linie(c, [[k.x, oy], rechts]); pfeilspitze(c, [k.x, oy], rechts);
    linie(c, [[ox, k.y + k.h], oben]); pfeilspitze(c, [ox, k.y + k.h], oben);
    var i, x, y;
    for (i = Math.ceil((k.x - ox) / CM); (x = ox + i * CM) < k.x + k.w - 8; i++) {
      if (i) { linie(c, [[x, oy - 3], [x, oy + 3]]); text(c, String(i), x, oy + 11, 10); }
    }
    for (i = Math.ceil((oy - k.y - k.h) / CM); (y = oy - i * CM) > k.y + 8; i++) {
      if (i) { linie(c, [[ox - 3, y], [ox + 3, y]]); text(c, String(i), ox - 10, y, 10); }
    }
    text(c, 'x', k.x + k.w - 4, oy - 10);
    text(c, 'y', ox + 10, k.y + 4);
    text(c, '0', ox - 8, oy + 11, 10);
  },
  funktion: function (c, g, s) {
    var f;
    try { f = lies(s.term); } catch (e) { return; }
    var k = kasten(g), ox = g[4], oy = g[5];
    c.save();
    c.beginPath(); c.rect(k.x, k.y, k.w, k.h); c.clip();
    c.beginPath();
    var offen = false, schild = null;
    for (var px = k.x; px <= k.x + k.w; px += 0.5) {
      var y = f((px - ox) / CM), py = oy - y * CM;
      if (!isFinite(py) || py < k.y - k.h || py > k.y + 2 * k.h) { offen = false; continue; }
      c[offen ? 'lineTo' : 'moveTo'](px, py);
      offen = true;
      if (py > k.y + 14 && py < k.y + k.h - 14) schild = [px, py];
    }
    c.stroke();
    c.restore();
    if (schild) {
      var name = 'y = ' + s.term.replace(/^\s*(y|f\(x\))\s*=\s*/i, '');
      c.font = '13px Arial, Helvetica, sans-serif';
      var halb = c.measureText(name).width / 2;
      text(c, name, Math.max(k.x + halb, Math.min(k.x + k.w - halb, schild[0] + halb + 6)), schild[1] - 4);
    }
  },

  /* Körper im Schrägbild: verdeckte Kanten gestrichelt */
  wuerfel: function (c, g) {
    var k = kasten(g), a = Math.min(k.w, k.h) / 1.35, d = a * 0.35;
    quader(c, [k.x, k.y + d], a, a, d);
  },
  quader: function (c, g) {
    var k = kasten(g), d = Math.min(k.w, k.h) * 0.3;
    quader(c, [k.x, k.y + d], k.w - d, k.h - d, d);
  },
  prisma: function (c, g) {
    var k = kasten(g), d = Math.min(k.w, k.h) * 0.3, w = k.w - d;
    var A = [k.x, k.y + k.h], Bv = [k.x + w, k.y + k.h], C = [k.x + w / 2, k.y + d];
    var E = plus(A, d, -d), Fv = plus(Bv, d, -d), G = plus(C, d, -d);
    linie(c, [A, Bv, C], true);
    linie(c, [Bv, Fv, G, C]);
    linie(c, [A, E, Fv], false, true);
    linie(c, [E, G], false, true);
  },
  pyramide: function (c, g) {
    var k = kasten(g), d = Math.min(k.w * 0.3, k.h * 0.25);
    var A = [k.x, k.y + k.h], Bv = [k.x + k.w - d, k.y + k.h], C = plus(Bv, d, -d), D = plus(A, d, -d);
    var M = mitte(A, C), S = [M[0], k.y];
    linie(c, [A, Bv, C]);
    linie(c, [A, S, Bv]);
    linie(c, [S, C]);
    linie(c, [A, D, C], false, true);
    linie(c, [D, S], false, true);
    linie(c, [S, M], false, true);
    punktMarke(c, M);
    text(c, 'h', M[0] + 9, (M[1] + S[1]) / 2);
  },
  zylinder: function (c, g) {
    var k = kasten(g), rx = k.w / 2, ry = Math.min(rx * 0.35, k.h / 4), x = k.x + rx, o = k.y + ry, u = k.y + k.h - ry;
    ellipse(c, x, o, rx, ry, 0, Math.PI * 2);
    ellipse(c, x, u, rx, ry, 0, Math.PI);
    ellipse(c, x, u, rx, ry, Math.PI, Math.PI * 2, true);
    linie(c, [[k.x, o], [k.x, u]]);
    linie(c, [[k.x + k.w, o], [k.x + k.w, u]]);
  },
  kegel: function (c, g) {
    var k = kasten(g), rx = k.w / 2, ry = Math.min(rx * 0.35, k.h / 4), x = k.x + rx, u = k.y + k.h - ry;
    ellipse(c, x, u, rx, ry, 0, Math.PI);
    ellipse(c, x, u, rx, ry, Math.PI, Math.PI * 2, true);
    linie(c, [[k.x, u], [x, k.y], [k.x + k.w, u]]);
    linie(c, [[x, k.y], [x, u], [k.x + k.w, u]], false, true);
    punktMarke(c, [x, u]);
    text(c, 'h', x - 9, (k.y + u) / 2);
    text(c, 'r', x + rx / 2, u - 8);
  },
  kugel: function (c, g) {
    var k = kasten(g), r = Math.min(k.w, k.h) / 2, x = k.x + r, y = k.y + r;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
    ellipse(c, x, y, r, r * 0.35, 0, Math.PI);
    ellipse(c, x, y, r, r * 0.35, Math.PI, Math.PI * 2, true);
    linie(c, [[x, y], [x + r, y]], false, true);
    punktMarke(c, [x, y]);
    text(c, 'r', x + r / 2, y - 9);
  }
};
function quader(c, o, w, h, d) {
  var D = o, C = plus(o, w, 0), Bv = plus(o, w, h), A = plus(o, 0, h);
  var E = plus(A, d, -d), Fv = plus(Bv, d, -d), G = plus(C, d, -d), Hv = plus(D, d, -d);
  linie(c, [A, Bv, C, D], true);
  linie(c, [Bv, Fv, G, Hv, D]);
  linie(c, [C, G]);
  linie(c, [A, E, Fv], false, true);
  linie(c, [E, Hv], false, true);
}
function welle(c, g, f, name) {
  var k = kasten(g), oy = k.y + k.h / 2, amp = k.h / 2 * 0.8;
  var rechts = [k.x + k.w + 14, oy], oben = [k.x, k.y];
  linie(c, [[k.x, oy], rechts]); pfeilspitze(c, [k.x, oy], rechts);
  linie(c, [[k.x, k.y + k.h], oben]); pfeilspitze(c, [k.x, k.y + k.h], oben);
  [90, 180, 270, 360].forEach(function (w) {
    var x = k.x + k.w * w / 360;
    linie(c, [[x, oy - 3], [x, oy + 3]]);
    text(c, w + '°', x, oy + 12, 10);
  });
  [1, -1].forEach(function (v) {
    linie(c, [[k.x - 3, oy - v * amp], [k.x + 3, oy - v * amp]]);
    text(c, String(v), k.x - 10, oy - v * amp, 10);
  });
  c.beginPath();
  for (var i = 0; i <= 180; i++) c[i ? 'lineTo' : 'moveTo'](k.x + k.w * i / 180, oy - amp * f(i * 2 * GRAD));
  c.stroke();
  text(c, name, k.x + k.w * 0.75, k.y + 6);
}

window.Formen = {
  zeichne: function (c, s) {
    if (!F[s.form]) return;
    c.save();
    c.strokeStyle = c.fillStyle = s.farbe;
    c.lineWidth = s.dicke;
    c.lineCap = c.lineJoin = 'round';
    F[s.form](c, s.g, s);
    c.restore();
  },
  pruefeTerm: function (t) { lies(t); },
  // Belegter Bereich, damit neue Überschriften darunter landen
  grenzen: function (form, g) {
    var x = [g[0], g[2]], y = [g[1], g[3]];
    if (form === 'kreis' || form === 'einheitskreis' || form === 'winkel') {
      var r = Math.hypot(g[2] - g[0], g[3] - g[1]) * (form === 'einheitskreis' ? 1.3 : 1);
      x = [g[0] - r, g[0] + r];
      y = [g[1] - r, form === 'winkel' ? Math.max(g[1], g[3]) : g[1] + r];
    }
    if (form === 'dreieck') { x.push(g[4]); y.push(g[5]); }
    function in_(v, max) { return Math.round(Math.max(0, Math.min(max, v))); }
    return [in_(Math.min.apply(null, x), B), in_(Math.min.apply(null, y), H), 0.5,
            in_(Math.max.apply(null, x), B), in_(Math.max.apply(null, y), H), 0.5];
  }
};
})();
