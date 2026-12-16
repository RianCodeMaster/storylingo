# UX van de examentraining: eisen en uitvoerlijst

Aanleiding (1 dec): "De pagina's bevatten te veel. Zoals een normale moderne app: één ding per scherm, doorklikken met
Verder, handige knoppen om terug te gaan of naar je studieplan." Vooral op een telefoon.

## Wat goede mobiele UX zegt (onderzoek)

- **Eén hoofdactie per scherm.** Elk scherm ondersteunt één handeling die ertoe doet; de hoofdknop valt op (kleur),
  andere knoppen zijn rustig. Elk extra element maakt een scherm zwaarder.
- **Progressive disclosure.** Toon alleen wat deze stap nodig heeft; details op het volgende scherm of achter een tik.
  Maar verstop de hoofdroute nooit.
- **Duimzone.** Zo'n 75% van de aanrakingen gaat met de duim; de hoofdknop hoort onderaan, liefst vast (sticky).
- **Taal-apps (Duolingo-achtig).** Eén oefening per scherm, voortgang bovenaan, één grote knop "Verder" onderaan.

## Eisen

1. **Eén doel per scherm.** Elk scherm beantwoordt één vraag ("welk onderdeel?", "welke foto?", "examen of leren?")
   of toont één stukje inhoud (één voorbeeldstap, één vraag, één beurt).
2. **Vaste actiebalk onderaan** met precies één hoofdknop (bijv. "Verder", "Start", "Nakijken"); hooguit één rustige
   tweede knop. Altijd op dezelfde plek, binnen bereik van de duim.
3. **Lange inhoud wordt stappen.** Met een voortgangsbalk bovenaan ("stap 2 van 5") en Verder/Terug. Nooit meer dan
   ongeveer één telefoonscherm per stap.
4. **Uitleg kort.** Hooguit één zin op het scherm; de volledige uitleg en hulpmiddelen (raamwerk, zinnen) achter
   "ⓘ Hoe werkt dit?" of een ingeklapt blok.
5. **Vaste navigatie.** Bovenbalk: links terug (één niveau omhoog), rechts 📅 naar je studieplan, op elke examenpagina.
6. **Korte titels en grote tikvlakken.** Tegels in twee kolommen op een telefoon, titels van 1–3 woorden, tikvlakken
   minstens ±44 px.
7. **Rustige typografie.** Duits groot; vertaling klein en grijs eronder.
8. **Formulieren: één vraag per scherm** (voorstellen), met Verder; antwoorden blijven bewaard.
9. **Resultaten eerst samengevat** (tijd, score, B1-woorden) met de vervolgknoppen; details per vraag daaronder.
10. **Consistent.** Dezelfde onderdelen (bovenbalk, actiebalk, stappen, keuzekaarten) op alle onderdelen, in alle
    talen (ook rechts-naar-links).
11. **Niets kapot.** Oefenexamenen, nazeggen, opslaan, studieplan en de adressen blijven werken; elke stap getest.

## Uitvoerlijst

1. Basisonderdelen: `ActionBar` (vaste balk onderaan), `Steps` (stappen met voortgang en Verder/Terug), plan-knop
   in `TopBar`.
2. DTZ-overzicht: één regel intro, compacte plankaart, tegels in twee kolommen met korte titels (`short` per onderdeel
   in de teksten).
3. Onderdeelpagina's: één zin + "ⓘ Hoe werkt dit?" (uitleg en raamwerk/zinnen ingeklapt), dan de keuze.
4. Leren met het voorbeeld in stappen: foto (beschrijven → ervaring en land → vragen één per scherm → oefenen),
   plannen (één beurt per scherm → oefenen), brief (voorbeeld per punt → schrijven).
5. Jezelf voorstellen: formulier als stappen, één vraag per scherm; je tekst daarna, met de actiebalk.
6. Lezen en luisteren: instructie ingeklapt, "Nakijken" in de actiebalk.
7. Resultaten van de oefenexamens: samenvatting bovenaan, knoppen in de actiebalk.
8. Alles nalopen als gebruiker op telefoonformaat (nl en ar), console schoon, elke route werkt.

## Tweede ronde (13 december 2026): minder kiezen, minder lezen

Aanleiding: "Drie grote groene knoppen, welke moet ik kiezen? Te veel tekst, te veel schermen vol, en net mijn datum en
e-mail gegeven en dan vraagt de volgende pagina het weer." Het hele traject is opnieuw doorlopen. Gevonden en opgelost:

| Gevonden | Nu |
|---|---|
| Startpagina: studieplan, herinneringen en zes tegels, geen begin | Eén lijst; de volgende oefening staat in kleur (`lib/progress.ts` nextStep) |
| Niet te zien wat je al deed | ✓ en "2 / 8" in de lijsten, bewaard op het apparaat |
| Studieplan, verhalen, account door de pagina's heen | Achter ☰ rechtsboven op elke examenpagina (`AppMenu`) |
| Datum en e-mail op drie plekken gevraagd | Eén keer na de eerste probeerles, daarna alleen op de planpagina; de datum wordt hergebruikt |
| Per opdracht kiezen tussen oefenexamen en leren | "Beginnen" leidt erdoorheen: voorbeeld, nazeggen, oefenexamen (`StartBar`) |
| Uitslag met zeven blokken onder elkaar | Samenvatting; terugluisteren en zelfcontrole ingeklapt (`Fold`); altijd "Verder" naar de volgende (`DoneBar`) |
| Leesexamen: ±14 telefoonschermen onder elkaar | Eén vraag of tekst per scherm, met voortgang |
| Nazeggen: vier knoppen | Eén hoofdknop: eerst 🎤, na de opname "Verder" |
| Advertentiepagina: drie grote knoppen na de uitslag | Eén ding per scherm |

Vaste regels die hieruit volgen: **één gekleurde knop per scherm**; hooguit één rustige ernaast; niets twee keer vragen
wat de app al weet; uitleg hooguit één zin, de rest ingeklapt; na elke oefening is er een volgende stap.

## Derde ronde (13 december 2026): startscherm, verhalen, zinnen en woorden

Dezelfde regels, nu voor de rest van de app:

| Gevonden | Nu |
|---|---|
| Eerste vraag aan een nieuwe bezoeker (taal van de app) staat ook al rechtsboven | Vraag weg: twee stappen in plaats van drie |
| Examentraining niet te kiezen bij het eerste bezoek | Derde keuze bij "Waarmee wil je beginnen?" |
| Startscherm: vijf knoppen bovenin, zes tegels | Naam, niveau en ☰; het volgende verhaal groot; daaronder één lijst (`ExamRow`) |
| "Woordenschat" naast "Woorden" | Overal "Woorden" |
| Zinnen/woorden: drie rijen keuzeknoppen boven de enige knop die telt | Eén hoofdknop (eerst herhalen, dan nieuwe); niveau, richting en onderwerp achter één regel die zegt wat gekozen is |
| Antwoordknoppen halverwege het scherm | In de balk onderaan (`GradeBar`) |
| Gebaren: drie kaarten met lange tekst | Eén doelstructuur per scherm (`Steps`): woord, betekenis, geluid. Geen gebaren meer (16 december 2026): de eigenaar wilde ze bij het testen niet doen; de uitleg staat nog in de content, de app toont hem niet |
| Scène: drie knoppen naast elkaar | Eén hoofdknop, "Betekenis" rustig ernaast |
| Einde van een verhaal sprong na 5 seconden weg, ook tijdens het lezen | Blijft staan zodra je het scherm aanraakt |
| Herhalen: zin met "drei**hund**ertmal" bij "der Hund"; betekenis onder het plaatje | Alleen hele woorden (`wordAt`); betekenis eerst |

## Voorpagina en logo (13 december 2026)

- **qissio.com** (`web/components/Landing.tsx`, klasse `.front`): de tekeningen uit de verhalen dragen de pagina. Naast
  de keuze en de ene grote knop staat een echt stukje verhaal in de gekozen taal; alles komt uit de edities en de
  database, dus een nieuwe taal krijgt vanzelf haar eigen plaatjes. Ze gaan verkleind de deur uit (next/image).
- **Het logo** (`web/components/Brand.tsx`) staat op vrijwel elke pagina en leidt altijd naar de voorpagina. In de app is
  het alleen het icoon naast ☰. Tijdens een verhaal staat het er niet: daar is ✕ de enige uitgang.
