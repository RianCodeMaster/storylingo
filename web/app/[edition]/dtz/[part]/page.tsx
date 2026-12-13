import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { breadcrumbLd, Crumbs, JsonLd } from "@/components/Library";
import { RecordArrival } from "@/components/RecordArrival";
import {
  appHref,
  dtzAlternates,
  dtzHome,
  dtzPage,
  itemHref,
  PartLinks,
  partHref,
  PractiseButton,
  Said,
} from "@/components/DtzPages";
import { ITEM_SLUGS, PART_SLUGS, partBySlug, type DtzSeoTexts } from "@/lib/dtz-seo";
import {
  compose,
  composeFollowUps,
  photoUrl,
  type Answers,
  type Exam,
  type LetterTexts,
  type Part,
  type PhotoTexts,
  type PlanTexts,
  type ReadingPart,
  type ReadingTexts,
  type SelfIntroPart,
  type SelfIntroTexts,
} from "@/lib/exam";
import type { Edition } from "@/lib/editions";
import { siteUrl, shareCard } from "@/lib/site";

/**
 * One part of the DTZ as a public page (/almanya/dtz/sprechen-teil-2-bildbeschreibung): what the exam asks, the
 * ready-made sentences with their meaning, and every photo, planning task or model letter as a link to its own page.
 */

// A static page per address (generateStaticParams); reading the address needs no instant shell.
export const instant = false;
export function generateStaticParams() {
  return Object.values(PART_SLUGS).map((p) => ({ part: p.slug }));
}

async function partOf(params: PageProps<"/[edition]/dtz/[part]">["params"]) {
  const page = await dtzPage();
  const key = partBySlug((await params).part);
  const part = page.exam.parts.find((p) => p.key === key);
  if (!part) notFound();
  return { ...page, part };
}

export async function generateMetadata({ params }: PageProps<"/[edition]/dtz/[part]">): Promise<Metadata> {
  const { edition, seo, part } = await partOf(params);
  const title = `${PART_SLUGS[part.key].de} – ${seo.parts[part.key].title}`;
  const description = seo.parts[part.key].description;
  return {
    title,
    description,
    alternates: { canonical: partHref(edition, part.key), languages: dtzAlternates((e) => partHref(e, part.key)) },
    openGraph: shareCard(edition.base, edition.slug, { title, description, type: "article" }),
  };
}

// An example learner for the self-introduction, so the page shows a whole B1 text (the app writes the learner's own).
const SAMPLE: Answers = {
  name: "Ahmad",
  country: "syria",
  birthplace: "Aleppo",
  city: "Berlin",
  since: "2021",
  status: "married",
  children: "2",
  work: "job",
  job: "Koch",
  languages: ["arabic", "english"],
  german_since: "2022",
  hobby: ["cooking"],
  goal: ["work"],
};

export default async function DtzPart({ params }: PageProps<"/[edition]/dtz/[part]">) {
  const { edition, exam, texts, seo, dir, part } = await partOf(params);
  const t = texts.parts[part.key] as { title: string; intro: string };
  const site = siteUrl();
  const trail = [
    { name: edition.name, href: `/${edition.slug}` },
    { name: seo.overview, href: dtzHome(edition) },
    { name: PART_SLUGS[part.key].de, href: partHref(edition, part.key) },
  ];
  const practise = <PractiseButton href={appHref(edition, part.key)} label={part.kind === "reading" || part.kind === "listening" ? seo.start : seo.practise} sub={seo.practiseSub} />;

  return (
    <main className="read dtz" dir={dir}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "LearningResource",
          name: PART_SLUGS[part.key].de,
          description: seo.parts[part.key].description,
          inLanguage: ["de", edition.base],
          educationalLevel: "B1",
          isAccessibleForFree: true,
          url: `${site}${partHref(edition, part.key)}`,
        }}
      />
      <JsonLd data={breadcrumbLd(site, trail)} />
      <RecordArrival edition={edition.slug} base={edition.base} />
      <Crumbs trail={trail} />

      <h1>
        <span dir="ltr" lang="de">{PART_SLUGS[part.key].de}</span>
        <span className="dtz-sub">{t.title}</span>
      </h1>
      <p className="read-summary">{t.intro}</p>
      {practise}

      <Body edition={edition} exam={exam} part={part} seo={seo} dir={dir} />

      {practise}
      <p className="muted small center">{seo.notOfficial}</p>
      <PartLinks edition={edition} exam={exam} current={part.key} />
    </main>
  );
}

function Body(props: { edition: Edition; exam: Exam; part: Part; seo: DtzSeoTexts; dir: "ltr" | "rtl" }) {
  const { edition, exam, part, seo, dir } = props;
  const base = edition.base;
  const texts = exam.texts[base].parts[part.key];

  if (part.kind === "self-intro") {
    const t = texts as SelfIntroTexts;
    const lines = compose(exam, part as SelfIntroPart, base, SAMPLE);
    const followups = composeFollowUps(exam, part as SelfIntroPart, base, SAMPLE);
    return (
      <>
        <section>
          <h2 className="section-title">{t.keywords || seo.keywords}</h2>
          <p dir="ltr" lang="de" className="dtz-keywords">{part.keywords.join(" · ")}</p>
        </section>
        <section>
          <h2 className="section-title">{seo.sample}</h2>
          {lines.map((l) => (
            <div key={l.key} className="read-scene">
              <Said de={l.text} meaning={l.meaning} dir={dir} />
            </div>
          ))}
        </section>
        {followups.length > 0 && (
          <section>
            <h2 className="section-title">{seo.followups}</h2>
            {followups.map((f) => (
              <div key={f.key} className="read-scene">
                <Said de={`– ${f.question}`} meaning={f.questionMeaning} dir={dir} />
                <Said de={`– ${f.answer}`} meaning={f.answerMeaning} dir={dir} />
              </div>
            ))}
          </section>
        )}
      </>
    );
  }

  if (part.kind === "photo") {
    const t = texts as PhotoTexts;
    return (
      <>
        <Phrases title={seo.steps} groups={part.steps.map((s) => [t.steps[s], part.phrases.filter((p) => p.step === s)])} meanings={t.phrases} dir={dir} />
        <Items edition={edition} part={part.key} title={seo.more.photo} items={part.topics.map((topic) => ({
          key: topic.key,
          local: t.topics[topic.key]?.title,
          first: topic.lines[0]?.text,
          image: photoUrl(exam, topic),
        }))} />
      </>
    );
  }

  if (part.kind === "plan") {
    const t = texts as PlanTexts;
    return (
      <>
        <Phrases title={seo.phrases} groups={part.functions.map((f) => [t.functions[f], part.phrases.filter((p) => p.step === f)])} meanings={t.phrases} dir={dir} />
        <Items edition={edition} part={part.key} title={seo.more.plan} items={part.tasks.map((task) => ({
          key: task.key,
          local: t.tasks[task.key]?.title,
          first: task.situation,
        }))} />
      </>
    );
  }

  if (part.kind === "letter") {
    const t = texts as LetterTexts;
    return (
      <>
        {t.tips.length > 0 && (
          <ul className="landing-pillars">
            {t.tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        )}
        <Phrases title={seo.phrases} groups={part.functions.map((f) => [t.functions[f], part.phrases.filter((p) => p.step === f)])} meanings={t.phrases} dir={dir} />
        <Items edition={edition} part={part.key} title={seo.more.letter} items={part.tasks.map((task) => ({
          key: task.key,
          local: t.tasks[task.key]?.title,
          first: task.situation,
        }))} />
      </>
    );
  }

  // Reading and listening: what each section asks (the questions themselves stay in the app).
  const t = texts as ReadingTexts;
  const seen = new Set<string>();
  const sections = (part as ReadingPart).sections.filter((s) => {
    const title = t.sections[s.key]?.title ?? s.key;
    if (seen.has(title)) return false;
    seen.add(title);
    return true;
  });
  return (
    <section>
      <h2 className="section-title">{seo.sections}</h2>
      {sections.map((s) => (
        <div key={s.key} className="read-scene">
          <h3>{t.sections[s.key]?.title}</h3>
          <Said de={s.instruction} meaning={t.sections[s.key]?.instruction} dir={dir} />
        </div>
      ))}
    </section>
  );
}

function Phrases(props: {
  title: string;
  groups: [string | undefined, { key: string; text: string }[]][];
  meanings: Record<string, string>;
  dir: "ltr" | "rtl";
}) {
  return (
    <section>
      <h2 className="section-title">{props.title}</h2>
      {props.groups
        .filter(([, phrases]) => phrases.length)
        .map(([name, phrases], i) => (
          <div key={i} className="dtz-group">
            {name && <h3>{name}</h3>}
            <dl className="read-words">
              {phrases.map((p) => (
                <div key={p.key}>
                  <dt dir="ltr" lang="de">{p.text}</dt>
                  <dd dir={props.dir}>{props.meanings[p.key]}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
    </section>
  );
}

function Items(props: {
  edition: Edition;
  part: string;
  title: string;
  items: { key: string; local?: string; first?: string; image?: string }[];
}) {
  const slugs = ITEM_SLUGS[props.part] ?? {};
  return (
    <section>
      <h2 className="section-title">{props.title}</h2>
      <div className="dtz-items">
        {props.items
          .filter((i) => slugs[i.key])
          .map((i) => (
            <Link key={i.key} href={itemHref(props.edition, props.part, i.key)} className="card dtz-item">
              {i.image && (
                // eslint-disable-next-line @next/next/no-img-element -- a static file under public/exams
                <img src={i.image} alt={slugs[i.key].de} loading="lazy" />
              )}
              <strong dir="ltr" lang="de">{slugs[i.key].de}</strong>
              {i.local && <span className="small">{i.local}</span>}
              {i.first && <span className="muted small" dir="ltr" lang="de">{i.first}</span>}
            </Link>
          ))}
      </div>
    </section>
  );
}
