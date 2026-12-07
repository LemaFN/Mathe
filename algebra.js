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
function gleich(a, b) {
  if (a.naeherung || b.naeherung) return Math.abs(wert(a) - wert(b)) < 1e-6 * Math.max(1, Math.abs(wert(a)));
  return a.n === b.n && a.d === b.d;
}
function wert(a) { return a.n / a.d; }
function dez(x) {
  var r = Math.round(x * 1000) / 1000;
  return String(r).replace('.', ',').replace('-', '−');
}
function str(a, klammerNeg) {
  if (a.naeherung) return '≈ ' + dez(a.n);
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
  var t = text.replace(/\s+/g, '').replace(/[−–—]/g, '-').replace(/[·×∙*]/g, '*').replace(/[÷:]/g, '/').replace(/,/g, '.').replace(/[XYZ]/g, function (c) { return c.toLowerCase(); }).replace(/\*\*/g, '^');
  var teile = [], i = 0;
  while (i < t.length) {
    var c = t[i], m;
    if ((m = /^\d+(\.\d+)?/.exec(t.slice(i)))) {
      var dz = m[0].split('.'), d = dz[1] ? Math.pow(10, dz[1].length) : 1;
      teile.push({ t: 'z', w: bruch(Number(dz[0] + (dz[1] || '')), d), lit: true, text: m[0] });
      i += m[0].length;
    } else if (c === 'x' || c === 'y' || c === 'z') { teile.push({ t: 'x', n: c }); i++; }
    else if ('+-*/^()='.indexOf(c) >= 0) { teile.push({ t: c }); i++; }
    else if (c === '²') { teile.push({ t: '^' }, { t: 'z', w: bruch(2, 1), lit: true, text: '2' }); i++; }
    else if (c === '³') { teile.push({ t: '^' }, { t: 'z', w: bruch(3, 1), lit: true, text: '3' }); i++; }
    else if (c === '√') { teile.push({ t: 'w' }); i++; }
    else throw fehler('Das Zeichen „' + c + '“ verstehe ich nicht. Erlaubt: Zahlen, x, y, z, √, + − · : / ^ ² ³ ( ) und =.');
  }
  return teile;
}

/* ---------- Parser → Baum ---------- */
var VOR = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 4 };
function vorrang(c) { return c.t === 'w' ? 4 : VOR[c.o]; }
function parse(teile) {
  var pos = 0, tiefe = 0, hatX = false, vars = {};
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
      } else if (n.t === 'x' || n.t === '(' || n.t === 'w') {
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
    if (n.t === 'x') { hatX = true; vars[n.n || 'x'] = true; return { t: 'x', n: n.n || 'x', pd: tiefe }; }
    if (n.t === 'w') return { t: 'w', a: atom(), pd: tiefe };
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
  return { baum: baum, hatX: hatX, vars: Object.keys(vars) };
}
function zerlege(text) {
  var teile = zeichen(text), gl = -1;
  teile.forEach(function (t, i) { if (t.t === '=') { if (gl >= 0) throw fehler('Es darf nur ein „=“ vorkommen.'); gl = i; } });
  if (gl < 0) { var p = parse(teile); return { links: p.baum, hatX: p.hatX, vars: p.vars }; }
  if (!gl || gl === teile.length - 1) throw fehler('Auf beiden Seiten vom „=“ muss etwas stehen.');
  var l = parse(teile.slice(0, gl)), r = parse(teile.slice(gl + 1));
  var vs = {};
  l.vars.concat(r.vars).forEach(function (v) { vs[v] = true; });
  return { links: l.baum, rechts: r.baum, hatX: l.hatX || r.hatX, vars: Object.keys(vs) };
}

/* ---------- Baum → Text ---------- */
function ausdruck(k, vor, rechts) {
  var s, p;
  if (k.t === 'z' && k.txt) return k.txt;
  if (k.t === 'z') {
    if (k.roh) s = (k.roh.n < 0 ? '−' : '') + Math.abs(k.roh.n) + '/' + k.roh.d; else s = str(k.w);
    p = (k.w.d !== 1 || k.roh) ? 3 : 5;
    if (k.w.n < 0) p = 0;
    if (p === 3 && vor >= 2) s = '(' + s + ')';
    else if (p === 0 && (vor > 0 || rechts)) s = '(' + s + ')';
    return s;
  }
  if (k.t === 'x') return k.n || 'x';
  if (k.t === 'w') return '√' + (k.a.t === 'z' && k.a.w.d === 1 && k.a.w.n >= 0 ? ausdruck(k.a, 5, false) : '(' + ausdruck(k.a, 0, false) + ')');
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
  if (k.t === 'n' || k.t === 'w') { var i = ersetze(k.a, alt, neu); return i === k.a ? k : Object.assign({}, k, { a: i }); }
  return k;
}
function faltNeg(k) {            // −(Zahl) sofort zur negativen Zahl machen
  if (k.t === 'n') {
    var a = faltNeg(k.a);
    return a.t === 'z' ? { t: 'z', w: bruch(-a.w.n, a.w.d), pd: k.pd } : Object.assign({}, k, { a: a });
  }
  if (k.t === 'w') return Object.assign({}, k, { a: faltNeg(k.a) });
  if (k.t === 'b') return Object.assign({}, k, { a: faltNeg(k.a), b: faltNeg(k.b) });
  return k;
}
function bereit(k, liste) {      // Knoten mit zwei Zahlen darunter
  if (k.t === 'b') {
    bereit(k.a, liste); bereit(k.b, liste);
    if (k.a.t === 'z' && k.b.t === 'z') liste.push(k);
  } else if (k.t === 'n') bereit(k.a, liste);
  else if (k.t === 'w') { bereit(k.a, liste); if (k.a.t === 'z') liste.push(k); }
}
function brText(a) { return str(a, true); }
function rechenSchritt(k) {
  if (k.t === 'w') {
    var wa = k.a.w;
    if (wa.n < 0) throw fehler('Aus einer negativen Zahl kann man keine reelle Wurzel ziehen.');
    var ex = wurzelBruch(wa);
    if (!ex) { var ir = new Error('irrational'); ir.irr = true; throw ir; }
    return { erg: { t: 'z', w: ex, pd: 0 }, idee: 'Wurzel ziehen: Welche Zahl mit sich selbst malgenommen ergibt ' + str(wa) + '?', zeilen: ['√' + kl(wa) + ' = ' + str(ex) + '  (denn ' + kl(ex) + '² = ' + str(wa) + ')'] };
  }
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
function nWert(k) {
  if (k.t === 'z') return wert(k.w);
  if (k.t === 'n') return -nWert(k.a);
  if (k.t === 'w') { var v = nWert(k.a); if (v < 0) throw fehler('Aus einer negativen Zahl kann man keine reelle Wurzel ziehen.'); return Math.sqrt(v); }
  var a = nWert(k.a), b = nWert(k.b);
  switch (k.o) {
    case '+': return a + b;
    case '-': return a - b;
    case '*': return a * b;
    case '/': if (b === 0) throw fehler('Durch 0 darf man nicht teilen.'); return a / b;
    default: return Math.pow(a, b);
  }
}
function mitNaehe(k, liste) {
  if (k.t === 'w') {
    var v = nWert(k);
    liste.push({ text: ausdruck(k, 0, false), wert: v });
    return { t: 'z', w: bruch(Math.round(v * 10000), 10000), txt: dez(v), pd: k.pd };
  }
  if (k.t === 'b') return Object.assign({}, k, { a: mitNaehe(k.a, liste), b: mitNaehe(k.b, liste) });
  if (k.t === 'n') return Object.assign({}, k, { a: mitNaehe(k.a, liste) });
  return k;
}
function naeherung(baum) {
  var glatt = faltNeg(baum), liste = [], schritte = [], erg = nWert(glatt), ersetzt = mitNaehe(glatt, liste);
  if (baum.t === 'w' && baum.a.t === 'z' && baum.a.w.d === 1 && baum.a.w.n > 3) {
    var n = baum.a.w.n, sq = 1;
    for (var i = Math.floor(Math.sqrt(n)); i >= 2; i--) if (n % (i * i) === 0) { sq = i; break; }
    if (sq > 1) schritte.push({ idee: 'Teilweise die Wurzel ziehen: Zerlege ' + n + ' in ein Quadrat mal einen Rest.', zeilen: ['√' + n + ' = √(' + (sq * sq) + ' · ' + (n / (sq * sq)) + ') = ' + sq + ' · √' + (n / (sq * sq)) + ' ≈ ' + dez(erg)] });
  }
  liste.forEach(function (w) { schritte.push({ idee: 'Diese Wurzel ist keine ganze Zahl und kein Bruch. Mit dem Taschenrechner den Näherungswert bestimmen:', zeilen: [w.text + ' ≈ ' + dez(w.wert)] }); });
  if (baum.t !== 'w') schritte.push({ idee: 'Mit den Näherungswerten ausrechnen:', zeilen: [ausdruck(ersetzt, 0, false) + ' ≈ ' + dez(erg)] });
  return { schritte: schritte, ergebnis: nae(erg) };
}
function zahlenterm(baum) {
  try { return zahlenAbfolge(baum); } catch (e) { if (e.irr) return naeherung(baum); throw e; }
}
function zahlenAbfolge(baum) {
  var k = faltNeg(baum), schritte = [];
  for (var n = 0; n < 60; n++) {
    var liste = [];
    bereit(k, liste);
    if (!liste.length) break;
    var beste = liste[0];
    liste.forEach(function (c) {
      var cb = [c.pd, vorrang(c)], bb = [beste.pd, vorrang(beste)];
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
  if (k.t === 'x') {
    if (k.n && k.n !== 'x') throw fehler('Hier kommen mehrere Variablen vor. Für Gleichungen mit x und y brauchst du ein System, getrennt durch „;“ (zum Beispiel 2x + y = 5; x − y = 1).');
    return [bruch(0, 1), bruch(1, 1)];
  }
  if (k.t === 'w') throw fehler('Wurzeln aus Termen mit x kann ich noch nicht umformen.');
  if (k.t === 'n') return pPlus(p0(), ausP(k.a, notizen), -1);
  var a = ausP(k.a, notizen), b = ausP(k.b, notizen), r;
  switch (k.o) {
    case '+': return pPlus(a, b, 1);
    case '-': return pPlus(a, b, -1);
    case '*': r = pMal(a, b); break;
    case '/':
      if (!konst(b)) { var eb = fehler('Teilen durch einen Term mit x (Bruchgleichung) kann ich hier nicht.'); eb.bruch = true; throw eb; }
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
function nae(v) { return { n: v, d: 1, naeherung: true }; }
function sub(i) { return '₁₂₃₄₅₆'[i] || ('_' + (i + 1)); }
function eindeutig(l) {
  var r = [];
  l.forEach(function (x) {
    if (!r.some(function (y) { return x.naeherung || y.naeherung ? Math.abs(wert(x) - wert(y)) < 1e-7 : gleich(x, y); })) r.push(x);
  });
  return r.sort(function (a, b) { return wert(a) - wert(b); });
}
function xText(a) { return a.naeherung ? '≈ ' + dez(a.n) : str(a); }
function ziffern(a, v) { return a.naeherung ? '≈ ' + dez(a.n) : strMitDez(a); }

/* ---------- Nullstellen von Polynomen ---------- */
function teiler(n) {
  var l = [];
  for (var i = 1; i * i <= n; i++) if (n % i === 0) { l.push(i); if (i !== n / i) l.push(n / i); }
  return l;
}
function rationaleNullstelle(P) {
  var nen = P.reduce(function (k, c) { return kgv(k, c.d); }, 1);
  var c = P.map(function (f) { return f.n * (nen / f.d); });
  var a0 = Math.abs(c[0]), an = Math.abs(c[c.length - 1]);
  if (!a0 || a0 > 1e7 || an > 1e7) return null;
  var kand = [];
  teiler(a0).forEach(function (p) { teiler(an).forEach(function (q) { kand.push(bruch(p, q)); kand.push(bruch(-p, q)); }); });
  kand.sort(function (a, b) { return Math.abs(wert(a)) - Math.abs(wert(b)) || wert(b) - wert(a); });
  for (var i = 0; i < kand.length; i++) if (ist0(pWert(P, kand[i]))) return kand[i];
  return null;
}
function horner(P, r) {            // P : (x − r)
  var n = P.length - 1, q = new Array(n), b = P[n];
  for (var i = n - 1; i >= 0; i--) { q[i] = b; b = plus(P[i], mal(b, r)); }
  return q;
}
function reelleNullstellen(P) {
  var f = P.map(wert), an = f[f.length - 1];
  var R = 1 + Math.max.apply(null, f.slice(0, -1).map(function (c) { return Math.abs(c / an); }));
  function pf(x) { var r = 0; for (var i = f.length - 1; i >= 0; i--) r = r * x + f[i]; return r; }
  var N = 4000, h = 2 * R / N, res = [];
  for (var i = 1; i <= N; i++) {
    var x0 = -R + (i - 1) * h, x1 = -R + i * h, y0 = pf(x0), y1 = pf(x1);
    if (y0 === 0) res.push(x0);
    else if (y0 * y1 < 0) {
      var lo = x0, hi = x1;
      for (var k = 0; k < 80; k++) { var mid = (lo + hi) / 2; if (pf(lo) * pf(mid) <= 0) hi = mid; else lo = mid; }
      res.push((lo + hi) / 2);
    }
  }
  return res;
}
function quadrat(P, schritte, vn) {
  var a = P[2], b = P[1], c = P[0], loes = [];
  var p = durch(b, a), q = durch(c, a), q2 = vn + '²';
  if (!gleich(a, bruch(1, 1))) schritte.push({ idee: 'Durch ' + str(a, true) + ' teilen, damit vor ' + q2 + ' eine 1 steht (Normalform ' + q2 + ' + p·' + vn + ' + q = 0):',
    zeilen: [polyText([q, p, bruch(1, 1)]).replace(/x/g, vn) + ' = 0'] });
  var ph = durch(p, bruch(2, 1)), rad = minus(mal(ph, ph), q);
  schritte.push({ idee: 'p-q-Formel: ' + vn + ' = −p/2 ± √((p/2)² − q) mit p = ' + str(p) + ' und q = ' + str(q) + '. Zuerst der Ausdruck unter der Wurzel (Diskriminante):',
    zeilen: ['p/2 = ' + str(ph), '(p/2)² − q = ' + str(mal(ph, ph), true) + ' − ' + str(q, true) + ' = ' + str(rad)] });
  var m = mal(ph, bruch(-1, 1));
  if (rad.n < 0) {
    schritte.push({ idee: 'Der Wert unter der Wurzel ist negativ.', zeilen: ['Es gibt keine reelle Lösung.'] });
  } else if (ist0(rad)) {
    loes = [m];
    schritte.push({ idee: 'Der Wert unter der Wurzel ist 0, es gibt genau eine Lösung.', zeilen: [vn + ' = ' + strMitDez(m)] });
  } else {
    var w = wurzelBruch(rad);
    if (w) {
      var x1 = plus(m, w), x2 = minus(m, w);
      loes = [x1, x2];
      schritte.push({ idee: 'Wurzel ziehen: √' + kl(rad) + ' = ' + str(w) + '. Dann einmal plus und einmal minus:',
        zeilen: [vn + '₁ = ' + str(m, true) + ' + ' + str(w) + ' = ' + strMitDez(x1), vn + '₂ = ' + str(m, true) + ' − ' + str(w) + ' = ' + strMitDez(x2)] });
    } else {
      var wr = Math.sqrt(wert(rad)), mx = wert(m);
      loes = [nae(mx + wr), nae(mx - wr)];
      schritte.push({ idee: 'Die Wurzel ist nicht glatt: √' + kl(rad) + ' ≈ ' + dez(wr) + '. Dann einmal plus und einmal minus:',
        zeilen: [vn + '₁ = ' + str(m, true) + ' + √' + kl(rad) + ' ≈ ' + dez(mx + wr), vn + '₂ = ' + str(m, true) + ' − √' + kl(rad) + ' ≈ ' + dez(mx - wr)] });
    }
  }
  return loes;
}
// Alle reellen Lösungen von P(x) = 0 mit Rechenweg
function polyLoesen(P, schritte, zeige, vn) {
  vn = vn || 'x';
  var G = grad(P);
  if (zeige) schritte.push({ idee: 'Alles auf eine Seite bringen, sodass auf der anderen 0 steht:', zeilen: [polyText(P) + ' = 0'] });
  if (G <= 0) return [];
  if (G === 1) {
    var rhs = minus(bruch(0, 1), P[0]), x = durch(rhs, P[1]);
    schritte.push({ idee: 'Nach ' + vn + ' auflösen:', zeilen: [vn + ' = ' + str(rhs) + (gleich(P[1], bruch(1, 1)) ? '' : ' : ' + kl(P[1])) + ' = ' + strMitDez(x)] });
    return [x];
  }
  if (G === 2) return quadrat(P, schritte, vn);
  var m = 0;
  while (ist0(P[m])) m++;
  if (m > 0) {
    var Q = P.slice(m), pot = vn + (m > 1 ? '^' + m : '');
    schritte.push({ idee: pot + ' ausklammern. Ein Produkt ist 0, wenn ein Faktor 0 ist:', zeilen: [pot + ' · (' + polyText(Q) + ') = 0', vn + ' = 0  oder  ' + polyText(Q) + ' = 0'] });
    return eindeutig([bruch(0, 1)].concat(polyLoesen(Q, schritte, false, vn)));
  }
  if (G === 4 && ist0(P[1]) && ist0(P[3])) {
    var Pz = [P[0], P[2], P[4]], res = [], zeilen = [];
    schritte.push({ idee: 'Es kommen nur gerade Hochzahlen vor: Mit z = x² wird daraus eine quadratische Gleichung.', zeilen: [polyText(Pz).replace(/x/g, 'z') + ' = 0'] });
    quadrat(Pz, schritte, 'z').forEach(function (zv, i) {
      if (zv.naeherung ? zv.n < 0 : zv.n < 0) { zeilen.push('z' + sub(i) + ' = ' + xText(zv) + ' ist negativ, daraus folgt kein x.'); return; }
      if (zv.naeherung) { var r = Math.sqrt(zv.n); res.push(nae(r), nae(-r)); zeilen.push('x = ± √' + dez(zv.n) + ' ≈ ± ' + dez(r)); return; }
      if (ist0(zv)) { res.push(bruch(0, 1)); zeilen.push('z = 0 → x = 0'); return; }
      var w = wurzelBruch(zv);
      if (w) { res.push(w, mal(w, bruch(-1, 1))); zeilen.push('z = ' + str(zv) + ' → x = ± ' + str(w)); }
      else { var r2 = Math.sqrt(wert(zv)); res.push(nae(r2), nae(-r2)); zeilen.push('z = ' + str(zv) + ' → x = ± √' + kl(zv) + ' ≈ ± ' + dez(r2)); }
    });
    schritte.push({ idee: 'Zurück zu x: Wegen z = x² ist x = ± √z (nur für z ≥ 0).', zeilen: zeilen });
    return eindeutig(res);
  }
  var r = rationaleNullstelle(P);
  if (r) {
    var Q2 = horner(P, r), faktor = '(x ' + (r.n < 0 ? '+ ' + str(bruch(-r.n, r.d)) : '− ' + str(r)) + ')';
    schritte.push({ idee: 'Eine Lösung findet man durch Probieren (Teiler des letzten Glieds): x = ' + str(r) + '.', zeilen: ['Einsetzen von x = ' + str(r) + ' ergibt ' + str(pWert(P, r)) + ' ✓'] });
    schritte.push({ idee: 'Polynomdivision (Horner-Schema): Durch ' + faktor + ' teilen, dadurch sinkt der Grad um 1.', zeilen: [polyText(P) + ' : ' + faktor + ' = ' + polyText(Q2)] });
    return eindeutig([r].concat(polyLoesen(Q2, schritte, false, vn)));
  }
  var nw = reelleNullstellen(P);
  schritte.push({ idee: 'Keine glatte Lösung durch Probieren. Näherungswerte (Rechenverfahren des Taschenrechners):',
    zeilen: nw.length ? nw.map(function (v, i) { return 'x' + sub(i) + ' ≈ ' + dez(v); }) : ['Keine reelle Lösung.'] });
  return nw.map(nae);
}

/* ---------- Bruchgleichungen: x im Nenner ---------- */
function ausR(k, nenner) {
  var eins = [bruch(1, 1)];
  if (k.t === 'z') return { n: [k.w], d: eins };
  if (k.t === 'x') {
    if (k.n && k.n !== 'x') throw fehler('Hier kommen mehrere Variablen vor. Für Gleichungen mit x und y brauchst du ein System, getrennt durch „;“.');
    return { n: [bruch(0, 1), bruch(1, 1)], d: eins };
  }
  if (k.t === 'n') { var a0 = ausR(k.a, nenner); return { n: pPlus(p0(), a0.n, -1), d: a0.d }; }
  if (k.t === 'w') throw fehler('Wurzeln aus Termen mit x kann ich noch nicht umformen.');
  var a = ausR(k.a, nenner), b = ausR(k.b, nenner);
  switch (k.o) {
    case '+': return { n: pPlus(pMal(a.n, b.d), pMal(b.n, a.d), 1), d: pMal(a.d, b.d) };
    case '-': return { n: pPlus(pMal(a.n, b.d), pMal(b.n, a.d), -1), d: pMal(a.d, b.d) };
    case '*': return { n: pMal(a.n, b.n), d: pMal(a.d, b.d) };
    case '/':
      if (konst(b.n) && ist0(b.n[0])) throw fehler('Durch 0 darf man nicht teilen.');
      if (!konst(b.n)) nenner.push(b.n);
      return { n: pMal(a.n, b.d), d: pMal(a.d, b.n) };
    case '^':
      if (!konst(b.n) || b.n[0].d !== 1 || Math.abs(b.n[0].n) > 6) throw fehler('Hochzahlen müssen ganze Zahlen von −6 bis 6 sein.');
      var e = b.n[0].n, zn = eins, zd = eins, i;
      if (e < 0 && !konst(a.n)) nenner.push(a.n);
      for (i = 0; i < Math.abs(e); i++) { zn = pMal(zn, a.n); zd = pMal(zd, a.d); }
      return e >= 0 ? { n: zn, d: zd } : { n: zd, d: zn };
  }
}
function klP(p) { return viele(p) ? '(' + polyText(p) + ')' : polyText(p); }
function seitenWert(r, x) {
  var d = pWert(r.d, x);
  return ist0(d) ? null : durch(pWert(r.n, x), d);
}
function loeseBruch(g) {
  var schritte = [], nenner = [], RL = ausR(g.links, nenner), RR = ausR(g.rechts, nenner);
  var verboten = [];
  nenner.forEach(function (n) { polyLoesen(n, [], false).forEach(function (x) { verboten.push(x); }); });
  verboten = eindeutig(verboten);
  var nenneTexte = [];
  nenner = nenner.filter(function (n) { var t = polyText(n); if (nenneTexte.indexOf(t) >= 0) return false; nenneTexte.push(t); return true; });
  schritte.push({ idee: 'Zuerst den Definitionsbereich bestimmen: Ein Nenner darf nie 0 sein.',
    zeilen: nenner.length ? nenner.map(function (n) { return polyText(n) + ' ≠ 0'; }).concat(verboten.length ? ['Verboten: ' + verboten.map(function (x) { return 'x = ' + xText(x); }).join(', ')] : ['Dieser Nenner wird nie 0.']) : ['Es gibt keine Nenner mit x.'] });
  var links = pMal(RL.n, RR.d), rechts = pMal(RR.n, RL.d);
  schritte.push({ idee: 'Über Kreuz multiplizieren (Zähler links mal Nenner rechts = Zähler rechts mal Nenner links), damit die Brüche wegfallen:',
    zeilen: [klP(RL.n) + ' · ' + klP(RR.d) + ' = ' + klP(RR.n) + ' · ' + klP(RL.d), polyText(links) + ' = ' + polyText(rechts)] });
  var D = pPlus(links, rechts, -1), lead = D[D.length - 1];
  var Pn = lead.n < 0 ? pPlus(rechts, links, -1) : D, loesungen = [];
  if (grad(Pn) === 0) {
    schritte.push({ idee: ist0(Pn[0]) ? 'Beide Seiten sind gleich.' : 'Nach dem Zusammenfassen steht ein Widerspruch.', zeilen: [ist0(Pn[0]) ? 'Die Gleichung stimmt für jedes erlaubte x.' : str(Pn[0]) + ' = 0 ist falsch, also keine Lösung.'] });
    return { schritte: schritte, loesungen: [], alle: ist0(Pn[0]) };
  }
  loesungen = polyLoesen(Pn, schritte, true);
  var streichen = loesungen.filter(function (x) { return verboten.some(function (v) { return x.naeherung || v.naeherung ? Math.abs(wert(x) - wert(v)) < 1e-7 : gleich(x, v); }); });
  if (streichen.length) {
    schritte.push({ idee: 'Lösungen prüfen: Verbotene Werte (Nenner wäre 0) streichen.', zeilen: streichen.map(function (x) { return 'x = ' + xText(x) + ' fällt weg.'; }) });
    loesungen = loesungen.filter(function (x) { return streichen.indexOf(x) < 0; });
  }
  var probe = [];
  loesungen.forEach(function (x) {
    if (x.naeherung) return;
    var l = seitenWert(RL, x), r = seitenWert(RR, x);
    if (l && r) probe.push('x = ' + str(x) + ':  links ' + str(l) + ',  rechts ' + str(r) + (gleich(l, r) ? '  ✓' : '  ✗'));
  });
  if (probe.length) schritte.push({ idee: 'Probe: in beide Seiten einsetzen.', zeilen: probe });
  return { schritte: schritte, loesungen: loesungen, bruch: true, g: g, R: [RL, RR] };
}

/* ---------- Gleichungen mit x ---------- */
function loeseGleichung(g) {
  var schritte = [], nl = [], nr = [], L, R;
  try { L = ausP(g.links, nl); R = ausP(g.rechts, nr); }
  catch (e) { if (e.bruch) return loeseBruch(g); throw e; }
  var notizen = nl.concat(nr);
  if (notizen.length) schritte.push({ idee: 'Klammern auflösen (ausmultiplizieren):', zeilen: notizen });
  var roh = function (t) { return t.replace(/[\s·]/g, ''); };
  var vorher = ausdruck(g.links, 0, false) + ' = ' + ausdruck(g.rechts, 0, false), nachher = polyText(L) + ' = ' + polyText(R);
  if (notizen.length || roh(vorher) !== roh(nachher)) schritte.push({ idee: 'Beide Seiten zusammenfassen:', zeilen: [nachher] });
  var D = pPlus(L, R, -1), lead = D[D.length - 1];
  var Pn = lead.n < 0 ? pPlus(R, L, -1) : D;
  var gradP = grad(Pn);
  if (gradP === 0) {
    if (ist0(Pn[0])) schritte.push({ idee: 'Beide Seiten sind gleich.', zeilen: ['Die Gleichung stimmt für jedes x (unendlich viele Lösungen).'] });
    else schritte.push({ idee: 'Nach dem Zusammenfassen steht ein Widerspruch.', zeilen: [str(Pn[0]) + ' = 0 ist falsch.', 'Die Gleichung hat keine Lösung.'] });
    return { schritte: schritte, loesungen: [], alle: ist0(Pn[0]), g: g };
  }
  var loesungen = [];
  if (gradP === 1) {
    var xl = L[1] || bruch(0, 1), xr = R[1] || bruch(0, 1), zL = L[0] || bruch(0, 1), zR = R[0] || bruch(0, 1);
    var A = minus(xl, xr), Bz = minus(zR, zL), tz = [];
    if (!ist0(xr)) tz.push('− ' + (xr.n < 0 ? '(' + polyText([bruch(0, 1), xr]) + ')' : polyText([bruch(0, 1), xr])) + ' auf beiden Seiten');
    if (!ist0(zL)) tz.push((zL.n < 0 ? '+ ' + str(bruch(-zL.n, zL.d)) : '− ' + str(zL)) + ' auf beiden Seiten');
    schritte.push({ idee: 'Alle x nach links, alle Zahlen nach rechts bringen' + (tz.length ? ' (' + tz.join(', ') + ')' : '') + ':',
      zeilen: [polyText([bruch(0, 1), A]) + ' = ' + str(Bz)] });
    var x = durch(Bz, A);
    schritte.push({ idee: gleich(A, bruch(1, 1)) ? 'Fertig, x steht allein.' : 'Beide Seiten durch ' + kl(A) + ' teilen:', zeilen: ['x = ' + str(Bz) + (gleich(A, bruch(1, 1)) ? '' : ' : ' + kl(A)) + ' = ' + strMitDez(x)] });
    loesungen = [x];
  } else {
    var schonNull = (R.length === 1 && ist0(R[0])) || (L.length === 1 && ist0(L[0]));
    loesungen = polyLoesen(Pn, schritte, !schonNull);
  }
  var probe = [];
  loesungen.forEach(function (x) {
    if (x.naeherung) return;
    var l = baumWert(g.links, x), r = baumWert(g.rechts, x);
    probe.push('x = ' + str(x) + ':  links ' + str(l) + ',  rechts ' + str(r) + (gleich(l, r) ? '  ✓' : '  ✗'));
  });
  if (probe.length) schritte.push({ idee: 'Probe: die Lösung in beide Seiten der ursprünglichen Gleichung einsetzen.', zeilen: probe });
  return { schritte: schritte, loesungen: loesungen, g: g };
}
function gleichungErgebnis(r) {
  if (r.alle) return 'jedes x ist eine Lösung';
  if (!r.loesungen.length) return 'keine Lösung';
  return r.loesungen.map(function (x, i) { return (r.loesungen.length > 1 ? 'x' + sub(i) : 'x') + ' ' + (x.naeherung ? '≈ ' + dez(x.n) : '= ' + str(x)); }).join(',  ');
}

/* ---------- Lineare Gleichungssysteme ---------- */
function hatVar(a) { return Object.keys(a.v).some(function (n) { return !ist0(a.v[n]); }); }
function skal(a, f) { var v = {}; Object.keys(a.v).forEach(function (n) { v[n] = mal(a.v[n], f); }); return { v: v, c: mal(a.c, f) }; }
function lsum(a, b, vz) {
  var v = {}, s = vz < 0 ? bruch(-1, 1) : bruch(1, 1);
  Object.keys(a.v).forEach(function (n) { v[n] = a.v[n]; });
  Object.keys(b.v).forEach(function (n) { v[n] = plus(v[n] || bruch(0, 1), mal(b.v[n], s)); });
  return { v: v, c: plus(a.c, mal(b.c, s)) };
}
function linForm(k) {
  if (k.t === 'z') return { v: {}, c: k.w };
  if (k.t === 'x') { var o = {}; o[k.n || 'x'] = bruch(1, 1); return { v: o, c: bruch(0, 1) }; }
  if (k.t === 'n') return skal(linForm(k.a), bruch(-1, 1));
  if (k.t === 'w') throw fehler('Wurzeln in Gleichungssystemen kann ich noch nicht.');
  var a = linForm(k.a), b = linForm(k.b), nicht = 'Das ist kein lineares System: Es dürfen nur Zahlen mal x, y oder z vorkommen, keine Produkte wie x·y oder Potenzen.';
  switch (k.o) {
    case '+': return lsum(a, b, 1);
    case '-': return lsum(a, b, -1);
    case '*': if (!hatVar(a)) return skal(b, a.c); if (!hatVar(b)) return skal(a, b.c); throw fehler(nicht);
    case '/': if (hatVar(b)) throw fehler(nicht); if (ist0(b.c)) throw fehler('Durch 0 darf man nicht teilen.'); return skal(a, durch(bruch(1, 1), b.c));
    case '^':
      if (!hatVar(a) && !hatVar(b) && b.c.d === 1 && Math.abs(b.c.n) <= 12) return { v: {}, c: hoch(a.c, b.c.n) };
      if (!hatVar(b) && b.c.d === 1 && b.c.n === 1) return a;
      throw fehler(nicht);
  }
}
function linText(co, vars, r) {
  var s = '';
  vars.forEach(function (v) {
    var c = co[v] || bruch(0, 1);
    if (ist0(c)) return;
    var neg = c.n < 0, ab = bruch(Math.abs(c.n), c.d), t = (gleich(ab, bruch(1, 1)) ? '' : str(ab) + (ab.d === 1 ? '' : '·')) + v;
    s += s ? (neg ? ' − ' : ' + ') + t : (neg ? '−' : '') + t;
  });
  return (s || '0') + ' = ' + str(r);
}
var ROEM = ['I', 'II', 'III'];
function loeseSystem(texte) {
  var gl = texte.map(function (t) { return zerlege(t.replace(/^\s*(III|II|I)\s*[:.)]\s*/, '')); }), vars = {};
  gl.forEach(function (g, i) {
    if (!g.rechts) throw fehler('Gleichung ' + ROEM[i] + ' hat kein „=“.');
    (g.vars || []).forEach(function (v) { vars[v] = true; });
  });
  vars = Object.keys(vars).sort();
  var n = vars.length;
  if (n < 2 || n > 3) throw fehler('Ich kann Systeme mit 2 oder 3 Unbekannten (x, y, z) lösen.');
  if (gl.length !== n) throw fehler('Für ' + n + ' Unbekannte (' + vars.join(', ') + ') brauche ich genau ' + n + ' Gleichungen, getrennt durch „;“. Du hast ' + gl.length + '.');
  var M = gl.map(function (g) {
    var a = lsum(linForm(g.links), linForm(g.rechts), -1), co = {};
    vars.forEach(function (v) { co[v] = a.v[v] || bruch(0, 1); });
    return { co: co, r: mal(a.c, bruch(-1, 1)) };
  });
  var orig = M.map(function (z) { return { co: Object.assign({}, z.co), r: z.r }; });
  var schritte = [];
  schritte.push({ idee: 'Alle Gleichungen in Normalform schreiben (Unbekannte links, Zahl rechts):', zeilen: M.map(function (z, i) { return ROEM[i] + ':  ' + linText(z.co, vars, z.r); }) });
  for (var c = 0; c < n; c++) {
    var pv = -1;
    for (var i = c; i < n; i++) if (!ist0(M[i].co[vars[c]])) { pv = i; break; }
    if (pv < 0) continue;
    if (pv !== c) {
      var tmp = M[c]; M[c] = M[pv]; M[pv] = tmp;
      schritte.push({ idee: 'Gleichungen ' + ROEM[c] + ' und ' + ROEM[pv] + ' vertauschen, damit ' + vars[c] + ' vorne steht:', zeilen: M.map(function (z, k) { return ROEM[k] + ':  ' + linText(z.co, vars, z.r); }) });
    }
    for (var j = c + 1; j < n; j++) {
      var a = M[j].co[vars[c]];
      if (ist0(a)) continue;
      var f = durch(a, M[c].co[vars[c]]), neu = { co: {}, r: minus(M[j].r, mal(f, M[c].r)) };
      vars.forEach(function (v) { neu.co[v] = minus(M[j].co[v], mal(f, M[c].co[v])); });
      schritte.push({ idee: 'Additionsverfahren: Gleichung ' + ROEM[j] + ' so verändern, dass ' + vars[c] + ' wegfällt: ' + ROEM[j] + ' − ' + kl(f) + ' · ' + ROEM[c] + '.',
        zeilen: [ROEM[j] + ':  ' + linText(neu.co, vars, neu.r)] });
      M[j] = neu;
    }
  }
  for (var z = n - 1; z >= 0; z--) {
    if (vars.every(function (v) { return ist0(M[z].co[v]); })) {
      if (ist0(M[z].r)) { schritte.push({ idee: 'Eine Gleichung ist am Ende 0 = 0: Sie war überflüssig.', zeilen: ['Es gibt unendlich viele Lösungen.'] }); return { schritte: schritte, werte: null, vars: vars, unendlich: true }; }
      schritte.push({ idee: 'Am Ende steht ein Widerspruch.', zeilen: ['0 = ' + str(M[z].r) + ' ist falsch.', 'Das System hat keine Lösung.'] });
      return { schritte: schritte, werte: null, vars: vars, keine: true };
    }
  }
  var werte = {};
  for (var q = n - 1; q >= 0; q--) {
    var v = vars[q], rest = M[q].r, term = str(M[q].r), cq = M[q].co[v];
    for (var k2 = q + 1; k2 < n; k2++) {
      var vk = vars[k2];
      rest = minus(rest, mal(M[q].co[vk], werte[vk]));
      if (!ist0(M[q].co[vk])) term += ' − ' + kl(M[q].co[vk]) + '·' + kl(werte[vk]);
    }
    werte[v] = durch(rest, cq);
    schritte.push({ idee: (q === n - 1 ? 'Von unten nach oben: Aus Gleichung ' : 'Den schon bekannten Wert einsetzen: Aus Gleichung ') + ROEM[q] + ' folgt ' + v + ':',
      zeilen: [v + ' = ' + (q === n - 1 ? str(rest) : '(' + term + ')') + (gleich(cq, bruch(1, 1)) ? '' : ' : ' + kl(cq)) + ' = ' + strMitDez(werte[v])] });
  }
  var probe = orig.map(function (z, i) {
    var s = bruch(0, 1);
    vars.forEach(function (w) { s = plus(s, mal(z.co[w], werte[w])); });
    return ROEM[i] + ':  ' + linText(z.co, vars, bruch(0, 1)).replace(/ = 0$/, '') + ' = ' + str(s) + (gleich(s, z.r) ? '  ✓' : '  ✗');
  });
  schritte.push({ idee: 'Probe: in alle ursprünglichen Gleichungen einsetzen.', zeilen: probe });
  return { schritte: schritte, werte: werte, vars: vars, orig: orig };
}
function systemErgebnis(r) {
  if (r.unendlich) return 'unendlich viele Lösungen';
  if (r.keine) return 'keine Lösung';
  return r.vars.map(function (v) { return v + ' = ' + str(r.werte[v]); }).join(',  ');
}

/* ---------- Funktionen untersuchen ---------- */
function ableit(P) {
  var r = [];
  for (var i = 1; i < P.length; i++) r.push(mal(P[i], bruch(i, 1)));
  return r.length ? r : p0();
}
function fl(P, x) { var r = 0, f = P.map(wert); for (var i = f.length - 1; i >= 0; i--) r = r * x + f[i]; return r; }
function yzu(P, x) { return x.naeherung ? nae(fl(P, x.n)) : pWert(P, x); }
function pkt(x, y) { return '(' + xText(x) + ' | ' + xText(y) + ')'; }
function vorz(P, x) { var v = x.naeherung ? fl(P, x.n) : wert(pWert(P, x)); return Math.abs(v) < 1e-9 ? 0 : v > 0 ? 1 : -1; }
function fPrim(n) { return 'f' + (n === 1 ? '′' : n === 2 ? '″' : '‴') + '(x)'; }
function untersuche(rest) {
  var g = zerlege(rest), notizen = [], schritte = [], punkte = [];
  if (g.rechts) throw fehler('Bei einer Funktion darf nur ein Term nach dem „=“ stehen.');
  if (g.vars && g.vars.length > 1) throw fehler('Ich untersuche Funktionen in x.');
  var P;
  try { P = ausP(g.links, notizen); } catch (e) { if (e.bruch) throw fehler('Funktionen mit x im Nenner kann ich noch nicht untersuchen.'); throw e; }
  var G = grad(P);
  if (notizen.length) schritte.push({ idee: 'Klammern auflösen (ausmultiplizieren):', zeilen: notizen });
  schritte.push({ idee: 'Funktionsterm zusammenfassen' + (G === 2 ? ' (quadratische Funktion, Graph ist eine Parabel)' : G === 1 ? ' (lineare Funktion, Graph ist eine Gerade)' : G === 0 ? ' (konstante Funktion)' : ' (Polynom vom Grad ' + G + ')') + ':', zeilen: ['f(x) = ' + polyText(P)] });
  var c0 = P[0];
  punkte.push({ x: 0, y: wert(c0), t: 'S' });
  schritte.push({ idee: 'Schnittpunkt mit der y-Achse: x = 0 einsetzen.', zeilen: ['f(0) = ' + str(c0), 'Sy(0 | ' + str(c0) + ')'] });
  var ergeb = ['y-Achse: ' + pkt(bruch(0, 1), c0)];
  // Nullstellen
  if (G === 0) {
    schritte.push({ idee: 'Nullstellen: f(x) = 0 setzen.', zeilen: [ist0(c0) ? 'f(x) = 0 gilt für jedes x.' : str(c0) + ' = 0 ist falsch, also keine Nullstelle.'] });
  } else {
    schritte.push({ idee: 'Nullstellen: f(x) = 0 setzen und lösen.', zeilen: [polyText(P) + ' = 0'] });
    var ns = polyLoesen(P, schritte, false);
    ns.forEach(function (x) { punkte.push({ x: wert(x), y: 0, t: 'N' }); });
    ergeb.push(ns.length ? 'Nullstellen: ' + ns.map(function (x) { return 'x = ' + xText(x); }).join(', ') : 'keine Nullstelle');
  }
  // Verhalten im Unendlichen
  if (G >= 1) {
    var l = P[G], pos = l.n > 0, gerade = G % 2 === 0;
    schritte.push({ idee: 'Verhalten für sehr große |x| (entscheidend ist das Glied mit der höchsten Hochzahl):',
      zeilen: ['x → +∞: f(x) → ' + (pos ? '+∞' : '−∞'), 'x → −∞: f(x) → ' + ((pos === gerade) ? '+∞' : '−∞')] });
  }
  // Symmetrie
  if (G >= 1) {
    var nurGerade = P.every(function (c, i) { return i % 2 === 0 || ist0(c); }), nurUngerade = P.every(function (c, i) { return i % 2 === 1 || ist0(c); });
    schritte.push({ idee: 'Symmetrie: Es zählen die Hochzahlen von x.', zeilen: [nurGerade ? 'Nur gerade Hochzahlen: Der Graph ist achsensymmetrisch zur y-Achse.' : nurUngerade ? 'Nur ungerade Hochzahlen: Der Graph ist punktsymmetrisch zum Ursprung.' : 'Gemischte Hochzahlen: Der Graph ist weder zur y-Achse noch zum Ursprung symmetrisch.'] });
  }
  if (G >= 2) {
    var P1 = ableit(P), P2 = ableit(P1), P3 = ableit(P2);
    schritte.push({ idee: 'Ableitungen bilden (Hochzahl nach vorn, dann um 1 verkleinern):', zeilen: ["f′(x) = " + polyText(P1), 'f″(x) = ' + polyText(P2)].concat(G >= 3 ? ['f‴(x) = ' + polyText(P3)] : []) });
    schritte.push({ idee: 'Extrempunkte: Notwendig ist f′(x) = 0.', zeilen: [polyText(P1) + ' = 0'] });
    var ex = polyLoesen(P1, schritte, false), zeilen = [];
    ex.forEach(function (x) {
      var s2 = vorz(P2, x), y = yzu(P, x);
      if (s2 < 0) { zeilen.push('f″(' + xText(x) + ') < 0 → Hochpunkt H' + pkt(x, y)); punkte.push({ x: wert(x), y: wert(y), t: 'H' }); ergeb.push('Hochpunkt H' + pkt(x, y)); }
      else if (s2 > 0) { zeilen.push('f″(' + xText(x) + ') > 0 → ' + (G === 2 ? 'Scheitelpunkt (Tiefpunkt) T' : 'Tiefpunkt T') + pkt(x, y)); punkte.push({ x: wert(x), y: wert(y), t: 'T' }); ergeb.push((G === 2 ? 'Scheitelpunkt T' : 'Tiefpunkt T') + pkt(x, y)); }
      else zeilen.push('f″(' + xText(x) + ') = 0 → kein Extremum, hier liegt höchstens ein Sattelpunkt.');
    });
    schritte.push({ idee: 'Mit der zweiten Ableitung entscheiden (f″ < 0: Hochpunkt, f″ > 0: Tiefpunkt) und den y-Wert berechnen:', zeilen: zeilen.length ? zeilen : ['Keine Extrempunkte.'] });
    if (!ex.length) ergeb.push('keine Extrempunkte');
    if (G >= 3) {
      schritte.push({ idee: 'Wendepunkte: Notwendig ist f″(x) = 0.', zeilen: [polyText(P2) + ' = 0'] });
      var wp = polyLoesen(P2, schritte, false), wz = [];
      wp.forEach(function (x) {
        if (vorz(P3, x) !== 0) { var y = yzu(P, x); wz.push('f‴(' + xText(x) + ') ≠ 0 → Wendepunkt W' + pkt(x, y)); punkte.push({ x: wert(x), y: wert(y), t: 'W' }); ergeb.push('Wendepunkt W' + pkt(x, y)); }
        else wz.push('f‴(' + xText(x) + ') = 0 → hier ist kein Wendepunkt (weiter prüfen).');
      });
      schritte.push({ idee: 'Mit der dritten Ableitung bestätigen (f‴ ≠ 0 heißt Wendepunkt):', zeilen: wz.length ? wz : ['Keine Wendepunkte.'] });
    }
  } else if (G === 1) {
    schritte.push({ idee: 'Steigung ablesen: Bei f(x) = m·x + c ist m der Faktor vor x.', zeilen: ['m = ' + str(P[1]) + (P[1].n > 0 ? ' → steigende Gerade' : ' → fallende Gerade'), 'Eine Gerade hat keine Extrem- und Wendepunkte.'] });
    ergeb.push('Steigung m = ' + str(P[1]));
  }
  return { art: 'Funktion', schritte: schritte, ergebnis: ergeb.join(';  '), graph: { koef: P.map(wert), punkte: punkte }, daten: { art: 'funktion' } };
}

/* ---------- Einstieg ---------- */
function berechne(text) {
  text = String(text || '').trim();
  if (!text) return { fehler: 'Gib einen Term oder eine Gleichung ein, zum Beispiel 3/4 + 2/3 oder 2x + 3 = 11.' };
  try {
    if (/[;\n]/.test(text)) {
      var teile = text.split(/[;\n]/).map(function (t) { return t.trim(); }).filter(Boolean);
      var s = loeseSystem(teile);
      return { art: 'System', schritte: s.schritte, ergebnis: systemErgebnis(s), daten: { art: 'system', s: s, texte: teile } };
    }
    var fm = /^\s*([fgyhp])\s*(\(\s*x\s*\))?\s*=\s*([^=]+)$/i.exec(text);
    if (fm) return untersuche(fm[3]);
    var g = zerlege(text);
    if (g.vars && g.vars.length > 1) throw fehler('Mit x und y in einer Gleichung allein kann ich nicht rechnen. Schreib eine zweite Gleichung dazu, getrennt durch „;“ (zum Beispiel 2x + y = 5; x − y = 1).');
    if (g.rechts) {
      if (!g.hatX) {
        var a = zahlenterm(g.links), b = zahlenterm(g.rechts), ja = gleich(a.ergebnis, b.ergebnis);
        return { art: 'Vergleich', schritte: a.schritte.concat(b.schritte), ergebnis: str(a.ergebnis) + (ja ? ' = ' : ' ≠ ') + str(b.ergebnis) + (ja ? '  → stimmt' : '  → stimmt nicht'), daten: { art: 'vergleich' } };
      }
      var r = loeseGleichung(g);
      return { art: 'Gleichung', schritte: r.schritte, ergebnis: gleichungErgebnis(r), daten: { art: 'gleichung', r: r, g: g } };
    }
    if (!g.hatX) {
      var z = zahlenterm(g.links);
      return { art: 'Bruchrechnung', schritte: z.schritte, ergebnis: strMitDez(z.ergebnis), daten: { art: 'zahl', wert: z.ergebnis } };
    }
    var n = [], p = ausP(g.links, n), st = [];
    if (n.length) st.push({ idee: 'Klammern auflösen (ausmultiplizieren):', zeilen: n });
    st.push({ idee: 'Zusammenfassen, nach Potenzen von x ordnen:', zeilen: [polyText(p)] });
    return { art: 'Term', schritte: st, ergebnis: polyText(p), daten: { art: 'term', P: p } };
  } catch (e) {
    if (e.nutzer) return { fehler: e.message, schritte: e.teil || [] };
    throw e;
  }
}

/* ---------- Ergebnis prüfen ---------- */
function antwortTeile(t) {
  return t.replace(/[{}]/g, ' ').replace(/\bL\s*=/gi, ' ').split(/;|\boder\b|\bund\b|,\s+|\s{2,}/i).map(function (s) { return s.trim(); }).filter(Boolean);
}
function benannt(s) {
  var m = /^([xyz])\s*[₁₂₃0-9]*\s*=\s*(.+)$/i.exec(s);
  return m ? { name: m[1].toLowerCase(), text: m[2] } : { name: null, text: s.replace(/^[a-z]\s*[₁₂₃0-9]*\s*=/i, '') };
}
function zahlAus(text) {
  var g = zerlege(text);
  if (g.rechts || g.hatX) throw fehler('„' + text.trim() + '“ lese ich nicht als Zahl.');
  var e = zahlenterm(g.links).ergebnis;
  return e;
}
function pruefe(aufgabe, antwort) {
  antwort = String(antwort || '').trim();
  if (!antwort) return { ok: null, zeilen: ['Tipp dein Ergebnis ein, dann prüfe ich es.'] };
  var b = berechne(aufgabe);
  if (b.fehler) return { ok: null, zeilen: ['Die Aufgabe kann ich nicht lesen: ' + b.fehler] };
  var d = b.daten;
  try {
    if (d.art === 'gleichung') {
      var r = d.r, kein = /^(keine|leer|∅)/i.test(antwort) || /^\{\s*\}$/.test(antwort), alle = /(alle|jedes|unendlich)/i.test(antwort);
      if (r.alle) return alle ? { ok: true, zeilen: ['Richtig: Die Gleichung stimmt für jedes x.'] } : { ok: false, zeilen: ['Nicht ganz: Beim Zusammenfassen fallen alle x weg, und es bleibt eine wahre Aussage.'] };
      if (!r.loesungen.length) return kein ? { ok: true, zeilen: ['Richtig: Die Gleichung hat keine Lösung.'] } : { ok: false, zeilen: ['Stimmt nicht: Diese Gleichung hat keine Lösung (auch nicht nach Streichen verbotener Werte).'] };
      if (kein || alle) return { ok: false, zeilen: ['Stimmt nicht: Es gibt ' + (r.loesungen.length === 1 ? 'eine Lösung.' : r.loesungen.length + ' Lösungen.')] };
      var treffer = {}, zeilen = [], falsch = 0;
      antwortTeile(antwort).forEach(function (s) {
        var c = zahlAus(benannt(s).text), idx = -1;
        r.loesungen.forEach(function (l, i) { if (idx < 0 && (l.naeherung ? Math.abs(wert(c) - l.n) <= 0.01 * Math.max(1, Math.abs(l.n)) : gleich(l, c))) idx = i; });
        if (idx >= 0) { treffer[idx] = true; zeilen.push('x = ' + str(c) + ' ✓ ist eine Lösung.'); return; }
        falsch++;
        var text = 'x = ' + str(c) + ' ✗ ist keine Lösung.';
        try {
          var l1, r1;
          if (d.g && r.R) { l1 = seitenWert(r.R[0], c); r1 = seitenWert(r.R[1], c); }
          else { l1 = baumWert(d.g.links, c); r1 = baumWert(d.g.rechts, c); }
          if (l1 && r1) text += ' Eingesetzt: links ' + str(l1) + ', rechts ' + str(r1) + '.';
          else text += ' Der Nenner wäre 0.';
        } catch (e) { /* Probe nicht möglich */ }
        zeilen.push(text);
      });
      var fehlen = r.loesungen.length - Object.keys(treffer).length;
      if (!falsch && fehlen > 0) zeilen.push('Es gibt noch ' + (fehlen === 1 ? 'eine weitere Lösung.' : fehlen + ' weitere Lösungen.'));
      return { ok: !falsch && fehlen === 0, zeilen: [(!falsch && fehlen === 0 ? 'Richtig und vollständig.' : !falsch ? 'Bisher richtig, aber noch nicht vollständig.' : 'Nicht alles stimmt.')].concat(zeilen) };
    }
    if (d.art === 'zahl') {
      var c = zahlAus(antwort), v = d.wert, getippt = antwort.replace(/\s/g, '');
      if (gleich(c, v)) {
        var m = /^-?(\d+)[\/:](\d+)$/.exec(getippt);
        return { ok: true, zeilen: ['Richtig.'].concat(m && ggt(Number(m[1]), Number(m[2])) > 1 ? ['Der Bruch lässt sich noch kürzen: ' + str(c) + '.'] : []) };
      }
      if (/[.,]/.test(getippt) && Math.abs(wert(c) - wert(v)) <= 0.0051 * Math.max(1, Math.abs(wert(v)))) return { ok: true, zeilen: ['Richtig (als gerundete Dezimalzahl).', 'Genau: ' + strMitDez(v)] };
      var hinweis = !v.naeherung && gleich(c, mal(v, bruch(-1, 1))) ? 'Das Vorzeichen stimmt nicht.' : !v.naeherung && !ist0(v) && gleich(c, durch(bruch(1, 1), v)) ? 'Das ist der Kehrwert.' : 'Geh den Rechenweg mit „Nächster Tipp“ durch, um die Stelle zu finden.';
      return { ok: false, zeilen: ['Stimmt nicht.', hinweis] };
    }
    if (d.art === 'term') {
      var t = antwort.replace(/^\s*[a-z]\s*(\(\s*x\s*\))?\s*=(?!.*=)/i, ''), g2 = zerlege(t);
      if (g2.rechts) throw fehler('Schreib nur den Term, ohne „=“.');
      var P2 = ausP(g2.links, null), gl = grad(P2) === grad(d.P) && d.P.every(function (c2, i) { return gleich(c2, P2[i]); });
      if (gl) return { ok: true, zeilen: ['Richtig: Dein Term ist gleichwertig zur Aufgabe.', 'Zusammengefasst: ' + polyText(d.P)] };
      var x0 = bruch(2, 1);
      return { ok: false, zeilen: ['Stimmt nicht: Beim Einsetzen von x = 2 ergibt die Aufgabe ' + str(pWert(d.P, x0)) + ', dein Term aber ' + str(pWert(P2, x0)) + '.'] };
    }
    if (d.art === 'system') {
      var s = d.s;
      if (s.unendlich || s.keine) return { ok: null, zeilen: ['Dieses System hat ' + (s.keine ? 'keine Lösung.' : 'unendlich viele Lösungen.')] };
      var gz = [], ok = true, gesehen = {};
      antwortTeile(antwort).forEach(function (st) {
        var bn = benannt(st);
        if (!bn.name) throw fehler('Schreib zu jedem Wert die Unbekannte, zum Beispiel x = 2; y = 1.');
        if (!(bn.name in s.werte)) throw fehler('„' + bn.name + '“ kommt in der Aufgabe nicht vor.');
        var c3 = zahlAus(bn.text);
        gesehen[bn.name] = true;
        if (gleich(c3, s.werte[bn.name])) gz.push(bn.name + ' = ' + str(c3) + ' ✓');
        else { ok = false; gz.push(bn.name + ' = ' + str(c3) + ' ✗ stimmt nicht.'); }
      });
      var fehlt = s.vars.filter(function (v) { return !gesehen[v]; });
      if (fehlt.length) { ok = false; gz.push('Es fehlt noch: ' + fehlt.join(', ') + '.'); }
      return { ok: ok, zeilen: [ok ? 'Richtig und vollständig.' : 'Noch nicht ganz.'].concat(gz) };
    }
    return { ok: null, zeilen: ['Für diese Art von Aufgabe kann ich das Ergebnis noch nicht prüfen. Der Rechenweg mit „Nächster Tipp“ hilft aber beim Vergleichen.'] };
  } catch (e) {
    if (e.nutzer) return { ok: null, zeilen: [e.message] };
    throw e;
  }
}
// Was auf dem Blatt steht: Textzeilen, die nach Rechnung aussehen
function istRechnung(z) {
  return /[0-9xyz√]/.test(z) && /[-+*/:·=^²³−–√;]|\d\s*\(|\)\s*\(/.test(z) && !/[a-wA-WäöüÄÖÜß]{2}/.test(z.replace(/^\s*[fghp]\s*\(x\)/i, ''));
}

window.Algebra = { berechne: berechne, pruefe: pruefe, istRechnung: istRechnung };
})();
