import Link from "next/link";
import { notFound } from "next/navigation";
import { getEdition } from "@/app/[edition]/dictionaries";
import { publicEditions } from "@/lib/catalog";
import { DTZ_SEO, ITEM_SLUGS, MOCK_SLUG, PART_SLUGS } from "@/lib/dtz-seo";
import { EXAMS, examsOf, partName, type Exam, type Part } from "@/lib/exam";
import type { Edition } from "@/lib/editions";
import { direction } from "@/lib/locales";
import { examOffer, formatPrice } from "@/lib/products";

/**
 * Shared by the public DTZ pages (app/[edition]/dtz): what a page needs to know, the links between the pages and the
 * button into the app. These pages are for search engines and first visitors; the training itself stays in the app
 * (/<edition>/exam/dtz), where the buttons lead.
 */

export const EXAM_ID = "dtz";

/** The edition, its exam and the texts in its base language; a 404 for an edition without the DTZ. */
export async function dtzPage() {
  const { edition, dict } = await getEdition();
  const exam = EXAMS[EXAM_ID];
  const seo = DTZ_SEO[edition.base];
  if (!exam || !seo || !examsOf(edition).some((e) => e.id === EXAM_ID)) notFound();
  const texts = exam.texts[edition.base];
  return { edition, dict, exam, texts, seo, dir: direction(edition.base) };
}

export const dtzHome = (edition: Edition) => `/${edition.slug}/dtz`;
export const partHref = (edition: Edition, part: string) => `${dtzHome(edition)}/${PART_SLUGS[part].slug}`;
export const itemHref = (edition: Edition, part: string, item: string) =>
  `${partHref(edition, part)}/${ITEM_SLUGS[part][item].slug}`;
/** The public practice exam with solutions. */
export const mockPageHref = (edition: Edition) => `${dtzHome(edition)}/${MOCK_SLUG}`;
/** Where the training of a part (or one of its items) starts in the app. */
export const appHref = (edition: Edition, part?: string, item?: string) =>
  [`/${edition.slug}/exam/${EXAM_ID}`, part, item].filter(Boolean).join("/");

/** The same page for every edition that has the DTZ, by base language (hreflang). */
export function dtzAlternates(path: (edition: Edition) => string): Record<string, string> {
  return Object.fromEntries(
    publicEditions()
      .filter((e) => examsOf(e).some((x) => x.id === EXAM_ID) && DTZ_SEO[e.base])
      .map((e) => [e.base, path(e)]),
  );
}

/** The parts that have a public page, in the exam's order. */
export const publicParts = (exam: Exam): Part[] => exam.parts.filter((p) => p.key in PART_SLUGS);

export function PractiseButton({ href, label, sub }: { href: string; label: string; sub: string }) {
  return (
    <div className="read-play">
      <Link className="cta" href={href}>
        {label} <span className="arrow">→</span>
      </Link>
      <span className="muted small">{sub}</span>
    </div>
  );
}

/** A German sentence with its meaning in the base language under it. */
export function Said({ de, meaning, dir }: { de: string; meaning?: string; dir: "ltr" | "rtl" }) {
  return (
    <>
      <p dir="ltr" lang="de" className="read-text">{de}</p>
      {meaning && <p dir={dir} className="muted read-translation">{meaning}</p>}
    </>
  );
}

/** Links to the other parts of the exam and the overview, at the bottom of every DTZ page. */
export function PartLinks({ edition, exam, current }: { edition: Edition; exam: Exam; current?: string }) {
  const seo = DTZ_SEO[edition.base];
  const texts = exam.texts[edition.base];
  return (
    <nav className="read-levels" aria-label={seo.otherParts}>
      <strong>{seo.otherParts}</strong>
      <div>
        {publicParts(exam)
          .filter((p) => p.key !== current)
          .map((p) => (
            <Link key={p.key} href={partHref(edition, p.key)} className="read-level">
              {partName(texts, p.key)}
            </Link>
          ))}
      </div>
      <Link href={dtzHome(edition)}>{seo.overview} →</Link>
    </nav>
  );
}

/** The price of the whole DTZ training in this edition ("19,00 €"), or null while it is not for sale. */
export function packPrice(edition: Edition): { price: string; free: number } | null {
  const offer = examOffer(edition, EXAM_ID);
  const price = offer?.prices[0];
  return offer && price ? { price: formatPrice(price, edition.base), free: offer.free_items } : null;
}
