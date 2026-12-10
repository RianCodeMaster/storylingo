import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ExamTrialPage from "@/components/ExamTrial";
import { EXAMS } from "@/lib/exam";

// The way in for ads, e.g. /almanya/exam/dtz/try: the first free photo of the exam, straight into speaking
// (components/ExamTrial.tsx). Not for search engines: the public exam pages are (app/[edition]/dtz).
export const metadata: Metadata = { robots: { index: false, follow: true } };

export default function Try({ params }: PageProps<"/[edition]/exam/[exam]/try">) {
  return (
    <Suspense fallback={<main />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/[edition]/exam/[exam]/try">["params"] }) {
  const { exam } = await params;
  if (!EXAMS[exam]) notFound();
  return <ExamTrialPage examId={exam} />;
}
