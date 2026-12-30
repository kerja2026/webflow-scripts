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
   Laden: drie kaders openen elk achter een eigen masker, letters per willekeurig groepje, video van 10x10px naar fullscreen, navbar naar licht.
   De tekst achter de video (header_intro) wordt pas zichtbaar als de video fullscreen is.
   Scrollen (pin 2 schermhoogtes): kader krimpt naar 50%, schuift omhoog tot 10% van het kader in beeld is, dan loslaten.
   De video pauzeert zodra 99% van het kader uit beeld is en speelt verder als hij terugkomt.
   De video speelt tot 45,8 s en begint dan opnieuw, zodat het logo aan het eind nooit in beeld komt. Geen fades: kop opent en sluit met maskers.
   (verplaatst uit de custom code van de Home-pagina, 29-12-2026)
   ═══════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded',function(){
  var h=document.querySelector('[data-hero-heading]'),video=document.querySelector('.header_video');
  var header=document.querySelector('.section_header'),nav=document.querySelector('.navbar_wrapper');
  var content=document.querySelector('.header_content'),introText=document.querySelector('.header_intro');
  if(!h||!video||!header)return;
  var text=h.textContent.trim();
  h.setAttribute('aria-label',text);
  var groups=[];h.innerHTML='';
  text.split(' ').forEach(function(w){
    var word=document.createElement('span');word.className='header_word';word.setAttribute('aria-hidden','true');
    for(var i=0;i<w.length;){var n=1+Math.floor(Math.random()*3);var g=document.createElement('span');g.className='header_group';g.textContent=w.slice(i,i+n);word.appendChild(g);groups.push(g);i+=n;}
    h.appendChild(word);
  });
  var words=[].slice.call(h.querySelectorAll('.header_word'));
  /* Maskers per kader: twee losse waarden die elkaar niet overschrijven, zodat herladen halverwege de pagina
     en terugscrollen altijd kloppen. open = hoe ver de intro het kader opende (0-1), shut = hoe ver scrollen het sloot (0-1).
     Elk heeft een eigen willekeurige richting (c = naar/vanuit het midden, l = links, r = rechts). Per zijde telt de grootste afdekking. */
  var DIRS=['c','l','r'];
  function pickDir(){return DIRS[Math.floor(Math.random()*DIRS.length)]}
  var mask=words.map(function(){return {open:0,shut:0,inDir:pickDir(),outDir:pickDir()}});
  function cover(f,d){return d==='c'?[f*50,f*50]:d==='l'?[0,f*100]:[f*100,0]}
  function paint(){words.forEach(function(w,i){var m=mask[i],a=cover(1-m.open,m.inDir),b=cover(m.shut,m.outDir);
    w.style.clipPath='inset(0% '+Math.max(a[1],b[1])+'% 0% '+Math.max(a[0],b[0])+'%)'})}
  /* lettergrootte staat in de Designer (header_heading: min(12vw, 21vh)), zodat de drie kaders altijd passen */

  var introDone=false;
  function light(on){if(nav)nav.classList.toggle('is-light',on)}
  /* Videokader: c = inset per kant in procenten. Alleen na de intro, anders botst het met de groei-animatie */
  var frame={c:0};
  function clip(){if(introDone)video.style.clipPath='inset('+frame.c+'% '+frame.c+'%)'}
  /* Video staat fullscreen: pas nu mag de tekst achter de video zichtbaar worden */
  function finish(){introDone=true;video.style.visibility='visible';clip();if(introText)introText.style.visibility='visible'}
  var hasGsap=typeof gsap!=='undefined';
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- 1. intro bij laden ---- */
  if(!hasGsap||reduce){
    mask.forEach(function(m){m.open=1});paint();
    h.style.visibility='visible';groups.forEach(function(g){g.style.opacity=1});finish();light(window.scrollY<10);
  }else{
    var shuffle=function(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a};
    /* elk kader opent achter een eigen masker, in willekeurige volgorde en richting; letters in willekeurige groepjes */
    gsap.set(groups,{opacity:0});paint();h.style.visibility='visible';
    var box={x:0,y:0};
    var tl=gsap.timeline({delay:0.7});
    shuffle(mask).forEach(function(m,k){tl.fromTo(m,{open:0},{open:1,duration:.55,ease:'power3.inOut',onUpdate:paint},k*.18)});
    /* letters zonder fade: elk groepje springt in willekeurige volgorde aan */
    shuffle(groups).forEach(function(g,k){tl.set(g,{opacity:1},.25+k*.05)});
    tl.call(function(){box.x=(video.offsetWidth-10)/2;box.y=(video.offsetHeight-10)/2;video.style.clipPath='inset('+box.y+'px '+box.x+'px)';video.style.visibility='visible'},null,'+=.3');
    tl.to(box,{x:0,y:0,duration:1.4,ease:'power4.inOut',onUpdate:function(){video.style.clipPath='inset('+box.y+'px '+box.x+'px)'},onComplete:finish},'+=.15');
    tl.call(function(){if(window.scrollY<10)light(true)},null,'<.45');
  }

  /* ---- 2. scroll: krimpen, omhoog, loslaten ----
     0    - 0.45 : kader krimpt naar het midden tot 50% (inset 25%), kaders van de kop sluiten
     0.45 - 1    : kader schuift omhoog tot 10% ervan (5vh) in beeld is = 70vh
     daarna       : pin los, tekst en video scrollen mee met de pagina */
  if(hasGsap&&typeof ScrollTrigger!=='undefined'){
    gsap.registerPlugin(ScrollTrigger);
    var st=gsap.timeline({scrollTrigger:{trigger:header,start:'top top',end:'+=200%',pin:true,scrub:1,
      onUpdate:function(s){if(introDone)light(s.progress<.08)},
      onLeave:function(){light(false)},
      onLeaveBack:function(){if(introDone)light(true)}}});
    st.to(frame,{c:25,ease:'none',duration:.45,onUpdate:clip},0);
    /* kop verdwijnt zonder fade: elk kader sluit achter een eigen masker, in willekeurige volgorde en richting */
    mask.slice().sort(function(){return Math.random()-.5}).forEach(function(m,k){
      st.fromTo(m,{shut:0},{shut:1,ease:'power2.in',duration:.14,immediateRender:false,onUpdate:paint},k*.04);
    });
    st.to(video,{yPercent:-70,ease:'none',duration:.55},.45);
  }

  /* ---- 3. video pauzeren als het kader voor 99% uit beeld is ----
     Gemeten op het zichtbare kader (na clip en verschuiving), niet op het hele element.
     Weer in beeld: verder spelen waar hij stopte. Per frame, zodat ook de scrub-naloop meetelt. */
  var playing=true;
  function share(){
    var r=video.getBoundingClientRect(),cx=r.width*frame.c/100,cy=r.height*frame.c/100;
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
  /* ---- 4. video speelt alleen de eerste 46 seconden: vlak voor het logo terug naar het begin ----
     Elk beeld gecontroleerd, met marge, zodat er nooit een frame van het logo zichtbaar wordt. */
  var LOOP_END=45.8;
  function loopVideo(){if(video.currentTime>=LOOP_END){video.currentTime=0;if(playing){var p=video.play();if(p&&p.catch)p.catch(function(){})}}}
  video.addEventListener('timeupdate',loopVideo);
  if(hasGsap)gsap.ticker.add(function(){checkVideo();loopVideo()});else window.addEventListener('scroll',checkVideo,{passive:true});
  window.addEventListener('resize',checkVideo);
});


/* ═══════════════════════════════════════════════════════════
   section_slider: pint en scrolt horizontaal tot de laatste kaart
   (verplaatst uit de custom code van de Home-pagina, 29-12-2026)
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
   section_strength: 1. tijdens het inscrollen liggen de foto's als een dek kaarten in het midden en worden ze een voor een uitgedeeld tot een collage.
   2. raakt de collage de bovenkant van het venster, dan pint de sectie (3 schermhoogtes). Daarna, na elkaar:
      a. alle collagefoto's schuiven links en rechts helemaal uit beeld;
      b. als de collage voor 90% weg is, opent de groepsfoto ([data-strength-group]) in zes horizontale lagen, elk met een eigen willekeurige richting, moment en duur;
      c. net voor de groepsfoto helemaal open is, verschijnt elke tekstregel achter een eigen masker. De knop verschijnt samen met de laatste regel.
   (verplaatst uit de custom code van de Home-pagina, 29-12-2026)
   ═══════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded',function(){
  if(typeof gsap==='undefined'||typeof ScrollTrigger==='undefined')return;
  var section=document.querySelector('[data-strength]');if(!section)return;
  var imgs=[].slice.call(section.querySelectorAll('.strength_image'));if(!imgs.length)return;
  var lines=[].slice.call(section.querySelectorAll('.strength_line'));
  var group=section.querySelector('[data-strength-group]');
  var button=section.querySelector('.strength_button-wrapper');
  gsap.registerPlugin(ScrollTrigger);
  var TILT=[-3,2,-1.5,3,-2,1,-3,2.5,-1,2,-2.5,1.5];
  function deckW(){return Math.min(window.innerWidth*.2,320)}
  /* positie zonder de huidige verschuiving, zodat het ook na resize klopt */
  function base(el){var r=el.getBoundingClientRect(),s=section.getBoundingClientRect();
    return {cx:r.left+r.width/2-gsap.getProperty(el,'x')-s.left,cy:r.top+r.height/2-gsap.getProperty(el,'y')-s.top,w:s.width}}
  function cssRot(el){return parseFloat(getComputedStyle(el).rotate)||0}
  function dir(el){return +el.getAttribute('data-dir')||1}
  /* bij de start van het inscrollen valt de bovenrand van de sectie samen met de onderrand van het venster */
  /* Binnenkomen gebruikt x/y/scale/rotation, wegschuiven alleen xPercent: zo zitten de twee animaties elkaar nooit in de weg,
     ook niet als je snel scrolt en de ene nog naloopt terwijl de andere begint */
  gsap.set(imgs,{force3D:true,transformOrigin:'50% 50%'});
  var enter=gsap.timeline({scrollTrigger:{trigger:section,start:'top bottom',end:'top top',scrub:1.2,invalidateOnRefresh:true}});
  imgs.slice().reverse().forEach(function(el,k){
    var i=imgs.indexOf(el);
    enter.fromTo(el,{
      x:function(){var b=base(el);return b.w/2-b.cx+(i-imgs.length/2)*.6},
      y:function(){var b=base(el);return -b.cy+deckW()*.6-i},
      scale:function(){return deckW()/el.offsetWidth},
      rotation:function(){return TILT[i%TILT.length]-cssRot(el)}
    },{x:0,y:0,scale:1,rotation:0,ease:'power2.inOut',duration:.75},.2+k*.06);
  });
  /* afstand naar buiten beeld in procenten van de eigen breedte, gemeten op de rustpositie in de layout
     (offsetLeft/offsetWidth: los van x, scale en rotatie van het binnenkomen, ook als de pagina bovenaan ververst wordt).
     De rect van de ouder bevat zijn CSS-transform al; die niet nog eens via gsap aftrekken (die waarde is na een resize verouderd).
     Marge: 60px plus 15% van de breedte voor de kanteling */
  function out(el){return function(){var s=section.getBoundingClientRect(),p=el.offsetParent||section,
      w=el.offsetWidth||1,left=p.getBoundingClientRect().left-s.left+el.offsetLeft,right=left+w,m=60+w*.15;
    return (dir(el)<0?-(right+m):(s.width-left+m))/w*100}}
  var exit=gsap.timeline({scrollTrigger:{trigger:section,start:'top top',end:'+=300%',pin:true,scrub:1.2,invalidateOnRefresh:true}});
  imgs.forEach(function(el,i){exit.fromTo(el,{xPercent:0},{xPercent:out(el),ease:'power2.inOut',duration:.9,immediateRender:false},i*.05)});
  function rnd(a,b){return a+Math.random()*(b-a)}
  /* a. collage weg. De groepsfoto begint als de collage voor ongeveer 90% uit beeld is:
     dat is op 60% van de collage-animatie, omdat de foto's tot voorbij de schermrand doorschuiven */
  var COLLAGE_END=(imgs.length-1)*.05+.9,GROUP_AT=COLLAGE_END*.6,groupEnd=GROUP_AT;
  /* b. groepsfoto in lagen: kopieën van de foto, elk geknipt tot een eigen baan over het zichtbare deel van de foto */
  if(group){
    var photo=group.querySelector('img'),N=6,layers=[photo];
    /* de foto zelf bepaalt de maat van de wrapper; de kopieën liggen er precies bovenop */
    for(var n=1;n<N;n++){var c=photo.cloneNode(true);c.alt='';c.setAttribute('aria-hidden','true');
      c.style.cssText='position:absolute;top:0;left:0;width:100%;height:100%';group.appendChild(c);layers.push(c)}
    var area=function(){var w=group.offsetWidth,h=group.offsetHeight||1,ir=(photo.naturalWidth/photo.naturalHeight)||2.02,ih=Math.min(w,h*ir)/ir;return {top:(h-ih)/2/h*100,h:ih/h*100}};
    layers.forEach(function(el,i){
      var d=Math.floor(Math.random()*3);
      var clip=function(open){var a=area(),t=i?a.top+a.h*i/N-.1:0,b=i<N-1?100-(a.top+a.h*(i+1)/N):0,l=0,r=0;
        if(!open){if(d===0){l=r=50}else if(d===1){r=100}else{l=100}}
        return 'inset('+t+'% '+r+'% '+b+'% '+l+'%)'};
      var at=GROUP_AT+rnd(0,.35),du=rnd(.4,.6);groupEnd=Math.max(groupEnd,at+du);
      exit.fromTo(el,{clipPath:function(){return clip(false)}},{clipPath:function(){return clip(true)},ease:'power2.inOut',duration:du},at);
    });
    if(!photo.complete)photo.addEventListener('load',function(){ScrollTrigger.refresh()},{once:true});
  }
  /* c. tekst: elke regel een eigen masker. Per bezoek willekeurig: volgorde, moment en richting (midden, links of rechts).
     De knop opent samen met de laatste regel, met hetzelfde masker */
  var TEXT_AT=groupEnd-.1; /* een fractie voor de laatste laag helemaal open is */
  var SHUT=['inset(0% 50% 0% 50%)','inset(0% 100% 0% 0%)','inset(0% 0% 0% 100%)'];
  var order=lines.slice().sort(function(){return Math.random()-.5});
  order.forEach(function(el,k){
    var from=SHUT[Math.floor(Math.random()*SHUT.length)],at=TEXT_AT+k*rnd(.15,.25),du=rnd(.45,.65);
    exit.fromTo(el,{clipPath:from},{clipPath:'inset(0% 0% 0% 0%)',ease:'power2.inOut',duration:du},at);
    if(button&&k===order.length-1)exit.fromTo(button,{clipPath:from},{clipPath:'inset(0% 0% 0% 0%)',ease:'power2.inOut',duration:du},at);
  });
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
});


/* ═══════════════════════════════════════════════════════════
   section_timer: drie dia's op een timer. Balkje vult in 4s, dan titel, tekst (+0,3s) en foto (+0,6s) links uit beeld.
   Zodra de foto schuift komt de volgende dia van rechts. Na dia 3 komt dia 1 terug en lopen de balkjes leeg. Pauzeert buiten beeld.
   (verplaatst uit de custom code van de Home-pagina, 29-12-2026)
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
