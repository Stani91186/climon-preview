/* Climon – Navigation und Einwilligung (alle Seiten) */
(function () {
  var d = document, menu = d.querySelector('.menu'), links = d.getElementById('links');
  if (menu) {
    var set = function (o) { links.classList.toggle('open', o); menu.setAttribute('aria-expanded', o); };
    menu.addEventListener('click', function () { set(!links.classList.contains('open')); });
    links.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && links.classList.contains('open')) { set(false); menu.focus(); } });
  }

  /* Google Consent Mode v2: Standard = verweigert */
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied', wait_for_update: 500 });

  /* >>> IDs hier einmal eintragen, dann gelten sie auf allen Seiten <<< */
  var GOOGLE_ADS_ID = '';   // z. B. 'AW-123456789'
  var META_PIXEL_ID = '';   // z. B. '123456789012345'

  var geladen = false;
  function marketing() {
    if (geladen) return; geladen = true;
    gtag('consent', 'update', { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted', analytics_storage: 'granted' });
    if (GOOGLE_ADS_ID) {
      var s = d.createElement('script'); s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GOOGLE_ADS_ID; d.head.appendChild(s);
      gtag('js', new Date()); gtag('config', GOOGLE_ADS_ID);
    }
    if (META_PIXEL_ID) {
      !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, d, 'script', 'https://connect.facebook.net/de_DE/fbevents.js');
      window.fbq('init', META_PIXEL_ID); window.fbq('track', 'PageView');
    }
  }
  var braucht = !!(GOOGLE_ADS_ID || META_PIXEL_ID), cc = d.getElementById('cc');
  function lesen() { try { return localStorage.getItem('cc-consent'); } catch (e) { return null; } }
  function wahl(alles) {
    var vorher = lesen();
    try { localStorage.setItem('cc-consent', alles ? 'all' : 'necessary'); } catch (e) {}
    cc.hidden = true;
    if (alles) marketing(); else if (vorher === 'all') location.reload();
  }
  d.getElementById('ccJa').addEventListener('click', function () { wahl(true); });
  d.getElementById('ccNein').addEventListener('click', function () { wahl(false); });
  d.querySelectorAll('.cc-open').forEach(function (b) { b.addEventListener('click', function () {
    cc.hidden = false; d.getElementById('ccStand').textContent = braucht ? '' : 'Zurzeit sind keine Marketing-Dienste aktiv.'; d.getElementById('ccNein').focus(); }); });
  if (lesen() === 'all') marketing();
  else if (braucht && lesen() !== 'necessary') cc.hidden = false;
})();

/* Rückruf-Fenster und Messpunkte für Anrufe */
(function () {
  var d = document, dlg = d.getElementById('rr'), f = d.getElementById('rrF'), g = function (i) { return d.getElementById(i); };
  d.querySelectorAll('[data-rr]').forEach(function (b) { b.addEventListener('click', function () {
    if (!dlg.showModal) { location.href = 'tel:+4915224290826'; return; }
    f.hidden = false; g('rrD').hidden = true; g('rrE').hidden = true; dlg.showModal(); g('rrN').focus();
  }); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('.rx')) dlg.close(); });
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var m = g('rrN').value.trim().length < 2 ? ['rrN', 'Bitte Ihren Namen eingeben.'] : g('rrP').value.replace(/\D/g, '').length < 6 ? ['rrP', 'Bitte eine Telefonnummer eingeben.'] : !g('rrO').checked ? ['rrO', 'Bitte stimmen Sie der Verwendung Ihrer Angaben zu.'] : null;
    ['rrN', 'rrP', 'rrO'].forEach(function (i) { g(i).setAttribute('aria-invalid', String(!!m && m[0] === i)); });
    var x = g('rrE'), b = g('rrB'); if (m) { x.textContent = m[1]; x.hidden = false; g(m[0]).focus(); return; }
    var D = new FormData(f); D.append('seite', location.pathname); x.hidden = true; b.disabled = true; b.textContent = 'Wird gesendet …';
    fetch(f.action, { method: 'POST', body: D }).then(function (r) { return r.json(); }).then(function (r) { if (!r.ok) throw 0;
      f.reset(); f.hidden = true; g('rrD').hidden = false; g('rrD').querySelector('h2').focus(); window.gtag('event', 'generate_lead', { method: 'rueckruf' });
    }).catch(function () { x.textContent = 'Das hat gerade nicht geklappt. Bitte rufen Sie uns an: 0152 2429 0826'; x.hidden = false; }).finally(function () { b.disabled = false; b.textContent = 'Rückruf anfordern'; });
  });
  d.addEventListener('click', function (e) { var a = e.target.closest('a[href^="tel:"],a[href*="wa.me"]'); if (a) window.gtag('event', a.href.indexOf('tel:') ? 'whatsapp_klick' : 'anruf_klick'); });
})();
