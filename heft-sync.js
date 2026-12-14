/* Konto und Synchronisierung für das Mathe-Heft (Supabase).
 * Grundsatz: Das Heft liegt immer zuerst auf dem Gerät. Das Netz ist nur Abgleich.
 * Der Schlüssel unten ist öffentlich; geschützt sind die Daten durch die
 * Zugriffsregeln der Datenbank (siehe supabase/heft.sql). */
(function () {
'use strict';

var URL_ = 'https://oddwttjvdyenopelhjwj.supabase.co';
var KEY = 'sb_publishable_WreK1piiO-B2bbjDP-3saA_uZDlH2GJ';
var MAILDOMAIN = 'heft.lemafn.github.io';   // Pseudo-Adresse, empfängt keine Post
var SITZUNG = 'heft-sitzung';

function leseSitzung() {
  try { return JSON.parse(localStorage.getItem(SITZUNG)); } catch (e) { return null; }
}
function setzeSitzung(s) {
  if (s) localStorage.setItem(SITZUNG, JSON.stringify(s));
  else localStorage.removeItem(SITZUNG);
}
var konto = (leseSitzung() || {}).konto || null;   // Konto, mit dem diese Seite geladen wurde

function ruf(pfad, opt) {
  opt = opt || {};
  var kopf = { apikey: KEY, 'Content-Type': 'application/json' };
  if (opt.token) kopf.Authorization = 'Bearer ' + opt.token;
  if (opt.prefer) kopf.Prefer = opt.prefer;
  var abbruch = new AbortController();
  var uhr = setTimeout(function () { abbruch.abort(); }, 15000);
  return fetch(URL_ + pfad, {
    method: opt.method || 'GET', headers: kopf, signal: abbruch.signal,
    body: opt.body ? JSON.stringify(opt.body) : undefined
  }).then(function (r) {
    return r.text().then(function (t) {
      var d = null;
      try { d = t ? JSON.parse(t) : null; } catch (e) {}
      if (!r.ok) {
        var f = new Error((d && (d.fehler || d.msg || d.message || d.error_description)) || ('Fehler ' + r.status));
        f.status = r.status;
        f.code = d && (d.error_code || d.code);
        throw f;
      }
      return d;
    });
  }).finally(function () { clearTimeout(uhr); });
}

function merke(antwort, name) {
  var s = {
    zugang: antwort.access_token,
    erneuern: antwort.refresh_token,
    bis: Date.now() + (antwort.expires_in - 60) * 1000,
    konto: { id: antwort.user.id, name: name }
  };
  setzeSitzung(s);
  return s;
}
// Gültigen Zugang liefern, aber nur für das Konto dieser Seite
function token() {
  function hole() {
    var s = leseSitzung();
    if (!s || !konto || s.konto.id !== konto.id) return Promise.reject(new Error('Nicht angemeldet'));
    if (Date.now() < s.bis) return Promise.resolve(s.zugang);
    return ruf('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: s.erneuern } })
      .then(function (a) { return merke(a, s.konto.name).zugang; })
      .catch(function (f) {
        if (f.status === 400 || f.status === 401) f.neuAnmelden = true;
        throw f;
      });
  }
  return navigator.locks ? navigator.locks.request('heft-token', hole) : hole();
}

function anmelden(name, passwort) {
  return ruf('/auth/v1/token?grant_type=password', {
    method: 'POST', body: { email: name + '@' + MAILDOMAIN, password: passwort }
  }).then(function (a) { return merke(a, name).konto; }, function (f) {
    if (f.status === 400) f.message = 'Benutzername oder Passwort stimmt nicht.';
    throw f;
  });
}
function registrieren(name, passwort) {
  return ruf('/functions/v1/heft-konto', { method: 'POST', body: { aktion: 'registrieren', name: name, passwort: passwort } })
    .then(function () { return anmelden(name, passwort); });
}
function loescheKonto() {
  return token().then(function (t) {
    return ruf('/functions/v1/heft-konto', { method: 'POST', token: t, body: { aktion: 'loeschen' } });
  });
}
function abmelden() {
  var s = leseSitzung();
  setzeSitzung(null);
  if (!s) return Promise.resolve();
  return ruf('/auth/v1/logout?scope=local', { method: 'POST', token: s.zugang }).catch(function () {});
}

/* ---------- Abgleich ---------- */
// Gleicher Inhalt ergibt immer denselben Fingerabdruck, egal in welcher Reihenfolge die Felder stehen
function sortiert(w) {
  if (Array.isArray(w)) return '[' + w.map(sortiert).join(',') + ']';
  if (w && typeof w === 'object') {
    return '{' + Object.keys(w).filter(function (k) { return w[k] !== undefined; }).sort()
      .map(function (k) { return JSON.stringify(k) + ':' + sortiert(w[k]); }).join(',') + '}';
  }
  return JSON.stringify(w);
}
function inhalt(s) { return { striche: s.striche, texte: s.texte, koepfe: s.koepfe }; }
function abdruck(s) {
  var t = sortiert(inhalt(s)), a = 0xdeadbeef, b = 0x41c6ce57;
  for (var i = 0; i < t.length; i++) {
    var c = t.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  return t.length + ':' + (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
function istLeer(s) { return !s.striche.length && !s.texte.length && !s.koepfe.length; }
function offen(s) { return (s.basis > 0 || !istLeer(s)) && abdruck(s) !== s.sync; }
function ordne(seiten) {
  seiten.sort(function (a, b) {
    var x = a.pos === undefined ? Infinity : a.pos, y = b.pos === undefined ? Infinity : b.pos;
    return x === y ? 0 : x - y;
  });
}
function vergibPositionen(seiten) {
  var vorher = 0;
  seiten.forEach(function (s, i) {
    if (s.pos === undefined || s.pos <= vorher) {
      var danach = seiten.slice(i + 1).find(function (n) { return n.pos > vorher; });
      s.pos = danach ? (vorher + danach.pos) / 2 : vorher + 1;
    }
    vorher = s.pos;
  });
}

// app: { seiten(), beschaeftigt(), uebernehme(seiten, geaendert), speichereLokal(), neueId() }
function gleicheAb(app) {
  var kid = konto.id;
  function tabelle(frage, opt) {
    return token().then(function (t) {
      opt = opt || {};
      opt.token = t;
      return ruf('/rest/v1/heft_seiten' + frage, opt);
    });
  }
  function holen() {
    return tabelle('?select=id,version,weg:inhalt->geloescht&user_id=eq.' + kid).then(function (liste) {
      var lokal = {}, server = {}, vorgemerkt = {};
      app.seiten().forEach(function (s) { lokal[s.id] = s; });
      liste.forEach(function (r) { server[r.id] = r; });
      // Hier gelöscht, inzwischen anderswo geändert: Änderung behalten, Seite kommt zurück
      var loeschen = app.geloescht();
      for (var i = loeschen.length - 1; i >= 0; i--) {
        var r = server[loeschen[i].id];
        if (!r || r.version > loeschen[i].basis) loeschen.splice(i, 1);
        else vorgemerkt[loeschen[i].id] = true;
      }
      var ids = liste.filter(function (r) {
        if (vorgemerkt[r.id] || (r.weg && !lokal[r.id])) return false;
        return !lokal[r.id] || r.version > (lokal[r.id].basis || 0);
      })
        .map(function (r) { return r.id; });
      if (!ids.length) return;
      return tabelle('?select=id,position,inhalt,version&user_id=eq.' + kid + '&id=in.(' + ids.map(encodeURIComponent).join(',') + ')')
        .then(einfuegen);
    });
  }
  function einfuegen(zeilen) {
    if (app.beschaeftigt()) return;           // gerade wird geschrieben: beim nächsten Mal
    var seiten = app.seiten().slice(), geaendert = [];
    var nochNie = !seiten.some(function (s) { return s.basis > 0; });
    if (!nochNie) vergibPositionen(seiten);   // neu eingefügte Seiten behalten ihren Platz
    zeilen.forEach(function (z) {
      if (z.inhalt.geloescht) {               // auf einem anderen Gerät gelöscht
        var n = seiten.findIndex(function (s) { return s.id === z.id; });
        if (n < 0) return;
        var weg = seiten[n];
        if (offen(weg)) { weg.id = app.neueId(); weg.basis = 0; weg.sync = ''; }   // hier noch geändert: behalten
        else seiten.splice(n, 1);
        geaendert.push(z.id);
        return;
      }
      var neu = {
        id: z.id, pos: z.position, basis: z.version,
        striche: z.inhalt.striche || [], texte: z.inhalt.texte || [], koepfe: z.inhalt.koepfe || []
      };
      neu.sync = abdruck(neu);
      var i = seiten.findIndex(function (s) { return s.id === z.id; });
      if (i < 0) { seiten.push(neu); geaendert.push(neu.id); return; }
      var alt = seiten[i];
      if (abdruck(alt) === neu.sync) {        // gleicher Inhalt
        alt.basis = neu.basis; alt.sync = neu.sync; alt.pos = neu.pos;
        return;
      }
      if (offen(alt)) {                       // auf beiden Geräten geändert: beide behalten
        var kopie = { id: app.neueId(), pos: neu.pos + 0.001, striche: alt.striche, texte: alt.texte, koepfe: alt.koepfe };
        seiten.push(kopie);
      }
      seiten[i] = neu;
      geaendert.push(neu.id);
    });
    // Beim ersten Abgleich die unbenutzte leere Startseite entfernen
    if (nochNie && geaendert.length) seiten = seiten.filter(function (s) { return s.basis > 0 || !istLeer(s); });
    ordne(seiten);
    app.uebernehme(seiten, geaendert);
  }
  function senden() {
    vergibPositionen(app.seiten());
    var ids = app.seiten().filter(offen).map(function (s) { return s.id; });
    var kollision = false, zuGross = false;
    return ids.reduce(function (kette, id) {
      return kette.then(function () {
        var s = app.seiten().find(function (x) { return x.id === id; });
        if (!s || !offen(s)) return;
        var stand = abdruck(s), basis = s.basis || 0;
        var zeile = { position: s.pos, inhalt: JSON.parse(JSON.stringify(inhalt(s))), version: basis + 1 };
        var anfrage = basis
          ? tabelle('?user_id=eq.' + kid + '&id=eq.' + encodeURIComponent(id) + '&version=eq.' + basis,
              { method: 'PATCH', body: zeile, prefer: 'return=representation' })
          : tabelle('', { method: 'POST', body: Object.assign({ user_id: kid, id: id }, zeile), prefer: 'return=representation' });
        return anfrage.then(function (antwort) {
          if (!antwort || !antwort.length) { kollision = true; return; }
          var aktuell = app.seiten().find(function (x) { return x.id === id; });
          if (aktuell) { aktuell.basis = basis + 1; aktuell.sync = stand; }
        }, function (f) {
          if (f.status === 409) { kollision = true; return; }
          if (f.code === '23514') { zuGross = true; return; }
          throw f;
        });
      });
    }, Promise.resolve()).then(function () {
      return app.geloescht().slice().reduce(function (kette, e) {
        return kette.then(function () {
          return tabelle('?user_id=eq.' + kid + '&id=eq.' + encodeURIComponent(e.id) + '&version=eq.' + e.basis,
            { method: 'PATCH', body: { inhalt: { geloescht: true }, version: e.basis + 1 }, prefer: 'return=representation' })
            .then(function (antwort) {
              if (!antwort || !antwort.length) { kollision = true; return; }
              var l = app.geloescht(), i = l.findIndex(function (x) { return x.id === e.id; });
              if (i >= 0) l.splice(i, 1);
            });
        });
      }, Promise.resolve());
    }).then(function () {
      if (zuGross) throw new Error('Eine Seite ist zu voll zum Hochladen. Nimm eine neue Seite.');
      return kollision;
    });
  }
  function lauf() {
    return holen().then(senden).then(function (kollision) {
      if (kollision) return holen().then(senden);
    }).then(function () { app.speichereLokal(); });
  }
  return navigator.locks ? navigator.locks.request('heft-abgleich', lauf) : lauf();
}

// Für andere Seiten (z. B. eigene Prüfungsaufgaben): Anfrage an die Datenbank mit dem Zugang des angemeldeten Kontos
function rest(frage, opt) {
  opt = Object.assign({}, opt || {});
  return token().then(function (t) { opt.token = t; return ruf(frage, opt); });
}

window.HeftSync = {
  rest: rest,
  konto: konto,
  schluessel: konto ? 'heft:' + konto.id : 'heft',
  anmelden: anmelden,
  registrieren: registrieren,
  abmelden: abmelden,
  loescheKonto: loescheKonto,
  gleicheAb: gleicheAb,
  offen: offen,
  SITZUNG: SITZUNG,
  leseSitzung: leseSitzung
};
})();
