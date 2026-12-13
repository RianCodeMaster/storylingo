import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Brand } from "@/components/Brand";
import { langName } from "@/components/Library";
import { RecordArrival } from "@/components/RecordArrival";
import { VideoLessons } from "@/components/VideoLessons";
import { teacherPage } from "@/lib/catalog";
import { fill, shareCard } from "@/lib/site";
import { getEdition } from "../../dictionaries";

/**
 * A teacher's own page (/espana/teacher/p-ahmad, docs/partners.md): who they are, their video lessons, and the way to
 * practise in the app. Partners add the videos themselves in their overview; the page is public once the owner has
 * looked at it. Their link (/v/p-ahmad) and QR code lead here, so a visit counts as theirs like any partner link.
 */

// Made on the first visit per address and then kept for a minute; reading the address needs no instant shell.
export const instant = false;
// Cache Components wants at least one address; teachers are only known in the database, so this is a placeholder.
export const generateStaticParams = () => [{ code: "-" }];

async function pageOf(params: PageProps<"/[edition]/teacher/[code]">["params"]) {
  const { edition, dict } = await getEdition();
  const teacher = await teacherPage(edition.slug, (await params).code);
  return { edition, dict, teacher };
}

export async function generateMetadata({ params }: PageProps<"/[edition]/teacher/[code]">): Promise<Metadata> {
  const { edition, dict, teacher } = await pageOf(params);
  if (!teacher) return {};
  const title = fill(dict.teacher.title, { name: teacher.name, lang: langName(dict, edition.target) });
  const description = teacher.intro ?? fill(dict.teacher.lead, { lang: langName(dict, edition.target) });
  return {
    title,
    description,
    alternates: { canonical: `/${edition.slug}/teacher/${teacher.code}` },
    openGraph: shareCard(edition.base, edition.slug, { title, description }),
  };
}

export default async function TeacherPage({ params }: PageProps<"/[edition]/teacher/[code]">) {
  const { edition, dict, teacher } = await pageOf(params);
  if (!teacher) notFound();
  const t = dict.teacher;
  const lang = langName(dict, edition.target);
  return (
    <main className="read teacher">
      <RecordArrival edition={edition.slug} base={edition.base} />
      {/* One quiet way into the app: a new student lands here from the teacher's link, and the lessons come first. */}
      <div className="welcome-top">
        <Brand />
        <Link className="login-button" href={`/${edition.slug}`}>{t.practise}</Link>
      </div>
      <h1>{fill(t.title, { name: teacher.name, lang })}</h1>
      <p className="read-summary teacher-intro" dir="auto">{teacher.intro ?? fill(t.lead, { lang })}</p>
      <section>
        <h2 className="section-title">{t.lessons}</h2>
        <VideoLessons videos={teacher.videos} play={t.play} />
        <p className="muted small">{t.youtube}</p>
      </section>
    </main>
  );
}
