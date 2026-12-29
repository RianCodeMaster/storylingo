# Het spel Vida en Alba in Qissio (plan, 25 december 2026)

Vida en Alba is een 3D-spel in de browser. Je loopt door een Spaanse havenwijk, praat met bewoners, doet
boodschappen op de markt, en elk ding waar je naar kijkt laat zijn Spaanse woord met klank zien. De instructietaal is
Nederlands of Engels. Het spel is gebouwd in een aparte map (Codex, `Documents\Codex\2026-12-15\...\work\sol`), met
een eigen git, eigen tests en een `REQUIREMENTS.md`. Er staat al een webversie klaar (`sol/dist`) en een zip die het
spel onder `public/games/alba/` zet.

Dit plan beschrijft hoe het spel de voordeur wordt van "Spaans voor Nederlanders" (editie `spaans`), en later van
"Spanish for English speakers" (editie `spanish`).

## Waarom het spel

De video's van Qissio worden bekeken, maar bijna niemand klikt door. Een spel laat in een paar seconden zien wat de
methode is: je kijkt, je ziet het woord, je hoort het. "Speel gratis in je browser, zonder download" is ook een
kleinere stap dan "probeer onze app". Het spel is dus vooral materiaal voor video's en een gratis lokmiddel. De
verhalen, de woorden, de niveaus A1 tot B1 en het examen in Qissio blijven het product waarvoor mensen betalen.

## Hoe het eruitziet voor de bezoeker

1. Een video op Instagram of TikTok laat 15 seconden spel zien. Aan het eind staat: "Schrijf SPEL en je krijgt de
   link."
2. De link gaat naar **qissio.com/spaans/game**. Dat is een gewone Qissio-pagina met een kop ("Leer Spaans door rond
   te lopen in Spanje"), een korte video of drie schermafbeeldingen, wat je leert, en één grote knop **Speel gratis**.
   Deze pagina kan ook gevonden worden via Google ("Spaans leren spel"). Het spel zelf kan dat niet, want 3D-beelden
   worden door zoekmachines niet gelezen.
3. De knop opent het spel op volledig scherm.
4. Op drie momenten in het spel komt een rustige kaart met de vraag om verder te gaan in Qissio: na het eerste
   gesprek (Lucía), na het avondeten, en aan het eind van de dag. Op die kaart staat bijvoorbeeld "Wil je meer?
   Lees korte verhalen op jouw niveau in Qissio". De link gaat naar `qissio.com/spaans?utm_source=alba&utm_content=<moment>`.
   Wie op Engels speelt, gaat naar `/spanish`.
5. In Qissio komt de bezoeker op de bekende niveaukeuze. Een track `spaans/spel` kan later een eigen welkomsttekst
   geven ("Je hebt Lucía al ontmoet. Nu de verhalen."), met de verhalen over Spanje, markt en eten vooraan.

Andersom komt er op de welkomstpagina van `spaans` (en in het overzicht van de leerling) een kaart "Speel het spel",
zodat ook bestaande leerlingen het spel vinden.

## Stand (25 december 2026)

Klaar in Qissio, nog niet gecommit en nog niet live:
- `game:` in het editiebestand (`pipeline/editions.py`, model `Game`): `url` plus de teksten van de pagina in de
  basistaal (`title`, `description`, `lead`, `points`). Ingevuld in `spaans.yaml` en `spanish.yaml`, met
  `https://spel.qissio.com`.
- `app/[edition]/game/page.tsx` stuurt meteen door naar het spel (geen tekstpagina: wie op een spellink tikt, wil
  spelen), met `?lang=<basistaal>&back=<adres van de editie>`. 404 voor edities zonder spel. Het spel staat ook als
  derde keuze bij "Waarmee wil je beginnen?" en als regel "Het spel" in het overzicht.

Hosting (25 december 2026): het Cloudflare Pages-project `qissio-spel` staat op het account van de oprichter, met
versie 24 van het spel (terugadres, drie kaarten "verder in Qissio", melding "deel 1"). Het spel werkt op
https://qissio-spel.pages.dev. `spel.qissio.com` is aan het project gekoppeld en wacht op de CNAME-regel bij Hostnet:
naam `spel`, type CNAME, waarde `qissio-spel.pages.dev`.

Een nieuwe spelversie uploaden (na `node bundle.cjs` in Codex), vanuit elke map:
`npx wrangler pages deploy <pad naar sol/dist> --project-name qissio-spel --branch main`. Wrangler is ingelogd met
alleen de rechten account lezen, gebruiker lezen en Pages schrijven.

Let op: niet pushen voordat `spel.qissio.com` werkt. Anders staat er een knop die nergens heen gaat.

Nog te doen: de kaart "Speel het spel" op de welkomstpagina van Qissio. Het werk in het spel zelf doet Codex (zie
hieronder).

## Wie doet wat

Het spel blijft in Codex, en daar wordt het verder gebouwd (meer levels, nieuwe gebieden). Codex kent de code, de
eisen in `REQUIREMENTS.md` en de eigen tests. Claude Code (in deze repo) raakt de spelcode niet aan. Twee assistenten
in dezelfde bestanden geven verwarring en botsende wijzigingen.

Tussen de twee kanten zitten maar twee afspraken:
1. **Het adres.** Qissio opent het spel als `https://spel.qissio.com/?lang=<nl|en>&back=<adres van de editie>`. Het
   spel linkt terug naar `back`.
2. **De map `sol/dist`.** Wat Codex bouwt (`node bundle.cjs`), wordt vanuit die map naar Cloudflare Pages
   geüpload. Dat uploaden kan vanuit Codex of vanuit hier: het is één commando en verandert niets aan de spelcode.

## Opdracht voor Codex (om te plakken)

> Voor de webversie op https://spel.qissio.com (Cloudflare Pages, map `dist`). Lees eerst REQUIREMENTS.md.
>
> 1. Lees `?lang=` (nl of en) zoals nu, en lees ook `?back=`: het adres waar de speler naar Qissio terug kan. Accepteer
>    alleen een adres dat begint met `https://qissio.com/` of `http://localhost`. Zonder geldige `back`: gebruik
>    `https://qissio.com/spaans` bij nl en `https://qissio.com/spanish` bij en.
> 2. Laat op drie momenten een rustige kaart zien die het spel niet blokkeert (sluiten kan altijd): na het eerste
>    gesprek met Lucía, na het avondeten, en aan het eind van de dag. Tekst (nl): "Wil je meer? Lees korte verhalen op
>    jouw niveau in Qissio." Knop: "Naar Qissio". Engels: "Want more? Read short stories at your level in Qissio." /
>    "Go to Qissio". De knop opent `back` met `?utm_source=alba&utm_content=<lucia|diner|einde>`, in hetzelfde
>    tabblad. De spelstand blijft bewaard.
> 3. Laat aan het begin (titelscherm of eerste keer spelen) en aan het eind van de dag zien dat dit het eerste deel is.
>    nl: "Dit is deel 1: De haven. Er komen meer delen." en: "This is part 1: The harbour. More parts are coming."
>    Aan het eind van de dag staat de kaart uit punt 2 eronder.
> 4. Verder niets veranderen. Draai node test.mjs en node bundle.cjs, test op 390 × 844, en zet in QA-v24.md wat er
>    getest is en wat niet.
> 5. Zet de nieuwe teksten in het bestaande taalsysteem (de nl- en en-bestanden), niet vast in de code, zodat later
>    Arabisch en Duits erbij kunnen.

## Opdracht voor Codex: eindscherm en feedback (25 december, om te plakken)

> Versie 26 van Vida en Alba. Lees eerst REQUIREMENTS.md. Kort en simpel houden: de speler wil spelen, niet lezen.
>
> 1. Het spel opent na de taal- en niveaukeuze meteen in de straat. Geen extra uitlegschermen ervoor.
> 2. Aan het eind van de dag komt één eindscherm, met in grote, dikke letters:
>    nl: "Deel 1 uitgespeeld! 🎉" en daaronder "We bouwen nu deel 2. Er komen meer levels."
>    en: "Part 1 done! 🎉" en "We are building part 2. More levels are coming."
> 3. Daaronder de vraag, groot: "Vind je dit leuk? Moeten we er meer van maken? Laat het ons weten!" /
>    "Do you like this? Should we make more? Let us know!", met drie grote knoppen 😍 🙂 😕. Na een tik
>    verschijnt één optioneel tekstveld "Wat kan beter?" / "What could be better?" met de knop "Stuur" / "Send".
>    Geen andere velden, geen e-mail, geen account. Daarna: "Dank je!" / "Thank you!".
> 4. Versturen: POST naar `https://qissio.com/api/game-feedback` met JSON
>    `{ "game": "alba", "part": 1, "lang": "nl", "level": "A1", "rating": 3, "text": "..." }`
>    (rating 3 = 😍, 2 = 🙂, 1 = 😕; text mag leeg). Lukt het versturen niet, dan toch "Dank je!" tonen en het spel
>    gewoon laten doorgaan. Niets vastzetten op het resultaat.
> 5. De kaart "Naar Qissio" uit v24 blijft onder het eindscherm, klein.
> 6. Teksten in de nl- en en-bestanden, niet vast in de code. Tests, `node bundle.cjs`, test op 390 × 844, QA-v26.md.

Aan de Qissio-kant staat hiervoor `/api/game-feedback` (`web/app/api/game-feedback/route.ts`). Het neemt alleen
berichten aan van spel.qissio.com, qissio-spel.pages.dev en localhost, controleert elk veld en bewaart hooguit 500
antwoorden per dag in de tabel `game_feedback` (migratie `20261225120000_game_feedback.sql`, zonder gebruikers-id of
e-mail). De oprichter leest ze op `/beheer`, tabblad "Spel-feedback", met de telling per gezichtje bovenaan. Volgorde
bij live zetten: eerst de migratie in de cloud (`npx supabase@3.0.0 db push`), dan pas de code pushen, anders laadt
de beheerpagina niet.

**In het spel (map `sol`)**: doet Codex, zie de opdracht hierboven.

**In Qissio (`web/`)**:
- De pagina `app/[edition]/game/page.tsx`. Eerst alleen voor de edities met een spel. In het editiebestand komt
  een veld `game:` (adres en taal van het spel), zodat dit generiek blijft voor andere edities en taalparen.
- De kaart "Speel het spel" op de welkomstpagina, alleen als de editie een `game:` heeft.
- De funnel telt binnenkomst via `utm_source=alba` per moment. Dat werkt al met de bestaande UTM-afhandeling.

**Waar de spelbestanden staan**: dit is de enige echte keuze, zie hieronder.

## Opdracht voor Codex: meten hoe ver spelers komen (30 december, om te plakken)

Waarom: de feedback staat pas aan het eind en is vrijwillig; wie afhaakt zegt niets. De Instagram-advertentie brengt
bezoekers naar het spel, maar we zien niet waar ze stoppen. Zes anonieme seintjes laten de trechter zien.

> Versie 28 van Vida en Alba. Lees eerst REQUIREMENTS.md. Het spel zelf verandert niet; de speler merkt hier niets van.
>
> 1. Maak in `qissio.mjs`, naast `sendFeedback`, een functie `sendEvent(step)` die een POST doet naar
>    `https://qissio.com/api/game-event` met JSON
>    `{ "game": "alba", "part": 1, "lang": "nl", "level": "A1", "play": "<code>", "step": "<stap>", "source": "<bron>" }`.
>    Zelfde manier als `sendFeedback`: `credentials: 'omit'`, `referrerPolicy: 'no-referrer'`, `keepalive: true`, elke
>    fout stil opvangen. Nooit wachten op het antwoord en nooit het spel ophouden.
> 2. `play`: een willekeurige code van 16 tekens (kleine letters a-z en cijfers), één keer gemaakt als de pagina opent
>    en alleen in het geheugen bewaard. Geen cookie, geen localStorage, geen sessionStorage. Herladen = nieuwe code.
> 3. `source`: de waarde van `utm_source` in het adres van de pagina, in kleine letters; ontbreekt die, stuur `null`.
>    `level`: "A1" of "A2" zodra bekend; vóór de niveaukeuze `null`. `lang`: "nl" of "en".
> 4. Stuur elke stap hooguit één keer per pagina (onthoud in het geheugen welke al verstuurd zijn). De zes stappen:
>    - `open`: de pagina is geladen (meteen, vóór de taal- of niveaukeuze);
>    - `play`: de speler drukt op Spelen / Verder spelen en staat in de wereld;
>    - `talk`: het eerste gesprek met een personage gaat open;
>    - `answer`: de speler geeft voor het eerst een antwoord in een gesprek (spreken, typen of kiezen);
>    - `done`: het eindscherm "Deel 1 uitgespeeld" verschijnt;
>    - `plus`: de speler tikt op de Plus- of "Naar Qissio"-knop.
>    Andere stapnamen weigert de server.
> 5. In de lokale build (`node bundle.cjs --local`) niets versturen, zodat testspelen de cijfers niet vervuilt.
> 6. Tests in `test.mjs` met een nagebootste fetch: juiste adres en JSON per stap, elke stap maar één keer, code van
>    16 tekens die binnen één pagina gelijk blijft, `source` uit het adres (en `null` zonder), netwerkfout stil
>    opgevangen, niets versturen in de lokale build. Daarna `node bundle.cjs`, controle op 390 × 844, QA-v28.md.
>    Geen echte verzoeken naar de productie-API sturen tijdens het testen.

Aan de Qissio-kant staat hiervoor `/api/game-event` (`web/app/api/game-event/route.ts`, zelfde CORS-regels als de
feedback via `web/lib/game-api.ts`). Het slaat elke stap één keer per `play` op in de tabel `game_events` (migratie
`20261230120000_game_events.sql`), hooguit 5000 per dag, zonder gebruikers-id of e-mail. Lezen:
`python storylingo.py gedrag --cloud`, blok "Spel", met per bron (utm_source) de trechter over 7 dagen.

## De keuze: waar staan de 89 MB aan spelbestanden?

De webversie is 89 MB in ongeveer 1.475 bestanden: 14 MB aan modellen en texturen, 30 MB aan geluidsfragmenten en
44 MB voor de Spaanse spraakherkenning. Die 44 MB wordt alleen geladen als iemand de microfoon gebruikt. Een speler
laadt bij de start ongeveer 15 MB, en daarna per gesprek kleine geluidsbestanden.

**Optie A: in de Qissio-site zelf (`web/public/games/alba/`)**. Dit is het eenvoudigst, en Codex heeft het pakket
er al voor klaargezet. Het nadeel: 89 MB aan zware bestanden komt in de git van storylingo, en bij elke nieuwe
spelversie komt er weer 89 MB bij. Ook telt elke speler mee voor het gratis dataverkeer van Vercel. Dat is 100 GB per
maand, ruwweg 5.000 tot 7.000 speelsessies. Wie daar overheen gaat, kan door Vercel tot het eind van de maand
gepauzeerd worden, en dan ligt héél Qissio plat, ook de betaalde delen.
([Vercel Hobby-limieten](https://vercel.com/docs/limits))

**Optie B: het spel apart op Cloudflare Pages, op `spel.qissio.com`** (aanbevolen). Cloudflare Pages is gratis, het
verkeer van statische bestanden wordt niet beperkt, en het staat tot 20.000 bestanden per site toe. Het spel wordt
met één commando geüpload vanuit `sol/dist` en komt niet in de git van storylingo. Als een video viraal gaat, kan het
spel Qissio niet meeslepen. De Qissio-pagina `/spaans/game` blijft op Vercel en opent het spel op `spel.qissio.com`.
Het enige wat de oprichter zelf moet doen: een gratis Cloudflare-account aanmaken en bij Hostnet één DNS-regel
(CNAME) toevoegen. ([Cloudflare Pages-limieten](https://developers.cloudflare.com/pages/platform/limits))

Advies: optie B. De moeite is een half uur eenmalig, en het risico dat het spel de betaalde app platlegt, is weg.

## Eerst testen, dan pas promoten

De QA van versie 23 zegt eerlijk wat nog niet getest is: geen telefoonproef op echte toestellen, geen meting van de
framerate en geen volledige luisterronde. Het grootste deel van de bezoekers van Instagram en TikTok zit op een
telefoon. Voordat er één video met link uitgaat:
- het spel openen op een gewone Android-telefoon (niet de nieuwste) en op een iPhone, via 4G, en bijhouden hoe lang
  het laden duurt en of het soepel loopt;
- de joystick en het tikken op voorwerpen proberen;
- kijken of de kaart "verder in Qissio" goed te lezen en aan te tikken is.

Laadt het op een gewone telefoon langer dan ongeveer 10 seconden, of hapert het, dan zijn de eerste
verbeterpunten: textures kleiner maken voor telefoons, en eerst één straat laden in plaats van de hele wijk.

## Volgorde

1. Keuze hosting (A of B).
2. Telefoontest van de huidige versie (zonder iets te veranderen).
3. In het spel: de drie kaarten "verder in Qissio" met de links.
4. In Qissio: het veld `game:` in `spaans.yaml` en `spanish.yaml`, de pagina `/[edition]/game` en de kaart op de
   welkomstpagina.
5. Live zetten, en drie tot vier spelclips van 15 seconden opnemen (kijken → woord → klank) als test op Instagram
   en TikTok, met een Nederlandstalige tekst. Meten: reacties, kliks, spelstarts en doorkliks naar Qissio per clip.
6. Pas als de clips beter scoren dan de gewone video's, verder investeren: een track `spaans/spel`, gevonden woorden
   uit het spel overzetten naar de herhaling in Qissio, en later een Duitse of Arabische versie.

## Bewust nog niet

- Geen koppeling van accounts of voortgang tussen spel en app. Het spel bewaart alles lokaal, en dat is voor een
  lokmiddel genoeg.
- Geen betaalmuur in het spel. Het spel is gratis, de verhalen en Plus zijn het product.
- Geen nieuwe gebieden of levels bouwen voordat de clips laten zien dat het spel mensen trekt.
