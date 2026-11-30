import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ExamPartPage from "@/components/ExamPartPage";
import { EXAMS } from "@/lib/exam";

// One part of an exam's training, e.g. /almanya/exam/dtz/sprechen-2 (docs/dtz.md): its intro, its tools and its items.
export const metadata: Metadata = { robots: { index: false, follow: true } };

export function generateStaticParams({ params }: { params: { exam: string } }) {
  const parts = EXAMS[params.exam]?.parts.map((p) => ({ part: p.key })) ?? [];
  // Cache Components wants at least one address; an exam that does not exist gets a placeholder that is a 404.
  return parts.length ? parts : [{ part: "-" }];
}

export default function Part({ params }: PageProps<"/[edition]/exam/[exam]/[part]">) {
  return (
    <Suspense fallback={<main />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/[edition]/exam/[exam]/[part]">["params"] }) {
  const { exam, part } = await params;
  if (!EXAMS[exam]?.parts.some((p) => p.key === part)) notFound();
  return <ExamPartPage examId={exam} partKey={part} />;
}
