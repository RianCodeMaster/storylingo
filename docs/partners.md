# Partners: docenten en scholen die leerlingen sturen

Een docent die zegt "oefen dit thuis" wordt geloofd; een onbekende video niet. Daarom kan elke docent, school of
cursus (inburgering, Integrationskurs) partner worden. Wie via een partner begint en later betaalt, levert die
partner **30% van elke betaling** op, zonder btw, **zolang de leerling betaalt**. Een partner verdient dus elke
maand opnieuw: dat maakt het de moeite waard om al zijn leerlingen aan te melden.

## Voor de partner

- **qissio.com/partners**: de uitleg (waarom, hoe het werkt, rekenvoorbeeld, wat de leerling krijgt, vragen). In
  het Nederlands, Engels en Arabisch (`partners` in `web/dictionaries`), te wisselen bovenaan (`?lang=`).
- **/partners/join**: aanmelden in twee stappen. Eerst e-mailadres plus code (dezelfde inlog als leerlingen,
  docs/accounts.md, geen wachtwoord), dan naam, eigen link (`p-…`) en de editie van zijn leerlingen. De link werkt
  meteen.
- **/partners/dashboard**: zijn link met kopieerknop, WhatsApp-knop en QR-code (om te downloaden voor in de les),
  het aantal leerlingen, leerlingen toevoegen met hun e-mailadres, verdiensten per maand en zijn uitbetaalgegevens.
- **Zijn eigen pagina met videolessen** (`/espana/teacher/p-ahmad`): in het overzicht plakt hij YouTube-links met een
  titel en schrijft hij iets over zichzelf. Zijn link en QR-code openen dan die pagina in plaats van de app. Zie
  hieronder.
- **/partners/terms**: de partnervoorwaarden (`partners` in `web/legal/texts.ts`).

## Wanneer een leerling bij een partner hoort

Een leerling hoort bij één partner, de eerste, en nooit bij zichzelf:

1. **Via de link** (`qissio.com/v/p-ahmad`): het bezoek krijgt de code als campagne (docs/campagnes.md) en een
   trigger op `visits` maakt hem leerling van die partner. Partnercodes staan in de database, niet in
   `video-codes.json`: `web/proxy.ts` vraagt de editie op met `partner_goal()`, dus een nieuwe partner hoeft
   niet te wachten op een deploy. Wie de app al eerder in die browser opende, telt alleen als hij nog geen campagne
   had.
2. **Via e-mail**: de partner voert adressen in. Zodra een account dat adres krijgt (de leerling bewaart zijn
   voortgang en bevestigt de code), maakt een trigger op `auth.users` hem leerling van die partner. Bestaat er al
   een account met dat adres, dan meteen. We sturen zelf (nog) geen uitnodiging: de partner deelt zijn link.

De commissie telt vanaf `joined_at`: betalingen van daarvoor tellen niet.

## Videolessen van een partner

Een docent heeft vaak al lessen. Zijn link is meer waard als die niet naar een vreemde app leidt maar naar hemzelf:
eerst zijn les, daarna oefenen. De video's blijven op YouTube (openbaar of verborgen); wij bewaren alleen het
video-id en de titel (`partner_videos`, `supabase/migrations/20261213090000_partner_videos.sql`). Zelf video's
opslaan kost per kijker geld en levert niets extra op zolang de lessen gratis zijn.

- YouTube laadt pas als de leerling op afspelen drukt (`web/components/VideoLessons.tsx`), dus geen volgcookies vooraf.
- Iedereen kan zich als partner aanmelden, dus de pagina is pas openbaar nadat jij één keer hebt gekeken. Lessen die
  hij daarna toevoegt, staan er meteen op. Daarvoor gaat zijn link gewoon naar de app.

      python pipeline/storylingo.py partner-videos p-ahmad --cloud           zijn lessen bekijken
      python pipeline/storylingo.py partner-videos-approve p-ahmad --cloud   de pagina openbaar maken

## Wat een partner ziet

Van leerlingen die hij zelf met hun adres toevoegde: dat adres, of ze begonnen zijn en wanneer ze het laatst actief
waren. Van leerlingen die alleen via de link kwamen: een aantal. Wie wat betaalt nooit, alleen bedragen per maand.
Alles loopt via databasefuncties (`supabase/migrations/20261203120000_partners.sql`); een partner kan de tabellen
niet zelf beschrijven en ziet alleen zijn eigen gegevens. De privacyverklaring zegt dit ook.

## Geld

- **Elke betaling** komt in `payments`: een losse aankoop (checkout) en elke betaalde factuur van een abonnement,
  dus ook elke verlenging (`invoice.paid`, `web/app/api/stripe/webhook/route.ts`). **In Stripe moet het event
  `invoice.paid` aanstaan voor de webhook.**
- **Het deel**: `partner_share()` in de migratie (0,30), over `amount_excl_tax`. Staat Stripe Tax uit, dan is dat
  hetzelfde als het hele bedrag.
- **Uit te betalen** is een betaling 30 dagen na het betalen (tijd voor een terugbetaling), en alleen bij een
  partner die je hebt goedgekeurd. Zo meldt niemand zichzelf aan voor 30% korting op zijn eigen abonnement.

Elke maand:

    python pipeline/storylingo.py partners 2026-12 --cloud          wie, hoeveel leerlingen, wat te betalen
    python pipeline/storylingo.py partner-approve p-ahmad --cloud   na de eerste keer kijken: mag uitbetaald worden
    python pipeline/storylingo.py partner-paid p-ahmad 2026-12 31.50 --cloud   je hebt hem betaald (bank/PayPal)
    python pipeline/storylingo.py payment-refunded in_… --cloud     een terugbetaling: telt niet meer mee

Uitbetalen doe je zelf (bankoverschrijving of PayPal, de gegevens staan in het overzicht). Later kan Stripe Connect
dit automatisch doen.

## Een vaste link met een eigen regel

Wil je een partnerlink naar een bepaalde pagina laten gaan (bijvoorbeeld meteen de DTZ-oefenpagina), zet dan een
regel in `web/lib/video-codes.json`; die gaat voor de database:

    "p-kurs-berlin": {"edition": "almanya", "page": "exam/dtz"}

## Waar een leerling de videolessen vindt

Op zijn startscherm. Heeft hij een docent met een openbare videopagina, dan staat daar "Videolessen van <docent>"
(`/api/teacher`, `web/lib/teacher.ts`). De partner zelf vindt zijn overzicht, met het toevoegen van video's, via zijn
accountpagina of `/partners/dashboard`.

**Qissio's eigen lessen** (`/almanya/videos`) zijn van niemand: ze staan in `content/editions/<taal>.yaml` onder
`videos:` en zijn voor iedereen. Bewust geen "partner Qissio". Een leerling hoort bij precies één partner, want dat
bepaalt wie de 30% krijgt; met meer partners per leerling zou elke betaling een verdeelvraag worden. Kijken staat
daar los van: een videopagina is openbaar, dus een leerling kan ook lessen van een andere docent bekijken.
