# webflow-scripts — werkafspraken

Deze repository bevat de scripts en stijlen voor de Webflow-sites van Kerja.
Elke site heeft een eigen map. Webflow laadt de bestanden via jsDelivr, vast
op een release-tag. Een wijziging is pas live als er een nieuwe tag is en
Webflow naar die tag verwijst.

Antwoord in het Nederlands.

## Mappen

| Map | Site | Tags |
|---|---|---|
| `trouw-webflow/` | Praktijk Trouw (trouw-manueel-therapie.webflow.io) | `trouw-vX.Y.Z` |
| `kerja2026-webflow/` | Kerja 2026 (kerja-2026-ff1731.webflow.io) | `kerja2026-vX.Y.Z` |
| `crossfithengelo/` | CrossFit Hengelo (crossfit-hengelo-049dbc.webflow.io) | `crossfithengelo-vX.Y.Z` |

Wijzig alleen bestanden in de map van de site waar de opdracht over gaat.
Zet nooit bestanden van een andere site in die map, en niets in de hoofdmap.

## Maten: em op 1512px

- Peter ontwerpt in Figma op 1512px. Nieuwe elementen en stijlen altijd in em.
- Omrekenen: px uit Figma gedeeld door de berekende font-size bij een venster van
  1512px. Voor font-size: die van het bovenliggende element. Voor alle andere
  maten: die van het element zelf.
- Font-size van de body bij 1512px: Praktijk Trouw 16px, Kerja 2026 16px,
  CrossFit Hengelo 14.7px.
- Bestaande maten in rem blijven staan. Zet ze niet om naar em zonder opdracht.
- Pas de bestaande schaling van een site niet aan.

## Standaard voor elke nieuwe site

- Elke nieuwe site krijgt een eigen map met daarin deze `osmo.css`, letterlijk
  overgenomen. De schaling staat op de body, zodat alles in em meeschaalt.
- Laad `osmo.css` als eerste bestand in de site-head. Zet de body in het
  Style-panel van Webflow op 16px.
- Alle maten in em, body 16px bij 1512px. Geen rem.
- Classnamen: de vaste lijst in de projectinstructies (Client-First V2, Engels).

```css
:root {
  --size-unit: 16;
  --size-container-ideal: 1512;
  --size-container-min: 992px;
  --size-container-max: 1920px;
  --size-container: clamp(var(--size-container-min), 100vw, var(--size-container-max));
  --size-font: calc(var(--size-container) / (var(--size-container-ideal) / var(--size-unit)));
}
@media screen and (max-width: 991px) {
  :root { --size-container-ideal: 834; --size-container-min: 768px; --size-container-max: 991px; }
}
@media screen and (max-width: 767px) {
  :root { --size-container-ideal: 550; --size-container-min: 480px; --size-container-max: 767px; }
}
@media screen and (max-width: 479px) {
  :root { --size-container-ideal: 390; --size-container-min: 320px; --size-container-max: 479px; }
}
body { font-size: var(--size-font); }
```

Praktijk Trouw en CrossFit Hengelo zijn van voor deze standaard. Ze houden hun
eigen schaling en classnamen. Kerja 2026 staat sinds v1.94.0 op deze schaling.

## Praktijk Trouw

- Webflow site-ID: `6a7990118653bed4eca8c876`
- Bestanden: `trouw-head.js`, `trouw.css`, `trouw.js`, `contact.js`, `404.css`
- Scriptlinks in Webflow staan op vier plekken:
  1. Site, head: `trouw-head.js` en `trouw.css`
  2. Site, footer: GSAP, ScrollTrigger, SplitText, Lenis en `trouw.js`
  3. Pagina Contact (`6aba434800ade4d528c29128`), footer: `contact.js`
  4. Pagina 404 (`6abd0eafd0c35da0fc37cebe`), head: `404.css`
- Alle vier verwijzen altijd naar dezelfde tag.
- Opmaak en layout horen in het Style-panel van Webflow. Code alleen voor
  beweging en gedrag. Maten in em (Osmo-schaling), niet in px.

## Kerja 2026

- Webflow site-ID: `69fb0ba3e84d63f239880b74`
- Bestanden: `osmo.css`, `kerja-head.js`, `kerja.css`, `kerja.js`, `services.js`
  (de oudere map `kerja/` hoort bij een eerdere versie van de site; niet gebruiken)
- Scriptlinks in Webflow staan op drie plekken:
  1. Site, head: `osmo.css`, `kerja-head.js` (zonder defer) en `kerja.css`
  2. Site, footer: Lenis, `kerja.js` en de leadtracker-regel (zie hieronder)
  3. Pagina Services (`6b00459b48fe968f9b994c21`), footer: `services.js`
- Alle drie verwijzen altijd naar dezelfde tag. Uitzondering is de
  leadtracker-regel: die laadt van een eigen Cloudflare Worker en heeft geen tag.
- Leadtracker (bezoekersmeting): deze regel staat in de site-footer, direct
  onder `kerja.js`:
  `<script src="https://kerja-leadtracker.pwvanleijen.workers.dev/tracker.js" defer></script>`
  Bij het omzetten naar een nieuwe tag vervang je alleen de jsDelivr-links.
  Laat de leadtracker-regel staan en zet hem terug als hij ontbreekt.
- Alle maten in em, niet in rem of px (zie "Maten"). De Osmo-schaling staat op de
  body (designbreedte 1512), niet op de root. Scripts lezen de schaal van
  `document.body`; `rem()` in kerja.js geeft die waarde terug.
- Classnamen volgen sinds v1.95.0 de vaste lijst: `navbar_…` (menu), `work_…` (cases) en
  `what-we-do_…` (diensten op Home).
- Hero-halftones krijgen vanzelf parallax (kerja.js, "Hero-parallax"): `[data-connect-hands]`,
  `[data-halftone-video]` en elk vlak met `data-hero-parallax` in een `.section_hero`. Geef een nieuwe
  hero-halftone op een toekomstige pagina dus dat attribuut (snelheid eventueel met `data-parallax="0.3"`).
- Volgorde hero-halftone (kerja.js, pagina-overgang): bij aankomst bouwt de halftone eerst op, daarna de rest;
  bij vertrek verdwijnt eerst de rest, dan bouwt de halftone af, dan pas de volgende pagina. Een nieuwe
  hero-halftone meldt zich daarvoor aan met `window.kerjaHero.add({ in: fn(klaar), out: fn(klaar) })`.
- Halftone-video buiten de hero (footer-vlinder): `[data-halftone-video]` met `data-start="view"` (bouwt op als
  het vlak in beeld komt), `data-video-loop`, `data-pitch` en `data-pitch-small` (onder 768px). Meer vlakken per pagina mogen.
- Vlinder op Home, tussen What we do en Recent work: `.visual_halftone` in `.section_visual` (`media/home-monarch.mp4` en
  `home-monarch-loop.mp4`), 2/3 van de schermbreedte, rechts van het scherm af. Op desktop is de zigzaglijn daar
  onzichtbaar (hij houdt wel de hoogte vast). Op tablet en telefoon is de vlinder verborgen en staat de lijn er nog.
- Eigen kleur per casepagina: `KERJA_TINTS` in kerja-head.js (pad en hex). Zet `--kerja-tint` en `--bright-blue` en maakt
  de pagina donker in die kleur: gradient, korrel, olievlek, menu en footer volgen (`window.kerjaPal`). Zonder regel is een case light.
- Home, Recent work: bij mouse-over op een case kleurt de hele pagina in 0,9 s (ease in-out) naar de kleur van die case
  (kerja.js, `TINT_MS`). De kleur komt uit `KERJA_TINTS`, via de link van de case. Alleen met een muis.
  Alleen een egale kleur: het verloop uit de hero valt zolang weg.
  Elke kleur is een eigen laag die alleen vervaagt (opacity). Zet hier geen kleuren per beeld: dat hapert op oudere computers.
- Snelheid (sinds v1.97.2): gradient, olievlek en footer rekenen een punt per korrel (`image-rendering: pixelated`), de
  olievlek tekent op volle beeldsnelheid, en de halftone-shaders slaan lege punten over. Houd dat zo bij nieuwe effecten.
- Casepagina's: Las Rodes (`/cases/las-rodes`) is de standaardlayout. Een nieuwe case is een kopie van die pagina met
  een eigen regel in `KERJA_TINTS`. Nog geen beeld? Gebruik de assets `case-placeholder-…` in Webflow (bron:
  `media/placeholders`) en laat `data-src` op de video weg, dan staat alleen de poster er. In het kader in de hero
  staat dan nog geen video-element. Zolang er geen eigen
  halftone is, gebruikt elke case de vlinder van Las Rodes.
- Case-hero (Las Rodes): halftone `.case-hero_halftone` achter de tekst (`data-gain` = contrast van de bolletjes) en de vaste
  knop `.case-live_component` rechtsonder, met kader, hover en kleurwissel van het menu.
- Preloader (eerste bezoek in de sessie, kerja.js `kerjaHaze.preload`): de vlinder van Process (`.kerja-preload_halftone`,
  `data-start="preload"`) bouwt op met de teller, speelt vanaf 50%, vliegt weg op 100% en breekt af; daarna de olievlek.

## CrossFit Hengelo

- Webflow site-ID: `6992c2e4dc3bd1aba93065c8`. Staging: crossfit-hengelo-049dbc.webflow.io.
  Live: crossfithengelo.nl en www.crossfithengelo.nl (alleen op uitdrukkelijke opdracht publiceren).
- Bestanden: `osmo.css`, `crossfithengelo.css`, `transition.css`, `crossfithengelo.js`,
  `transition.js`, `home.js`, `home.css`
- Scriptlinks in Webflow staan op drie plekken:
  1. Site, head: `osmo.css` (als eerste stylesheet), `crossfithengelo.css` en `transition.css`.
     Daarnaast GSAP, ScrollTrigger, SplitText en het overlay-script.
  2. Site, footer: Lenis, `crossfithengelo.js` en `transition.js`
  3. Pagina Home (`699adae6a3e83586297153d1`): head `home.css`, footer `home.js`
- Nieuwe en aangepaste scripts en stijlen altijd in deze repo, nooit inline in
  de custom code van Webflow.
- Alle drie verwijzen altijd naar dezelfde tag. GSAP, Lenis, het
  overlay-script en de Google-verificatie horen niet bij de repository: laat
  ze staan en zet ze terug als ze ontbreken.
- Nieuwe maten in em, niet in px (zie "Maten"). Bestaande maten staan in rem en
  blijven zo. De Osmo-schaling van deze site is gebouwd op 1440px (root-variant,
  alleen vanaf 992px; daaronder blijft de root 16px). Randen van 1px blijven px.
- Beweging die in px is ontworpen gaat door `rem()` in `crossfithengelo.js`,
  zodat hij meeschaalt met Osmo.

## Proces bij elke wijziging

1. `git pull` en controleer dat de map van de site op `main` gelijk is aan de
   nieuwste tag van die site. Wijkt het af, meld dat eerst.
2. Wijzig het bestand. Houd de commentaarblokken per sectie bij.
3. Controleer: `node --check` op elk gewijzigd JS-bestand.
4. Test waar mogelijk in een headless browser, ook op telefoonformaat
   (390 × 844) en met `prefers-reduced-motion`.
5. Laat de wijziging zien en wacht op akkoord voordat je commit.
6. Commit met een korte Nederlandse omschrijving en push naar `main`.
7. Tag en release:
   - patch (`X.Y.Z+1`): reparatie of kleine aanpassing
   - minor (`X.Y+1.0`): nieuw effect of nieuwe functie
   - Peter maakt de tag. Claude geeft na de push een ingevulde link:
     `https://github.com/kerja2026/webflow-scripts/releases/new?tag=<site>-vX.Y.Z&target=main&title=<site>-vX.Y.Z`
   - Na "tag gemaakt" gaat Claude zonder nieuwe "proceed" verder. Zonder tag
     geen scriptlinks omzetten en niets publiceren.
8. Controleer de release: de bestanden in de tag zijn gelijk aan wat je
   wilde uitbrengen, en
   `https://cdn.jsdelivr.net/gh/kerja2026/webflow-scripts@<tag>/<map>/<bestand>`
   levert de nieuwe inhoud.
9. Zet alle scriptlinks van de site in Webflow om naar de nieuwe tag.
10. Meld wat er veranderd is en wat Peter na publiceren moet nalopen.
    Publiceer zelf naar staging, nooit live zonder uitdrukkelijke opdracht.

## Niet doen

- Geen tags verplaatsen of verwijderen; een fout herstel je met een nieuwe tag.
- Geen `@main` of `@latest` in de scriptlinks.
- Geen wachtwoorden, tokens of API-sleutels in bestanden of commits.
- Niet live publiceren in Webflow zonder uitdrukkelijke opdracht.
- Bij Kerja 2026 de leadtracker-regel in de footer nooit verwijderen of
  overschrijven bij het omzetten naar een nieuwe tag.
