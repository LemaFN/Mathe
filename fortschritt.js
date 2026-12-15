/* Lernfortschritt: je Aufgabe „erledigt“ oder „nochmal üben“ merken.
 * - Gliederung: Knopf neben jedem Aufgabenlink, Zähler, Filter und Zurücksetzen.
 * - Aufgabenseiten: kleine Leiste unten in der Mitte.
 * Der Stand liegt auf dem Gerät (localStorage). Wer im Heft angemeldet ist, bekommt ihn auf alle Geräte
 * abgeglichen (eine Zeile „_fortschritt“ in der Tabelle pruef_aufgaben; je Aufgabe gewinnt die jüngste Änderung). */
(function () {
'use strict';
if (window.Fortschritt) return;

var ROW = '_fortschritt';
var Sync = null;

function ladeSkript(src) {
  return new Promise(function (ok) {
    var s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = ok;
    document.head.appendChild(s);
  });
}
var bereit = window.HeftSync ? Promise.resolve() : ladeSkript('heft-sync.js');

function scope() { return Sync && Sync.konto ? Sync.konto.id : 'lokal'; }
function schluessel() { return 'fortschritt:' + scope(); }
function lesen() {
  try { var d = JSON.parse(localStorage.getItem(schluessel())); return d && typeof d === 'object' ? d : {}; } catch (e) { return {}; }
}
function schreiben(d) { try { localStorage.setItem(schluessel(), JSON.stringify(d)); } catch (e) {} }
function kanon(o) { return JSON.stringify(Object.keys(o).sort().map(function (k) { return [k, o[k]]; })); }

var hoerer = [];
function melde() { hoerer.forEach(function (f) { try { f(); } catch (e) {} }); }

function stand(id) { var e = lesen()[id]; return e ? e[0] : ''; }
function setze(id, st) {
  var d = lesen();
  d[id] = [st || '', Date.now()];
  schreiben(d); melde(); spaeter();
}
function zuruecksetzen(passt) {
  var d = lesen(), jetzt = Date.now(), n = 0;
  Object.keys(d).forEach(function (id) {
    if (d[id][0] && passt(id, d[id][0])) { d[id] = ['', jetzt]; n++; }
  });
  schreiben(d); melde(); spaeter();
  return n;
}

/* ---------- Abgleich ---------- */
var kette = Promise.resolve(), timer = null;
function spaeter() { clearTimeout(timer); timer = setTimeout(function () { abgleichen().catch(function () {}); }, 1500); }
function abgleichen() {
  var lauf = kette.then(abgleich);
  kette = lauf.catch(function () {});
  return lauf;
}
function mische(a, b) {
  var o = {};
  [a, b].forEach(function (m) {
    Object.keys(m).forEach(function (k) { if (!o[k] || m[k][1] > o[k][1]) o[k] = m[k]; });
  });
  return o;
}
function abgleich() {
  if (!Sync || !Sync.konto || !Sync.rest) return Promise.resolve();
  var kid = Sync.konto.id;
  return Sync.rest('/rest/v1/pruef_aufgaben?select=inhalt&user_id=eq.' + kid + '&id=eq.' + ROW).then(function (zeilen) {
    var fern = (zeilen[0] && zeilen[0].inhalt && zeilen[0].inhalt.stand) || {};
    var lok = lesen(), m = mische(lok, fern);
    if (kanon(m) !== kanon(lok)) { schreiben(m); melde(); }
    if (kanon(m) === kanon(fern)) return;
    return Sync.rest('/rest/v1/pruef_aufgaben?on_conflict=user_id,id', {
      method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal',
      body: { user_id: kid, id: ROW, inhalt: { ts: Date.now(), stand: m } }
    });
  });
}
window.addEventListener('online', spaeter);
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') spaeter(); });

window.Fortschritt = {
  bereit: bereit, stand: stand, setze: setze, zuruecksetzen: zuruecksetzen, abgleichen: abgleichen,
  auf: function (f) { hoerer.push(f); },
  alle: function () { var d = lesen(), o = {}; Object.keys(d).forEach(function (k) { if (d[k][0]) o[k] = d[k][0]; }); return o; }
};

var SYMBOL = { '': '○', ok: '✓', nochmal: '↻' };
var TITEL = { '': 'Noch nicht markiert. Tippen: erledigt', ok: 'Erledigt. Tippen: nochmal üben', nochmal: 'Nochmal üben. Tippen: Markierung entfernen' };
var NAECHSTER = { '': 'ok', ok: 'nochmal', nochmal: '' };

var stil = document.createElement('style');
stil.textContent = '.fpB{margin:0 0 0 4px;padding:0;width:24px;height:24px;border-radius:50%;border:1px solid #888;background:#fff;color:#555;font:bold 14px/1 Arial,sans-serif;cursor:pointer;vertical-align:middle}' +
  '.fpB.ok{background:#1b8a3c;border-color:#1b8a3c;color:#fff}.fpB.nochmal{background:#e8890c;border-color:#e8890c;color:#fff}' +
  'td.fp-ok{background:#d9f3de!important}td.fp-nochmal{background:#ffe8c4!important}' +
  '#fpBox{max-width:760px;margin:10px auto;padding:8px 12px;font-family:Verdana,sans-serif;font-size:14px;border:2px solid #008080;border-radius:10px;background:#f4fbfb;color:#111}' +
  '#fpBox .balken{height:10px;border-radius:6px;background:#dde;overflow:hidden;display:flex;margin:6px 0}' +
  '#fpBox .balken i{display:block;height:100%}#fpBox .balken .g{background:#1b8a3c}#fpBox .balken .o{background:#e8890c}' +
  '#fpBox button,#fpBox select{font:14px Verdana,sans-serif;padding:5px 9px;border:1px solid #008080;border-radius:8px;background:#fff;color:#006666;cursor:pointer;margin:2px 2px 2px 0}' +
  '#fpBox button.an{background:#008080;color:#fff}#fpBox details{margin-top:6px}#fpBox summary{cursor:pointer;color:#555;font-size:13px}' +
  '#fpLeiste{position:fixed;left:50%;transform:translateX(-50%);bottom:10px;z-index:2147482999;display:flex;gap:4px;padding:4px;background:#fff;border:1px solid #888;border-radius:22px;box-shadow:0 2px 8px rgba(0,0,0,.3);font-family:Verdana,sans-serif}' +
  '#fpLeiste button{font:13px Verdana,sans-serif;white-space:nowrap;padding:6px 10px;border:1px solid #888;border-radius:18px;background:#fff;color:#111;cursor:pointer}' +
  '#fpLeiste button.ok{background:#1b8a3c;border-color:#1b8a3c;color:#fff}#fpLeiste button.nochmal{background:#e8890c;border-color:#e8890c;color:#fff}' +
  '@media print{#fpLeiste,.fpB,#fpBox{display:none!important}}';
(document.head || document.documentElement).appendChild(stil);

/* ---------- Gliederung ---------- */
function gliederung() {
  var tabelle = document.getElementById('table3');
  if (!tabelle || !/\/gliederung\.html$/.test(location.pathname)) return false;
  var eintraege = [], jahre = {}, filter = 'alle';
  Array.prototype.forEach.call(tabelle.querySelectorAll('td'), function (z) { if (/^\d{4}$/.test(z.textContent.trim())) jahre[z.textContent.trim()] = true; });
  Array.prototype.forEach.call(tabelle.querySelectorAll('a[href]'), function (a) {
    var m = /^aufgabe_(\d{4}_[a-z0-9_]+)\.html$/i.exec(a.getAttribute('href'));
    if (!m) return;
    m[1] = m[1].toLowerCase();
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'fpB'; b.dataset.id = m[1];
    b.onclick = function () { setze(m[1], NAECHSTER[stand(m[1])]); };
    a.parentNode.insertBefore(b, a.nextSibling);
    eintraege.push({ id: m[1], a: a, b: b, z: a.closest('td') });
  });
  var ids = {};
  eintraege.forEach(function (e) { ids[e.id] = true; });
  var gesamt = Object.keys(ids).length;

  var box = document.createElement('div');
  box.id = 'fpBox';
  var anker = document.getElementById('gSuche');
  if (anker) anker.parentNode.insertBefore(box, anker.nextSibling); else tabelle.parentNode.insertBefore(box, tabelle);

  function zeichne() {
    var s = lesen(), ok = 0, noch = 0;
    Object.keys(ids).forEach(function (id) { var t = s[id] ? s[id][0] : ''; if (t === 'ok') ok++; else if (t === 'nochmal') noch++; });
    eintraege.forEach(function (e) {
      var t = s[e.id] ? s[e.id][0] : '';
      e.b.className = 'fpB' + (t ? ' ' + t : '');
      e.b.textContent = SYMBOL[t]; e.b.title = TITEL[t]; e.b.setAttribute('aria-label', TITEL[t]);
      if (e.z) { e.z.classList.toggle('fp-ok', t === 'ok'); e.z.classList.toggle('fp-nochmal', t === 'nochmal'); }
      var zeigen = filter === 'alle' || (filter === 'offen' ? !t : t === filter);
      e.a.style.display = e.b.style.display = zeigen ? '' : 'none';
    });
    box.textContent = '';
    var kopf = document.createElement('div');
    kopf.innerHTML = '<b>Fortschritt</b>: <span></span>';
    kopf.lastChild.textContent = ok + ' erledigt · ' + noch + ' nochmal üben · ' + (gesamt - ok - noch) + ' offen (von ' + gesamt + ')';
    box.appendChild(kopf);
    var balken = document.createElement('div'); balken.className = 'balken';
    var g = document.createElement('i'); g.className = 'g'; g.style.width = (100 * ok / gesamt) + '%';
    var o = document.createElement('i'); o.className = 'o'; o.style.width = (100 * noch / gesamt) + '%';
    balken.appendChild(g); balken.appendChild(o); box.appendChild(balken);
    [['alle', 'Alle'], ['offen', 'Offen'], ['nochmal', '↻ Nochmal üben'], ['ok', '✓ Erledigt']].forEach(function (f) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = f[1];
      if (filter === f[0]) b.className = 'an';
      b.onclick = function () { filter = f[0]; zeichne(); };
      box.appendChild(b);
    });
    var d = document.createElement('details');
    var sm = document.createElement('summary'); sm.textContent = 'Zurücksetzen …'; d.appendChild(sm);
    var wahl = document.createElement('select'); wahl.setAttribute('aria-label', 'Was zurücksetzen');
    [['alle', 'Alles'], ['ok', 'Nur „erledigt“'], ['nochmal', 'Nur „nochmal üben“']].concat(Object.keys(jahre).sort().reverse().map(function (j) { return ['j' + j, 'Nur Jahr ' + j]; }))
      .forEach(function (p) { var op = document.createElement('option'); op.value = p[0]; op.textContent = p[1]; wahl.appendChild(op); });
    var weg = document.createElement('button'); weg.type = 'button'; weg.textContent = 'Zurücksetzen';
    weg.onclick = function () {
      var w = wahl.value, text = wahl.options[wahl.selectedIndex].text;
      if (!confirm('Markierungen zurücksetzen: ' + text + '?')) return;
      var n = zuruecksetzen(function (id, t) {
        return w === 'alle' || w === t || (w.charAt(0) === 'j' && id.indexOf(w.slice(1) + '_') === 0);
      });
      alert(n + ' Markierung(en) entfernt.');
    };
    d.appendChild(wahl); d.appendChild(weg); box.appendChild(d);
    if (!ok && !noch) { var h = document.createElement('p'); h.style.cssText = 'font-size:12px;color:#555;margin:6px 0 0'; h.textContent = 'Tipp: Der runde Knopf neben jeder Aufgabe markiert sie. Einmal tippen: erledigt, zweimal: nochmal üben, dreimal: wieder leer.'; box.appendChild(h); }
  }
  zeichne();
  hoerer.push(zeichne);
  return true;
}

/* ---------- Aufgabenseiten ---------- */
function seitenId() {
  var m = /\/(?:aufgabe|loesung|strategie)_(\d{4}_[a-z0-9_]+)\.html$/i.exec(location.pathname) ||
    /\/(\d{4}_(?!uebersicht)[a-z0-9_]+)\.html$/i.exec(location.pathname);
  if (m) return m[1].toLowerCase();
  if (/\/aufgabe-eigene\.html$/.test(location.pathname)) {
    var q = new URLSearchParams(location.search).get('id') || '';
    return /^[a-z0-9_]{1,64}$/.test(q) ? q : '';
  }
  return '';
}
function leiste(id) {
  var l = document.createElement('div');
  l.id = 'fpLeiste';
  var a = document.createElement('button'), b = document.createElement('button');
  a.type = b.type = 'button';
  a.textContent = '✓ Erledigt'; b.textContent = '↻ Nochmal üben';
  a.onclick = function () { setze(id, stand(id) === 'ok' ? '' : 'ok'); };
  b.onclick = function () { setze(id, stand(id) === 'nochmal' ? '' : 'nochmal'); };
  function zeichne() { var t = stand(id); a.className = t === 'ok' ? 'ok' : ''; b.className = t === 'nochmal' ? 'nochmal' : ''; }
  zeichne(); hoerer.push(zeichne);
  l.appendChild(a); l.appendChild(b);
  document.body.appendChild(l);
}

function start() {
  Sync = window.HeftSync || null;
  var ok = gliederung();
  var id = ok ? '' : seitenId();
  if (id && window.top === window.self) leiste(id);
  abgleichen().catch(function () {});
}
bereit.then(function () {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
});
window.addEventListener('storage', function (e) { if (e.key === schluessel()) melde(); });
})();
