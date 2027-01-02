/* Kerja 2026 — kerja-head.js
   Geladen: sitebreed, head, NIET defer/async: moet voor de eerste paint draaien
   Zet viewport-fit=cover, dl-anim, pt-enter en theme-light op html en meet --kerja-bottom-offset op mobiel.
   Bron: github.com/kerja2026/webflow-scripts, map kerja2026-webflow. Wijzig hier, niet in Webflow. */

/* Telefoon liggend: de pagina moet doorlopen tot de schermrand, anders vult Safari de ruimte naast de notch
   met de achtergrondkleur (blauwe stroken). Webflow zet zelf een viewport-regel bovenaan de head; een tweede
   regel in de custom code negeert iOS. Daarom vult dit script viewport-fit=cover aan in elke bestaande regel.
   De afstand tot de notch regelt kerja.css (telefoon liggend). */
Array.prototype.forEach.call(document.querySelectorAll('meta[name="viewport"]'), function (m) {
  if (!/viewport-fit/.test(m.content)) m.setAttribute('content', m.content + ', viewport-fit=cover');
});

/* Startstand zetten voor de eerste paint, zodat de lijnen niet eerst vol in beeld flitsen */
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('dl-anim');
}
/* Pagina-overgang: elke pagina start verborgen (ook bij een eerste bezoek of vernieuwen), zodat eerst
   de gradient kan groeien en daarna de onderdelen worden opgebouwd. Niet bij 'reduced motion'.
   Vangnet: neemt kerja.js het niet over, dan komt alles alsnog in beeld. Niet op een vaste tijd na het
   begin: een nieuwe versie op jsDelivr kan bij de eerste keer laden seconden duren, en dan zou het vangnet
   de overgang wegnemen voordat kerja.js er is. Daarom: 2 s na het laden van de pagina (kerja.js is dan
   gedraaid, of mislukt), en hoe dan ook na 12 s (eerste bezoek: 15 s, preloader). kerja.js zet
   window.kerjaPtEnter zodra het de overgang overneemt. */
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('pt-enter', 'pt-oil');
  var kerjaSeen = false;
  try { kerjaSeen = !!sessionStorage.getItem('kerja-seen'); } catch (e) {}
  var kerjaPtFallback = function () {
    if (!window.kerjaPtEnter) document.documentElement.classList.remove('pt-enter', 'pt-oil');
  };
  window.addEventListener('load', function () { setTimeout(kerjaPtFallback, 2000); });
  setTimeout(kerjaPtFallback, kerjaSeen ? 12000 : 15000);
}
/* Thema: blauw (dark) is standaard, ook als de computer op licht staat; de casepagina's (/cases/...) zijn standaard
   light, behalve een casepagina met een eigen kleur (KERJA_TINTS). Alleen een eigen keuze via de switch ([data-theme-toggle]) wordt onthouden, onder kerja-theme-v2. Zonder
   switch op de pagina zet kerja.js altijd de standaard van de pagina. */
/* Eigen kleur per casepagina: zo'n pagina is niet licht maar heeft de kleur van het project als ondergrond
   (gradient, korrel, olievlek, menu). Pad zonder slash aan het eind, kleur als hex. Een nieuwe kleur? Voeg hier
   een regel toe. Het script zet --kerja-tint en --bright-blue op html, voor de eerste paint. */
var KERJA_TINTS = {
  '/cases/las-rodes': '#9d0d11',
  '/cases/praktijk-trouw': '#576653',
  /* voorlopig het blauw van Kerja, tot de eigen kleur bekend is */
  '/cases/jokide': '#2e0cf2',
  '/cases/crossfit-hengelo': '#2e0cf2',
  '/cases/it-efficiency': '#2e0cf2',
  '/cases/casa-morreni': '#2e0cf2'
};
window.kerjaTintAt = function (path) {
  path = String(path || '').replace(/\.html$/, '').replace(/\/+$/, '');
  for (var k in KERJA_TINTS) if (path === k || path.slice(-k.length) === k) return KERJA_TINTS[k];
  return null;
};
(function () {
  var t = window.kerjaTintAt(location.pathname);
  if (!t) return;
  var r = document.documentElement;
  r.style.setProperty('--kerja-tint', t);
  r.style.setProperty('--bright-blue', t);
  r.classList.add('is-tinted');
})();
(function () {
  var light = /^\/cases\//.test(location.pathname) && !window.kerjaTintAt(location.pathname), saved = null;
  try { saved = localStorage.getItem('kerja-theme-v2'); } catch (e) {}
  if (saved === 'light' || saved === 'dark') light = saved === 'light';
  if (light) document.documentElement.classList.add('theme-light');
})();
/* Mobiel: meten hoeveel het vaste beeld verder loopt dan het zichtbare scherm (zie de CSS bij --kerja-bottom-offset).
   Twee onzichtbare meetpunten: de onderkant van het vaste beeld en 100svh. Het verschil is de offset.
   Alleen bij laden en bij draaien van het scherm, niet tijdens scrollen, zodat het menu niet verspringt.
   Alleen op mobiel (tot 767px); op grotere schermen blijft het 0. */
(function () {
  var root = document.documentElement;
  function measure() {
    if (!document.body) return;
    if (!window.matchMedia('(max-width: 767px)').matches) { root.style.setProperty('--kerja-bottom-offset', '0px'); return; }
    var css = 'position:fixed;left:0;width:0;visibility:hidden;pointer-events:none;';
    var a = document.createElement('div');
    var b = document.createElement('div');
    a.style.cssText = css + 'bottom:0;height:0;';
    b.style.cssText = css + 'top:0;height:100svh;';
    document.body.appendChild(a);
    document.body.appendChild(b);
    var off = Math.round(a.getBoundingClientRect().top - b.getBoundingClientRect().bottom);
    a.remove(); b.remove();
    root.style.setProperty('--kerja-bottom-offset', (off > 0 ? off : 0) + 'px');
  }
  document.addEventListener('DOMContentLoaded', measure);
  window.addEventListener('orientationchange', function () { setTimeout(measure, 300); });
})();
