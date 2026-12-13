# Beheer: het overzicht voor de eigenaar

**qissio.com/beheer**: vier lijsten, om te bekijken. Je logt in met je e-mailadres en een code, zoals iedereen.

| Lijst | Wat je ziet |
|---|---|
| Leerlingen | wie een account heeft of herinneringen krijgt: laatst gezien, laatst ingelogd, taal en niveau, wat hij deed, pakketten, van welke partner |
| Partners | link, uitbetaalgegevens, verdiend, nu uit te betalen, en al zijn leerlingen |
| Aankopen | wie, wat, bedrag, hoe lang nog |
| Bezoekers | per video of advertentie: kwam, begon, examen, zag de prijs, ging betalen, betaalde (7 dagen, 30 dagen, alles; `test-…` telt niet mee) |

Anonieme leerlingen staan alleen als aantal bij de bezoekers. Een logboek van elke keer inloggen is er bewust niet:
"laatst gezien" is genoeg, en zo bewaren we minder persoonsgegevens.

## Wie erin mag

Alleen een account met `owner: true` in `app_metadata`. Een gebruiker kan dat zelf niet zetten; dat doe je hier:

    python pipeline/storylingo.py owner jij@voorbeeld.nl --cloud        mag erin (het account moet bestaan)
    python pipeline/storylingo.py owner jij@voorbeeld.nl off --cloud    mag er niet meer in

De server kijkt dat bij elk verzoek opnieuw na (`web/app/api/beheer/route.ts`, `web/lib/owner.ts`); de pagina zelf
bevat geen gegevens. Wijzigen kan er niet: goedkeuren en uitbetalen blijft met de commando's in docs/partners.md.
