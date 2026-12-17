/* Kerja 2026 — kerja.js
   Geladen: sitebreed, footer, na lenis.min.js.
   Lenis, ankers, menu en scrollstatus, FAQ, split-hover, dots-lines, zigzag, woord-hover, logo, pagina-overgang en light/dark mode, cursor, coming soon, hero-gradient, scrollbalk, muziek, doorlopende navigatie, footer-gradient, hero-logo, K op Home, what we do (hub met grote labels), work-cases, reviews, elastische kaders, services, elastisch dienstenraster.
   Bron: github.com/kerja2026/webflow-scripts, map kerja2026-webflow. Wijzig hier, niet in Webflow. */

/* Lenis smooth scroll */
(function () {
  if (typeof Lenis === 'undefined') return;
  var lenis = new Lenis({
    duration: 1.2,
    easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
    anchors: true
  });
  window.lenis = lenis;
  function raf(time) { lenis.raf(time); requestAnimationFrame(raf); }
  requestAnimationFrame(raf);
})();

/* Links naar de homepage-secties (/#work enz.) buiten het menu:
   op de homepage zelf scrollen ze soepel via Lenis in plaats van te springen.
   Menulinks regelt het menuscript zelf (eerst inklappen, dan pas navigeren). */
(function () {
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented) return;
    var a = e.target.closest && e.target.closest('a[href^="/#"]');
    if (!a || location.pathname !== '/') return;
    var hash = a.getAttribute('href').slice(1);
    var target = document.querySelector(hash);
    if (!target) return;
    e.preventDefault();
    if (window.lenis) window.lenis.scrollTo(target); else target.scrollIntoView({ behavior: 'smooth' });
    history.pushState(null, '', hash);
  });
})();

/* Scrollstatus: html krijgt is-scrolling tijdens scrollen (scrollbar),
   het menu schuift uit beeld en komt terug bij stilstand.
   Menu: is-open op .menu_component start de blok-voor-blok animatie (CSS in de head).
   Sluiten met de knop, buiten het menu klikken of Escape gaat in omgekeerde volgorde.
   Bij scrollen sluit alles tegelijk (is-instant).
   Automatisch sluiten: wordt er AUTO_CLOSE ms na het openen geen keuze gemaakt, dan klapt het menu
   vanzelf in. Staat de muis op het menu of staat de toetsenbordfocus erin, dan wacht het; de tijd
   begint opnieuw zodra de muis het menu verlaat.
   Onderaan de pagina: staat de legal-navigatie van de footer (.footer_bottom) in beeld, dan komt
   de menuknop LIFT_GAP rem boven die navigatie terug (--menu-lift, CSS in de head).
   De hoogte wordt alleen bepaald als het scrollen stopt, terwijl de knop nog uit beeld is;
   zo blijft hij tijdens het scrollen volledig weg en schuift hij in één beweging naar zijn plek.
   Klik op een menulink: het menu klapt eerst helemaal in, daarna pas navigeren of scrollen.
   Naar een andere pagina gaat via de pagina-overgang (laatste script).
   Links die in een nieuw tabblad openen (Instagram, LinkedIn) gaan direct, anders blokkeert de browser ze.
   Passen: bij elke schermmaat blijft het uitgeklapte menu binnen het venster. Is er te weinig ruimte
   boven of naast de knop, dan verkleint fit() het blok met cellen (--menu-fit, CSS in de head) tot het
   past, met FIT_GAP rem marge tot de rand. Gemeten bij openen en bij het draaien van het scherm. */
(function () {
  var STOP_DELAY = 250; // ms zonder scroll = stilstand
  var AUTO_CLOSE = 5000; // ms zonder keuze, daarna klapt het menu vanzelf in
  var LIFT_GAP = 1.5; // rem tussen de onderkant van de menuknop en de legal-navigatie
  var MENU_BOTTOM = 40; // px, gelijk aan bottom van .menu_component in Webflow
  var FIT_GAP = 0.75; // rem marge tussen het uitgeklapte menu en de rand van het venster
  var root = document.documentElement;
  var menu = document.querySelector('[data-menu]');
  var toggle = document.querySelector('[data-menu-toggle]');
  var list = document.querySelector('[data-menu-list]');
  var faq = document.querySelector('[data-menu-faq]');
  var bottomRow = document.querySelector('.footer_bottom');
  var hasMenu = !!(menu && toggle && list && faq);
  var links = hasMenu
    ? Array.prototype.slice.call(list.querySelectorAll('a')).concat(Array.prototype.slice.call(faq.querySelectorAll('a')))
    : [];
  var autoTimer = null;
  var hovering = false;
  var timer = null;
  var scrolling = false;
  var lastY = window.scrollY;

  function isOpen() { return hasMenu && toggle.getAttribute('aria-expanded') === 'true'; }

  /* hoogte van de menuknop boven de legal-navigatie; niet tijdens het scrollen */
  var liftQueued = false;
  function lift() {
    liftQueued = false;
    if (!hasMenu || !bottomRow || scrolling) return;
    var cs = getComputedStyle(root);
    var fs = parseFloat(cs.fontSize) || 16;
    var off = parseFloat(cs.getPropertyValue('--kerja-bottom-offset')) || 0;
    var need = window.innerHeight - bottomRow.getBoundingClientRect().top + LIFT_GAP * fs;
    var l = Math.max(0, Math.round(need - MENU_BOTTOM - off));
    /* footer vast onderin: de legal-navigatie staat altijd op dezelfde plek, maar telt pas als hij vrij is */
    if (window.kerjaFoot && !window.kerjaFoot.shows(bottomRow)) l = 0;
    root.style.setProperty('--menu-lift', l + 'px');
  }
  function queueLift() {
    if (liftQueued) return;
    liftQueued = true;
    requestAnimationFrame(lift);
  }

  /* timer voor automatisch sluiten (opnieuw) starten */
  function armAuto() {
    clearTimeout(autoTimer);
    if (!isOpen()) return;
    autoTimer = setTimeout(function () {
      if (!isOpen()) return;
      if (hovering || menu.contains(document.activeElement) && document.activeElement !== toggle) { armAuto(); return; }
      setOpen(false);
    }, AUTO_CLOSE);
  }

  /* verklein het cellenblok als het niet in het venster past */
  function fit() {
    if (!hasMenu) return;
    var mask = list.closest('.menu_list-mask') || list.parentElement;
    var rem = parseFloat(getComputedStyle(root).fontSize) || 16, gap = FIT_GAP * rem;
    var m = mask.getBoundingClientRect();
    var top = m.bottom - mask.offsetHeight; // bovenkant op ware grootte (de schaal begint onderaan)
    var s = Math.min(1, (m.bottom - gap) / (m.bottom - top), (window.innerWidth - m.left - gap) / mask.offsetWidth);
    menu.style.setProperty('--menu-fit', Math.max(0.4, s).toFixed(3));
  }

  function setOpen(open, instant) {
    if (!hasMenu) return;
    if (open) fit();
    menu.classList.toggle('is-instant', !!instant);
    menu.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    links.forEach(function (a) { a.tabIndex = open ? 0 : -1; });
    if (open) armAuto(); else clearTimeout(autoTimer);
  }

  /* totale sluittijd in ms, uit de CSS-variabelen in de head: 6 x --menu-step + --menu-dur */
  function closeTime() {
    var cs = getComputedStyle(menu);
    var step = parseFloat(cs.getPropertyValue('--menu-step')) || 0;
    var dur = parseFloat(cs.getPropertyValue('--menu-dur')) || 0;
    return Math.round((step * 6 + dur) * 1000) + 50;
  }

  /* naar de link gaan: anker op dezelfde pagina = soepel scrollen, anders de pagina laden */
  function go(a) {
    var url = new URL(a.href, location.href);
    if (url.pathname === location.pathname && url.hash) {
      var target = document.querySelector(url.hash);
      if (target) {
        if (window.lenis) window.lenis.scrollTo(target); else target.scrollIntoView({ behavior: 'smooth' });
        history.pushState(null, '', url.hash);
        return;
      }
    }
    if (window.kerjaPageTransition) window.kerjaPageTransition(a.href); else window.location.href = a.href;
  }

  if (hasMenu) {
    setOpen(false, true);
    toggle.addEventListener('click', function () {
      setOpen(!isOpen());
    });
    links.forEach(function (a) {
      a.addEventListener('click', function (e) {
        var newTab = a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;
        if (newTab) { setOpen(false); return; }
        e.preventDefault();
        e.stopPropagation(); // voorkomt dat Lenis of het ankerscript al direct gaat scrollen
        setOpen(false);
        setTimeout(function () { go(a); }, closeTime());
      });
    });
    /* muis op het menu = de bezoeker kiest nog; alleen een echte muis telt (geen aanraking) */
    menu.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hovering = true; });
    menu.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'mouse') return;
      hovering = false;
      armAuto();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen()) setOpen(false);
    });
    /* klik buiten het menu sluit het menu */
    document.addEventListener('click', function (e) {
      if (isOpen() && !menu.contains(e.target)) setOpen(false);
    });
    lift();
    window.addEventListener('resize', queueLift);
    window.addEventListener('resize', function () { if (isOpen()) fit(); });
    window.addEventListener('load', queueLift);
  }

  function onScroll() {
    var y = window.scrollY;
    if (Math.abs(y - lastY) < 1) return;
    lastY = y;
    if (!scrolling) {
      scrolling = true;
      root.classList.add('is-scrolling');
      if (hasMenu) {
        if (isOpen()) setOpen(false, true);
        menu.classList.add('is-hidden');
      }
    }
    clearTimeout(timer);
    timer = setTimeout(function () {
      scrolling = false;
      root.classList.remove('is-scrolling');
      if (!hasMenu) return;
      /* nieuwe hoogte zetten terwijl de knop nog uit beeld is, zonder animatie */
      menu.style.transition = 'none';
      lift();
      void menu.offsetWidth;
      menu.style.transition = '';
      /* een frame later terugschuiven, vanaf de juiste plek */
      requestAnimationFrame(function () {
        if (!scrolling) menu.classList.remove('is-hidden');
      });
    }, STOP_DELAY);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
})();

/* FAQ: klik op een vraag om het antwoord uit te klappen.
   Er staat steeds maar één antwoord open: een nieuwe vraag sluit de vorige.
   Opnieuw klikken op de open vraag klapt hem dicht. Werkt ook met Enter en spatie.
   De animatie: .faq_answer (0fr, Style panel) en .faq_answer.is-open (1fr, head-code). */
(function () {
  var items = Array.prototype.slice.call(document.querySelectorAll('[data-faq-item]'));
  if (!items.length) return;

  function set(item, open) {
    var q = item.querySelector('[data-faq-question]');
    var a = item.querySelector('[data-faq-answer]');
    item.classList.toggle('is-open', open);
    a.classList.toggle('is-open', open);
    a.setAttribute('aria-hidden', open ? 'false' : 'true');
    q.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  items.forEach(function (item, i) {
    var q = item.querySelector('[data-faq-question]');
    var a = item.querySelector('[data-faq-answer]');
    if (!q || !a) return;
    a.id = 'faq-answer-' + (i + 1);
    q.setAttribute('role', 'button');
    q.setAttribute('tabindex', '0');
    q.setAttribute('aria-controls', a.id);
    set(item, false);

    function toggle() {
      var open = !item.classList.contains('is-open');
      items.forEach(function (other) { if (other !== item && other.classList.contains('is-open')) set(other, false); });
      set(item, open);
    }

    q.addEventListener('click', toggle);
    q.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    });
  });
})();

/* Menu hover: het label splitst op een willekeurig punt in twee lettergroepen.
   Het rechterdeel schuift naar rechts tot dezelfde afstand van de rechterlijn
   als het label links van de linkerlijn staat. Elke hover kiest een nieuw splitspunt. */
(function () {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  Array.prototype.forEach.call(document.querySelectorAll('.menu_cell'), function (cell) {
    var label = cell.querySelector('.menu_label');
    var frame = cell.querySelector('.menu_cell-frame');
    if (!label || !frame) return;

    var text = label.textContent.trim();
    if (text.length < 2) return;
    if (!cell.hasAttribute('aria-label')) cell.setAttribute('aria-label', text);

    label.textContent = '';
    label.setAttribute('aria-hidden', 'true');
    var letters = text.split('').map(function (ch) {
      var s = document.createElement('span');
      s.className = 'menu_label-letter';
      s.textContent = ch;
      label.appendChild(s);
      return s;
    });

    var last = -1;

    cell.addEventListener('mouseenter', function () {
      /* nieuw splitspunt: altijd minstens 1 letter links en rechts, en niet twee keer hetzelfde op rij */
      var k;
      do { k = 1 + Math.floor(Math.random() * (letters.length - 1)); }
      while (letters.length > 2 && k === last);
      last = k;

      /* posities zonder transforms: offsetLeft/offsetWidth negeren translate */
      var cs = getComputedStyle(frame);
      var borderLeft = parseFloat(cs.borderLeftWidth) || 0;
      var borderRight = parseFloat(cs.borderRightWidth) || 0;
      var lineLeftInner = frame.offsetLeft + borderLeft;
      var lineRightInner = frame.offsetLeft + frame.offsetWidth - borderRight;

      var firstLetter = letters[0];
      var lastLetter = letters[letters.length - 1];
      var textLeft = label.offsetLeft + firstLetter.offsetLeft;
      var textRight = label.offsetLeft + lastLetter.offsetLeft + lastLetter.offsetWidth;

      var gap = Math.max(0, textLeft - lineLeftInner); // zelfde ruimte als links
      var shift = Math.max(0, lineRightInner - gap - textRight);

      letters.forEach(function (l, i) {
        l.style.transform = i >= k ? 'translateX(' + shift + 'px)' : '';
      });
    });

    cell.addEventListener('mouseleave', function () {
      letters.forEach(function (l) { l.style.transform = ''; });
    });
  });
})();

/* Link hover: elke overige tekstlink splitst op één willekeurig punt binnen een woord.
   Alles rechts van dat punt schuift 15px naar rechts. Bij mouse-out terug.
   Ook de FAQ-vragen: hover op de hele vraag, de vraagtekst splitst.
   Overgeslagen: menuvakken, links met beeld, links in de woord-hover statements. */
(function () {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var SHIFT = 0.9375; // rem, 15px op 1512

  /* trigger = waar de muis op komt, text = de tekst die splitst */
  var targets = [];
  Array.prototype.forEach.call(document.querySelectorAll('a'), function (link) {
    if (link.closest('.menu_cell') || link.closest('[data-word-hover]')) return;
    if (link.querySelector('img, svg, video, picture')) return;
    targets.push({ trigger: link, text: link });
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-faq-question]'), function (q) {
    var h = q.querySelector('h1, h2, h3, h4, h5, h6');
    if (h) targets.push({ trigger: q, text: h });
  });

  targets.forEach(function (t) {
    var trigger = t.trigger, el = t.text;
    var text = el.textContent.replace(/\s+/g, ' ').trim();
    if (text.length < 2) return;
    if (!trigger.hasAttribute('aria-label')) trigger.setAttribute('aria-label', text);

    var letters = [];
    var wordOf = [];
    var word = 0;

    (function split(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          var buffer = '';
          child.textContent.split('').forEach(function (ch) {
            if (/\s/.test(ch)) { buffer += ch; return; }
            if (buffer) { frag.appendChild(document.createTextNode(buffer)); buffer = ''; word++; }
            var s = document.createElement('span');
            s.className = 'link-split_letter';
            s.setAttribute('aria-hidden', 'true');
            s.textContent = ch;
            frag.appendChild(s);
            letters.push(s);
            wordOf.push(word);
          });
          if (buffer) { frag.appendChild(document.createTextNode(buffer)); word++; }
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') {
          word++;
          split(child);
          word++;
        }
      });
    })(el);

    /* splitspunten: alleen tussen twee letters van hetzelfde woord */
    var points = [];
    for (var i = 1; i < letters.length; i++) {
      if (wordOf[i] === wordOf[i - 1]) points.push(i);
    }
    if (!points.length) return;

    var last = -1;

    trigger.addEventListener('mouseenter', function () {
      var k;
      do { k = points[Math.floor(Math.random() * points.length)]; }
      while (points.length > 1 && k === last);
      last = k;
      letters.forEach(function (l, j) {
        l.style.transform = j >= k ? 'translateX(' + SHIFT + 'rem)' : '';
      });
    });

    trigger.addEventListener('mouseleave', function () {
      letters.forEach(function (l) { l.style.transform = ''; });
    });
  });
})();

/* Dots-lines: groeien eenmalig van links naar rechts.
   In de hero direct na het laden, elders zodra ze volledig in beeld komen.
   Lijnen die tegelijk in beeld komen, starten 0.3s na elkaar, van boven naar beneden. */
(function () {
  var root = document.documentElement;
  if (!root.classList.contains('dl-anim')) return;
  var STAGGER = 0.3; // seconden tussen lijnen die samen in beeld komen
  var items = Array.prototype.slice.call(document.querySelectorAll('.dots-line_component'));
  if (!items.length) return;

  function grow(el, delay) {
    var line = el.querySelector('.dots-line_line');
    if (line) line.style.transitionDelay = delay + 's';
    el.classList.add('is-in');
  }

  /* Hero: meteen na laden. Twee frames wachten zodat de beginstand eerst getekend is. */
  var later = [];
  items.forEach(function (el) {
    if (el.closest('.section_hero')) {
      requestAnimationFrame(function () { requestAnimationFrame(function () { grow(el, 0); }); });
    } else {
      later.push(el);
    }
  });

  var io = new IntersectionObserver(function (entries) {
    var visible = entries
      .filter(function (e) { return e.isIntersecting; })
      .map(function (e) { return e.target; })
      .sort(function (a, b) { return a.compareDocumentPosition(b) & 4 ? -1 : 1; });
    visible.forEach(function (el, i) {
      grow(el, i * STAGGER);
      io.unobserve(el);
    });
  }, { threshold: 1 });

  later.forEach(function (el) { io.observe(el); });
})();

/* Zigzag-lijnen: de afbeelding wordt vervangen door een inline SVG met dezelfde classes,
   zodat de lijn te animeren is. Drie verticalen (links, ergens in het midden, rechts),
   verbonden door schuine lijnen. De middelste verticaal schuift horizontaal van een
   willekeurige startpositie naar een willekeurige eindpositie (tussen 15% en 85% van de breedte).
   De richting van de schuine lijnen (omlaag of omhoog) is per zigzag willekeurig en vast:
   de lijnen schuiven, ze draaien niet.
   De beweging hangt aan het scrollen, met een ease die je zelf bedient:
   - de lijn start rustig zodra de bovenkant onderin beeld komt
   - rond het punt waar de bovenkant op 30% van het scherm staat is hij ruim 90% onderweg
   - daarna schuift hij steeds langzamer door richting de eindpositie, zonder harde stop
   - de lijn volgt het scrollen met wat naloop, dus hij remt zacht af als je stopt met scrollen
   Terugscrollen = terugschuiven. Bij 'reduced motion' staat hij direct in de eindpositie.
   De lijnkleur is var(--light), dus hij wisselt mee met light/dark mode.
   Hoeken: op elke hoek een hol bolletje, zoals bij de kaders van de cases en het menu (DOT_R, ring van
   1px), en de lijnen stoppen op DOT_GAP voor de hoek. De SVG tekent daarom in echte pixels (viewBox =
   eigen maat, opnieuw bij resize), anders zouden de bolletjes mee uitrekken tot ovalen.
   Classes: faq_visual (FAQ), work_visual en visual_image (Home, Connect), about-more_visual (About). */
(function () {
  var imgs = Array.prototype.slice.call(document.querySelectorAll('.faq_visual, .work_visual, .visual_image, .about-more_visual'));
  if (!imgs.length) return;
  var NS = 'http://www.w3.org/2000/svg';
  var END_AT = 0.3;   // bovenkant op 30% van het scherm = ruim 90% onderweg
  var CURVE = 2.5;    // hoe snel de beweging uitloopt (hoger = eerder bijna stil)
  var FOLLOW = 0.1;   // naloop per frame (lager = zachter en trager volgen)
  var DOT_R = 0.1875;   // rem, straal van het bolletje (midden van de ring van 1px), 3px op 1512
  var DOT_GAP = 0.3125; // rem, lijnen stoppen zo ver voor de hoek (gelijk aan de kaders)
  /* Snelheid: rem en de maat van elke zigzag worden bewaard (bij resize / ResizeObserver bijgewerkt);
     tijdens het scrollen bewegen alleen de zigzags die in beeld zijn, en eerst wordt alles gemeten,
     daarna pas getekend, en alleen wat echt verandert. */
  var REM = 16;
  function readRem() { REM = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; }
  readRem();
  function rem() { return REM; }
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var seen = window.IntersectionObserver ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { e.target._zzIn = e.isIntersecting; });
    kick();
  }, { rootMargin: '100px 0px' }) : null;
  /* rustige start, daarna steeds langzamer: nadert 1 zonder hem hard te raken */
  function curve(p) { return p <= 0 ? 0 : 1 - Math.exp(-CURVE * Math.pow(p, 1.5)); }
  function randX() { return 0.15 + Math.random() * 0.7; }
  var items = [];

  function init(img) {
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', img.getAttribute('class'));
    svg.style.overflow = 'visible';
    var path = document.createElementNS(NS, 'path');
    path.style.stroke = 'var(--light, #EAE3DA)';
    path.setAttribute('stroke-width', '1');
    path.setAttribute('vector-effect', 'non-scaling-stroke');
    svg.appendChild(path);
    var dots = [];
    for (var i = 0; i < 6; i++) {
      var c = document.createElementNS(NS, 'circle');
      c.style.stroke = 'var(--light, #EAE3DA)';
      c.setAttribute('stroke-width', '1');
      svg.appendChild(c);
      dots.push(c);
    }
    /* zelfde maat als de afbeelding: verhouding van het bestand, breedte uit de layout */
    var rw = img.naturalWidth || img.offsetWidth || 1431, rh = img.naturalHeight || img.offsetHeight || 123;
    svg.style.height = 'auto';
    svg.style.aspectRatio = rw + ' / ' + rh;
    img.parentNode.replaceChild(svg, img);

    var down = Math.random() < 0.5; // richting van de schuine lijnen, vast per zigzag
    var start = randX(), end = randX();
    while (Math.abs(end - start) < 0.25) end = randX();
    var last = .5, W = 0, H = 0, vb = '', lastD = '', lastR = '';
    var size0 = svg.getBoundingClientRect(); W = size0.width; H = size0.height;
    svg._zzIn = true;
    if (seen) seen.observe(svg);

    function draw(x) {
      last = x;
      if (!W || !H) return;
      var v = '0 0 ' + W + ' ' + H;
      if (v !== vb) { vb = v; svg.setAttribute('viewBox', v); lastR = ''; }
      var pad = 0.5, top = pad, bot = H - pad, xl = pad, xr = W - pad;
      var ya = down ? bot : top, yb = down ? top : bot;
      var xm = pad + x * (W - 2 * pad);
      var pts = [[xl, ya], [xl, yb], [xm, ya], [xm, yb], [xr, ya], [xr, yb]];
      var g = DOT_GAP * rem(), d = '';
      for (var k = 0; k < 5; k++) {
        var a = pts[k], b = pts[k + 1], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy);
        if (len <= 2 * g) continue;
        var ux = dx / len * g, uy = dy / len * g;
        d += 'M' + (a[0] + ux) + ' ' + (a[1] + uy) + 'L' + (b[0] - ux) + ' ' + (b[1] - uy);
      }
      if (d !== lastD) { lastD = d; path.setAttribute('d', d); }
      var rr = DOT_R * rem();
      /* alle bolletjes alleen bij een nieuwe maat; daarna schuiven alleen de twee middelste */
      if (lastR !== String(rr)) {
        lastR = String(rr);
        pts.forEach(function (pt, k) { dots[k].setAttribute('cx', pt[0]); dots[k].setAttribute('cy', pt[1]); dots[k].setAttribute('r', rr); });
      } else { dots[2].setAttribute('cx', pts[2][0]); dots[3].setAttribute('cx', pts[3][0]); }
    }
    if (window.ResizeObserver) new ResizeObserver(function (es) {
      var r = es[0].contentRect; W = r.width; H = r.height; readRem(); lastR = ''; draw(last);
    }).observe(svg);

    function target() {
      var vh = window.innerHeight;
      var t = svg.getBoundingClientRect().top;
      var p = (vh - t) / (vh * (1 - END_AT));
      return start + (end - start) * curve(p);
    }

    if (reduce) { draw(end); return; }

    var cur = target();
    draw(cur);
    items.push({
      svg: svg,
      target: target,
      /* één stap richting het doel (vooraf gemeten); geeft true terug zolang hij nog beweegt */
      step: function (goal) {
        var d = goal - cur;
        if (Math.abs(d) < 0.0002) { if (d) { cur = goal; draw(cur); } return false; }
        cur += d * FOLLOW;
        draw(cur);
        return true;
      }
    });
  }

  /* animatielus draait alleen zolang er iets beweegt */
  var running = false;
  function loop() {
    var moving = false;
    var act = items.filter(function (it) { return it.svg._zzIn; });
    var goals = act.map(function (it) { return it.target(); });   // eerst meten...
    act.forEach(function (it, i) { if (it.step(goals[i])) moving = true; });   // ...dan tekenen
    if (moving) requestAnimationFrame(loop); else running = false;
  }
  function kick() {
    if (running) return;
    running = true;
    requestAnimationFrame(loop);
  }
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', kick);

  imgs.forEach(function (img) {
    if (img.complete && img.naturalWidth) init(img);
    else img.addEventListener('load', function () { init(img); }, { once: true });
  });
})();

/* Woord-hover op de statements: het woord onder de muis krijgt 20px ruimte aan beide kanten.
   Woorden schuiven alleen naar rechts, zodat de tekst links uitgelijnd blijft:
   - woorden ervoor blijven staan
   - het gehoverde woord schuift 20px (niet als het het eerste woord van de regel is)
   - woorden erna schuiven 20px verder dan het gehoverde woord
   Alleen woorden op dezelfde regel bewegen, zodat de tekst niet opnieuw afbreekt. */
(function () {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var SHIFT = 1.25; // rem, 20px op 1512

  Array.prototype.forEach.call(document.querySelectorAll('[data-word-hover]'), function (block) {
    var words = [];

    (function split(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(part));
            } else {
              var span = document.createElement('span');
              span.className = 'word-hover_word';
              span.textContent = part;
              frag.appendChild(span);
              words.push(span);
            }
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') {
          split(child);
        }
      });
    })(block);

    function reset() {
      words.forEach(function (w) { w.style.transform = ''; });
    }

    words.forEach(function (word, i) {
      word.addEventListener('mouseenter', function () {
        var top = word.offsetTop;
        var firstOnLine = i === 0 || words[i - 1].offsetTop !== top;
        var own = firstOnLine ? 0 : SHIFT;
        words.forEach(function (other, j) {
          var amount = 0;
          if (other.offsetTop === top) {
            if (j === i) amount = own;
            else if (j > i) amount = own + SHIFT;
          }
          other.style.transform = amount ? 'translateX(' + amount + 'rem)' : '';
        });
      });
    });
    block.addEventListener('mouseleave', reset);
  });
})();

/* Logo (.hero_logo): de logo-afbeelding wordt vervangen door een inline SVG van het woordmerk
   (kerja-def-2026.svg), met als vulkleur var(--light). Zo wordt het logo blauw in light mode.
   In rust staan alleen de K en de punt. Mouse-over (of toetsenbordfocus op de link): de punt verdwijnt,
   de letters e, r, j en a verschijnen abrupt, elk op een willekeurig moment binnen LOGO_IN ms (zoals
   de teksten bij de pagina-overgang), en daarna staat de punt achter de a. Mouse-out: andersom.
   Tegelijk schaalt het hele logo naar LOGO_SCALE (75%) vanuit linksboven, in 0,5 s; bij mouse-out
   schaalt de K met de punt terug naar 100%. Het hover-vlak blijft op het volle formaat staan, zodat de
   muis er niet vanaf valt als het logo kleiner wordt (anders gaat het flikkeren).
   Alleen op apparaten met muis; bij 'reduced motion' staat het woord in een keer, zonder schalen. */
(function () {
  var img = document.querySelector('img.hero_logo');
  if (!img || !img.parentNode) return;
  var LOGO_IN = 400, LOGO_OUT = 300;   // ms waarin de letters verschijnen of verdwijnen
  var LOGO_SCALE = 0.75;               // formaat van het logo bij mouse-over (1 = niet schalen)
  var EASE = '0.5s cubic-bezier(0.65, 0, 0.35, 1)';
  var H = 145, W_K = 164, W_ALL = 708.1, DOT_K = 145, DOT_END = 689.1;   // maten in de viewBox
  var NS = 'http://www.w3.org/2000/svg';
  var SHAPES = [
    ['polygon', 'points', '131 142.6 104.2 142.6 49.6 88.1 49.3 88.5 19.8 122.7 19.8 142.6 .7 142.6 .7 -.5 19.8 -.5 19.8 93.6 100.8 -.5 126 -.5 62 73.6 131 142.6', 'k'],
    ['polygon', 'points', '162 18.5 162 61.5 241.9 61.5 241.9 80.5 162 80.5 162 123.5 267.1 123.5 267.1 142.6 143 142.6 143 -.5 267.1 -.5 267.1 18.5 162 18.5', 'e'],
    ['path', 'd', 'M415.7,48c0-26.8-21.8-48.6-48.5-48.6h-77.7v143.1h19v-46h54.3l28.1,46h22.3l-29.8-48.8c18.9-6.7,32.4-24.6,32.4-45.8ZM308.4,18.4h58.7c16.3,0,29.5,13.3,29.5,29.6s-13.3,29.5-29.5,29.5h-58.7V18.4Z', 'r'],
    ['path', 'd', 'M473.7,144.1h-6.9c-25.3,0-45.2-19.2-45.2-43.7v-6.4h19v6.4c0,14.1,11.3,24.7,26.2,24.7h6.9c14.4,0,26.2-11.7,26.2-26.2V18.5h-27.3V-.5h46.3v99.5c0,24.9-20.3,45.2-45.2,45.2Z', 'j'],
    ['path', 'd', 'M610.7-.5h-22.5l-64.4,143h20.8l15.9-35.3h77.9l15.9,35.3h20.8L610.7-.5ZM569,88.3l30.4-67.5,30.4,67.5h-60.8Z', 'a']
  ];
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', img.className);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', img.getAttribute('alt') || 'Kerja');
  svg.setAttribute('preserveAspectRatio', 'xMinYMid meet');
  var letters = [];
  SHAPES.forEach(function (s) {
    var el = document.createElementNS(NS, s[0]);
    el.setAttribute(s[1], s[2]);
    el.style.fill = 'var(--light, #EAE3DA)';
    if (s[3] !== 'k') { el.style.visibility = 'hidden'; letters.push(el); }
    svg.appendChild(el);
  });
  var dot = document.createElementNS(NS, 'rect');
  dot.setAttribute('y', '125.2'); dot.setAttribute('width', '19'); dot.setAttribute('height', '19');
  dot.style.fill = 'var(--light, #EAE3DA)';
  svg.appendChild(dot);
  /* onzichtbaar vlak dat bij mouse-over de volle hoogte van het logo bedekt, ook als het kleiner is */
  var pad = document.createElementNS(NS, 'rect');
  pad.setAttribute('x', '0'); pad.setAttribute('y', '-.5');
  pad.setAttribute('width', W_ALL); pad.setAttribute('height', H / LOGO_SCALE);
  pad.style.fill = 'none'; pad.style.pointerEvents = 'all'; pad.style.display = 'none';
  svg.appendChild(pad);
  /* hoogte zoals de oude afbeelding; de breedte volgt het deel van het woord dat te zien is */
  var h = img.getBoundingClientRect().height || 25;
  function frame(open) {
    var w = open ? W_ALL : W_K;
    svg.setAttribute('viewBox', '0 -.5 ' + w + ' ' + H);
    svg.style.width = (w / H * h / 16) + 'rem';
    svg.style.height = (h / 16) + 'rem';
    svg.style.overflow = 'visible';
  }
  dot.setAttribute('x', DOT_K);
  frame(false);
  img.parentNode.replaceChild(svg, img);

  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* schalen via 'scale' (los van 'translate', waarmee het logo bij scrollen wegschuift); de overige
     overgangen uit kerja.css (translate, kleurwissel bij diapositief) gaan mee in dezelfde regel */
  svg.style.transformOrigin = '0 0';
  if (!reduce) svg.style.transition = 'translate ' + EASE + ', scale ' + EASE + ', --light 0.6s cubic-bezier(0.65, 0, 0.35, 1), --bright-blue 0.6s cubic-bezier(0.65, 0, 0.35, 1)';
  function size(small) { if (!reduce) svg.style.scale = small ? String(LOGO_SCALE) : ''; pad.style.display = small ? '' : 'none'; }
  var timers = [], open = false;
  function clear() { timers.forEach(clearTimeout); timers = []; }
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function shuffle(list) { list = list.slice(); for (var i = list.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = list[i]; list[i] = list[j]; list[j] = t; } return list; }
  function show() {
    if (open) return; open = true; clear();
    frame(true);
    size(true);
    dot.style.visibility = 'hidden';
    if (reduce) { letters.forEach(function (l) { l.style.visibility = ''; }); dot.setAttribute('x', DOT_END); dot.style.visibility = ''; return; }
    var step = LOGO_IN / letters.length;
    shuffle(letters).forEach(function (l, i) { later(function () { l.style.visibility = ''; }, i * step + Math.random() * step * .8); });
    later(function () { dot.setAttribute('x', DOT_END); dot.style.visibility = ''; }, LOGO_IN + 40);
  }
  function hide() {
    if (!open) return; open = false; clear();
    size(false);
    dot.style.visibility = 'hidden';
    var done = function () { frame(false); dot.setAttribute('x', DOT_K); dot.style.visibility = ''; };
    if (reduce) { letters.forEach(function (l) { l.style.visibility = 'hidden'; }); done(); return; }
    var step = LOGO_OUT / letters.length;
    shuffle(letters).forEach(function (l, i) { later(function () { l.style.visibility = 'hidden'; }, i * step + Math.random() * step * .8); });
    later(done, LOGO_OUT + 40);
  }
  /* de muis telt op het zichtbare logo zelf (de link eromheen kan elders een eigen vlak hebben) */
  svg.addEventListener('mouseenter', show);
  svg.addEventListener('mouseleave', hide);
  var link = svg.closest('a');
  if (link) {
    link.addEventListener('focusin', function () { try { if (link.matches(':focus-visible')) show(); } catch (e) {} });
    link.addEventListener('focusout', hide);
  }
})();

/* Pagina-overgang tussen pagina's van de site, en de wissel tussen light en dark mode.
   Vertrek: na een klik verdwijnen alle onderdelen die op dat moment in beeld zijn abrupt,
   één voor één in willekeurige volgorde (OUT ms). Daarna laadt de volgende pagina.
   Aankomst: de nieuwe pagina start leeg (html.pt-enter, head-script) en bouwt de onderdelen
   die in beeld zijn abrupt weer op, één voor één in willekeurige volgorde (IN ms).
   Onderdelen buiten beeld doen niet mee: die staan meteen goed.
   Statements (STATEMENT: de grote koppen) gaan niet in één keer, maar per woordgroep.
   Een woordgroep is 3 of 4 willekeurige woorden uit dezelfde kop (niet per se naast elkaar);
   elke groep verdwijnt en verschijnt op een eigen willekeurig moment.
   Light/dark mode ([data-theme-toggle], rechtsboven):
   - blauw (dark) is standaard, de casepagina's (/cases/...) light; een keuze via de switch wordt onthouden
     (localStorage kerja-theme-v2). Staat er geen switch op de pagina, dan altijd de standaard van de pagina.
   - het rechter bolletje toont de modus: blauw rechts = dark, licht rechts = light
   - mouse-over: de switch draait 180 graden met de klok mee en laat zo de andere modus zien;
     mouse-out: 180 graden terug
   - klik (of Enter/spatie): de modus wisselt. Met de muis erop staat de switch dan al goed,
     dus mouse-out draait niet meer terug. Via het toetsenbord draait hij eerst 180 graden (SPIN ms)
   - daarna dezelfde reeks als een pagina-overgang, maar zonder te navigeren: alles in beeld
     verdwijnt, de kleuren wisselen (html.theme-light), alles verschijnt weer
   - bij 'reduced motion' wisselen de kleuren direct
   Begroeting op Home ([data-greeting]):
   - eerste bezoek in de sessie: de tekst uit Webflow (Hello)
   - elke volgende keer op Home: een willekeurige begroeting uit HELLO
   - bij vertrek naar een andere pagina: direct een willekeurig afscheid uit BYE; dat blijft
     als laatste staan terwijl de rest verdwijnt
   - beide lijsten hebben één Japanse, één Arabische en één Russische tekst; LANG zet daarvoor
     lang en dir, zodat de head-CSS het juiste Noto Sans-font kiest
   - de Spaanse teksten staan in Articulat CF (Latijns schrift)
   - bij aankomst op Home verschijnt de begroeting als eerste, daarna pas de rest
   Nooit twee keer achter elkaar dezelfde tekst.
   Geldt voor links naar een andere pagina op dezelfde site (ook vanuit het menu).
   Ankers op dezelfde pagina, nieuwe tabbladen en mailto blijven zoals ze waren.
   Olievlek: bij aankomst (elke keer, ook bij vernieuwen) groeit de pagina als een
   olievlek van onder naar boven over de ondergrond in de andere kleur, daarna pas de opbouw.
   Bij het eerste bezoek in de sessie is die groei de preloader (kerjaHaze.preload, script hero-gradient). Bij
   vertrek en bij de light/dark-wissel trekt hij zich na het verdwijnen van de onderdelen terug van
   boven naar onder (script: hero-gradient en korrel).
   Halftone in de hero (window.kerjaHero, scripts: handen op Connect, halftone-video op Process): bij aankomst
   bouwt die eerst op (groepjes bolletjes), pas daarna de rest van de pagina. Bij vertrek verdwijnt eerst de rest,
   dan bouwt de halftone volledig af, en pas dan volgt de olievlek en de volgende pagina. Een halftone meldt zich
   met kerjaHero.add({ in: fn(klaar), out: fn(klaar) }); HERO_WAIT ms is het vangnet als hij niet klaar komt. */
(function () {
  var root = document.documentElement;
  var KEY = 'kerja-pt';
  var THEME_KEY = 'kerja-theme-v2'; // blauw standaard; zie kerja-head.js
  /* .work-cases_visual: de case als geheel (foto, halftone-canvas en kader), anders blijft de halftone staan */
  var SEL = 'h1,h2,h3,h4,h5,h6,p,img,svg,a,.dots-line_component,.menu_component,.text-size-tiny,[data-greeting],.hero_payoff,.theme-switch_component,.work-cases_visual';
  var STATEMENT = '[data-word-hover], .statement_heading, .footer_heading, .about_heading';
  var OUT = 1000, IN = 1000; // ms waarin alles in beeld verdwijnt of verschijnt
  var SPIN = 500; // ms dat de switch draait voordat de wissel begint (gelijk aan de transition in Webflow)
  var GREET_HOLD = 400; // ms dat begroeting of afscheid alleen in beeld staat
  var HELLO = [
    'Sup, mate?', "G'day, legend!", 'Alright, mate?', 'Heya!', "What's up homie!",
    'Ahoy, matey!', 'Yarr, how be ye?', 'Ahoy there!', 'Good tidings, ye scallywag!', 'What cheer, me hearty?',
    '¿Qué pasó, carnal?', '¡Buenas! ¿Cómo andas?',
    'こんにちは', 'مرحبا', 'Привет!'
  ];
  var BYE = [
    'See you later!', 'Catch ya later, mate!', 'Later!', 'See ya!', 'Cheerio!', 'Ta-ta for now!',
    'Fair winds, matey!', 'Till we cross paths on the high seas!', 'Take care!',
    '¡Nos vemos!', '¡Hasta luego!',
    'またね', 'مع السلامة', 'Пока!'
  ];
  var LANG = {
    'こんにちは': 'ja', 'مرحبا': 'ar', 'Привет!': 'ru',
    'またね': 'ja', 'مع السلامة': 'ar', 'Пока!': 'ru'
  };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var busy = false;
  /* halftones in de hero: eerst op bij aankomst, als laatste af bij vertrek */
  var HERO_WAIT = 3000, heroes = [];
  window.kerjaHero = { add: function (h) { heroes.push(h); } };
  function heroes_(kind, done) {
    var left = heroes.length, fin = false;
    function one() { if (!fin && --left <= 0) { fin = true; done(); } }
    if (!left) { done(); return; }
    var guard = setTimeout(function () { left = 0; one(); }, HERO_WAIT);
    heroes.forEach(function (h) { try { h[kind](function () { if (left === 1) clearTimeout(guard); one(); }); } catch (e) { one(); } });
  }
  var greet = document.querySelector('[data-greeting]');
  window.kerjaGreetings = { hello: HELLO, lang: LANG }; // ook voor de preloader (script hero-gradient)

  function store(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (err) { return null; } }
  /* willekeurig uit de lijst, nooit dezelfde als de vorige keer */
  function pick(list, k) {
    var last = store(k);
    var opts = list.filter(function (x) { return x !== last; });
    var v = opts[Math.floor(Math.random() * opts.length)];
    store(k, v);
    return v;
  }
  /* tekst zetten, met taal en leesrichting voor de teksten in een ander schrift */
  function say(t) {
    greet.textContent = t;
    var l = LANG[t];
    if (l) greet.setAttribute('lang', l); else greet.removeAttribute('lang');
    if (l === 'ar') greet.setAttribute('dir', 'rtl'); else greet.removeAttribute('dir');
  }

  /* begroeting zetten zodra de pagina laadt */
  if (greet) {
    if (store('kerja-greeted')) say(pick(HELLO, 'kerja-hello'));
    else store('kerja-greeted', '1');
  }

  /* woorden van een statement als losse spans. Bij statements met woord-hover (op apparaten met muis)
     bestaan ze al (.word-hover_word); anders maakt dit script ze zelf (.pt-word, gewone inline spans). */
  function words(block) {
    var ws = block.querySelectorAll('.word-hover_word, .pt-word');
    if (ws.length) return Array.prototype.slice.call(ws);
    var out = [];
    (function split(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var s = document.createElement('span');
            s.className = 'pt-word';
            s.textContent = part;
            frag.appendChild(s);
            out.push(s);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') {
          split(child);
        }
      });
    })(block);
    return out;
  }
  /* hero-gradient (script verderop): eerst groeien, dan pas opbouwen; bij vertrek eerst wegzakken.
     Zonder gradient op de pagina gaat het meteen door. */
  function grow(next, mode) { if (window.kerjaHaze && window.kerjaHaze.grow) window.kerjaHaze.grow(next, mode); else next(); }
  function sink(next) { if (window.kerjaHaze && window.kerjaHaze.sink) window.kerjaHaze.sink(next); else next(); }
  function isWord(el) { return el.classList.contains('word-hover_word') || el.classList.contains('pt-word'); }

  /* alle onderdelen, alleen de buitenste (een link met een titel erin telt als één).
     Een statement wordt vervangen door zijn losse woorden. */
  function items() {
    var list = Array.prototype.slice.call(document.querySelectorAll(SEL)).filter(function (el) {
      var p = el.parentElement;
      while (p && p !== document.body) { if (p.matches(SEL)) return false; p = p.parentElement; }
      return true;
    });
    var out = [];
    list.forEach(function (el) {
      if (el.matches(STATEMENT)) out = out.concat(words(el));
      else out.push(el);
    });
    return out;
  }
  /* staat het onderdeel (deels) in beeld? werkt ook als het verborgen is (visibility houdt de plek vast) */
  function inView(el) {
    var r = el.getBoundingClientRect();
    if (!r.width && !r.height) return false;
    return r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth;
  }
  /* eenheden die samen verdwijnen of verschijnen: gewone onderdelen los,
     woorden van een statement gehusseld en in groepen van 3 of 4 */
  function units(list) {
    var out = [], blocks = [], byBlock = [];
    list.forEach(function (el) {
      if (!isWord(el)) { out.push([el]); return; }
      var b = el.closest(STATEMENT), i = blocks.indexOf(b);
      if (i < 0) { blocks.push(b); byBlock.push([el]); } else byBlock[i].push(el);
    });
    byBlock.forEach(function (ws) {
      for (var i = ws.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = ws[i]; ws[i] = ws[j]; ws[j] = t; }
      for (var k = 0; k < ws.length;) { var n = Math.random() < 0.5 ? 3 : 4; out.push(ws.slice(k, k + n)); k += n; }
    });
    return out;
  }
  /* abrupt verbergen of tonen, elke eenheid op een willekeurig moment binnen dur ms */
  function scatter(list, hide, dur, done) {
    units(list).forEach(function (unit) {
      setTimeout(function () {
        unit.forEach(function (el) { el.classList.toggle('pt-hide', hide); });
      }, Math.random() * dur);
    });
    setTimeout(done || function () {}, dur + 20);
  }

  /* opbouwen: alles wat verborgen is; buiten beeld meteen, in beeld willekeurig; begroeting eerst */
  function build() {
    var hidden = Array.prototype.slice.call(document.querySelectorAll('.pt-hide'));
    var lead = 0;
    if (greet && hidden.indexOf(greet) > -1) {
      greet.classList.remove('pt-hide');
      hidden = hidden.filter(function (el) { return el !== greet; });
      if (inView(greet)) lead = GREET_HOLD;
    }
    var vis = hidden.filter(inView);
    hidden.forEach(function (el) { if (vis.indexOf(el) < 0) el.classList.remove('pt-hide'); });
    setTimeout(function () {
      heroes_('in', function () { scatter(vis, false, IN, function () { busy = false; built(); }); });
    }, lead);
  }

  /* de opbouw is klaar: melden (het logo op Home verschijnt pas daarna, als laatste) */
  function built() { window.kerjaBuilt = true; window.dispatchEvent(new Event('kerja-built')); }

  /* vertrek: alles in beeld verdwijnt willekeurig, het afscheid als laatste, dan de volgende pagina */
  function leave(url) {
    if (busy) return;
    if (reduce) { nav(url); return; }
    busy = true;
    var list = items().filter(inView);
    var greetShown = greet && inView(greet);
    if (greet) {
      say(pick(BYE, 'kerja-bye'));
      list = list.filter(function (el) { return el !== greet; });
    }
    scatter(list, true, OUT, function () {
      setTimeout(function () {
        if (greet) greet.classList.add('pt-hide');
        store(KEY, '1');
        /* muziek: speelt hij door (doorlopende navigatie), dan niet uitfaden; anders uitfaden met de olievlek */
        if (window.kerjaMusic && !(window.kerjaNav && window.kerjaNav.keeps())) window.kerjaMusic.leave();
        heroes_('out', function () { sink(function () { nav(url); }); });
      }, greetShown ? GREET_HOLD : 0);
    });
  }
  /* naar de volgende pagina: via de doorlopende navigatie (script na de muziek), anders gewoon laden */
  function nav(url) { if (window.kerjaNav) window.kerjaNav.go(url); else window.location.href = url; }
  window.kerjaPageTransition = leave;

  /* aankomst na een overgang: alles verborgen; bij statements de woorden, zodat de kop zelf zichtbaar kan zijn */
  if (root.classList.contains('pt-enter')) {
    try { sessionStorage.removeItem(KEY); } catch (err) {}
    items().forEach(function (el) { el.classList.add('pt-hide'); });
    root.classList.remove('pt-enter');
    window.kerjaPtEnter = true; // voor de hero-gradient: start weggezakt
    busy = true;
    /* eerste bezoek in de sessie: preloader (olievlek stijgt mee met het laden, zie kerjaHaze.preload) */
    var first = !store('kerja-seen');
    store('kerja-seen', '1');
    setTimeout(function () {
      if (first && window.kerjaHaze && window.kerjaHaze.preload) window.kerjaHaze.preload(build);
      else grow(build);
    }, first ? 0 : 100);
  } else { built(); setTimeout(function () { heroes_('in', function () {}); }, 0); }

  /* light/dark mode */
  var sw = document.querySelector('[data-theme-toggle]');
  /* standaard per pagina: casepagina's light, de rest blauw */
  var CASE_LIGHT = /^\/cases\//.test(location.pathname);
  /* geen switch op de pagina (verborgen in Webflow): altijd de standaard, ook als er eerder iets anders is gekozen */
  if (!sw) { root.classList.toggle('theme-light', CASE_LIGHT); try { localStorage.removeItem(THEME_KEY); } catch (err) {} }
  var base = 0;      // draaiing die bij de huidige modus hoort (0 = dark, 180 = light, en zo verder)
  var hover = false; // muis op de switch: 180 graden extra
  function isLight() { return root.classList.contains('theme-light'); }
  function turn() { if (sw) sw.style.transform = 'rotate(' + (base + (hover ? 180 : 0)) + 'deg)'; }
  function syncSwitch() {
    if (!sw) return;
    sw.setAttribute('aria-checked', isLight() ? 'true' : 'false');
  }
  function setTheme(light) {
    root.classList.toggle('theme-light', light);
    try { localStorage.setItem(THEME_KEY, light ? 'light' : 'dark'); } catch (err) {}
    syncSwitch();
  }
  if (sw) {
    base = isLight() ? 180 : 0;
    turn();
    sw.setAttribute('role', 'switch');
    sw.setAttribute('tabindex', '0');
    sw.setAttribute('aria-label', 'Light mode');
    syncSwitch();

    var flip = function () {
      if (busy) return;
      var spun = hover; // met de muis erop is de switch al 180 graden gedraaid
      base += 180;
      hover = false;
      turn();
      var light = !isLight();
      if (reduce) { setTheme(light); return; }
      busy = true;
      setTimeout(function () {
        scatter(items().filter(inView), true, OUT, function () {
          sink(function () {
            setTheme(light); // kleuren wisselen als alles in beeld verdwenen is en de gradient weg is
            grow(build, 'same');
          });
        });
      }, spun ? 0 : SPIN);
    };
    sw.addEventListener('click', flip);
    sw.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); }
    });
    /* mouse-over: 180 graden met de klok mee; mouse-out: terug. Alleen met een echte muis. */
    sw.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse' || busy) return;
      hover = true;
      turn();
    });
    sw.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'mouse' || !hover) return;
      hover = false;
      turn();
    });
  }

  /* klikken op links naar een andere pagina */
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    var url;
    try { url = new URL(a.href, location.href); } catch (err) { return; }
    if (url.origin !== location.origin) return;
    var here = location.pathname.replace(/\/$/, ''), there = url.pathname.replace(/\/$/, '');
    if (here === there) return; // anker of dezelfde pagina: niets doen
    e.preventDefault();
    (window.kerjaPageTransition || leave)(url.href); // via de publieke ingang, zodat andere scripts eerst iets kunnen doen
  });

  /* terug-knop met browsercache: alles weer zichtbaar, met een nieuwe begroeting en het actuele thema */
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    Array.prototype.forEach.call(document.querySelectorAll('.pt-hide'), function (el) { el.classList.remove('pt-hide'); });
    if (greet) say(pick(HELLO, 'kerja-hello'));
    if (window.kerjaHaze && window.kerjaHaze.show) window.kerjaHaze.show();
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (err) {}
    root.classList.toggle('theme-light', sw && (saved === 'light' || saved === 'dark') ? saved === 'light' : CASE_LIGHT);
    if (sw) {
      base = isLight() ? 180 : 0;
      hover = false;
      sw.style.transition = 'none';
      turn();
      void sw.offsetWidth;
      sw.style.transition = '';
      syncSwitch();
    }
    busy = false;
  });
})();

/* Cursor: de gewone muispijl wordt vervangen door een open bolletje (CURSOR rem straal) in var(--light),
   precies op de muispositie, dus wisselt mee met light/dark mode.
   Boven iets klikbaars (CLICKABLE: links, knoppen, menu, switch, FAQ-vragen) vult het bolletje zich
   vanuit het midden: een gevulde cirkel groeit van 0 tot de volle maat in FILL ms (ease-out).
   Bij het verlaten krimpt de vulling op dezelfde manier terug. De buitenmaat blijft altijd gelijk.
   De pijl verdwijnt pas als het script draait (html.has-dot-cursor); valt het script weg,
   dan blijft de gewone cursor staan. Muis buiten het venster: bolletje weg.
   Alleen op apparaten met een muis. Het canvas vangt geen klikken op. */
(function () {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var CURSOR = 0.3125; // rem, straal van het cursorbolletje
  var FILL = 250;      // ms voor vullen of leeglopen
  var CLICKABLE = 'a[href], button, [role="button"], [role="switch"], [data-theme-toggle], [data-menu-toggle], [data-faq-question], label[for], summary, select, input[type="submit"], input[type="button"]';

  var root = document.documentElement;
  var css = document.createElement('style');
  css.textContent = 'html.has-dot-cursor, html.has-dot-cursor * { cursor: none !important; }';
  document.head.appendChild(css);

  /* Snelheid: een klein canvas (net zo groot als het bolletje) dat met transform over het scherm schuift,
     in plaats van een canvas over het hele venster dat bij elke muisbeweging helemaal opnieuw getekend werd.
     De kleuren worden alleen opnieuw opgevraagd als het thema wisselt (niet bij elke beweging). */
  var canvas = document.createElement('canvas');
  canvas.className = 'cursor-dot';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:9999;will-change:transform;';
  document.body.appendChild(canvas);
  var ctx = canvas.getContext('2d');

  var dpr = 1, S = 0, rem = 16;
  var px = 0, py = 0, inside = false, queued = false;
  /* vulling: fill loopt van 0 (open) tot 1 (gevuld); from/goal/start voor de lopende ease */
  var fill = 0, from = 0, goal = 0, start = 0;
  /* wat er nu op het canvas staat: alleen opnieuw tekenen als vulling of kleur verandert */
  var drawnFill = -1, drawnColor = '', drawnInside = null, colors = null;

  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

  function readColors() {
    var cs = getComputedStyle(root);
    colors = { light: cs.getPropertyValue('--light').trim() || '#eae3da', blue: cs.getPropertyValue('--bright-blue').trim() || '#2e0cf2' };
    drawnColor = '';
  }

  function resize() {
    dpr = window.devicePixelRatio || 1;
    rem = parseFloat(getComputedStyle(root).fontSize) || 16;
    S = 2 * Math.ceil(CURSOR * rem + 2);   // CSS-pixels (even): het bolletje plus een rand voor de lijn
    canvas.width = Math.round(S * dpr); canvas.height = Math.round(S * dpr);
    canvas.style.width = canvas.style.height = S + 'px';
    drawnFill = -1;
    readColors();
    queue();
  }

  function setGoal(g) {
    if (g === goal) return;
    from = fill; goal = g; start = performance.now();
    queue();
  }
  /* staat de cursor boven iets klikbaars? */
  function check(el) {
    setGoal(el && el.closest && el.closest(CLICKABLE) ? 1 : 0);
  }

  function draw(now) {
    queued = false;
    var animating = false;
    if (fill !== goal) {
      var t = Math.min(1, (now - start) / FILL);
      fill = from + (goal - from) * easeOut(t);
      if (t < 1) animating = true; else fill = goal;
    }
    /* plek: alleen een transform, dat doet de videokaart */
    canvas.style.transform = 'translate3d(' + (px - S / 2) + 'px,' + (py - S / 2) + 'px,0)';
    var c = '';
    if (inside) {
      /* op het lichte deel van de hero-gradient wordt het bolletje diapositief; boven de footer (omgekeerde
         kleuren, zie Footer vast onderin) ook */
      var dia = window.kerjaHaze && window.kerjaHaze.dia(px, py);
      if (window.kerjaFoot && window.kerjaFoot.at(px, py)) dia = !dia;
      c = dia ? colors.blue : colors.light;
    }
    if (inside !== drawnInside || fill !== drawnFill || c !== drawnColor) {
      drawnInside = inside; drawnFill = fill; drawnColor = c;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, S, S);
      if (inside) {
        var r = CURSOR * rem, m = S / 2;
        if (fill > 0) {
          ctx.fillStyle = c;
          ctx.beginPath(); ctx.arc(m, m, r * fill, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = c;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(m, m, r, 0, Math.PI * 2); ctx.stroke();
      }
    }
    if (animating) queue();
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(draw); } }

  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    px = e.clientX; py = e.clientY;
    if (!inside) { inside = true; root.classList.add('has-dot-cursor'); }
    check(e.target);
    queue();
  }, { passive: true });
  /* bij scrollen schuift de pagina onder een stilstaande cursor door: opnieuw kijken wat eronder ligt */
  /* (hooguit één keer per beeld: elementFromPoint laat de browser de layout bijwerken) */
  var hitQueued = false;
  window.addEventListener('scroll', function () {
    if (!inside || hitQueued) return;
    hitQueued = true;
    requestAnimationFrame(function () { hitQueued = false; if (inside) check(document.elementFromPoint(px, py)); });
  }, { passive: true });
  document.addEventListener('mouseleave', function () { inside = false; setGoal(0); fill = 0; queue(); });
  /* kleur bijwerken als light/dark mode wisselt terwijl de muis stilstaat */
  new MutationObserver(function () { readColors(); queue(); }).observe(root, { attributes: true, attributeFilter: ['class'] });
  /* de hero-gradient meldt het als de kleur onder de cursor omslaat */
  window.addEventListener('kerja-haze', queue);
})();

/* Coming soon: menuknop met data-coming-soon (nu niet in gebruik: Work is verborgen in het menu).
   Een klik doet niets (het menu blijft open). Met een muis volgt een vlakje in de stijl van de
   menuknop de cursor, rechtsonder, met de tekst "coming soon" (zelfde classes als het reviews-label).
   Zonder muis staat dat vlakje vast onderin de knop.
   Weer laten werken: haal data-coming-soon weg van de link in het Menu-component. */
(function () {
  var a = document.querySelector('[data-coming-soon]');
  if (!a) return;
  a.setAttribute('aria-disabled', 'true');
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-coming-soon]')) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  var OFFSET = 0.75; // rem rechtsonder de cursor
  var l = document.createElement('div');
  l.className = 'reviews_label';
  l.setAttribute('aria-hidden', 'true');
  l.innerHTML = '<div class="menu_cell-frame"></div><div class="menu_cell-dot is-tl"></div><div class="menu_cell-dot is-tr"></div>' +
    '<div class="menu_cell-dot is-bl"></div><div class="menu_cell-dot is-br"></div><span class="menu_label">coming soon</span>';
  // Zonder muis (telefoon, tablet): het vlakje staat vast onderin de knop en gaat mee met het menu.
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    l.style.cssText = 'position:absolute;left:0;top:auto;bottom:0;z-index:2;opacity:1;transform:none';
    a.appendChild(l);
    return;
  }
  document.body.appendChild(l);
  function rem() { return parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; }
  a.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    var o = OFFSET * rem();
    l.style.transform = 'translate3d(' + (e.clientX + o) + 'px,' + (e.clientY + o) + 'px,0)';
    l.style.opacity = '1';
  });
  a.addEventListener('pointerleave', function () { l.style.opacity = '0'; });
  window.addEventListener('scroll', function () { l.style.opacity = '0'; }, { passive: true });
})();

/* Hero-gradient en korrel: een abstracte, korrelige gradient achter de hero ([data-haze]).
   - WebGL: drie donkere massa's en een lichtvlek, met korrel die ±12 keer per seconde ververst
   - ademen: de vormen zwellen langzaam op en af, elk in een eigen tempo (± 20 s)
   - volgen: de middelste massa en een zachte lichtvlek volgen de muis, met veel vertraging (EASE)
   - light mode (html.theme-light): de gradient draait om in ± 0,8 s; de lichtste toon wordt creme
   - diapositief: logo, payoff, switch, begroeting, lijnen, teksten en elk woord van de kop kijken
     wat er onder hun midden ligt. Op het lichte deel krijgen ze is-haze-dia (kleuren omgewisseld,
     zie kerja.css). Ook het cursorbolletje doet mee (window.kerjaHaze.dia).
   - alleen tekenen als de hero in beeld is; bij 'reduced motion' een stilstaand beeld
   - zonder WebGL: een gewone CSS-gradient
   - doorloop: [data-haze] steekt in Webflow onder de hero uit (bottom negatief). De vormen blijven
     op de hero afgestemd; onderaan lost de gradient op in de korrelige achtergrond
   - korrel over de hele pagina, op elke pagina: een vaste laag (.haze-grain) met dezelfde korrel
     op de achtergrondkleur. Vier tegels per thema, ±12 keer per seconde gewisseld.
   - data-haze="subtle" (vervolgpagina's): zelfde gradient, maar het licht is zwak en zit bovenaan
     en de basis is donkerder (L_AMT, L_Y, L_W, GLOW, BASE)
   - olievlek bij de pagina-overgang: zie kerjaHaze.grow/sink (OIL ms)
   - parallax: de gradient scrolt trager dan de pagina (PARALLAX); de korrel op body staat stil
   - uitvloeien: tijdens het scrollen breidt de vlek zelf vloeiend uit (SPR_*, VEL_WARP), naast de parallax
   - op de maat: speelt de muziek, dan krijgt de vlek op elke tel een duw in een willekeurige richting en
     veert hij na als vloeistof (BEAT_KICK, BEAT_SWELL, BEAT_WARP2, BEAT_PHASE, BEAT_STIFF, BEAT_DAMP, BEAT_SPREAD)
   - wegduwen: de lichtvlek en de muisgloed schuiven weg van de tekstblokken (PUSH, PUSH_R, PUSH_EASE).
     Staat uit (PUSH = 0), net als de donkere ondergrond (TEXT_SHADE = 0): de vrije gradient is gekozen,
     leesbaarheid komt van diapositief. Zet ze op 1 om ze weer aan te zetten.
   - leesbaarheid: onder de tekstblokken (BLOCKS, FIXED_BLOCKS) legt de gradient een zachte donkere
     massa (TEXT_SHADE); het licht wijkt daardoor uit naar de lege delen. In light mode wordt dat licht.
     (FADE_FROM: waar het oplossen begint, in hero-hoogtes vanaf de onderkant van de hero)
   Aanpassen: de vormen staan twee keer, in de shader en in field(). Houd die gelijk. */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var light = function () { return root.classList.contains('theme-light'); };
  var GRAIN = .14;           // sterkte van de korrel, op de gradient en op de achtergrond (was .24)
  var G = GRAIN.toFixed(3);  // dezelfde waarde als tekst, voor in de shader

  /* korrel over de hele pagina: tegels met precies de kleuren van de shader */
  function ramp(v, light) {
    var c0 = light ? [.918, .89, .855] : [.933, .941, 1], c1 = [.682, .714, .98], c2 = [.298, .235, .949], c3 = [.18, .047, .949], c4 = [.086, .024, .525];
    var m = function (a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
    if (v < .35) return m(c0, c1, v / .35);
    if (v < .62) return m(c1, c2, (v - .35) / .27);
    if (v < .82) return m(c2, c3, (v - .62) / .2);
    return m(c3, c4, (v - .82) / .18);
  }
  /* De korrel ligt op een vaste laag achter alles (.haze-grain). Eén tegel per thema; de laag
     verspringt ±12 keer per seconde een willekeurig stukje (transform). Dat doet de videokaart zonder
     opnieuw te tekenen, en het ziet eruit als steeds nieuwe ruis. (Eerder stond de korrel als vaste
     achtergrond op body: die moest bij elke scrollstap opnieuw getekend worden en maakte de site traag.)
     Elke korrel is precies een blok hele schermpixels, zodat het beeld scherp blijft. */
  var TILE = 128, tiles = { dark: [], light: [] };
  var gdpr = window.devicePixelRatio || 1, CELL = Math.max(1, Math.round(1.5 * gdpr));
  ['dark', 'light'].forEach(function (mode) {
    for (var k = 0; k < 1; k++) {
      var small = document.createElement('canvas'); small.width = small.height = TILE;
      var sx = small.getContext('2d'), img = sx.createImageData(TILE, TILE);
      for (var i = 0; i < TILE * TILE; i++) {
        var n = Math.random();
        var v = mode === 'light' ? Math.max(0, (n - .5) * GRAIN) : .82 + (n - .5) * GRAIN;
        var col = ramp(v, mode === 'light');
        img.data[i * 4] = col[0] * 255; img.data[i * 4 + 1] = col[1] * 255; img.data[i * 4 + 2] = col[2] * 255; img.data[i * 4 + 3] = 255;
      }
      sx.putImageData(img, 0, 0);
      var big = document.createElement('canvas'); big.width = big.height = TILE * CELL;
      var bx2 = big.getContext('2d'); bx2.imageSmoothingEnabled = false;
      bx2.drawImage(small, 0, 0, TILE * CELL, TILE * CELL);
      tiles[mode].push(null);
      (function (m, idx) {
        big.toBlob(function (blob) { if (blob) { tiles[m][idx] = 'url(' + URL.createObjectURL(blob) + ')'; grain(); } });
      })(mode, k);
    }
  });
  /* doorzichtige korrel voor het matglas van het menu (kerja.css: --kerja-grain) */
  (function () {
    var N = 128, c = document.createElement('canvas'); c.width = c.height = N;
    var x = c.getContext('2d'), img = x.createImageData(N, N);
    for (var i = 0; i < N * N; i++) {
      var n = Math.random(), lightDot = n > .5;
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = lightDot ? 255 : 0;
      img.data[i * 4 + 3] = Math.round(Math.abs(n - .5) * 2 * 255 * GRAIN * .55);
    }
    x.putImageData(img, 0, 0);
    c.toBlob(function (blob) { if (blob) root.style.setProperty('--kerja-grain', 'url(' + URL.createObjectURL(blob) + ')'); });
  })();
  var TS = TILE * CELL / gdpr;   // maat van een tegel in CSS-pixels
  var grainLayer = document.createElement('div');
  grainLayer.className = 'haze-grain';
  grainLayer.setAttribute('aria-hidden', 'true');
  grainLayer.style.cssText = 'position:fixed;top:' + (-TS) + 'px;left:' + (-TS) + 'px;right:0;bottom:0;z-index:-2;pointer-events:none;will-change:transform;background-repeat:repeat;background-size:' + TS + 'px ' + TS + 'px;';
  document.body.insertBefore(grainLayer, document.body.firstChild);
  function grain() {
    var t = tiles[light() ? 'light' : 'dark'][0];
    if (t) grainLayer.style.backgroundImage = t;
  }
  var STEP = CELL / gdpr;   // verspringen in hele korrels, zodat het scherp blijft
  if (!reduce) setInterval(function () {
    if (document.hidden) return;   // tabblad niet zichtbaar: niets doen
    var n = TILE;
    grainLayer.style.transform = 'translate3d(' + (Math.floor(Math.random() * n) * STEP) + 'px,' + (Math.floor(Math.random() * n) * STEP) + 'px,0)';
  }, 83);
  new MutationObserver(grain).observe(root, { attributes: true, attributeFilter: ['class'] });

  /* zonder gradient op de pagina: overgang zonder olievlek (zie verderop voor de echte) */
  window.kerjaHaze = {
    dia: function () { return false; },
    grow: function (done) { if (done) done(); },
    sink: function (done) { if (done) done(); },
    show: function () {},
    preload: function (done) { if (done) done(); }
  };

  var host = document.querySelector('[data-haze]');
  if (!host) { root.classList.remove('pt-oil'); return; }
  var hero = host.parentElement;
  /* elementen in de hero (de intro staat sinds v1.42.0 weer in de hero) */
  function inHero(sel) {
    return Array.prototype.slice.call(hero.querySelectorAll(sel));
  }
  /* Home: volle gradient. data-haze="subtle" (vervolgpagina's): het licht alleen zwak, bovenaan */
  var SUBTLE = host.getAttribute('data-haze') === 'subtle';
  var L_AMT = SUBTLE ? .45 : 1.05, L_Y = SUBTLE ? 1.02 : .7, L_W = SUBTLE ? .55 : .42, GLOW = SUBTLE ? .1 : .28;
  var BASE = SUBTLE ? .68 : .5;   // hoger = donkerder basis
  var mouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var EASE = 0.035;          // volgsnelheid per frame (lager = trager; was .025)
  var FOLLOW = 0.24;         // hoe ver de middelste massa de muis volgt (was .16)
  var FOLLOW_LOW = [0.1, 0.05]; // idem voor de onderste massa, x en y (was .07 en .03)
  var REST = [0.62, 0.48];   // rustpositie van het volgpunt (0-1 in de hero, y van onder)
  var PARALLAX = 0.55;      // gradient blijft 55% achter bij het scrollen (0 = uit)
  /* uitvloeien bij scrollen: de olievlek zelf breidt uit, bovenop de parallax.
     spr (0-1) volgt de scrollpositie: na SPR_DIST schermhoogtes is hij helemaal uitgevloeid.
     vel volgt de scrollsnelheid en geeft een extra golving die rustig wegebt als je stilstaat. */
  var SPR_DIST = 1.2;       // schermhoogtes scroll tot volledig uitgevloeid
  var SPR_GROW = 0.7;       // de donkere massa wordt tot 70% groter en schuift naar buiten
  var SPR_WARP = 0.075;     // vloeiende vervorming van de vorm bij uitvloeien
  var VEL_WARP = 0.055;     // extra golving tijdens het scrollen
  var SPR_EASE = 0.05;      // hoe traag de vlek de scroll volgt (per beeld, 30 per seconde)
  var spr = 0, vel = 0, lastSY = window.scrollY;
  /* op de maat: als de muziek speelt, zwelt de donkere massa op elke tel kort op (BEAT_GROW) en vloeit
     terug. De tellen komen uit het muziekscript (kerjaMusic.pulse, vooraf berekende maat). */
  /* zelf af te stellen: BEAT_GROW = opzwellen per tel (.08 = 8%), BEAT_WARP = vervormen per tel; 0 = niet.
     De footer heeft eigen waarden (FOOT_BEAT_GROW, FOOT_BEAT_WARP); naklinken = BEAT_DECAY in het muziekscript. */
  var BEAT_GROW = 0, BEAT_WARP = 0, beat = 0;   // oude, gelijkmatige pomp: uit (was .1 en .02)
  /* op de maat, organisch: elke tel geeft de vlek een duw in een willekeurige richting. Zware bastellen
     duwen harder. De drie delen van de vlek reageren elk met een kleine vertraging en een eigen richting,
     en veren na als vloeistof (een veer met demping). Afgesteld in de Beat Tuner-preview.
     BEAT_KICK   = hoe ver de vlek per tel verschuift (deel van de hero-hoogte); 0 = niet
     BEAT_SWELL  = hoeveel groter een deel per tel even wordt (.3 = 30%)
     BEAT_WARP2  = hoe sterk de rand per tel golft
     BEAT_PHASE  = hoe anders de vorm per tel vervormt (toeval)
     BEAT_STIFF  = veerkracht: hoger = sneller terug, strakker
     BEAT_DAMP   = demping: lager = langer nazwiepen
     BEAT_SPREAD = hoe los de drie delen van elkaar reageren (vertraging en richting) */
  var BEAT_KICK = 0.14, BEAT_SWELL = 0.3, BEAT_WARP2 = 0.08, BEAT_PHASE = 1.2, BEAT_STIFF = 28, BEAT_DAMP = 3.2, BEAT_SPREAD = 0.6;
  var bD = [[0, 0], [0, 0], [0, 0]], bV = [[0, 0], [0, 0], [0, 0]], bS = [0, 0, 0], bSV = [0, 0, 0];
  var bW = 0, bWV = 0, bPH = 0, bPV = 0, bQueue = [], bLast = -1, bTime = 0;
  function beatHit(str, now) {
    var th = Math.random() * Math.PI * 2, w = Math.sqrt(BEAT_STIFF);
    for (var k = 0; k < 3; k++) bQueue.push({ at: now + k * BEAT_SPREAD * 140, k: k, th: th + (Math.random() - .5) * BEAT_SPREAD * Math.PI * 1.4, s: str * (.6 + .8 * Math.random()) * (k ? .85 : 1) });
    bWV += BEAT_WARP2 * str * (.5 + Math.random()) * w;
    bPV += (Math.random() - .5) * 2 * BEAT_PHASE * str * w * .6;
  }
  function beatPhysics(dt, now) {
    var w = Math.sqrt(BEAT_STIFF);
    for (var q = bQueue.length - 1; q >= 0; q--) {
      var e = bQueue[q]; if (now < e.at) continue; bQueue.splice(q, 1);
      bV[e.k][0] += Math.cos(e.th) * BEAT_KICK * e.s * w; bV[e.k][1] += Math.sin(e.th) * BEAT_KICK * e.s * w;
      bSV[e.k] += BEAT_SWELL * e.s * w;
    }
    var n = 6, h = dt / n;
    for (var j = 0; j < n; j++) {
      for (var k = 0; k < 3; k++) {
        for (var c = 0; c < 2; c++) { bV[k][c] += (-BEAT_STIFF * bD[k][c] - BEAT_DAMP * bV[k][c]) * h; bD[k][c] += bV[k][c] * h; }
        bSV[k] += (-BEAT_STIFF * bS[k] - BEAT_DAMP * bSV[k]) * h; bS[k] += bSV[k] * h;
      }
      bWV += (-BEAT_STIFF * bW - BEAT_DAMP * bWV) * h; bW += bWV * h;
      bPV *= Math.exp(-1.5 * h); bPH += bPV * h;
    }
  }
  var PUSH = 0;             // hoe ver het licht wijkt (0 = uit; 1 = tot de rand van de vlek het blok raakt)
  var PUSH_R = .9;           // welk deel van de vlek als 'rand' telt (lager = licht mag dichterbij)
  var PUSH_EASE = .04;       // hoe snel het licht wegschuift
  var TEXT_SHADE = 0;        // hoe sterk de gradient onder tekst donker (light: licht) wordt (0 = uit, 1 = aan)
  var FADE_FROM = 0.2;       // oplossen begint 20% van de hero-hoogte boven de onderkant van de hero

  var canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
  host.appendChild(canvas);
  var gl = canvas.getContext('webgl', { antialias: false });

  /* doelen voor diapositief: woorden van de kop als losse spans (zelfde classes als de pagina-overgang) */
  function words(block) {
    var ws = block.querySelectorAll('.word-hover_word, .pt-word');
    if (ws.length) return Array.prototype.slice.call(ws);
    var out = [];
    (function split(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var s = document.createElement('span');
            s.className = 'pt-word';
            s.textContent = part;
            frag.appendChild(s);
            out.push(s);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') split(child);
      });
    })(block);
    return out;
  }
  var targets = [];
  function collect() {
    targets = [];
    Array.prototype.forEach.call(document.querySelectorAll('.hero_logo, .hero_payoff, .theme-switch_component'), function (el) { targets.push(el); });
    /* het logo midden/links bovenin (Home) wisselt als geheel mee */
    inHero('.hero_logo-wrap').forEach(function (el) { targets.push(el); });
    /* statements en teksten met woord-hover (zoals de korte beschrijving bovenaan Home): per woord */
    inHero('.statement_heading, [data-word-hover]').forEach(function (h) { targets = targets.concat(words(h)); });
    inHero('[data-greeting], .heading-style-h6, .dots-line_component, .text-size-small, .email_link, .volume_component, p:not(.statement_heading)').forEach(function (el) {
      if (targets.indexOf(el) < 0 && !el.querySelector('.pt-word, .word-hover_word')) targets.push(el);
    });
    targets.forEach(function (el) { el.classList.add('haze-target'); });
  }
  collect();
  /* het logo wordt vervangen door inline SVG en de pagina-overgang knipt de kop opnieuw in woorden:
     zodra een doel niet meer op de pagina staat, opnieuw verzamelen (zie update) */
  function stale() { for (var i = 0; i < targets.length; i++) if (!targets[i].isConnected) return true; return false; }

  /* tekstblokken waar de gradient voor uitwijkt: onder deze blokken komt een zachte donkere massa
     (in light mode een lichte), zodat tekst altijd op een rustige ondergrond staat */
  var NB = 10, PAD = 12, SOFT = 150;  // max. aantal blokken, marge en uitloop van de zachte vlek in px
  var BLOCKS = '.statement_heading, .section-title_component, .hero_statement, .email_link, .services-hero_content, .connect-hero_content, .faq-hero_nav';
  var FIXED_BLOCKS = '.hero_logo, .hero_payoff';
  var boxGoal = new Float32Array(NB * 4), box = new Float32Array(NB * 4), soft = .08;
  for (var bi = 0; bi < NB; bi++) { boxGoal[bi * 4 + 2] = -1; box[bi * 4 + 2] = -1; }
  function measureBoxes(r) {
    var els = Array.prototype.slice.call(document.querySelectorAll(FIXED_BLOCKS)).concat(inHero(BLOCKS));
    var n = 0, H = r.height || 1;
    soft = SOFT / H;
    for (var i = 0; i < els.length && n < NB; i++) {
      var b = els[i].getBoundingClientRect();
      if (!b.width || !b.height || b.bottom < r.top || b.top > r.bottom) continue;
      var o = n * 4;
      boxGoal[o] = (b.left + b.width / 2 - r.left) / H;
      boxGoal[o + 1] = 1 - (b.top + b.height / 2 - r.top) / H;
      boxGoal[o + 2] = b.width / 2 / H + PAD / H;
      boxGoal[o + 3] = b.height / 2 / H + PAD / H;
      if (box[o + 2] < 0) { box[o] = boxGoal[o]; box[o + 1] = boxGoal[o + 1]; box[o + 2] = boxGoal[o + 2]; box[o + 3] = boxGoal[o + 3]; }
      n++;
    }
    for (; n < NB; n++) { boxGoal[n * 4 + 2] = -1; box[n * 4 + 2] = -1; }
  }
  /* wegduwen: de lichtvlek (en de muisgloed) schuift weg van de tekstblokken, als een magneet die
     afstoot. rx/ry = straal van de vlek; overlapt die een blok, dan schuift het midden zo ver weg
     dat de rand het blok net raakt (PUSH). Drie rondes, zodat meerdere blokken samen tellen. */
  var lc = [0, 0], gc = [0, 0], pushStarted = false;
  function push(x, y, rx, ry) {
    for (var it = 0; it < 3; it++) {
      for (var i = 0; i < NB; i++) {
        var o = i * 4; if (box[o + 2] <= 0) continue;
        var nx = Math.min(Math.max(x, box[o] - box[o + 2]), box[o] + box[o + 2]);
        var ny = Math.min(Math.max(y, box[o + 1] - box[o + 3]), box[o + 1] + box[o + 3]);
        var dx = (x - nx) / rx, dy = (y - ny) / ry, len = Math.sqrt(dx * dx + dy * dy);
        if (len >= 1) continue;
        if (len < 1e-4) { dx = x - box[o]; dy = y - box[o + 1]; len = Math.sqrt(dx * dx + dy * dy) || 1; dx /= len; dy /= len; len = 0; }
        else { dx /= len; dy /= len; }
        x += dx * (1 - len) * rx * PUSH; y += dy * (1 - len) * ry * PUSH;
      }
    }
    return [x, y];
  }
  function boxShade(px, py) {
    var m = 0;
    for (var i = 0; i < NB; i++) {
      var o = i * 4; if (box[o + 2] <= 0) continue;
      /* een ronde, zachte vlek (geen rechthoek): ellips met de maat van het blok plus de uitloop */
      var u = (px - box[o]) / (box[o + 2] + soft), w = (py - box[o + 1]) / (box[o + 3] + soft), e = u * u + w * w;
      m = Math.max(m, Math.exp(-e * e * 2.2));
    }
    return m;
  }

  /* veld: dezelfde wiskunde als de shader, zonder korrel. Donkerte op een punt (0 licht, 1 donker) */
  function blob(px, py, cx, cy, sx, sy) { var dx = (px - cx) / sx, dy = (py - cy) / sy; return Math.exp(-(dx * dx + dy * dy)); }
  function field(ux, uy, a, t, mx, my, f) {
    var px = ux * a, py = uy, mmx = mx * a, mmy = my;
    /* uitvloeien: vervormen, groeien en naar buiten schuiven (zelfde wiskunde als de shader) */
    var wk = SPR_WARP * spr + VEL_WARP * vel + BEAT_WARP * beat + bW, tw = t + bPH;
    var wx = Math.sin(py * 2.3 + tw * .21 + spr * 2.6) + .6 * Math.sin(py * 4.1 - tw * .13);
    var wy = Math.cos(px * 1.9 - tw * .17 + spr * 2.1) + .6 * Math.cos(px * 3.7 + tw * .11);
    px += wx * wk; py += wy * wk;
    var gs = 1 + SPR_GROW * spr + .06 * vel + BEAT_GROW * beat, go = SPR_GROW * .4 * spr, ox = .5 * a, oy = .45;
    var br = Math.sin(t * .29) * .5 + .5, br2 = Math.sin(t * .19 + 1.7);
    var c1x = .52 * a + (mmx - .52 * a) * FOLLOW_LOW[0] + bD[0][0] * a, c1y = -.18 + (mmy - .5) * FOLLOW_LOW[1] + bD[0][1];
    var c2x = .4 * a + (mmx - .4 * a) * FOLLOW + .035 * Math.sin(t * .21) + bD[1][0] * a, c2y = .5 + (mmy - .5) * FOLLOW + .035 * Math.cos(t * .17) + bD[1][1];
    var c3x = -.05 * a + .04 * Math.sin(t * .13) + bD[2][0] * a, c3y = .45 + .04 * Math.cos(t * .11) + bD[2][1];
    var g1 = gs * (1 + bS[0]), g2 = gs * (1 + bS[1]), g3 = gs * (1 + bS[2]);
    var d = blob(px, py, c1x + (c1x - ox) * go, c1y + (c1y - oy) * go, .62 * a * (1 + .05 * br) * g1, .62 * (1 + .05 * br) * g1) * 1.15;
    d += blob(px, py, c2x + (c2x - ox) * go, c2y + (c2y - oy) * go, .26 * (1 + .07 * br2) * g2, .28 * (1 + .07 * br2) * g2) * .85;
    d += blob(px, py, c3x + (c3x - ox) * go, c3y + (c3y - oy) * go, .38 * a * g3, .7 * g3) * .55;
    d += boxShade(px, py) * TEXT_SHADE;
    var l = blob(px, py, lc[0], lc[1], L_W * a * (1 + .06 * br), .36 * (1 + .06 * br)) * L_AMT;
    var s = Math.min(1, Math.max(0, (ux * .6 + uy * .4 - .2) / .8)); l += (SUBTLE ? 0 : .25) * s * s * (3 - 2 * s);
    l += GLOW * blob(px, py, gc[0], gc[1], .42, .42);
    var v = Math.min(1, Math.max(0, BASE + d * .82 - l * .72));
    return v + (1 - 2 * v) * f;
  }

  var U = {};
  if (gl) {
    var fs = [
      'precision highp float;',
      'uniform vec2 res;uniform float t;uniform vec2 m;uniform float seed;uniform float grain;uniform float flip;uniform float frac;uniform float fadeFrom;uniform vec4 lt;uniform float base;uniform vec4 bx[10];uniform float soft;uniform float shade;uniform vec2 lc;uniform vec2 gc;uniform float heroA;uniform float oilOn;uniform float oilP;uniform float oilUnder;uniform float hostTop;uniform float hostH;uniform float sp;uniform float sv;uniform float bt;uniform vec2 o1;uniform vec2 o2;uniform vec2 o3;uniform vec3 sg;uniform float bw;uniform float ph;',
      'float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
      'float blob(vec2 p,vec2 c,vec2 s){vec2 d=(p-c)/s;return exp(-dot(d,d));}',
      'vec3 ramp(float v,float cr){',
      '  vec3 c0=mix(vec3(.933,.941,1.),vec3(.918,.89,.855),cr),c1=vec3(.682,.714,.98),c2=vec3(.298,.235,.949),c3=vec3(.18,.047,.949),c4=vec3(.086,.024,.525);',
      '  if(v<.35)return mix(c0,c1,v/.35);',
      '  if(v<.62)return mix(c1,c2,(v-.35)/.27);',
      '  if(v<.82)return mix(c2,c3,(v-.62)/.2);',
      '  return mix(c3,c4,(v-.82)/.18);}',
      // scene: de gradient op een punt van de laag (cv: 0-1 over de hele laag, y van onder).
      // Geeft de waarde v (0 licht, 1 donker, al omgedraaid in light mode) en het oplossen f onderaan.
      'float scene(vec2 cv,out float f){',
      '  vec2 uv=vec2(cv.x,(cv.y-(1.-frac))/frac);float a=heroA;vec2 p=vec2(uv.x*a,uv.y);vec2 mm=vec2(m.x*a,m.y);',
      // uitvloeien bij scrollen (sp = positie, sv = snelheid): vervormen, groeien, naar buiten schuiven
      '  float wk=' + SPR_WARP.toFixed(3) + '*sp+' + VEL_WARP.toFixed(3) + '*sv+' + BEAT_WARP.toFixed(3) + '*bt+bw;float tw=t+ph;',
      '  p+=vec2(sin(p.y*2.3+tw*.21+sp*2.6)+.6*sin(p.y*4.1-tw*.13),cos(p.x*1.9-tw*.17+sp*2.1)+.6*cos(p.x*3.7+tw*.11))*wk;',
      '  float gs=1.+' + SPR_GROW.toFixed(3) + '*sp+.06*sv+' + BEAT_GROW.toFixed(3) + '*bt;float go=' + (SPR_GROW * .4).toFixed(3) + '*sp;vec2 O=vec2(.5*a,.45);',
      '  float br=sin(t*.29)*.5+.5;float br2=sin(t*.19+1.7);',
      '  vec2 c1=vec2(.52*a,-.18)+(mm-vec2(.52*a,.5))*vec2(' + FOLLOW_LOW[0].toFixed(3) + ',' + FOLLOW_LOW[1].toFixed(3) + ')+o1*vec2(a,1.);',
      '  vec2 c2=vec2(.4*a,.5)+(mm-vec2(.4*a,.5))*' + FOLLOW.toFixed(3) + '+.035*vec2(sin(t*.21),cos(t*.17))+o2*vec2(a,1.);',
      '  vec2 c3=vec2(-.05*a,.45)+.04*vec2(sin(t*.13),cos(t*.11))+o3*vec2(a,1.);',
      '  float d=blob(p,c1+(c1-O)*go,vec2(.62*a,.62)*(1.+.05*br)*gs*(1.+sg.x))*1.15;',
      '  d+=blob(p,c2+(c2-O)*go,vec2(.26,.28)*(1.+.07*br2)*gs*(1.+sg.y))*.85;',
      '  d+=blob(p,c3+(c3-O)*go,vec2(.38*a,.7)*gs*(1.+sg.z))*.55;',
      // onder tekstblokken (bx = midden en halve maat) een zachte donkere massa
      '  float tb=0.;for(int i=0;i<10;i++){vec4 b=bx[i];if(b.z>0.){vec2 q=(p-b.xy)/(b.zw+soft);float e=dot(q,q);tb=max(tb,exp(-e*e*2.2));}}',
      '  d+=tb*shade;',
      // lt = (sterkte, hoogte, breedte, gloed van de muis); lc en gc = midden van lichtvlek en muisgloed
      '  float l=blob(p,lc,vec2(lt.z*a,.36)*(1.+.06*br))*lt.x;',
      '  l+=(lt.x<.5?0.:.25)*smoothstep(.2,1.,uv.x*.6+uv.y*.4);',
      '  l+=lt.w*blob(p,gc,vec2(.42,.42));',
      '  float v=clamp(base+d*.82-l*.72,0.,1.);',
      '  v=mix(v,1.-v,flip);',
      '  float ext=(1.-frac)/frac;',
      '  f=ext>0.?clamp((fadeFrom-uv.y)/(fadeFrom+ext),0.,1.):0.;',
      '  f=f*f*(3.-2.*f);',
      '  return v;}',
      // de rand van de olievlek: vloeiende golven, sommige delen lopen voor
      'float front(float x){',
      '  return (.55*sin(x*5.1+t*1.3)+.35*sin(x*9.7-t*1.9+1.3)+.25*sin(x*2.3+t*.7+2.1)+.15*sin(x*17.-t*2.6))*.09;}',
      'void main(){',
      '  vec2 cell=floor(gl_FragCoord.xy/grain);float g=hash(cell+seed);',
      '  float bv=flip>.5?max(0.,(hash(cell*2.9+seed)-.5)*' + G + '):.82+(hash(cell*2.9+seed)-.5)*' + G + ';',
      '  if(oilOn<.5){',
      // gewone stand: de laag ligt in de hero
      '    float f;float v=scene(gl_FragCoord.xy/res,f);',
      '    v=clamp(v+(g-.5)*' + G + ',0.,1.);',
      '    vec3 col=ramp(v,flip)*(1.+(hash(cell*1.7+seed+3.1)-.5)*.05);',
      '    f=clamp(f+(hash(cell*2.3+seed+7.7)-.5)*.5*f*(1.-f)*4.,0.,1.);',
      '    gl_FragColor=vec4(mix(col,ramp(bv,flip),f),1.);return;}',
      // olievlek: de laag beslaat het hele venster; de pagina is de vloeistof
      '  vec2 s=gl_FragCoord.xy/res;float A=res.x/res.y;',
      '  float H=oilP*1.35-.2+front(s.x*A)*(1.-abs(oilP*2.-1.)*.6);',
      // binnen de vlek: alles wat in beeld was, samengedrukt tot de hoogte van de vlek
      '  float sy=s.y/max(min(H,1.),.001);',
      '  float top=(1.-sy)*res.y-hostTop;',
      '  vec2 cv=vec2(s.x,1.-top/hostH);',
      '  float f=1.;float v=(cv.y>=0.&&cv.y<=1.)?scene(cv,f):0.;',
      '  float pagebg=flip>.5?0.:.82;',
      '  v=mix(v,pagebg,f);',
      // rand: geen lijn, de vloeistof gaat via zijn eigen kleuren over in de ondergrond
      '  float uv0=oilUnder>.5?0.:.82;',
      '  float e=smoothstep(H-.16,H+.02,s.y+(g-.5)*.06);',
      '  float vv=clamp(mix(v,uv0,e)+(g-.5)*' + G + ',0.,1.);',
      '  float cr=oilUnder>.5?mix(flip,1.,e):flip;',
      '  gl_FragColor=vec4(ramp(vv,cr)*(1.+(hash(cell*1.7+seed+3.1)-.5)*.05),1.);}'
    ].join('\n');
    var sh = function (type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    var prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) gl = null;
    else {
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      ['res', 't', 'm', 'seed', 'grain', 'flip', 'frac', 'fadeFrom', 'lt', 'base', 'soft', 'shade', 'bx', 'lc', 'gc', 'heroA', 'oilOn', 'oilP', 'oilUnder', 'hostTop', 'hostH', 'sp', 'sv', 'bt', 'o1', 'o2', 'o3', 'sg', 'bw', 'ph'].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });
    }
  }
  if (!gl) {
    canvas.style.background = 'radial-gradient(60% 60% at 75% 25%, #eef0ff, #aeb6fa 40%, #2e0cf2 75%, #160686)';
  }

  var dpr = 1;
  /* Snelheid: de maten van hero en laag bewaren (bijgewerkt bij resize en via ResizeObserver),
     in plaats van ze in elk beeld opnieuw op te vragen */
  var heroW = 1, heroH = 1, hostH = 1;
  function dims() { heroW = hero.offsetWidth || 1; heroH = hero.offsetHeight || 1; hostH = host.offsetHeight || 1; }
  dims();
  if (window.ResizeObserver) { var dimsRO = new ResizeObserver(dims); dimsRO.observe(hero); dimsRO.observe(host); }
  function size() {
    dpr = 1;   // op CSS-pixels rekenen, niet op Retina: 4x minder werk, de korrel blijft even groot
    dims();
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
  }
  size();

  var target = REST.slice(), cur = REST.slice();
  var flip = light() ? 1 : 0, flipGoal = flip, t = 0;
  var cx = -1, cy = -1, cursorDia = false, aim = false;

  if (mouse && !reduce) {
    /* alleen de plek onthouden; het volgpunt wordt in frame() bepaald (geen layout-meting per muisbeweging) */
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      cx = e.clientX; cy = e.clientY; aim = true;
    }, { passive: true });
    document.addEventListener('mouseleave', function () { target = REST.slice(); cx = cy = -1; aim = false; });
  } else if (mouse) {
    window.addEventListener('pointermove', function (e) { cx = e.clientX; cy = e.clientY; }, { passive: true });
  }
  new MutationObserver(function () { flipGoal = light() ? 1 : 0; if (reduce || (oilOn && oilP < .01)) { flip = flipGoal; kick(); } })
    .observe(root, { attributes: true, attributeFilter: ['class'] });

  /* donkerte op een schermpunt, of -1 als het punt niet op de hero ligt */
  function at(x, y, r) {
    if (y < r.top || y > r.bottom || x < r.left || x > r.right) return -1;
    return field((x - r.left) / r.width, 1 - (y - r.top) / r.height, r.width / r.height, t, cur[0], cur[1], flip);
  }
  window.kerjaHaze.dia = function () { return cursorDia; };
  /* de rechthoek van het hero-deel van de gradient: schuift door de parallax mee met de laag */
  function heroRect() {
    var h = host.getBoundingClientRect(), H = heroH;
    return { left: h.left, right: h.right, width: h.width, top: h.top, bottom: h.top + H, height: H };
  }

  /* diapositief nodig? dark mode: tekst is licht, dus omslaan op licht (v laag).
     light mode: tekst is blauw, dus omslaan op donker (v hoog). Met marge tegen flikkeren. */
  function wantDia(v, on) {
    if (v < 0) return false;
    var other = flip > .5 ? v : 1 - v;   // hoe sterk de ondergrond afwijkt van de gewone achtergrond
    return on ? other > .44 : other > .56;
  }
  function update() {
    if (stale()) collect();
    var r = heroRect();
    measureBoxes(r);
    if (!pushStarted) {
      pushStarted = true;
      var asp0 = r.width / Math.max(1, r.height);
      lc = push(.74 * asp0, L_Y, L_W * asp0 * PUSH_R, .36 * PUSH_R);
      gc = push(cur[0] * asp0 + .08, cur[1] + .06, .42 * PUSH_R, .42 * PUSH_R);
    }
    /* eerst alles meten, daarna pas klassen wisselen: afwisselend meten en wijzigen dwingt de browser
       om de layout steeds opnieuw te berekenen */
    var rects = targets.map(function (el) { return el.getBoundingClientRect(); });
    var bg = menuColors(r);
    for (var i = 0; i < targets.length; i++) {
      var el = targets[i], b = rects[i];
      var v = at(b.left + b.width / 2, b.top + b.height / 2, r);
      var on = el.classList.contains('is-haze-dia');
      var want = wantDia(v, on);
      if (want !== on) el.classList.toggle('is-haze-dia', want);
    }
    applyMenuBg(bg);
    var c = cx < 0 ? -1 : at(cx, cy, r);
    var next = wantDia(c, cursorDia);
    if (next !== cursorDia) { cursorDia = next; window.dispatchEvent(new Event('kerja-haze')); }
  }

  /* Menu in de kleur van de ondergrond: elk vakje van het hoofdmenu (en de muziekknop) krijgt de kleur
     van de gradient onder zijn midden (--menu-bg op het vakje; kerja.css gebruikt die voor het vlak en
     de bolletjes). Onder de hero lost de gradient op in de achtergrond, net als in de shader (FADE_FROM).
     Boven de footer (is-foot-dia) en tijdens de olievlek: de gewone --bright-blue. */
  var menuEl = document.querySelector('.menu_component');
  function colorAt(x, y, r, h) {
    var pb = flip > .5 ? 0 : .82, v = pb;
    if (x >= h.left && x <= h.right && y >= h.top && y <= h.bottom) {
      var uy = 1 - (y - r.top) / r.height, ext = Math.max(0, (h.height - r.height) / r.height);
      var f = Math.min(1, Math.max(0, (FADE_FROM - uy) / (FADE_FROM + ext))); f = f * f * (3 - 2 * f);
      var fv = field((x - r.left) / r.width, uy, r.width / r.height, t, cur[0], cur[1], flip);
      v = fv * (1 - f) + pb * f;
    }
    var c = ramp(Math.min(1, Math.max(0, v)), flip > .5);
    return 'rgb(' + Math.round(c[0] * 255) + ',' + Math.round(c[1] * 255) + ',' + Math.round(c[2] * 255) + ')';
  }
  /* Snelheid: de vakjes worden één keer opgezocht; eerst alles meten (menuColors), dan schrijven
     (applyMenuBg), en alleen als de kleur echt verandert */
  var menuHosts = menuEl ? Array.prototype.map.call(menuEl.querySelectorAll('.menu_cell-frame, .volume_frame'), function (f) { return f.parentElement; }) : [];
  var menuLast = [];
  function menuColors(r) {
    if (!menuEl || !pushStarted) return null;
    if (oilOn || menuEl.classList.contains('is-foot-dia')) return menuHosts.map(function () { return ''; });
    r = r || heroRect();
    var h = host.getBoundingClientRect();
    return menuHosts.map(function (el) {
      var b = el.getBoundingClientRect();
      if (!b.width) return null;   // null = laten staan
      return colorAt(b.left + b.width / 2, b.top + b.height / 2, r, h);
    });
  }
  function applyMenuBg(cols) {
    if (!cols) return;
    menuHosts.forEach(function (el, i) {
      var c = cols[i];
      if (c === null || c === menuLast[i]) return;
      menuLast[i] = c;
      if (c) el.style.setProperty('--menu-bg', c); else el.style.removeProperty('--menu-bg');
    });
  }
  function menuBg(r) { applyMenuBg(menuColors(r)); }
  /* ook als de gradient stilstaat (hero uit beeld): bij scrollen (zie onderaan, hooguit één keer per beeld),
     en even na het open- en dichtklappen */
  if (menuEl) new MutationObserver(function () {
    var until = performance.now() + 900;
    (function run(now) { menuBg(heroRect()); if (now < until) requestAnimationFrame(run); })(performance.now());
  }).observe(menuEl, { attributes: true, attributeFilter: ['class'] });

  /* Olievlek (pagina-overgang): de gradient zelf is de vloeistof. Tijdens de overgang wordt de laag
     even vast over het hele venster gelegd (oilOn). Bij vertrek loopt de pagina als vloeistof weg naar
     de onderrand: alles in beeld wordt samengedrukt tot de hoogte van de vlek, en aan de golvende rand
     gaat de gradient via zijn eigen kleuren over in de ondergrond (in dark mode creme, in light mode
     blauw). Bij aankomst welt hij van onderen op en stroomt naar zijn plek. Bij de light/dark-wissel
     groeit de nieuwe pagina terug over een ondergrond in de eigen achtergrondkleur.
     OIL ms per beweging. */
  var OIL = 1200;
  var oilOn = false, oilP = 1, oilUnder = 1;
  function oilMode(on) {
    if (on === oilOn) return;
    oilOn = on;
    if (on) {
      canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block;z-index:9990;pointer-events:none;';
      document.body.appendChild(canvas);
    } else {
      canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
      host.appendChild(canvas);
    }
    size();
    /* een nieuwe maat wist het canvas: meteen opnieuw tekenen, anders is de gradient een beeld lang weg
       (een blauwe of creme flits bij het begin en eind van de olievlek) */
    if (drawReady) { lastDraw = 0; frame(performance.now(), true); }
  }
  function inOut(k) { return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  function runOil(to, under, done) {
    oilUnder = under;
    if (reduce || !gl) { oilP = to; oilMode(false); root.classList.remove('pt-oil'); if (done) done(); return; }
    oilMode(true);
    kick();
    /* tijd per beeld begrensd (max 50 ms): hapert de browser even (bijvoorbeeld zware WebGL op de
       pagina), dan loopt de olievlek even trager in plaats van in een keer naar het eind te springen */
    var from = oilP, el = 0, last = performance.now();
    (function step(now) {
      el += Math.min(Math.max(now - last, 0), 50); last = now;
      var k = Math.min(1, el / OIL);
      oilP = from + (to - from) * inOut(k);
      if (k < 1) { requestAnimationFrame(step); return; }
      if (to >= 1) { oilMode(false); window.dispatchEvent(new Event('kerja-oil-done')); }
      if (done) done();
    })(last);
  }
  /* ondergrond: 'opposite' = de andere kleur dan het huidige thema, 'same' = de eigen achtergrond */
  function under(mode) { var l = light(); return (mode === 'same' ? l : !l) ? 1 : 0; }
  window.kerjaHaze.grow = function (done, mode) { runOil(1, under(mode || 'opposite'), done); };
  window.kerjaHaze.sink = function (done) { runOil(0, under('opposite'), done); };
  window.kerjaHaze.show = function () { oilP = 1; oilMode(false); };

  /* Preloader (eerste bezoek in de sessie): de olievlek stijgt zo hoog als de pagina geladen is.
     Een browser kent geen totaal percentage, dus de teller telt echte onderdelen af:
     - de lettertypes (document.fonts.ready)
     - elke afbeelding die bij het laden in beeld staat
     - de volledige pagina (window load)
     De gradient zelf is dan al klaar (dit script draait). Tussen twee afgevinkte onderdelen loopt de
     vlek zacht door, nooit sneller dan PRE_MIN ms voor de hele weg; na PRE_MAX ms gaat hij hoe dan ook door.
     Teller linksonder op de plek van de menuknop (.kerja-preload, kerja.css), met ernaast de wisselende
     begroetingen van Home (GREET_STEP ms); samen wisselen ze van kleur als de olie ze passeert. Op 100: teller weg, de vlek stroomt door tot het scherm vol is (OIL ms),
     dan de opbouw van de pagina. Bij 'reduced motion' of zonder WebGL: meteen door. */
  var PRE_MIN = 1200, PRE_MAX = 10000;
  window.kerjaHaze.preload = function (done) {
    if (reduce || !gl) { window.kerjaHaze.grow(done); return; }
    oilUnder = under('opposite'); oilP = 0; oilMode(true); kick();
    var box = document.createElement('div');
    box.className = 'kerja-preload';
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = '<p class="kerja-preload_count">0</p><p class="kerja-preload_greet">Hello</p>';
    document.body.appendChild(box);
    var count = box.firstChild, greetEl = box.lastChild;

    /* begroetingen naast de teller: eerst Hello, dan om de GREET_STEP ms een willekeurige uit HELLO
       (paginaovergang), nooit twee keer dezelfde achter elkaar. Stopt op 100. */
    var G = window.kerjaGreetings || { hello: [], lang: {} }, gLast = 'Hello', GREET_STEP = 320;
    var gTimer = G.hello.length > 1 ? setInterval(function () {
      var opts = G.hello.filter(function (x) { return x !== gLast; });
      gLast = opts[Math.floor(Math.random() * opts.length)];
      greetEl.textContent = gLast;
      var l = G.lang[gLast];
      if (l) greetEl.setAttribute('lang', l); else greetEl.removeAttribute('lang');
      if (l === 'ar') greetEl.setAttribute('dir', 'rtl'); else greetEl.removeAttribute('dir');
    }, GREET_STEP) : null;

    var total = 2, ready = 0;
    function tick() { ready++; }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(tick, tick); else tick();
    if (document.readyState === 'complete') tick(); else window.addEventListener('load', tick, { once: true });
    Array.prototype.forEach.call(document.images, function (img) {
      var r = img.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight || (!r.width && !r.height)) return;
      total++;
      if (img.complete) tick(); else { img.addEventListener('load', tick, { once: true }); img.addEventListener('error', tick, { once: true }); }
    });

    var t0 = performance.now(), last = t0, shown = 0;
    (function step(now) {
      var dt = Math.min(.05, (now - last) / 1000); last = now;
      var loaded = now - t0 > PRE_MAX ? 1 : ready / total;
      var goal = Math.max(0, Math.min(loaded, (now - t0) / PRE_MIN));
      /* zacht naar het doel, maar met een minimumtempo, zodat hij niet blijft hangen op 99 */
      if (goal > shown) shown = Math.min(goal, shown + Math.max((goal - shown) * Math.min(1, dt * 5), dt * .2));
      oilP = (shown + .2) / 1.35;   // zet de rand van de vlek op hoogte 'shown'
      count.textContent = String(Math.floor(shown * 100 + .0001));
      var cr = count.getBoundingClientRect();
      box.classList.toggle('is-on-ground', window.innerHeight * (1 - shown) > cr.top + cr.height / 2);
      if (shown < 1) { requestAnimationFrame(step); return; }
      count.textContent = '100';
      clearInterval(gTimer);
      box.classList.add('is-gone');
      setTimeout(function () { box.remove(); }, 600);
      runOil(1, oilUnder, done);
    })(t0);
  };
  /* aankomst: meteen alleen de ondergrond, de groei start vanuit de pagina-overgang */
  /* kerjaOilIn: de olievlek groeit zo op (de Work-cases wachten daarop, zie work-cases) */
  if (window.kerjaPtEnter && !reduce && gl) { oilP = 0; oilUnder = under('opposite'); oilMode(true); window.kerjaOilIn = true; }
  else root.classList.remove('pt-oil');

  var lastDraw = 0, visible = true, running = false, start = performance.now(), lastSeed = 0, lastUpdate = 0, seed = 7, drawReady = true;
  /* sync: direct aangeroepen (niet via requestAnimationFrame); laat een wachtend beeld dan staan */
  function frame(now, sync) {
    if (!sync) running = false;
    /* hooguit 30 beelden per seconde: ademen en volgen zijn traag genoeg */
    if (!reduce && now - lastDraw < 32) { if (visible || oilOn) kick(); return; }
    lastDraw = now;
    t = reduce ? 4 : (now - start) / 1000;
    var k = reduce ? 1 : EASE;
    if (aim) {
      aim = false;
      var hr = heroRect();
      if (cy >= hr.top && cy <= hr.bottom) target = [(cx - hr.left) / hr.width, 1 - (cy - hr.top) / hr.height];
    }
    cur[0] += (target[0] - cur[0]) * k; cur[1] += (target[1] - cur[1]) * k;
    for (var bj = 0; bj < NB * 4; bj++) box[bj] += (boxGoal[bj] - box[bj]) * (reduce ? 1 : .2);
    var asp = heroW / heroH;
    var lGoal = push(.74 * asp + .05 * Math.sin(t * .09), L_Y + .05 * Math.cos(t * .12), L_W * asp * PUSH_R, .36 * PUSH_R);
    var gGoal = push(cur[0] * asp + .08, cur[1] + .06, .42 * PUSH_R, .42 * PUSH_R);
    var pk = reduce ? 1 : PUSH_EASE;
    lc[0] += (lGoal[0] - lc[0]) * pk; lc[1] += (lGoal[1] - lc[1]) * pk;
    gc[0] += (gGoal[0] - gc[0]) * pk; gc[1] += (gGoal[1] - gc[1]) * pk;
    flip += (flipGoal - flip) * (reduce ? 1 : 0.06);
    if (!reduce) {
      var sy = window.scrollY, vh = window.innerHeight || 1;
      spr += (Math.min(1, sy / (vh * SPR_DIST)) - spr) * SPR_EASE;
      vel += (Math.min(1, Math.abs(sy - lastSY) / (vh * .04)) - vel) * .12;
      lastSY = sy;
      var bp = window.kerjaMusic && window.kerjaMusic.pulse ? window.kerjaMusic.pulse() : 0;
      beat += (bp - beat) * .6;
      var bh = window.kerjaMusic && window.kerjaMusic.hit ? window.kerjaMusic.hit() : null;
      if (bh && bh.i !== bLast && !bh.late) beatHit(bh.s, now);
      bLast = bh ? bh.i : -1;
      beatPhysics(Math.min(.05, bTime ? (now - bTime) / 1000 : .033), now);
      bTime = now;
    }
    if (Math.abs(flipGoal - flip) < .001) flip = flipGoal;
    if (!reduce && now - lastSeed > 83) { seed = Math.random() * 100; lastSeed = now; }
    if (gl) {
      gl.uniform2f(U.res, canvas.width, canvas.height);
      gl.uniform1f(U.t, t);
      gl.uniform2f(U.m, cur[0], cur[1]);
      gl.uniform1f(U.seed, seed);
      gl.uniform1f(U.grain, 1.5 * dpr);
      gl.uniform1f(U.flip, flip);
      gl.uniform1f(U.frac, Math.min(1, heroH / hostH));
      gl.uniform1f(U.heroA, heroW / heroH);
      gl.uniform1f(U.oilOn, oilOn ? 1 : 0);
      gl.uniform1f(U.oilP, oilP);
      gl.uniform1f(U.oilUnder, oilUnder);
      if (oilOn) {
        gl.uniform1f(U.hostTop, host.getBoundingClientRect().top * dpr);
        gl.uniform1f(U.hostH, hostH * dpr);
      }
      gl.uniform1f(U.fadeFrom, FADE_FROM);
      gl.uniform4f(U.lt, L_AMT, L_Y, L_W, GLOW);
      gl.uniform1f(U.base, BASE);
      gl.uniform4fv(U.bx, box);
      gl.uniform1f(U.soft, soft);
      gl.uniform1f(U.shade, TEXT_SHADE);
      gl.uniform2f(U.lc, lc[0], lc[1]);
      gl.uniform2f(U.gc, gc[0], gc[1]);
      gl.uniform1f(U.sp, spr);
      gl.uniform1f(U.sv, vel);
      gl.uniform1f(U.bt, beat);
      gl.uniform2f(U.o1, bD[0][0], bD[0][1]); gl.uniform2f(U.o2, bD[1][0], bD[1][1]); gl.uniform2f(U.o3, bD[2][0], bD[2][1]);
      gl.uniform3f(U.sg, bS[0], bS[1], bS[2]); gl.uniform1f(U.bw, bW); gl.uniform1f(U.ph, bPH);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (reduce || now - lastUpdate > 250) { update(); lastUpdate = now; }
    if (oilOn && root.classList.contains('pt-oil')) root.classList.remove('pt-oil');
    if (!reduce && (visible || oilOn)) kick();
  }
  /* parallax: de gradient schuift mee met de pagina, maar trager (PARALLAX = deel van de scroll dat
     hij achterblijft). De laag steekt onder de hero uit, dus er komt geen rand in beeld. */
  function parallax() {
    if (reduce) return;
    host.style.transform = 'translate3d(0,' + (window.scrollY * PARALLAX).toFixed(1) + 'px,0)';
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(frame); } }

  /* buiten beeld niet tekenen; de vaste onderdelen (logo, switch) wel terugzetten */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) {
      visible = e[0].isIntersecting;
      if (visible) kick(); else update();
    }).observe(host);
  }
  /* bij scrollen: de parallax meteen (alleen een transform), de rest hooguit één keer per beeld.
     Staat de hero uit beeld, dan de diapositief-controle hooguit om de 100 ms (met een laatste ronde na het scrollen) */
  var scrollQueued = false, scrollTimer = 0;
  function afterScroll() { update(); lastUpdate = performance.now(); }
  window.addEventListener('scroll', function () {
    parallax();
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(function (now) {
      scrollQueued = false;
      if (visible && !reduce) { menuBg(heroRect()); return; }
      clearTimeout(scrollTimer);
      if (now - lastUpdate >= 100) afterScroll(); else { menuBg(heroRect()); scrollTimer = setTimeout(afterScroll, 100); }
    });
  }, { passive: true });
  parallax();
  window.addEventListener('resize', function () { size(); lastDraw = 0; frame(performance.now(), true); });
  kick();
})();

/* Zwevende scrollbalk: vervangt de echte scrollbalk (verborgen in kerja.css), zodat er rechts geen
   strook meer is. Positie en lengte volgen de pagina; zichtbaar tijdens scrollen (is-scrolling). */
(function () {
  var bar = document.createElement('div');
  bar.className = 'kerja-scrollbar';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);
  var queued = false;
  function place() {
    queued = false;
    var vh = window.innerHeight, dh = document.documentElement.scrollHeight;
    if (dh <= vh + 1) { bar.style.display = 'none'; return; }
    bar.style.display = '';
    var h = Math.max(32, vh * vh / dh);
    var y = window.scrollY / (dh - vh) * (vh - h);
    bar.style.height = h + 'px';
    bar.style.transform = 'translateY(' + y + 'px)';
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(place); } }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  if ('ResizeObserver' in window) new ResizeObserver(queue).observe(document.body);
  queue();
})();

/* Hero past in beeld (alle pagina's met .section_hero .hero_component, vanaf 992px): de hele inhoud van de hero
   (tekst, menu, laatste werk) moet op het scherm passen. De maten schalen met de breedte (Osmo), dus op een breed
   maar laag scherm (zoals een laptop) werd de hero te hoog. Past hij niet, dan:
   1. eerst de ruimte boven de tekst (hero_intro, margin-top) kleiner, tot hooguit MIN_TOP rem;
   2. past het dan nog niet, dan op Home de grote tekst en het laatste werk kleiner (--hero-k, kerja.css), tot
      hooguit MIN_K van de ontwerpmaat.
   Opnieuw bij resize en als de lettertypes geladen zijn. Tablet en telefoon: zoals het was. */
(function () {
  var comp = document.querySelector('.section_hero .hero_component');
  if (!comp) return;
  if (document.querySelector('.section_hero [data-connect-hands], .section_hero [data-halftone-video]')) return; // Connect en Process: de tekst staat vast onder de halftone (ontwerp)
  var intro = comp.querySelector('.hero_intro');
  var MIN_TOP = 2, MIN_K = 0.72;
  var MQ = window.matchMedia('(min-width: 992px)');
  function rem() { return parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; }
  function reset() { if (intro) intro.style.marginTop = ''; comp.style.removeProperty('--hero-k'); }
  /* de hero mag hoog zijn als de min-height (100svh min menu en marge); alles daarboven is te veel */
  function over() {
    var min = parseFloat(getComputedStyle(comp).minHeight) || 0;
    return min ? comp.offsetHeight - min : 0;
  }
  function fit() {
    reset();
    if (!MQ.matches) return;
    var o = over();
    if (o <= 0.5) return;
    if (intro) {
      var top = parseFloat(getComputedStyle(intro).marginTop) || 0, low = MIN_TOP * rem();
      var next = Math.max(low, top - o);
      if (next < top) { intro.style.marginTop = next + 'px'; o = over(); }
    }
    /* nog te hoog: tekst en laatste werk stap voor stap kleiner */
    var k = 1;
    for (var i = 0; i < 12 && o > 0.5 && k > MIN_K; i++) {
      k = Math.max(MIN_K, k - 0.03);
      comp.style.setProperty('--hero-k', k.toFixed(3));
      o = over();
    }
  }
  var t = 0;
  function later() { clearTimeout(t); t = setTimeout(fit, 80); }
  fit();
  window.addEventListener('resize', later);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  window.addEventListener('load', fit);
})();

/* Menu elastisch: met een muis zijn de lijnen van het hoofdmenu (.menu_cell-frame en de muziekknop .volume_frame)
   geen achtergrondlagen meer maar SVG-lijnen (is-elastic, kerja.css) die reageren op de cursor, net als het
   procesraster en het Dienstenraster: beweegt de cursor over een lijn, dan neemt die hem een klein stukje mee
   (PLUCK x de snelheid, hooguit PLUCK_MAX rem of PLUCK_PART van de lengte) en zwaait hij uit (PLUCK_HZ per seconde,
   demping PLUCK_DAMP). De lijnen stoppen zoals in kerja.css op --dot-gap (0.25rem + 1px) van de hoeken; de
   muziekknop heeft geen linkerlijn en begint boven en onder op 0.1875rem + 1px. Werkt ook als het menu geschaald is
   (--menu-fit). Zonder muis of bij 'reduced motion' blijven de CSS-lijnen staan. */
(function () {
  var menu = document.querySelector('.menu_component');
  if (!menu) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var PLUCK = 0.18, PLUCK_MAX = 0.625, PLUCK_PART = 0.06, PLUCK_HZ = 3.5, PLUCK_DAMP = 0.18;
  var NS = 'http://www.w3.org/2000/svg';
  function rem() { return parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; }
  var frames = Array.prototype.map.call(menu.querySelectorAll('.menu_cell-frame, .volume_frame'), function (el) {
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'menu_lines'); svg.setAttribute('aria-hidden', 'true');
    svg.style.overflow = 'visible'; // anders snijdt Webflow (svg:not(:root)) de uitzwaai af
    var vol = el.classList.contains('volume_frame'), P = {};
    (vol ? ['top', 'bottom', 'right'] : ['top', 'bottom', 'left', 'right']).forEach(function (side) {
      var p = document.createElementNS(NS, 'path'); svg.appendChild(p); P[side] = { el: p, x: 0, v: 0, t: 0.5 };
    });
    el.appendChild(svg); el.classList.add('is-elastic');
    return { el: el, vol: vol, P: P };
  });
  var mx = null, my = null, M0 = null, M1 = null, lastT = 0, raf = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  /* muisbewegingen per beeld bundelen: de plek van het menu wordt hooguit één keer per beeld gemeten
     (een muis meldt zich soms 500-1000 keer per seconde) */
  var chk = 0;
  function near() {
    chk = 0;
    var b = menu.getBoundingClientRect();
    /* het uitgeklapte menu steekt boven en rechts buiten de knop uit: ruime marge */
    if (mx < b.right + 400 && my > b.top - 400 && my < b.bottom + 40 && mx > b.left - 40) kick();
  }
  document.addEventListener('mousemove', function (e) {
    mx = e.clientX; my = e.clientY;
    if (!chk && !raf) chk = requestAnimationFrame(near);
  }, { passive: true });
  window.addEventListener('resize', kick);
  new MutationObserver(function () { kick(); }).observe(menu, { attributes: true, attributeFilter: ['class', 'style'] });
  function frame(now) {
    raf = 0;
    var dt = lastT ? Math.min((now - lastT) / 1000, 1 / 30) : 1 / 60; lastT = now;
    M0 = M1; M1 = mx === null ? null : [mx, my];
    var u = rem(), g = 0.25 * u + 1, gv = 0.1875 * u + 1, busy = false;
    frames.forEach(function (f) {
      var r = f.el.getBoundingClientRect(), w = f.el.offsetWidth, h = f.el.offsetHeight;
      if (!w || !h || !r.width) return;
      var kx = w / r.width, ky = h / r.height; // schaal (--menu-fit) terugrekenen naar het vakje
      var E = {
        top: [f.vol ? gv : g, 0.5, w - g, 0.5], bottom: [f.vol ? gv : g, h - 0.5, w - g, h - 0.5],
        left: [0.5, g, 0.5, h - g], right: [w - 0.5, g, w - 0.5, h - g]
      };
      Object.keys(f.P).forEach(function (side) {
        var k = f.P[side], e = E[side];
        var sx = e[0], sy = e[1], ex = e[2], ey = e[3], dx = ex - sx, dy = ey - sy, len = Math.sqrt(dx * dx + dy * dy) || 1;
        var nx = -dy / len, ny = dx / len;
        if (M0 && M1) {
          var ax = (M0[0] - r.left) * kx, ay = (M0[1] - r.top) * ky, rx = (M1[0] - M0[0]) * kx, ry = (M1[1] - M0[1]) * ky;
          var qx = sx - ax, qy = sy - ay, den = rx * dy - ry * dx;
          if (den) {
            var tm = (qx * dy - qy * dx) / den, tl = (qx * ry - qy * rx) / den;
            if (tm >= 0 && tm <= 1 && tl > 0.04 && tl < 0.96) { k.t = tl; k.v += (rx * nx + ry * ny) / dt * PLUCK; }
          }
        }
        if (k.x || k.v) {
          var wv = 2 * Math.PI * PLUCK_HZ;
          k.v += (-wv * wv * k.x - 2 * PLUCK_DAMP * wv * k.v) * dt; k.x += k.v * dt;
          var cap = Math.min(PLUCK_MAX * u, PLUCK_PART * len);
          if (Math.abs(k.x) > cap) { k.x = cap * (k.x > 0 ? 1 : -1); k.v *= 0.5; }
          if (Math.abs(k.x) < 0.05 && Math.abs(k.v) < 2) { k.x = 0; k.v = 0; } else busy = true;
        }
        var tt = Math.min(0.75, Math.max(0.25, k.t)), ff = k.x / (2 * tt * (1 - tt));
        var cx = sx + dx * tt + nx * ff, cy = sy + dy * tt + ny * ff;
        k.el.setAttribute('d', 'M' + sx.toFixed(1) + ',' + sy.toFixed(1) + ' Q' + cx.toFixed(1) + ',' + cy.toFixed(1) + ' ' + ex.toFixed(1) + ',' + ey.toFixed(1));
      });
    });
    if (busy) kick(); else lastT = 0;
  }
  kick();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(kick);
})();

/* Muziek ([data-volume]): een eigen vakje rechts tegen de menuknop (Volume-component in de Menu-component),
   dus op elke pagina, en verdwijnt tijdens scrollen mee met het menu. Opent het menu, dan schuift het
   vakje een cel naar rechts en komt de FAQ-knop op zijn plek (CSS in de head).
   - de muziek staat standaard uit: vier stompjes van 3px. Een klik zet hem aan: 2-late.mp3 in een lus,
     fade-in (FADE_IN ms, ease-in), en de vier lijntjes gaan als een equalizer willekeurig op en neer.
     Nog een klik: fade-out (FADE_OUT ms, ease-out), terug naar de stompjes.
   - mouse-over (alleen met een muis): de equalizer beweegt zolang de muis erboven zweeft, ook als de
     muziek uit staat; muis weg en muziek uit: terug naar de stompjes
   - doorspelen: speelt de muziek en ga je naar een andere pagina, dan blijft hij zonder onderbreking
     spelen (zie Doorlopende navigatie hieronder). Het geluid zelf (de kern) zit dan in het bovenste
     venster; de pagina's daarbinnen gebruiken die kern en tonen alleen de knop.
   - de keuze 'aan' en het tijdstip gelden voor het hele bezoek (sessionStorage). Laadt een pagina toch
     opnieuw (verversen, muziek uit tijdens het klikken, of geen doorlopende navigatie mogelijk), dan
     fadet hij uit met de olievlek (LEAVE ms) en speelt hij op de nieuwe pagina verder vanaf hetzelfde punt.
     Laat de browser het geluid daar nog niet toe, dan start hij bij de eerste klik, tik of toets.
   - volume via Web Audio (ook op iPhone in te faden); lukt dat niet, dan via audio.volume
   - bij 'reduced motion' staat de equalizer stil */
(function () {
  var btn = document.querySelector('[data-volume]');
  if (!btn) return;
  var TICK = 170;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var bars = Array.prototype.slice.call(btn.querySelectorAll('.volume_bar'));

  /* kern: van het bovenste venster als deze pagina daarin draait, anders een eigen kern */
  var core = null, framed = false;
  try {
    if (window.parent !== window && window.parent.kerjaShell && window.parent.kerjaMusicCore) {
      core = window.parent.kerjaMusicCore;
      framed = true;
    }
  } catch (e) { core = null; }
  if (!core) core = window.kerjaMusicCore = musicCore();
  window.kerjaMusic = core; // leave, pulse en hit, voor de pagina-overgang, de hero en de footer

  btn.setAttribute('role', 'button');
  btn.setAttribute('tabindex', '0');
  btn.setAttribute('aria-label', 'Music');

  /* equalizer: per lijntje een niveau 0 (stompje van 3px) tot 1 (volle hoogte), CSS in de head */
  function level(bar, lvl) { bar.style.setProperty('--lvl', lvl.toFixed(3)); }
  /* de equalizer beweegt als de muziek speelt, en ook zolang de muis boven de knop zweeft (alleen
     apparaten met een muis): een voorproefje, zonder geluid. Muis weg: terug naar de stompjes. */
  var eq = null, shown = false, hover = false;
  function ui(on) {
    shown = on;
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    render();
  }
  function render() {
    var on = shown || hover;
    btn.classList.toggle('is-off', !on);
    clearInterval(eq); eq = null;
    if (!on) { bars.forEach(function (b) { level(b, 0); }); return; }
    if (reduce) { bars.forEach(function (b, i) { level(b, [.55, .9, .7, .45][i % 4]); }); return; }
    var tick = function () { bars.forEach(function (b) { level(b, .25 + Math.random() * .75); }); };
    tick();
    eq = setInterval(tick, TICK);
  }
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    btn.addEventListener('mouseenter', function () { if (hover) return; hover = true; if (!shown) render(); });
    btn.addEventListener('mouseleave', function () { hover = false; if (!shown) render(); });
  }
  btn.addEventListener('click', function (e) { e.preventDefault(); core.toggle(); });
  btn.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); core.toggle(); }
  });

  /* de knop volgt de kern; bij vertrek van deze pagina afmelden (terug uit de browsercache: weer aanmelden) */
  var off = core.on(ui);
  window.addEventListener('pagehide', function () { off(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) { off(); off = core.on(ui); } });
  /* op een pagina in het bovenste venster: een klik of tik hier telt ook als toestemming voor het geluid */
  if (framed) {
    ['pointerdown', 'keydown', 'touchend'].forEach(function (t) {
      document.addEventListener(t, function (e) { if (!btn.contains(e.target)) core.nudge(); }, true);
    });
  }
  if (!framed) core.init();

  /* het geluid zelf */
  function musicCore() {
    var SRC = 'https://cdn.prod.website-files.com/69fb0ba3e84d63f239880b74/6b0216f1946d00316c778c65_2-late.mp3';
    var VOL = 0.6, FADE_IN = 1600, FADE_OUT = 1000, LEAVE = 1200;
    var KEY_T = 'kerja-music-t-2late', KEY_ON = 'kerja-music-on'; // KEY_T per nummer: geen tijdstip van een ander nummer
    function store(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }

    /* wie luistert er mee (de knop van elke pagina) */
    var subs = [];
    function emit(on) {
      subs.slice().forEach(function (fn) {
        try { fn(on); } catch (e) { subs = subs.filter(function (f) { return f !== fn; }); } // pagina bestaat niet meer
      });
    }

    var audio = new Audio();
    audio.loop = true;
    audio.preload = 'auto';
    var ctx = null, gain = null, triedCors = false;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (AC) { audio.crossOrigin = 'anonymous'; triedCors = true; }
    audio.src = SRC;
    audio.addEventListener('error', function () {
      /* Web Audio vraagt CORS; geeft de server dat niet, dan zonder (volume via audio.volume) */
      if (!triedCors || ctx) return;
      triedCors = false;
      audio.removeAttribute('crossorigin');
      audio.src = SRC;
      if (want) start();
    });
    function graph() {
      if (ctx || !triedCors) return;
      try {
        ctx = new AC();
        gain = ctx.createGain();
        gain.gain.value = 0;
        ctx.createMediaElementSource(audio).connect(gain);
        gain.connect(ctx.destination);
      } catch (e) { ctx = null; gain = null; }
    }
    var vol = 0;
    function setVol(v) { vol = v; if (gain) gain.gain.value = v; else audio.volume = Math.max(0, Math.min(1, v)); }
    var fadeId = 0;
    function fade(to, dur, ease, done) {
      var id = ++fadeId, from = vol, t0 = performance.now();
      (function step(now) {
        if (id !== fadeId) return;
        var k = Math.min(1, (now - t0) / dur);
        setVol(from + (to - from) * ease(k));
        if (k < 1) requestAnimationFrame(step); else if (done) done();
      })(t0);
    }
    function easeIn(k) { return k * k * k; }
    function easeOut(k) { return 1 - Math.pow(1 - k, 3); }

    var want = store(KEY_ON) === '1';  // heeft de bezoeker de muziek aangezet? Standaard uit.
    var playing = false, waiting = false, wake = null;
    var resumeAt = parseFloat(store(KEY_T)) || 0;
    audio.addEventListener('loadedmetadata', function () {
      if (resumeAt && resumeAt < audio.duration) { try { audio.currentTime = resumeAt; } catch (e) {} }
    });
    function save() { if (audio.currentTime) store(KEY_T, String(audio.currentTime)); }
    setInterval(function () { if (playing) save(); }, 1000);
    window.addEventListener('pagehide', save);

    function start() {
      graph();
      if (ctx && ctx.state === 'suspended') ctx.resume();
      if (!vol) setVol(0);
      var p = audio.play();
      if (p && p.then) p.then(started, blocked); else started();
    }
    function started() {
      playing = true; waiting = false;
      emit(true);
      fade(VOL, FADE_IN, easeIn);
    }
    /* geblokkeerd: wachten op de eerste handeling van de bezoeker */
    function blocked() {
      if (waiting) return;
      waiting = true;
      emit(false);
      wake = function (e) {
        if (e && e.target && e.target.closest && e.target.closest('[data-volume]')) return; // een klik op de knop zelf regelt de knop
        ['pointerdown', 'keydown', 'touchend'].forEach(function (t) { document.removeEventListener(t, wake, true); });
        waiting = false;
        if (want && !playing) start();
      };
      ['pointerdown', 'keydown', 'touchend'].forEach(function (t) { document.addEventListener(t, wake, true); });
    }
    function stop() {
      playing = false;
      emit(false);
      fade(0, FADE_OUT, easeOut, function () { if (!playing) { audio.pause(); save(); } });
    }

    /* maat van 2-late.mp3 (80,75 BPM), vooraf berekend uit het bestand (librosa beat_track):
       BEATS = tijdstip van elke tel in ms, BEAT_S = kracht van de bas op die tel (0-9).
       Nieuw nummer? Dan deze twee lijsten opnieuw laten berekenen. */
    var BEATS = [766,1533,2276,3065,3738,4412,5085,5805,6571,7291,8057,8800,9543,10286,11029,11773,12516,13259,14002,14745,15488,16231,16997,17740,18483,19226,19969,20712,21455,22175,22941,23684,24451,25194,25913,26657,27376,28143,28909,29652,30372,31115,31881,32601,33367,34110,34853,35596,36339,37082,37825,38568,39311,40054,40821,41564,42307,43050,43770,44536,45279,45999,46765,47508,48274,48994,49737,50457,51200,51966,52709,53429,54195,54938,55705,56424,57191,57934,58677,59420,60163,60906,61649,62392,63135,63878,64644,65364,66130,66873,67617,68360];
    var BEAT_S = '10000083739292839293839382939382828283849393928382838383810382828383839483838282828383738282';
    var BEAT_DECAY = 0.2;   // s: hoe snel een tel uitdooft (lager = korte tik, hoger = lange golf); geldt voor hero en footer
    function beat() {
      if (!playing || audio.paused || !BEATS.length) return -1;
      var ms = audio.currentTime * 1000, lo = 0, hi = BEATS.length - 1;
      if (ms < BEATS[0]) return -1;
      while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (BEATS[mid] <= ms) lo = mid; else hi = mid - 1; }
      return lo;
    }

    return {
      init: function () { if (want && !playing) start(); },
      toggle: function () {
        if (playing) { want = false; store(KEY_ON, ''); stop(); }
        else { want = true; store(KEY_ON, '1'); start(); }
      },
      /* klik of tik op een pagina in het bovenste venster: telt als toestemming */
      nudge: function () { if (waiting && wake) wake(null); },
      playing: function () { return playing; },
      on: function (fn) {
        subs.push(fn);
        fn(playing);
        return function () { subs = subs.filter(function (f) { return f !== fn; }); };
      },
      /* vertrek met een gewone paginalading: uitfaden tegelijk met de olievlek (de keuze 'aan' blijft
         staan, zodat de muziek op de volgende pagina weer infadet) */
      leave: function () {
        if (!playing) return;
        save();
        fade(0, LEAVE, easeOut, save);
      },
      /* pulse(): 0-1, piekt op elke tel en dooft uit; geschaald met het volume, zodat hij mee in- en uitfadet */
      pulse: function () {
        var lo = beat();
        if (lo < 0) return 0;
        var dt = (audio.currentTime * 1000 - BEATS[lo]) / 1000;
        var amp = .6 + .4 * (+BEAT_S.charAt(lo) / 9);
        var attack = Math.min(1, dt / .04);
        return amp * attack * Math.exp(-dt / BEAT_DECAY) * Math.min(1, vol / VOL);
      },
      /* hit(): de tel die nu klinkt, { i: volgnummer, s: kracht 0-1 }, of null als er niets speelt.
         De hero gebruikt dit om op elke nieuwe tel de vlek een duw te geven. */
      hit: function () {
        var lo = beat();
        if (lo < 0) return null;
        if (audio.currentTime * 1000 - BEATS[lo] > 150) return { i: lo, s: 0, late: true };
        return { i: lo, s: (.55 + .45 * (+BEAT_S.charAt(lo) / 9)) * Math.min(1, vol / VOL) };
      }
    };
  }
})();

/* Doorlopende navigatie: de muziek speelt door als je van pagina wisselt.
   Een gewone paginalading stopt alle geluid, en op telefoons mag het daarna pas weer na een tik.
   Daarom, alleen als de muziek speelt bij een klik naar een andere pagina van deze site:
   - deze pagina blijft staan (met het geluid) en de nieuwe pagina laadt eroverheen in een venster
     over het hele scherm (iframe .kerja-shell_frame, CSS in kerja.css). De nieuwe pagina laadt
     daarin volledig en gewoon, met alle scripts, dus alles werkt zoals bij een gewone lading.
   - volgende klikken laden binnen dat venster; de muziek blijft in het bovenste venster spelen
   - adresbalk en paginatitel volgen de pagina in het venster; terug en vooruit werken
   - links naar een andere site openen in het hele tabblad, niet in het venster
   - speelt de muziek niet, of lukt het venster niet, dan gewoon de volgende pagina laden zoals altijd
   - verversen laadt de pagina gewoon opnieuw (zonder venster)
   Uitzetten: SHELL = false. */
(function () {
  var SHELL = true;
  var WAIT = 20000; // ms: is de nieuwe pagina dan nog niet geladen, gewoon navigeren
  var root = document.documentElement;
  function plain(url) { window.location.href = url; }

  /* deze pagina draait in het venster: alleen de adresbalk bijwerken en links naar buiten in het hele tabblad */
  var shell = null;
  try { if (window.parent !== window && window.parent.kerjaShell) shell = window.parent.kerjaShell; } catch (e) { shell = null; }
  if (shell) {
    var sync = function () { try { shell.sync(location.href, document.title); } catch (e) {} };
    sync();
    ['hashchange', 'popstate', 'pageshow'].forEach(function (t) { window.addEventListener(t, sync); });
    ['pushState', 'replaceState'].forEach(function (m) {
      var orig = history[m];
      history[m] = function () { var r = orig.apply(history, arguments); sync(); return r; };
    });
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || (a.target && a.target !== '_self')) return;
      var url;
      try { url = new URL(a.href, location.href); } catch (err) { return; }
      if (url.origin !== location.origin) a.target = '_top';
    }, true);
    window.kerjaNav = { keeps: function () { return true; }, go: plain };
    return;
  }
  if (!SHELL || window.parent !== window) { window.kerjaNav = { keeps: function () { return false; }, go: plain }; return; }

  var frame = null;
  function playing() { return !!(window.kerjaMusicCore && window.kerjaMusicCore.playing()); }

  function open(url) {
    var done = false;
    var fail = function () { if (done) return; done = true; plain(url); };
    try {
      frame = document.createElement('iframe');
      frame.className = 'kerja-shell_frame';
      frame.setAttribute('title', document.title);
      frame.setAttribute('allow', 'autoplay; fullscreen; clipboard-write');
      var timer = setTimeout(fail, WAIT);
      frame.addEventListener('load', function () {
        if (done) return;
        var ok = false;
        try { ok = !!(frame.contentDocument && frame.contentDocument.body && frame.contentWindow.location.href !== 'about:blank'); } catch (e) { ok = false; }
        if (!ok) { clearTimeout(timer); fail(); return; }
        done = true;
        clearTimeout(timer);
        root.classList.add('kerja-shell');
        if (window.lenis) window.lenis.stop();
        try { frame.contentWindow.focus(); } catch (e) {}
      });
      frame.src = url;
      document.body.appendChild(frame);
      history.pushState({ kerjaShell: 1 }, '', url);
    } catch (e) { fail(); }
  }

  window.kerjaShell = {
    sync: function (href, title) {
      if (!frame) return;
      if (href !== location.href) { try { history.replaceState(history.state, '', href); } catch (e) {} }
      if (title) { document.title = title; frame.setAttribute('title', title); }
    }
  };
  /* terug tot voorbij de eerste pagina in het venster: die pagina in het venster laden */
  window.addEventListener('popstate', function (e) {
    if (!frame || (e.state && e.state.kerjaShell)) return;
    try { frame.contentWindow.location.replace(location.href); } catch (err) { location.reload(); }
  });
  window.kerjaNav = {
    keeps: function () { return !!frame || playing(); },
    go: function (url) { if (frame || !playing()) plain(url); else open(url); }
  };
})();

/* Gradient onder de footer ([section_footer], elke pagina even sterk): onderaan de pagina komt linksonder
   subtiel de lichte kleur van de gradient terug, zodat de pagina niet in vlak blauw eindigt.
   - een eigen klein canvas (.footer_haze, kerja.css) achter de footer, dat FOOT_RISE schermhoogtes boven
     de footer begint en daar doorzichtig uitloopt in de korrelige achtergrond
   - zelfde kleuren en korrel als de hero; het licht blijft subtiel: nooit lichter dan FOOT_MIN op de
     kleurschaal (middenblauw), zodat de creme tekst erop leesbaar blijft
   - ademt, volgt de muis een beetje en pulseert op de maat van de muziek (kerjaMusic.pulse)
   - de footer heeft altijd de omgekeerde kleuren van de pagina (zie Footer vast onderin): in dark mode
     creme ondergrond met blauwige gloed, in light mode blauw met lichte gloed
   - tekent alleen als de footer in beeld is, max 30 beelden per seconde; 'reduced motion': stilstaand */
(function () {
  var footer = document.querySelector('.section_footer');
  if (!footer) return;
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FOOT_MIN = 0.5;    // lichtste waarde op de kleurschaal (0 = wit, .82 = de blauwe basis)
  var FOOT_AMT = 1.0;    // hoeveelheid licht
  var GRAIN = 0.14;
  /* op de maat van de muziek (zelf af te stellen):
     FOOT_BEAT_GROW = hoeveel het licht per tel opzwelt (.08 = 8%); 0 = niet
     FOOT_BEAT_WARP = hoeveel de vorm per tel vervormt (.02 = licht golvend); 0 = niet
     hoe lang een tel naklinkt staat in het muziekscript: BEAT_DECAY (geldt voor hero en footer) */
  var FOOT_BEAT_GROW = 0.08;
  var FOOT_BEAT_WARP = 0.02;
  var host = document.createElement('div');
  host.className = 'footer_haze';
  host.setAttribute('aria-hidden', 'true');
  footer.insertBefore(host, footer.firstChild);
  var canvas = document.createElement('canvas');
  canvas.style.cssText = 'display:block;width:100%;height:100%';
  host.appendChild(canvas);
  var gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return;
  var fs = [
    'precision mediump float;',
    'uniform vec2 res;uniform float t;uniform vec2 m;uniform float seed;uniform float flip;uniform float bt;uniform float rise;',
    'float hash(vec2 q){q=fract(q*vec2(123.34,456.21));q+=dot(q,q+45.32);return fract(q.x*q.y);}',
    'float blob(vec2 q,vec2 c,vec2 s){vec2 d=(q-c)/s;return exp(-dot(d,d));}',
    'vec3 ramp(float v,float cr){',
    '  vec3 c0=mix(vec3(.933,.941,1.),vec3(.918,.89,.855),cr),c1=vec3(.682,.714,.98),c2=vec3(.298,.235,.949),c3=vec3(.18,.047,.949),c4=vec3(.086,.024,.525);',
    '  if(v<.35)return mix(c0,c1,v/.35);if(v<.62)return mix(c1,c2,(v-.35)/.27);if(v<.82)return mix(c2,c3,(v-.62)/.2);return mix(c3,c4,(v-.82)/.18);}',
    'void main(){',
    '  vec2 uv=gl_FragCoord.xy/res;float a=res.x/res.y;vec2 q=vec2(uv.x*a,uv.y);',
    '  float br=sin(t*.27)*.5+.5;float g=1.+.06*br+' + FOOT_BEAT_GROW.toFixed(3) + '*bt;',
    '  q+=vec2(sin(q.y*2.1+t*.19),cos(q.x*1.7-t*.15))*(.03+' + FOOT_BEAT_WARP.toFixed(3) + '*bt);',
    '  float l=blob(q,vec2(.06*a,-.08)+.03*vec2(sin(t*.13),cos(t*.11)),vec2(.5*a,.55)*g)*.9;',
    '  l+=blob(q,vec2(.3*a,.08)+.04*vec2(sin(t*.17+1.),cos(t*.09)),vec2(.28*a,.3)*g)*.45;',
    '  l+=blob(q,vec2(m.x*a,m.y),vec2(.22,.22))*.18;',
    '  l=clamp(l*' + FOOT_AMT.toFixed(2) + ',0.,1.)*smoothstep(0.,rise,1.-uv.y+.02);',
    '  vec2 cell=floor(gl_FragCoord.xy/1.5);float n=hash(cell+seed);',
    '  float x=l*(.82-' + FOOT_MIN.toFixed(2) + ');',
    '  float v=mix(.82-x,x*.6,flip);',   // dark: van blauw naar lichter; light: van creme naar iets blauwer (zwakker)
    '  v=clamp(v+(n-.5)*' + GRAIN.toFixed(2) + ',0.,1.);',
    '  float al=smoothstep(.0,.18,l);',
    '  gl_FragColor=vec4(ramp(v,flip)*al,al);}'
  ].join('\n');
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  var prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 p2;void main(){gl_Position=vec4(p2,0.,1.);}'));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { host.remove(); return; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(prog, 'p2'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var U = {}; ['res', 't', 'm', 'seed', 'flip', 'bt', 'rise'].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });

  function size() {
    var r = host.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(r.width)); canvas.height = Math.max(1, Math.round(r.height));
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  size();
  window.addEventListener('resize', size);

  var target = [.2, .2], cur = [.2, .2], visible = false, raf = 0, last = 0, start = performance.now(), seed = 1, lastSeed = 0, beat = 0;
  var flip = root.classList.contains('theme-light') ? 0 : 1;
  /* muispositie alleen onthouden; omrekenen gebeurt in frame(), hooguit 30 keer per seconde */
  var px = null, py = null;
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    window.addEventListener('pointermove', function (e) { px = e.clientX; py = e.clientY; }, { passive: true });
  }
  /* footer vast onderin: zolang de pagina de footer helemaal bedekt, niet tekenen (kerjaFoot.open, event kerja-foot) */
  function shown() { return visible && !(window.kerjaFoot && window.kerjaFoot.open === false); }
  window.addEventListener('kerja-foot', function () { if (shown()) kick(); });
  function frame(now) {
    raf = 0;
    if (!shown()) return;
    if (!reduce) raf = requestAnimationFrame(frame);
    if (!reduce && now - last < 33) return;
    last = now;
    if (px !== null) {
      var hr = host.getBoundingClientRect();
      if (hr.width && hr.height) target = [(px - hr.left) / hr.width, 1 - (py - hr.top) / hr.height];
    }
    cur[0] += (target[0] - cur[0]) * .035; cur[1] += (target[1] - cur[1]) * .035;
    if (now - lastSeed > 83) { seed = Math.random() * 100; lastSeed = now; }
    var bp = !reduce && window.kerjaMusic && window.kerjaMusic.pulse ? window.kerjaMusic.pulse() : 0;
    beat += (bp - beat) * .6;
    var goal = root.classList.contains('theme-light') ? 0 : 1;   // omgekeerd: de footer is licht in dark mode
    flip += (goal - flip) * (reduce ? 1 : .06);
    var rise = host.offsetHeight ? Math.min(1, window.innerHeight * .5 / host.offsetHeight + .15) : .6;
    gl.uniform2f(U.res, canvas.width, canvas.height);
    gl.uniform1f(U.t, reduce ? 0 : (now - start) / 1000);
    gl.uniform2f(U.m, cur[0], cur[1]);
    gl.uniform1f(U.seed, seed);
    gl.uniform1f(U.flip, flip);
    gl.uniform1f(U.bt, beat);
    gl.uniform1f(U.rise, rise);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) { size(); kick(); } }).observe(host);
  new MutationObserver(kick).observe(root, { attributes: true, attributeFilter: ['class'] });
})();

/* Logo in de hero (.hero_logo-wrap met inline SVG, Home): verschijnt als laatste van alle onderdelen, na de
   preloader en de opbouw van de pagina (event kerja-built), per lettergroep (K, ER, J, A, punt): net als de
   woorden bij de opbouw verschijnt elke groep abrupt, zonder fade of beweging, op een willekeurig moment
   binnen DUR ms (kerja.css: is-appear verbergt, is-in toont).
   Zonder script of bij 'reduced motion' staat het logo er gewoon. */
(function () {
  var wrap = document.querySelector('.hero_logo-wrap');
  var svg = wrap && wrap.querySelector('svg');
  if (!svg || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var DUR = 700, AFTER = 250;   // ms waarbinnen de groepen verschijnen, en wachttijd na de opbouw
  var shapes = Array.prototype.slice.call(svg.querySelectorAll('path, polygon, rect'));
  if (!shapes.length) return;
  /* groepen: elke vorm apart, behalve de tweede en derde samen (E en R) */
  var groups = shapes.map(function (el) { return [el]; });
  if (groups.length > 4) groups.splice(1, 2, [shapes[1], shapes[2]]);
  wrap.classList.add('is-appear');   // verbergt de letters (kerja.css)
  var played = false;
  function play() {
    if (played) return;
    played = true;
    groups.forEach(function (g) {
      setTimeout(function () { g.forEach(function (el) { el.classList.add('is-in'); }); }, AFTER + Math.random() * DUR);
    });
  }
  if (window.kerjaBuilt) play();
  else { window.addEventListener('kerja-built', play, { once: true }); setTimeout(play, 15000); }
})();

/* K linksboven op Home (.hero_logo naast .hero_logo-wrap): zolang het logo in het midden van de hero in beeld
   is, staat de K boven het scherm (kerja.css). Is het logo naar boven uit beeld gescrold, dan krijgt html
   k-show en schuift de K van boven in beeld, met dezelfde beweging als bij het scrollen (html.is-scrolling:
   tijdens het scrollen blijft hij boven en komt hij in beeld zodra de pagina stilstaat). Terug naar boven
   scrollen: de K gaat weer weg. Vervolgpagina's: geen .hero_logo-wrap, dus de K staat er altijd. */
(function () {
  var wrap = document.querySelector('.hero_logo-wrap');
  if (!wrap || !window.IntersectionObserver) { document.documentElement.classList.add('k-show'); return; }
  var root = document.documentElement;
  new IntersectionObserver(function (es) {
    var e = es[0];
    root.classList.toggle('k-show', !e.isIntersecting && e.boundingClientRect.bottom < 0);
  }).observe(wrap);
})();

/* What we do (.whatwedo_component, Home): een klein label in het midden (.whatwedo_hub, tekst in Webflow) met vier
   grote labels (.whatwedo_card, kader met h3). De steekwoorden staan per groot label in data-whatwedo-labels (komma's
   ertussen), dus aanpassen in Webflow. Posities en maten staan in Webflow; kader, bolletjes en labels in kerja.css.
   - Zodra de sectie voor SHOW in beeld is springt eerst de hub (HUB_IN ms), daarna springen de grote labels uit de
     dichtstbijzijnde hoek van de hub naar hun plek, met een zachtere veer dan de kleine labels (CARD_IN ms,
     CARD_STAGGER ms na elkaar, het eerste zodra de hub staat). De verbindingslijnen (hoek van de hub naar de dichtstbijzijnde hoek van het kader) groeien mee als een
     elastiek: een boog van BOW x de lengte die rechttrekt, met een kleine naslinger.
   - Daarna zweven hub en grote labels licht (DRIFT px rondom), alleen zolang de sectie in beeld is.
   - Met een muis volgen alle labels de cursor licht, bovenop het zweven: grote labels hooguit PULL_CARD px, de hub
     en de kleine labels hooguit PULL_SMALL px; binnen PULL_R rem van de cursor minder.
   - Mouse-over op een groot label: de kleine labels springen eruit, elk vanaf een ander punt op de rand van het
     kader, met minstens GAP rem tussen de labels en vrij van de grote labels en de hub. Mouse-out: meteen weg, de
     lijnen schieten in BACK ms terug.
   - Zonder muis (telefoon, tablet): tik op een groot label; nog een tik of een tik ernaast verbergt de labels.
     Onder 992px (Webflow: hub boven, grote labels onder elkaar) schuift het getikte label open (kerja.css) en staan
     de kleine labels eronder, als trap; de lijnen van de hub en naar de kleine labels lopen links langs.
   - De lijnen zijn elastiek: beweegt de cursor eroverheen, dan neemt de lijn hem een stukje mee (PLUCK x de snelheid
     van de cursor, hooguit PLUCK_MAX rem of 15% van de lengte) en zwaait hij uit (PLUCK_HZ trillingen per seconde,
     demping PLUCK_DAMP) terug naar zijn plek. Alleen met een muis, niet bij 'reduced motion'.
   - Bolletjes zijn holle ringen; elke lijn stopt DOT_GAP px voor een bolletje (kaders van de grote labels in kerja.css,
     verbindingslijnen hier). Een lijn die vlak bij een hoek van een groot label zou beginnen, begint in die hoek.
   - De kleine labels hebben geen vlak: een plek is pas goed als er geen lijn door het label loopt en de eigen lijn
     door geen ander label loopt, met MARGIN rem speling voor het zweven en volgen.
   - 'reduced motion': alles meteen op zijn plek, zonder veer, zweven en volgen. */
(function () {
  var comp = document.querySelector('.whatwedo_component');
  var hub = comp && comp.querySelector('.whatwedo_hub');
  if (!comp || !hub) return;
  var SHOW = 0.4, HUB_IN = 600, CARD_IN = 1100, CARD_STAGGER = 200, DRIFT = 5;
  var IN = 700, STAGGER = 45, STAGGER_TOUCH = 160, BACK = 160, FLOAT = 0.3, FOLLOW = 0.12;
  var PULL_CARD = 4, PULL_SMALL = 8, PULL_R = 20, GAP = 2.5;
  var OVER = 1.1, BOW = 0.14, DOT_R = 0.21875, DOT_GAP = 1, MARGIN = 1.125;
  var PLUCK = 0.45, PLUCK_MAX = 1.75, PLUCK_HZ = 3, PLUCK_DAMP = 0.12;
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touch = !window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function spring(k) { return k >= 1 ? 1 : 1 - Math.exp(-6.5 * k) * Math.cos(k * Math.PI * 2 * OVER); }
  /* grote labels: zachtere veer, zwaait rustiger uit */
  function springCard(k) { return k >= 1 ? 1 : 1 - Math.exp(-5.5 * k) * Math.cos(k * Math.PI * 2); }
  function bowAt(k) { return k >= 1 ? 0 : Math.exp(-5 * k) * Math.cos(k * Math.PI * 2.2); }
  function rem() { return parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; }
  function clamp01(v) { return Math.min(1, Math.max(0, v)); }
  function grow(e) { return Math.max(0, 1 - (1 - e) * (e > 1 ? 0.35 : 1)); }
  function isSmall() { return window.innerWidth < 992; }
  var FRAME = '<div class="menu_cell-frame"></div><div class="menu_cell-dot is-tl"></div><div class="menu_cell-dot is-tr"></div>' +
    '<div class="menu_cell-dot is-bl"></div><div class="menu_cell-dot is-br"></div>';

  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'whatwedo_lines');
  svg.setAttribute('aria-hidden', 'true');
  comp.insertBefore(svg, comp.firstChild);
  function newPath() { var p = document.createElementNS(NS, 'path'); p.setAttribute('visibility', 'hidden'); svg.appendChild(p); return p; }
  /* boog van (sx,sy) naar (ex,ey); r0 en r1: zoveel px eraf aan het begin en het eind (ruimte voor een bolletje),
     langs de richting van de boog */
  /* elastiek: per lijn uitwijking x (px, loodrecht op de lijn) en snelheid v, op plek t langs de lijn.
     Kruist de cursorbeweging van deze frame (m0 -> m1) de lijn, dan krijgt hij een duw in de bewegingsrichting */
  var DT = 0, M0 = null, M1 = null;
  function pluck(p, sx, sy, ex, ey, len) {
    var k = p.pk || (p.pk = { x: 0, v: 0, t: 0.5 });
    if (p.getAttribute('visibility') !== 'visible') { k.x = 0; k.v = 0; }
    var nx = -(ey - sy) / len, ny = (ex - sx) / len;
    if (M0 && M1 && !touch && !reduce) {
      var rx = M1[0] - M0[0], ry = M1[1] - M0[1], qx = sx - M0[0], qy = sy - M0[1], ux = ex - sx, uy = ey - sy;
      var den = rx * uy - ry * ux;
      if (den) {
        var tm = (qx * uy - qy * ux) / den, tl = (qx * ry - qy * rx) / den;
        if (tm >= 0 && tm <= 1 && tl > 0.04 && tl < 0.96) {
          k.t = tl; k.v += (rx * nx + ry * ny) / Math.max(DT, 0.008) * PLUCK;
        }
      }
    }
    if (k.x || k.v) {
      var w = 2 * Math.PI * PLUCK_HZ, d = Math.min(DT, 1 / 30);
      k.v += (-w * w * k.x - 2 * PLUCK_DAMP * w * k.v) * d; k.x += k.v * d;
      var cap = Math.min(PLUCK_MAX * rem(), 0.15 * len);
      if (Math.abs(k.x) > cap) { k.x = cap * (k.x > 0 ? 1 : -1); k.v *= 0.5; }
      if (Math.abs(k.x) < 0.05 && Math.abs(k.v) < 2) { k.x = 0; k.v = 0; }
    }
    return k;
  }
  function plucking(p) { return p.pk && (p.pk.x || p.pk.v); }
  function curve(p, sx, sy, ex, ey, r0, r1, b, dir) {
    var dx = ex - sx, dy = ey - sy, len = Math.sqrt(dx * dx + dy * dy) || 1;
    if (len <= r0 + r1 + 1) { p.setAttribute('visibility', 'hidden'); return; }
    var k = pluck(p, sx, sy, ex, ey, len);
    p.setAttribute('visibility', 'visible');
    var off = (b || 0) * len * dir;
    var cx = (sx + ex) / 2 - dy / len * off, cy = (sy + ey) / 2 + dx / len * off;
    if (k.x) {
      /* top van de uitwijking op plek t: het stuurpunt schuift langs de lijn en krijgt x / (2t(1-t)) erbij */
      var tt = Math.min(0.75, Math.max(0.25, k.t)), f = k.x / (2 * tt * (1 - tt));
      cx += dx * (tt - 0.5) - dy / len * f; cy += dy * (tt - 0.5) + dx / len * f;
    }
    function cut(x, y, r) { var vx = cx - x, vy = cy - y, d = Math.sqrt(vx * vx + vy * vy) || 1; return [x + vx / d * r, y + vy / d * r]; }
    var a = cut(sx, sy, r0), e = cut(ex, ey, r1);
    p.setAttribute('d', 'M' + a[0].toFixed(1) + ',' + a[1].toFixed(1) + ' Q' + cx.toFixed(1) + ',' + cy.toFixed(1) + ' ' + e[0].toFixed(1) + ',' + e[1].toFixed(1));
  }
  function dotCut(u) { return DOT_R * u + DOT_GAP; }

  /* hub: de tekst uit Webflow in het labelkader */
  var hubText = hub.textContent.replace(/\s+/g, ' ').trim();
  hub.classList.add('whatwedo_label');
  hub.innerHTML = FRAME + '<span class="whatwedo_label-text"></span>';
  hub.querySelector('span').textContent = hubText;

  var cards = Array.prototype.map.call(comp.querySelectorAll('.whatwedo_card'), function (el, i) {
    ['tl', 'tr', 'bl', 'br'].forEach(function (c) { var d = document.createElement('div'); d.className = 'whatwedo_card-dot is-' + c; el.appendChild(d); });
    var words = (el.getAttribute('data-whatwedo-labels') || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    var L = words.map(function (t, j) {
      var lab = document.createElement('div');
      lab.className = 'whatwedo_label';
      lab.setAttribute('aria-hidden', 'true');
      lab.innerHTML = FRAME + '<span class="whatwedo_label-text"></span>';
      lab.querySelector('span').textContent = t;
      comp.appendChild(lab);
      return { el: lab, ln: newPath(), i: j, dir: 1, x: 0, y: 0, s: 0, tx: 0, ty: 0, ax: 0, ay: 0, ex: 0, ey: 0, w: 0, h: 0,
        px: 0, py: 0, rx: 0, ry: 0, rax: 0, r0: 0, ph: Math.random() * 6.283, sp: 0.7 + Math.random() * 0.5 };
    });
    /* voor schermlezers: de steekwoorden als gewone tekst bij het label */
    if (words.length) {
      var sr = document.createElement('span');
      sr.className = 'whatwedo_sr';
      sr.textContent = ': ' + words.join(', ');
      (el.querySelector('h1, h2, h3, h4, h5, h6') || el).appendChild(sr);
    }
    return { el: el, i: i, L: L, conn: newPath(), dir: i % 2 ? 1 : -1, on: false, back: 0, t0: 0, ox: 0, oy: 0, fx: 0, fy: 0,
      k: 0, e: 0, ph: Math.random() * 6.283, sp: 0.6 + Math.random() * 0.5 };
  });
  if (!cards.length) return;
  var hubPh = Math.random() * 6.283, hubSp = 0.7 + Math.random() * 0.5, hubF = [0, 0];

  /* rust-rechthoeken (zonder transform), ten opzichte van comp */
  var R = null;
  function measure() {
    var els = [hub].concat(cards.map(function (c) { return c.el; }));
    var keep = els.map(function (el) { var t = el.style.transform; el.style.transform = 'none'; return t; });
    var cr = comp.getBoundingClientRect();
    function o(el) { var r = el.getBoundingClientRect(); return { x: r.left - cr.left, y: r.top - cr.top, w: r.width, h: r.height }; }
    R = { W: cr.width, H: cr.height, hub: o(hub), cards: cards.map(function (c) { return o(c.el); }) };
    els.forEach(function (el, i) { el.style.transform = keep[i]; });
  }
  function center(r) { return [r.x + r.w / 2, r.y + r.h / 2]; }
  function corners(r) { return [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]]; }
  function dist(a, b) { return Math.sqrt(Math.pow(a[0] - b[0], 2) + Math.pow(a[1] - b[1], 2)); }
  function nearest(pts, p) { return pts.reduce(function (b, q) { return dist(q, p) < dist(b, p) ? q : b; }); }

  /* cursor volgen */
  var mx = null, my = null;
  function pull(x, y, cap) {
    if (mx === null || touch || reduce) return [0, 0];
    var dx = mx - x, dy = my - y, d = Math.sqrt(dx * dx + dy * dy) || 1, k = cap / Math.max(d, PULL_R * rem());
    return [dx * k, dy * k];
  }

  /* intro */
  var started = 0, visible = false;
  function start() {
    if (started) return;
    measure();
    started = performance.now();
    hub.classList.add('is-in');
    cards.forEach(function (c) { c.el.classList.add('is-in'); });
    kick();
  }
  new IntersectionObserver(function (es) {
    visible = es[0].isIntersecting;
    if (es[0].intersectionRatio >= SHOW) start();
    if (visible) kick();
  }, { threshold: [0, SHOW, 0.5] }).observe(comp);

  /* kleine labels: plekken zoeken */
  function hit(a, b, g) { return a.x < b.x + b.w + g && a.x + a.w + g > b.x && a.y < b.y + b.h + g && a.y + a.h + g > b.y; }
  function placeSmall(card) {
    var u = rem();
    card.L.forEach(function (l) { l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; });
    var h = card.L.length ? card.L[0].h : 0, step = h + 0.75 * u;
    card.el.style.marginBottom = (1.25 * u + card.L.length * step) + 'px';
    measure();
    var r = R.cards[card.i];
    card.L.forEach(function (l, j) {
      /* onder elkaar als een trap die naar links terugloopt: elk label 0.9 rem minder ingesprongen dan het label
         erboven. De lijn loopt van de onderrand (0.8 rem links van het label) bijna recht naar de hoek linksboven,
         dus links langs alle labels erboven: geen lijn door een label of door een andere lijn. Ten opzichte van het
         label bewaard, want labels erboven kunnen nog open- of dichtschuiven */
      var x = Math.max(r.x, Math.min(R.W - l.w, r.x + (1.4 + 0.9 * (card.L.length - 1 - j)) * u));
      var y = r.y + r.h + 1.25 * u + j * step;
      l.rx = x - r.x; l.ry = y - (r.y + r.h);
      l.rax = x - r.x - 0.8 * u;
      l.tx = x + l.w / 2; l.ty = y + h / 2; l.ax = r.x + l.rax; l.ay = r.y + r.h;
      l.r0 = 0;
      l.dir = Math.random() < 0.5 ? -1 : 1;
    });
  }
  /* lijnstuk p-q door rechthoek b (met speling g)? */
  function cross(p, q, b, g) {
    var x0 = b.x - g, x1 = b.x + b.w + g, y0 = b.y - g, y1 = b.y + b.h + g, t0 = 0, t1 = 1, dx = q[0] - p[0], dy = q[1] - p[1];
    var P = [-dx, dx, -dy, dy], Q = [p[0] - x0, x1 - p[0], p[1] - y0, y1 - p[1]];
    for (var i = 0; i < 4; i++) {
      if (P[i] === 0) { if (Q[i] < 0) return false; continue; }
      var t = Q[i] / P[i];
      if (P[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
    return true;
  }
  /* anker op de rand van het kader voor een label op plek box; vlak bij een hoek: de hoek zelf (r0: ruimte voor het bolletje) */
  function anchor(r, box, u) {
    var lc = nearest(corners(box), center(r));
    var ax = Math.min(r.x + r.w, Math.max(r.x, lc[0])), ay = Math.min(r.y + r.h, Math.max(r.y, lc[1]));
    if (ax > r.x && ax < r.x + r.w && ay > r.y && ay < r.y + r.h) ay = Math.abs(ay - r.y) < Math.abs(ay - r.y - r.h) ? r.y : r.y + r.h;
    var k = nearest(corners(r), [ax, ay]), r0 = 0;
    if (dist(k, [ax, ay]) < dotCut(u) + 3) { ax = k[0]; ay = k[1]; r0 = dotCut(u); }
    /* het lijnstuk eindigt in de hoek van het label aan de kant van het anker */
    var bc = center(box), end = [bc[0] + (ax < bc[0] ? -1 : 1) * box.w / 2, bc[1] + (ay < bc[1] ? -1 : 1) * box.h / 2];
    return { ax: ax, ay: ay, r0: r0, seg: [[ax, ay], end] };
  }
  /* de lijnen tussen de hub en de grote labels, in rust */
  function hubLines() {
    var u = rem(), hc = center(R.hub), hk = corners(R.hub).map(function (p) {
      return [p[0] + (p[0] < hc[0] ? 1 : -1) * DOT_R * u, p[1] + (p[1] < hc[1] ? 1 : -1) * DOT_R * u];
    });
    return R.cards.map(function (r) { return [nearest(hk, center(r)), nearest(corners(r), hc)]; });
  }
  function place(card) {
    if (isSmall()) { placeSmall(card); return; }
    measure();
    var u = rem(), r = R.cards[card.i], gap = GAP * u, m = MARGIN * u, blocks = [R.hub].concat(R.cards), placed = [], segs = hubLines(), own = [];
    card.L.forEach(function (l) { l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; });
    card.L.forEach(function (l) {
      var best = null, bestS = -1e12;
      for (var k = 0; k < 500; k++) {
        /* een punt op de rand van het kader, dan een plek erbuiten in die richting */
        var t = Math.random() * 2 * (r.w + r.h), ax, ay, nx, ny;
        if (t < r.w) { ax = r.x + t; ay = r.y; nx = 0; ny = -1; }
        else if (t < r.w + r.h) { ax = r.x + r.w; ay = r.y + t - r.w; nx = 1; ny = 0; }
        else if (t < 2 * r.w + r.h) { ax = r.x + (t - r.w - r.h); ay = r.y + r.h; nx = 0; ny = 1; }
        else { ax = r.x; ay = r.y + (t - 2 * r.w - r.h); nx = -1; ny = 0; }
        var d0 = 3 * u + Math.random() * 9 * u, side = (Math.random() - 0.5) * 14 * u;
        var cx = ax + nx * d0 + (nx ? 0 : side), cy = ay + ny * d0 + (ny ? 0 : side * 0.5);
        var box = { x: cx - l.w / 2, y: cy - l.h / 2, w: l.w, h: l.h };
        if (box.x < 0 || box.x + box.w > R.W || box.y < -8 * u || box.y + box.h > R.H + 8 * u) continue;
        var bad = 0, d = 1e9, an = anchor(r, box, u);
        blocks.forEach(function (b) { if (hit(box, b, u * 0.75)) bad += 2; });
        placed.forEach(function (p) { if (hit(box, p, gap)) bad += 2; d = Math.min(d, dist([cx, cy], center(p))); });
        /* geen lijn door dit label, en de eigen lijn door geen ander label, de hub of een ander groot label */
        segs.concat(own).forEach(function (sg) { if (cross(sg[0], sg[1], box, m)) bad++; });
        placed.forEach(function (p) { if (cross(an.seg[0], an.seg[1], p, m)) bad++; });
        blocks.forEach(function (b, bi) { if (bi !== card.i + 1 && cross(an.seg[0], an.seg[1], b, 0)) bad++; });
        var s = -1e6 * bad + Math.min(d, 30 * u) - dist([cx, cy], [ax, ay]) * 0.15;
        if (s > bestS) { bestS = s; best = box; }
      }
      if (!best) best = { x: r.x, y: r.y + r.h + u, w: l.w, h: l.h };
      placed.push(best);
      l.tx = best.x + l.w / 2; l.ty = best.y + l.h / 2;
      /* anker: het punt op de rand dat het dichtst bij de dichtstbijzijnde hoek van het label ligt */
      var a = anchor(r, best, u);
      own.push(a.seg);
      l.ax = a.ax; l.ay = a.ay; l.r0 = a.r0;
      l.dir = Math.random() < 0.5 ? -1 : 1;
    });
  }

  function show(card) {
    if (!started) return;
    cards.forEach(function (o) { if (o !== card && o.on) hide(o); });
    place(card);
    card.on = true; card.back = 0; card.t0 = performance.now();
    card.L.forEach(function (l) { l.el.classList.add('is-on'); l.s = 0; l.x = l.ax; l.y = l.ay; l.el.style.transform = 'scale(0)'; });
    kick();
  }
  function hide(card) {
    if (!card.on) return;
    card.on = false;
    card.L.forEach(function (l) { l.el.classList.remove('is-on'); });
    card.el.style.marginBottom = '';
    if (reduce) { card.L.forEach(function (l) { l.ln.setAttribute('visibility', 'hidden'); }); return; }
    card.back = performance.now(); kick();
  }

  var raf = 0, lastT = 0;
  function frame(now) {
    raf = 0;
    if (!R || !started) return;
    var u = rem(), busy = false, small = isSmall();
    DT = lastT ? (now - lastT) / 1000 : 0; lastT = now;
    M0 = DT ? M1 : null; M1 = mx === null ? null : [mx, my]; if (!M1) M0 = null;
    if (small) { measure(); if (cards.some(function (c) { return c.on || c.back; })) busy = true; }
    var tt = (now - started) / 1000;
    function drift(ph, sp, k) { return reduce ? [0, 0] : [Math.sin(tt * sp + ph) * DRIFT * k, Math.cos(tt * sp * 0.8 + ph * 1.3) * DRIFT * k]; }
    /* hub: veer, zweven, cursor */
    var kh = reduce ? 1 : clamp01((now - started) / HUB_IN), hs = grow(spring(kh));
    var hc0 = center(R.hub), hf0 = drift(hubPh, hubSp, kh), hp = pull(hc0[0], hc0[1], PULL_SMALL);
    hubF[0] += (hp[0] - hubF[0]) * FOLLOW; hubF[1] += (hp[1] - hubF[1]) * FOLLOW;
    var hf = [hf0[0] + hubF[0], hf0[1] + hubF[1]];
    hub.style.transform = 'translate3d(' + hf[0].toFixed(2) + 'px,' + hf[1].toFixed(2) + 'px,0) scale(' + hs.toFixed(4) + ')';
    if (kh < 1 || (visible && !reduce)) busy = true;
    var hc = [hc0[0] + hf[0], hc0[1] + hf[1]];
    var hk = corners({ x: hc[0] - R.hub.w * hs / 2, y: hc[1] - R.hub.h * hs / 2, w: R.hub.w * hs, h: R.hub.h * hs }).map(function (p) {
      return [p[0] + (p[0] < hc[0] ? 1 : -1) * DOT_R * u, p[1] + (p[1] < hc[1] ? 1 : -1) * DOT_R * u];
    });
    cards.forEach(function (c) {
      var r = R.cards[c.i], cc = center(r);
      /* klein scherm: van de hoek linksonder van de hub naar de hoek linksboven van het label, links langs */
      var a = small ? hk[2] : nearest(hk, cc);
      c.k = reduce ? 1 : clamp01((now - started - HUB_IN - c.i * CARD_STAGGER) / CARD_IN); c.e = springCard(c.k);
      if (c.k < 1) busy = true;
      var cp = pull(cc[0], cc[1], PULL_CARD);
      if (!reduce) { c.ox += (cp[0] - c.ox) * FOLLOW; c.oy += (cp[1] - c.oy) * FOLLOW; }
      var f = drift(c.ph, c.sp, c.k); c.fx = f[0] + c.ox; c.fy = f[1] + c.oy;
      var tx = cc[0] + c.fx, ty = cc[1] + c.fy, x = a[0] + (tx - a[0]) * c.e, y = a[1] + (ty - a[1]) * c.e, sc = grow(c.e);
      c.el.style.transform = 'translate3d(' + (x - cc[0]).toFixed(2) + 'px,' + (y - cc[1]).toFixed(2) + 'px,0) scale(' + sc.toFixed(4) + ')';
      var live = { x: x - r.w * sc / 2, y: y - r.h * sc / 2, w: r.w * sc, h: r.h * sc };
      var b = small ? corners(live)[0] : nearest(corners(live), hc);
      if (c.k > 0) curve(c.conn, a[0], a[1], b[0], b[1], dotCut(u) * hs, dotCut(u) * sc, reduce ? 0 : BOW * bowAt(c.k), c.dir);
      /* kleine labels; klein scherm: posities volgen het label als dat nog verschuift */
      if (small && c.on) c.L.forEach(function (l) { l.tx = r.x + l.rx + l.w / 2; l.ty = r.y + r.h + l.ry + l.h / 2; l.ax = r.x + l.rax; l.ay = r.y + r.h; });
      var st = touch ? STAGGER_TOUCH : STAGGER, t = (now - c.t0) / 1000;
      c.L.forEach(function (l) {
        var ax = l.ax + c.fx, ay = l.ay + c.fy;
        if (c.on) {
          var k = reduce ? 1 : clamp01((now - c.t0 - l.i * st) / IN), e = spring(k);
          var lp = pull(l.tx, l.ty, PULL_SMALL);
          l.px += (lp[0] - l.px) * FOLLOW; l.py += (lp[1] - l.py) * FOLLOW;
          var lx = l.tx + l.px, ly = l.ty + l.py;
          if (!reduce) { lx += Math.sin(t * l.sp + l.ph) * FLOAT * u; ly += Math.cos(t * l.sp * 0.8 + l.ph * 1.3) * FLOAT * u; }
          l.x = ax + (lx - ax) * e; l.y = ay + (ly - ay) * e; l.s = grow(e);
          l.el.style.transform = 'translate3d(' + (l.x - l.w / 2) + 'px,' + (l.y - l.h / 2) + 'px,0) scale(' + l.s + ')';
          var hw = (l.w / 2 - DOT_R * u) * l.s, hh = (l.h / 2 - DOT_R * u) * l.s;
          l.ex = l.x + (ax < l.x ? -hw : hw); l.ey = l.y + (ay < l.y ? -hh : hh);
          curve(l.ln, ax, ay, l.ex, l.ey, l.r0, dotCut(u) * l.s, reduce ? 0 : BOW * bowAt(k), l.dir);
          if (!reduce) busy = true;
        } else if (c.back) {
          var kb = Math.min(1, (now - c.back) / BACK), eb = kb * kb;
          if (kb < 1) { curve(l.ln, ax, ay, l.ex + (ax - l.ex) * eb, l.ey + (ay - l.ey) * eb, l.r0, 0, BOW * 0.6 * Math.sin(kb * Math.PI), l.dir); busy = true; }
          else l.ln.setAttribute('visibility', 'hidden');
        }
      });
      if (!c.on && c.back && now - c.back >= BACK) c.back = 0;
    });
    if (cards.some(function (c) { return plucking(c.conn) || c.L.some(function (l) { return plucking(l.ln); }); })) busy = true;
    if (busy && (visible || cards.some(function (c) { return c.k < 1 || c.back; }))) raf = requestAnimationFrame(frame);
    else lastT = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  var sec = comp.closest('section') || comp;
  sec.addEventListener('mousemove', function (e) { var r = comp.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; kick(); });
  sec.addEventListener('mouseleave', function () { mx = my = null; kick(); });
  cards.forEach(function (c) {
    c.el.addEventListener('mouseenter', function () { if (!touch) show(c); });
    c.el.addEventListener('mouseleave', function () { if (!touch) hide(c); });
    c.el.addEventListener('click', function (e) { if (!touch) return; e.stopPropagation(); if (c.on) hide(c); else show(c); });
  });
  document.addEventListener('click', function () { if (touch) cards.forEach(hide); });
  window.addEventListener('resize', function () { cards.forEach(hide); if (started) { measure(); kick(); } });
})();

/* Footer vast onderin (.section_footer): de footer ligt vast onderin het scherm en de pagina schuift eraf,
   zodat de footer onder de pagina vandaan komt (zoals bij Praktijk Trouw).
   - de pagina blijft doorzichtig (de korrel op de achtergrond loopt door); de footer is alleen zichtbaar
     onder het einde van de pagina (clip-path). Onder de main-wrapper komt evenveel ruimte als de footer hoog is.
   - de inhoud van de footer schuift licht mee omhoog terwijl hij vrijkomt (SHIFT x de footerhoogte)
   - ruimte boven de footer: de padding-top van .section_footer in Webflow (per pagina een variant) blijft
     ruimte in de paginakleur, onder de main-wrapper; de footer zelf krijgt bovenin FOOT_PAD rem
   - kleuren omgekeerd (kerja.css): in dark mode een lichte footer met blauwe tekst, in light mode andersom.
     Het cursorbolletje en de menuknop wisselen boven de footer mee (window.kerjaFoot, is-foot-dia).
   - alleen vanaf MIN_W px breed en als de footer in het scherm past (FIT x schermhoogte); anders staat de
     footer gewoon onderaan de pagina, wel met de omgekeerde kleuren
   - 'reduced motion': wel vast onderin, zonder meeschuiven */
(function () {
  var footer = document.querySelector('.section_footer');
  var main = document.querySelector('.main-wrapper');
  if (!footer || !main) return;
  var SHIFT = 0.2, MIN_W = 768, FIT = 1, FOOT_PAD = 6.625;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var inner = footer.querySelector('.padding-global');
  var menu = document.querySelector('.menu_component');
  var on = false, fh = 0, queued = false;
  /* Snelheid: de maten van footer en pagina worden één keer per beeld gemeten (measure, in update) en
     bewaard. at() en shows() worden heel vaak gevraagd (cursor, menu); die rekenen met de bewaarde maten. */
  var FR = null, MB = 0, lastHide = -1, lastShift = '';
  function measure() { FR = footer.getBoundingClientRect(); MB = main.getBoundingClientRect().bottom; }

  /* bovenkant van het zichtbare deel van de footer, in schermpixels */
  function revealTop() {
    if (!FR) measure();
    return on ? Math.max(FR.top, MB) : FR.top;
  }
  window.kerjaFoot = {
    open: true,   // false = de footer ligt helemaal verborgen onder de pagina (de footer-gradient tekent dan niet)
    at: function (x, y) { var t = revealTop(); return y >= t && y <= FR.bottom && x >= FR.left && x <= FR.right; },
    shows: function (el) { return el.getBoundingClientRect().top >= revealTop() - 1; }
  };

  function update() {
    queued = false;
    measure();
    var open = true;
    if (on) {
      var top = window.innerHeight - fh;
      var hide = Math.round(Math.min(fh, Math.max(0, MB - top)) * 10) / 10;
      open = hide < fh;
      /* alleen schrijven als er iets verandert: anders moet de browser bij elke scrollstap opnieuw rekenen */
      if (hide !== lastHide) {
        lastHide = hide;
        footer.style.clipPath = 'inset(' + hide + 'px 0 0 0)';
        footer.style.visibility = open ? '' : 'hidden';
        var sh = reduce ? '' : 'translate3d(0,' + (hide / fh * SHIFT * fh).toFixed(1) + 'px,0)';
        if (inner && sh !== lastShift) { lastShift = sh; inner.style.transform = sh; }
      }
    }
    if (open !== window.kerjaFoot.open) { window.kerjaFoot.open = open; window.dispatchEvent(new Event('kerja-foot')); }
    if (menu) {
      /* de vaste plek van de menuknop (bottom uit de CSS), niet waar hij nu is: tijdens het scrollen schuift hij
         uit beeld en mag hij niet van kleur wisselen */
      var m = menu.getBoundingClientRect();
      var rest = window.innerHeight - (parseFloat(getComputedStyle(menu).bottom) || 0) - menu.offsetHeight / 2;
      var mx = m.left + m.width / 2;
      menu.classList.toggle('is-foot-dia', window.kerjaFoot.at(mx, rest));
    }
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(update); } }
  function setup() {
    lastHide = -1; lastShift = '';
    footer.classList.remove('is-fixed');
    footer.style.clipPath = ''; footer.style.visibility = ''; footer.style.paddingTop = '';
    if (inner) inner.style.transform = '';
    main.style.marginBottom = ''; main.style.paddingBottom = '';
    /* de ruimte uit Webflow naar de pagina verplaatsen */
    var rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    var gap = (parseFloat(getComputedStyle(footer).paddingTop) || 0) - FOOT_PAD * rem;
    footer.style.paddingTop = FOOT_PAD + 'rem';
    if (gap > 0) main.style.paddingBottom = ((parseFloat(getComputedStyle(main).paddingBottom) || 0) + gap) + 'px';
    fh = footer.offsetHeight;
    on = window.innerWidth >= MIN_W && fh <= window.innerHeight * FIT;
    if (on) { footer.classList.add('is-fixed'); main.style.marginBottom = ((parseFloat(getComputedStyle(main).marginBottom) || 0) + fh) + 'px'; }
    update();
  }
  setup();
  window.addEventListener('scroll', queue, { passive: true });
  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(setup, 150); });
  /* de menuknop schuift onderaan omhoog boven de legal-navigatie (--menu-lift op html): opnieuw kijken */
  new MutationObserver(queue).observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
  if (window.ResizeObserver) {
    var lastH = 0;
    new ResizeObserver(function () { var h = main.offsetHeight; if (Math.abs(h - lastH) > 1) { lastH = h; queue(); } }).observe(main);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(setup);
  window.addEventListener('load', setup);
})();

/* Work-cases (.work-cases_item met data-work-case, pagina Work): de foto (.work-cases_image) wordt getoond
   als halftone van ringen in var(--light) (in light mode dus blauw); tussen de ringen is de case
   doorzichtig, zodat de achtergrond van de pagina erdoor te zien is. Het raster wordt uit de foto zelf
   gemaakt en is voor elke case gelijk: WORK_PITCH ringen over de breedte van een case. Lichte delen
   van de foto blijven leeg, en over de buitenste WORK_EDGE lopen de ringen grillig naar de rand uit.
   Gedrag gelijk aan de handen op Connect:
   - groepjes: de bolletjes zijn verdeeld in grillige groepjes van ongeveer GROUP bij GROUP; bij de opbouw
     (Recent work als kaartendek, box.kerjaBuild) verschijnen ze per groepje, schokkerig in IN_STEPS stappen.
   - cursor: bolletjes binnen HIDE_R rem (10px op 1512) van het spoor van de cursor verdwijnen; HIDE_MIN tot
     HIDE_MIN + HIDE_JIT s later springen ze elk op een eigen moment terug (het spoor gaat als lijnstukken naar de
     shader, TRAIL punten). Er is geen kleurenfoto meer.
   - scrollen: schuift de case boven uit beeld, dan verdwijnt groepje voor groepje een deel van de bolletjes: na
     OUT_LEN van de hoogte van de case is OUT_FRAC weg (zacht over OUT_SOFT); terugscrollen laat ze terugkomen.
   Labels: bij mouse-over wordt de cursor het label met de projectnaam; de werkzaamheden hangen er met
   lijnen aan (zie makeLabels). Daarom staan titel en werkzaamheden onder de cases alleen op apparaten zonder
   muis (kerja.css). data-work-focus="x y" (0-1) bepaalt welk deel van de foto in beeld blijft bij het
   bijsnijden (standaard het midden).
   Groeien (alleen met een muis, vanaf 768px): de case onder de cursor wordt 3.125rem breder, de andere
   cases op dezelfde rij elk de helft smaller (is-active en is-shrink, CSS in kerja.css). Rijen van drie. De hoogte blijft gelijk. De foto schaalt niet
   mee: de uitsnede wordt breder. Het raster hangt aan het midden van de case en de rondjes houden hun
   maat (gerekend op de breedte in rust, WORK_RATIO).
   Telefoon en tablet (geen muis): geen cursorspoor. Reduced motion: geen cursorspoor en geen scrolleffect.
   Lukt WebGL of het laden van de foto niet, dan blijft gewoon de foto staan. */
(function () {
  var items = document.querySelectorAll('.work-cases_item[data-work-case]');
  if (!items.length) return;
  var WORK_PITCH = 72;
  var WORK_EDGE = 0.06;   // deel van het vlak (per kant) waarover de ringen naar de rand uitlopen
  var WORK_RATIO = 463 / 470;   // breedte/hoogte van een case in rust (gelijk aan aspect-ratio in Webflow)
  var WORK_SEEDS = [3.1, 7.7, 12.4];   // eigen korrel van de rand per case (op volgorde)
  var BUILD_END = 1.2;   // opbouw (bld) vanaf hier klaar; zie Recent work als kaartendek
  /* gelijk aan de handen op Connect */
  var GROUP = 5, IN_STEPS = 7;                 // groepjes, opbouw in stappen
  var HIDE_R = 0.625, HIDE_MIN = .25, HIDE_JIT = .45, TRAIL = 32;   // cursor: rem, s, s, punten
  var OUT_LEN = .5, OUT_FRAC = .55, OUT_SOFT = .08, SCROLL_EASE = .22;
  var hover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  var FS = [
    'precision highp float;',
    'uniform sampler2D tc;uniform vec3 paper;uniform vec2 res;',
    'uniform vec2 sc;uniform vec2 off;uniform float cellpx;uniform float seed;varying vec2 v;',
    /* bld: opbouw van 0 tot BUILD_END (daarboven staat alles); so: scroll 0-1; tr: spoor van de cursor (xy in canvas-px
       vanuit het midden, y omhoog; z = leeftijd in s), trn punten; hr: straal in canvas-px */
    'uniform float bld;uniform float so;uniform vec3 tr[' + TRAIL + '];uniform int trn;uniform float hr;',
    'float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}',
    'float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
    'float fbm(vec2 q){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(q);q=q*2.03+17.;a*=.5;}return s;}',
    'vec3 img(vec2 u){return texture2D(tc,off+clamp(u,0.,1.)*sc).rgb;}',
    'void main(){vec2 uv=v;',
    '  vec2 px=(uv-.5)*res;float cell=max(cellpx,1.);float ca=.7071;mat2 R=mat2(ca,-ca,ca,ca);mat2 Ri=mat2(ca,ca,-ca,ca);',
    '  vec2 ci=floor(R*px/cell)+.5;vec2 cpx=Ri*ci*cell;float aa=1.2/cell;',
    '  vec2 f=R*(px-cpx)/cell;vec2 cc=cpx/res+.5;vec3 sc0=img(cc);',
    /* lichte delen van de foto blijven leeg (meer ruimte tussen het onderwerp) */
    '  float lum=dot(sc0,vec3(.299,.587,.114));float dk=clamp((1.-lum-.32)*1.6,0.,1.);',
    /* rand: over de buitenste WORK_EDGE worden de ringen kleiner en vallen punten weg, grillig en korrelig */
    '  vec2 cq=vec2(cc.x*res.x/res.y,cc.y);',
    '  float ed=min(min(cc.x,1.-cc.x),min(cc.y,1.-cc.y));float en=ed+(fbm(cq*5.+seed*3.1)-.5)*.1;',
    '  float fall=smoothstep(0.,' + WORK_EDGE.toFixed(3) + ',en);dk*=mix(.3,1.,fall);float keep=step(h(ci+seed*1.3),fall*1.25);',
    /* groepje: blokken van GROUP x GROUP in het raster, met grillige randen door ruis */
    '  vec2 g=floor((ci+(vec2(fbm(ci*.13+3.+seed),fbm(ci*.13+7.+seed))-.5)*' + (GROUP * 1.6).toFixed(2) + ')/' + GROUP.toFixed(1) + ');',
    '  float bs=1.;',
    '  if(bld<' + BUILD_END.toFixed(2) + '){bs=step(floor(h(g+31.+seed)*' + IN_STEPS.toFixed(1) + '),floor(bld/' + BUILD_END.toFixed(2) + '*' + IN_STEPS.toFixed(1) + ')-.5);}',
    '  bs*=1.-clamp((so*' + OUT_FRAC.toFixed(3) + '-(.02+h(g*1.3+5.+seed)*.98))/' + OUT_SOFT.toFixed(3) + ',0.,1.);',
    /* cursorspoor: weg als het spoor dichterbij kwam dan hr en dat korter geleden is dan de eigen terugkeertijd */
    '  float dl=' + HIDE_MIN.toFixed(3) + '+h(ci+seed*3.7)*' + HIDE_JIT.toFixed(3) + ';',
    '  for(int i=0;i<' + (TRAIL - 1) + ';i++){if(i>=trn-1)break;vec3 a=tr[i];vec3 b=tr[i+1];vec2 ab=b.xy-a.xy;',
    '    float t=clamp(dot(cpx-a.xy,ab)/max(dot(ab,ab),.0001),0.,1.);',
    '    if(length(cpx-a.xy-ab*t)<hr&&mix(a.z,b.z,t)<dl){bs=0.;break;}}',
    '  float rad=(.14+.34*dk)*bs;float wid=(.06+.14*dk)*bs;float dd=length(f);',
    '  float ring=smoothstep(rad-wid*.5-aa,rad-wid*.5,dd)*(1.-smoothstep(rad+wid*.5,rad+wid*.5+aa,dd));',
    '  float fill=(1.-smoothstep(rad-aa,rad,dd))*smoothstep(.82,1.,dk);',
    '  float cov=max(ring,fill)*step(.03,dk)*keep*step(.001,bs);',
    /* alles tussen de ringen is doorzichtig: daar is de achtergrond van de pagina te zien.
       Premultiplied (kleur maal dekking): Safari op iPhone gaat niet goed om met premultipliedAlpha:false */
    '  gl_FragColor=vec4(paper*cov,cov);}'
  ].join('\n');
  function rgb(str, fb) {
    var m = (str || '').match(/[\d.]+/g);
    if (m && m.length >= 3 && str.indexOf('rgb') > -1) return [m[0] / 255, m[1] / 255, m[2] / 255];
    var hx = (str || '').trim().replace('#', '');
    if (/^[0-9a-f]{6}$/i.test(hx)) return [parseInt(hx.slice(0, 2), 16) / 255, parseInt(hx.slice(2, 4), 16) / 255, parseInt(hx.slice(4, 6), 16) / 255];
    return fb;
  }

  /* Labels (alleen met een muis): bij mouse-over wordt de cursor het label met de projectnaam. Het label
     staat met zijn midden precies op de muis en beweegt zonder naloop mee, net als een gewone cursor; het
     cursorbolletje is dan weg (html.is-case-cursor). De werkzaamheden springen eruit met een snelle
     ease-in-out (LBL_IN ms, kort na elkaar: LBL_STAGGER) en hangen er met een lijn van 1px aan: van de
     dichtstbijzijnde hoek van de projectnaam naar de dichtstbijzijnde hoek van het label (steeds de
     buitenkant van de hoekbolletjes). De lijnen bewegen mee met de cursor.
     - Werkzaamheden: elke mouse-over op andere plekken in de case, met minstens LBL_GAP rem ruimte tussen
       de labels en LBL_EDGE rem tot de rand; daarna zweven ze licht (LBL_FLOAT rem uitslag).
     Mouse-out: de labels zijn meteen weg (geen fade) en het cursorbolletje is terug; de lijnen schieten in
     LBL_BACK ms terug naar de muis. Tekst komt uit de case zelf (Section Title en .work-cases_services), dus aanpassen in
     Webflow. Opmaak: .work-cases_label in kerja.css, kaders met de classes van de menuknop. */
  var LBL_PAD = 2.5, LBL_GAP = 1.25, LBL_EDGE = 1, LBL_FLOAT = 0.3;
  var LBL_IN = 420, LBL_STAGGER = 45, LBL_BACK = 160;
  var CUR_R = 0.3125;   // rem, straal van het cursorbolletje (gelijk aan de cursor)
  var DOT_R = 0.21875;  // rem, de lijn stopt aan de buitenkant van het hoekbolletje
  var NS = 'http://www.w3.org/2000/svg';
  function remPx() { return parseFloat(getComputedStyle(root).fontSize) || 16; }
  function txt(el) { return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
  function makeLabels(item, box) {
    var layer = document.createElement('div');
    layer.className = 'work-cases_labels';
    layer.setAttribute('aria-hidden', 'true');
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'work-cases_lines');
    layer.appendChild(svg);
    box.appendChild(layer);
    var defs = [{ t: txt(item.querySelector('.section-title_component h1, .section-title_component h2, .section-title_component h3, .section-title_component .heading-style-h6')), name: true }];
    Array.prototype.forEach.call(item.querySelectorAll('.work-cases_services li'), function (li) { defs.push({ t: txt(li) }); });
    var L = defs.filter(function (d) { return d.t; }).map(function (d, i) {
      var el = document.createElement('div');
      el.className = 'work-cases_label' + (d.name ? ' is-name' : '');
      el.innerHTML = '<div class="menu_cell-frame"></div><div class="menu_cell-dot is-tl"></div><div class="menu_cell-dot is-tr"></div>' +
        '<div class="menu_cell-dot is-bl"></div><div class="menu_cell-dot is-br"></div><span class="work-cases_label-text"></span>';
      el.querySelector('span').textContent = d.t;
      layer.appendChild(el);
      var ln = document.createElementNS(NS, 'line');
      svg.appendChild(ln);
      return { el: el, ln: ln, name: !!d.name, i: i, x: 0, y: 0, sx: 0, sy: 0, s: 0, fx: 0, fy: 0, w: 0, h: 0, ph: Math.random() * 6.283, sp: .7 + Math.random() * .5, ex: 0, ey: 0 };
    });
    var on = false, back = 0, raf = 0, t0 = 0, last = 0, cx = 0, cy = 0, W = 1, H = 1, rem = 16;

    function measure() { var r = box.getBoundingClientRect(); W = r.width; H = r.height; rem = remPx(); }
    /* plekken: projectnaam vast; werkzaamheden willekeurig, best-of-N zodat ze goed verspreid liggen */
    function place() {
      var pad = LBL_PAD * rem, gap = LBL_GAP * rem, edge = LBL_EDGE * rem, rects = [];
      L.forEach(function (l) { l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; });
      L.forEach(function (l) {
        if (l.name) return; // de projectnaam is de cursor
        var best = null, bestD = -1;
        for (var k = 0; k < 40; k++) {
          var x = edge + Math.random() * Math.max(1, W - l.w - 2 * edge), y = edge + Math.random() * Math.max(1, H - l.h - 2 * edge);
          var ok = true, d = 1e9;
          rects.forEach(function (r) {
            if (x < r[0] + r[2] + gap && x + l.w + gap > r[0] && y < r[1] + r[3] + gap && y + l.h + gap > r[1]) ok = false;
            var dx = (x + l.w / 2) - (r[0] + r[2] / 2), dy = (y + l.h / 2) - (r[1] + r[3] / 2);
            d = Math.min(d, dx * dx + dy * dy);
          });
          if (ok && d > bestD) { bestD = d; best = [x, y]; }
        }
        if (!best) best = [edge + Math.random() * Math.max(1, W - l.w - 2 * edge), edge + Math.random() * Math.max(1, H - l.h - 2 * edge)];
        rects.push([best[0], best[1], l.w, l.h]);
        l.fx = (best[0] + l.w / 2) / W; l.fy = (best[1] + l.h / 2) / H;
      });
    }
    /* lijn van (sx, sy) naar (ex, ey), aan beide kanten tot de buitenkant van het hoekbolletje (r0, r1) */
    function line(l, sx, sy, ex, ey, r0, r1) {
      var dx = ex - sx, dy = ey - sy, len = Math.sqrt(dx * dx + dy * dy) || 1;
      if (len <= r0 + r1) { l.ln.setAttribute('visibility', 'hidden'); return; }
      l.ln.setAttribute('visibility', 'visible');
      l.ln.setAttribute('x1', sx + dx / len * r0); l.ln.setAttribute('y1', sy + dy / len * r0);
      l.ln.setAttribute('x2', ex - dx / len * r1); l.ln.setAttribute('y2', ey - dy / len * r1);
    }
    /* hoek van label l richting punt (px, py) = midden van het hoekbolletje (0.21875rem binnen de rand) */
    function corner(l, px, py) {
      var hw = (l.w / 2 - DOT_R * rem) * l.s, hh = (l.h / 2 - DOT_R * rem) * l.s;
      return [l.x + (px < l.x ? -hw : hw), l.y + (py < l.y ? -hh : hh)];
    }
    var N = L.filter(function (l) { return l.name; })[0];
    /* een werkzaamheid mag nooit onder de projectnaam (de cursor) komen: komt de projectnaam te dichtbij,
       dan schuift het label opzij, met minstens LBL_GAP rem ruimte. Het schuift langs de as waar het het
       minst hoeft te bewegen, naar de kant waar het al stond (l.side), zodat het niet heen en weer springt
       als de cursor eroverheen gaat. Binnen de case blijven; lukt dat niet, dan langs de andere as. */
    function dodge(l, tx, ty) {
      if (!N) return [tx, ty];
      var gap = LBL_GAP * rem, edge = LBL_EDGE * rem;
      var mx = (l.w + N.w) / 2 + gap, my = (l.h + N.h) / 2 + gap;
      var dx = tx - cx, dy = ty - cy;
      if (Math.abs(dx) >= mx || Math.abs(dy) >= my) { l.side = null; return [tx, ty]; }
      if (!l.side) l.side = { x: dx < 0 ? -1 : 1, y: dy < 0 ? -1 : 1, axis: (mx - Math.abs(dx)) < (my - Math.abs(dy)) ? 'x' : 'y' };
      var minX = edge + l.w / 2, maxX = W - edge - l.w / 2, minY = edge + l.h / 2, maxY = H - edge - l.h / 2;
      var ax = Math.min(maxX, Math.max(minX, cx + l.side.x * mx)), ay = Math.min(maxY, Math.max(minY, cy + l.side.y * my));
      var xFree = Math.abs(ax - cx) >= mx - .5, yFree = Math.abs(ay - cy) >= my - .5;
      if (l.side.axis === 'x' ? xFree : !yFree && xFree) return [ax, ty];
      if (yFree) return [tx, ay];
      /* geen ruimte aan die kant: de andere kant op */
      var bx = Math.min(maxX, Math.max(minX, cx - l.side.x * mx));
      if (Math.abs(bx - cx) >= mx - .5) { l.side.x = -l.side.x; return [bx, ty]; }
      var by = Math.min(maxY, Math.max(minY, cy - l.side.y * my));
      l.side.y = -l.side.y; return [tx, by];
    }
    function frame(now) {
      raf = 0;
      var dt = Math.min(.05, (now - last) / 1000); last = now;
      measure();
      var t = (now - t0) / 1000, busy = false;
      var dr = DOT_R * rem;
      L.forEach(function (l) {
        if (on) {
          var k = reduce ? 1 : Math.min(1, Math.max(0, (now - t0 - l.i * LBL_STAGGER) / LBL_IN));
          var e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;   // ease-in-out
          if (l.name) { l.x = cx; l.y = cy; }   // de projectnaam staat altijd precies op de muis
          else {
            var tx = l.fx * W, ty = l.fy * H;
            if (!reduce) { tx += Math.sin(t * l.sp + l.ph) * LBL_FLOAT * rem; ty += Math.cos(t * l.sp * .8 + l.ph * 1.3) * LBL_FLOAT * rem; }
            var d = dodge(l, tx, ty); tx = d[0]; ty = d[1];
            l.x = l.sx + (tx - l.sx) * e; l.y = l.sy + (ty - l.sy) * e;
          }
          l.s = e;
          l.el.style.transform = 'translate3d(' + (l.x - l.w / 2) + 'px,' + (l.y - l.h / 2) + 'px,0) scale(' + Math.max(0, l.s) + ')';
          busy = true;
        }
      });
      L.forEach(function (l) {
        if (l.name) return;
        if (on) {
          /* van de hoek van de projectnaam naar de hoek van dit label, elk de hoek die naar de ander wijst */
          var a = N ? corner(N, l.x, l.y) : [cx, cy], c = corner(l, a[0], a[1]);
          l.ax = a[0]; l.ay = a[1]; l.ex = c[0]; l.ey = c[1];
          line(l, l.ax, l.ay, l.ex, l.ey, N && N.s > .5 ? dr : 0, l.s > .5 ? dr : 0);
        } else if (back) {
          /* terugschieten: de lijn loopt in LBL_BACK ms terug naar de muis */
          var k = Math.min(1, (now - back) / LBL_BACK), e = k * k;
          if (k < 1) { line(l, l.ax + (cx - l.ax) * e, l.ay + (cy - l.ay) * e, l.ex + (cx - l.ex) * e, l.ey + (cy - l.ey) * e, 0, 0); busy = true; }
          else l.ln.setAttribute('visibility', 'hidden');
        }
      });
      if (!on && back && now - back >= LBL_BACK) back = 0;
      if (busy) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    function point(e) { var r = box.getBoundingClientRect(); cx = e.clientX - r.left; cy = e.clientY - r.top; }
    return {
      show: function (e) {
        point(e); measure();
        on = true; back = 0; t0 = performance.now();
        root.classList.add('is-case-cursor');
        L.forEach(function (l) { l.el.classList.add('is-on'); l.x = l.sx = cx; l.y = l.sy = cy; l.s = 0; l.side = null; });
        place();
        kick();
      },
      move: function (e) { point(e); kick(); },
      hide: function (e) {
        if (e) point(e);
        on = false;
        root.classList.remove('is-case-cursor');
        L.forEach(function (l) { l.el.classList.remove('is-on'); });
        if (reduce) { L.forEach(function (l) { l.ln.setAttribute('visibility', 'hidden'); }); return; }
        back = performance.now(); kick();
      }
    };
  }

  /* Aankomst met olievlek: de cases pas opzetten als de vlek is opgegroeid (event kerja-oil-done uit de
     hero-gradient). Het opzetten van drie WebGL-beelden kost de browser even rekenwerk en zou de vlek
     laten haperen. De cases zijn tijdens de groei toch verborgen; de foto blijft tot dan onzichtbaar.
     Vangnet: na 12 s hoe dan ook (eerste bezoek met preloader kan lang duren). */
  if (window.kerjaOilIn) {
    Array.prototype.forEach.call(items, function (item) {
      var im = item.querySelector('.work-cases_image');
      if (im) im.style.opacity = '0';
    });
    var started = false;
    var start = function () { if (started) return; started = true; setup(); };
    window.addEventListener('kerja-oil-done', start, { once: true });
    setTimeout(start, 12000);
  } else setup();

  /* groeien per rij: de andere cases op dezelfde rij (zelfde hoogte op de pagina) worden smaller (is-shrink) */
  function row(item, on) {
    var top = item.offsetTop;
    Array.prototype.forEach.call(items, function (o) {
      o.classList.toggle('is-shrink', on && o !== item && Math.abs(o.offsetTop - top) < 2);
    });
  }
  function setup() {
  Array.prototype.forEach.call(items, function (item, idx) {
    var box = item.querySelector('.work-cases_visual');
    var img = item.querySelector('.work-cases_image');
    if (!box || !img) return;
    var seed = WORK_SEEDS[idx % WORK_SEEDS.length];
    var focus = (item.getAttribute('data-work-focus') || '.5 .5').split(/\s+/).map(parseFloat);
    if (!(focus[0] >= 0)) focus[0] = .5;
    if (!(focus[1] >= 0)) focus[1] = .5;
    var cv = document.createElement('canvas');
    cv.className = 'work-cases_canvas';
    cv.setAttribute('aria-hidden', 'true');
    var gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: true });
    if (!gl) { img.style.opacity = ''; return; }
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var al = gl.getAttribLocation(pr, 'a');
    gl.enableVertexAttribArray(al);
    gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
    var U = {};
    ['tc', 'paper', 'res', 'sc', 'off', 'cellpx', 'seed', 'bld', 'so', 'tr', 'trn', 'hr'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
    gl.uniform1i(U.tc, 0);
    gl.uniform1f(U.seed, seed);
    gl.uniform1f(U.bld, 9);
    /* opbouw van buitenaf aan te sturen (Recent work als kaartendek): p van 0 (leeg) tot 1 (alles staat) */
    box.kerjaBuild = function (p) { gl.uniform1f(U.bld, p >= 1 ? 9 : p * BUILD_END); draw(); };

    var iw = 1, ih = 1, ready = false, raf = 0;
    var trail = [], TR = new Float32Array(TRAIL * 3), so = 0, soGoal = 0;   // cursorspoor (CSS-px, ms), scroll
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    function size() {
      var r = box.getBoundingClientRect();
      cv.width = Math.max(1, Math.round(r.width * dpr));
      cv.height = Math.max(1, Math.round(r.height * dpr));
      gl.viewport(0, 0, cv.width, cv.height);
      /* rust: de foto vult de case (cover) rond data-work-focus. Breder: zelfde schaal en zelfde midden,
         alleen een bredere uitsnede */
      var bw = cv.height * WORK_RATIO, bh = cv.height;
      var s = Math.max(bw / iw, bh / ih, cv.width / iw); // nooit uitrekken: is de case breder dan de foto toelaat, dan vult de foto de breedte
      var sxB = bw / (iw * s), sy = bh / (ih * s);
      var mid = focus[0] * (1 - sxB) + sxB / 2;
      var sx = Math.min(1, cv.width / (iw * s));
      gl.uniform2f(U.sc, sx, sy);
      gl.uniform2f(U.off, Math.min(Math.max(mid - sx / 2, 0), 1 - sx), (1 - focus[1]) * (1 - sy));
      gl.uniform1f(U.cellpx, bw / WORK_PITCH);
    }
    function draw() {
      if (!ready) return;
      var cs = getComputedStyle(box);
      gl.uniform3fv(U.paper, rgb(cs.getPropertyValue('--light'), [.918, .89, .855]));
      gl.uniform2f(U.res, cv.width, cv.height);
      /* cursorspoor naar de shader: canvas-px vanuit het midden, y omhoog, leeftijd in s */
      var now = performance.now(), w2 = cv.width / dpr / 2, h2 = cv.height / dpr / 2, n = Math.min(TRAIL, trail.length);
      for (var i = 0; i < n; i++) {
        var q = trail[trail.length - n + i];
        TR[i * 3] = (q.x - w2) * dpr; TR[i * 3 + 1] = (h2 - q.y) * dpr; TR[i * 3 + 2] = (now - q.t) / 1000;
      }
      gl.uniform3fv(U.tr, TR); gl.uniform1i(U.trn, n); gl.uniform1f(U.hr, HIDE_R * remPx() * dpr);
      gl.uniform1f(U.so, so);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    /* scroll: 0 tot de case boven uit beeld schuift, 1 als hij OUT_LEN van zijn hoogte voorbij de bovenkant is */
    function scrollGoal() {
      if (reduce) return 0;
      var r = box.getBoundingClientRect();
      return Math.min(1, Math.max(0, -r.top / ((r.height || 1) * OUT_LEN)));
    }
    /* loopt zolang er een spoor is of de scroll nog bijloopt */
    function loop(now) {
      raf = 0;
      var maxAge = (HIDE_MIN + HIDE_JIT) * 1000 + 50;
      while (trail.length && now - trail[0].t > maxAge) trail.shift();
      so += (soGoal - so) * SCROLL_EASE; if (Math.abs(soGoal - so) < .001) so = soGoal;
      draw();
      if (trail.length || so !== soGoal) raf = requestAnimationFrame(loop);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(loop); }
    function aim(e) {
      var r = box.getBoundingClientRect();
      trail.push({ x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() });
      if (trail.length > TRAIL) trail.shift();
    }
    window.addEventListener('scroll', function () { var g = scrollGoal(); if (g !== soGoal || so !== g) { soGoal = g; if (ready) kick(); } }, { passive: true });
    /* kleur volgen bij light/dark mode en diapositief (de variabelen hebben een overgang van 0,6 s) */
    var follow = 0;
    function recolor() {
      var until = performance.now() + 700;
      cancelAnimationFrame(follow);
      (function step() { draw(); if (performance.now() < until) follow = requestAnimationFrame(step); })();
    }

    var src = new Image();
    src.crossOrigin = 'anonymous';
    src.onload = function () {
      iw = src.naturalWidth; ih = src.naturalHeight;
      var tx = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); } catch (err) { img.style.opacity = ''; return; }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      ready = true;
      box.appendChild(cv);
      img.style.opacity = '0'; // de foto zelf alleen nog als terugval zonder WebGL
      so = soGoal = scrollGoal();
      size(); draw();
      if (window.ResizeObserver) new ResizeObserver(function () { size(); draw(); }).observe(box);
      else window.addEventListener('resize', function () { size(); draw(); });
      new MutationObserver(recolor).observe(root, { attributes: true, attributeFilter: ['class'] });
      new MutationObserver(recolor).observe(box, { attributes: true, attributeFilter: ['class'] });
    };
    src.onerror = function () { img.style.opacity = ''; };
    function load() { src.src = img.currentSrc || img.src; }
    if (img.complete && (img.currentSrc || img.src)) load(); else img.addEventListener('load', load, { once: true });

    if (hover) {
      var labels = makeLabels(item, box);
      var push = !reduce;
      /* tijdens de binnenkomst als kaartendek (Recent work, is-dealing) nog geen mouse-over; staat de cursor er
         daarna al op, dan begint hij bij de eerste beweging */
      var dealing = function () { return !!item.closest('.is-dealing'); }, inside = false;
      function enter(e) { inside = true; item.classList.add('is-active'); row(item, true); labels.show(e); if (push && ready) { aim(e); kick(); } }
      item.addEventListener('mouseenter', function (e) { if (!dealing()) enter(e); });
      item.addEventListener('mousemove', function (e) { if (dealing()) return; if (!inside) { enter(e); return; } labels.move(e); if (push && ready) { aim(e); kick(); } });
      item.addEventListener('mouseleave', function (e) { if (!inside) return; inside = false; item.classList.remove('is-active'); row(item, false); labels.hide(e); if (push && ready) { aim(e); kick(); } });
    }
  });
  }
})();

/* Hero-onthulling (casepagina's, .case-media met data-case-reveal): bij binnenkomst toont het kader eerst de
   halftone van ringen zoals op Work, gemaakt uit dezelfde foto als de case op Work (data-halftone-src op het
   kader, anders het beeld in het kader). Daarna verdwijnen de ringen grillig van boven naar beneden in
   REVEAL_DUR ms en komt de video (.case-media_video) in volle kleur tevoorschijn, cel voor cel.
   - start als laatste: na het laden van de pagina, na de olievlek (kerja-oil-done) en als de video kan spelen;
     vangnet REVEAL_WAIT ms. De video staat dan stil op het eerste beeld en begint te spelen zodra PLAY_AT
     (40%) van de halftone verdwenen is. De video loopt altijd (loop, met een vangnet op 'ended'). Stilzetten gaat met playbackRate 0, niet met pause(): een video die
     het script zelf weer moet starten, mag de browser weigeren. De video blijft dus 'spelend' en gedempt;
     lukt starten toch niet, dan nog eens bij het volgende scrollen, tikken of klikken.
   - per cel een drempel (richting + grillige wolk + korrel), als textuur naar de shader; dezelfde cellen
     vormen het masker van de video (2D-canvas als mask-image), zodat ring en video precies wisselen.
   - voor de onthulling zijn foto en video verborgen (kerja.css, [data-case-reveal]); daarna .is-revealed.
   - zonder WebGL, als de foto niet laadt of bij 'reduced motion': meteen het eindbeeld. */
(function () {
  var box = document.querySelector('.case-media[data-case-reveal]');
  if (!box) return;
  var REVEAL_DUR = 1200, REVEAL_DELAY = 250, REVEAL_WAIT = 6000, PITCH = 72, EDGE = 0.06, SEED = 5.3, PLAY_AT = 0.4;
  var img = box.querySelector('.case-media_image'), vid = box.querySelector('.case-media_video');
  var root = document.documentElement;
  if (vid) {
    vid.loop = true;
    vid.addEventListener('ended', function () { try { vid.currentTime = 0; vid.play(); } catch (e) {} });
  }
  function done() {
    box.classList.add('is-revealed');
    if (vid && vid.playbackRate === 0) vid.playbackRate = 1;
    if (vid && vid.paused && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) kick();
    if (vid) { vid.style.webkitMaskImage = ''; vid.style.maskImage = ''; }
  }
  if (!img || !vid || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { done(); return; }
  var FS = [
    'precision highp float;',
    'uniform sampler2D tc;uniform sampler2D thr;uniform vec3 paper;uniform vec2 res;uniform vec2 sc;uniform vec2 off;',
    'uniform float cellpx;uniform float seed;uniform float K;uniform float prog;varying vec2 v;',
    'float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}',
    'float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
    'float fbm(vec2 q){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(q);q=q*2.03+17.;a*=.5;}return s;}',
    'vec3 img(vec2 u){return texture2D(tc,off+clamp(u,0.,1.)*sc).rgb;}',
    'void main(){vec2 px=(v-.5)*res;float cell=max(cellpx,1.);float ca=.7071;mat2 R=mat2(ca,-ca,ca,ca);mat2 Ri=mat2(ca,ca,-ca,ca);',
    '  vec2 ci=floor(R*px/cell)+.5;float aa=1.2/cell;vec2 cpx=Ri*ci*cell;vec2 f=R*(px-cpx)/cell;',
    /* zelfde ringen als Work: lichte delen leeg, grillige rand */
    '  vec2 cc=cpx/res+.5;vec3 c0=img(cc);float lum=dot(c0,vec3(.299,.587,.114));float dk=clamp((1.-lum-.32)*1.6,0.,1.);',
    '  vec2 cq=vec2(cc.x*res.x/res.y,cc.y);float ed=min(min(cc.x,1.-cc.x),min(cc.y,1.-cc.y));float en=ed+(fbm(cq*5.+seed*3.1)-.5)*.1;',
    '  float fall=smoothstep(0.,' + EDGE.toFixed(3) + ',en);dk*=mix(.3,1.,fall);float keep=step(h(ci+seed*1.3),fall*1.25);',
    /* onthulling: is de voortgang voorbij de drempel van de cel, dan is de ring weg */
    '  float t=texture2D(thr,(ci+K)/(2.*K+1.)).r;keep*=step(prog,t);',
    '  float rad=.14+.34*dk;float wid=.06+.14*dk;float dd=length(f);',
    '  float ring=smoothstep(rad-wid*.5-aa,rad-wid*.5,dd)*(1.-smoothstep(rad+wid*.5,rad+wid*.5+aa,dd));',
    '  float fill=(1.-smoothstep(rad-aa,rad,dd))*smoothstep(.82,1.,dk);',
    '  float cov=max(ring,fill)*step(.03,dk)*keep;',
    /* premultiplied, zoals op Work */
    '  gl_FragColor=vec4(paper*cov,cov);}'
  ].join('\n');
  function hh(x, y) { var s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
  function vn(x, y) {
    var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    var a = hh(ix, iy), b = hh(ix + 1, iy), c = hh(ix, iy + 1), d = hh(ix + 1, iy + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  function fbm(x, y) { var s = 0, a = .5; for (var i = 0; i < 4; i++) { s += a * vn(x, y); x = x * 2.03 + 17; y = y * 2.03 + 17; a *= .5; } return s; }
  function rgb(str, fb) {
    var m = (str || '').match(/[\d.]+/g);
    if (m && m.length >= 3 && str.indexOf('rgb') > -1) return [m[0] / 255, m[1] / 255, m[2] / 255];
    var hx = (str || '').trim().replace('#', '');
    if (/^[0-9a-f]{6}$/i.test(hx)) return [parseInt(hx.slice(0, 2), 16) / 255, parseInt(hx.slice(2, 4), 16) / 255, parseInt(hx.slice(4, 6), 16) / 255];
    return fb;
  }

  var cv = document.createElement('canvas');
  cv.className = 'case-media_canvas';
  cv.setAttribute('aria-hidden', 'true');
  var gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: true });
  if (!gl) { done(); return; }
  function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }
  var pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { done(); return; }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var al = gl.getAttribLocation(pr, 'a');
  gl.enableVertexAttribArray(al);
  gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
  var U = {};
  ['tc', 'thr', 'paper', 'res', 'sc', 'off', 'cellpx', 'seed', 'K', 'prog'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
  gl.uniform1i(U.tc, 0); gl.uniform1i(U.thr, 1); gl.uniform1f(U.seed, SEED);
  function tex(unit, filter) {
    var t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  var thrTex = tex(1, gl.NEAREST);
  var mk = document.createElement('canvas'), mx = mk.getContext('2d');
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  var W = 1, H = 1, cellCss = 8, cells = [], ptr = 0, iw = 1, ih = 1, ready = false, prog = 0, running = false;

  /* raster, drempels en masker opnieuw opbouwen (bij het opzetten en als het kader van maat verandert) */
  function layout() {
    var r = vid.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); gl.viewport(0, 0, cv.width, cv.height);
    var s = Math.max(cv.width / iw, cv.height / ih), sx = cv.width / (iw * s), sy = cv.height / (ih * s);
    gl.uniform2f(U.sc, sx, sy); gl.uniform2f(U.off, (1 - sx) / 2, (1 - sy) / 2);
    var cellpx = cv.width / PITCH; cellCss = cellpx / dpr; gl.uniform1f(U.cellpx, cellpx);
    /* drempel per cel (0..1): van boven naar beneden + grillige wolk (fbm) + korrel per cel */
    var K = Math.ceil(Math.sqrt(cv.width * cv.width + cv.height * cv.height) / 2 / cellpx) + 2;
    var N = 2 * K + 1, data = new Uint8Array(N * N * 4), ca = Math.SQRT1_2;
    cells = [];
    for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) {
      var gx = i - K + .5, gy = j - K + .5;
      var px = (gx * ca - gy * ca) * cellpx, py = (gx * ca + gy * ca) * cellpx;   // midden van de cel, y omhoog
      var xn = px / cv.width + .5, yn = py / cv.height + .5;
      var t = (1 - yn) * .7 + (fbm(xn * 3 * W / H + SEED, yn * 3 + SEED) - .5) * .45 + (hh(gx + SEED, gy) - .5) * .16 + .14;
      t = Math.round(Math.min(.995, Math.max(.005, t)) * 255);
      var o = (j * N + i) * 4; data[o] = data[o + 1] = data[o + 2] = t; data[o + 3] = 255;
      if (xn > -.05 && xn < 1.05 && yn > -.05 && yn < 1.05) cells.push({ t: t / 255, x: px / dpr, y: py / dpr });
    }
    cells.sort(function (a, b) { return a.t - b.t; });
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, thrTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);   // de drempels niet spiegelen (geldt ook voor ruwe data)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.uniform1f(U.K, K);
    mk.width = Math.round(W); mk.height = Math.round(H); ptr = 0; mx.clearRect(0, 0, mk.width, mk.height);
    paintMask(true); draw();
  }
  /* masker: elke onthulde cel als ruit (het raster staat 45 graden gedraaid), net iets groter tegen naden */
  function paintMask(force) {
    var r = cellCss * .5 * 1.04 * 2 * Math.SQRT1_2, any = false;
    mx.fillStyle = '#000';
    while (ptr < cells.length && cells[ptr].t <= prog) {
      var c = cells[ptr++], x = W / 2 + c.x, y = H / 2 - c.y;
      mx.beginPath(); mx.moveTo(x, y - r); mx.lineTo(x + r, y); mx.lineTo(x, y + r); mx.lineTo(x - r, y); mx.closePath(); mx.fill();
      any = true;
    }
    if (any || force) {
      var u = 'url(' + mk.toDataURL() + ')';
      vid.style.webkitMaskImage = u; vid.style.maskImage = u;
      vid.style.webkitMaskSize = vid.style.maskSize = '100% 100%';
      vid.style.webkitMaskRepeat = vid.style.maskRepeat = 'no-repeat';
    }
  }
  function draw() {
    if (!ready) return;
    gl.uniform3fv(U.paper, rgb(getComputedStyle(box).getPropertyValue('--light'), [.918, .89, .855]));
    gl.uniform2f(U.res, cv.width, cv.height); gl.uniform1f(U.prog, prog);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  var t0 = 0, playing = false;
  function kick() {
    vid.muted = true; vid.defaultMuted = true; vid.playsInline = true; vid.loop = true;
    try {
      var p = vid.play();
      if (p && p.catch) p.catch(function (err) {
        if (window.console) console.warn('kerja hero-video:', err && err.name);
        var again = function () { off(); kick(); };
        var off = function () { ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (t) { window.removeEventListener(t, again); }); };
        ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (t) { window.addEventListener(t, again, { passive: true }); });
      });
    } catch (e) {}
  }
  function play() { playing = true; vid.playbackRate = 1; if (vid.paused) kick(); }
  function step(now) {
    var k = Math.min(1, (now - t0) / REVEAL_DUR);
    prog = (k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2) * 1.01;   // ease-in-out
    paintMask(); draw();
    if (!playing && prog >= PLAY_AT) play();   // de video speelt zodra 40% van de halftone weg is
    if (k < 1) requestAnimationFrame(step);
    else { if (cv.parentNode) cv.parentNode.removeChild(cv); done(); }
  }
  function start() {
    if (running) return; running = true;
    if (!ready) { done(); return; }
    try { vid.currentTime = 0; vid.playbackRate = 0; } catch (e) {}   // stil op het eerste beeld tijdens de onthulling
    if (vid.paused) kick();
    t0 = performance.now(); requestAnimationFrame(step);
  }

  var src = new Image();
  src.crossOrigin = 'anonymous';
  src.onload = function () {
    if (box.classList.contains('is-revealed')) return;   // te laat: het eindbeeld staat al
    iw = src.naturalWidth; ih = src.naturalHeight;
    tex(0, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); } catch (err) { done(); return; }
    ready = true;
    box.appendChild(cv);
    layout();
    if (window.ResizeObserver) new ResizeObserver(function () { if (!running) layout(); }).observe(box);
    /* kleur volgen bij light/dark mode */
    new MutationObserver(function () { if (cv.parentNode) setTimeout(draw, 650); draw(); }).observe(root, { attributes: true, attributeFilter: ['class'] });
    need.ht = true; check();
  };
  src.onerror = done;
  src.src = box.getAttribute('data-halftone-src') || img.currentSrc || img.src;

  /* starten als laatste: pagina geladen + olievlek klaar + video kan spelen + halftone staat */
  var need = { load: document.readyState === 'complete', oil: !window.kerjaOilIn, video: vid.readyState >= 3, ht: false }, fired = false;
  function check() { if (!fired && need.load && need.oil && need.video && need.ht) { fired = true; setTimeout(start, REVEAL_DELAY); } }
  window.addEventListener('load', function () { need.load = true; check(); }, { once: true });
  window.addEventListener('kerja-oil-done', function () { need.oil = true; check(); }, { once: true });
  vid.addEventListener('canplay', function () { need.video = true; check(); }, { once: true });
  setTimeout(function () { need.load = need.oil = need.video = true; if (need.ht) check(); else { fired = true; done(); } }, REVEAL_WAIT);
})();

/* Case-video's in de galerij (.case-media_video met data-src, casepagina's): pas laden als het kader in de buurt
   komt (LOAD_MARGIN van het scherm vooruit) en pas afspelen als het kader voor PLAY_SHOW in beeld is (85%);
   daaronder pauzeren. Een kader dat hoger is dan het scherm telt als 'in beeld' als het PLAY_SHOW van het
   scherm vult. Tot de video speelt, staat het stilstaande beeld eronder (poster en .case-media_image).
   'Reduced motion': niets laden (de video's zijn dan verborgen, kerja.css). */
(function () {
  var vids = document.querySelectorAll('.case-media_video[data-src]');
  if (!vids.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var PLAY_SHOW = 0.85, LOAD_MARGIN = '75% 0px';
  function load(v) {
    if (v.getAttribute('src')) return;
    v.muted = true; v.loop = true; v.playsInline = true;
    v.preload = 'auto';
    v.src = v.getAttribute('data-src');
    v.load();
  }
  function play(v) { load(v); var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  if (!('IntersectionObserver' in window)) { Array.prototype.forEach.call(vids, play); return; }
  var near = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { load(e.target); near.unobserve(e.target); } });
  }, { rootMargin: LOAD_MARGIN });
  var steps = []; for (var i = 0; i <= 20; i++) steps.push(i / 20);
  var seen = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var v = e.target, h = e.boundingClientRect.height, vh = e.rootBounds ? e.rootBounds.height : window.innerHeight;
      var shown = e.intersectionRect.height / Math.max(1, Math.min(h, vh));
      if (e.isIntersecting && shown >= PLAY_SHOW - 0.001) play(v); else if (!v.paused) v.pause();
    });
  }, { threshold: steps });
  Array.prototype.forEach.call(vids, function (v) { v.muted = true; near.observe(v); seen.observe(v); });
})();

/* Connect-formulier ([data-cf], pagina Connect 2): een aanvraag in stappen, met rechts een overzicht van de antwoorden.
   - opbouw en opmaak staan in Webflow: per stap een blok [data-cf-step="sleutel"] met data-cf-type
     (text, email, one = één keuze, many = meerdere keuzes, review = controleren en versturen) en
     data-cf-error-text (melding als er niets is ingevuld of gekozen)
   - keuzes: [data-cf-option] (kader met bolletjes, classes van de menuknop); gekozen = aria-pressed="true",
     de bolletjes vullen zich (kerja.css). Knoppen: [data-cf-next], [data-cf-back], verzenden [data-cf-send]
   - het overzicht: rij [data-cf-row="sleutel"] met de waarde in [data-cf-value]; rijen die nog moeten komen
     krijgen is-todo (gedimd, Webflow). [data-cf-name] toont de naam in de vragen en het bedankje.
   - versturen gaat via het gewone Webflow-formulier: naam en e-mail zijn de echte velden ([data-cf-input]),
     de keuzes gaan mee in verborgen velden ([data-cf-hidden], embed in het formulier)
   - wisselen van stap: alles verdwijnt in losse stukken en de volgende stap verschijnt zo, binnen DUR ms
     (zoals de pagina-overgang); de woorden van de vraag in gehusselde groepjes van 3 of 4
   - Enter in een veld = volgende; na het wisselen krijgt alleen een invulveld de focus; 'reduced motion': direct wisselen */
(function () {
  var form = document.querySelector('[data-cf]');
  if (!form) return;
  var steps = Array.prototype.slice.call(form.querySelectorAll('[data-cf-step]'));
  if (!steps.length) return;
  var DUR = 500;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var answers = {};
  var cur = 0, busy = false;
  var all = function (sel, root) { return Array.prototype.slice.call((root || form).querySelectorAll(sel)); };
  steps.forEach(function (s) { answers[s.getAttribute('data-cf-step')] = s.getAttribute('data-cf-type') === 'many' ? [] : ''; });

  /* tekst in losse woorden (pt-word, zelfde als de pagina-overgang); al gesplitst blijft zoals het is */
  function split(node) {
    Array.prototype.slice.call(node.childNodes).forEach(function (child) {
      if (child.nodeType === 3) {
        var frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          var s = document.createElement('span');
          s.className = 'pt-word';
          s.textContent = part;
          frag.appendChild(s);
        });
        node.replaceChild(frag, child);
      } else if (child.nodeType === 1 && !child.classList.contains('pt-word') && !child.classList.contains('word-hover_word')) {
        split(child);
      }
    });
  }
  function setName(name) {
    all('[data-cf-name]', document).forEach(function (el) { el.textContent = name; split(el); });
  }
  /* knoppen zonder echte link: toetsenbord en schermlezer */
  function bind(el, fn) {
    if (el.tagName === 'A') { el.removeAttribute('href'); el.setAttribute('role', 'button'); el.setAttribute('tabindex', '0'); }
    el.addEventListener('click', function (e) { e.preventDefault(); fn(); });
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
  }
  function value(k) { var v = answers[k]; return Array.isArray(v) ? v.join(', ') : v; }
  function error(text) { var e = steps[cur].querySelector('[data-cf-error]'); if (e) e.textContent = text || ''; }

  /* overzicht en verborgen velden bijwerken */
  function sync() {
    all('[data-cf-row]').forEach(function (row) {
      var k = row.getAttribute('data-cf-row');
      var v = value(k);
      var out = row.querySelector('[data-cf-value]');
      if (out) out.textContent = v || '–';
      var i = steps.findIndex(function (s) { return s.getAttribute('data-cf-step') === k; });
      row.classList.toggle('is-todo', !v && i > cur);
    });
    all('[data-cf-hidden]').forEach(function (h) { h.value = value(h.getAttribute('data-cf-hidden')); });
  }

  function valid() {
    var s = steps[cur], k = s.getAttribute('data-cf-step'), t = s.getAttribute('data-cf-type');
    if (t === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(answers[k]);
    if (t === 'many') return answers[k].length > 0;
    if (t === 'review') return true;
    return !!answers[k];
  }

  /* onderdelen van een stap die los verdwijnen en verschijnen */
  function units(step) {
    var out = [], words = [];
    all('.statement_heading', step).forEach(function (h) { if (!h.querySelector('.pt-word, .word-hover_word')) split(h); words = words.concat(all('.pt-word, .word-hover_word', h)); });
    for (var i = words.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = words[i]; words[i] = words[j]; words[j] = t; }
    for (var k = 0; k < words.length;) { var n = Math.random() < 0.5 ? 3 : 4; out.push(words.slice(k, k + n)); k += n; }
    all('.connect-form_sub, .connect-form_field, [data-cf-option], .connect-form_actions > *', step).forEach(function (el) { out.push([el]); });
    return out;
  }
  function scatter(step, hide, done) {
    var list = units(step);
    if (reduce) { list.forEach(function (u) { u.forEach(function (el) { el.classList.toggle('pt-hide', hide); }); }); done(); return; }
    list.forEach(function (u) { setTimeout(function () { u.forEach(function (el) { el.classList.toggle('pt-hide', hide); }); }, Math.random() * DUR); });
    setTimeout(done, DUR + 20);
  }
  function focusStep() {
    var f = steps[cur].querySelector('[data-cf-input]'); // alleen velden; een keuze krijgt geen focus vanzelf
    if (f && window.matchMedia('(hover: hover)').matches) f.focus({ preventScroll: true });
  }
  function go(n) {
    if (busy || n < 0 || n >= steps.length || n === cur) return;
    busy = true;
    error('');
    scatter(steps[cur], true, function () {
      steps[cur].hidden = true;
      cur = n;
      var s = steps[cur];
      units(s).forEach(function (u) { u.forEach(function (el) { el.classList.add('pt-hide'); }); });
      s.hidden = false;
      sync();
      scatter(s, false, function () { busy = false; focusStep(); });
    });
  }
  function next() {
    if (busy) return;
    if (!valid()) { error(steps[cur].getAttribute('data-cf-error-text')); return; }
    if (steps[cur].getAttribute('data-cf-step') === 'name') setName(answers.name);
    go(cur + 1);
  }

  /* velden */
  all('[data-cf-input]').forEach(function (inp) {
    var k = inp.getAttribute('data-cf-input');
    var ph = inp.getAttribute('data-cf-placeholder');
    if (ph) inp.setAttribute('placeholder', ph);
    inp.addEventListener('input', function () { answers[k] = inp.value.trim(); error(''); sync(); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); next(); } });
  });
  /* keuzes en knoppen per stap */
  steps.forEach(function (step) {
    var k = step.getAttribute('data-cf-step'), many = step.getAttribute('data-cf-type') === 'many';
    var opts = all('[data-cf-option]', step);
    opts.forEach(function (o) {
      var v = (o.getAttribute('data-cf-option') || o.getAttribute('aria-label') || o.textContent).trim();
      o.setAttribute('aria-pressed', 'false');
      bind(o, function () {
        if (many) {
          var on = o.getAttribute('aria-pressed') !== 'true';
          o.setAttribute('aria-pressed', on ? 'true' : 'false');
          answers[k] = opts.filter(function (x) { return x.getAttribute('aria-pressed') === 'true'; })
            .map(function (x) { return (x.getAttribute('data-cf-option') || x.getAttribute('aria-label') || x.textContent).trim(); });
        } else {
          opts.forEach(function (x) { x.setAttribute('aria-pressed', x === o ? 'true' : 'false'); });
          answers[k] = v;
        }
        error('');
        sync();
      });
    });
    all('[data-cf-next]', step).forEach(function (b) { bind(b, next); });
    all('[data-cf-back]', step).forEach(function (b) { bind(b, function () { go(cur - 1); }); });
  });
  /* versturen alleen vanaf de laatste stap; Enter elders = volgende stap */
  document.addEventListener('submit', function (e) {
    if (e.target !== form) return;
    if (steps[cur].getAttribute('data-cf-type') !== 'review') { e.preventDefault(); e.stopImmediatePropagation(); next(); return; }
    sync();
  }, true);

  steps.forEach(function (s, i) { s.hidden = i !== 0; });
  sync();
})();

/* Reviews (Home en Expertise, [data-reviews]; verhuisd uit services.js): er staat steeds één review in beeld.
   - klik op de linkerhelft: vorige review; rechterhelft: volgende; na de laatste komt de eerste
   - pijltjestoetsen links/rechts doen hetzelfde (de review is met Tab te bereiken)
   - wisselen: quote en naam verdwijnen in woordgroepen van 3 of 4 (OUT ms), daarna verschijnen
     de nieuwe op dezelfde manier (IN ms), net als bij de pagina-overgang
   - met een muis volgt een vlakje in de stijl van de menuknop ([data-reviews-label]) de cursor,
     LABEL_OFFSET rem rechtsonder; het toont Previous of Next, afhankelijk van de helft.
     role=button zorgt dat het cursorbolletje (site-code) zich vult boven de review
   - de eerste review staat ook in Webflow, zodat de pagina zonder script klopt
   De woorden krijgen de class pt-word, zodat de pagina-overgang ze ook per woordgroep afhandelt. */
(function () {
  var box = document.querySelector('[data-reviews]');
  if (!box) return;
  var quote = box.querySelector('[data-reviews-quote]');
  var author = box.querySelector('[data-reviews-author]');
  var label = box.querySelector('[data-reviews-label]');
  var labelText = label && label.querySelector('.menu_label');
  if (!quote || !author) return;
  var OUT = 600, IN = 600; // ms
  var LABEL_OFFSET = 0.75; // rem rechtsonder de cursor
  var REVIEWS = [
    { q: "Kerja has the ability to understand exactly what feeling we want to convey to our clients. It translates a conceptual idea effortlessly into a result that is spot-on and unique, every single time.", a: "Paul Ensink, CompetenSYS" },
    { q: "Kerja gave Jokidé a fresh, modern look that reflects our core values. Our vision was translated into a warm, inviting identity that appeals to both parents and children.", a: "Stefan ten Veen, Jokidé" },
    { q: "With patience and creativity, Kerja designed a logo that perfectly reflects my vision and the core values of IT Efficiency. I'm really happy with the result and the pleasant collaboration!", a: "Marieke van Gent, IT Efficiency" },
    { q: "With Kerja's guidance, we sharpened and strengthened our identity. Our proposition was translated impressively into a visual identity that perfectly reflects our core values.", a: "Iris Nicolaas, Fundaments" },
    { q: "Kerja is a great partner to work with. Quick to respond, always keeps its promises and delivers quality. On top of that, incredibly creative! What more could you want?", a: "Leonie van Davenhorst, TSN Zorg" },
    { q: "We're happy with our identity, in which Kerja visualised our core values perfectly. Thanks to Kerja's understanding and good collaboration, the design fits seamlessly with who we are.", a: "Cristel Rhemrev, Fortis" },
    { q: "Working with Kerja goes smoothly. It thinks along, goes the extra mile, and combines creativity with TIP Group's corporate guidelines. Its original, high-quality work is received enthusiastically across the whole organisation.", a: "Rick ter Weele, TIP Group" },
    { q: "With positive and creative energy, Kerja turned my wishes into a beautiful, fitting logo. It made for a fun, smooth collaboration and motivated me at the start of my own project.", a: "Isabelle Walter, Mission Solo" }
  ];
  var index = 0, busy = false;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  box.setAttribute('role', 'button');
  box.setAttribute('aria-label', 'Reviews. Click left for the previous review, right for the next. Arrow keys work too.');
  box.removeAttribute('aria-roledescription');

  var css = document.createElement('style');
  css.textContent = '.rv-hide{visibility:hidden}';
  document.head.appendChild(css);

  /* tekst in losse woorden zetten (pt-word) en de spans teruggeven */
  function fill(el, text) {
    el.textContent = '';
    var out = [];
    text.split(/(\s+)/).forEach(function (part) {
      if (!part) return;
      if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(part)); return; }
      var s = document.createElement('span');
      s.className = 'pt-word';
      s.textContent = part;
      el.appendChild(s);
      out.push(s);
    });
    return out;
  }
  /* bestaande woorden ophalen; staat er nog gewone tekst, dan eerst splitsen */
  function current(el) {
    var ws = el.querySelectorAll('.pt-word, .word-hover_word');
    return ws.length ? Array.prototype.slice.call(ws) : fill(el, el.textContent.replace(/\s+/g, ' ').trim());
  }
  function groups(ws) {
    ws = ws.slice();
    for (var i = ws.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = ws[i]; ws[i] = ws[j]; ws[j] = t; }
    var out = [];
    for (var k = 0; k < ws.length;) { var n = Math.random() < 0.5 ? 3 : 4; out.push(ws.slice(k, k + n)); k += n; }
    return out;
  }
  function scatter(ws, hide, dur, done) {
    groups(ws).forEach(function (g) {
      setTimeout(function () { g.forEach(function (w) { w.classList.toggle('rv-hide', hide); }); }, Math.random() * dur);
    });
    setTimeout(done, dur + 20);
  }

  function go(dir) {
    if (busy) return;
    var next = (index + dir + REVIEWS.length) % REVIEWS.length;
    if (reduce) {
      index = next;
      fill(quote, REVIEWS[index].q);
      fill(author, REVIEWS[index].a);
      return;
    }
    busy = true;
    var old = current(quote).concat(current(author));
    scatter(old, true, OUT, function () {
      index = next;
      var fresh = fill(quote, REVIEWS[index].q).concat(fill(author, REVIEWS[index].a));
      fresh.forEach(function (w) { w.classList.add('rv-hide'); });
      scatter(fresh, false, IN, function () { busy = false; });
    });
  }

  function side(x) {
    var r = box.getBoundingClientRect();
    return x < r.left + r.width / 2 ? -1 : 1;
  }

  box.addEventListener('click', function (e) { go(side(e.clientX)); });
  box.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
  });

  /* vlakje dat met de cursor meebeweegt */
  if (label && fine) {
    var rem = function () { return parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; };
    var lx = 0, ly = 0, on = false;
    var place = function () {
      var o = LABEL_OFFSET * rem();
      label.style.transform = 'translate3d(' + (lx + o) + 'px,' + (ly + o) + 'px,0)';
      if (labelText) labelText.textContent = side(lx) < 0 ? 'Previous' : 'Next';
    };
    box.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      lx = e.clientX; ly = e.clientY;
      place();
      if (!on) { on = true; label.style.opacity = '1'; }
    });
    box.addEventListener('pointerleave', function () { on = false; label.style.opacity = '0'; });
    /* bij scrollen: verdwijnen als de cursor niet meer boven de review staat */
    window.addEventListener('scroll', function () {
      if (!on) return;
      var r = box.getBoundingClientRect();
      if (lx < r.left || lx > r.right || ly < r.top || ly > r.bottom) { on = false; label.style.opacity = '0'; }
      else place();
    }, { passive: true });
  }
})();

/* Proces-raster (pagina Process en What we do op Home): vlakken in een raster dat bij hover verschuift.
   - Process ([data-process]): zes vlakken, 3 kolommen x 2 rijen ([data-process-item], op volgorde 01..06)
   - Home, What we do ([data-services][data-services-grid]): vier vlakken, 2 kolommen x 2 rijen ([data-services-item],
     titel .services_title, tekst [data-services-text]); de kaartendek-binnenkomst en hover van de Services en het
     losse elastische Dienstenraster doen daar dan niet mee (zie die scripts). Opmaak: kerja.css.
   Hieronder staat het voor Process beschreven; voor 2 x 2 geldt hetzelfde met twee kolommen (de andere kolom krimpt).
   - mouse-out: zes gelijke vlakken (elk 1/3 breed, 1/2 hoog)
   - hover over een vlak: dat vlak wordt GROW keer zo breed en hoog (Figma: 350 -> 525 op 1050 x 700). De ruimte komt
     van de aangrenzende kolom(men): die krimpen; aangrenzende vlakken in dezelfde rij krijgen de hoogte van het actieve
     vlak, het vlak eronder/erboven de breedte. Een kolom die niet grenst aan het actieve vlak blijft zoals hij is.
     Hover op de middelste kolom: beide buitenkolommen krimpen evenveel en volgen de rijhoogte.
   - de titel van het actieve vlak groeit naar TITLE rem (zelfde maat als de Services op Home), de lijn eronder groeit
     mee tot de breedte van het woord (--prc-w); de tekst ([data-process-text]) verschijnt in willekeurige groepjes van
     3 of 4 woorden, abrupt, binnen DUR ms; in het vorige vlak verdwijnt hij zo
   - alles in DUR ms (ease-out). Alleen op desktop met een muis (MQ); tablet en mobiel: vlakken onder elkaar, tekst zichtbaar.
   - lijnen elastisch zoals het Dienstenraster op Home (zie de PLUCK-waarden hieronder)
   - lijnen en bolletjes zoals op de rest van de site: een SVG (.process_frame) over het geheel tekent op elke hoek en
     elk T-punt een open bolletje en de lijnen ertussen met GAP rem (+1px) ruimte rond elk bolletje. Tijdens het
     verschuiven tekent hij elke frame mee. De CSS-randen van de vlakken vallen dan weg (is-drawn).
   De vlakken staan absoluut in [data-process] (left/top/width/height in %, door dit script gezet). */
(function () {
  var DUR = 800, GROW = 1.5, TITLE = 5.625, TITLE_LH = 5.90625, GAP = 0.21875; // GAP: straal bolletje (rem)
  var MQ = window.matchMedia('(min-width: 992px) and (hover: hover) and (pointer: fine)');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ease = 'cubic-bezier(.22,1,.36,1)', d = reduce ? 0 : DUR;
  var css = document.createElement('style');
  css.textContent = '@media (min-width: 992px) and (hover: hover) and (pointer: fine){' +
    '.prc-grid.is-live{position:relative}' +
    '.prc-grid.is-live .prc-item{position:absolute;transition:left ' + d + 'ms ' + ease + ',top ' + d + 'ms ' + ease + ',width ' + d + 'ms ' + ease + ',height ' + d + 'ms ' + ease + '}' +
    '.prc-item .prc-title{transition:max-width ' + d + 'ms ' + ease + '}' +
    '.prc-item .prc-title>.heading-style-h6{transition:font-size ' + d + 'ms ' + ease + ',line-height ' + d + 'ms ' + ease + '}' +
    '.prc-item.is-active .prc-title{max-width:var(--prc-w,14rem)}' +
    '.prc-item.is-active .prc-title>.heading-style-h6{font-size:var(--prc-fs,' + TITLE + 'rem);line-height:calc(var(--prc-fs,' + TITLE + 'rem) * ' + (TITLE_LH / TITLE) + ')}' +
    '}.prc-hide{visibility:hidden}' +
    '.prc-grid.is-drawn,.prc-grid.is-drawn .prc-item{border-color:transparent!important}' +
    '.process_frame{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible!important;pointer-events:none;z-index:2}' +
    '.process_frame path,.process_frame circle{fill:none;stroke:var(--light);stroke-width:1}';
  document.head.appendChild(css);

  var grids = [];
  var pb = document.querySelector('[data-process]');
  if (pb) grids.push({ box: pb, item: '[data-process-item]', title: '.process_title', text: '[data-process-text]', cols: 3, n: 6 });
  var sb = document.querySelector('[data-services][data-services-grid]');
  if (sb) grids.push({ box: sb, item: '[data-services-item]', title: '.services_title', text: '[data-services-text]', cols: 2, n: 4 });
  grids.forEach(function (g) {
    var items = Array.prototype.slice.call(g.box.querySelectorAll(g.item));
    if (items.length !== g.n) return;
    g.box.classList.add('prc-grid');
    items.forEach(function (it) { it.classList.add('prc-item'); var t = it.querySelector(g.title); if (t) t.classList.add('prc-title'); });
    grid(g.box, items, g.cols, g.text);
  });

  function grid(box, items, C, textSel) {

  /* indeling: kolombreedtes en per kolom de hoogte van de bovenste rij (fracties van het geheel); C kolommen, 2 rijen */
  function layout(a) {
    var w = [], top = [];
    for (var q = 0; q < C; q++) { w.push(1 / C); top.push(0.5); }
    if (a >= 0) {
      var c = a % C, r = Math.floor(a / C), big = GROW / C, hBig = GROW / 2, extra = big - 1 / C;
      var nb = [c - 1, c + 1].filter(function (k) { return k >= 0 && k < C; }); // aangrenzende kolom(men)
      w[c] = big;
      nb.forEach(function (k) { w[k] = 1 / C - extra / nb.length; });
      [c].concat(nb).forEach(function (k) { top[k] = r === 0 ? hBig : 1 - hBig; });
    }
    items.forEach(function (it, i) {
      var c = i % C, r = Math.floor(i / C), left = 0;
      for (var k = 0; k < c; k++) left += w[k];
      it.style.left = (left * 100) + '%';
      it.style.width = (w[c] * 100) + '%';
      it.style.top = r === 0 ? '0%' : (top[c] * 100) + '%';
      it.style.height = ((r === 0 ? top[c] : 1 - top[c]) * 100) + '%';
    });
  }
  function clear() { items.forEach(function (it) { it.style.left = it.style.top = it.style.width = it.style.height = ''; }); }

  /* tekst in losse woorden, getoond in gehusselde groepjes van 3 of 4 */
  items.forEach(function (it) {
    var p = it.querySelector(textSel);
    it._words = []; it._timers = [];
    if (!p) return;
    var frag = document.createDocumentFragment();
    p.textContent.split(/(\s+)/).forEach(function (part) {
      if (!part) return;
      if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
      var s = document.createElement('span'); s.textContent = part; frag.appendChild(s); it._words.push(s);
    });
    p.textContent = ''; p.appendChild(frag);
  });
  function groups(ws) {
    ws = ws.slice();
    for (var i = ws.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = ws[i]; ws[i] = ws[j]; ws[j] = t; }
    var out = [];
    for (var k = 0; k < ws.length;) { var n = Math.random() < 0.5 ? 3 : 4; out.push(ws.slice(k, k + n)); k += n; }
    return out;
  }
  function show(it, on, dur) {
    it._timers.forEach(clearTimeout); it._timers = [];
    if (reduce || !dur) { it._words.forEach(function (w) { w.classList.toggle('prc-hide', !on); }); return; }
    groups(it._words).forEach(function (g) {
      it._timers.push(setTimeout(function () { g.forEach(function (w) { w.classList.toggle('prc-hide', !on); }); }, Math.random() * dur));
    });
  }
  /* breedte van elke titel op de grote maat: daar groeit de lijn naartoe. Past een titel op TITLE rem niet in het
     vergrote vlak (breedte min padding), dan wordt hij voor dat vlak kleiner (--prc-fs), tot hij precies past. */
  var ctx = document.createElement('canvas').getContext('2d');
  function measure() {
    var px = TITLE * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
    items.forEach(function (it) {
      var h = it.querySelector('.prc-title > .heading-style-h6'); if (!h) return;
      var cs = getComputedStyle(h), txt = h.textContent.trim(), ics = getComputedStyle(it);
      ctx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + px + 'px ' + cs.fontFamily;
      var ls = parseFloat(cs.letterSpacing) || 0;
      var w = ctx.measureText(txt).width + ls * px / parseFloat(cs.fontSize) * txt.length;
      var avail = box.clientWidth * GROW / C - (parseFloat(ics.paddingLeft) || 0) - (parseFloat(ics.paddingRight) || 0) - 2;
      var k = w > avail && avail > 0 ? avail / w : 1;
      it.style.setProperty('--prc-fs', (px * k).toFixed(2) + 'px');
      it.style.setProperty('--prc-w', Math.ceil(w * k) + 'px');
    });
  }
  measure();
  window.addEventListener('resize', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

  /* lijnen en bolletjes (zie boven) */
  var NS = 'http://www.w3.org/2000/svg';
  if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
  var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'process_frame'); svg.setAttribute('aria-hidden', 'true');
  var lines = document.createElementNS(NS, 'path'), rings = document.createElementNS(NS, 'path');
  svg.appendChild(lines); svg.appendChild(rings); box.appendChild(svg); box.classList.add('is-drawn');
  /* elastisch, zoals het Dienstenraster op Home: beweegt de cursor over een lijnstuk, dan neemt die het een klein
     stukje mee (PLUCK x de snelheid, hooguit PLUCK_MAX rem of PLUCK_PART van de lengte) en zwaait het uit (PLUCK_HZ per
     seconde, demping PLUCK_DAMP). Alleen met een muis en zonder 'reduced motion'. Elk vlak tekent boven en links, en
     rechts/onder alleen langs de buitenrand, zodat elke lijn één keer bestaat; een lijn wordt opgeknipt bij elk
     bolletje erop, elk stuk zwaait los. */
  var PLUCK = 0.18, PLUCK_MAX = 0.625, PLUCK_PART = 0.06, PLUCK_HZ = 3.5, PLUCK_DAMP = 0.18;
  var elastic = window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce;
  var K = {}, mx = null, my = null, M0 = null, M1 = null, lastT = 0, busy = false;
  function draw(now) {
    var b = box.getBoundingClientRect(), u = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16, g = GAP * u + 1, r = g - 1.5;
    var dt = lastT && now ? Math.min((now - lastT) / 1000, 1 / 30) : 1 / 60; lastT = now || 0;
    M0 = M1; M1 = mx === null ? null : [mx - b.left, my - b.top];
    var R = items.map(function (it) { var q = it.getBoundingClientRect(); return { l: q.left - b.left, t: q.top - b.top, r: q.right - b.left, b: q.bottom - b.top }; });
    var V = [], W = b.width, H = b.height;
    function vert(x, y) { for (var i = 0; i < V.length; i++) if (Math.abs(V[i][0] - x) < 1 && Math.abs(V[i][1] - y) < 1) return; V.push([x, y]); }
    R.forEach(function (q) { vert(q.l, q.t); vert(q.r, q.t); vert(q.l, q.b); vert(q.r, q.b); });
    var d = '', seen = {};
    busy = false;
    function edge(key, x1, y1, x2, y2) { // horizontaal of verticaal, opgeknipt bij elk bolletje erop
      var h = Math.abs(y1 - y2) < 0.5, a = h ? x1 : y1, z = h ? x2 : y2, k = h ? y1 : x1, stops = [a, z];
      V.forEach(function (v) { var on = h ? Math.abs(v[1] - k) < 1 : Math.abs(v[0] - k) < 1, w = h ? v[0] : v[1]; if (on && w > a + 1 && w < z - 1) stops.push(w); });
      stops.sort(function (m, n) { return m - n; });
      var o = Math.round(k) + 0.5;
      for (var i = 0; i < stops.length - 1; i++) {
        var id = key + i; seen[id] = 1;
        var st = K[id] || (K[id] = { x: 0, v: 0, t: 0.5 });
        var sx = h ? stops[i] : o, sy = h ? o : stops[i], ex = h ? stops[i + 1] : o, ey = h ? o : stops[i + 1];
        var dx = ex - sx, dy = ey - sy, len = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / len, ny = dx / len;
        if (len <= 2 * g) continue;
        if (elastic && M0 && M1) { // kruist de cursor dit stuk?
          var rx = M1[0] - M0[0], ry = M1[1] - M0[1], qx = sx - M0[0], qy = sy - M0[1], den = rx * dy - ry * dx;
          if (den) {
            var tm = (qx * dy - qy * dx) / den, tl = (qx * ry - qy * rx) / den;
            if (tm >= 0 && tm <= 1 && tl > 0.04 && tl < 0.96) { st.t = tl; st.v += (rx * nx + ry * ny) / dt * PLUCK; }
          }
        }
        if (st.x || st.v) {
          var wv = 2 * Math.PI * PLUCK_HZ;
          st.v += (-wv * wv * st.x - 2 * PLUCK_DAMP * wv * st.v) * dt; st.x += st.v * dt;
          var cap = Math.min(PLUCK_MAX * u, PLUCK_PART * len);
          if (Math.abs(st.x) > cap) { st.x = cap * (st.x > 0 ? 1 : -1); st.v *= 0.5; }
          if (Math.abs(st.x) < 0.05 && Math.abs(st.v) < 2) { st.x = 0; st.v = 0; } else busy = true;
        }
        if (!st.x) { // recht
          d += h ? 'M' + (sx + g).toFixed(1) + ',' + o + 'H' + (ex - g).toFixed(1) : 'M' + o + ',' + (sy + g).toFixed(1) + 'V' + (ey - g).toFixed(1);
          continue;
        }
        var tt = Math.min(0.75, Math.max(0.25, st.t)), ff = st.x / (2 * tt * (1 - tt));
        var cx = sx + dx * tt + nx * ff, cy = sy + dy * tt + ny * ff;
        var cut = function (x, y) { var vx = cx - x, vy = cy - y, dd = Math.sqrt(vx * vx + vy * vy) || 1; return [x + vx / dd * g, y + vy / dd * g]; };
        var p0 = cut(sx, sy), p1 = cut(ex, ey);
        d += 'M' + p0[0].toFixed(1) + ',' + p0[1].toFixed(1) + 'Q' + cx.toFixed(1) + ',' + cy.toFixed(1) + ' ' + p1[0].toFixed(1) + ',' + p1[1].toFixed(1);
      }
    }
    R.forEach(function (q, i) {
      edge(i + 't', q.l, q.t, q.r, q.t);
      edge(i + 'l', q.l, q.t, q.l, q.b);
      if (Math.abs(q.r - W) < 2) edge(i + 'r', q.r, q.t, q.r, q.b);
      if (Math.abs(q.b - H) < 2) edge(i + 'b', q.l, q.b, q.r, q.b);
    });
    Object.keys(K).forEach(function (id) { if (!seen[id]) delete K[id]; });
    lines.setAttribute('d', d);
    rings.setAttribute('d', V.map(function (v) { var x = Math.round(v[0]) + 0.5, y = Math.round(v[1]) + 0.5; return 'M' + (x - r).toFixed(2) + ',' + y + 'a' + r.toFixed(2) + ',' + r.toFixed(2) + ' 0 1,0 ' + (2 * r).toFixed(2) + ',0a' + r.toFixed(2) + ',' + r.toFixed(2) + ' 0 1,0 ' + (-2 * r).toFixed(2) + ',0'; }).join(''));
  }
  var until = 0, raf = 0;
  function loop(now) { raf = 0; draw(now); if (busy || performance.now() < until) raf = requestAnimationFrame(loop); else lastT = 0; }
  function redraw(ms) { until = Math.max(until, performance.now() + (ms || 0)); if (!raf) raf = requestAnimationFrame(loop); }
  if (elastic) {
    /* per beeld bundelen en alleen als het raster in beeld is (geen layout-meting per muisbeweging) */
    var chk = 0, boxIn = true;
    if (window.IntersectionObserver) new IntersectionObserver(function (es) { boxIn = es[0].isIntersecting; }).observe(box);
    document.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY;
      if (!boxIn) { M1 = null; return; }
      if (chk) return;
      chk = requestAnimationFrame(function () {
        chk = 0;
        var q = box.getBoundingClientRect();
        if (mx > q.left - 20 && mx < q.right + 20 && my > q.top - 20 && my < q.bottom + 20) redraw(0); else M1 = null;
      });
    }, { passive: true });
  }
  window.addEventListener('scroll', function () { M1 = null; }, { passive: true });
  window.addEventListener('resize', function () { redraw(0); });
  if (window.ResizeObserver) new ResizeObserver(function () { redraw(0); }).observe(box);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { redraw(0); });

  var active = null;
  function activate(it) {
    if (it === active) return;
    if (active) { active.classList.remove('is-active'); show(active, false, DUR / 2); }
    active = it;
    if (it) { it.classList.add('is-active'); show(it, true, DUR); }
    layout(it ? items.indexOf(it) : -1);
    redraw(d + 60);
  }
  function setup() {
    active = null;
    items.forEach(function (it) { it.classList.remove('is-active'); show(it, !MQ.matches, 0); });
    if (MQ.matches) { box.classList.add('is-live'); layout(-1); } else { box.classList.remove('is-live'); clear(); }
    redraw(0);
  }
  setup();
  if (MQ.addEventListener) MQ.addEventListener('change', setup); else if (MQ.addListener) MQ.addListener(setup);
  items.forEach(function (it) {
    it.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && MQ.matches) activate(it); });
  });
  box.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && MQ.matches) activate(null); });
  }
})();

/* Recent work als kaartendek (Home, .section_work-cases.is-home): dezelfde binnenkomst als de Services.
   Alleen met een muis vanaf 768px (rij van drie), niet bij 'reduced motion'; eenmalig per paginabezoek.
   - de cases (.work-cases_item) liggen leeg (zonder halftone of foto) op elkaar op de plek van de eerste case,
     de laatste bovenop. Zodra de lijst voor WD_AT (35%) in beeld is, schuiven ze naar rechts naar hun eindplek:
     het voorste (rechtse) eerst, elk WD_DEAL ms, de volgende WD_STAGGER ms later (per frame in het script,
     easing cubic-bezier(.22,1,.36,1)).
   - tijdens het schuiven geen lijnen tussen de cases en geen bolletjes op de naden (kerja.css, is-dealing). De
     rechterlijn van de voorste case laat op elke plek waar straks twee cases elkaar raken een stilstaande lijn met
     twee bolletjes achter (SVG .work-cases_deck op de lijst). Boven- en onderlijn zijn één lijn van de eerste case
     tot de rechterlijn, onderbroken rond elk zichtbaar bolletje met dezelfde ruimte als in rust.
   - de halftone (of foto) verschijnt meteen zodra zijn case er is (de eerste bij de start, de andere zodra hun
     linkerlijn als naad staat), opbouwend vanuit het midden van de eigen case: de bolletjes groeien in WD_REVEAL ms
     van binnen naar buiten op, met wat korrel in de volgorde (shader van work-cases, box.kerjaBuild), al op de eindplek van de case (tegengesteld verschoven zolang de case schuift) en
     afgesneden bij de rechterlijn van de voorste case zolang die zijn rechterrand nog niet heeft bereikt.
   - mouse-over (groeien, labels, uitwijkende bolletjes) pas als alles stilstaat (script work-cases kijkt naar
     is-dealing). Event kerja-work-dealt: de elastische kaders tekenen daarna weer gewoon. */
(function () {
  var list = document.querySelector('.section_work-cases.is-home .work-cases_list');
  if (!list) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 768px)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;
  var items = Array.prototype.filter.call(list.children, function (c) { return c.classList.contains('work-cases_item'); });
  if (items.length < 2 || items.length > 3) return; // één rij
  var WD_DEAL = 1800, WD_STAGGER = 180, WD_AT = 0.35, WD_REVEAL = 1000; // ms: schuiven per case, na elkaar, halftone opbouwen
  var NS = 'http://www.w3.org/2000/svg';
  var vis = items.map(function (it) { return it.querySelector('.work-cases_visual'); });
  if (vis.some(function (v) { return !v; })) return;
  list.classList.add('is-dealing');
  items.forEach(function (it) { it.classList.add('wc-empty'); });
  if (getComputedStyle(list).position === 'static') list.style.position = 'relative';
  var lr = list.getBoundingClientRect(), r0 = vis[0].getBoundingClientRect();
  var gap = 0.21875 * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) + 1; // straal bolletje + 1px
  var dot = (gap - 1) - 0.5;
  var deck = document.createElementNS(NS, 'svg');
  deck.setAttribute('class', 'work-cases_deck'); deck.setAttribute('aria-hidden', 'true');
  deck.style.overflow = 'visible'; // anders snijdt Webflow (svg:not(:root) { overflow: hidden }) de bolletjes op de rand half af
  var top = r0.top - lr.top, bot = r0.bottom - lr.top;
  var seams = vis.slice(1).map(function (v) {
    var x = v.getBoundingClientRect().left - lr.left;
    var g = document.createElementNS(NS, 'g'), ln = document.createElementNS(NS, 'path');
    ln.setAttribute('d', 'M' + (x + 0.5).toFixed(1) + ',' + (top + gap).toFixed(1) + ' V' + (bot - gap).toFixed(1));
    g.appendChild(ln);
    [top, bot].forEach(function (y) {
      var c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', x.toFixed(1)); c.setAttribute('cy', y.toFixed(1)); c.setAttribute('r', dot.toFixed(2));
      g.appendChild(c);
    });
    g.style.visibility = 'hidden'; deck.appendChild(g);
    return { x: x, el: g, on: false };
  });
  var xl = r0.left - lr.left, yt = top + 0.5, yb = bot - 0.5;
  var hl = document.createElementNS(NS, 'path'); deck.appendChild(hl);
  function rails(right) {
    var stops = [xl], d = '';
    seams.forEach(function (s) { if (s.on && s.x < right - 1) stops.push(s.x); });
    stops.push(right);
    for (var k = 0; k < stops.length - 1; k++) {
      var a = stops[k] + gap, b = stops[k + 1] - gap;
      if (b > a) d += 'M' + a.toFixed(1) + ',' + yt.toFixed(1) + ' H' + b.toFixed(1) + ' M' + a.toFixed(1) + ',' + yb.toFixed(1) + ' H' + b.toFixed(1) + ' ';
    }
    hl.setAttribute('d', d);
  }
  rails(r0.right - lr.left);
  list.appendChild(deck);
  /* op elkaar op de plek van de eerste case; de laatste bovenop */
  var last = items.length - 1, offs = [], leadRight = vis[last].getBoundingClientRect().right - lr.left;
  var cellRight = vis.map(function (v) { return v.getBoundingClientRect().right - lr.left; }); // eindplek, rechterrand
  items.forEach(function (it, i) {
    offs[i] = r0.left - vis[i].getBoundingClientRect().left;
    it.style.position = it.style.position || 'relative';
    it.style.zIndex = String(10 + i);
    it.style.transform = 'translateX(' + offs[i] + 'px)';
  });
  function ease(p) { // cubic-bezier(.22,1,.36,1)
    if (p <= 0) return 0; if (p >= 1) return 1;
    var x1 = 0.22, x2 = 0.36, u = p;
    function bz(a, b, t) { return 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t; }
    for (var k = 0; k < 8; k++) {
      var d = 3 * x1 * (1 - u) * (1 - u) + 6 * (x2 - x1) * u * (1 - u) + 3 * (1 - x2) * u * u;
      if (Math.abs(d) < 1e-6) break;
      u -= (bz(x1, x2, u) - p) / d; u = Math.min(1, Math.max(0, u));
    }
    return bz(1, 1, u);
  }
  /* inhoud van een case (halftone-canvas of foto, ook als die pas later komt) */
  function media(it) { return it.querySelectorAll('.work-cases_canvas, .work-cases_image'); }
  var io = new IntersectionObserver(function (es) {
    if (!es.some(function (e) { return e.isIntersecting; })) return;
    io.disconnect();
    items.forEach(function (it) { it.style.willChange = 'transform'; });
    var dealing = true, t0 = performance.now();
    (function trace(now) {
      if (!dealing) return;
      var t = (now || performance.now()) - t0, right = leadRight;
      items.forEach(function (it, i) {
        var rest = offs[i] * (1 - ease((t - (last - i) * WD_STAGGER) / WD_DEAL)); // nog af te leggen (px, negatief)
        it.style.transform = rest ? 'translateX(' + rest.toFixed(2) + 'px)' : '';
        if (i === last) right = leadRight + rest;
      });
      /* halftone al op de eindplek van de case, maar niet voorbij de rechterlijn die nog onderweg is */
      items.forEach(function (it, i) {
        var rest = parseFloat((it.style.transform.match(/-?[\d.]+/) || [0])[0]) || 0, cut = Math.max(0, cellRight[i] - right);
        /* opbouwen vanuit het midden van de eigen case: de bolletjes groeien van binnen naar buiten op (shader) */
        var k = it._r0 === undefined ? 0 : Math.min(1, (t - it._r0) / WD_REVEAL);
        if (vis[i].kerjaBuild && it._k !== k) { it._k = k; vis[i].kerjaBuild(1 - Math.pow(1 - k, 2)); }
        Array.prototype.forEach.call(media(it), function (m) {
          m.style.transform = rest ? 'translateX(' + (-rest).toFixed(2) + 'px)' : '';
          m.style.clipPath = cut > 0.5 ? 'inset(0 ' + cut.toFixed(1) + 'px 0 0)' : '';
        });
      });
      seams.forEach(function (s) { if (!s.on && right >= s.x - 1) { s.on = true; s.el.style.visibility = ''; } });
      items.forEach(function (it, i) { if (it.classList.contains('wc-empty') && (!i || seams[i - 1].on)) { it.classList.remove('wc-empty'); it._r0 = t; } });
      rails(right);
      requestAnimationFrame(trace);
    })();
    setTimeout(function () {
      dealing = false;
      items.forEach(function (it, i) {
        if (vis[i].kerjaBuild) vis[i].kerjaBuild(1);
        it.classList.remove('wc-empty');
        it.style.transform = ''; it.style.zIndex = ''; it.style.willChange = '';
        Array.prototype.forEach.call(media(it), function (m) { m.style.transform = ''; m.style.clipPath = ''; });
      });
      list.classList.remove('is-dealing');
      window.dispatchEvent(new Event('kerja-work-dealt')); // elastische kaders: weer gewone lijnen
      requestAnimationFrame(function () { requestAnimationFrame(function () { deck.remove(); }); });
    }, WD_DEAL + last * WD_STAGGER + 60); // de laatste halftone is dan al open (start uiterlijk na ~0,5 s, WD_REVEAL)
  }, { threshold: WD_AT });
  io.observe(list);
})();

/* Kaders van de Work-cases (Home en Work) elastisch: de lijnen tussen de hoekbolletjes zijn met een muis geen
   CSS-achtergrond (.work-cases_visual::before) maar SVG-lijnen (.work-cases_frame), die net als de lijnen bij
   What we do reageren op de cursor, maar subtieler: beweegt de cursor over een lijn, dan neemt die hem een klein
   stukje mee (PLUCK x de snelheid, hooguit PLUCK_MAX rem of PLUCK_PART van de lengte) en zwaait hij uit
   (PLUCK_HZ per seconde, demping PLUCK_DAMP). Buigt een lijn een case in, dan wijkt de halftone van die case
   mee: de canvas wordt bijgesneden langs de lijn, met CLEAR rem ruimte, zodat er nooit een lijn over de
   bolletjes loopt. Zelfde lijnen als in kerja.css: met een muis vanaf 768px rijen van drie (bovenlijn alleen
   op de eerste rij, rechterlijn op de laatste van een rij), anders vier kanten per case. De lijnen stoppen
   GAP rem + 1px voor de hoek (straal van het bolletje plus 1px), de hoekbolletjes (::after) blijven uit kerja.css. Zonder muis of bij 'reduced motion'
   blijven de CSS-lijnen staan. */
(function () {
  var vis = document.querySelectorAll('.work-cases_item[data-work-case] .work-cases_visual');
  if (!vis.length) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var PLUCK = 0.18, PLUCK_MAX = 0.625, PLUCK_PART = 0.06, PLUCK_HZ = 3.5, PLUCK_DAMP = 0.18, GAP = 0.21875, CLEAR = 0.25;
  var NS = 'http://www.w3.org/2000/svg', rows = window.matchMedia('(min-width: 768px)');
  /* naar binnen, per kant */
  var IN = { top: [0, 1], bottom: [0, -1], left: [1, 0], right: [-1, 0] };
  function rem() { return parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; }
  var frames = Array.prototype.map.call(vis, function (v) {
    var item = v.closest('.work-cases_item'), list = item.parentElement;
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'work-cases_frame'); svg.setAttribute('aria-hidden', 'true');
    var P = {};
    ['top', 'bottom', 'left', 'right'].forEach(function (side) {
      var p = document.createElementNS(NS, 'path'); svg.appendChild(p);
      P[side] = { side: side, el: p, x: 0, v: 0, t: 0.5, on: false };
    });
    v.appendChild(svg); v.classList.add('is-elastic');
    return { v: v, item: item, list: list, P: P, clip: false };
  });
  /* Recent work als kaartendek (Home): tijdens het schuiven alleen links van de eerste en rechts van de laatste case
     een lijn; de rest tekent dat script (.work-cases_deck). Daarna weer gewoon. */
  frames.forEach(function (f) {
    if (!f.list.classList.contains('is-dealing')) return;
    var its = Array.prototype.filter.call(f.list.children, function (c) { return c.classList.contains('work-cases_item'); });
    f.deck = { first: its[0] === f.item, last: its[its.length - 1] === f.item };
  });
  window.addEventListener('kerja-work-dealt', function () { frames.forEach(function (f) { f.deck = null; }); kick(); });
  frames.forEach(function (f, i) { f.next = frames[i + 1] && frames[i + 1].list === f.list ? frames[i + 1] : null; });
  /* welke kanten: zoals de regels in kerja.css */
  function sides(f) {
    var i = Array.prototype.indexOf.call(f.list.children, f.item), last = f.item === f.list.lastElementChild;
    var row = rows.matches;
    return { top: !(row && i >= 3), bottom: true, left: true, right: !row || i % 3 === 2 || last };
  }
  var mx = null, my = null, M0 = null, M1 = null, lastT = 0, raf = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  /* alleen rekenen als er een case in (of vlak bij) beeld is: anders kost elke muisbeweging op de pagina
     een meting van alle cases */
  var inView = 0;
  if (window.IntersectionObserver) {
    var seenWC = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting !== !!e.target._wcIn) { e.target._wcIn = e.isIntersecting; inView += e.isIntersecting ? 1 : -1; } });
      kick();
    }, { rootMargin: '50px' });
    frames.forEach(function (f) { seenWC.observe(f.v); });
  } else inView = 1;
  document.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; if (inView > 0) kick(); else M1 = null; }, { passive: true });
  window.addEventListener('resize', kick);
  /* buiten beeld wordt niet getekend: bij scrollen opnieuw tekenen */
  window.addEventListener('scroll', function () { if (inView > 0) kick(); }, { passive: true });
  /* punten van een kant (schermcoördinaten) van begin naar eind, met de uitwijking op elk punt */
  function samples(k, n) {
    var out = [];
    for (var j = 0; j <= n; j++) {
      var t = j / n, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t;
      out.push({ x: a * k.sx + b * k.cx + c * k.ex, y: a * k.sy + b * k.cy + c * k.ey, dx: k.nx * b * k.f, dy: k.ny * b * k.f });
    }
    return out;
  }
  function frame(now) {
    raf = 0;
    /* na rust geen dt: reken dan met één frame (1/60 s); M0 is de muisplek van de vorige frame (elke
       muisbeweging start een frame, dus die is altijd vers) */
    var dt = lastT ? Math.min((now - lastT) / 1000, 1 / 30) : 1 / 60; lastT = now;
    M0 = M1; M1 = mx === null ? null : [mx, my];
    var u = rem(), g = GAP * u + 1, busy = false; // straal van het bolletje + 1px
    frames.forEach(function (f) {
      var r = f.v.getBoundingClientRect(), w = r.width, h = r.height, on = sides(f);
      if (f.deck) on = { top: false, bottom: false, left: f.deck.first, right: f.deck.last };
      f.r = r; f.off = r.bottom < -50 || r.top > innerHeight + 50;
      if (f.off) return;
      var E = { top: [0, 0.5, w, 0.5], bottom: [0, h - 0.5, w, h - 0.5], left: [0.5, 0, 0.5, h], right: [w - 0.5, 0, w - 0.5, h] };
      Object.keys(f.P).forEach(function (side) {
        var k = f.P[side];
        k.on = on[side];
        if (!k.on) { k.el.setAttribute('d', ''); k.x = k.v = 0; k.f = 0; return; }
        var e = E[side], sx = e[0], sy = e[1], ex = e[2], ey = e[3], dx = ex - sx, dy = ey - sy, len = Math.sqrt(dx * dx + dy * dy) || 1;
        var nx = -dy / len, ny = dx / len;
        /* kruist de cursorbeweging van deze frame de lijn? */
        if (M0 && M1) {
          var ax = M0[0] - r.left, ay = M0[1] - r.top, rx = M1[0] - M0[0], ry = M1[1] - M0[1];
          var qx = sx - ax, qy = sy - ay, den = rx * dy - ry * dx;
          if (den) {
            var tm = (qx * dy - qy * dx) / den, tl = (qx * ry - qy * rx) / den;
            if (tm >= 0 && tm <= 1 && tl > 0.04 && tl < 0.96) { k.t = tl; k.v += (rx * nx + ry * ny) / dt * PLUCK; }
          }
        }
        if (k.x || k.v) {
          var wv = 2 * Math.PI * PLUCK_HZ;
          k.v += (-wv * wv * k.x - 2 * PLUCK_DAMP * wv * k.v) * dt; k.x += k.v * dt;
          var cap = Math.min(PLUCK_MAX * u, PLUCK_PART * len);
          if (Math.abs(k.x) > cap) { k.x = cap * (k.x > 0 ? 1 : -1); k.v *= 0.5; }
          if (Math.abs(k.x) < 0.05 && Math.abs(k.v) < 2) { k.x = 0; k.v = 0; } else busy = true;
        }
        /* lijn van hoek tot hoek als boog met de top op plek t, GAP voor de hoeken ingekort */
        var tt = Math.min(0.75, Math.max(0.25, k.t)), ff = k.x / (2 * tt * (1 - tt));
        var cx = sx + dx * tt + nx * ff, cy = sy + dy * tt + ny * ff;
        /* bewaard in schermcoördinaten, voor het bijsnijden van de halftone */
        k.sx = sx + r.left; k.sy = sy + r.top; k.ex = ex + r.left; k.ey = ey + r.top; k.cx = cx + r.left; k.cy = cy + r.top;
        k.nx = nx; k.ny = ny; k.f = ff;
        function cut(x, y) { var vx = cx - x, vy = cy - y, dd = Math.sqrt(vx * vx + vy * vy) || 1; return [x + vx / dd * g, y + vy / dd * g]; }
        var a = cut(sx, sy), b = cut(ex, ey);
        k.el.setAttribute('d', 'M' + a[0].toFixed(1) + ',' + a[1].toFixed(1) + ' Q' + cx.toFixed(1) + ',' + cy.toFixed(1) + ' ' + b[0].toFixed(1) + ',' + b[1].toFixed(1));
      });
    });
    /* halftone bijsnijden: per case de vier kanten (de rechterkant kan de linkerlijn van de volgende case zijn) */
    frames.forEach(function (f) {
      if (f.off) return;
      var K = { top: f.P.top, bottom: f.P.bottom, left: f.P.left, right: f.P.right.on ? f.P.right : f.next && f.next.P.left.on ? f.next.P.left : null };
      var moved = Object.keys(K).some(function (s) { return K[s] && K[s].on && K[s].f; });
      var cv = f.v.querySelector('.work-cases_canvas');
      if (!cv) return;
      if (!moved) { if (f.clip) { cv.style.clipPath = ''; f.clip = false; } return; }
      var r = f.r, m = CLEAR * u, pts = [];
      function add(side, rev) {
        var k = K[side], iv = IN[side];
        if (!k || !k.on || !k.f) {
          var w = r.width, h = r.height, c = { top: [[0, 0], [w, 0]], right: [[w, 0], [w, h]], bottom: [[w, h], [0, h]], left: [[0, h], [0, 0]] }[side];
          pts.push(c[0], c[1]); return;
        }
        var S = samples(k, 16); if (rev) S.reverse();
        S.forEach(function (q) {
          var d = q.dx * iv[0] + q.dy * iv[1], extra = d > 0 ? Math.min(m, d) : 0;
          pts.push([q.x - r.left + iv[0] * extra, q.y - r.top + iv[1] * extra]);
        });
      }
      add('top', false); add('right', false); add('bottom', true); add('left', true);
      cv.style.clipPath = 'polygon(' + pts.map(function (q) { return q[0].toFixed(1) + 'px ' + q[1].toFixed(1) + 'px'; }).join(',') + ')';
      f.clip = true;
    });
    if (busy) kick(); else lastT = 0;
  }
  /* eerste tekening, en opnieuw als de cases groeien of krimpen (transitie van de breedte) */
  kick();
  if (window.ResizeObserver) { var ro = new ResizeObserver(kick); frames.forEach(function (f) { ro.observe(f.v); }); }
})();

/* Services (Home en Expertise, [data-services]; verhuisd uit services.js):
   - mouse-out: vier gelijke vlakken (Webflow, .services_item flex 1)
   - hover over een vlak: dat vlak groeit naar GROW keer de breedte van de andere (is-active),
     de andere vlakken schuiven opzij en worden smal; de verschuiving duurt DUR ms (ease-out)
   - de tekst in het actieve vlak ([data-services-text]) verschijnt zoals bij een pagina-overgang:
     willekeurige groepjes van 3 of 4 woorden, abrupt, binnen DUR ms; in het vorige vlak verdwijnt hij zo
   - de titel van het actieve vlak groeit in DUR ms naar TITLE rem (regelhoogte TITLE_LH rem); de lijn eronder
     (.dots-line_component in .services_title) groeit mee tot precies de breedte van het woord op die maat
     (--svc-w, gemeten per vlak); in de andere vlakken weer 14rem (Webflow, max-width van .services_title)
   - alleen op desktop met een muis (MQ); tablet en mobiel: vlakken onder elkaar, tekst altijd zichtbaar
   - binnenkomst (vanaf 992px, niet bij 'reduced motion'), eenmalig per paginabezoek: de vlakken liggen leeg (zonder
     titel, lijn en tekst) op elkaar als een kaartendek op de plek van het eerste vlak. Zodra de lijst voor DEAL_AT (35%)
     in beeld is, schuiven ze in DEAL ms naar rechts naar hun eindpositie (per frame in het script; het bovenste, rechtse vlak eerst,
     DEAL_STAGGER ms na elkaar). Tijdens het schuiven geen lijnen tussen de vlakken; de rechterlijn van het voorste vlak
     laat op elke plek waar straks twee vlakken elkaar raken een stilstaande kopie achter (lijn en de twee bolletjes;
     de bolletjes van de vlakken zelf op die naden zijn dan verborgen, zie kerja.css) zodra hij daar aankomt, één
     voor één van links naar rechts (SVG .services_deck op de lijst, weg zodra alles stilstaat). De boven- en onderlijn
     zijn dan één lijn van het eerste vlak tot de rechterlijn, onderbroken rond elk zichtbaar bolletje met dezelfde
     ruimte als in rust. Meteen zodra een vlak er is (het eerste bij de start, de andere zodra hun linkerlijn als naad
     is achtergelaten; het laatste vlak niet voor LAST_TITLE_AT ms) verschijnen daarin de lijn (groeit opnieuw, zoals de dots-lines) en de titel, per groepje van
     2 of 3 letters, samen in TITLE_DUR ms. Elke titel staat daarbij al op de eindplek
     van zijn vlak (tegengesteld verschoven zolang het vlak nog schuift). Pas als alles staat en verschenen is,
     werkt de hover. Terugscrollen doet niets; bij een nieuw bezoek aan de pagina gebeurt het opnieuw.
   is-active, svc-hide en svc-empty worden alleen door dit script gezet; de CSS staat hieronder. */
(function () {
  var list = document.querySelector('[data-services]');
  if (!list) return;
  if (list.hasAttribute('data-services-grid')) return; // Home 2 x 2: dat doet het Proces-raster
  var DUR = 800;   // ms voor verschuiven, titel en tekst (was 600)
  var GROW = 5.25; // breedte van het actieve vlak t.o.v. de andere
  var TITLE = 5.625, TITLE_LH = 5.90625; // titel van het actieve vlak: 90px / 94.5px op 1512 (Figma 100px, op verzoek kleiner)
  var DEAL = 1800, DEAL_STAGGER = 180, DEAL_AT = 0.35; // binnenkomst als kaartendek
  var TITLE_DUR = 800; // titel en lijn per vlak (start: meteen zodra het vlak er is)
  var LAST_TITLE_AT = 410; // titel van het laatste vlak (Brand experience) niet eerder dan dit (ms na de start)
  var MQ = window.matchMedia('(min-width: 992px) and (hover: hover) and (pointer: fine)');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var items = Array.prototype.slice.call(list.querySelectorAll('[data-services-item]'));

  var css = document.createElement('style');
  css.textContent = '@media (min-width: 992px){.services_item{transition:flex-grow ' + (reduce ? 0 : DUR) + 'ms cubic-bezier(.22,1,.36,1)}' +
    '.services_item.is-active{flex-grow:' + GROW + '}' +
    '.services_title{transition:max-width ' + (reduce ? 0 : DUR) + 'ms cubic-bezier(.22,1,.36,1)}' +
    '.services_title>.heading-style-h6{transition:font-size ' + (reduce ? 0 : DUR) + 'ms cubic-bezier(.22,1,.36,1),line-height ' + (reduce ? 0 : DUR) + 'ms cubic-bezier(.22,1,.36,1)}' +
    '.services_item.is-active .services_title{max-width:var(--svc-w,14rem)}' +
    '.services_item.is-active .services_title>.heading-style-h6{font-size:' + TITLE + 'rem;line-height:' + TITLE_LH + 'rem}' +
    '}.svc-hide{visibility:hidden}' +
    '.svc-empty .services_title .dots-line_component,.svc-empty [data-services-text]{visibility:hidden}' +
    '.services_list.is-dealing .services_inner{overflow:visible}'; // titel op de eindplek mag tijdens het schuiven buiten het vlak vallen
  document.head.appendChild(css);

  /* tekst in losse woorden */
  items.forEach(function (it) {
    var p = it.querySelector('[data-services-text]');
    it._words = [];
    it._timers = [];
    if (!p) return;
    var frag = document.createDocumentFragment();
    p.textContent.split(/(\s+)/).forEach(function (part) {
      if (!part) return;
      if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
      var s = document.createElement('span');
      s.textContent = part;
      frag.appendChild(s);
      it._words.push(s);
    });
    p.textContent = '';
    p.appendChild(frag);
  });

  /* woorden gehusseld, in groepjes van 3 of 4 */
  function groups(ws) {
    ws = ws.slice();
    for (var i = ws.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = ws[i]; ws[i] = ws[j]; ws[j] = t; }
    var out = [];
    for (var k = 0; k < ws.length;) { var n = Math.random() < 0.5 ? 3 : 4; out.push(ws.slice(k, k + n)); k += n; }
    return out;
  }
  function show(it, on, dur) {
    it._timers.forEach(clearTimeout);
    it._timers = [];
    if (reduce || !dur) { it._words.forEach(function (w) { w.classList.toggle('svc-hide', !on); }); return; }
    groups(it._words).forEach(function (g) {
      it._timers.push(setTimeout(function () {
        g.forEach(function (w) { w.classList.toggle('svc-hide', !on); });
      }, Math.random() * dur));
    });
  }

  var active = null;
  function activate(it) {
    if (it === active) return;
    if (active) { active.classList.remove('is-active'); show(active, false, DUR / 2); }
    active = it;
    if (it) { it.classList.add('is-active'); show(it, true, DUR); }
  }

  /* breedte van elke titel op de grote maat: daar groeit de lijn naartoe */
  var ctx = document.createElement('canvas').getContext('2d');
  function measure() {
    var px = TITLE * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
    items.forEach(function (it) {
      var h = it.querySelector('.services_title > .heading-style-h6');
      if (!h) return;
      var cs = getComputedStyle(h);
      ctx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + px + 'px ' + cs.fontFamily;
      var ls = parseFloat(cs.letterSpacing) || 0, txt = h.textContent.trim();
      it.style.setProperty('--svc-w', Math.ceil(ctx.measureText(txt).width + ls * px / parseFloat(cs.fontSize) * txt.length) + 'px');
    });
  }
  measure();
  window.addEventListener('resize', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

  /* desktop: tekst verborgen tot hover; anders: alles zichtbaar */
  function setup() {
    activate(null);
    items.forEach(function (it) { show(it, !MQ.matches, 0); });
  }
  setup();
  if (MQ.addEventListener) MQ.addEventListener('change', setup); else if (MQ.addListener) MQ.addListener(setup);

  /* binnenkomst als kaartendek (zie boven); tot die klaar is geen hover */
  var ready = true;
  if (!reduce && window.matchMedia('(min-width: 992px)').matches && items.length > 1 && 'IntersectionObserver' in window) {
    ready = false;
    list.classList.add('is-dealing'); // kerja.css en elastisch script: geen lijnen tussen de vlakken tijdens het schuiven
    /* titels in groepjes van 2 of 3 letters, verborgen; lijn en tekst verborgen via svc-empty */
    items.forEach(function (it) {
      it.classList.add('svc-empty');
      it._title = it.querySelector('.services_title');
      var h = it.querySelector('.services_title > .heading-style-h6');
      it._chunks = [];
      if (!h) return;
      var txt = h.textContent.trim(), frag = document.createDocumentFragment();
      for (var k = 0; k < txt.length;) {
        var n = Math.random() < 0.5 ? 2 : 3, c = document.createElement('span');
        c.textContent = txt.slice(k, k + n); c.className = 'svc-hide';
        frag.appendChild(c); it._chunks.push(c); k += n;
      }
      h.textContent = ''; h.appendChild(frag);
    });
    /* stilstaande lijnen op de eindplek van elke naad (zie boven) */
    if (getComputedStyle(list).position === 'static') list.style.position = 'relative';
    var lr = list.getBoundingClientRect(), r0 = items[0].getBoundingClientRect();
    var gap = 0.21875 * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) + 1; // straal bolletje + 1px
    var deck = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    deck.setAttribute('class', 'services_frame services_deck'); deck.setAttribute('aria-hidden', 'true');
    deck.style.overflow = 'visible'; // anders snijdt Webflow (svg:not(:root) { overflow: hidden }) de bolletjes op de rand half af
    var dot = (gap - 1) - 0.5; // bolletje: straal tot het midden van de 1px-rand
    var seams = items.slice(1).map(function (it) {
      var x = it.getBoundingClientRect().left - lr.left, top = r0.top - lr.top, bot = r0.bottom - lr.top;
      var g = document.createElementNS('http://www.w3.org/2000/svg', 'g'), ln = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      ln.setAttribute('d', 'M' + (x + 0.5).toFixed(1) + ',' + (top + gap).toFixed(1) + ' V' + (bot - gap).toFixed(1));
      g.appendChild(ln);
      [top, bot].forEach(function (y) {
        var c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        c.setAttribute('cx', x.toFixed(1)); c.setAttribute('cy', y.toFixed(1)); c.setAttribute('r', dot.toFixed(2));
        c.style.fill = 'none'; c.style.stroke = 'var(--light)'; c.style.strokeWidth = '1';
        g.appendChild(c);
      });
      g.style.visibility = 'hidden'; deck.appendChild(g);
      return { x: x, el: g, on: false };
    });
    /* boven- en onderlijn: van het eerste vlak tot de rechterlijn, ruimte gap rond elk zichtbaar bolletje */
    var xl = r0.left - lr.left, yt = r0.top - lr.top + 0.5, yb = r0.bottom - lr.top - 0.5;
    var hl = document.createElementNS('http://www.w3.org/2000/svg', 'path'); deck.appendChild(hl);
    function rails(right) {
      var stops = [xl], d = '';
      seams.forEach(function (s) { if (s.on && s.x < right - 1) stops.push(s.x); });
      stops.push(right);
      for (var k = 0; k < stops.length - 1; k++) {
        var a = stops[k] + gap, b = stops[k + 1] - gap;
        if (b > a) d += 'M' + a.toFixed(1) + ',' + yt.toFixed(1) + ' H' + b.toFixed(1) + ' M' + a.toFixed(1) + ',' + yb.toFixed(1) + ' H' + b.toFixed(1) + ' ';
      }
      hl.setAttribute('d', d);
    }
    rails(r0.right - lr.left);
    list.appendChild(deck);
    /* op elkaar op de plek van het eerste vlak; het laatste vlak bovenop */
    var x0 = r0.left, offs = [], leadRight = items[items.length - 1].getBoundingClientRect().right - lr.left;
    items.forEach(function (it, i) {
      offs[i] = x0 - it.getBoundingClientRect().left;
      it.style.zIndex = String(10 + i);
      it.style.transform = 'translateX(' + offs[i] + 'px)';
    });
    var io = new IntersectionObserver(function (es) {
      if (!es.some(function (e) { return e.isIntersecting; })) return;
      io.disconnect();
      var last = items.length - 1;
      items.forEach(function (it) { it.style.willChange = 'transform'; });
      /* schuiven per frame in het script (niet met een CSS-transition), zodat vlakken, titels en lijnen in hetzelfde
         frame bewegen; easing gelijk aan cubic-bezier(.22,1,.36,1) */
      var dealing = true, started = 0, t0 = performance.now();
      (function trace(now) {
        if (!dealing) return;
        var t = (now || performance.now()) - t0, right = leadRight;
        items.forEach(function (it, i) {
          var rest = offs[i] * (1 - ease((t - (last - i) * DEAL_STAGGER) / DEAL)); // nog af te leggen (px, negatief)
          it.style.transform = rest ? 'translateX(' + rest.toFixed(2) + 'px)' : '';
          /* titel (met lijn) staat al op de eindplek van zijn vlak, ook als het vlak nog schuift */
          if (it._title) it._title.style.transform = rest ? 'translateX(' + (-rest).toFixed(2) + 'px)' : '';
          if (i === last) right = leadRight + rest;
        });
        /* rechterlijn van het voorste vlak: bij elke naad een kopie laten staan */
        seams.forEach(function (s) { if (!s.on && right >= s.x - 1) { s.on = true; s.el.style.visibility = ''; } });
        /* titel meteen zodra zijn vlak er is: het eerste vlak bij de start, de andere zodra hun linkerlijn (naad) staat */
        items.forEach(function (it, i) { if (!it._shown && (!i || seams[i - 1].on) && (i < last || t >= LAST_TITLE_AT)) { it._shown = true; title(it); started = Math.max(t, 1); } });
        rails(right);
        requestAnimationFrame(trace);
      })();
      var settled = DEAL + last * DEAL_STAGGER + 60, titlesLen = TITLE_DUR;
      setTimeout(function () {
        dealing = false;
        items.forEach(function (it) { it.style.transform = ''; it.style.zIndex = ''; it.style.willChange = ''; if (it._title) it._title.style.transform = ''; });
        list.classList.remove('is-dealing');
        window.dispatchEvent(new Event('kerja-services-dealt')); // elastische lijnen: gedeelde randen weer één keer
        /* de vlakken tekenen hun eigen lijnen weer (CSS meteen, elastisch in het volgende frame) */
        requestAnimationFrame(function () { requestAnimationFrame(function () { deck.remove(); }); });
      }, settled);
      setTimeout(function () {
        items.forEach(function (it) { if (!it._shown) { it._shown = true; title(it); started = settled; } }); // vangnet
        setTimeout(function () {
          ready = true;
          /* staat de muis al op een vlak, dan dat vlak meteen openen */
          if (MQ.matches) { var on = items.filter(function (it) { return it.matches(':hover'); })[0]; if (on) activate(on); }
        }, Math.max(0, started + titlesLen - settled) + 100);
      }, settled);
    }, { threshold: DEAL_AT });
    io.observe(list);
  }
  /* cubic-bezier(.22,1,.36,1) voor p van 0 tot 1 */
  function ease(p) {
    if (p <= 0) return 0; if (p >= 1) return 1;
    var x1 = 0.22, y1 = 1, x2 = 0.36, y2 = 1, s = p;
    function bz(a, b, u) { return 3 * a * u * (1 - u) * (1 - u) + 3 * b * u * u * (1 - u) + u * u * u; }
    for (var k = 0; k < 8; k++) { // Newton: zoek u met x(u) = p
      var d = 3 * x1 * (1 - s) * (1 - s) + 6 * (x2 - x1) * s * (1 - s) + 3 * (1 - x2) * s * s;
      if (Math.abs(d) < 1e-6) break;
      s -= (bz(x1, x2, s) - p) / d; s = Math.min(1, Math.max(0, s));
    }
    return bz(y1, y2, s);
  }
  /* titel en lijn van één vlak: de lijn groeit, de titel verschijnt per lettergroep, samen TITLE_DUR ms */
  function title(it) {
    var step = TITLE_DUR / Math.max(1, it._chunks.length);
    it.classList.remove('svc-empty');
    /* lijn opnieuw laten groeien vanaf nul (dots-lines, html.dl-anim) */
    var dl = it.querySelector('.services_title .dots-line_component');
    if (dl) {
      /* zonder transition terug naar nul (anders loopt hij terug en meteen weer heen), dan groeien */
      var ln = dl.querySelector('.dots-line_line');
      if (ln) { ln.style.transition = 'none'; ln.style.transitionDelay = '0s'; }
      dl.classList.remove('is-in');
      void dl.offsetWidth;
      if (ln) { ln.style.transition = ''; void dl.offsetWidth; }
      dl.classList.add('is-in');
    }
    it._chunks.forEach(function (c, j) { setTimeout(function () { c.classList.remove('svc-hide'); }, j * step); });
  }


  items.forEach(function (it) {
    it.addEventListener('pointerenter', function (e) {
      if (ready && e.pointerType === 'mouse' && MQ.matches) activate(it);
    });
  });
  list.addEventListener('pointerleave', function (e) {
    if (ready && e.pointerType === 'mouse' && MQ.matches) activate(null);
  });
})();

/* Dienstenraster elastisch (.services_item, Home en Expertise): met een muis zijn de lijnen geen
   CSS-achtergrond en ::before/::after meer, maar SVG-lijnen (.services_frame) die reageren op de cursor, net als
   de kaders van de Work-cases: beweegt de cursor over een lijn, dan neemt die hem een klein stukje mee (PLUCK x de
   snelheid, hooguit PLUCK_MAX rem of PLUCK_PART van de lengte) en zwaait hij uit (PLUCK_HZ per seconde, demping
   PLUCK_DAMP). Elk vlak tekent boven en links; rechts en onder alleen waar geen ander vlak tegenaan ligt (dus
   naast elkaar en onder elkaar elke lijn één keer). Tijdens de binnenkomst als kaartendek (services) geen verticale
   lijnen tussen de vlakken: links bij het eerste vlak, rechts bij het laatste, en geen boven- en onderlijnen. Die en
   de lijnen die de rechterlijn onderweg achterlaat, tekent het script services (.services_deck, stilstaand op de lijst). De rechter- en onderlijn liggen net binnen het vlak; erbuiten vielen ze op Home
   (deels) weg, afgesneden langs de rand. Lijnen beginnen GAP0 rem + 1px na een hoek en stoppen GAP1 rem + 1px ervoor (straal van het bolletje plus 1px), zoals in kerja.css. Zonder muis of bij 'reduced motion' blijven de CSS-lijnen staan. */
(function () {
  var items = Array.prototype.slice.call(document.querySelectorAll('.services_item'))
    .filter(function (it) { return !it.closest('[data-services-grid]'); }); // Home 2 x 2: lijnen van het Proces-raster
  if (!items.length) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var PLUCK = 0.18, PLUCK_MAX = 0.625, PLUCK_PART = 0.06, PLUCK_HZ = 3.5, PLUCK_DAMP = 0.18, GAP0 = 0.21875, GAP1 = 0.21875;
  var NS = 'http://www.w3.org/2000/svg';
  function rem() { return parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; }
  var frames = items.map(function (it) {
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'services_frame'); svg.setAttribute('aria-hidden', 'true');
    var P = {};
    ['top', 'left', 'right', 'bottom'].forEach(function (side) {
      var p = document.createElementNS(NS, 'path'); svg.appendChild(p);
      P[side] = { el: p, x: 0, v: 0, t: 0.5 };
    });
    it.appendChild(svg); it.classList.add('is-elastic');
    var sib = Array.prototype.filter.call(it.parentNode.children, function (c) { return c.classList.contains('services_item'); });
    return { it: it, P: P, first: sib[0] === it, last: sib[sib.length - 1] === it,
      deck: it.parentNode.classList.contains('is-dealing') };
  });
  /* kaartendek: na afloop weer gewone lijnen (tijdens het schuiven bewegen de lijnen mee met het vlak) */
  window.addEventListener('kerja-services-dealt', function () { frames.forEach(function (f) { f.deck = false; }); kick(); });
  var mx = null, my = null, M0 = null, M1 = null, lastT = 0, raf = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  /* alleen rekenen als er een vlak in (of vlak bij) beeld is: anders kost elke muisbeweging op de pagina
     een meting van alle vlakken */
  var inView = 0;
  if (window.IntersectionObserver) {
    var seenSV = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting !== !!e.target._svIn) { e.target._svIn = e.isIntersecting; inView += e.isIntersecting ? 1 : -1; } });
      kick();
    }, { rootMargin: '50px' });
    items.forEach(function (it) { seenSV.observe(it); });
  } else inView = 1;
  document.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; if (inView > 0) kick(); else M1 = null; }, { passive: true });
  window.addEventListener('resize', kick);
  /* buiten beeld wordt niet getekend: bij scrollen opnieuw tekenen */
  window.addEventListener('scroll', function () { if (inView > 0) kick(); }, { passive: true });
  function frame(now) {
    raf = 0;
    /* na rust: één frame (1/60 s); M0 is de muisplek van de vorige frame */
    var dt = lastT ? Math.min((now - lastT) / 1000, 1 / 30) : 1 / 60; lastT = now;
    M0 = M1; M1 = mx === null ? null : [mx, my];
    var u = rem(), g0 = GAP0 * u + 1, g1 = GAP1 * u + 1, busy = false; // straal van het bolletje + 1px
    var rects = frames.map(function (f) { return f.it.getBoundingClientRect(); });
    frames.forEach(function (f, i) {
      var r = rects[i], w = r.width, h = r.height;
      if (r.bottom < -50 || r.top > innerHeight + 50) return;
      /* ligt er rechts of onder een ander vlak tegenaan? dan tekent dat vlak die lijn (als links of boven) */
      var right = true, bottom = true;
      rects.forEach(function (o, j) {
        if (j === i) return;
        if (Math.abs(o.left - r.right) < 2 && o.top < r.bottom - 2 && o.bottom > r.top + 2) right = false;
        if (Math.abs(o.top - r.bottom) < 2 && o.left < r.right - 2 && o.right > r.left + 2) bottom = false;
      });
      var left = true;
      var top = true;
      if (f.deck) { left = f.first; if (!f.last) right = false; top = bottom = false; } // kaartendek: zie boven
      var E = { top: top && [0, 0.5, w, 0.5], left: left && [0.5, 0, 0.5, h], right: right && [w - 0.5, 0, w - 0.5, h], bottom: bottom && [0, h - 0.5, w, h - 0.5] };
      Object.keys(f.P).forEach(function (side) {
        var k = f.P[side], e = E[side];
        if (!e) { k.el.setAttribute('d', ''); k.x = k.v = 0; return; }
        var sx = e[0], sy = e[1], ex = e[2], ey = e[3], dx = ex - sx, dy = ey - sy, len = Math.sqrt(dx * dx + dy * dy) || 1;
        var nx = -dy / len, ny = dx / len;
        if (M0 && M1) {
          var ax = M0[0] - r.left, ay = M0[1] - r.top, rx = M1[0] - M0[0], ry = M1[1] - M0[1];
          var qx = sx - ax, qy = sy - ay, den = rx * dy - ry * dx;
          if (den) {
            var tm = (qx * dy - qy * dx) / den, tl = (qx * ry - qy * rx) / den;
            if (tm >= 0 && tm <= 1 && tl > 0.04 && tl < 0.96) { k.t = tl; k.v += (rx * nx + ry * ny) / dt * PLUCK; }
          }
        }
        if (k.x || k.v) {
          var wv = 2 * Math.PI * PLUCK_HZ;
          k.v += (-wv * wv * k.x - 2 * PLUCK_DAMP * wv * k.v) * dt; k.x += k.v * dt;
          var cap = Math.min(PLUCK_MAX * u, PLUCK_PART * len);
          if (Math.abs(k.x) > cap) { k.x = cap * (k.x > 0 ? 1 : -1); k.v *= 0.5; }
          if (Math.abs(k.x) < 0.05 && Math.abs(k.v) < 2) { k.x = 0; k.v = 0; } else busy = true;
        }
        var tt = Math.min(0.75, Math.max(0.25, k.t)), ff = k.x / (2 * tt * (1 - tt));
        var cx = sx + dx * tt + nx * ff, cy = sy + dy * tt + ny * ff;
        function cut(x, y, gg) { var vx = cx - x, vy = cy - y, d = Math.sqrt(vx * vx + vy * vy) || 1; return [x + vx / d * gg, y + vy / d * gg]; }
        var a = cut(sx, sy, g0), b = cut(ex, ey, g1);
        k.el.setAttribute('d', 'M' + a[0].toFixed(1) + ',' + a[1].toFixed(1) + ' Q' + cx.toFixed(1) + ',' + cy.toFixed(1) + ' ' + b[0].toFixed(1) + ',' + b[1].toFixed(1));
      });
    });
    if (busy) kick(); else lastT = 0;
  }
  kick();
  if (window.ResizeObserver) { var ro = new ResizeObserver(kick); items.forEach(function (it) { ro.observe(it); }); }
})();

/* Koppen verschijnen en verdwijnen bij scrollen (alle pagina's): de grote koppen (statements) buiten de hero
   verschijnen per woordgroep zodra hun eerste regel in beeld komt, en verdwijnen weer per woordgroep zodra de tekst
   uit beeld scrollt: naar beneden scrollend als de laatste regel boven uit beeld gaat, naar boven scrollend als de
   eerste regel onder uit beeld zakt. Telkens opnieuw. Zelfde beweging als de pagina-overgang: de woorden gehusseld,
   in groepjes van 3 of 4, elk groepje abrupt op een eigen willekeurig moment binnen DUR ms.
   Ook de review (quote en naam, Home en Expertise); daarnaast wisselt die zelf per woordgroep.
   Niet in de hero (die bouwt de pagina-overgang op) en niet in de footer (die heeft zijn eigen binnenkomst).
   Een kop die bij het laden al in beeld staat, bouwt de pagina-overgang op; daarna doet hij gewoon mee.
   Bij 'reduced motion' staan de koppen er gewoon. */
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var SEL = '[data-word-hover], .statement_heading, .about_heading, [data-reviews-quote], [data-reviews-author]';
  var SKIP = '.section_hero, .section_footer, footer';
  var DUR = 750; // ms waarin alle groepjes van één kop verschijnen of verdwijnen
  var list = [];

  /* woorden als losse spans; bestaan ze al (woord-hover of pagina-overgang), dan die */
  function words(block) {
    var ws = block.querySelectorAll('.word-hover_word, .pt-word');
    if (ws.length) return Array.prototype.slice.call(ws);
    var out = [];
    (function split(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var s = document.createElement('span');
            s.className = 'pt-word';
            s.textContent = part;
            frag.appendChild(s);
            out.push(s);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') split(child);
      });
    })(block);
    return out;
  }
  /* in beeld: de eerste regel staat boven de onderrand en de laatste regel onder de bovenrand */
  function inView(el) {
    var r = el.getBoundingClientRect();
    if (!r.width && !r.height) return false;
    var lh = Math.min(parseFloat(getComputedStyle(el).lineHeight) || r.height, r.height);
    return r.top + lh <= window.innerHeight && r.bottom - lh >= 0;
  }
  /* woorden gehusseld in groepjes van 3 of 4, elk groepje op een eigen moment binnen DUR: tonen of verbergen */
  function run(item, hide) {
    item.timers.forEach(clearTimeout);
    item.timers = [];
    var ws = words(item.el).slice();
    for (var i = ws.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = ws[i]; ws[i] = ws[j]; ws[j] = t; }
    for (var k = 0; k < ws.length;) {
      var n = Math.random() < 0.5 ? 3 : 4;
      (function (group) {
        item.timers.push(setTimeout(function () {
          group.forEach(function (w) { w.classList.toggle('pt-hide', hide); });
        }, Math.random() * DUR));
      })(ws.slice(k, k + n));
      k += n;
    }
  }
  var ticking = false;
  function check() {
    ticking = false;
    list.forEach(function (item) {
      if (!item.el.isConnected) return;
      var v = inView(item.el);
      if (v === item.shown) return;
      item.shown = v;
      run(item, !v);
    });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(check); } }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll(SEL), function (el) {
      if (el.closest(SKIP)) return;
      if (el.parentElement && el.parentElement.closest(SEL)) return; // alleen de buitenste
      var item = { el: el, shown: inView(el), timers: [] };
      /* al in beeld bij het laden: zoals het was (de pagina-overgang heeft hem opgebouwd) */
      if (!item.shown) words(el).forEach(function (w) { w.classList.add('pt-hide'); });
      list.push(item);
    });
    if (!list.length) return;
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
  }
  /* pas na de opbouw van de pagina (pagina-overgang), zodat die de woorden niet weer zichtbaar maakt */
  if (window.kerjaBuilt) init();
  else window.addEventListener('kerja-built', init, { once: true });
})();

/* Laatste werk volgt de cursor (Home, .hero_latest, desktop met muis vanaf 992px):
   - in de hero volgt het vlakje de cursor met wat vertraging; het ligt met zijn midden op de cursor, zodat er
     altijd op geklikt kan worden, en blijft altijd EDGE rem binnen het scherm
   - rond het logo en het menu ligt een grens van GAP rem (200px bij 1512 breed). Bereikt de cursor die grens,
     dan stopt het volgen: het vlakje remt met een ease af (EASE_STOP) en blijft staan op de laatste plek buiten
     de grens, ook als de cursor daarna het logo of menu bereikt. Gaat de cursor weer buiten de grens, dan volgt het weer
   - verder scrollen: het volgt nog even mee en zakt dan terug naar zijn eigen plek. Over de eerste FOLLOW_SCROLL
     van de schermhoogte neemt het volgen geleidelijk af; daarna staat het op zijn plek
   - terug naar de hero scrollen: het volgt weer
   - gaat de cursor van de pagina af, dan gaat het vlakje terug naar zijn plek
   - het vlakje ligt altijd onder het (uitgeklapte) menu (kerja.css)
   Labels (data-latest-labels op .hero_latest, komma's ertussen, dus aanpassen in Webflow), zoals bij de Work-cases:
   - zodra het vlakje de cursor volgt, schieten de labels uit de hoeken van het vlakje naar een plek rondom
     (LBL_R_MIN tot LBL_R_MAX rem van het midden, verspreid, minstens LBL_GAP rem tussen de labels en EDGE rem
     binnen het scherm); ze springen eruit met een veer en groeien met een ease-in-out (LBL_IN ms, LBL_STAGGER na
     elkaar). Daarna plakken ze een poosje op hun plek: beweegt het vlakje weg, dan blijven ze staan en rekken de
     lijnen uit. Pas na STICK_MS (per label iets anders) of als de lijn STICK_MAX rem te ver is uitgerekt, laten ze
     los en veren ze naar hun nieuwe plek bij het vlakje (SPRING_HZ, SPRING_DAMP); daar plakken ze weer. Ze zweven
     licht (LBL_FLOAT rem)
   - een lijn van 1px loopt van een hoek van het vlakje naar een hoek van het label (steeds de buitenkant van de
     hoekbolletjes). Een label rechts van het vlakje hangt altijd aan zijn linker bolletjes (en aan de rechterkant
     van het vlakje), een label links altijd aan zijn rechter bolletjes (en aan de linkerkant van het vlakje);
     boven of onder: het dichtstbijzijnde bolletje. Elastisch zoals de andere lijnen op de site: gaat de cursor
     door een lijn, dan buigt die door en zwaait uit (PLUCK)
   - volgt het vlakje niet meer (terug naar zijn plek), dan zijn de labels meteen weg en schieten de lijnen in
     LBL_BACK ms terug naar het vlakje. Opmaak: .work-cases_label in kerja.css, laag .hero-latest_labels
   Binnenkomst (eerste bezoek en terug naar Home via de pagina-overgang): het vlakje staat op zijn eigen plek en
   volgt pas als de pagina helemaal geladen en opgebouwd is (load + kerja-built). Het beweegt dan met een ease naar
   de cursor; de labels schieten pas uit als het vlakje de cursor heeft bereikt (binnen ARRIVE rem), en zo opnieuw
   telkens als het volgen weer begint.
   Vertrek naar een andere pagina terwijl het vlakje uit zijn plek is of de labels er zijn: eerst schieten de labels
   terug in het vlakje (RETRACT ms, RETRACT_STAGGER na elkaar, ease-in-out), dan gaat het vlakje terug naar zijn plek
   (EASE_HOME), en pas dan start de pagina-overgang (window.kerjaPageTransition wordt daarvoor omwikkeld).
   Zonder muis, op tablet en telefoon, en bij 'reduced motion': het staat gewoon op zijn plek, zonder labels. */
(function () {
  var el = document.querySelector('.section_hero .hero_latest');
  if (!el) return;
  var MQ = window.matchMedia('(min-width: 992px) and (hover: hover) and (pointer: fine)');
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var EDGE = 1, GAP = 12.5;                 // rem (GAP: 200px bij 1512 breed)
  var FOLLOW_SCROLL = 0.3;                  // deel van de schermhoogte waarover het volgen afneemt
  var EASE = 0.12, EASE_STOP = 0.06;        // hoe snel het vlakje bijbeweegt per frame: volgen, afremmen bij de grens
  var AVOID = '.hero_logo-link, .hero_logo-wrap, .menu_component, .menu_component.is-open .menu_list';
  var LBL_R_MIN = 28, LBL_R_MAX = 40, LBL_GAP = 1.25, LBL_FLOAT = 0.3; // rem
  var LBL_IN = 560, LBL_STAGGER = 80, LBL_BACK = 160;                 // ms
  var ARRIVE = 1.5;                         // rem: zo dicht moet het vlakje bij zijn doel zijn voor de labels uitschieten
  var RETRACT = 220, RETRACT_STAGGER = 25, EASE_HOME = 0.3; // vertrek: labels terug in het vlakje (ms, ms na elkaar), vlakje terug naar zijn plek (per frame)
  var SPRING_HZ = 2.2, SPRING_DAMP = 0.45;  // veer waarmee de labels het vlakje volgen (uitzwaaien)
  var STICK_MS = [500, 1100], STICK_MIN = 1.5, STICK_MAX = 40; // plakken: ms (min, max per label), rem vanaf wanneer het telt, rem uitrekken
  var PLUCK = 0.18, PLUCK_MAX = 0.625, PLUCK_PART = 0.06, PLUCK_HZ = 3.5, PLUCK_DAMP = 0.18;
  var DOT_R = 0.21875;                      // rem, de lijn stopt aan de buitenkant van het hoekbolletje
  var NS = 'http://www.w3.org/2000/svg';
  var mx = 0, my = 0, has = false, pmx = null, pmy = null; // cursor (en die van het vorige frame)
  var gx = 0, gy = 0, aim = false;          // laatste plek buiten de grens (linksboven van het vlakje)
  var cx = 0, cy = 0;                       // huidige verschuiving
  var raf = 0, lastT = 0;
  var leaving = false, onDone = null, rt0 = 0, retracted = true; // vertrek naar een andere pagina
  /* pas volgen als de pagina geladen en opgebouwd is (pagina-overgang: kerja-built) */
  var loaded = document.readyState === 'complete', built = !!window.kerjaBuilt;
  function ready() { return loaded && built; }
  if (!loaded) window.addEventListener('load', function () { loaded = true; kick(); });
  if (!built) window.addEventListener('kerja-built', function () { built = true; kick(); }, { once: true });

  function rem() { return parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; }
  /* 1 bovenaan, 0 na FOLLOW_SCROLL van de schermhoogte (zacht verloop) */
  function weight() {
    var p = Math.min(1, Math.max(0, window.scrollY / (FOLLOW_SCROLL * window.innerHeight)));
    return 1 - p * p * (3 - 2 * p);
  }
  /* staat de cursor binnen de grens rond het logo of het menu? */
  function inside() {
    var g = GAP * rem(), list = document.querySelectorAll(AVOID);
    for (var i = 0; i < list.length; i++) {
      var r = list[i].getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (mx > r.left - g && mx < r.right + g && my > r.top - g && my < r.bottom + g) return true;
    }
    return false;
  }

  /* labels: laag over het scherm, kaders met de classes van de menuknop (zoals de Work-cases) */
  var words = (el.getAttribute('data-latest-labels') || '').split(',').map(function (t) { return t.trim(); }).filter(Boolean);
  var layer = null, svg = null, L = [], shown = false, t0 = 0, back = 0;
  if (words.length) {
    layer = document.createElement('div');
    layer.className = 'hero-latest_labels';
    layer.setAttribute('aria-hidden', 'true');
    svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'hero-latest_lines');
    svg.style.overflow = 'visible'; // Webflow: svg:not(:root) { overflow: hidden }
    layer.appendChild(svg);
    document.body.appendChild(layer);
    L = words.map(function (t, i) {
      var lb = document.createElement('div');
      lb.className = 'work-cases_label';
      lb.innerHTML = '<div class="menu_cell-frame"></div><div class="menu_cell-dot is-tl"></div><div class="menu_cell-dot is-tr"></div>' +
        '<div class="menu_cell-dot is-bl"></div><div class="menu_cell-dot is-br"></div><span class="work-cases_label-text"></span>';
      lb.querySelector('span').textContent = t;
      layer.appendChild(lb);
      var path = document.createElementNS(NS, 'path');
      svg.appendChild(path);
      return { el: lb, path: path, i: i, x: 0, y: 0, vx: 0, vy: 0, w: 0, h: 0, ox: 0, oy: 0, s: 0,
        stuck: false, sx: 0, sy: 0, since: 0, hold: STICK_MS[0] + Math.random() * (STICK_MS[1] - STICK_MS[0]),
        ph: Math.random() * 6.283, sp: .7 + Math.random() * .5, k: { x: 0, v: 0, t: .5 }, a: null, b: null };
    });
  }
  /* plekken rondom het vlakje (verschuiving vanaf het midden), verspreid: elk label in een eigen richting */
  function place(pcx, pcy, pw, ph) {
    var u = rem(), e = EDGE * u, gap = LBL_GAP * u, rects = [[pcx - pw / 2, pcy - ph / 2, pw, ph]];
    var base = Math.random() * 6.283, n = L.length;
    L.forEach(function (l, i) {
      l.w = l.el.offsetWidth; l.h = l.el.offsetHeight;
      var best = null, bestD = -1;
      for (var k = 0; k < 40; k++) {
        var ang = base + i / n * 6.283 + (Math.random() - .5) * (6.283 / n) * .6;
        var rad = (LBL_R_MIN + Math.random() * (LBL_R_MAX - LBL_R_MIN)) * u;
        var x = pcx + Math.cos(ang) * rad, y = pcy + Math.sin(ang) * rad * .7;
        x = Math.min(window.innerWidth - e - l.w / 2, Math.max(e + l.w / 2, x));
        y = Math.min(window.innerHeight - e - l.h / 2, Math.max(e + l.h / 2, y));
        var bx = x - l.w / 2, by = y - l.h / 2, ok = true, d = 1e9;
        rects.forEach(function (r) {
          if (bx < r[0] + r[2] + gap && bx + l.w + gap > r[0] && by < r[1] + r[3] + gap && by + l.h + gap > r[1]) ok = false;
          var dx = x - (r[0] + r[2] / 2), dy = y - (r[1] + r[3] / 2);
          d = Math.min(d, dx * dx + dy * dy);
        });
        if (ok && d > bestD) { bestD = d; best = [x, y]; }
        if (!best && k === 39) best = [x, y];
      }
      rects.push([best[0] - l.w / 2, best[1] - l.h / 2, l.w, l.h]);
      l.ox = best[0] - pcx; l.oy = best[1] - pcy;
    });
  }
  /* hoek (midden van het hoekbolletje) van een rechthoek richting punt (px, py) */
  function corner(x, y, w, h, s, px, py, u) {
    var hw = (w / 2 - DOT_R * u) * s, hh = (h / 2 - DOT_R * u) * s;
    return [x + (px < x ? -hw : hw), y + (py < y ? -hh : hh)];
  }
  /* lijn als boog (sx,sy) -> (ex,ey), aan beide kanten tot de buitenkant van het bolletje; k = elastiek */
  function draw(l, sx, sy, ex, ey, r0, r1, dt, M0, M1, u) {
    var dx = ex - sx, dy = ey - sy, len = Math.sqrt(dx * dx + dy * dy) || 1;
    if (len <= r0 + r1 + 1) { l.path.setAttribute('visibility', 'hidden'); return false; }
    sx += dx / len * r0; sy += dy / len * r0; ex -= dx / len * r1; ey -= dy / len * r1;
    dx = ex - sx; dy = ey - sy; len = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = -dy / len, ny = dx / len, k = l.k, busy = false;
    if (M0 && M1 && dt) {
      var rx = M1[0] - M0[0], ry = M1[1] - M0[1], qx = sx - M0[0], qy = sy - M0[1], den = rx * dy - ry * dx;
      if (den) {
        var tm = (qx * dy - qy * dx) / den, tl = (qx * ry - qy * rx) / den;
        if (tm >= 0 && tm <= 1 && tl > 0.04 && tl < 0.96) { k.t = tl; k.v += (rx * nx + ry * ny) / dt * PLUCK; }
      }
    }
    if ((k.x || k.v) && dt) {
      var wv = 2 * Math.PI * PLUCK_HZ;
      k.v += (-wv * wv * k.x - 2 * PLUCK_DAMP * wv * k.v) * dt; k.x += k.v * dt;
      var cap = Math.min(PLUCK_MAX * u, PLUCK_PART * len);
      if (Math.abs(k.x) > cap) { k.x = cap * (k.x > 0 ? 1 : -1); k.v *= 0.5; }
      if (Math.abs(k.x) < 0.05 && Math.abs(k.v) < 2) { k.x = 0; k.v = 0; } else busy = true;
    }
    var tt = Math.min(0.75, Math.max(0.25, k.t)), ff = k.x / (2 * tt * (1 - tt));
    var qx2 = sx + dx * tt + nx * ff, qy2 = sy + dy * tt + ny * ff;
    l.path.setAttribute('visibility', 'visible');
    l.path.setAttribute('d', 'M' + sx.toFixed(1) + ',' + sy.toFixed(1) + ' Q' + qx2.toFixed(1) + ',' + qy2.toFixed(1) + ' ' + ex.toFixed(1) + ',' + ey.toFixed(1));
    return busy;
  }

  function frame(now) {
    raf = 0;
    var dt = lastT ? Math.min((now - lastT) / 1000, 1 / 30) : 1 / 60; lastT = now;
    var M0 = pmx === null ? null : [pmx, pmy], M1 = has ? [mx, my] : null;
    pmx = has ? mx : null; pmy = has ? my : null;
    if (!MQ.matches) {
      cx = cy = 0; el.style.transform = '';
      if (shown) hide(now);
      L.forEach(function (l) { l.path.setAttribute('visibility', 'hidden'); });
      return;
    }
    var u = rem();
    var r = el.getBoundingClientRect();
    var hx = r.left - cx, hy = r.top - cy; // eigen plek, zonder verschuiving
    var tx = 0, ty = 0, stopped = false, w = 0;
    if (has && !leaving && ready()) {
      if (inside()) stopped = true;
      else {
        var e = EDGE * u;
        gx = Math.min(window.innerWidth - e - r.width, Math.max(e, mx - r.width / 2));
        gy = Math.min(window.innerHeight - e - r.height, Math.max(e, my - r.height / 2));
        aim = true;
      }
      if (aim) { w = weight(); tx = (gx - hx) * w; ty = (gy - hy) * w; }
    }
    var k = stopped ? EASE_STOP : EASE;
    if (leaving) { if (!retracted) { tx = cx; ty = cy; } else k = EASE_HOME; } // eerst de labels, dan het vlakje
    cx += (tx - cx) * k; cy += (ty - cy) * k;
    var snap = leaving && retracted ? 3 : 0.3; // bij vertrek niet wachten op de laatste pixel
    if (Math.abs(tx - cx) < snap && Math.abs(ty - cy) < snap) { cx = tx; cy = ty; }
    el.style.transform = (cx || cy) ? 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)' : '';
    var busy = cx !== tx || cy !== ty;

    /* labels: tonen zolang het vlakje de cursor volgt (of daar stilstaat bij logo/menu) */
    if (L.length) {
      var pw = r.width, ph = r.height, pcx = hx + cx + pw / 2, pcy = hy + cy + ph / 2;
      var follow = has && aim && w > 0.05 && !leaving && ready();
      var arrived = Math.abs(tx - cx) < ARRIVE * u && Math.abs(ty - cy) < ARRIVE * u;
      if (follow && !shown && arrived) show(now, hx + tx + pw / 2, hy + ty + ph / 2, pw, ph, pcx, pcy);
      else if (!follow && shown) hide(now);
      var dr = DOT_R * u, t = now / 1000, wv = 2 * Math.PI * SPRING_HZ;
      if (leaving && !retracted) {
        /* vertrek: de labels schieten terug in hun hoek van het vlakje en krimpen weg, de lijnen gaan mee */
        var allDone = true, n = L.length;
        L.forEach(function (l) {
          var q = Math.min(1, Math.max(0, (now - rt0 - (n - 1 - l.i) * RETRACT_STAGGER) / RETRACT));
          var ez = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
          if (q < 1) allDone = false;
          var side = l.rx >= pcx ? 1 : -1;
          var c = corner(pcx, pcy, pw, ph, 1, pcx + side, l.ry, u);
          l.x = l.rx + (c[0] - l.rx) * ez; l.y = l.ry + (c[1] - l.ry) * ez; l.s = l.rs * (1 - ez);
          l.el.style.transform = 'translate3d(' + (l.x - l.w / 2).toFixed(1) + 'px,' + (l.y - l.h / 2).toFixed(1) + 'px,0) scale(' + Math.max(0, l.s).toFixed(3) + ')';
          var b = corner(l.x, l.y, l.w, l.h, l.s, l.x - side, c[1], u);
          draw(l, c[0], c[1], b[0], b[1], dr, l.s > .5 ? dr : 0, 0, null, null, u);
        });
        if (allDone) {
          retracted = true;
          L.forEach(function (l) { l.el.classList.remove('is-on'); l.path.setAttribute('visibility', 'hidden'); });
        }
        busy = true;
      } else L.forEach(function (l) {
        if (shown) {
          var q = Math.min(1, Math.max(0, (now - t0 - l.i * LBL_STAGGER) / LBL_IN));
          var ez = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;   // ease-in-out
          var ax = pcx + l.ox + Math.sin(t * l.sp + l.ph) * LBL_FLOAT * u, ay = pcy + l.oy + Math.cos(t * l.sp * .8 + l.ph * 1.3) * LBL_FLOAT * u;
          ax = Math.min(window.innerWidth - EDGE * u - l.w / 2, Math.max(EDGE * u + l.w / 2, ax));
          ay = Math.min(window.innerHeight - EDGE * u - l.h / 2, Math.max(EDGE * u + l.h / 2, ay));
          if (q > 0) {
            /* plakken: na het uitspringen blijft het label op zijn plek (sx, sy) tot het lang genoeg is uitgerekt */
            var fx = Math.sin(t * l.sp + l.ph) * LBL_FLOAT * u, fy = Math.cos(t * l.sp * .8 + l.ph * 1.3) * LBL_FLOAT * u;
            if (l.stuck) {
              var off = Math.sqrt((ax - fx - l.sx) * (ax - fx - l.sx) + (ay - fy - l.sy) * (ay - fy - l.sy));
              if (off < STICK_MIN * u) l.since = now;
              else if (now - l.since > l.hold || off > STICK_MAX * u) {
                l.stuck = false; l.hold = STICK_MS[0] + Math.random() * (STICK_MS[1] - STICK_MS[0]);
              }
              if (l.stuck) { ax = l.sx + fx; ay = l.sy + fy; }
            }
            l.vx += (-wv * wv * (l.x - ax) - 2 * SPRING_DAMP * wv * l.vx) * dt; l.x += l.vx * dt;
            l.vy += (-wv * wv * (l.y - ay) - 2 * SPRING_DAMP * wv * l.vy) * dt; l.y += l.vy * dt;
            /* losgelaten en weer bijna stil op de nieuwe plek: daar plakken */
            if (!l.stuck && q >= 1 && Math.abs(l.x - ax) < .5 * u && Math.abs(l.y - ay) < .5 * u && Math.abs(l.vx) + Math.abs(l.vy) < 40) {
              l.stuck = true; l.sx = ax - fx; l.sy = ay - fy; l.since = now;
            }
          } else {
            var c0 = corner(pcx, pcy, pw, ph, 1, pcx + (ax >= pcx ? 1 : -1), ay, u); l.x = c0[0]; l.y = c0[1];  // nog in de hoek
          }
          l.s = ez;
          l.el.style.transform = 'translate3d(' + (l.x - l.w / 2).toFixed(1) + 'px,' + (l.y - l.h / 2).toFixed(1) + 'px,0) scale(' + Math.max(0, l.s).toFixed(3) + ')';
          var side = l.x >= pcx ? 1 : -1;
          var a = corner(pcx, pcy, pw, ph, 1, pcx + side, l.y, u), b = corner(l.x, l.y, l.w, l.h, l.s, l.x - side, a[1], u);
          l.a = a; l.b = b;
          if (draw(l, a[0], a[1], b[0], b[1], dr, l.s > .5 ? dr : 0, dt, M0, M1, u)) busy = true;
          busy = true;
        } else if (back) {
          /* terugschieten: de lijn loopt in LBL_BACK ms terug naar de hoek van het vlakje */
          var kk = Math.min(1, (now - back) / LBL_BACK), ee = kk * kk;
          if (kk < 1 && l.a && l.b) {
            var a2 = corner(pcx, pcy, pw, ph, 1, pcx + (l.b[0] >= pcx ? 1 : -1), l.b[1], u);
            draw(l, a2[0], a2[1], l.b[0] + (a2[0] - l.b[0]) * ee, l.b[1] + (a2[1] - l.b[1]) * ee, dr, 0, 0, null, null, u);
            busy = true;
          } else l.path.setAttribute('visibility', 'hidden');
        }
      });
      if (!shown && back && now - back >= LBL_BACK) back = 0;
    }
    if (leaving && retracted && !cx && !cy && onDone) { var cb = onDone; onDone = null; cb(); }
    else if (leaving && onDone) busy = true;
    if (busy) raf = requestAnimationFrame(frame); else lastT = 0;
  }
  /* vertrek: eerst labels en vlakje terug, dan pas de pagina-overgang */
  function settle(cb) {
    if (leaving) return;
    leaving = true; onDone = cb; back = 0;
    if (shown && L.length) {
      shown = false; retracted = false; rt0 = performance.now();
      L.forEach(function (l) { l.rx = l.x; l.ry = l.y; l.rs = l.s; });
    } else retracted = true;
    kick();
  }
  var orig = window.kerjaPageTransition;
  window.kerjaPageTransition = function (url) {
    var go = function () { if (orig) orig(url); else window.location.href = url; };
    if (!MQ.matches || (!shown && !cx && !cy)) { go(); return; }
    settle(go);
  };
  window.addEventListener('pageshow', function (e) { if (e.persisted) { leaving = false; onDone = null; retracted = true; } });
  function show(now, fcx, fcy, pw, ph, pcx, pcy) {
    shown = true; back = 0; t0 = now;
    L.forEach(function (l) { l.el.classList.add('is-on'); l.s = 0; l.vx = l.vy = 0; l.k.x = l.k.v = 0; l.stuck = false; });
    place(fcx, fcy, pw, ph);
    var u = rem();
    L.forEach(function (l) { var c = corner(pcx, pcy, pw, ph, 1, pcx + (l.ox >= 0 ? 1 : -1), pcy + l.oy, u); l.x = c[0]; l.y = c[1]; });
  }
  function hide(now) {
    shown = false; back = now;
    L.forEach(function (l) { l.el.classList.remove('is-on'); });
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  document.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    has = true;
    mx = e.clientX; my = e.clientY;
    kick();
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', function () { has = false; aim = false; kick(); });
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', kick);
})();

/* Handen op Connect ([data-connect-hands] in de hero, met data-hands-left en data-hands-right: de linker- en de
   rechterhand van De schepping van Adam, elk los op een witte achtergrond): de twee handen staan als halftone (zelfde
   ringen als de cases, PITCH bolletjes over de breedte) over de volle breedte. Elk bolletje is een los deeltje.
   - groepjes: de bolletjes zijn verdeeld in grillige groepjes van ongeveer GROUP bij GROUP bolletjes.
   - binnenkomen: elk groepje verschijnt op zijn plek, op een willekeurig moment binnen IN_SPREAD s; de bolletjes van
     een groepje springen in GROUP_IN s op met een plop (POP). De momenten liggen op stappen van STEP s, zodat de
     groepjes schokkerig in pakketjes verschijnen. Start eenmalig per paginabezoek, als eerste van de pagina:
     de pagina-overgang roept hem aan (window.kerjaHero) en bouwt de rest pas op als de handen staan.
   - weggaan (pagina-overgang, na de rest van de pagina): de groepjes verdwijnen weer, in omgekeerde volgorde,
     binnen IN_SPREAD s; daarna pas de volgende pagina.
   - rafels: een deel van de bolletjes (FRAY_MIN tot FRAY_MAX, meer aan de lichte randen) haalt zijn plek niet en
     blijft FRAY_H (in hoogtes van de handen) boven de hand hangen, licht zwevend (FLOAT van de breedte).
   - cursor: bolletjes binnen HIDE_R van de breedte (10px op 1512) rond de cursor verdwijnen; na de cursor springen ze elk op een
     eigen moment (HIDE_MIN tot HIDE_MIN + HIDE_JIT s) weer aan. Niet bij touch.
   - scrollen naar beneden: groepje voor groepje krimpen de bolletjes weg, maar niet allemaal: na OUT_LEN van de hoogte
     van de handen is OUT_FRAC van de groepjes weg (zacht over OUT_SOFT); terugscrollen laat ze weer verschijnen. Het
     groepje met het bolletje voor het e-maillabel verdwijnt altijd als eerste.
   - de kleur van de bolletjes is de tekstkleur van [data-connect-hands] (var(--light)).
   - buiten beeld of in een verborgen tab staat de lus stil. Bij 'reduced motion': meteen de eindstand, geen scroll-
     effect. Zonder WebGL blijven de handen weg. */
(function () {
  var box = document.querySelector('[data-connect-hands]');
  if (!box) return;
  var SRC_L = box.getAttribute('data-hands-left'), SRC_R = box.getAttribute('data-hands-right');
  if (!SRC_L || !SRC_R) return;
  var PITCH = 200, EDGE = 0.03;
  var GROUP = 5, IN_SPREAD = .4, GROUP_IN = .05, STEP = .06, OUT_LEN = .5, OUT_FRAC = .55, OUT_SOFT = .08, SCROLL_EASE = .22, POP = .8,
    HIDE_R = 10 / 1512, HIDE_MIN = .25, HIDE_JIT = .45, FRAY_MIN = .015, FRAY_MAX = .09, FRAY_H = .14, FLOAT = .003;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  box.appendChild(cv);
  var gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true });
  if (!gl) return;

  var VS = [
    'attribute vec2 tg;attribute vec2 st;attribute vec4 mt;attribute vec2 of;',
    'uniform float tin;uniform float so;uniform float cellpx;uniform float asp;uniform float tou;',
    'varying float vr;varying float vw;varying float vs;varying float vdk;',
    'void main(){',
    ' float a=clamp((tin-mt.z)/' + GROUP_IN.toFixed(3) + ',0.,1.);',
    /* weggaan: omgekeerde volgorde van binnenkomen (tou = s sinds het begin, <0: niet) */
    ' if(tou>=0.)a*=1.-clamp((tou-(' + (IN_SPREAD - STEP).toFixed(3) + '-mt.z))/' + GROUP_IN.toFixed(3) + ',0.,1.);',
    ' float o=clamp((so*' + OUT_FRAC.toFixed(3) + '-mt.w)/' + OUT_SOFT.toFixed(3) + ',0.,1.);',
    ' float k=a*(1.-o);',
    ' k*=1.-of.x;',
    ' vec2 p=tg+st*(1.-k)+vec2(0.,mt.y*' + FLOAT.toFixed(4) + '*sin(tin*.9+mt.z*40.)*k);',
    ' gl_Position=vec4(p.x*2.-1.,1.-p.y/asp*2.,0.,1.);',
    ' float g=smoothstep(0.,1.,k);g*=1.+' + POP.toFixed(2) + '*sin(3.1416*g);',
    ' vdk=mt.x;vr=cellpx*(.10+.24*mt.x)*g;vw=cellpx*(.05+.10*mt.x)*g;',
    ' vs=2.*(vr+vw*.5)+3.;gl_PointSize=vs;}'
  ].join('\n');
  var FS = [
    'precision mediump float;uniform vec3 paper;varying float vr;varying float vw;varying float vs;varying float vdk;',
    'void main(){float dd=length(gl_PointCoord-.5)*vs;',
    ' float ring=smoothstep(vr-vw*.5-1.,vr-vw*.5,dd)*(1.-smoothstep(vr+vw*.5,vr+vw*.5+1.,dd));',
    ' float fill=(1.-smoothstep(vr-1.,vr,dd))*smoothstep(.82,1.,vdk);',
    ' float cov=max(ring,fill)*step(.25,vr);gl_FragColor=vec4(paper*cov,cov);}'
  ].join('\n');
  function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }
  var pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  var U = {};
  ['tin', 'so', 'cellpx', 'asp', 'paper', 'tou'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });

  /* de bolletjes: een 45°-raster over het vlak; per bolletje de donkerte van de handen op die plek */
  function rnd(a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }
  function noise(x, y) {
    var i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    var a = rnd(i, j), b = rnd(i + 1, j), c = rnd(i, j + 1), d = rnd(i + 1, j + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  function fbm(x, y) { var s = 0, a = .5; for (var i = 0; i < 4; i++) { s += a * noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 17; a *= .5; } return s; }
  function pixels(im) {
    var c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
    var x = c.getContext('2d'); x.drawImage(im, 0, 0);
    return { w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data };
  }
  function lum(p, u, v) {
    if (u < 0 || u >= 1 || v < 0 || v >= 1) return 1;
    var i = ((v * p.h | 0) * p.w + (u * p.w | 0)) * 4;
    return (p.d[i] * .299 + p.d[i + 1] * .587 + p.d[i + 2] * .114) / 255;
  }
  var asp = 1, count = 0, TG = null, OF = null, VE = null, ofBuf = null, STA = null, MTA = null, TIPS = [];
  function build(pl, pr2) {
    asp = pl.h / pl.w;
    var cell = 1 / PITCH, ca = Math.SQRT1_2, n = Math.ceil((1 + asp) * PITCH * .75) + 2;
    var tg = [], st = [], mt = [], gid = [];
    for (var qx = -n; qx < n; qx++) for (var qy = -n; qy < n; qy++) {
      var cx = qx + .5, cy = qy + .5;
      var X = .5 + ca * (cx - cy) * cell, Y = asp / 2 + ca * (cx + cy) * cell, v = Y / asp;
      if (X < 0 || X > 1 || v < 0 || v > 1) continue;
      var ll = lum(pl, X, v), lr = lum(pr2, X, v), l = Math.min(ll, lr);
      var dk = Math.min(1, Math.max(0, (1 - l - .32) * 1.6));
      if (dk < .03) continue;
      var ed = Math.min(X, 1 - X, v, 1 - v) + (fbm(X / asp * 5 + 9, v * 5 + 9) - .5) * .1;
      var fall = Math.min(1, Math.max(0, ed / EDGE)); fall = fall * fall * (3 - 2 * fall);
      dk *= .3 + .7 * fall;
      if (dk < .03 || rnd(qx + 4, qy + 4) >= fall * 1.25) continue;
      /* groepje: blokken van GROUP x GROUP in het raster, met grillige randen door ruis */
      var gx = Math.floor((qx + (fbm(qx * .13 + 3, qy * .13 + 7) - .5) * GROUP * 1.6) / GROUP);
      var gy = Math.floor((qy + (fbm(qx * .13 + 11, qy * .13 + 5) - .5) * GROUP * 1.6) / GROUP);
      var fr = rnd(qx * 2.9 + 6, qy * 1.3 + 8) < FRAY_MIN + (FRAY_MAX - FRAY_MIN) * (1 - dk) ? 1 : 0;
      var Yt = Y - fr * (.02 + rnd(qx + 21, qy + 3) * FRAY_H) * asp;
      tg.push(X, Yt);
      st.push(0, 0);
      mt.push(dk, fr, Math.floor(rnd(gx + 31, gy + 17) * IN_SPREAD / STEP) * STEP, .02 + rnd(gx * 1.3 + 5, gy * 2.1 + 9) * .98);
      gid.push(gx * 4096 + gy);
    }
    count = tg.length / 2;
    /* bovenrand van de handen per kolom (voor het e-maillabel): kleinste Y (breedte-eenheden) van niet-rafelende bolletjes */
    var top = new Float32Array(100).fill(asp);
    for (var j = 0; j < count; j++) if (mt[j * 4 + 1] === 0 && mt[j * 4] > .15) {
      var col = Math.min(99, Math.max(0, tg[j * 2] * 100 | 0));
      if (tg[j * 2 + 1] < top[col]) top[col] = tg[j * 2 + 1];
    }
    /* box.kerjaHandsTop(u0, u1): bovenrand van de handen tussen u0 en u1 (deel van de breedte), als deel van de hoogte */
    box.kerjaHandsTop = function (u0, u1) {
      var m = asp, a0 = Math.max(0, u0 * 100 | 0), a1 = Math.min(99, u1 * 100 | 0);
      for (var c = a0; c <= a1; c++) if (top[c] < m) m = top[c];
      return m / asp;
    };
    TG = new Float32Array(tg); OF = new Float32Array(tg.length); VE = new Float32Array(tg.length);
    STA = st; MTA = mt;
    /* vingertop (pixels in de foto's van 947 x 608): het eind van de wijsvinger van de rechterhand; het
       dichtstbijzijnde stevige bolletje */
    TIPS = [];
    [[452, 276]].forEach(function (q) {
      var ux = q[0] / pl.w, uy = q[1] / pl.h * asp, bi = -1, bd = 1e9;
      for (var j = 0; j < count; j++) {
        if (mt[j * 4 + 1] !== 0 || mt[j * 4] < .3) continue;
        var dx = tg[j * 2] - ux, dy = tg[j * 2 + 1] - uy, d = dx * dx + dy * dy;
        if (d < bd) { bd = d; bi = j; }
      }
      if (bi >= 0) {
        TIPS.push(bi);
        for (var g = 0; g < count; g++) if (gid[g] === gid[bi]) mt[g * 4 + 3] = 0;   /* dit groepje gaat als eerste weg */
      }
    });
    [['tg', tg, 2], ['st', st, 2], ['mt', mt, 4]].forEach(function (a) {
      var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a[1]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(pr, a[0]); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, a[2], gl.FLOAT, false, 0, 0);
    });
    ofBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ofBuf); gl.bufferData(gl.ARRAY_BUFFER, OF, gl.DYNAMIC_DRAW);
    var lo = gl.getAttribLocation(pr, 'of'); gl.enableVertexAttribArray(lo); gl.vertexAttribPointer(lo, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(U.asp, asp);
  }

  /* cursor: bolletjes binnen HIDE_R van de cursor verdwijnen meteen; HIDE_MIN tot HIDE_MIN + HIDE_JIT s nadat de cursor
     weg is, springen ze elk op hun eigen moment terug (OF[i] = 1: weg; VE[i]: tijd waarop het terugkomt) */
  var mx = -9, my = -9;
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    var r = box.getBoundingClientRect();
    mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.width;
  }, { passive: true });
  document.addEventListener('pointerleave', function () { mx = my = -9; });
  window.addEventListener('blur', function () { mx = my = -9; });
  function physics(dt, on) {
    if (!OF) return;
    var cx = on ? mx : -9, cy = on ? my : -9, R2 = HIDE_R * HIDE_R, changed = false;
    for (var i = 0, n = OF.length; i < n; i += 2) {
      var dx = TG[i] - cx, dy = TG[i + 1] - cy;
      if (dx * dx + dy * dy < R2) {
        VE[i] = t + HIDE_MIN + rnd(i * .37 + t * 13, i * .11) * HIDE_JIT;
        if (!OF[i]) { OF[i] = 1; changed = true; }
      } else if (OF[i] && t >= VE[i]) { OF[i] = 0; changed = true; }
    }
    if (changed) { gl.bindBuffer(gl.ARRAY_BUFFER, ofBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, OF); }
  }

  function paper() {
    var m = (getComputedStyle(box).color || '').match(/[\d.]+/g) || [234, 227, 218];
    gl.uniform3f(U.paper, m[0] / 255, m[1] / 255, m[2] / 255);
  }
  function size() {
    var r = box.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.max(1, Math.round(r.width * d)); cv.height = Math.max(1, Math.round(r.height * d));
    gl.viewport(0, 0, cv.width, cv.height); gl.uniform1f(U.cellpx, cv.width / PITCH);
  }
  /* scroll: 0 bovenaan, 1 als de pagina OUT_LEN van de hoogte van de handen is gescrold */
  function scrollTarget() {
    if (reduce) return 0;
    var y = window.scrollY || window.pageYOffset || 0, h = box.getBoundingClientRect().height || 1;
    return Math.min(1, Math.max(0, y / (h * OUT_LEN)));
  }
  var ready = false, played = false, vis = false, raf = 0, t = reduce ? 99 : 0, t0 = 0, so = 0, tou0 = 0;
  function draw() {
    if (!ready) return;
    paper();
    gl.uniform1f(U.tin, played ? t : -1); gl.uniform1f(U.so, so); gl.uniform1f(U.tou, tou0 ? t - tou0 : -1);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, count);
  }
  function loop(now) {
    raf = 0;
    if (!vis || document.hidden) return;
    if (!t0) t0 = now - t * 1000;
    var prev = t; t = (now - t0) / 1000;
    so += (scrollTarget() - so) * SCROLL_EASE;
    physics(Math.min(.033, Math.max(0, t - prev)), t > IN_SPREAD + GROUP_IN && so < .02);
    draw();
    raf = requestAnimationFrame(loop);
  }
  function run() { if (played && !reduce && vis && !document.hidden && !raf) { t0 = 0; raf = requestAnimationFrame(loop); } }
  function play() {
    if (played) return; played = true;
    if (reduce) { draw(); return; }
    t = 0; so = scrollTarget(); run();
  }
  /* vingertoppen voor het e-maillabel: box.kerjaHandsTips() geeft het aantal; box.kerjaHandsTip(n) de huidige plek
     van dat bolletje (px binnen de handen) en k: 1 = op zijn plek, 0 = weg (nog niet binnen of opgevlogen) */
  box.kerjaHandsTips = function () { return TIPS.length; };
  box.kerjaHandsTip = function (n) {
    if (!ready || !TIPS.length) return null;
    var j = TIPS[((n % TIPS.length) + TIPS.length) % TIPS.length], w = box.getBoundingClientRect().width;
    var a = played ? Math.min(1, Math.max(0, (t - MTA[j * 4 + 2]) / GROUP_IN)) : 0;
    var o = Math.min(1, Math.max(0, (so * OUT_FRAC - MTA[j * 4 + 3]) / OUT_SOFT));
    if (tou0) a *= 1 - Math.min(1, Math.max(0, (t - tou0 - (IN_SPREAD - STEP - MTA[j * 4 + 2])) / GROUP_IN));
    var k = a * (1 - o);
    return { x: (TG[j * 2] + STA[j * 2] * (1 - k)) * w, y: (TG[j * 2 + 1] + STA[j * 2 + 1] * (1 - k)) * w, k: k };
  };
  /* opnieuw binnenkomen (voor de preview / testen) */
  box.kerjaHandsReplay = function () { if (reduce || !ready) return; played = true; t = 0; t0 = 0; tou0 = 0; run(); };

  /* als eerste van de pagina: de pagina-overgang roept in() aan en wacht tot de handen staan (window.kerjaHero);
     out() laat ze weer verdwijnen voordat de volgende pagina komt */
  var want = false, seen = false, inDone = null;
  function go() {
    if (!(want && seen && ready) || played) return;
    play();
    var cb = inDone; inDone = null;
    if (cb) setTimeout(cb, reduce ? 0 : (IN_SPREAD + GROUP_IN) * 1000 + 50);
  }
  function heroIn(done) { want = true; inDone = done; go(); }
  function heroOut(done) {
    if (reduce || !ready || !played || !vis) { done(); return; }
    tou0 = t || .001; run();
    setTimeout(done, (IN_SPREAD + GROUP_IN) * 1000 + 50);
  }
  if (window.kerjaHero) window.kerjaHero.add({ in: heroIn, out: heroOut });
  else { want = true; }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis) { seen = true; go(); run(); } }).observe(box);
  } else seen = vis = true;
  document.addEventListener('visibilitychange', run);
  window.addEventListener('resize', function () { if (ready) { size(); draw(); } });
  window.addEventListener('pageshow', function (e) { if (e.persisted) draw(); });

  var ims = [], n = 0;
  [SRC_L, SRC_R].forEach(function (src, i) {
    var im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = function () {
      ims[i] = im;
      if (++n < 2) return;
      try { build(pixels(ims[0]), pixels(ims[1])); } catch (err) { return; }
      ready = true; size(); draw(); go();
    };
    im.src = src;
  });
})();

/* E-maillabel op Connect ([data-connect-mail] in de hero, over de hele hero, met de link a.connect-mail_label; de lijn
   en het kader maakt het script). Het label hangt aan het halftone-bolletje aan het eind van de wijsvinger van de
   rechterhand (script: handen op Connect, box.kerjaHandsTip).
   - schieten: als de pagina geladen is en de handen staan (WAIT s na kerja-built + load), schiet het label uit dat
     bolletje naar een willekeurige plek boven de handen (nooit eronder), op een veer die iets doorschiet.
   - zweven: daarna zweeft het label rustig rond die plek (FLOAT_X / FLOAT_Y rem).
   - cursor: komt de cursor binnen REACH rem van de vaste plek van het label, dan volgt het label de cursor; gaat de
     cursor verder dan REACH van die plek weg, dan laat het label meteen los en veert het terug.
   - scrollen naar beneden (meer dan BACK_AT van de hoogte van de handen): het label veert terug in het bolletje en
     verdwijnt; het bolletje vliegt mee omhoog met de halftone.
   - terugscrollen: eerst komt het bolletje terug op zijn plek; pas als het daar staat schiet het label er weer uit.
   - de lijn loopt van het bolletje naar de dichtstbijzijnde hoek van het label. */
(function () {
  var layer = document.querySelector('[data-connect-mail]'), hands = document.querySelector('[data-connect-hands]');
  if (!layer || !hands) return;
  var label = layer.querySelector('.connect-mail_label');
  if (!label) return;
  var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'connect-mail_lines'); svg.setAttribute('aria-hidden', 'true');
  var line = document.createElementNS(NS, 'line');
  svg.appendChild(line); layer.insertBefore(svg, layer.firstChild);
  var txt = label.textContent;
  label.innerHTML = '<div class="menu_cell-frame"></div><div class="menu_cell-dot is-tl"></div><div class="menu_cell-dot is-tr"></div>' +
    '<div class="menu_cell-dot is-bl"></div><div class="menu_cell-dot is-br"></div><span class="connect-mail_text"></span>';
  label.querySelector('.connect-mail_text').textContent = txt;
  var WAIT = .7, REACH = 25, FLOAT_X = .7, FLOAT_Y = .45, HZ = 2.2, DAMP = .42, FOLLOW_HZ = 3.2, FOLLOW_DAMP = .9;
  var BACK_AT = .02, BACK_HZ = 3, BACK_DAMP = .85, TOP_MIN = 9, GAP_ABOVE = 2.5, SIDE = 2.5;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function rem() { return parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; }
  var lw = 0, lh = 0, dot = { x: 0, y: 0, k: 0 }, home = { x: 0, y: 0 }, p = { x: 0, y: 0 }, v = { x: 0, y: 0 };
  var tip = 0, fx = Math.random(), fy = Math.random(), seedX = Math.random() * 6, seedY = Math.random() * 6;
  /* plek van het vinger-bolletje, binnen de laag */
  function readDot() {
    var q = hands.kerjaHandsTip ? hands.kerjaHandsTip(tip) : null;
    if (!q) return false;
    var L = layer.getBoundingClientRect(), H = hands.getBoundingClientRect();
    dot.x = H.left - L.left + q.x; dot.y = H.top - L.top + q.y; dot.k = q.k;
    return true;
  }
  /* vaste plek: willekeurig boven de handen; het hele label ligt boven de bovenrand van de handen */
  function measure() {
    var L = layer.getBoundingClientRect(), H = hands.getBoundingClientRect();
    lw = label.offsetWidth; lh = label.offsetHeight;
    var r = rem(), minY = TOP_MIN * r + lh / 2, minX = SIDE * r + lw / 2, maxX = L.width - SIDE * r - lw / 2;
    var best = null;
    for (var n = 0; n < 40; n++) {
      var x = minX + (maxX - minX) * (n ? Math.random() : fx), maxY = dot.y - GAP_ABOVE * r - lh / 2;
      if (hands.kerjaHandsTop) {
        var u0 = (x - lw / 2 - (H.left - L.left)) / H.width, u1 = (x + lw / 2 - (H.left - L.left)) / H.width;
        maxY = Math.min(maxY, H.top - L.top + H.height * hands.kerjaHandsTop(u0, u1) - GAP_ABOVE * r - lh / 2);
      }
      if (maxY >= minY) { best = { x: x, y: minY + (maxY - minY) * fy }; break; }
    }
    if (!best) best = { x: Math.min(maxX, Math.max(minX, dot.x + 12 * r)), y: minY };
    home.x = best.x; home.y = best.y;
  }
  var mx = -1e4, my = -1e4;
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    var L = layer.getBoundingClientRect(); mx = e.clientX - L.left; my = e.clientY - L.top;
  }, { passive: true });
  document.addEventListener('pointerleave', function () { mx = my = -1e4; });
  var state = 'wait', t = 0, last = 0, scale = 0, tucked = false;
  function near() {
    var dx = Math.max(Math.abs(mx - home.x) - lw / 2, 0), dy = Math.max(Math.abs(my - home.y) - lh / 2, 0);
    return Math.sqrt(dx * dx + dy * dy) <= REACH * rem();
  }
  function step(dt, tx, ty, hz, damp) {
    var w = 2 * Math.PI * hz;
    v.x += (w * w * (tx - p.x) - 2 * damp * w * v.x) * dt; v.y += (w * w * (ty - p.y) - 2 * damp * w * v.y) * dt;
    p.x += v.x * dt; p.y += v.y * dt;
  }
  function render() {
    label.style.opacity = scale > 0 ? 1 : 0;
    label.style.transform = 'translate(' + (p.x - lw / 2) + 'px,' + (p.y - lh / 2) + 'px) scale(' + scale + ')';
    var cx = p.x + (dot.x < p.x ? -1 : 1) * lw / 2 * scale, cy = p.y + (dot.y < p.y ? -1 : 1) * lh / 2 * scale;
    line.setAttribute('x1', dot.x); line.setAttribute('y1', dot.y); line.setAttribute('x2', cx); line.setAttribute('y2', cy);
    line.style.opacity = scale > 0 ? 1 : 0;
  }
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = last ? Math.min(.033, (now - last) / 1000) : 0; last = now; t += dt;
    if (state !== 'fly' || !readDot()) return;
    var hh = hands.getBoundingClientRect().height || 1, y = window.scrollY || window.pageYOffset || 0;
    if (!reduce && y > BACK_AT * hh) {
      tucked = true;
      step(dt, dot.x, dot.y, BACK_HZ, BACK_DAMP);
      var d = Math.sqrt((p.x - dot.x) * (p.x - dot.x) + (p.y - dot.y) * (p.y - dot.y));
      scale = Math.min(scale, d / (4 * rem())); if (scale < .02) scale = 0;
      render(); return;
    }
    if (tucked) {
      if (dot.k < .995) { scale = 0; render(); return; }   /* wacht tot het bolletje terug op zijn plek staat */
      tucked = false; p.x = dot.x; p.y = dot.y; v.x = v.y = 0; scale = 0;
    }
    scale = Math.min(1, scale + dt * 5);
    if (!reduce && near()) step(dt, mx, my, FOLLOW_HZ, FOLLOW_DAMP);
    else {
      var fxo = reduce ? 0 : Math.sin(t * .55 + seedX) * FLOAT_X * rem(), fyo = reduce ? 0 : Math.sin(t * .8 + seedY) * FLOAT_Y * rem();
      step(dt, home.x + fxo, home.y + fyo, HZ, DAMP);
    }
    render();
  }
  function launch() {
    if (!readDot() || dot.k < .99) { setTimeout(launch, 120); return; }   /* wacht tot het bolletje van de vinger er staat */
    measure(); p.x = dot.x; p.y = dot.y; v.x = v.y = 0; scale = 0; t = 0; tucked = false;
    if (reduce) { p.x = home.x; p.y = home.y; scale = 1; }
    state = 'fly'; render();
  }
  layer.kerjaMailReplay = function () {
    state = 'wait'; scale = 0; render();
    fx = Math.random(); fy = Math.random();
    setTimeout(launch, WAIT * 1000);
  };
  window.addEventListener('resize', function () { if (state !== 'fly' || !readDot()) return; var ox = home.x, oy = home.y; measure(); p.x += home.x - ox; p.y += home.y - oy; render(); });
  var loaded = document.readyState === 'complete', built = !!window.kerjaBuilt, timer = 0;
  function go() { if (loaded && built && !timer) timer = setTimeout(launch, (reduce ? 0 : WAIT) * 1000); }
  if (!loaded) window.addEventListener('load', function () { loaded = true; go(); }, { once: true });
  if (!built) window.addEventListener('kerja-built', function () { built = true; go(); }, { once: true });
  render(); go();
  requestAnimationFrame(frame);
})();

/* Connect en Process passen boven het menu: het menu staat vast onderin beeld. Ligt de onderkant van de tekst in
   de hero ([data-connect-hands] of [data-halftone-video] + .hero_intro) minder dan GAP rem boven de menuknop, dan
   schuiven halftone en tekst samen omhoog (--connect-shift op .section_hero, kerja.css), tot er GAP rem tussen zit.
   De halftone op Process schuift hooguit 3rem mee (kerja.css), anders loopt de tak over het logo. Alleen vanaf 992px. */
(function () {
  var hands = document.querySelector('.section_hero [data-connect-hands], .section_hero [data-halftone-video]');
  if (!hands) return;
  var hero = hands.closest('.section_hero') || hands.parentElement, intro = hero.querySelector('.hero_intro');
  if (!intro) return;
  var GAP = 5.625; // rem (90px op 1512)
  function rem() { return parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; }
  function menuTop() {
    var menu = document.querySelector('.menu_component');
    if (!menu) return window.innerHeight;
    var best = null;
    Array.prototype.forEach.call(menu.querySelectorAll('.menu_cell-frame'), function (f) {
      var r = (f.parentElement || f).getBoundingClientRect();
      if (r.height && (!best || r.bottom > best.bottom)) best = r;
    });
    return best ? best.top : menu.getBoundingClientRect().top;
  }
  function fit() {
    if (!window.matchMedia('(min-width: 992px)').matches) { hero.style.removeProperty('--connect-shift'); return; }
    hero.style.setProperty('--connect-shift', '0px');
    var y = window.scrollY || window.pageYOffset || 0;
    var bottom = intro.getBoundingClientRect().bottom + y, limit = menuTop() + y - GAP * rem();
    var shift = Math.max(0, bottom - limit);
    hero.style.setProperty('--connect-shift', shift.toFixed(1) + 'px');
  }
  fit();
  window.addEventListener('load', fit);
  window.addEventListener('kerja-built', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  var rt = 0; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(fit, 80); });
})();

/* Halftone-video in de hero ([data-halftone-video] met data-src: een grijze video waarin licht = bolletje; pagina Process).
   Zelfde halftone als de handen op Connect: een 45°-raster van PITCH bolletjes over de breedte, ringen die bij een
   donkere plek groter worden en vanaf .82 gevuld zijn, in de tekstkleur van het vlak (var(--light)).
   De bron is vooraf bewerkt (media/process-monarch.mp4): oranje en lichte delen van de vlindervideo zijn licht,
   de groene achtergrond is donker. Zo rekent de browser alleen de bolletjes.
   Gedrag gelijk aan Connect:
   - verschijnen: per grillig groepje van ongeveer GROUP bij GROUP bolletjes, schokkerig in stappen van STEP s
     binnen IN_SPREAD s; elk groepje springt in GROUP_IN s op. Dan start de video; die speelt één keer en blijft
     op het laatste beeld staan (de vlinder zit op de tak).
   - cursor: bolletjes binnen HIDE_R rem (10px op 1512) van het spoor van de cursor verdwijnen en springen HIDE_MIN
     tot HIDE_MIN + HIDE_JIT s later elk op een eigen moment terug.
   - scrollen: schuift de hero naar boven, dan verdwijnt groepje voor groepje een deel (OUT_FRAC) van de bolletjes,
     over OUT_LEN van de hoogte van het vlak; terugscrollen laat ze terugkomen.
   - rafels: een deel van de bolletjes (FRAY_MIN tot FRAY_MAX, meer aan de lichte randen van het onderwerp) haalt zijn
     plek niet en zweeft tot FRAY_H van de hoogte erboven, licht deinend (FLOAT van de breedte). Ze volgen de video.
     Tweede tekenronde met losse punten; werkt alleen als de browser textures in de vertex shader kan lezen.
   - data-repeat: dezelfde video herhaalt eindeloos; vlak voor het eind gaat het beeld groepje voor groepje
     (SWAP_SPREAD s) over naar het begin van een tweede exemplaar, zodat hij nooit abrupt stopt en opnieuw begint.
   - lus (data-loop, met eigen uitsnede data-loop-zoom en data-loop-focus; optioneel): als de eerste video klaar is, gaat het beeld groepje voor groepje over (schokkerig, in
     stappen van STEP s binnen SWAP_SPREAD s) naar een tweede video, die daarna eindeloos herhaalt.
   - volgorde: als eerste van de pagina (de pagina-overgang roept de opbouw aan via window.kerjaHero en bouwt de rest
     pas daarna op); bij vertrek verdwijnen de groepjes in omgekeerde volgorde, na de rest en voor de volgende pagina.
   Reduced motion: meteen het laatste beeld (met data-loop: het eerste beeld van de lus), geen opbouw, geen cursorspoor en geen scrolleffect.
   Lukt WebGL of de video niet, dan blijft het vlak leeg.
   Meer vlakken per pagina mogen (elk een eigen canvas). Buiten de hero, zoals in de footer:
   - data-start="view": bouwt op zodra het vlak echt in beeld is (ook als de vaste footer onder de pagina vandaan
     komt), los van de pagina-overgang, en zonder scrolleffect;
   - data-pitch: aantal bolletjes over de breedte (standaard 200; een klein vlak krijgt er minder);
     data-pitch-small: idem onder 768px, zodat de bolletjes op een telefoon even groot blijven;
   - data-video-loop: de video zelf herhaalt (een naadloze lus, zoals media/process-monarch-loop.mp4). */
(function () {
  /* data-src en data-loop mogen relatief zijn: dan vanaf de map van dit script (dezelfde jsDelivr-tag) */
  var here = (document.currentScript && document.currentScript.src) || location.href;
  function url(a) { return new URL(a, here).href; }
  [].slice.call(document.querySelectorAll('[data-halftone-video]')).forEach(halftone);
  function halftone(box) {
  var VIEW = box.getAttribute('data-start') === 'view';
  var PITCH0 = parseFloat(box.getAttribute('data-pitch')) || 200, PITCH_S = parseFloat(box.getAttribute('data-pitch-small')) || PITCH0, PITCH = PITCH0, EDGE = 0.03, LO = 0.63, GAIN = 2.0;
  /* inzoomen: data-zoom (1 = hele beeld) rond data-focus "x y" (0-1, vanaf linksboven); de bolletjes houden hun maat */
  var ZOOM = [parseFloat(box.getAttribute('data-zoom')) || 1].concat((box.getAttribute('data-focus') || '.5 .5').split(/\s+/).map(parseFloat));
  /* de lus heeft een eigen uitsnede: data-loop-zoom en data-loop-focus (standaard die van de eerste video) */
  var ZOOM2 = [parseFloat(box.getAttribute('data-loop-zoom')) || ZOOM[0]].concat((box.getAttribute('data-loop-focus') || (ZOOM[1] + ' ' + ZOOM[2])).split(/\s+/).map(parseFloat));
  var GROUP = 5, IN_SPREAD = .4, STEP = .06, GROUP_IN = .05, POP = .8;
  var HIDE_R = 0.625, HIDE_MIN = .25, HIDE_JIT = .45, TRAIL = 32;
  var OUT_LEN = .5, OUT_FRAC = .55, OUT_SOFT = .08, SCROLL_EASE = .22;
  var SWAP_SPREAD = .8;   // s, overgang naar de lus
  var FRAY_MIN = .015, FRAY_MAX = .09, FRAY_H = .14, FLOAT = .003;   // rafels, gelijk aan Connect
  var hover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  var f = function (x) { return x.toFixed(4); };
  var FS = [
    'precision highp float;',
    'uniform sampler2D tc;uniform vec3 paper;uniform vec2 res;uniform float cellpx;uniform vec3 zm;uniform sampler2D tc2;uniform float sw;uniform vec3 zm2;uniform float tou;',
    'uniform float tin;uniform float so;uniform vec3 tr[' + TRAIL + '];uniform int trn;uniform float hr;varying vec2 v;',
    'float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}',
    'float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
    'float fbm(vec2 q){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(q);q=q*2.03+17.;a*=.5;}return s;}',
    /* bron: eerste video of de lus, per groepje omgeschakeld (sw = tijd sinds de overgang begon, <0: nog niet) */
    'float src(vec2 ci,vec2 cc){vec2 g=floor((ci+(vec2(fbm(ci*.13+3.),fbm(ci*.13+7.))-.5)*' + (GROUP * 1.6).toFixed(2) + ')/' + GROUP.toFixed(1) + ');float at=floor(h(g+57.)*' + f(SWAP_SPREAD / STEP) + ')*' + f(STEP) + ';return sw>=at?texture2D(tc2,clamp(zm2.xy+(cc-zm2.xy)/zm2.z,0.,1.)).r:texture2D(tc,clamp(zm.xy+(cc-zm.xy)/zm.z,0.,1.)).r;}',
    'void main(){vec2 px=(v-.5)*res;float cell=max(cellpx,1.);float ca=.7071;mat2 R=mat2(ca,-ca,ca,ca);mat2 Ri=mat2(ca,ca,-ca,ca);',
    '  vec2 ci=floor(R*px/cell)+.5;vec2 cpx=Ri*ci*cell;float aa=1.2/cell;vec2 fr=R*(px-cpx)/cell;vec2 cc=cpx/res+.5;',
    '  float t=src(ci,cc);float dk=clamp((t-' + f(LO) + ')*' + f(GAIN) + ',0.,1.);',
    /* rafel: dit bolletje zweeft elders (tweede tekenronde) */
    '  if(h(ci*vec2(2.9,1.3)+vec2(6.,8.))<' + f(FRAY_MIN) + '+' + f(FRAY_MAX - FRAY_MIN) + '*(1.-dk))dk=0.;',
    /* rand: over de buitenste EDGE lopen de bolletjes grillig uit, zoals bij de handen */
    '  vec2 cq=vec2(cc.x*res.x/res.y,cc.y);float ed=min(min(cc.x,1.-cc.x),min(cc.y,1.-cc.y))+(fbm(cq*5.+9.)-.5)*.1;',
    '  float fall=smoothstep(0.,' + f(EDGE) + ',ed);dk*=mix(.3,1.,fall);float keep=step(h(ci+4.),fall*1.25);',
    /* groepje en zijn moment van verschijnen (stappen van STEP s) */
    '  vec2 g=floor((ci+(vec2(fbm(ci*.13+3.),fbm(ci*.13+7.))-.5)*' + (GROUP * 1.6).toFixed(2) + ')/' + GROUP.toFixed(1) + ');',
    '  float at=floor(h(g+31.)*' + f(IN_SPREAD / STEP) + ')*' + f(STEP) + ';',
    '  float k=clamp((tin-at)/' + f(GROUP_IN) + ',0.,1.);float gk=smoothstep(0.,1.,k);gk*=1.+' + f(POP) + '*sin(3.1416*gk);',
    '  gk*=1.-clamp((so*' + f(OUT_FRAC) + '-(.02+h(g*1.3+5.)*.98))/' + f(OUT_SOFT) + ',0.,1.);',
    '  if(tou>=0.)gk*=1.-clamp((tou-(' + f(IN_SPREAD - STEP) + '-at))/' + f(GROUP_IN) + ',0.,1.);',
    '  float dl=' + f(HIDE_MIN) + '+h(ci+3.7)*' + f(HIDE_JIT) + ';',
    '  for(int i=0;i<' + (TRAIL - 1) + ';i++){if(i>=trn-1)break;vec3 a=tr[i];vec3 b=tr[i+1];vec2 ab=b.xy-a.xy;',
    '    float s=clamp(dot(cpx-a.xy,ab)/max(dot(ab,ab),.0001),0.,1.);',
    '    if(length(cpx-a.xy-ab*s)<hr&&mix(a.z,b.z,s)<dl){gk=0.;break;}}',
    '  float rad=(.10+.24*dk)*gk;float wid=(.05+.10*dk)*gk;float dd=length(fr);',
    '  float ring=smoothstep(rad-wid*.5-aa,rad-wid*.5,dd)*(1.-smoothstep(rad+wid*.5,rad+wid*.5+aa,dd));',
    '  float fill=(1.-smoothstep(rad-aa,rad,dd))*smoothstep(.82,1.,dk);',
    '  float cov=max(ring,fill)*step(.03,dk)*keep*step(.001,gk);',
    '  gl_FragColor=vec4(paper*cov,cov);}'
  ].join('\n');
  /* rafels: elk rastervakje is een punt; alleen de rafels krijgen een maat, de rest valt weg (grootte 0) */
  var VSF = [
    'precision highp float;attribute vec2 ci;uniform sampler2D tc;uniform vec2 res;uniform float cellpx;uniform vec3 zm;uniform sampler2D tc2;uniform float sw;uniform vec3 zm2;uniform float tou;',
    'uniform float tin;uniform float so;uniform vec3 tr[' + TRAIL + '];uniform int trn;uniform float hr;',
    'varying float vr;varying float vw;varying float vs;varying float vdk;',
    'float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}',
    'float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
    'float fbm(vec2 q){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(q);q=q*2.03+17.;a*=.5;}return s;}',
    /* bron: eerste video of de lus, per groepje omgeschakeld (sw = tijd sinds de overgang begon, <0: nog niet) */
    'float src(vec2 ci,vec2 cc){vec2 g=floor((ci+(vec2(fbm(ci*.13+3.),fbm(ci*.13+7.))-.5)*' + (GROUP * 1.6).toFixed(2) + ')/' + GROUP.toFixed(1) + ');float at=floor(h(g+57.)*' + f(SWAP_SPREAD / STEP) + ')*' + f(STEP) + ';return sw>=at?texture2D(tc2,clamp(zm2.xy+(cc-zm2.xy)/zm2.z,0.,1.)).r:texture2D(tc,clamp(zm.xy+(cc-zm.xy)/zm.z,0.,1.)).r;}',
    'void main(){float cell=max(cellpx,1.);float ca=.7071;mat2 Ri=mat2(ca,ca,-ca,ca);vec2 cpx=Ri*ci*cell;vec2 cc=cpx/res+.5;',
    '  float dk=clamp((src(ci,cc)-' + f(LO) + ')*' + f(GAIN) + ',0.,1.);',
    '  vec2 cq=vec2(cc.x*res.x/res.y,cc.y);float ed=min(min(cc.x,1.-cc.x),min(cc.y,1.-cc.y))+(fbm(cq*5.+9.)-.5)*.1;',
    '  float fall=smoothstep(0.,' + f(EDGE) + ',ed);dk*=mix(.3,1.,fall);float keep=step(h(ci+4.),fall*1.25);',
    '  float fr=step(h(ci*vec2(2.9,1.3)+vec2(6.,8.)),' + f(FRAY_MIN) + '+' + f(FRAY_MAX - FRAY_MIN) + '*(1.-dk))*step(.03,dk)*keep;',
    '  vec2 g=floor((ci+(vec2(fbm(ci*.13+3.),fbm(ci*.13+7.))-.5)*' + (GROUP * 1.6).toFixed(2) + ')/' + GROUP.toFixed(1) + ');',
    '  float at=floor(h(g+31.)*' + f(IN_SPREAD / STEP) + ')*' + f(STEP) + ';',
    '  float k=clamp((tin-at)/' + f(GROUP_IN) + ',0.,1.);float gk=smoothstep(0.,1.,k);gk*=1.+' + f(POP) + '*sin(3.1416*gk);',
    '  gk*=1.-clamp((so*' + f(OUT_FRAC) + '-(.02+h(g*1.3+5.)*.98))/' + f(OUT_SOFT) + ',0.,1.);',
    '  if(tou>=0.)gk*=1.-clamp((tou-(' + f(IN_SPREAD - STEP) + '-at))/' + f(GROUP_IN) + ',0.,1.);',
    /* omhoog (y omhoog) en licht deinend */
    '  vec2 p=cpx+vec2(0.,(.02+h(ci+vec2(21.,3.))*' + f(FRAY_H) + ')*res.y+' + f(FLOAT) + '*res.x*sin(tin*.9+h(g+31.)*40.));',
    '  float dl=' + f(HIDE_MIN) + '+h(ci+3.7)*' + f(HIDE_JIT) + ';',
    '  for(int i=0;i<' + (TRAIL - 1) + ';i++){if(i>=trn-1)break;vec3 a=tr[i];vec3 b=tr[i+1];vec2 ab=b.xy-a.xy;',
    '    float s=clamp(dot(p-a.xy,ab)/max(dot(ab,ab),.0001),0.,1.);',
    '    if(length(p-a.xy-ab*s)<hr&&mix(a.z,b.z,s)<dl){gk=0.;break;}}',
    '  gk*=fr;vdk=dk;vr=cell*(.10+.24*dk)*gk;vw=cell*(.05+.10*dk)*gk;vs=gk>.001?2.*(vr+vw*.5)+3.:0.;',
    '  gl_Position=vec4(p/(res*.5),0.,1.);gl_PointSize=vs;}'
  ].join('\n');
  var FSF = [
    'precision mediump float;uniform vec3 paper;varying float vr;varying float vw;varying float vs;varying float vdk;',
    'void main(){float dd=length(gl_PointCoord-.5)*vs;',
    '  float ring=smoothstep(vr-vw*.5-1.,vr-vw*.5,dd)*(1.-smoothstep(vr+vw*.5,vr+vw*.5+1.,dd));',
    '  float fill=(1.-smoothstep(vr-1.,vr,dd))*smoothstep(.82,1.,vdk);',
    '  float cov=max(ring,fill)*step(.25,vr);gl_FragColor=vec4(paper*cov,cov);}'
  ].join('\n');
  function rgb(str, fb) {
    var m = (str || '').match(/[\d.]+/g);
    if (m && m.length >= 3 && str.indexOf('rgb') > -1) return [m[0] / 255, m[1] / 255, m[2] / 255];
    var hx = (str || '').trim().replace('#', '');
    if (/^[0-9a-f]{6}$/i.test(hx)) return [parseInt(hx.slice(0, 2), 16) / 255, parseInt(hx.slice(2, 4), 16) / 255, parseInt(hx.slice(4, 6), 16) / 255];
    return fb;
  }
  function remPx() { return parseFloat(getComputedStyle(root).fontSize) || 16; }

  var cv = document.createElement('canvas');
  cv.className = 'halftone-video_canvas';
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  var gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: true });
  if (!gl) return;
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  var pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  var al = gl.getAttribLocation(pr, 'a');
  var quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var NAMES = ['tc', 'paper', 'res', 'cellpx', 'tin', 'so', 'tr', 'trn', 'hr', 'zm'];
  var U = {};
  NAMES.forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
  gl.uniform1i(U.tc, 0);
  /* rafels: eigen programma met punten (alleen als de vertex shader textures mag lezen) */
  var pf = null, UF = {}, cells = gl.createBuffer(), ncell = 0, alf = -1;
  if (gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) > 0) {
    pf = gl.createProgram();
    gl.attachShader(pf, sh(gl.VERTEX_SHADER, VSF));
    gl.attachShader(pf, sh(gl.FRAGMENT_SHADER, FSF));
    gl.linkProgram(pf);
    if (!gl.getProgramParameter(pf, gl.LINK_STATUS)) pf = null;
    else {
      gl.useProgram(pf);
      NAMES.forEach(function (k) { UF[k] = gl.getUniformLocation(pf, k); });
      gl.uniform1i(UF.tc, 0);
      alf = gl.getAttribLocation(pf, 'ci');
      gl.useProgram(pr);
    }
  }
  /* alle rastervakjes (45°) over het vlak, als middelpunten in rastermaat */
  function buildCells() {
    if (!pf) return;
    var cell = cv.width / PITCH, ca = Math.SQRT1_2, w2 = cv.width / 2, h2 = cv.height / 2 + FRAY_H * cv.height;
    var m = Math.ceil((w2 + h2) * ca / cell) + 2, out = [];
    for (var a = -m; a <= m; a++) for (var b = -m; b <= m; b++) {
      var x = ca * ((a + .5) - (b + .5)) * cell, y = ca * ((a + .5) + (b + .5)) * cell;   // gelijk aan Ri in de shader
      if (Math.abs(x) <= cv.width / 2 + cell && y >= -cv.height / 2 - FRAY_H * cv.height - cell && y <= cv.height / 2 + cell) out.push(a + .5, b + .5);
    }
    ncell = out.length / 2;
    gl.bindBuffer(gl.ARRAY_BUFFER, cells);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW);
  }
  function mkTex(unit) {
    var t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 1, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, new Uint8Array([0]));
    return t;
  }
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  var tx = mkTex(0), tx2 = mkTex(1);
  [[pr, U], [pf, UF]].forEach(function (a) { if (!a[0]) return; gl.useProgram(a[0]); gl.uniform1i(gl.getUniformLocation(a[0], 'tc'), 0); gl.uniform1i(gl.getUniformLocation(a[0], 'tc2'), 1); a[1].sw = gl.getUniformLocation(a[0], 'sw'); a[1].zm2 = gl.getUniformLocation(a[0], 'zm2'); a[1].tou = gl.getUniformLocation(a[0], 'tou'); });
  gl.useProgram(pr);

  function mkVid(src, loop) {
    var v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.loop = !!loop;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.crossOrigin = 'anonymous'; v.preload = 'auto';
    v.src = src;
    return v;
  }
  var vid = mkVid(url(box.getAttribute('data-src') || 'media/process-monarch.mp4'), box.hasAttribute('data-video-loop'));
  /* data-repeat: dezelfde video steeds opnieuw, met een overgang per groepje van het eind naar het begin (About) */
  var REPEAT = box.hasAttribute('data-repeat');
  var loopSrc = REPEAT ? (box.getAttribute('data-src') || 'media/process-monarch.mp4') : box.getAttribute('data-loop');
  var vid2 = loopSrc ? mkVid(url(loopSrc), !REPEAT) : null;
  if (vid2) vid2.load();
  var tou0 = 0, prepared = false, want = false, began = false, inDone = null;   // opbouw en afbouw via de pagina-overgang
  var sw = -1, sw0 = 0, playing2 = false;   // overgang naar de lus: s sinds begin, <0 = nog niet

  var dpr = Math.min(2, window.devicePixelRatio || 1);
  var hasFrame = false, t0 = 0, tin = reduce ? 9 : 0, started = false, playing = false;
  var trail = [], TR = new Float32Array(TRAIL * 3), so = 0, soGoal = 0, raf = 0;
  function size() {
    PITCH = window.innerWidth < 768 ? PITCH_S : PITCH0;
    var r = box.getBoundingClientRect();
    cv.width = Math.max(1, Math.round(r.width * dpr));
    cv.height = Math.max(1, Math.round(r.height * dpr));
    gl.viewport(0, 0, cv.width, cv.height);
    buildCells();
  }
  function put(unit, v) {
    try { gl.activeTexture(gl.TEXTURE0 + unit); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, v); return true; } catch (e) { return false; }
  }
  function upload() { if (put(0, vid)) hasFrame = true; }
  function upload2() { if (vid2 && vid2.readyState >= 2) put(1, vid2); }
  function draw() {
    if (!hasFrame) return;
    var paper = rgb(getComputedStyle(box).color, [.918, .89, .855]);
    var now = performance.now(), w2 = cv.width / dpr / 2, h2 = cv.height / dpr / 2, n = Math.min(TRAIL, trail.length);
    for (var i = 0; i < n; i++) {
      var q = trail[trail.length - n + i];
      TR[i * 3] = (q.x - w2) * dpr; TR[i * 3 + 1] = (h2 - q.y) * dpr; TR[i * 3 + 2] = (now - q.t) / 1000;
    }
    function set(P, u) {
      gl.useProgram(P);
      gl.uniform3fv(u.paper, paper); gl.uniform2f(u.res, cv.width, cv.height); gl.uniform1f(u.cellpx, cv.width / PITCH);
      gl.uniform1f(u.tin, tin); gl.uniform1f(u.so, so); gl.uniform3f(u.zm, ZOOM[1], 1 - ZOOM[2], ZOOM[0]); gl.uniform1f(u.sw, sw); gl.uniform1f(u.tou, tou0 ? (performance.now() - tou0) / 1000 : -1); gl.uniform3f(u.zm2, ZOOM2[1], 1 - ZOOM2[2], ZOOM2[0]);
      gl.uniform3fv(u.tr, TR); gl.uniform1i(u.trn, n); gl.uniform1f(u.hr, HIDE_R * remPx() * dpr);
    }
    /* 1: het raster op zijn plek */
    set(pr, U);
    gl.disable(gl.BLEND);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(al);
    gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disableVertexAttribArray(al);
    /* 2: de rafels erboven */
    if (pf && ncell) {
      set(pf, UF);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindBuffer(gl.ARRAY_BUFFER, cells);
      gl.enableVertexAttribArray(alf);
      gl.vertexAttribPointer(alf, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.POINTS, 0, ncell);
      gl.disableVertexAttribArray(alf);
    }
  }
  function scrollGoal() {
    if (reduce || VIEW) return 0;
    var r = box.getBoundingClientRect(), y = window.scrollY || window.pageYOffset || 0;
    return Math.min(1, Math.max(0, y / ((r.height || 1) * OUT_LEN)));
  }
  /* zichtbaar: alleen tekenen als het vlak in beeld is */
  var vis = true;
  if (VIEW) vis = false;
  else if (window.IntersectionObserver) new IntersectionObserver(function (e) { vis = e[0].isIntersecting; if (vis) kick(); }).observe(box);
  function loop(now) {
    raf = 0;
    if (started && !reduce) tin = (now - t0) / 1000;
    var maxAge = (HIDE_MIN + HIDE_JIT) * 1000 + 50;
    while (trail.length && now - trail[0].t > maxAge) trail.shift();
    so += (soGoal - so) * SCROLL_EASE; if (Math.abs(soGoal - so) < .001) so = soGoal;
    if (playing) upload();
    if (playing2) upload2();
    if (sw >= 0 && sw < 9) { sw = Math.max(0, (now - sw0) / 1000); if (sw > SWAP_SPREAD + .1) { sw = 9; if (REPEAT) flip(); } }
    /* herhalen: SWAP_SPREAD + LEAD s voor het eind begint de overgang naar het begin van de tweede video */
    if (REPEAT && playing && sw < 0 && !swapping && vid.duration && vid.currentTime >= vid.duration - SWAP_SPREAD - LEAD) toLoop();
    if (vis) draw();
    var building = started && tin < IN_SPREAD + GROUP_IN + .3;
    if (vis && (playing || playing2 || building || trail.length || so !== soGoal || tou0 || (pf && !reduce && started))) raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }

  /* klaarzetten zodra de video kan: canvas erin, nog niets te zien; de opbouw start pas als de pagina-overgang
     erom vraagt (window.kerjaHero: als eerste van de pagina) */
  function prepare() {
    if (prepared) return;
    prepared = true;
    box.appendChild(cv);
    size();
    so = soGoal = scrollGoal();
    if (reduce) {
      /* meteen het laatste beeld, of met een lus het eerste beeld daarvan */
      started = true;
      if (vid2) { var first = function () { upload(); upload2(); sw = 9; draw(); }; if (vid2.readyState >= 2) first(); else vid2.addEventListener('loadeddata', first, { once: true }); vid.addEventListener('loadeddata', first, { once: true }); }
      else {
        var last = function () { upload(); draw(); };
        vid.addEventListener('seeked', last, { once: true });
        vid.currentTime = Math.max(0, (vid.duration || 6) - .05);
      }
      go();
      return;
    }
    upload();
    go();
  }
  function go() {
    if (!(want && prepared) || began) return;
    began = true;
    var cb = inDone; inDone = null;
    if (reduce) { if (cb) cb(); return; }
    started = true;
    t0 = performance.now(); tin = 0;
    var p = vid.play();
    playing = true;
    if (p && p.catch) p.catch(function () { playing = false; });
    kick();
    if (cb) setTimeout(cb, (IN_SPREAD + GROUP_IN) * 1000 + 50);
  }
  function heroIn(done) { want = true; inDone = done; go(); }
  function heroOut(done) {
    if (reduce || !began || !vis) { done(); return; }
    tou0 = performance.now(); kick();
    setTimeout(done, (IN_SPREAD + GROUP_IN) * 1000 + 50);
  }
  if (VIEW) {
    /* in beeld: het midden van het vlak is zichtbaar en niet bedekt door de pagina (de vaste footer ligt eronder) */
    /* ook zichtbaarheid: zolang de pagina over de vaste footer ligt, tekent de halftone niet */
    var seen = function () {
      var r = box.getBoundingClientRect(), y = Math.min(window.innerHeight - 1, Math.max(0, r.top + r.height / 2));
      var e = (r.bottom > 0 && r.top < window.innerHeight && r.width) ? document.elementFromPoint(r.left + r.width / 2, y) : null;
      var area = box.closest('.section_footer') || box.parentElement || box;
      var open = !!(e && (area.contains(e) || e === box));
      if (open !== vis) { vis = open; if (vis) kick(); }
      if (open && !want) { want = true; go(); }
    };
    window.addEventListener('scroll', seen, { passive: true });
    window.addEventListener('resize', seen);
    window.addEventListener('load', seen);
    setTimeout(seen, 400);
  }
  else if (window.kerjaHero) window.kerjaHero.add({ in: heroIn, out: heroOut });
  else want = true;
  /* herhalen: na de overgang wisselen de twee video's van rol; de vorige gaat terug naar het begin */
  var LEAD = .15, swapping = false;
  function flip() {
    var a = vid; vid = vid2; vid2 = a;
    upload();
    sw = -1; swapping = false; playing = true; playing2 = false;
    try { vid2.pause(); vid2.currentTime = 0; } catch (e) { }
  }
  /* eerste video klaar: met een lus groepje voor groepje over naar de lus, die blijft herhalen */
  function toLoop() {
    if (!vid2 || reduce) return;
    if (REPEAT) { swapping = true; try { vid2.currentTime = 0; } catch (e) { } }
    var p = vid2.play();
    if (p && p.catch) p.catch(function () { playing2 = false; });
    playing2 = true;
    var go = function () { upload2(); sw0 = performance.now(); sw = 0; kick(); };
    if (vid2.readyState >= 2) go(); else vid2.addEventListener('playing', go, { once: true });
  }
  vid.addEventListener('ended', function () { if (REPEAT) return; upload(); playing = false; toLoop(); kick(); });
  vid.addEventListener('loadeddata', prepare, { once: true });
  vid.load();

  window.addEventListener('scroll', function () { var g = scrollGoal(); if (g !== soGoal || so !== g) { soGoal = g; kick(); } }, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(function () { if (prepared) { size(); draw(); } }).observe(box);
  if (hover && !reduce) {
    var hero = box.closest('.section_hero, .section_footer') || box.parentElement;
    hero.addEventListener('mousemove', function (e) {
      var r = box.getBoundingClientRect();
      trail.push({ x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() });
      if (trail.length > TRAIL) trail.shift();
      kick();
    });
  }
  box.kerjaHalftoneReplay = function () {
    if (reduce) return;
    if (vid2) { vid2.pause(); vid2.currentTime = 0; playing2 = false; }
    sw = -1; tou0 = 0;
    vid.currentTime = 0; t0 = performance.now(); tin = 0;
    var p = vid.play(); playing = true; if (p && p.catch) p.catch(function () { playing = false; });
    kick();
  };
  }
})();

/* Hero-parallax: de halftone in de hero schuift bij scrollen langzamer omhoog dan de rest van de pagina.
   Geldt voor elke halftone in een hero: [data-connect-hands] (Connect), [data-halftone-video] (Process) en
   [data-hero-parallax] (toekomstige pagina's: zet dat attribuut op het vlak). RATE is het deel van de scroll dat
   het vlak terugzakt: .4 = het beweegt met 60% van de scrollsnelheid. Per vlak aan te passen met
   data-parallax="0.3". Werkt via transform, los van translate (de verschuiving boven het menu), zodat beide samen
   gaan. Alleen zolang de hero in beeld is; reduced motion: geen parallax. */
(function () {
  var RATE = .4;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var els = [].slice.call(document.querySelectorAll('.section_hero [data-connect-hands], .section_hero [data-halftone-video], .section_hero [data-hero-parallax]'));
  if (!els.length) return;
  var items = els.map(function (el) {
    var r = parseFloat(el.getAttribute('data-parallax'));
    el.style.willChange = 'transform';
    return { el: el, rate: isNaN(r) ? RATE : r, hero: el.closest('.section_hero') };
  });
  var raf = 0;
  function apply() {
    raf = 0;
    var y = window.scrollY || window.pageYOffset || 0;
    items.forEach(function (it) {
      var h = it.hero ? it.hero.offsetTop + it.hero.offsetHeight : Infinity;
      var s = Math.max(0, Math.min(y, h));
      it.el.style.transform = s ? 'translate3d(0,' + (s * it.rate).toFixed(1) + 'px,0)' : '';
    });
  }
  function kick() { if (!raf) raf = requestAnimationFrame(apply); }
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', kick);
  apply();
})();
