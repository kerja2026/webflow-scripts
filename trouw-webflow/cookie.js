/* =============================================================
   PRAKTIJK TROUW — COOKIEMELDING EN GOOGLE ANALYTICS
   De melding is het component Cookiemelding in de footer
   (.cookie_component). In het Style-panel staat hij op display none.
   Dit script toont hem, bewaart de keuze en laadt Google Analytics
   pas na "Accepteren". Voor die keuze gaat er niets naar Google.

   De knoppen herkent het script aan hun link:
     #cookies-weigeren      nee
     #cookies-accepteren    ja
     #cookie-instellingen   opent de melding opnieuw (footer)

   Op pagina's onder NOT_MEASURED laadt Analytics niet, omdat het adres
   iets zegt over de klacht van de bezoeker. Het adres van zo'n pagina
   gaat ook niet mee als herkomst van de volgende pagina.

   id       = meet-ID van Google Analytics
   hosts    = alleen op deze adressen wordt gemeten, dus niet op staging
   version  = verhoog dit als de tekst of het doel wijzigt; dan
              verschijnt de melding opnieuw bij iedereen
   days     = hoe lang een keuze geldig blijft, en de levensduur van
              de cookies van Analytics
   ============================================================= */
(function () {
  var CK = {
    id: 'G-6DR8KHZ22F',
    hosts: ['www.praktijktrouw.nl', 'praktijktrouw.nl'],
    version: 1,
    days: 180,
    key: 'trouw-cookies'
  };
  var NOT_MEASURED = /^\/behandelingen(\/|$)/;

  var html = document.documentElement;
  var card = document.querySelector('.cookie_component');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var opener = null;
  var loaded = false;

  /* ---------- KEUZE BEWAREN ---------- */
  var read = function () {
    try {
      var c = JSON.parse(localStorage.getItem(CK.key));
      if (!c || c.version !== CK.version) return null;
      if (Date.now() - Date.parse(c.date) > CK.days * 864e5) return null;
      return c.choice === 'ja' || c.choice === 'nee' ? c.choice : null;
    } catch (e) { return null; }
  };
  var save = function (choice) {
    try {
      localStorage.setItem(CK.key, JSON.stringify({ choice: choice, date: new Date().toISOString(), version: CK.version }));
    } catch (e) {}
  };

  /* ---------- GOOGLE ANALYTICS ---------- */
  var mayMeasure = function () {
    return CK.hosts.indexOf(location.hostname) > -1 && !NOT_MEASURED.test(location.pathname);
  };

  /* Alleen campagnecodes (utm_) blijven in het adres staan */
  var cleanLocation = function () {
    var keep = new URLSearchParams();
    new URLSearchParams(location.search).forEach(function (v, k) { if (/^utm_/.test(k)) keep.append(k, v); });
    var q = keep.toString();
    return location.origin + location.pathname + (q ? '?' + q : '');
  };
  /* Van de eigen site gaat alleen het domein mee, nooit de pagina */
  var cleanReferrer = function () {
    if (!document.referrer) return '';
    try {
      var r = new URL(document.referrer);
      return CK.hosts.indexOf(r.hostname) > -1 ? r.origin + '/' : document.referrer;
    } catch (e) { return ''; }
  };

  var gtag = function () { window.dataLayer.push(arguments); };

  var start = function () {
    window['ga-disable-' + CK.id] = false;
    if (loaded || !mayMeasure()) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    gtag('js', new Date());
    gtag('config', CK.id, {
      page_location: cleanLocation(),
      page_referrer: cleanReferrer(),
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: CK.days * 86400
    });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + CK.id;
    document.head.appendChild(s);
  };

  var stop = function () {
    window['ga-disable-' + CK.id] = true;
    var root = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (!/^_ga(_|$)/.test(name)) return;
      ['', ';domain=' + location.hostname, ';domain=.' + root].forEach(function (d) {
        document.cookie = name + '=;path=/;max-age=0' + d;
      });
    });
  };

  var track = function (name) {
    if (loaded && read() === 'ja') gtag('event', name);
  };

  /* ---------- MELDING TONEN EN SLUITEN ---------- */
  var move = [
    { opacity: 0, transform: 'translateY(1em)' },
    { opacity: 1, transform: 'none' }
  ];
  var show = function () {
    if (!card) return;
    card.style.display = 'block';
    if (!reduced && card.animate) card.animate(move, { duration: 450, easing: 'cubic-bezier(.22,1,.36,1)' });
  };
  var hide = function () {
    if (!card) return;
    var done = function () { card.style.display = 'none'; };
    if (reduced || !card.animate) done();
    else card.animate(move.slice().reverse(), { duration: 250, easing: 'ease-in' }).onfinish = done;
    if (opener) { opener.focus({ preventScroll: true }); opener = null; }
  };
  var choose = function (choice) {
    save(choice);
    if (choice === 'ja') start(); else stop();
    hide();
  };

  if (card) {
    /* Naar de body: in de footer schuift hij mee met de paginatransitie */
    document.body.appendChild(card);
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', 'Cookies');
    card.tabIndex = -1;
    card.style.outline = 'none';
    card.querySelectorAll('a[href*="#cookies-"]').forEach(function (a) {
      a.setAttribute('role', 'button');
      a.addEventListener('keydown', function (e) {
        if (e.key === ' ') { e.preventDefault(); a.click(); }
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && opener && card.style.display === 'block') hide();
    });
  }

  /* In de capture-fase, zodat trouw.js deze links niet als sprong in de
     pagina oppakt */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href');
    var hash = href.charAt(0) === '#' ? href : '';

    if (hash === '#cookies-weigeren' || hash === '#cookies-accepteren' || hash === '#cookie-instellingen') {
      e.preventDefault();
      e.stopPropagation();
      if (hash === '#cookie-instellingen') {
        opener = a;
        show();
        if (card) card.focus({ preventScroll: true });
      } else choose(hash === '#cookies-accepteren' ? 'ja' : 'nee');
      return;
    }

    if (/^tel:/.test(href)) track('klik_telefoon');
    else if (/^mailto:/.test(href)) track('klik_email');
    else if (a.matches('.button_dark, .button_light') && /^\/contact\/?$/.test(href)) track('klik_afspraak');
  }, true);

  /* Verzonden formulier: Webflow toont dan .w-form-done. Alleen dat het
     verzonden is telt mee, niet wat erin staat. */
  document.querySelectorAll('.w-form-done').forEach(function (el) {
    var sent = false;
    new MutationObserver(function () {
      if (sent || getComputedStyle(el).display === 'none') return;
      sent = true;
      track('formulier_verzonden');
    }).observe(el, { attributes: true, attributeFilter: ['style', 'class'] });
  });

  /* ---------- START ---------- */
  var choice = read();
  if (choice === 'ja') start();
  else if (choice === 'nee') stop();
  else {
    stop();
    /* Eerst de preloader of paginatransitie laten uitlopen */
    var ready = function () { return !html.classList.contains('is-preloading') && !html.classList.contains('is-transitioning'); };
    if (ready()) show();
    else {
      var wait = new MutationObserver(function () {
        if (!ready()) return;
        wait.disconnect();
        show();
      });
      wait.observe(html, { attributes: true, attributeFilter: ['class'] });
    }
  }
})();
