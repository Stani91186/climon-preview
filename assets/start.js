/* Climon – Startseite: Förderrechner, Paketpreis, Anfrageformular */
(function () {
  var $ = function (s) { return document.querySelector(s); }, all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var eur = function (n) { return new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }).format(Math.round(n)) + '\u00a0€'; };

  /* Abbaupfad laut BEG EM vom 17.08.2026, Nr. 8.3.1 a und 8.4.4. Maßgeblich ist der Tag des KfW-Antrags. */
  var STUFEN = [
    { bis: '2027-01-31', kgb: 16, max: 28000 },
    { bis: '2027-07-31', kgb: 12, max: 27250, ab: '1. Februar 2027' },
    { bis: '2028-01-31', kgb: 8, max: 26500, ab: '1. August 2027' },
    { bis: '2028-07-31', kgb: 4, max: 25750, ab: '1. Februar 2028' },
    { bis: '2029-01-31', kgb: 0, max: 25000, ab: '1. August 2028' },
    { bis: '2029-07-31', kgb: 0, max: 24250, ab: '1. Februar 2029' },
    { bis: '2030-01-31', kgb: 0, max: 23500, ab: '1. August 2029' },
    { bis: '2030-07-31', kgb: 0, max: 22750, ab: '1. Februar 2030' },
    { bis: '2030-12-31', kgb: 0, max: 22000, ab: '1. August 2030' }];
  var t = new Date(), heute = t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2);
  var i = 0; while (i < STUFEN.length - 1 && heute > STUFEN[i].bis) i++;
  var JETZT = STUFEN[i], DANN = STUFEN[i + 1];

  var hinweis = $('#frist');
  if (hinweis) {
    if (DANN && DANN.kgb < JETZT.kgb) hinweis.textContent = 'Klimabonus aktuell ' + JETZT.kgb + ' %, ab ' + DANN.ab + (DANN.kgb ? ' nur noch ' + DANN.kgb + ' %' : ' entfällt er');
    else hinweis.hidden = true;
  }
  var tage = $('#tage'), ende = new Date(JETZT.bis + 'T23:59:59'), rest = Math.ceil((ende - t) / 864e5);
  if (tage) tage.textContent = !JETZT.kgb ? 'Der Höchstbetrag sinkt alle sechs Monate' : rest < 90 ? 'Noch ' + rest + (rest === 1 ? ' Tag' : ' Tage') + ' mit ' + JETZT.kgb + ' % Klimabonus' : JETZT.kgb + ' % Klimabonus bis ' + ende.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
  all('#stufen tr[data-bis]').forEach(function (r) { r.classList.toggle('now', r.dataset.bis === JETZT.bis); });

  function val(id) { var b = $(id + ' [aria-pressed="true"]'); return b ? b.dataset.v : null; }
  function gruppe(id, cb) {
    $(id).addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      all(id + ' button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      if (cb) cb(b);
    });
  }

  function rechne() {
    var invest = +val('#qRaum'), alt = val('#qAlt'), selbst = val('#qRolle') === 'selbst', weg = val('#qStill') === 'weg';
    var ek = +val('#qEink'), kind = val('#qKind') === 'ja', zentral = alt === 'gas' || alt === 'bio', alt20 = val('#qAlter') === 'alt';
    var kgbOk = selbst && alt !== 'keine' && !(zentral && !alt20);
    var warum = !selbst ? 'nur für Selbstnutzer' : alt === 'keine' ? 'nur beim Heizungstausch' : !kgbOk ? 'Heizung jünger als 20 Jahre' : 'Heizung bleibt in Betrieb';
    var eff = kind ? ek - 10 : ek, eink = !selbst ? 0 : eff <= 30 ? 40 : eff <= 40 ? 30 : eff <= 50 ? 10 : 0;
    var deckel = selbst && eff <= 30 ? 80 : 70;
    function z(st, w, grund) { var roh = grund + (kgbOk && w ? st.kgb : 0) + eink, s = Math.min(deckel, roh); return { roh: roh, satz: s, eur: Math.min(invest, st.max) * s / 100 }; }
    var a = z(JETZT, weg, 30);
    $('#cZ').textContent = eur(a.eur); $('#cI').textContent = eur(invest); $('#cE').textContent = eur(invest - a.eur);
    function zeile(id, p, grund) { var e = $(id); e.textContent = p ? p + ' %' : '0 %, ' + grund; e.className = p ? '' : 'no'; }
    zeile('#cK', kgbOk && weg ? JETZT.kgb : 0, kgbOk && weg ? 'ausgelaufen' : warum);
    zeile('#cEk', eink, !selbst ? 'nur für Selbstnutzer' : 'über ' + (kind ? '60.000 €' : '50.000 €'));
    $('#cS').textContent = a.satz + ' %' + (a.roh > deckel ? ' (Obergrenze)' : '');
    var r1 = $('#rStill'), r2 = $('#rDann');
    r1.hidden = !(kgbOk && !weg && JETZT.kgb); if (!r1.hidden) $('#cStill').textContent = eur(z(JETZT, true, 30).eur);
    var n = DANN && z(DANN, weg, 30);
    r2.hidden = !(n && n.eur < a.eur); if (!r2.hidden) { $('#lDann').textContent = 'Bei Antrag ab ' + DANN.ab; $('#cDann').textContent = eur(n.eur); }
    var eu = z(JETZT, weg, 15), txt = 'Schätzung nach KfW 458, Merkblatt vom 24.09.2026. Verbindlich ist allein die Zusage der KfW. ';
    txt += 'Ab einem Stichtag im 1. Quartal 2027 beträgt die Grundförderung für Geräte ohne EU-Ursprung nur 15 %. Dann wären es hier ' + eur(eu.eur) + '. ';
    if (!weg && alt !== 'keine') txt += 'Bleibt die alte Heizung, muss der versorgte Bereich zu mindestens 65 % erneuerbar beheizt werden. Das weisen wir bei der Planung nach.';
    $('#cN').textContent = txt;
  }

  /* Fragen nacheinander */
  var pos = 0, start = true;
  function schritte() {
    var alt = val('#qAlt'), l = ['sRaum', 'sAlt'];
    if (alt === 'gas' || alt === 'bio') l.push('sAlter');
    if (alt !== 'keine') l.push('sStill');
    l.push('sRolle'); if (val('#qRolle') === 'selbst') l.push('sEink', 'sKind');
    return l;
  }
  function zeige() {
    var l = schritte(), fertig = pos >= l.length, id = fertig ? 'sFertig' : l[pos];
    all('.q').forEach(function (q) { q.classList.toggle('cur', q.id === id); });
    $('#qT').textContent = fertig ? 'Alle Fragen beantwortet' : 'Frage ' + (pos + 1) + ' von ' + l.length;
    $('#qB').style.width = (fertig ? 100 : pos / l.length * 100) + '%';
    $('#qZ').hidden = !pos;
    if (!start) { var f = $('#' + id + ' [aria-pressed="true"], #' + id + ' h3'); if (f) f.focus({ preventScroll: true }); }
    start = false;
    if (fertig && innerWidth < 901) $('.res').scrollIntoView({ block: 'start' });
  }
  [['#qRaum'], ['#qAlt'], ['#qAlter'], ['#qStill'], ['#qRolle'], ['#qEink'], ['#qKind']].forEach(function (g) {
    gruppe(g[0], function () { rechne(); pos++; setTimeout(zeige, 180); });
  });
  $('#qZ').addEventListener('click', function () { if (pos) pos--; zeige(); });
  rechne(); zeige();

  /* Paket L */
  var P = { 1: 3499, 2: 4599, 3: 6349, 4: 7999, 5: 9499 }, n = 4;
  function paket() {
    $('#pN').textContent = n < 6 ? n + (n === 1 ? ' Innengerät' : ' Innengeräte') : '6 oder mehr'; $('#pM').disabled = n < 2; $('#pP').disabled = n > 5;
    $('#pV').innerHTML = n < 6 ? '<small>ab</small> ' + eur(P[n]) : 'Auf Anfrage';
    $('#pF').textContent = n < 6 ? 'mit 30 % Grundförderung: ' + eur(P[n] * .7) : 'Wir kalkulieren Ihr Projekt einzeln';
  }
  $('#pM').addEventListener('click', function () { n--; paket(); }); $('#pP').addEventListener('click', function () { n++; paket(); }); paket();

  /* Angaben aus Rechner und Paketwahl ins Formular übernehmen */
  var HZ = { oel: 'Ölheizung', etage: 'Gas-Etagenheizung', nacht: 'Nachtspeicherheizung', gas: 'Gas-Zentralheizung', bio: 'Holz oder Pellets', keine: 'Sonstige' };
  function raeume(k) { $('#fRaeume').value = k < 2 ? '1 Raum' : k < 4 ? '2–3 Räume' : k < 6 ? '4–5 Räume' : 'Ganzes Haus'; }
  all('[data-paket]').forEach(function (a) { a.addEventListener('click', function () { var p = a.dataset.paket; raeume(p === 'S' ? 1 : p === 'M' ? 2 : n); }); });
  all('[data-rechner]').forEach(function (a) { a.addEventListener('click', function () { raeume({ 3499: 1, 4599: 2, 6349: 3, 7999: 4, 9499: 5 }[val('#qRaum')]); $('#fAlt').value = HZ[val('#qAlt')]; }); });

  /* Formular */
  var fi = 0, form = $('#leadForm'), T = all('.fst');
  function fzeige(fokus) {
    T.forEach(function (e, k) { e.classList.toggle('cur', k === fi); });
    $('#fT').textContent = 'Schritt ' + (fi + 1) + ' von ' + T.length; $('#fB').style.width = (fi + 1) / T.length * 100 + '%';
    $('#fZ').hidden = !fi; $('#fW').textContent = fi < T.length - 1 ? 'Weiter' : 'Anfrage absenden';
    if (fokus) { var e = T[fi].querySelector('button,input,select'); if (e) e.focus({ preventScroll: true }); }
  }
  var REGEL = {
    fPlz: [function (v) { return /^\d{5}$/.test(v); }, 'Bitte eine fünfstellige Postleitzahl eingeben.'],
    fName: [function (v) { return v.length > 1; }, 'Bitte Ihren Namen eingeben.'],
    fTel: [function (v) { return v.replace(/\D/g, '').length > 5; }, 'Bitte eine Telefonnummer eingeben, unter der wir Sie erreichen.'],
    fMail: [function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }, 'Bitte eine gültige E-Mail-Adresse eingeben.'],
    fOk: [function (v, e) { return e.checked; }, 'Ohne Ihre Zustimmung dürfen wir die Anfrage nicht bearbeiten.']
  };
  function pruefe() {
    var erst = null;
    Object.keys(REGEL).forEach(function (id) {
      var e = $('#' + id); if (!T[fi].contains(e)) return;
      var gut = REGEL[id][0](e.value.trim(), e), m = $('#' + id + 'E');
      e.setAttribute('aria-invalid', String(!gut)); m.textContent = gut ? '' : REGEL[id][1]; m.hidden = gut; if (!gut && !erst) erst = e;
    });
    if (erst) erst.focus(); return !erst;
  }
  gruppe('#fZiel', function () { fi = 1; setTimeout(function () { fzeige(true); }, 180); });
  $('#fZ').addEventListener('click', function () { fi--; fzeige(true); });
  var d3 = new Date(); d3.setDate(d3.getDate() + 3); $('#fDatum').min = d3.toISOString().slice(0, 10);
  fzeige();

  form.addEventListener('submit', function (e) {
    e.preventDefault(); if (!pruefe()) return;
    if (fi < T.length - 1) { fi++; fzeige(true); return; }   // Enter im Zwischenschritt schickt nichts Halbfertiges ab
    var b = $('#fW'), x = $('#fErr'), d = new FormData(form);
    d.append('ziel', $('#fZiel [aria-pressed="true"]').textContent.trim());
    b.disabled = true; b.textContent = 'Wird gesendet …'; x.hidden = true;
    fetch(form.action, { method: 'POST', body: d }).then(function (r) { return r.json(); }).then(function (r) {
      if (!r.ok) throw new Error(r.error || '');
      form.hidden = true; $('#danke').hidden = false; $('#danke h3').focus();
      if (window.gtag) window.gtag('event', 'generate_lead');
    }).catch(function (f) {
      b.disabled = false; fzeige(); x.hidden = false;
      $('#fErrT').textContent = f instanceof SyntaxError || f instanceof TypeError || !f.message ? 'Die Anfrage konnte gerade nicht übermittelt werden.' : f.message + '.';
    });
  });
})();
