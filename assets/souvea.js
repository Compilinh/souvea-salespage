/* Souvea: Consent, Meta-Pixel, Clarity und Weitergabe von fbclid/UTM.
   Pixel und Clarity laden erst nach Zustimmung. Einstellungen ganz oben. */
(function () {
  'use strict';
  var PIXEL_ID = '994197009757866';
  var CLARITY_ID = 'zoa7kt8uvl';
  var KEY = 'souvea-consent';
  var VERSION = 1;
  var PARAMS = ['fbclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  var queue = [];
  var pixelOn = false;

  /* ---- Meta-Pixel ---- */
  function loadPixel() {
    if (pixelOn) return;
    pixelOn = true;
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
    document,'script','https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', PIXEL_ID);
    fbq('track', 'PageView');
    queue.forEach(function (a) { fbq.apply(null, a); });
    queue = [];
  }
  /* Seiten rufen souvea.track('ViewContent', {...}) auf; ohne Zustimmung wird gepuffert. */
  function track() {
    var a = ['track'].concat([].slice.call(arguments));
    if (pixelOn && window.fbq) fbq.apply(null, a); else queue.push(a);
  }

  /* ---- Clarity ---- */
  var clarityOn = false;
  function loadClarity() {
    if (clarityOn) return;
    clarityOn = true;
    (function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
    t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
    y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script",CLARITY_ID);
    window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
  }

  function apply(d) {
    if (d.marketing) loadPixel();
    if (d.statistik) loadClarity();
    document.dispatchEvent(new CustomEvent('souvea:consent', { detail: d }));
  }

  /* ---- fbclid/UTM an interne Links und Shop-Links hängen ---- */
  function withParams(href) {
    var here = new URLSearchParams(location.search);
    try {
      var u = new URL(href, location.href);
      PARAMS.forEach(function (k) { if (here.get(k) && !u.searchParams.has(k)) u.searchParams.set(k, here.get(k)); });
      return u.toString();
    } catch (e) { return href; }
  }
  function passParams() {
    document.querySelectorAll('a[href]').forEach(function (a) {
      var h = a.getAttribute('href');
      if (!h || h.charAt(0) === '#' || h.indexOf('mailto:') === 0) return;
      if (/bestellen\.html|souvea\.de\/cart\//.test(h)) a.href = withParams(h);
    });
  }

  /* ---- Consent-Banner (mit gleichwertigem „Nur notwendige“) ---- */
  function read() {
    try { var d = JSON.parse(localStorage.getItem(KEY)); return d && d.version === VERSION ? d : null; }
    catch (e) { return null; }
  }
  function save(stat, mark) {
    var d = { version: VERSION, statistik: !!stat, marketing: !!mark, zeit: new Date().toISOString() };
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
    var b = document.getElementById('cb'); if (b) b.hidden = true;
    apply(d);
  }
  function banner(prefill) {
    var b = document.getElementById('cb');
    if (!b) {
      b = document.createElement('div');
      b.className = 'cb'; b.id = 'cb';
      b.setAttribute('role', 'dialog'); b.setAttribute('aria-labelledby', 'cb-t');
      b.innerHTML =
        '<div class="cb__card"><p class="cb__t" id="cb-t">Cookies auf souvea.de</p>' +
        '<p class="cb__x">Wir nutzen Cookies, damit der Shop funktioniert. Mit Ihrer Zustimmung messen wir zusätzlich, wie die Seite genutzt wird, und zeigen Ihnen passende Werbung. Jederzeit im Footer änderbar. Mehr in der <a href="https://souvea.de/policies/privacy-policy">Datenschutzerklärung</a>.</p>' +
        '<div class="cb__p" id="cb-p" hidden>' +
        '<label><input type="checkbox" checked disabled><span><b>Notwendig</b> (immer an)' +
        '<span class="cb__d">Warenkorb, Bestellvorgang, Sicherheit. Ohne sie funktioniert der Shop nicht.</span></span></label>' +
        '<label><input type="checkbox" id="cb-s"><span><b>Statistik</b>' +
        '<span class="cb__d">Auswertung, wie die Seite genutzt wird (z. B. Scrollen und Klicks, mit Microsoft Clarity), damit wir sie verbessern können.</span></span></label>' +
        '<label><input type="checkbox" id="cb-m"><span><b>Marketing</b>' +
        '<span class="cb__d">Damit wir Ihnen Werbung zeigen können, die zu Ihnen passt, statt zufälliger Anzeigen (Meta-Pixel).</span></span></label></div>' +
        '<div class="cb__a"><button type="button" class="all" data-cb="alle">Alle akzeptieren</button></div>' +
        '<div class="cb__m"><button type="button" id="cb-tg">Einstellungen</button>' +
        '<button type="button" data-cb="auswahl" id="cb-sv" hidden>Auswahl speichern</button></div></div>';
      document.body.appendChild(b);
      b.addEventListener('click', function (ev) {
        var t = ev.target.closest('[data-cb]');
        if (t) {
          var w = t.getAttribute('data-cb');
          if (w === 'alle') save(true, true);
          else if (w === 'nur') save(false, false);
          else save(document.getElementById('cb-s').checked, document.getElementById('cb-m').checked);
        }
        if (ev.target.id === 'cb-tg') {
          var p = document.getElementById('cb-p');
          p.hidden = !p.hidden; document.getElementById('cb-sv').hidden = p.hidden;
        }
      });
    }
    if (prefill) {
      document.getElementById('cb-s').checked = !!prefill.statistik;
      document.getElementById('cb-m').checked = !!prefill.marketing;
      document.getElementById('cb-p').hidden = false;
      document.getElementById('cb-sv').hidden = false;
    }
    b.hidden = false;
  }

  window.souvea = { track: track, withParams: withParams };

  document.addEventListener('DOMContentLoaded', function () {
    passParams();
    var d = read();
    if (d) apply(d); else banner(null);
    var s = document.getElementById('cookie-settings');
    if (s) s.addEventListener('click', function (e) { e.preventDefault(); banner(read() || {}); });
    var y = document.getElementById('yr'); if (y) y.textContent = new Date().getFullYear();
  });
})();
