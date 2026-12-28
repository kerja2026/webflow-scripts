/* ═══════════════════════════════════════════════════════════
   CROSSFIT HENGELO — hoofdscript
   Vereist in <head>: GSAP 3.13+ + ScrollTrigger + SplitText
   Vereist in footer, vóór dit bestand: Lenis CDN (v1)

   Bewegingsvoorkeur: bij prefers-reduced-motion blijft alles
   werken en zichtbaar. Alleen de beweging vervalt (Lenis,
   parallax, reveals, hover op de navbar-verberging).
   ═══════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  var root = document.documentElement;

  /* ─── Guard: ontbreekt GSAP, ScrollTrigger of SplitText, dan
     tonen we de pagina zonder animatie. De klasse no-gsap haalt
     in crossfithengelo.css de beginstaten weg. ─── */
  if (typeof gsap === 'undefined' ||
      typeof ScrollTrigger === 'undefined' ||
      typeof SplitText === 'undefined') {
    root.classList.add('no-gsap');
    return;
  }
  gsap.registerPlugin(ScrollTrigger, SplitText);

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Osmo-schaling: zet een maat uit het ontwerp (px bij 16px root)
     om naar de huidige root-fontgrootte, zodat beweging meeschaalt. */
  var rem = function (n) {
    var root = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    return n * root / 16;
  };

  /* Wachttijd voor animaties die direct bij het laden spelen, zodat ze
     zichtbaar zijn nadat het overgangs-overlay is weggeveegd. */
  var INTRO_DELAY = 0.7;
  var CARD_TEXT_ACTIVE = '#29421F';

  /* Startpunt voor scroll-animaties.
     Gewoon 'top 90%', met twee vangnetten:
     - Staat het element bij het laden al in beeld, dan ligt het startpunt
       vóór 0 en speelt de animatie direct. (clamp() zette het startpunt
       precies op 0, en dan wacht ScrollTrigger op de eerste scroll.)
     - Ligt het startpunt voorbij het einde van de pagina, dan schuift het
       net daarvoor, zodat ook secties onderaan altijd afspelen. */
  var startBij = function (el, procent) {
    return function () {
      var top = el.getBoundingClientRect().top + window.pageYOffset;
      var start = top - window.innerHeight * procent / 100;
      var max = ScrollTrigger.maxScroll(window) - 1;
      return Math.min(start, max);
    };
  };

  /* ─── Koppelingen ───────────────────────────────────────────
     Het script zoekt elementen via data-attributen. De oude klassen
     staan erachter als terugval, zodat de live site en de Client-First-
     kopie allebei werken. Zijn alle pagina's omgezet, dan kunnen de
     oude klassen hier weg.
       data-navbar               navigatiebalk (verbergen bij scrollen)
       data-navbar-theme         krijgt de klasse navbar--light
       data-nav-theme="dark"     sectie met donkere achtergrond
       data-anim="heading"       kop met regel-reveal
       data-anim="line"          hero-regel die zichtbaar wordt
       data-anim="stagger"       kinderen faden na elkaar in
       data-anim="mask"          sectie die van onder opent
       data-parallax             parallax-afbeelding
       data-stacked-card         stacked card
       data-stacked-card-text    tekstblok in een stacked card
       data-date                 datum die naar Nederlands gaat
       data-menu-scroll          menu-overlay en -paneel (Lenis laat ze met rust)
     ─────────────────────────────────────────────────────────── */
  var SEL = {
    navbar: '[data-navbar], .nav_section',
    navbarTheme: '[data-navbar-theme], .navbar_component_wrapper',
    darkSection: '[data-nav-theme="dark"], .nav-dark-bg',
    heading: '[data-anim="heading"], .anim-heading',
    line: '[data-anim="line"], .anim-line',
    stagger: '[data-anim="stagger"], .anim-stagger',
    mask: '[data-anim="mask"], .anim-mask-section',
    parallax: '[data-parallax], .parallax_image, .parallax-img',
    card: '[data-stacked-card], .stacked-cards_card, .sc-card',
    cardText: '[data-stacked-card-text], .stacked-cards_text, .sc-card-text',
    date: '[data-date], .cms_date, .blog_date, .date_text, .cms-datum, .text-block',
    menuScroll: '[data-menu-scroll], .menu-overlay, .menu-panel'
  };

  var qsa = function (sel, root_) {
    return Array.prototype.slice.call((root_ || document).querySelectorAll(sel));
  };
  var ready = function (fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  };

  var navSection = null;
  var lenis = null;

  /* ═══════════════════════════════════════════════════════════
     DOM KLAAR
     Alles staat hier, niet meer in window.load. Wachten op load
     (alle afbeeldingen en video's) zorgde voor een flits van
     zichtbare inhoud die daarna verdween. ScrollTrigger ververst
     zijn posities zelf bij load en na het laden van de fonts.
     ═══════════════════════════════════════════════════════════ */
  ready(function () {

    navSection = document.querySelector(SEL.navbar);

    /* ─── 1. Navbar kleurwissel op donkere secties ─── */
    var navbarWrapper = document.querySelector(SEL.navbarTheme);
    if (navbarWrapper) {
      qsa(SEL.darkSection).forEach(function (section) {
        ScrollTrigger.create({
          trigger: section,
          start: 'top top',
          end: 'bottom top',
          toggleClass: { targets: navbarWrapper, className: 'navbar--light' }
        });
      });
    }

    /* ─── 2. Heading-animatie (.anim-heading) ───
       Speelt zodra de heading in beeld komt. Staat hij al in beeld bij het
       laden, dan wacht hij tot het overgangs-overlay weg is.
       Wil je het oude gedrag terug (alles meteen bij laden), haal dan het
       scrollTrigger-blok weg. */
    qsa(SEL.heading).forEach(function (heading) {
      if (reduceMotion) { gsap.set(heading, { opacity: 1 }); return; }

      var gespeeld = false;
      SplitText.create(heading, {
        type: 'lines',
        mask: 'lines',
        autoSplit: true,
        onSplit: function (self) {
          gsap.set(heading, { opacity: 1 });
          if (gespeeld) return;
          var inBeeld = heading.getBoundingClientRect().top < window.innerHeight * 0.9;
          return gsap.from(self.lines, {
            clipPath: 'inset(0 100% 0 0)',
            duration: 1,
            stagger: 0.1,
            ease: 'power4.inOut',
            delay: inBeeld ? INTRO_DELAY : 0,
            scrollTrigger: { trigger: heading, start: startBij(heading, 90), once: true },
            onComplete: function () { gespeeld = true; }
          });
        }
      });
    });

    /* ─── 3. Line reveal ([data-line-reveal]) ─── */
    if (!reduceMotion) {
      qsa('[data-line-reveal]').forEach(function (el) {
        SplitText.create(el, {
          type: 'lines',
          mask: 'lines',
          autoSplit: true,
          onSplit: function (self) {
            return gsap.from(self.lines, {
              scrollTrigger: { trigger: el, start: 'top 90%', end: 'bottom 60%', scrub: 1 },
              clipPath: 'inset(0 100% 0 0)',
              stagger: 0.15
            });
          }
        });
      });
    }

    /* ─── 4. Nederlandse datumnotatie ───
       Alleen strikte vormen (ISO of maandnaam + 4-cijferig jaar), zodat
       los getal of jaartal in .text-block niet wordt herschreven. */
    var DATUM_VORM = /^(\d{4}-\d{2}-\d{2}|[A-Za-z]{3,9}\.?\s+\d{1,2},?\s+\d{4}|\d{1,2}\s+[A-Za-z]{3,9}\.?\s+\d{4})\b/;
    var NL_DATUM = { day: 'numeric', month: 'long', year: 'numeric' };

    qsa(SEL.date).forEach(function (el) {
      var raw = el.textContent.trim();
      if (!DATUM_VORM.test(raw)) return;

      var iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      /* Kale ISO-datums lokaal opbouwen voorkomt een dag verschil */
      var date = iso
        ? new Date(+iso[1], +iso[2] - 1, +iso[3])
        : new Date(raw);

      if (!isNaN(date.getTime())) el.textContent = date.toLocaleDateString('nl-NL', NL_DATUM);
    });

    /* ─── 5. Afbeeldingen ───
       Lazy loading is hier weggehaald: op dit moment heeft de browser de
       afbeeldingen al opgevraagd, dus het deed niets. Webflow zet
       loading="lazy" standaard op afbeeldingen. Zet de hero-afbeelding in
       de Designer op Eager. */
    qsa('img').forEach(function (img) {
      img.setAttribute('decoding', 'async');
    });

    /* ─── 6. Hero-tekst (.anim-line) ─── */
    qsa(SEL.line).forEach(function (el, i) {
      if (reduceMotion) { el.classList.add('visible'); return; }
      setTimeout(function () { el.classList.add('visible'); }, INTRO_DELAY * 1000 + i * 150);
    });

    /* ─── 7. Lenis smooth scroll ───
       Uit bij prefers-reduced-motion: dan scrolt de pagina native. */
    if (!reduceMotion && typeof Lenis !== 'undefined') {
      lenis = new Lenis({
        lerp: 0.1,
        wheelMultiplier: 0.7,
        gestureOrientation: 'vertical',
        syncTouch: false
      });
      window.lenis = lenis; /* handig voor debuggen in de console */

      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);

      /* Menu-overlay: Lenis laat wiel en aanraking daar met rust. Het menu
         scrolt dan zelf, en de pagina erachter beweegt niet mee. Dit werkt
         ook zonder dat er ergens een is-menu-open klasse gezet wordt. */
      qsa(SEL.menuScroll).forEach(function (el) {
        el.setAttribute('data-lenis-prevent', '');
      });

      /* ─── 8. Lenis start/stop-controls ─── */
      qsa('[data-lenis-start], [data-lenis-stop], [data-lenis-toggle]').forEach(function (el) {
        el.addEventListener('click', function () {
          if (el.hasAttribute('data-lenis-start')) lenis.start();
          else if (el.hasAttribute('data-lenis-stop')) lenis.stop();
          else {
            el.classList.toggle('stop-scroll');
            el.classList.contains('stop-scroll') ? lenis.stop() : lenis.start();
          }
        });
      });
    }

    /* ─── 9. Navbar verbergen bij scrollen ───
       Los van Lenis, dus het werkt ook als Lenis niet laadt. De timeout toont
       de navbar weer zodra je stopt met scrollen. Wil je hem verborgen houden
       tot je omhoog scrolt, haal dan het stopTimeout-blok weg.
       Bij prefers-reduced-motion blijft de navbar altijd zichtbaar. */
    if (navSection && !reduceMotion) {
      var stopTimeout;
      ScrollTrigger.create({
        start: 0,
        end: 'max',
        onUpdate: function (self) {
          clearTimeout(stopTimeout);
          if (self.direction === 1 && self.scroll() > 10) navSection.classList.add('navbar--hidden');
          else if (self.direction === -1) navSection.classList.remove('navbar--hidden');
          stopTimeout = setTimeout(function () { navSection.classList.remove('navbar--hidden'); }, 300);
        }
      });
    }

    /* ─── 10. Video autoplay-fix (Safari iOS) ───
       Alleen video's die moeten autoplayen worden gemute. */
    qsa('video').forEach(function (video) {
      video.setAttribute('playsinline', '');
    });
    qsa('video[autoplay], video[data-autoplay]').forEach(function (video) {
      video.muted = true;
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
    });

    if (!reduceMotion) {

      /* ─── 11. Parallax (.parallax-img) ─── */
      var mm = gsap.matchMedia();
      var setupParallax = function (yRange) {
        gsap.utils.toArray(SEL.parallax).forEach(function (img) {
          gsap.fromTo(img, { y: function () { return -rem(yRange); } }, {
            y: function () { return rem(yRange); }, ease: 'none', invalidateOnRefresh: true,
            scrollTrigger: { trigger: img, start: 'top bottom', end: 'bottom top', scrub: 1 }
          });
        });
      };
      mm.add('(min-width: 768px)', function () { setupParallax(150); });
      mm.add('(max-width: 767px)', function () { setupParallax(40); });

      /* ─── 12. Cards stagger reveal (.anim-stagger) ───
         startBij() zorgt dat ook secties onderaan de pagina nog afspelen. */
      gsap.utils.toArray(SEL.stagger).forEach(function (parent) {
        gsap.from(parent.children, {
          scrollTrigger: { trigger: parent, start: startBij(parent, 25) },
          opacity: 0, y: rem(36), duration: 1.5, stagger: 0.12, ease: 'power2.out'
        });
      });

      /* ─── 13. Stacked cards scroll (.sc-card) ─── */
      var stackedCards = qsa(SEL.card);
      stackedCards.forEach(function (card, i) {
        var next = stackedCards[i + 1];
        if (!next) return;
        var tl = gsap.timeline({
          scrollTrigger: { trigger: next, start: 'top 80%', end: 'top 30%', scrub: 1 }
        });
        tl.to(card, { scale: 0.95, ease: 'none' }, 0);
        var textEl = card.querySelector(SEL.cardText);
        if (textEl) tl.to(textEl, { backgroundColor: CARD_TEXT_ACTIVE, ease: 'none' }, 0);
      });

      /* ─── 14. Groene CTA-reveal (.anim-mask-section) ─── */
      gsap.utils.toArray(SEL.mask).forEach(function (el) {
        gsap.fromTo(el,
          { clipPath: 'inset(100% 0 0 0)', y: rem(100) },
          { clipPath: 'inset(0% 0 0 0)', y: 0, duration: 1.2, ease: 'power3.out',
            scrollTrigger: { trigger: el, start: startBij(el, 95), toggleActions: 'play none none none' }
          }
        );
      });
    }

    /* ─── 15. Posities herberekenen na het laden van de fonts ───
       SplitText verandert hoogtes; zonder refresh rekenen de triggers
       met verouderde start/end-waarden. */
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
    }
  });

})();

/* ═══════════════════════════════════════════════════════════
   Scrollbalk: verschijnt bij scrollen, verdwijnt na 1 s stilstand.
   Sleepbaar met muis. Werkt samen met Lenis (window.lenis).
   Stijlen in crossfithengelo.css.
   (verplaatst uit de custom code van de site-footer)
   ═══════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded',function(){
  var doc=document.documentElement;
  var track=document.createElement('div');track.className='scrollbar_track';track.setAttribute('aria-hidden','true');
  var thumb=document.createElement('div');thumb.className='scrollbar_thumb';track.appendChild(thumb);document.body.appendChild(track);
  var hideTimer=null,hovering=false,dragging=false,startY=0,startScroll=0;
  function sizes(){var vh=window.innerHeight,h=doc.scrollHeight,max=Math.max(1,h-vh),th=Math.max(40,vh*vh/h);return {max:max,th:th,room:vh-th}}
  function update(){
    var s=sizes();
    if(s.max<=1){track.style.display='none';return}
    track.style.display='';
    thumb.style.height=s.th+'px';
    thumb.style.transform='translateY('+(window.scrollY/s.max*s.room)+'px)';
  }
  function show(){
    track.classList.add('is-active');clearTimeout(hideTimer);
    if(!hovering&&!dragging)hideTimer=setTimeout(function(){track.classList.remove('is-active')},1000);
  }
  function go(y){if(window.lenis&&window.lenis.scrollTo)window.lenis.scrollTo(y,{immediate:true});else window.scrollTo(0,y)}
  window.addEventListener('scroll',function(){update();show()},{passive:true});
  window.addEventListener('resize',update);
  if('ResizeObserver' in window)new ResizeObserver(update).observe(document.body);
  track.addEventListener('pointerenter',function(){hovering=true;clearTimeout(hideTimer)});
  track.addEventListener('pointerleave',function(){hovering=false;show()});
  thumb.addEventListener('pointerdown',function(e){
    dragging=true;startY=e.clientY;startScroll=window.scrollY;
    thumb.classList.add('is-dragging');thumb.setPointerCapture(e.pointerId);e.preventDefault();
  });
  thumb.addEventListener('pointermove',function(e){if(!dragging)return;var s=sizes();go(startScroll+(e.clientY-startY)*s.max/s.room)});
  function stop(){if(!dragging)return;dragging=false;thumb.classList.remove('is-dragging');show()}
  thumb.addEventListener('pointerup',stop);thumb.addEventListener('pointercancel',stop);
  update();
});
