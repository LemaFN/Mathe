/* App-Funktionen: Manifest, Offline-Speicher (Service Worker) und ein Knopf zum Installieren. */
(function () {
  'use strict';
  if (window.top !== window.self) return;          // nicht in eingebetteten Aufgaben
  var skript = document.currentScript && document.currentScript.src;
  var basis = new URL('.', skript || location.href).href;
  var kopf = document.head || document.documentElement;
  function tag(name, attrs) {
    var e = document.createElement(name);
    Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    kopf.appendChild(e);
  }
  if (!document.querySelector('link[rel="manifest"]')) tag('link', { rel: 'manifest', href: basis + 'manifest.webmanifest' });
  if (!document.querySelector('link[rel="apple-touch-icon"]')) tag('link', { rel: 'apple-touch-icon', href: basis + 'app-icons/apple-touch-icon.png' });
  if (!document.querySelector('meta[name="theme-color"]')) tag('meta', { name: 'theme-color', content: '#1b4fa8' });
  tag('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' });
  tag('meta', { name: 'mobile-web-app-capable', content: 'yes' });
  tag('meta', { name: 'apple-mobile-web-app-title', content: 'Mathe' });

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register(basis + 'sw.js', { scope: basis }).catch(function () {});
    });
  }

  /* Installieren-Knopf */
  var installiert = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  if (installiert) return;
  var angebot = null, knopf = null;
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function zeige() {
    if (knopf) return;
    knopf = document.createElement('button');
    knopf.id = 'appKnopf'; knopf.type = 'button'; knopf.textContent = '📲';
    knopf.title = 'Als App installieren'; knopf.setAttribute('aria-label', knopf.title);
    var st = document.createElement('style');
    st.textContent = '#appKnopf{position:fixed;left:58px;bottom:10px;z-index:2147483000;width:40px;height:40px;padding:0;border-radius:50%;border:1px solid #888;background:#fff;color:#000;font-size:19px;line-height:1;cursor:pointer;opacity:.75;box-shadow:0 2px 8px rgba(0,0,0,.3)}' +
      '#appKnopf:hover,#appKnopf:focus{opacity:1}#appHilfe{position:fixed;left:10px;right:10px;bottom:60px;z-index:2147483001;max-width:340px;padding:12px 14px;border:1px solid #777;border-radius:12px;background:#fff;color:#000;font:14px/1.4 Arial,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.4)}' +
      '@media print{#appKnopf,#appHilfe{display:none!important}}';
    kopf.appendChild(st);
    knopf.onclick = function () {
      if (angebot) {
        angebot.prompt();
        angebot.userChoice.then(function () { angebot = null; if (knopf) { knopf.remove(); knopf = null; } }, function () {});
        return;
      }
      var alt = document.getElementById('appHilfe');
      if (alt) { alt.remove(); return; }
      var h = document.createElement('div');
      h.id = 'appHilfe';
      h.textContent = ios
        ? 'App installieren: Tippe in Safari unten auf „Teilen“ (Quadrat mit Pfeil nach oben), dann auf „Zum Home-Bildschirm“.'
        : 'App installieren: Öffne das Browser-Menü und wähle „App installieren“ oder „Zum Startbildschirm hinzufügen“.';
      h.onclick = function () { h.remove(); };
      document.body.appendChild(h);
    };
    document.body.appendChild(knopf);
  }
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); angebot = e;
    if (document.body) zeige(); else document.addEventListener('DOMContentLoaded', zeige);
  });
  window.addEventListener('appinstalled', function () { angebot = null; if (knopf) { knopf.remove(); knopf = null; } });
  if (ios) { if (document.body) zeige(); else document.addEventListener('DOMContentLoaded', zeige); }
})();
