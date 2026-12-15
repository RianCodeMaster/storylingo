# Campagnes en tracks

Je adverteert per niche: Syriërs die voor hun B1 of DTZ leren, Noord-Afrikanen die in Duitsland komen werken, en
algemene campagnes. Iedereen komt in dezelfde app, met dezelfde verhalen en dezelfde voortgang. Alleen de ingang
verschilt. Zo'n ingang heet een **track**.

## Een track

Een track staat in het editiebestand (`content/editions/almanya.yaml`, onder `tracks:`) en krijgt een eigen adres:
`/almanya/b1-examen`. Op dat adres ziet de bezoeker de welkomstpagina van de editie, maar met:

- **eigen kop en intro** (`tagline`, `intro`): de boodschap uit je advertentie komt terug op de pagina;
- **eigen titel en beschrijving voor Google** (`title`, `description`): de pagina kan gevonden worden op zoekwoorden
  van die niche, los van de algemene `/almanya`;
- **een startniveau** (`level`, mag leeg): wie via de examenadvertentie komt, staat al op B1 (kiezen blijft kunnen);
- **eigen verhalen eerst** (`prefer`: tags zoals `behoerde`, `werk`);
- **producten**: een product (docs/producten.md) met deze track in zijn `tracks:` staat op de welkomstpagina, zoals
  de DTZ-training: zolang die `coming` is, kan de bezoeker zijn e-mail achterlaten.

Na het starten onthoudt de app de track bij de leerling, zodat de verhalen van de track vooraan blijven staan.

Een nieuwe track toevoegen: kopieer er een in het editiebestand, pas de teksten aan (in de basistaal, dus Arabisch
voor almanya) en draai `storylingo.py sync` en `storylingo.py check`. Daarna moet de app opnieuw gedeployed worden
(push), want het adres bestaat pas na een nieuwe build.

## De advertentiepagina van een examen

Advertenties voor examentraining gaan naar `/<editie>/exam/<examen>/try` (bijvoorbeeld `/almanya/exam/dtz/try`),
niet naar de uitlegpagina voor Google. Wie een advertentie aantikt, geeft een pagina een paar seconden: daar staat
daarom meteen de eerste gratis foto van het examen met vier zinnen om te horen en op de betekenis te tikken, zonder
microfoon. Daarna één ding per scherm, elk met één hoofdknop en een rustige knop om het over te slaan: de uitslag,
dezelfde zinnen zelf zeggen, de herinneringen per e-mail (niet voor wie ze al heeft), het pakket met de prijs, en de
training zelf. (Tot 13 december 2026 moest iedereen meteen praten; toen begon maar 43% en praatte 10%
tot het eind.) In de funnel telt zo'n bezoeker pas als "exam" bij de eerste tik, niet bij aankomst: zo zie je per
campagne hoeveel advertentiebezoekers echt beginnen. Alle vier zinnen getikt: `sprechen-2:tapped`; het aanbod met de
prijs gezien: `offer:try`. Wie daarna ook echt tot de uitslag praat, krijgt een tweede regel
(`sprechen-2:spoke`; wie het voorbeeld zin voor zin tot het eind oefent: `sprechen-2:practised`). In
`storylingo.py funnel` staan die onder "Exam parts opened": zo zie je of mensen afhaken bij de microfoon of pas later.
Wie een betaalde opdracht opent en het aanbod met het slotje ziet, krijgt de regel `offer`: zo zie je hoeveel mensen
tegen het slot aanlopen, voordat ze (misschien) de pakketpagina openen. De DTZ-videocodes (`dtz`, `dtz01`–`dtz20`,
`dm-dtz`) sturen ook naar de advertentiepagina `exam/dtz/try`; de bio-links (`/v/tiktok` enz.) blijven naar de editie
gaan, omdat daar ook mensen komen die (nog) geen examen doen.
Zet er zoals altijd `?utm_campaign=…&utm_source=google` achter.

## Campagnes meten

Een bezoek telt pas mee als iemand de pagina aanraakt, scrolt of iets typt (sinds 13 december 2026, `lib/attribution.ts`
person()). Programma's die links controleren, zoals die van Instagram en Facebook, doen dat niet. Cijfers van vóór die
datum bevatten ze nog: van de bezoeken via videolinks was toen bijna alles zo'n programma. Wie meteen weer weggaat
zonder iets aan te raken, telt dus ook niet; hoeveel klikken een advertentie kreeg, staat in Google Ads zelf.

Hang aan elke advertentielink een campagne en een bron:

    https://<jouw-domein>/almanya/b1-examen?utm_campaign=syrie-b1&utm_source=tiktok
    https://<jouw-domein>/almanya/werken?utm_campaign=marokko-expats&utm_source=facebook
    https://<jouw-domein>/almanya?utm_campaign=algemeen-nov&utm_source=youtube

De app slaat bij het eerste bezoek de track, de campagne en de bron op, in je eigen database (tabellen `visits` en
`enrollments`). Er is geen tracker van buitenaf en dus geen cookiebanner nodig. Alleen de eerste aanraking telt:
wie eerst via een advertentie kwam en later direct `/almanya` opent, blijft bij die advertentie horen. Een gewoon
bezoek zonder campagne wordt wel ingevuld zodra iemand daarna via een advertentie komt.

### Korte videocodes

In een TikTok-bijschrift of de beschrijving van een YouTube Short kun je niet op een link klikken. Daarom toont
elke video een kort adres dat de kijker overtypt: `qissio.com/v/c05`. Dat stuurt door naar bijvoorbeeld
`/almanya?utm_source=video&utm_campaign=c05`, zodat de video in de funnel een eigen rij krijgt (bron `video`,
campagne = de code). De code mag bestaan uit kleine letters, cijfers en streepjes (hoofdletters worden klein
gemaakt). Dit werkt voor elke editie op dezelfde manier: niets hiervan hoort bij één taalpaar.

**Per code één regel** in `web/lib/video-codes.json`: voor welke editie (en track) de video gemaakt is en wat hij
liet zien.

    "c05": {"edition": "almanya"}                                         alleen de editie: de gewone blokken
    "a02": {"edition": "almanya", "story": "buergeramt-nacht"}            een verhaalvideo: dat verhaal
    "quiz-dokter": {"edition": "almanya", "start": "phrases", "topic": "health"}   zinnen van één onderwerp eerst
    "b1-b08": {"edition": "almanya", "track": "b1-examen", "start": "phrases", "topic": "office"}
    "nl-a01": {"edition": "duits", "story": "…"}                          een video voor Nederlandstaligen

Zet bij elke nieuwe video (en elke code in een bio) een regel erbij en push. Een code zonder regel werkt ook: hij
gaat, net als qissio.com zelf, naar de editie in de taal van de telefoon van de bezoeker, en telt wel als campagne.
Onderwerpen: health, work, office, shopping, housing, travel, social, everyday (`pipeline/phrases.py`, TOPICS; elke
zin heeft er één of twee, `storylingo.py phrase-topics <taal>`).

De doorverwijzing zet het in het adres (`&story=…`, `&start=phrases`, `&topic=…`) en de welkomstpagina toont dan:

- bij een verhaalvideo het blok "Het verhaal uit de video" met de titel van dat verhaal, en het niveau van dat
  verhaal alvast gekozen (kiest de bezoeker een ander niveau, dan krijgt hij het eerste verhaal van dat niveau);
- bij een zinnenvideo het zinnenblok bovenaan, met een onderwerp als "Handige zinnen: bij de dokter", dat naar de
  zinnen van dat onderwerp gaat (`/<editie>/phrases?topic=health`). Zonder Plus zijn per niveau de eerste 5 van
  elk onderwerp open (`phrases_per_topic`, docs/plus.md): genoeg om te proeven, de rest is Plus;
- bij een code met alleen een editie (zoals de fout/goed-video's) de gewone blokken.

Het bezoek wordt in alle gevallen gewoon geteld: de bezoeker komt altijd eerst op de welkomstpagina. Wie al eerder
begonnen is, ziet geen welkomstpagina meer maar zijn startscherm.

**Dezelfde video op een ander platform:** zet er `-tt`, `-yt`, `-fb` of `-ig` achter (`qissio.com/v/a01-fb`).
Die gebruikt de regel van `a01`, maar telt als eigen campagne, zodat je per video per platform ziet waar bezoekers
vandaan komen. Op Facebook is de link in het bijschrift klikbaar; op Instagram niet (daar klikt men via de bio).

**De link in je bio** is ook een code met een eigen regel: `qissio.com/v/tiktok`, `/v/instagram`, `/v/facebook`,
`/v/youtube` (campagne = het platform).

### Welke editie zonder editie in het adres

Een adres met een editie (`/almanya`, een videocode met een regel) gaat altijd daarheen.

**`qissio.com` zelf** (`web/proxy.ts`):

1. **Wie in een editie leert**, gaat direct terug naar die editie en zijn voortgang. Dat onthoudt het cookie
   `qissio_learning` (alleen de naam van de editie, een jaar geldig: een voorkeur, geen tracking). Het komt er pas als
   iemand echt begint (een niveau kiest of een examendeel opent), en uitloggen haalt het weg. Alleen kijken telt niet:
   wie terug wil naar de voorpagina, bijvoorbeeld om in te loggen, komt daar dus gewoon.
2. **Iedereen anders** krijgt de landingspagina (`app/(hub)/page.tsx`, `components/Landing.tsx`). Bovenaan, als
   eerste en grootste: "Ik spreek … / Ik wil leren …" en de knop "Begin met leren", die naar de welkomst van die
   editie gaat (`/<editie>?step=level`, met de campagne-parameters erbij). Daaronder, voor bezoekers én Google: hoe
   het werkt, waarom het werkt, gratis tegenover Plus met prijs, vragen (ook als FAQ-gegevens voor Google), en
   links naar alle edities. Geen pop-up: Google telt tekst onder een pop-up nauwelijks mee.
3. `/?choose=1` toont de landingspagina ook aan wie al een editie heeft: daar leidt "Een andere taal leren" in het
   🌐-menu heen.

De pagina opent in de taal van de browser (`lib/visitor.ts`, guessBase), en wisselt mee als de bezoeker bij "Ik
spreek" iets anders kiest. Alle teksten staan in `web/dictionaries/<taal>.json` onder `landing`; een nieuwe editie
of basistaal verschijnt vanzelf. Alleen tijdens het ontwikkelen staat het overzicht van alle edities op `/editions`.

**Een videocode zonder regel** moet raden (guessEdition), voor elke editie op dezelfde manier:

1. **De laatste editie in deze browser** (het cookie).
2. **De taal van de browser**, maar Engels telt zwak: in een land met een eigen basistaal (Nederland, België,
   Marokko, Syrië …, de lijst COUNTRY_BASE in `lib/visitor.ts`) wint het land, want daar hebben veel mensen Engelse
   Windows of een Engelse telefoon. Het land geeft Vercel mee; het wordt niet opgeslagen.
3. Anders de Engelse editie.

**Voor Google** heeft elke editiepagina een titel met wat mensen intypen ("تعلّم اللغة الألمانية بالقصص مجانًا",
"Duits leren met korte verhalen – gratis": `seo.homeTitle` in de woordenboeken), hreflang-links naar dezelfde
doeltaal in de andere basistalen plus `x-default` naar de landingspagina, en gestructureerde gegevens (Course).

Een verkeerde gok is altijd recht te zetten (`components/LanguageSwitch.tsx`): rechtsboven staat 🌐 met de taal van
de app; het menu toont dezelfde doeltaal in de andere basistalen, elk in hun eigen schrift met de taalcode als
icoontje. Alleen edities die er zijn. Op het startscherm (🌐 NL) vraagt de app eerst of je wilt wisselen, want je
voortgang hoort bij de editie. Onderaan het menu staat "Een andere taal leren" (naar de landingspagina). Wie inlogt
op een ander apparaat, gaat naar de editie waar die het laatst mee bezig was (`lastEdition`, lib/enrollment.ts).

**De wizard bij het eerste bezoek** (Home.tsx): één vraag per scherm, een tik op een kaart selecteert (er springt
niets weg), en onderaan altijd dezelfde balk met "Terug" en "Verder" (op het laatste scherm "Beginnen"); een balk met
"Stap 1 van 3" laat zien waar je bent. 1. de taal van de app (alleen als die doeltaal ook in een andere basistaal
bestaat; de gok staat al geselecteerd), 2. het niveau (alleen als er iets te kiezen is), 3. waarmee je begint
(verhaal, zinnen, een track). Elke stap staat in het adres (`?step=level`), zodat ook de terugknop van de telefoon
één stap teruggaat. Tijdens de wizard staat er niets anders op het scherm (de links naar de verhalenpagina's blijven
voor Google in de pagina, maar zijn niet zichtbaar). Wie van een video komt, vindt alles al geselecteerd naar die
video. Wie een andere taal kiest, gaat naar die editie bij stap 2, met de campagne mee; de "begin"-knop van een
niveaupagina (`/almanya/level/a2`) opent de wizard bij stap 2 met dat niveau gekozen. De bezoeker telt dan in beide edities als bezoek, met dezelfde campagne.
Laptop en telefoon zijn twee aparte bezoekers zolang iemand niet inlogt.

Bekijk de resultaten met:

    python storylingo.py funnel --cloud          alle edities
    python storylingo.py funnel almanya --cloud  één editie
    python storylingo.py gedrag --cloud          wat mensen gisteren in de app deden, naast de week ervoor (`gedrag 7`: per week)

Per track en campagne zie je dan:

| kolom | betekent |
|---|---|
| came | bezocht de pagina |
| started | koos een niveau en begon |
| finished | maakte minstens één verhaal af |
| week+ | speelde nog een week na het eerste bezoek |
| waitlist | liet een e-mailadres achter voor een cursus |
| plus | opende een productpagina (Plus), zonder het al te hebben |
| to pay | klikte op betalen en ging naar Stripe |
| paid | betaalde via Stripe in deze editie (ook als het abonnement later is opgezegd) |
| exam | opende een onderdeel van de examentraining (DTZ) of een taak daarin; onder de tabel staat per campagne welke onderdelen (tabel `exam_starts`, alleen de eerste keer; wat de leerling schrijft blijft in zijn browser) |

Wie direct via een advertentie op de Plus-pagina landt (`/almanya/p/plus-de?utm_campaign=…`), telt ook mee: die
pagina onthoudt de campagne net als de welkomstpagina. Betalen kan alleen met een account; wie daarvoor inlogt op
een account van een ander apparaat, telt bij "to pay" en "paid" zonder campagne.

Zet in advertenties het volledige adres (`qissio.com/almanya`) of een videocode, niet alleen `qissio.com`: dan komt de
bezoeker direct in de goede editie en telt hij bij jouw campagne. Wie alleen `qissio.com` intypt, kiest zelf op de
landingspagina, en dat is één stap extra.

De verhoudingen tussen die kolommen vertellen meer dan de aantallen. Veel bezoekers maar weinig starters betekent
dat de pagina niet past bij de advertentie. Veel starters maar weinig "week+" betekent dat de inhoud niet aansluit
bij de niche. De wachtlijst laat zien welke betaalde cursus de moeite waard is om te bouwen.

Gebruik voor campagnenamen kleine letters en streepjes; de app maakt alles klein en knipt na 100 tekens af.
