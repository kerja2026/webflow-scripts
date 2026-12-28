/* ═══════════════════════════════════════════════════════════
   CROSSFIT HENGELO — Home-pagina
   Alleen op de homepage laden (page footer), NIET site-breed.
   Vereist: GSAP + ScrollTrigger + SplitText (site-breed in <head> geladen).
   Let op: video-autoplay staat al in crossfithengelo.js.
   Onderaan: hero-intro (section_header), slider, strength en timer.
   Stijlen voor deze pagina staan in home.css (page head).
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

  /* Koppelingen: data-marquee (sectie),
     data-marquee-track (bewegende band), data-marquee-item (tekst).
     De oude klassen staan erachter als terugval. */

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

/* ═══════════════════════════════════════════════════════════
   section_header: hero-intro en scroll-overgang.
   Laden: tekst per willekeurig lettergroepje, video van 10x10px naar fullscreen, tekst en navbar naar licht.
   Daarna pas komen hamburgermenu, logo en abonnementenknop binnen, in die volgorde.
   De tekst achter de video (header_intro) wordt pas zichtbaar als de video fullscreen is.
   Scrollen (pin 2 schermhoogtes): kader krimpt tot het middelste van drie gelijke vlakken in 16:9,
   met links en rechts een foto (data-hero-photo) die van buiten het beeld mee naar binnen schuift.
   Tussen de buitenste vlakken en de browserrand 2rem, tussen de vlakken 1,5rem.
   Daarna schuift alles omhoog, de foto's een fractie (8vh) sneller dan de video, en laat de pin los.
   De video pauzeert zodra 99% van het kader uit beeld is en speelt verder als hij terugkomt.
   (verplaatst uit de custom code van de Home-pagina)
   ═══════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded',function(){
  var h=document.querySelector('[data-hero-heading]'),video=document.querySelector('.header_video');
  var header=document.querySelector('.section_header'),nav=document.querySelector('.navbar_wrapper');
  var content=document.querySelector('.header_content'),introText=document.querySelector('.header_intro');
  if(!h||!video||!header)return;
  var DARK='#0c0c0b',LIGHT='#efe4d5';
  var layout=document.querySelector('.navbar_layout');
  var navItems=layout?[].slice.call(layout.children):[];
  var text=h.textContent.trim();
  h.setAttribute('aria-label',text);
  var groups=[];h.innerHTML='';
  text.split(' ').forEach(function(w){
    var word=document.createElement('span');word.className='header_word';word.setAttribute('aria-hidden','true');
    for(var i=0;i<w.length;){var n=1+Math.floor(Math.random()*3);var g=document.createElement('span');g.className='header_group';g.textContent=w.slice(i,i+n);word.appendChild(g);groups.push(g);i+=n;}
    h.appendChild(word);
  });
  var words=[].slice.call(h.querySelectorAll('.header_word'));
  function fit(){
    h.style.fontSize='100px';
    var p=h.parentElement,cs=getComputedStyle(p);
    var avail=p.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
    var w=window.matchMedia('(max-width: 767px)').matches?Math.max.apply(null,words.map(function(x){return x.getBoundingClientRect().width})):h.scrollWidth;
    h.style.fontSize=(100*avail/w)+'px';
  }
  fit();
  if('ResizeObserver' in window)new ResizeObserver(fit).observe(h.parentElement);
  if(document.fonts)document.fonts.ready.then(fit);

  var introDone=false;
  function light(on){if(nav)nav.classList.toggle('is-light',on)}
  /* Videokader en foto's. frame.p = krimpen (0-1), frame.q = omhoog schuiven (0-1).
     Alleen na de intro, anders botst het met de groei-animatie */
  var frame={p:0,q:0,cx:0,cy:0};
  var comp=video.parentElement;
  var photoL=document.querySelector('[data-hero-photo="left"]'),photoR=document.querySelector('[data-hero-photo="right"]');
  var RATIO=16/9,LEAD=.08;
  function rem(){return parseFloat(getComputedStyle(document.documentElement).fontSize)||16}
  function clip(){
    if(!introDone)return;
    var R=rem(),gap=1.5*R,avail=window.innerWidth-4*R;
    var w=(avail-2*gap)/3,hEnd=w/RATIO;
    var vw=video.offsetWidth,vh=video.offsetHeight;
    frame.cx=Math.max(0,(vw-w)/2)*frame.p;frame.cy=Math.max(0,(vh-hEnd)/2)*frame.p;
    video.style.clipPath='inset('+frame.cy+'px '+frame.cx+'px)';
    if(!photoL||!photoR)return;
    var show=frame.p>.001;
    photoL.style.visibility=photoR.style.visibility=show?'visible':'hidden';
    if(!show)return;
    /* Posities ten opzichte van header_component, gemeten op het zichtbare kader */
    var r=video.getBoundingClientRect(),c=comp.getBoundingClientRect();
    var top=r.top-c.top+frame.cy,h=r.height-2*frame.cy,pw=h*RATIO;
    var left=r.left-c.left+frame.cx,right=r.right-c.left-frame.cx;
    var y=top-frame.q*LEAD*window.innerHeight;
    photoL.style.width=photoR.style.width=pw+'px';
    photoL.style.height=photoR.style.height=h+'px';
    photoL.style.transform='translate('+(left-gap-pw)+'px,'+y+'px)';
    photoR.style.transform='translate('+(right+gap)+'px,'+y+'px)';
  }
  /* Video staat fullscreen: pas nu mag de tekst achter de video zichtbaar worden */
  function finish(){introDone=true;video.style.visibility='visible';clip();if(introText)introText.style.visibility='visible'}
  var hasGsap=typeof gsap!=='undefined';
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- 1. intro bij laden ---- */
  if(!hasGsap||reduce){
    h.style.visibility='visible';groups.forEach(function(g){g.style.opacity=1;g.style.color=LIGHT});finish();light(window.scrollY<10);
  }else{
    var shuffle=function(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a};
    gsap.set(groups,{opacity:0,color:DARK});h.style.visibility='visible';
    /* Navigatie verborgen tot de video fullscreen staat */
    if(navItems.length)gsap.set(navItems,{autoAlpha:0,y:-16});
    var box={x:0,y:0};
    var tl=gsap.timeline({delay:0.7});
    tl.to(shuffle(groups),{opacity:1,duration:.6,ease:'power3.out',stagger:.06});
    tl.call(function(){box.x=(video.offsetWidth-10)/2;box.y=(video.offsetHeight-10)/2;video.style.clipPath='inset('+box.y+'px '+box.x+'px)';video.style.visibility='visible'},null,'+=.3');
    tl.to(box,{x:0,y:0,duration:1.4,ease:'power4.inOut',onUpdate:function(){video.style.clipPath='inset('+box.y+'px '+box.x+'px)'},onComplete:finish},'+=.15');
    tl.call(function(){if(window.scrollY<10)light(true)},null,'<.45');
    tl.to(shuffle(groups),{color:LIGHT,duration:.35,ease:'power1.out',stagger:.05},'<');
    /* Video fullscreen en tekst licht: hamburgermenu, logo, abonnementenknop */
    if(navItems.length)tl.to(navItems,{autoAlpha:1,y:0,duration:.6,ease:'power3.out',stagger:.2,clearProps:'transform'},'>');
  }

  /* ---- 2. scroll: krimpen, omhoog, loslaten ----
     0    - 0.45 : kader krimpt naar het middelste vlak, foto's schuiven binnen, kop vervaagt
     0.45 - 1    : kader en foto's schuiven omhoog (video 70%, foto's 8vh extra)
     daarna       : pin los, tekst en video scrollen mee met de pagina */
  if(hasGsap&&typeof ScrollTrigger!=='undefined'){
    gsap.registerPlugin(ScrollTrigger);
    var st=gsap.timeline({scrollTrigger:{trigger:header,start:'top top',end:'+=200%',pin:true,scrub:1,
      onUpdate:function(s){if(introDone)light(s.progress<.08)},
      onLeave:function(){light(false)},
      onLeaveBack:function(){if(introDone)light(true)}}});
    st.to(frame,{p:1,ease:'none',duration:.45},0);
    if(content)st.to(content,{opacity:0,ease:'none',duration:.2},0);
    st.to(video,{yPercent:-70,ease:'none',duration:.55},.45);
    st.to(frame,{q:1,ease:'none',duration:.55},.45);
    /* Per frame bijwerken: het kader verschuift ook door de pin en de scrub-naloop */
    gsap.ticker.add(clip);
    window.addEventListener('resize',clip);
  }

  /* ---- 3. video pauzeren als het kader voor 99% uit beeld is ----
     Gemeten op het zichtbare kader (na clip en verschuiving), niet op het hele element.
     Weer in beeld: verder spelen waar hij stopte. Per frame, zodat ook de scrub-naloop meetelt. */
  var playing=true;
  function share(){
    var r=video.getBoundingClientRect(),cx=frame.cx,cy=frame.cy;
    var t=r.top+cy,b=r.bottom-cy,l=r.left+cx,rt=r.right-cx,a=(b-t)*(rt-l);
    if(a<=0)return 0;
    var vw=Math.max(0,Math.min(rt,window.innerWidth)-Math.max(l,0)),vh=Math.max(0,Math.min(b,window.innerHeight)-Math.max(t,0));
    return vw*vh/a;
  }
  function checkVideo(){
    if(!introDone)return;
    var on=share()>.01;
    if(on===playing)return;
    playing=on;
    if(on){var p=video.play();if(p&&p.catch)p.catch(function(){})}else video.pause();
  }
  if(hasGsap)gsap.ticker.add(checkVideo);else window.addEventListener('scroll',checkVideo,{passive:true});
  window.addEventListener('resize',checkVideo);
});

/* ═══════════════════════════════════════════════════════════
   section_slider: pint en scrolt horizontaal tot de laatste kaart
   (verplaatst uit de custom code van de Home-pagina)
   ═══════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded',function(){
  if(typeof gsap==='undefined'||typeof ScrollTrigger==='undefined')return;
  var s=document.querySelector('[data-slider]'),t=s&&s.querySelector('.slider_track');
  if(!t)return;
  gsap.registerPlugin(ScrollTrigger);
  var d=function(){return Math.max(0,t.scrollWidth-s.clientWidth)};
  gsap.to(t,{x:function(){return -d()},ease:'none',scrollTrigger:{trigger:s,start:'top top',end:function(){return '+='+d()},pin:true,scrub:1,anticipatePin:1,invalidateOnRefresh:true}});
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
  window.addEventListener('load',function(){ScrollTrigger.refresh()});
});

/* ═══════════════════════════════════════════════════════════
   section_strength: binnenkomen met parallax, vastpinnen tot alle foto's links en rechts uit beeld zijn
   (verplaatst uit de custom code van de Home-pagina)
   ═══════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded',function(){
  if(typeof gsap==='undefined'||typeof ScrollTrigger==='undefined')return;
  var section=document.querySelector('[data-strength]');if(!section)return;
  var imgs=[].slice.call(section.querySelectorAll('.strength_image'));if(!imgs.length)return;
  gsap.registerPlugin(ScrollTrigger);
  /* 1. Binnenkomen: elke foto loopt met eigen snelheid achter op de tekst (data-lag = deel van de schermhoogte) */
  gsap.timeline({scrollTrigger:{trigger:section,start:'top bottom',end:'top top',scrub:1,invalidateOnRefresh:true}})
    .fromTo(imgs,{y:function(i,el){return window.innerHeight*parseFloat(el.getAttribute('data-lag')||0)}},{y:0,ease:'none'},0);
  /* 2. Vastgepind (1,5 schermhoogte): data-dir -1 = naar links, 1 = naar rechts. Daarna loopt de pagina verder */
  function out(el){return function(){var r=el.getBoundingClientRect(),x=gsap.getProperty(el,'x'),dir=+el.getAttribute('data-dir');
    return dir<0?-(r.right-x)-40:(window.innerWidth-(r.left-x))+40}}
  var exit=gsap.timeline({scrollTrigger:{trigger:section,start:'top top',end:'+=150%',pin:true,scrub:1,invalidateOnRefresh:true}});
  imgs.forEach(function(el,i){exit.to(el,{x:out(el),ease:'power1.in',duration:.8},i*.06)});
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
});

/* ═══════════════════════════════════════════════════════════
   section_timer: drie dia's op een timer. Balkje vult in 4s, dan titel, tekst (+0,3s) en foto (+0,6s) links uit beeld.
   Zodra de foto schuift komt de volgende dia van rechts. Na dia 3 komt dia 1 terug en lopen de balkjes leeg. Pauzeert buiten beeld.
   (verplaatst uit de custom code van de Home-pagina)
   ═══════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded',function(){
  if(typeof gsap==='undefined')return;
  var sec=document.querySelector('[data-timer]');if(!sec)return;
  var slides=[].slice.call(sec.querySelectorAll('[data-timer-slide]'));if(slides.length<2)return;
  var pick=function(a){return slides.map(function(s){return s.querySelector(a)})};
  var imgs=pick('[data-timer-image]'),titles=pick('[data-timer-title]'),texts=pick('[data-timer-text]');
  var fills=[].slice.call(sec.querySelectorAll('[data-timer-fill]'));
  var BAR=4,GAP=.3,OUT=.8,SLIDE=1.1,current=null,started=false;
  var offLeft=function(el){return function(){return -(el.offsetLeft+el.offsetWidth+40)}};
  var offRight=function(){return sec.offsetWidth};
  gsap.set(fills,{scaleX:0,transformOrigin:'0% 50%'});
  slides.forEach(function(s,i){
    gsap.set(s,{zIndex:i===0?2:1});
    if(i>0){gsap.set(imgs[i],{xPercent:100});gsap.set([titles[i],texts[i]],{x:offRight});}
  });
  function step(i){
    var n=(i+1)%slides.length,at='out+='+GAP*2;
    var tl=gsap.timeline({onComplete:function(){step(n)}});
    tl.fromTo(fills[i],{scaleX:0},{scaleX:1,duration:BAR,ease:'none'});
    tl.add('out');
    tl.set(slides[n],{zIndex:2},'out').set(slides[i],{zIndex:1},'out')
      .set(imgs[n],{xPercent:100},'out').set([titles[n],texts[n]],{x:offRight},'out');
    tl.to(titles[i],{x:offLeft(titles[i]),duration:OUT,ease:'power2.in'},'out');
    tl.to(texts[i],{x:offLeft(texts[i]),duration:OUT,ease:'power2.in'},'out+='+GAP);
    tl.to(imgs[i],{xPercent:-100,duration:SLIDE,ease:'power3.inOut'},at);
    tl.to(imgs[n],{xPercent:0,duration:SLIDE,ease:'power3.inOut'},at);
    tl.to([titles[n],texts[n]],{x:0,duration:SLIDE,ease:'power3.inOut'},at);
    if(n===0)tl.to(fills,{scaleX:0,duration:.5,ease:'power2.out'},at);
    current=tl;
  }
  /* Vastplakken: de slider blijft een halve schermhoogte aan de bovenkant staan, daarna scrolt de pagina verder */
  if(typeof ScrollTrigger!=='undefined'){
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.create({trigger:sec,start:'top top',end:'+=50%',pin:true,anticipatePin:1,invalidateOnRefresh:true});
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
  }
  if(!('IntersectionObserver' in window)){step(0);return;}
  new IntersectionObserver(function(e){
    if(e[0].isIntersecting){if(!started){started=true;step(0)}else if(current)current.resume()}
    else if(current)current.pause();
  },{threshold:.25}).observe(sec);
});
