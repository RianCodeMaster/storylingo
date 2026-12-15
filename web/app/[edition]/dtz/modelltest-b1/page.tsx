import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getEdition } from "@/app/[edition]/dictionaries";
import {
  dtzAlternates, dtzHome, dtzPage, EXAM_ID, itemHref, mockPageHref, packPrice, PartLinks, partHref, PractiseButton, Said,
} from "@/components/DtzPages";
import { breadcrumbLd, Crumbs, JsonLd } from "@/components/Library";
import { RecordArrival } from "@/components/RecordArrival";
import { PrintedFrom } from "@/components/TopicPages";
import { type DtzSeoTexts, ITEM_SLUGS, mockPdf, mockTitle } from "@/lib/dtz-seo";
import {
  type Exam, type ExamTexts, letter, type LetterTexts, partName, photoUrl, type PlanTexts, type ReadingItem, type ReadingPart,
  type ReadingSection, type ReadingTexts, setsOf,
} from "@/lib/exam";
import { mockHref, mockParts } from "@/lib/mock";
import { shareCard, siteUrl } from "@/lib/site";

/**
 * /almanya/dtz/modelltest-b1: the first practice exam as one page with its solutions, for people who search for
 * "dtz modelltest mit lösungen" or a PDF (the page prints as one). Taking it against the clock happens in the app.
 * The other practice exams are in the pack and have no public page.
 */

// A static page per edition (generateStaticParams); reading the address needs no instant shell.
export const instant = false;

async function mockPage() {
  const page = await dtzPage();
  const mock = page.exam.mock;
  if (!mock) notFound();
  return { ...page, mock, de: mockTitle(mock.version) };
}

export async function generateMetadata(): Promise<Metadata> {
  const { edition, seo, mock, de } = await mockPage();
  const title = seo.mock.title.replace("{de}", de);
  const description = seo.mock.description.replace("{version}", mock.version);
  return {
    title,
    description,
    alternates: { canonical: mockPageHref(edition), languages: dtzAlternates(mockPageHref) },
    openGraph: shareCard(edition.base, edition.slug, { title, description, type: "article" }),
  };
}

export default async function Modelltest() {
  const { edition, exam, texts, seo, dir, mock, de } = await mockPage();
  const { dict } = await getEdition();
  const t = seo.mock;
  const site = siteUrl();
  const pack = packPrice(edition);
  const stages = mockParts(exam, 1);
  const trail = [
    { name: edition.name, href: `/${edition.slug}` },
    { name: seo.overview, href: dtzHome(edition) },
    { name: de, href: mockPageHref(edition) },
  ];
  const start = <PractiseButton href={mockHref(`/${edition.slug}`, EXAM_ID, 1)} label={t.start} sub={t.startSub} />;
  const questions = (part: ReadingPart) => setsOf(part)[0].reduce((n, s) => n + s.items.length, 0);

  return (
    <main className="read dtz" dir={dir}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "LearningResource",
          name: de,
          description: t.description.replace("{version}", mock.version),
          learningResourceType: "Practice exam",
          inLanguage: ["de", edition.base],
          educationalLevel: "B1",
          isAccessibleForFree: true,
          url: `${site}${mockPageHref(edition)}`,
        }}
      />
      <JsonLd data={breadcrumbLd(site, trail)} />
      <RecordArrival edition={edition.slug} base={edition.base} />
      <Crumbs trail={trail} />

      <h1>
        <span dir="ltr" lang="de">{de}</span>
        <span className="dtz-sub">{t.sub}</span>
      </h1>
      <p className="read-summary">{t.lead}</p>
      {start}
      <a className="print-button" href={mockPdf(edition.base)} download>
        <span aria-hidden>📄</span> {t.pdf}
      </a>

      <section>
        <h2 className="section-title">{t.setup}</h2>
        <ul className="landing-pillars">
          {stages.map(({ part }) => {
            if (part.kind === "reading" || part.kind === "listening") {
              return (
                <li key={part.key}>
                  {partName(texts, part.key)}: {t.minutes.replace("{n}", String(part.timing.minutes))} · {t.tasks.replace("{n}", String(questions(part)))}
                </li>
              );
            }
            if (part.kind === "letter") {
              return <li key={part.key}>{partName(texts, part.key)}: {t.minutes.replace("{n}", String(part.timing.minutes))} · {t.twoLetters}</li>;
            }
            return null;
          })}
          <li>{dict.mock.areaSpeaking}: {t.speakingTime}</li>
        </ul>
      </section>
      <section>
        <h2 className="section-title">{t.ruleTitle}</h2>
        <p>{t.rule}</p>
        <p className="muted small">{t.scale.replace("{a2}", String(mock.score.A2)).replace("{b1}", String(mock.score.B1))}</p>
      </section>

      {stages.map(({ part, items }) => {
        if (part.kind === "reading" || part.kind === "listening") {
          return <Questions key={part.key} part={part} name={partName(texts, part.key)} texts={texts.parts[part.key] as ReadingTexts} t={t} dir={dir} />;
        }
        if (part.kind === "letter") {
          const lt = texts.parts[part.key] as LetterTexts;
          return (
            <section key={part.key}>
              <h2 className="section-title">{partName(texts, part.key)} · <span dir="ltr" lang="de">Schreiben</span></h2>
              {items.map((key, i) => {
                const task = part.tasks.find((x) => x.key === key)!;
                return (
                  <div key={key} className="card read-scene">
                    <strong>{"AB"[i]} · {lt.register[task.register]}</strong>
                    <p dir="ltr" lang="de" className="read-text">{task.situation}</p>
                    <ul dir="ltr" lang="de">{task.points.map((p) => <li key={p}>{p}</li>)}</ul>
                    <Link className="read-more" href={itemHref(edition, part.key, key)}>{seo.letter} →</Link>
                  </div>
                );
              })}
            </section>
          );
        }
        if (part.kind === "self-intro") {
          return (
            <section key={part.key}>
              <h2 className="section-title">{partName(texts, part.key)} · <span dir="ltr" lang="de">Sprechen Teil 1</span></h2>
              <p dir="ltr" lang="de" className="dtz-keywords">{part.keywords.join(" · ")}</p>
              <Link className="read-more" href={partHref(edition, part.key)}>{t.modelAnswer} →</Link>
            </section>
          );
        }
        if (part.kind === "photo") {
          const topic = part.topics.find((x) => x.key === items[0])!;
          return (
            <section key={part.key}>
              <h2 className="section-title">{partName(texts, part.key)} · <span dir="ltr" lang="de">Sprechen Teil 2</span></h2>
              {/* eslint-disable-next-line @next/next/no-img-element -- a static file under public/exams */}
              <img className="read-cover" src={photoUrl(exam, topic)} alt={`DTZ Bildbeschreibung: ${ITEM_SLUGS[part.key][topic.key].de}`} loading="lazy" />
              <p dir="ltr" lang="de" className="dtz-task">{part.task}</p>
              <Link className="read-more" href={itemHref(edition, part.key, topic.key)}>{t.modelAnswer} →</Link>
            </section>
          );
        }
        if (part.kind !== "plan") return null;
        const task = part.tasks.find((x) => x.key === items[0])!;
        return (
          <section key={part.key}>
            <h2 className="section-title">{partName(texts, part.key)} · <span dir="ltr" lang="de">Sprechen Teil 3</span></h2>
            <div className="card">
              <Said de={task.situation} meaning={(texts.parts[part.key] as PlanTexts).tasks[task.key]?.situation} dir={dir} />
              <ul dir="ltr" lang="de">{task.points.map((p) => <li key={p}>{p}</li>)}</ul>
            </div>
            <Link className="read-more" href={itemHref(edition, part.key, task.key)}>{t.modelAnswer} →</Link>
          </section>
        );
      })}

      {start}
      {pack && <p className="muted small dtz-pack no-print">{seo.packLine.replace("{price}", pack.price)}</p>}
      <PrintedSolutions exam={exam} texts={texts} t={t} dir={dir} />
      <PrintedFrom path={mockPageHref(edition)} />
      <p className="muted small center">{seo.notOfficial}</p>
      <PartLinks edition={edition} exam={exam} />
    </main>
  );
}

/** Reading or listening: the texts with their questions, then the solutions, closed until asked for (open in print). */
function Questions({ part, name, texts, t, dir }: {
  part: ReadingPart; name: string; texts: ReadingTexts; t: DtzSeoTexts["mock"]; dir: "ltr" | "rtl";
}) {
  const listening = part.kind === "listening";
  return (
    <section>
      <h2 className="section-title">{name} · <span dir="ltr" lang="de">{listening ? "Hören" : "Lesen"}</span></h2>
      {setsOf(part)[0].map((section, i) => {
        const matching = section.items.some((x) => x.type === "match");
        return (
          <div key={section.key} className="dtz-group">
            <h3><span dir="ltr" lang="de">Teil {i + 1}</span> · {texts.sections[section.key]?.title}</h3>
            <p dir="ltr" lang="de" className="muted small">{section.instruction}</p>
            {!listening && section.texts.map((x) => (
              <div key={x.key} className="card read-scene" dir="ltr" lang="de">
                {matching && <strong>{x.key}</strong>}
                {x.title && <strong>{x.title}</strong>}
                <p className="read-text mock-text">{x.body}</p>
              </div>
            ))}
            <ol className="mock-questions" dir="ltr" lang="de">
              {section.items.map((item) => (
                <li key={item.key} className="read-scene">
                  <strong>{item.key}. {item.prompt}</strong>
                  {item.type === "choice" && item.options.map((o, j) => <span key={j}>{letter(j)}) {o}</span>)}
                  {item.type === "truefalse" && <span>{part.labels.richtig} / {part.labels.falsch}</span>}
                </li>
              ))}
            </ol>
            <details className="mock-solutions no-print">
              <summary>{t.solutions}</summary>
              <Answers part={part} section={section} texts={texts} t={t} dir={dir} />
            </details>
          </div>
        );
      })}
    </section>
  );
}

/** The answers of one section with the reason in the base language; for listening first the text that was heard. */
function Answers({ part, section, texts, t, dir }: {
  part: ReadingPart; section: ReadingSection; texts: ReadingTexts; t: DtzSeoTexts["mock"]; dir: "ltr" | "rtl";
}) {
  const right = (item: ReadingItem) =>
    item.type === "truefalse" ? part.labels[item.answer as "richtig" | "falsch"]
    : item.type === "match" ? item.answer
    : `${item.answer}) ${item.options[item.answer.charCodeAt(0) - 97]}`;
  return (
    <>
      {part.kind === "listening" && (
        <>
          <p className="small muted">{t.transcript}</p>
          {section.texts.map((x) => (
            <p key={x.key} dir="ltr" lang="de" className="read-text mock-text small">{x.body}</p>
          ))}
        </>
      )}
      {section.items.map((item) => (
        <div key={item.key} className="read-scene">
          <p dir="ltr" lang="de"><strong>{item.key}: {right(item)}</strong></p>
          <p dir={dir} className="muted small">{texts.sections[section.key]?.items[item.key]}</p>
        </div>
      ))}
    </>
  );
}

/** On paper the solutions come after the whole exam, so it can be done first. */
function PrintedSolutions({ exam, texts, t, dir }: { exam: Exam; texts: ExamTexts; t: DtzSeoTexts["mock"]; dir: "ltr" | "rtl" }) {
  return (
    <section className="print-only mock-answers" aria-hidden>
      <h2 className="section-title" dir="ltr" lang="de">Lösungen</h2>
      {mockParts(exam, 1).map(({ part, items }) => {
        if (part.kind === "reading" || part.kind === "listening") {
          return setsOf(part)[0].map((section, i) => (
            <div key={section.key}>
              <h3 dir="ltr" lang="de">{part.kind === "listening" ? "Hören" : "Lesen"} Teil {i + 1}</h3>
              <Answers part={part} section={section} texts={texts.parts[part.key] as ReadingTexts} t={t} dir={dir} />
            </div>
          ));
        }
        const models =
          part.kind === "letter" ? items.map((key) => part.tasks.find((x) => x.key === key)!.letter.map((l) => l.text))
          : part.kind === "photo" ? items.map((key) => part.topics.find((x) => x.key === key)!.lines.map((l) => l.text))
          : part.kind === "plan" ? items.map((key) => part.tasks.find((x) => x.key === key)!.turns.flatMap((x) => [`A: ${x.partner}`, `B: ${x.answer}`]))
          : [];
        return models.map((lines, i) => (
          <div key={`${part.key}-${i}`}>
            <h3>{partName(texts, part.key)}{part.kind === "letter" && ` ${"AB"[i]}`} · {t.modelAnswer}</h3>
            <div dir="ltr" lang="de" className="dtz-letter">{lines.map((l, j) => <p key={j}>{l}</p>)}</div>
          </div>
        ));
      })}
    </section>
  );
}
