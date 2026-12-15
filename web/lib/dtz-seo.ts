/**
 * The public DTZ pages (app/[edition]/dtz, docs/seo-zoekwoorden.md): addresses and the texts around the exam content.
 * The content itself (photos, model answers, dialogues, letters, translations) comes from lib/exams.json, so these
 * pages grow with every new topic. Addresses and headings carry the German words people search for ("dtz
 * bildbeschreibung", "dtz brief schreiben"); the explanations are in the edition's base language.
 */

/** A part's address under /<edition>/dtz/, and the German search words its title starts with. */
export const PART_SLUGS: Record<string, { slug: string; de: string }> = {
  "sprechen-1": { slug: "sprechen-teil-1-sich-vorstellen", de: "DTZ Sprechen Teil 1: sich vorstellen" },
  "sprechen-2": { slug: "sprechen-teil-2-bildbeschreibung", de: "DTZ Sprechen Teil 2: Bildbeschreibung" },
  "sprechen-3": { slug: "sprechen-teil-3-gemeinsam-etwas-planen", de: "DTZ Sprechen Teil 3: Gemeinsam etwas planen" },
  schreiben: { slug: "brief-schreiben", de: "DTZ Brief schreiben" },
  lesen: { slug: "lesen", de: "DTZ Lesen" },
  hoeren: { slug: "hoeren", de: "DTZ Hören" },
};

/** A photo, planning task or letter: its address and its German name (what a learner would type). */
export const ITEM_SLUGS: Record<string, Record<string, { slug: string; de: string }>> = {
  "sprechen-2": {
    market: { slug: "einkaufen-wochenmarkt", de: "Einkaufen auf dem Wochenmarkt" },
    doctor: { slug: "beim-arzt", de: "Beim Arzt" },
    school: { slug: "schule", de: "In der Schule" },
    work: { slug: "pause-bei-der-arbeit", de: "Pause bei der Arbeit" },
    moving: { slug: "umzug", de: "Umzug in eine neue Wohnung" },
    office: { slug: "auf-dem-amt", de: "Auf dem Amt" },
    bus: { slug: "im-bus", de: "Im Bus" },
    park: { slug: "im-park", de: "Im Park" },
  },
  "sprechen-3": {
    party: { slug: "abschiedsfeier", de: "Eine Abschiedsfeier planen" },
    move: { slug: "beim-umzug-helfen", de: "Beim Umzug helfen" },
    trip: { slug: "kursausflug", de: "Einen Ausflug mit dem Kurs planen" },
    visit: { slug: "krankenbesuch", de: "Eine Kollegin im Krankenhaus besuchen" },
    study: { slug: "lerngruppe", de: "Eine Lerngruppe für die Prüfung" },
    yard: { slug: "nachbarschaftsfest", de: "Ein Fest mit den Nachbarn" },
  },
  schreiben: {
    birthday: { slug: "absage-geburtstag", de: "Absage zur Geburtstagsfeier" },
    heating: { slug: "heizung-kaputt-vermieter", de: "Heizung kaputt: E-Mail an den Vermieter" },
    school: { slug: "kind-krank-schule", de: "Kind krank: E-Mail an die Lehrerin" },
    sick: { slug: "krankmeldung", de: "Krankmeldung" },
    noise: { slug: "beschwerde-laerm", de: "Beschwerde über Lärm" },
    help: { slug: "freund-um-hilfe-bitten", de: "Einen Freund um Hilfe bitten" },
    dentist: { slug: "termin-absagen", de: "Einen Termin absagen" },
    dinner: { slug: "einladung-annehmen", de: "Eine Einladung annehmen" },
  },
};

/** The complete practice exam: no year in the address, so it stays the same page when the exam is made for a new year. */
export const MOCK_SLUG = "modelltest-b1";
/** Its PDF, made from the page itself: pipeline/exampdf.py, again after every change of the first practice exam. */
export const mockPdf = (base: string) => `/exams/dtz-modelltest-b1-${base}.pdf`;
export const mockTitle = (version: string) => `DTZ Modelltest B1 ${version} mit Lösungen`;

export const partBySlug = (slug: string) => Object.entries(PART_SLUGS).find(([, p]) => p.slug === slug)?.[0];
export const itemBySlug = (part: string, slug: string) =>
  Object.entries(ITEM_SLUGS[part] ?? {}).find(([, i]) => i.slug === slug)?.[0];

export interface DtzSeoTexts {
  hub: { title: string; description: string; h1: string; lead: string; parts: string; faqTitle: string; faq: { q: string; a: string }[] };
  /** Per part: the search-result line after the German words, and the description. */
  parts: Record<string, { title: string; description: string }>;
  /** The complete practice exam with solutions (/dtz/modelltest-b1); {version} is the year, {de} the German title. */
  mock: {
    title: string; description: string; sub: string; lead: string; start: string; startSub: string;
    setup: string; minutes: string; tasks: string; twoLetters: string; speakingTime: string;
    ruleTitle: string; rule: string; scale: string;
    solutions: string; transcript: string; modelAnswer: string; card: string; pdf: string;
  };
  item: { photo: string; plan: string; letter: string; description: string };
  practise: string;
  /** The button for reading, listening and the overview, where "out loud" does not fit. */
  start: string;
  practiseSub: string;
  packLine: string; // the overview: what is free, and what the whole training costs ({price})
  packSub: string; // under the button of a task that is in the pack ({price})
  plan: string;
  planSub: string;
  overview: string;
  otherParts: string;
  more: Record<"photo" | "plan" | "letter", string>;
  steps: string;
  phrases: string;
  model: string;
  questions: string;
  sheet: string;
  partner: string;
  you: string;
  letter: string;
  keywords: string;
  sample: string;
  followups: string;
  sections: string;
  notOfficial: string;
}

const ar: DtzSeoTexts = {
  hub: {
    title: "DTZ B1 online üben – امتحان DTZ B1: تدريب مجاني مع نماذج إجابات",
    description:
      "تدرّب مجانًا على امتحان DTZ B1 بالعربية: المحادثة (تقديم النفس، وصف صورة، التخطيط مع شريك)، كتابة رسالة، القراءة والاستماع. نماذج إجابات مع الترجمة، وتتكلم بصوتك.",
    h1: "امتحان DTZ B1: تدرّب على كل الأجزاء مجانًا",
    lead:
      "Deutsch-Test für Zuwanderer هو امتحان دورة الاندماج. هنا تجد كل جزء من الامتحان مع نماذج إجابات بالألمانية وترجمتها إلى العربية، والجمل الجاهزة (Redemittel) التي تحتاجها. ثم تتدرّب في التطبيق بصوتك، مجانًا ومن دون حساب.",
    parts: "أجزاء الامتحان",
    faqTitle: "أسئلة شائعة عن امتحان DTZ",
    faq: [
      {
        q: "ما هو امتحان DTZ؟",
        a: "Deutsch-Test für Zuwanderer هو امتحان اللغة الألمانية في نهاية دورة الاندماج، بمستوى A2 إلى B1. فيه أربعة أجزاء: المحادثة والكتابة والقراءة والاستماع.",
      },
      {
        q: "ما أهم جزء في الامتحان؟",
        a: "المحادثة، لأن شهادة B1 تحتاج إلى B1 في الشفهي. لذلك تجد هنا الأجزاء الثلاثة للمحادثة مع نماذج إجابات كاملة.",
      },
      {
        q: "كم يستغرق كل جزء؟",
        a: "الكتابة حوالي 30 دقيقة، والقراءة 45 دقيقة، والاستماع حوالي 25 دقيقة. في المحادثة تقدّم نفسك لمدة دقيقة تقريبًا، وتتكلم عن صورة دقيقة إلى دقيقتين، وتخطّط مع شريك حوالي ست دقائق.",
      },
      {
        q: "هل التدريب مجاني؟",
        a: "نعم. تتدرّب على كل أجزاء الامتحان مجانًا ومن دون إنشاء حساب.",
      },
      {
        q: "هل هذه أسئلة الامتحان الرسمية؟",
        a: "لا. هذه مهام كتبناها بنفس شكل الامتحان، وليست نصوص الامتحان الرسمية. لكنها تدرّبك على نفس المهارات.",
      },
      { q: "متى تحصل على B1؟ القاعدة منذ 1 نوفمبر 2026", a: "تحتاج إلى B1 في المحادثة، وB1 في جزء واحد على الأقل من الجزأين الآخرين: الاستماع والقراءة معًا، أو الكتابة. الجديد منذ 1 نوفمبر 2026: الجزء الثاني يجب أن يكون A2 على الأقل." },
    ],
  },
  parts: {
    "sprechen-1": { title: "تقديم النفس في امتحان B1", description: "كيف تقدّم نفسك في امتحان DTZ: الكلمات على الورقة، نموذج نص بمستوى B1 مع الترجمة، وأسئلة الممتحن بعد التقديم." },
    "sprechen-2": { title: "وصف صورة امتحان B1: مواضيع ونماذج", description: "وصف الصورة في امتحان DTZ: الخطة التي تناسب كل صورة، الجمل الجاهزة (Redemittel) بالعربية، وثمانية مواضيع مع نموذج إجابة وأسئلة الممتحن." },
    "sprechen-3": { title: "التخطيط مع شريك: مواضيع ونماذج حوار", description: "الجزء 3 من الشفهي في امتحان DTZ: كيف تقترح وتوافق وترفض بسبب، مع ستة مواضيع ونموذج حوار كامل مع الترجمة." },
    schreiben: { title: "كتابة رسالة: نماذج رسائل B1", description: "كتابة الرسالة في امتحان DTZ: الرسمية والشخصية، الجمل الجاهزة، وثماني رسائل نموذجية مع الترجمة إلى العربية." },
    lesen: { title: "القراءة في امتحان B1", description: "القراءة في امتحان DTZ: خمسة أنواع من النصوص و25 سؤالًا في 45 دقيقة. ما الذي ينتظرك وكيف تتدرّب." },
    hoeren: { title: "الاستماع في امتحان B1", description: "الاستماع في امتحان DTZ: إعلانات وراديو ومحادثات، 20 سؤالًا في 25 دقيقة تقريبًا. ما الذي ينتظرك وكيف تتدرّب." },
  },
  mock: {
    title: "{de} – امتحان تجريبي مجاني بالعربية",
    description: "امتحان DTZ B1 تجريبي كامل لعام {version} مع الحلول والشرح بالعربية: الاستماع والقراءة والكتابة والمحادثة. مجاني، ويمكنك حفظه كملف PDF.",
    sub: "امتحان تجريبي كامل مع الحلول والشرح بالعربية",
    lead: "هذا امتحان كامل بنفس شكل Deutsch-Test für Zuwanderer: نفس الأجزاء ونفس عدد الأسئلة ونفس الوقت. اقرأه هنا، أو احفظه كملف PDF، أو قدّمه في التطبيق مع الوقت والنتيجة.",
    start: "قدّم الامتحان الآن",
    startSub: "مجاني ومن دون حساب، مع الوقت والنتيجة",
    setup: "كيف يبدو الامتحان؟",
    minutes: "{n} دقيقة",
    tasks: "{n} سؤالًا",
    twoLetters: "تختار رسالة واحدة من اثنتين",
    speakingTime: "حوالي 16 دقيقة، ثلاث مهام",
    ruleTitle: "متى تحصل على B1؟ القاعدة منذ 1 نوفمبر 2026",
    rule: "تحتاج إلى B1 في المحادثة، وB1 في جزء واحد على الأقل من الجزأين الآخرين: الاستماع والقراءة معًا، أو الكتابة. الجديد منذ 1 نوفمبر 2026: الجزء الثاني يجب أن يكون A2 على الأقل.",
    scale: "الاستماع والقراءة معًا 45 سؤالًا: من {b1} إجابة صحيحة تحصل على B1، ومن {a2} على A2.",
    pdf: "نزّل الامتحان مع الحلول (PDF)",
    solutions: "اعرض الحلول",
    transcript: "النص المسموع",
    modelAnswer: "نموذج إجابة",
    card: "امتحان كامل مع الحلول، مجاني، أيضًا كملف PDF",
  },
  item: {
    photo: "DTZ Bildbeschreibung: {de} – نموذج إجابة بالعربية",
    plan: "DTZ Gemeinsam etwas planen: {de} – نموذج حوار",
    letter: "DTZ Brief: {de} – رسالة نموذجية B1",
    description: "{local}: نموذج كامل بالألمانية مع الترجمة إلى العربية، للتدرّب على امتحان DTZ B1. تدرّب عليه بصوتك مجانًا.",
  },
  practise: "تدرّب على هذا بصوتك",
  start: "ابدأ التدريب",
  practiseSub: "ابدأ مجانًا ومن دون حساب",
  packLine: "أول مهمة من كل جزء مجانية. كل التمارين: {price} مرة واحدة، بدون اشتراك.",
  packSub: "ضمن باقة DTZ: {price} مرة واحدة",
  plan: "خطة دراسة حسب موعد امتحانك",
  planSub: "قل لنا متى امتحانك، فنقول لك ماذا تتدرّب كل أسبوع",
  overview: "امتحان DTZ: كل الأجزاء",
  otherParts: "أجزاء أخرى من الامتحان",
  more: { photo: "صور أخرى للتدريب", plan: "مواضيع أخرى للتخطيط", letter: "رسائل نموذجية أخرى" },
  steps: "الخطة التي تناسب كل صورة",
  phrases: "جمل جاهزة (Redemittel)",
  model: "نموذج إجابة",
  questions: "أسئلة الممتحن",
  sheet: "ورقة المهمة",
  partner: "الشريك",
  you: "أنت",
  letter: "رسالة نموذجية",
  keywords: "الكلمات على ورقة الامتحان",
  sample: "مثال: هكذا يقدّم أحمد نفسه",
  followups: "أسئلة الممتحن بعد التقديم",
  sections: "أجزاء هذا القسم",
  notOfficial: "مهام بنفس شكل الامتحان، كتبناها بأنفسنا. ليست نصوص الامتحان الرسمية.",
};

const en: DtzSeoTexts = {
  hub: {
    title: "DTZ B1 online üben – free DTZ exam practice with model answers",
    description:
      "Practise the DTZ B1 exam for free: speaking (introduce yourself, describe a photo, plan together), writing a letter, reading and listening. Model answers with translations, and you practise out loud.",
    h1: "The DTZ B1 exam: practise every part for free",
    lead:
      "The Deutsch-Test für Zuwanderer is the exam at the end of the integration course. Here you find every part of the exam with model answers in German and their translation, plus the ready-made sentences (Redemittel) you need. Then you practise in the app with your own voice, free and without an account.",
    parts: "The parts of the exam",
    faqTitle: "Questions about the DTZ",
    faq: [
      { q: "What is the DTZ?", a: "The Deutsch-Test für Zuwanderer is the German exam at the end of the integration course, at level A2 to B1. It has four parts: speaking, writing, reading and listening." },
      { q: "Which part matters most?", a: "Speaking: a B1 certificate needs B1 in speaking. That is why all three speaking parts are here with complete model answers." },
      { q: "How long is each part?", a: "Writing takes about 30 minutes, reading 45 minutes and listening about 25 minutes. In speaking you introduce yourself for about a minute, talk about a photo for one to two minutes and plan something with a partner for about six minutes." },
      { q: "Is the practice free?", a: "Yes. You practise every part of the exam for free, without making an account." },
      { q: "Are these the official exam questions?", a: "No. These are our own tasks in the format of the exam, not official exam texts. They train the same skills." },
      { q: "When do you pass B1? The rule since 1 November 2026", a: "You need B1 in speaking, and B1 in at least one of the other two: listening and reading together, or writing. New since 1 November 2026: the remaining one must be at least A2." },
    ],
  },
  parts: {
    "sprechen-1": { title: "introduce yourself at B1", description: "How to introduce yourself in the DTZ: the keywords on the sheet, a B1 model text with translation, and the examiner's follow-up questions." },
    "sprechen-2": { title: "topics, examples and Redemittel", description: "Describing a photo in the DTZ: the frame that fits every photo, ready-made sentences (Redemittel) and eight topics with a model answer and the examiner's questions." },
    "sprechen-3": { title: "topics and model dialogues", description: "DTZ speaking part 3: how to propose, agree and say no with a reason, with six topics and a complete model dialogue with translation." },
    schreiben: { title: "model letters for B1", description: "Writing the letter in the DTZ: formal and personal, ready-made sentences and eight model letters with translation." },
    lesen: { title: "the reading part at B1", description: "Reading in the DTZ: five kinds of text and 25 questions in 45 minutes. What to expect and how to practise." },
    hoeren: { title: "the listening part at B1", description: "Listening in the DTZ: announcements, radio and conversations, 20 questions in about 25 minutes. What to expect and how to practise." },
  },
  mock: {
    title: "{de} – free practice exam",
    description: "A complete DTZ B1 practice exam for {version} with solutions and explanations in English: listening, reading, writing and speaking. Free, and you can save it as a PDF.",
    sub: "A complete practice exam with solutions, explained in English",
    lead: "This is a complete exam in the format of the Deutsch-Test für Zuwanderer: the same parts, the same number of questions and the same time. Read it here, save it as a PDF, or take it in the app with the clock and a result.",
    start: "Take the exam now",
    startSub: "Free and without an account, with the clock and a result",
    setup: "What the exam looks like",
    minutes: "{n} minutes",
    tasks: "{n} questions",
    twoLetters: "you choose one of two letters",
    speakingTime: "about 16 minutes, three tasks",
    ruleTitle: "When do you pass B1? The rule since 1 November 2026",
    rule: "You need B1 in speaking, and B1 in at least one of the other two: listening and reading together, or writing. New since 1 November 2026: the remaining one must be at least A2.",
    scale: "Listening and reading have 45 questions together: from {b1} right answers you have B1, from {a2} A2.",
    pdf: "Download the exam with solutions (PDF)",
    solutions: "Show the solutions",
    transcript: "What you hear",
    modelAnswer: "Model answer",
    card: "A complete exam with solutions, free, also as a PDF",
  },
  item: {
    photo: "DTZ Bildbeschreibung: {de} – model answer",
    plan: "DTZ Gemeinsam etwas planen: {de} – model dialogue",
    letter: "DTZ Brief: {de} – B1 model letter",
    description: "{local}: a complete model in German with translation, to practise for the DTZ B1 exam. Practise it out loud for free.",
  },
  practise: "Practise this out loud",
  start: "Start practising",
  practiseSub: "Start free, no account needed",
  packLine: "The first task of every part is free. Every exercise: {price} once, no subscription.",
  packSub: "In the DTZ pack: {price} once",
  plan: "A study plan for your exam date",
  planSub: "Tell us when your exam is, and we tell you what to practise each week",
  overview: "DTZ exam: every part",
  otherParts: "Other parts of the exam",
  more: { photo: "More photos to practise", plan: "More planning tasks", letter: "More model letters" },
  steps: "The frame that fits every photo",
  phrases: "Ready-made sentences (Redemittel)",
  model: "Model answer",
  questions: "The examiner's questions",
  sheet: "The task sheet",
  partner: "Partner",
  you: "You",
  letter: "Model letter",
  keywords: "The keywords on the exam sheet",
  sample: "Example: how Ahmad introduces himself",
  followups: "The examiner's questions afterwards",
  sections: "The parts of this section",
  notOfficial: "Our own tasks in the format of the exam, not official exam texts.",
};

const nl: DtzSeoTexts = {
  hub: {
    title: "DTZ B1 online üben – gratis oefenen voor het DTZ-examen met voorbeeldantwoorden",
    description:
      "Oefen gratis voor het DTZ B1-examen: spreken (jezelf voorstellen, een foto beschrijven, samen plannen), een brief schrijven, lezen en luisteren. Voorbeeldantwoorden met vertaling, en je oefent hardop.",
    h1: "Het DTZ B1-examen: oefen elk onderdeel gratis",
    lead:
      "De Deutsch-Test für Zuwanderer is het examen aan het eind van de integratiecursus. Hier vind je elk onderdeel van het examen met voorbeeldantwoorden in het Duits en hun vertaling, en de vaste zinnen (Redemittel) die je nodig hebt. Daarna oefen je in de app met je eigen stem, gratis en zonder account.",
    parts: "De onderdelen van het examen",
    faqTitle: "Vragen over de DTZ",
    faq: [
      { q: "Wat is de DTZ?", a: "De Deutsch-Test für Zuwanderer is het Duitse examen aan het eind van de integratiecursus, op niveau A2 tot B1. Het heeft vier onderdelen: spreken, schrijven, lezen en luisteren." },
      { q: "Welk onderdeel telt het zwaarst?", a: "Spreken: voor een B1-certificaat heb je B1 nodig bij spreken. Daarom staan alle drie de spreekonderdelen hier met complete voorbeeldantwoorden." },
      { q: "Hoe lang duurt elk onderdeel?", a: "Schrijven duurt ongeveer 30 minuten, lezen 45 minuten en luisteren ongeveer 25 minuten. Bij spreken stel je jezelf ongeveer een minuut voor, praat je één tot twee minuten over een foto en plan je ongeveer zes minuten iets met een partner." },
      { q: "Is oefenen gratis?", a: "Ja. Je oefent elk onderdeel van het examen gratis, zonder account." },
      { q: "Zijn dit de officiële examenvragen?", a: "Nee. Dit zijn eigen opdrachten in de vorm van het examen, geen officiële examenteksten. Ze trainen dezelfde vaardigheden." },
      { q: "Wanneer haal je B1? De regel sinds 1 november 2026", a: "Je hebt B1 nodig bij spreken, en B1 bij minstens één van de andere twee: luisteren en lezen samen, of schrijven. Nieuw sinds 1 november 2026: het overgebleven deel moet minstens A2 zijn." },
    ],
  },
  parts: {
    "sprechen-1": { title: "jezelf voorstellen op B1", description: "Zo stel je jezelf voor in de DTZ: de trefwoorden op het blad, een voorbeeldtekst op B1 met vertaling, en de vragen van de examinator." },
    "sprechen-2": { title: "onderwerpen, voorbeelden en Redemittel", description: "Een foto beschrijven in de DTZ: het schema dat bij elke foto past, vaste zinnen (Redemittel) en acht onderwerpen met voorbeeldantwoord en de vragen van de examinator." },
    "sprechen-3": { title: "onderwerpen en voorbeeldgesprekken", description: "DTZ spreken deel 3: voorstellen doen, instemmen en nee zeggen met een reden, met zes onderwerpen en een compleet voorbeeldgesprek met vertaling." },
    schreiben: { title: "voorbeeldbrieven voor B1", description: "De brief in de DTZ: formeel en persoonlijk, vaste zinnen en acht voorbeeldbrieven met vertaling." },
    lesen: { title: "het leesonderdeel op B1", description: "Lezen in de DTZ: vijf soorten tekst en 25 vragen in 45 minuten. Wat je kunt verwachten en hoe je oefent." },
    hoeren: { title: "het luisteronderdeel op B1", description: "Luisteren in de DTZ: omroepberichten, radio en gesprekken, 20 vragen in ongeveer 25 minuten. Wat je kunt verwachten en hoe je oefent." },
  },
  mock: {
    title: "{de} – gratis oefenexamen",
    description: "Een compleet DTZ B1-oefenexamen voor {version} met oplossingen en uitleg in het Nederlands: luisteren, lezen, schrijven en spreken. Gratis, en je kunt het als pdf bewaren.",
    sub: "Een compleet oefenexamen met oplossingen en uitleg in het Nederlands",
    lead: "Dit is een compleet examen in de vorm van de Deutsch-Test für Zuwanderer: dezelfde onderdelen, evenveel vragen en dezelfde tijd. Lees het hier, bewaar het als pdf, of doe het in de app met de klok en een uitslag.",
    start: "Doe het examen nu",
    startSub: "Gratis en zonder account, met de klok en een uitslag",
    setup: "Zo ziet het examen eruit",
    minutes: "{n} minuten",
    tasks: "{n} vragen",
    twoLetters: "je kiest één van twee brieven",
    speakingTime: "ongeveer 16 minuten, drie opdrachten",
    ruleTitle: "Wanneer haal je B1? De regel sinds 1 november 2026",
    rule: "Je hebt B1 nodig bij spreken, en B1 bij minstens één van de andere twee: luisteren en lezen samen, of schrijven. Nieuw sinds 1 november 2026: het overgebleven deel moet minstens A2 zijn.",
    scale: "Luisteren en lezen hebben samen 45 vragen: vanaf {b1} goede antwoorden heb je B1, vanaf {a2} A2.",
    pdf: "Download het examen met oplossingen (pdf)",
    solutions: "Toon de oplossingen",
    transcript: "Wat je hoort",
    modelAnswer: "Voorbeeldantwoord",
    card: "Een compleet examen met oplossingen, gratis, ook als pdf",
  },
  item: {
    photo: "DTZ Bildbeschreibung: {de} – voorbeeldantwoord",
    plan: "DTZ Gemeinsam etwas planen: {de} – voorbeeldgesprek",
    letter: "DTZ Brief: {de} – voorbeeldbrief B1",
    description: "{local}: een compleet voorbeeld in het Duits met vertaling, om te oefenen voor het DTZ B1-examen. Oefen het gratis hardop.",
  },
  practise: "Oefen dit hardop",
  start: "Begin met oefenen",
  practiseSub: "Gratis beginnen, zonder account",
  packLine: "De eerste opdracht van elk onderdeel is gratis. Alle oefeningen: {price} eenmalig, geen abonnement.",
  packSub: "In het DTZ-pakket: {price} eenmalig",
  plan: "Een studieplan voor je examendatum",
  planSub: "Zeg wanneer je examen is, dan zeggen wij wat je elke week oefent",
  overview: "DTZ-examen: alle onderdelen",
  otherParts: "Andere onderdelen van het examen",
  more: { photo: "Meer foto's om te oefenen", plan: "Meer planningsopdrachten", letter: "Meer voorbeeldbrieven" },
  steps: "Het schema dat bij elke foto past",
  phrases: "Vaste zinnen (Redemittel)",
  model: "Voorbeeldantwoord",
  questions: "De vragen van de examinator",
  sheet: "Het opdrachtblad",
  partner: "Partner",
  you: "Jij",
  letter: "Voorbeeldbrief",
  keywords: "De trefwoorden op het examenblad",
  sample: "Voorbeeld: zo stelt Ahmad zich voor",
  followups: "De vragen van de examinator daarna",
  sections: "De delen van dit onderdeel",
  notOfficial: "Eigen opdrachten in de vorm van het examen, geen officiële examenteksten.",
};

export const DTZ_SEO: Record<string, DtzSeoTexts> = { ar, en, nl };
