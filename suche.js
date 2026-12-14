/* Suche in der Gliederung: Thema, Jahr oder Nummer eintippen (z. B. "parabel 2022" oder "a2 5"). */
(function () {
  'use strict';
  function start() {
    var tabelle = document.getElementById('table3');
    if (!tabelle) return;
    var eintraege = [], themen = [];       // themen: je Spalte das aktuelle Thema
    function text(z) { return z.textContent.replace(/\s+/g, ' ').trim(); }
    Array.prototype.forEach.call(tabelle.rows, function (zeile) {
      var zellen = Array.prototype.slice.call(zeile.cells), spalte = 0, info = [];
      zellen.forEach(function (z) {
        var breite = z.colSpan || 1;
        info.push({ z: z, von: spalte, bis: spalte + breite });
        spalte += breite;
      });
      var hatLink = zeile.querySelector('a[href]');
      var inhalt = info.filter(function (i) { return text(i.z); });
      var istThema = !hatLink && inhalt.length && inhalt.every(function (i) { return !/^\d{4}$/.test(text(i.z)) && text(i.z).length > 3; });
      if (istThema) { themen = inhalt.map(function (i) { return { von: i.von, bis: i.bis, name: text(i.z) }; }); return; }
      info.forEach(function (i) {
        var a = i.z.querySelector('a[href]');
        if (!a) return;
        var jahr = '';
        for (var j = info.indexOf(i) - 1; j >= 0; j--) if (/^\d{4}$/.test(text(info[j].z))) { jahr = text(info[j].z); break; }
        var thema = '';
        themen.forEach(function (t) { if (i.von >= t.von && i.von < t.bis) thema = t.name; });
        eintraege.push({ href: a.getAttribute('href'), nr: text(a), jahr: jahr, thema: thema,
          suche: (thema + ' ' + jahr + ' ' + text(a) + ' ' + text(a).replace(/[\/-]/g, ' ')).toLowerCase() });
      });
    });
    var box = document.createElement('div');
    box.id = 'gSuche';
    box.innerHTML = '<input type="search" id="gSucheFeld" placeholder="🔍 Suchen: Thema, Jahr oder Nummer (z. B. Parabel 2022)" autocomplete="off" aria-label="Aufgaben suchen">' +
      '<div id="gSucheTreffer" role="list"></div>';
    var st = document.createElement('style');
    st.textContent = '#gSuche{max-width:760px;margin:10px auto;font-family:Verdana,sans-serif}' +
      '#gSucheFeld{width:100%;box-sizing:border-box;padding:10px 12px;font-size:16px;border:2px solid #008080;border-radius:10px}' +
      '#gSucheTreffer{margin-top:6px}#gSucheTreffer a{display:block;padding:8px 10px;margin:3px 0;border:1px solid #0000FF;border-radius:8px;background:#fff;color:#00c;text-decoration:none;font-size:14px}' +
      '#gSucheTreffer a b{color:#008080}#gSucheTreffer p{margin:6px 2px;font-size:13px;color:#555}';
    document.head.appendChild(st);
    tabelle.parentNode.insertBefore(box, tabelle);
    // Selbst hinzugefügte Aufgaben (eigene-aufgaben.js) kommen mit in die Suche
    function eigene() {
      if (!window.EigeneAufgaben) return;
      EigeneAufgaben.alle().then(function (l) {
        eintraege = eintraege.filter(function (e) { return !e.eigen; });
        l.forEach(function (r) {
          var nr = EigeneAufgaben.nummer(r);
          eintraege.push({ eigen: true, href: 'aufgabe-eigene.html?id=' + encodeURIComponent(r.id), nr: nr, jahr: String(r.jahr), thema: r.thema || 'Eigene Aufgabe',
            suche: ((r.thema || '') + ' ' + r.jahr + ' ' + nr + ' ' + nr.replace(/[\/-]/g, ' ') + ' eigene ' + String(r.text).slice(0, 300)).toLowerCase() });
        });
      });
    }
    eigene();
    window.addEventListener('eigene-aufgaben', eigene);
    var feld = box.querySelector('input'), liste = box.querySelector('#gSucheTreffer');
    feld.addEventListener('input', function () {
      var worte = feld.value.toLowerCase().replace(/[\/-]/g, ' ').split(/\s+/).filter(Boolean);
      liste.textContent = '';
      if (!worte.length) return;
      var treffer = eintraege.filter(function (e) { return worte.every(function (w) { return e.suche.indexOf(w) >= 0; }); });
      treffer.slice(0, 60).forEach(function (e) {
        var a = document.createElement('a');
        a.href = e.href; a.target = '_blank';
        var b = document.createElement('b'); b.textContent = e.jahr + ' · ' + e.nr;
        a.appendChild(b); a.appendChild(document.createTextNode(' – ' + e.thema));
        liste.appendChild(a);
      });
      var p = document.createElement('p');
      p.textContent = treffer.length ? (treffer.length > 60 ? 'Die ersten 60 von ' + treffer.length + ' Treffern. Such genauer.' : treffer.length + ' Treffer') : 'Nichts gefunden. Versuch es mit einem Stichwort wie „Parabel“ oder einem Jahr.';
      liste.appendChild(p);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
