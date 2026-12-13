import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { langName } from "@/components/Library";
import TopBar from "@/components/TopBar";
import { VideoLessons } from "@/components/VideoLessons";
import { fill, shareCard } from "@/lib/site";
import { getEdition } from "../dictionaries";

/**
 * Qissio's own video lessons of this edition (content/editions/<slug>.yaml, videos:), open to everyone. A teacher's
 * lessons are somewhere else on purpose (teacher/[code]): a learner belongs to one partner, who earns from them, while
 * these belong to nobody (docs/partners.md).
 */
export async function generateMetadata(): Promise<Metadata> {
  const { edition, dict } = await getEdition();
  const title = `${dict.videos.title} · ${langName(dict, edition.target)}`;
  const description = fill(dict.teacher.lead, { lang: langName(dict, edition.target) });
  return {
    title, description,
    alternates: { canonical: `/${edition.slug}/videos` },
    openGraph: shareCard(edition.base, edition.slug, { title, description }),
    robots: edition.videos.length ? undefined : { index: false },
  };
}

export default async function VideosPage() {
  const { edition, dict } = await getEdition();
  if (!edition.videos.length) notFound();
  return (
    <main className="teacher">
      <TopBar title={dict.videos.title} />
      <VideoLessons videos={edition.videos.map((v) => ({ ...v, tall: true }))} play={dict.teacher.play} />
      <p className="muted small">{dict.teacher.youtube}</p>
    </main>
  );
}
