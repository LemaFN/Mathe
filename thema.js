/* Dunkelmodus: folgt dem Gerät, per Knopf umschaltbar (merkt sich die Wahl).
 * Umsetzung über Farbumkehr der ganzen Seite, damit auch die alten Seiten ohne Umbau mitmachen. */
(function () {
  'use strict';
  if (window.top !== window.self) return;        // in eingebetteten Aufgaben macht die äußere Seite das
  var h = document.documentElement, KEY = 'thema';
  function lies() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function schreib(v) { try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch (e) {} }
  var mq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  function dunkel() { var w = lies(); return w ? w === 'dunkel' : !!(mq && mq.matches); }
  var knopf = null;
  function anwenden() {
    h.classList.toggle('dunkel', dunkel());
    if (knopf) { knopf.textContent = dunkel() ? '☀️' : '🌙'; knopf.title = dunkel() ? 'Helle Ansicht' : 'Dunkle Ansicht'; knopf.setAttribute('aria-label', knopf.title); }
  }
  var st = document.createElement('style');
  st.textContent = 'html.dunkel{filter:invert(1) hue-rotate(180deg);background:#fff}' +
    '#themaKnopf{position:fixed;left:10px;bottom:10px;z-index:2147483000;width:40px;height:40px;padding:0;border-radius:50%;border:1px solid #888;background:#fff;color:#000;font-size:20px;line-height:1;cursor:pointer;opacity:.75;box-shadow:0 2px 8px rgba(0,0,0,.3)}' +
    '#themaKnopf:hover,#themaKnopf:focus{opacity:1}' +
    '@media print{html.dunkel{filter:none!important;background:#fff!important}#themaKnopf{display:none!important}}';
  (document.head || h).appendChild(st);
  anwenden();                                     // früh, damit nichts aufblitzt
  function baue() {
    knopf = document.createElement('button');
    knopf.id = 'themaKnopf'; knopf.type = 'button';
    knopf.onclick = function () { schreib(dunkel() ? 'hell' : 'dunkel'); anwenden(); };
    document.body.appendChild(knopf);
    anwenden();
  }
  // App-Funktionen (installierbar, offline) hängen sich hier mit ein
  (function () {
    var me = document.currentScript, pw = document.createElement('script');
    pw.src = me && me.src ? me.src.replace(/thema\.js(\?.*)?$/, 'pwa.js') : 'pwa.js';
    (document.head || h).appendChild(pw);
  })();
  if (document.body) baue(); else document.addEventListener('DOMContentLoaded', baue);
  if (mq && mq.addEventListener) mq.addEventListener('change', anwenden);
  window.addEventListener('storage', function (e) { if (e.key === KEY) anwenden(); });
})();
