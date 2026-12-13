# Beheer: het overzicht voor de eigenaar

**qissio.com/beheer**: vier lijsten, en twee dingen die je er kunt doen. Je logt in met je e-mailadres en een code,
zoals iedereen.

| Lijst | Wat je ziet |
|---|---|
| Leerlingen | wie een account heeft of herinneringen krijgt: laatst gezien, laatst ingelogd, taal en niveau, wat hij deed, pakketten, van welke partner |
| Partners | link, uitbetaalgegevens, verdiend, nu uit te betalen, en al zijn leerlingen |
| Aankopen | wie, wat, bedrag, hoe lang nog |
| Bezoekers | per video of advertentie: kwam, begon, examen, zag de prijs, ging betalen, betaalde (7 dagen, 30 dagen, alles; `test-…` telt niet mee) |

Anonieme leerlingen staan alleen als aantal bij de bezoekers. Een logboek van elke keer inloggen is er bewust niet:
"laatst gezien" is genoeg, en zo bewaren we minder persoonsgegevens.

## Wat je er kunt doen

- **Plus geven** (bij een leerling met een account): taal en hoe lang. Het komt als cadeau bij de aankopen te staan,
  met **Intrekken** erbij. Een betaalde aankoop kun je hier niet stoppen; dat loopt via Stripe.
- **Videopagina openbaar maken** (bij een partner): eerst de video's bekijken, dan pas de knop.

## Wie erin mag

Er is één eigenaar. Alleen een account met `owner: true` in `app_metadata`. Een gebruiker kan dat zelf niet zetten; dat doe je hier:

    python pipeline/storylingo.py owner jij@voorbeeld.nl --cloud        mag erin; wie het eerst mocht, niet meer
    python pipeline/storylingo.py owner jij@voorbeeld.nl off --cloud    mag er niet meer in

De server kijkt dat bij elk verzoek opnieuw na (`web/app/api/beheer/route.ts`, `web/lib/owner.ts`); de pagina zelf
bevat geen gegevens. Wie langer dan 12 uur geleden met een code inlogde, moet dat opnieuw doen: leerlingen blijven
maanden ingelogd, maar hier mag een vergeten open browser niet genoeg zijn. De zwakste plek is dus de mailbox van de
eigenaar: zet daar tweestapsverificatie aan. Uitbetalen blijft met de commando's in docs/partners.md.
