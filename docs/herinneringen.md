# Herinneringen tot het examen (e-mail)

Wie een examentraining probeert, heeft meestal een datum: de DTZ is over zes weken. Op dat moment is de motivatie het
grootst, maar de meeste bezoekers klikken weg en komen nooit terug. Daarom vragen we direct na de eerste poging
(de advertentiepagina `/<editie>/exam/<examen>/try`) en op de planpagina van elk examen (☰): wanneer is je examen, en
mogen we je tot die dag herinneren? Vanaf dan krijgt de leerder korte mails met wat die dag te oefenen, plus (zolang
hij het pakket niet heeft) één regel met het aanbod.

Het werkt voor elk examen en elke editie: teksten komen uit `web/dictionaries/<basistaal>.json` (`reminders`), de
examendelen en het aanbod uit de examen- en productbestanden.

## Hoe het loopt

1. **Aanmelden** (`components/ExamReminders.tsx` → `POST /api/reminders`): examendatum, e-mailadres en een vinkje
   (verplicht: het vinkje ís de toestemming). Ook een anonieme leerder kan dit, zonder account. Eén rij per leerder
   en examen in `exam_reminders`; opnieuw aanmelden past de datum of het adres aan.
2. **Bevestigen** (double opt-in): de eerste mail heeft alleen een bevestigingslink (`/api/reminders/confirm`).
   Pas na die klik gaan herinneringen uit. In Duitsland is dit de gangbare manier om te kunnen aantonen dat de
   eigenaar van het adres erom vroeg (`consent_at`, `confirmed_at`).
3. **Versturen** (`/api/reminders/send`, elke ochtend om 6:00 UTC via de cron in `web/vercel.json`): elke bevestigde,
   niet afgemelde rij met een examen in de toekomst. De laatste drie weken elke dag, daarvoor op maandag en donderdag;
   de dag ervoor een "succes"-mail, op de examendag niets meer. Welk deel: uit het studieplan (`lib/plan.ts`, bij 3 uur
   per week), per dag een ander. Nooit twee mails op één dag (`last_sent_on`).
4. **Afmelden** (`/api/reminders/stop`): een link onderaan elke mail, en de afmeldknop van Gmail/Outlook
   (`List-Unsubscribe`, één klik). Geen login nodig; de geheime token in de link is het bewijs.

In de funnel telt aanmelden als examenrij `reminders` (net als `offer` en `:spoke`).

## Instellen (eenmalig, door de eigenaar)

1. Maak een account op resend.com (gratis tot 3.000 mails per maand, 100 per dag).
2. Voeg het domein `qissio.com` toe en zet de DNS-regels die Resend geeft (SPF, DKIM) bij je domeinregistrar. Wacht
   tot Resend "verified" zegt.
3. Maak een API-key (alleen "sending access") en zet in Vercel (Production) deze variabelen:
   - `RESEND_API_KEY` = de key
   - `MAIL_FROM` = bijvoorbeeld `Qissio <oefenen@qissio.com>` (optioneel, dit is de standaard)
   - `CRON_SECRET` is niet nodig. De verzending werkt alleen tussen 6:00 en 8:00 UTC, stuurt iedereen hooguit één mail
     per dag en geeft geen gegevens terug, dus een aanroep door een ander kan niets extra's. Wie hem toch instelt
     (een lange willekeurige tekst): Vercel stuurt hem dan vanzelf mee en de app controleert hem.
4. Migratie `20261211120000_exam_reminders.sql` op de cloud-database zetten (`npx supabase db push`).
5. Opnieuw deployen.

Zonder `RESEND_API_KEY` (lokaal) wordt een mail niet verstuurd maar in het serverlog gezet, zodat je alles kunt
proberen zonder mailaccount.

## Grenzen

Gratis Resend stuurt 100 mails per dag, en de inlogcodes gaan daar ook van af. Daarom hooguit 60 herinneringen per dag
(`MAX_A_DAY` in `api/reminders/send`, het dichtstbijzijnde examen eerst) en hooguit 30 onbevestigde aanmeldingen per
dag, met per adres een pauze van tien minuten (`tooMany` in `api/reminders`). Bij meer dan zo'n 50 actieve
aanmeldingen: Resend upgraden en deze getallen verhogen.

## Na een tijdje kijken

```sql
select edition, exam, count(*) as aangemeld, count(confirmed_at) as bevestigd, count(stopped_at) as afgemeld,
       sum(sent) as mails
from exam_reminders group by 1, 2;
```

Laag "bevestigd": de bevestigingsmail komt niet aan of in de spam (controleer de DNS bij Resend). Veel "afgemeld":
te vaak of niet nuttig genoeg; pas `dueToday` in `lib/reminders.ts` aan.
