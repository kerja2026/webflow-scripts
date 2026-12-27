/* ═══════════════════════════════════════════════════════════
   CROSSFIT HENGELO — Home-pagina
   Alleen op de homepage laden (page footer), NIET site-breed.
   Vereist: GSAP + ScrollTrigger + SplitText (site-breed in <head> geladen).
   Let op: video-autoplay staat al in crossfithengelo.js.
   Bij prefers-reduced-motion beweegt er niets. De tekst, de marquee en
   de proefles-knop blijven gewoon zichtbaar.
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var hasGsap = typeof gsap !== 'undefined';
  var hasScrollTrigger = typeof ScrollTrigger !== 'undefined';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Zelfde wachttijd als in crossfithengelo.js: eerst het overgangs-overlay. */
  var INTRO_DELAY = 0.7;

  var ready = function (fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  };
  var debounce = function (fn, ms) {
    var t;
    return function () { clearTimeout(t); t = setTimeout(fn, ms); };
  };

  /* Koppelingen: data-hero-line (hero-regel), data-marquee (sectie),
     data-marquee-track (bewegende band), data-marquee-item (tekst).
     De oude klassen staan erachter als terugval. */

  /* ─── Hero text mask ───────────────────────────────────────── */
  ready(function () {
    if (!hasGsap || reduceMotion) return;
    var lines = document.querySelectorAll('[data-hero-line], .header_line-mask .header_line, .line-mask .line-inner');
    if (!lines.length) return;
    gsap.from(lines, {
      clipPath: 'inset(0 100% 0 0)',
      duration: 1,
      stagger: 0.2,
      ease: 'power4.inOut',
      delay: INTRO_DELAY,
      onComplete: function () {
        gsap.set(lines, { clipPath: 'none' });
        /* Pas na de onthulling: anders knipt de clip-path de letters af */
        initHeroScatter(lines);
      }
    });
  });

  /* ─── Hero: letters in groepjes omhoog bij scrollen ────────────
     Alleen desktop (vanaf 992px). Elke regel wordt opgeknipt in willekeurige
     groepjes van 1 tot 3 letters; de video-inzet is een eigen groepje.
     Elk groepje krijgt een eigen snelheid, curve en startmoment.
     Overlap kan niet: elk frame mag een groepje niet verder omhoog dan tot
     MIN_GAP onder het groepje dat erboven staat (gemeten op de letterranden). */
  function initHeroScatter(lines) {
    if (typeof SplitText === 'undefined' || !hasScrollTrigger) return;
    var header = document.querySelector('[data-hero], .header_component');
    var video = document.querySelector('[data-hero-video], .header_video');
    if (!header) return;
    lines = Array.prototype.slice.call(lines);

    var TRAVEL = 0.5;                                  /* deel van de headerhoogte bij snelheid 1 */
    var BANDS = [[1.2, 2.4], [0.6, 2.0], [0.2, 1.6]];  /* snelheden per regel */
    var EASES = ['none', 'power2.in', 'power2.out', 'power3.inOut', 'sine.inOut', 'expo.in'];
    var MIN_GAP_REM = 0.375;                           /* 6px bij 16px root */
    var SMOOTH = 0.09;                                 /* naloop van de scroll, per frame bij 60 fps */

    var canvas = document.createElement('canvas').getContext('2d');
    function inkBox(el) {
      var r = el.getBoundingClientRect();
      if (el.tagName === 'VIDEO') return [r.left, r.right, r.top, r.bottom];
      var cs = getComputedStyle(el);
      canvas.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      var m = canvas.measureText(el.textContent);
      var base = r.top + (r.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
      return [r.left - m.actualBoundingBoxLeft, r.left + m.actualBoundingBoxRight,
              base - m.actualBoundingBoxAscent, base + m.actualBoundingBoxDescent];
    }

    var mm = gsap.matchMedia();
    mm.add('(min-width: 992px)', function () {
      var groups = [];
      var splits = [];
      var pairs = [];
      var H = 0;
      var minGap = 0;
      var p = 0;
      var dirty = true;

      lines.forEach(function (line, li) {
        var split = SplitText.create(line, { type: 'chars', charsClass: 'hero-char' });
        splits.push(split);
        var chars = split.chars;
        var band = BANDS[li] || BANDS[BANDS.length - 1];
        var add = function (els) {
          groups.push({
            line: li,
            els: els,
            speed: gsap.utils.random(band[0], band[1]),
            ease: gsap.parseEase(EASES[Math.floor(Math.random() * EASES.length)]),
            delay: gsap.utils.random(0, 0.25),
            y: 0
          });
        };
        /* De video-inzet ([data-hero-inset]) staat op de plek van letters die
           alleen voor schermlezers zijn. Die letters doen niet mee; de video
           is een eigen groepje in zijn regel. */
        var inset = line.querySelector('[data-hero-inset]');
        var rest = chars.filter(function (c) { return !(inset && inset.contains(c)); });
        var i = 0;
        while (i < rest.length) {
          var size = 1 + Math.floor(Math.random() * 3);
          add(rest.slice(i, i + size));
          i += size;
        }
        if (video && line.contains(video)) add([video]);
      });

      /* Rustpositie meten en vastleggen welke groepjes boven elkaar staan */
      function measure() {
        H = header.offsetHeight;
        minGap = MIN_GAP_REM * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
        groups.forEach(function (g) { gsap.set(g.els, { y: 0 }); });
        groups.forEach(function (g) {
          var boxes = g.els.map(inkBox);
          g.box = [
            Math.min.apply(null, boxes.map(function (b) { return b[0]; })),
            Math.max.apply(null, boxes.map(function (b) { return b[1]; })),
            Math.min.apply(null, boxes.map(function (b) { return b[2]; })),
            Math.max.apply(null, boxes.map(function (b) { return b[3]; }))
          ];
        });
        pairs = [];
        groups.forEach(function (lo) {
          groups.forEach(function (up) {
            if (up.line >= lo.line) return;
            if (up.box[1] <= lo.box[0] || lo.box[1] <= up.box[0]) return;
            pairs.push({ up: up, lo: lo, gap: lo.box[2] - up.box[3] });
          });
        });
        groups.forEach(function (g) { gsap.set(g.els, { y: g.y }); });
        dirty = true;
      }

      var st = ScrollTrigger.create({ trigger: header, start: 0, end: 'bottom top' });

      function tick(time, deltaTime) {
        var f = Math.min(deltaTime, 100) / 16.667;
        var target = st.progress;
        if (p === target && !dirty) return;
        dirty = false;
        p += (target - p) * (1 - Math.pow(1 - SMOOTH, f));
        if (Math.abs(target - p) < 0.0005) p = target;
        groups.forEach(function (g) {
          var q = Math.max(0, Math.min(1, (p - g.delay) / (1 - g.delay)));
          g.y = -H * TRAVEL * g.speed * g.ease(q);
        });
        /* Van boven naar onder: nooit verder omhoog dan het groepje erboven toelaat */
        for (var li = 1; li < lines.length; li++) {
          for (var k = 0; k < pairs.length; k++) {
            var pr = pairs[k];
            if (pr.lo.line !== li) continue;
            var limit = pr.up.y - pr.gap + minGap;
            if (pr.lo.y < limit) pr.lo.y = limit;
          }
        }
        groups.forEach(function (g) { gsap.set(g.els, { y: g.y }); });
      }

      var onResize = debounce(measure, 150);
      measure();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
      window.addEventListener('resize', onResize);
      gsap.ticker.add(tick);

      /* Onder 992px of bij verlaten: alles terug naar de gewone tekst */
      return function () {
        gsap.ticker.remove(tick);
        window.removeEventListener('resize', onResize);
        st.kill();
        groups.forEach(function (g) { gsap.set(g.els, { clearProps: 'transform' }); });
        splits.forEach(function (s) { s.revert(); });
      };
    });
  }

  /* ─── Marquee ──────────────────────────────────────────────── */
  ready(function () {
    var wrapper = document.querySelector('[data-marquee-track], .marquee_track, .scrolling-text-wrapper');
    var original = wrapper && wrapper.querySelector('[data-marquee-item], .marquee_text, .scrolling-text');
    if (!wrapper || !original) return;

    var itemWidth = 0;

    /* Kopieën maken we één keer, direct bij het laden. Dat moet vóór de
       Webflow-interacties starten: daarna kopieer je ook hun tijdelijke
       beginstaat (bijvoorbeeld opacity 0), en blijven de kopieën onzichtbaar.
       Daarom nooit opnieuw kopiëren, alleen opnieuw meten.
       We maken genoeg kopieën voor het breedste scherm van dit apparaat.
       Kopieën zijn verborgen voor schermlezers. */
    function measure() {
      itemWidth = original.getBoundingClientRect().width;
    }

    measure();
    if (itemWidth) {
      var breedste = Math.max(window.innerWidth, window.screen.width || 0, window.screen.height || 0);
      var copies = Math.max(1, Math.ceil(breedste / itemWidth)) + 1;
      for (var i = 0; i < copies; i++) {
        var clone = original.cloneNode(true);
        clone.setAttribute('aria-hidden', 'true');
        clone.setAttribute('data-marquee-clone', '');
        wrapper.appendChild(clone);
      }
    }

    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    window.addEventListener('load', measure);
    window.addEventListener('resize', debounce(measure, 150));

    /* Reduced motion: statische band, geen beweging */
    if (reduceMotion || !hasGsap) return;

    var xPos = 0;
    var currentSpeed = 0;
    /* px per frame bij 60 fps, geschaald met de Osmo-rootgrootte */
    var baseSpeed = -1.5 * ((parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16);
    var targetSpeed = baseSpeed;
    var inView = true;
    var setX = gsap.quickSetter(wrapper, 'x', 'px');

    /* Scrollsnelheid stuurt de marquee */
    if (hasScrollTrigger) {
      ScrollTrigger.create({
        trigger: document.body,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: function (self) {
          targetSpeed = gsap.utils.clamp(-30, 30, self.getVelocity() * -0.04);
        }
      });
    }

    /* Niet rekenen als de band buiten beeld staat */
    var section = wrapper.closest('[data-marquee], .section_marquee, .scrolling_text_section') || wrapper;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
      }).observe(section);
    }

    /* Snelheid per tijd, niet per frame: gelijk op 60 en 120 Hz schermen */
    gsap.ticker.add(function (time, deltaTime) {
      if (!inView || !itemWidth) return;
      var f = Math.min(deltaTime, 100) / 16.667;
      currentSpeed += (targetSpeed - currentSpeed) * (1 - Math.pow(1 - 0.08, f));
      targetSpeed += (baseSpeed - targetSpeed) * (1 - Math.pow(1 - 0.03, f));
      xPos += currentSpeed * f;
      if (xPos <= -itemWidth) xPos += itemWidth;
      if (xPos >= 0) xPos -= itemWidth;
      setX(xPos);
    });
  });

  /* ─── Zwevende proefles-knop ───────────────────────────────────
     Positie, maat en fade-in staan in crossfithengelo.css. Dit script
     voegt alleen beweging toe met transform (geen layout per frame).
     Zonder dit script staat de knop er nog steeds. */
  ready(function () {
    var btn = document.getElementById('proefles-btn');
    if (!btn || reduceMotion) return;

    var img = btn.querySelector('img');

    var FLOAT_RANGE      = 10;
    var FLOAT_SPEED      = 0.001;
    var TILT_RANGE       = 12;
    var TILT_SPEED       = 0.001;
    var SCROLL_INFLUENCE = 40;
    var ATTRACT_RADIUS   = 700;
    var ATTRACT_STRENGTH = 0.5;

    var restCX = 0, restCY = 0, btnTop = 0, btnHeight = 0;
    var lastTx = 0, lastTy = 0;

    var offY = 0;              /* verticale afstand tot de ruststand */
    var entered = false;
    var startTime = null;
    var lastTime = null;
    var targetShift = 0;
    var currentShift = 0;
    var lastScrollY = window.scrollY;
    var mouseX = -1000;
    var mouseY = -1000;
    var currentAttractX = 0;
    var currentAttractY = 0;

    /* Het echte midden van de knop, ook na resize of rotatie.
       De huidige transform rekenen we eruit. */
    function measure() {
      var r = btn.getBoundingClientRect();
      restCX = r.left + r.width / 2 - lastTx;
      restCY = r.top + r.height / 2 - lastTy;
      btnTop = r.top - lastTy;
      btnHeight = r.height;
    }

    document.addEventListener('mousemove', function (e) {
      mouseX = e.clientX;
      mouseY = e.clientY;
    }, { passive: true });

    window.addEventListener('scroll', function () {
      var delta = window.scrollY - lastScrollY;
      lastScrollY = window.scrollY;
      if (!entered) return;
      targetShift += delta * 0.4;
      targetShift = Math.max(-SCROLL_INFLUENCE, Math.min(SCROLL_INFLUENCE, targetShift));
    }, { passive: true });

    window.addEventListener('resize', debounce(measure, 150));

    function loop(timestamp) {
      if (startTime === null) { startTime = timestamp; lastTime = timestamp; }
      var dt = Math.min(timestamp - lastTime, 100);
      lastTime = timestamp;
      var f = dt / 16.667;   /* 1 bij 60 fps */

      var t = timestamp - startTime;
      var floatOffset = Math.sin(t * FLOAT_SPEED) * FLOAT_RANGE;
      var tiltAngle   = Math.sin(t * TILT_SPEED)  * TILT_RANGE;

      if (!entered) {
        offY += (0 - offY) * (1 - Math.pow(1 - 0.07, f));
        if (Math.abs(offY) < 0.5) {
          offY = 0;
          entered = true;
        }
      } else {
        /* Scroll shift */
        currentShift += (targetShift - currentShift) * (1 - Math.pow(1 - 0.04, f));
        targetShift  *= Math.pow(0.92, f);
        offY = currentShift;

        /* Cursor aantrekking, gemeten vanaf het echte midden van de knop */
        var dx = mouseX - restCX;
        var dy = mouseY - (restCY + offY + floatOffset);
        var dist = Math.sqrt(dx * dx + dy * dy);
        var attractX = 0;
        var attractY = 0;
        if (dist < ATTRACT_RADIUS) {
          var strength = (1 - dist / ATTRACT_RADIUS) * ATTRACT_STRENGTH;
          attractX = dx * strength;
          attractY = dy * strength;
        }
        var k = 1 - Math.pow(1 - 0.04, f);
        currentAttractX += (attractX - currentAttractX) * k;
        currentAttractY += (attractY - currentAttractY) * k;
      }

      lastTx = currentAttractX;
      lastTy = offY + floatOffset + currentAttractY;
      btn.style.transform = 'translate3d(' + lastTx + 'px,' + lastTy + 'px,0)';
      if (img) img.style.transform = 'rotate(' + tiltAngle + 'deg)';
      requestAnimationFrame(loop);
    }

    /* Zelfde start als voorheen: 1,5 s na het laden, tegelijk met de fade-in */
    setTimeout(function () {
      measure();
      offY = -(btnTop + btnHeight + 20);   /* net boven het scherm */
      requestAnimationFrame(loop);
    }, 1500);
  });
})();
