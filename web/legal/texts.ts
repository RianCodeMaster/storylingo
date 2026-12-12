/**
 * The terms and the privacy policy per base language, as light markdown: "## " a heading, "- " a list item, an empty
 * line a new paragraph. {name}, {kvk}, {vat}, {address}, {email} and {updated} are filled in from company.ts.
 * A first version written for Qissio; have it read by a lawyer before relying on it (docs/stripe.md).
 */

type Which = "terms" | "privacy" | "partners";
type Texts = Record<Which, string> & { titles: Record<Which, string>; updated: string };
export type { Which };

const nl: Texts = {
  titles: { terms: "Algemene voorwaarden", privacy: "Privacyverklaring", partners: "Partnervoorwaarden" },
  updated: "Bijgewerkt op {updated}",
  terms: `## Wie we zijn
Qissio is een app om talen te leren met korte verhalen. Qissio wordt aangeboden door {name}, {address}, ingeschreven bij de KvK onder nummer {kvk}, btw-nummer {vat}. Je bereikt ons via {email}.

## Gratis en Plus
Een deel van Qissio is gratis: per niveau een aantal verhalen en zinnen, met een dagelijkse limiet. Met Qissio Plus heb je alle verhalen, zinnen en herhalingen van één taal, zonder daglimiet. Wat precies gratis is, kunnen we aanpassen; wat je met Plus betaald hebt, blijft je hele betaalde periode beschikbaar.

## Een account
Om te betalen maak je een account met je e-mailadres; je logt in met een code die we je mailen. Houd de toegang tot je e-mail voor jezelf. Eén account is voor één persoon.

## Prijzen en betalen
De prijzen staan in de app en zijn inclusief btw. Je betaalt via Stripe, met de betaalmethoden die daar getoond worden. Een abonnement (per maand of per jaar) wordt aan het begin van elke periode automatisch betaald, tot je opzegt. Een prijswijziging melden we je minstens 30 dagen vooraf; je kunt dan opzeggen voordat de nieuwe prijs ingaat.

## Opzeggen
Je kunt je abonnement altijd opzeggen, via je account in de app ("Abonnement en facturen beheren"). Je houdt Plus dan tot het einde van de periode die je al betaald hebt; daarna wordt er niets meer afgeschreven. Voor een periode die al begonnen is, krijg je geen geld terug, tenzij de wet dat voorschrijft.

## Bedenktijd
Bij digitale inhoud heb je normaal 14 dagen bedenktijd. Plus begint direct na het betalen. Daarom vragen we je voor het betalen uitdrukkelijk of je wilt dat Plus meteen begint, en of je weet dat je daarmee afziet van je bedenktijd. Alleen als je dat bevestigt, kun je betalen.

## Wat we van je vragen
Gebruik Qissio voor jezelf en om te leren. Kopieer of verspreid de verhalen, beelden en opnames niet buiten de app, en probeer de app of de beveiliging niet te omzeilen. Doe je dat wel, dan mogen we je account blokkeren.

## Beschikbaarheid en aansprakelijkheid
We doen ons best om Qissio altijd goed te laten werken, maar we kunnen niet beloven dat het nooit even onbereikbaar is of nooit een fout bevat. Onze aansprakelijkheid is beperkt tot wat je in de twaalf maanden daarvoor aan ons betaald hebt, behalve bij opzet of grove nalatigheid.

## Wijzigingen
Als we deze voorwaarden wijzigen, staat de nieuwe versie hier met een nieuwe datum. Bij een wijziging die nadelig is voor jou laten we het je vooraf weten, en kun je opzeggen.

## Klachten en recht
Heb je een klacht, mail ons op {email}; we antwoorden binnen 14 dagen. Op deze voorwaarden is Nederlands recht van toepassing. Woon je in een ander EU-land, dan houd je de bescherming die het recht van jouw land je geeft.`,
  privacy: `## Kort
We verzamelen zo weinig mogelijk: wat nodig is om je te laten leren en, als je betaalt, om je abonnement te regelen. We verkopen niets door en gebruiken geen advertentiecookies. Verantwoordelijk is {name}, {address} ({email}).

## Wat we bewaren
- **Zonder account:** een anoniem nummer voor deze browser, je voortgang (welke verhalen, woorden en zinnen, je antwoorden en herhalingen), het niveau dat je koos, de taal van je apparaat, wanneer je er was, en via welke link of campagne je voor het eerst binnenkwam.
- **Met een account:** daarnaast je e-mailadres, en of je tips per e-mail wilt ontvangen (alleen als je dat zelf aanvinkt).
- **Als je betaalt:** wat je gekocht hebt, voor welke periode, en dat je hebt ingestemd met het direct starten van Plus. Je betaalgegevens (zoals je kaartnummer) gaan rechtstreeks naar Stripe; die zien wij niet.
- **Als je je op een wachtlijst zet:** je e-mailadres en voor welk product.
- **Als je via een docent of school kwam (een partner):** bij welke partner je hoort. Kwam je via zijn link, dan ziet de partner je alleen als aantal. Voegde de partner zelf je e-mailadres toe, dan ziet hij of je begonnen bent en wanneer je het laatst oefende. Wat je doet en wat je betaalt, ziet een partner nooit.
- **Als je zelf partner bent:** je naam, je link, je leerlingen zoals hierboven, wat je verdient en je uitbetaalgegevens (IBAN of PayPal).

## Waarvoor
Om de app te laten werken en je voortgang te bewaren (uitvoering van onze overeenkomst met jou), om betalingen en facturen te regelen (overeenkomst en wettelijke plicht: facturen bewaren we 7 jaar), om te zien welke campagnes en pagina's werken en de app te verbeteren (gerechtvaardigd belang; alleen per groep, niet om jou te volgen), en om je tips te sturen als je daarvoor gekozen hebt (toestemming, die je altijd kunt intrekken in je account).

## Wie ons helpt
- **Supabase** (database en inloggen, servers in Frankfurt, EU)
- **Vercel** (de website)
- **Stripe** (betalingen; Stripe is voor betaalgegevens zelf ook verantwoordelijk)
- **Resend** (het versturen van de inlogcodes)

Met elk van hen hebben we afspraken over de bescherming van je gegevens. Waar gegevens buiten de EU komen, gebeurt dat met de waarborgen die de AVG vraagt.

Op de pagina van een docent kunnen videolessen van **YouTube** (Google) staan. Er gaat pas iets naar YouTube als je op afspelen drukt; dan gelden de voorwaarden van YouTube.

## Cookies en opslag
We gebruiken alleen wat nodig is: je inlogsessie en een paar instellingen (zoals de stem en de richting van de zinnen) in je browser. Geen advertentie- of volgcookies.

## Hoe lang
Je voortgang en account bewaren we zolang je Qissio gebruikt. Een anoniem account dat 12 maanden niet gebruikt is, mogen we verwijderen. Verwijder je je account, dan wissen we je gegevens, behalve wat we volgens de wet moeten bewaren (zoals facturen).

## Je rechten
Je mag je gegevens inzien, laten verbeteren of verwijderen, bezwaar maken, je toestemming intrekken en een kopie van je gegevens krijgen. Mail daarvoor naar {email}; we antwoorden binnen een maand. Ben je het niet met ons eens, dan kun je een klacht indienen bij de Autoriteit Persoonsgegevens (of de toezichthouder in je eigen land).

## Kinderen
Qissio is bedoeld voor mensen van 16 jaar en ouder. Ben je jonger, vraag dan je ouder of verzorger om toestemming.`,
  partners: `## Wat dit is
Deze voorwaarden gelden voor het partnerprogramma van Qissio, van {name} ({address}, KvK {kvk}). Je bent partner zodra je je hebt aangemeld op qissio.com/partners. Partner worden is gratis.

## Je link en je leerlingen
- Je krijgt een eigen link (qissio.com/v/p-…) en een QR-code.
- Een leerling hoort bij jou als hij Qissio voor het eerst opent via jouw link, of als hij zijn voortgang bewaart met een e-mailadres dat jij hebt toegevoegd. Een leerling hoort bij één partner: de eerste. Je eigen account telt nooit.
- Voeg alleen e-mailadressen toe van mensen die je echt lesgeeft of begeleidt, en die weten dat je Qissio aanraadt. Stuur geen spam en doe je niet voor als Qissio.

## Je videolessen
- Je kunt videolessen van YouTube op je eigen pagina zetten. Ze blijven van jou en je kunt ze altijd weghalen.
- Plaats alleen video's die je zelf maakte of mag gebruiken. We bekijken je pagina voordat hij zichtbaar wordt, en mogen een video weghalen die niet klopt of niet past.

## Wat je verdient
- **30% van elke betaling** van jouw leerlingen, gerekend over het bedrag zonder btw, zolang zij betalen: elke maand bij een maandabonnement, elk jaar bij een jaarabonnement.
- Alleen betalingen vanaf het moment dat de leerling bij jou hoort. Terugbetaalde bedragen tellen niet.

## Uitbetaling
- Eens per maand, voor betalingen die minstens 30 dagen oud zijn, naar de bankrekening of het PayPal-adres in je overzicht.
- Voor de eerste uitbetaling bekijken we je aanmelding. Bij misbruik, zoals jezelf of verzonnen accounts als leerling aanmelden, houden we de uitbetaling in.
- Belasting over wat je verdient regel je zelf. Heb je een bedrijf, stuur ons dan een factuur.

## Wat je ziet
Je ziet hoeveel leerlingen via jou begonnen. Van leerlingen die je zelf met hun e-mailadres toevoegde, zie je of ze begonnen zijn en wanneer ze het laatst oefenden. Wie wat betaalt, zie je nooit. Gebruik wat je ziet alleen om je leerlingen te begeleiden.

## Veranderen en stoppen
- Je kunt altijd stoppen: mail {email}. Wat je tot dan verdiende, betalen we nog uit.
- Als we het programma of het percentage veranderen, laten we dat minstens 30 dagen van tevoren weten. Wat je al verdiende, blijft staan.
- Bij misbruik kunnen we het partnerschap meteen beëindigen.

## Recht
Op deze voorwaarden is Nederlands recht van toepassing. Vragen of klachten: {email}.`
};

const en: Texts = {
  titles: { terms: "Terms of service", privacy: "Privacy policy", partners: "Partner terms" },
  updated: "Updated on {updated}",
  terms: `## Who we are
Qissio is an app for learning languages with short stories. Qissio is offered by {name}, {address}, registered with the Dutch Chamber of Commerce (KvK) under number {kvk}, VAT number {vat}. You can reach us at {email}.

## Free and Plus
Part of Qissio is free: a number of stories and phrases per level, with a daily limit. With Qissio Plus you get all stories, phrases and reviews of one language, without a daily limit. We may change what exactly is free; what you paid for with Plus stays available for your whole paid period.

## An account
To pay you create an account with your e-mail address; you log in with a code we e-mail you. Keep access to your e-mail to yourself. One account is for one person.

## Prices and paying
Prices are shown in the app and include VAT. You pay through Stripe, with the payment methods shown there. A subscription (monthly or yearly) is paid automatically at the start of each period until you cancel. We tell you about a price change at least 30 days in advance; you can cancel before the new price applies.

## Cancelling
You can cancel your subscription at any time, from your account in the app ("Manage subscription and invoices"). You keep Plus until the end of the period you already paid for; after that nothing more is charged. A period that has started is not refunded, unless the law requires it.

## Right of withdrawal
For digital content you normally have 14 days to withdraw. Plus starts right after payment. That is why, before you pay, we ask you explicitly whether you want Plus to start at once and whether you understand that you give up your right of withdrawal. You can only pay after confirming this.

## What we ask of you
Use Qissio for yourself and for learning. Do not copy or spread the stories, images and recordings outside the app, and do not try to get around the app or its security. If you do, we may block your account.

## Availability and liability
We do our best to keep Qissio working well, but we cannot promise it is never briefly unavailable or never contains an error. Our liability is limited to what you paid us in the twelve months before, except in case of intent or gross negligence.

## Changes
When we change these terms, the new version is published here with a new date. For a change that is to your disadvantage we tell you in advance, and you can cancel.

## Complaints and law
If you have a complaint, e-mail us at {email}; we reply within 14 days. Dutch law applies to these terms. If you live in another EU country, you keep the protection your country's law gives you.`,
  privacy: `## In short
We collect as little as possible: what is needed for you to learn and, if you pay, to manage your subscription. We sell nothing and use no advertising cookies. Responsible is {name}, {address} ({email}).

## What we keep
- **Without an account:** an anonymous number for this browser, your progress (which stories, words and phrases, your answers and reviews), the level you chose, your device's language, when you visited, and through which link or campaign you first arrived.
- **With an account:** also your e-mail address, and whether you want tips by e-mail (only if you tick it yourself).
- **If you pay:** what you bought, for which period, and that you agreed to Plus starting at once. Your payment details (such as your card number) go straight to Stripe; we never see them.
- **If you join a waitlist:** your e-mail address and for which product.
- **If you came through a teacher or school (a partner):** which partner you belong to. If you came through their link, the partner only sees you as a number. If the partner added your e-mail address themselves, they see whether you started and when you last practised. A partner never sees what you do or what you pay.
- **If you are a partner yourself:** your name, your link, your students as above, what you earn and your payout details (IBAN or PayPal).

## What for
To run the app and keep your progress (performing our agreement with you), to handle payments and invoices (agreement and legal duty: invoices are kept for 7 years), to see which campaigns and pages work and to improve the app (legitimate interest; only in groups, not to follow you), and to send you tips if you chose to (consent, which you can withdraw at any time in your account).

## Who helps us
- **Supabase** (database and login, servers in Frankfurt, EU)
- **Vercel** (the website)
- **Stripe** (payments; Stripe is also itself responsible for payment data)
- **Resend** (sending the login codes)

We have agreements with each of them on protecting your data. Where data leaves the EU, this happens with the safeguards the GDPR requires.

A teacher's page can show video lessons from **YouTube** (Google). Nothing goes to YouTube until you press play; then YouTube's terms apply.

## Cookies and storage
We only use what is needed: your login session and a few settings (such as the voice and the direction of the phrases) in your browser. No advertising or tracking cookies.

## How long
We keep your progress and account as long as you use Qissio. An anonymous account unused for 12 months may be deleted. If you delete your account, we erase your data, except what the law requires us to keep (such as invoices).

## Your rights
You may see, correct or delete your data, object, withdraw your consent and get a copy of your data. E-mail {email}; we reply within a month. If you disagree with us, you can complain to the Dutch Data Protection Authority (Autoriteit Persoonsgegevens) or the authority in your own country.

## Children
Qissio is meant for people aged 16 and over. If you are younger, ask your parent or guardian for permission.`,
  partners: `## What this is
These terms apply to the Qissio partner program, run by {name} ({address}, Chamber of Commerce {kvk}). You are a partner once you have signed up at qissio.com/partners. Becoming a partner is free.

## Your link and your students
- You get your own link (qissio.com/v/p-…) and a QR code.
- A student is yours when they first open Qissio through your link, or when they save their progress with an e-mail address you added. A student belongs to one partner: the first. Your own account never counts.
- Only add e-mail addresses of people you really teach or coach, and who know you recommend Qissio. Do not send spam and do not pretend to be Qissio.

## Your video lessons
- You can put video lessons from YouTube on your own page. They stay yours and you can remove them at any time.
- Only add videos you made yourself or may use. We look at your page before it becomes visible, and may remove a video that is wrong or does not fit.

## What you earn
- **30% of every payment** your students make, counted on the amount without VAT, for as long as they pay: every month for a monthly plan, every year for a yearly plan.
- Only payments from the moment the student became yours. Refunded amounts do not count.

## Payout
- Once a month, for payments at least 30 days old, to the bank account or PayPal address in your overview.
- Before the first payout we review your sign-up. In case of abuse, such as signing up yourself or made-up accounts as students, we withhold the payout.
- You take care of taxes on what you earn yourself. If you have a business, send us an invoice.

## What you see
You see how many students started through you. Of students you added by e-mail, you see whether they started and when they last practised. You never see who pays what. Use what you see only to guide your students.

## Changes and stopping
- You can stop at any time: e-mail {email}. What you earned until then, we still pay out.
- If we change the program or the percentage, we tell you at least 30 days in advance. What you already earned stays.
- In case of abuse we can end the partnership at once.

## Law
Dutch law applies to these terms. Questions or complaints: {email}.`
};

const ar: Texts = {
  titles: { terms: "الشروط والأحكام", privacy: "سياسة الخصوصية", partners: "شروط الشراكة" },
  updated: "آخر تحديث: {updated}",
  terms: `## من نحن
Qissio تطبيق لتعلّم اللغات بالقصص القصيرة. تقدّمه {name}، {address}، المسجّلة في الغرفة التجارية الهولندية (KvK) برقم {kvk}، الرقم الضريبي {vat}. يمكنك مراسلتنا على {email}.

## المجاني وPlus
جزء من Qissio مجاني: عدد من القصص والجمل في كل مستوى، مع حدّ يومي. مع Qissio Plus تحصل على كل القصص والجمل والمراجعات للغة واحدة، بلا حدّ يومي. قد نغيّر ما هو مجاني بالضبط؛ أما ما دفعت ثمنه في Plus فيبقى متاحًا لك طوال الفترة المدفوعة.

## الحساب
للدفع تُنشئ حسابًا ببريدك الإلكتروني، وتسجّل الدخول برمز نرسله إليك. احتفظ بالوصول إلى بريدك لنفسك. الحساب الواحد لشخص واحد.

## الأسعار والدفع
الأسعار معروضة في التطبيق وتشمل ضريبة القيمة المضافة. تدفع عبر Stripe بطرق الدفع المعروضة هناك. يُدفع الاشتراك (شهريًا أو سنويًا) تلقائيًا في بداية كل فترة حتى تلغيه. نُبلغك بأي تغيير في السعر قبل 30 يومًا على الأقل، ويمكنك الإلغاء قبل أن يبدأ السعر الجديد.

## الإلغاء
يمكنك إلغاء اشتراكك في أي وقت من حسابك في التطبيق («إدارة الاشتراك والفواتير»). يبقى Plus معك حتى نهاية الفترة التي دفعتها، وبعدها لا يُخصم شيء. لا تُستردّ فترة بدأت، إلا إذا فرض القانون ذلك.

## حق الانسحاب
في المحتوى الرقمي لديك عادةً 14 يومًا للانسحاب. يبدأ Plus فور الدفع. لذلك نسألك صراحةً قبل الدفع إن كنت تريد أن يبدأ Plus فورًا، وإن كنت تعلم أنك بذلك تتنازل عن حق الانسحاب. لا يمكنك الدفع إلا بعد تأكيد ذلك.

## ما نطلبه منك
استخدم Qissio لنفسك وللتعلّم. لا تنسخ القصص والصور والتسجيلات ولا تنشرها خارج التطبيق، ولا تحاول تجاوز التطبيق أو حمايته. إن فعلت، يحقّ لنا حظر حسابك.

## التوفّر والمسؤولية
نبذل جهدنا ليعمل Qissio جيدًا دائمًا، لكن لا يمكننا أن نعد بألّا يتوقف لحظة أو ألّا يحتوي على خطأ. مسؤوليتنا محدودة بما دفعته لنا في الأشهر الاثني عشر السابقة، إلا في حالة العمد أو الإهمال الجسيم.

## التغييرات
عند تغيير هذه الشروط تُنشر النسخة الجديدة هنا بتاريخ جديد. إذا كان التغيير في غير صالحك نُبلغك مسبقًا، ويمكنك الإلغاء.

## الشكاوى والقانون
إن كانت لديك شكوى، راسلنا على {email}، ونردّ خلال 14 يومًا. يسري القانون الهولندي على هذه الشروط. إن كنت تقيم في بلد آخر من الاتحاد الأوروبي، تبقى لك الحماية التي يمنحها قانون بلدك.`,
  privacy: `## باختصار
نجمع أقل ما يمكن: ما يلزم لتتعلّم، وإن دفعت، لإدارة اشتراكك. لا نبيع شيئًا ولا نستخدم ملفات تعريف ارتباط إعلانية. الجهة المسؤولة: {name}، {address} ({email}).

## ما نحتفظ به
- **بدون حساب:** رقم مجهول لهذا المتصفح، وتقدّمك (القصص والكلمات والجمل، وإجاباتك ومراجعاتك)، والمستوى الذي اخترته، ولغة جهازك، ومتى زرتنا، وعبر أي رابط أو حملة وصلت أول مرة.
- **مع حساب:** إضافةً إلى ذلك بريدك الإلكتروني، وهل تريد نصائح بالبريد (فقط إن اخترت ذلك بنفسك).
- **إن دفعت:** ما اشتريته ولأي فترة، وأنك وافقت على بدء Plus فورًا. بيانات الدفع (مثل رقم بطاقتك) تذهب مباشرة إلى Stripe ولا نراها.
- **إن سجّلت في قائمة انتظار:** بريدك الإلكتروني والمنتج.
- **إن جئت عن طريق معلم أو مدرسة (شريك):** الشريك الذي تنتمي إليه. إن جئت عن طريق رابطه، فلا يراك الشريك إلا كعدد. وإن أضاف الشريك بريدك بنفسه، فيرى هل بدأت ومتى تدربت آخر مرة. لا يرى الشريك أبدًا ما تفعله أو ما تدفعه.
- **إن كنت أنت شريكًا:** اسمك ورابطك وطلابك كما سبق، وما تربحه، وبيانات الدفع لك (IBAN أو PayPal).

## لأي غرض
لتشغيل التطبيق وحفظ تقدّمك (تنفيذ اتفاقنا معك)، ولإدارة المدفوعات والفواتير (الاتفاق والالتزام القانوني: نحتفظ بالفواتير 7 سنوات)، ولمعرفة أي الحملات والصفحات تنجح وتحسين التطبيق (مصلحة مشروعة؛ على مستوى المجموعات فقط، لا لتتبّعك)، ولإرسال النصائح إن اخترت ذلك (موافقة يمكنك سحبها في أي وقت من حسابك).

## من يساعدنا
- **Supabase** (قاعدة البيانات وتسجيل الدخول، خوادم في فرانكفورت، الاتحاد الأوروبي)
- **Vercel** (الموقع)
- **Stripe** (المدفوعات؛ وهي مسؤولة أيضًا عن بيانات الدفع)
- **Resend** (إرسال رموز الدخول)

لدينا اتفاقات مع كل منهم لحماية بياناتك. وإن خرجت بيانات من الاتحاد الأوروبي، فبالضمانات التي تطلبها اللائحة العامة لحماية البيانات.

قد تحتوي صفحة المعلم على دروس فيديو من **YouTube** (Google). لا يُرسل أي شيء إلى YouTube إلا عندما تضغط على زر التشغيل، وعندها تنطبق شروط YouTube.

## ملفات تعريف الارتباط والتخزين
نستخدم فقط ما يلزم: جلسة تسجيل الدخول وبعض الإعدادات (مثل الصوت واتجاه الجمل) في متصفحك. لا ملفات إعلانية ولا ملفات تتبّع.

## المدة
نحتفظ بتقدّمك وحسابك ما دمت تستخدم Qissio. يجوز لنا حذف الحساب المجهول الذي لم يُستخدم 12 شهرًا. إن حذفت حسابك نمحو بياناتك، إلا ما يُلزمنا القانون بالاحتفاظ به (مثل الفواتير).

## حقوقك
يحق لك الاطلاع على بياناتك وتصحيحها وحذفها، والاعتراض، وسحب موافقتك، والحصول على نسخة منها. راسلنا على {email}، ونردّ خلال شهر. إن لم توافقنا، يمكنك تقديم شكوى إلى هيئة حماية البيانات الهولندية (Autoriteit Persoonsgegevens) أو الجهة المختصة في بلدك.

## الأطفال
Qissio موجّه لمن هم في السادسة عشرة فما فوق. إن كنت أصغر، فاطلب إذن والدك أو وليّ أمرك.`,
  partners: `## ما هذا
تنطبق هذه الشروط على برنامج الشركاء في Qissio، الذي تديره {name} ({address}، رقم السجل التجاري {kvk}). تصبح شريكًا بمجرد تسجيلك على qissio.com/partners. الشراكة مجانية.

## رابطك وطلابك
- تحصل على رابط خاص بك (qissio.com/v/p-…) ورمز QR.
- يُحسب الطالب لك إذا فتح Qissio لأول مرة عن طريق رابطك، أو إذا حفظ تقدّمه ببريد إلكتروني أضفته أنت. الطالب يُحسب لشريك واحد فقط: الأول. حسابك الشخصي لا يُحسب أبدًا.
- لا تضف إلا عناوين بريد أشخاص تدرّسهم أو ترافقهم فعلًا ويعرفون أنك تنصح بـ Qissio. لا ترسل رسائل مزعجة ولا تنتحل صفة Qissio.

## دروس الفيديو الخاصة بك
- يمكنك وضع دروس فيديو من YouTube في صفحتك الخاصة. تبقى ملكًا لك ويمكنك حذفها في أي وقت.
- لا تضع إلا فيديوهات صنعتها بنفسك أو يحق لك استخدامها. نراجع صفحتك قبل أن تصبح مرئية، ويجوز لنا حذف فيديو غير صحيح أو غير مناسب.

## ما تربحه
- **30% من كل دفعة** يدفعها طلابك، محسوبة على المبلغ بدون ضريبة، طالما يدفعون: كل شهر في الاشتراك الشهري، وكل سنة في الاشتراك السنوي.
- فقط الدفعات من اللحظة التي أصبح فيها الطالب لك. المبالغ المستردة لا تُحسب.

## الدفع لك
- مرة في الشهر، عن الدفعات التي مضى عليها 30 يومًا على الأقل، إلى الحساب البنكي أو عنوان PayPal في لوحتك.
- قبل الدفعة الأولى نراجع تسجيلك. في حالة سوء الاستخدام، مثل تسجيل نفسك أو حسابات وهمية كطلاب، نوقف الدفع.
- أنت مسؤول عن الضرائب على ما تربحه. إن كان لديك عمل تجاري، أرسل لنا فاتورة.

## ما تراه
ترى عدد الطلاب الذين بدأوا عن طريقك. ومن الطلاب الذين أضفتهم ببريدهم، ترى هل بدأوا ومتى تدربوا آخر مرة. لا ترى أبدًا من دفع ماذا. استخدم ما تراه فقط لمرافقة طلابك.

## التغيير والتوقف
- يمكنك التوقف في أي وقت: راسلنا على {email}. ما ربحته حتى ذلك الحين ندفعه لك.
- إذا غيّرنا البرنامج أو النسبة، نخبرك قبل 30 يومًا على الأقل. ما ربحته يبقى لك.
- في حالة سوء الاستخدام يمكننا إنهاء الشراكة فورًا.

## القانون
يسري القانون الهولندي على هذه الشروط. للأسئلة أو الشكاوى: {email}.`
};

export const LEGAL: Record<string, Texts> = { nl, en, ar };
