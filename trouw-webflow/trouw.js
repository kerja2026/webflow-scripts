/* =============================================================
   PRAKTIJK TROUW — SCRIPT
   Smooth scroll, scrollbalk, header, mobiel menu, paginatransitie,
   preloader, hero-kaarten, intro, specialisaties, schuivende secties, achtergrond, parallax
   en footer. Geladen met defer, na ScrollTrigger, SplitText en Lenis.
   GSAP zelf laadt Webflow al (voor de Webflow-interacties); de
   plugins in de footer moeten dezelfde versie hebben.
   ============================================================= */
(function () {
  'use strict';
  var html = document.documentElement;

  if (!window.gsap || !window.ScrollTrigger) {
    html.classList.remove('js-anim', 'is-transitioning', 'is-preloading');
    return;
  }
  gsap.registerPlugin(ScrollTrigger, SplitText);

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lenis = null;
  var header = document.querySelector('.navbar_component');
  var small = window.matchMedia('(max-width: 991px)');
  var exists = function (sel) { return document.querySelector(sel) !== null; };

  var stuckHeight = function () {
    if (!header) return 0;
    /* Tablet en mobiel: vast bovenaan, --header-hide schuift eruit */
    if (small.matches) {
      var hs = getComputedStyle(header);
      return header.offsetHeight - parseFloat(hs.getPropertyValue('--header-hide') || 0) * parseFloat(hs.fontSize);
    }
    return header.offsetHeight + parseFloat(getComputedStyle(header).top || 0);
  };

  var scrollToHash = function (hash) {
    var target = hash && hash.length > 1 ? document.querySelector(hash) : null;
    if (!target) return false;
    if (lenis) lenis.scrollTo(target, { offset: -stuckHeight() });
    else target.scrollIntoView();
    return true;
  };

  /* ---------- 1. LENIS SMOOTH SCROLL ---------- */
  if (window.Lenis && !reduced) {
    lenis = new Lenis({
      duration: 1.1,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true,
      touchMultiplier: 1.6
    });
    window.lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- 2. EIGEN SCROLLBALK ---------- */
  var BAR = { hold: 800, min: 40 };

  var bar = document.createElement('div');
  bar.className = 'scrollbar';
  var thumb = document.createElement('div');
  thumb.className = 'scrollbar__thumb';
  bar.appendChild(thumb);
  document.body.appendChild(bar);

  var barTimer = null;

  var drawBar = function (y) {
    var doc = document.documentElement.scrollHeight;
    var view = window.innerHeight;
    if (doc <= view + 4) { bar.classList.remove('is-visible'); return; }

    var track = bar.clientHeight;
    var size = Math.max(BAR.min, track * (view / doc));
    var max = doc - view;
    var progress = Math.min(1, Math.max(0, y / max));

    thumb.style.height = size + 'px';
    thumb.style.transform = 'translateY(' + (progress * (track - size)) + 'px)';

    bar.classList.add('is-visible');
    clearTimeout(barTimer);
    barTimer = setTimeout(function () { bar.classList.remove('is-visible'); }, BAR.hold);
  };

  /* ---------- 3. STICKY HEADER ----------
     Omhoog scrollen: de contactregel komt terug (is-up, top 0).
     Omlaag: de header schuift weer omhoog tot het logo en de knop.

     Op tablet en mobiel staat de header vast (position fixed) en schuift
     alleen de inhoud met een transform; zie Sticky header in trouw.css.
     Met sticky verspringt het logo daar tijdens het scrollen.

     threshold = vanaf hoeveel px scrollen de header vastzit
     tolerance = hoeveel px je van richting moet veranderen voordat de
                 header reageert; op touch groter, tegen kleine
                 bewegingen van je vinger */
  var STICKY = { threshold: 30, tolerance: 6, touchTolerance: 24 };

  if (header) {
    var lastY = window.scrollY;
    var headerUp = false;
    var headerStuck = false;

    /* Alleen schrijven als er iets verandert, niet bij elke scrollstap */
    var setUp = function (up) {
      if (up === headerUp) return;
      headerUp = up;
      header.classList.toggle('is-up', up);
    };
    var setStuck = function (stuck) {
      if (stuck === headerStuck) return;
      headerStuck = stuck;
      header.classList.toggle('is-stuck', stuck);
    };

    var update = function (y) {
      setStuck(y > STICKY.threshold);
      if (y <= 1) {
        setUp(false);
        lastY = y;
        return;
      }
      var delta = y - lastY;
      if (Math.abs(delta) < (small.matches ? STICKY.touchTolerance : STICKY.tolerance)) return;
      setUp(delta < 0);
      lastY = y;
    };

    if (lenis) lenis.on('scroll', function (e) { update(e.scroll); drawBar(e.scroll); });
    else window.addEventListener('scroll', function () { update(window.scrollY); drawBar(window.scrollY); }, { passive: true });
    update(window.scrollY);
  } else if (lenis) {
    lenis.on('scroll', function (e) { drawBar(e.scroll); });
  } else {
    window.addEventListener('scroll', function () { drawBar(window.scrollY); }, { passive: true });
  }

  /* ---------- 3b. KADER EN KLEUR VAN DE HEADER ----------
     Zodra de header vastzit (is-stuck) staat er een dichte balk achter
     logo en menu, met eronder een lijn met ronde hoeken. De inhoud van
     de pagina verdwijnt zo achter de balk in plaats van door het logo
     heen te lopen. Vorm en lijn staan in trouw.css (Kader onder de
     header). Dit script kiest de kleur: die van de sectie direct onder
     de balk (--frame op de header).
     Is dat een groene sectie of de footer, dan krijgt de header ook
     is-inverse: logo en contactregel licht, de lichte knop, en het
     menukader beige met groene tekst. Bovenaan de pagina is er geen balk
     en telt de sectie achter het logo.
     Het script kijkt naar wat er echt zichtbaar is, omdat de secties over
     elkaar heen schuiven.

     green  = de groene secties
     cream  = kleur van de balk bij secties met lichte banen, waar de
              banen in uitlopen, en bij secties zonder eigen kleur
     onder  = hoeveel px onder de balk het script kijkt */
  var INV = {
    green: '.section_praktijk, .section_samenhang, .section_contract, .section_feature, .footer_component',
    cream: 'rgb(252, 240, 221)',
    onder: 6
  };

  if (header) {
    var invProbe = header.querySelector('.navbar_container') || header;
    var invFrame = header.querySelector('.padding-global') || header;
    var invQueued = false;
    var invOn = false;
    var invColor = '';

    var frameColor = function (area) {
      if (area.querySelector('.background_stripes')) return INV.cream;
      var c = getComputedStyle(area).backgroundColor;
      return !c || c === 'transparent' || c === 'rgba(0, 0, 0, 0)' ? INV.cream : c;
    };

    var invCheck = function () {
      invQueued = false;
      var r = invProbe.getBoundingClientRect();
      var y = r.top + r.height / 2;
      var x = Math.max(4, Math.min(window.innerWidth - 4, r.left + 4));
      if (headerStuck) {
        y = invFrame.getBoundingClientRect().bottom + parseFloat(getComputedStyle(header).paddingBottom) + INV.onder;
        x = window.innerWidth / 2;
      }
      var area = null;
      var stack = document.elementsFromPoint(x, y);
      for (var i = 0; i < stack.length; i++) {
        var el = stack[i];
        if (header.contains(el) || el === document.documentElement || el === document.body) continue;
        area = el.closest('section, .footer_component');
        if (area) break;
      }
      var on = !!area && !!area.closest(INV.green);
      if (on !== invOn) { invOn = on; header.classList.toggle('is-inverse', on); }
      var color = area ? frameColor(area) : INV.cream;
      if (color !== invColor) { invColor = color; header.style.setProperty('--frame', color); }
    };
    var invQueue = function () {
      if (invQueued) return;
      invQueued = true;
      requestAnimationFrame(invCheck);
    };

    /* Ook met Lenis scrollt het venster zelf, dus scroll volstaat */
    window.addEventListener('scroll', invQueue, { passive: true });
    window.addEventListener('resize', invQueue);
    window.addEventListener('load', invQueue);
    header.addEventListener('transitionend', function (e) {
      if (e.propertyName === 'transform' || e.propertyName === 'top') invQueue();
    });
    invQueue();
  }

  /* ---------- 3c. TEKSTROL BIJ HOVER ----------
     Zet de tekst van elk element in ROLL twee keer in een clip, zodat de
     tekst kan rollen zoals bij de knoppen (beweging in trouw.css). De
     kopie is verborgen voor schermlezers. Voeg je hier een class toe,
     zet hem dan ook in de hover-regel in trouw.css (Tekstrol bij hover).
     Heeft een link ook een icoon (zoals in de footer), dan rolt alleen
     de tekst in zijn span; het icoon blijft staan.

     targets = wat er rolt */
  var ROLL = { targets: '.navbar_link, .navbar_topbar-link, .rates_tag, .footer_link, .footer_item, .footer_meta' };

  document.querySelectorAll(ROLL.targets).forEach(function (link) {
    if (link.querySelector('.text-roll_clip')) return;
    var el = link.children.length ? link.querySelector('span') : link;
    if (!el) return;
    var text = el.textContent.trim();
    if (!text) return;
    var clip = document.createElement('span');
    clip.className = 'text-roll_clip';
    var main = document.createElement('span');
    main.className = 'text-roll_item';
    main.textContent = text;
    var copy = document.createElement('span');
    copy.className = 'text-roll_item is-copy';
    copy.setAttribute('aria-hidden', 'true');
    copy.textContent = text;
    clip.appendChild(main);
    clip.appendChild(copy);
    el.textContent = '';
    el.appendChild(clip);
  });

  /* ---------- 4. MOBIEL MENU ----------
     De hamburgerknop groeit uit tot het menu, net als het uitklapmenu op
     desktop. Het paneel staat met zijn rechterbovenhoek op die van de
     knop, begint in de maat en ronding van de knop, en groeit vanuit die
     hoek naar links en naar beneden. Tegelijk veranderen de drie lijnen
     van de knop in een kruisje: de bovenste en onderste draaien naar
     elkaar toe, de middelste verdwijnt. De pagina erachter wordt
     donkerder. Sluiten gaat omgekeerd. Het groeien is een clip-path op het
     paneel; de lijnen zitten in .mobile-menu_close, op de plek van de knop.
     Klik op een link: het menu gaat eerst helemaal terug tot de knop,
     pas daarna start de paginatransitie. Het scrollen blijft dan op slot.

     grow   = duur van het openen
     shrink = duur van het sluiten */
  var MENU = { grow: 0.6, shrink: 0.45 };

  var menu = document.querySelector('.mobile-menu_component');
  var panel = menu ? menu.querySelector('.mobile-menu_panel') : null;
  var scrim = menu ? menu.querySelector('.mobile-menu_scrim') : null;
  var menuToggle = document.querySelector('.navbar_toggle');
  var menuClose = panel ? panel.querySelector('.mobile-menu_close') : null;
  var menuOpen = false;
  var menuTl = null;
  var menuKnop = null;

  /* Plek van de knop en zijn lijnen, gemeten vóór het blokkeren van het
     scrollen; openen en sluiten rekenen hiermee. */
  var measureToggle = function () {
    if (!menuToggle) return null;
    var r = menuToggle.getBoundingClientRect();
    var mid0 = r.top + r.height / 2;
    var lines = menuToggle.querySelectorAll('.navbar_toggle-line');
    var dy = function (el) { var q = el.getBoundingClientRect(); return q.top + q.height / 2 - mid0; };
    return {
      top: r.top, right: r.right, bottom: r.bottom, left: r.left, width: r.width, height: r.height,
      radius: menuRadius(menuToggle, Math.min(r.width, r.height)),
      dyUp: lines.length >= 3 ? dy(lines[0]) : 0,
      dyDown: lines.length >= 3 ? dy(lines[lines.length - 1]) : 0
    };
  };

  var menuRadius = function (el, size) {
    var v = getComputedStyle(el).borderTopLeftRadius;
    return v.indexOf('%') > -1 ? parseFloat(v) / 100 * size : (parseFloat(v) || 0);
  };

  /* Paneel met zijn rechterbovenhoek op die van de knop; de sluitknop
     op de plek en in de maat van de knop. */
  var placeMenu = function () {
    if (!menuKnop) return;
    var c = menu.getBoundingClientRect();
    var t = menuKnop;
    gsap.set(panel, { top: t.top - c.top, right: c.right - t.right });
    panel.scrollTop = 0;
    if (menuClose) gsap.set(menuClose, { top: 0, right: 0, width: t.width, height: t.height });
  };

  /* open: het hele paneel. dicht: de knop, in de rechterbovenhoek */
  var menuClip = function (open) {
    if (open || !menuKnop) {
      return 'inset(0px 0px 0px 0px round ' + menuRadius(panel, panel.offsetWidth) + 'px)';
    }
    var p = panel.getBoundingClientRect();
    var t = menuKnop;
    return 'inset(' + (t.top - p.top) + 'px ' + (p.right - t.right) + 'px ' +
      (p.bottom - t.bottom) + 'px ' + (t.left - p.left) + 'px round ' + t.radius + 'px)';
  };

  /* De lijnen: in hamburgerstand op de hoogte van de lijnen in de knop,
     in kruisstand samen in het midden, gedraaid. */
  var menuLines = function () {
    if (!menuClose || !menuKnop) return null;
    var up = menuClose.querySelector('.mobile-menu_close-line.is-up');
    var mid = menuClose.querySelector('.mobile-menu_close-line.is-mid');
    var down = menuClose.querySelector('.mobile-menu_close-line.is-down');
    if (!up || !down) return null;
    return { up: up, mid: mid, down: down, dyUp: menuKnop.dyUp, dyDown: menuKnop.dyDown };
  };

  var linesBurger = function (L) {
    return [
      [L.up, { y: L.dyUp, rotation: 0 }],
      [L.down, { y: L.dyDown, rotation: 0 }],
      [L.mid, { opacity: 1 }]
    ];
  };
  var linesCross = function (L) {
    return [
      [L.up, { y: 0, rotation: 45 }],
      [L.down, { y: 0, rotation: -45 }],
      [L.mid, { opacity: 0 }]
    ];
  };

  var openMenu = function () {
    if (!menu || menuOpen) return;
    menuOpen = true;
    menuKnop = measureToggle();
    menu.classList.add('is-open');
    html.classList.add('menu-open');
    if (lenis) lenis.stop();
    if (menuTl) menuTl.kill();
    placeMenu();

    var d = reduced ? 0 : MENU.grow;
    menuTl = gsap.timeline({ defaults: { ease: 'power3.inOut' } });
    menuTl.to(scrim, { opacity: 1, duration: d, ease: 'none' }, 0);
    menuTl.fromTo(panel, { clipPath: menuClip(false) }, { clipPath: menuClip(true), duration: d }, 0);

    var L = menuLines();
    if (L) {
      var from = linesBurger(L), to = linesCross(L);
      for (var i = 0; i < from.length; i++) {
        if (!from[i][0]) continue;
        menuTl.fromTo(from[i][0], from[i][1], Object.assign({ duration: d }, to[i][1]), 0);
      }
    }
  };

  /* after = wat er na het sluiten gebeurt; keepLock = scrollen op slot
     laten, omdat er meteen een paginatransitie volgt */
  var closeMenu = function (after, keepLock) {
    if (!menu || !menuOpen) return;
    menuOpen = false;
    if (menuTl) menuTl.kill();

    var d = reduced ? 0 : MENU.shrink;
    menuTl = gsap.timeline({
      defaults: { ease: 'power3.inOut' },
      onComplete: function () {
        menu.classList.remove('is-open');
        gsap.set(panel, { clearProps: 'clipPath' });
        if (!keepLock) {
          html.classList.remove('menu-open');
          if (lenis) lenis.start();
        }
        if (after) after();
      }
    });
    menuTl.fromTo(panel, { clipPath: menuClip(true) }, { clipPath: menuClip(false), duration: d }, 0);
    menuTl.to(scrim, { opacity: 0, duration: d, ease: 'none' }, 0);

    var L = menuLines();
    if (L) {
      var to = linesBurger(L);
      for (var i = 0; i < to.length; i++) {
        if (!to[i][0]) continue;
        menuTl.to(to[i][0], Object.assign({ duration: d }, to[i][1]), 0);
      }
    }
  };

  document.addEventListener('click', function (e) {
    if (e.target.closest('.navbar_toggle')) { e.preventDefault(); openMenu(); return; }
    if (e.target.closest('.mobile-menu_close') || e.target.closest('.mobile-menu_scrim')) { e.preventDefault(); closeMenu(); return; }
    var link = menuOpen && !e.defaultPrevented ? e.target.closest('.mobile-menu_panel a[href]') : null;
    if (!link || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var url = new URL(link.href, location.href);
    /* Telefoon, mail, andere site of nieuw tabblad: gewone link */
    if (url.origin !== location.origin || (link.target && link.target !== '_self')) { closeMenu(); return; }
    e.preventDefault();
    if (url.pathname === location.pathname && url.search === location.search) {
      closeMenu(function () {
        if (url.hash) scrollToHash(url.hash);
        else if (lenis) lenis.scrollTo(0);
        else window.scrollTo(0, 0);
      });
      return;
    }
    closeMenu(function () { goTo(url.href); }, true);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeMenu();
  });

  /* ---------- 4b. SPECIALISATIES-MENU ----------
     Een klik op "Specialisaties" (.navbar_link.is-mega) opent het paneel
     .mega-menu_component in de header. De opbouw gaat in vaste volgorde, met een
     kleine overlap zodat het geheel rond de 1,7 seconde blijft:

       1. Het paneel groeit uit vanuit de menupil. Het begint exact als de
          pil: zelfde verloop (115deg, #8da089 naar #415442), zelfde plek,
          zelfde afronding. Tijdens het uitgroeien rekt het verloop mee en
          loopt de afronding geleidelijk naar die van het open paneel, op
          alle vier de hoeken. De pil zelf verliest zijn verloop
          (.is-mega in trouw.css); het paneel ligt er dan precies overheen,
          dus dat wissel is niet te zien.
          (Het groeien is een clip-path; het verloop krijgt dezelfde maat
          en plek als de clip, met background-size en -position.)
       2. De klachten verschijnen kort na elkaar: elke kaart hangt aan
          zijn bovenrand en kantelt subtiel omlaag tot hij recht staat.
       3. Logo, contactregel en knop verkleuren naar licht
          (.is-mega-light op de header, kleuren in trouw.css).
       4. Het paneel wordt geleidelijk glas: het verloop wordt half
          transparant, de pagina erachter vervaagt (backdrop blur) en de
          glans bovenin komt op. Pas als het paneel bijna open is, want
          blur met een groeiende clip-path maakt in de browser de hoeken
          recht. Rand en lichtlijn bovenin staan in het Style-panel.

     Sluiten gaat precies omgekeerd: eerst weer dekkend, dan terug naar
     de pil. Sluiten kan door opnieuw te klikken, buiten het paneel of op
     de waas te klikken, met Escape, of door het venster te verkleinen.
     Een klik op een behandeling sluit eerst het paneel op deze manier;
     daarna gaat de bezoeker naar die pagina, met de paginatransitie.

     Zolang het paneel open is, staat de pagina op slot (.mega-open,
     alleen op html: op body zou de sticky header wegspringen) en ligt
     er een waas over de pagina (.mega-menu_scrim, kleur in het
     Style-panel). Alleen vanaf 992px, waar het menu zichtbaar is.

     Tijden in seconden, vanaf de klik:
     grow    = duur van het uitgroeien
     cardsAt = start van de kaarten, each = vertraging per kaart
     tilt    = hoeveel graden een kaart begint gekanteld, perspective = diepte
     lightAt = start van logo, contactregel en knop naar licht
               (de duur daarvan, .4s, staat in trouw.css)
     glassAt = start van het glas, glass = duur ervan
     alpha   = dekking van het verloop als glas (1 = dekkend)
     blur    = vervaging achter het glas, in em
     De afrondingen komen uit de styles zelf: de pil (.navbar_menu) en
     het open paneel (.mega-menu_component). */
  var MEGA = {
    grow: 1.15, cardsAt: 0.7, cards: 0.6, each: 0.06, tilt: 20, perspective: 1000,
    lightAt: 0.9,
    glassAt: 1.0, glass: 0.7, alpha: 0.55, blur: 1.5,
    easeOpen: 'power3.inOut', easeClose: 'power3.inOut'
  };

  var mega = document.querySelector('.mega-menu_component');
  var megaTrigger = document.querySelector('.navbar_link.is-mega');
  var navMenu = document.querySelector('.navbar_menu');
  var megaScrim = document.querySelector('.mega-menu_scrim');
  var megaOpen = false;
  var closeMega = function () {};
  /* Naar een andere pagina, met de paginatransitie (5. zet deze goed). */
  var goTo = function (url) { window.location.href = url; };

  if (mega && megaTrigger && navMenu && header) {
    var megaCards = gsap.utils.toArray(mega.querySelectorAll('.mega-menu_card'));
    var megaTl = null;
    var emPx = function (n) { return n * parseFloat(getComputedStyle(mega).fontSize); };
    var at = function (n) { return reduced ? 0 : n; };
    var radiusOf = function (el) { return parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0; };

    /* p: 0 = pil, 1 = open paneel. glass: 0 = dekkend, 1 = glas. */
    var megaState = { p: 0, glass: 0 };
    var geo = null;
    var measureMega = function () {
      var m = mega.getBoundingClientRect();
      var r = navMenu.getBoundingClientRect();
      geo = {
        w: m.width, h: m.height,
        t: r.top - m.top, r: m.right - r.right, b: m.bottom - r.bottom, l: r.left - m.left,
        r0: radiusOf(navMenu), r1: radiusOf(mega), blur: emPx(MEGA.blur)
      };
    };
    var renderMega = function () {
      if (!geo) return;
      var q = 1 - megaState.p;
      var t = geo.t * q, r = geo.r * q, b = geo.b * q, l = geo.l * q;
      var rad = geo.r0 + (geo.r1 - geo.r0) * megaState.p;
      mega.style.clipPath = 'inset(' + t + 'px ' + r + 'px ' + b + 'px ' + l + 'px round ' + rad + 'px)';
      /* laag 1 = glans over het hele paneel, laag 2 = het verloop, op de maat van de clip */
      mega.style.backgroundSize = '100% 100%, ' + (geo.w - l - r) + 'px ' + (geo.h - t - b) + 'px';
      mega.style.backgroundPosition = '0px 0px, ' + l + 'px ' + t + 'px';
      var g = megaState.glass;
      mega.style.setProperty('--mega-alpha', 1 - (1 - MEGA.alpha) * g);
      mega.style.setProperty('--mega-gloss', g);
      var bf = g > 0.001 ? 'blur(' + (geo.blur * g) + 'px) saturate(' + (100 + 60 * g) + '%)' : 'none';
      mega.style.backdropFilter = bf;
      mega.style.webkitBackdropFilter = bf;
    };
    var resetMega = function () {
      ['clipPath', 'backgroundSize', 'backgroundPosition', 'backdropFilter', 'webkitBackdropFilter'].forEach(function (k) { mega.style[k] = ''; });
      mega.style.removeProperty('--mega-alpha');
      mega.style.removeProperty('--mega-gloss');
    };
    var setClass = function (name, on) { header.classList.toggle(name, on); };

    megaTrigger.setAttribute('aria-expanded', 'false');

    var openMega = function () {
      if (megaOpen) return;
      megaOpen = true;
      megaTrigger.setAttribute('aria-expanded', 'true');
      var wasClosed = mega.style.display !== 'block';
      if (megaTl) megaTl.kill();

      mega.style.display = 'block';
      if (wasClosed) {
        megaState.p = 0;
        megaState.glass = 0;
        gsap.set(megaCards, { autoAlpha: 0, rotationX: -MEGA.tilt, transformOrigin: '50% 0%', transformPerspective: MEGA.perspective });
      }
      measureMega();
      renderMega();
      setClass('is-mega', true);
      html.classList.add('mega-open');
      if (lenis) lenis.stop();
      if (megaScrim) {
        megaScrim.style.display = 'block';
        if (wasClosed) gsap.set(megaScrim, { autoAlpha: 0 });
      }

      megaTl = gsap.timeline();
      /* 1. uitgroeien vanuit de pil */
      megaTl.to(megaState, { p: 1, duration: at(MEGA.grow), ease: MEGA.easeOpen, onUpdate: renderMega }, 0);
      if (megaScrim) megaTl.to(megaScrim, { autoAlpha: 1, duration: at(MEGA.grow), ease: 'power2.inOut' }, 0);
      /* 2. de specialisaties */
      megaTl.to(megaCards, { autoAlpha: 1, rotationX: 0, duration: at(MEGA.cards), ease: 'power3.out', stagger: at(MEGA.each) }, at(MEGA.cardsAt));
      /* 3. logo, contactregel en knop naar licht */
      megaTl.call(function () { setClass('is-mega-light', true); }, null, at(MEGA.lightAt));
      /* 4. geleidelijk glas */
      megaTl.to(megaState, { glass: 1, duration: at(MEGA.glass), ease: 'power2.inOut', onUpdate: renderMega }, at(MEGA.glassAt));
    };

    /* done = optioneel, draait als het paneel helemaal dicht is */
    closeMega = function (done) {
      if (!megaOpen) return;
      megaOpen = false;
      megaTrigger.setAttribute('aria-expanded', 'false');
      if (megaTl) megaTl.kill();
      measureMega();

      megaTl = gsap.timeline({
        onComplete: function () {
          mega.style.display = 'none';
          resetMega();
          if (megaScrim) megaScrim.style.display = 'none';
          setClass('is-mega', false);
          html.classList.remove('mega-open');
          if (lenis) lenis.start();
          if (typeof done === 'function') done();
        }
      });
      /* omgekeerd: 4. eerst weer dekkend, 3. logo, contactregel en knop terug */
      megaTl.to(megaState, { glass: 0, duration: at(0.35), ease: 'power2.inOut', onUpdate: renderMega }, 0);
      megaTl.call(function () { setClass('is-mega-light', false); }, null, 0);
      /* 2. kaarten weg */
      megaTl.to(megaCards.slice().reverse(), { autoAlpha: 0, rotationX: -MEGA.tilt * 0.6, duration: at(0.25), ease: 'power2.in', stagger: at(0.03) }, at(0.2));
      /* 1. krimpen naar de pil */
      megaTl.to(megaState, { p: 0, duration: at(0.45), ease: MEGA.easeClose, onUpdate: renderMega }, at(0.45));
      if (megaScrim) megaTl.to(megaScrim, { autoAlpha: 0, duration: at(0.45), ease: 'power2.inOut' }, at(0.45));
    };

    /* In de capture-fase, zodat de paginatransitie de klik op
       "Specialisaties" niet als paginawissel oppakt. */
    document.addEventListener('click', function (e) {
      if (e.target.closest('.navbar_link.is-mega')) {
        if (getComputedStyle(navMenu).display === 'none') return;
        e.preventDefault();
        e.stopPropagation();
        if (megaOpen) closeMega(); else openMega();
        return;
      }
      /* Klik op een behandeling: eerst het paneel dicht, dan naar de
         pagina. Cmd-, Ctrl- of Shift-klik opent gewoon een nieuw tabblad. */
      var card = megaOpen ? e.target.closest('.mega-menu_card[href]') : null;
      if (card && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)) {
        e.preventDefault();
        e.stopPropagation();
        var url = new URL(card.href, location.href);
        var same = url.pathname === location.pathname && url.search === location.search;
        closeMega(same ? null : function () { goTo(url.href); });
        return;
      }
      if (megaOpen && !e.target.closest('.mega-menu_component')) closeMega();
    }, true);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMega();
    });
  }

  /* ---------- 5. PAGINATRANSITIE ----------
     Kolommen schuiven dicht, de volgende pagina laadt, de kolommen
     schuiven verder open. Stand 0 = weg (links), 1 = dicht, 2 = weg
     (rechts).
     Vanaf 768px animeert GSAP het masker van de kolommen (--p), en
     schuift de pagina een fractie mee (shift).
     Op mobiel (phone) gaat het anders, omdat een telefoon dat niet
     vloeiend kan tekenen: elke kolom krijgt een vlak
     (.transition_fill) dat alleen verschuift. Dat loopt via de Web
     Animations API op de videochip en hapert dus niet als het script of
     de pagina ondertussen bezig is.
     Op tablet en mobiel blijft de pagina zelf stilstaan: met een
     transform op .page-wrapper verspringt alles wat vaststaat (header,
     menu) en moet de hele pagina opnieuw getekend worden.

     phoneIn, phoneOut = duur op mobiel, dicht en open
     phoneWait         = op mobiel hooguit zo lang wachten op de foto's
                         die bovenaan in beeld staan, in ms
     introAt           = op mobiel start de intro van de pagina als de
                         kolommen zo ver open zijn (0 tot 1) */
  var KEY = 'trouw-transition';
  var overlay = document.querySelector('.transition_component');
  var cols = overlay ? gsap.utils.toArray('.transition_column') : [];
  var pageWrap = document.querySelector('.page-wrapper');
  var busy = false;

  var TR = {
    inDuration: 0.8,
    outDuration: 0.8,
    ease: 'power2.inOut',
    shift: 20,
    maxWait: 2500,
    phoneIn: 0.6,
    phoneOut: 0.75,
    phoneEase: 'cubic-bezier(.45,0,.35,1)',
    phoneWait: 1200,
    introAt: 0.45
  };

  var phone = window.matchMedia('(max-width: 767px)');
  var fills = cols.map(function (col) {
    var fill = document.createElement('div');
    fill.className = 'transition_fill';
    col.appendChild(fill);
    return fill;
  });
  var fillAnims = [];
  var fillAt = function (p) { return 'translate3d(' + (p - 1) * 100 + '%,0,0)'; };

  /* Kolommen zonder beweging in een stand zetten */
  var setCols = function (p) {
    fillAnims.forEach(function (a) { a.cancel(); });
    fillAnims = [];
    gsap.set(cols, { '--p': p });
    fills.forEach(function (fill) { fill.style.transform = fillAt(p); });
    /* De kolommen nemen het over van de afdekking uit trouw.css */
    html.classList.add('has-cols');
  };

  /* Kolommen van stand naar stand laten lopen */
  var sweep = function (from, to, done) {
    setCols(from);
    var closing = to === 1;
    if (!phone.matches || !cols[0] || !cols[0].animate) {
      gsap.to(cols, {
        '--p': to,
        duration: closing ? TR.inDuration : TR.outDuration,
        ease: TR.ease,
        onComplete: done
      });
      return;
    }
    var ms = (closing ? TR.phoneIn : TR.phoneOut) * 1000;
    var finished = false;
    var finish = function () {
      if (finished) return;
      finished = true;
      setCols(to);
      if (done) done();
    };
    fillAnims = fills.map(function (fill) {
      return fill.animate(
        [{ transform: fillAt(from) }, { transform: fillAt(to) }],
        { duration: ms, easing: TR.phoneEase, fill: 'both' }
      );
    });
    fillAnims[0].onfinish = finish;
    setTimeout(finish, ms + 250);
  };

  /* De pagina schuift een fractie mee, alleen op desktop */
  var pageIn = function () {
    if (!pageWrap || reduced || small.matches) return;
    gsap.fromTo(pageWrap,
      { x: -TR.shift },
      { x: 0, duration: TR.outDuration, ease: TR.ease, clearProps: 'transform' }
    );
  };

  goTo = function (url) {
    if (!overlay || reduced) { window.location.href = url; return; }
    leave(url);
  };

  var leave = function (url) {
    if (busy) return;
    busy = true;
    if (lenis) lenis.stop();
    overlay.style.pointerEvents = 'auto';

    if (pageWrap && !reduced && !small.matches) {
      gsap.to(pageWrap, { x: TR.shift, duration: TR.inDuration, ease: TR.ease });
    }

    sweep(0, 1, function () {
      try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
      window.location.href = url;
    });
  };

  var arrive = function () {
    return new Promise(function (resolve) {
      if (!overlay || !html.classList.contains('is-transitioning')) { resolve(); return; }
      try { sessionStorage.removeItem(KEY); } catch (e) {}
      setCols(1);
      html.classList.remove('is-transitioning');
      overlay.style.pointerEvents = 'none';

      if (phone.matches) {
        /* De header staat er meteen, zodat hij niet knippert tussen twee
           pagina's; de titel komt op terwijl de kolommen opengaan. */
        gsap.set('.navbar_topbar, .navbar_container', { opacity: 1 });
        /* Twee beelden wachten: dan is de pagina eronder getekend */
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            sweep(1, 2);
            setTimeout(resolve, TR.phoneOut * 1000 * TR.introAt);
          });
        });
        return;
      }

      pageIn();
      sweep(1, 2, resolve);
    });
  };

  /* Mobiel: klaar zodra de letters en de foto's bovenaan er zijn */
  var phoneReady = function () {
    var shots = gsap.utils.toArray('.page-wrapper .main-wrapper img').filter(function (img) {
      var r = img.getBoundingClientRect();
      return r.width && r.top < window.innerHeight && r.bottom > 0 && r.left < window.innerWidth;
    }).map(function (img) {
      return img.decode ? img.decode().catch(function () {}) : Promise.resolve();
    });
    return Promise.race([
      Promise.all(shots.concat(document.fonts.ready)),
      new Promise(function (done) { setTimeout(done, TR.phoneWait); })
    ]);
  };

  var pageReady = new Promise(function (resolve) {
    if (document.readyState === 'complete') { resolve(); return; }
    window.addEventListener('load', resolve, { once: true });
    setTimeout(resolve, TR.maxWait);
  });

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest('a[href]');
    if (!a) return;
    if (a.target && a.target !== '_self') return;
    if (a.hasAttribute('download')) return;
    var href = a.getAttribute('href');
    if (!href || href === '#') return;

    var url = new URL(a.href, location.href);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
    if (url.origin !== location.origin) return;

    if (url.pathname === location.pathname && url.search === location.search) {
      e.preventDefault();
      if (url.hash) { scrollToHash(url.hash); return; }
      if (lenis) lenis.scrollTo(0); else window.scrollTo(0, 0);
      return;
    }

    if (!overlay || reduced || a.hasAttribute('data-no-transition')) return;
    e.preventDefault();
    leave(url.href);
  });

  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    busy = false;
    html.classList.remove('is-transitioning', 'is-preloading', 'menu-open');
    if (overlay) overlay.style.pointerEvents = 'none';
    setCols(0);
    if (pageWrap) gsap.set(pageWrap, { clearProps: 'transform' });
    if (lenis) lenis.start();
  });

  /* ---------- 5a. HERO-KAARTEN OP HOME ----------
     Drie kaarten onder de titel (.home-hero_card), elk een foto met een
     link naar een behandeling. Bij elk bezoek kiest het script drie
     willekeurige behandelingen uit de kaarten van het uitklapmenu
     (.mega-menu_card): foto, alt-tekst en link worden overgenomen. In
     Webflow staan drie vaste kaarten; die blijven staan als het script
     niet draait.

     Met preloader (eerste bezoek): de preloader eindigt op de foto van
     kaart 1. Het logo vervaagt, de foto vliegt van het fotovak naar
     kaart 1, en kaart 2 en 3 schuiven er van achteren uit tot de rij
     staat. Zonder preloader faden de kaarten in (zie INTRO).

     fly    = duur van de vlucht van fotovak naar kaart 1
     swap   = korte overgang van de preloaderfoto naar de scherpe foto
     slide  = duur van het uitschuiven van kaart 2 en 3
     stagger = vertraging tussen kaart 2 en 3
     sizes  = welke fotomaat de browser kiest (één kaart is op desktop
              ongeveer een derde van het scherm, op mobiel 78%) */
  var HC = {
    fly: 1.1,
    swap: 0.3,
    slide: 0.9,
    stagger: 0.15,
    ease: 'power3.inOut',
    sizes: '(max-width: 767px) 80vw, 30vw'
  };

  /* De kleinste maat uit srcset; die gebruikt de preloader */
  var smallest = function (img) {
    var best = img.getAttribute('src');
    var bestW = Infinity;
    (img.getAttribute('srcset') || '').split(',').forEach(function (part) {
      var bits = part.trim().split(/\s+/);
      var w = parseInt(bits[1], 10);
      if (bits[0] && w && w < bestW) { best = bits[0]; bestW = w; }
    });
    return best;
  };

  var heroCards = gsap.utils.toArray('.home-hero_card');
  var heroPicks = [];
  var heroHanded = false;

  if (heroCards.length) {
    var heroPool = [];
    document.querySelectorAll('.mega-menu_card').forEach(function (card) {
      var img = card.querySelector('img');
      if (img && card.getAttribute('href')) heroPool.push({ href: card.getAttribute('href'), img: img });
    });
    for (var hi = heroPool.length - 1; hi > 0; hi--) {
      var hj = Math.floor(Math.random() * (hi + 1));
      var ht = heroPool[hi]; heroPool[hi] = heroPool[hj]; heroPool[hj] = ht;
    }
    if (heroPool.length >= heroCards.length) {
      heroPicks = heroPool.slice(0, heroCards.length);
      heroCards.forEach(function (card, i) {
        var pick = heroPicks[i];
        var img = card.querySelector('img');
        card.setAttribute('href', pick.href);
        if (!img) return;
        img.removeAttribute('loading');
        if (pick.img.getAttribute('srcset')) {
          img.setAttribute('srcset', pick.img.getAttribute('srcset'));
          img.setAttribute('sizes', HC.sizes);
        } else {
          img.removeAttribute('srcset');
          img.removeAttribute('sizes');
        }
        img.setAttribute('src', pick.img.getAttribute('src'));
        img.setAttribute('alt', pick.img.getAttribute('alt') || '');
      });
    }
  }

  /* Van het fotovak van de preloader naar de rij kaarten. shot = de foto
     die in het vak staat. Roept reveal aan (kolommen open) en laat
     tegelijk de foto naar kaart 1 vliegen. */
  var heroHandoff = function (media, shot, reveal) {
    var first = heroCards[0];
    var firstImg = first.querySelector('img');
    var from = media.getBoundingClientRect();
    var to = first.getBoundingClientRect();
    var fromRad = parseFloat(getComputedStyle(media).borderTopLeftRadius) || 0;
    var toRad = parseFloat(getComputedStyle(first).borderTopLeftRadius) || 0;

    var flyer = document.createElement('div');
    flyer.setAttribute('aria-hidden', 'true');
    flyer.style.cssText = 'position:fixed;z-index:10000;overflow:hidden;pointer-events:none;' +
      'left:' + from.left + 'px;top:' + from.top + 'px;width:' + from.width + 'px;height:' + from.height + 'px;' +
      'border-radius:' + fromRad + 'px';
    var pic = document.createElement('img');
    pic.src = shot.currentSrc || shot.src;
    pic.alt = '';
    pic.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;max-width:none;object-fit:cover;display:block';
    flyer.appendChild(pic);
    document.body.appendChild(flyer);
    media.style.visibility = 'hidden';

    heroHanded = true;
    var row = document.querySelector('.home-hero_cards');
    if (row) gsap.set(row, { opacity: 1 });
    gsap.set(heroCards, { autoAlpha: 0 });
    heroCards.forEach(function (card, i) { card.style.zIndex = String(heroCards.length - i); });

    reveal();

    /* Dezelfde zoom en verschuiving als de parallax op de kaartfoto,
       zodat de wissel naar de scherpe foto niet te zien is. */
    var zoom = firstImg ? gsap.getProperty(firstImg, 'scale') || 1 : 1;
    var yp = firstImg ? gsap.getProperty(firstImg, 'yPercent') || 0 : 0;

    var tl = gsap.timeline();
    tl.to(flyer, { left: to.left, top: to.top, width: to.width, height: to.height, borderRadius: toRad, duration: HC.fly, ease: HC.ease }, 0);
    tl.to(pic, { scale: zoom, yPercent: yp, duration: HC.fly, ease: HC.ease }, 0);
    tl.set(first, { autoAlpha: 1 });
    tl.to(flyer, { autoAlpha: 0, duration: HC.swap, ease: 'power1.out', onComplete: function () { flyer.remove(); } });
    /* Kaart 2 en 3 liggen achter kaart 1 en schuiven naar hun plek */
    var rest = heroCards.slice(1);
    if (rest.length) {
      var x0 = first.getBoundingClientRect().left;
      tl.set(rest, { autoAlpha: 1, x: function (i, card) { return x0 - card.getBoundingClientRect().left; } }, '<');
      tl.to(rest, { x: 0, duration: HC.slide, ease: 'power3.out', stagger: HC.stagger }, '<');
    }
    tl.call(function () {
      /* Niet transform wissen: daar zit ook de trap-parallax (HCP) in */
      gsap.set(heroCards, { clearProps: 'zIndex,opacity,visibility' });
    });
  };

  /* Trap-parallax: bij het scrollen schuiven de kaarten een fractie
     omhoog ten opzichte van de pagina, elk met een eigen snelheid:
     links het meest, rechts het minst. Alleen vanaf 768px; op mobiel
     staan de kaarten in een schuifbare rij.
     shift = hoe ver elke kaart in totaal omhoog schuift, in em, van
             links naar rechts (3.75em = 60px op de designbreedte)
     scrub = hoe zacht de beweging het scrollen volgt, in seconden
     De beweging loopt van de bovenkant van de pagina tot de hero uit
     beeld is. */
  var HCP = { shift: [3.75, 2.5, 1.25], scrub: 0.6 };

  if (heroCards.length && !reduced) {
    var heroSection = heroCards[0].closest('section') || heroCards[0].parentElement;
    gsap.matchMedia().add('(min-width: 768px)', function () {
      heroCards.forEach(function (card, i) {
        var em = HCP.shift[Math.min(i, HCP.shift.length - 1)];
        gsap.fromTo(card,
          { y: 0 },
          {
            y: function () { return -em * parseFloat(getComputedStyle(card).fontSize); },
            ease: 'none',
            scrollTrigger: {
              trigger: heroSection,
              start: 'top top',
              end: 'bottom top',
              scrub: HCP.scrub,
              invalidateOnRefresh: true
            }
          }
        );
      });
    });
  }

  /* ---------- 5b. PRELOADER ----------
     Bij het eerste bezoek in een sessie dekken de kolommen de pagina af,
     net als bij de paginatransitie. In het midden staat het logo, in twee delen:
     beeldmerk (.transition_mark) en woordmerk (.transition_word).
     Daartussen gaat een fotovak open (.transition_media) waarin de foto's
     van de behandelingen elkaar snel afwisselen, tot de site geladen is.
     De foto's komen uit de kaarten van het uitklapmenu
     (.mega-menu_card), in de kleinste maat; een foto doet pas mee als
     hij binnen is. De eerste wordt gemaakt van het voorbeeldbeeld in het
     vak (.transition_media-img), de rest zijn kopieën daarvan.
     Elke foto komt minstens één keer voorbij; duurt het laden langer,
     dan begint de reeks opnieuw. Is alles er, zijn alle foto's geweest
     en zijn er minstens PL.min seconden voorbij: het vak gaat dicht,
     beeldmerk en woordmerk schuiven samen tot het logo, en de kolommen
     gaan open zoals bij een paginatransitie.
     Maten van vak, logo en afstanden staan in het Style-panel; het
     script meet het open vak en laat het vanaf nul opengaan.

     min     = minimale duur in seconden
     maxWait = langer wachten op het laden (en op trage foto's) dan dit
               doet de preloader niet
     swap    = hoe lang elke foto blijft staan
     appear  = logo verschijnt
     intro   = hoe lang het hele logo in beeld staat voordat het fotovak
               opengaat
     open    = fotovak gaat open
     close   = fotovak gaat dicht, logo komt samen
     hold    = hoe lang het hele logo blijft staan
     fade    = logo vervaagt terwijl de kolommen opengaan */
  var PL = {
    min: 3,
    maxWait: 6,
    swap: 0.3,
    appear: 0.5,
    intro: 0.75,
    open: 0.7,
    close: 0.6,
    hold: 0.25,
    fade: 0.4,
    ease: 'power3.inOut'
  };

  var runPreloader = function () {
    return new Promise(function (resolve) {
      var loader = overlay ? overlay.querySelector('.transition_loader') : null;
      if (!overlay || !loader) { html.classList.remove('is-preloading'); resolve(); return; }

      var parts = loader.querySelectorAll('.transition_mark, .transition_word');
      var media = loader.querySelector('.transition_media');
      var template = media ? media.querySelector('.transition_media-img') : null;

      var siteLoaded = new Promise(function (done) {
        if (document.readyState === 'complete') { done(); return; }
        window.addEventListener('load', done, { once: true });
        setTimeout(done, PL.maxWait * 1000);
      });

      /* Kolommen open, logo weg. is-preloading blijft staan tot de
         kolommen weg zijn, anders verdwijnt het logo (display none)
         voordat het is vervaagd. */
      var reveal = function () {
        overlay.style.pointerEvents = 'none';
        var done = function () {
          html.classList.remove('is-preloading');
          gsap.set(loader, { clearProps: 'opacity,visibility' });
          resolve();
        };
        if (reduced) { setCols(0); done(); return; }
        gsap.to(loader, { autoAlpha: 0, duration: PL.fade, ease: 'power2.out' });
        pageIn();
        sweep(1, 2, done);
      };

      if (reduced || !media || !template) {
        if (media) media.style.display = 'none';
        gsap.set(parts, { autoAlpha: 1 });
        siteLoaded.then(reveal);
        return;
      }

      /* Het open vak meten, dan dichtzetten */
      var cs = getComputedStyle(media);
      var openState = {
        width: media.offsetWidth,
        marginLeft: parseFloat(cs.marginLeft) || 0,
        marginRight: parseFloat(cs.marginRight) || 0
      };
      gsap.set(media, { width: 0, marginLeft: 0, marginRight: 0, opacity: 1 });
      template.style.visibility = 'hidden';
      gsap.fromTo(parts, { autoAlpha: 0 }, { autoAlpha: 1, duration: PL.appear, ease: 'power2.out' });

      /* De foto's uit het menu, de kleinste maat uit srcset (smallest, in 5a) */
      var urls = [];
      document.querySelectorAll('.mega-menu_card img').forEach(function (img) {
        var url = smallest(img);
        if (url && urls.indexOf(url) === -1) urls.push(url);
      });

      var shots = [];
      var current = -1;
      var opened = false;
      var timer = null;

      /* Klaar als elke foto die laadt (mislukte tellen niet) zijn volle
         beurt heeft gehad */
      var expected = urls.length;
      var seen = [];
      var allSeen;
      var allShown = new Promise(function (done) {
        allSeen = done;
        setTimeout(done, PL.maxWait * 1000);
      });
      var checkSeen = function () { if (seen.length >= expected) allSeen(); };

      var show = function (i) {
        shots.forEach(function (shot, n) { shot.style.visibility = n === i ? 'visible' : 'hidden'; });
        current = i;
        if (seen.indexOf(shots[i]) === -1) seen.push(shots[i]);
      };
      var next = function () {
        checkSeen();
        if (shots.length) show((current + 1) % shots.length);
        timer = gsap.delayedCall(PL.swap, next);
      };
      /* Het fotovak gaat pas open als het logo is verschenen en daarna
         PL.intro seconden heeft stilgestaan. Is er dan al een foto binnen,
         dan gaat het vak meteen open; anders bij de eerste foto. */
      var gateOpen = false;
      var waiting = false;
      gsap.delayedCall(PL.appear + PL.intro, function () {
        gateOpen = true;
        if (waiting) open();
      });

      var open = function () {
        if (opened) return;
        if (!gateOpen) { waiting = true; return; }
        opened = true;
        show(0);
        gsap.to(media, { width: openState.width, marginLeft: openState.marginLeft, marginRight: openState.marginRight, duration: PL.open, ease: PL.ease });
        timer = gsap.delayedCall(PL.swap, next);
      };

      urls.forEach(function (url, i) {
        var shot = i === 0 ? template : template.cloneNode(false);
        shot.removeAttribute('srcset');
        shot.removeAttribute('sizes');
        shot.removeAttribute('loading');
        shot.alt = '';
        var add = function () {
          shot.style.visibility = 'hidden';
          if (shot !== template) media.appendChild(shot);
          shots.push(shot);
          open();
        };
        shot.addEventListener('load', add, { once: true });
        shot.addEventListener('error', function () { expected--; if (!opened) checkSeen(); }, { once: true });
        shot.src = url;
        if (shot.complete && shot.naturalWidth) { shot.removeEventListener('load', add); add(); }
      });

      var minTime = new Promise(function (done) { setTimeout(done, PL.min * 1000); });

      if (!urls.length) allSeen();

      Promise.all([siteLoaded, minTime, allShown]).then(function () {
        if (timer) timer.kill();
        if (!opened) { gsap.delayedCall(PL.hold, reveal); return; }
        /* Op home: eindigen op de foto van kaart 1 en die naar de hero
           laten vliegen (5a). Elders: vak dicht, logo samen. */
        if (heroPicks.length && heroCards[0].getBoundingClientRect().width) {
          var target = smallest(heroPicks[0].img);
          var hit = -1;
          shots.forEach(function (shot, n) { if (shot.getAttribute('src') === target) hit = n; });
          if (hit > -1) {
            show(hit);
            gsap.delayedCall(PL.swap, function () { heroHandoff(media, shots[hit], reveal); });
            return;
          }
        }
        gsap.to(media, {
          width: 0,
          marginLeft: 0,
          marginRight: 0,
          duration: PL.close,
          ease: PL.ease,
          overwrite: true,
          onComplete: function () { gsap.delayedCall(PL.hold, reveal); }
        });
      });
    });
  };

  /* ---------- 6. INTRO ---------- */
  var comingIn = html.classList.contains('is-transitioning');
  var preloading = html.classList.contains('is-preloading');
  var gate = comingIn ? (phone.matches ? phoneReady() : pageReady).then(arrive) : (preloading ? runPreloader() : Promise.resolve());

  gate.then(function () { return document.fonts.ready; }).then(function () {
    if (reduced) return;

    if (location.hash) scrollToHash(location.hash);

    var tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.to('.navbar_topbar', { opacity: 1, duration: .6 })
      .to('.navbar_container',    { opacity: 1, duration: .6 }, '-=.45');

    if (exists('.eyebrow_wrapper')) tl.to('.eyebrow_wrapper', { opacity: 1, duration: .6 }, '-=.3');

    var title = document.querySelector('h1');
    if (!title) return;

    var SLACK = 0.2;
    var split = new SplitText(title, { type: 'words', mask: 'words' });
    split.words.forEach(function (word) {
      word.style.paddingBottom = SLACK + 'em';
      var mask = word.parentNode;
      if (mask && mask !== title) {
        mask.style.marginBottom = '-' + SLACK + 'em';
        mask.style.verticalAlign = 'top';
      }
    });
    gsap.set(title, { visibility: 'visible' });

    tl.from(split.words, { yPercent: 110, opacity: 0, duration: 1, stagger: 0.06 }, '-=.3');

    if (exists('.home-hero_cards') && !heroHanded) tl.to('.home-hero_cards', { opacity: 1, duration: 1.1, ease: 'power2.out' }, '-=.7');
    if (exists('h1 + p'))       tl.to('h1 + p',       { opacity: 1, duration: .8 }, '-=.6');
  });

  /* ---------- 7. SPECIALISATIES ----------
     Desktop en tablet (vanaf 768px): de sectie staat stil terwijl je
     door .spec_track scrolt (sticky en hoogte in het Style-panel). De
     foto's (.spec_card) liggen als een stapel: elke volgende schuift van
     onderaf over de vorige, en de kaarten eronder worden iets kleiner en
     schuiven een fractie omhoog. De tekst (.spec_text) wisselt mee: de
     oude verdwijnt naar boven, de nieuwe komt van onderaf.
     Terwijl de kaarten wisselen, schuift de hele sectie langzaam
     omhoog. Zo stopt de pagina niet abrupt als de sectie vastgaat.

     Mobiel (en bij minder beweging): de teksten scrollen gewoon mee en
     de tekst bij de leeslijn krijgt is-active, samen met zijn foto. Op
     mobiel ligt de leeslijn midden in de ruimte onder de foto; bij minder
     beweging op desktop volgt de wissel de scrollpositie in de sectie.
     Op mobiel worden de teksten achter de foto afgeknipt, zodat ze niet
     zichtbaar zijn in de ruimte tussen de foto en het kader.

     scale     = hoeveel kleiner een kaart per laag eronder wordt
     peek      = hoeveel een kaart per laag omhoog schuift, in em
     depth     = hoeveel lagen van de stapel zichtbaar blijven
     textShift = hoe ver de tekst in- en uitschuift, in em
     scrub     = hoe zacht de beweging het scrollen volgt, in seconden
     drift     = hoe ver de sectie in totaal omhoog schuift terwijl hij
                 vaststaat, in em. 0 = helemaal stil. Houd hem onder 8:
                 meer schuift de bovenkant onder de header. */
  var SPEC = { scale: 0.05, peek: 1.25, depth: 2, textShift: 1.5, scrub: 0.6, drift: 6 };

  var specTexts = gsap.utils.toArray('.spec_text');
  var specCards = gsap.utils.toArray('.spec_card');
  var specComp = document.querySelector('.spec_component');
  var specMedia = document.querySelector('.spec_media');
  var specList = document.querySelector('.spec_texts');
  var specTrack = document.querySelector('.spec_track');

  if (specComp && specTrack && specTexts.length) {
    var specMM = gsap.matchMedia();

    /* GSAP voert dit blok alleen uit als minstens één voorwaarde klopt;
       wide en narrow dekken samen elk scherm. */
    specMM.add({
      wide: '(min-width: 768px)',
      narrow: '(max-width: 767px)',
      reduce: '(prefers-reduced-motion: reduce)'
    }, function (ctx) {
      var wide = ctx.conditions.wide;
      var still = ctx.conditions.reduce;
      var em = function () { return parseFloat(getComputedStyle(specComp).fontSize); };
      var stickTop = function () { return parseFloat(getComputedStyle(specComp).top) || 0; };
      var n = specTexts.length;

      /* De stapel: desktop en tablet, met beweging */
      if (wide && !still) {
        gsap.set(specCards, { autoAlpha: 1, transformOrigin: '50% 0%' });
        gsap.set(specCards.slice(1), { y: function () { return window.innerHeight; } });
        gsap.set(specTexts, { autoAlpha: 0, y: 0 });
        gsap.set(specTexts[0], { autoAlpha: 1 });

        var tl = gsap.timeline({
          defaults: { ease: 'power1.out' },
          scrollTrigger: {
            trigger: specTrack,
            start: function () { return 'top ' + stickTop() + 'px'; },
            end: function () { return 'bottom ' + (stickTop() + specComp.offsetHeight) + 'px'; },
            scrub: SPEC.scrub,
            invalidateOnRefresh: true
          }
        });

        /* De sectie schuift gelijkmatig omhoog over de hele wissel: van
           een halve drift onder het midden naar een halve drift erboven.
           Zo blijft hij in het midden van het scherm en schuift hij niet
           onder de header. */
        if (SPEC.drift) {
          tl.fromTo(specComp,
            { y: function () { return SPEC.drift / 2 * em(); } },
            {
              y: function () { return -SPEC.drift / 2 * em(); },
              duration: Math.max(n - 1, 1),
              ease: 'none'
            }, 0);
        }

        for (var k = 1; k < n; k++) {
          var at = k - 1;
          if (specCards[k]) tl.to(specCards[k], { y: 0, duration: 1 }, at);
          for (var p = 0; p < k; p++) {
            if (!specCards[p]) continue;
            (function (layer) {
              tl.to(specCards[p], {
                scale: 1 - SPEC.scale * layer,
                y: function () { return -SPEC.peek * em() * layer; },
                duration: 1
              }, at);
            })(Math.min(k - p, SPEC.depth));
          }
          tl.to(specTexts[k - 1], {
            autoAlpha: 0,
            y: function () { return -SPEC.textShift * em(); },
            duration: 0.35,
            ease: 'power1.in'
          }, at + 0.4);
          tl.fromTo(specTexts[k],
            { autoAlpha: 0, y: function () { return SPEC.textShift * em(); } },
            { autoAlpha: 1, y: 0, duration: 0.35, immediateRender: false },
            at + 0.65);
        }
        return;
      }

      /* De rustige wissel: mobiel, en desktop bij minder beweging */
      var specCurrent = -1;
      var specSet = function (next) {
        if (next === specCurrent) return;
        specCurrent = next;
        specTexts.forEach(function (el, i) { el.classList.toggle('is-active', i === next); });
        specCards.forEach(function (el, i) { el.classList.toggle('is-active', i === next); });
      };

      var specCheck = function (self) {
        if (wide) {
          specSet(Math.round((self ? self.progress : 0) * (n - 1)));
          return;
        }
        var photo = specMedia ? specMedia.getBoundingClientRect() : null;
        /* Knippen op halve hoogte van de foto: ver genoeg van beide
           randen om ook bij snel scrollen niet zichtbaar te zijn */
        if (photo && specList) {
          var cut = photo.top + photo.height / 2 - specList.getBoundingClientRect().top;
          specList.style.clipPath = cut > 0 ? 'inset(' + Math.round(cut) + 'px -2em -2em -2em)' : '';
        }
        var line = photo ? photo.bottom : 0;
        line = (line + window.innerHeight) / 2;
        var best = 0, bestDist = Infinity;
        specTexts.forEach(function (el, i) {
          var r = el.getBoundingClientRect();
          var dist = Math.abs(r.top + r.height / 2 - line);
          if (dist < bestDist) { bestDist = dist; best = i; }
        });
        specSet(best);
      };

      var st = ScrollTrigger.create({
        trigger: wide ? specTrack : specComp,
        start: wide ? function () { return 'top ' + stickTop() + 'px'; } : 'top bottom',
        end: wide ? function () { return 'bottom ' + (stickTop() + specComp.offsetHeight) + 'px'; } : 'bottom top',
        onUpdate: specCheck,
        onRefresh: specCheck
      });
      specCheck(st);

      return function () { if (specList) specList.style.clipPath = ''; };
    });
  }

  /* ---------- 8. SECTIES SCHUIVEN OVER ELKAAR ----------
     Een nieuwe sectie laten meedoen: zet hem in deze lijst, in de
     lijst in trouw.css, en geef hem margin-top -7.25em (op mobiel
     -1.25em) in het Style-panel. Alleen vanaf 768px. */
  var SLIDE = {
    shift: '6em',
    sections: '.section_intro, .section_praktijk, .section_samenhang, .section_verwachting, .section_team, .section_feature, .section_contract, .section_rates, .section_legal, .section_contact',
    start: 'top bottom',
    end: 'top 40%'
  };

  if (!reduced) {
    var mm = gsap.matchMedia();
    mm.add('(min-width: 768px)', function () {
      gsap.utils.toArray(SLIDE.sections).forEach(function (section) {
        gsap.fromTo(section,
          { y: SLIDE.shift },
          {
            y: '0em',
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: SLIDE.start,
              end: SLIDE.end,
              scrub: true,
              invalidateOnRefresh: true
            }
          }
        );
      });
    });
  }

  /* ---------- 9. BEWEGENDE ACHTERGROND, PER SECTIE ----------
     Een sectie die bij het laden al in beeld is, begint zijn beweging
     op nul (clamp), zodat de kolommen dan in hun beginstand staan.
     Elke .background_stripes wordt opgedeeld in kolommen die verschuiven en
     draaien terwijl hun eigen sectie door beeld scrolt. Waar de
     kolommen beginnen, komt uit Background position in het
     Style-panel. Elke orb (.background_blob) zakt en groeit licht mee. */
  var BG = {
    columns: 8,
    travel: 33.3,
    turn: 45,
    orbShift: 12,
    orbScale: 1.12
  };

  var sectionOf = function (el) { return el.closest('section') || el.parentElement; };

  /* De orb (.background_blob) toont alleen zijn linkerhelft. Zijn rechterrand
     wordt hier op de dichtstbijzijnde kolomrand gelegd, zodat er nooit
     een strook tussen orb en kolom zit. Opnieuw bij elke resize. */
  var bgSnaps = [];

  if (!reduced) {
    gsap.utils.toArray('.background_stripes').forEach(function (stripes) {
      var cs = getComputedStyle(stripes);
      var gradient = cs.backgroundImage;
      if (!gradient || gradient === 'none') return;
      var startX = (cs.backgroundPositionX || '0px').split(',')[0].trim();

      gradient = gradient.replace(
        /linear-gradient\(\s*(-?[\d.]+deg)\s*,/,
        'linear-gradient(calc($1 + var(--bg-turn, 0deg)),'
      );

      var wrap = document.createElement('div');
      wrap.className = 'bg__cols';
      wrap.style.left = 'calc(' + startX + ' - var(--col))';
      var grads = [];
      var addCol = function () {
        var col = document.createElement('div');
        col.className = 'bg__col';
        var grad = document.createElement('div');
        grad.className = 'bg__grad';
        grad.style.backgroundImage = gradient;
        col.appendChild(grad);
        wrap.appendChild(col);
        grads.push(grad);
        return col;
      };

      /* Genoeg kolommen voor de volle breedte, ook op een breed scherm:
         meet een kolom en vul de sectie, met twee extra als marge. */
      stripes.style.backgroundImage = 'none';
      stripes.appendChild(wrap);
      var colWidth = addCol().offsetWidth || 1;
      var needed = Math.max(BG.columns, Math.ceil(stripes.offsetWidth / colWidth) + 2);
      for (var i = 1; i < needed; i++) addCol();

      var bgLayer = stripes.parentElement;
      var blobs = bgLayer ? Array.prototype.slice.call(bgLayer.querySelectorAll('.background_blob')) : [];
      blobs.forEach(function (blob) {
        var snap = function () {
          blob.style.left = '';
          var half = blob.offsetWidth / 2;
          var edge = blob.offsetLeft + half;
          var step = wrap.firstChild ? wrap.firstChild.offsetWidth : 0;
          if (!step) return;
          var n = Math.round((edge - wrap.offsetLeft) / step);
          blob.style.left = (wrap.offsetLeft + n * step - half) + 'px';
        };
        snap();
        bgSnaps.push(snap);
      });
      gsap.set(stripes, { '--bg-turn': '0deg' });

      gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: sectionOf(stripes),
          start: 'clamp(top bottom)',
          end: 'bottom top',
          scrub: true
        }
      })
        .to(grads, { xPercent: BG.travel }, 0)
        .to(stripes, { '--bg-turn': BG.turn + 'deg' }, 0);
    });

    gsap.utils.toArray('.background_blob').forEach(function (blob) {
      gsap.fromTo(blob,
        { yPercent: -BG.orbShift, scale: 1 },
        {
          yPercent: BG.orbShift,
          scale: BG.orbScale,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionOf(blob),
            start: 'clamp(top bottom)',
            end: 'bottom top',
            scrub: true,
            invalidateOnRefresh: true
          }
        }
      );
    });
  }

  /* ---------- 10. PARALLAX OP BEELDEN ---------- */
  /* shift = beweging in procenten van de fotohoogte, naar boven en naar
     beneden. zoom = vergroting in het kader. Houd shift onder de helft
     van de ruimte die zoom geeft: bij zoom 1.2 maximaal 10.
     De parallax beweegt alleen yPercent. De vergroting staat er los
     van, zodat de hover hieronder hem kan veranderen zonder de
     parallax te storen. */
  var PX = {
    shift: 8,
    zoom: 1.2,
    frames: '.steps_media, .feature_media, .contract_media, .spec-card_media, .spec-detail_item-media, .spec-detail_other-media'
  };

  if (!reduced) {
    gsap.utils.toArray(PX.frames).forEach(function (frame) {
      var img = frame.querySelector('img');
      if (!img) return;

      gsap.set(img, { scale: PX.zoom });
      gsap.fromTo(img,
        { yPercent: -PX.shift },
        {
          yPercent: PX.shift,
          ease: 'none',
          scrollTrigger: {
            trigger: frame,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
            invalidateOnRefresh: true
          }
        }
      );
    });
  }

  /* ---------- 10a. HERO BEHANDELPAGINA: FOTO EN KADER ----------
     De hero staat bij het laden al in beeld. Daarom begint de beweging
     bovenaan de pagina en niet, zoals hierboven, onderaan het scherm.
     De foto beweegt binnen zijn kader. Het kader zakt zelf licht mee
     en blijft zo iets achter bij de tekst ernaast.
     zoom     = vergroting van de foto in het kader
     from, to = begin- en eindstand van de foto, in procenten van de
                fotohoogte. Houd beide onder de helft van de ruimte die
                zoom geeft: bij zoom 1.25 maximaal 12.5. Een from dicht
                bij 0 houdt de uitsnede bij het openen ruim.
     frame    = hoe ver het kader zakt, in em. Alleen op desktop, waar
                de foto naast de tekst staat. 0 = kader staat stil. */
  var HEROPX = { zoom: 1.25, from: -4, to: 12, frame: 3 };

  if (!reduced) {
    gsap.utils.toArray('.spec-detail_hero-media').forEach(function (frame) {
      var img = frame.querySelector('img');
      if (!img) return;

      gsap.set(img, { scale: HEROPX.zoom });
      gsap.timeline({
        defaults: { ease: 'none', duration: 1 },
        scrollTrigger: {
          trigger: frame,
          start: 0,
          end: 'bottom top',
          scrub: true,
          invalidateOnRefresh: true
        }
      })
        .fromTo(img, { yPercent: HEROPX.from }, { yPercent: HEROPX.to }, 0)
        .fromTo(frame, { y: 0 }, {
          y: function () {
            if (!window.matchMedia('(min-width: 992px)').matches) return 0;
            return HEROPX.frame * parseFloat(getComputedStyle(frame).fontSize);
          }
        }, 0);
    });
  }

  /* ---------- 10b. SAMENHANG: FOTO VERGROOT BIJ HOVER ----------
     De kaarten onder "Hangt vaak samen met" op de behandelingspagina's.
     Dit kan niet in CSS: GSAP beheert de transform van deze foto's
     en zet de losse CSS-eigenschap scale daarbij op none.
     grow = extra vergroting bovenop PX.zoom, duur in seconden.
     Alleen met een muis, en niet bij "beweging verminderen". */
  var HOVERZOOM = { cards: '.spec-detail_other', grow: 1.05, duur: 0.6 };

  if (!reduced && window.matchMedia('(hover: hover)').matches) {
    gsap.utils.toArray(HOVERZOOM.cards).forEach(function (card) {
      var img = card.querySelector('img');
      if (!img) return;
      var zoomTo = function (s) {
        gsap.to(img, { scale: s, duration: HOVERZOOM.duur, ease: 'power3.out', overwrite: 'auto' });
      };
      var grow = function () { zoomTo(PX.zoom * HOVERZOOM.grow); };
      var back = function () { zoomTo(PX.zoom); };
      card.addEventListener('mouseenter', grow);
      card.addEventListener('mouseleave', back);
      card.addEventListener('focus', function () { if (card.matches(':focus-visible')) grow(); });
      card.addEventListener('blur', back);
    });
  }

  /* ---------- 11. FOOTER -----------
     De footer (.footer_component) ligt vast onderin het scherm. De pagina krijgt
     onderaan net zoveel ruimte als de footer hoog is. Alleen de
     inhoud van de footer schuift licht mee. */
  var FOOTER = { shift: 20 };

  var siteFooter = document.querySelector('.footer_component');
  var footerInner = siteFooter ? siteFooter.querySelector('.padding-global') : null;

  var fitFooter = function () {
    if (!pageWrap || !siteFooter) return;
    pageWrap.style.marginBottom = siteFooter.offsetHeight + 'px';
  };

  if (pageWrap && siteFooter) {
    fitFooter();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
    }

    if (!reduced && footerInner) {
      gsap.fromTo(footerInner,
        { yPercent: FOOTER.shift },
        {
          yPercent: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: pageWrap,
            start: 'bottom bottom',
            end: function () { return '+=' + siteFooter.offsetHeight; },
            scrub: true,
            invalidateOnRefresh: true
          }
        }
      );
    }
  }

  /* ---------- 12. HERBEREKENEN EN RESIZE ----------
     ScrollTrigger rekent zelf alles opnieuw na het laden en na een
     resize. Vlak daarvoor worden de orbs op hun kolomrand gelegd en
     krijgt de footer zijn ruimte, zodat de nieuwe maten meetellen. */
  ScrollTrigger.addEventListener('refreshInit', function () {
    bgSnaps.forEach(function (fn) { fn(); });
    fitFooter();
  });

  var rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(closeMega, 200);
  });
})();