/* Rechnen mit Brüchen, Termen und Gleichungen (x), mit Rechenweg in Einzelschritten.
 * Alles exakt in Brüchen, ohne KI. Liest getippten Text ("(x-3)(1+x)-(x-4)²=x(x-3)-1"). */
(function () {
'use strict';

/* ---------- Brüche ---------- */
function ggt(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
function kgv(a, b) { return Math.abs(a / ggt(a, b) * b); }
function fehler(t, teil) { var e = new Error(t); e.nutzer = true; e.teil = teil; return e; }
function sicher(n) { if (!Number.isSafeInteger(n)) throw fehler('Die Zahlen werden zu groß für diesen Rechner.'); return n; }
function bruch(n, d) {
  if (d === 0) throw fehler('Durch 0 darf man nicht teilen.');
  if (d < 0) { n = -n; d = -d; }
  var g = ggt(n, d) || 1;
  return { n: sicher(n / g), d: sicher(d / g) };
}
function plus(a, b) { return bruch(sicher(a.n * b.d + b.n * a.d), sicher(a.d * b.d)); }
function minus(a, b) { return bruch(sicher(a.n * b.d - b.n * a.d), sicher(a.d * b.d)); }
function mal(a, b) { return bruch(sicher(a.n * b.n), sicher(a.d * b.d)); }
function durch(a, b) { if (b.n === 0) throw fehler('Durch 0 darf man nicht teilen.'); return bruch(sicher(a.n * b.d), sicher(a.d * b.n)); }
function hoch(a, e) {
  if (e < 0) return hoch(durch(bruch(1, 1), a), -e);
  var r = bruch(1, 1);
  for (var i = 0; i < e; i++) r = mal(r, a);
  return r;
}
function ist0(a) { return a.n === 0; }
function gleich(a, b) { return a.n === b.n && a.d === b.d; }
function wert(a) { return a.n / a.d; }
function dez(x) {
  var r = Math.round(x * 1000) / 1000;
  return String(r).replace('.', ',').replace('-', '−');
}
function str(a, klammerNeg) {
  var s = (a.n < 0 ? '−' : '') + Math.abs(a.n) + (a.d === 1 ? '' : '/' + a.d);
  return klammerNeg && a.n < 0 ? '(' + s + ')' : s;
}
function kl(a) { return a.d !== 1 || a.n < 0 ? '(' + str(a) + ')' : str(a); }
function strMitDez(a) {
  return a.d === 1 ? str(a) : str(a) + ' (≈ ' + dez(wert(a)) + ')';
}

/* ---------- Text → Zeichen ---------- */
function zeichen(text) {
  if (/\d\s+\d/.test(text)) throw fehler('Zwischen zwei Zahlen fehlt ein Rechenzeichen.');
  var t = text.replace(/\s+/g, '').replace(/[−–—]/g, '-').replace(/[·×∙*]/g, '*').replace(/[÷:]/g, '/').replace(/,/g, '.').replace(/X/g, 'x').replace(/\*\*/g, '^');
  var teile = [], i = 0;
  while (i < t.length) {
    var c = t[i], m;
    if ((m = /^\d+(\.\d+)?/.exec(t.slice(i)))) {
      var dz = m[0].split('.'), d = dz[1] ? Math.pow(10, dz[1].length) : 1;
      teile.push({ t: 'z', w: bruch(Number(dz[0] + (dz[1] || '')), d), lit: true, text: m[0] });
      i += m[0].length;
    } else if (c === 'x') { teile.push({ t: 'x' }); i++; }
    else if ('+-*/^()='.indexOf(c) >= 0) { teile.push({ t: c }); i++; }
    else if (c === '²') { teile.push({ t: '^' }, { t: 'z', w: bruch(2, 1), lit: true, text: '2' }); i++; }
    else if (c === '³') { teile.push({ t: '^' }, { t: 'z', w: bruch(3, 1), lit: true, text: '3' }); i++; }
    else if (c === '√') throw fehler('Wurzeln im Term kann ich hier noch nicht umformen.');
    else throw fehler('Das Zeichen „' + c + '“ verstehe ich nicht. Erlaubt: Zahlen, x, + − · : / ^ ² ³ ( ) und =.');
  }
  return teile;
}

/* ---------- Parser → Baum ---------- */
var VOR = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 4 };
function parse(teile) {
  var pos = 0, tiefe = 0, hatX = false;
  function nimm() { return teile[pos++]; }
  function schau() { return teile[pos]; }
  function knoten(o, a, b) { return { t: 'b', o: o, a: a, b: b, pd: tiefe }; }
  function summe() {
    var l = produkt();
    while (schau() && (schau().t === '+' || schau().t === '-')) { var o = nimm().t; l = knoten(o, l, produkt()); }
    return l;
  }
  function produkt() {
    var l = unaer();
    for (;;) {
      var n = schau();
      if (!n) break;
      if (n.t === '*' || n.t === '/') {
        nimm();
        l = knoten(n.t, l, unaer());
      } else if (n.t === 'x' || n.t === '(') {
        l = knoten('*', l, unaer());          // 2x, 3(x+1), (x-1)(x+2)
      } else break;
    }
    return l;
  }
  function unaer() {
    var n = schau();
    if (n && n.t === '-') { nimm(); return { t: 'n', a: unaer(), pd: tiefe }; }
    if (n && n.t === '+') { nimm(); return unaer(); }
    return potenz();
  }
  function potenz() {
    var b = atom();
    // 3/4 als ein Bruch lesen (zwei ganze Zahlen), solange keine Hochzahl folgt
    var ganz = function (k) { return k && k.t === 'z' && k.w.d === 1 && !k.roh && !k.klammer; };
    if (ganz(b) && schau() && schau().t === '/' && teile[pos + 1] && teile[pos + 1].t === 'z' && teile[pos + 1].w.d === 1 && !teile[pos + 1].w.roh &&
        !(teile[pos + 2] && teile[pos + 2].t === '^')) {
      nimm();
      var nenner = nimm();
      if (nenner.w.n === 0) throw fehler('Durch 0 darf man nicht teilen.');
      b = { t: 'z', w: bruch(b.w.n, nenner.w.n), lit: true, roh: { n: b.w.n, d: nenner.w.n }, text: b.text + '/' + nenner.text, pd: tiefe };
    }
    if (schau() && schau().t === '^') {
      nimm();
      var neg = false;
      if (schau() && schau().t === '-') { nimm(); neg = true; }
      var e = schau();
      if (!e || e.t !== 'z' || e.w.d !== 1) throw fehler('Hochzahlen müssen ganze Zahlen sein (z. B. x² oder 2^3).');
      nimm();
      var ew = neg ? bruch(-e.w.n, 1) : e.w;
      b = knoten('^', b, { t: 'z', w: ew, lit: true, text: String(ew.n).replace('-', '−'), pd: tiefe });
    }
    return b;
  }
  function atom() {
    var n = nimm();
    if (!n) throw fehler('Der Term ist unvollständig.');
    if (n.t === 'z') return { t: 'z', w: n.w, lit: true, roh: n.roh, text: n.text, pd: tiefe };
    if (n.t === 'x') { hatX = true; return { t: 'x', pd: tiefe }; }
    if (n.t === '(') {
      tiefe++;
      var i = summe();
      tiefe--;
      if (!schau() || nimm().t !== ')') throw fehler('Eine Klammer wird nicht geschlossen.');
      i.klammer = true;
      return i;
    }
    throw fehler('Hier fehlt eine Zahl oder ein x.');
  }
  var baum = summe();
  if (pos < teile.length) throw fehler(teile[pos].t === ')' ? 'Eine Klammer wird nicht geöffnet.' : 'Der Term ist unvollständig oder enthält einen Fehler.');
  return { baum: baum, hatX: hatX };
}
function zerlege(text) {
  var teile = zeichen(text), gl = -1;
  teile.forEach(function (t, i) { if (t.t === '=') { if (gl >= 0) throw fehler('Es darf nur ein „=“ vorkommen.'); gl = i; } });
  if (gl < 0) { var p = parse(teile); return { links: p.baum, hatX: p.hatX }; }
  if (!gl || gl === teile.length - 1) throw fehler('Auf beiden Seiten vom „=“ muss etwas stehen.');
  var l = parse(teile.slice(0, gl)), r = parse(teile.slice(gl + 1));
  return { links: l.baum, rechts: r.baum, hatX: l.hatX || r.hatX };
}

/* ---------- Baum → Text ---------- */
function ausdruck(k, vor, rechts) {
  var s, p;
  if (k.t === 'z') {
    if (k.roh) s = (k.roh.n < 0 ? '−' : '') + Math.abs(k.roh.n) + '/' + k.roh.d; else s = str(k.w);
    p = (k.w.d !== 1 || k.roh) ? 3 : 5;
    if (k.w.n < 0) p = 0;
    if (p === 3 && vor >= 2) s = '(' + s + ')';
    else if (p === 0 && (vor > 0 || rechts)) s = '(' + s + ')';
    return s;
  }
  if (k.t === 'x') return 'x';
  if (k.t === 'n') { s = '−' + ausdruck(k.a, 3, false); return vor > 0 || rechts ? '(' + s + ')' : s; }
  var o = k.o, pr = VOR[o];
  var a = ausdruck(k.a, o === '^' ? 5 : pr - (o === '+' || o === '-' || o === '*' || o === '/' ? 1 : 0), false);
  var b = ausdruck(k.b, o === '^' ? 4 : pr, true);
  if (o === '^') a = ausdruck(k.a, 4, false);
  if (o === '^' && k.b.t === 'z' && (k.b.w.n === 2 || k.b.w.n === 3)) {
    var basis = ausdruck(k.a, 4, false);
    return basis + (k.b.w.n === 2 ? '²' : '³');
  }
  var zeichenText = { '+': ' + ', '-': ' − ', '*': ' · ', '/': ' : ', '^': '^' }[o];
  s = a + zeichenText + b;
  if (k.klammer || pr < vor) s = '(' + s + ')';
  return s;
}
function wurzelText(k) { return ausdruck(k, 0, false); }

/* ---------- Zahlenterme Schritt für Schritt ---------- */
function ersetze(k, alt, neu) {
  if (k === alt) return neu;
  if (k.t === 'b') {
    var a = ersetze(k.a, alt, neu), b = ersetze(k.b, alt, neu);
    return a === k.a && b === k.b ? k : Object.assign({}, k, { a: a, b: b });
  }
  if (k.t === 'n') { var i = ersetze(k.a, alt, neu); return i === k.a ? k : Object.assign({}, k, { a: i }); }
  return k;
}
function faltNeg(k) {            // −(Zahl) sofort zur negativen Zahl machen
  if (k.t === 'n') {
    var a = faltNeg(k.a);
    return a.t === 'z' ? { t: 'z', w: bruch(-a.w.n, a.w.d), pd: k.pd } : Object.assign({}, k, { a: a });
  }
  if (k.t === 'b') return Object.assign({}, k, { a: faltNeg(k.a), b: faltNeg(k.b) });
  return k;
}
function bereit(k, liste) {      // Knoten mit zwei Zahlen darunter
  if (k.t === 'b') {
    bereit(k.a, liste); bereit(k.b, liste);
    if (k.a.t === 'z' && k.b.t === 'z') liste.push(k);
  } else if (k.t === 'n') bereit(k.a, liste);
}
function brText(a) { return str(a, true); }
function rechenSchritt(k) {
  var a = k.a.w, b = k.b.w, o = k.o, idee, zeilen = [], erg;
  var A = ausdruck(k.a, 0, false), B = ausdruck(k.b, 0, true);
  if (o === '+' || o === '-') {
    var z = o === '+' ? ' + ' : ' − ';
    erg = o === '+' ? plus(a, b) : minus(a, b);
    if (a.d === 1 && b.d === 1) {
      idee = o === '+' ? 'Addiere die beiden Zahlen.' : 'Subtrahiere die beiden Zahlen.';
      zeilen.push(brText(a) + z + brText(b) + ' = ' + str(erg));
    } else if (a.d === b.d) {
      idee = 'Gleiche Nenner: nur die Zähler ' + (o === '+' ? 'addieren' : 'subtrahieren') + ', der Nenner bleibt.';
      zeilen.push(str(a) + z + str(b) + ' = (' + a.n + (o === '+' ? ' + ' : ' − ') + (b.n < 0 ? '(' + str({ n: b.n, d: 1 }) + ')' : b.n) + ')/' + a.d + ' = ' + str(erg));
    } else {
      var L = kgv(a.d, b.d), fa = L / a.d, fb = L / b.d;
      idee = 'Verschiedene Nenner: Hauptnenner ' + L + ' bilden (kleinstes gemeinsames Vielfaches von ' + a.d + ' und ' + b.d + '), erweitern, dann ' + (o === '+' ? 'addieren' : 'subtrahieren') + '.';
      zeilen.push(str(a) + z + str(b) + ' = ' + (a.n * fa) + '/' + L + z + (b.n * fb) + '/' + L +
        ' = ' + (o === '+' ? a.n * fa + b.n * fb : a.n * fa - b.n * fb) + '/' + L + (erg.d !== L || erg.n !== (o === '+' ? a.n * fa + b.n * fb : a.n * fa - b.n * fb) ? ' = ' + str(erg) + '  (gekürzt)' : ''));
    }
  } else if (o === '*') {
    erg = mal(a, b);
    if (a.d === 1 && b.d === 1) { idee = 'Multipliziere die beiden Zahlen.'; zeilen.push(brText(a) + ' · ' + brText(b) + ' = ' + str(erg)); }
    else {
      idee = 'Brüche malnehmen: Zähler mal Zähler, Nenner mal Nenner, dann kürzen.';
      zeilen.push(str(a) + ' · ' + str(b) + ' = (' + a.n + ' · ' + b.n + ')/(' + a.d + ' · ' + b.d + ') = ' + (a.n * b.n) + '/' + (a.d * b.d) + (erg.d !== a.d * b.d || erg.n !== a.n * b.n ? ' = ' + str(erg) + '  (gekürzt)' : ''));
    }
  } else if (o === '/') {
    erg = durch(a, b);
    if (a.d === 1 && b.d === 1) { idee = 'Teile die erste Zahl durch die zweite.'; zeilen.push(brText(a) + ' : ' + brText(b) + ' = ' + str(erg)); }
    else {
      idee = 'Durch einen Bruch teilt man, indem man mit dem Kehrwert multipliziert.';
      zeilen.push(str(a) + ' : ' + str(b) + ' = ' + str(a) + ' · ' + str(durch(bruch(1, 1), b)) + ' = ' + str(erg));
    }
  } else {
    if (b.d !== 1 || Math.abs(b.n) > 12) throw fehler('Mit dieser Hochzahl kann ich nicht rechnen (nur ganze Zahlen bis 12).');
    if (ist0(a) && b.n <= 0) throw fehler('0 hoch ' + b.n + ' ist nicht definiert.');
    erg = hoch(a, b.n);
    idee = b.n < 0 ? 'Negative Hochzahl: Kehrwert nehmen, dann die positive Hochzahl berechnen.' : 'Potenz ausrechnen: die Basis ' + b.n + '-mal mit sich selbst malnehmen.';
    zeilen.push(brText(a) + '^' + b.n + ' = ' + str(erg));
  }
  return { erg: { t: 'z', w: erg, pd: 0 }, idee: idee + ' (' + A + ' ' + ({ '+': '+', '-': '−', '*': '·', '/': ':', '^': '^' }[o]) + ' ' + B + ')', zeilen: zeilen };
}
function zahlenterm(baum) {
  var k = faltNeg(baum), schritte = [];
  for (var n = 0; n < 60; n++) {
    var liste = [];
    bereit(k, liste);
    if (!liste.length) break;
    var beste = liste[0];
    liste.forEach(function (c) {
      var cb = [c.pd, VOR[c.o]], bb = [beste.pd, VOR[beste.o]];
      if (cb[0] > bb[0] || (cb[0] === bb[0] && cb[1] > bb[1])) beste = c;
    });
    var s = rechenSchritt(beste);
    k = faltNeg(ersetze(k, beste, s.erg));
    if (k.t === 'z') { delete k.roh; }
    if (k.t !== 'z') s.zeilen.push('⇒ ' + wurzelText(k));
    schritte.push({ idee: s.idee, zeilen: s.zeilen });
  }
  if (k.t !== 'z') throw fehler('Diesen Term kann ich nicht ausrechnen.');
  // ein einzelner ungekürzter Bruch wie 6/8
  if (!schritte.length && baum.t === 'z' && baum.roh) {
    var r = bruch(baum.roh.n, baum.roh.d);
    schritte.push({ idee: 'Kürze den Bruch mit dem größten gemeinsamen Teiler ' + ggt(baum.roh.n, baum.roh.d) + '.', zeilen: [baum.roh.n + '/' + baum.roh.d + ' = ' + str(r)] });
    k = { t: 'z', w: r };
  }
  return { schritte: schritte, ergebnis: k.w };
}

/* ---------- Polynome in x (Koeffizienten als Brüche) ---------- */
function p0() { return [bruch(0, 1)]; }
function trimm(p) { while (p.length > 1 && ist0(p[p.length - 1])) p.pop(); return p; }
function pPlus(p, q, v) {
  var r = [];
  for (var i = 0; i < Math.max(p.length, q.length); i++) {
    var a = p[i] || bruch(0, 1), b = q[i] || bruch(0, 1);
    r.push(v < 0 ? minus(a, b) : plus(a, b));
  }
  return trimm(r);
}
function pMal(p, q) {
  var r = [];
  for (var i = 0; i < p.length + q.length - 1; i++) r.push(bruch(0, 1));
  p.forEach(function (a, i) { q.forEach(function (b, j) { r[i + j] = plus(r[i + j], mal(a, b)); }); });
  return trimm(r);
}
function grad(p) { return p.length - 1; }
function konst(p) { return p.length === 1; }
function viele(p) { return p.filter(function (c) { return !ist0(c); }).length > 1; }
function polyText(p) {
  var s = '';
  for (var i = p.length - 1; i >= 0; i--) {
    var c = p[i];
    if (ist0(c)) continue;
    var neg = c.n < 0, ab = bruch(Math.abs(c.n), c.d), t;
    if (i === 0) t = str(ab);
    else {
      var x = i === 1 ? 'x' : 'x' + (i === 2 ? '²' : i === 3 ? '³' : '^' + i);
      t = gleich(ab, bruch(1, 1)) ? x : str(ab) + (ab.d === 1 ? '' : '·') + x;
    }
    s += s ? (neg ? ' − ' : ' + ') + t : (neg ? '−' : '') + t;
  }
  return s || '0';
}
function ausP(k, notizen) {
  if (k.t === 'z') return [k.w];
  if (k.t === 'x') return [bruch(0, 1), bruch(1, 1)];
  if (k.t === 'n') return pPlus(p0(), ausP(k.a, notizen), -1);
  var a = ausP(k.a, notizen), b = ausP(k.b, notizen), r;
  switch (k.o) {
    case '+': return pPlus(a, b, 1);
    case '-': return pPlus(a, b, -1);
    case '*': r = pMal(a, b); break;
    case '/':
      if (!konst(b)) throw fehler('Teilen durch einen Term mit x (Bruchgleichung) kann ich noch nicht.');
      if (ist0(b[0])) throw fehler('Durch 0 darf man nicht teilen.');
      return trimm(a.map(function (c) { return durch(c, b[0]); }));
    case '^':
      if (!konst(b) || b[0].d !== 1 || b[0].n < 0 || b[0].n > 6) throw fehler('Hochzahlen bei x müssen ganze Zahlen von 0 bis 6 sein.');
      r = [bruch(1, 1)];
      for (var i = 0; i < b[0].n; i++) r = pMal(r, a);
      break;
  }
  if (notizen && !konst(r) && (viele(a) || viele(b))) notizen.push(wurzelText(k) + ' = ' + polyText(r));
  return r;
}
function pWert(p, x) {
  var r = bruch(0, 1);
  for (var i = p.length - 1; i >= 0; i--) r = plus(mal(r, x), p[i]);
  return r;
}
function baumWert(k, x) {          // Baum mit eingesetztem x ausrechnen (exakt)
  return pWert(ausP(k, null), x);
}

/* ---------- Gleichungen ---------- */
function wurzelBruch(a) {          // exakte Wurzel einer Bruchzahl, falls möglich
  if (a.n < 0) return null;
  var z = Math.round(Math.sqrt(a.n)), n = Math.round(Math.sqrt(a.d));
  return z * z === a.n && n * n === a.d ? bruch(z, n) : null;
}
function loeseGleichung(g) {
  var schritte = [], nl = [], nr = [];
  var L = ausP(g.links, nl), R = ausP(g.rechts, nr);
  var notizen = nl.concat(nr);
  if (notizen.length) schritte.push({ idee: 'Klammern auflösen (ausmultiplizieren):', zeilen: notizen });
  var roh = function (t) { return t.replace(/[\s·]/g, ''); };
  var vorher = ausdruck(g.links, 0, false) + ' = ' + ausdruck(g.rechts, 0, false), nachher = polyText(L) + ' = ' + polyText(R);
  if (notizen.length || roh(vorher) !== roh(nachher)) schritte.push({ idee: 'Beide Seiten zusammenfassen:', zeilen: [nachher] });
  var D = pPlus(L, R, -1);                      // L − R
  var wortLinks = 'links';
  // Alles auf die Seite mit dem positiven höchsten Glied bringen
  var lead = D[D.length - 1];
  var Pn = lead.n < 0 ? pPlus(R, L, -1) : D;
  var gradP = grad(Pn);
  if (lead.n < 0 && gradP > 0) wortLinks = 'rechts';
  if (gradP === 0) {
    if (ist0(Pn[0])) schritte.push({ idee: 'Beide Seiten sind gleich.', zeilen: ['Die Gleichung stimmt für jedes x (unendlich viele Lösungen).'] });
    else schritte.push({ idee: 'Nach dem Zusammenfassen steht ein Widerspruch.', zeilen: [str(Pn[0]) + ' = 0 ist falsch.', 'Die Gleichung hat keine Lösung.'] });
    return { schritte: schritte, loesungen: [], alle: ist0(Pn[0]) };
  }
  if (gradP > 2) throw fehler('Gleichungen mit x³ oder höher kann ich noch nicht lösen (das Zusammenfassen oben siehst du aber schon).', schritte);
  var loesungen = [];
  if (gradP === 1) {
    var a1 = Pn[1], b1 = Pn[0];
    var zl = polyText(L), zr = polyText(R);
    // Linear: x-Anteile nach links, Zahlen nach rechts
    var xl = L[1] || bruch(0, 1), xr = R[1] || bruch(0, 1), zL = L[0] || bruch(0, 1), zR = R[0] || bruch(0, 1);
    var A = minus(xl, xr), Bz = minus(zR, zL);
    var tz = [];
    if (!ist0(xr)) tz.push('− ' + (xr.n < 0 ? '(' + polyText([bruch(0, 1), xr]) + ')' : polyText([bruch(0, 1), xr])) + ' auf beiden Seiten');
    if (!ist0(zL)) tz.push((zL.n < 0 ? '+ ' + str(bruch(-zL.n, zL.d)) : '− ' + str(zL)) + ' auf beiden Seiten');
    schritte.push({ idee: 'Alle x nach links, alle Zahlen nach rechts bringen' + (tz.length ? ' (' + tz.join(', ') + ')' : '') + ':',
      zeilen: [polyText([bruch(0, 1), A]) + ' = ' + str(Bz)] });
    var x = durch(Bz, A);
    schritte.push({ idee: gleich(A, bruch(1, 1)) ? 'Fertig, x steht allein.' : 'Beide Seiten durch ' + kl(A) + ' teilen:', zeilen: ['x = ' + str(Bz) + (gleich(A, bruch(1, 1)) ? '' : ' : ' + kl(A)) + ' = ' + strMitDez(x)] });
    loesungen = [x];
  } else {
    var a = Pn[2], b = Pn[1], c = Pn[0];
    var schonNull = (R.length === 1 && ist0(R[0])) || (L.length === 1 && ist0(L[0]));
    if (!schonNull) schritte.push({ idee: 'Alles auf eine Seite bringen, sodass auf der anderen 0 steht:', zeilen: [polyText(Pn) + ' = 0'] });
    var p = durch(b, a), q = durch(c, a);
    if (!gleich(a, bruch(1, 1))) schritte.push({ idee: 'Durch ' + str(a, true) + ' teilen, damit vor x² eine 1 steht (Normalform x² + px + q = 0):', zeilen: ['x² ' + (p.n < 0 ? '− ' : '+ ') + str(bruch(Math.abs(p.n), p.d)) + 'x ' + (q.n < 0 ? '− ' : '+ ') + str(bruch(Math.abs(q.n), q.d)) + ' = 0'] });
    var ph = durch(p, bruch(2, 1)), rad = minus(mal(ph, ph), q);
    schritte.push({ idee: 'p-q-Formel: x = −p/2 ± √((p/2)² − q) mit p = ' + str(p) + ' und q = ' + str(q) + '. Zuerst der Ausdruck unter der Wurzel (Diskriminante):',
      zeilen: ['p/2 = ' + str(ph), '(p/2)² − q = ' + str(mal(ph, ph), true) + ' − ' + str(q, true) + ' = ' + str(rad)] });
    var m = mal(ph, bruch(-1, 1));
    if (rad.n < 0) {
      schritte.push({ idee: 'Der Wert unter der Wurzel ist negativ.', zeilen: ['Es gibt keine reelle Lösung.'] });
    } else if (ist0(rad)) {
      loesungen = [m];
      schritte.push({ idee: 'Der Wert unter der Wurzel ist 0, es gibt genau eine Lösung.', zeilen: ['x = ' + strMitDez(m)] });
    } else {
      var w = wurzelBruch(rad);
      if (w) {
        var x1 = plus(m, w), x2 = minus(m, w);
        loesungen = [x1, x2];
        schritte.push({ idee: 'Wurzel ziehen: √' + kl(rad) + ' = ' + str(w) + '. Dann einmal plus und einmal minus:',
          zeilen: ['x₁ = ' + str(m, true) + ' + ' + str(w) + ' = ' + strMitDez(x1), 'x₂ = ' + str(m, true) + ' − ' + str(w) + ' = ' + strMitDez(x2)] });
      } else {
        var wr = Math.sqrt(wert(rad)), mx = wert(m);
        loesungen = [mx + wr, mx - wr].map(function (v) { return { n: v, d: 1, naeherung: true }; });
        schritte.push({ idee: 'Die Wurzel ist nicht glatt: √' + kl(rad) + ' ≈ ' + dez(wr) + '. Dann einmal plus und einmal minus:',
          zeilen: ['x₁ = ' + str(m, true) + ' + √' + kl(rad) + ' ≈ ' + dez(mx + wr), 'x₂ = ' + str(m, true) + ' − √' + kl(rad) + ' ≈ ' + dez(mx - wr)] });
      }
    }
  }
  // Probe mit den exakten Lösungen
  var probe = [];
  loesungen.forEach(function (x, i) {
    if (x.naeherung) return;
    var l = baumWert(g.links, x), r = baumWert(g.rechts, x);
    probe.push('x = ' + str(x) + ':  links ' + str(l) + ',  rechts ' + str(r) + (gleich(l, r) ? '  ✓' : '  ✗'));
  });
  if (probe.length) schritte.push({ idee: 'Probe: die Lösung in beide Seiten der ursprünglichen Gleichung einsetzen.', zeilen: probe });
  return { schritte: schritte, loesungen: loesungen };
}

/* ---------- Einstieg ---------- */
function berechne(text) {
  text = String(text || '').trim();
  if (!text) return { fehler: 'Gib einen Term oder eine Gleichung ein, zum Beispiel 3/4 + 2/3 oder 2x + 3 = 11.' };
  try {
    var g = zerlege(text);
    if (g.rechts) {
      if (!g.hatX) {
        var a = zahlenterm(g.links), b = zahlenterm(g.rechts);
        return { art: 'Vergleich', schritte: a.schritte.concat(b.schritte), ergebnis: str(a.ergebnis) + (gleich(a.ergebnis, b.ergebnis) ? ' = ' : ' ≠ ') + str(b.ergebnis) + (gleich(a.ergebnis, b.ergebnis) ? '  → stimmt' : '  → stimmt nicht') };
      }
      var r = loeseGleichung(g);
      var e = r.alle ? 'jedes x ist eine Lösung' : r.loesungen.length ? r.loesungen.map(function (x, i) { return (r.loesungen.length > 1 ? 'x' + '₁₂'[i] : 'x') + ' ' + (x.naeherung ? '≈ ' + dez(x.n) : '= ' + str(x)); }).join(',  ') : 'keine Lösung';
      return { art: 'Gleichung', schritte: r.schritte, ergebnis: e };
    }
    if (!g.hatX) {
      var z = zahlenterm(g.links);
      return { art: 'Bruchrechnung', schritte: z.schritte, ergebnis: strMitDez(z.ergebnis) };
    }
    var n = [], p = ausP(g.links, n), s = [];
    if (n.length) s.push({ idee: 'Klammern auflösen (ausmultiplizieren):', zeilen: n });
    s.push({ idee: 'Zusammenfassen, nach Potenzen von x ordnen:', zeilen: [polyText(p)] });
    return { art: 'Term', schritte: s, ergebnis: polyText(p) };
  } catch (e) {
    if (e.nutzer) return { fehler: e.message, schritte: e.teil || [] };
    throw e;
  }
}
// Was auf dem Blatt steht: Textzeilen, die nach Rechnung aussehen
function istRechnung(z) {
  return /[0-9x]/.test(z) && /[-+*/:·=^²³−–]|\d\s*\(|\)\s*\(/.test(z) && !/[a-wyzA-WYZäöüÄÖÜß]{2}/.test(z);
}

window.Algebra = { berechne: berechne, istRechnung: istRechnung };
})();
