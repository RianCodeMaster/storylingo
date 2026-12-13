import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { breadcrumbLd, Crumbs, JsonLd } from "@/components/Library";
import { PrintButton } from "@/components/PrintButton";
import { PrintedFrom } from "@/components/TopicPages";
import { getEdition } from "../../../dictionaries";
import { RecordArrival } from "@/components/RecordArrival";
import {
  appHref,
  dtzAlternates,
  dtzHome,
  dtzPage,
  itemHref,
  packPrice,
  PartLinks,
  partHref,
  PractiseButton,
  Said,
} from "@/components/DtzPages";
import { ITEM_SLUGS, PART_SLUGS, itemBySlug, partBySlug } from "@/lib/dtz-seo";
import { itemsOf, photoUrl, type LetterTexts, type PhotoTexts, type PlanTexts } from "@/lib/exam";
import { fill, siteUrl, shareCard } from "@/lib/site";

/**
 * One photo, planning task or model letter of the DTZ as a public page (/almanya/dtz/brief-schreiben/beschwerde-laerm):
 * the whole model in German with its meaning, and a button to practise exactly this one in the app.
 */

// A static page per address (generateStaticParams); reading the address needs no instant shell.
export const instant = false;
export async function generateStaticParams({ params }: { params: { part: string } }) {
  const part = partBySlug(params.part);
  const items = Object.values(ITEM_SLUGS[part ?? ""] ?? {}).map((i) => ({ item: i.slug }));
  // Cache Components wants at least one address per part; a part without items gets a placeholder (404).
  return items.length ? items : [{ item: "-" }];
}

async function itemOf(params: PageProps<"/[edition]/dtz/[part]/[item]">["params"]) {
  const page = await dtzPage();
  const { part: partSlug, item: itemSlug } = await params;
  const partKey = partBySlug(partSlug);
  const part = page.exam.parts.find((p) => p.key === partKey);
  const key = part ? itemBySlug(part.key, itemSlug) : undefined;
  if (!part || !key) notFound();
  const texts = page.texts.parts[part.key] as PhotoTexts & PlanTexts & LetterTexts;
  const local = (part.kind === "photo" ? texts.topics?.[key]?.title : texts.tasks?.[key]?.title) ?? "";
  return { ...page, part, key, local, de: ITEM_SLUGS[part.key][key].de };
}

export async function generateMetadata({ params }: PageProps<"/[edition]/dtz/[part]/[item]">): Promise<Metadata> {
  const { edition, seo, part, key, de, local, exam } = await itemOf(params);
  const kind = part.kind === "photo" ? "photo" : part.kind === "plan" ? "plan" : "letter";
  const title = fill(seo.item[kind], { de });
  const description = fill(seo.item.description, { local: local || de });
  const image = part.kind === "photo" ? photoUrl(exam, part.topics.find((t) => t.key === key)!) : undefined;
  return {
    title,
    description,
    alternates: {
      canonical: itemHref(edition, part.key, key),
      languages: dtzAlternates((e) => itemHref(e, part.key, key)),
    },
    openGraph: { ...shareCard(edition.base, edition.slug, { title, description, type: "article" }), ...(image && { images: [image] }) },
  };
}

export default async function DtzItem({ params }: PageProps<"/[edition]/dtz/[part]/[item]">) {
  const { edition, exam, texts, seo, dir, part, key, de, local } = await itemOf(params);
  const { dict } = await getEdition();
  const site = siteUrl();
  const trail = [
    { name: edition.name, href: `/${edition.slug}` },
    { name: seo.overview, href: dtzHome(edition) },
    { name: PART_SLUGS[part.key].de, href: partHref(edition, part.key) },
    { name: de, href: itemHref(edition, part.key, key) },
  ];
  // A task past the free ones is in the DTZ pack: its button says so, with the price (components/ExamAccess.tsx).
  const pack = packPrice(edition);
  const paid = pack && itemsOf(part).indexOf(key) >= pack.free;
  const practise = (
    <PractiseButton
      href={appHref(edition, part.key, key)}
      label={seo.practise}
      sub={paid ? seo.packSub.replace("{price}", pack.price) : seo.practiseSub}
    />
  );
  const others = Object.entries(ITEM_SLUGS[part.key]).filter(([k]) => k !== key);
  const more = part.kind === "photo" ? seo.more.photo : part.kind === "plan" ? seo.more.plan : seo.more.letter;
  const t = texts.parts[part.key];

  let body: React.ReactNode = null;
  if (part.kind === "photo") {
    const topic = part.topics.find((x) => x.key === key)!;
    const tt = (t as PhotoTexts).topics[key];
    const steps = (t as PhotoTexts).steps;
    body = (
      <>
        {/* eslint-disable-next-line @next/next/no-img-element -- a static file under public/exams */}
        <img className="read-cover" src={photoUrl(exam, topic)} alt={`DTZ Bildbeschreibung: ${de}`} />
        <p dir="ltr" lang="de" className="dtz-task">{part.task}</p>
        <section>
          <h2 className="section-title">{seo.model}</h2>
          {part.steps.map((step) => (
            <div key={step} className="dtz-group">
              <h3>{steps[step]}</h3>
              {topic.lines.filter((l) => l.step === step).map((l) => (
                <div key={l.key} className="read-scene">
                  <Said de={l.text} meaning={tt?.lines[l.key]} dir={dir} />
                </div>
              ))}
            </div>
          ))}
        </section>
        <section>
          <h2 className="section-title">{seo.questions}</h2>
          {topic.questions.map((q) => (
            <div key={q.key} className="read-scene">
              <Said de={`– ${q.text}`} meaning={tt?.questions[q.key]?.question} dir={dir} />
              <Said de={`– ${q.answer}`} meaning={tt?.questions[q.key]?.answer} dir={dir} />
            </div>
          ))}
        </section>
      </>
    );
  } else if (part.kind === "plan") {
    const task = part.tasks.find((x) => x.key === key)!;
    const tt = (t as PlanTexts).tasks[key];
    body = (
      <>
        <section className="card">
          <h2 className="section-title">{seo.sheet}</h2>
          <Said de={task.situation} meaning={tt?.situation} dir={dir} />
          <ul dir="ltr" lang="de">
            {task.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="section-title">{seo.model}</h2>
          {task.turns.map((turn) => (
            <div key={turn.key} className="read-scene">
              <p className="small muted">{seo.partner}</p>
              <Said de={turn.partner} meaning={tt?.turns[turn.key]?.partner} dir={dir} />
              <p className="small muted">{seo.you}</p>
              <Said de={turn.answer} meaning={tt?.turns[turn.key]?.answer} dir={dir} />
            </div>
          ))}
        </section>
      </>
    );
  } else if (part.kind === "letter") {
    const task = part.tasks.find((x) => x.key === key)!;
    const lt = t as LetterTexts;
    const tt = lt.tasks[key];
    body = (
      <>
        <section className="card">
          <h2 className="section-title">{seo.sheet} · {lt.register[task.register]}</h2>
          <Said de={task.situation} meaning={tt?.situation} dir={dir} />
          <ul>
            {task.points.map((p, i) => (
              <li key={p}>
                <span dir="ltr" lang="de">{p}</span>
                {tt?.points[i] && <span className="muted"> – {tt.points[i]}</span>}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="section-title">{seo.letter}</h2>
          <div className="card dtz-letter" dir="ltr" lang="de">
            {task.letter.map((l) => (
              <p key={l.key}>{l.text}</p>
            ))}
          </div>
          {task.letter.map((l) =>
            tt?.letter[l.key] ? (
              <p key={l.key} dir={dir} className="muted read-translation">{tt.letter[l.key]}</p>
            ) : null,
          )}
        </section>
      </>
    );
  }

  return (
    <main className="read dtz" dir={dir}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "LearningResource",
          name: `${PART_SLUGS[part.key].de}: ${de}`,
          inLanguage: ["de", edition.base],
          educationalLevel: "B1",
          isAccessibleForFree: true,
          url: `${site}${itemHref(edition, part.key, key)}`,
        }}
      />
      <JsonLd data={breadcrumbLd(site, trail)} />
      <RecordArrival edition={edition.slug} base={edition.base} />
      <Crumbs trail={trail.slice(0, 3)} />

      <h1>
        <span dir="ltr" lang="de">{PART_SLUGS[part.key].de}: {de}</span>
        {local && <span className="dtz-sub">{local}</span>}
      </h1>
      <PrintButton label={dict.topicPages.print} />
      {practise}
      {body}
      {practise}

      <PrintedFrom path={itemHref(edition, part.key, key)} />
      <section className="no-print">
        <h2 className="section-title">{more}</h2>
        <div className="read-levels">
          <div>
            {others.map(([k, i]) => (
              <Link key={k} href={itemHref(edition, part.key, k)} className="read-level" dir="ltr" lang="de">
                {i.de}
              </Link>
            ))}
          </div>
        </div>
      </section>
      <p className="muted small center">{seo.notOfficial}</p>
      <PartLinks edition={edition} exam={exam} />
    </main>
  );
}
