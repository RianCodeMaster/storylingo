import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { langName } from "@/components/Library";
import TopBar from "@/components/TopBar";
import { VideoLesson } from "@/components/VideoLesson";
import { fill } from "@/lib/site";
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
    robots: edition.videos.length ? undefined : { index: false },
  };
}

export default async function VideosPage() {
  const { edition, dict } = await getEdition();
  if (!edition.videos.length) notFound();
  return (
    <main className="teacher">
      <TopBar title={dict.videos.title} />
      <ol className="video-lessons">
        {edition.videos.map((v, i) => (
          <VideoLesson key={v.id} id={v.id} title={v.title} number={i + 1} play={dict.teacher.play} tall />
        ))}
      </ol>
      <p className="muted small">{dict.teacher.youtube}</p>
    </main>
  );
}
