# Zoekwoorden: waar Qissio gevonden kan worden (onderzoek 6 dec 2026)

Bron: Google-autoaanvulling (gl=de, Duits en Arabisch). Die toont wat mensen echt typen, maar geen aantallen. Daarnaast
heb ik bekeken wie er nu bovenaan staat. Aantallen per maand haal je gratis uit Google Ads > Zoekwoordplanner, zodra je
daar een account hebt.

## Wat er gezocht wordt

**Duits: veel vraag, heel specifiek per examenonderdeel.**

| onderdeel | wat mensen typen |
|---|---|
| Sprechen Teil 2 | dtz sprechen teil 2, dtz sprechen teil 2 bilder, dtz bildbeschreibung (themen, beispiele, redemittel, bilder) |
| Sprechen Teil 3 | dtz sprechen teil 3, dtz gemeinsam etwas planen (themen, beispiele, redemittel, aufgaben) |
| Schreiben | dtz brief schreiben, dtz brief beispiel, dtz brief themen, dtz brief beschwerde, dtz schreiben wie viele wörter |
| Lesen / Hören | dtz lesen teil 1/2/5, dtz hören übungen, dtz hören und lesen punkte |
| Hele examen | dtz modelltest, dtz prüfung b1 üben, dtz online üben, dtz online test, b1 prüfung test online kostenlos |

Veel zoekopdrachten eindigen op **pdf**: mensen willen een voorbeeld dat ze kunnen bewaren.

**Arabisch: minder vraag, bijna geen aanbod.**
نموذج امتحان dtz b1 · امتحان dtz b1 · نماذج امتحان dtz b1 pdf · نموذج امتحان b1 مع الحل pdf dtz · وصف صورة امتحان b1 ·
تطبيق لتعلم اللغة الالمانية مجانا · افضل تطبيق لتعلم اللغة الالمانية · ما هو كورس الاندماج في المانيا

## Wie er nu bovenaan staat

- **Duits:** pdf's van uitgevers en scholen, Scribd-documenten en betaalde sites (deutsch-vorbereitung.com met een abo,
  testhelden.com € 69, Klett-boeken). Een **gratis online oefening per onderdeel** is er nauwelijks. Dat is precies
  wat Qissio al heeft.
- **Arabisch:** er is vrijwel geen Arabische pagina over de DTZ. Google toont dan Goethe-pagina's en oude pdf's. Wie
  hier een goede Arabische pagina zet, heeft weinig concurrentie.

## Het probleem: Google ziet de DTZ-training nu niet

De examenschermen (`/almanya/exam/dtz/...`) zijn app-schermen in de browser en zeggen bewust `noindex`
(docs/seo.md). Ze staan ook niet in de sitemap. Het sterkste wat Qissio heeft, is voor Google dus onzichtbaar.

## De makkelijke winst: openbare DTZ-pagina's

Net als de verhaalpagina's (`/read/<slug>`): vaste pagina's met echte tekst, die naar de oefening in de app leiden.
Eén pagina per onderdeel, in het Arabisch (almanya) en het Duits:

| pagina | richt zich op |
|---|---|
| DTZ Sprechen Teil 2: Bildbeschreibung | dtz bildbeschreibung themen/beispiele/redemittel, وصف صورة امتحان b1 |
| DTZ Sprechen Teil 3: Gemeinsam etwas planen | dtz gemeinsam etwas planen themen/beispiele/redemittel |
| DTZ Brief schreiben | dtz brief schreiben beispiel, dtz brief themen, dtz brief beschwerde |
| DTZ Sprechen Teil 1: sich vorstellen | dtz sprechen teil 1 |
| DTZ Lesen en Hören | dtz lesen/hören übungen |
| DTZ overzicht + studieplan | dtz prüfung b1 üben, dtz online üben, نموذج امتحان dtz b1 |

Op elke pagina staan de onderwerpen en een voorbeeldantwoord. Daaronder volgen de redemittel (vaste zinnen) met een
Arabische vertaling, een paar veelgemaakte fouten en de knop "Nu gratis oefenen met je stem". Dat is ook een eerlijk
antwoord op "pdf": een printbare versie kan later.

## Daarnaast

- **Google Search Console:** de sitemap aanmelden en kijken welke pagina's al geïndexeerd zijn. Dat is eenmalig en
  gratis.
- **Google Ads (de 10-dagentest):** gebruik dezelfde woorden met de meeste koopintentie, zoals "dtz online üben",
  "dtz prüfung b1 üben", "dtz sprechen teil 2", "dtz brief schreiben" en "امتحان dtz b1". De advertentie leidt naar
  de bijpassende DTZ-pagina, met een eigen `/v/`-code per advertentie.
