# Plus en het gratis deel

## Het idee

Gratis krijgt iedereen per niveau een vast deel van de verhalen, zinnen en woorden; Plus opent de rest. **Er is geen
daglimiet en geen advies over hoe lang iemand moet leren** (besluit van de eigenaar, 13 dec 2026): sommigen leren een
kwartier per dag, anderen studeren voltijds. Wie veel wil doen, is juist de klant die Plus nodig heeft. Schrijf dus
nergens "5 minuten per dag", ook niet in video's en reclame.

## Wat is gratis

Per doeltaal staat het in het Plus-product (`content/products/plus-de.yaml`, `plus-nl.yaml`, `plus-es.yaml`):

```yaml
free:
  stories_per_level: 2     # per niveau de eerste 2 verhalen
  stories_also: [melk-koe] # en deze verhalen ook, waar ze ook staan (per niveau meer gratis zonder de rest te openen)
  phrases_per_level: 10    # per niveau de eerste 10 zinnen
  phrases_per_topic: 5     # en per niveau de eerste 5 van elk onderwerp (dokter, werk, …: om te proeven)
  words_per_level: 50      # woordenschat: per niveau de eerste 50 woorden
  words_per_topic: 5       # en de eerste 5 van elk onderwerp
  # Nieuwe zinnen en woorden en herhalen: geen daglimiet. Herhalen wordt nooit geblokkeerd (wat klaarstaat moet nu).
  # Nieuwe zinnen en woorden: Wie meer wil leren, kan dat; de grens is per niveau (wat gratis is).
```

Een getal aanpassen en daarna `storylingo.py sync` (en `sync <een verhaal> --cloud` voor online). Welke verhalen gratis
zijn, rekent sync uit: per taal en niveau de eerste, in de volgorde waarin de app ze toont. Een nieuw verhaal komt
dus achteraan, en valt in Plus zodra er al genoeg gratis zijn, tenzij het in `stories_also` staat.

Plus kost normaal €8,49 per maand of €79 per jaar (tot en met 16 januari 2027 de introductieprijs, zie hieronder), inclusief btw (`prices` in hetzelfde bestand). Eén Plus geldt voor alle edities van
die taal (Plus Duits voor almanya, duits en german). Pakketten zoals de DTZ-training staan daar los van.

## Introductieprijs

Tot en met 16 januari 2027 kost Plus €2,99 per maand of €24 per jaar, in alle talen (besluit van de eigenaar, 21 dec
2026). Wie in die tijd abonneert, houdt die prijs zolang het abonnement loopt: Stripe zet een lopend abonnement nooit
over op een nieuwe prijs. Het DTZ-pakket doet niet mee.

In het productbestand staat de actie als `amount` (wat je nu betaalt), `was` (de normale prijs, doorgestreept getoond)
en `offer_until` (de laatste dag). De Plus-pagina, de Plus-tegel en de voorpagina tonen dan de oude prijs doorgestreept
en de zin "introductieprijs tot en met …, je houdt deze prijs" (`plus.offer` en `plus.offerShort` in de woordenboeken).
Na `offer_until` verdwijnen het doorstrepen en de zin vanzelf, maar de prijs zelf blijft €2,99 tot je hem terugzet:
zet de bedragen van `was` terug in `amount`, haal `was` en `offer_until` weg, en draai `sync --cloud` en `stripe live`.

Een taal zonder Plus-product (of met een Plus op `draft`) heeft geen limieten.

**Wat Plus geeft** staat onder `perks` in hetzelfde bestand, per basistaal. Daar mag `{phrases}`, `{words}`, `{stories}` en
`{levels}` in staan: sync telt bij elke run hoeveel zinnen en gepubliceerde verhalen de taal heeft en van welk tot welk
niveau (`counts` in `web/lib/products.json`). Zo staat er "nu al 600 zinnen" en groeit dat getal vanzelf mee. De
productpagina en de landingspagina tonen dezelfde regels.

## Wie bewaakt wat

| | bewaakt door |
|---|---|
| Plus-verhalen en zinnen na de eerste 30 lezen | de database (leesregels op `stories` en `phrases`, `has_plus()`) |

Van een dicht verhaal mag iedereen alleen titel, samenvatting en plaatje zien (view `story_cards`), zodat de app er
een slotje bij kan zetten.

## De momenten

De weg naar Plus is er altijd, maar groot alleen op het juiste moment:

- **altijd, klein**: het ⭐ Plus-label bovenaan het startscherm, de Plus-tegel met de prijs, en een slotje bij elk
  dicht verhaal in de lijst;
- **groot, op het moment zelf**: als de gratis verhalen van een niveau op zijn, en als de gratis zinnen of woorden van
  een niveau geleerd zijn;
- **klein, na een succes**: onder de score van een afgemaakt verhaal;
- **nooit** op de welkomstpagina: wie nog niets geprobeerd heeft, schrikt van een prijs.

Elke knop leidt naar `/<editie>/p/plus-<taal>`: wat je krijgt, de maand- en jaarprijs, en zolang Stripe er nog niet
is een e-mailveld (de wachtlijst is dan je lijst van mensen die willen betalen).

Iemand Plus geven met de hand: `storylingo.py grant <e-mail> plus-de` (of met een aantal dagen erachter als proef).
