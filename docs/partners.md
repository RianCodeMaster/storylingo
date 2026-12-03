# Partners: docenten en scholen die leerlingen sturen

Een docent die zegt "oefen dit thuis" wordt geloofd; een onbekende video niet. Daarom krijgt elke partner (een
docent, een school, een cursus voor inburgering of een Integrationskurs) een eigen link. Wie via die link binnenkomt
en later betaalt, telt voor die partner, en de partner krijgt een deel van de eerste betaling.

## Een partnerlink maken

Een partnerlink is een gewone videocode (docs/campagnes.md) die begint met `p-`:

    qissio.com/v/p-ahmad

Zet in `web/lib/video-codes.json` een regel voor welke editie de partner lesgeeft, en push (de link werkt pas na
een nieuwe build):

    "p-ahmad": {"edition": "espana"}                       Spaans voor Arabischsprekenden
    "p-school-utrecht": {"edition": "hollanda"}           Nederlands voor Arabischsprekenden (inburgering)
    "p-kurs-berlin": {"edition": "almanya", "page": "exam/dtz"}   Duits, meteen de DTZ-oefenpagina

Kies een code die de partner zelf graag noemt (zijn naam of die van de school), alleen kleine letters, cijfers en
streepjes, hooguit 30 tekens. Een partner met leerlingen in twee talen krijgt twee codes (`p-ahmad-es`, `p-ahmad-nl`).

## Wat er telt

- **De eerste aanraking**: wie via de link van de partner voor het eerst in die editie komt, blijft bij die partner
  horen, ook als hij later direct naar qissio.com gaat. Wie de app al eerder in die browser opende, telt niet (dat
  is de prijs van geen tracker en geen cookiebanner: zie docs/campagnes.md).
- **Per apparaat**: logt de leerling later op een ander apparaat in, dan blijft zijn eerste bezoek gewoon staan.
- **Een betaling via Stripe** in die editie. Een cadeau of een product dat met de hand gegeven is, telt niet.

## Uitbetalen

    python pipeline/storylingo.py partners 2026-12 --cloud

geeft per partner wie er kwam, begon, een verhaal uitlas, Plus opende en betaalde; daaronder elke verkoop en wat
elke partner voor die maand krijgt. Dat is `PARTNER_SHARE` (in `pipeline/storylingo.py`, nu 30%) van de **eerste
betaling**: een maandabonnement telt één keer, niet elke maand dat het doorloopt (Stripe houdt een abonnement als één
regel bij). Het bedrag is inclusief btw. Uitbetalen gaat voorlopig met de hand, eens per maand.

Nog te beslissen door de eigenaar: het percentage, of een partner ook meeverdient aan verlengingen, en vanaf welk
bedrag er uitbetaald wordt.
