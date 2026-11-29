import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ExamPage from "@/components/ExamPage";
import { EDITIONS } from "@/lib/editions";
import { EXAMS, examsOf } from "@/lib/exam";

// Exam training, e.g. /almanya/exam/dtz (content/exams/, docs/dtz.md). A screen of the app for one learner, not a
// page for search results (docs/seo.md).
export const metadata: Metadata = { robots: { index: false, follow: true } };

export function generateStaticParams({ params }: { params: { edition: string } }) {
  const edition = EDITIONS[params.edition];
  const exams = edition ? examsOf(edition).map((e) => ({ exam: e.id })) : [];
  // Cache Components wants at least one address per edition; one without exams gets a placeholder that is a 404.
  return exams.length ? exams : [{ exam: NO_EXAM }];
}

const NO_EXAM = "-";

// Which exam comes from the address, so it is read inside Suspense (the page shell can show at once).
export default function Exam({ params }: PageProps<"/[edition]/exam/[exam]">) {
  return (
    <Suspense fallback={<main />}>
      <Training params={params} />
    </Suspense>
  );
}

async function Training({ params }: { params: PageProps<"/[edition]/exam/[exam]">["params"] }) {
  const { exam } = await params;
  if (!(exam in EXAMS)) notFound();
  return <ExamPage examId={exam} />;
}
