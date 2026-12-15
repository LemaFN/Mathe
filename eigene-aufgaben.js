/* Eigene Prüfungsaufgaben: anlegen, speichern, abgleichen, anzeigen.
 * Die Aufgaben liegen zuerst auf dem Gerät (IndexedDB). Wer im Heft angemeldet ist, bekommt sie
 * zusätzlich auf alle Geräte abgeglichen (Tabelle pruef_aufgaben, siehe supabase/heft.sql).
 * Sicherung als Datei geht immer. Die Seiten aufgabe-neu.html und aufgabe-eigene.html nutzen das hier. */
(function () {
'use strict';
if (window.EigeneAufgaben) return;

var Sync = window.HeftSync || null;

var THEMEN = ['Bruchgleichungen, Quadratische Gleichungen', 'Lineare Gleichungssysteme', 'Sparen, Zinsen, Zinseszins, Prozent, Diagramme',
  'Preise, Preisbewegungen, Währung', 'Funktionen, Parabeln', 'Trigonometrie', 'Quadratische Pyramiden', 'Stümpfe', 'Besondere Pyramiden',
  'Zusammengesetzte Körper', 'Streckenzüge und Flächen auf Körpern und im Raum', 'Prismen, Würfel, Quader', 'Berechnung mit Variablen',
  'Berechnung ohne Verwendung gerundeter Werte', 'Verstehen und Begründen'];
var TEILE = {
  a1: { name: 'A1 – Pflichtteil ohne Taschenrechner', kurz: 'A1' },
  a2: { name: 'A2 – Pflichtteil mit Taschenrechner', kurz: 'A2' },
  b: { name: 'B – Wahlteil', kurz: 'B' },
  u: { name: 'Übung / Sonstiges', kurz: 'Ü' }
};
var MAX_BYTES = 1300000;             // Bilder und Texte einer Aufgabe zusammen (die Datenbank erlaubt 1,5 MB)

function scope() { return Sync && Sync.konto ? Sync.konto.id : 'lokal'; }
function norm(nr) { return String(nr || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
// Gleiche Schreibweise wie bei den alten Seiten: 2025_a1_p5, 2025_b_1a
function idVon(r) {
  var n = norm(r.nr), j = parseInt(r.jahr, 10);
  if (!n || !(j >= 1900 && j <= 2999) || !TEILE[r.teil]) return '';
  return j + '_' + r.teil + '_' + ((r.teil === 'a1' || r.teil === 'a2') && /^\d/.test(n) ? 'p' : '') + n;
}
function nummer(r) { return TEILE[r.teil].kurz + '/' + String(r.nr).trim(); }
function titel(r) { return r.jahr + ' · ' + nummer(r); }
function vergleich(a, b) {
  return (b.jahr - a.jahr) || a.teil.localeCompare(b.teil) || String(a.nr).localeCompare(String(b.nr), 'de', { numeric: true });
}

/* ---------- lokaler Speicher ---------- */
var dbP = null, mem = {};
function db() {
  if (!dbP) dbP = new Promise(function (ok) {
    try {
      var r = indexedDB.open('mathe-eigene', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('a', { keyPath: 'k' }); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { ok(null); };
    } catch (e) { ok(null); }
  });
  return dbP;
}
function alleRoh() {
  return db().then(function (d) {
    if (!d) return Object.keys(mem).map(function (k) { return mem[k]; });
    return new Promise(function (ok, fehler) {
      var r = d.transaction('a').objectStore('a').getAll();
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { fehler(r.error); };
    });
  });
}
function legeAb(rec) {
  return db().then(function (d) {
    if (!d) { mem[rec.k] = rec; return; }
    return new Promise(function (ok, fehler) {
      var t = d.transaction('a', 'readwrite');
      t.objectStore('a').put(rec);
      t.oncomplete = ok;
      t.onerror = t.onabort = function () { fehler(t.error || new Error('Speichern auf dem Gerät hat nicht geklappt.')); };
    });
  });
}

var FELDER = ['jahr', 'teil', 'nr', 'punkte', 'thema', 'text', 'bilder', 'loesung', 'loesBilder', 'term'];
function inhaltVon(rec) {
  var o = { ts: rec.ts };
  if (rec.geloescht) { o.geloescht = true; return o; }
  FELDER.forEach(function (f) { o[f] = rec[f]; });
  return o;
}
function ausInhalt(id, inh) {
  var rec = { k: scope() + '/' + id, scope: scope(), id: id, ts: Number(inh.ts) || 0, sync: Number(inh.ts) || 0 };
  if (inh.geloescht) { rec.geloescht = true; return rec; }
  FELDER.forEach(function (f) { rec[f] = inh[f]; });
  rec.bilder = rec.bilder || []; rec.loesBilder = rec.loesBilder || [];
  return rec;
}

function alle() {
  var s = scope();
  return alleRoh().then(function (l) { return l.filter(function (r) { return r.scope === s && !r.geloescht; }).sort(vergleich); });
}
function hole(id) {
  var s = scope();
  return alleRoh().then(function (l) { return l.find(function (r) { return r.scope === s && r.id === id && !r.geloescht; }) || null; });
}

// r: { jahr, teil, nr, punkte, thema, text, bilder, loesung, loesBilder, term, altId }
function speichere(r) {
  var id = idVon(r);
  if (!id) return Promise.reject(new Error('Jahr, Teil und Nummer brauchen sinnvolle Werte (zum Beispiel 2025, A1, 5).'));
  if (!String(r.text || '').trim() && !(r.bilder || []).length) return Promise.reject(new Error('Schreib den Aufgabentext hin oder füg ein Bild hinzu.'));
  var rec = {
    k: scope() + '/' + id, scope: scope(), id: id, ts: Date.now(), sync: 0,
    jahr: parseInt(r.jahr, 10), teil: r.teil, nr: String(r.nr).trim(), punkte: String(r.punkte || '').trim(),
    thema: String(r.thema || '').trim(), text: String(r.text || ''), bilder: r.bilder || [],
    loesung: String(r.loesung || ''), loesBilder: r.loesBilder || [], term: String(r.term || '').trim()
  };
  if (JSON.stringify(inhaltVon(rec)).length > MAX_BYTES) return Promise.reject(new Error('Die Bilder sind zusammen zu groß. Nimm weniger oder kleinere Bilder.'));
  return legeAb(rec).then(function () {
    return r.altId && r.altId !== id ? loesche(r.altId) : null;
  }).then(function () { abgleichenSpaeter(); return id; });
}
function loesche(id) {
  var rec = { k: scope() + '/' + id, scope: scope(), id: id, ts: Date.now(), sync: 0, geloescht: true };
  return legeAb(rec).then(function () { abgleichenSpaeter(); });
}

/* ---------- Abgleich mit dem Konto ---------- */
var kette = Promise.resolve();
function abgleichenSpaeter() { gleicheAb().catch(function () {}); }
function gleicheAb() {
  var lauf = kette.then(abgleich);
  kette = lauf.catch(function () {});
  return lauf;
}
function abgleich() {
  if (!Sync || !Sync.konto || !Sync.rest) return Promise.resolve('lokal');
  var kid = Sync.konto.id, s = scope(), basis = '/rest/v1/pruef_aufgaben';
  return Promise.all([Sync.rest(basis + '?select=id,ts:inhalt->>ts&user_id=eq.' + kid), alleRoh()]).then(function (erg) {
    var fern = {}, lok = {}, hoch = [], runter = [], gleich = [];
    erg[0].forEach(function (r) { if (r.id.charAt(0) !== '_') fern[r.id] = Number(r.ts) || 0; });   // „_…“ sind Zeilen anderer Funktionen (Fortschritt)
    erg[1].forEach(function (r) { if (r.scope === s) lok[r.id] = r; });
    Object.keys(lok).forEach(function (id) {
      var r = lok[id];
      if (r.ts === r.sync) return;
      if (!(id in fern) || r.ts > fern[id]) hoch.push(r);
      else if (r.ts === fern[id]) gleich.push(r);
    });
    Object.keys(fern).forEach(function (id) { if (!lok[id] || fern[id] > lok[id].ts) runter.push(id); });
    return gleich.reduce(function (k, r) { return k.then(function () { r.sync = r.ts; return legeAb(r); }); }, Promise.resolve())
      .then(function () {
        return hoch.reduce(function (k, r) {
          return k.then(function () {
            return Sync.rest(basis + '?on_conflict=user_id,id', {
              method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal',
              body: { user_id: kid, id: r.id, inhalt: inhaltVon(r) }
            }).then(function () { r.sync = r.ts; return legeAb(r); });
          });
        }, Promise.resolve());
      }).then(function () {
        if (!runter.length) return [];
        return Sync.rest(basis + '?select=id,inhalt&user_id=eq.' + kid + '&id=in.(' + runter.map(encodeURIComponent).join(',') + ')');
      }).then(function (zeilen) {
        return zeilen.reduce(function (k, z) { return k.then(function () { return legeAb(ausInhalt(z.id, z.inhalt)); }); }, Promise.resolve())
          .then(function () {
            if (zeilen.length) window.dispatchEvent(new Event('eigene-aufgaben'));
            return 'abgeglichen';
          });
      });
  });
}
window.addEventListener('online', abgleichenSpaeter);

/* ---------- Sicherung als Datei ---------- */
function exportiere() {
  return alle().then(function (l) {
    return JSON.stringify({ art: 'mathe-eigene-aufgaben', version: 1, aufgaben: l.map(function (r) { return inhaltVon(r); }) });
  });
}
function importiere(text) {
  var d;
  try { d = JSON.parse(text); } catch (e) { return Promise.reject(new Error('Das ist keine Sicherungsdatei.')); }
  if (!d || d.art !== 'mathe-eigene-aufgaben' || !Array.isArray(d.aufgaben)) return Promise.reject(new Error('Das ist keine Sicherungsdatei für Aufgaben.'));
  return alleRoh().then(function (roh) {
    var vorhanden = {}, neu = 0;
    roh.forEach(function (r) { if (r.scope === scope()) vorhanden[r.id] = r; });
    return d.aufgaben.reduce(function (k, inh) {
      return k.then(function () {
        var id = idVon(inh);
        if (!id || inh.geloescht) return;
        var v = vorhanden[id];
        if (v && v.ts >= (Number(inh.ts) || 0) && !v.geloescht) return;
        var rec = ausInhalt(id, inh);
        rec.ts = Number(inh.ts) || Date.now(); rec.sync = 0;
        neu++;
        return legeAb(rec);
      });
    }, Promise.resolve()).then(function () { abgleichenSpaeter(); return neu; });
  });
}

/* ---------- Anzeige: Text mit einfacher Schreibweise ---------- */
// x^2 → hoch, a_1 → tief, {a}/{b} → Bruch, sqrt(…) → √, <=  >=  !=  +-  ->  *  pi
function ersatz(t) {
  return t.replace(/<=/g, '≤').replace(/>=/g, '≥').replace(/!=/g, '≠').replace(/\+-/g, '±').replace(/->/g, '→')
    .replace(/\*/g, '·').replace(/sqrt\s*(?=[(\d])/g, '√').replace(/\bpi\b/g, 'π');
}
function fuelle(ziel, t) {
  var re = /\{([^{}]*)\}\/\{([^{}]*)\}|([\^_])(\{[^{}]*\}|\([^()]*\)|[-+]?[0-9a-zA-Z]+)/g, pos = 0, m;
  while ((m = re.exec(t))) {
    if (m.index > pos) ziel.appendChild(document.createTextNode(t.slice(pos, m.index)));
    var e;
    if (m[3]) {
      e = document.createElement(m[3] === '^' ? 'sup' : 'sub');
      e.textContent = m[4].replace(/^[{(]|[})]$/g, '');
    } else {
      e = document.createElement('span'); e.className = 'bruch';
      var z = document.createElement('span'), n = document.createElement('span');
      fuelle(z, m[1]); fuelle(n, m[2]);
      e.appendChild(z); e.appendChild(n);
    }
    ziel.appendChild(e);
    pos = re.lastIndex;
  }
  if (pos < t.length) ziel.appendChild(document.createTextNode(t.slice(pos)));
}
function formatiere(ziel, text) {
  ziel.textContent = '';
  String(text || '').split('\n').forEach(function (zeile, i) {
    if (i) ziel.appendChild(document.createElement('br'));
    fuelle(ziel, ersatz(zeile));
  });
}

/* ---------- Bilder verkleinern ---------- */
function bildKlein(datei) {
  return new Promise(function (ok, fehler) {
    var url = URL.createObjectURL(datei), img = new Image();
    img.onload = function () {
      var max = 1100, f = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      var c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * f)); c.height = Math.max(1, Math.round(img.naturalHeight * f));
      var x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      x.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      ok(c.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = function () { URL.revokeObjectURL(url); fehler(new Error('Dieses Bild konnte ich nicht lesen.')); };
    img.src = url;
  });
}

window.EigeneAufgaben = {
  THEMEN: THEMEN, TEILE: TEILE, idVon: idVon, titel: titel, nummer: nummer,
  alle: alle, hole: hole, speichere: speichere, loesche: loesche, gleicheAb: gleicheAb,
  exportiere: exportiere, importiere: importiere, formatiere: formatiere, bildKlein: bildKlein,
  maxBytes: MAX_BYTES
};

/* ---------- Gliederung: Kasten mit den eigenen Aufgaben ---------- */
function gliederung() {
  var tabelle = document.getElementById('table3');
  if (!tabelle) return;
  var box = document.createElement('details');
  box.id = 'eigeneBox';
  var st = document.createElement('style');
  st.textContent = '#eigeneBox{max-width:760px;margin:10px auto;font-family:Verdana,sans-serif;border:2px solid #008080;border-radius:10px;padding:8px 12px;background:#f4fbfb;color:#111}' +
    '#eigeneBox summary{cursor:pointer;font-weight:bold;color:#006666;font-size:15px}#eigeneBox h4{margin:12px 0 4px;font-size:13px;color:#006666}' +
    '#eigeneBox a.e{display:inline-block;margin:2px 4px 2px 0;padding:6px 10px;border:1px solid #00c;border-radius:8px;background:#fff;color:#00c;text-decoration:none;font-size:14px}' +
    '#eigeneBox a.neu{display:inline-block;margin-top:10px;padding:8px 12px;border-radius:8px;background:#008080;color:#fff;text-decoration:none;font-size:14px}' +
    '#eigeneBox p{font-size:13px;color:#555;margin:6px 0}';
  document.head.appendChild(st);
  var anker = document.getElementById('gSuche') || tabelle;
  anker.parentNode.insertBefore(box, anker === tabelle ? tabelle : anker.nextSibling);
  function zeige() {
    alle().then(function (l) {
      box.textContent = '';
      var s = document.createElement('summary');
      s.textContent = '➕ Eigene Aufgaben' + (l.length ? ' (' + l.length + ')' : '');
      box.appendChild(s);
      var gruppen = {}, reihe = [];
      l.forEach(function (r) { var t = r.thema || 'Ohne Thema'; if (!gruppen[t]) { gruppen[t] = []; reihe.push(t); } gruppen[t].push(r); });
      reihe.sort(function (a, b) {
        var x = THEMEN.indexOf(a), y = THEMEN.indexOf(b);
        return (x < 0 ? 99 : x) - (y < 0 ? 99 : y) || a.localeCompare(b);
      });
      if (!l.length) { var p = document.createElement('p'); p.textContent = 'Hier erscheinen Prüfungsaufgaben, die du selbst hinzufügst, zum Beispiel ein neues Prüfungsjahr.'; box.appendChild(p); }
      reihe.forEach(function (t) {
        var h = document.createElement('h4'); h.textContent = t; box.appendChild(h);
        gruppen[t].forEach(function (r) {
          var a = document.createElement('a'); a.className = 'e'; a.href = 'aufgabe-eigene.html?id=' + encodeURIComponent(r.id);
          a.textContent = titel(r); box.appendChild(a);
        });
      });
      var n = document.createElement('a'); n.className = 'neu'; n.href = 'aufgabe-neu.html'; n.textContent = '➕ Aufgabe hinzufügen';
      box.appendChild(document.createElement('br')); box.appendChild(n);
    });
  }
  zeige();
  window.addEventListener('eigene-aufgaben', zeige);
  gleicheAb().catch(function () {});
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', gliederung); else gliederung();
})();
