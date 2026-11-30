import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import StudyPlanPage from "@/components/StudyPlanPage";
import { EXAMS } from "@/lib/exam";

// The study plan of an exam, e.g. /almanya/exam/dtz/plan: on its own page, not on every exercise.
export const metadata: Metadata = { robots: { index: false, follow: true } };

export default function Plan({ params }: PageProps<"/[edition]/exam/[exam]/plan">) {
  return (
    <Suspense fallback={<main />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/[edition]/exam/[exam]/plan">["params"] }) {
  const { exam } = await params;
  if (!EXAMS[exam]?.plan) notFound();
  return <StudyPlanPage examId={exam} />;
}
