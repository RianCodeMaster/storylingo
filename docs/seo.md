# Gevonden worden: de openbare pagina's

## Het idee

De app zelf (een verhaal spelen, woorden herhalen, je account) draait in de browser en is per leerling anders. Een
zoekmachine heeft daar niets aan. Daarom heeft elke editie daarnaast **openbare pagina's**: vaste HTML die op de
server gemaakt wordt, met echte tekst, en die maar één ding wil: dat je op "Begin gratis" drukt.

Elk verhaal krijgt zo een eigen pagina **per basistaal**. Hetzelfde Duitse verhaal staat dus in het Arabisch (almanya),
het Nederlands (duits) en het Engels (german) op het web: drie pagina's, drie zoekpublieken. Met de 36 verhalen van nu
zijn dat ruim 90 verhaalpagina's, en elk nieuw verhaal komt er vanzelf bij.

## De pagina's

| adres | wat | voor zoekopdrachten als |
|---|---|---|
| `/<editie>` en `/<editie>/<track>` | de app zelf, met onderaan links naar de niveaus | "Duits leren app" |
| `/<editie>/read` | alle verhalen per niveau | "Duitse verhalen met vertaling" |
| `/<editie>/level/a1` … | wat het niveau betekent, en zijn verhalen | "Duits A1 verhalen" |
| `/<editie>/read/<slug>` | één verhaal: samenvatting, woorden, alle scènes met vertaling | de titel, het onderwerp |
| `/<editie>/topic`, `/topic/<onderwerp>` | de gratis zinnen per situatie (dokter, werk, winkel …) met vertaling en geluid, de woorden erbij en een knop naar de oefening | "Spaanse zinnen bij de dokter", "جمل ألمانية عند الطبيب" |
| `/<editie>/level/a1/phrases` … | de gratis zinnen van een niveau, per onderwerp, met een knop om te printen of als pdf te bewaren | "جمل المانية مستوى a1 pdf" (docs/seo-plan.md) |
| `/<editie>/dtz`, `/dtz/<onderdeel>`, `/dtz/<onderdeel>/<item>` | de DTZ: elk onderdeel, elke foto, elk planningsgesprek en elke voorbeeldbrief, met vertaling en een knop naar de oefening | "dtz bildbeschreibung", "dtz brief schreiben", "امتحان dtz b1" (docs/seo-zoekwoorden.md) |
| `/sitemap.xml`, `/robots.txt` | de lijst voor zoekmachines | — |

Een **gratis** verhaal laat de hele tekst zien, met de vertaling eronder. Dat is echte inhoud waarop Google kan
ranken, en een voorproef. Het voordeel van de app (audio, gebaren, vragen, herhalen) blijft. Een **Plus**-verhaal
toont alleen titel, plaatje en samenvatting, met de knop naar Plus. Wat openbaar is, beslist de database: de pagina's
halen alles op met de openbare sleutel, net als een bezoeker zonder account (`web/lib/catalog.ts`).

De schermen van de app zelf zeggen `noindex`, zodat zoekmachines die niet als losse pagina's tonen.

## Wat zoekmachines extra krijgen

- **titel en beschrijving** per pagina, in de basistaal (teksten in `web/dictionaries/<taal>.json`, onder `seo`);
- **canonical**: het ene juiste adres van elke pagina;
- **hreflang**: "dit verhaal bestaat ook in het Nederlands en Engels", zodat elke zoeker de versie in zijn eigen taal
  krijgt;
- **gestructureerde data** (JSON-LD): een verhaal is een `LearningResource` met niveau, taal, woorden en gratis/betaald,
  plus een kruimelpad;
- **deelplaatje** op elke pagina: de tekening van het verhaal (of het eerste verhaal van de editie) als klein plaatje van
  1200 x 630, gemaakt door `web/app/og`. De tekeningen zelf zijn 1,5 MB; die laat WhatsApp weg.

## Sinds 13 december 2026

- **De voorpagina per taal**: `/?lang=nl`, `/?lang=en` en `/?lang=ar`, elk met een eigen titel. Zonder `lang` kiest de
  browser. `proxy.ts` geeft de gevraagde taal door aan de pagina.
- **De startpagina van een editie** (`/duits`) vertelt onder het keuzescherm wat Qissio is: hoe het werkt, de gratis
  verhalen, waarom het werkt en de vragen (`web/components/EditionAbout.tsx`). Wie al leert, ziet het niet.
- **Titels met de woorden die mensen typen**: "Duits verhaal A1 met vertaling". Alleen gratis verhalen beloven een
  vertaling, want alleen die laten hem zien.
- **Plaatjes klein** (next/image): de verhaalpagina's laadden voor elk miniatuur de volle tekening.
- **Een niveau zonder verhalen** (nu B2) staat niet in de sitemap en zegt `noindex`, tot het eerste verhaal er is.

## Bijwerken

Niets met de hand. De pagina's worden bij elke build gemaakt en daarna elk uur ververst. Een nieuw verhaal staat er na
`sync --cloud` dus binnen een uur, ook zonder nieuwe deploy.

Het domein: zonder instelling gebruikt de site Vercels eigen productieadres. Met een eigen domein zet je in Vercel
`NEXT_PUBLIC_SITE_URL=https://jouwdomein` en deploy je opnieuw. Meld daarna de sitemap aan bij Google Search Console
(`https://jouwdomein/sitemap.xml`).

**Google Search Console** staat aan sinds november 2026, als domein-property (`sc-domain:qissio.com`), bewezen met een
TXT-regel bij de domeinnaam; de sitemap is ingediend. Hij is open in de tweede Chrome van de eigenaar, niet in die van
het advertentieaccount.

## Wat Search Console laat zien (28 dagen, tot en met 11 december 2026)

22 klikken, 298 vertoningen, gemiddelde plek 13,6; 161 pagina's in Google (7 dec: 131). De **niveaupagina's** doen het
het best: `/almanya/level/a1` 68 vertoningen op plek 7,6 en `/espana/level/a1` plek 5,9. Mensen typen "قصص الماني a1",
"قصص المانية مستوى a1", "verhaal in het spaans", "spanish a1 story". Daarom staan die woorden, met "beginner" erbij, in de
titel, en begint op de niveaupagina meteen een verhaal met vertaling. De DTZ-pagina's staan nog laag (plek 11 tot 64):
daar helpen vooral links van andere sites.

## Zinnen per onderwerp (13 december 2026)

`web/app/[edition]/topic`: per editie een overzicht en een pagina per onderwerp, gemaakt uit de zinnen en woorden in de
database (`publicTopics` in `web/lib/catalog.ts`). Nieuwe zinnen of een nieuwe taal verschijnen vanzelf. De pagina's tonen
alleen wat ook in de app gratis is (docs/plus.md); de rest wordt geteld, niet getoond. Een onderwerp met minder dan 8
gratis zinnen krijgt nog geen pagina.
