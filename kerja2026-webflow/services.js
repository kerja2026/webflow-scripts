/* Kerja 2026 — services.js
   Geladen: alleen pagina Services, footer
   Services-vlakken met hover. De reviews staan in kerja.js (ook op Home).
   Bron: github.com/kerja2026/webflow-scripts, map kerja2026-webflow. Wijzig hier, niet in Webflow. */

/* Services (alleen deze pagina, [data-services]):
   - mouse-out: vier gelijke vlakken (Webflow, .services_item flex 1)
   - hover over een vlak: dat vlak groeit naar GROW keer de breedte van de andere (is-active),
     de andere vlakken schuiven opzij en worden smal; de verschuiving duurt DUR ms (ease-out)
   - de tekst in het actieve vlak ([data-services-text]) verschijnt zoals bij een pagina-overgang:
     willekeurige groepjes van 3 of 4 woorden, abrupt, binnen DUR ms; in het vorige vlak verdwijnt hij zo
   - alleen op desktop met een muis (MQ); tablet en mobiel: vlakken onder elkaar, tekst altijd zichtbaar
   is-active en svc-hide worden alleen door dit script gezet; de CSS staat hieronder. */
(function () {
  var list = document.querySelector('[data-services]');
  if (!list) return;
  var DUR = 600;   // ms voor verschuiven en tekst
  var GROW = 5.25; // breedte van het actieve vlak t.o.v. de andere
  var MQ = window.matchMedia('(min-width: 992px) and (hover: hover) and (pointer: fine)');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var items = Array.prototype.slice.call(list.querySelectorAll('[data-services-item]'));

  var css = document.createElement('style');
  css.textContent = '@media (min-width: 992px){.services_item{transition:flex-grow ' + (reduce ? 0 : DUR) + 'ms cubic-bezier(.22,1,.36,1)}' +
    '.services_item.is-active{flex-grow:' + GROW + '}}.svc-hide{visibility:hidden}';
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

  /* desktop: tekst verborgen tot hover; anders: alles zichtbaar */
  function setup() {
    activate(null);
    items.forEach(function (it) { show(it, !MQ.matches, 0); });
  }
  setup();
  if (MQ.addEventListener) MQ.addEventListener('change', setup); else if (MQ.addListener) MQ.addListener(setup);

  items.forEach(function (it) {
    it.addEventListener('pointerenter', function (e) {
      if (e.pointerType === 'mouse' && MQ.matches) activate(it);
    });
  });
  list.addEventListener('pointerleave', function (e) {
    if (e.pointerType === 'mouse' && MQ.matches) activate(null);
  });
})();
