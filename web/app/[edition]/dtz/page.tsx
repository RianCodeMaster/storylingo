import type { Metadata } from "next";
import Link from "next/link";
import { breadcrumbLd, Crumbs, JsonLd } from "@/components/Library";
import { RecordArrival } from "@/components/RecordArrival";
import { appHref, dtzAlternates, dtzHome, dtzPage, mockPageHref, packPrice, partHref, PractiseButton, publicParts } from "@/components/DtzPages";
import { mockTitle, PART_SLUGS } from "@/lib/dtz-seo";
import { partName } from "@/lib/exam";
import { siteUrl, shareCard } from "@/lib/site";

/**
 * /almanya/dtz: the DTZ exam for search engines ("dtz prüfung b1 üben", "امتحان dtz b1"). Every part with what it
 * asks and a link to its own page, the study plan and the common questions (docs/seo-zoekwoorden.md).
 */

// A static page per address (generateStaticParams); reading the address needs no instant shell.
export const instant = false;
export async function generateMetadata(): Promise<Metadata> {
  const { edition, seo } = await dtzPage();
  return {
    title: seo.hub.title,
    description: seo.hub.description,
    alternates: { canonical: dtzHome(edition), languages: dtzAlternates(dtzHome) },
    openGraph: shareCard(edition.base, edition.slug, { title: seo.hub.title, description: seo.hub.description }),
  };
}

export default async function DtzHub() {
  const { edition, exam, texts, seo, dir } = await dtzPage();
  const pack = packPrice(edition);
  const site = siteUrl();
  const trail = [
    { name: edition.name, href: `/${edition.slug}` },
    { name: seo.overview, href: dtzHome(edition) },
  ];
  return (
    <main className="read dtz" dir={dir}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: seo.hub.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }}
      />
      <JsonLd data={breadcrumbLd(site, trail)} />
      <RecordArrival edition={edition.slug} base={edition.base} />
      <Crumbs trail={trail} />

      <h1>{seo.hub.h1}</h1>
      <p className="read-summary">{seo.hub.lead}</p>
      <PractiseButton href={appHref(edition)} label={seo.start} sub={seo.practiseSub} />
      {pack && <p className="muted small dtz-pack">{seo.packLine.replace("{price}", pack.price)}</p>}

      {exam.mock && (
        <Link href={mockPageHref(edition)} className="card dtz-part">
          <strong dir="ltr" lang="de">🎓 {mockTitle(exam.mock.version)}</strong>
          <span className="muted small">{seo.mock.card}</span>
        </Link>
      )}

      <section>
        <h2 className="section-title">{seo.hub.parts}</h2>
        <div className="dtz-parts">
          {publicParts(exam).map((part) => {
            const t = texts.parts[part.key] as { title: string; intro: string };
            return (
              <Link key={part.key} href={partHref(edition, part.key)} className="card dtz-part">
                <span className="small muted" dir="ltr" lang="de">{PART_SLUGS[part.key].de}</span>
                <strong>{partName(texts, part.key)}</strong>
                <span className="muted small">{t.intro}</span>
              </Link>
            );
          })}
        </div>
      </section>

      <PractiseButton href={`${appHref(edition)}/plan`} label={seo.plan} sub={seo.planSub} />

      <section>
        <h2 className="section-title">{seo.hub.faqTitle}</h2>
        {seo.hub.faq.map((f) => (
          <details key={f.q} className="faq">
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </section>
      <p className="muted small center">{seo.notOfficial}</p>
    </main>
  );
}
